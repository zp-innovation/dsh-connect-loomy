import React, { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { LoomySnapshot } from '../types.ts'
import { LOOMY_CARD_CSS } from './styles.ts'
import { PluginIcon } from './PluginIcon.tsx'
import { AccountPanel } from './AccountPanel.tsx'
import { ModelsPanel } from './ModelsPanel.tsx'
import { CapabilitiesPanel } from './CapabilitiesPanel.tsx'
import { DiagPanel } from './DiagPanel.tsx'
import { TasksPanel } from './TasksPanel.tsx'

const BASE_ROUTE = '/plugins/dsh-connect-loomy'
const SNAPSHOT_CACHE_KEY = 'dsh-connect-loomy/snapshot-cache/v1'
const SNAPSHOT_CACHE_MAX_CHARS = 512 * 1024
export const LOOMY_SYNC_EVENT = 'loomy:snapshot-updated'

let memorySnapshot: LoomySnapshot | undefined

export function readCachedSnapshot(): LoomySnapshot | undefined {
  if (memorySnapshot) return memorySnapshot
  try {
    if (typeof window === 'undefined' || !window.localStorage) return undefined
    const raw = window.localStorage.getItem(SNAPSHOT_CACHE_KEY)
    if (!raw) return undefined
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return undefined
    if (!Array.isArray(parsed.accounts) || !parsed.capabilities) return undefined
    memorySnapshot = parsed as LoomySnapshot
    return memorySnapshot
  } catch {
    return undefined
  }
}

export function writeCachedSnapshot(snap: LoomySnapshot): void {
  memorySnapshot = snap
  try {
    if (typeof window === 'undefined' || !window.localStorage) return
    const text = JSON.stringify({ ...snap, logs: [], poolLogs: [], recentFailures: [] })
    if (text.length > SNAPSHOT_CACHE_MAX_CHARS) return
    window.localStorage.setItem(SNAPSHOT_CACHE_KEY, text)
  } catch {}
}

export function mergeSnapshots(prev: LoomySnapshot | undefined, next: LoomySnapshot): LoomySnapshot {
  if (!prev) return next
  const merged: LoomySnapshot = { ...next }
  if (!next.models?.length && prev.models?.length) merged.models = prev.models
  if (!next.visibleModelIds?.length && prev.visibleModelIds?.length) merged.visibleModelIds = prev.visibleModelIds
  if (!next.credits && prev.credits) merged.credits = prev.credits
  if (!next.checkin && prev.checkin) merged.checkin = prev.checkin
  else if (next.checkin && prev.checkin) {
    merged.checkin = {
      ...next.checkin,
      onboarding: next.checkin.onboarding ?? prev.checkin.onboarding,
      inviteCodes: next.checkin.inviteCodes ?? prev.checkin.inviteCodes,
      activated: next.checkin.activated ?? prev.checkin.activated,
    }
  }
  if (Array.isArray(next.accounts) && Array.isArray(prev.accounts)) {
    const prevById = new Map(prev.accounts.map((a) => [a.id, a]))
    merged.accounts = next.accounts.map((acc) => {
      if (acc.credits) return acc
      const old = prevById.get(acc.id)
      return old?.credits ? { ...acc, credits: old.credits } : acc
    })
  }
  return merged
}

export function broadcastSnapshot(snap: LoomySnapshot): void {
  writeCachedSnapshot(snap)
  if (typeof window === 'undefined') return
  try {
    window.dispatchEvent(new CustomEvent(LOOMY_SYNC_EVENT, { detail: snap }))
  } catch {}
}

export function resolveRequestUrl(logical: string): string {
  const base = typeof document !== 'undefined' ? document.baseURI : undefined
  if (!base) return logical
  try {
    const u = new URL(logical.replace(/^\//, ''), base)
    return u.pathname + u.search
  } catch {
    return logical
  }
}

export async function apiFetch<T = any>(subPath: string, init?: RequestInit): Promise<T> {
  const res = await fetch(resolveRequestUrl(`${BASE_ROUTE}${subPath}`), {
    credentials: 'same-origin',
    ...init,
    headers: {
      accept: 'application/json',
      ...(init?.body ? { 'content-type': 'application/json' } : {}),
      ...(init?.headers ?? {}),
    },
  })
  const text = await res.text()
  let data: any
  try { data = text ? JSON.parse(text) : {} } catch { throw new Error(`Invalid response (${res.status})`) }
  if (!res.ok || data?.error) throw new Error(data?.error || `Request failed (${res.status})`)
  return data as T
}

function dotColor(status?: LoomySnapshot['status'], enabled = true): string {
  if (!enabled) return 'var(--dsw-alias-label-dimmed, #71717a)'
  if (status === 'signed-in') return 'var(--dsw-alias-state-success-primary, #22a06b)'
  if (status === 'error') return 'var(--dsw-alias-state-error-primary, #d92d20)'
  return 'var(--dsw-alias-label-dimmed, #71717a)'
}

export function LoomyCard(props: {
  surface?: 'settings' | 'main'
  backToConversation?: () => void
  onSidebarPanelChanged?: (enabled: boolean) => void
}) {
  const [panel, setPanel] = useState<'accounts' | 'models' | 'capabilities' | 'diag' | 'tasks'>('accounts')
  const [snapshot, setSnapshot] = useState<LoomySnapshot | undefined>(() => readCachedSnapshot())
  const [loadErr, setLoadErr] = useState<string | undefined>()
  const [toggling, setToggling] = useState(false)
  const [toast, setToast] = useState<{ id: number; kind: 'ok' | 'error'; text: string } | null>(null)
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const toastSeqRef = useRef(0)
  const mounted = useRef(true)
  const painted = useRef(snapshot !== undefined)
  const snapshotRef = useRef<LoomySnapshot | undefined>(snapshot)
  const mutationEpoch = useRef(0)
  const detailAbortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    mounted.current = true
    if (typeof document !== 'undefined') {
      const cssId = 'dsh-connect-loomy/client.css'
      let tag = document.querySelector(`style[data-plugin-css="${cssId}"]`) as HTMLStyleElement | null
      if (!tag) {
        tag = document.createElement('style')
        tag.dataset.plugin = 'dsh-connect-loomy'
        tag.dataset.pluginCss = cssId
        document.head.appendChild(tag)
      }
      tag.textContent = LOOMY_CARD_CSS
    }
    return () => {
      mounted.current = false
      detailAbortRef.current?.abort()
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    }
  }, [])

  const syncSnapshot = useCallback((snap: LoomySnapshot, opts: { fromMutation?: boolean; broadcast?: boolean } = {}) => {
    if (!mounted.current) return
    if (opts.fromMutation) {
      mutationEpoch.current += 1
      detailAbortRef.current?.abort()
    }
    const merged = opts.fromMutation ? snap : mergeSnapshots(snapshotRef.current, snap)
    painted.current = true
    snapshotRef.current = merged
    writeCachedSnapshot(merged)
    setSnapshot(merged)
    setLoadErr(undefined)
    props.onSidebarPanelChanged?.(merged.capabilities.sidebarPanelEnabled)
    if (opts.broadcast !== false) {
      broadcastSnapshot(merged)
    }
  }, [props.onSidebarPanelChanged])

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current)
      toastTimerRef.current = null
    }
    setToast(null)
  }, [])

  const notify = useCallback((kind: 'ok' | 'error', text: string) => {
    if (!mounted.current || !text) return
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    const id = ++toastSeqRef.current
    setToast({ id, kind, text })
    toastTimerRef.current = setTimeout(() => {
      if (mounted.current) setToast((cur) => (cur?.id === id ? null : cur))
    }, kind === 'error' ? 5500 : 3000)
  }, [])

  const applyMutationSnapshot = useCallback((snap: LoomySnapshot) => {
    syncSnapshot(snap, { fromMutation: true, broadcast: true })
  }, [syncSnapshot])

  // 两段式秒开：先 await /snapshot?fast=1（零上游请求，~1ms），立刻渲染；
  // 再在后台拉 /snapshot?detail=1 补全积分、签到任务与邀请码，永不阻塞 UI。
  const loadSnapshot = useCallback(async (withDetail = true) => {
    const startEpoch = mutationEpoch.current
    try {
      const fast = await apiFetch<LoomySnapshot>('/snapshot?fast=1')
      if (!mounted.current) return
      if (startEpoch === mutationEpoch.current) {
        syncSnapshot(fast, { broadcast: false })
      }
    } catch (e: any) {
      if (mounted.current && !painted.current) {
        setLoadErr(e?.message || String(e))
      }
      return
    }

    if (!withDetail) return
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null
    detailAbortRef.current?.abort()
    detailAbortRef.current = ctrl
    try {
      const data = await apiFetch<LoomySnapshot>('/snapshot?detail=1', {
        ...(ctrl ? { signal: ctrl.signal } : {}),
      })
      if (!mounted.current || startEpoch !== mutationEpoch.current) return
      syncSnapshot(data, { broadcast: true })
    } catch (e: any) {
      if (e?.name === 'AbortError') return
    }
  }, [syncSnapshot])

  useEffect(() => {
    void loadSnapshot(true)
  }, [loadSnapshot])

  useEffect(() => {
    const sec = snapshot?.capabilities.pollIntervalSec ?? 300
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return
      void loadSnapshot(false)
    }, Math.max(30, sec) * 1000)

    const onVisibility = () => {
      if (typeof document !== 'undefined' && !document.hidden) {
        void loadSnapshot(true)
      }
    }
    const onExternalSync = (ev: Event) => {
      const detail = (ev as CustomEvent<LoomySnapshot>).detail
      if (detail && mounted.current) {
        syncSnapshot(detail, { broadcast: false })
      }
    }
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
    if (typeof window !== 'undefined') window.addEventListener(LOOMY_SYNC_EVENT, onExternalSync)
    return () => {
      clearInterval(timer)
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
      if (typeof window !== 'undefined') window.removeEventListener(LOOMY_SYNC_EVENT, onExternalSync)
    }
  }, [snapshot?.capabilities.pollIntervalSec, loadSnapshot, syncSnapshot])

  const toggleEnabled = async (enabled: boolean) => {
    setToggling(true)
    try {
      const snap = await apiFetch<LoomySnapshot>('/toggle', {
        method: 'POST',
        body: JSON.stringify({ enabled }),
      })
      if (mounted.current) applyMutationSnapshot(snap)
    } catch (e: any) {
      if (mounted.current) setLoadErr(e?.message || String(e))
    } finally {
      if (mounted.current) setToggling(false)
    }
  }

  const iconMono = snapshot?.capabilities.iconStyle === 'mono'
  const enabled = snapshot?.enabled !== false

  const innerBody = (
    <div className="dsm-loomy-usage">
      <div className="dsm-loomy-status-bar">
        <div className="dsm-loomy-status-left">
          <span className="dsm-loomy-dot" style={{ background: dotColor(snapshot?.status, enabled) }} />
          <span>
            Loomy · 讯飞聚合
            {snapshot?.activeAccountName ? ` · ${snapshot.activeAccountName}` : ''}
          </span>
          {snapshot?.credits ? (
            <span className="dsm-loomy-badge dsm-loomy-badge-blue">
              可用 {snapshot.credits.total.toLocaleString()} 积分
            </span>
          ) : null}
        </div>
        <label className="dsm-loomy-switch">
          <span>{enabled ? '已启用' : '已停用'}</span>
          <input
            type="checkbox"
            checked={enabled}
            disabled={toggling}
            onChange={(e) => { void toggleEnabled(e.target.checked) }}
          />
        </label>
      </div>

      <div className="dsm-loomy-panels" role="tablist">
        {(
          [
            ['accounts', '账号与积分'],
            ['models', `模型 (${snapshot?.models.length ?? 0})`],
            ['capabilities', '界面与能力'],
            ['diag', '诊断'],
            ['tasks', '任务中心'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={panel === id}
            className="dsm-loomy-panel-tab"
            onClick={() => setPanel(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {loadErr ? <p className="dsm-loomy-error" role="alert">{loadErr}</p> : null}
      {snapshot && !enabled ? (
        <p className="dsm-loomy-off-notice">当前 Loomy 供应商已停用，开启上方开关后可在 DSH 模型选择器中使用。</p>
      ) : null}

      {snapshot ? (
        <>
          <div className="dsm-loomy-panel" role="tabpanel" hidden={panel !== 'accounts'}>
            <AccountPanel snapshot={snapshot} apiFetch={apiFetch} onUpdate={applyMutationSnapshot} onNotify={notify} />
          </div>
          <div className="dsm-loomy-panel" role="tabpanel" hidden={panel !== 'models'}>
            <ModelsPanel snapshot={snapshot} apiFetch={apiFetch} onUpdate={applyMutationSnapshot} onNotify={notify} />
          </div>
          <div className="dsm-loomy-panel" role="tabpanel" hidden={panel !== 'capabilities'}>
            <CapabilitiesPanel
              snapshot={snapshot}
              apiFetch={apiFetch}
              onUpdate={applyMutationSnapshot}
              onSidebarPanelChanged={props.onSidebarPanelChanged}
              onNotify={notify}
            />
          </div>
          <div className="dsm-loomy-panel" role="tabpanel" hidden={panel !== 'diag'}>
            <DiagPanel snapshot={snapshot} />
          </div>
          <div className="dsm-loomy-panel" role="tabpanel" hidden={panel !== 'tasks'}>
            <TasksPanel snapshot={snapshot} apiFetch={apiFetch} onUpdate={applyMutationSnapshot} onNotify={notify} />
          </div>
        </>
      ) : null}
    </div>
  )

  const pageHead = (
    <div className={props.surface === 'settings' ? 'dsm-loomy-page-head dsm-loomy-settings-head' : 'dsm-loomy-page-head'}>
      {props.surface === 'main' && props.backToConversation !== undefined ? (
        <button type="button" className="dsm-loomy-page-back" onClick={props.backToConversation}>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M10 3.5 5.5 8l4.5 4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>返回会话</span>
        </button>
      ) : null}
      <PluginIcon className="dsm-loomy-page-icon" mono={iconMono} />
      <span className="dsm-loomy-page-title">接入使用 Loomy 积分与模型（dsh-connect-loomy）</span>
      <span className="dsm-loomy-page-desc">
        在 DSH 中使用讯飞聚合 Loomy 模型：支持本机客户端一键导入、手机短信登录与多账号智能故障转移、每日签到/新手任务/邀请码、逐模型图片与推理强度配置，以及 Keep-Alive 连接池与链路自愈。
      </span>
    </div>
  )

  return (
    <div className={props.surface === 'settings' ? 'dsm-loomy-page dsm-loomy-settings' : 'dsm-loomy-page'}>
      {pageHead}
      <div className="dsm-loomy-page-body">{innerBody}</div>
      {toast && typeof document !== 'undefined' && document.body
        ? createPortal(
            <div className="dsm-loomy-toast-host" aria-live="polite">
              <div
                key={toast.id}
                role={toast.kind === 'error' ? 'alert' : 'status'}
                className={toast.kind === 'error' ? 'dsm-loomy-toast dsm-loomy-toast-error' : 'dsm-loomy-toast dsm-loomy-toast-ok'}
              >
                <span className="dsm-loomy-toast-icon" aria-hidden="true">
                  {toast.kind === 'error' ? '✕' : '✓'}
                </span>
                <span className="dsm-loomy-toast-text">{toast.text}</span>
                <button
                  type="button"
                  className="dsm-loomy-toast-close"
                  aria-label="关闭提示"
                  onClick={dismissToast}
                >
                  ×
                </button>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  )
}
