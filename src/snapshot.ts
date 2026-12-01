import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import { LOOMY_PLUGIN_NAME, LOOMY_PROVIDER } from './constants.ts'
import { capabilitiesOf, publicAccount, sortModelsByOrder } from './config.ts'
import { readConfig, writeConfig } from './store.ts'
import { accountFromSession, readAccounts, upsertAccount } from './accounts.ts'
import { _pure, chatFetch, claimAllTasks, claimDailyQuota, credentialOf, fetchActivation, fetchBalances, fetchInviteCodes, fetchOnboarding, quotaToRemember, readDesktopSession, readUsage } from './protocol.ts'
import { catalogStatus, refreshModels } from './catalog.ts'
import { declaredDshEfforts, resolveDefaultDshEffort } from './adapter.ts'
import {
  getAccountHealth,
  getPoolLogs,
  orderedAccountsForPool,
  pickBestAccountSession,
  recordAccountOutcome,
  recordAccountSuccess,
  resetAccountHealth,
  runWithConcurrency,
  syncAccountCreditHealth,
  syncAccountCreditMeta,
} from './pool.ts'
import { readLogs, log } from './logger.ts'
import type { LoomyAccount, LoomyDesktopCandidate, LoomyModelProbeResult, LoomyOnboardingSnapshot, LoomyPublicModel, LoomySnapshot } from './types.ts'

export { orderedAccountsForPool }

const probeStore = new Map<string, LoomyModelProbeResult>()
const failureHistory: string[] = []
const accountCreditCache = new Map<string, { atMs: number; credits?: { total: number; daily: number; permanent: number; dailyQuota?: number; dailyResetAt?: string; expiringSoon?: number; nearestExpiryMs?: number; batches?: Array<{ name: string; remain: number; expireAt: number }> }; error?: string }>()
const inFlightCreditReads = new Map<string, Promise<{ credits?: { total: number; daily: number; permanent: number; dailyQuota?: number; dailyResetAt?: string; expiringSoon?: number; nearestExpiryMs?: number; batches?: Array<{ name: string; remain: number; expireAt: number }> }; error?: string }>>()
let inFlightBackground: Promise<void> | undefined
let lastAutoCheckinCycle = ''

// ── 秒开：内存快照缓存（stale-while-revalidate）────────────────────────
// 点击插件时直接返回上一份完整快照（零上游请求），后台定时刷新它。
// 只有 buildSnapshot(非 fast) 才会更新它，避免用薄快照覆盖完整数据。
const DETAIL_CACHE_TTL_MS = 5 * 60_000
const DETAIL_UPSTREAM_TIMEOUT_MS = 6_000
let lastSnapshot: LoomySnapshot | undefined
let lastSnapshotAtMs = 0
let inFlightDetailSnapshot: Promise<LoomySnapshot> | undefined
let diskLoaded = false

function isTestProcess(): boolean {
  return (
    process.env.LOOMY_DISABLE_DISK_CACHE === '1' ||
    process.argv.includes('--test') ||
    process.execArgv.includes('--test') ||
    Boolean(process.env.NODE_TEST_CONTEXT)
  )
}

function diskSnapshotPath(): string {
  return path.join(os.homedir(), '.dsh', 'cache', 'dsh-connect-loomy-snapshot.json')
}

function loadDiskSnapshotOnce(): void {
  if (diskLoaded || isTestProcess()) return
  diskLoaded = true
  try {
    const raw = readFileSync(diskSnapshotPath(), 'utf8')
    const parsed = JSON.parse(raw)
    if (
      parsed &&
      typeof parsed === 'object' &&
      Array.isArray(parsed.accounts) &&
      Array.isArray(parsed.models) &&
      parsed.capabilities
    ) {
      lastSnapshot = parsed as LoomySnapshot
      lastSnapshotAtMs = Number(parsed.credits?.fetchedAtMs || parsed.catalogRefreshedAtMs || Date.now())
    }
  } catch {}
}

