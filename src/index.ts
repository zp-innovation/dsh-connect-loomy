import type { Context } from '@deepseek-ai/cordis'
import type { LlmDiscoveredModel, ModelModality } from '@deepseek-ai/dsh-llm'
import type {} from '@deepseek-ai/dsh-host-webserver'
import { Config, capabilitiesOf, settingsNamespaceOf as implSettingsNamespaceOf } from './config.ts'
import { LOOMY_PLUGIN_NAME, LOOMY_PROVIDER, LOOMY_PROVIDER_NAME } from './constants.ts'
import { createLoomyAdapter } from './adapter.ts'
import { registerRoutes } from './routes.ts'
import { refreshModels } from './catalog.ts'
import { log } from './logger.ts'
import { readConfig } from './store.ts'
import { readAccounts } from './accounts.ts'

export const name = LOOMY_PLUGIN_NAME
export const inject = ['llm', 'settings']
export { Config }
export function settingsNamespaceOf(ctx: unknown): string { return implSettingsNamespaceOf(ctx) }

export function apply(ctx: Context, config: any): void {
  log('apply', { version: '1.0.1', enabled: config?.enabled !== false })
  const adapter = createLoomyAdapter(ctx)
  const settingsNs = implSettingsNamespaceOf(ctx)

  const adapterHandle = ctx.llm.registerAdapter([LOOMY_PROVIDER], adapter)
  const providerHandle = ctx.llm.registerConfigurableProviders([{
    provider: LOOMY_PROVIDER,
    displayName: LOOMY_PROVIDER_NAME,
    settingsNs,
    settingsPath: [],
    declared: false,
  }])
  const discoveryHandle = ctx.llm.registerModelDiscovery(settingsNs, async (request) => {
    if (request?.provider && request.provider !== LOOMY_PROVIDER) return []
    const cfg = await readConfig(ctx)
    if (cfg.enabled === false) return []
    const caps = capabilitiesOf(cfg)
    const active = readAccounts(cfg).find((a) => a.id === cfg.activeAccountId) ?? readAccounts(cfg)[0]
    const models = await refreshModels(active?.session)
    const all = Object.values(models)
    const list = cfg.enabledModelIds?.length
      ? all.filter((m: any) => cfg.enabledModelIds!.includes(m.id))
      : all
    return list.map((m: any): LlmDiscoveredModel => {
      const id = String(m?.id ?? '')
      const imgAllowed = caps.imageModelIds.length ? caps.imageModelIds.includes(id) : Boolean(m?.capabilities?.input?.image)
      const modalities: ModelModality[] = imgAllowed ? ['text', 'image'] : ['text']
      const rawCtx = Number(m?.limit?.context ?? 0)
      const overrideCtx = caps.contextOverrides[id]
      const contextWindow = typeof overrideCtx === 'number' && overrideCtx > 0
        ? (rawCtx > 0 ? Math.min(rawCtx, overrideCtx) : overrideCtx)
        : rawCtx
      const maxTokens = Number(m?.limit?.output ?? 0)
      return {
        id,
        name: String(m?.name || id),
        ...(contextWindow > 0 ? { contextWindow } : {}),
        ...(maxTokens > 0 ? { maxTokens } : {}),
        inputModalities: modalities,
      }
    })
  })

  registerRoutes(ctx)

  const emitModelsUpdated = () => {
    try {
      ;(ctx as any).emit?.('llm/models-updated', LOOMY_PROVIDER)
    } catch {}
  }
  const refresh = () => {
    refreshModels(undefined, true)
      .then(() => emitModelsUpdated())
      .catch((error: any) => log('catalog refresh failed', error?.message ?? error))
  }
  refresh()
  const timer = setInterval(refresh, 10 * 60_000)
  timer.unref?.()

  ctx.on('loader/volatile-update', (event: any) => {
    const path = event?.path ?? event?.key ?? ''
    if (
      typeof path === 'string' &&
      (path.includes('account') || path.includes('enabled') || path.includes('model') || path.includes('Effort') || path.includes('context'))
    ) {
      refresh()
    }
  })

  ctx.effect(() => () => {
    clearInterval(timer)
    adapterHandle?.dispose?.()
    providerHandle?.dispose?.()
    discoveryHandle?.dispose?.()
    log('disposed')
  })
}

export { LOOMY_PLUGIN_NAME, LOOMY_PROVIDER, LOOMY_PROVIDER_NAME }
export { createLoomyAdapter } from './adapter.ts'
export { registerRoutes } from './routes.ts'
export { readConfig, writeConfig } from './store.ts'
export { accountFromSession, readAccounts, upsertAccount, removeAccount, selectAccount } from './accounts.ts'
export * from './types.ts'
