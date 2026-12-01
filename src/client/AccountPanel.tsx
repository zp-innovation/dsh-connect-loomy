import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { LoomySnapshot } from '../types.ts'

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
  const [openCreditsId, setOpenCreditsId] = useState<string | null>(null)
  const [popoverPos, setPopoverPos] = useState<{ left: number; top: number } | null>(null)
  const triggerRefs = useRef<Map<string, HTMLButtonElement>>(new Map())
  const popoverRef = useRef<HTMLDivElement | null>(null)

  const activeAccount = snapshot.accounts.find((a) => a.current) ?? snapshot.accounts[0]
  const poolEnabled = snapshot.capabilities.poolFailoverEnabled
  const autoCheckin = snapshot.capabilities.autoCheckin
  const autoClaim = snapshot.capabilities.autoClaimTasks
  const poolOrder = snapshot.accounts.map((a) => a.id)

  const totalAvailableCredits = snapshot.accounts.reduce((sum, acc) => {
    const val = acc.credits?.total ?? (acc.current ? snapshot.credits?.total : undefined)
    return sum + (typeof val === 'number' && Number.isFinite(val) ? val : 0)
  }, 0)

  const openAcc = openCreditsId
    ? snapshot.accounts.find((a) => a.id === openCreditsId)
    : undefined
  const openCredits = openAcc
    ? (openAcc.credits ?? (openAcc.current ? snapshot.credits : undefined))
    : undefined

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
      const h = pop?.offsetHeight ?? 210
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
  }, [openCreditsId, openCredits?.total])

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

  return (
    <div className="dsm-loomy-panel-stack">
      {err ? <p className="dsm-loomy-error" role="alert">{err}</p> : null}
      {notice ? <p className="dsm-loomy-ok-banner">{notice}</p> : null}

      <section className="dsm-loomy-section">
        <div className="dsm-loomy-section-head">
          <div className="dsm-loomy-acc-summary">
            <h4 className="dsm-loomy-section-title">账号与积分</h4>
            {snapshot.accounts.length > 0 ? (
              <span className="dsm-loomy-acc-total">
                共 {snapshot.accounts.length} 个账号 · 合计可用 {formatNum(totalAvailableCredits)} 积分
              </span>
            ) : null}
          </div>
          <div className="dsm-loomy-row">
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
                const accCredits = acc.credits ?? (acc.current ? snapshot.credits : undefined)
                const accCreditsErr = acc.creditsError ?? (acc.current ? snapshot.creditsError : undefined)
                const isPopOpen = openCreditsId === acc.id
                const checkedInToday = acc.lastCheckinDate === snapshot.checkin?.cycleDate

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
