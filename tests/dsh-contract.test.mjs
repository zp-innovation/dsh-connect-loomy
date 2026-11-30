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
  assert.ok(emitted.some((e) => e.event === 'llm/models-updated' && e.args[0] === 'loomy'))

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
