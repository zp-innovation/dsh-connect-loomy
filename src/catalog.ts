import { LOOMY_CATALOG_TTL_MS } from './constants.ts'
import { staticModels, liveModels } from './protocol.ts'

let cachedAt = 0
let cachedModels: Record<string, any> | undefined
let cachedSource: 'remote' | 'fallback' = 'fallback'

export function fallbackModels(): Record<string, any> {
  return staticModels()
}

export async function refreshModels(session?: string, force = false): Promise<Record<string, any>> {
  const now = Date.now()
  if (!force && cachedModels && now - cachedAt < LOOMY_CATALOG_TTL_MS) return cachedModels
  const fallback = fallbackModels()
  try {
    const live = session ? await liveModels(session, fallback) : fallback
    cachedModels = live
    cachedAt = now
    cachedSource = session ? 'remote' : 'fallback'
    return live
  } catch {
    cachedSource = 'fallback'
    return fallback
  }
}

export async function discoveryModels(session?: string): Promise<Record<string, any>> {
  return refreshModels(session)
}

export function catalogStatus(): { source: 'remote' | 'fallback'; refreshedAtMs?: number } {
  return {
    source: cachedSource,
    ...(cachedAt > 0 ? { refreshedAtMs: cachedAt } : {}),
  }
}

export function clearCatalogCache(): void {
  cachedAt = 0
  cachedModels = undefined
  cachedSource = 'fallback'
}
