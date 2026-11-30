import React, { useEffect, useState } from 'react'
import type { LoomyCapabilities, LoomySnapshot } from '../types.ts'

export function CapabilitiesPanel(props: {
  snapshot: LoomySnapshot
  apiFetch: <T = any>(path: string, init?: RequestInit) => Promise<T>
  onUpdate: (snap: LoomySnapshot) => void
  onSidebarPanelChanged?: (enabled: boolean) => void
}) {
  const { snapshot, apiFetch, onUpdate, onSidebarPanelChanged } = props
  const [draft, setDraft] = useState<LoomyCapabilities>(snapshot.capabilities)
  const [busy, setBusy] = useState(false)
  const [sidebarBusy, setSidebarBusy] = useState(false)
  const [err, setErr] = useState<string | undefined>()
  const [notice, setNotice] = useState<string | undefined>()

  useEffect(() => {
    setDraft(snapshot.capabilities)
  }, [JSON.stringify(snapshot.capabilities)])

  const saveSidebar = async (enabled: boolean) => {
    const prev = draft.sidebarPanelEnabled
    setSidebarBusy(true)
    setErr(undefined)
    setNotice(undefined)
    setDraft((d) => ({ ...d, sidebarPanelEnabled: enabled }))
    try {
      const snap = await apiFetch<LoomySnapshot>('/capabilities/save', {
        method: 'POST',
        body: JSON.stringify({ sidebarPanelEnabled: enabled }),
      })
      onUpdate(snap)
      onSidebarPanelChanged?.(snap.capabilities.sidebarPanelEnabled)
      setNotice('侧边栏入口设置已更新')
    } catch (e: any) {
      setDraft((d) => ({ ...d, sidebarPanelEnabled: prev }))
      setErr(e?.message || String(e))
    } finally {
      setSidebarBusy(false)
    }
  }

  const save = async () => {
    setBusy(true)
    setErr(undefined)
    setNotice(undefined)
    try {
      const snap = await apiFetch<LoomySnapshot>('/capabilities/save', {
        method: 'POST',
        body: JSON.stringify(draft),
      })
      onUpdate(snap)
      onSidebarPanelChanged?.(snap.capabilities.sidebarPanelEnabled)
      setNotice('界面与能力设置已保存')
    } catch (e: any) {
      setErr(e?.message || String(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="dsm-loomy-panel-stack">
      {err ? <p className="dsm-loomy-error" role="alert">{err}</p> : null}
      {notice ? <p className="dsm-loomy-ok-banner">{notice}</p> : null}

      <section className="dsm-loomy-prefs dsm-loomy-pref-group">
        <h4 className="dsm-loomy-section-title">界面显示与积分胶囊</h4>
        <label className="dsm-loomy-pref">
          <input
            type="checkbox"
            checked={draft.showComposerCredits}
            onChange={(e) => setDraft((d) => ({ ...d, showComposerCredits: e.target.checked }))}
          />
          <span className="dsm-loomy-pref-copy">
            <span className="dsm-loomy-pref-label">在对话框显示 Loomy 剩余积分读数</span>
            <span className="dsm-loomy-pref-hint">仅在当前会话选用 Loomy 模型时显示，点击可快速切换账号与刷新余额。</span>
          </span>
        </label>
        <div className="dsm-loomy-row">
          <span className="dsm-loomy-sub">积分显示位置：</span>
          <select
            className="dsm-loomy-select"
            value={draft.composerDockPosition}
            onChange={(e) => setDraft((d) => ({ ...d, composerDockPosition: e.target.value === 'dock' ? 'dock' : 'composer' }))}
          >
            <option value="composer">输入框右侧（模型选择器旁）</option>
            <option value="dock">输入框底部状态栏</option>
          </select>
          <span className="dsm-loomy-sub" style={{ marginLeft: 8 }}>图标风格：</span>
          <select
            className="dsm-loomy-select"
            value={draft.iconStyle}
            onChange={(e) => setDraft((d) => ({ ...d, iconStyle: e.target.value === 'mono' ? 'mono' : 'color' }))}
          >
            <option value="color">彩色品牌图标</option>
            <option value="mono">单色极简图标</option>
          </select>
        </div>
        <div className="dsm-loomy-row">
          <span className="dsm-loomy-sub">积分轮询间隔：</span>
          <select
            className="dsm-loomy-select"
            value={String(draft.pollIntervalSec)}
            onChange={(e) => setDraft((d) => ({ ...d, pollIntervalSec: Number(e.target.value) }))}
          >
            <option value="60">1 分钟</option>
            <option value="300">5 分钟</option>
            <option value="600">10 分钟</option>
            <option value="1800">30 分钟</option>
          </select>
        </div>
      </section>

      <section className="dsm-loomy-prefs dsm-loomy-pref-group">
        <h4 className="dsm-loomy-section-title">独立全屏页面</h4>
        <label className="dsm-loomy-pref">
          <input
            type="checkbox"
            checked={draft.sidebarPanelEnabled}
            disabled={sidebarBusy}
            onChange={(e) => { void saveSidebar(e.target.checked) }}
          />
          <span className="dsm-loomy-pref-copy">
            <span className="dsm-loomy-pref-label">在左侧边栏显示 Loomy 独立入口</span>
            <span className="dsm-loomy-pref-hint">开启后会在主界面左侧导航栏增加 Loomy 页面入口，点击可直接查看账号池与模型列表。</span>
          </span>
        </label>
      </section>

      <section className="dsm-loomy-prefs dsm-loomy-pref-group">
        <h4 className="dsm-loomy-section-title">上游协议保护（已内置启用）</h4>
        <p className="dsm-loomy-pref-hint">
          • 官方客户端 UA（Loomy|Desktop|Electron|macOS）与 W3C traceparent / ChatId / MsgId 链路头自动补全。
        </p>
        <p className="dsm-loomy-pref-hint">
          • 上游 SSE 空响应自动切换非流式请求并在本地合成流式输出（含长耗时保活心跳）。
        </p>
        <p className="dsm-loomy-pref-hint">
          • 图片格式不兼容自动转写为 &lt;image_base64&gt; 标记并单次重发；DeepSeek 锁定 dated 快照 deepseek-v4-flash-1017。
        </p>
      </section>

      <div className="dsm-loomy-save-bar">
        <button type="button" className="dsm-loomy-btn dsm-loomy-btn-primary" disabled={busy} onClick={save}>
          {busy ? '保存中…' : '保存界面与能力配置'}
        </button>
      </div>
    </div>
  )
}
