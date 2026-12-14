import { readFile } from 'node:fs/promises'
import type { Context } from '@deepseek-ai/cordis'
import { requestImageDimensions } from '@deepseek-ai/dsh-attachment'
import {
  CONTEXT_WINDOW_EXCEEDED_CODE,
  EMPTY_RESPONSE_CODE,
  IMAGE_OFFLOAD_REQUIRED_CODE,
  LlmAdapter,
  LlmError,
  QUOTA_EXCEEDED_CODE,
  ReasoningEffortId,
  ToolCallId,
  isContextWindowExceededError,
  isQuotaExceededError,
  offloadedImageText,
  requestImageHandleText,
  requiredImageOffload,
  resolveImageAttachmentAccess,
  resolveRetryPolicy,
  type GenerateOptions,
  type LlmModelInfo,
  type LlmProviderInfo,
  type LlmResolvedModelInfo,
  type ModelModality,
  type RequestMessage,
  type StreamChunk,
  type TokenUsage,
} from '@deepseek-ai/dsh-llm'
import { LOOMY_PROVIDER, LOOMY_PROVIDER_NAME } from './constants.ts'
import { _pure, chatFetch, credentialOf, readUsage } from './protocol.ts'
import { discoveryModels } from './catalog.ts'
import { readConfig } from './store.ts'
import { capabilitiesOf, sortModelsByOrder } from './config.ts'
import {
  pickBestAccountSession,
  recordAccountOutcome,
  recordAccountSuccess,
  selectPoolCandidates,
  setActiveAccountSafe,
  type PoolOutcome,
} from './pool.ts'
import { recordFailure } from './snapshot.ts'
import { isTimeoutError, isTransientNetworkError, sleepAbortable } from './transport.mjs'
import type { LoomyAccount } from './types.ts'

const API_URL = 'https://loomyad.xunfei.cn/api/v1/chat/completions'
const STREAM_IDLE_TIMEOUT_MS = 180_000
const REQUEST_IMAGE_MAX_PIXELS = 4_194_304
const REQUEST_IMAGE_MAX_BYTES = 1_048_576
const MAX_REQUEST_IMAGE_BYTES = 10 * 1024 * 1024
const MAX_REQUEST_IMAGES = 8

const LOOMY_RETRY_POLICY = resolveRetryPolicy(
  {
    mode: 'normal',
    maxRetries: 4,
    retryableCodes: [EMPTY_RESPONSE_CODE, 'RATE_LIMIT', 'SERVER', 'TIMEOUT', 'TRANSPORT'],
    backoff: {
      initialDelayMs: 600,
      maxDelayMs: 8000,
      jitterRatio: 0.2,
    },
  },
  'dsh-connect-loomy retryPolicy',
)

export function toDshModelInfo(m: any, imageIds?: string[]): LlmModelInfo {
  const id = String(m?.id ?? '')
  const imgAllowed = imageIds ? imageIds.includes(id) : Boolean(m?.capabilities?.input?.image)
  const modalities: ModelModality[] = imgAllowed ? ['text', 'image'] : ['text']
  return {
    provider: LOOMY_PROVIDER,
    id,
    name: String(m?.name || id),
    inputModalities: modalities,
  }
}

