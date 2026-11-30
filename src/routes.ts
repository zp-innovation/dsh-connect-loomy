import type { Context } from '@deepseek-ai/cordis'
import { LOOMY_ROUTE_PREFIX } from './constants.ts'
import { readConfig, writeConfig } from './store.ts'
import { accountFromSession, readAccounts, upsertAccount, removeAccount, selectAccount } from './accounts.ts'
import { fetchBalances, fetchModels, sendSmsCode, loginBySmsCode, claimDailyQuota, fetchOnboarding, claimAllTasks, readUsage, publicUsage, credentialOf } from './protocol.ts'
import { refreshModels } from './catalog.ts'
import { readLogs } from './logger.ts'
import { publicAccount } from './config.ts'
import type { LoomyAccount } from './types.ts'

function json(ctx: any, status: number, body: unknown) {
  return ctx.status(status).json(body)
}

async function bodyOf(ctx: any): Promise<any> {
  const body = ctx.body
  if (body && typeof body === 'object') return body
  if (typeof body === 'string') { try { return JSON.parse(body) } catch {} }
  return {}
}

export function registerRoutes(ctx: Context): void {
  ctx.inject(['webServer'], (services: any) => {
    const server = services.webServer
    if (!server?.get) return

    server.get(LOOMY_ROUTE_PREFIX + '/status', async (c: any) => {
      const cfg = await readConfig(ctx)
      const accounts = readAccounts(cfg).map(publicAccount)
      return json(c, 200, {
        plugin: 'dsh-connect-loomy',
        enabled: cfg.enabled !== false,
        accounts,
        activeAccountId: cfg.activeAccountId,
        models: Object.keys(await refreshModels()).length,
        logs: readLogs(50),
      })
    })

    server.post(LOOMY_ROUTE_PREFIX + '/accounts/import', async (c: any) => {
      const body = await bodyOf(c)
      const session = typeof body.session === 'string' ? body.session.trim() : ''
      if (!session) return json(c, 400, { error: '缺少 session' })
      const cfg = await readConfig(ctx)
      const account = accountFromSession(session, { label: body.label, phone: body.phone, userid: body.userid })
      const accounts = upsertAccount(cfg, account)
      await writeConfig(ctx, { accounts, activeAccountId: cfg.activeAccountId || account.id })
      return json(c, 200, { ok: true, account: publicAccount(account) })
    })

    server.post(LOOMY_ROUTE_PREFIX + '/accounts/desktop', async (c: any) => {
      const { readDesktopSession } = await import('./protocol.ts')
      const found = readDesktopSession()
      if (!found?.session) return json(c, 404, { error: '未在本机 Loomy 桌面端找到登录态' })
      const cfg = await readConfig(ctx)
      const account = accountFromSession(found.session, { phone: found.phone, userid: found.userid, label: found.maskedPhone || found.phone })
      const accounts = upsertAccount(cfg, account)
      await writeConfig(ctx, { accounts, activeAccountId: cfg.activeAccountId || account.id })
      return json(c, 200, { ok: true, account: publicAccount(account) })
    })

    server.post(LOOMY_ROUTE_PREFIX + '/accounts/select', async (c: any) => {
      const body = await bodyOf(c)
      const cfg = await readConfig(ctx)
      try {
        const activeAccountId = selectAccount(cfg, String(body.id || ''))
        await writeConfig(ctx, { activeAccountId })
        return json(c, 200, { ok: true, activeAccountId })
      } catch (error: any) {
        return json(c, 400, { error: error.message })
      }
    })

    server.post(LOOMY_ROUTE_PREFIX + '/accounts/remove', async (c: any) => {
      const body = await bodyOf(c)
      const cfg = await readConfig(ctx)
      const accounts = removeAccount(cfg, String(body.id || ''))
      const activeAccountId = accounts.some((a) => a.id === cfg.activeAccountId) ? cfg.activeAccountId : accounts[0]?.id
      await writeConfig(ctx, { accounts, activeAccountId })
      return json(c, 200, { ok: true, accounts: accounts.map(publicAccount) })
    })

    server.post(LOOMY_ROUTE_PREFIX + '/sms/send', async (c: any) => {
      const body = await bodyOf(c)
      try {
        const result = await sendSmsCode(String(body.phone || ''))
        return json(c, 200, { ok: true, msgid: result?.msgid ?? result })
      } catch (error: any) { return json(c, 400, { error: error.message }) }
    })

    server.post(LOOMY_ROUTE_PREFIX + '/sms/login', async (c: any) => {
      const body = await bodyOf(c)
      try {
        const result = await loginBySmsCode(String(body.phone || ''), String(body.code || ''), String(body.msgid || ''))
        if (!result?.session) throw new Error('上游未返回 session')
        const cfg = await readConfig(ctx)
        const account = accountFromSession(result.session, { phone: body.phone, userid: result.userid, label: body.phone })
        const accounts = upsertAccount(cfg, account)
        await writeConfig(ctx, { accounts, activeAccountId: account.id })
        return json(c, 200, { ok: true, account: publicAccount(account) })
      } catch (error: any) { return json(c, 400, { error: error.message }) }
    })

    server.get(LOOMY_ROUTE_PREFIX + '/models', async (c: any) => {
      const cfg = await readConfig(ctx)
      const account = readAccounts(cfg).find((a) => a.id === cfg.activeAccountId) ?? readAccounts(cfg)[0]
      const models = await refreshModels(account?.session, c.query?.force === '1')
      return json(c, 200, { ok: true, models: Object.values(models) })
    })

    server.get(LOOMY_ROUTE_PREFIX + '/usage', async (c: any) => {
      const cfg = await readConfig(ctx)
      const account = readAccounts(cfg).find((a) => a.id === cfg.activeAccountId) ?? readAccounts(cfg)[0]
      if (!account) return json(c, 404, { error: '没有可用账号' })
      try {
        const value = await readUsage(credentialOf(account.session))
        return json(c, 200, { ok: true, usage: publicUsage(value), credits: await fetchBalances(account.session) })
      } catch (error: any) { return json(c, 400, { error: error.message }) }
    })

    server.post(LOOMY_ROUTE_PREFIX + '/checkin', async (c: any) => {
      const body = await bodyOf(c)
      const cfg = await readConfig(ctx)
      const account = body.id ? readAccounts(cfg).find((a) => a.id === body.id) : (readAccounts(cfg).find((a) => a.id === cfg.activeAccountId) ?? readAccounts(cfg)[0])
      if (!account) return json(c, 404, { error: '没有可用账号' })
      try {
        const result = await claimDailyQuota(account.session, { inviteCode: body.inviteCode, deviceId: body.deviceId })
        let tasks: any = { skipped: true }
        if (body.tasks === true) {
          try {
            const onboarding = await fetchOnboarding(account.session)
            tasks = await claimAllTasks(account.session, (onboarding as any)?.tasks ?? [])
          } catch (error: any) { tasks = { skipped: false, error: error.message } }
        }
        return json(c, 200, { ok: true, result, tasks, outcome: result?.alreadyProcessed ? 'done' : 'claimed' })
      } catch (error: any) { return json(c, 400, { error: error.message, outcome: 'failed' }) }
    })

    server.get(LOOMY_ROUTE_PREFIX + '/logs', async (c: any) => {
      return json(c, 200, { ok: true, lines: readLogs(Number(c.query?.limit) || 200) })
    })
  })
}