function saveDiskSnapshot(snap: LoomySnapshot): void {
  if (isTestProcess()) return
  try {
    const file = diskSnapshotPath()
    mkdirSync(path.dirname(file), { recursive: true })
    const slim: LoomySnapshot = { ...snap, logs: [], poolLogs: [], recentFailures: [] }
    writeFileSync(file, JSON.stringify(slim), 'utf8')
  } catch {}
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | undefined> {
  return new Promise((resolve) => {
    let settled = false
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true
        resolve(undefined)
      }
    }, ms)
    timer.unref?.()
    promise.then(
      (v) => {
        if (!settled) {
          settled = true
          clearTimeout(timer)
          resolve(v)
        }
      },
      () => {
        if (!settled) {
          settled = true
          clearTimeout(timer)
          resolve(undefined)
        }
      },
    )
  })
}
const detailCache = new Map<string, {
  atMs: number
  onboarding?: LoomyOnboardingSnapshot
  inviteCodes?: Array<{ code: string; usedCount: number; maxUses: number; status: string }>
  activated?: boolean
}>()

export function clearSnapshotCache(): void {
  lastSnapshot = undefined
  lastSnapshotAtMs = 0
  detailCache.clear()
}

export function recordFailure(message: string): void {
  const clean = message.trim().slice(0, 240)
  if (!clean) return
  failureHistory.unshift(`${new Date().toLocaleTimeString()} ${clean}`)
  if (failureHistory.length > 20) failureHistory.length = 20
}

export function clearAccountCreditCache(accountId?: string): void {
  if (accountId) accountCreditCache.delete(accountId)
  else accountCreditCache.clear()
}

export function getProbes(): Record<string, LoomyModelProbeResult> {
  return Object.fromEntries(probeStore.entries())
}

export function setProbeResult(result: LoomyModelProbeResult): void {
  probeStore.set(result.modelId, result)
}

export function toPublicModel(m: any): LoomyPublicModel {
  const id = String(m?.id ?? '')
  const rateNum = typeof m?.rate === 'number' && Number.isFinite(m.rate) ? m.rate : undefined
  const free = m?.free === true || rateNum === 0
  const contextWindow = Number(m?.limit?.context ?? m?.contextWindow ?? 0)
  const maxTokens = Number(m?.limit?.output ?? m?.maxTokens ?? 0)
  const efforts = declaredDshEfforts(m)
  const defaultEffort = resolveDefaultDshEffort(m)
  return {
    id,
    name: String(m?.name || id),
    ...(rateNum !== undefined ? { rate: rateNum } : {}),
    ...(free ? { free: true } : {}),
    contextWindow: Number.isFinite(contextWindow) ? contextWindow : 0,
    maxTokens: Number.isFinite(maxTokens) ? maxTokens : 0,
    vision: Boolean(m?.capabilities?.input?.image),
    toolCall: Boolean(m?.capabilities?.toolcall ?? m?.capabilities?.toolCall ?? true),
    reasoning: Boolean(m?.capabilities?.reasoning || efforts.length > 0),
    efforts,
    ...(defaultEffort ? { defaultEffort } : {}),
  }
}

export function discoverDesktopCandidates(existingAccounts: LoomyAccount[]): LoomyDesktopCandidate[] {
  const found = readDesktopSession()
  if (!found?.session) return []
  const already = existingAccounts.some((a) => a.session === found.session)
  return [{
    key: String(found.userid || found.maskedPhone || found.phone || 'desktop-current'),
    source: 'Loomy Desktop (LevelDB)',
    ...(found.maskedPhone ? { phone: String(found.maskedPhone) } : {}),
    ...(found.maskedPhone ? { maskedPhone: String(found.maskedPhone) } : {}),
    ...(found.userid ? { userid: String(found.userid) } : {}),
    readable: true,
    alreadyAdded: already,
  }]
}

