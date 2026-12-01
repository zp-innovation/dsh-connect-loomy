import React, { useEffect, useMemo, useRef, useState } from 'react'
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

function sameOrder(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false
  return a.every((v, i) => v === b[i])
}

function moveModelId(ids: string[], sourceId: string, targetId: string, pos: 'before' | 'after'): string[] {
  const clean = ids.filter((id) => id !== sourceId)
  const idx = clean.indexOf(targetId)
  if (idx < 0) return ids
  clean.splice(pos === 'after' ? idx + 1 : idx, 0, sourceId)
  return clean
}

function sortModelsByOrder<T extends { id: string }>(models: readonly T[], order: readonly string[] | undefined): T[] {
  const list = [...models]
  if (!Array.isArray(order) || order.length === 0) return list
  const rank = new Map<string, number>()
  for (let i = 0; i < order.length; i++) {
    const key = String(order[i] ?? '').trim()
    if (key && !rank.has(key)) rank.set(key, i)
  }
  if (rank.size === 0) return list
  return list
    .map((item, idx) => ({ item, idx, rank: rank.has(item.id) ? rank.get(item.id)! : Number.MAX_SAFE_INTEGER }))
    .sort((a, b) => (a.rank !== b.rank ? a.rank - b.rank : a.idx - b.idx))
    .map((entry) => entry.item)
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

  const serverOrderIds = snapshot.models.map((m) => m.id)
  const [orderedIds, setOrderedIds] = useState<string[]>(serverOrderIds)
  const [visibleIds, setVisibleIds] = useState<string[]>(snapshot.visibleModelIds)
  const [imageIds, setImageIds] = useState<string[]>(defaultImgIds)
  const [defaultEfforts, setDefaultEfforts] = useState<Record<string, string>>(snapshot.capabilities.defaultEfforts)
  const [contextOverrides, setContextOverrides] = useState<Record<string, number>>(snapshot.capabilities.contextOverrides)
  const [probes, setProbes] = useState<Record<string, LoomyModelProbeResult>>(snapshot.probes)
  const [busy, setBusy] = useState<string | undefined>()
  const [err, setErr] = useState<string | undefined>()
  const [notice, setNotice] = useState<string | undefined>()
  const dragIdRef = useRef<string | null>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  const [dropTarget, setDropTarget] = useState<{ id: string; pos: 'before' | 'after' } | null>(null)

  useEffect(() => {
    setOrderedIds(snapshot.models.map((m) => m.id))
    const nextImg = snapshot.capabilities.imageModelIds.length > 0
      ? snapshot.capabilities.imageModelIds
      : snapshot.models.filter((m) => m.vision).map((m) => m.id)
    setVisibleIds(snapshot.visibleModelIds)
    setImageIds(nextImg)
    setDefaultEfforts(snapshot.capabilities.defaultEfforts)
    setContextOverrides(snapshot.capabilities.contextOverrides)
    setProbes(snapshot.probes)
  }, [
    snapshot.models.map((m) => m.id).join(','),
    snapshot.visibleModelIds.join(','),
    snapshot.capabilities.imageModelIds.join(','),
    JSON.stringify(snapshot.capabilities.defaultEfforts),
    JSON.stringify(snapshot.capabilities.contextOverrides),
    JSON.stringify(snapshot.probes),
  ])

  const orderedModels = useMemo(
    () => sortModelsByOrder(snapshot.models, orderedIds),
    [snapshot.models, orderedIds],
  )

  const dirty =
    !sameOrder(orderedIds, serverOrderIds) ||
    visibleIds.join(',') !== snapshot.visibleModelIds.join(',') ||
    imageIds.join(',') !== defaultImgIds.join(',') ||
    JSON.stringify(defaultEfforts) !== JSON.stringify(snapshot.capabilities.defaultEfforts) ||
    JSON.stringify(contextOverrides) !== JSON.stringify(snapshot.capabilities.contextOverrides)

  const toggleIn = (arr: string[], id: string, checked: boolean) =>
    checked ? (arr.includes(id) ? arr : [...arr, id]) : arr.filter((x) => x !== id)

  const runAction = async (key: string, fn: () => Promise<void>) => {
    setBusy(key)
    setErr(undefined)
    setNotice(undefined)
    try { await fn() } catch (e: any) { setErr(e?.message || String(e)) } finally { setBusy(undefined) }
  }

  const persistOrder = async (nextOrder: string[]) => {
    setOrderedIds(nextOrder)
    await runAction('saveOrder', async () => {
      const snap = await apiFetch<LoomySnapshot>('/models/save', {
        method: 'POST',
        body: JSON.stringify({
          modelOrder: nextOrder,
          visibleModelIds: visibleIds,
          imageModelIds: imageIds,
          defaultEfforts,
          contextOverrides,
        }),
      })
      onUpdate(snap)
      setNotice('模型排序已保存并同步至 DSH')
    })
  }

  const clearDrag = () => {
    dragIdRef.current = null
    setDragId(null)
    setDropTarget(null)
  }

  return (
    <section className="dsm-loomy-models" aria-label="模型">
      {err ? <p className="dsm-loomy-error" role="alert">{err}</p> : null}
      {notice ? <p className="dsm-loomy-ok-banner">{notice}</p> : null}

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

      <div className="dsm-loomy-model-list" onDragOver={(e) => { e.preventDefault() }}>
        {orderedModels.map((model) => {
          const enabled = visibleIds.includes(model.id)
          const imgChecked = imageIds.includes(model.id)
          const ctxChoices = contextChoicesFor(model)
          const currentCtx = contextOverrides[model.id] ?? ctxChoices[ctxChoices.length - 1] ?? model.contextWindow
          const probe = probes[model.id]
          const isDragging = dragId === model.id
          const dropClass = dropTarget?.id === model.id
            ? (dropTarget.pos === 'before' ? ' dsm-loomy-model-row-drop-before' : ' dsm-loomy-model-row-drop-after')
            : ''

          return (
            <div
              key={model.id}
              draggable={!busy}
              onDragStart={(e) => {
                const target = e.target as HTMLElement | null
                if (target && /^(INPUT|SELECT|OPTION|TEXTAREA|BUTTON)$/.test(target.tagName)) {
                  e.preventDefault()
                  return
                }
                dragIdRef.current = model.id
                setDragId(model.id)
                e.dataTransfer.effectAllowed = 'move'
                e.dataTransfer.setData('text/plain', model.id)
              }}
              onDragOver={(e) => {
                e.preventDefault()
                const sourceId = dragIdRef.current
                if (!sourceId || sourceId === model.id) {
                  if (dropTarget) setDropTarget(null)
                  return
                }
                e.dataTransfer.dropEffect = 'move'
                const rect = e.currentTarget.getBoundingClientRect()
                const pos: 'before' | 'after' = e.clientY < rect.top + rect.height / 2 ? 'before' : 'after'
                if (dropTarget?.id !== model.id || dropTarget.pos !== pos) setDropTarget({ id: model.id, pos })
              }}
              onDrop={(e) => {
                e.preventDefault()
                const sourceId = dragIdRef.current || e.dataTransfer.getData('text/plain')
                const rect = e.currentTarget.getBoundingClientRect()
                const pos: 'before' | 'after' = dropTarget?.id === model.id
                  ? dropTarget.pos
                  : (e.clientY < rect.top + rect.height / 2 ? 'before' : 'after')
                clearDrag()
                if (!sourceId || sourceId === model.id) return
                const nextOrder = moveModelId(orderedModels.map((m) => m.id), sourceId, model.id, pos)
                if (!sameOrder(nextOrder, orderedModels.map((m) => m.id))) void persistOrder(nextOrder)
              }}
              onDragEnd={clearDrag}
              className={
                'dsm-loomy-model-row'
                + (enabled ? '' : ' is-disabled')
                + (isDragging ? ' dsm-loomy-model-row-dragging' : '')
                + dropClass
              }
            >
              <div className="dsm-loomy-model-head">
                <div className="dsm-loomy-model-title-wrap">
                <span className="dsm-loomy-drag-handle" title="拖拽调整模型顺序" aria-label={`拖拽排序 ${model.name}`}>⋮⋮</span>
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
                </div>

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
              setOrderedIds(serverOrderIds)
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
                  modelOrder: orderedIds,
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
