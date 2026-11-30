import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const patch = readFileSync(join(root, 'cordis.patch.yml'), 'utf8')
const index = readFileSync(join(root, 'src/index.ts'), 'utf8')
const protocol = readFileSync(join(root, 'src/protocol.ts'), 'utf8')
const agent = readFileSync(join(root, 'AGENTS.md'), 'utf8')
const models = readFileSync(join(root, 'src/models.mjs'), 'utf8')
const tracing = readFileSync(join(root, 'src/tracing.mjs'), 'utf8')
const usage = readFileSync(join(root, 'src/usage.mjs'), 'utf8')
const pure = readFileSync(join(root, 'src/pure.mjs'), 'utf8')

test('package declares DSH connector contract', () => {
  assert.equal(pkg.name, 'dsh-connect-loomy')
  assert.equal(pkg.main, './lib/index.js')
  assert.equal(pkg.exports['.'].default, './lib/index.js')
  assert.equal(pkg.dsh?.bundle?.patch, './cordis.patch.yml')
  assert.ok((pkg.dsh?.client?.inject || []).includes('@deepseek-ai/dsh-client-ui-settings-plugins'))
})

test('cordis patch registers the plugin id', () => {
  assert.ok(patch.includes('id: dsh-connect-loomy'))
})

test('server entry exports name, inject, Config and apply', () => {
  assert.ok(index.includes('export const name = LOOMY_PLUGIN_NAME'))
  assert.ok(index.includes("export const inject = ['llm', 'settings']"))
  assert.ok(index.includes('export { Config }'))
  assert.ok(index.includes('export function apply('))
})

test('protocol wrapper preserves official client and tracing modules', () => {
  assert.ok(protocol.includes("from './chat.mjs'"))
  assert.ok(protocol.includes("from './usage.mjs'"))
  assert.ok(tracing.includes('traceparent'))
  assert.ok(tracing.includes('loomy-version'))
  assert.ok(/used/i.test(pure))
  assert.ok(agent.includes('no_provider_error'))
  assert.ok(models.includes('deepseek-v4-flash-1017'))
  assert.ok(models.includes('DEEPSEEK_ALIAS_ID'))
  assert.ok(/if \(row\.id === DEEPSEEK_ALIAS_ID\) continue/.test(models))
})

