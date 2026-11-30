import type { Context } from '@deepseek-ai/cordis'
import { LOOMY_PLUGIN_NAME, LOOMY_PROVIDER } from './constants.ts'
import { capabilitiesOf, publicAccount } from './config.ts'
import { readConfig, writeConfig } from './store.ts'
import { accountFromSession, readAccounts, upsertAccount } from './accounts.ts'
import { _pure, chatFetch, claimAllTasks, claimDailyQuota, credentialOf, fetchActivation, fetchBalances, fetchInviteCodes, fetchOnboarding, quotaToRemember, readDesktopSession, readUsage } from './protocol.ts'
import { catalogStatus, refreshModels } from './catalog.ts'
import { declaredDshEfforts, resolveDefaultDshEffort } from './adapter.ts'
import { readLogs, log } from './logger.ts'
import type { LoomyAccount, LoomyDesktopCandidate, LoomyModelProbeResult, LoomyOnboardingSnapshot, LoomyPublicModel, LoomySnapshot } from './types.ts'

const probeStore = new Map<string, LoomyModelProbeResult>()
const failureHistory: string[] = []
const accountCreditCache = new Map<string, { atMs: number; credits?: { total: number; daily: number; permanent: number; dailyQuota?: number; dailyResetAt?: string }; error?: string }>()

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

export function orderedAccountsForPool(accounts: LoomyAccount[], orderIds: string[]): LoomyAccount[] {
  if (!orderIds.length) return accounts
  const byId = new Map(accounts.map((a) => [a.id, a]))
  const out: LoomyAccount[] = []
  for (const id of orderIds) {
    const found = byId.get(id)
    if (found) {
      out.push(found)
      byId.delete(id)
    }
  }
  for (const rest of byId.values()) out.push(rest)
  return out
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
  credits?: { total: number; daily: number; permanent: number; dailyQuota?: number; dailyResetAt?: string }
  error?: string
}> {
  const cached = accountCreditCache.get(account.id)
  if (!force && cached && Date.now() - cached.atMs < 45_000) {
    return { credits: cached.credits, error: cached.error }
  }
  try {
    const cred = _pure.credentialOf({
      access: account.session,
      phone: account.phone,
      userid: account.userid,
      dailyQuota: account.dailyQuota,
      dailyCycleDate: account.dailyCycleDate,
    })
    const [pools, usageVal] = await Promise.all([
      fetchBalances(account.session),
      readUsage(cred).catch(() => undefined),
    ])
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
    const credits = {
      total: Number(pools.total ?? 0),
      daily: Number(pools.daily ?? 0),
      permanent: Number(pools.permanent ?? 0),
      ...(typeof dailyQuota === 'number' && dailyQuota > 0 ? { dailyQuota } : {}),
      dailyResetAt: _pure.beijingResetAt(cycleDate, Date.now()),
    }
    accountCreditCache.set(account.id, { atMs: Date.now(), credits })
    return { credits }
  } catch (e: any) {
    const msg = e?.message || String(e)
    accountCreditCache.set(account.id, { atMs: Date.now(), error: msg })
    return { error: msg }
  }
}

