import { createElement as h, useEffect, useState } from 'react'
import type { Context } from '@deepseek-ai/cordis'

export const name = 'dsh-connect-loomy'
export const inject = ['slots', 'locale']

export const CSS = [
  '.dsm-loomy-page{display:flex;flex-direction:column;gap:16px;padding:16px 0;color:var(--dsw-alias-label-primary,#e6e6e6)}',
  '.dsm-loomy-page-head{display:flex;align-items:center;gap:12px}',
  '.dsm-loomy-page-title{font-size:16px;font-weight:600}',
  '.dsm-loomy-page-desc{font-size:12px;color:var(--dsw-alias-label-tertiary,#999)}',
  '.dsm-loomy-panel{border:1px solid var(--dsw-alias-border-l2,#36373b);background:var(--dsw-alias-bg-layer-3,#202126);border-radius:12px;padding:14px}',
  '.dsm-loomy-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:8px}',
  '.dsm-loomy-input{font:inherit;background:var(--dsw-alias-bg-layer-1,#17181b);color:inherit;border:1px solid var(--dsw-alias-border-l2,#36373b);border-radius:8px;padding:7px 10px}',
  '.dsm-loomy-btn{appearance:none;font:inherit;cursor:pointer;border:1px solid var(--dsw-alias-border-l2,#36373b);border-radius:8px;padding:6px 12px;background:transparent;color:inherit}',
  '.dsm-loomy-btn-primary{background:var(--dsw-alias-label-primary,#e6e6e6);color:var(--dsw-alias-bg-layer-3,#202126)}',
  '.dsm-loomy-list{list-style:none;margin:8px 0 0;padding:0;display:flex;flex-direction:column;gap:6px}',
  '.dsm-loomy-list li{display:flex;align-items:center;justify-content:space-between;gap:8px;border:1px solid var(--dsw-alias-border-l2,#36373b);border-radius:8px;padding:8px 10px}',
  '.dsm-loomy-muted{color:var(--dsw-alias-label-tertiary,#999);font-size:12px}',
  '.dsm-loomy-error{color:var(--dsw-alias-state-error-primary,#c33);font-size:12px}',
  '.dsm-loomy-code{font-family:var(--dsw-alias-font-mono,monospace);font-size:11px;white-space:pre-wrap;max-height:180px;overflow:auto}',
  ''].join('\n')

const NS = 'settings.loomy'
const zh: Record<string, string> = {
  'nav.panel': 'Loomy',
  'title': 'Loomy · 讯飞聚合',
  'desc': '导入 Loomy 会话或短信登录，在 DSH 中使用讯飞聚合模型、积分与签到。',
  'accounts': '账号池', 'models': '模型目录', 'credits': '积分', 'logs': '日志',
  'refresh': '刷新', 'import': '导入会话', 'desktop': '读取桌面登录态', 'send': '发送验证码',
  'login': '登录并添加', 'select': '选用', 'remove': '移除', 'checkin': '签到',
  'session': '会话 session', 'phone': '手机号', 'code': '验证码', 'msgid': 'msgid',
  'loading': '加载中…', 'noAccounts': '暂无账号', 'saved': '已保存',
}
const en: Record<string, string> = {
  'nav.panel': 'Loomy',
  'title': 'Loomy · iFlytek Aggregation',
  'desc': 'Import a Loomy session or sign in by SMS to use iFlytek aggregate models, credits and check-in in DSH.',
  'accounts': 'Accounts', 'models': 'Models', 'credits': 'Credits', 'logs': 'Logs',
  'refresh': 'Refresh', 'import': 'Import session', 'desktop': 'Read desktop sign-in', 'send': 'Send code',
  'login': 'Sign in & add', 'select': 'Use', 'remove': 'Remove', 'checkin': 'Check in',
  'session': 'Session', 'phone': 'Phone', 'code': 'Code', 'msgid': 'msgid',
  'loading': 'Loading…', 'noAccounts': 'No accounts', 'saved': 'Saved',
}

const BASE = '/plugins/dsh-connect-loomy'
async function api(path: string, init?: RequestInit): Promise<any> {
  const response = await fetch(BASE + path, {
    ...init,
    headers: { 'content-type': 'application/json', ...(init?.headers || {}) },
  })
  const text = await response.text()
  let body: any = {}
  try { body = text ? JSON.parse(text) : {} } catch { body = { error: text } }
  if (!response.ok || body.error) throw new Error(body.error || `HTTP ${response.status}`)
  return body
}

function field(value: string, setValue: (v: string) => void, placeholder: string, key: string) {
  return h('input', { key, className: 'dsm-loomy-input', value, placeholder, onChange: (e: any) => setValue(e.target.value) })
}
function button(label: string, onClick: () => void, primary = false, key = label) {
  return h('button', { key, className: 'dsm-loomy-btn' + (primary ? ' dsm-loomy-btn-primary' : ''), onClick }, label)
}

