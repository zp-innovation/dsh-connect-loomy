import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { Readable, Writable } from 'node:stream'
import { pathToFileURL } from 'node:url'
import { register } from 'node:module'

const root = resolve(import.meta.dirname, '..')
const appAsarNodeModules = 'C:\\Users\\Administrator\\AppData\\Local\\Programs\\DSH NEXT\\resources\\app.asar\\node_modules'

test('package declares DSH connector contract', () => {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  assert.equal(pkg.name, 'dsh-connect-loomy')
  assert.equal(pkg.main, './lib/index.js')
  assert.equal(pkg.exports['./client'], './lib/client.js')
  assert.equal(pkg.dsh?.bundle?.patch, './cordis.patch.yml')
  assert.equal(pkg.dsh?.client?.platform, 'web')
  assert.ok(Array.isArray(pkg.dsh?.client?.inject))
  assert.ok(existsSync(join(root, 'lib/index.js')))
  assert.ok(existsSync(join(root, 'lib/client.js')))
  assert.ok(existsSync(join(root, 'lib/bin.js')))
  assert.ok(existsSync(join(root, 'icons/dsh-connect-loomy-128.png')))
})

test('cordis patch registers the plugin id', () => {
  const yml = readFileSync(join(root, 'cordis.patch.yml'), 'utf8')
  assert.match(yml, /^-\s*insert:/m)
  assert.match(yml, /id:\s*dsh-connect-loomy/)
  assert.match(yml, /name:\s*dsh-connect-loomy/)
})

test('server entry exports name, inject, Config and apply', () => {
  const src = readFileSync(join(root, 'src/index.ts'), 'utf8')
  assert.match(src, /export const name =/)
  assert.match(src, /export const inject =/)
  assert.match(src, /export \{ Config \}/)
  assert.match(src, /export function settingsNamespaceOf/)
  assert.match(src, /export function apply/)
})

test('protocol wrapper preserves official client and tracing modules', () => {
  const protocol = readFileSync(join(root, 'src/protocol.ts'), 'utf8')
  assert.match(protocol, /chatFetch/)
  assert.match(protocol, /claimDailyQuota/)
  assert.match(protocol, /readUsage/)
  assert.match(protocol, /liveModels/)
})

test('built lib/client.js registers slots, locale and settings.section cleanly', () => {
  const code = readFileSync(join(root, 'lib/client.js'), 'utf8')
  let loaded = null
  const mockWindow = {
    __ModuleLoader__: {
      load(entry) { loaded = entry },
    },
  }
  const mockRequire = (spec) => {
    if (spec === 'react') {
      const reactApi = {
        createElement: (...args) => ({ $mockEl: true, args }),
        Fragment: Symbol.for('react.fragment'),
        useState: (init) => [init, () => {}],
        useEffect: () => {},
        useLayoutEffect: () => {},
        useRef: (v) => ({ current: v }),
        useCallback: (fn) => fn,
      }
      return { ...reactApi, default: reactApi }
    }
    if (spec === 'react-dom') {
      return { createPortal: (node) => node }
    }
    return {}
  }
  const fn = new Function('window', code)
  fn(mockWindow)
  assert.equal(loaded?.id, 'dsh-connect-loomy')
  const mod = loaded.factory(mockRequire)
  assert.equal(mod.name, 'dsh-connect-loomy')
  assert.deepEqual(mod.inject, ['slots', 'locale'])
  assert.equal(typeof mod.apply, 'function')

  const registered = []
  const localeCalls = []
  const mockLocale = {
    register: (ns, data) => { localeCalls.push({ ns, data }); return () => {} },
    bind: (ns) => (k) => ns + ':' + k,
  }
  const mockSlots = {
    inject: (slotName, cb) => {
      const dispose = cb()
      return typeof dispose === 'function' ? dispose : () => {}
    },
    register: (opts, comp) => {
      registered.push({ opts, comp })
      return () => {}
    },
  }
  const services = { slots: mockSlots, locale: mockLocale }
  const cleanups = []
  const mockCtx = new Proxy({}, {
    get(_target, prop) {
      if (prop === 'get') return (k) => services[k]
      if (prop === 'effect') return (fn2) => cleanups.push(fn2())
      if (prop in services) return services[prop]
      throw new Error('cannot get property "' + String(prop) + '" without inject')
    },
  })
  mod.apply(mockCtx)
  assert.equal(localeCalls.length, 1)
  assert.equal(localeCalls[0].ns, 'settings.loomy')
  assert.ok(registered.some((r) => r.opts.name === 'settings.section' && r.opts.id === 'dsh-connect-loomy'))
  assert.ok(registered.some((r) => r.opts.name === 'settings.section.icon' && r.opts.id === 'dsh-connect-loomy'))
  for (const c of cleanups) if (typeof c === 'function') c()
})

