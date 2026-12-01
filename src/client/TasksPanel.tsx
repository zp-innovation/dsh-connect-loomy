import React, { useState } from 'react'
import type { LoomySnapshot } from '../types.ts'

function formatNum(n?: number | null): string {
  if (typeof n !== 'number' || !Number.isFinite(n)) return '0'
  return Math.round(n).toLocaleString()
}

export function TasksPanel(props: {
  snapshot: LoomySnapshot
  apiFetch: <T = any>(path: string, init?: RequestInit) => Promise<T>
  onUpdate: (snap: LoomySnapshot) => void
}) {
  const { snapshot, apiFetch, onUpdate } = props
  const [inviteInput, setInviteInput] = useState('')
  const [copiedCode, setCopiedCode] = useState<string | undefined>()
  const [busy, setBusy] = useState<string | undefined>()
  const [err, setErr] = useState<string | undefined>()
  const [notice, setNotice] = useState<string | undefined>()

  const activeAccount = snapshot.accounts.find((a) => a.current) ?? snapshot.accounts[0]
  const cycleDate = snapshot.checkin?.cycleDate || ''
  const autoCheckin = snapshot.capabilities.autoCheckin
  const autoClaim = snapshot.capabilities.autoClaimTasks
  const onboarding = snapshot.checkin?.onboarding
  const inviteCodes = snapshot.checkin?.inviteCodes ?? []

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

  const savePoolFlags = async (patch: Record<string, unknown>, okMsg: string) => {
    await runAction('save-task-flags', async () => {
      const snap = await apiFetch<LoomySnapshot>('/pool/save', {
        method: 'POST',
        body: JSON.stringify(patch),
      })
      onUpdate(snap)
      return okMsg
    })
  }

  const copyCode = async (code: string) => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code)
      }
      setCopiedCode(code)
      setTimeout(() => setCopiedCode((cur) => (cur === code ? undefined : cur)), 1500)
    } catch {}
  }

  if (!activeAccount) {
    return (
      <div className="dsm-loomy-panel-stack">
        <section className="dsm-loomy-section">
          <div className="dsm-loomy-section-head">
            <h4 className="dsm-loomy-section-title">签到任务与邀请奖励</h4>
          </div>
          <p className="dsm-loomy-sub">
            尚未接入任何 Loomy 账号，请先在「账号与积分」页导入本机客户端、短信登录或添加 Session。
          </p>
        </section>
      </div>
    )
  }

  const obTotal = onboarding && onboarding.total > 0 ? onboarding.total : 10000
  const obEarned = onboarding?.earned ?? 0
  const obPct = Math.min(100, Math.max(0, Math.round((obEarned / obTotal) * 100)))
  const pendingTasks = onboarding?.pending ?? []
  const enabledAccounts = snapshot.accounts.filter((a) => !a.disabled)
  const unCheckedCount = enabledAccounts.filter((a) => a.lastCheckinDate !== cycleDate).length

  return (
    <div className="dsm-loomy-panel-stack">
      {err ? <p className="dsm-loomy-error" role="alert">{err}</p> : null}
      {notice ? <p className="dsm-loomy-ok-banner">{notice}</p> : null}

      {/* 1. 每日签到 */}
      <section className="dsm-loomy-section">
        <div className="dsm-loomy-section-head">
          <div className="dsm-loomy-acc-summary">
            <h4 className="dsm-loomy-section-title">每日签到</h4>
            {cycleDate ? (
              <span className="dsm-loomy-badge dsm-loomy-badge-gray">业务日 {cycleDate}</span>
            ) : null}
            <span className={snapshot.checkin?.todayCheckedIn ? 'dsm-loomy-badge dsm-loomy-badge-green' : 'dsm-loomy-badge dsm-loomy-badge-amber'}>
              当前号{snapshot.checkin?.todayCheckedIn ? '今日已签到' : '今日未签到'}
            </span>
          </div>
          <div className="dsm-loomy-row">
            {enabledAccounts.length > 1 ? (
              <button
                type="button"
                className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
                disabled={!!busy}
                onClick={() =>
                  runAction('checkin-all', async () => {
                    const res = await apiFetch<{ message: string; snapshot: LoomySnapshot }>('/checkin', {
                      method: 'POST',
                      body: JSON.stringify({ all: true, tasks: true }),
                    })
                    if (res.snapshot) onUpdate(res.snapshot)
                    return res.message
                  })
                }
              >
                {busy === 'checkin-all'
                  ? '批量签到中…'
                  : unCheckedCount > 0
                    ? `全部签到 (${unCheckedCount} 待签)`
                    : '全部重新核对签到'}
              </button>
            ) : null}
            <button
              type="button"
              className="dsm-loomy-btn dsm-loomy-btn-primary dsm-loomy-btn-sm"
              disabled={!!busy}
              onClick={() =>
                runAction('checkin-active', async () => {
                  const res = await apiFetch<{ message: string; snapshot: LoomySnapshot }>('/checkin', {
                    method: 'POST',
                    body: JSON.stringify({ id: activeAccount.id, tasks: true }),
                  })
                  if (res.snapshot) onUpdate(res.snapshot)
                  return res.message
                })
              }
            >
              {busy === 'checkin-active'
                ? '签到中…'
                : snapshot.checkin?.todayCheckedIn
                  ? '今日已签到'
                  : '立即每日签到'}
            </button>
          </div>
        </div>

        <div className="dsm-loomy-pool-bar">
          <div className="dsm-loomy-pool-left">
            <label className="dsm-loomy-row" style={{ gap: 6, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={autoCheckin}
                disabled={!!busy}
                onChange={(e) => {
                  void savePoolFlags(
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
                  void savePoolFlags(
                    { autoClaimTasks: e.target.checked },
                    e.target.checked ? '已开启自动领取新手任务' : '已关闭自动领取新手任务',
                  )
                }}
              />
              <span>自动领新手任务</span>
            </label>
          </div>
          <span className="dsm-loomy-acc-ttl">
            每日赠送积分约 5,000，次日 00:05（北京时间）重置
          </span>
        </div>

        <div className="dsm-loomy-acc-list">
          {snapshot.accounts.map((acc, idx) => {
            const checkedIn = acc.lastCheckinDate === cycleDate
            const daily = acc.credits?.daily ?? (acc.current ? snapshot.credits?.daily : undefined)
            return (
              <div
                key={acc.id}
                className={'dsm-loomy-acc-row' + (acc.current ? ' dsm-loomy-acc-row-active' : '')}
              >
                <div className="dsm-loomy-acc-left">
                  <span className="dsm-loomy-acc-idx">#{idx + 1}</span>
                  <span style={{ fontWeight: acc.current ? 600 : 500 }}>
                    {acc.label || acc.maskedPhone || acc.phone || acc.id}
                  </span>
                  {acc.current ? <span className="dsm-loomy-badge dsm-loomy-badge-blue">当前</span> : null}
                  <span className={checkedIn ? 'dsm-loomy-badge dsm-loomy-badge-green' : 'dsm-loomy-badge dsm-loomy-badge-amber'}>
                    {checkedIn ? '今日已签' : '未签'}
                  </span>
                </div>
                <div className="dsm-loomy-acc-right">
                  {typeof daily === 'number' ? (
                    <span className="dsm-loomy-acc-ttl">今日积分 {formatNum(daily)}</span>
                  ) : null}
                  <button
                    type="button"
                    className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
                    disabled={!!busy || acc.disabled}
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
                    {busy === 'checkin-' + acc.id ? '签到中…' : checkedIn ? '再核对' : '签到'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* 2. 新手任务 */}
      <section className="dsm-loomy-section">
        <div className="dsm-loomy-section-head">
          <div className="dsm-loomy-acc-summary">
            <h4 className="dsm-loomy-section-title">新手任务奖励</h4>
            {onboarding ? (
              <span className="dsm-loomy-acc-total">
                已领 {formatNum(obEarned)} / {formatNum(obTotal)} 永久积分（{obPct}%）
              </span>
            ) : (
              <span className="dsm-loomy-sub">正在同步新手任务状态…</span>
            )}
          </div>
          <div className="dsm-loomy-row">
            {pendingTasks.length > 0 ? (
              <button
                type="button"
                className="dsm-loomy-btn dsm-loomy-btn-primary dsm-loomy-btn-sm"
                disabled={!!busy}
                onClick={() =>
                  runAction('claim-all-tasks', async () => {
                    const res = await apiFetch<{ snapshot: LoomySnapshot }>('/tasks/claim', {
                      method: 'POST',
                      body: '{}',
                    })
                    if (res.snapshot) onUpdate(res.snapshot)
                    return '新手任务已尝试全部领取'
                  })
                }
              >
                {busy === 'claim-all-tasks' ? '领取中…' : `领取全部任务 (${pendingTasks.length})`}
              </button>
            ) : null}
          </div>
        </div>

        {onboarding ? (
          <div className="dsm-loomy-pop-bar" style={{ height: 6 }}>
            <div
              className="dsm-loomy-pop-bar-fill"
              style={{ width: `${obPct}%`, background: 'var(--dsw-alias-brand-primary,#5686fe)' }}
            />
          </div>
        ) : null}

        {pendingTasks.length > 0 ? (
          <div className="dsm-loomy-acc-list">
            {pendingTasks.map((task) => (
              <div key={task.key} className="dsm-loomy-acc-row">
                <div className="dsm-loomy-acc-left">
                  <span style={{ fontWeight: 500 }}>{task.title}</span>
                  <span className="dsm-loomy-badge dsm-loomy-badge-blue">+{formatNum(task.points)} 永久积分</span>
                </div>
                <div className="dsm-loomy-acc-right">
                  <button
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
                    {busy === 'task-' + task.key ? '领取中…' : '领取'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : onboarding ? (
          <p className="dsm-loomy-sub">当前账号的新手任务已全部领取完成。</p>
        ) : null}
      </section>

      {/* 3. 邀请奖励 */}
      <section className="dsm-loomy-section">
        <div className="dsm-loomy-section-head">
          <div className="dsm-loomy-acc-summary">
            <h4 className="dsm-loomy-section-title">邀请奖励</h4>
            {snapshot.checkin?.activated !== undefined ? (
              <span className={snapshot.checkin.activated ? 'dsm-loomy-badge dsm-loomy-badge-blue' : 'dsm-loomy-badge dsm-loomy-badge-gray'}>
                {snapshot.checkin.activated ? '已绑定邀请' : '未绑定邀请码'}
              </span>
            ) : null}
            <span className="dsm-loomy-sub">每成功绑定或邀请一次最高可得 5,000 永久积分</span>
          </div>
        </div>

        <div className="dsm-loomy-row">
          <input
            type="text"
            className="dsm-loomy-input"
            style={{ maxWidth: 220 }}
            placeholder="输入 6 位邀请码绑定"
            value={inviteInput}
            onChange={(e) => setInviteInput(e.target.value)}
          />
          <button
            type="button"
            className="dsm-loomy-btn dsm-loomy-btn-primary dsm-loomy-btn-sm"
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
            {busy === 'bind-invite' ? '绑定中…' : '绑定邀请码'}
          </button>
        </div>

        {inviteCodes.length > 0 ? (
          <div className="dsm-loomy-acc-list">
            {inviteCodes.map((ic) => (
              <div key={ic.code} className="dsm-loomy-acc-row">
                <div className="dsm-loomy-acc-left">
                  <span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 13 }}>{ic.code}</span>
                  <span className={ic.status === 'active' ? 'dsm-loomy-badge dsm-loomy-badge-green' : 'dsm-loomy-badge dsm-loomy-badge-gray'}>
                    {ic.status === 'active' ? '有效' : ic.status}
                  </span>
                  <span className="dsm-loomy-acc-ttl">
                    已用 {ic.usedCount} / {ic.maxUses > 0 ? ic.maxUses : '不限'} 次
                  </span>
                </div>
                <div className="dsm-loomy-acc-right">
                  <button
                    type="button"
                    className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
                    onClick={() => { void copyCode(ic.code) }}
                  >
                    {copiedCode === ic.code ? '已复制' : '复制邀请码'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="dsm-loomy-sub">当前账号暂无可展示的邀请码，可先点击右上角或「账号与积分」刷新状态。</p>
        )}
      </section>
    </div>
  )
}