async function readAccountCreditsOnce(
  account: LoomyAccount,
  ctx?: Context,
  force = false,
): Promise<{
  credits?: {
    total: number
    daily: number
    permanent: number
    dailyQuota?: number
    dailyResetAt?: string
    expiringSoon?: number
    nearestExpiryMs?: number
    batches?: Array<{ name: string; remain: number; expireAt: number }>
  }
  error?: string
}> {
  const cached = accountCreditCache.get(account.id)
  if (!force && cached && Date.now() - cached.atMs < 45_000) {
    return { credits: cached.credits, error: cached.error }
  }
  const existingFlight = inFlightCreditReads.get(account.id)
  if (existingFlight && !force) return existingFlight

  const task = (async () => {
    try {
      const cred = _pure.credentialOf({
        access: account.session,
        phone: account.phone,
        userid: account.userid,
        dailyQuota: account.dailyQuota,
        dailyCycleDate: account.dailyCycleDate,
      })
      const hasCycleQuota = _pure.quotaCoversCycle(account.dailyCycleDate, Date.now()) && Number(account.dailyQuota ?? 0) > 0
      const pools = await fetchBalances(account.session)
      let usageVal: any
      if (pools && Number(pools.daily ?? 0) > 0 && !hasCycleQuota) {
        usageVal = await withTimeout(readUsage(cred), 2500)
      }
      if (!pools) {
        const err = '积分接口未返回 balance'
        accountCreditCache.set(account.id, { atMs: Date.now(), error: err })
        return { error: err }
      }
      const cycleDate = _pure.beijingCycleDate(Date.now())
      const remembered = usageVal ? quotaToRemember(usageVal, cred) : undefined
      if (remembered && ctx) {
        try {
          const cfg = await readConfig(ctx)
          const nextAccounts = readAccounts(cfg).map((a) =>
            a.id === account.id
              ? { ...a, dailyQuota: remembered.dailyQuota, dailyCycleDate: remembered.dailyCycleDate }
              : a,
          )
          await writeConfig(ctx, { accounts: nextAccounts })
        } catch {}
      }
      const dailyQuota = remembered?.dailyQuota
        ?? (usageVal?._quota?.known ? usageVal._quota.value : undefined)
        ?? (_pure.quotaCoversCycle(account.dailyCycleDate, Date.now()) ? account.dailyQuota : undefined)
      const daily = Number(pools.daily ?? 0)
      const dailyResetAt = _pure.beijingResetAt(cycleDate, Date.now())
      const resetMs = Date.parse(dailyResetAt)
      const nearestExpiryMs = daily > 0 && Number.isFinite(resetMs) ? resetMs : undefined
      const batches = daily > 0 && nearestExpiryMs
        ? [{ name: '今日赠送积分', remain: daily, expireAt: nearestExpiryMs }]
        : []
      const credits = {
        total: Number(pools.total ?? 0),
        daily,
        permanent: Number(pools.permanent ?? 0),
        ...(typeof dailyQuota === 'number' && dailyQuota > 0 ? { dailyQuota } : {}),
        dailyResetAt,
        expiringSoon: daily,
        ...(nearestExpiryMs ? { nearestExpiryMs } : {}),
        batches,
      }
      accountCreditCache.set(account.id, { atMs: Date.now(), credits })
      syncAccountCreditHealth(account.id, credits.total)
      syncAccountCreditMeta(account.id, { daily, total: credits.total, nearestExpiryMs })
      return { credits }
    } catch (e: any) {
      const msg = e?.message || String(e)
      if (e?.signIn === 'expired' || e?.status === 401) {
        recordAccountOutcome(account, 'rejected', msg)
      }
      accountCreditCache.set(account.id, { atMs: Date.now(), error: msg })
      return { error: msg }
    }
  })()

  inFlightCreditReads.set(account.id, task)
  try {
    return await task
  } finally {
    if (inFlightCreditReads.get(account.id) === task) inFlightCreditReads.delete(account.id)
  }
}

