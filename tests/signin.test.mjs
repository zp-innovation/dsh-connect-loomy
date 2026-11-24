// 「登录已过期」判定的单元测试
//
// 这一层的存在理由见 src/signin.mjs 顶部：宿主把一次 401 写成永久 expired 并且
// 不会自己清除，所以插件必须自己扛住「一次抖动」，只在二次确认后放行。

import { test } from "node:test"
import assert from "node:assert/strict"

import { noteAuthFailure, noteSignedIn, suspicionOf, clearSuspicion, SUSPICION } from "../src/signin.mjs"

const T0 = 1_800_000_000_000
let seq = 0
const sid = () => `S-signin-${++seq}`

test("空 session 直接判过期（本来就是登不上）", () => {
  clearSuspicion()
  assert.equal(noteAuthFailure("", T0), "expired")
  assert.equal(noteAuthFailure(undefined, T0), "expired")
})

test("第一次认证失败只算疑似", () => {
  clearSuspicion()
  const s = sid()
  assert.equal(noteAuthFailure(s, T0), "suspected")
  assert.equal(suspicionOf(s).count, 1)
})

test("间隔不足 CONFIRM_GAP_MS 的连击仍算疑似（并发抖动不能凑数）", () => {
  clearSuspicion()
  const s = sid()
  assert.equal(noteAuthFailure(s, T0), "suspected")
  assert.equal(noteAuthFailure(s, T0 + 500), "suspected")
  assert.equal(noteAuthFailure(s, T0 + SUSPICION.CONFIRM_GAP_MS - 1), "suspected")
})

test("相隔 ≥ CONFIRM_GAP_MS 的第二次失败才确认过期", () => {
  clearSuspicion()
  const s = sid()
  assert.equal(noteAuthFailure(s, T0), "suspected")
  assert.equal(noteAuthFailure(s, T0 + SUSPICION.CONFIRM_GAP_MS), "expired")
  // 确认后状态清空：再失败又从疑似开始，不会一路连环标
  assert.equal(suspicionOf(s), undefined)
  assert.equal(noteAuthFailure(s, T0 + 60_000), "suspected")
})

test("疑似记录过期（> SUSPECT_TTL_MS）后重新从零开始", () => {
  clearSuspicion()
  const s = sid()
  noteAuthFailure(s, T0)
  assert.equal(noteAuthFailure(s, T0 + SUSPICION.SUSPECT_TTL_MS + 1), "suspected")
})

test("成功一次就清掉疑似（noteSignedIn）", () => {
  clearSuspicion()
  const s = sid()
  noteAuthFailure(s, T0)
  noteSignedIn(s)
  assert.equal(suspicionOf(s), undefined)
  assert.equal(noteAuthFailure(s, T0 + 20_000), "suspected", "清掉后重新计数")
})

test("不同 session 互不干扰", () => {
  clearSuspicion()
  const a = sid()
  const b = sid()
  noteAuthFailure(a, T0)
  assert.equal(noteAuthFailure(b, T0 + 20_000), "suspected")
})