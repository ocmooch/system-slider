#!/usr/bin/env node
import { spawn } from 'node:child_process'

const LOCAL = '127.0.0.1'
const SHARED = '0.0.0.0'

const mode = process.argv[2]

let host
let source
if (mode === 'local') {
  host = LOCAL
  source = 'forced via npm run dev:local'
} else if (mode === 'shared') {
  host = SHARED
  source = 'forced via npm run dev:shared'
} else if (mode) {
  console.error(`dev.mjs: unknown mode "${mode}" (expected "local" or "shared")`)
  process.exit(1)
} else {
  const fromEnv = process.env.DEV_HOST?.trim()
  if (fromEnv) {
    host = fromEnv
    source = 'DEV_HOST in .env.local'
  } else {
    host = LOCAL
    source = 'default (DEV_HOST not set)'
  }
}

const isShared = host === SHARED
const banner = isShared
  ? '🌐 NETWORK ACCESS — server reachable from other devices on this network'
  : '🔒 LOCALHOST — server only reachable from this machine'

const rule = '─'.repeat(64)
console.log('')
console.log(rule)
console.log(banner)
console.log(`   host:   ${host}`)
console.log(`   source: ${source}`)
console.log(rule)
console.log('')

const child = spawn('next', ['dev', '-H', host, '-p', '3000'], {
  stdio: 'inherit',
  env: process.env,
})

child.on('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal)
  else process.exit(code ?? 0)
})