export async function buildSnapshot(
  ctx: Context,
  options: { detail?: boolean; forceModels?: boolean; forceCredits?: boolean; fast?: boolean } = {},
): Promise<LoomySnapshot> {
  // 秒开路径（stale-while-revalidate）：只要内存已有快照且账号数与当前配置一致就立刻返回，零耗时不出网；
  // 避免 apply() 初次启动时 settings 尚未水合缓存了 0 账号的空快照。
  if (options.fast) loadDiskSnapshotOnce()
  if (options.fast && lastSnapshot) {
    if (lastSnapshot.accounts.length > 0) return lastSnapshot
    const quickCfg = await readConfig(ctx)
    if (readAccounts(quickCfg).length === 0) return lastSnapshot
  }
  if (options.detail && !options.forceModels && !options.forceCredits && inFlightDetailSnapshot) {
    return inFlightDetailSnapshot
  }
  const run = async (): Promise<LoomySnapshot> => {
  const fast = options.fast === true
  const cfg = await readConfig(ctx)
  const caps = capabilitiesOf(cfg)
  const rawAccounts = orderedAccountsForPool(readAccounts(cfg), caps.poolOrderIds)
  const active = rawAccounts.find((a) => a.id === cfg.activeAccountId) ?? rawAccounts[0]
  const activeId = active?.id || ''

  const catalogAccount = fast ? undefined : (pickBestAccountSession(cfg) ?? active)
  const modelsMap = await refreshModels(catalogAccount?.session, options.forceModels === true && !fast)
  const models = sortModelsByOrder(Object.values(modelsMap).map(toPublicModel), cfg.modelOrder)
  const enabledSet = new Set(Array.isArray(cfg.enabledModelIds) ? cfg.enabledModelIds.map(String) : [])
  const visibleModelIds = enabledSet.size > 0
    ? models.filter((m) => enabledSet.has(m.id)).map((m) => m.id)
    : models.map((m) => m.id)

  const cycleDate = _pure.beijingCycleDate(Date.now())
  let activeCredits: LoomySnapshot['credits'] | undefined
  let creditsError: string | undefined
  let onboarding: LoomyOnboardingSnapshot | undefined
  let inviteCodes: Array<{ code: string; usedCount: number; maxUses: number; status: string }> | undefined
  let activated: boolean | undefined

  if (active) {
    const cachedCredit = accountCreditCache.get(active.id)
    const res = fast
      ? (cachedCredit ? { credits: cachedCredit.credits, error: cachedCredit.error } : {})
      : ((await withTimeout(
          readAccountCreditsOnce(active, ctx, options.forceCredits === true || options.detail === true),
          DETAIL_UPSTREAM_TIMEOUT_MS,
        )) ?? (cachedCredit ? { credits: cachedCredit.credits, error: cachedCredit.error } : {}))
    if (res.credits) {
      activeCredits = { ...res.credits, fetchedAtMs: Date.now() }
    } else if (res.error) {
      creditsError = res.error
      if (!fast) recordFailure(res.error)
    }

    const dc = detailCache.get(active.session)
    if (dc && Date.now() - dc.atMs < DETAIL_CACHE_TTL_MS) {
      onboarding = dc.onboarding
      inviteCodes = dc.inviteCodes
      activated = dc.activated
    }
    if (options.detail && !fast) {
      const [obVal, invVal, actVal] = await Promise.all([
        withTimeout(fetchOnboarding(active.session), DETAIL_UPSTREAM_TIMEOUT_MS),
        withTimeout(fetchInviteCodes(active.session), DETAIL_UPSTREAM_TIMEOUT_MS),
        withTimeout(fetchActivation(active.session), DETAIL_UPSTREAM_TIMEOUT_MS),
      ])
      if (obVal) {
        const tasks = obVal.tasks
        const titles = _pure.onboardingTitles()
        const pending = _pure.pendingTasks(tasks).map((item: any) => ({
          key: String(item.key),
          title: String(titles[item.key] || item.title || item.key),
          points: Number(item.points || 0),
        }))
        onboarding = {
          earned: Number(obVal.earned || 0),
          total: Number(obVal.total || 10000),
          pending,
        }
      }
      if (invVal) inviteCodes = invVal
      if (actVal) activated = actVal.activated
      detailCache.set(active.session, { atMs: Date.now(), onboarding, inviteCodes, activated })
    }
  }

  const creditResults = new Map<string, { credits?: any; error?: string }>()
  if (active && activeCredits) creditResults.set(active.id, { credits: activeCredits })
  const targets = rawAccounts.filter((acc) => acc.id !== activeId || !activeCredits)
  if (!fast && (options.forceCredits || options.detail)) {
    await withTimeout(
      runWithConcurrency(targets, 3, async (acc) => {
        creditResults.set(acc.id, await readAccountCreditsOnce(acc, ctx, options.forceCredits === true))
      }),
      DETAIL_UPSTREAM_TIMEOUT_MS + 2_000,
    )
    for (const acc of targets) {
      if (!creditResults.has(acc.id)) {
        const cached = accountCreditCache.get(acc.id)
        if (cached) creditResults.set(acc.id, { credits: cached.credits, error: cached.error })
      }
    }
  } else {
    for (const acc of targets) {
      const cached = accountCreditCache.get(acc.id)
      if (cached) creditResults.set(acc.id, { credits: cached.credits, error: cached.error })
    }
  }

  const nowMs = Date.now()
  const accountsWithCredits = rawAccounts.map((acc) => {
    const pub = publicAccount(acc)
    const isCurrent = acc.id === activeId
    const credInfo = creditResults.get(acc.id)
    const h = getAccountHealth(acc.id, Boolean(acc.disabled), nowMs)
    return {
      ...pub,
      current: isCurrent,
      health: h.health,
      ...(h.cooldownUntilMs ? { cooldownUntilMs: h.cooldownUntilMs } : {}),
      ...(h.excludedReason ? { excludedReason: h.excludedReason } : {}),
      ...(h.consecutiveFailures > 0 ? { consecutiveFailures: h.consecutiveFailures } : {}),
      ...(h.lastSuccessAtMs ? { lastSuccessAtMs: h.lastSuccessAtMs } : {}),
      ...(credInfo?.credits ? { credits: credInfo.credits } : {}),
      ...(credInfo?.error ? { creditsError: credInfo.error } : {}),
    }
  })

  const cat = catalogStatus()

  const result: LoomySnapshot = {
    plugin: LOOMY_PLUGIN_NAME,
    version: '1.0.1',
    providerId: LOOMY_PROVIDER,
    origin: 'https://loomyad.xunfei.cn',
    enabled: cfg.enabled !== false,
    status: !active ? 'signed-out' : creditsError ? 'error' : 'signed-in',
    accounts: accountsWithCredits,
    activeAccountId: activeId,
    ...(active ? { activeAccountName: active.label || active.maskedPhone || active.phone || active.id } : {}),
    ...(activeCredits ? { credits: activeCredits } : {}),
    ...(creditsError ? { creditsError } : {}),
    ...(active
      ? {
          checkin: {
            todayCheckedIn: active.lastCheckinDate === cycleDate,
            cycleDate,
            ...(onboarding ? { onboarding } : {}),
            ...(inviteCodes ? { inviteCodes } : {}),
            ...(activated !== undefined ? { activated } : {}),
          },
        }
      : {}),
    desktopCandidates: discoverDesktopCandidates(rawAccounts),
    models,
    visibleModelIds,
    capabilities: caps,
    probes: getProbes(),
    catalogSource: cat.source,
    ...(cat.refreshedAtMs ? { catalogRefreshedAtMs: cat.refreshedAtMs } : {}),
    recentFailures: [...failureHistory],
    poolLogs: getPoolLogs(),
    logs: readLogs(50),
  }

  // 只有完整（非 fast）快照才写入内存与磁盘缓存，避免冷启动时的薄快照锁住缓存。
  if (!fast) {
    lastSnapshot = result
    lastSnapshotAtMs = Date.now()
    saveDiskSnapshot(result)
  }
  return result
  }

  if (options.detail && !options.forceModels && !options.forceCredits) {
    const p = run()
    inFlightDetailSnapshot = p
    try {
      return await p
    } finally {
      if (inFlightDetailSnapshot === p) inFlightDetailSnapshot = undefined
    }
  }
  return run()
}

