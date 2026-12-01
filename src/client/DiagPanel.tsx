import React from 'react'
import type { LoomySnapshot } from '../types.ts'

export function DiagPanel(props: { snapshot: LoomySnapshot }) {
  const { snapshot } = props
  return (
    <div className="dsm-loomy-panel-stack">
      <div className="dsm-loomy-diag-grid">
        <div className="dsm-loomy-diag-row">
          <span className="dsm-loomy-diag-label">插件标识 / 版本</span>
          <span className="dsm-loomy-diag-mono">{snapshot.plugin} · v{snapshot.version}</span>
        </div>
        <div className="dsm-loomy-diag-row">
          <span className="dsm-loomy-diag-label">供应商 ID / 网关</span>
          <span className="dsm-loomy-diag-mono">{snapshot.providerId} · {snapshot.origin}</span>
        </div>
        <div className="dsm-loomy-diag-row">
          <span className="dsm-loomy-diag-label">当前账号</span>
          <span>{snapshot.activeAccountName || '未登录'}</span>
        </div>
        <div className="dsm-loomy-diag-row">
          <span className="dsm-loomy-diag-label">目录来源</span>
          <span>
            {snapshot.catalogSource === 'remote' ? '上游实时目录' : '内置实测兜底目录'} · {snapshot.models.length} 个模型
            {snapshot.catalogRefreshedAtMs ? ` (${new Date(snapshot.catalogRefreshedAtMs).toLocaleTimeString()})` : ''}
          </span>
        </div>
        <div className="dsm-loomy-diag-row">
          <span className="dsm-loomy-diag-label">已启用模型</span>
          <span>{snapshot.visibleModelIds.length} / {snapshot.models.length}</span>
        </div>
        <div className="dsm-loomy-diag-row">
          <span className="dsm-loomy-diag-label">多账号故障转移</span>
          <span>
            {snapshot.capabilities.poolFailoverEnabled
              ? `已启用（${snapshot.accounts.length} 个账号）`
              : '单账号直连'}
          </span>
        </div>
        <div className="dsm-loomy-diag-row">
          <span className="dsm-loomy-diag-label">连接与恢复策略</span>
          <span className="dsm-loomy-diag-mono">Keep-Alive 池 (16) + 自动故障转移 + DSH 指数退避重试</span>
        </div>
        <div className="dsm-loomy-diag-row">
          <span className="dsm-loomy-diag-label">最近失败记录</span>
          <span className="dsm-loomy-diag-mono">
            {snapshot.recentFailures.length > 0 ? snapshot.recentFailures.join(' | ') : '无异常'}
          </span>
        </div>
      </div>

      {snapshot.poolLogs && snapshot.poolLogs.length > 0 ? (
        <section className="dsm-loomy-section">
          <h4 className="dsm-loomy-section-title">账号池调度日志</h4>
          <div className="dsm-loomy-log-list">
            {snapshot.poolLogs.map((entry, i) => (
              <div key={i}>
                [{new Date(entry.atMs).toLocaleTimeString()}] [{entry.level.toUpperCase()}] {entry.message}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="dsm-loomy-section">
        <h4 className="dsm-loomy-section-title">运行日志</h4>
        <div className="dsm-loomy-log-list">
          {snapshot.logs.length > 0
            ? snapshot.logs.map((line, i) => <div key={i}>{line}</div>)
            : <div>暂无日志</div>}
        </div>
      </section>
    </div>
  )
}