export const DSH_EFFORT_ORDER = ['off', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max'] as const

const EFFORT_LABELS: Record<string, string> = {
  off: 'Off',
  minimal: 'Minimal',
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  xhigh: 'Xhigh',
  max: 'Max',
}

export function toDshEffortId(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined
  const norm = raw.trim().toLowerCase()
  if (!norm) return undefined
  return norm === 'none' ? 'off' : norm
}

export function toUpstreamEffortId(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined
  const norm = raw.trim().toLowerCase()
  if (!norm) return undefined
  return norm === 'off' ? 'none' : norm
}

export function effortDisplayName(effortId: string): string {
  const norm = toDshEffortId(effortId) ?? effortId
  return EFFORT_LABELS[norm] ?? `${norm.charAt(0).toUpperCase()}${norm.slice(1)}`
}

export function declaredDshEfforts(m: any): string[] {
  const rawKeys = Object.keys(m?.variants ?? {})
  if (rawKeys.length === 0) return []
  const mapped = Array.from(new Set(rawKeys.map(toDshEffortId).filter((v): v is string => Boolean(v))))
  const ordered = DSH_EFFORT_ORDER.filter((lvl) => mapped.includes(lvl))
  const extras = mapped.filter((lvl) => !ordered.includes(lvl as any))
  return [...ordered, ...extras]
}

export function resolveDefaultDshEffort(m: any, cfg?: any): string | undefined {
  const efforts = declaredDshEfforts(m)
  if (efforts.length === 0) return undefined
  const caps = cfg ? capabilitiesOf(cfg) : undefined
  const id = String(m?.id ?? '')
  const saved = toDshEffortId(caps?.defaultEfforts?.[id])
  if (saved && efforts.includes(saved)) return saved
  const upstreamDefault = toDshEffortId(m?.defaultEffort)
  if (upstreamDefault && efforts.includes(upstreamDefault)) return upstreamDefault
  if (efforts.includes('low')) return 'low'
  return efforts[0]
}

export function toDshResolvedModelInfo(m: any, cfg?: any): LlmResolvedModelInfo {
  const caps = cfg ? capabilitiesOf(cfg) : undefined
  const base = toDshModelInfo(m, caps?.imageModelIds?.length ? caps.imageModelIds : undefined)
  const id = String(m?.id ?? '')
  const rawCtx = Number(m?.limit?.context ?? m?.contextWindow ?? 0)
  const overrideCtx = caps?.contextOverrides?.[id]
  const contextWindow = typeof overrideCtx === 'number' && overrideCtx > 0
    ? (rawCtx > 0 ? Math.min(rawCtx, overrideCtx) : overrideCtx)
    : rawCtx
  const outputLimit = Number(m?.limit?.output ?? m?.maxTokens ?? 0)
  const efforts = declaredDshEfforts(m)
  const defaultEffort = resolveDefaultDshEffort(m, cfg)
  return {
    ...base,
    ...(Number.isFinite(contextWindow) && contextWindow > 0 ? { context: { contextWindow } } : {}),
    ...(Number.isFinite(outputLimit) && outputLimit > 0 ? { defaultMaxTokens: outputLimit } : {}),
    ...(efforts.length > 0
      ? {
          reasoning: {
            efforts: efforts.map((eid) => ({ id: ReasoningEffortId(eid), name: effortDisplayName(eid) })),
            ...(defaultEffort ? { defaultEffort: ReasoningEffortId(defaultEffort) } : {}),
          },
        }
      : {}),
  }
}

function blocksToText(content: unknown): string {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return ''
  const parts: string[] = []
  for (const block of content as any[]) {
    if (!block || typeof block !== 'object') continue
    if (block.type === 'text' && typeof block.text === 'string') {
      parts.push(block.text)
    } else if (block.type === 'image' && block.attachment) {
      parts.push(`[image: ${block.attachment.name || block.attachment.id || 'attachment'}]`)
    } else if (block.type === 'file' && block.attachment) {
      parts.push(`[file: ${block.attachment.name || block.attachment.id || 'attachment'}]`)
    }
  }
  return parts.join('\n')
}

export function toOpenAiMessages(options: Pick<GenerateOptions, 'messages' | 'system'>): any[] {
  const out: any[] = []
  if (typeof options.system === 'string' && options.system.length > 0) {
    out.push({ role: 'system', content: options.system })
  }
  for (const msg of (options.messages ?? []) as RequestMessage[]) {
    if (!msg || typeof msg !== 'object') continue
    if (msg.role === 'system' || msg.role === 'user') {
      const content = blocksToText(msg.content)
      if (msg.role === 'system' && content.length === 0) continue
      out.push({ role: msg.role, content })
      continue
    }
    if (msg.role === 'developer') {
      const content = blocksToText(msg.content)
      if (content.length > 0) out.push({ role: 'system', content })
      continue
    }
    if (msg.role === 'assistant') {
      const blocks = Array.isArray(msg.content) ? msg.content : []
      const textParts: string[] = []
      const toolCalls: any[] = []
      for (const b of blocks as any[]) {
        if (b?.type === 'text' && typeof b.text === 'string') textParts.push(b.text)
        else if (b?.type === 'tool-call') {
          const rawArgs = typeof b.arguments === 'string' ? b.arguments : JSON.stringify(b.arguments ?? {})
          toolCalls.push({
            id: String(b.id),
            type: 'function',
            function: {
              name: String(b.name || ''),
              arguments: rawArgs || '{}',
            },
          })
        }
      }
      const entry: any = { role: 'assistant', content: textParts.join('') || (toolCalls.length ? null : '') }
      if (toolCalls.length) entry.tool_calls = toolCalls
      out.push(entry)
      continue
    }
    if (msg.role === 'tool') {
      const toolCallId = (msg as any).toolCallId ?? (msg as any).source?.callId
      out.push({
        role: 'tool',
        ...(toolCallId ? { tool_call_id: String(toolCallId) } : {}),
        content: blocksToText(msg.content),
      })
    }
  }
  return out
}

async function resolveImageDataUri(
  attachments: any,
  ref: any,
  signal?: AbortSignal,
): Promise<{ dataUri: string; bytes: number; width: number; height: number } | undefined> {
  if (!attachments || !ref) return undefined
  try {
    if (typeof attachments.readImageRequest === 'function') {
      const target = {
        ...requestImageDimensions(ref.width || 1024, ref.height || 1024, REQUEST_IMAGE_MAX_PIXELS),
        maxBytes: REQUEST_IMAGE_MAX_BYTES,
      }
      const ver = await attachments.readImageRequest(ref, target, signal)
      if (ver?.data) {
        const buf = Buffer.from(ver.data)
        const mime = ver.mediaType || ref.mediaType || 'image/jpeg'
        return {
          dataUri: `data:${mime};base64,${buf.toString('base64')}`,
          bytes: buf.byteLength,
          width: ver.width || ref.width || 0,
          height: ver.height || ref.height || 0,
        }
      }
    }
  } catch (err) {
    if (signal?.aborted) throw err
  }
  try {
    if (typeof attachments.imageHostPath === 'function') {
      const hostPath = attachments.imageHostPath(ref)
      if (hostPath) {
        const buf = await readFile(hostPath)
        const mime = ref.mediaType || 'image/png'
        return {
          dataUri: `data:${mime};base64,${buf.toString('base64')}`,
          bytes: buf.byteLength,
          width: ref.width || 0,
          height: ref.height || 0,
        }
      }
    }
  } catch {}
  return undefined
}

async function buildOpenAiMessages(
  ctx: Context,
  options: GenerateOptions,
  supportsImages: boolean,
): Promise<any[]> {
  const messages = (options.messages ?? []) as RequestMessage[]
  const hasImages = supportsImages && messages.some(
    (m) => Array.isArray(m?.content) && m.content.some((b: any) => b?.type === 'image'),
  )
  if (!hasImages) return toOpenAiMessages(options)

  let attachments: any
  try {
    attachments = (ctx as any).get?.('attachments')
  } catch {}
  if (!attachments) return toOpenAiMessages(options)

  const fsSvc = (() => {
    try { return (ctx as any).get?.('fs') } catch { return undefined }
  })()
  const resolveAccess = (ref: any) => {
    try {
      if (fsSvc && typeof fsSvc.processPathFromHostPath === 'function') {
        return resolveImageAttachmentAccess(attachments, (p) => fsSvc.processPathFromHostPath(p), ref)
      }
    } catch {}
    return undefined
  }

  const imageCache = new Map<string, { dataUri: string; bytes: number; width: number; height: number }>()
  for (const m of messages) {
    if (!Array.isArray(m?.content)) continue
    for (const b of m.content as any[]) {
      if (b?.type === 'image' && b.offloaded !== true && b.attachment?.attachmentId) {
        const id = String(b.attachment.attachmentId)
        if (!imageCache.has(id)) {
          const loaded = await resolveImageDataUri(attachments, b.attachment, options.signal)
          if (loaded) imageCache.set(id, loaded)
        }
      }
    }
  }

  if (imageCache.size > 0) {
    const offloadCount = requiredImageOffload(
      messages,
      {
        representation: 'base64',
        maxBytes: MAX_REQUEST_IMAGE_BYTES,
        maxImages: MAX_REQUEST_IMAGES,
      },
      (block: any) => imageCache.get(String(block?.attachment?.attachmentId))?.bytes ?? 0,
    )
    if (offloadCount > 0) {
      throw new LlmError(
        `Loomy 请求包含过多图片，需要卸载最旧的 ${offloadCount} 张图片`,
        IMAGE_OFFLOAD_REQUIRED_CODE,
        { offloadImages: offloadCount },
      )
    }
  }

  const out: any[] = []
  if (typeof options.system === 'string' && options.system.length > 0) {
    out.push({ role: 'system', content: options.system })
  }

  const convertBlocks = (blocks: unknown): any => {
    if (typeof blocks === 'string') return blocks
    if (!Array.isArray(blocks)) return ''
    const parts: any[] = []
    let sawImageUrl = false
    for (const b of blocks as any[]) {
      if (!b || typeof b !== 'object') continue
      if (b.type === 'text' && typeof b.text === 'string' && b.text.length > 0) {
        parts.push({ type: 'text', text: b.text })
      } else if (b.type === 'file' && b.attachment) {
        parts.push({ type: 'text', text: `[file: ${b.attachment.name || b.attachment.id || 'attachment'}]` })
      } else if (b.type === 'image' && b.attachment) {
        if (b.offloaded === true) {
          parts.push({ type: 'text', text: offloadedImageText(b.attachment, resolveAccess(b.attachment)) })
          continue
        }
        const loaded = imageCache.get(String(b.attachment.attachmentId))
        if (!loaded) {
          parts.push({ type: 'text', text: `[image: ${b.attachment.name || b.attachment.id || 'attachment'}]` })
          continue
        }
        sawImageUrl = true
        parts.push({
          type: 'text',
          text: requestImageHandleText(
            b.attachment,
            { width: loaded.width, height: loaded.height },
            resolveAccess(b.attachment),
          ),
        })
        parts.push({
          type: 'image_url',
          image_url: { url: loaded.dataUri },
        })
      }
    }
    if (!sawImageUrl) {
      return parts.map((p) => (p.type === 'text' ? p.text : '')).join('\n')
    }
    return parts
  }

  for (const msg of messages) {
    if (!msg || typeof msg !== 'object') continue
    if (msg.role === 'system' || msg.role === 'user') {
      const content = convertBlocks(msg.content)
      if (msg.role === 'system' && (!content || (typeof content === 'string' && content.length === 0))) continue
      out.push({ role: msg.role, content })
      continue
    }
    if (msg.role === 'developer') {
      const content = blocksToText(msg.content)
      if (content.length > 0) out.push({ role: 'system', content })
      continue
    }
    if (msg.role === 'assistant') {
      const blocks = Array.isArray(msg.content) ? msg.content : []
      const textParts: string[] = []
      const toolCalls: any[] = []
      for (const b of blocks as any[]) {
        if (b?.type === 'text' && typeof b.text === 'string') textParts.push(b.text)
        else if (b?.type === 'tool-call') {
          const rawArgs = typeof b.arguments === 'string' ? b.arguments : JSON.stringify(b.arguments ?? {})
          toolCalls.push({
            id: String(b.id),
            type: 'function',
            function: {
              name: String(b.name || ''),
              arguments: rawArgs || '{}',
            },
          })
        }
      }
      const entry: any = { role: 'assistant', content: textParts.join('') || (toolCalls.length ? null : '') }
      if (toolCalls.length) entry.tool_calls = toolCalls
      out.push(entry)
      continue
    }
    if (msg.role === 'tool') {
      const toolCallId = (msg as any).toolCallId ?? (msg as any).source?.callId
      out.push({
        role: 'tool',
        ...(toolCallId ? { tool_call_id: String(toolCallId) } : {}),
        content: convertBlocks(msg.content),
      })
    }
  }
  return out
}

function mapTokenUsage(raw: any): TokenUsage | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const promptTotal = Number(raw.prompt_tokens ?? raw.inputTokens ?? 0)
  const cacheRead = Number(raw.prompt_tokens_details?.cached_tokens ?? raw.cacheReadTokens ?? 0)
  const outputTokens = Number(raw.completion_tokens ?? raw.outputTokens ?? 0)
  const reasoningTokens = Number(raw.completion_tokens_details?.reasoning_tokens ?? raw.reasoningTokens ?? 0)
  const inputTokens = Math.max(0, promptTotal - (Number.isFinite(cacheRead) ? cacheRead : 0))
  const totalRaw = Number(raw.total_tokens ?? raw.totalTokens ?? promptTotal + outputTokens)
  const usage: TokenUsage = {
    inputTokens: Number.isFinite(inputTokens) ? inputTokens : 0,
    outputTokens: Number.isFinite(outputTokens) ? outputTokens : 0,
    ...(Number.isFinite(totalRaw) && totalRaw > 0 ? { totalTokens: totalRaw } : {}),
    ...(Number.isFinite(cacheRead) && cacheRead > 0 ? { cacheReadTokens: cacheRead } : {}),
    ...(Number.isFinite(reasoningTokens) && reasoningTokens > 0 ? { reasoningTokens } : {}),
  }
  return usage
}