test('built lib/index.js loads cleanly with real DSH Config/Adapter/WebServer contracts', async (t) => {
  if (!existsSync(join(appAsarNodeModules, '@deepseek-ai/schemastery/package.json'))) {
    t.skip('DSH app.asar node_modules not present on this machine')
    return
  }

  const hookCode = `
    import { existsSync, readFileSync } from 'node:fs'
    import { join } from 'node:path'
    import { pathToFileURL } from 'node:url'
    const base = ${JSON.stringify(appAsarNodeModules)}
    export async function resolve(specifier, context, nextResolve) {
      if (specifier.startsWith('@deepseek-ai/')) {
        const pkgDir = join(base, specifier)
        const pkgJsonPath = join(pkgDir, 'package.json')
        if (existsSync(pkgJsonPath)) {
          const pkg = JSON.parse(readFileSync(pkgJsonPath, 'utf8'))
          const rel = pkg.exports?.['.']?.import ?? pkg.exports?.['.']?.default ?? pkg.exports?.['.'] ?? pkg.module ?? pkg.main ?? 'lib/index.js'
          const entry = join(pkgDir, typeof rel === 'string' ? rel : 'lib/index.js')
          if (existsSync(entry)) {
            return { url: pathToFileURL(entry).href, shortCircuit: true }
          }
        }
      }
      return nextResolve(specifier, context)
    }
  `
  register('data:text/javascript,' + encodeURIComponent(hookCode))

  const mod = await import(pathToFileURL(join(root, 'lib/index.js')).href)
  assert.equal(mod.name, 'dsh-connect-loomy')
  assert.equal(typeof mod.apply, 'function')
  assert.ok(mod.Config && (typeof mod.Config === 'object' || typeof mod.Config === 'function'))
  assert.equal(mod.Config.dict?.enabled?.meta?.volatile, true)
  assert.equal(mod.Config.dict?.accounts?.meta?.volatile, true)

  const registeredRoutes = []
  const adapters = []
  const configurableProviders = []
  const discoveries = []
  const cleanups = []
  let stored = { enabled: true, accounts: [], activeAccountId: '' }

  const fakeCtx = {
    fiber: { entry: { options: { id: 'dsh-connect-loomy', config: stored } } },
    config: stored,
    settings: {
      describe: () => [{ ns: 'dsh-connect-loomy', value: stored, revision: 1 }],
      update: async (_ns, patchObj) => { stored = { ...stored, ...patchObj } },
    },
    llm: {
      registerAdapter: (providers, adapter) => { adapters.push({ providers, adapter }); return { dispose() {} } },
      registerConfigurableProviders: (list) => { configurableProviders.push(...list); return { dispose() {} } },
      registerModelDiscovery: (ns, fn) => { discoveries.push({ ns, fn }); return { dispose() {} } },
      refreshModelDiscovery: () => {},
    },
    inject: (deps, cb) => {
      if (deps.includes('webServer')) {
        cb({
          webServer: {
            register: (entry) => { registeredRoutes.push(entry); return () => {} },
          },
        })
      }
    },
    on: () => {},
    effect: (fn) => { cleanups.push(fn()) },
  }

  mod.apply(fakeCtx, stored)
  assert.equal(adapters.length, 1)
  assert.deepEqual(adapters[0].providers, ['loomy'])
  assert.equal(configurableProviders[0]?.provider, 'loomy')
  assert.equal(discoveries.length, 1)
  assert.ok(registeredRoutes.some((r) => r.kind === 'exact' && r.path === '/plugins/dsh-connect-loomy/status'))
  assert.ok(registeredRoutes.some((r) => r.kind === 'exact' && r.path === '/plugins/dsh-connect-loomy/accounts/import'))

  const statusRoute = registeredRoutes.find((r) => r.path === '/plugins/dsh-connect-loomy/status')
  let resStatus = 0
  let resBody = ''
  const fakeReq = Object.assign(Readable.from([]), { method: 'GET', url: '/plugins/dsh-connect-loomy/status' })
  const fakeRes = Object.assign(new Writable({ write(c, _e, cb) { resBody += c.toString(); cb() } }), {
    writeHead: (s) => { resStatus = s },
  })
  await statusRoute.handler(fakeReq, fakeRes)
  assert.equal(resStatus, 200)
  const parsed = JSON.parse(resBody)
  assert.equal(parsed.plugin, 'dsh-connect-loomy')
  assert.ok(Array.isArray(parsed.models) && parsed.models.length >= 5)

  const listed = await adapters[0].adapter.listModels('loomy')
  assert.ok(listed.length >= 5)
  assert.equal(listed[0].provider, 'loomy')
  assert.ok(Array.isArray(listed[0].inputModalities))

  const resolved = await adapters[0].adapter.resolveModel('loomy', 'deepseek-v4-flash-1017')
  assert.equal(resolved.provider, 'loomy')
  assert.ok(resolved.context?.contextWindow > 0)
  assert.ok(resolved.defaultMaxTokens > 0)
  assert.ok(Array.isArray(resolved.reasoning?.efforts))

  const discModels = await discoveries[0].fn({ provider: 'loomy' })
  assert.ok(discModels.length >= 5)
  assert.ok(discModels.every((m) => typeof m.id === 'string' && typeof m.name === 'string'))

  const discOther = await discoveries[0].fn({ provider: 'other' })
  assert.deepEqual(discOther, [])

  for (const fn of cleanups) if (typeof fn === 'function') fn()
})

