import z from '@deepseek-ai/schemastery'
import type { LoomyAccount, LoomyConfigShape } from './types.ts'

const accountSchema = z.object({
  id: z.string().required(),
  label: z.string().required(),
  session: z.string().required(),
  phone: z.string(),
  userid: z.string(),
  active: z.boolean(),
  disabled: z.boolean(),
  dailyQuota: z.number(),
  dailyCycleDate: z.string(),
  createdAt: z.number(),
})

export const Config = z.object({
  enabled: z.boolean().default(true).volatile(),
  accounts: z.array(accountSchema).default([]).volatile(),
  activeAccountId: z.string().default('').volatile(),
  showCreditsInMainUi: z.boolean().default(false).volatile(),
  autoCheckin: z.boolean().default(false).volatile(),
  trustedHosts: z.array(z.string()).default([]).volatile(),
  lastCatalog: z.array(z.any()).default([]).volatile(),
  enabledModelIds: z.array(z.string()).default([]).volatile(),
})

export type LoomyConfig = LoomyConfigShape

export function settingsNamespaceOf(ctx: unknown): string {
  const c = ctx as {
    fiber?: { entry?: { options?: { id?: unknown } } }
    settings?: { describe?: () => Array<{ ns?: unknown }> }
  }
  const id = c?.fiber?.entry?.options?.id
  if (typeof id === 'string' && id) return id
  try {
    const row = c?.settings?.describe?.()?.find?.((r) => String(r?.ns ?? '').includes('loomy'))
    if (typeof row?.ns === 'string' && row.ns) return row.ns
  } catch {}
  return 'dsh-connect-loomy'
}

export function publicAccount(account: LoomyAccount): LoomyAccount {
  return { ...account, session: account.session ? '[redacted]' : '' }
}
