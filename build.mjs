#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = process.cwd()
const out = join(root, 'lib')
mkdirSync(out, { recursive: true })

let esbuild
try { esbuild = await import('esbuild') } catch {}

async function resolveBundler() {
  if (esbuild) return { kind: 'esbuild', api: esbuild }
  // Look for a sibling plugin's esbuild install so builds work without local deps.
  const searchRoots = [
    join(resolve(root, '..'), 'dsh-plugin-moma'),
    join(resolve(root, '..'), 'dsh-connect-workbuddy'),
    join(resolve(root, '..'), 'dsh-plugin-trae'),
    resolve(root, '..'),
    // canonical harness path (cwd may be reported through the agent-platform junction)
    'D:\\Development\\deepseek harness\\plugins\\dsh-plugin-moma',
    'D:\\Development\\deepseek harness\\plugins\\dsh-connect-workbuddy',
  ]
  for (const base of searchRoots) {
    try {
      const candidate = join(base, 'node_modules', 'esbuild')
      const entry = join(candidate, 'lib', 'main.js')
      if (existsSync(entry)) {
        const api = await import(pathToFileURL(entry).href)
        if (api?.build) return { kind: 'esbuild', api }
      }
    } catch {}
  }
  try {
    const wb = join(resolve(root, '..'), 'dsh-connect-workbuddy')
    const tsdown = await import(pathToFileURL(join(wb, 'node_modules', 'tsdown', 'dist', 'index.mjs')).href)
    if (tsdown?.build) return { kind: 'tsdown', api: tsdown }
  } catch {}
  throw new Error('no bundler found; install esbuild or tsdown in this workspace')
}
const bundler = await resolveBundler()

const external = [
  '@deepseek-ai/cordis', '@deepseek-ai/dsh-llm', '@deepseek-ai/dsh-settings',
  '@deepseek-ai/dsh-host-webserver', '@deepseek-ai/dsh-client-locale',
  '@deepseek-ai/dsh-client-ui-slots', '@deepseek-ai/dsh-client-ui-settings-plugins',
  '@deepseek-ai/dsh-client-ui-primitives', '@deepseek-ai/dsh-atomic-write',
  '@deepseek-ai/dsh-attachment', '@deepseek-ai/dsh-home-paths',
  '@deepseek-ai/dsh-llm-pi-ai', '@deepseek-ai/schemastery',
  'react', 'react-dom', 'react-dom/client', 'react/jsx-runtime',
  '@earendil-works/pi-ai', 'undici',
]
const define = { __DSH_LOOMY_VERSION__: JSON.stringify(JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version) }

function pickRawBuilt(name) {
  const candidates = [join(out, name + '.mjs'), join(out, name + '.cjs')]
  const found = candidates.find((candidate) => existsSync(candidate))
  if (!found) throw new Error('bundle not emitted for ' + name + ': ' + candidates.join(', '))
  return found
}

function cleanStaleIntermediates(name) {
  for (const ext of ['.mjs', '.cjs']) {
    const p = join(out, name + ext)
    if (existsSync(p)) rmSync(p)
  }
}

async function bundle(entry, name, browser) {
  cleanStaleIntermediates(name)
  if (bundler.kind === 'esbuild') {
    const result = await bundler.api.build({
      entryPoints: [entry], outfile: join(out, name + '.js'), bundle: true,
      platform: browser ? 'browser' : 'node', format: browser ? 'cjs' : 'esm',
      target: browser ? 'es2022' : 'node22', external, define, logLevel: 'info',
      write: false, ...(browser ? { jsx: 'automatic' } : {}),
    })
    const text = result.outputFiles?.[0]?.text ?? ''
    writeFileSync(join(out, name + '.js'), text)
    return
  }
  await bundler.api.build({
    silent: true, config: false,
    entry: { [name]: entry }, outDir: out,
    format: browser ? 'cjs' : 'esm', platform: browser ? 'browser' : 'node',
    target: browser ? 'es2022' : 'node22', deps: { neverBundle: external },
    define, dts: false, clean: false, minify: false, sourcemap: false,
  })
}

await bundle(join(root, 'src/index.ts'), 'index', false)
await bundle(join(root, 'src/bin.ts'), 'bin', false)
await bundle(join(root, 'src/client/index.tsx'), 'client', true)

if (bundler.kind === 'tsdown') {
  for (const name of ['index', 'bin']) {
    const built = pickRawBuilt(name)
    writeFileSync(join(out, name + '.js'), readFileSync(built))
    cleanStaleIntermediates(name)
  }
}

const clientRawPath = bundler.kind === 'tsdown' ? pickRawBuilt('client') : join(out, 'client.js')
const raw = readFileSync(clientRawPath, 'utf8')
cleanStaleIntermediates('client')
const banner = `window.__ModuleLoader__.load({\n  id: "dsh-connect-loomy",\n  factory: (require) => {\n    var module = { exports: {} };\n    var exports = module.exports;\n`
// esbuild emits `module.exports = __toCommonJS(...)` with getters; keep the local
// `exports` alias in sync and add literal re-exports so the entry-contract verifier
// (and Cordis loaders that read exports.apply directly) see the same shape as tsdown.
const reexports = '\nexports = module.exports;\nexports.apply = apply;\nexports.inject = inject;\nexports.name = name;\n'
const footer = '\n    return module.exports;\n  },\n});\n'
writeFileSync(join(out, 'client.js'), banner + raw + reexports + footer)

const decl = [
  'export declare const name: string',
  'export declare const inject: string[]',
  'export declare const Config: any',
  'export declare function settingsNamespaceOf(ctx: unknown): string',
  'export declare function apply(ctx: any, config: any): void',
  'export declare const LOOMY_PLUGIN_NAME: string',
  'export declare const LOOMY_PROVIDER: string',
  'export declare const LOOMY_PROVIDER_NAME: string',
  '',
].join('\n')
writeFileSync(join(out, 'index.d.ts'), decl)
console.log('build complete')
