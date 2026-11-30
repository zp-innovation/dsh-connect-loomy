import { randomUUID } from 'node:crypto'
import { log } from './logger.ts'
import type { LoomyAccount, LoomyConfigShape } from './types.ts'

export function normalizeSession(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

export function accountId(session: string): string {
  let hash = 2166136261
  for (let i = 0; i < session.length; i++) {
    hash ^= session.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}

export function accountFromSession(session: string, extra: Partial<LoomyAccount> = {}): LoomyAccount {
  const clean = normalizeSession(session)
  if (!clean) throw new Error('session 不能为空')
  return {
    id: accountId(clean),
    label: extra.label || extra.phone || clean.slice(0, 6) + '…' + clean.slice(-4),
    session: clean,
    phone: extra.phone,
    userid: extra.userid,
    active: true,
    createdAt: Date.now(),
    ...extra,
  }
}

export function readAccounts(config: LoomyConfigShape): LoomyAccount[] {
  return Array.isArray(config.accounts) ? config.accounts.filter((a) => a && typeof a.session === 'string' && a.session) : []
}

export function upsertAccount(config: LoomyConfigShape, account: LoomyAccount): LoomyAccount[] {
  const list = readAccounts(config)
  const at = list.findIndex((a) => a.session === account.session || a.id === account.id)
  if (at < 0) list.push(account)
  else list[at] = { ...list[at], ...account }
  log('account upsert', account.id, account.label)
  return list
}

export function removeAccount(config: LoomyConfigShape, id: string): LoomyAccount[] {
  return readAccounts(config).filter((a) => a.id !== id)
}

export function selectAccount(config: LoomyConfigShape, id: string): string {
  const list = readAccounts(config)
  if (!list.some((a) => a.id === id)) throw new Error('账号不存在')
  log('account selected', id)
  return id
}
