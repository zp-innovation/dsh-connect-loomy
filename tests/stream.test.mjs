// 非流式兜底 —— 锁住「上游不给 SSE 时，插件本地合成 SSE」这条链路。
// 取证（2026-11-25 真账号实测）：Loomy 网关对 stream:true 不返回任何字节
// （http=000, 30~70s 零字节），而 stream:false 正常 200。所以插件把 stream:true
// 改写成 stream:false，再把整份 chat.completion 合成 OpenAI 流式帧。
//
// 本文件全离线：只注入桩 fetch，不发真实请求、不读凭据。

import test from "node:test"
import assert from "node:assert/strict"

import { chatFetch } from "../src/chat.mjs"
import { jsonStreamOf, sseFramesOf, streamWhileWaiting, withoutStream } from "../src/stream.mjs"

const CHAT_URL = "https://loomyad.xunfei.cn/api/v1/chat/completions"

const streamBody = JSON.stringify({
  model: "deepseek-v4-flash-1017",
  messages: [{ role: "user", content: "hi" }],
  stream: true,
  stream_options: { include_usage: true },
})

const plainBody = JSON.stringify({
  model: "deepseek-v4-flash-1017",
  messages: [{ role: "user", content: "hi" }],
})

const completion = {
  id: "cht000d1950@dx0000",
  object: "chat.completion",
  model: "deepseek-v4-flash-1017",
  choices: [{ index: 0, message: { role: "assistant", content: "你好", reasoning_content: "想一想" }, finish_reason: "stop" }],
  usage: { prompt_tokens: 5, completion_tokens: 3, total_tokens: 8 },
}

/** 桩 fetch：记录每次出站的 headers / body，按给定响应返回。 */
function stubFetch(t, respond) {
  const calls = []
  const original = globalThis.fetch
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), headers: new Headers(init?.headers), body: init?.body })
    return respond()
  }
  t.after(() => {
    globalThis.fetch = original
  })
  return calls
}

const call = (bodyText, url = CHAT_URL) =>
  chatFetch({
    input: url,
    init: { method: "POST", body: bodyText, headers: { "content-type": "application/json" } },
    credential: null,
    session: "S-stream",
    usageValue: undefined,
  })

// ── ① 纯函数 ──────────────────────────────────────────────────────

test("jsonStreamOf：只有 JSON 里 stream 严格为 true 才算流式", () => {
  assert.equal(jsonStreamOf(streamBody), true)
  assert.equal(jsonStreamOf(plainBody), false)
  assert.equal(jsonStreamOf('{"stream":"true"}'), false, "字符串 true 不算")
  assert.equal(jsonStreamOf("not json"), null)
  assert.equal(jsonStreamOf(""), null)
})

test("withoutStream：设 stream:false 且去掉 stream_options，其它字段不动", () => {
  const parsed = JSON.parse(withoutStream(streamBody))
  assert.equal(parsed.stream, false)
  assert.equal("stream_options" in parsed, false)
  assert.equal(parsed.model, "deepseek-v4-flash-1017")
  assert.deepEqual(parsed.messages, [{ role: "user", content: "hi" }])
  assert.equal(withoutStream("not json"), "not json", "非 JSON 原样返回")
})

test("sseFramesOf：role 先出，reasoning 与 content 各自切片，末尾 finish 与 [DONE]", () => {
  const frames = [...sseFramesOf(completion, "fallback-model")]
  const payloads = frames.filter((f) => f.startsWith("data: ") && f.includes("chat.completion.chunk")).map((f) => JSON.parse(f.slice(6)))
  assert.equal(payloads[0].choices[0].delta.role, "assistant")
  const text = payloads.map((p) => p.choices[0]?.delta?.content ?? "").join("")
  assert.equal(text, "你好")
  const reasoning = payloads.map((p) => p.choices[0]?.delta?.reasoning_content ?? "").join("")
  assert.equal(reasoning, "想一想")
  const withChoices = payloads.filter((p) => Array.isArray(p.choices) && p.choices.length)
  const last = withChoices[withChoices.length - 1]
  assert.equal(last.choices[0].finish_reason, "stop")
  assert.equal(frames[frames.length - 1].trim(), "data: [DONE]")
  assert.equal(payloads[0].model, "deepseek-v4-flash-1017")
})

// ── ② chatFetch 主链路 ───────────────────────────────────────────

test("stream:true：上游收到的是 stream:false，回包被合成 SSE", async (t) => {
  const calls = stubFetch(t, () => new Response(JSON.stringify(completion), { status: 200, headers: { "content-type": "application/json" } }))
  const response = await call(streamBody)
  assert.equal(JSON.parse(calls[0].body).stream, false, "上游必须收到非流式请求（SSE 会挂死）")
  assert.equal("stream_options" in JSON.parse(calls[0].body), false)
  assert.equal(response.status, 200)
  assert.match(response.headers.get("content-type"), /text\/event-stream/)
  assert.equal(response.headers.get("x-loomy-stream"), "synthesized")
  const text = await response.text()
  assert.match(text, /"role":"assistant"/)
  assert.match(text, /你好/)
  assert.match(text, /data: \[DONE\]/)
})

test("stream:false：原样透传，不合成、不改请求体", async (t) => {
  const calls = stubFetch(t, () => new Response(JSON.stringify(completion), { status: 200, headers: { "content-type": "application/json" } }))
  const response = await call(plainBody)
  assert.equal(calls[0].body, plainBody, "非流式请求体不该被改写")
  assert.match(response.headers.get("content-type"), /application\/json/)
  assert.equal(await response.text(), JSON.stringify(completion))
})

test("上游 400：仍然返回 400，不会被包装成 200 的假流", async (t) => {
  stubFetch(t, () => new Response(JSON.stringify({ error: { message: "bad model" } }), { status: 400, headers: { "content-type": "application/json" } }))
  const response = await call(streamBody)
  assert.equal(response.status, 400)
  assert.match(response.headers.get("content-type"), /application\/json/)
})

// ── ③ 等待期心跳 ─────────────────────────────────────────────────

test("streamWhileWaiting：先出心跳，上游到了再把帧补进去", async () => {
  const pending = new Promise((resolve) => {
    setTimeout(() => resolve(new Response(JSON.stringify(completion), { status: 200, headers: { "content-type": "application/json" } })), 30)
  })
  const response = streamWhileWaiting(pending, { session: "S-wait", model: "m-1" })
  assert.equal(response.headers.get("x-loomy-stream"), "waiting")
  const text = await response.text()
  assert.match(text, /: keep-alive/)
  assert.match(text, /"role":"assistant"/)
  assert.match(text, /data: \[DONE\]/)
})

test("streamWhileWaiting：上游非 2xx 发 error 帧而不是假装成功", async () => {
  const pending = Promise.resolve(new Response("upstream boom", { status: 503, headers: { "content-type": "text/plain" } }))
  const response = streamWhileWaiting(pending, { session: "S-wait", model: "m-1" })
  const text = await response.text()
  assert.match(text, /"error"/)
  assert.match(text, /503/)
  assert.doesNotMatch(text, /\[DONE\]/, "失败时不该发结束标记")
})
