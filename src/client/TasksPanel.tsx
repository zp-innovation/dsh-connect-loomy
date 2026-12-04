import React, { useMemo, useState } from 'react'
import type { LoomySnapshot } from '../types.ts'

function formatNum(n?: number | null): string {
  if (typeof n !== 'number' || !Number.isFinite(n)) return '0'
  return Math.round(n).toLocaleString()
}

type CheckinResult = { accountId: string; outcome: string; message?: string }

/**
 * 任务中心 / Task centre — 参照 AutoClaw 任务中心的信息架构：
 * 头部刷新 → 签到看板（逐账号状态 + 单号操作 + 结果反馈）→ 任务列表（状态徽标 + 进度）→
 * 邀请奖励 → 自动化开关 → 最近刷新。所有数据来自 LoomyCard 维护的快照，打开面板零额外上游请求。
 */
export function TasksPanel(props: {
  snapshot: LoomySnapshot
  apiFetch: <T = any>(path: string, init?: RequestInit) => Promise<T>
  onUpdate: (snap: LoomySnapshot) => void
  onNotify?: (kind: 'ok' | 'error', text: string) => void
}) {
  const { snapshot, apiFetch, onUpdate, onNotify } = props
  const [inviteInput, setInviteInput] = useState('')
  const [copiedCode, setCopiedCode] = useState<string | undefined>()
  const [busy, setBusy] = useState<string | undefined>()
  const [refreshing, setRefreshing] = useState(false)
  const [results, setResults] = useState<Record<string, CheckinResult>>({})

  const cycleDate = snapshot.checkin?.cycleDate || ''
  const onboarding = snapshot.checkin?.onboarding
  const inviteCodes = snapshot.checkin?.inviteCodes ?? []
  const enabledAccounts = useMemo(() => snapshot.accounts.filter((a) => !a.disabled), [snapshot.accounts])
  const currentAccount = enabledAccounts.find((a) => a.current) ?? enabledAccounts[0]

  const runAction = async (key: string, fn: () => Promise<string | void>) => {
    setBusy(key)
    try {
      const msg = await fn()
      if (msg) onNotify?.('ok', msg)
    } catch (e: any) {
      onNotify?.('error', e?.message || String(e))
    } finally {
      setBusy(undefined)
    }
  }

  const refreshBoard = async () => {
    setRefreshing(true)
    try {
      const snap = await apiFetch<LoomySnapshot>('/snapshot?detail=1&refresh=1')
      onUpdate(snap)
      onNotify?.('ok', '任务状态已刷新')
    } catch (e: any) {
      onNotify?.('error', e?.message || String(e))
    } finally {
      setRefreshing(false)
    }
  }

  const foldResults = (rows: CheckinResult[] | undefined) => {
    if (!rows?.length) return
    setResults((prev) => {
      const next = { ...prev }
      for (const r of rows) next[r.accountId] = r
      return next
    })
  }

  const checkinOne = (accountId: string) =>
    runAction('checkin-' + accountId, async () => {
      const res = await apiFetch<{ message?: string; outcome?: string; snapshot: LoomySnapshot }>('/checkin', {
        method: 'POST',
        body: JSON.stringify({ id: accountId, tasks: true }),
      })
      if (res.snapshot) onUpdate(res.snapshot)
      foldResults([{ accountId, outcome: res.outcome ?? 'claimed', message: res.message }])
      return res.message || '签到已完成'
    })

  const checkinAll = () =>
    runAction('checkin-all', async () => {
      const res = await apiFetch<{ message: string; results?: CheckinResult[]; snapshot: LoomySnapshot }>('/checkin', {
        method: 'POST',
        body: JSON.stringify({ all: true, tasks: true }),
      })
      if (res.snapshot) onUpdate(res.snapshot)
      foldResults(res.results)
      return res.message
    })

  const makeCurrent = (accountId: string) =>
    runAction('select-' + accountId, async () => {
      const snap = await apiFetch<LoomySnapshot>('/accounts/select', {
        method: 'POST',
        body: JSON.stringify({ id: accountId }),
      })
      onUpdate(snap)
      return '已切换当前账号，后续请求将优先使用该账号积分'
    })

  const savePrefs = (patch: Record<string, unknown>, message: string) =>
    runAction('save-prefs', async () => {
      const snap = await apiFetch<LoomySnapshot>('/pool/save', {
        method: 'POST',
        body: JSON.stringify(patch),
      })
      onUpdate(snap)
      return message
    })

  const claimTask = (key?: string, title?: string) =>
    runAction(key ? 'task-' + key : 'claim-all', async () => {
      const res = await apiFetch<{ snapshot: LoomySnapshot }>('/tasks/claim', {
        method: 'POST',
        body: JSON.stringify(key ? { key } : {}),
      })
      if (res.snapshot) onUpdate(res.snapshot)
      return key ? `已领取：${title || key}` : '新手任务已全部领取'
    })

  const bindInvite = () =>
    runAction('bind-invite', async () => {
      const res = await apiFetch<{ message?: string; snapshot: LoomySnapshot }>('/invite/bind', {
        method: 'POST',
        body: JSON.stringify({ inviteCode: inviteInput.trim() }),
      })
      if (res.snapshot) onUpdate(res.snapshot)
      setInviteInput('')
      return res.message || '邀请码已绑定'
    })

  const copyCode = async (code: string) => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code)
      }
      setCopiedCode(code)
      setTimeout(() => setCopiedCode((cur) => (cur === code ? undefined : cur)), 1500)
    } catch {}
  }

  if (!currentAccount) {
    return (
      <div className="dsm-loomy-panel-stack">
        <section className="dsm-loomy-section">
          <div className="dsm-loomy-section-head">
            <h4 className="dsm-loomy-section-title">任务中心</h4>
          </div>
          <p className="dsm-loomy-sub">
            尚未接入任何 Loomy 账号，请先在「账号与积分」页导入本机客户端、短信登录或添加 Session。
          </p>
        </section>
      </div>
    )
  }

  const pendingRows = enabledAccounts.filter((a) => a.lastCheckinDate !== cycleDate).length
  const claimableCredits = pendingRows * 5000
  const obTotal = onboarding && onboarding.total > 0 ? onboarding.total : 10000
  const obEarned = onboarding?.earned ?? 0
  const obPct = Math.min(100, Math.max(0, Math.round((obEarned / obTotal) * 100)))
  const pendingTasks = onboarding?.pending ?? []

  return (
    <section className="dsm-loomy-tasks">
      <div className="dsm-loomy-tasks-head">
        <div className="dsm-loomy-tasks-head-copy">
          <h4 className="dsm-loomy-tasks-title">任务中心</h4>
          <p className="dsm-loomy-tasks-sub">
            当前账号 {currentAccount.label || currentAccount.maskedPhone || currentAccount.id} · 每日签到约 5,000 积分，次日 00:05（北京时间）重置
          </p>
        </div>
        <div className="dsm-loomy-tasks-head-actions">
          <button
            type="button"
            className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
            disabled={refreshing || !!busy}
            onClick={() => { void refreshBoard() }}
          >
            {refreshing ? '刷新中…' : '刷新任务状态'}
          </button>
        </div>
      </div>

      {/* 1. 每日签到 · 逐账号看板 */}
      <div className="dsm-loomy-tasks-block">
        <div className="dsm-loomy-tasks-block-head">
          <h5 className="dsm-loomy-tasks-block-title">每日签到 · 全部账号</h5>
          <span className="dsm-loomy-tasks-block-hint">批量签到并发 3 个，单个失败不影响其它账号</span>
        </div>
        <div className="dsm-loomy-checkin-summary">
          <span className="dsm-loomy-checkin-summary-text">
            {enabledAccounts.length === 0
              ? '当前没有启用的账号'
              : pendingRows === 0
                ? `已签 ${enabledAccounts.length}/${enabledAccounts.length} · 今日全部完成`
                : `已签 ${enabledAccounts.length - pendingRows}/${enabledAccounts.length} · 待签可领约 ${formatNum(claimableCredits)} 积分`}
          </span>
          <button
            type="button"
            className="dsm-loomy-btn dsm-loomy-btn-primary dsm-loomy-btn-sm"
            disabled={!!busy || pendingRows === 0}
            onClick={() => { void checkinAll() }}
          >
            {busy === 'checkin-all' ? '签到中…' : `全部签到 (${pendingRows})`}
          </button>
        </div>
        <div className="dsm-loomy-checkin-list">
          {enabledAccounts.map((acc, idx) => {
            const done = acc.lastCheckinDate === cycleDate
            const res = results[acc.id]
            const daily = acc.credits?.daily ?? (acc.current ? snapshot.credits?.daily : undefined)
            return (
              <div key={acc.id} className={`dsm-loomy-checkin-row${acc.current ? ' is-current' : ''}`}>
                <div className="dsm-loomy-checkin-row-main">
                  <span className="dsm-loomy-checkin-row-name">
                    <span className="dsm-loomy-acc-idx">#{idx + 1}</span>
                    {acc.label || acc.maskedPhone || acc.phone || acc.id}
                    {acc.current ? <span className="dsm-loomy-checkin-current">当前</span> : null}
                  </span>
                  <span className="dsm-loomy-checkin-row-meta">
                    {typeof daily === 'number' ? `今日积分 ${formatNum(daily)}` : '—'}
                  </span>
                </div>
                <span className={done ? 'dsm-loomy-checkin-badge is-done' : 'dsm-loomy-checkin-badge is-pending'}>
                  {done ? '今日已签' : '待签到'}
                </span>
                {res ? (
                  <span className={res.outcome === 'failed' ? 'dsm-loomy-checkin-row-result is-fail' : 'dsm-loomy-checkin-row-result is-ok'}>
                    {res.outcome === 'failed' ? `✕ ${res.message || '签到失败'}` : `✓ ${res.message || '签到完成'}`}
                  </span>
                ) : null}
                <div className="dsm-loomy-checkin-row-actions">
                  {!acc.current ? (
                    <button
                      type="button"
                      className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
                      disabled={!!busy}
                      onClick={() => { void makeCurrent(acc.id) }}
                    >
                      切到此号
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
                    disabled={!!busy}
                    onClick={() => { void checkinOne(acc.id) }}
                  >
                    {busy === 'checkin-' + acc.id ? '签到中…' : done ? '再核对' : '签到'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* 2. 任务列表 · 新手任务奖励 */}
      <div className="dsm-loomy-tasks-block">
        <div className="dsm-loomy-tasks-block-head">
          <h5 className="dsm-loomy-tasks-block-title">任务列表 · 新手奖励</h5>
          <span className="dsm-loomy-tasks-block-hint">一次性永久积分奖励，按分值从高到低领取</span>
        </div>
        {onboarding ? (
          <div className="dsm-loomy-task-progress-wrap">
            <div className="dsm-loomy-task-progress-label">
              已领 {formatNum(obEarned)} / {formatNum(obTotal)} 永久积分（{obPct}%）
            </div>
            <div className="dsm-loomy-task-progress" role="presentation">
              <span className="dsm-loomy-task-progress-fill" style={{ width: `${obPct}%` }} />
            </div>
          </div>
        ) : null}
        {pendingTasks.length > 0 ? (
          <div className="dsm-loomy-task-list">
            {pendingTasks.map((task) => (
              <div key={task.key} className="dsm-loomy-task-row">
                <span className="dsm-loomy-task-icon">◆</span>
                <div className="dsm-loomy-task-copy">
                  <div className="dsm-loomy-task-name">
                    <span>{task.title}</span>
                    <span className="dsm-loomy-task-reward">+{formatNum(task.points)}</span>
                    <span className="dsm-loomy-task-badge is-live">可领取</span>
                  </div>
                  <div className="dsm-loomy-task-desc">完成新手引导即可领取永久积分</div>
                </div>
                <div className="dsm-loomy-task-side">
                  <button
                    type="button"
                    className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
                    disabled={!!busy}
                    onClick={() => { void claimTask(task.key, task.title) }}
                  >
                    {busy === 'task-' + task.key ? '领取中…' : '领取'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : onboarding ? (
          <p className="dsm-loomy-tasks-empty">当前账号的新手任务已全部领取完成。</p>
        ) : (
          <p className="dsm-loomy-tasks-empty">正在同步新手任务状态…</p>
        )}
        {pendingTasks.length > 1 ? (
          <div className="dsm-loomy-tasks-inline-action">
            <button
              type="button"
              className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
              disabled={!!busy}
              onClick={() => { void claimTask() }}
            >
              {busy === 'claim-all' ? '领取中…' : `领取全部任务 (${pendingTasks.length})`}
            </button>
          </div>
        ) : null}
      </div>

      {/* 3. 邀请奖励 */}
      <div className="dsm-loomy-tasks-block">
        <div className="dsm-loomy-tasks-block-head">
          <h5 className="dsm-loomy-tasks-block-title">邀请奖励</h5>
          <span className="dsm-loomy-tasks-block-hint">绑定或邀请成功最高可得 5,000 永久积分</span>
        </div>
        <div className="dsm-loomy-tasks-inline-action">
          <span className={snapshot.checkin?.activated ? 'dsm-loomy-badge dsm-loomy-badge-blue' : 'dsm-loomy-badge dsm-loomy-badge-gray'}>
            {snapshot.checkin?.activated ? '已绑定邀请' : '未绑定邀请码'}
          </span>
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
            className="dsm-loomy-btn dsm-loomy-btn-primary dsm-loomy-btn-sm"
            disabled={!!busy || !inviteInput.trim()}
            onClick={() => { void bindInvite() }}
          >
            {busy === 'bind-invite' ? '绑定中…' : '绑定邀请码'}
          </button>
        </div>
        {inviteCodes.length > 0 ? (
          <div className="dsm-loomy-task-list">
            {inviteCodes.map((ic) => (
              <div key={ic.code} className="dsm-loomy-task-row">
                <span className="dsm-loomy-task-icon">◇</span>
                <div className="dsm-loomy-task-copy">
                  <div className="dsm-loomy-task-name">
                    <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>{ic.code}</span>
                    <span className={ic.status === 'active' ? 'dsm-loomy-badge dsm-loomy-badge-green' : 'dsm-loomy-badge dsm-loomy-badge-gray'}>
                      {ic.status === 'active' ? '有效' : ic.status}
                    </span>
                  </div>
                  <div className="dsm-loomy-task-desc">已用 {ic.usedCount} / {ic.maxUses > 0 ? ic.maxUses : '不限'} 次</div>
                </div>
                <div className="dsm-loomy-task-side">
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
          <p className="dsm-loomy-tasks-empty">当前账号暂无可展示的邀请码，可刷新任务状态后再试。</p>
        )}
      </div>

      {/* 4. 自动化 */}
      <div className="dsm-loomy-tasks-block">
        <div className="dsm-loomy-tasks-block-head">
          <h5 className="dsm-loomy-tasks-block-title">自动化</h5>
          <span className="dsm-loomy-tasks-block-hint">后台定时执行，无需打开设置页</span>
        </div>
        <div className="dsm-loomy-tasks-auto">
          <label className="dsm-loomy-inline-check">
            <input
              type="checkbox"
              checked={snapshot.capabilities.autoCheckin}
              disabled={!!busy}
              onChange={(e) => {
                void savePrefs(
                  { autoCheckin: e.target.checked },
                  e.target.checked ? '已开启后台自动每日签到' : '已关闭自动每日签到',
                )
              }}
            />
            <span>自动每日签到</span>
          </label>
          <label className="dsm-loomy-inline-check">
            <input
              type="checkbox"
              checked={snapshot.capabilities.autoClaimTasks}
              disabled={!!busy}
              onChange={(e) => {
                void savePrefs(
                  { autoClaimTasks: e.target.checked },
                  e.target.checked ? '已开启自动领取新手任务' : '已关闭自动领取新手任务',
                )
              }}
            />
            <span>自动领取新手任务</span>
          </label>
        </div>
      </div>

      <p className="dsm-loomy-tasks-foot">
        最近刷新 {snapshot.credits?.fetchedAtMs ? new Date(snapshot.credits.fetchedAtMs).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) : '—'} · 业务日 {cycleDate || '—'}
      </p>
    </section>
  )
}