test('aligns reasoning efforts, honors saved defaultEfforts, and maps off <-> none on wire', async (t) => {
  if (!existsSync(join(appAsarNodeModules, '@deepseek-ai/schemastery/package.json'))) {
    t.skip('DSH app.asar node_modules not present on this machine')
    return
  }

  const hookCode = `
    import { existsSync, readFileSync } from 'node:fs'
    import { join } from 'node:path'
    import { pathToFileURL } from 'node:url'
    const base = ${JSON.stringify(appAsarNodeModules)}
    export async function resolve(specifier, context, nextResolve) {
      if (specifier.startsWith('@deepseek-ai/')) {
        const pkgDir = join(base, specifier)
        const pkgJsonPath = join(pkgDir, 'package.json')
        if (existsSync(pkgJsonPath)) {
          const pkg = JSON.parse(readFileSync(pkgJsonPath, 'utf8'))
          const rel = pkg.exports?.['.']?.import ?? pkg.exports?.['.']?.default ?? pkg.exports?.['.'] ?? pkg.module ?? pkg.main ?? 'lib/index.js'
          const entry = join(pkgDir, typeof rel === 'string' ? rel : 'lib/index.js')
          if (existsSync(entry)) {
            return { url: pathToFileURL(entry).href, shortCircuit: true }
          }
        }
      }
      return nextResolve(specifier, context)
    }
  `
  register('data:text/javascript,' + encodeURIComponent(hookCode))

  const mod = await import(pathToFileURL(join(root, 'lib/index.js')).href)
  const emitted = []
  const registeredRoutes = []
  const adapters = []
  let stored = {
    enabled: true,
    accounts: [
      { id: 'acc1', label: '138****8000', session: 'sess-test-1', active: true, disabled: false, createdAt: 1 },
    ],
    activeAccountId: 'acc1',
    defaultEfforts: {
      'GLM-5.3-Flash': 'high',
      'spark-x2.6': 'none',
    },
  }

  const fakeCtx = {
    fiber: { entry: { options: { id: 'dsh-connect-loomy', config: stored } } },
    config: stored,
    settings: {
      describe: () => [{ ns: 'dsh-connect-loomy', value: stored, revision: 1 }],
      update: async (_ns, patchObj) => { stored = { ...stored, ...patchObj } },
    },
    llm: {
      registerAdapter: (providers, adapter) => { adapters.push({ providers, adapter }); return { dispose() {} } },
      registerConfigurableProviders: () => ({ dispose() {} }),
      registerModelDiscovery: () => ({ dispose() {} }),
    },
    inject: (deps, cb) => {
      if (deps.includes('webServer')) {
        cb({
          webServer: {
            register: (entry) => { registeredRoutes.push(entry); return () => {} },
          },
        })
      }
    },
    emit: (event, ...args) => { emitted.push({ event, args }) },
    on: () => {},
    effect: () => {},
  }

  mod.apply(fakeCtx, stored)
  const adapter = adapters[0].adapter

  const glm = await adapter.resolveModel('loomy', 'GLM-5.3-Flash')
  assert.deepEqual(
    glm.reasoning?.efforts.map((e) => ({ id: String(e.id), name: e.name })),
    [
      { id: 'off', name: 'Off' },
      { id: 'low', name: 'Low' },
      { id: 'medium', name: 'Medium' },
      { id: 'high', name: 'High' },
      { id: 'xhigh', name: 'Xhigh' },
    ],
  )
  assert.equal(glm.reasoning?.defaultEffort, 'high')

  const spark = await adapter.resolveModel('loomy', 'spark-x2.6')
  assert.equal(spark.reasoning?.defaultEffort, 'off')

  const ds = await adapter.resolveModel('loomy', 'deepseek-v4-flash-1017')
  assert.equal(ds.reasoning?.defaultEffort, 'low')

  const autoModel = await adapter.resolveModel('loomy', 'auto')
  assert.equal(autoModel.reasoning, undefined)

  // Verify POST /models/save normalizes none -> off and emits llm/models-updated
  const saveRoute = registeredRoutes.find((r) => r.path === '/plugins/dsh-connect-loomy/models/save')
  assert.ok(saveRoute)
  let saveStatus = 0
  let saveBody = ''
  const saveReq = Object.assign(
    Readable.from([JSON.stringify({ defaultEfforts: { 'deepseek-v4-flash-1017': 'none', 'GLM-5.3-Flash': 'high' } })]),
    { method: 'POST', url: '/plugins/dsh-connect-loomy/models/save' },
  )
  const saveRes = Object.assign(new Writable({ write(c, _e, cb) { saveBody += c.toString(); cb() } }), {
    writeHead: (s) => { saveStatus = s },
  })
  await saveRoute.handler(saveReq, saveRes)
  assert.equal(saveStatus, 200)
  const snap = JSON.parse(saveBody)
  assert.equal(snap.capabilities.defaultEfforts['deepseek-v4-flash-1017'], 'off')
  assert.equal(snap.capabilities.defaultEfforts['GLM-5.3-Flash'], 'high')
  assert.ok(emitted.some((e) => {
    if (e.event !== 'llm/models-updated') return false
    const a = e.args[0]
    return a === 'loomy' || a?.provider === 'loomy'
  }))

  // Verify LoomyAdapter.stream maps DSH 'off' -> upstream 'none' and honors defaultEffort 'high'
  const capturedBodies = []
  const origFetch = globalThis.fetch
  globalThis.fetch = async (url, init) => {
    if (String(url).includes('/chat/completions')) {
      capturedBodies.push(JSON.parse(String(init?.body ?? '{}')))
      return new Response(
        JSON.stringify({
          id: 'chatcmpl-test',
          choices: [{ index: 0, message: { role: 'assistant', content: 'ok' }, finish_reason: 'stop' }],
          usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      )
    }
    return new Response(JSON.stringify({}), { status: 404 })
  }
  t.after(() => { globalThis.fetch = origFetch })

  for await (const _chunk of adapter.stream({
    provider: 'loomy',
    model: 'GLM-5.3-Flash',
    messages: [{ role: 'user', content: [{ type: 'text', text: 'hi' }] }],
  })) {}
  assert.deepEqual(capturedBodies[0]?.reasoning, { effort: 'high' })

  for await (const _chunk of adapter.stream({
    provider: 'loomy',
    model: 'GLM-5.3-Flash',
    reasoningEffort: 'off',
    messages: [{ role: 'user', content: [{ type: 'text', text: 'hi' }] }],
  })) {}
  assert.deepEqual(capturedBodies[1]?.reasoning, { effort: 'none' })
})


test('enterprise stability: retryPolicy, sessionId ChatId tracing, CRLF SSE flush, and failover on slow/error responses', async (t) => {
  if (!existsSync(join(appAsarNodeModules, '@deepseek-ai/schemastery/package.json'))) {
    t.skip('DSH app.asar node_modules not present on this machine')
    return
  }

  const hookCode = `
    import { existsSync, readFileSync } from 'node:fs'
    import { join } from 'node:path'
    import { pathToFileURL } from 'node:url'
    const base = ${JSON.stringify(appAsarNodeModules)}
    export async function resolve(specifier, context, nextResolve) {
      if (specifier.startsWith('@deepseek-ai/')) {
        const pkgDir = join(base, specifier)
        const pkgJsonPath = join(pkgDir, 'package.json')
        if (existsSync(pkgJsonPath)) {
          const pkg = JSON.parse(readFileSync(pkgJsonPath, 'utf8'))
          const rel = pkg.exports?.['.']?.import ?? pkg.exports?.['.']?.default ?? pkg.exports?.['.'] ?? pkg.module ?? pkg.main ?? 'lib/index.js'
          const entry = join(pkgDir, typeof rel === 'string' ? rel : 'lib/index.js')
          if (existsSync(entry)) {
            return { url: pathToFileURL(entry).href, shortCircuit: true }
          }
        }
      }
      return nextResolve(specifier, context)
    }
  `
  register('data:text/javascript,' + encodeURIComponent(hookCode))

  const mod = await import(pathToFileURL(join(root, 'lib/index.js')).href)
  const registeredRoutes = []
  const adapters = []
  let stored = {
    enabled: true,
    poolFailoverEnabled: true,
    accounts: [
      { id: 'accA', label: 'A', session: 'sess-fail-A', active: true, disabled: false, createdAt: 1 },
      { id: 'accB', label: 'B', session: 'sess-good-B', active: true, disabled: false, createdAt: 2 },
    ],
    activeAccountId: 'accA',
  }

  const emitted2 = []
  const fakeCtx = {
    fiber: { entry: { options: { id: 'dsh-connect-loomy', config: stored } } },
    config: stored,
    settings: {
      describe: () => [{ ns: 'dsh-connect-loomy', value: stored, revision: 1 }],
      update: async (_ns, patchObj) => { stored = { ...stored, ...patchObj } },
    },
    llm: {
      registerAdapter: (providers, adapter) => { adapters.push({ providers, adapter }); return { dispose() {} } },
      registerConfigurableProviders: () => ({ dispose() {} }),
      registerModelDiscovery: () => ({ dispose() {} }),
    },
    emit: (event, ...args) => { emitted2.push({ event, args }) },
    inject: (deps, cb) => {
      if (deps.includes('webServer')) {
        cb({ webServer: { register: (entry) => { registeredRoutes.push(entry); return () => {} } } })
      }
    },
    on: () => {},
    effect: () => {},
  }

  mod.apply(fakeCtx, stored)
  const adapter = adapters[0].adapter

  // 1. Retry policy check
  const policy = adapter.providerRetryPolicy('loomy')
  assert.equal(policy.mode, 'normal')
  assert.ok(policy.retryableCodes.includes('EMPTY_RESPONSE'))
  assert.ok(policy.retryableCodes.includes('SERVER'))
  assert.ok(policy.retryableCodes.includes('TIMEOUT'))
  assert.ok(policy.retryableCodes.includes('TRANSPORT'))

  // 2. Multi-account failover when Account A returns 503 and Account B returns CRLF SSE without trailing blank line
  const origFetch = globalThis.fetch
  const seenAuth = []
  const seenChatIds = []
  const seenSessionHeaders = []
  globalThis.fetch = async (url, init) => {
    const u = String(url)
    const h = new Headers(init?.headers)
    if (u.includes('/chat/completions')) {
      seenAuth.push(h.get('token'))
      seenChatIds.push(h.get('ChatId'))
      seenSessionHeaders.push(h.get('x-loomy-session'))
      if (h.get('token') === 'sess-fail-A') {
        return new Response(JSON.stringify({ error: { message: 'no_provider_error' } }), {
          status: 503,
          headers: { 'content-type': 'application/json' },
        })
      }
      // Return raw CRLF SSE without trailing \n\n to verify EOF flush + CRLF normalization
      const crlfSse =
        'data: {"choices":[{"delta":{"content":"hello "}}]}\r\n\r\n' +
        'data: {"choices":[{"delta":{"content":"world"},"finish_reason":"stop"}]}\r\n\r\n' +
        'data: [DONE]'
      return new Response(crlfSse, { status: 200, headers: { 'content-type': 'text/event-stream' } })
    }
    if (u.includes('/points/balance')) {
      return new Response(JSON.stringify({ code: '000000', data: { balance: 1000, dailyBalance: 500, availableBalance: 1500 } }), { status: 200 })
    }
    return new Response(JSON.stringify({ code: '000000', data: {} }), { status: 200 })
  }
  t.after(() => { globalThis.fetch = origFetch })

  const chunks = []
  for await (const c of adapter.stream({
    provider: 'loomy',
    model: 'spark-x',
    sessionId: 'dsh-session-xyz',
    messages: [{ role: 'user', content: [{ type: 'text', text: 'ping' }] }],
  })) {
    chunks.push(c)
  }
  assert.deepEqual(seenAuth, ['sess-fail-A', 'sess-good-B'])
  assert.equal(seenChatIds[0], seenChatIds[1])
  assert.match(String(seenChatIds[0]), /^chat-/)
  assert.equal(seenSessionHeaders[0], null)
  const textOut = chunks.filter((c) => c.type === 'text-delta').map((c) => c.text).join('')
  assert.equal(textOut, 'hello world')
  assert.equal(chunks.at(-1)?.type, 'finish')
  assert.equal(chunks.at(-1)?.reason?.kind, 'stop')

  // 3. Truncated stream without [DONE] or finish_reason throws LlmError with TRANSPORT
  globalThis.fetch = async (url) => {
    if (String(url).includes('/chat/completions')) {
      return new Response('data: {"choices":[{"delta":{"content":"partial"}}]}\n\n', {
        status: 200,
        headers: { 'content-type': 'text/event-stream' },
      })
    }
    return new Response(JSON.stringify({ code: '000000', data: {} }), { status: 200 })
  }
  await assert.rejects(
    async () => {
      for await (const _c of adapter.stream({
        provider: 'loomy',
        model: 'spark-x',
        messages: [{ role: 'user', content: [{ type: 'text', text: 'ping' }] }],
      })) {}
    },
    (err) => err?.code === 'TRANSPORT',
  )

  // 4. Real context overflow (>2M chars or structured context_length_exceeded) maps to CONTEXT_WINDOW_EXCEEDED
  globalThis.fetch = async (url) => {
    if (String(url).includes('/chat/completions')) {
      return new Response(JSON.stringify({ error: { message: 'context_length_exceeded' } }), {
        status: 400,
        headers: { 'content-type': 'application/json' },
      })
    }
    return new Response(JSON.stringify({ code: '000000', data: {} }), { status: 200 })
  }
  await assert.rejects(
    async () => {
      for await (const _c of adapter.stream({
        provider: 'loomy',
        model: 'spark-x',
        messages: [{ role: 'user', content: [{ type: 'text', text: 'ping' }] }],
      })) {}
    },
    (err) => err?.code === 'CONTEXT_WINDOW_EXCEEDED',
  )

  // 5. Pool sweep & reset routes work
  const resetRoute = registeredRoutes.find((r) => r.path === '/plugins/dsh-connect-loomy/pool/reset')
  const sweepRoute = registeredRoutes.find((r) => r.path === '/plugins/dsh-connect-loomy/pool/sweep')
  assert.ok(resetRoute && sweepRoute)
  let rBody = ''
  let rStatus = 0
  await resetRoute.handler(
    Object.assign(Readable.from([JSON.stringify({})]), { method: 'POST', url: '/plugins/dsh-connect-loomy/pool/reset' }),
    Object.assign(new Writable({ write(c, _e, cb) { rBody += c.toString(); cb() } }), { writeHead: (s) => { rStatus = s } }),
  )
  assert.equal(rStatus, 200)
  assert.equal(JSON.parse(rBody).ok, true)
  // 6. Expiring credits schedule & prioritizeExpiring persistence via /pool/save
  globalThis.fetch = async (url) => {
    if (String(url).includes('/points/balance')) {
      return new Response(JSON.stringify({ code: '000000', data: { balance: 1000, dailyBalance: 500, availableBalance: 1500 } }), { status: 200 })
    }
    return new Response(JSON.stringify({ code: '000000', data: {} }), { status: 200 })
  }
  const savePoolRoute = registeredRoutes.find((r) => r.path === '/plugins/dsh-connect-loomy/pool/save')
  assert.ok(savePoolRoute)
  let pBody = ''
  let pStatus = 0
  await savePoolRoute.handler(
    Object.assign(Readable.from([JSON.stringify({ prioritizeExpiring: true })]), {
      method: 'POST',
      url: '/plugins/dsh-connect-loomy/pool/save',
    }),
    Object.assign(new Writable({ write(c, _e, cb) { pBody += c.toString(); cb() } }), {
      writeHead: (s) => { pStatus = s },
    }),
  )
  assert.equal(pStatus, 200)
  const snapPoolSaved = JSON.parse(pBody)
  assert.equal(snapPoolSaved.capabilities.prioritizeExpiring, true)
  const snapRoute = registeredRoutes.find((r) => r.path === '/plugins/dsh-connect-loomy/snapshot')
  assert.ok(snapRoute)
  let sBody = ''
  let sStatus = 0
  await snapRoute.handler(
    Object.assign(Readable.from([]), {
      method: 'GET',
      url: '/plugins/dsh-connect-loomy/snapshot?detail=1&refresh=1',
    }),
    Object.assign(new Writable({ write(c, _e, cb) { sBody += c.toString(); cb() } }), {
      writeHead: (s) => { sStatus = s },
    }),
  )
  assert.equal(sStatus, 200)
  const snapPool = JSON.parse(sBody)
  assert.ok(Array.isArray(snapPool.credits?.batches))
  assert.equal(snapPool.credits?.expiringSoon, 500)
  assert.ok(typeof snapPool.credits?.nearestExpiryMs === 'number')

  // 7. ?fast=1 returns stale-while-revalidate snapshot with 0 network calls
  let fetchCalled = 0
  globalThis.fetch = async () => {
    fetchCalled += 1
    throw new Error('fast snapshot must not call fetch')
  }
  let fastBody = ''
  let fastStatus = 0
  await snapRoute.handler(
    Object.assign(Readable.from([]), {
      method: 'GET',
      url: '/plugins/dsh-connect-loomy/snapshot?fast=1',
    }),
    Object.assign(new Writable({ write(c, _e, cb) { fastBody += c.toString(); cb() } }), {
      writeHead: (s) => { fastStatus = s },
    }),
  )
  assert.equal(fastStatus, 200)
  assert.equal(fetchCalled, 0)
  const fastSnap = JSON.parse(fastBody)
  assert.equal(fastSnap.credits?.total, 1500)

  // 8. POST /checkin with { all: true } checks in all enabled accounts
  const checkinRoute = registeredRoutes.find((r) => r.path === '/plugins/dsh-connect-loomy/checkin')
  assert.ok(checkinRoute)
  globalThis.fetch = async (url) => {
    const u = String(url)
    if (u.includes('/points/first-login')) {
      return new Response(JSON.stringify({ code: '000000', data: { alreadyProcessed: false, dailyQuota: 5000 } }), { status: 200 })
    }
    if (u.includes('/points/balance')) {
      return new Response(JSON.stringify({ code: '000000', data: { balance: 1000, dailyBalance: 5000, availableBalance: 6000 } }), { status: 200 })
    }
    return new Response(JSON.stringify({ code: '000000', data: {} }), { status: 200 })
  }
  let cBody = ''
  let cStatus = 0
  await checkinRoute.handler(
    Object.assign(Readable.from([JSON.stringify({ all: true })]), {
      method: 'POST',
      url: '/plugins/dsh-connect-loomy/checkin',
    }),
    Object.assign(new Writable({ write(c, _e, cb) { cBody += c.toString(); cb() } }), {
      writeHead: (s) => { cStatus = s },
    }),
  )
  assert.equal(cStatus, 200)
  const cJson = JSON.parse(cBody)
  assert.equal(cJson.ok, true)
  assert.equal(cJson.summary?.claimed, 2)

  // 9. 停用 provider 后 adapter.listModels() 必须返回 []（DSH 模型选择器读的是
  //    adapter.listModels()，不是 registerModelDiscovery；只靠 discovery 返回 [] 不够）
  const loomyAdapter = adapters.find((a) => a.providers?.includes('loomy'))?.adapter
  assert.ok(loomyAdapter, 'Loomy adapter should be registered')
  stored.enabled = false
  const disabledModels = await loomyAdapter.listModels('loomy')
  assert.deepEqual(disabledModels, [], 'disabled provider must expose zero models to the selector')
  await assert.rejects(
    () => loomyAdapter.resolveModel('loomy', 'spark-x'),
    (err) => err?.code === 'INVALID_CONFIG',
  )

  // 10. toggle 关闭后必须发 { provider } 形态的 models-updated（前端据此刷新选择框）
  const toggleRoute = registeredRoutes.find((r) => r.path === '/plugins/dsh-connect-loomy/toggle')
  assert.ok(toggleRoute)
  emitted2.length = 0
  let tBody = ''
  let tStatus = 0
  await toggleRoute.handler(
    Object.assign(Readable.from([JSON.stringify({ enabled: false })]), {
      method: 'POST', url: '/plugins/dsh-connect-loomy/toggle',
    }),
    Object.assign(new Writable({ write(c, _e, cb) { tBody += c.toString(); cb() } }), {
      writeHead: (s) => { tStatus = s },
    }),
  )
  assert.equal(tStatus, 200)
  assert.ok(emitted2.some((e) => e.event === 'llm/models-updated' && e.args?.[0]?.provider === 'loomy'),
    'toggle must emit llm/models-updated with { provider } object')

})
