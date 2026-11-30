import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Context } from '@deepseek-ai/cordis'
import { LOOMY_ROUTE_PREFIX } from './constants.ts'
import { readConfig, writeConfig } from './store.ts'
import { accountFromSession, readAccounts, upsertAccount, removeAccount, selectAccount } from './accounts.ts'
import { fetchBalances, sendSmsCode, loginBySmsCode, claimDailyQuota, fetchOnboarding, claimAllTasks, readUsage, publicUsage, credentialOf } from './protocol.ts'
import { refreshModels } from './catalog.ts'
import { readLogs } from './logger.ts'
import { publicAccount, settingsNamespaceOf } from './config.ts'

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
  try {
    ;(ctx as any).llm?.refreshModelDiscovery?.(settingsNamespaceOf(ctx))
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
              sendJson(res, 500, { error: error?.message || String(error) })
            }
          },
        })
        disposers.push(() => disposeHandle(handle))
      } else if (typeof server[method.toLowerCase()] === 'function') {
        // Fallback for mock servers in unit tests
        server[method.toLowerCase()](fullPath, async (c: any) => {
          const fakeReq = { method, url: fullPath, body: c?.body } as unknown as IncomingMessage
          const fakeRes = {
            writeHead: (status: number) => ({ end: (text: string) => c.status(status).json(JSON.parse(text)) }),
            end: () => {},
          } as unknown as ServerResponse
          const url = new URL('http://127.0.0.1' + fullPath)
          if (c?.query && typeof c.query === 'object') {
            for (const [k, v] of Object.entries(c.query)) {
              if (v !== undefined) url.searchParams.set(k, String(v))
            }
          }
          await fn(fakeReq, {
            writeHead: (status: number) => { (fakeRes as any)._status = status },
            end: (text: string) => c.status((fakeRes as any)._status || 200).json(JSON.parse(text)),
          } as unknown as ServerResponse, url)
        })
      }
    }

    mount('/status', 'GET', async (_req, res) => {
      const cfg = await readConfig(ctx)
      const accounts = readAccounts(cfg).map(publicAccount)
      const activeAccount = readAccounts(cfg).find((a) => a.id === cfg.activeAccountId) ?? readAccounts(cfg)[0]
      sendJson(res, 200, {
        plugin: 'dsh-connect-loomy',
        enabled: cfg.enabled !== false,
        accounts,
        activeAccountId: cfg.activeAccountId || activeAccount?.id || '',
        models: Object.keys(await refreshModels(activeAccount?.session)).length,
        logs: readLogs(50),
      })
    })

    mount('/accounts/import', 'POST', async (req, res) => {
      const body = await readJsonBody(req)
      const session = typeof body.session === 'string' ? body.session.trim() : ''
      if (!session) return sendJson(res, 400, { error: '缺少 session' })
      const cfg = await readConfig(ctx)
      const account = accountFromSession(session, { label: body.label, phone: body.phone, userid: body.userid })
      const accounts = upsertAccount(cfg, account)
      await writeConfig(ctx, { accounts, activeAccountId: cfg.activeAccountId || account.id })
      refreshDiscovery(ctx)
      sendJson(res, 200, { ok: true, account: publicAccount(account) })
    })

    mount('/accounts/desktop', 'POST', async (_req, res) => {
      const { readDesktopSession } = await import('./protocol.ts')
      const found = readDesktopSession()
      if (!found?.session) return sendJson(res, 404, { error: '未在本机 Loomy 桌面端找到登录态' })
      const cfg = await readConfig(ctx)
      const account = accountFromSession(found.session, { phone: found.phone, userid: found.userid, label: found.maskedPhone || found.phone })
      const accounts = upsertAccount(cfg, account)
      await writeConfig(ctx, { accounts, activeAccountId: cfg.activeAccountId || account.id })
      refreshDiscovery(ctx)
      sendJson(res, 200, { ok: true, account: publicAccount(account) })
    })

    mount('/accounts/select', 'POST', async (req, res) => {
      const body = await readJsonBody(req)
      const cfg = await readConfig(ctx)
      try {
        const activeAccountId = selectAccount(cfg, String(body.id || ''))
        await writeConfig(ctx, { activeAccountId })
        refreshDiscovery(ctx)
        sendJson(res, 200, { ok: true, activeAccountId })
      } catch (error: any) {
        sendJson(res, 400, { error: error?.message || String(error) })
      }
    })

    mount('/accounts/remove', 'POST', async (req, res) => {
      const body = await readJsonBody(req)
      const cfg = await readConfig(ctx)
      const accounts = removeAccount(cfg, String(body.id || ''))
      const activeAccountId = accounts.some((a) => a.id === cfg.activeAccountId) ? cfg.activeAccountId : (accounts[0]?.id ?? '')
      await writeConfig(ctx, { accounts, activeAccountId })
      refreshDiscovery(ctx)
      sendJson(res, 200, { ok: true, accounts: accounts.map(publicAccount) })
    })

    mount('/sms/send', 'POST', async (req, res) => {
      const body = await readJsonBody(req)
      try {
        const result = await sendSmsCode(String(body.phone || ''))
        sendJson(res, 200, { ok: true, msgid: result?.msgid ?? result })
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
        const account = accountFromSession(result.session, { phone: body.phone, userid: result.userid, label: body.phone })
        const accounts = upsertAccount(cfg, account)
        await writeConfig(ctx, { accounts, activeAccountId: account.id })
        refreshDiscovery(ctx)
        sendJson(res, 200, { ok: true, account: publicAccount(account) })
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
      const cfg = await readConfig(ctx)
      const account = body.id
        ? readAccounts(cfg).find((a) => a.id === body.id)
        : (readAccounts(cfg).find((a) => a.id === cfg.activeAccountId) ?? readAccounts(cfg)[0])
      if (!account) return sendJson(res, 404, { error: '没有可用账号' })
      try {
        const result = await claimDailyQuota(account.session, { inviteCode: body.inviteCode, deviceId: body.deviceId })
        let tasks: any = { skipped: true }
        if (body.tasks === true) {
          try {
            const onboarding = await fetchOnboarding(account.session)
            tasks = await claimAllTasks(account.session, (onboarding as any)?.tasks ?? [])
          } catch (error: any) {
            tasks = { skipped: false, error: error?.message || String(error) }
          }
        }
        sendJson(res, 200, { ok: true, result, tasks, outcome: result?.alreadyProcessed ? 'done' : 'claimed' })
      } catch (error: any) {
        sendJson(res, 400, { error: error?.message || String(error), outcome: 'failed' })
      }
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
