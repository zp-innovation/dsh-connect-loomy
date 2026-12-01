import type { Context } from '@deepseek-ai/cordis'
import { capabilitiesOf } from './config.ts'
import { readAccounts } from './accounts.ts'
import { readConfig, writeConfig } from './store.ts'
import { _pure, noteAuthFailure, noteSignedIn } from './protocol.ts'
import { log } from './logger.ts'
import type { LoomyAccount, LoomyConfigShape } from './types.ts'

export type PoolOutcome = 'ok' | 'rejected' | 'out-of-credit' | 'rate-limited' | 'model-busy' | 'error'

export interface AccountRuntimeHealth {
  cooldownUntilMs?: number
  excludedReason?: 'rate-limited' | 'out-of-credit' | 'rejected'
  excludedCycleDate?: string
  consecutiveFailures: number
  lastSuccessAtMs?: number
  lastFailureAtMs?: number
  lastError?: string
}

export interface PoolLogEntry {
  atMs: number
  level: 'info' | 'warn' | 'error'
  message: string
  accountId?: string
  modelId?: string
}

const runtimeByAccount = new Map<string, AccountRuntimeHealth>()
const creditMetaByAccount = new Map<string, { daily: number; total: number; nearestExpiryMs?: number }>()

export function syncAccountCreditMeta(
  accountId: string,
  meta: { daily: number; total: number; nearestExpiryMs?: number },
): void {
  creditMetaByAccount.set(accountId, meta)
}
const modelBusyUntil = new Map<string, number>()
const poolLogs: PoolLogEntry[] = []

function addPoolLog(
  level: PoolLogEntry['level'],
  message: string,
  extra?: { accountId?: string; modelId?: string },
): void {
  poolLogs.unshift({
    atMs: Date.now(),
    level,
    message,
    ...(extra?.accountId ? { accountId: extra.accountId } : {}),
    ...(extra?.modelId ? { modelId: extra.modelId } : {}),
  })
  if (poolLogs.length > 80) poolLogs.length = 80
}

export function getPoolLogs(): PoolLogEntry[] {
  return [...poolLogs]
}

