// 非流式兜底：上游 SSE 对非官方客户端不返回任何字节（实测 2026-11-25），
// 所以插件把 stream:true 改写成 stream:false 发给上游，再把整份 chat.completion
// 本地合成 OpenAI SSE 交回上层。客户端因此在等待期间也能收到心跳，不会因为
// 「一直没字节」而提前断开。
import { ERROR_CODES, FIRST_RESPONSE_GRACE_MS, STREAM_HEARTBEAT_MS } from "./constants.mjs"
import { _pure } from "./pure.mjs"
import { noteAuthFailure, noteSignedIn } from "./signin.mjs"
import { isTimeoutError } from "./transport.mjs"

const { businessCode, isAuthErrorCode } = _pure

const SSE_HEADERS = {
  "content-type": "text/event-stream; charset=utf-8",
  "cache-control": "no-cache",
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** body 里的 stream 字段是否为 true（不是 JSON 就返回 null） */
export function jsonStreamOf(bodyText) {
  if (!bodyText) return null
  try {
    return JSON.parse(bodyText)?.stream === true
  } catch {
    return null
  }
}

/** 把 stream:true 改成 stream:false（stream_options 只对流式有意义，一并去掉） */
export function withoutStream(bodyText) {
  try {
    const parsed = JSON.parse(bodyText)
    const { stream_options: _ignored, ...rest } = parsed ?? {}
    return JSON.stringify({ ...rest, stream: false })
  } catch {
    return bodyText
  }
}

function sseData(payload) {
  return "data: " + JSON.stringify(payload) + "\n" + "\n"
}

function* slices(text, size = 120) {
  const value = typeof text === "string" ? text : ""
  for (let index = 0; index < value.length; index += size) yield value.slice(index, index + size)
}

function contentTextOf(content) {
  if (typeof content === "string") return content
  if (!Array.isArray(content)) return ""
  return content.map((block) => (typeof block?.text === "string" ? block.text : "")).join("")
}

function excerpt(text) {
  const value = String(text ?? "").replace(/\s+/g, " ").trim()
  return value.length > 300 ? value.slice(0, 300) + "…" : value
}

/** chat.completion → OpenAI 流式帧序列（含末尾的 [DONE]） */
export function* sseFramesOf(payload, fallbackModel) {
  const base = {
    id: payload?.id ?? "chatcmpl-" + Date.now().toString(36),
    object: "chat.completion.chunk",
    created: payload?.created ?? Math.floor(Date.now() / 1000),
    model: payload?.model ?? fallbackModel,
  }
  const chunk = (delta, finish = null) =>
    sseData({ ...base, choices: [{ index: 0, delta, finish_reason: finish }] })
  yield chunk({ role: "assistant" })
  const message = payload?.choices?.[0]?.message ?? {}
  const reasoning = typeof message.reasoning_content === "string" ? message.reasoning_content : ""
  for (const piece of slices(reasoning)) yield chunk({ reasoning_content: piece })
  for (const piece of slices(contentTextOf(message.content))) yield chunk({ content: piece })
  if (Array.isArray(message.tool_calls)) {
    for (let index = 0; index < message.tool_calls.length; index += 1) {
      const call = message.tool_calls[index]
      yield chunk({
        tool_calls: [
          {
            index,
            id: call?.id ?? "call_" + index,
            type: "function",
            function: {
              name: call?.function?.name ?? "",
              arguments: call?.function?.arguments ?? "",
            },
          },
        ],
      })
    }
  }
  yield chunk({}, payload?.choices?.[0]?.finish_reason ?? "stop")
  if (payload?.usage) yield sseData({ ...base, choices: [], usage: payload.usage })
  yield "data: [DONE]" + "\n" + "\n"
}

function streamOf(frames, headers) {
  const encoder = new TextEncoder()
  const body = new ReadableStream({
    start(controller) {
      for (const frame of frames) controller.enqueue(encoder.encode(frame))
      controller.close()
    },
  })
  return new Response(body, { status: 200, headers })
}

function errorPayload(payload) {
  return {
    error: {
      message: payload?.desc ?? payload?.message ?? "Loomy 登录已失效，请重新登录",
      type: "api_error",
    },
  }
}

/** 上游已回 JSON：合成一条 SSE 流交回去 */
export async function synthesizeStream(response, { session, model }) {
  let payload = null
  try {
    payload = await response.clone().json()
  } catch {
    return response
  }
  const headers = new Headers(SSE_HEADERS)
  headers.set("x-loomy-stream", "synthesized")
  if (payload && isAuthErrorCode(businessCode(payload))) {
    if (noteAuthFailure(session) === "expired") {
      headers.set("X-Magpie-Sign-In", "expired")
      return streamOf(sseFramesOf(errorPayload(payload), model), headers)
    }
  } else if (payload) {
    noteSignedIn(session)
  }
  return streamOf(sseFramesOf(payload, model), headers)
}

/** 上游还没回响应头：先交出 SSE，边发心跳边等 */
export function streamWhileWaiting(pending, { session, model }) {
  const encoder = new TextEncoder()
  const headers = new Headers(SSE_HEADERS)
  headers.set("x-loomy-stream", "waiting")
  let beat
  let closed = false
  const body = new ReadableStream({
    async start(controller) {
      const ping = () => {
        if (closed) return
        try {
          controller.enqueue(encoder.encode(": keep-alive" + "\n" + "\n"))
        } catch {
          // 客户端已断开
        }
      }
      ping()
      beat = setInterval(ping, STREAM_HEARTBEAT_MS)
      beat?.unref?.()
      try {
        const response = await pending
        if (closed) return
        if (!response.ok) {
          const text = await response.text().catch(() => "")
          let authExpired = false
          if (response.status === 401 && noteAuthFailure(session) === "expired") {
            authExpired = true
          }
          const errCode = response.status === 429
            ? ERROR_CODES.rateLimited
            : response.status === 504
              ? ERROR_CODES.upstreamTimeout
              : response.status === 503
                ? ERROR_CODES.upstreamUnavailable
                : undefined
          controller.enqueue(
            encoder.encode(
              sseData({
                error: {
                  message: "Loomy 上游返回 " + response.status + "：" + excerpt(text),
                  type: "api_error",
                  status: response.status,
                  ...(errCode ? { code: errCode } : {}),
                  ...(authExpired ? { signIn: "expired" } : {}),
                },
              }),
            ),
          )
          return
        }
        const type = (response.headers.get("content-type") ?? "").toLowerCase()
        if (!type.includes("application/json")) {
          const reader = response.body?.getReader?.()
          if (!reader) return
          for (;;) {
            if (closed) {
              try { await reader.cancel() } catch {}
              break
            }
            const { done, value } = await reader.read()
            if (done) break
            controller.enqueue(value)
          }
          return
        }
        const payload = await response.json().catch(() => null)
        if (!payload) {
          controller.enqueue(
            encoder.encode(sseData({ error: { message: "Loomy 上游返回了无法解析的 JSON", type: "api_error", status: 502 } })),
          )
          return
        }
        if (isAuthErrorCode(businessCode(payload))) {
          const verdict = noteAuthFailure(session)
          controller.enqueue(
            encoder.encode(
              sseData({
                error: {
                  message: payload?.desc ?? payload?.message ?? "Loomy 登录已失效，请重新登录",
                  type: "api_error",
                  status: 401,
                  ...(verdict === "expired" ? { signIn: "expired" } : {}),
                },
              }),
            ),
          )
          return
        }
        noteSignedIn(session)
        for (const frame of sseFramesOf(payload, model)) {
          if (closed) break
          controller.enqueue(encoder.encode(frame))
        }
      } catch (error) {
        if (!closed) {
          const timedOut = isTimeoutError(error)
          controller.enqueue(
            encoder.encode(
              sseData({
                error: {
                  message: "Loomy 请求失败：" + (error?.message ?? error),
                  type: "api_error",
                  status: timedOut ? 504 : 503,
                  code: timedOut ? ERROR_CODES.upstreamTimeout : ERROR_CODES.upstreamUnavailable,
                },
              }),
            ),
          )
        }
      } finally {
        clearInterval(beat)
        if (!closed) {
          closed = true
          try {
            controller.close()
          } catch {}
        }
      }
    },
    cancel() {
      closed = true
      clearInterval(beat)
    },
  })
  return new Response(body, { status: 200, headers })
}

export { FIRST_RESPONSE_GRACE_MS, sleep }