async function probeAccountWithModel(account: LoomyAccount, modelId: string, speedtest = false): Promise<LoomyModelProbeResult> {
  const startedAt = Date.now()
  const prompt = speedtest
    ? 'Reply with a concise 40-word explanation of how token streaming works.'
    : 'Reply with OK only.'
  try {
    const cred = credentialOf(account.session)
    const resp = await chatFetch({
      input: 'https://loomyad.xunfei.cn/api/v1/chat/completions',
      init: {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          model: modelId,
          messages: [{ role: 'user', content: prompt }],
          ...(modelId !== 'auto' ? { reasoning: { effort: 'none' } } : {}),
          max_tokens: speedtest ? 128 : 32,
          stream: false,
        }),
        signal: AbortSignal.timeout(45_000),
      },
      credential: cred,
      session: cred.session,
    })
    const latencyMs = Date.now() - startedAt
    if (!resp.ok) {
      const txt = await resp.text().catch(() => '')
      let outcome: LoomyModelProbeResult['outcome'] = 'error'
      if (resp.status === 401 || resp.status === 403) outcome = 'rejected'
      else if (resp.status === 429) outcome = 'rate-limited'
      else if (resp.status === 503 || resp.status === 504) outcome = 'model-busy'
      else if (_pure.looksLikeInsufficientPoints(txt)) outcome = 'out-of-credit'
      return {
        modelId,
        outcome,
        atMs: Date.now(),
        latencyMs,
        message: txt.slice(0, 180) || `HTTP ${resp.status}`,
      }
    }
    const json: any = await resp.json().catch(() => ({}))
    const outTokens = Number(json?.usage?.completion_tokens ?? 0)
    const sec = Math.max(0.05, latencyMs / 1000)
    const tps = speedtest && outTokens > 0 ? Math.round((outTokens / sec) * 10) / 10 : undefined
    return {
      modelId,
      outcome: 'ok',
      atMs: Date.now(),
      latencyMs,
      ttftMs: latencyMs,
      ...(tps !== undefined ? { tps } : {}),
      ...(outTokens > 0 ? { outputTokens: outTokens } : {}),
    }
  } catch (e: any) {
    return {
      modelId,
      outcome: 'error',
      atMs: Date.now(),
      latencyMs: Date.now() - startedAt,
      message: (e?.message || String(e)).slice(0, 180),
    }
  }
}