export function getAccountHealth(accountId: string, disabled = false, nowMs = Date.now()): {
  health: 'ok' | 'cooling' | 'out-of-credit' | 'rejected' | 'disabled'
  cooldownUntilMs?: number
  excludedReason?: string
  consecutiveFailures: number
  lastSuccessAtMs?: number
} {
  if (disabled) return { health: 'disabled', consecutiveFailures: 0 }
  const rt = runtimeByAccount.get(accountId)
  if (!rt) return { health: 'ok', consecutiveFailures: 0 }

  // Daily cycle rollover automatically clears out-of-credit after Beijing midnight reset
  const cycle = _pure.beijingCycleDate(nowMs)
  if (rt.excludedReason === 'out-of-credit' && rt.excludedCycleDate && rt.excludedCycleDate !== cycle) {
    rt.excludedReason = undefined
    rt.excludedCycleDate = undefined
    rt.cooldownUntilMs = undefined
  }

  if (rt.cooldownUntilMs && rt.cooldownUntilMs <= nowMs) {
    rt.cooldownUntilMs = undefined
    if (rt.excludedReason === 'rate-limited') rt.excludedReason = undefined
  }

  if (rt.excludedReason === 'rejected') {
    return {
      health: 'rejected',
      excludedReason: rt.excludedReason,
      consecutiveFailures: rt.consecutiveFailures,
      lastSuccessAtMs: rt.lastSuccessAtMs,
    }
  }
  if (rt.excludedReason === 'out-of-credit') {
    return {
      health: 'out-of-credit',
      cooldownUntilMs: rt.cooldownUntilMs,
      excludedReason: rt.excludedReason,
      consecutiveFailures: rt.consecutiveFailures,
      lastSuccessAtMs: rt.lastSuccessAtMs,
    }
  }
  if (rt.cooldownUntilMs && rt.cooldownUntilMs > nowMs) {
    return {
      health: 'cooling',
      cooldownUntilMs: rt.cooldownUntilMs,
      excludedReason: rt.excludedReason,
      consecutiveFailures: rt.consecutiveFailures,
      lastSuccessAtMs: rt.lastSuccessAtMs,
    }
  }
  return {
    health: 'ok',
    consecutiveFailures: rt.consecutiveFailures,
    lastSuccessAtMs: rt.lastSuccessAtMs,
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

export function selectPoolCandidates(cfg: LoomyConfigShape, _modelId?: string, nowMs = Date.now()): LoomyAccount[] {
  const caps = capabilitiesOf(cfg)
  const enabledAccounts = orderedAccountsForPool(readAccounts(cfg), caps.poolOrderIds).filter((a) => !a.disabled)
  if (!enabledAccounts.length) return []

  const active = enabledAccounts.find((a) => a.id === cfg.activeAccountId) ?? enabledAccounts[0]
  if (!caps.poolFailoverEnabled) {
    return active ? [active] : []
  }

  // Put active account first when user did not configure a strict manual order
  const ordered = caps.poolOrderIds.length > 0 || !active
    ? enabledAccounts
    : [active, ...enabledAccounts.filter((a) => a.id !== active.id)]

  const healthy: LoomyAccount[] = []
  const cooling: LoomyAccount[] = []
  const outOfCredit: LoomyAccount[] = []
  const rejected: LoomyAccount[] = []

  for (const acc of ordered) {
    const status = getAccountHealth(acc.id, acc.disabled, nowMs)
    if (status.health === 'ok') healthy.push(acc)
    else if (status.health === 'cooling') cooling.push(acc)
    else if (status.health === 'out-of-credit') outOfCredit.push(acc)
    else if (status.health === 'rejected') rejected.push(acc)
  }

  if (caps.prioritizeExpiring) {
    const byExpiry = (a: LoomyAccount, b: LoomyAccount): number => {
      const ma = creditMetaByAccount.get(a.id)
      const mb = creditMetaByAccount.get(b.id)
      const aExp = ma && ma.daily > 0 && ma.nearestExpiryMs ? ma.nearestExpiryMs : Number.MAX_SAFE_INTEGER
      const bExp = mb && mb.daily > 0 && mb.nearestExpiryMs ? mb.nearestExpiryMs : Number.MAX_SAFE_INTEGER
      if (aExp !== bExp) return aExp - bExp
      const aDaily = ma?.daily ?? 0
      const bDaily = mb?.daily ?? 0
      if (aDaily !== bDaily) return bDaily - aDaily
      return 0
    }
    healthy.sort(byExpiry)
    cooling.sort(byExpiry)
  }

  if (healthy.length > 0) return [...healthy, ...cooling]
  if (cooling.length > 0) return cooling
  if (outOfCredit.length > 0) return outOfCredit
  return rejected.length > 0 ? [rejected[0]!] : []
}

export function pickBestAccountSession(cfg: LoomyConfigShape): LoomyAccount | undefined {
  return selectPoolCandidates(cfg)[0]
}

export function recordAccountSuccess(account: LoomyAccount, modelId?: string): void {
  if (account.session) noteSignedIn(account.session)
  const prev = runtimeByAccount.get(account.id)
  const hadIssue = Boolean(prev?.excludedReason || (prev?.consecutiveFailures ?? 0) > 0)
  runtimeByAccount.set(account.id, {
    consecutiveFailures: 0,
    lastSuccessAtMs: Date.now(),
    lastFailureAtMs: prev?.lastFailureAtMs,
  })
  if (hadIssue) {
    addPoolLog('info', `账号 ${account.label || account.id} 恢复正常`, { accountId: account.id, modelId })
  }
}

export function recordAccountOutcome(
  account: LoomyAccount,
  outcome: Exclude<PoolOutcome, 'ok'>,
  message: string,
  opts?: { modelId?: string; retryAfterMs?: number; nowMs?: number },
): { confirmedRejected: boolean } {
  const now = opts?.nowMs ?? Date.now()
  const cur: AccountRuntimeHealth = runtimeByAccount.get(account.id) ?? { consecutiveFailures: 0 }
  cur.consecutiveFailures += 1
  cur.lastFailureAtMs = now
  cur.lastError = message.slice(0, 220)

  if (outcome === 'rejected') {
    const verdict = noteAuthFailure(account.session, now)
    if (verdict === 'expired') {
      cur.excludedReason = 'rejected'
      cur.cooldownUntilMs = undefined
      runtimeByAccount.set(account.id, cur)
      addPoolLog('error', `账号 ${account.label || account.id} 登录态确认失效：${cur.lastError}`, {
        accountId: account.id,
        modelId: opts?.modelId,
      })
      return { confirmedRejected: true }
    }
    // Single transient 401 -> brief 10s cooldown without permanent rejection
    cur.cooldownUntilMs = now + 10_000
    runtimeByAccount.set(account.id, cur)
    addPoolLog('warn', `账号 ${account.label || account.id} 出现疑似鉴权抖动，暂避 10 秒`, {
      accountId: account.id,
      modelId: opts?.modelId,
    })
    return { confirmedRejected: false }
  }

  if (outcome === 'out-of-credit') {
    cur.excludedReason = 'out-of-credit'
    cur.excludedCycleDate = _pure.beijingCycleDate(now)
    cur.cooldownUntilMs = now + 15 * 60_000
    runtimeByAccount.set(account.id, cur)
    addPoolLog('warn', `账号 ${account.label || account.id} 积分已耗尽，已移出当前路由`, {
      accountId: account.id,
      modelId: opts?.modelId,
    })
    return { confirmedRejected: false }
  }

  if (outcome === 'rate-limited') {
    const backoff = opts?.retryAfterMs && opts.retryAfterMs > 0
      ? Math.min(opts.retryAfterMs, 600_000)
      : Math.min(300_000, 30_000 * Math.pow(2, Math.min(cur.consecutiveFailures - 1, 3)))
    cur.excludedReason = 'rate-limited'
    cur.cooldownUntilMs = now + backoff
    runtimeByAccount.set(account.id, cur)
    addPoolLog('warn', `账号 ${account.label || account.id} 触发限流，冷却 ${Math.round(backoff / 1000)}s`, {
      accountId: account.id,
      modelId: opts?.modelId,
    })
    return { confirmedRejected: false }
  }

  if (outcome === 'model-busy') {
    if (opts?.modelId) {
      modelBusyUntil.set(opts.modelId, now + 45_000)
    }
    cur.cooldownUntilMs = now + 4_000
    runtimeByAccount.set(account.id, cur)
    addPoolLog('warn', `模型 ${opts?.modelId || ''} 通道繁忙，短暂避让：${cur.lastError}`, {
      accountId: account.id,
      modelId: opts?.modelId,
    })
    return { confirmedRejected: false }
  }

  // Transient error: brief jittered backoff, never exclude account
  const transientCooldown = Math.min(24_000, 3_000 * cur.consecutiveFailures)
  cur.cooldownUntilMs = now + transientCooldown
  runtimeByAccount.set(account.id, cur)
  addPoolLog('warn', `账号 ${account.label || account.id} 瞬时错误（第 ${cur.consecutiveFailures} 次）：${cur.lastError}`, {
    accountId: account.id,
    modelId: opts?.modelId,
  })
  return { confirmedRejected: false }
}

export function resetAccountHealth(accountId?: string): void {
  if (accountId) {
    runtimeByAccount.delete(accountId)
    addPoolLog('info', `已重置账号 ${accountId} 的健康与冷却状态`, { accountId })
  } else {
    runtimeByAccount.clear()
    modelBusyUntil.clear()
    addPoolLog('info', '已重置全部账号池冷却状态')
  }
}

export function syncAccountCreditHealth(accountId: string, totalCredits: number | undefined, nowMs = Date.now()): void {
  if (typeof totalCredits !== 'number' || !Number.isFinite(totalCredits)) return
  const cur = runtimeByAccount.get(accountId) ?? { consecutiveFailures: 0 }
  if (totalCredits <= 1) {
    cur.excludedReason = 'out-of-credit'
    cur.excludedCycleDate = _pure.beijingCycleDate(nowMs)
    cur.cooldownUntilMs = nowMs + 15 * 60_000
    runtimeByAccount.set(accountId, cur)
  } else if (cur.excludedReason === 'out-of-credit' || cur.excludedReason === 'rejected') {
    cur.excludedReason = undefined
    cur.excludedCycleDate = undefined
    cur.cooldownUntilMs = undefined
    cur.consecutiveFailures = 0
    runtimeByAccount.set(accountId, cur)
  }
}

export async function runWithConcurrency<T>(
  items: readonly T[],
  concurrency: number,
  worker: (item: T) => Promise<void>,
): Promise<void> {
  if (!items.length) return
  const limit = Math.max(1, Math.min(concurrency, items.length))
  let idx = 0
  const workers = Array.from({ length: limit }, async () => {
    while (idx < items.length) {
      const current = items[idx++]
      if (current !== undefined) await worker(current)
    }
  })
  await Promise.all(workers)
}

export async function setActiveAccountSafe(ctx: Context, accountId: string): Promise<void> {
  try {
    const cfg = await readConfig(ctx)
    if (cfg.activeAccountId === accountId) return
    await writeConfig(ctx, { activeAccountId: accountId })
    log('pool failover switched active account', accountId)
  } catch {}
}
