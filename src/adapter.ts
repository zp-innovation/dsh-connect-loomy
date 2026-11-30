import type { Context } from '@deepseek-ai/cordis'
import { LlmAdapter } from '@deepseek-ai/dsh-llm'
import { LOOMY_PROVIDER, LOOMY_PROVIDER_NAME } from './constants.ts'
import { chatFetch, credentialOf, readUsage } from './protocol.ts'
import { discoveryModels } from './catalog.ts'
import { readConfig } from './store.ts'
import { readAccounts } from './accounts.ts'
import type { LoomyAccount } from './types.ts'

const API_URL = 'https://loomyad.xunfei.cn/api/v1/chat/completions'

function activeAccount(cfg: any): LoomyAccount | undefined {
  const accounts = readAccounts(cfg)
  const selected = accounts.find((a) => a.id === cfg.activeAccountId && !a.disabled)
  return selected ?? accounts.find((a) => a.active && !a.disabled)
}

export class LoomyAdapter extends LlmAdapter {
  constructor(private ctx: Context) { super() }

  providerInfo(provider: string): any {
    if (provider !== LOOMY_PROVIDER) throw new Error('unknown provider: ' + provider)
    return { id: LOOMY_PROVIDER, name: LOOMY_PROVIDER_NAME }
  }

  async listModels(_provider: string): Promise<any[]> {
    const cfg = await readConfig(this.ctx)
    const account = activeAccount(cfg)
    const map = await discoveryModels(account?.session)
    if (cfg?.enabledModelIds?.length) {
      const enabled = new Set(cfg.enabledModelIds)
      return Object.values(map).filter((m: any) => enabled.has(m.id))
    }
    return Object.values(map)
  }

  async resolveModel(provider: string, model: string): Promise<any> {
    const found = (await this.listModels(provider)).find((m: any) => m.id === model)
    if (found) return found
    return { provider, id: model, name: model }
  }

  async *stream(options: any): AsyncGenerator<any> {
    const cfg = await readConfig(this.ctx)
    if (cfg.enabled === false) throw new Error('Loomy provider is disabled')
    const account = activeAccount(cfg)
    if (!account) throw Object.assign(new Error('尚未添加 Loomy 账号，请在插件设置中导入会话或短信登录'), { status: 401 })
    const credential = credentialOf(account.session)
    const usage = await readUsage(credential).catch(() => undefined)
    const body: any = {
      model: options.model,
      messages: options.messages || [],
      stream: true,
    }
    if (options.system) body.messages = [{ role: 'system', content: options.system }, ...body.messages]
    if (options.tools?.length) body.tools = options.tools
    if (typeof options.temperature === 'number') body.temperature = options.temperature
    if (typeof options.maxTokens === 'number') body.max_tokens = options.maxTokens
    if (Array.isArray(options.stop) && options.stop.length) body.stop = options.stop
    if (options.reasoningEffort) body.reasoning = { effort: options.reasoningEffort }
    const response = await chatFetch({
      input: API_URL,
      init: { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: options.signal },
      credential,
      session: credential.session,
      usageValue: usage,
    })
    if (!response.ok) {
      const text = await response.text().catch(() => '')
      throw Object.assign(new Error(text || 'Loomy upstream error ' + response.status), { status: response.status })
    }
    const contentType = response.headers.get('content-type') || ''
    if (!contentType.includes('text/event-stream')) {
      const data = await response.json().catch(() => ({}) as any)
      const text = data?.choices?.[0]?.message?.content ?? data?.choices?.[0]?.text
      if (text) yield { type: 'text-delta', index: 0, text: String(text) }
      const usageValue = data?.usage
      if (usageValue) yield { type: 'usage', usage: usageValue }
      yield { type: 'finish', reason: 'stop' }
      return
    }
    const reader = response.body?.getReader()
    if (!reader) throw new Error('upstream returned no stream body')
    const decoder = new TextDecoder()
    let buffer = ''
    let index = 0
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
          const delta = json?.choices?.[0]?.delta || {}
          if (delta.reasoning_content || delta.reasoning) {
            yield { type: 'reasoning-delta', index: 0, text: String(delta.reasoning_content || delta.reasoning) }
          }
          if (delta.content) {
            yield { type: 'text-delta', index: 0, text: String(delta.content) }
          }
          if (json?.usage) yield { type: 'usage', usage: json.usage }
        }
      }
    }
    void index
    yield { type: 'finish', reason: 'stop' }
  }
}

export function createLoomyAdapter(ctx: Context): LlmAdapter {
  return new LoomyAdapter(ctx)
}
