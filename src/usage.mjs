// Loomy · 额度读取（本插件唯一要写对的地方）
//
// ════════════════════════════════════════════════════════════════════
// 一次 usage() 做什么
// ════════════════════════════════════════════════════════════════════
//
//   1. 只读一次 `/api/v1/points/balance`（3 个字段，实测 61~233ms）
//   2. 上限（dailyQuota）按优先序取：
//        a. 凭据里记的（登录/签到时拿到）—— **0 额外请求**
//        b. 流水推导：dailyBalance + Σ(本业务日 consumeSource=daily 扣分)
//           —— 只在 a 过期或缺失时发，且翻页上限 6 页
//        c. 都没有 → 「上限未知」，画 aside，**不谎报占比**
//   3. 组成 windows（见 pure.windowsOf）
//
// ⚠ 为什么不能每次都用流水推导：`records` 带 `list`，耗尽的号一天上百条，
//   每次界面重绘都翻 6 页是浪费 —— 而 quota 一天只变一次（签到时）。
// ⚠ 为什么不能在 usage 里调 `first-login`：它是**写**端点。magpie 会频繁刷
//   这个卡片，在只读路径上调写端点 == 「打开面板就签到」。
//
// ════════════════════════════════════════════════════════════════════
// 缓存
// ════════════════════════════════════════════════════════════════════
//
// 按 session 键控，成功/失败分别存：失败短 TTL（5s）让用户重试立刻生效，
// 不能把一次网络抖动缓存 60 秒、让界面 60 秒都显示「查询失败」。

import { _pure } from "./pure.mjs"
import { USAGE_CACHE_TTL_MS, USAGE_FAIL_TTL_MS, USAGE_LEAD_POINTS } from "./constants.mjs"
import { fetchBalances, fetchDailyLedger } from "./api.mjs"
import { noteAuthFailure, noteSignedIn } from "./signin.mjs"

const { beijingCycleDate, beijingMidnightOf } = _pure

/** 上游有把数字序列化成字符串的形态；非数字一律按 0（宁可少给，不编）。 */
const points = value => {
  const n = Number(value)
  return Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0
}

const cache = new Map() // session -> { at, value }

/**
 * 读一个账号的额度，返回 magpie 的 usage 结果。
 *
 * @param credential credentialOf() 的结果
 * @param now epoch 毫秒（注入以便测试）
 */
export async function readUsage(credential, { now = Date.now(), fetcher = fetch } = {}) {
  const key = credential.session
  const hit = cache.get(key)
  if (hit && now - hit.at < (hit.value?.error ? USAGE_FAIL_TTL_MS : USAGE_CACHE_TTL_MS)) {
    return hit.value
  }

  let value
  try {
    value = await compute(credential, now, fetcher)
  } catch (error) {
    const message = String(error?.message ?? error).slice(0, 300)
    // ⚠ 认证失败**不能一跳定生死**（见 signin.mjs 顶部）：第一次只算疑似，
    //   返回值仍是 kept —— 宿主读到 kept 什么都不做，账号不会被标红。
    //   同一个 session 过一段时间再失败才算确认，那时才回 expired。
    let signIn
    let suspected
    if (error?.signIn === "expired") {
      const verdict = noteAuthFailure(credential.session, now)
      signIn = verdict === "expired" ? "expired" : "kept"
      if (verdict !== "expired") {
        suspected = { status: error?.status ?? null, at: now, message }
      }
    }
    value = {
      error: message,
      windows: [],
      ...(signIn ? { signIn } : {}),
      ...(suspected ? { _suspectedAuth: suspected } : {}),
    }
  }
  cache.set(key, { at: now, value })
  return value
}

