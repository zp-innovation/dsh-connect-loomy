// Loomy · 企业级 HTTP 传输层（Keep-Alive 连接池 + 代理支持 + 信号融合）
//
// 生产环境复用单实例 undici.EnvHttpProxyAgent（支持 HTTP_PROXY / HTTPS_PROXY / NO_PROXY
// 与 HTTP Keep-Alive 长连接复用），避免每次对话都重建 TCP/TLS 握手导致偶发 EOF。
// 若运行在单测桩环境下（globalThis.fetch 被替换），自动退回 globalThis.fetch 保持测试兼容。

import { createRequire } from "node:module"

const NATIVE_FETCH = globalThis.fetch

const TRANSIENT_NET_CODES = new Set([
  "ECONNRESET",
  "ECONNREFUSED",
  "ETIMEDOUT",
  "EPIPE",
  "ENOTFOUND",
  "EAI_AGAIN",
  "UND_ERR_SOCKET",
  "UND_ERR_CONNECT_TIMEOUT",
  "UND_ERR_HEADERS_TIMEOUT",
  "UND_ERR_BODY_TIMEOUT",
])

const TIMEOUT_CODES = new Set([
  "ETIMEDOUT",
  "ABORT_ERR",
  "UND_ERR_CONNECT_TIMEOUT",
  "UND_ERR_HEADERS_TIMEOUT",
  "UND_ERR_BODY_TIMEOUT",
])

function loadUndici() {
  try {
    const req = createRequire(import.meta.url)
    return req("undici")
  } catch {
    try {
      const req = createRequire("C:\\Users\\Administrator\\AppData\\Local\\Programs\\DSH NEXT\\resources\\app.asar\\package.json")
      return req("undici")
    } catch {
      return undefined
    }
  }
}

let sharedAgent
let agentClosed = false

function getAgent() {
  if (sharedAgent && !agentClosed) return sharedAgent
  const undici = loadUndici()
  if (!undici?.EnvHttpProxyAgent || !undici?.fetch) return undefined
  agentClosed = false
  sharedAgent = new undici.EnvHttpProxyAgent({
    keepAliveTimeout: 30_000,
    keepAliveMaxTimeout: 120_000,
    connectTimeout: 15_000,
    headersTimeout: 240_000,
    bodyTimeout: 0,
    connections: 16,
  })
  return sharedAgent
}

export async function closeTransport() {
  const agent = sharedAgent
  sharedAgent = undefined
  agentClosed = true
  if (agent && typeof agent.close === "function") {
    try {
      await agent.close()
    } catch {}
  }
}

export function transportFetch(input, init) {
  if (globalThis.fetch !== NATIVE_FETCH) {
    return globalThis.fetch(input, init)
  }
  const agent = getAgent()
  const undici = agent ? loadUndici() : undefined
  if (agent && undici?.fetch) {
    return undici.fetch(input, { ...(init ?? {}), dispatcher: agent })
  }
  return NATIVE_FETCH(input, init)
}

export function isTimeoutError(error) {
  if (!error || typeof error !== "object") return false
  const name = typeof error.name === "string" ? error.name : ""
  const code = typeof error.code === "string" ? error.code : typeof error.cause?.code === "string" ? error.cause.code : ""
  if (name === "TimeoutError" || TIMEOUT_CODES.has(code)) return true
  const msg = String(error.message ?? "") + " " + String(error.cause?.message ?? "")
  return /timed?s*out|timeout/i.test(msg)
}

export function isTransientNetworkError(error) {
  if (!error || typeof error !== "object") return false
  const code = typeof error.code === "string" ? error.code : typeof error.cause?.code === "string" ? error.cause.code : ""
  if (TRANSIENT_NET_CODES.has(code)) return true
  const msg = String(error.message ?? "") + " " + String(error.cause?.message ?? "")
  return /ECONNRESET|EPIPE|socket hang up|other side closed|UND_ERR_SOCKET|fetch failed|reset before headers|premature close/i.test(msg)
}

export function fuseSignals(callerSignal, timeoutMs) {
  const timeoutController = new AbortController()
  let timedOut = false
  const timer = Number.isFinite(timeoutMs) && timeoutMs > 0
    ? setTimeout(() => {
        timedOut = true
        timeoutController.abort(Object.assign(new Error(`Request timed out after ${timeoutMs}ms`), { name: "TimeoutError" }))
      }, timeoutMs)
    : undefined
  timer?.unref?.()

  const signal = callerSignal
    ? AbortSignal.any([callerSignal, timeoutController.signal])
    : timeoutController.signal

  return {
    signal,
    isTimedOut: () => timedOut,
    dispose: () => {
      if (timer !== undefined) clearTimeout(timer)
    },
  }
}

export function sleepAbortable(ms, signal) {
  if (!(ms > 0)) return Promise.resolve(true)
  if (signal?.aborted) return Promise.resolve(false)
  return new Promise((resolve) => {
    const onAbort = () => {
      clearTimeout(timer)
      resolve(false)
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort)
      resolve(true)
    }, ms)
    timer?.unref?.()
    signal?.addEventListener("abort", onAbort, { once: true })
  })
}