export async function runModelProbe(
  ctx: Context,
  modelId: string,
  speedtest = false,
): Promise<LoomyModelProbeResult> {
  const cfg = await readConfig(ctx)
  const active = pickBestAccountSession(cfg) ?? readAccounts(cfg)[0]
  if (!active) {
    const res: LoomyModelProbeResult = {
      modelId,
      outcome: 'rejected',
      atMs: Date.now(),
      message: '请先添加 Loomy 账号',
    }
    setProbeResult(res)
    return res
  }

  const res = await probeAccountWithModel(active, modelId, speedtest)
  setProbeResult(res)
  if (res.outcome === 'ok') {
    recordAccountSuccess(active, modelId)
  } else {
    recordFailure(`${modelId}: ${res.message || res.outcome}`)
  }
  return res
}

export async function sweepPool(ctx: Context, modelId?: string): Promise<LoomySnapshot> {
  const cfg = await readConfig(ctx)
  const accounts = readAccounts(cfg).filter((a) => !a.disabled)
  const targetModel = modelId || 'spark-x'
  await runWithConcurrency(accounts, 3, async (acc) => {
    const credRes = await readAccountCreditsOnce(acc, ctx, true)
    const probe = await probeAccountWithModel(acc, targetModel, false)
    if (probe.outcome === 'ok') {
      recordAccountSuccess(acc, targetModel)
      if (credRes.credits) syncAccountCreditHealth(acc.id, credRes.credits.total)
    } else {
      const poolOutcome = probe.outcome === 'rejected'
        ? 'rejected'
        : probe.outcome === 'out-of-credit'
          ? 'out-of-credit'
          : probe.outcome === 'rate-limited'
            ? 'rate-limited'
            : probe.outcome === 'model-busy'
              ? 'model-busy'
              : 'error'
      recordAccountOutcome(acc, poolOutcome, probe.message || probe.outcome, { modelId: targetModel })
    }
  })
  return buildSnapshot(ctx, { detail: true, forceCredits: false })
}

