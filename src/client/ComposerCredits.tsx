import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { LOOMY_SYNC_EVENT, apiFetch, broadcastSnapshot, readCachedSnapshot, resolveRequestUrl, writeCachedSnapshot } from './LoomyCard.tsx'
import { LOOMY_CARD_CSS } from './styles.ts'
import type { LoomySnapshot } from '../types.ts'

function unwrapVolatile(value: any): any {
  if (value !== null && typeof value === 'object') {
    if (typeof value.get === 'function') return unwrapVolatile(value.get())
    if (Array.isArray(value)) return value.map(unwrapVolatile)
    const out: Record<string, unknown> = {}
    for (const k of Object.keys(value)) out[k] = unwrapVolatile(value[k])
    return out
  }
  return value
}

function selectedProviderOf(projection: unknown): string | undefined {
  const view = projection as { next?: { provider?: unknown }; lastUsed?: { provider?: unknown } } | undefined
  const sel = view?.next ?? view?.lastUsed
  return typeof sel?.provider === 'string' && sel.provider ? sel.provider : undefined
}

function formatComposerCountdown(ms: number, nowMs = Date.now()): string {
  const diff = ms - nowMs
  if (diff <= 0) return '已到期'
  if (diff < 60_000) return '即将到期'
  const mins = Math.round(diff / 60_000)
  if (mins < 60) return `${mins}分钟后到期`
  const hours = Math.max(1, Math.round(diff / 3_600_000))
  return hours < 24 ? `${hours}小时后到期` : `${Math.max(1, Math.round(hours / 24))}天后到期`
}

function accountDotColor(health?: string, current?: boolean): string {
  if (health === 'rejected' || health === 'out-of-credit') return '#d92d20'
  if (health === 'cooling') return '#f59e0b'
  return current ? '#22a06b' : '#71717a'
}

export function ComposerCreditsGate(props: {
  position: 'composer' | 'dock'
  useProjection?: <K extends string>(key: K) => any
  settingsScope?: { getSnapshot(): unknown; subscribe?: (fn: () => void) => () => void }
  onOpenSettings?: () => boolean
}) {
  const { position, useProjection, settingsScope, onOpenSettings } = props
  const [, setRev] = useState(0)
  useEffect(() => settingsScope?.subscribe?.(() => setRev((v) => v + 1)), [settingsScope])

  const projection = useProjection ? useProjection('modelSelection') : undefined
  const provider = selectedProviderOf(projection)
  if (provider !== 'loomy') return null

  const settings = settingsScope ? unwrapVolatile(settingsScope.getSnapshot()) : undefined
  if (settings && settings.showCreditsInMainUi === false) return null
  const wanted = settings?.composerDockPosition === 'dock' ? 'dock' : 'composer'
  if (wanted !== position) return null

  return <ComposerCredits position={position} onOpenSettings={onOpenSettings} />
}

