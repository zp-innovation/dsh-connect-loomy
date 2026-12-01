import type { Context } from '@deepseek-ai/cordis'
import { settingsNamespaceOf } from './config.ts'
import type { LoomyConfigShape } from './types.ts'

export interface SettingsLike {
  describe?(): Array<{ ns?: string; value?: unknown; revision?: unknown }>
  update?(ns: string, patch: Record<string, unknown>, expectedRevision?: unknown): Promise<void> | void
  mutate?(ns: string, opsOrUpdater: unknown, expectedRevision?: unknown): Promise<void> | void
  get?(key: string): Promise<unknown> | unknown
  set?(key: string, value: unknown): Promise<void> | void
  [key: string]: unknown
}

const memoryByCtx = new WeakMap<object, LoomyConfigShape>()
const writeQueueByCtx = new WeakMap<object, Promise<void>>()

export function settingsOf(ctx: Context): SettingsLike | undefined {
  const settings = (ctx as any)?.settings
  return settings && typeof settings === 'object' ? settings as SettingsLike : undefined
}

export function seedConfig(ctx: Context, config: unknown): void {
  if (ctx && typeof ctx === 'object' && config && typeof config === 'object') {
    memoryByCtx.set(ctx as object, config as LoomyConfigShape)
  }
}

function fromContextConfig(ctx: Context): LoomyConfigShape | undefined {
  try {
    const fiberCfg = (ctx as any)?.fiber?.entry?.options?.config
    if (fiberCfg && typeof fiberCfg === 'object') return fiberCfg as LoomyConfigShape
  } catch {}
  try {
    const raw = (ctx as any)?.config
    if (raw && typeof raw === 'object') return raw as LoomyConfigShape
  } catch {}
  return undefined
}

function cleanPatch(input: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(input)) {
    if (v === undefined) out[k] = ''
    else out[k] = v
  }
  return out
}

export async function readConfig(ctx: Context): Promise<LoomyConfigShape> {
  const ns = settingsNamespaceOf(ctx)
  const settings = settingsOf(ctx)
  if (settings && typeof settings.describe === 'function') {
    try {
      const row = settings.describe().find((item) => item?.ns === ns)
      if (row?.value && typeof row.value === 'object') return row.value as LoomyConfigShape
    } catch {}
  }
  if (settings && typeof settings.get === 'function') {
    try {
      const value = await settings.get(ns)
      if (value && typeof value === 'object') return value as LoomyConfigShape
    } catch {}
  }
  return memoryByCtx.get(ctx as object) ?? fromContextConfig(ctx) ?? {}
}

async function applyWriteConfig(
  ctx: Context,
  patch: Partial<LoomyConfigShape> | ((old: LoomyConfigShape) => LoomyConfigShape),
): Promise<void> {
  const ns = settingsNamespaceOf(ctx)
  const settings = settingsOf(ctx)
  const old = await readConfig(ctx)
  const nextObj = typeof patch === 'function' ? patch(old) : { ...old, ...patch }
  const patchObj = typeof patch === 'function' ? nextObj : patch

  if (settings && typeof settings.update === 'function') {
    const safePatch: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(patchObj)) {
      if (value === undefined) {
        if (key === 'activeAccountId') safePatch[key] = ''
      } else {
        safePatch[key] = value
      }
    }
    await settings.update(ns, safePatch)
    memoryByCtx.set(ctx as object, nextObj)
    return
  }

  if (settings && typeof patch === 'function' && typeof settings.mutate === 'function') {
    await settings.mutate(ns, (cur: any) => patch((cur && typeof cur === 'object' ? cur : {}) as LoomyConfigShape))
    memoryByCtx.set(ctx as object, nextObj)
    return
  }

  if (settings && typeof settings.set === 'function') {
    await settings.set(ns, cleanPatch(nextObj as Record<string, unknown>))
    memoryByCtx.set(ctx as object, nextObj)
    return
  }

  throw new Error('DSH settings 服务不支持写入')
}

export function writeConfig(
  ctx: Context,
  patch: Partial<LoomyConfigShape> | ((old: LoomyConfigShape) => LoomyConfigShape),
): Promise<void> {
  const key = (ctx as unknown as object) || {}
  const prev = writeQueueByCtx.get(key) ?? Promise.resolve()
  const next = prev.catch(() => {}).then(() => applyWriteConfig(ctx, patch))
  writeQueueByCtx.set(key, next)
  return next
}
