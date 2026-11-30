import type { Context } from '@deepseek-ai/cordis'
import type { LoomyConfigShape } from './types.ts'

const KEY = 'dsh-connect-loomy'

export interface SettingsLike {
  get?(key: string): Promise<unknown> | unknown
  set?(key: string, value: unknown): Promise<void> | void
  mutate?(key: string, updater: (value: any) => any): Promise<void> | void
  [key: string]: unknown
}

export function settingsOf(ctx: Context): SettingsLike | undefined {
  const settings = (ctx as any).settings
  return settings && typeof settings === 'object' ? settings as SettingsLike : undefined
}

export async function readConfig(ctx: Context): Promise<LoomyConfigShape> {
  const settings = settingsOf(ctx)
  if (!settings) return {}
  try {
    const value = typeof settings.get === 'function' ? await settings.get(KEY) : undefined
    return value && typeof value === 'object' ? value as LoomyConfigShape : {}
  } catch {
    return {}
  }
}

export async function writeConfig(ctx: Context, patch: Partial<LoomyConfigShape> | ((old: LoomyConfigShape) => LoomyConfigShape)): Promise<void> {
  const settings = settingsOf(ctx)
  if (!settings) throw new Error('DSH settings 服务不可用')
  if (typeof patch === 'function' && typeof settings.mutate === 'function') {
    await settings.mutate(KEY, (old: any) => patch((old && typeof old === 'object' ? old : {}) as LoomyConfigShape))
    return
  }
  const old = await readConfig(ctx)
  const next = typeof patch === 'function' ? patch(old) : { ...old, ...patch }
  if (typeof settings.set === 'function') await settings.set(KEY, next)
  else throw new Error('DSH settings 服务不支持写入')
}