async function compute(credential, now, fetcher) {
  const pools = await fetchBalances(credential.session, fetcher)
  // 能读到余额 = 登录态活着：清掉疑似状态（下一跳的判定重新从零开始）
  noteSignedIn(credential.session)
  if (!pools) {
    return { error: "积分读数异常（上游没有返回 balance）", windows: [], signIn: "kept" }
  }

  const cycleDate = beijingCycleDate(now)
  const remembered = { value: credential.dailyQuota, cycleDate: credential.dailyCycleDate }
  const covered = _pure.quotaCoversCycle(credential.dailyCycleDate, now)

  let derived
  if (!covered || !(credential.dailyQuota > 0)) {
    // 凭据里没有当天上限 → 用流水推一次（这是**降级路径**，不是主路径）
    try {
      const ledger = await fetchDailyLedger(credential.session, cycleDate, fetcher)
      if (!ledger.partial && (ledger.today || pools.daily > 0)) {
        const value = pools.daily + ledger.consumed
        if (value > 0) {
          derived = { value, cycleDate, consumed: ledger.consumed, source: "derived" }
        }
      }
    } catch {
      // 推导失败不算错：退回「上限未知」，绝不因此把额度说成 0
      derived = undefined
    }
  }

  const quota = _pure.mergeQuotaReadings(remembered, derived, now)

  const permanent = points(pools.permanent)
  const daily = points(pools.daily)
  const total = points(pools.total ?? permanent + daily)

  return {
    ...(credential.accountId || credential.phone
      ? { user: credential.accountId || credential.phone }
      : {}),
    // ── 账号页余额格：单行读数 + 积分明细弹层 ───────────────────────
    // balance 必须是**数字**：宿主 host/reports.mjs 用它算 available
    // （分组头「可用合计」与弹层顶部「总积分」都读这一个字段）。
    // unit 决定弹层顶部那张卡片的标题 —— 积分口径就是「总积分」；
    // 宿主也用它拼单行读数「可用 N 积分」。
    // credits[] 是弹层「积分明细」的输入，两行与上面两个池同序同口径。
    // ⚠ 每日行带 expireAt = 下个北京午夜（epoch 毫秒**数字**，前端
    //   ui-shared/credit-expiry.ts 只认这个形状）：每日赠送积分的剩余部分
    //   在 0 点真实失效（重置回满 5000），这是事实陈述，不是编造 —— 界面
    //   据此亮「7天 N」徽标与「X 小时后到期」倒计时，与 WorkBuddy 同款。
    //   绝不带 daily:true：那会让界面写「每日重置」并把该行排除出倒计时
    //   （credit-expiry.ts 的 expiringCreditOf 明确排除 daily 行）。
    //   永久积分永不过期 → 永不给 expireAt。
    // ⚠ 这里**不再返回 windows**：宿主前端只要看到非空 windows 就会走
    //   「分窗口额度」三行进度条格，单行读数 + 积分明细弹层永远轮不到；
    //   windows 仍在缓存值里保留给 exhausted() 做路由热路径。
    balance: total,
    unit: "积分",
    credits: [
      { name: "永久积分", remain: permanent, unit: "积分" },
      // remain=0 的行前端本来就不进倒计时（remain<=0 排除），expireAt 带不带无妨。
      // unit 必填：组徽 compact 判定 amountsOf 只认「行上有 unit 且非 '%'」才把 remain
      // 相加成「即将过期 N 积分」；缺 unit 的行退化成「N 份」。弹层行同样显示单位。
      { name: "每日赠送积分", remain: daily, unit: "积分", expireAt: beijingMidnightOf(now) + 86_400_000 },
    ],
    signIn: "kept",
    // 内部字段，交给 index.mjs 决定要不要写回凭据；
    // _windows 不进 publicUsage() 的公开对象，只给同进程的热路径用
    _quota: quota,
    _windows: _pure.windowsOf(pools, quota, now),
  }
}

/**
 * usage 结果 → 是否值得把 quota 写回凭据。
 *
 * 只在**推导出当天上限**且凭据里还没有/已过期时写 —— 这样下一次 usage
 * 走 a 路径、0 额外请求。（签到路径拿到的实测值优先，会覆盖它。）
 */
export function quotaToRemember(value, credential, now = Date.now()) {
  const quota = value?._quota
  if (!quota?.known || !(quota.value > 0)) return undefined
  if (!quota.cycleDate) return undefined
  if (!_pure.quotaCoversCycle(quota.cycleDate, now)) return undefined
  const same = credential.dailyQuota === quota.value && credential.dailyCycleDate === quota.cycleDate
  return same ? undefined : { dailyQuota: quota.value, dailyCycleDate: quota.cycleDate }
}

/** 去掉内部字段，交给 magpie 的对象必须是纯净的 usage 形状。 */
export function publicUsage(value) {
  if (!value) return { error: "查询失败", windows: [] }
  const { _quota, _windows, _suspectedAuth, ...rest } = value
  return rest
}

/**
 * 热路径闸：这个账号现在还能发请求吗？
 *
 * 只在**缓存里已有读数**且两池皆空时才拦（`USAGE_LEAD_POINTS` 的提前量见常量注释）。
 * 缓存为空时**放行** —— 宁可让上游回一次「积分余额不足」，也不要因为
 * 本地没读到数就把一个好好的号挡住。
 */
export function exhausted(value) {
  if (!value || value.error) return false
  const windows = Array.isArray(value._windows) ? value._windows : (Array.isArray(value.windows) ? value.windows : [])
  if (!windows.length) return false
  const total = Number(String(value.balance ?? "").replace(/[^\d.-]/g, ""))
  return Number.isFinite(total) && total <= USAGE_LEAD_POINTS
}

export function clearUsageCache() {
  cache.clear()
}