function LoomyPage() {
  const [status, setStatus] = useState<any>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState(false)
  const [session, setSession] = useState('')
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')
  const [msgid, setMsgid] = useState('')
  const [models, setModels] = useState<any[]>([])
  const [logs, setLogs] = useState<string[]>([])

  async function run(action: () => Promise<any>, ok?: string) {
    setError(false); setMessage(zh.loading)
    try { const result = await action(); if (ok) setMessage(ok); return result }
    catch (e: any) { setError(true); setMessage(e?.message || String(e)); return undefined }
  }
  async function refresh() {
    await run(async () => {
      const s = await api('/status')
      setStatus(s)
      const m = await api('/models')
      setModels(m.models || [])
      const l = await api('/logs?limit=50')
      setLogs(l.lines || [])
    })
  }
  useEffect(() => { void refresh() }, [])

  const accounts = status?.accounts || []
  const accountRows = accounts.length
    ? accounts.map((a: any) => h('li', { key: a.id },
        h('span', {}, (a.label || a.id) + (a.id === status?.activeAccountId ? ' ✓' : '')),
        h('span', { className: 'dsm-loomy-row' },
          button(zh.select, async () => { await run(() => api('/accounts/select', { method: 'POST', body: JSON.stringify({ id: a.id }) }), zh.saved); await refresh() }, false, 'select-' + a.id),
          button(zh.remove, async () => { await run(() => api('/accounts/remove', { method: 'POST', body: JSON.stringify({ id: a.id }) }), zh.saved); await refresh() }, false, 'remove-' + a.id),
        ),
      ))
    : [h('li', { key: 'empty', className: 'dsm-loomy-muted' }, zh.noAccounts)]

  return h('div', { className: 'dsm-loomy-page' },
    h('style', { key: 'css' }, CSS),
    h('div', { className: 'dsm-loomy-page-head' },
      h('div', {},
        h('div', { className: 'dsm-loomy-page-title' }, zh.title),
        h('div', { className: 'dsm-loomy-page-desc' }, zh.desc),
      ),
      button(zh.refresh, () => void refresh()),
    ),
    h('div', { className: 'dsm-loomy-panel' },
      h('strong', {}, zh.accounts),
      h('div', { className: 'dsm-loomy-row' },
        field(session, setSession, zh.session, 'session'),
        button(zh.import, async () => { await run(async () => { await api('/accounts/import', { method: 'POST', body: JSON.stringify({ session }) }); setSession('') }, zh.saved); await refresh() }, true, 'import'),
        button(zh.desktop, async () => { await run(() => api('/accounts/desktop', { method: 'POST', body: '{}' }), zh.saved); await refresh() }, false, 'desktop'),
        button(zh.checkin, async () => { const r = await run(() => api('/checkin', { method: 'POST', body: '{}' })); if (r) setMessage('checkin: ' + r.outcome) }, false, 'checkin'),
      ),
      h('div', { className: 'dsm-loomy-row' },
        field(phone, setPhone, zh.phone, 'phone'),
        field(code, setCode, zh.code, 'code'),
        field(msgid, setMsgid, zh.msgid, 'msgid'),
        button(zh.send, async () => { const r = await run(() => api('/sms/send', { method: 'POST', body: JSON.stringify({ phone }) })); if (r?.msgid) setMsgid(String(r.msgid)) }, false, 'send'),
        button(zh.login, async () => { await run(() => api('/sms/login', { method: 'POST', body: JSON.stringify({ phone, code, msgid }) }), zh.saved); await refresh() }, false, 'login'),
      ),
      h('ul', { className: 'dsm-loomy-list' }, ...accountRows),
      h('div', { className: error ? 'dsm-loomy-error' : 'dsm-loomy-muted' }, message),
    ),
    h('div', { className: 'dsm-loomy-panel' },
      h('strong', {}, zh.models + ' (' + models.length + ')'),
      h('div', { className: 'dsm-loomy-code' }, models.map((m: any) => String(m.id ?? m.name ?? m)).join('\n')),
    ),
    h('div', { className: 'dsm-loomy-panel' },
      h('strong', {}, zh.logs),
      h('div', { className: 'dsm-loomy-code' }, logs.join('\n')),
    ),
  )
}

function registerLocale(ctx: any): void {
  const locale = ctx?.locale ?? ctx?.get?.('locale')
  if (!locale?.register) return
  try { locale.register(NS, { zh, en }) } catch { try { locale.register({ [NS]: { zh, en } }) } catch {} }
}

function navOf(ctx: any): any {
  return ctx?.get?.('pluginNavigation') ?? ctx?.pluginNavigation ?? ctx?.settingsPlugins
}

export function apply(ctx: Context): void {
  try {
    registerLocale(ctx)
    const nav = navOf(ctx)
    const registerSettingsSection = nav?.registerSettingsSection ?? nav?.registerSettings
    if (typeof registerSettingsSection !== 'function') {
      console.warn('[dsh-connect-loomy] settings section API unavailable; HTTP routes remain active')
      return
    }
    const dispose = registerSettingsSection.call(nav, {
      id: 'dsh-connect-loomy:settings',
      label: () => zh['nav.panel'],
      order: 35,
      render: () => h(LoomyPage),
      detail: true,
    })
    ctx.effect(() => () => dispose?.())
  } catch (error) {
    console.error('[dsh-connect-loomy] client apply failed', error)
  }
}