function extractErrorDetails(rawText: string, status?: number): { message: string; code?: string; retryAfterMs?: number } {
  const trimmed = rawText.trim()
  if (!trimmed) return { message: status ? `Loomy 上游返回 HTTP ${status}` : 'Loomy 上游请求失败' }
  try {
    const parsed = JSON.parse(trimmed)
    const errObj = parsed?.error && typeof parsed.error === 'object' ? parsed.error : parsed
    const message = String(errObj?.message || parsed?.desc || parsed?.msg || trimmed).slice(0, 320)
    const code = typeof errObj?.code === 'string' ? errObj.code : typeof parsed?.code === 'string' ? parsed.code : undefined
    const retryAfterSec = Number(errObj?.retry_after ?? parsed?.retry_after)
    const retryAfterMs = Number.isFinite(retryAfterSec) && retryAfterSec > 0 ? Math.round(retryAfterSec * 1000) : undefined
    return { message, code, retryAfterMs }
  } catch {
    return { message: trimmed.slice(0, 320) }
  }
}

interface ClassifiedFailure {
  poolOutcome: Exclude<PoolOutcome, 'ok'>
  failoverEligible: boolean
  llmError: LlmError
  retryAfterMs?: number
}

function classifyFailure(
  error: unknown,
  opts: { status?: number; message?: string; code?: string; retryAfterMs?: number; callerAborted?: boolean },
): ClassifiedFailure {
  if (opts.callerAborted) {
    return {
      poolOutcome: 'error',
      failoverEligible: false,
      llmError: new LlmError('请求已取消', 'ABORTED', { cause: error }),
    }
  }

  const rawMsg = opts.message || (error instanceof Error ? error.message : String(error ?? 'Loomy 上游错误'))
  const status = opts.status ?? (error as any)?.status
  const code = opts.code ?? (error as any)?.code

  if (
    status === 413 ||
    isContextWindowExceededError(rawMsg) ||
    /上下文超出长度限制|context_length_exceeded|maximum context length|prompt is too long|too many tokens/i.test(rawMsg)
  ) {
    return {
      poolOutcome: 'error',
      failoverEligible: false,
      llmError: new LlmError(rawMsg, CONTEXT_WINDOW_EXCEEDED_CODE, {
        ...(status && status >= 100 && status <= 599 ? { status } : {}),
        cause: error,
      }),
    }
  }

  if (
    status === 401 ||
    status === 403 ||
    _pure.isAuthErrorCode(code || '') ||
    (error as any)?.signIn === 'expired'
  ) {
    return {
      poolOutcome: 'rejected',
      failoverEligible: true,
      llmError: new LlmError(rawMsg, 'AUTH', {
        ...(status && status >= 100 && status <= 599 ? { status } : { status: 401 }),
        cause: error,
      }),
    }
  }

  if (_pure.looksLikeInsufficientPoints(rawMsg) || isQuotaExceededError(rawMsg)) {
    return {
      poolOutcome: 'out-of-credit',
      failoverEligible: true,
      llmError: new LlmError(rawMsg, QUOTA_EXCEEDED_CODE, { status: 429, cause: error }),
    }
  }

  if (status === 429 || code === 'rate_limited') {
    const busy = /模型服务当前繁忙|model.?busy|overloaded/i.test(rawMsg)
    return {
      poolOutcome: busy ? 'model-busy' : 'rate-limited',
      failoverEligible: true,
      retryAfterMs: opts.retryAfterMs,
      llmError: new LlmError(rawMsg, 'RATE_LIMIT', {
        status: 429,
        ...(opts.retryAfterMs ? { providerRetryAfterMs: opts.retryAfterMs } : {}),
        cause: error,
      }),
    }
  }

  if (status === 504 || code === 'upstream_timeout' || isTimeoutError(error)) {
    return {
      poolOutcome: 'error',
      failoverEligible: true,
      llmError: new LlmError(rawMsg, 'TIMEOUT', { status: 504, cause: error }),
    }
  }

  if (status === 503 || status === 502 || status === 500 || code === 'upstream_unavailable') {
    const busy = /no_provider_error|模型服务当前繁忙|temporarily unavailable|overloaded/i.test(rawMsg)
    return {
      poolOutcome: busy ? 'model-busy' : 'error',
      failoverEligible: true,
      llmError: new LlmError(rawMsg, 'SERVER', { status: status ?? 503, cause: error }),
    }
  }

  if (isTransientNetworkError(error)) {
    return {
      poolOutcome: 'error',
      failoverEligible: true,
      llmError: new LlmError(rawMsg, 'TRANSPORT', { cause: error }),
    }
  }

  if (status === 400 || status === 422) {
    return {
      poolOutcome: 'error',
      failoverEligible: false,
      llmError: new LlmError(rawMsg, 'INVALID_REQUEST', { status, cause: error }),
    }
  }

  return {
    poolOutcome: 'error',
    failoverEligible: true,
    llmError: new LlmError(rawMsg, 'SERVER', {
      ...(status && status >= 100 && status <= 599 ? { status } : {}),
      cause: error,
    }),
  }
}

