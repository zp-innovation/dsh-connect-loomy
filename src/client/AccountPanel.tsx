import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { LoomyExpiringBatch, LoomySnapshot } from '../types.ts'

function formatNum(n?: number | null): string {
  if (typeof n !== 'number' || !Number.isFinite(n)) return '0'
  return Math.round(n).toLocaleString()
}

function formatReset(iso?: string): string {
  if (!iso) return '次日 00:05'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '次日 00:05'
  return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false })
}

function formatShortClock(ms: number): string {
  const d = new Date(ms)
  if (Number.isNaN(d.getTime())) return ''
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  const hh = String(d.getHours()).padStart(2, '0')
  const mi = String(d.getMinutes()).padStart(2, '0')
  return `${mm}/${dd} ${hh}:${mi}`
}

function formatExpiryFull(ms?: number): string {
  if (!ms || !Number.isFinite(ms)) return '未知'
  const d = new Date(ms)
  if (Number.isNaN(d.getTime())) return '未知'
  return d.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })
}

function formatExpiryCountdown(ms: number, nowMs = Date.now()): string {
  const diff = ms - nowMs
  if (diff <= 0) return '已到期'
  if (diff < 60_000) return '即将到期'
  const mins = Math.round(diff / 60_000)
  if (mins < 60) return `${mins}分钟后到期`
  const hours = diff / 3_600_000
  if (hours < 24) return `${Math.max(1, Math.round(hours))}小时后到期`
  const days = Math.max(1, Math.round(hours / 24))
  return `${days}天后到期`
}

function resolveAccountExpiry(
  acc: LoomySnapshot['accounts'][number],
  fallbackCredits?: LoomySnapshot['credits'],
): {
  credits?: LoomySnapshot['credits'] | NonNullable<LoomySnapshot['accounts'][number]['credits']>
  expiringSoon: number
  nearestExpiryMs?: number
  batches: LoomyExpiringBatch[]
} {
  const c = acc.credits ?? (acc.current ? fallbackCredits : undefined)
  if (!c) return { credits: undefined, expiringSoon: 0, nearestExpiryMs: undefined, batches: [] }
  const daily = typeof c.daily === 'number' ? c.daily : 0
  const fallbackResetMs = c.dailyResetAt ? Date.parse(c.dailyResetAt) : NaN
  const nearestExpiryMs = c.nearestExpiryMs ?? (daily > 0 && Number.isFinite(fallbackResetMs) ? fallbackResetMs : undefined)
  const expiringSoon = typeof c.expiringSoon === 'number' ? c.expiringSoon : daily
  const batches: LoomyExpiringBatch[] = Array.isArray(c.batches) && c.batches.length > 0
    ? c.batches
    : (daily > 0 && nearestExpiryMs ? [{ name: '今日赠送积分', remain: daily, expireAt: nearestExpiryMs }] : [])
  return { credits: c, expiringSoon, nearestExpiryMs, batches }
}

function poolBadgeOf(
  acc: LoomySnapshot['accounts'][number],
): { text: string; cls: string; title?: string } {
  if (acc.disabled || acc.health === 'disabled') {
    return { text: '已停用', cls: 'dsm-loomy-badge dsm-loomy-badge-gray' }
  }
  if (acc.health === 'rejected') {
    return { text: '池:需重登', cls: 'dsm-loomy-badge dsm-loomy-badge-red', title: acc.lastError }
  }
  if (acc.health === 'out-of-credit') {
    return { text: '池:积分耗尽', cls: 'dsm-loomy-badge dsm-loomy-badge-red', title: acc.lastError }
  }
  if (acc.health === 'cooling') {
    const leftSec = acc.cooldownUntilMs ? Math.max(1, Math.ceil((acc.cooldownUntilMs - Date.now()) / 1000)) : 0
    return {
      text: '池:冷却' + (leftSec > 0 ? ' ' + leftSec + 's' : ''),
      cls: 'dsm-loomy-badge dsm-loomy-badge-amber',
      title: acc.lastError,
    }
  }
  return { text: '池:可用', cls: 'dsm-loomy-badge dsm-loomy-badge-green' }
}

interface CreditBarItem {
  key: string
  label: string
  remain: number
  total?: number
  color: string
  hint?: string
}

function buildLoomyCreditBars(
  c: NonNullable<LoomySnapshot['credits']>,
  resetLabel: string,
): CreditBarItem[] {
  const dailyQuota = typeof c.dailyQuota === 'number' && c.dailyQuota > 0
    ? c.dailyQuota
    : Math.max(c.daily, 5000)
  return [
    {
      key: 'daily',
      label: '今日赠送积分',
      remain: c.daily,
      total: dailyQuota,
      color: 'var(--dsw-alias-state-success-primary,#22a06b)',
      hint: resetLabel + ' 重置',
    },
    {
      key: 'permanent',
      label: '永久积分',
      remain: c.permanent,
      total: Math.max(c.permanent, 25000),
      color: 'var(--dsw-alias-brand-primary,#5686fe)',
      hint: '永久有效 · 今日耗尽后兜底',
    },
  ]
}

