#!/usr/bin/env node
import { createRequire } from 'node:module'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const require = createRequire(import.meta.url)
const root = process.cwd()
const out = join(root, 'lib')
mkdirSync(out, { recursive: true })

let esbuild
try { esbuild = await import('esbuild') } catch {}

async function resolveBundler() {
  if (esbuild) return { kind: 'esbuild', api: esbuild }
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

function pickBuilt(name, wrapped = false) {
  const candidates = wrapped
    ? [join(out, name + '.js'), join(out, name + '.mjs'), join(out, name + '.cjs')]
    : [join(out, name + '.mjs'), join(out, name + '.cjs')]
  const found = candidates.find((candidate) => existsSync(candidate))
  if (!found) throw new Error('bundle not emitted for ' + name + ': ' + candidates.join(', '))
  return found
}

async function bundle(entry, name, browser) {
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

for (const name of ['index', 'bin', 'client']) {
  const built = pickBuilt(name, true)
  if (built !== join(out, name + '.js')) writeFileSync(join(out, name + '.js'), readFileSync(built))
}

const clientBuilt = pickBuilt('client')
const raw = readFileSync(clientBuilt, 'utf8')
const banner = `window.__ModuleLoader__.load({\n  id: "dsh-connect-loomy",\n  factory: (require) => {\n    var module = { exports: {} };\n    var exports = module.exports;\n`
const footer = '\n    return module.exports;\n  },\n});\n'
writeFileSync(join(out, 'client.js'), banner + raw + footer)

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
