#!/usr/bin/env node
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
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
if (!client.includes('window.__ModuleLoader__.load')) {
  console.error('client bundle is missing the __ModuleLoader__ banner')
  process.exit(1)
}
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
if (pkg.name !== 'dsh-connect-loomy') {
  console.error('package name mismatch: ' + pkg.name)
  process.exit(1)
}
console.log('entry artifacts verified')