function ComposerCredits(props: { position: 'composer' | 'dock'; onOpenSettings?: () => boolean }) {
  const { position, onOpenSettings } = props
  const [snap, setSnap] = useState<LoomySnapshot | undefined>(() => readCachedSnapshot())
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const rootRef = useRef<HTMLSpanElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null)
  const reqSeq = useRef(0)

  useEffect(() => {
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
  }, [])

  const load = useCallback(async (force = false) => {
    const seq = ++reqSeq.current
    try {
      const res = await fetch(resolveRequestUrl('/plugins/dsh-connect-loomy/snapshot' + (force ? '?detail=1&refresh=1' : '?fast=1')), {
        credentials: 'same-origin',
        headers: { accept: 'application/json' },
      })
      if (!res.ok) return
      const data = (await res.json()) as LoomySnapshot
      if (seq !== reqSeq.current) return
      writeCachedSnapshot(data)
      setSnap(data)
    } catch {}
  }, [])

  useEffect(() => {
    void load(false)
    const sec = snap?.capabilities.pollIntervalSec ?? 300
    const timer = window.setInterval(() => {
      if (!document.hidden) void load(false)
    }, Math.max(30, sec) * 1000)

    const onVis = () => {
      if (!document.hidden) void load(false)
    }
    const onSync = (ev: Event) => {
      const detail = (ev as CustomEvent<LoomySnapshot>).detail
      if (detail) {
        reqSeq.current += 1
        setSnap(detail)
      }
    }
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener(LOOMY_SYNC_EVENT, onSync)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener(LOOMY_SYNC_EVENT, onSync)
    }
  }, [load, snap?.capabilities.pollIntervalSec])

  useEffect(() => {
    if (!open) return
    void load(true)
    const onDown = (e: PointerEvent) => {
      if (
        e.target instanceof Node &&
        !rootRef.current?.contains(e.target) &&
        !panelRef.current?.contains(e.target)
      ) {
        setOpen(false)
      }
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, load])

  useLayoutEffect(() => {
    if (!open) { setPos(null); return }
    const place = () => {
      const r = rootRef.current?.getBoundingClientRect()
      const p = panelRef.current
      if (!r) return
      const w = p?.offsetWidth ?? 284
      const h = p?.offsetHeight ?? 160
      const left = Math.min(Math.max(r.left, 12), window.innerWidth - w - 12)
      const top = Math.min(Math.max(r.top - 8 - h, 48), window.innerHeight - h - 12)
      setPos({ left, top })
    }
    place()
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [open, snap])

  if (snap?.capabilities.showComposerCredits === false) return null
  if (snap && snap.capabilities.composerDockPosition !== position) return null

  const poolTotal = snap?.accounts.length
    ? snap.accounts.reduce((sum, acc) => {
        const val = acc.credits?.total ?? (acc.current ? snap.credits?.total : undefined)
        return sum + (typeof val === 'number' && Number.isFinite(val) ? val : 0)
      }, 0)
    : snap?.credits?.total
  const hasAnyCredits = Boolean(snap?.credits) || Boolean(snap?.accounts.some((a) => a.credits))
  const valueText = hasAnyCredits && typeof poolTotal === 'number' ? poolTotal.toLocaleString() : '—'
  const nowMs = Date.now()
  const expiringRows = (snap?.accounts ?? [])
    .map((acc) => {
      const c = acc.credits ?? (acc.current ? snap?.credits : undefined)
      const resetMs = c?.nearestExpiryMs ?? (c?.dailyResetAt ? Date.parse(c.dailyResetAt) : NaN)
      const daily = c?.daily ?? 0
      return {
        id: acc.id,
        name: acc.label || acc.maskedPhone || acc.id,
        daily,
        expMs: daily > 0 && Number.isFinite(resetMs) ? resetMs : undefined,
      }
    })
    .filter((r) => r.expMs !== undefined && r.daily > 0)
    .sort((a, b) => (a.expMs! !== b.expMs! ? a.expMs! - b.expMs! : b.daily - a.daily))
  const earliestRow = expiringRows[0]

  const switchTo = async (id: string) => {
    setBusy(true)
    try {
      const res = await apiFetch<{ snapshot?: LoomySnapshot }>('/accounts/select', {
        method: 'POST',
        body: JSON.stringify({ id }),
      })
      if (res?.snapshot) {
        reqSeq.current += 1
        setSnap(res.snapshot)
        broadcastSnapshot(res.snapshot)
      } else {
        await load(true)
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <span ref={rootRef} className="dsm-loomy-composer-credits">
      <button
        type="button"
        className="dsm-loomy-composer-trigger"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        Loomy · {valueText}
      </button>
      {open && typeof document !== 'undefined' ? createPortal(
        <div
          ref={panelRef}
          className="dsm-loomy-composer-panel"
          style={pos ?? { visibility: 'hidden', left: 0, top: 0 }}
          role="dialog"
          aria-label="Loomy 积分"
        >
          <div className="dsm-loomy-composer-head">
            <span className="dsm-loomy-composer-title">Loomy 积分</span>
            <div className="dsm-loomy-row">
              <button
                type="button"
                className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
                disabled={busy}
                onClick={() => { setBusy(true); void load(true).finally(() => setBusy(false)) }}
              >
                {busy ? '刷新中' : '刷新'}
              </button>
              {onOpenSettings ? (
                <button
                  type="button"
                  className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
                  onClick={() => { onOpenSettings(); setOpen(false) }}
                >
                  设置
                </button>
              ) : null}
            </div>
          </div>

          {snap && snap.accounts.length > 1 && hasAnyCredits ? (
            <div className="dsm-loomy-composer-total">
              账号池合计可用：{valueText} 积分
            </div>
          ) : null}
          {earliestRow?.expMs ? (
            <div className="dsm-loomy-composer-total" style={{ color: '#f59e0b' }}>
              先到期 {earliestRow.name} · {earliestRow.daily.toLocaleString()}（{formatComposerCountdown(earliestRow.expMs, nowMs)}）
            </div>
          ) : null}

          {snap?.accounts.length ? (
            <table className="dsm-loomy-composer-table">
              <thead>
                <tr>
                  <th>账号</th>
                  <th className="dsm-loomy-composer-num">积分</th>
                </tr>
              </thead>
              <tbody>
                {snap.accounts.map((acc) => {
                  const cred = acc.credits ?? (acc.current ? snap.credits : undefined)
                  return (
                    <tr key={acc.id}>
                      <td>
                        <button
                          type="button"
                          className="dsm-loomy-composer-switch"
                          disabled={busy || acc.current}
                          onClick={() => { void switchTo(acc.id) }}
                        >
                          <span
                            className="dsm-loomy-dot"
                            style={{ background: accountDotColor(acc.health, acc.current) }}
                          />
                          <span>
                            <span>{acc.label || acc.maskedPhone || acc.id}{acc.current ? ' · 当前' : ''}</span>
                            {cred ? (
                              <div className="dsm-loomy-composer-sub">
                                今日 {cred.daily.toLocaleString()}
                                {cred.daily > 0 && (cred.nearestExpiryMs || cred.dailyResetAt)
                                  ? ` (${formatComposerCountdown(cred.nearestExpiryMs ?? Date.parse(cred.dailyResetAt!), nowMs)})`
                                  : ''}
                                {' · '}永久 {cred.permanent.toLocaleString()}
                              </div>
                            ) : null}
                          </span>
                        </button>
                      </td>
                      <td className="dsm-loomy-composer-num">
                        {cred ? cred.total.toLocaleString() : '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          ) : (
            <p className="dsm-loomy-sub">尚未添加 Loomy 账号</p>
          )}
        </div>,
        document.body,
      ) : null}
    </span>
  )
}
