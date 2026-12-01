import z from '@deepseek-ai/schemastery'
import type { LoomyAccount, LoomyCapabilities, LoomyConfigShape } from './types.ts'

const accountSchema = z.object({
  id: z.string().required(),
  label: z.string().required(),
  session: z.string().required(),
  phone: z.string(),
  maskedPhone: z.string(),
  userid: z.string(),
  source: z.string(),
  active: z.boolean(),
  disabled: z.boolean(),
  dailyQuota: z.number(),
  dailyCycleDate: z.string(),
  createdAt: z.number(),
  lastCheckinDate: z.string(),
  lastError: z.string(),
})

export const Config = z.object({
  enabled: z.boolean().default(true).volatile(),
  accounts: z.array(accountSchema).default([]).volatile(),
  activeAccountId: z.string().default('').volatile(),
  showCreditsInMainUi: z.boolean().default(true).volatile(),
  composerDockPosition: z.string().default('composer').volatile(),
  pollIntervalSec: z.number().default(300).volatile(),
  sidebarPanelEnabled: z.boolean().default(false).volatile(),
  iconStyle: z.string().default('color').volatile(),
  autoCheckin: z.boolean().default(false).volatile(),
  autoClaimTasks: z.boolean().default(false).volatile(),
  poolFailoverEnabled: z.boolean().default(true).volatile(),
  prioritizeExpiring: z.boolean().default(false).volatile(),
  poolOrderIds: z.array(z.string()).default([]).volatile(),
  trustedHosts: z.array(z.string()).default([]).volatile(),
  lastCatalog: z.array(z.any()).default([]).volatile(),
  enabledModelIds: z.array(z.string()).default([]).volatile(),
  modelOrder: z.array(z.string()).default([]).volatile(),
  imageModelIds: z.array(z.string()).default([]).volatile(),
  defaultEfforts: z.dict(z.string()).default({}).volatile(),
  contextOverrides: z.dict(z.number()).default({}).volatile(),
})

export type LoomyConfig = LoomyConfigShape

export function capabilitiesOf(cfg: LoomyConfigShape): LoomyCapabilities {
  return {
    showComposerCredits: cfg.showCreditsInMainUi !== false,
    composerDockPosition: cfg.composerDockPosition === 'dock' ? 'dock' : 'composer',
    pollIntervalSec: typeof cfg.pollIntervalSec === 'number' && cfg.pollIntervalSec >= 30 ? cfg.pollIntervalSec : 300,
    sidebarPanelEnabled: cfg.sidebarPanelEnabled === true,
    iconStyle: cfg.iconStyle === 'mono' ? 'mono' : 'color',
    autoCheckin: cfg.autoCheckin === true,
    autoClaimTasks: cfg.autoClaimTasks === true,
    poolFailoverEnabled: cfg.poolFailoverEnabled !== false,
    prioritizeExpiring: cfg.prioritizeExpiring === true,
    poolOrderIds: Array.isArray(cfg.poolOrderIds) ? cfg.poolOrderIds : [],
    imageModelIds: Array.isArray(cfg.imageModelIds) ? cfg.imageModelIds : [],
    defaultEfforts: cfg.defaultEfforts && typeof cfg.defaultEfforts === 'object'
      ? Object.fromEntries(
          Object.entries(cfg.defaultEfforts)
            .filter(([, v]) => typeof v === 'string' && v.trim() !== '')
            .map(([k, v]) => {
              const norm = String(v).trim().toLowerCase()
              return [k, norm === 'none' ? 'off' : norm]
            }),
        )
      : {},
    contextOverrides: cfg.contextOverrides && typeof cfg.contextOverrides === 'object' ? cfg.contextOverrides : {},
  }
}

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


export function sortModelsByOrder<T extends { id: string }>(
  models: readonly T[],
  order?: readonly string[] | null,
): T[] {
  const list = [...models]
  if (!Array.isArray(order) || order.length === 0) return list
  const rank = new Map<string, number>()
  for (let i = 0; i < order.length; i++) {
    const key = String(order[i] ?? '').trim()
    if (key && !rank.has(key)) rank.set(key, i)
  }
  if (rank.size === 0) return list
  return list
    .map((item, idx) => ({
      item,
      idx,
      rank: rank.has(item.id) ? rank.get(item.id)! : Number.MAX_SAFE_INTEGER,
    }))
    .sort((a, b) => (a.rank !== b.rank ? a.rank - b.rank : a.idx - b.idx))
    .map((entry) => entry.item)
}