class InBandStreamError extends Error {
  status?: number
  code?: string
  retryAfterMs?: number
  signIn?: string
  constructor(message: string, opts?: { status?: number; code?: string; retryAfterMs?: number; signIn?: string }) {
    super(message)
    this.name = 'InBandStreamError'
    this.status = opts?.status
    this.code = opts?.code
    this.retryAfterMs = opts?.retryAfterMs
    this.signIn = opts?.signIn
  }
}

async function readWithIdleWatchdog<T>(
  reader: ReadableStreamDefaultReader<T>,
  idleMs: number,
  callerSignal?: AbortSignal,
): Promise<ReadableStreamReadResult<T>> {
  if (callerSignal?.aborted) {
    try { await reader.cancel() } catch {}
    throw new LlmError('请求已取消', 'ABORTED')
  }
  let timer: ReturnType<typeof setTimeout> | undefined
  let onAbort: (() => void) | undefined
  try {
    return await Promise.race([
      reader.read(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          void reader.cancel().catch(() => {})
          reject(Object.assign(new Error(`Loomy 流式通道 ${Math.round(idleMs / 1000)} 秒无数据响应`), { name: 'TimeoutError', status: 504 }))
        }, idleMs)
        timer?.unref?.()
        if (callerSignal) {
          onAbort = () => {
            void reader.cancel().catch(() => {})
            reject(new LlmError('请求已取消', 'ABORTED'))
          }
          callerSignal.addEventListener('abort', onAbort, { once: true })
        }
      }),
    ])
  } finally {
    if (timer !== undefined) clearTimeout(timer)
    if (callerSignal && onAbort) callerSignal.removeEventListener('abort', onAbort)
  }
}

