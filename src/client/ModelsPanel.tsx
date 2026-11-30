import React, { useEffect, useState } from 'react'
import type { LoomyModelProbeResult, LoomyPublicModel, LoomySnapshot } from '../types.ts'

function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${Math.round((n / 1_000_000) * 10) / 10}M`.replace(/\.0M$/, 'M')
  if (n >= 1000) return `${Math.round(n / 1000)}K`
  return n > 0 ? String(n) : '—'
}

function contextChoicesFor(model: LoomyPublicModel): number[] {
  const max = model.contextWindow
  if (!(max > 0)) return []
  const presets = [200_000, 500_000, 1_000_000].filter((v) => v <= max)
  if (!presets.includes(max)) {
    if (max >= 1_000_000 && !presets.includes(1_000_000)) presets.push(1_000_000)
    else if (presets.length === 0) presets.push(max)
  }
  return presets
}

const EFFORT_LABELS: Record<string, string> = {
  off: 'Off',
  minimal: 'Minimal',
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  xhigh: 'Xhigh',
  max: 'Max',
}

function normalizeEffortValue(val: string | undefined): string {
  if (!val) return ''
  const norm = val.trim().toLowerCase()
  return norm === 'none' ? 'off' : norm
}

function effortLabel(val: string): string {
  const norm = normalizeEffortValue(val)
  return EFFORT_LABELS[norm] ?? (norm ? `${norm.charAt(0).toUpperCase()}${norm.slice(1)}` : 'Low')
}

function outcomeLabel(outcome: LoomyModelProbeResult['outcome']): string {
  switch (outcome) {
    case 'out-of-credit': return '积分不足'
    case 'rate-limited': return '触发限流'
    case 'model-busy': return '模型繁忙'
    case 'rejected': return '凭据无效或未登录'
    default: return '请求异常'
  }
}

export function ModelsPanel(props: {
  snapshot: LoomySnapshot
  apiFetch: <T = any>(path: string, init?: RequestInit) => Promise<T>
  onUpdate: (snap: LoomySnapshot) => void
}) {
  const { snapshot, apiFetch, onUpdate } = props
  const defaultImgIds = snapshot.capabilities.imageModelIds.length > 0
    ? snapshot.capabilities.imageModelIds
    : snapshot.models.filter((m) => m.vision).map((m) => m.id)

  const [visibleIds, setVisibleIds] = useState<string[]>(snapshot.visibleModelIds)
  const [imageIds, setImageIds] = useState<string[]>(defaultImgIds)
  const [defaultEfforts, setDefaultEfforts] = useState<Record<string, string>>(snapshot.capabilities.defaultEfforts)
  const [contextOverrides, setContextOverrides] = useState<Record<string, number>>(snapshot.capabilities.contextOverrides)
  const [probes, setProbes] = useState<Record<string, LoomyModelProbeResult>>(snapshot.probes)
  const [busy, setBusy] = useState<string | undefined>()
  const [err, setErr] = useState<string | undefined>()

  useEffect(() => {
    const nextImg = snapshot.capabilities.imageModelIds.length > 0
      ? snapshot.capabilities.imageModelIds
      : snapshot.models.filter((m) => m.vision).map((m) => m.id)
    setVisibleIds(snapshot.visibleModelIds)
    setImageIds(nextImg)
    setDefaultEfforts(snapshot.capabilities.defaultEfforts)
    setContextOverrides(snapshot.capabilities.contextOverrides)
    setProbes(snapshot.probes)
  }, [
    snapshot.visibleModelIds.join(','),
    snapshot.capabilities.imageModelIds.join(','),
    JSON.stringify(snapshot.capabilities.defaultEfforts),
    JSON.stringify(snapshot.capabilities.contextOverrides),
    JSON.stringify(snapshot.probes),
  ])

  const dirty =
    visibleIds.join(',') !== snapshot.visibleModelIds.join(',') ||
    imageIds.join(',') !== defaultImgIds.join(',') ||
    JSON.stringify(defaultEfforts) !== JSON.stringify(snapshot.capabilities.defaultEfforts) ||
    JSON.stringify(contextOverrides) !== JSON.stringify(snapshot.capabilities.contextOverrides)

  const toggleIn = (arr: string[], id: string, checked: boolean) =>
    checked ? (arr.includes(id) ? arr : [...arr, id]) : arr.filter((x) => x !== id)

  const runAction = async (key: string, fn: () => Promise<void>) => {
    setBusy(key)
    setErr(undefined)
    try { await fn() } catch (e: any) { setErr(e?.message || String(e)) } finally { setBusy(undefined) }
  }

  return (
    <section className="dsm-loomy-models" aria-label="模型">
      {err ? <p className="dsm-loomy-error" role="alert">{err}</p> : null}

      <div className="dsm-loomy-models-head">
        <div className="dsm-loomy-models-title-wrap">
          <h3 className="dsm-loomy-models-title">
            <span>模型目录 ({snapshot.models.length})</span>
            {dirty ? <span className="dsm-loomy-models-dirty">有未保存修改</span> : null}
          </h3>
          <span className="dsm-loomy-sub">已启用 {visibleIds.length} 个模型</span>
        </div>

        <div className="dsm-loomy-models-head-actions">
          <button
            type="button"
            className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
            disabled={!!busy}
            onClick={() => runAction('refresh', async () => {
              const snap = await apiFetch<LoomySnapshot>('/models/refresh', { method: 'POST', body: '{}' })
              onUpdate(snap)
            })}
          >
            {busy === 'refresh' ? '刷新中…' : '从 Loomy 刷新'}
          </button>
          <button
            type="button"
            className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
            disabled={!!busy || visibleIds.length === 0}
            onClick={() => runAction('batch-enabled', async () => {
              const res = await apiFetch<{ probes: Record<string, LoomyModelProbeResult> }>('/models/probe-batch', {
                method: 'POST', body: JSON.stringify({ mode: 'enabled' }),
              })
              setProbes(res.probes)
            })}
          >
            一键测试启用模型
          </button>
          <button
            type="button"
            className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
            disabled={!!busy || visibleIds.length === 0}
            onClick={() => runAction('batch-speed', async () => {
              const res = await apiFetch<{ probes: Record<string, LoomyModelProbeResult> }>('/models/probe-batch', {
                method: 'POST', body: JSON.stringify({ mode: 'speedtest' }),
              })
              setProbes(res.probes)
            })}
          >
            一键测速启用模型
          </button>
        </div>
      </div>

      <div className="dsm-loomy-model-list">
        {snapshot.models.map((model) => {
          const enabled = visibleIds.includes(model.id)
          const imgChecked = imageIds.includes(model.id)
          const ctxChoices = contextChoicesFor(model)
          const currentCtx = contextOverrides[model.id] ?? ctxChoices[ctxChoices.length - 1] ?? model.contextWindow
          const probe = probes[model.id]

          return (
            <div key={model.id} className={`dsm-loomy-model-row${enabled ? '' : ' is-disabled'}`}>
              <div className="dsm-loomy-model-head">
                <label className="dsm-loomy-model-enabled">
                  <input
                    type="checkbox"
                    checked={enabled}
                    onChange={(e) => setVisibleIds((prev) => toggleIn(prev, model.id, e.target.checked))}
                  />
                  <span className="dsm-loomy-model-copy">
                    <span className="dsm-loomy-model-name">
                      <span>{model.name}</span>
                      {model.rate !== undefined ? (
                        <span className="dsm-loomy-model-rate">x{model.rate.toFixed(1)}</span>
                      ) : null}
                    </span>
                    {model.free ? (
                      <span className="dsm-loomy-badge dsm-loomy-badge-green">限时免费</span>
                    ) : model.id === 'auto' ? (
                      <span className="dsm-loomy-badge dsm-loomy-badge-gray">智能路由</span>
                    ) : model.rate !== undefined ? (
                      <span className="dsm-loomy-badge dsm-loomy-badge-blue">x{model.rate.toFixed(1)} 积分</span>
                    ) : null}
                    <span className="dsm-loomy-model-rate">{model.id}</span>
                  </span>
                </label>

                <div className="dsm-loomy-model-controls">
                  <label className="dsm-loomy-inline-check">
                    <input
                      type="checkbox"
                      checked={imgChecked}
                      onChange={(e) => setImageIds((prev) => toggleIn(prev, model.id, e.target.checked))}
                    />
                    <span>图片</span>
                  </label>
                  {ctxChoices.length > 0 ? (
                    <select
                      className="dsm-loomy-context-budget"
                      value={String(currentCtx)}
                      onChange={(e) => setContextOverrides((prev) => ({ ...prev, [model.id]: Number(e.target.value) }))}
                    >
                      {ctxChoices.map((v) => (
                        <option key={v} value={v}>{formatTokens(v)}</option>
                      ))}
                    </select>
                  ) : null}
                </div>
              </div>

              <div className="dsm-loomy-model-details">
                <div className="dsm-loomy-model-meta">
                  <span>最大上下文 {formatTokens(model.contextWindow)}</span>
                  <span>最大输出 {formatTokens(model.maxTokens)}</span>
                  {model.efforts.length > 0 ? (
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <span>默认推理:</span>
                      <select
                        className="dsm-loomy-effort-select"
                        value={normalizeEffortValue(defaultEfforts[model.id])}
                        onChange={(e) => {
                          const val = e.target.value
                          setDefaultEfforts((prev) => {
                            const next = { ...prev }
                            if (!val) delete next[model.id]
                            else next[model.id] = val
                            return next
                          })
                        }}
                      >
                        <option value="">跟随默认 ({effortLabel(model.defaultEffort || 'low')})</option>
                        {model.efforts.map((eff) => {
                          const norm = normalizeEffortValue(eff)
                          return <option key={norm} value={norm}>{effortLabel(norm)}</option>
                        })}
                      </select>
                    </label>
                  ) : null}
                </div>

                <div className="dsm-loomy-row">
                  <button
                    type="button"
                    className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
                    disabled={!!busy}
                    onClick={() => runAction(`test-${model.id}`, async () => {
                      const res = await apiFetch<{ probes: Record<string, LoomyModelProbeResult> }>('/models/probe', {
                        method: 'POST', body: JSON.stringify({ modelId: model.id, speedtest: false }),
                      })
                      setProbes(res.probes)
                    })}
                  >
                    {busy === `test-${model.id}` ? '测试中…' : '测试'}
                  </button>
                  <button
                    type="button"
                    className="dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm"
                    disabled={!!busy}
                    onClick={() => runAction(`speed-${model.id}`, async () => {
                      const res = await apiFetch<{ probes: Record<string, LoomyModelProbeResult> }>('/models/probe', {
                        method: 'POST', body: JSON.stringify({ modelId: model.id, speedtest: true }),
                      })
                      setProbes(res.probes)
                    })}
                  >
                    {busy === `speed-${model.id}` ? '测速中…' : '测速'}
                  </button>
                </div>
              </div>

              {probe ? (
                <div
                  className={`dsm-loomy-probe-line ${
                    probe.outcome === 'ok'
                      ? 'dsm-loomy-probe-ok'
                      : probe.outcome === 'model-busy' || probe.outcome === 'rate-limited'
                        ? 'dsm-loomy-probe-warn'
                        : 'dsm-loomy-probe-bad'
                  }`}
                >
                  {probe.outcome === 'ok'
                    ? probe.tps !== undefined
                      ? `✓ ${probe.tps} tok/s · 延迟 ${probe.ttftMs ?? probe.latencyMs} ms · ${probe.outputTokens ?? 0} tokens`
                      : `✓ 可用 · ${probe.latencyMs} ms`
                    : `✕ ${outcomeLabel(probe.outcome)}：${probe.message ?? '请求失败'}`}
                </div>
              ) : null}
            </div>
          )
        })}
      </div>

      {dirty ? (
        <div className="dsm-loomy-save-bar">
          <button
            type="button"
            className="dsm-loomy-btn dsm-loomy-btn-outline"
            disabled={!!busy}
            onClick={() => {
              setVisibleIds(snapshot.visibleModelIds)
              setImageIds(defaultImgIds)
              setDefaultEfforts(snapshot.capabilities.defaultEfforts)
              setContextOverrides(snapshot.capabilities.contextOverrides)
            }}
          >
            放弃修改
          </button>
          <button
            type="button"
            className="dsm-loomy-btn dsm-loomy-btn-primary"
            disabled={!!busy}
            onClick={() => runAction('save', async () => {
              const snap = await apiFetch<LoomySnapshot>('/models/save', {
                method: 'POST',
                body: JSON.stringify({
                  visibleModelIds: visibleIds,
                  imageModelIds: imageIds,
                  defaultEfforts,
                  contextOverrides,
                }),
              })
              onUpdate(snap)
            })}
          >
            保存模型配置
          </button>
        </div>
      ) : null}
    </section>
  )
}
