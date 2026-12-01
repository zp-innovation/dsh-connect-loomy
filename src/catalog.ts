import { LOOMY_CATALOG_TTL_MS } from './constants.ts'
import { staticModels, liveModels } from './protocol.ts'

const CATALOG_RETRY_BACKOFF_MS = 30_000

let cachedAt = 0
let lastFailedAt = 0
let cachedModels: Record<string, any> | undefined
let cachedSource: 'remote' | 'fallback' = 'fallback'
let inFlight: Promise<Record<string, any>> | undefined

export function fallbackModels(): Record<string, any> {
  return staticModels()
}

export async function refreshModels(session?: string, force = false): Promise<Record<string, any>> {
  const now = Date.now()
  if (!force && cachedModels) {
    if (cachedSource === 'remote' && now - cachedAt < LOOMY_CATALOG_TTL_MS) return cachedModels
    if (cachedSource === 'fallback' && !session && now - cachedAt < LOOMY_CATALOG_TTL_MS) return cachedModels
    if (lastFailedAt > 0 && now - lastFailedAt < CATALOG_RETRY_BACKOFF_MS) return cachedModels
  }
  if (!session) {
    if (cachedModels && cachedSource === 'remote') return cachedModels
    const fb = fallbackModels()
    cachedModels = fb
    cachedAt = now
    cachedSource = 'fallback'
    return fb
  }
  if (inFlight && !force) return inFlight

  const task = (async () => {
    const fallback = fallbackModels()
    try {
      const live = await liveModels(session, fallback)
      cachedModels = live
      cachedAt = Date.now()
      lastFailedAt = 0
      cachedSource = 'remote'
      return live
    } catch {
      lastFailedAt = Date.now()
      if (cachedModels && cachedSource === 'remote') {
        return cachedModels
      }
      cachedModels = fallback
      cachedAt = Date.now()
      cachedSource = 'fallback'
      return fallback
    }
  })()

  inFlight = task
  try {
    return await task
  } finally {
    if (inFlight === task) inFlight = undefined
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
  lastFailedAt = 0
  cachedModels = undefined
  cachedSource = 'fallback'
  inFlight = undefined
}