export function AccountPanel(props: {
  snapshot: LoomySnapshot
  apiFetch: <T = any>(path: string, init?: RequestInit) => Promise<T>
  onUpdate: (snap: LoomySnapshot) => void
}) {
  const { snapshot, apiFetch, onUpdate } = props
  const [phone, setPhone] = useState('')
  const [smsCode, setSmsCode] = useState('')
  const [msgid, setMsgid] = useState('')
  const [sessionInput, setSessionInput] = useState('')
  const [inviteInput, setInviteInput] = useState('')
  const [busy, setBusy] = useState<string | undefined>()
  const [err, setErr] = useState<string | undefined>()
  const [notice, setNotice] = useState<string | undefined>()
  const [showAllExpiryQueue, setShowAllExpiryQueue] = useState(false)
  const [openCreditsId, setOpenCreditsId] = useState<string | null>(null)
  const [popoverPos, setPopoverPos] = useState<{ left: number; top: number } | null>(null)
  const triggerRefs = useRef<Map<string, HTMLButtonElement>>(new Map())
  const popoverRef = useRef<HTMLDivElement | null>(null)

  const activeAccount = snapshot.accounts.find((a) => a.current) ?? snapshot.accounts[0]
  const poolEnabled = snapshot.capabilities.poolFailoverEnabled
  const prioritizeExpiring = snapshot.capabilities.prioritizeExpiring === true
  const autoCheckin = snapshot.capabilities.autoCheckin
  const autoClaim = snapshot.capabilities.autoClaimTasks
  const poolOrder = snapshot.accounts.map((a) => a.id)
  const nowMs = Date.now()

  let totalAvailableCredits = 0
  let totalExpiringSoon = 0
  const expiringQueue: Array<{
    key: string
    accountId: string
    accountName: string
    current: boolean
    name: string
    remain: number
    expireAt: number
  }> = []
  const expiringAccSet = new Set<string>()

  for (const acc of snapshot.accounts) {
    const info = resolveAccountExpiry(acc, snapshot.credits)
    if (info.credits && typeof info.credits.total === 'number') {
      totalAvailableCredits += info.credits.total
    }
    if (acc.disabled || (info.credits && info.credits.total <= 0)) continue
    if (info.expiringSoon > 0) totalExpiringSoon += info.expiringSoon
    for (let bi = 0; bi < info.batches.length; bi++) {
      const b = info.batches[bi]!
      if (b.remain <= 0 || !b.expireAt || b.expireAt <= nowMs) continue
      expiringAccSet.add(acc.id)
      expiringQueue.push({
        key: `${acc.id}:${bi}:${b.expireAt}`,
        accountId: acc.id,
        accountName: acc.label || acc.maskedPhone || acc.phone || acc.id,
        current: acc.current,
        name: b.name,
        remain: b.remain,
        expireAt: b.expireAt,
      })
    }
  }
  expiringQueue.sort((a, b) => (a.expireAt !== b.expireAt ? a.expireAt - b.expireAt : b.remain - a.remain))
  const earliestAccountId = expiringQueue[0]?.accountId
  const distinctExpiringAccounts = expiringAccSet.size

  const openAcc = openCreditsId
    ? snapshot.accounts.find((a) => a.id === openCreditsId)
    : undefined
  const openInfo = openAcc ? resolveAccountExpiry(openAcc, snapshot.credits) : undefined
  const openCredits = openInfo?.credits

  useEffect(() => {
    if (!openCreditsId) return
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node
      const trigger = triggerRefs.current.get(openCreditsId)
      if (!popoverRef.current?.contains(target) && !trigger?.contains(target)) {
        setOpenCreditsId(null)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenCreditsId(null)
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [openCreditsId])

  useLayoutEffect(() => {
    if (!openCreditsId) { setPopoverPos(null); return }
    const place = () => {
      const trigger = triggerRefs.current.get(openCreditsId)
      const pop = popoverRef.current
      if (!trigger) return
      const r = trigger.getBoundingClientRect()
      const w = pop?.offsetWidth ?? 300
      const h = pop?.offsetHeight ?? 240
      const left = Math.min(Math.max(r.right - w, 12), window.innerWidth - w - 12)
      const top = r.bottom + 6 + h <= window.innerHeight - 12
        ? r.bottom + 6
        : Math.max(12, r.top - 6 - h)
      setPopoverPos({ left, top })
    }
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [openCreditsId, openCredits?.total, openInfo?.batches.length])

  const runAction = async (key: string, fn: () => Promise<string | void>) => {
    setBusy(key)
    setErr(undefined)
    setNotice(undefined)
    try {
      const msg = await fn()
      if (msg) setNotice(msg)
    } catch (e: any) {
      setErr(e?.message || String(e))
    } finally {
      setBusy(undefined)
    }
  }

  const savePoolPatch = async (patch: Record<string, unknown>, okMsg: string) => {
    await runAction('save-pool', async () => {
      const snap = await apiFetch<LoomySnapshot>('/pool/save', {
        method: 'POST',
        body: JSON.stringify(patch),
      })
      onUpdate(snap)
      return okMsg
    })
  }

  const moveOrder = (id: string, delta: -1 | 1) => {
    const idx = poolOrder.indexOf(id)
    const nextIdx = idx + delta
    if (idx < 0 || nextIdx < 0 || nextIdx >= poolOrder.length) return
    const next = [...poolOrder]
    ;[next[idx], next[nextIdx]] = [next[nextIdx]!, next[idx]!]
    void savePoolPatch({ poolOrderIds: next }, '账号池优先级已更新')
  }

  const sortPoolByExpiry = () => {
    const infoById = new Map(snapshot.accounts.map((a) => [a.id, resolveAccountExpiry(a, snapshot.credits)]))
    const sorted = [...snapshot.accounts]
      .sort((a, b) => {
        if (a.disabled !== b.disabled) return a.disabled ? 1 : -1
        const ia = infoById.get(a.id)
        const ib = infoById.get(b.id)
        const aTotal = ia?.credits?.total ?? 0
        const bTotal = ib?.credits?.total ?? 0
        if ((aTotal <= 0) !== (bTotal <= 0)) return aTotal <= 0 ? 1 : -1
        const aExp = ia && ia.expiringSoon > 0 && ia.nearestExpiryMs ? ia.nearestExpiryMs : Number.MAX_SAFE_INTEGER
        const bExp = ib && ib.expiringSoon > 0 && ib.nearestExpiryMs ? ib.nearestExpiryMs : Number.MAX_SAFE_INTEGER
        if (aExp !== bExp) return aExp - bExp
        const aSoon = ia?.expiringSoon ?? 0
        const bSoon = ib?.expiringSoon ?? 0
        if (aSoon !== bSoon) return bSoon - aSoon
        return bTotal - aTotal
      })
      .map((a) => a.id)
    void savePoolPatch({ poolOrderIds: sorted }, '已按先到期时间重排账号池顺序')
  }

  return (
    <div className="dsm-loomy-panel-stack">
      {err ? <p className="dsm-loomy-error" role="alert">{err}</p> : null}
      {notice ? <p className="dsm-loomy-ok-banner">{notice}</p> : null}

      <section className="dsm-loomy-section">
        <div className="dsm-loomy-section-head">
          <div className="dsm-loomy-acc-summary">
            <h4 className="dsm-loomy-section-title">账号与积分</h4>
            {snapshot.accounts.length > 0 ? (
              <>
                <span className="dsm-loomy-acc-total">
                  共 {snapshot.accounts.length} 个账号 · 合计可用 {formatNum(totalAvailableCredits)} 积分
                </span>
                {totalExpiringSoon > 0 ? (
                  <span className="dsm-loomy-badge dsm-loomy-badge-amber">
                    今日到期 {formatNum(totalExpiringSoon)}
                  </span>
                ) : null}
                {expiringQueue[0] ? (
                  <span
                    className={
                      expiringQueue[0].expireAt - nowMs <= 86_400_000
                        ? 'dsm-loomy-badge dsm-loomy-badge-red'
                        : 'dsm-loomy-badge dsm-loomy-badge-amber'
                    }
                    title={formatExpiryFull(expiringQueue[0].expireAt)}
                  >
                    先到期 {expiringQueue[0].accountName} · {formatNum(expiringQueue[0].remain)} ({formatExpiryCountdown(expiringQueue[0].expireAt, nowMs)})
                  </span>
                ) : null}
              </>
            ) : null}
          </div>
          <div className="dsm-loomy-row">
            {expiringQueue.length > 0 && snapshot.accounts.length > 1 ? (
              <button
                type="button"
                className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
                disabled={!!busy}
                onClick={sortPoolByExpiry}
              >
                按先到期重排
              </button>
            ) : null}
            <button
              type="button"
              className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
              disabled={!!busy || snapshot.accounts.length === 0}
              onClick={() =>
                runAction('sweep-pool', async () => {
                  const res = await apiFetch<{ snapshot: LoomySnapshot }>('/pool/sweep', {
                    method: 'POST',
                    body: '{}',
                  })
                  if (res.snapshot) onUpdate(res.snapshot)
                  return '账号池巡检完成'
                })
              }
            >
              {busy === 'sweep-pool' ? '巡检中…' : '巡检账号池'}
            </button>
            <button
              type="button"
              className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
              disabled={!!busy || snapshot.accounts.length === 0}
              onClick={() =>
                runAction('reset-pool', async () => {
                  const res = await apiFetch<{ snapshot: LoomySnapshot }>('/pool/reset', {
                    method: 'POST',
                    body: '{}',
                  })
                  if (res.snapshot) onUpdate(res.snapshot)
                  return '已重置全部账号冷却状态'
                })
              }
            >
              重置冷却
            </button>
            <button
              type="button"
              className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
              disabled={!!busy}
              onClick={() =>
                runAction('refresh', async () => {
                  const snap = await apiFetch<LoomySnapshot>('/snapshot?detail=1&refresh=1')
                  onUpdate(snap)
                  return '已刷新 Loomy 状态与积分'
                })
              }
            >
              {busy === 'refresh' ? '刷新中…' : '刷新状态'}
            </button>
          </div>
        </div>

        {snapshot.accounts.length > 0 ? (
          <>
            <div className="dsm-loomy-pool-bar">
              <div className="dsm-loomy-pool-left">
                <label className="dsm-loomy-row" style={{ gap: 6, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={poolEnabled}
                    disabled={!!busy}
                    onChange={(e) => {
                      void savePoolPatch(
                        { poolFailoverEnabled: e.target.checked },
                        e.target.checked ? '已开启多账号故障转移' : '已关闭多账号故障转移',
                      )
                    }}
                  />
                  <span style={{ fontWeight: 600 }}>多账号故障转移</span>
                </label>
                <label className="dsm-loomy-row" style={{ gap: 6, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={prioritizeExpiring}
                    disabled={!!busy}
                    onChange={(e) => {
                      void savePoolPatch(
                        { prioritizeExpiring: e.target.checked },
                        e.target.checked ? '已开启优先消耗先到期积分' : '已关闭优先消耗先到期积分',
                      )
                    }}
                  />
                  <span>优先消耗先到期积分</span>
                </label>
                <label className="dsm-loomy-row" style={{ gap: 6, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={autoCheckin}
                    disabled={!!busy}
                    onChange={(e) => {
                      void savePoolPatch(
                        { autoCheckin: e.target.checked },
                        e.target.checked ? '已开启后台自动每日签到' : '已关闭自动每日签到',
                      )
                    }}
                  />
                  <span>自动每日签到</span>
                </label>
                <label className="dsm-loomy-row" style={{ gap: 6, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={autoClaim}
                    disabled={!!busy}
                    onChange={(e) => {
                      void savePoolPatch(
                        { autoClaimTasks: e.target.checked },
                        e.target.checked ? '已开启自动领取新手任务' : '已关闭自动领取新手任务',
                      )
                    }}
                  />
                  <span>自动领新手任务</span>
                </label>
              </div>
              <span className="dsm-loomy-acc-ttl">
                重置：{formatReset(snapshot.credits?.dailyResetAt)}（北京时间）
              </span>
            </div>

            <div className="dsm-loomy-acc-list">
              {snapshot.accounts.map((acc, idx) => {
                const badge = poolBadgeOf(acc)
                const info = resolveAccountExpiry(acc, snapshot.credits)
                const accCredits = info.credits
                const accCreditsErr = acc.creditsError ?? (acc.current ? snapshot.creditsError : undefined)
                const isPopOpen = openCreditsId === acc.id
                const checkedInToday = acc.lastCheckinDate === snapshot.checkin?.cycleDate
                const nearestExp = info.nearestExpiryMs
                const expiringVal = info.expiringSoon

                return (
                  <div
                    key={acc.id}
                    className={'dsm-loomy-acc-row' + (acc.current ? ' dsm-loomy-acc-row-active' : '')}
                  >
                    <div className="dsm-loomy-acc-left">
                      <span className="dsm-loomy-acc-idx">#{idx + 1}</span>
                      <button
                        type="button"
                        className="dsm-loomy-acc-pick"
                        disabled={!!busy || acc.current}
                        title={acc.current ? '当前使用账号' : '点击切换为此账号'}
                        onClick={() =>
                          runAction('select-' + acc.id, async () => {
                            const res = await apiFetch<{ snapshot: LoomySnapshot }>('/accounts/select', {
                              method: 'POST',
                              body: JSON.stringify({ id: acc.id }),
                            })
                            onUpdate(res.snapshot)
                            return `已切换至账号 ${acc.label || acc.maskedPhone || acc.id}`
                          })
                        }
                      >
                        {acc.label || acc.maskedPhone || acc.phone || acc.id}
                      </button>
                      {acc.current ? (
                        <span className="dsm-loomy-badge dsm-loomy-badge-blue">当前</span>
                      ) : null}
                      <span className={badge.cls} title={badge.title}>{badge.text}</span>
                      <span className={checkedInToday ? 'dsm-loomy-badge dsm-loomy-badge-green' : 'dsm-loomy-badge dsm-loomy-badge-gray'}>
                        {checkedInToday ? '今日已签' : '未签'}
                      </span>
                      {nearestExp && expiringVal > 0 ? (
                        <span
                          className={
                            nearestExp - nowMs <= 86_400_000
                              ? 'dsm-loomy-badge dsm-loomy-badge-red'
                              : 'dsm-loomy-badge dsm-loomy-badge-amber'
                          }
                          title={formatExpiryFull(nearestExp)}
                        >
                          {formatNum(expiringVal)} · {formatExpiryCountdown(nearestExp, nowMs)}
                        </span>
                      ) : null}
                      {distinctExpiringAccounts > 1 && acc.id === earliestAccountId ? (
                        <span className="dsm-loomy-badge dsm-loomy-badge-amber">先到期</span>
                      ) : null}
                      <span className="dsm-loomy-acc-ttl">{acc.source || 'session'}</span>
                    </div>

                    <div className="dsm-loomy-acc-right">
                      {accCredits ? (
                        <button
                          type="button"
                          ref={(el) => {
                            if (el) triggerRefs.current.set(acc.id, el)
                            else triggerRefs.current.delete(acc.id)
                          }}
                          className="dsm-loomy-credits-trigger"
                          aria-haspopup="dialog"
                          aria-expanded={isPopOpen}
                          onClick={() => setOpenCreditsId(isPopOpen ? null : acc.id)}
                        >
                          <span>可用 {formatNum(accCredits.total)} 积分</span>
                          <span aria-hidden="true">{isPopOpen ? '▴' : '▾'}</span>
                        </button>
                      ) : (
                        <span className="dsm-loomy-acc-ttl" title={accCreditsErr || undefined}>
                          {accCreditsErr ? '积分读取失败' : '暂无积分'}
                        </span>
                      )}

                      {snapshot.accounts.length > 1 ? (
                        <>
                          <button
                            type="button"
                            className="dsm-loomy-icon-btn"
                            title="上移优先级"
                            disabled={!!busy || idx <= 0}
                            onClick={() => moveOrder(acc.id, -1)}
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            className="dsm-loomy-icon-btn"
                            title="下移优先级"
                            disabled={!!busy || idx >= snapshot.accounts.length - 1}
                            onClick={() => moveOrder(acc.id, 1)}
                          >
                            ↓
                          </button>
                        </>
                      ) : null}

                      {!checkedInToday ? (
                        <button
                          type="button"
                          className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
                          disabled={!!busy}
                          onClick={() =>
                            runAction('checkin-' + acc.id, async () => {
                              const res = await apiFetch<{ message: string; snapshot: LoomySnapshot }>('/checkin', {
                                method: 'POST',
                                body: JSON.stringify({ id: acc.id, tasks: true }),
                              })
                              if (res.snapshot) onUpdate(res.snapshot)
                              return res.message
                            })
                          }
                        >
                          {busy === 'checkin-' + acc.id ? '签到中…' : '签到'}
                        </button>
                      ) : null}

                      <button
                        type="button"
                        className="dsm-loomy-btn dsm-loomy-btn-danger dsm-loomy-btn-sm"
                        disabled={!!busy}
                        onClick={() =>
                          runAction('remove-' + acc.id, async () => {
                            const res = await apiFetch<{ snapshot: LoomySnapshot }>('/accounts/remove', {
                              method: 'POST',
                              body: JSON.stringify({ id: acc.id }),
                            })
                            if (openCreditsId === acc.id) setOpenCreditsId(null)
                            onUpdate(res.snapshot)
                            return '已移除账号'
                          })
                        }
                      >
                        移除
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>

            {expiringQueue.length > 0 ? (
              <div className="dsm-loomy-exp-queue">
                <div className="dsm-loomy-exp-queue-head">
                  <div className="dsm-loomy-row">
                    <span className="dsm-loomy-exp-queue-title">到期积分排期（按到期先后）</span>
                    <span className="dsm-loomy-exp-queue-hint">优先消耗先到期的今日赠送积分，避免 00:05 重置清零</span>
                  </div>
                  {expiringQueue.length > 4 ? (
                    <button
                      type="button"
                      className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
                      onClick={() => setShowAllExpiryQueue((v) => !v)}
                    >
                      {showAllExpiryQueue ? '收起' : `展开全部 ${expiringQueue.length} 条`}
                    </button>
                  ) : null}
                </div>
                <div className="dsm-loomy-exp-queue-list">
                  {(showAllExpiryQueue ? expiringQueue : expiringQueue.slice(0, 4)).map((item, qi) => {
                    const diff = item.expireAt - nowMs
                    const timeCls = diff <= 86_400_000
                      ? 'dsm-loomy-exp-queue-time dsm-loomy-exp-queue-time-urgent'
                      : diff <= 7 * 86_400_000
                        ? 'dsm-loomy-exp-queue-time dsm-loomy-exp-queue-time-warn'
                        : 'dsm-loomy-exp-queue-time'
                    return (
                      <div
                        key={item.key}
                        className={
                          qi === 0
                            ? 'dsm-loomy-exp-queue-row dsm-loomy-exp-queue-row-first'
                            : 'dsm-loomy-exp-queue-row'
                        }
                        title={formatExpiryFull(item.expireAt)}
                      >
                        <div className="dsm-loomy-exp-queue-left">
                          <span className="dsm-loomy-acc-idx">#{qi + 1}</span>
                          {qi === 0 ? (
                            <span className="dsm-loomy-badge dsm-loomy-badge-amber">先到期</span>
                          ) : null}
                          <span className={timeCls}>{formatExpiryCountdown(item.expireAt, nowMs)}</span>
                          <span className="dsm-loomy-acc-ttl">{formatShortClock(item.expireAt)}</span>
                          <span style={{ fontWeight: item.current ? 600 : 500 }}>{item.accountName}</span>
                          <span className="dsm-loomy-acc-ttl">{item.name}</span>
                        </div>
                        <div className="dsm-loomy-exp-queue-right">
                          <span className="dsm-loomy-exp-queue-amount">{formatNum(item.remain)} 积分</span>
                          {item.current ? (
                            <span className="dsm-loomy-badge dsm-loomy-badge-green">当前</span>
                          ) : (
                            <button
                              type="button"
                              className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
                              disabled={!!busy}
                              onClick={() =>
                                runAction(`select-exp-${item.accountId}`, async () => {
                                  const res = await apiFetch<{ snapshot: LoomySnapshot }>('/accounts/select', {
                                    method: 'POST',
                                    body: JSON.stringify({ id: item.accountId }),
                                  })
                                  onUpdate(res.snapshot)
                                  return `已切换至账号 ${item.accountName}`
                                })
                              }
                            >
                              切到此号
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : null}
          </>
        ) : (
          <p className="dsm-loomy-sub">
            {snapshot.creditsError || '尚未接入任何 Loomy 账号，请使用下方本机导入、短信登录或粘贴会话。'}
          </p>
        )}
      </section>

      {openCreditsId && openCredits && typeof document !== 'undefined' ? createPortal(
        <div
          ref={popoverRef}
          className="dsm-loomy-credits-popover"
          style={popoverPos ?? { visibility: 'hidden', left: 0, top: 0 }}
          role="dialog"
          aria-label="Loomy 积分明细"
        >
          <div className="dsm-loomy-pop-total">
            <span className="dsm-loomy-pop-total-label">总可用积分</span>
            <span className="dsm-loomy-pop-total-val">{formatNum(openCredits.total)}</span>
          </div>

          <div className="dsm-loomy-pop-sec">
            <div className="dsm-loomy-pop-sec-title">积分构成</div>
            <div className="dsm-loomy-pop-rows">
              {buildLoomyCreditBars(openCredits, formatReset(openCredits.dailyResetAt)).map((bar) => {
                const denom = bar.total && bar.total > 0 ? bar.total : Math.max(bar.remain, 1)
                const pct = Math.min(100, Math.max(0, Math.round((bar.remain / denom) * 100)))
                return (
                  <div key={bar.key} className={'dsm-loomy-pop-row' + (bar.remain <= 0 ? ' dsm-loomy-pop-row-zero' : '')}>
                    <div className="dsm-loomy-pop-row-head">
                      <span className="dsm-loomy-pop-row-name">{bar.label}</span>
                      <span className="dsm-loomy-pop-row-val">
                        {formatNum(bar.remain)}
                        {bar.key === 'daily' && bar.total ? ` / ${formatNum(bar.total)}` : ''}
                      </span>
                    </div>
                    <div className="dsm-loomy-pop-bar">
                      <div className="dsm-loomy-pop-bar-fill" style={{ width: `${pct}%`, background: bar.color }} />
                    </div>
                    {bar.hint ? <span className="dsm-loomy-acc-ttl">{bar.hint}</span> : null}
                  </div>
                )
              })}
            </div>
          </div>

          {openInfo && openInfo.batches.length > 0 ? (
            <div className="dsm-loomy-pop-sec">
              <div className="dsm-loomy-pop-sec-title">
                即将到期（共 {formatNum(openInfo.expiringSoon)}）
              </div>
              <div className="dsm-loomy-pop-batches">
                {openInfo.batches.map((b, bi) => {
                  const urgent = b.expireAt - nowMs <= 86_400_000
                  return (
                    <div key={bi} className="dsm-loomy-pop-batch-row" title={formatExpiryFull(b.expireAt)}>
                      <span>{b.name} · {formatNum(b.remain)}</span>
                      <span className={urgent ? 'dsm-loomy-pop-batch-exp dsm-loomy-pop-batch-urgent' : 'dsm-loomy-pop-batch-exp'}>
                        {formatExpiryCountdown(b.expireAt, nowMs)} · {formatShortClock(b.expireAt)}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          ) : null}

          <div className="dsm-loomy-pop-foot">
            <span>{formatReset(openCredits.dailyResetAt)}（北京时间）重置</span>
            {openAcc ? (
              <button
                type="button"
                className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
                disabled={!!busy}
                onClick={() =>
                  runAction('checkin-pop-' + openAcc.id, async () => {
                    const res = await apiFetch<{ message: string; snapshot: LoomySnapshot }>('/checkin', {
                      method: 'POST',
                      body: JSON.stringify({ id: openAcc.id, tasks: true }),
                    })
                    if (res.snapshot) onUpdate(res.snapshot)
                    return res.message
                  })
                }
              >
                {openAcc.lastCheckinDate === snapshot.checkin?.cycleDate ? '已签到' : '立即签到'}
              </button>
            ) : null}
          </div>
        </div>,
        document.body,
      ) : null}

      {activeAccount ? (
        <section className="dsm-loomy-section">
          <div className="dsm-loomy-section-head">
            <h4 className="dsm-loomy-section-title">签到任务与邀请奖励</h4>
            <div className="dsm-loomy-row">
              {snapshot.checkin?.onboarding?.pending.length ? (
                <button
                  type="button"
                  className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
                  disabled={!!busy}
                  onClick={() =>
                    runAction('claim-tasks', async () => {
                      const res = await apiFetch<{ snapshot: LoomySnapshot }>('/tasks/claim', {
                        method: 'POST',
                        body: '{}',
                      })
                      if (res.snapshot) onUpdate(res.snapshot)
                      return '新手任务已尝试全部领取'
                    })
                  }
                >
                  领取全部任务
                </button>
              ) : null}
              <button
                type="button"
                className="dsm-loomy-btn dsm-loomy-btn-primary dsm-loomy-btn-sm"
                disabled={!!busy}
                onClick={() =>
                  runAction('checkin', async () => {
                    const res = await apiFetch<{ message: string; snapshot: LoomySnapshot }>('/checkin', {
                      method: 'POST',
                      body: JSON.stringify({ id: activeAccount.id, tasks: true }),
                    })
                    if (res.snapshot) onUpdate(res.snapshot)
                    return res.message
                  })
                }
              >
                {snapshot.checkin?.todayCheckedIn ? '今日已签到' : '立即每日签到'}
              </button>
            </div>
          </div>

          <div className="dsm-loomy-row">
            <span className={snapshot.checkin?.todayCheckedIn ? 'dsm-loomy-badge dsm-loomy-badge-green' : 'dsm-loomy-badge dsm-loomy-badge-amber'}>
              {snapshot.checkin?.todayCheckedIn ? '今日已签到' : '今日未签到'}
            </span>
            {snapshot.checkin?.activated !== undefined ? (
              <span className={snapshot.checkin.activated ? 'dsm-loomy-badge dsm-loomy-badge-blue' : 'dsm-loomy-badge dsm-loomy-badge-gray'}>
                {snapshot.checkin.activated ? '已绑定邀请' : '未绑定邀请码'}
              </span>
            ) : null}
            {snapshot.checkin?.onboarding ? (
              <span className="dsm-loomy-sub">
                新手任务已得 {formatNum(snapshot.checkin.onboarding.earned)} / {formatNum(snapshot.checkin.onboarding.total)}
              </span>
            ) : null}
          </div>

          {snapshot.checkin?.onboarding?.pending.length ? (
            <div className="dsm-loomy-row">
              {snapshot.checkin.onboarding.pending.map((task) => (
                <button
                  key={task.key}
                  type="button"
                  className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
                  disabled={!!busy}
                  onClick={() =>
                    runAction('task-' + task.key, async () => {
                      const res = await apiFetch<{ snapshot: LoomySnapshot }>('/tasks/claim', {
                        method: 'POST',
                        body: JSON.stringify({ key: task.key }),
                      })
                      if (res.snapshot) onUpdate(res.snapshot)
                      return `已领取任务：${task.title}`
                    })
                  }
                >
                  领取 {task.title} (+{task.points})
                </button>
              ))}
            </div>
          ) : null}

          <div className="dsm-loomy-row">
            <input
              type="text"
              className="dsm-loomy-input"
              style={{ maxWidth: 200 }}
              placeholder="输入 6 位邀请码绑定"
              value={inviteInput}
              onChange={(e) => setInviteInput(e.target.value)}
            />
            <button
              type="button"
              className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
              disabled={!!busy || !inviteInput.trim()}
              onClick={() =>
                runAction('bind-invite', async () => {
                  const res = await apiFetch<{ message?: string; snapshot: LoomySnapshot }>('/invite/bind', {
                    method: 'POST',
                    body: JSON.stringify({ inviteCode: inviteInput.trim() }),
                  })
                  if (res.snapshot) onUpdate(res.snapshot)
                  setInviteInput('')
                  return res.message || '邀请码已绑定'
                })
              }
            >
              绑定邀请码
            </button>
          </div>
        </section>
      ) : null}

      {snapshot.desktopCandidates.length > 0 ? (
        <section className="dsm-loomy-section">
          <div className="dsm-loomy-section-head">
            <h4 className="dsm-loomy-section-title">本机发现</h4>
            <span className="dsm-loomy-sub">自动检测本机 Loomy 桌面端登录态</span>
          </div>
          {snapshot.desktopCandidates.map((cand) => (
            <div key={cand.key} className="dsm-loomy-candidate-row">
              <div className="dsm-loomy-row">
                <span className="dsm-loomy-badge dsm-loomy-badge-blue">Loomy Desktop</span>
                <span>{cand.maskedPhone || cand.phone || cand.userid || cand.key}</span>
                {cand.alreadyAdded ? (
                  <span className="dsm-loomy-badge dsm-loomy-badge-green">已导入</span>
                ) : null}
              </div>
              <button
                type="button"
                className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
                disabled={!!busy}
                onClick={() =>
                  runAction('import-desktop', async () => {
                    const res = await apiFetch<{ snapshot: LoomySnapshot }>('/accounts/desktop', {
                      method: 'POST',
                      body: '{}',
                    })
                    onUpdate(res.snapshot)
                    return '已导入本机 Loomy 登录态'
                  })
                }
              >
                {cand.alreadyAdded ? '重新同步' : '一键导入'}
              </button>
            </div>
          ))}
        </section>
      ) : null}

      <section className="dsm-loomy-section">
        <div className="dsm-loomy-section-head">
          <h4 className="dsm-loomy-section-title">接入 Loomy 账号</h4>
          <span className="dsm-loomy-sub">支持手机号验证码登录或直接粘贴 session token</span>
        </div>

        <div className="dsm-loomy-field-grid">
          <div className="dsm-loomy-field">
            <label className="dsm-loomy-label">手机短信登录</label>
            <div className="dsm-loomy-row">
              <input
                type="text"
                className="dsm-loomy-input"
                placeholder="输入 11 位手机号"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
              <button
                type="button"
                className="dsm-loomy-btn dsm-loomy-btn-outline"
                disabled={!!busy || !phone.trim()}
                onClick={() =>
                  runAction('sms-send', async () => {
                    const res = await apiFetch<{ msgid: string }>('/sms/send', {
                      method: 'POST',
                      body: JSON.stringify({ phone: phone.trim() }),
                    })
                    setMsgid(res.msgid)
                    return '验证码已发送，请查看手机短信'
                  })
                }
              >
                发验证码
              </button>
            </div>
            <div className="dsm-loomy-row" style={{ marginTop: 4 }}>
              <input
                type="text"
                className="dsm-loomy-input"
                placeholder="输入 6 位短信验证码"
                value={smsCode}
                onChange={(e) => setSmsCode(e.target.value)}
              />
              <button
                type="button"
                className="dsm-loomy-btn dsm-loomy-btn-primary"
                disabled={!!busy || !phone.trim() || !smsCode.trim()}
                onClick={() =>
                  runAction('sms-login', async () => {
                    const res = await apiFetch<{ snapshot: LoomySnapshot }>('/sms/login', {
                      method: 'POST',
                      body: JSON.stringify({ phone: phone.trim(), code: smsCode.trim(), msgid }),
                    })
                    onUpdate(res.snapshot)
                    setSmsCode('')
                    return '短信登录成功，账号已加入池中'
                  })
                }
              >
                验证并登录
              </button>
            </div>
          </div>

          <div className="dsm-loomy-field">
            <label className="dsm-loomy-label">手动导入 Session Token</label>
            <div className="dsm-loomy-row">
              <input
                type="password"
                className="dsm-loomy-input"
                placeholder="粘贴 Loomy session（如 1de86a...）"
                value={sessionInput}
                onChange={(e) => setSessionInput(e.target.value)}
              />
              <button
                type="button"
                className="dsm-loomy-btn dsm-loomy-btn-outline"
                disabled={!!busy || !sessionInput.trim()}
                onClick={() =>
                  runAction('import-session', async () => {
                    const res = await apiFetch<{ snapshot: LoomySnapshot }>('/accounts/import', {
                      method: 'POST',
                      body: JSON.stringify({ session: sessionInput.trim() }),
                    })
                    onUpdate(res.snapshot)
                    setSessionInput('')
                    return 'Session 已导入账号池'
                  })
                }
              >
                导入账号
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
