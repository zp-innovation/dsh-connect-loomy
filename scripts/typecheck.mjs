#!/usr/bin/env node
import { readdirSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
let files = []
for (const entry of readdirSync(join(root, 'src'), { withFileTypes: true })) {
  if (entry.isDirectory()) {
    for (const nested of readdirSync(join(root, 'src', entry.name), { withFileTypes: true })) {
      if (nested.isFile() && /\.(ts|tsx)$/.test(nested.name)) files.push(join(root, 'src', entry.name, nested.name))
    }
  } else if (/\.(ts|tsx)$/.test(entry.name)) files.push(join(root, 'src', entry.name))
}
console.log('typecheck: ' + files.length + ' TypeScript source files discovered')