export async function maintainPoolBackground(ctx: Context): Promise<void> {
  if (inFlightBackground) return inFlightBackground
  const task = (async () => {
    try {
      const cfg = await readConfig(ctx)
      if (cfg.enabled === false) return
      const caps = capabilitiesOf(cfg)
      const accounts = readAccounts(cfg).filter((a) => !a.disabled)
      if (!accounts.length) return

      await runWithConcurrency(accounts, 3, async (acc) => {
        await readAccountCreditsOnce(acc, ctx, false)
      })

      const cycle = _pure.beijingCycleDate(Date.now())
      if (caps.autoCheckin && lastAutoCheckinCycle !== cycle) {
        lastAutoCheckinCycle = cycle
        await runWithConcurrency(accounts, 2, async (acc) => {
          if (acc.lastCheckinDate === cycle) return
          try {
            const res = await checkinAccount(ctx, acc.id, { claimTasks: caps.autoClaimTasks })
            log('auto checkin', acc.label || acc.id, res.outcome, res.message)
          } catch (e: any) {
            log('auto checkin failed', acc.label || acc.id, e?.message || String(e))
          }
        })
      }

      const best = pickBestAccountSession(cfg) ?? accounts[0]
      if (best?.session) {
        await refreshModels(best.session, false)
      }
    } catch (e: any) {
      log('background maintain failed', e?.message || String(e))
    }
  })()

  inFlightBackground = task
  try {
    await task
  } finally {
    if (inFlightBackground === task) inFlightBackground = undefined
  }
}

export async function importDesktopIntoPool(ctx: Context): Promise<{ imported: number }> {
  const found = readDesktopSession()
  if (!found?.session) throw new Error('未在本机 Loomy 桌面端找到登录态')
  const cfg = await readConfig(ctx)
  const label = String(found.maskedPhone || found.phone || found.userid || 'Loomy 桌面账号')
  const account = accountFromSession(found.session, {
    phone: found.phone ? String(found.phone) : undefined,
    maskedPhone: found.maskedPhone ? String(found.maskedPhone) : undefined,
    userid: found.userid ? String(found.userid) : undefined,
    source: 'desktop',
    label,
  })
  const accounts = upsertAccount(cfg, account)
  await writeConfig(ctx, { accounts, activeAccountId: cfg.activeAccountId || account.id })
  clearAccountCreditCache(account.id)
  resetAccountHealth(account.id)
  log('desktop session imported', account.id, label)
  return { imported: 1 }
}

export async function checkinAccount(
  ctx: Context,
  accountId?: string,
  options: { inviteCode?: string; claimTasks?: boolean } = {},
): Promise<{ outcome: string; message: string; result?: any; tasks?: any }> {
  const cfg = await readConfig(ctx)
  const list = readAccounts(cfg)
  const target = accountId ? list.find((a) => a.id === accountId) : (list.find((a) => a.id === cfg.activeAccountId) ?? list[0])
  if (!target) throw new Error('没有可用账号')
  const result = await claimDailyQuota(target.session, { inviteCode: options.inviteCode })
  const cycleDate = result.dailyCycleDate || _pure.beijingCycleDate(Date.now())
  const outcome = !result.ok ? 'failed' : result.alreadyProcessed ? 'done' : 'claimed'
  const message = !result.ok
    ? (result.message || '签到失败')
    : result.alreadyProcessed
      ? '今日已签到，每日积分已就绪'
      : `签到成功${typeof result.dailyQuota === 'number' ? `，今日上限 ${result.dailyQuota} 积分` : ''}`
  if (result.ok) {
    const nextAccounts = list.map((a) =>
      a.id === target.id
        ? {
            ...a,
            lastCheckinDate: cycleDate,
            ...(typeof result.dailyQuota === 'number' && result.dailyQuota > 0
              ? { dailyQuota: result.dailyQuota, dailyCycleDate: cycleDate }
              : {}),
          }
        : a,
    )
    await writeConfig(ctx, { accounts: nextAccounts })
    clearAccountCreditCache(target.id)
    recordAccountSuccess(target)
  }
  let tasks: any
  if (options.claimTasks) {
    try {
      const ob = await fetchOnboarding(target.session)
      tasks = await claimAllTasks(target.session, (ob as any)?.tasks ?? {})
    } catch (e: any) {
      tasks = { error: e?.message || String(e) }
    }
  }
  return { outcome, message, result, tasks }
}
