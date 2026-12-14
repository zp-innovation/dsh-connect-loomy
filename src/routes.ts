import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Context } from '@deepseek-ai/cordis'
import { LOOMY_PROVIDER, LOOMY_ROUTE_PREFIX } from './constants.ts'
import { readConfig, writeConfig } from './store.ts'
import { accountFromSession, readAccounts, upsertAccount, removeAccount, selectAccount } from './accounts.ts'
import {
  _pure, bindInviteCode, claimAllTasks, credentialOf, fetchBalances, fetchOnboarding,
  loginBySmsCode, publicUsage, readUsage, sendSmsCode,
} from './protocol.ts'
import { refreshModels } from './catalog.ts'
import { toDshEffortId } from './adapter.ts'
import { readLogs } from './logger.ts'
import { publicAccount, settingsNamespaceOf } from './config.ts'
import { resetAccountHealth } from './pool.ts'
import {
  buildSnapshot, checkinAccount, clearAccountCreditCache,
  importDesktopIntoPool, recordFailure, runModelProbe, sweepPool,
} from './snapshot.ts'

const MAX_BODY_BYTES = 1024 * 1024

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  const payload = JSON.stringify(body)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  })
  res.end(payload)
}

async function readJsonBody(req: IncomingMessage): Promise<any> {
  if ((req as any).body && typeof (req as any).body === 'object') return (req as any).body
  const chunks: Buffer[] = []
  let total = 0
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    total += buf.length
    if (total > MAX_BODY_BYTES) throw new Error('请求体过大')
    chunks.push(buf)
  }
  const text = Buffer.concat(chunks).toString('utf8').trim()
  if (!text) return {}
  try {
    return JSON.parse(text)
  } catch {
    throw new Error('JSON 请求体格式错误')
  }
}

function disposeHandle(handle: unknown): void {
  if (typeof handle === 'function') handle()
  else if (handle && typeof (handle as { dispose?: () => void }).dispose === 'function') {
    (handle as { dispose: () => void }).dispose()
  }
}

function refreshDiscovery(ctx: Context): void {
  // DSH 模型目录监听 llm/models-updated，参数是 { provider } 对象（见 dsh-connect-codearts）。
  // 旧代码传字符串且调用不存在的 refreshModelDiscovery，导致停用后选择框不刷新。
  try {
    ;(ctx as any).emit?.('llm/models-updated', { provider: LOOMY_PROVIDER })
  } catch {}
  try {
    ;(ctx as any).emit?.('llm/adapters-updated')
  } catch {}
}

