import type { Context } from '@deepseek-ai/cordis'
import {
  LlmAdapter,
  ReasoningEffortId,
  ToolCallId,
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
import { chatFetch, credentialOf, readUsage } from './protocol.ts'
import { discoveryModels } from './catalog.ts'
import { readConfig, writeConfig } from './store.ts'
import { readAccounts } from './accounts.ts'
import { capabilitiesOf } from './config.ts'
import { orderedAccountsForPool, recordFailure } from './snapshot.ts'
import type { LoomyAccount } from './types.ts'

const API_URL = 'https://loomyad.xunfei.cn/api/v1/chat/completions'

function candidateAccounts(cfg: any): LoomyAccount[] {
  const caps = capabilitiesOf(cfg)
  const ordered = orderedAccountsForPool(readAccounts(cfg), caps.poolOrderIds).filter((a) => !a.disabled)
  const idx = ordered.findIndex((a) => a.id === cfg.activeAccountId)
  if (idx <= 0) return ordered
  return [ordered[idx], ...ordered.slice(0, idx), ...ordered.slice(idx + 1)]
}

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
          toolCalls.push({
            id: String(b.id),
            type: 'function',
            function: {
              name: String(b.name || ''),
              arguments: typeof b.arguments === 'string' ? b.arguments : JSON.stringify(b.arguments ?? {}),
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

export class LoomyAdapter extends LlmAdapter {
  constructor(private ctx: Context) { super() }

  providerInfo(provider: string): LlmProviderInfo {
    if (provider !== LOOMY_PROVIDER) throw new Error('unknown provider: ' + provider)
    return { id: LOOMY_PROVIDER, name: LOOMY_PROVIDER_NAME }
  }

  async listModels(_provider: string): Promise<readonly LlmModelInfo[]> {
    const cfg = await readConfig(this.ctx)
    const caps = capabilitiesOf(cfg)
    const account = candidateAccounts(cfg)[0]
    const map = await discoveryModels(account?.session)
    const all = Object.values(map)
    const filtered = cfg?.enabledModelIds?.length
      ? all.filter((m: any) => cfg.enabledModelIds!.includes(m.id))
      : all
    const imgIds = caps.imageModelIds.length ? caps.imageModelIds : undefined
    return filtered.map((m) => toDshModelInfo(m, imgIds))
  }

  async resolveModel(_provider: string, model: string): Promise<LlmResolvedModelInfo> {
    const cfg = await readConfig(this.ctx)
    const account = candidateAccounts(cfg)[0]
    const map = await discoveryModels(account?.session)
    const found = map[model] ?? Object.values(map).find((m: any) => m.id === model)
    if (found) return toDshResolvedModelInfo(found, cfg)
    return { provider: LOOMY_PROVIDER, id: model, name: model, inputModalities: ['text'] }
  }

  async *stream(options: GenerateOptions): AsyncGenerator<StreamChunk> {
    const cfg = await readConfig(this.ctx)
    if (cfg.enabled === false) throw new Error('Loomy provider is disabled')
    const caps = capabilitiesOf(cfg)
    const candidates = candidateAccounts(cfg)
    if (!candidates.length) throw Object.assign(new Error('尚未添加 Loomy 账号，请在插件设置中导入会话或短信登录'), { status: 401 })
    const maxTry = caps.poolFailoverEnabled ? candidates.length : 1

    const body: any = {
      model: options.model,
      messages: toOpenAiMessages(options),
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
    const modelCatalog = await discoveryModels(candidates[0]?.session).catch(() => ({} as Record<string, any>))
    const modelEntry = modelCatalog[options.model] ?? Object.values(modelCatalog).find((m: any) => m.id === options.model)
    const effort = toUpstreamEffortId(
      options.reasoningEffort ?? (modelEntry ? resolveDefaultDshEffort(modelEntry, cfg) : caps.defaultEfforts[options.model]),
    )
    if (effort) body.reasoning = { effort }

    let response: Response | undefined
    let lastErr: Error | undefined
    for (let i = 0; i < maxTry; i++) {
      const account = candidates[i]
      const credential = _pureCredential(account)
      const usage = await readUsage(credential).catch(() => undefined)
      try {
        const res = await chatFetch({
          input: API_URL,
          init: {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(body),
            signal: options.signal,
          },
          credential,
          session: credential.session,
          usageValue: usage,
        })
        if (res.ok) {
          response = res
          if (i > 0 && caps.poolFailoverEnabled) {
            await writeConfig(this.ctx, { activeAccountId: account.id }).catch(() => {})
          }
          break
        }
        const text = await res.text().catch(() => '')
        lastErr = Object.assign(new Error(text || 'Loomy upstream error ' + res.status), { status: res.status })
        recordFailure(`${options.model} [${account.label}]: ${lastErr.message}`)
        const retryable = res.status === 401 || res.status === 403 || res.status === 429 || res.status === 503 || res.status === 504 || text.includes('积分')
        if (!retryable || i + 1 >= maxTry) throw lastErr
      } catch (err: any) {
        lastErr = err instanceof Error ? err : new Error(String(err))
        if (i + 1 >= maxTry) throw lastErr
      }
    }
    if (!response) throw lastErr ?? new Error('Loomy upstream failed')

    const contentType = response.headers.get('content-type') || ''
    if (!contentType.includes('text/event-stream')) {
      const data = await response.json().catch(() => ({}) as any)
      const choice = data?.choices?.[0]
      const msg = choice?.message
      let nextIdx = 0
      const reasoning = msg?.reasoning_content ?? msg?.reasoning
      if (reasoning) yield { type: 'reasoning-delta', index: nextIdx++, text: String(reasoning) }
      const text = msg?.content ?? choice?.text
      if (text) yield { type: 'text-delta', index: nextIdx++, text: String(text) }
      let hasToolCalls = false
      if (Array.isArray(msg?.tool_calls)) {
        for (const tc of msg.tool_calls) {
          hasToolCalls = true
          const idx = nextIdx++
          yield {
            type: 'tool-call-delta',
            index: idx,
            id: ToolCallId(String(tc?.id || `call_${idx}`)),
            name: tc?.function?.name ? String(tc.function.name) : undefined,
            argumentsDelta: typeof tc?.function?.arguments === 'string' ? tc.function.arguments : JSON.stringify(tc?.function?.arguments ?? {}),
          }
        }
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
    if (!reader) throw new Error('upstream returned no stream body')
    const decoder = new TextDecoder()
    let buffer = ''
    let nextIdx = 0
    let reasoningIdx: number | undefined
    let textIdx: number | undefined
    const toolIndices = new Map<number, { blockIndex: number; id: string }>()
    let upstreamFinishReason: string | undefined

    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      let split
      while ((split = buffer.indexOf('\n\n')) >= 0) {
        const frame = buffer.slice(0, split)
        buffer = buffer.slice(split + 2)
        for (const line of frame.split('\n')) {
          const payload = line.startsWith('data:') ? line.slice(5).trim() : ''
          if (!payload || payload === '[DONE]') continue
          let json: any
          try { json = JSON.parse(payload) } catch { continue }
          const choice = json?.choices?.[0]
          if (choice?.finish_reason) upstreamFinishReason = String(choice.finish_reason)
          const delta = choice?.delta || {}
          if (delta.reasoning_content || delta.reasoning) {
            if (reasoningIdx === undefined) reasoningIdx = nextIdx++
            yield { type: 'reasoning-delta', index: reasoningIdx, text: String(delta.reasoning_content || delta.reasoning) }
          }
          if (delta.content) {
            if (textIdx === undefined) textIdx = nextIdx++
            yield { type: 'text-delta', index: textIdx, text: String(delta.content) }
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
              yield {
                type: 'tool-call-delta',
                index: slot.blockIndex,
                id: ToolCallId(slot.id),
                ...(tc?.function?.name ? { name: String(tc.function.name) } : {}),
                argumentsDelta: typeof tc?.function?.arguments === 'string' ? tc.function.arguments : '',
              }
            }
          }
          const mappedUsage = mapTokenUsage(json?.usage)
          if (mappedUsage) yield { type: 'usage', usage: mappedUsage }
        }
      }
    }

    const reason = upstreamFinishReason === 'length'
      ? { kind: 'max-tokens' as const }
      : toolIndices.size > 0 || upstreamFinishReason === 'tool_calls'
        ? { kind: 'tool-calls' as const }
        : { kind: 'stop' as const }
    yield { type: 'finish', reason }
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
