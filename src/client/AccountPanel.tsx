import React, { useEffect, useState } from 'react'
import type { LoomySnapshot } from '../types.ts'

function healthBadge(health?: string): { text: string; cls: string } {
  switch (health) {
    case 'cooling': return { text: '冷却中', cls: 'dsm-loomy-badge dsm-loomy-badge-amber' }
    case 'out-of-credit': return { text: '积分不足', cls: 'dsm-loomy-badge dsm-loomy-badge-red' }
    case 'rejected': return { text: '需重登', cls: 'dsm-loomy-badge dsm-loomy-badge-red' }
    case 'disabled': return { text: '已停用', cls: 'dsm-loomy-badge dsm-loomy-badge-gray' }
    default: return { text: '健康', cls: 'dsm-loomy-badge dsm-loomy-badge-green' }
  }
}

function formatReset(iso?: string): string {
  if (!iso) return '次日 00:05'
  try {
    const d = new Date(iso)
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    const dd = String(d.getDate()).padStart(2, '0')
    const hh = String(d.getHours()).padStart(2, '0')
    const mi = String(d.getMinutes()).padStart(2, '0')
    return mm + '/' + dd + ' ' + hh + ':' + mi
  } catch {
    return iso
  }
}

export function AccountPanel(props: {
  snapshot: LoomySnapshot
  apiFetch: <T = any>(path: string, init?: RequestInit) => Promise<T>
  onUpdate: (snap: LoomySnapshot) => void
}) {
  const { snapshot, apiFetch, onUpdate } = props
  const [busy, setBusy] = useState<string | undefined>()
  const [err, setErr] = useState<string | undefined>()
  const [notice, setNotice] = useState<string | undefined>()

  const [sessionInput, setSessionInput] = useState('')
  const [phone, setPhone] = useState('')
  const [msgid, setMsgid] = useState('')
  const [smsCode, setSmsCode] = useState('')
  const [inviteInput, setInviteInput] = useState('')

  const [poolEnabled, setPoolEnabled] = useState(snapshot.capabilities.poolFailoverEnabled)
  const [autoCheckin, setAutoCheckin] = useState(snapshot.capabilities.autoCheckin)
  const [autoClaim, setAutoClaim] = useState(snapshot.capabilities.autoClaimTasks)
  const [poolOrder, setPoolOrder] = useState<string[]>(snapshot.capabilities.poolOrderIds)

  useEffect(() => {
    setPoolEnabled(snapshot.capabilities.poolFailoverEnabled)
    setAutoCheckin(snapshot.capabilities.autoCheckin)
    setAutoClaim(snapshot.capabilities.autoClaimTasks)
    setPoolOrder(snapshot.capabilities.poolOrderIds)
  }, [
    snapshot.capabilities.poolFailoverEnabled,
    snapshot.capabilities.autoCheckin,
    snapshot.capabilities.autoClaimTasks,
    snapshot.capabilities.poolOrderIds.join(','),
  ])

  const runAction = async (key: string, fn: () => Promise<void>) => {
    setBusy(key)
    setErr(undefined)
    setNotice(undefined)
    try {
      await fn()
    } catch (e: any) {
      setErr(e?.message || String(e))
    } finally {
      setBusy(undefined)
    }
  }

  const activeAccount = snapshot.accounts.find((a) => a.current) ?? snapshot.accounts[0]
  const credits = snapshot.credits

  const moveOrder = (id: string, delta: -1 | 1) => {
    const base = poolOrder.length > 0 ? [...poolOrder] : snapshot.accounts.map((a) => a.id)
    for (const acc of snapshot.accounts) {
      if (!base.includes(acc.id)) base.push(acc.id)
    }
    const idx = base.indexOf(id)
    const target = idx + delta
    if (idx < 0 || target < 0 || target >= base.length) return
    ;[base[idx], base[target]] = [base[target], base[idx]]
    setPoolOrder(base)
  }

  return (
    <div className="dsm-loomy-panel-stack">
      {err ? <p className="dsm-loomy-error" role="alert">{err}</p> : null}
      {notice ? <p className="dsm-loomy-ok-banner">{notice}</p> : null}

      <section className="dsm-loomy-section">
        <div className="dsm-loomy-section-head">
          <h4 className="dsm-loomy-section-title">剩余积分</h4>
          <div className="dsm-loomy-row">
            <button
              type="button"
              className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
              disabled={!!busy}
              onClick={() =>
                runAction('refresh', async () => {
                  const snap = await apiFetch<LoomySnapshot>('/snapshot?detail=1&refresh=1')
                  onUpdate(snap)
                  setNotice('积分与账号状态已刷新')
                })
              }
            >
              {busy === 'refresh' ? '刷新中…' : '刷新状态'}
            </button>
          </div>
        </div>

        {credits ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="dsm-loomy-credits-hero">
              <span className="dsm-loomy-credits-num">{credits.total.toLocaleString()}</span>
              <span className="dsm-loomy-sub">积分</span>
              {credits.daily > 0 ? (
                <span className="dsm-loomy-badge dsm-loomy-badge-amber">
                  今日重置 {formatReset(credits.dailyResetAt)}
                </span>
              ) : null}
              {credits.dailyQuota ? (
                <span className="dsm-loomy-badge dsm-loomy-badge-blue">
                  今日上限 {credits.dailyQuota.toLocaleString()}
                </span>
              ) : null}
            </div>

            <div className="dsm-loomy-pool-cards">
              <div className="dsm-loomy-pool-card">
                <div className="dsm-loomy-pool-card-head">
                  <span className="dsm-loomy-pool-card-name">每日赠送积分</span>
                  <span className="dsm-loomy-pool-card-val">
                    {credits.dailyQuota
                      ? `${credits.daily.toLocaleString()} / ${credits.dailyQuota.toLocaleString()}`
                      : credits.daily.toLocaleString()}
                  </span>
                </div>
                <span className="dsm-loomy-pool-card-sub">
                  重置时刻：{formatReset(credits.dailyResetAt)}（北京时间）
                </span>
              </div>
              <div className="dsm-loomy-pool-card">
                <div className="dsm-loomy-pool-card-head">
                  <span className="dsm-loomy-pool-card-name">永久积分</span>
                  <span className="dsm-loomy-pool-card-val">{credits.permanent.toLocaleString()}</span>
                </div>
                <span className="dsm-loomy-pool-card-sub">永久有效 · 仅在今日积分耗尽后使用</span>
              </div>
            </div>
          </div>
        ) : (
          <p className="dsm-loomy-sub">
            {snapshot.creditsError || '暂无积分读数，请先在下方导入或登录 Loomy 账号'}
          </p>
        )}

        <div className="dsm-loomy-row" style={{ marginTop: 4 }}>
          <span className="dsm-loomy-sub">当前账号：</span>
          {snapshot.accounts.length > 0 ? (
            <>
              <select
                className="dsm-loomy-select"
                value={activeAccount?.id ?? ''}
                disabled={!!busy}
                onChange={(e) => {
                  const id = e.target.value
                  runAction('select', async () => {
                    const res = await apiFetch<{ snapshot: LoomySnapshot }>('/accounts/select', {
                      method: 'POST',
                      body: JSON.stringify({ id }),
                    })
                    onUpdate(res.snapshot)
                  })
                }}
              >
                {snapshot.accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label || a.maskedPhone || a.phone || a.id} ({a.source || 'session'})
                  </option>
                ))}
              </select>
              {activeAccount ? (
                <button
                  type="button"
                  className="dsm-loomy-btn dsm-loomy-btn-danger dsm-loomy-btn-sm"
                  disabled={!!busy}
                  onClick={() =>
                    runAction('remove', async () => {
                      const res = await apiFetch<{ snapshot: LoomySnapshot }>('/accounts/remove', {
                        method: 'POST',
                        body: JSON.stringify({ id: activeAccount.id }),
                      })
                      onUpdate(res.snapshot)
                    })
                  }
                >
                  移除账号
                </button>
              ) : null}
            </>
          ) : (
            <span className="dsm-loomy-sub">尚未接入任何 Loomy 账号</span>
          )}
        </div>
      </section>

      {activeAccount ? (
        <section className="dsm-loomy-section">
          <div className="dsm-loomy-section-head">
            <h4 className="dsm-loomy-section-title">每日签到与积分任务</h4>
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
                  setNotice(res.message)
                })
              }
            >
              {busy === 'checkin'
                ? '签到中…'
                : snapshot.checkin?.todayCheckedIn
                  ? '今日已签到'
                  : '立即签到'}
            </button>
          </div>

          {snapshot.checkin?.onboarding ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div className="dsm-loomy-section-head">
                <span className="dsm-loomy-sub">
                  新手任务进度：{snapshot.checkin.onboarding.earned} / {snapshot.checkin.onboarding.total} 积分
                </span>
                {snapshot.checkin.onboarding.pending.length > 0 ? (
                  <button
                    type="button"
                    className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
                    disabled={!!busy}
                    onClick={() =>
                      runAction('claim-all', async () => {
                        const res = await apiFetch<{ snapshot: LoomySnapshot }>('/tasks/claim', {
                          method: 'POST',
                          body: '{}',
                        })
                        if (res.snapshot) onUpdate(res.snapshot)
                        setNotice('已完成可领取新手任务')
                      })
                    }
                  >
                    一键领取全部任务
                  </button>
                ) : null}
              </div>
              {snapshot.checkin.onboarding.pending.map((item) => (
                <div key={item.key} className="dsm-loomy-row" style={{ justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 12 }}>
                    {item.title} (+{item.points} 积分)
                  </span>
                  <button
                    type="button"
                    className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
                    disabled={!!busy}
                    onClick={() =>
                      runAction(`task-${item.key}`, async () => {
                        const res = await apiFetch<{ snapshot: LoomySnapshot }>('/tasks/claim', {
                          method: 'POST',
                          body: JSON.stringify({ key: item.key }),
                        })
                        if (res.snapshot) onUpdate(res.snapshot)
                        setNotice(`已领取 ${item.title}`)
                      })
                    }
                  >
                    领取
                  </button>
                </div>
              ))}
            </div>
          ) : null}

          {snapshot.checkin?.inviteCodes && snapshot.checkin.inviteCodes.length > 0 ? (
            <div className="dsm-loomy-row">
              <span className="dsm-loomy-sub">我的邀请码：</span>
              {snapshot.checkin.inviteCodes.map((inv) => (
                <span key={inv.code} className="dsm-loomy-badge dsm-loomy-badge-blue">
                  {inv.code} ({inv.usedCount}/{inv.maxUses || '∞'})
                </span>
              ))}
            </div>
          ) : null}

          {snapshot.checkin?.activated === false ? (
            <div className="dsm-loomy-row">
              <input
                className="dsm-loomy-input"
                placeholder="输入 6 位邀请码（双方各得 5000 积分，每账号限一次）"
                value={inviteInput}
                onChange={(e) => setInviteInput(e.target.value)}
              />
              <button
                type="button"
                className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
                disabled={!!busy || !inviteInput.trim()}
                onClick={() =>
                  runAction('invite', async () => {
                    const res = await apiFetch<{ snapshot: LoomySnapshot }>('/invite/bind', {
                      method: 'POST',
                      body: JSON.stringify({ inviteCode: inviteInput.trim() }),
                    })
                    setInviteInput('')
                    if (res.snapshot) onUpdate(res.snapshot)
                    setNotice('邀请码绑定成功')
                  })
                }
              >
                绑定邀请码
              </button>
            </div>
          ) : null}
        </section>
      ) : null}

      <section className="dsm-loomy-section">
        <div className="dsm-loomy-section-head">
          <h4 className="dsm-loomy-section-title">本机 Loomy 客户端账号</h4>
          <button
            type="button"
            className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
            disabled={!!busy}
            onClick={() =>
              runAction('scan-desktop', async () => {
                const snap = await apiFetch<LoomySnapshot>('/snapshot?detail=1')
                onUpdate(snap)
              })
            }
          >
            重新扫描本机
          </button>
        </div>

        {snapshot.desktopCandidates.length === 0 ? (
          <p className="dsm-loomy-sub">
            未检测到本机 Loomy 桌面端登录数据（LevelDB），可使用下方短信登录或手动导入 session。
          </p>
        ) : (
          snapshot.desktopCandidates.map((cand) => (
            <div key={cand.key} className="dsm-loomy-candidate">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span style={{ fontSize: 12, fontWeight: 600 }}>
                  {cand.maskedPhone || cand.phone || cand.userid || cand.key}{' '}
                  <span className="dsm-loomy-badge dsm-loomy-badge-green">本机桌面已登录</span>
                </span>
                <span className="dsm-loomy-sub">
                  {cand.source} · {cand.alreadyAdded ? '已在账号池中' : '可一键导入'}
                </span>
              </div>
              <button
                type="button"
                className="dsm-loomy-btn dsm-loomy-btn-primary dsm-loomy-btn-sm"
                disabled={!!busy}
                onClick={() =>
                  runAction('import-desktop', async () => {
                    const res = await apiFetch<{ snapshot: LoomySnapshot }>('/accounts/desktop', {
                      method: 'POST',
                      body: '{}',
                    })
                    onUpdate(res.snapshot)
                    setNotice('已读取并导入本机 Loomy 桌面端登录态')
                  })
                }
              >
                {cand.alreadyAdded ? '重新同步' : '一键导入'}
              </button>
            </div>
          ))
        )}
      </section>

      <section className="dsm-loomy-section">
        <h4 className="dsm-loomy-section-title">手机号短信登录</h4>
        <div className="dsm-loomy-row">
          <input
            className="dsm-loomy-input"
            placeholder="请输入 11 位手机号（如 13800138000）"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <button
            type="button"
            className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
            disabled={!!busy || !phone.trim()}
            onClick={() =>
              runAction('sms-send', async () => {
                const res = await apiFetch<{ msgid: string; maskedPhone: string }>('/sms/send', {
                  method: 'POST',
                  body: JSON.stringify({ phone }),
                })
                setMsgid(String(res.msgid || ''))
                setNotice(`验证码已发送至 ${res.maskedPhone || phone}`)
              })
            }
          >
            发送验证码
          </button>
        </div>
        {(msgid || smsCode) ? (
          <div className="dsm-loomy-row">
            <input
              className="dsm-loomy-input"
              placeholder="短信验证码"
              value={smsCode}
              onChange={(e) => setSmsCode(e.target.value)}
            />
            <input
              className="dsm-loomy-input"
              placeholder="msgid"
              value={msgid}
              onChange={(e) => setMsgid(e.target.value)}
            />
            <button
              type="button"
              className="dsm-loomy-btn dsm-loomy-btn-primary dsm-loomy-btn-sm"
              disabled={!!busy || !smsCode.trim() || !msgid.trim()}
              onClick={() =>
                runAction('sms-login', async () => {
                  const res = await apiFetch<{ snapshot: LoomySnapshot }>('/sms/login', {
                    method: 'POST',
                    body: JSON.stringify({ phone, code: smsCode, msgid }),
                  })
                  setSmsCode('')
                  setMsgid('')
                  onUpdate(res.snapshot)
                  setNotice('短信登录成功并已添加到账号池')
                })
              }
            >
              验证并登录
            </button>
          </div>
        ) : null}
      </section>

      <section className="dsm-loomy-section">
        <h4 className="dsm-loomy-section-title">手动导入 Session</h4>
        <div className="dsm-loomy-row">
          <input
            className="dsm-loomy-input"
            placeholder="粘贴 Loomy 登录 session token（14 天有效期）"
            value={sessionInput}
            onChange={(e) => setSessionInput(e.target.value)}
          />
          <button
            type="button"
            className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
            disabled={!!busy || !sessionInput.trim()}
            onClick={() =>
              runAction('import-session', async () => {
                const res = await apiFetch<{ snapshot: LoomySnapshot }>('/accounts/import', {
                  method: 'POST',
                  body: JSON.stringify({ session: sessionInput }),
                })
                setSessionInput('')
                onUpdate(res.snapshot)
                setNotice('Session 导入成功')
              })
            }
          >
            导入会话
          </button>
        </div>
      </section>

      <section className="dsm-loomy-section">
        <div className="dsm-loomy-section-head">
          <h4 className="dsm-loomy-section-title">多账号故障转移池</h4>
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
                  setNotice('账号池巡检完成')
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
                  setNotice('已重置全部账号冷却状态')
                })
              }
            >
              重置冷却
            </button>
            <button
              type="button"
              className="dsm-loomy-btn dsm-loomy-btn-primary dsm-loomy-btn-sm"
              disabled={!!busy}
              onClick={() =>
                runAction('save-pool', async () => {
                  const snap = await apiFetch<LoomySnapshot>('/pool/save', {
                    method: 'POST',
                    body: JSON.stringify({
                      poolFailoverEnabled: poolEnabled,
                      autoCheckin,
                      autoClaimTasks: autoClaim,
                      poolOrderIds: poolOrder,
                    }),
                  })
                  onUpdate(snap)
                  setNotice('账号池配置已保存')
                })
              }
            >
              保存配置
            </button>
          </div>
        </div>

        <label className="dsm-loomy-pref">
          <input type="checkbox" checked={poolEnabled} onChange={(e) => setPoolEnabled(e.target.checked)} />
          <span>启用多账号故障转移（限流、余额不足、503/504 或疑似 401 时自动无感切换下一可用账号）</span>
        </label>
        <label className="dsm-loomy-pref">
          <input type="checkbox" checked={autoCheckin} onChange={(e) => setAutoCheckin(e.target.checked)} />
          <span>后台自动执行每日签到（按北京时间每日周期触发）</span>
        </label>
        <label className="dsm-loomy-pref">
          <input type="checkbox" checked={autoClaim} onChange={(e) => setAutoClaim(e.target.checked)} />
          <span>自动领取可完成的新手任务积分</span>
        </label>

        {snapshot.accounts.length > 0 ? (
          <table className="dsm-loomy-table">
            <thead>
              <tr>
                <th>账号</th>
                <th>状态</th>
                <th>来源</th>
                <th>总积分</th>
                <th>今日签到</th>
                <th>优先级</th>
              </tr>
            </thead>
            <tbody>
              {snapshot.accounts.map((acc) => {
                const badge = healthBadge(acc.health)
                return (
                <tr key={acc.id}>
                  <td>
                    <strong>{acc.label || acc.maskedPhone || acc.id}</strong>
                    {acc.current ? ' · 当前' : ''}
                  </td>
                  <td><span className={badge.cls}>{badge.text}</span></td>
                  <td>{acc.source || 'session'}</td>
                  <td>{acc.credits ? acc.credits.total.toLocaleString() : '—'}</td>
                  <td>{acc.lastCheckinDate === snapshot.checkin?.cycleDate ? '已签' : '未签'}</td>
                  <td>
                    <div className="dsm-loomy-row">
                      <button
                        type="button"
                        className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
                        onClick={() => moveOrder(acc.id, -1)}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
                        onClick={() => moveOrder(acc.id, 1)}
                      >
                        ↓
                      </button>
                    </div>
                  </td>
                </tr>
                )
              })}
            </tbody>
          </table>
        ) : null}
      </section>
    </div>
  )
}