export class LoomyAdapter extends LlmAdapter {
  constructor(private ctx: Context) { super() }

  providerInfo(provider: string): LlmProviderInfo {
    if (provider !== LOOMY_PROVIDER) throw new Error('unknown provider: ' + provider)
    return { id: LOOMY_PROVIDER, name: LOOMY_PROVIDER_NAME }
  }

  override providerRetryPolicy(_provider: string) {
    return LOOMY_RETRY_POLICY
  }

  async listModels(_provider: string): Promise<readonly LlmModelInfo[]> {
    const cfg = await readConfig(this.ctx)
    // 供应商停用后必须从模型目录彻底消失：DSH 模型选择器读的是 adapter.listModels()，
    // 不是 registerModelDiscovery()。只靠 discovery 返回 [] 不够，停用号会残留在选择框里。
    if (cfg.enabled === false) return []
    const caps = capabilitiesOf(cfg)
    const account = pickBestAccountSession(cfg)
    const map = await discoveryModels(account?.session)
    const all = sortModelsByOrder(Object.values(map), cfg.modelOrder)
    const enabledSet = new Set(cfg?.enabledModelIds?.map(String) ?? [])
    const filtered = enabledSet.size > 0
      ? all.filter((m: any) => enabledSet.has(String(m.id)))
      : all
    const imgIds = caps.imageModelIds.length ? caps.imageModelIds : undefined
    return filtered.map((m) => toDshModelInfo(m, imgIds))
  }

