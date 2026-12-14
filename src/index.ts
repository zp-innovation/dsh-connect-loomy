import type { Context } from '@deepseek-ai/cordis'
import type { LlmDiscoveredModel, ModelModality } from '@deepseek-ai/dsh-llm'
import type {} from '@deepseek-ai/dsh-host-webserver'
import { Config, capabilitiesOf, settingsNamespaceOf as implSettingsNamespaceOf, sortModelsByOrder } from './config.ts'
import { LOOMY_PLUGIN_NAME, LOOMY_PROVIDER, LOOMY_PROVIDER_NAME } from './constants.ts'
import { createLoomyAdapter } from './adapter.ts'
import { registerRoutes } from './routes.ts'
import { refreshModels } from './catalog.ts'
import { log } from './logger.ts'
import { readConfig, seedConfig } from './store.ts'
import { pickBestAccountSession } from './pool.ts'
import { buildSnapshot, maintainPoolBackground } from './snapshot.ts'
import { closeTransport } from './protocol.ts'

export const name = LOOMY_PLUGIN_NAME
export const inject = ['llm', 'settings']
export { Config }
export function settingsNamespaceOf(ctx: unknown): string { return implSettingsNamespaceOf(ctx) }

export function apply(ctx: Context, config: any): void {
  seedConfig(ctx, config)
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
    const active = pickBestAccountSession(cfg)
    const models = await refreshModels(active?.session)
    const all = sortModelsByOrder(Object.values(models), cfg.modelOrder)
    const enabledSet = new Set(cfg.enabledModelIds?.map(String) ?? [])
    const list = enabledSet.size > 0
      ? all.filter((m: any) => enabledSet.has(String(m.id)))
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
      ;(ctx as any).emit?.('llm/models-updated', { provider: LOOMY_PROVIDER })
    } catch {}
  }

  let disposed = false
  const refresh = async () => {
    if (disposed) return
    try {
      const cfg = await readConfig(ctx)
      const best = pickBestAccountSession(cfg)
      await refreshModels(best?.session, true)
      emitModelsUpdated()
      void buildSnapshot(ctx, { detail: true }).catch(() => {})
    } catch (error: any) {
      log('catalog refresh failed', error?.message ?? error)
    }
  }
  const catalogTimer = setInterval(() => { void refresh() }, 10 * 60_000)
  catalogTimer.unref?.()

  let maintainTimer: ReturnType<typeof setInterval> | undefined
  let currentIntervalMs = 0
  const scheduleMaintain = async () => {
    if (disposed) return
    try {
      const cfg = await readConfig(ctx)
      const sec = capabilitiesOf(cfg).pollIntervalSec
      const intervalMs = Math.min(3600, Math.max(30, sec)) * 1000
      if (maintainTimer && currentIntervalMs === intervalMs) return
      if (maintainTimer) clearInterval(maintainTimer)
      currentIntervalMs = intervalMs
      maintainTimer = setInterval(() => {
        if (!disposed) void maintainPoolBackground(ctx)
      }, intervalMs)
      maintainTimer.unref?.()
    } catch {}
  }
  void scheduleMaintain()

  const warmSnapshot = () => {
    if (disposed) return
    void buildSnapshot(ctx, { detail: true }).catch((error: any) => {
      log('snapshot warm failed', error?.message ?? error)
    })
  }
  // 等 settings 完成水合后再预热完整快照与目录，避免 t=0ms 时读到空账号列表
  const initTimer = setTimeout(() => {
    if (!disposed) {
      void refresh()
      warmSnapshot()
    }
  }, 200)
  initTimer.unref?.()
  const warmupTimer = setTimeout(() => {
    if (!disposed) {
      void maintainPoolBackground(ctx)
    }
  }, 1800)
  warmupTimer.unref?.()

  ctx.on('loomy/config-updated', () => {
    void scheduleMaintain()
  })

  ctx.on('loader/volatile-update', (event: any) => {
    const path = event?.path ?? event?.key ?? ''
    if (
      typeof path === 'string' &&
      (path.includes('account') || path.includes('enabled') || path.includes('model') || path.includes('Effort') || path.includes('context'))
    ) {
      void refresh()
    }
    if (typeof path === 'string' && (path.includes('poll') || path.includes('Checkin') || path.includes('Claim'))) {
      void scheduleMaintain()
    }
  })

  ctx.effect(() => () => {
    disposed = true
    clearTimeout(initTimer)
    clearTimeout(warmupTimer)
    clearInterval(catalogTimer)
    if (maintainTimer) clearInterval(maintainTimer)
    adapterHandle?.dispose?.()
    providerHandle?.dispose?.()
    discoveryHandle?.dispose?.()
    void closeTransport()
    log('disposed')
  })
}

export { LOOMY_PLUGIN_NAME, LOOMY_PROVIDER, LOOMY_PROVIDER_NAME }
export { createLoomyAdapter } from './adapter.ts'
export { registerRoutes } from './routes.ts'
export { readConfig, writeConfig } from './store.ts'
export { accountFromSession, readAccounts, upsertAccount, removeAccount, selectAccount } from './accounts.ts'
export * from './types.ts'
