#!/usr/bin/env node
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const root = resolve(process.argv[2] ?? process.cwd())
const required = [
  'lib/index.js', 'lib/bin.js', 'lib/client.js', 'lib/index.d.ts',
  'cordis.patch.yml', 'locale/en.json', 'locale/zh-CN.json',
  'icons/dsh-connect-loomy-128.png',
]
const missing = required.filter((f) => !existsSync(join(root, f)))
if (missing.length) {
  console.error('missing artifacts: ' + missing.join(', '))
  process.exit(1)
}
const client = readFileSync(join(root, 'lib/client.js'), 'utf8')
const wrapperCount = (client.match(/window\.__ModuleLoader__\.load/g) || []).length
if (wrapperCount !== 1) {
  console.error(`client bundle must have exactly one __ModuleLoader__ banner, found ${wrapperCount}`)
  process.exit(1)
}
for (const symbol of ['exports.apply', 'exports.inject', 'exports.name']) {
  if (!client.includes(symbol)) {
    console.error(`client bundle is missing ${symbol}`)
    process.exit(1)
  }
}
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
if (pkg.name !== 'dsh-connect-loomy') {
  console.error('package name mismatch: ' + pkg.name)
  process.exit(1)
}
const expectedWrapper = `window.__ModuleLoader__.load({\n  id: \"${pkg.name}\",`
if (!client.includes(expectedWrapper)) {
  console.error('client bundle registration id does not match package name')
  process.exit(1)
}
if (pkg?.dsh?.client?.platform !== 'web') {
  console.error('package dsh.client.platform must be web')
  process.exit(1)
}
if (pkg?.exports?.['./client'] !== './lib/client.js') {
  console.error('package exports[\"./client\"] must point to ./lib/client.js')
  process.exit(1)
}
console.log('entry artifacts verified')