export function registerRoutes(ctx: Context): void {
  ctx.inject(['webServer'], (services: any) => {
    const server = services.webServer
    if (!server) return

    const disposers: Array<() => void> = []

    const mount = (
      subPath: string,
      method: 'GET' | 'POST',
      fn: (req: IncomingMessage, res: ServerResponse, url: URL) => Promise<void>,
    ) => {
      const fullPath = LOOMY_ROUTE_PREFIX + subPath
      if (typeof server.register === 'function') {
        const handle = server.register({
          kind: 'exact',
          path: fullPath,
          handler: async (req: IncomingMessage, res: ServerResponse) => {
            if (req.method !== method) {
              sendJson(res, 405, { error: 'method not allowed' })
              return
            }
            try {
              const url = new URL(req.url ?? '/', 'http://127.0.0.1')
              await fn(req, res, url)
            } catch (error: any) {
              const msg = error?.message || String(error)
              recordFailure(msg)
              sendJson(res, 500, { error: msg })
            }
          },
        })
        disposers.push(() => disposeHandle(handle))
      } else if (typeof server[method.toLowerCase()] === 'function') {
        server[method.toLowerCase()](fullPath, async (c: any) => {
          const fakeReq = { method, url: fullPath, body: c?.body } as unknown as IncomingMessage
          const fakeRes = {
            _status: 200,
            writeHead: (status: number) => { fakeRes._status = status },
            end: (text: string) => c.status(fakeRes._status || 200).json(JSON.parse(text)),
          } as any
          const url = new URL('http://127.0.0.1' + fullPath)
          if (c?.query && typeof c.query === 'object') {
            for (const [k, v] of Object.entries(c.query)) {
              if (v !== undefined) url.searchParams.set(k, String(v))
            }
          }
          await fn(fakeReq, fakeRes as ServerResponse, url)
        })
      }
    }

    mount('/status', 'GET', async (_req, res, url) => {
      const detail = url.searchParams.get('detail') === '1'
      const snap = await buildSnapshot(ctx, { detail })
      sendJson(res, 200, snap)
    })

    mount('/snapshot', 'GET', async (_req, res, url) => {
      const fast = url.searchParams.get('fast') === '1'
      const detail = url.searchParams.get('detail') === '1'
      const forceCredits = url.searchParams.get('refresh') === '1'
      const snap = await buildSnapshot(ctx, { detail, forceCredits, fast })
      sendJson(res, 200, snap)
    })

    mount('/toggle', 'POST', async (req, res) => {
      const body = await readJsonBody(req)
      await writeConfig(ctx, { enabled: body.enabled !== false })
      refreshDiscovery(ctx)
      sendJson(res, 200, await buildSnapshot(ctx))
    })

    mount('/account-credits', 'GET', async (_req, res, url) => {
      const force = url.searchParams.get('refresh') === '1'
      const snap = await buildSnapshot(ctx, { forceCredits: force })
      sendJson(res, 200, {
        accounts: snap.accounts.map((a) => ({
          id: a.id,
          accountName: a.label || a.maskedPhone || a.phone || a.id,
          selected: a.current,
          current: a.current,
          credits: a.credits?.total,
          daily: a.credits?.daily,
          permanent: a.credits?.permanent,
          dailyQuota: a.credits?.dailyQuota,
          nearestExpiryMs: a.credits?.dailyResetAt ? Date.parse(a.credits.dailyResetAt) : undefined,
        })),
      })
    })

    mount('/accounts/import', 'POST', async (req, res) => {
      const body = await readJsonBody(req)
      const session = typeof body.session === 'string' ? body.session.trim() : ''
      if (!session) return sendJson(res, 400, { error: '缺少 session' })
      const cfg = await readConfig(ctx)
      const account = accountFromSession(session, {
        label: body.label,
        phone: body.phone,
        userid: body.userid,
        source: 'manual',
      })
      const accounts = upsertAccount(cfg, account)
      await writeConfig(ctx, { accounts, activeAccountId: cfg.activeAccountId || account.id })
      clearAccountCreditCache(account.id)
      resetAccountHealth(account.id)
      refreshDiscovery(ctx)
      sendJson(res, 200, { ok: true, account: publicAccount(account), snapshot: await buildSnapshot(ctx, { detail: true }) })
    })

    mount('/accounts/desktop', 'POST', async (_req, res) => {
      try {
        await importDesktopIntoPool(ctx)
        refreshDiscovery(ctx)
        sendJson(res, 200, { ok: true, snapshot: await buildSnapshot(ctx, { detail: true }) })
      } catch (error: any) {
        sendJson(res, 404, { error: error?.message || String(error) })
      }
    })

    mount('/accounts/select', 'POST', async (req, res) => {
      const body = await readJsonBody(req)
      const cfg = await readConfig(ctx)
      try {
        const activeAccountId = selectAccount(cfg, String(body.id || body.accountId || ''))
        await writeConfig(ctx, { activeAccountId })
        refreshDiscovery(ctx)
        sendJson(res, 200, { ok: true, activeAccountId, snapshot: await buildSnapshot(ctx, { detail: true }) })
      } catch (error: any) {
        sendJson(res, 400, { error: error?.message || String(error) })
      }
    })

    mount('/accounts/remove', 'POST', async (req, res) => {
      const body = await readJsonBody(req)
      const cfg = await readConfig(ctx)
      const targetId = String(body.id || body.accountId || '')
      const accounts = removeAccount(cfg, targetId)
      const activeAccountId = accounts.some((a) => a.id === cfg.activeAccountId) ? cfg.activeAccountId : (accounts[0]?.id ?? '')
      await writeConfig(ctx, { accounts, activeAccountId })
      clearAccountCreditCache(targetId)
      resetAccountHealth(targetId)
      refreshDiscovery(ctx)
      sendJson(res, 200, { ok: true, accounts: accounts.map(publicAccount), snapshot: await buildSnapshot(ctx, { detail: true }) })
    })

    mount('/sms/send', 'POST', async (req, res) => {
      const body = await readJsonBody(req)
      try {
        const msgid = await sendSmsCode(String(body.phone || ''))
        sendJson(res, 200, { ok: true, msgid, maskedPhone: _pure.maskPhone(String(body.phone || '')) })
      } catch (error: any) {
        sendJson(res, 400, { error: error?.message || String(error) })
      }
    })

    mount('/sms/login', 'POST', async (req, res) => {
      const body = await readJsonBody(req)
      try {
        const result = await loginBySmsCode(String(body.phone || ''), String(body.code || ''), String(body.msgid || ''))
        if (!result?.session) throw new Error('上游未返回 session')
        const cfg = await readConfig(ctx)
        const masked = _pure.maskPhone(String(body.phone || ''))
        const account = accountFromSession(result.session, {
          phone: body.phone,
          maskedPhone: masked || undefined,
          userid: result.userid,
          label: masked || String(body.phone || result.userid),
          source: 'sms',
        })
        const accounts = upsertAccount(cfg, account)
        await writeConfig(ctx, { accounts, activeAccountId: account.id })
        clearAccountCreditCache(account.id)
        resetAccountHealth(account.id)
        refreshDiscovery(ctx)
        sendJson(res, 200, { ok: true, account: publicAccount(account), snapshot: await buildSnapshot(ctx, { detail: true }) })
      } catch (error: any) {
        sendJson(res, 400, { error: error?.message || String(error) })
      }
    })

    mount('/models', 'GET', async (_req, res, url) => {
      const cfg = await readConfig(ctx)
      const account = readAccounts(cfg).find((a) => a.id === cfg.activeAccountId) ?? readAccounts(cfg)[0]
      const models = await refreshModels(account?.session, url.searchParams.get('force') === '1')
      sendJson(res, 200, { ok: true, models: Object.values(models) })
    })

    mount('/models/refresh', 'POST', async (_req, res) => {
      sendJson(res, 200, await buildSnapshot(ctx, { forceModels: true }))
    })

    mount('/models/save', 'POST', async (req, res) => {
      const body = await readJsonBody(req)
      const patch: Record<string, unknown> = {}
      if (Array.isArray(body.visibleModelIds)) patch.enabledModelIds = body.visibleModelIds.map(String)
      if (Array.isArray(body.modelOrder)) patch.modelOrder = body.modelOrder.map(String)
      if (Array.isArray(body.imageModelIds)) patch.imageModelIds = body.imageModelIds.map(String)
      if (body.defaultEfforts && typeof body.defaultEfforts === 'object') {
        const cleaned: Record<string, string> = {}
        for (const [k, v] of Object.entries(body.defaultEfforts)) {
          const norm = toDshEffortId(v)
          if (norm) cleaned[k] = norm
        }
        patch.defaultEfforts = cleaned
      }
      if (body.contextOverrides && typeof body.contextOverrides === 'object') patch.contextOverrides = body.contextOverrides
      await writeConfig(ctx, patch)
      refreshDiscovery(ctx)
      sendJson(res, 200, await buildSnapshot(ctx))
    })

    mount('/models/probe', 'POST', async (req, res) => {
      const body = await readJsonBody(req)
      const modelId = String(body.modelId || '')
      if (!modelId) return sendJson(res, 400, { error: '缺少 modelId' })
      const probe = await runModelProbe(ctx, modelId, body.speedtest === true)
      const snap = await buildSnapshot(ctx)
      sendJson(res, 200, { ok: true, probe, probes: snap.probes, snapshot: snap })
    })

    mount('/models/probe-batch', 'POST', async (req, res) => {
      const body = await readJsonBody(req)
      const snapBefore = await buildSnapshot(ctx)
      const mode = String(body.mode || 'enabled')
      const targetIds = mode === 'all'
        ? snapBefore.models.map((m) => m.id)
        : snapBefore.visibleModelIds
      const speedtest = mode === 'speedtest'
      for (const id of targetIds) {
        await runModelProbe(ctx, id, speedtest)
      }
      const snapAfter = await buildSnapshot(ctx)
      sendJson(res, 200, { ok: true, probes: snapAfter.probes, snapshot: snapAfter })
    })

    mount('/capabilities/save', 'POST', async (req, res) => {
      const body = await readJsonBody(req)
      const patch: Record<string, unknown> = {}
      if (typeof body.showComposerCredits === 'boolean') patch.showCreditsInMainUi = body.showComposerCredits
      if (body.composerDockPosition === 'dock' || body.composerDockPosition === 'composer') patch.composerDockPosition = body.composerDockPosition
      if (typeof body.pollIntervalSec === 'number') patch.pollIntervalSec = Math.min(3600, Math.max(30, Math.round(body.pollIntervalSec)))
      if (typeof body.sidebarPanelEnabled === 'boolean') patch.sidebarPanelEnabled = body.sidebarPanelEnabled
      if (body.iconStyle === 'mono' || body.iconStyle === 'color') patch.iconStyle = body.iconStyle
      if (typeof body.autoCheckin === 'boolean') patch.autoCheckin = body.autoCheckin
      if (typeof body.autoClaimTasks === 'boolean') patch.autoClaimTasks = body.autoClaimTasks
      if (typeof body.poolFailoverEnabled === 'boolean') patch.poolFailoverEnabled = body.poolFailoverEnabled
      if (typeof body.prioritizeExpiring === 'boolean') patch.prioritizeExpiring = body.prioritizeExpiring
      if (Array.isArray(body.poolOrderIds)) patch.poolOrderIds = body.poolOrderIds.map(String)
      await writeConfig(ctx, patch)
      try { ;(ctx as any).emit?.('loomy/config-updated') } catch {}
      sendJson(res, 200, await buildSnapshot(ctx))
    })

    mount('/pool/save', 'POST', async (req, res) => {
      const body = await readJsonBody(req)
      const patch: Record<string, unknown> = {}
      if (typeof body.poolFailoverEnabled === 'boolean') patch.poolFailoverEnabled = body.poolFailoverEnabled
      if (typeof body.prioritizeExpiring === 'boolean') patch.prioritizeExpiring = body.prioritizeExpiring
      if (typeof body.autoCheckin === 'boolean') patch.autoCheckin = body.autoCheckin
      if (typeof body.autoClaimTasks === 'boolean') patch.autoClaimTasks = body.autoClaimTasks
      if (Array.isArray(body.poolOrderIds)) patch.poolOrderIds = body.poolOrderIds.map(String)
      await writeConfig(ctx, patch)
      try { ;(ctx as any).emit?.('loomy/config-updated') } catch {}
      sendJson(res, 200, await buildSnapshot(ctx))
    })

    mount('/pool/sweep', 'POST', async (req, res) => {
      const body = await readJsonBody(req)
      const snapshot = await sweepPool(ctx, typeof body.modelId === 'string' ? body.modelId : undefined)
      sendJson(res, 200, { ok: true, snapshot })
    })

    mount('/pool/reset', 'POST', async (req, res) => {
      const body = await readJsonBody(req)
      resetAccountHealth(typeof body.accountId === 'string' && body.accountId ? body.accountId : undefined)
      sendJson(res, 200, { ok: true, snapshot: await buildSnapshot(ctx, { detail: true }) })
    })

    mount('/usage', 'GET', async (_req, res) => {
      const cfg = await readConfig(ctx)
      const account = readAccounts(cfg).find((a) => a.id === cfg.activeAccountId) ?? readAccounts(cfg)[0]
      if (!account) return sendJson(res, 404, { error: '没有可用账号' })
      try {
        const value = await readUsage(credentialOf(account.session))
        sendJson(res, 200, { ok: true, usage: publicUsage(value), credits: await fetchBalances(account.session) })
      } catch (error: any) {
        sendJson(res, 400, { error: error?.message || String(error) })
      }
    })

    mount('/checkin', 'POST', async (req, res) => {
      const body = await readJsonBody(req)
      try {
        if (body.all === true) {
          const cfg = await readConfig(ctx)
          const activeList = readAccounts(cfg).filter((a) => !a.disabled)
          if (!activeList.length) throw new Error('没有可用账号')
          let claimed = 0
          let done = 0
          let failed = 0
          const results: Array<{ accountId: string; outcome: string; message?: string }> = []
          for (const acc of activeList) {
            try {
              const out = await checkinAccount(ctx, acc.id, {
                inviteCode: body.inviteCode,
                claimTasks: body.tasks === true,
              })
              results.push({ accountId: acc.id, outcome: out.outcome, message: out.message })
              if (out.outcome === 'claimed') claimed += 1
              else if (out.outcome === 'done') done += 1
              else failed += 1
            } catch (e: any) {
              results.push({ accountId: acc.id, outcome: 'failed', message: e?.message || String(e) })
              failed += 1
            }
          }
          const snapshot = await buildSnapshot(ctx, { detail: true, forceCredits: true })
          const parts: string[] = []
          if (claimed > 0) parts.push(`新签 ${claimed} 个`)
          if (done > 0) parts.push(`已签 ${done} 个`)
          if (failed > 0) parts.push(`失败 ${failed} 个`)
          const message = `批量签到完成：${parts.join('，') || '无可用账号'}`
          sendJson(res, 200, {
            ok: failed === 0 || claimed > 0 || done > 0,
            outcome: claimed > 0 ? 'claimed' : done > 0 ? 'done' : 'failed',
            message,
            summary: { claimed, done, failed },
            results,
            snapshot,
          })
          return
        }
        const out = await checkinAccount(ctx, body.id || body.accountId, {
          inviteCode: body.inviteCode,
          claimTasks: body.tasks === true,
        })
        const snapshot = await buildSnapshot(ctx, { detail: true, forceCredits: true })
        sendJson(res, 200, { ok: out.outcome !== 'failed', ...out, snapshot })
      } catch (error: any) {
        sendJson(res, 400, { error: error?.message || String(error), outcome: 'failed' })
      }
    })

    mount('/tasks/claim', 'POST', async (req, res) => {
      const body = await readJsonBody(req)
      const cfg = await readConfig(ctx)
      const account = readAccounts(cfg).find((a) => a.id === cfg.activeAccountId) ?? readAccounts(cfg)[0]
      if (!account) return sendJson(res, 404, { error: '没有可用账号' })
      try {
        const ob = await fetchOnboarding(account.session)
        const targetKey = typeof body.key === 'string' && body.key ? body.key : undefined
        const tasksObj = targetKey ? { [targetKey]: false } : ((ob as any)?.tasks ?? {})
        const tasks = await claimAllTasks(account.session, tasksObj)
        clearAccountCreditCache(account.id)
        const snapshot = await buildSnapshot(ctx, { detail: true, forceCredits: true })
        sendJson(res, 200, { ok: true, tasks, snapshot })
      } catch (error: any) {
        sendJson(res, 400, { error: error?.message || String(error) })
      }
    })

    mount('/invite/bind', 'POST', async (req, res) => {
      const body = await readJsonBody(req)
      const cfg = await readConfig(ctx)
      const account = readAccounts(cfg).find((a) => a.id === cfg.activeAccountId) ?? readAccounts(cfg)[0]
      if (!account) return sendJson(res, 404, { error: '没有可用账号' })
      const code = _pure.normalizeInviteCode(String(body.inviteCode || body.code || ''))
      if (!code) return sendJson(res, 400, { error: '邀请码格式无效（6位字母/数字）' })
      const result = await bindInviteCode(account.session, code)
      clearAccountCreditCache(account.id)
      const snapshot = await buildSnapshot(ctx, { detail: true, forceCredits: true })
      sendJson(res, result.ok ? 200 : 400, { ...result, snapshot })
    })

    mount('/logs', 'GET', async (_req, res, url) => {
      const limit = Number(url.searchParams.get('limit')) || 200
      sendJson(res, 200, { ok: true, lines: readLogs(limit) })
    })

    ctx.effect(() => () => {
      for (const dispose of disposers.splice(0)) dispose()
    })
  })
}