export async function buildSnapshot(
  ctx: Context,
  options: { detail?: boolean; forceModels?: boolean; forceCredits?: boolean } = {},
): Promise<LoomySnapshot> {
  const cfg = await readConfig(ctx)
  const caps = capabilitiesOf(cfg)
  const rawAccounts = orderedAccountsForPool(readAccounts(cfg), caps.poolOrderIds)
  const active = rawAccounts.find((a) => a.id === cfg.activeAccountId) ?? rawAccounts[0]
  const activeId = active?.id || ''

  const modelsMap = await refreshModels(active?.session, options.forceModels === true)
  const models = Object.values(modelsMap).map(toPublicModel)
  const visibleModelIds = Array.isArray(cfg.enabledModelIds) && cfg.enabledModelIds.length > 0
    ? cfg.enabledModelIds.filter((id) => models.some((m) => m.id === id))
    : models.map((m) => m.id)

  const cycleDate = _pure.beijingCycleDate(Date.now())
  let activeCredits: LoomySnapshot['credits'] | undefined
  let creditsError: string | undefined
  let onboarding: LoomyOnboardingSnapshot | undefined
  let inviteCodes: Array<{ code: string; usedCount: number; maxUses: number; status: string }> | undefined
  let activated: boolean | undefined

  if (active) {
    const res = await readAccountCreditsOnce(active, ctx, options.forceCredits === true || options.detail === true)
    if (res.credits) {
      activeCredits = { ...res.credits, fetchedAtMs: Date.now() }
    } else if (res.error) {
      creditsError = res.error
      recordFailure(res.error)
    }

    if (options.detail) {
      const [obRes, invRes, actRes] = await Promise.allSettled([
        fetchOnboarding(active.session),
        fetchInviteCodes(active.session),
        fetchActivation(active.session),
      ])
      if (obRes.status === 'fulfilled' && obRes.value) {
        const tasks = obRes.value.tasks
        const titles = _pure.onboardingTitles()
        const pending = _pure.pendingTasks(tasks).map((item: any) => ({
          key: String(item.key),
          title: String(titles[item.key] || item.title || item.key),
          points: Number(item.points || 0),
        }))
        onboarding = {
          earned: Number(obRes.value.earned || 0),
          total: Number(obRes.value.total || 10000),
          pending,
        }
      }
      if (invRes.status === 'fulfilled') inviteCodes = invRes.value
      if (actRes.status === 'fulfilled') activated = actRes.value.activated
    }
  }

  const accountsWithCredits = await Promise.all(
    rawAccounts.map(async (acc) => {
      const pub = publicAccount(acc)
      const isCurrent = acc.id === activeId
      let credInfo: { credits?: any; error?: string } | undefined
      if (isCurrent && activeCredits) {
        credInfo = { credits: activeCredits }
      } else if (options.forceCredits) {
        credInfo = await readAccountCreditsOnce(acc, ctx, true)
      } else {
        const cached = accountCreditCache.get(acc.id)
        if (cached) credInfo = { credits: cached.credits, error: cached.error }
      }
      return {
        ...pub,
        current: isCurrent,
        ...(credInfo?.credits ? { credits: credInfo.credits } : {}),
      }
    }),
  )

  const cat = catalogStatus()

  return {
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
    logs: readLogs(50),
  }
}

export async function runModelProbe(
  ctx: Context,
  modelId: string,
  speedtest = false,
): Promise<LoomyModelProbeResult> {
  const cfg = await readConfig(ctx)
  const rawAccounts = readAccounts(cfg)
  const active = rawAccounts.find((a) => a.id === cfg.activeAccountId) ?? rawAccounts[0]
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

  const startedAt = Date.now()
  const prompt = speedtest
    ? 'Reply with a concise 40-word explanation of how token streaming works.'
    : 'Reply with OK only.'
  try {
    const cred = credentialOf(active.session)
    const resp = await chatFetch({
      input: 'https://loomyad.xunfei.cn/api/v1/chat/completions',
      init: {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          model: modelId,
          messages: [{ role: 'user', content: prompt }],
          max_tokens: speedtest ? 128 : 16,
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
      const res: LoomyModelProbeResult = {
        modelId,
        outcome,
        atMs: Date.now(),
        latencyMs,
        message: txt.slice(0, 180) || `HTTP ${resp.status}`,
      }
      setProbeResult(res)
      recordFailure(`${modelId}: ${res.message}`)
      return res
    }
    const json: any = await resp.json().catch(() => ({}))
    const outTokens = Number(json?.usage?.completion_tokens ?? 0)
    const sec = Math.max(0.05, latencyMs / 1000)
    const tps = speedtest && outTokens > 0 ? Math.round((outTokens / sec) * 10) / 10 : undefined
    const res: LoomyModelProbeResult = {
      modelId,
      outcome: 'ok',
      atMs: Date.now(),
      latencyMs,
      ttftMs: latencyMs,
      ...(tps !== undefined ? { tps } : {}),
      ...(outTokens > 0 ? { outputTokens: outTokens } : {}),
    }
    setProbeResult(res)
    return res
  } catch (e: any) {
    const res: LoomyModelProbeResult = {
      modelId,
      outcome: 'error',
      atMs: Date.now(),
      latencyMs: Date.now() - startedAt,
      message: (e?.message || String(e)).slice(0, 180),
    }
    setProbeResult(res)
    recordFailure(`${modelId}: ${res.message}`)
    return res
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
