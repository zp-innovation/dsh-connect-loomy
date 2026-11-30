import z from '@deepseek-ai/schemastery'
import type { LoomyAccount } from './types.ts'

const accountSchema = z.object({
  id: z.string(),
  label: z.string(),
  session: z.string(),
  phone: z.string().optional(),
  userid: z.string().optional(),
  active: z.boolean().optional(),
  disabled: z.boolean().optional(),
  createdAt: z.number().optional(),
})

export const Config = z.object({
  enabled: z.boolean().default(true),
  accounts: z.array(accountSchema).default([]),
  activeAccountId: z.string().optional(),
  showCreditsInMainUi: z.boolean().default(false),
  autoCheckin: z.boolean().default(false),
  trustedHosts: z.array(z.string()).default([]),
  lastCatalog: z.array(z.any()).default([]),
  enabledModelIds: z.array(z.string()).default([]),
})

export type LoomyConfig = z.infer<typeof Config>

export function settingsNamespaceOf(ctx: unknown): string {
  const id = (ctx as { fiber?: { entry?: { options?: { id?: unknown } } } })?.fiber?.entry?.options?.id
  return typeof id === 'string' && id ? id : 'dsh-connect-loomy'
}

export function publicAccount(account: LoomyAccount): LoomyAccount {
  return { ...account, session: account.session ? '[redacted]' : '' }
}