  async resolveModel(_provider: string, model: string, _signal?: AbortSignal): Promise<LlmResolvedModelInfo> {
    const cfg = await readConfig(this.ctx)
    if (cfg.enabled === false) {
      throw new LlmError('Loomy 供应商已停用，请在设置中重新启用', 'INVALID_CONFIG')
    }
    const account = pickBestAccountSession(cfg)
    const map = await discoveryModels(account?.session)
    const found = map[model] ?? Object.values(map).find((m: any) => m.id === model)
    if (found) return toDshResolvedModelInfo(found, cfg)
    return { provider: LOOMY_PROVIDER, id: model, name: model, inputModalities: ['text'] }
  }

  override async prepareCall(provider: string, model: string, signal?: AbortSignal) {
    const modelInfo = await this.resolveModel(provider, model, signal)
    return {
      model: modelInfo,
      stream: (options: GenerateOptions) => this.streamWithModelInfo(options, modelInfo),
    }
  }

  async *stream(options: GenerateOptions): AsyncGenerator<StreamChunk> {
    const modelInfo = await this.resolveModel(options.provider || LOOMY_PROVIDER, options.model, options.signal)
    yield* this.streamWithModelInfo(options, modelInfo)
  }

  private async *streamWithModelInfo(
    options: GenerateOptions,
    modelInfo: LlmResolvedModelInfo,
  ): AsyncGenerator<StreamChunk> {
    if (options.signal?.aborted) {
      throw new LlmError('请求已取消', 'ABORTED')
    }
    const cfg = await readConfig(this.ctx)
    if (cfg.enabled === false) {
      throw new LlmError('Loomy 供应商已停用，请在设置中重新启用', 'INVALID_CONFIG')
    }
    const caps = capabilitiesOf(cfg)
    const candidates = selectPoolCandidates(cfg, options.model)
    if (!candidates.length) {
      throw new LlmError('尚未添加 Loomy 账号，请在插件设置中导入会话或短信登录', 'MISSING_CREDENTIAL', { status: 401 })
    }
    const maxTry = caps.poolFailoverEnabled ? candidates.length : 1

    const supportsImages = Boolean(modelInfo.inputModalities?.includes('image'))
    const openAiMessages = await buildOpenAiMessages(this.ctx, options, supportsImages)

    const body: any = {
      model: options.model,
      messages: openAiMessages,
      stream: true,
    }
    if (options.tools?.length) {
      body.tools = options.tools.map((t) => ({
        type: 'function',
        function: {
          name: t.name,
          description: t.description,
          parameters: t.parameters,
        },
      }))
    }
    if (typeof options.temperature === 'number') body.temperature = options.temperature
    if (typeof options.maxTokens === 'number') body.max_tokens = options.maxTokens
    if (Array.isArray(options.stop) && options.stop.length) body.stop = options.stop

    const bestSession = candidates[0]?.session
    const modelCatalog = await discoveryModels(bestSession).catch(() => ({} as Record<string, any>))
    const modelEntry = modelCatalog[options.model] ?? Object.values(modelCatalog).find((m: any) => m.id === options.model)
    const effort = toUpstreamEffortId(
      options.reasoningEffort ?? (modelEntry ? resolveDefaultDshEffort(modelEntry, cfg) : caps.defaultEfforts[options.model]),
    )
    if (effort) body.reasoning = { effort }

    const serializedBody = JSON.stringify(body)
    const sessionHeader = (options as any).sessionId ? String((options as any).sessionId) : ''

    let lastLlmError: LlmError | undefined

    for (let i = 0; i < maxTry; i++) {
      const account = candidates[i]!
      if (options.signal?.aborted) {
        throw new LlmError('请求已取消', 'ABORTED')
      }

      let emittedVisible = false
      const credential = _pureCredential(account)
      const usage = await readUsage(credential).catch(() => undefined)

      try {
        const headers: Record<string, string> = { 'content-type': 'application/json' }
        if (sessionHeader) headers['x-loomy-session'] = sessionHeader

        const response = await chatFetch({
          input: API_URL,
          init: {
            method: 'POST',
            headers,
            body: serializedBody,
            signal: options.signal,
          },
          credential,
          session: credential.session,
          usageValue: usage,
        })

        if (!response.ok) {
          const text = await response.text().catch(() => '')
          const details = extractErrorDetails(text, response.status)
          const classified = classifyFailure(undefined, {
            status: response.status,
            message: details.message,
            code: details.code,
            retryAfterMs: details.retryAfterMs,
            callerAborted: options.signal?.aborted,
          })
          throw Object.assign(classified.llmError, { _classified: classified })
        }

        const contentType = (response.headers.get('content-type') || '').toLowerCase()
        if (!contentType.includes('text/event-stream')) {
          const data = await response.json().catch(() => ({}) as any)
          if (data?.error) {
            const msg = String(data.error.message || data.error.msg || 'Loomy 上游返回错误')
            throw new InBandStreamError(msg, {
              status: Number(data.error.status) || 502,
              code: typeof data.error.code === 'string' ? data.error.code : undefined,
              signIn: typeof data.error.signIn === 'string' ? data.error.signIn : undefined,
            })
          }
          const choice = data?.choices?.[0]
          const msg = choice?.message
          let nextIdx = 0
          const reasoning = msg?.reasoning_content ?? msg?.reasoning
          if (reasoning) {
            emittedVisible = true
            yield { type: 'reasoning-delta', index: nextIdx++, text: String(reasoning) }
          }
          const text = msg?.content ?? choice?.text
          if (text) {
            emittedVisible = true
            yield { type: 'text-delta', index: nextIdx++, text: String(text) }
          }
          let hasToolCalls = false
          if (Array.isArray(msg?.tool_calls)) {
            for (const tc of msg.tool_calls) {
              hasToolCalls = true
              emittedVisible = true
              const idx = nextIdx++
              const argsStr = typeof tc?.function?.arguments === 'string'
                ? tc.function.arguments
                : JSON.stringify(tc?.function?.arguments ?? {})
              yield {
                type: 'tool-call-delta',
                index: idx,
                id: ToolCallId(String(tc?.id || `call_${idx}`)),
                name: tc?.function?.name ? String(tc.function.name) : undefined,
                argumentsDelta: argsStr || '{}',
              }
            }
          }
          if (!emittedVisible) {
            throw new LlmError('Loomy 上游返回了空响应（未生成内容）', EMPTY_RESPONSE_CODE)
          }
          recordAccountSuccess(account, options.model)
          if (i > 0 && caps.poolFailoverEnabled) {
            void setActiveAccountSafe(this.ctx, account.id)
          }
          const mappedUsage = mapTokenUsage(data?.usage)
          if (mappedUsage) yield { type: 'usage', usage: mappedUsage }
          const finishReason = choice?.finish_reason === 'length'
            ? { kind: 'max-tokens' as const }
            : hasToolCalls || choice?.finish_reason === 'tool_calls'
              ? { kind: 'tool-calls' as const }
              : { kind: 'stop' as const }
          yield { type: 'finish', reason: finishReason }
          return
        }

        const reader = response.body?.getReader()
        if (!reader) throw new LlmError('Loomy 上游返回空响应流', 'TRANSPORT')
        const decoder = new TextDecoder()
        let buffer = ''
        let nextIdx = 0
        let reasoningIdx: number | undefined
        let textIdx: number | undefined
        const toolIndices = new Map<number, { blockIndex: number; id: string }>()
        let upstreamFinishReason: string | undefined
        let sawDone = false

        const processFrame = (frame: string): StreamChunk[] => {
          const chunks: StreamChunk[] = []
          for (const rawLine of frame.split('\n')) {
            const line = rawLine.trimEnd()
            if (!line || line.startsWith(':')) continue
            if (!line.startsWith('data:')) continue
            const payload = line.slice(5).trim()
            if (!payload) continue
            if (payload === '[DONE]') {
              sawDone = true
              continue
            }
            let json: any
            try { json = JSON.parse(payload) } catch { continue }
            if (json?.error) {
              const msg = String(json.error.message || json.error.msg || 'Loomy 上游流式错误')
              throw new InBandStreamError(msg, {
                status: Number(json.error.status) || undefined,
                code: typeof json.error.code === 'string' ? json.error.code : undefined,
                signIn: typeof json.error.signIn === 'string' ? json.error.signIn : undefined,
              })
            }
            const choice = json?.choices?.[0]
            if (choice?.finish_reason) upstreamFinishReason = String(choice.finish_reason)
            const delta = choice?.delta || {}
            if (delta.reasoning_content || delta.reasoning) {
              if (reasoningIdx === undefined) reasoningIdx = nextIdx++
              emittedVisible = true
              chunks.push({ type: 'reasoning-delta', index: reasoningIdx, text: String(delta.reasoning_content || delta.reasoning) })
            }
            if (delta.content) {
              if (textIdx === undefined) textIdx = nextIdx++
              emittedVisible = true
              chunks.push({ type: 'text-delta', index: textIdx, text: String(delta.content) })
            }
            if (Array.isArray(delta.tool_calls)) {
              for (const tc of delta.tool_calls) {
                const rawIdx = typeof tc?.index === 'number' ? tc.index : 0
                let slot = toolIndices.get(rawIdx)
                if (!slot) {
                  slot = { blockIndex: nextIdx++, id: String(tc?.id || `call_${rawIdx}`) }
                  toolIndices.set(rawIdx, slot)
                } else if (tc?.id) {
                  slot.id = String(tc.id)
                }
                emittedVisible = true
                const argsDelta = typeof tc?.function?.arguments === 'string'
                  ? tc.function.arguments
                  : tc?.function?.arguments !== undefined
                    ? JSON.stringify(tc.function.arguments)
                    : ''
                chunks.push({
                  type: 'tool-call-delta',
                  index: slot.blockIndex,
                  id: ToolCallId(slot.id),
                  ...(tc?.function?.name ? { name: String(tc.function.name) } : {}),
                  argumentsDelta: argsDelta,
                })
              }
            }
            const mappedUsage = mapTokenUsage(json?.usage)
            if (mappedUsage) chunks.push({ type: 'usage', usage: mappedUsage })
          }
          return chunks
        }

        try {
          while (true) {
            const { value, done } = await readWithIdleWatchdog(reader, STREAM_IDLE_TIMEOUT_MS, options.signal)
            if (done) break
            buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n')
            let split
            while ((split = buffer.indexOf('\n\n')) >= 0) {
              const frame = buffer.slice(0, split)
              buffer = buffer.slice(split + 2)
              for (const chunk of processFrame(frame)) yield chunk
            }
          }
          buffer += decoder.decode().replace(/\r\n/g, '\n')
          if (buffer.trim()) {
            for (const chunk of processFrame(buffer)) yield chunk
          }
        } finally {
          try { await reader.cancel() } catch {}
        }

        if (!emittedVisible) {
          throw new LlmError('Loomy 上游返回了空响应（未生成内容）', EMPTY_RESPONSE_CODE)
        }
        if (!sawDone && !upstreamFinishReason) {
          throw new LlmError('Loomy 流式响应提前断开（未收到结束标记）', 'TRANSPORT')
        }

        recordAccountSuccess(account, options.model)
        if (i > 0 && caps.poolFailoverEnabled) {
          void setActiveAccountSafe(this.ctx, account.id)
        }

        const reason = upstreamFinishReason === 'length'
          ? { kind: 'max-tokens' as const }
          : toolIndices.size > 0 || upstreamFinishReason === 'tool_calls'
            ? { kind: 'tool-calls' as const }
            : { kind: 'stop' as const }
        yield { type: 'finish', reason }
        return
      } catch (err: any) {
        if (options.signal?.aborted || err?.code === 'ABORTED') {
          throw err instanceof LlmError ? err : new LlmError('请求已取消', 'ABORTED', { cause: err })
        }
        if (err instanceof LlmError && err.code === IMAGE_OFFLOAD_REQUIRED_CODE) {
          throw err
        }

        if (emittedVisible) {
          // Already streamed partial tokens to caller: do not replay on another account;
          // surface a retryable LlmError so dsh-agent-loop / dsh-llm-retry settles cleanly.
          if (err instanceof LlmError) throw err
          const classified = classifyFailure(err, {
            status: err?.status,
            message: err?.message,
            code: err?.code,
          })
          throw classified.llmError
        }

        let classified: ClassifiedFailure
        if (err?._classified) {
          classified = err._classified
        } else if (err instanceof LlmError && err.code === EMPTY_RESPONSE_CODE) {
          classified = {
            poolOutcome: 'error',
            failoverEligible: true,
            llmError: err,
          }
        } else {
          classified = classifyFailure(err, {
            status: err?.status,
            message: err?.message,
            code: err?.code,
            retryAfterMs: err?.retryAfterMs,
            callerAborted: options.signal?.aborted,
          })
        }

        recordFailure(`${options.model} [${account.label || account.id}]: ${classified.llmError.message}`)
        recordAccountOutcome(account, classified.poolOutcome, classified.llmError.message, {
          modelId: options.model,
          retryAfterMs: classified.retryAfterMs,
        })
        lastLlmError = classified.llmError

        const hasMore = i + 1 < maxTry
        if (!classified.failoverEligible || !hasMore) {
          throw classified.llmError
        }

        const ok = await sleepAbortable(250, options.signal)
        if (!ok) throw new LlmError('请求已取消', 'ABORTED')
      }
    }

    throw lastLlmError ?? new LlmError('Loomy 所有候选账号均请求失败', 'SERVER')
  }
}

function _pureCredential(account: LoomyAccount): any {
  const cred = credentialOf(account.session)
  if (account.dailyQuota) cred.dailyQuota = account.dailyQuota
  if (account.dailyCycleDate) cred.dailyCycleDate = account.dailyCycleDate
  if (account.phone) cred.phone = account.phone
  if (account.userid) cred.accountId = account.userid
  return cred
}

export function createLoomyAdapter(ctx: Context): LlmAdapter {
  return new LoomyAdapter(ctx)
}
