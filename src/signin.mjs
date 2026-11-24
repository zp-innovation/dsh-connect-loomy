// Loomy · 「登录已过期」的判定与自愈
//
// ════════════════════════════════════════════════════════════════════
// 为什么需要这一层
// ════════════════════════════════════════════════════════════════════
//
// 宿主（agent2api 脚本宿主）把插件返回的 `signIn` 直接写进账号的凭据记录
// （host/accounts.mjs 的 noteSignIn），而 **一旦写成 expired 就不会自己消失**：
// noteSignIn 只接受 expired / renewed，插件返回 "kept" 等于「什么都不做」。
// 于是：
//
//   · 一次**瞬时**的 401（上游抖动、并发撞风控）→ 账号被永久标红
//     「插件确认登录已过期，请重新登录」；
//   · 被标红之后，宿主的凭证维护会**跳过**这个账号
//     （credential_maintenance.rs:166 的 needs_relogin 早退），
//     余额停在旧快照，界面上还有「更新失败 · N 小时前更新」；
//   · 而同一个 session 的其它链路（签到、对话）其实是好的 —— 实测 20:03
//     签到成功、同一时刻账号页仍写着「登录已过期」。
//
// 实测证据（生产库 2026-11-23）：积分查询 18:12:27 成功、18:13:32 就 401
// 一次，此后账号一直被标过期，而 20:03 签到（同一个 session）全部成功。
// 结论：**一次认证失败不足以判定登录失效**。
//
// ════════════════════════════════════════════════════════════════════
// 规则
// ════════════════════════════════════════════════════════════════════
//
//   1. 第一次认证失败 → 只记「疑似」，返回值仍是 `kept`（不污染账号）；
//   2. 同一个 session 在 SUSPECT_TTL_MS 内**再次**认证失败，且两次相隔
//      ≥ CONFIRM_GAP_MS → 判定 `expired`（真的登不上了）；
//   3. 任一次成功（额度 / 目录 / 对话 / 签到）→ 清掉疑似状态；
//      同时由 index.mjs 把凭据里残留的 `agent2apiSignIn: "expired"`
//      改写成 `renewed`，宿主的红字随即消失（自愈）。
//
// ⚠ 间隔下限不能省：同一次 poll 里并发打出的几个请求会同时失败，
//   若按「第二次就确认」，一次抖动就能凑够两次 —— 那等于没修。
// ⚠ 状态只放内存：插件进程重启就清空，最坏只是多等一次 poll 才标记，
//   绝不会相反（把好号标成坏号）。

const SUSPECT_TTL_MS = 30 * 60_000
const CONFIRM_GAP_MS = 15_000

/** session -> { firstAt, count } */
const suspects = new Map()

/**
 * 记一次认证失败，返回这一跳的判定。
 *
 * @returns {"suspected"|"expired"} suspected = 疑似（调用方应回 kept）
 */
export function noteAuthFailure(session, now = Date.now()) {
  const key = typeof session === "string" ? session : ""
  // 没有 session 本身就是「登不上」，不需要二次确认
  if (!key) return "expired"
  const prev = suspects.get(key)
  if (!prev || now - prev.firstAt > SUSPECT_TTL_MS) {
    suspects.set(key, { firstAt: now, count: 1 })
    return "suspected"
  }
  prev.count += 1
  if (now - prev.firstAt >= CONFIRM_GAP_MS) {
    suspects.delete(key)
    return "expired"
  }
  return "suspected"
}

/** 任一次成功都说明登录态活着：清掉疑似状态。 */
export function noteSignedIn(session) {
  const key = typeof session === "string" ? session : ""
  if (key) suspects.delete(key)
}

/** 只读：给日志用（不要拿它做判定）。 */
export function suspicionOf(session) {
  return suspects.get(typeof session === "string" ? session : "")
}

/** 测试用：清空全部疑似状态。 */
export function clearSuspicion() {
  suspects.clear()
}

export const SUSPICION = { SUSPECT_TTL_MS, CONFIRM_GAP_MS }
