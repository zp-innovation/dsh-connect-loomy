import z from "@deepseek-ai/schemastery";
import { LlmAdapter, ReasoningEffortId, ToolCallId } from "@deepseek-ai/dsh-llm";
import crypto, { createHash, createHmac, randomUUID } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import os from "node:os";

//#region src/config.ts
const accountSchema = z.object({
	id: z.string().required(),
	label: z.string().required(),
	session: z.string().required(),
	phone: z.string(),
	maskedPhone: z.string(),
	userid: z.string(),
	source: z.string(),
	active: z.boolean(),
	disabled: z.boolean(),
	dailyQuota: z.number(),
	dailyCycleDate: z.string(),
	createdAt: z.number(),
	lastCheckinDate: z.string(),
	lastError: z.string()
});
const Config = z.object({
	enabled: z.boolean().default(true).volatile(),
	accounts: z.array(accountSchema).default([]).volatile(),
	activeAccountId: z.string().default("").volatile(),
	showCreditsInMainUi: z.boolean().default(true).volatile(),
	composerDockPosition: z.string().default("composer").volatile(),
	pollIntervalSec: z.number().default(300).volatile(),
	sidebarPanelEnabled: z.boolean().default(false).volatile(),
	iconStyle: z.string().default("color").volatile(),
	autoCheckin: z.boolean().default(false).volatile(),
	autoClaimTasks: z.boolean().default(false).volatile(),
	poolFailoverEnabled: z.boolean().default(true).volatile(),
	poolOrderIds: z.array(z.string()).default([]).volatile(),
	trustedHosts: z.array(z.string()).default([]).volatile(),
	lastCatalog: z.array(z.any()).default([]).volatile(),
	enabledModelIds: z.array(z.string()).default([]).volatile(),
	imageModelIds: z.array(z.string()).default([]).volatile(),
	defaultEfforts: z.dict(z.string()).default({}).volatile(),
	contextOverrides: z.dict(z.number()).default({}).volatile()
});
function capabilitiesOf(cfg) {
	return {
		showComposerCredits: cfg.showCreditsInMainUi !== false,
		composerDockPosition: cfg.composerDockPosition === "dock" ? "dock" : "composer",
		pollIntervalSec: typeof cfg.pollIntervalSec === "number" && cfg.pollIntervalSec >= 30 ? cfg.pollIntervalSec : 300,
		sidebarPanelEnabled: cfg.sidebarPanelEnabled === true,
		iconStyle: cfg.iconStyle === "mono" ? "mono" : "color",
		autoCheckin: cfg.autoCheckin === true,
		autoClaimTasks: cfg.autoClaimTasks === true,
		poolFailoverEnabled: cfg.poolFailoverEnabled !== false,
		poolOrderIds: Array.isArray(cfg.poolOrderIds) ? cfg.poolOrderIds : [],
		imageModelIds: Array.isArray(cfg.imageModelIds) ? cfg.imageModelIds : [],
		defaultEfforts: cfg.defaultEfforts && typeof cfg.defaultEfforts === "object" ? Object.fromEntries(Object.entries(cfg.defaultEfforts).filter(([, v]) => typeof v === "string" && v.trim() !== "").map(([k, v]) => {
			const norm = String(v).trim().toLowerCase();
			return [k, norm === "none" ? "off" : norm];
		})) : {},
		contextOverrides: cfg.contextOverrides && typeof cfg.contextOverrides === "object" ? cfg.contextOverrides : {}
	};
}
function settingsNamespaceOf$1(ctx) {
	const c = ctx;
	const id = c?.fiber?.entry?.options?.id;
	if (typeof id === "string" && id) return id;
	try {
		const row = c?.settings?.describe?.()?.find?.((r) => String(r?.ns ?? "").includes("loomy"));
		if (typeof row?.ns === "string" && row.ns) return row.ns;
	} catch {}
	return "dsh-connect-loomy";
}
function publicAccount(account) {
	return {
		...account,
		session: account.session ? "[redacted]" : ""
	};
}

//#endregion
//#region src/constants.ts
const LOOMY_PLUGIN_NAME = "dsh-connect-loomy";
const LOOMY_PROVIDER = "loomy";
const LOOMY_PROVIDER_NAME = "Loomy · 讯飞聚合";
const LOOMY_ROUTE_PREFIX = "/plugins/dsh-connect-loomy";
const LOOMY_CATALOG_TTL_MS = 6e5;

//#endregion
//#region src/constants.mjs
const PROVIDER = "loomy";
const INTEGRATION_BASE = trim(process.env.LOOMY_POINTS_BASE_URL) || "https://loomyad.xunfei.cn";
const XFYUN_ACCOUNT_BASE = trim(process.env.LOOMY_ACCOUNT_BASE_URL) || "https://account.xfinfr.com";
const NPM = "@ai-sdk/openai-compatible";
/**
* 额度进程内缓存（成功）。
*
* ⚠ 这个 TTL 同时也是**请求热路径上的额度闸**（chat 前读同一份缓存判耗尽），
*   所以不能长：耗尽后最多再漏 60 秒的请求。
* ⚠ 成功与失败分别存：失败短 TTL，否则一次网络抖动会让界面 60 秒都显示
*   「查询失败」，用户重试也没用。
*/
const USAGE_CACHE_TTL_MS = 6e4;
const USAGE_FAIL_TTL_MS = 5e3;
/**
* ERROR-CODES.md §3 词表里本插件真正用到的几个码。
*
* ⚠ `code` 是**机器读**的稳定标识，只能取词表内的值 —— 自造一个码等于没给：
*   宿主按词表分支，词表外就是「不认识」，既不退避也不换号。CI 的「供应商插件规定」
*   会静态判这一条（R2），历史上 `insufficient_points` 就是这么挂的。
*
* 只列用到的；加码要改 ERROR-CODES.md，不许各插件自己造词。
*/
const ERROR_CODES = Object.freeze({
	/** 429 · 可退避 · 换号有救 —— 限流 / 账号冷却，本地额度闸也归这一桶 */
	rateLimited: "rate_limited",
	/** 503 · 可重试 —— 连不上上游（断连 / 拒连 / DNS），是上游那边出事，不是请求的问题 */
	upstreamUnavailable: "upstream_unavailable",
	/** 504 · 可重试 —— 等到超时 / 流被截断，宿主该退避或换号，不是「业务错误」 */
	upstreamTimeout: "upstream_timeout"
});
const REQUEST_TIMEOUT_MS = 2e4;
const CHAT_TIMEOUT_MS = 3e5;
/**
* 非流式兜底：等上游「响应头」的宽限期。
*
* 上游 `/chat/completions` 的 SSE 对非官方客户端**一个字节都不回**（实测 2026-11-25），
* 而同一请求 `stream:false` 20~150 秒正常返回 JSON —— 所以插件把 `stream:true` 改写成
* `stream:false` 发给上游，再本地合成 OpenAI SSE。宽限期内的早失败仍是正常 HTTP 错误
* （401/400/429 能照旧被宿主识别），超过宽限期就先交出 SSE，边发心跳边等上游。
*/
const FIRST_RESPONSE_GRACE_MS = 8e3;
/** 兜底期间给客户端发的心跳间隔（SSE 注释帧 `: keep-alive`，OpenAI 客户端会忽略） */
const STREAM_HEARTBEAT_MS = 1e4;
/** 上游业务日按东八区计（实测 dailyCycleDate 与北京时间一致）。 */
const BEIJING_UTC_OFFSET_MS = 288e5;
const SIGN_ACCESS_KEY_ID = trim(process.env.LOOMY_XFYUN_ACCESS_KEY_ID) || "2thryby66wxi53sk";
const SIGN_ACCESS_KEY_SECRET = trim(process.env.LOOMY_XFYUN_ACCESS_KEY_SECRET) || "zsak6eadrbawz683wf5r3m2snrwj868r";
const APP_ID = trim(process.env.LOOMY_XFYUN_APP_ID) || "GM3LOOMY";
/**
* 官方 Loomy 桌面客户端的 UA —— **本插件唯一的 UA 常量**。
* 三处出站都要用它：chat（loader 的 fetch）· 业务/积分网关 · 账号签名 API；
* 与签名体 `base.ua` 是同一个值。
* 禁止出现 `magpie/…` / `magpie-…/…` 形态：上游网关按 `<product>/<version>`
* 认第三方客户端，命中即 403；不显式设置时 fetch 的默认 UA（`node`）同样不合规。
*/
const CLIENT_UA = "Loomy|Desktop|Electron|macOS";
const CLIENT_VERSION = "1.0.1";
/**
* 聊天请求的 `loomy-version` —— 逆向自**官方客户端 0.9.39**（2026-10-10 发布）。
*
* ⚠ 与 `CLIENT_VERSION` 分开：那个是账号签名体里的 `base.version`（业务接口），
*   这个只出现在 `/chat/completions` 的 `loomy-version` 头里，官方填的是
*   Electron `app.getVersion()`（= 客户端版本号）。
*   客户端升级后这里要跟着改；改错不会报错，只会让上游看到的客户端版本对不上。
*/
const LOOMY_CHAT_VERSION = "0.9.39";
function trim(v) {
	return typeof v === "string" ? v.trim().replace(/\/+$/, "") : "";
}

//#endregion
//#region src/pure.mjs
/** 邀请双方各得的积分（客户端常量 `nb = 5e3`）。 */
const INVITE_REWARD_POINTS = 5e3;
const _pure = {
	windowsOf,
	balanceLine,
	beijingCycleDate: beijingCycleDate$1,
	beijingResetAt,
	beijingMidnightOf: beijingMidnightOf$1,
	quotaCoversCycle,
	parseCycle,
	dailyConsumedByCycle: dailyConsumedByCycle$1,
	mergeQuotaReadings,
	credentialOf: credentialOf$1,
	maskPhone,
	normalizePhone: normalizePhone$1,
	normalizeCode: normalizeCode$1,
	splitRateSuffix: splitRateSuffix$1,
	isFreeModel: isFreeModel$1,
	parseModels: parseModels$2,
	modelShape: modelShape$1,
	prefersTagFormat: prefersTagFormat$1,
	rewriteImagesToTags: rewriteImagesToTags$1,
	buildEscapedPath,
	signedHeaders: signedHeaders$1,
	businessCode: businessCode$3,
	upstreamMessage,
	isAuthErrorCode: isAuthErrorCode$3,
	ensureSuccess: ensureSuccess$1,
	looksLikeInsufficientPoints: looksLikeInsufficientPoints$1,
	checkinOutcome,
	onboardingPoints,
	onboardingTitles,
	normalizeTasks,
	earnedPoints,
	pendingTasks,
	onboardingWindow,
	normalizeInviteCode,
	pickInviteCode,
	INVITE_REWARD_POINTS
};
const round = (n) => Math.round(n * 100) / 100;
/** 任意值读成有限数；非法回 fallback（**不编造 0** 的场景都显式传 undefined）。 */
function num(value, fallback) {
	const n = typeof value === "string" && value.trim() !== "" ? Number(value.trim()) : Number(value);
	return Number.isFinite(n) ? n : fallback;
}
/**
* @param pools  只读端点的余额读数 `{permanent, daily, total}`
* @param quota  `{value?, consumed?, cycleDate?, known:boolean, source}`
* @param now    epoch 毫秒
*
* 判据表（四条语义各有单测锁死）：
*
* | 情形 | 今日池 | 永久池 |
* |---|---|---|
* | 知道上限、有/无消耗 | `used = 100*consumed/quota`，带 amount/limit/resetsAt | `aside`，只 display |
* | 上限未知但可从流水推 | 用推导值，正常占比 | 同上 |
* | 上限未知也推不出 | `aside` + `used:0`，**绝不谎报成满额或假占比** | 同上 |
* | **两池皆 0（号被蹬空）** | 合成一条 `used:100` 的**参与路由**窗口 | 不画（本来就没） |
*/
function windowsOf(pools, quota, now) {
	const permanent = Math.max(0, num(pools?.permanent, 0));
	const daily = Math.max(0, num(pools?.daily, 0));
	const total = num(pools?.total, permanent + daily);
	const windows = [];
	if (total <= 0) {
		windows.push({
			name: "今日积分",
			used: 100,
			display: "积分已耗尽",
			unit: "积分",
			...quota?.cycleDate ? { resetsAt: beijingResetAt(quota.cycleDate, now) } : {}
		});
		return windows;
	}
	const ceiling = num(quota?.value, void 0);
	if (quota?.known && ceiling !== void 0 && ceiling > 0) {
		const consumed = num(quota?.consumed, void 0) ?? Math.max(0, ceiling - daily);
		const used = round(Math.max(0, Math.min(100, 100 * Math.max(0, consumed) / ceiling)));
		windows.push({
			name: "今日积分",
			used,
			display: `${daily} / ${ceiling} 积分`,
			amount: Math.max(0, ceiling - daily),
			limit: ceiling,
			unit: "积分",
			resetsAt: beijingResetAt(quota.cycleDate, now)
		});
	} else windows.push({
		name: "今日积分",
		used: 0,
		aside: true,
		display: `${daily} 积分剩余（今日上限未知）`,
		unit: "积分",
		...quota?.cycleDate ? { resetsAt: beijingResetAt(quota.cycleDate, now) } : {}
	});
	if (permanent > 0) windows.push({
		name: "永久积分",
		used: 0,
		aside: true,
		display: `${permanent} 积分`,
		unit: "积分"
	});
	return windows;
}
/** 卡片顶部的总余额行（厂商自己的数，不做二次加工）。 */
function balanceLine(total) {
	const n = num(total, 0);
	return `${Math.max(0, Math.round(n))} 积分`;
}
/** epoch 毫秒 → 东八区业务日 `YYYY-MM-DD`。 */
function beijingCycleDate$1(now) {
	return new Date(now + BEIJING_UTC_OFFSET_MS).toISOString().slice(0, 10);
}
/** `YYYY-MM-DD` → 该日 00:00（东八区）的 epoch 毫秒；解析失败回 undefined。 */
function parseCycle(cycleDate) {
	const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(cycleDate ?? "").trim());
	if (!m) return void 0;
	return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) - BEIJING_UTC_OFFSET_MS;
}
/**
* 该业务日的重置时刻 = 次一北京日的 **00:05**（ISO 字符串）。
*
* 留 5 分钟：踩北京 0 点的那次请求不该记到厂商已经关闭的那一天上。
* `cycleDate` 解析不出来时，退到「now 所在北京日的次日 00:05」。
* 若算出来已经过去（缓存里的旧日期），再推一天，**不返回过去的时间**
* —— magpie 拿 resetsAt 算倒计时，给旧值会显示成「已重置」。
*/
function beijingResetAt(cycleDate, now) {
	const parsed = parseCycle(cycleDate);
	let reset = (parsed !== void 0 ? parsed : beijingMidnightOf$1(now)) + 864e5 + 3e5;
	while (reset <= now) reset += 864e5;
	return new Date(reset).toISOString();
}
function beijingMidnightOf$1(now) {
	const d = new Date(now + BEIJING_UTC_OFFSET_MS);
	return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - BEIJING_UTC_OFFSET_MS;
}
/**
* 这条 quota 是否还描述**当前**这个北京日。
*
* ⚠ 旧上限不能跨日沿用：上限是厂商的（活动会调），而它是**昨天**签到时
*   拿到的。沿用昨天的数会让今日占比算错，所以日期已过就当作没有，
*   等今天的签到 —— 宁可降级成「上限未知」，也不要谎报一个错占比。
* ⚠ 完全没有日期时**保守保留**：`dailyCycleDate` 是厂商字段，可能不下发，
*   而「永远等不到上限」比「偶尔沿用一次」更接近缺陷。
*/
function quotaCoversCycle(cycleDate, now) {
	const parsed = parseCycle(cycleDate);
	if (parsed === void 0) return true;
	return parsed + 864e5 + 3e5 > now + 6e4;
}
/** 本业务日从 daily 池扣掉的总分（V1 records 才有这两个维度）。 */
function dailyConsumedByCycle$1(list, cycleDate) {
	let sum = 0;
	for (const row of Array.isArray(list) ? list : []) {
		if (row?.direction !== "debit") continue;
		if (row?.consumeSource !== "daily") continue;
		const rowCycle = typeof row?.dailyCycleDate === "string" ? row.dailyCycleDate.trim() : "";
		if (cycleDate !== void 0 && rowCycle !== "" && rowCycle !== cycleDate) continue;
		const n = num(row?.pointsActual, 0);
		if (n > 0) sum += n;
	}
	return sum;
}
/**
* 把三个上限来源合成一条 quota。优先序：
*   签到实测（凭据里记的）> 流水推导 > 未知
*
* 每条都过 `quotaCoversCycle`：跨日的旧值一律作废。
*/
function mergeQuotaReadings(remembered, derived, now) {
	const remValue = num(remembered?.value, void 0);
	if (remValue !== void 0 && remValue > 0 && quotaCoversCycle(remembered?.cycleDate, now)) return {
		value: remValue,
		cycleDate: remembered?.cycleDate ?? void 0,
		consumed: num(derived?.consumed, void 0),
		known: true,
		source: "checkin"
	};
	const derValue = num(derived?.value, void 0);
	if (derValue !== void 0 && derValue > 0) return {
		value: derValue,
		cycleDate: derived?.cycleDate ?? void 0,
		consumed: num(derived?.consumed, 0),
		known: true,
		source: "derived"
	};
	return {
		value: void 0,
		cycleDate: void 0,
		consumed: void 0,
		known: false,
		source: "unknown"
	};
}
/**
* magpie 交来的 auth 有四种形态，全部要认（sucooer 只认第一种，
* 于是收到 provider 映射就返回 null → 卡片永远「未登录」）：
*
*   A `{type:"oauth", access, refresh, expires, accountId, uid, phone, dailyQuota…}`
*   B `{type:"oauth", access}`
*   C provider 映射 `{"loomy":{…}, "loomy#xxxx":{…}}`
*   D 裸 session 字符串
*/
function credentialOf$1(auth) {
	if (typeof auth === "string") {
		const session = auth.trim();
		return session ? {
			session,
			accountId: "",
			uid: "",
			phone: ""
		} : null;
	}
	if (!auth || typeof auth !== "object") return null;
	if (typeof auth.access === "string" && auth.access.trim()) return fromRecord(auth);
	const candidates = [auth[PROVIDER], ...Object.values(auth)].filter((v) => v && typeof v === "object" && typeof v.access === "string" && v.access.trim());
	return candidates.length ? fromRecord(candidates[0]) : null;
}
function fromRecord(rec) {
	return {
		session: String(rec.access).trim(),
		accountId: typeof rec.accountId === "string" ? rec.accountId : "",
		uid: typeof rec.uid === "string" ? rec.uid : "",
		phone: typeof rec.phone === "string" ? rec.phone : "",
		dailyQuota: num(rec.dailyQuota, void 0),
		dailyCycleDate: typeof rec.dailyCycleDate === "string" && rec.dailyCycleDate.trim() ? rec.dailyCycleDate.trim() : void 0,
		expires: num(rec.expires, void 0)
	};
}
function maskPhone(phone) {
	const chars = [...String(phone ?? "")];
	if (chars.length < 7) return String(phone ?? "");
	return `${chars.slice(0, 3).join("")}****${chars.slice(-4).join("")}`;
}
function normalizePhone$1(raw) {
	const trimmed = String(raw ?? "").replace(/[\s-]/g, "").replace(/^\+86/, "");
	const digits = /^86\d{11}$/.test(trimmed) ? trimmed.slice(2) : trimmed;
	if (!/^1[3-9]\d{9}$/.test(digits)) throw Object.assign(/* @__PURE__ */ new Error("请填写 11 位中国大陆手机号"), { status: 400 });
	return digits;
}
function normalizeCode$1(raw) {
	const trimmed = String(raw ?? "").trim();
	if (!/^\d{6}$/.test(trimmed)) throw Object.assign(/* @__PURE__ */ new Error("请填写 6 位数字验证码"), { status: 400 });
	return trimmed;
}
/** 从展示名尾部拆 `(x3.0)` / `（x0.8）` 形态的积分倍率，其余标签原样保留。 */
function splitRateSuffix$1(name) {
	const trimmed = String(name ?? "").trimEnd();
	const half = trimmed.endsWith(")");
	const full = trimmed.endsWith("）");
	if (!half && !full) return [trimmed, void 0];
	const open = trimmed.lastIndexOf(half ? "(" : "（");
	if (open < 0) return [trimmed, void 0];
	const inner = trimmed.slice(open + 1, trimmed.length - 1).trim();
	const digits = /^[xX]([\d.]+)$/.exec(inner)?.[1];
	if (!digits || !/\d/.test(digits)) return [trimmed, void 0];
	return [trimmed.slice(0, open).trimEnd() || trimmed, `x${digits}`];
}
/**
* 这个模型**不花账号的积分**吗？—— magpie 的 `free` 字段。
*
* 为什么需要它：magpie 有 `"free"` 这个路由模式（界面叫 *Free first*），
* 契约原文是「模型供应商不消耗本订阅的额度或积分」。命中它的模型会被
* **优先派发**，所以标错等于把本该免费的请求算进收费档。
*
* ⚠ 判据**不能**只看 `rate === 0`：
*   - 本机实测 `plugin-providers.json` 里 `rate === 0` 的条目 51 条，
*     其中 `free: true` 只有 13 条 —— 其余是「套餐内不按次计费」，
*     例如 qoder 的 `ultimate` / `dfmodel`，它们仍消耗套餐额度，不是免费。
*   - Loomy 的 `auto`（自动·均衡）也没有倍率文本，但它会落到别的模型上
*     去花积分，同样不是免费。
*
* Loomy 的判据只有两条，且都来自上游自己的文字：
*   1. 展示名里明确写了「免费」（如 `Spark-X2.6 正式版(限时免费)(x0.0)`）
*   2. 倍率文本是 `x0.0`（成本 0 倍，即不扣分）
* 两者都是上游写在 `name` 里的声明，不是我们从别处推的。
*/
function isFreeModel$1(displayName, rate) {
	const name = String(displayName ?? "");
	if (/免费/.test(name)) return true;
	return typeof rate === "string" && /^x0(\.0+)?$/i.test(rate.trim());
}
/**
* 解析 `GET /api/v1/models`（实测 13 条 chat 模型）。
*
* ⚠ 只保留 `type === "chat"`：上游还下发 image 型条目，列出来就是
*   让用户选中一个必然失败的「模型」。
*/
function parseModels$2(payload) {
	const rows = Array.isArray(payload?.data) ? payload.data : Array.isArray(payload) ? payload : [];
	const out = [];
	for (const row of rows) {
		const id = typeof row?.id === "string" ? row.id.trim() : "";
		if (!id) continue;
		if (typeof row?.type === "string" && row.type !== "chat") continue;
		const caps = row?.capabilities && typeof row.capabilities === "object" ? row.capabilities : void 0;
		const [name, rate] = splitRateSuffix$1(typeof row?.name === "string" && row.name.trim() ? row.name : id);
		const efforts = Array.isArray(row?.reasoning_efforts) ? row.reasoning_efforts.filter((e) => typeof e === "string" && e.trim() !== "") : [];
		out.push({
			id,
			name: name || id,
			context: positive(row?.context_length) ?? positive(row?.context_window) ?? positive(row?.max_input_tokens),
			output: positive(row?.max_output_tokens) ?? positive(row?.max_completion_tokens),
			reasoning: caps?.reasoning === true || efforts.length > 0,
			toolCall: caps?.function_calling !== false,
			images: caps?.vision === true || hasModality(caps?.input_modalities, "image"),
			video: hasModality(caps?.input_modalities, "video"),
			efforts,
			defaultEffort: typeof row?.default_reasoning_effort === "string" ? row.default_reasoning_effort : void 0,
			rate,
			free: isFreeModel$1(row?.name, rate)
		});
	}
	return out;
}
function hasModality(list, want) {
	return Array.isArray(list) && list.some((v) => typeof v === "string" && v.toLowerCase() === want);
}
function positive(v) {
	const n = Number(v);
	return Number.isFinite(n) && n > 0 ? n : void 0;
}
/**
* 上游模型 → magpie 的模型条目。
*
* ⚠ `limit.context` 会被 magpie 转给 agent，决定它何时压缩对话；更要紧的是
*   **路由组按组内最大值算窗口** —— 填小会把整组拉低（本工作区踩过：
*   插件声明 131072 而卡片填 1M，同一个模型两条路径报两个值）。
*   Loomy 的 chat 模型上游实测就是 1,048,576，**原样上报，不二次收缩**。
*/
function modelShape$1(m, base = {}) {
	const efforts = m.efforts ?? [];
	const shape = {
		...base,
		id: m.id,
		name: m.name || m.id,
		api: {
			id: m.id,
			url: base?.api?.url,
			npm: base?.api?.npm
		},
		status: "active",
		limit: {
			context: m.context ?? base?.limit?.context ?? 0,
			output: m.output ?? base?.limit?.output ?? 0
		},
		capabilities: {
			temperature: true,
			reasoning: !!m.reasoning,
			attachment: !!m.images,
			toolcall: m.toolCall !== false,
			input: {
				text: true,
				image: !!m.images,
				audio: false,
				video: !!m.video,
				pdf: false
			},
			output: {
				text: true,
				image: false,
				audio: false,
				video: false,
				pdf: false
			},
			interleaved: false
		},
		variants: m.reasoning ? Object.fromEntries((efforts.length ? efforts : [
			"low",
			"medium",
			"high"
		]).map((e) => [e, {}])) : {}
	};
	if (typeof m.defaultEffort === "string" && m.defaultEffort.trim()) shape.defaultEffort = m.defaultEffort.trim();
	if (m.rate) shape.rate = m.rate;
	shape.free = m.free === true;
	return shape;
}
/**
* 已知**不吃** `image_url` 的模型 → true（发送前就把图片改写成 `<image_base64>` 标记）。
*
* 实测 **2026-11-08**，同一张合法 1×1 PNG 的两种投递形态 × 8 个对话模型：
*   `image_url` data URI 只在**讯飞自研后端**上整条 400 ——
*     iflytek-spark-loomy  → `请求有误，请重试；若多次出现请更新应用版本`
*     alibaba-dashscope    → `暂不支持该图片格式，请更换图片后再试`
*   而 `<image_base64>` 文本标记在**全部 8 个模型**上都是 200。
*   ⇒ 只要 `image_url` 被投给 spark / dashscope，整条请求就 400。
*
* 网关的后端**路由会漂移**（同一个 model 名不一定落同一个后端），所以判据只是
* 「大概率吃不下」的第一道闸；`chat.mjs` 另有一条按**文案**认的兜底重发。
*
* ⚠ 判据对大小写不敏感，并忽略 `group/` 这类前缀（`group/qwen-3.8-max` 算命中）。
* ⚠ GLM / mimo 实测接受 `image_url`，**不在**清单里（保留原生视觉）。
*/
function prefersTagFormat$1(modelId) {
	const id = String(modelId ?? "").trim().toLowerCase();
	if (!id) return false;
	return [id.slice(id.lastIndexOf("/") + 1), id].some((name) => TAG_FORMAT_MODELS.some((re) => re.test(name)));
}
/**
* 实测不吃 `image_url` 的模型族（矩阵与日期见 `prefersTagFormat` 的注释）。
*
* ⚠ **DeepSeek 不在这张表里**（2026-11-08 实测推翻旧结论，见 commit 说明）：
*   同一张 1×1 PNG，DeepSeek-V4.1-Flash 收 `image_url` 得 200 且
*   `prompt_tokens` 219，收 `<image_base64>` 标记得 200 且 `prompt_tokens` 102 ——
*   219 > 102 说明上游把 data URI **真解码成图片 token**，不是当截断的 base64 文本读。
*
*   而标记形态的代价是：每字节 base64 都算成一个 prompt token。2026-11-08 02:50
*   那次请求 32 张图 / 17.1 M 字符 ⇒ 约 400 万 token，直接撞爆 1,048,576 的上下文
*   上限，上游回 `请求有误，请重试…` —— 就是这条 400 的来源。
*   ⇒ DeepSeek 必须保留原生 `image_url`，绝不能再把图文本化。
*/
const TAG_FORMAT_MODELS = [
	/minimax/,
	/qwen-?3\.8-?max/,
	/qwen-?3\.8-?flash/,
	/kimi/,
	/spark-/,
	/^auto$/
];
function tagOfBlock(block) {
	if (!block || block.type !== "image_url") return null;
	const url = block?.image_url?.url;
	if (typeof url !== "string" || !url.startsWith("data:")) return null;
	const comma = url.indexOf(",");
	if (comma < 0) return null;
	return `<image_base64>${url.slice(comma + 1)}</image_base64>`;
}
/** 把 image 块并入相邻 text 块（上游实测认可的形态）。 */
function rewriteImagesToTags$1(body) {
	const messages = Array.isArray(body?.messages) ? body.messages : null;
	if (!messages) return body;
	if (!messages.some((msg) => Array.isArray(msg?.content) && msg.content.some((b) => tagOfBlock(b) !== null))) return body;
	const next = JSON.parse(JSON.stringify(body));
	for (const message of next.messages) {
		if (!Array.isArray(message?.content)) continue;
		const content = message.content;
		for (let index = content.length - 1; index >= 0; index--) {
			const tag = tagOfBlock(content[index]);
			if (tag === null) continue;
			content.splice(index, 1);
			const previous = index > 0 ? content[index - 1] : null;
			if (previous?.type === "text" && typeof previous.text === "string") previous.text += `\n${tag}`;
			else if (content[index]?.type === "text" && typeof content[index].text === "string") content[index].text = `${tag}\n${content[index].text}`;
			else content.splice(index, 0, {
				type: "text",
				text: tag
			});
		}
	}
	return next;
}
/** 路径分段转义。当前账号接口只含字母与 `/`，仍实现完整规则以免将来静默出错。 */
function buildEscapedPath(p) {
	let clean = String(p ?? "");
	if (!clean.startsWith("/")) clean = `/${clean}`;
	if (clean.length > 1 && clean.endsWith("/")) clean = clean.slice(0, -1);
	return clean.split("/").map((segment) => {
		let out = "";
		for (const byte of new TextEncoder().encode(segment)) {
			const ch = String.fromCharCode(byte);
			out += /[A-Za-z0-9\-_.~]/.test(ch) ? ch : `%${byte.toString(16).toUpperCase().padStart(2, "0")}`;
		}
		return out;
	}).join("/");
}
/**
* 待签串 9 段 `\n` 连接：
*   METHOD\n ESCAPED_PATH\n ""(query)\n CONTENT_MD5\n content-type\n
*   DATE(UTC)\n NONCE\n ""(signed headers)\n ""(canonicalized headers)
*
* 加密原语由调用方注入（`crypto.mjs`），这样本文件保持纯函数、可离线测。
*/
function signedHeaders$1(method, path, bodyString, secrets) {
	const md5 = bodyString ? secrets.md5Base64(bodyString) : "";
	const date = secrets.utcnow();
	const nonce = secrets.uuid();
	const stringToSign = [
		String(method).toUpperCase(),
		buildEscapedPath(path),
		"",
		md5,
		"application/json",
		date,
		nonce,
		"",
		""
	].join("\n");
	const signature = secrets.hmacSha1Base64(secrets.accessKeySecret, stringToSign);
	const headers = {
		Authorization: `account ${secrets.accessKeyId}:${signature}`,
		Date: date,
		Nonce: nonce
	};
	if (md5) headers["Content-MD5"] = md5;
	return headers;
}
function businessCode$3(payload) {
	return typeof payload?.code === "string" ? payload.code.trim() : "";
}
function upstreamMessage(payload) {
	const text = payload?.desc ?? payload?.message ?? payload?.msg;
	return typeof text === "string" ? text.trim() : "";
}
function isAuthErrorCode$3(code) {
	return ["020002", "100002"].includes(code);
}
/** 业务码非 000000 时抛；登录态失效归 401 并带 `signIn:"expired"`（magpie 据此标记账号）。 */
function ensureSuccess$1(payload, what) {
	const code = businessCode$3(payload);
	if (code === "000000") return;
	const message = upstreamMessage(payload);
	const detail = message ? `${what}：${message}` : `${what}失败（上游 code=${code || "无"}）`;
	if (isAuthErrorCode$3(code)) throw Object.assign(new Error(detail), {
		signIn: "expired",
		status: 401
	});
	throw Object.assign(new Error(detail), { status: 502 });
}
/**
* 「积分余额不足」判据 —— 必须**窄**。
*
* 上游是 HTTP 400 + 中文文案，不是结构化额度错误；泛词（quota/balance/不足）
* 会误伤模型正文里恰好讨论「余额」的内容。
*/
function looksLikeInsufficientPoints$1(text) {
	const t = String(text ?? "");
	return /积分余额不足|积分不足|余额不足，请获取积分|请获取积分后再试/.test(t);
}
/**
* 把签到结果映射成 magpie 的 outcome。
*
* ⚠⚠ 这是市场插件正在犯的那个错：契约的合法值只有
*   `claimed / done / ineligible / inactive / captcha / failed`
*   （`magpie-plugin-contract-full.txt` 的 `checkinOutcomes`）。
*   sucooer 成功时返回 `{outcome:"success"}` —— 不在表里，
*   magpie 一律归为 `failed` 但**保留 message**，于是用户看到
*   「签到失败 · 每日赠送积分已刷新」这种自相矛盾的行。
*
* 幂等判据是响应体的 `alreadyProcessed`（重复调用同样回 HTTP 200），
* 所以「今天已领」必须是 `done` 而不是 `claimed` —— 后者会让用户
* 以为每天都真的加了额度。
*/
function checkinOutcome(raw) {
	if (raw?.ok === false) return {
		outcome: "failed",
		message: raw.message || "每日额度刷新失败"
	};
	if (raw?.alreadyProcessed === true) {
		const quota = num(raw?.dailyQuota, void 0);
		const balance = num(raw?.dailyBalance, void 0);
		return {
			outcome: "done",
			message: quota === void 0 ? "今日额度已刷新" : `今日额度已刷新（${balance ?? 0}/${quota} 积分）`
		};
	}
	const quota = num(raw?.dailyQuota, void 0);
	const consumed = num(raw?.dailyConsumed, void 0);
	const balance = num(raw?.dailyBalance, void 0);
	const credit = quota !== void 0 && consumed !== void 0 ? Math.max(0, quota - consumed) : balance ?? quota ?? 0;
	return {
		outcome: "claimed",
		credit,
		message: `每日赠送额度已刷新（+${credit} 积分）`
	};
}
/** 任务 key → 分值。**上游可能调**，所以按「未知 key 忽略」处理，不硬断言总数。 */
function onboardingPoints() {
	return {
		first_message: 500,
		pick_skill: 1e3,
		generate_ppt: 1500,
		set_schedule: 1e3,
		install_skill: 1500,
		configure_remote: 1e3,
		create_soul: 1500,
		share_soul: 2e3
	};
}
function onboardingTitles() {
	return {
		first_message: "发送第一条消息",
		pick_skill: "选择一个技能",
		generate_ppt: "生成第一份 PPT",
		set_schedule: "设置定时任务",
		install_skill: "安装一个技能",
		configure_remote: "配置远程控制",
		create_soul: "创建第一个搭子",
		share_soul: "分享搭子给朋友"
	};
}
/** 把上游 `tasks` 归一成只有已知 key 的布尔表（未知 key 丢掉，缺的补 false）。 */
function normalizeTasks(raw) {
	const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
	const out = {};
	for (const key of Object.keys(onboardingPoints())) out[key] = src[key] === true;
	return out;
}
/** 已领取的分值合计。 */
function earnedPoints(tasks) {
	const points = onboardingPoints();
	let sum = 0;
	for (const [key, value] of Object.entries(points)) if (tasks?.[key] === true) sum += value;
	return sum;
}
/**
* 未领取的任务，按分值从高到低（先领大的）。
*
* ⚠ 只列**未完成**的：已完成的再 POST 是幂等的，但没必要发请求。
* ⚠ 不要在 usage 的热路径上调这个 —— 它是另一个端点，而 usage 会频繁刷新。
*   只在 checkin（每天一次）和显式领取时读。
*/
function pendingTasks(tasks) {
	const points = onboardingPoints();
	const titles = onboardingTitles();
	return Object.entries(points).filter(([key]) => tasks?.[key] !== true).map(([key, value]) => ({
		key,
		points: value,
		title: titles[key]
	})).sort((a, b) => b.points - a.points);
}
/**
* 新手任务作为一个 `aside` 窗口：只说「还能领多少」，不参与路由。
*
* 为什么不参与路由：这笔额度是一次性的，领完即止；把它算进占比会让
* 一个「任务没做完」的账号看起来还有大量额度，从而被优先派活。
*/
function onboardingWindow(tasks, total) {
	const points = onboardingPoints();
	const earned = earnedPoints(tasks);
	const cap = Number.isFinite(total) && total > 0 ? total : Object.values(points).reduce((a, b) => a + b, 0);
	const left = Math.max(0, cap - earned);
	if (left <= 0) return null;
	return {
		name: "新手任务",
		used: 0,
		aside: true,
		display: `可领 ${left} 积分（${pendingTasks(tasks).length} 项待完成）`,
		unit: "积分"
	};
}
/** 邀请码的形态校验：上游实测是 6 位大写字母数字（`E4DPT6` / `FDW3CU`）。 */
function normalizeInviteCode(raw) {
	const code = String(raw ?? "").trim().toUpperCase();
	if (!code) return "";
	if (!/^[A-Z0-9]{4,16}$/.test(code)) return "";
	return code;
}
/** 双方各得的积分（客户端常量 `nb = 5e3`）。 */
/**
* 从已有账号的邀请码里挑一个给新账号用。
*
* 规则：
*   - 只用 `status === "active"` 且**还有余量**（`usedCount < maxUses`）的码
*   - `maxUses <= 0` 视为不限（上游没给上限）
*   - 优先**用得最少**的（把额度摊开，而不是把一个码用满）
*   - 排除新账号自己的码（不能自己邀请自己）
*/
function pickInviteCode(candidates, selfCode) {
	const usable = (Array.isArray(candidates) ? candidates : []).filter((x) => x && typeof x.code === "string" && x.code && x.code !== selfCode && (x.status === "" || x.status === "active") && (x.maxUses <= 0 || x.usedCount < x.maxUses));
	if (!usable.length) return void 0;
	return usable.sort((a, b) => a.usedCount - b.usedCount || a.code.localeCompare(b.code))[0];
}

//#endregion
//#region src/crypto.mjs
const secrets = {
	accessKeyId: SIGN_ACCESS_KEY_ID,
	accessKeySecret: SIGN_ACCESS_KEY_SECRET,
	md5Base64: (text) => createHash("md5").update(text, "utf8").digest("base64"),
	hmacSha1Base64: (key, text) => createHmac("sha1", key).update(text, "utf8").digest("base64"),
	utcnow: () => (/* @__PURE__ */ new Date()).toUTCString(),
	uuid: () => randomUUID()
};
/** 客户端用 uuid 去掉横线作为 traceid。 */
function traceId() {
	return randomUUID().replace(/-/g, "");
}

//#endregion
//#region src/api.mjs
const { businessCode: businessCode$2, dailyConsumedByCycle, ensureSuccess, isAuthErrorCode: isAuthErrorCode$2, looksLikeInsufficientPoints, normalizeCode, normalizePhone, parseModels: parseModels$1, signedHeaders } = _pure;
function integrationHeaders(session) {
	return {
		token: session,
		Authorization: `Bearer ${session}`,
		"user-agent": CLIENT_UA
	};
}
/**
* 一次业务请求。
*
* ⚠ 上游有部分错误是 **HTTP 200 + 信封 `{code:"100002"}`**，
*   所以「状态码 ok」不等于「成功」—— 一律交给 ensureSuccess 判业务码。
*/
async function tokenRequest(method, pathAndQuery, session, body, what, fetcher = fetch, options = {}) {
	try {
		return await tokenOnce(method, pathAndQuery, session, body, what, fetcher);
	} catch (error) {
		if (error?.signIn !== "expired" || options.authRetry === false) throw error;
		await sleep$1(AUTH_RETRY_DELAY_MS);
		return await tokenOnce(method, pathAndQuery, session, body, what, fetcher);
	}
}
/** 单次请求（tokenRequest 的实体，失败不重试）。 */
async function tokenOnce(method, pathAndQuery, session, body, what, fetcher = fetch) {
	const headers = {
		...integrationHeaders(assertSession(session)),
		Accept: "application/json"
	};
	let payload;
	if (body !== void 0) headers["Content-Type"] = "application/json";
	if (body !== void 0) payload = JSON.stringify(body);
	let res;
	try {
		res = await fetcher(`${INTEGRATION_BASE}${pathAndQuery}`, {
			method,
			headers,
			...payload === void 0 ? {} : { body: payload },
			signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
		});
	} catch (error) {
		throw networkError(what, error);
	}
	const json = await readJson(res);
	if (!res.ok) {
		const message = json === null ? "" : businessMessage(json);
		if (json !== null && isAuthErrorCode$2(businessCode$2(json))) throw signInExpired(message || `${what}：登录已失效`);
		throw httpError(res.status, `${what}返回 HTTP ${res.status}${message ? `：${message}` : ""}`);
	}
	if (json === null) throw httpError(502, `${what}失败：响应不是 JSON`);
	ensureSuccess(json, what);
	return unwrap(json);
}
/** 信封形状在两版接口里出现过两种：`data` 与 `data.data`。都认。 */
function unwrap(json) {
	return json?.data?.data ?? json?.data ?? {};
}
function businessMessage(json) {
	const t = json?.desc ?? json?.message ?? json?.msg;
	return typeof t === "string" ? t.trim() : "";
}
function assertSession(session) {
	const s = typeof session === "string" ? session.trim() : "";
	if (!s) throw signInExpired("Loomy 账号缺少 session，请重新登录");
	return s;
}
function signInExpired(message) {
	return Object.assign(new Error(message), {
		signIn: "expired",
		status: 401
	});
}
function httpError(status, message, code) {
	const error = Object.assign(new Error(message), { status });
	if (code) error.code = code;
	return error;
}
/**
* 请求**没拿到响应**时的状态码（ERROR-CODES.md §2 的判据）。
*
* ⚠ 这两种都不许落 502：502 表示「上游给了明确的错误体（业务错误）」，宿主读到它
*   就既不退避也不换号，直接把这个错误摔给用户 —— 而连接层失败是「上游那边的事，
*   重试有意义」。判据（R8）：超时一律 503/504。
*
*   超时（AbortSignal.timeout / 20 秒没响应）→ 504 `upstream_timeout`：宿主退避或换号；
*   其它（断连 / 拒连 / DNS）        → 503 `upstream_unavailable`：暂时不可用，同样可重试。
*/
function networkError(what, error) {
	const detail = String(error?.message ?? error);
	return error?.name === "TimeoutError" || error?.name === "AbortError" || error?.code === "ABORT_ERR" ? httpError(504, `${what}超时：${REQUEST_TIMEOUT_MS / 1e3} 秒内没有响应（${detail}）`, ERROR_CODES.upstreamTimeout) : httpError(503, `${what}连不上上游（${detail}）`, ERROR_CODES.upstreamUnavailable);
}
const AUTH_RETRY_DELAY_MS = 400;
const sleep$1 = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function readJson(res) {
	try {
		return await res.json();
	} catch {
		return null;
	}
}
/**
* 只读余额（**首选端点**）。
*
* `/api/v1/points/balance` 实测只回三个数字，载荷最小 —— 市场现有三家都在用
* 带 `list` 的 `/points/records`，白拉一页流水。
*
* 注意它**不回 dailyQuota**（实测），所以占比还得靠凭据里的 quota 或流水推导。
*/
async function fetchBalances(session, fetcher = fetch) {
	const data = await tokenRequest("GET", "/api/v1/points/balance", session, void 0, "积分查询", fetcher);
	const permanent = readNum(data.balance);
	if (permanent === void 0) return null;
	const daily = readNum(data.dailyBalance) ?? 0;
	return {
		permanent,
		daily,
		total: readNum(data.availableBalance) ?? permanent + daily
	};
}
/**
* 从流水推今天的 daily 消耗（降级路径，只在凭据里没有当天 quota 时用）。
*
* 翻页而非取一页：耗尽的号可能一天就烧掉几十上百条，只看第一页会把
* 消耗**算少**，于是把已空的号误报成「还剩很多」—— 那是往反方向错。
* 上限 LEDGER_MAX_PAGES 页；翻不满就如实标 partial 并放弃推导（宁缺毋谎）。
*/
async function fetchDailyLedger(session, cycleDate, fetcher = fetch) {
	const dateOf = (r) => typeof r?.dailyCycleDate === "string" ? r.dailyCycleDate.trim() : "";
	const isDailyDebit = (r) => r?.direction === "debit" && r?.consumeSource === "daily";
	let rows = [];
	let total = 0;
	let complete = false;
	for (let page = 1; page <= 6; page++) {
		const data = await tokenRequest("GET", `/api/v1/points/records?pageNo=${page}&pageSize=${50}&recordType=all`, session, void 0, "积分流水查询", fetcher);
		const list = Array.isArray(data?.list) ? data.list : [];
		rows = rows.concat(list);
		total = readNum(data?.total) ?? rows.length;
		if (rows.length >= total || list.length === 0) {
			complete = true;
			break;
		}
		const sawToday = rows.some((r) => isDailyDebit(r) && dateOf(r) === cycleDate);
		const sawOlder = list.some((r) => isDailyDebit(r) && dateOf(r) !== "" && dateOf(r) < cycleDate);
		if (sawToday && sawOlder) {
			complete = true;
			break;
		}
	}
	if (!complete) return {
		partial: true,
		consumed: 0,
		latestCycle: void 0
	};
	const consumed = dailyConsumedByCycle(rows, cycleDate);
	const cycles = /* @__PURE__ */ new Set();
	for (const r of rows) if (r?.consumeSource === "daily" && typeof r.dailyCycleDate === "string" && r.dailyCycleDate.trim()) cycles.add(r.dailyCycleDate.trim());
	const latestCycle = cycles.size ? [...cycles].sort().at(-1) : void 0;
	return {
		partial: false,
		consumed,
		latestCycle,
		today: latestCycle === cycleDate
	};
}
/**
* 触发每日额度刷新。
*
* ⚠ `dailyQuota` / `dailyConsumed` / `dailyCycleDate` **只有这个响应里有**，
*   而它是写端点 —— 所以「打开面板」绝不能调它（会悄悄签到），
*   只有 magpie 的 checkin 钩子与登录成功后的那一次可以。
* ⚠ 幂等判据是 `alreadyProcessed`，重复调用同样回 HTTP 200。
*/
async function claimDailyQuota(session, options = {}) {
	const { fetcher = fetch, inviteCode, deviceId } = options;
	const body = {};
	if (inviteCode) body.inviteCode = String(inviteCode).trim();
	if (body.inviteCode && deviceId) body.deviceId = String(deviceId);
	try {
		const data = await tokenRequest("POST", "/api/v1/points/first-login", session, body, "每日签到", fetcher);
		return {
			ok: true,
			alreadyProcessed: data?.alreadyProcessed === true,
			dailyQuota: readNum(data?.dailyQuota),
			dailyBalance: readNum(data?.dailyBalance),
			dailyConsumed: readNum(data?.dailyConsumed),
			dailyCycleDate: typeof data?.dailyCycleDate === "string" ? data.dailyCycleDate.trim() : void 0
		};
	} catch (error) {
		return {
			ok: false,
			message: String(error?.message ?? error).slice(0, 300)
		};
	}
}
async function fetchModels(session, fetcher = fetch) {
	const json = await rawGet(`${INTEGRATION_BASE}/api/v1/models`, integrationHeaders(assertSession(session)), fetcher);
	if (json === null || !json.ok) throw httpError(502, `模型目录查询失败${json?.message ? `：${json.message}` : ""}`);
	const models = parseModels$1(json.body);
	if (!models.length) throw httpError(502, "Loomy 模型目录为空或格式不认识");
	return models;
}
function readNum(value) {
	const n = typeof value === "string" ? Number(value.trim()) : Number(value);
	return Number.isFinite(n) ? n : void 0;
}
function clientBase() {
	return {
		appid: APP_ID,
		modelid: "Web",
		version: CLIENT_VERSION,
		devid: "web",
		ua: CLIENT_UA,
		traceid: traceId()
	};
}
async function signedPost(path, param, what, fetcher = fetch) {
	const body = JSON.stringify({
		base: clientBase(),
		param
	});
	const headers = {
		...signedHeaders("POST", path, body, secrets),
		"Content-Type": "application/json",
		"user-agent": CLIENT_UA
	};
	let res;
	try {
		res = await fetcher(`${XFYUN_ACCOUNT_BASE}${path}`, {
			method: "POST",
			headers,
			body,
			signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
		});
	} catch (error) {
		throw networkError(what, error);
	}
	const json = await readJson(res);
	if (!res.ok) throw httpError(res.status, `${what}返回 HTTP ${res.status}`);
	ensureSuccess(json ?? {}, what);
	return json ?? {};
}
/** 发送短信验证码。回 msgid 供 checkCode 用。 */
async function sendSmsCode(phone, fetcher = fetch) {
	const msgid = pickMsgid(await signedPost("/login/phone/sendMsgCode", {
		ccode: "86",
		phone: normalizePhone(phone),
		expire: 300
	}, "发送验证码", fetcher));
	if (!msgid) throw httpError(502, "验证码已发出但上游没有返回 msgid");
	return msgid;
}
/** 验证码换 session。Loomy **没有续期接口**，这个 session 就是 14 天的全部。 */
async function loginBySmsCode(phone, code, msgid, fetcher = fetch) {
	const data = (await signedPost("/login/phone/checkCode", {
		ccode: "86",
		phone: normalizePhone(phone),
		mcode: normalizeCode(code),
		msgid,
		expire: 1209600
	}, "登录", fetcher))?.data ?? {};
	const session = typeof data.session === "string" ? data.session.trim() : "";
	const userid = typeof data.userid === "string" ? data.userid.trim() : "";
	if (!session) throw httpError(502, "登录成功但上游没有返回 session");
	return {
		session,
		userid
	};
}
function pickMsgid(payload) {
	for (const v of [
		payload?.data?.msgid,
		payload?.data?.msgId,
		payload?.data?.data?.msgid,
		payload?.data?.data?.msgId
	]) if (typeof v === "string" && v.trim()) return v.trim();
	return "";
}
async function rawGet(url, headers, fetcher) {
	try {
		const res = await fetcher(url, {
			method: "GET",
			headers,
			signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
		});
		const body = await res.json().catch(() => null);
		return {
			ok: res.ok,
			status: res.status,
			body
		};
	} catch {
		return null;
	}
}
/**
* 读新手任务状态（**只读**）。
*
* `GET /api/v1/onboarding/tasks` 实测回 `{tasks:{key:bool}, earned, total}`。
* ⚠ 不要在 usage 的热路径上调它（另一个端点 + 会频繁刷新）。
*/
async function fetchOnboarding(session, fetcher = fetch) {
	const data = await tokenRequest("GET", "/api/v1/onboarding/tasks", session, void 0, "新手任务查询", fetcher);
	return {
		tasks: _pure.normalizeTasks(data?.tasks),
		earned: readNum(data?.earned) ?? _pure.earnedPoints(_pure.normalizeTasks(data?.tasks)),
		total: readNum(data?.total)
	};
}
/**
* 领取一个任务（**幂等写**）。
*
* 判据是响应体的 `alreadyCompleted`（重复领取同样回 200）。
* 返回 `{ ok, alreadyCompleted, balance }`，不抛错 —— 批量领取不该因一项失败中断。
*/
async function completeTask(session, key, fetcher = fetch) {
	try {
		const data = await tokenRequest("POST", "/api/v1/onboarding/tasks/complete", session, { key }, "新手任务领取", fetcher);
		return {
			ok: true,
			alreadyCompleted: data?.alreadyCompleted === true,
			balance: readNum(data?.balance)
		};
	} catch (error) {
		return {
			ok: false,
			message: String(error?.message ?? error).slice(0, 200)
		};
	}
}
/**
* 一次性领完所有未完成的任务。
*
* ⚠ 按**分值从高到低**领：万一中途失败，领到的是大的那几项。
* ⚠ 每项之间不并发：上游对同一账号的并发不友好（对话通道实测会 403），
*   串行虽然慢一点，但不会把号打成风控。
*/
async function claimAllTasks(session, tasks, fetcher = fetch) {
	const pending = _pure.pendingTasks(tasks ?? {});
	const claimed = [];
	const failed = [];
	for (const item of pending) {
		const r = await completeTask(session, item.key, fetcher);
		if (r.ok) claimed.push({
			...item,
			alreadyCompleted: r.alreadyCompleted
		});
		else failed.push({
			...item,
			message: r.message
		});
	}
	return {
		claimed,
		failed
	};
}
/** 查自己的邀请码（只读）。多个码时优先 `status === "active"`。 */
async function fetchInviteCodes(session, fetcher = fetch) {
	const data = await tokenRequest("GET", "/api/v1/invitation-codes", session, void 0, "邀请码查询", fetcher);
	return (Array.isArray(data?.list) ? data.list : []).map((x) => ({
		code: typeof x?.inviteCode === "string" ? x.inviteCode.trim() : "",
		usedCount: readNum(x?.usedCount) ?? 0,
		maxUses: readNum(x?.maxUses) ?? 0,
		status: typeof x?.status === "string" ? x.status.trim() : ""
	})).filter((x) => x.code);
}
/** 本账号是否已经用过邀请码（只读）。**用过就不能再用**（客户端文案：兑换一次）。 */
async function fetchActivation(session, fetcher = fetch) {
	return { activated: (await tokenRequest("GET", "/api/v1/points/activation", session, void 0, "邀请状态查询", fetcher))?.activated === true };
}
/**
* 绑定别人的邀请码（**一次性写**）。
*
* 返回 `{ ok, activated, alreadyActivated, message }`，不抛错 ——
* 失败不该让调用方（登录流程）整个挂掉。
*/
async function bindInviteCode(session, inviteCode, deviceId, fetcher = fetch) {
	const code = String(inviteCode ?? "").trim();
	if (!code) return {
		ok: false,
		message: "缺少邀请码"
	};
	const body = { inviteCode: code };
	if (deviceId) body.deviceId = String(deviceId);
	try {
		const data = await tokenRequest("POST", "/api/v1/points/activation", session, body, "邀请码绑定", fetcher);
		return {
			ok: true,
			activated: data?.activated === true,
			alreadyActivated: data?.alreadyActivated === true
		};
	} catch (error) {
		return {
			ok: false,
			message: String(error?.message ?? error).slice(0, 200)
		};
	}
}

//#endregion
//#region src/signin.mjs
const SUSPECT_TTL_MS = 18e5;
const CONFIRM_GAP_MS = 15e3;
/** session -> { firstAt, count } */
const suspects = /* @__PURE__ */ new Map();
/**
* 记一次认证失败，返回这一跳的判定。
*
* @returns {"suspected"|"expired"} suspected = 疑似（调用方应回 kept）
*/
function noteAuthFailure(session, now = Date.now()) {
	const key = typeof session === "string" ? session : "";
	if (!key) return "expired";
	const prev = suspects.get(key);
	if (!prev || now - prev.firstAt > SUSPECT_TTL_MS) {
		suspects.set(key, {
			firstAt: now,
			count: 1
		});
		return "suspected";
	}
	prev.count += 1;
	if (now - prev.firstAt >= CONFIRM_GAP_MS) {
		suspects.delete(key);
		return "expired";
	}
	return "suspected";
}
/** 任一次成功都说明登录态活着：清掉疑似状态。 */
function noteSignedIn(session) {
	const key = typeof session === "string" ? session : "";
	if (key) suspects.delete(key);
}

//#endregion
//#region src/usage.mjs
const { beijingCycleDate, beijingMidnightOf } = _pure;
/** 上游有把数字序列化成字符串的形态；非数字一律按 0（宁可少给，不编）。 */
const points = (value) => {
	const n = Number(value);
	return Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0;
};
const cache = /* @__PURE__ */ new Map();
/**
* 读一个账号的额度，返回 magpie 的 usage 结果。
*
* @param credential credentialOf() 的结果
* @param now epoch 毫秒（注入以便测试）
*/
async function readUsage(credential, { now = Date.now(), fetcher = fetch } = {}) {
	const key = credential.session;
	const hit = cache.get(key);
	if (hit && now - hit.at < (hit.value?.error ? 5e3 : 6e4)) return hit.value;
	let value;
	try {
		value = await compute(credential, now, fetcher);
	} catch (error) {
		const message = String(error?.message ?? error).slice(0, 300);
		let signIn;
		let suspected;
		if (error?.signIn === "expired") {
			const verdict = noteAuthFailure(credential.session, now);
			signIn = verdict === "expired" ? "expired" : "kept";
			if (verdict !== "expired") suspected = {
				status: error?.status ?? null,
				at: now,
				message
			};
		}
		value = {
			error: message,
			windows: [],
			...signIn ? { signIn } : {},
			...suspected ? { _suspectedAuth: suspected } : {}
		};
	}
	cache.set(key, {
		at: now,
		value
	});
	return value;
}
async function compute(credential, now, fetcher) {
	const pools = await fetchBalances(credential.session, fetcher);
	noteSignedIn(credential.session);
	if (!pools) return {
		error: "积分读数异常（上游没有返回 balance）",
		windows: [],
		signIn: "kept"
	};
	const cycleDate = beijingCycleDate(now);
	const remembered = {
		value: credential.dailyQuota,
		cycleDate: credential.dailyCycleDate
	};
	const covered = _pure.quotaCoversCycle(credential.dailyCycleDate, now);
	let derived;
	if (!covered || !(credential.dailyQuota > 0)) try {
		const ledger = await fetchDailyLedger(credential.session, cycleDate, fetcher);
		if (!ledger.partial && (ledger.today || pools.daily > 0)) {
			const value = pools.daily + ledger.consumed;
			if (value > 0) derived = {
				value,
				cycleDate,
				consumed: ledger.consumed,
				source: "derived"
			};
		}
	} catch {
		derived = void 0;
	}
	const quota = _pure.mergeQuotaReadings(remembered, derived, now);
	const permanent = points(pools.permanent);
	const daily = points(pools.daily);
	const total = points(pools.total ?? permanent + daily);
	return {
		...credential.accountId || credential.phone ? { user: credential.accountId || credential.phone } : {},
		balance: total,
		unit: "积分",
		credits: [{
			name: "永久积分",
			remain: permanent,
			unit: "积分"
		}, {
			name: "每日赠送积分",
			remain: daily,
			unit: "积分",
			expireAt: beijingMidnightOf(now) + 864e5
		}],
		signIn: "kept",
		_quota: quota,
		_windows: _pure.windowsOf(pools, quota, now)
	};
}
/**
* usage 结果 → 是否值得把 quota 写回凭据。
*
* 只在**推导出当天上限**且凭据里还没有/已过期时写 —— 这样下一次 usage
* 走 a 路径、0 额外请求。（签到路径拿到的实测值优先，会覆盖它。）
*/
function quotaToRemember(value, credential, now = Date.now()) {
	const quota = value?._quota;
	if (!quota?.known || !(quota.value > 0)) return void 0;
	if (!quota.cycleDate) return void 0;
	if (!_pure.quotaCoversCycle(quota.cycleDate, now)) return void 0;
	return credential.dailyQuota === quota.value && credential.dailyCycleDate === quota.cycleDate ? void 0 : {
		dailyQuota: quota.value,
		dailyCycleDate: quota.cycleDate
	};
}
/** 去掉内部字段，交给 magpie 的对象必须是纯净的 usage 形状。 */
function publicUsage(value) {
	if (!value) return {
		error: "查询失败",
		windows: []
	};
	const { _quota, _windows, _suspectedAuth, ...rest } = value;
	return rest;
}
/**
* 热路径闸：这个账号现在还能发请求吗？
*
* 只在**缓存里已有读数**且两池皆空时才拦（`USAGE_LEAD_POINTS` 的提前量见常量注释）。
* 缓存为空时**放行** —— 宁可让上游回一次「积分余额不足」，也不要因为
* 本地没读到数就把一个好好的号挡住。
*/
function exhausted(value) {
	if (!value || value.error) return false;
	if (!(Array.isArray(value._windows) ? value._windows : Array.isArray(value.windows) ? value.windows : []).length) return false;
	const total = Number(String(value.balance ?? "").replace(/[^\d.-]/g, ""));
	return Number.isFinite(total) && total <= 1;
}

//#endregion
//#region src/desktop.mjs
const DESKTOP_SESSION_KEY = "loomy-auth-session";
function desktopStorageDirs() {
	const home = os.homedir();
	const dirs = [];
	if (process.platform === "win32") {
		const appData = process.env.APPDATA || path.join(home, "AppData", "Roaming");
		dirs.push(path.join(appData, "Loomy", "Local Storage", "leveldb"));
	} else if (process.platform === "darwin") dirs.push(path.join(home, "Library", "Application Support", "Loomy", "Local Storage", "leveldb"));
	else {
		const cfg = process.env.XDG_CONFIG_HOME || path.join(home, ".config");
		dirs.push(path.join(cfg, "Loomy", "Local Storage", "leveldb"));
	}
	return dirs;
}
/** 读本机 Loomy 桌面端登录态；没有返回 null。 */
function readDesktopSession() {
	for (const dir of desktopStorageDirs()) {
		const value = readSessionFrom(dir);
		if (value) return value;
	}
	return null;
}
function readSessionFrom(dir) {
	let entries;
	try {
		entries = readdirSync(dir, { withFileTypes: true });
	} catch {
		return null;
	}
	const logs = entries.filter((e) => e.isFile() && e.name.endsWith(".log")).map((e) => e.name).sort().reverse();
	for (const name of logs) {
		let bytes;
		try {
			bytes = readFileSync(path.join(dir, name));
		} catch {
			continue;
		}
		const key = new TextEncoder().encode(DESKTOP_SESSION_KEY);
		let at = bytes.lastIndexOf(key);
		while (at >= 0) {
			const value = jsonAfter(bytes, at + key.length);
			if (value && typeof value.session === "string" && value.session.trim()) return value;
			at = bytes.lastIndexOf(key, at - 1);
		}
	}
	return null;
}
/**
* 从字节串里取 key 之后那个完整的 JSON 对象（括号配对，跳过字符串里的括号）。
* 容错：截断的写入解析失败就返回 null，由调用方继续往前找。
*/
function jsonAfter(bytes, from) {
	const open = bytes.indexOf(123, from);
	if (open < 0) return null;
	let depth = 0;
	for (let i = open; i < bytes.length; i++) {
		const byte = bytes[i];
		if (byte === 34) {
			i++;
			while (i < bytes.length && bytes[i] !== 34) {
				if (bytes[i] === 92) i++;
				i++;
			}
			continue;
		}
		if (byte === 123) depth++;
		else if (byte === 125 && --depth === 0) try {
			return JSON.parse(bytes.subarray(open, i + 1).toString("utf8"));
		} catch {
			return null;
		}
	}
	return null;
}

//#endregion
//#region src/tracing.mjs
/** W3C Trace Context：版本固定 `00`，flags `01` = sampled。 */
function newTraceparent() {
	return `00-${crypto.randomBytes(16).toString("hex")}-${crypto.randomBytes(8).toString("hex")}-01`;
}
/**
* 由 magpie 的会话 id 推出稳定的 `chat-<uuid>`。
*
* 官方客户端这里用的是它自己的对话 id；magpie 没有同名字段，但 `chat.headers`
* 钩子会把 magpie 的 `sessionID` 放进 `x-loomy-session`（见 index.mjs ⑧）。
* 用它的 sha256 拼成 UUID 形态：**同一会话永远同一个 ChatId**，重启后也稳定。
*/
function chatIdFor(sessionId) {
	const seed = String(sessionId ?? "").trim();
	if (!seed) return `chat-${crypto.randomUUID()}`;
	const hex = crypto.createHash("sha256").update(seed).digest("hex");
	return `chat-${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}
function newMsgId() {
	return `msg-${crypto.randomUUID()}`;
}
/**
* 一次聊天请求要补的追踪头。**不含鉴权头**（那两条由调用方按凭据设置）。
*
* @param {{ sessionId?: string, msgId?: string, purpose?: string, invokeOrigin?: string }} [input]
* @returns {Record<string,string>}
*/
function chatTracingHeaders(input = {}) {
	const msgId = String(input.msgId ?? "").trim() || newMsgId();
	const purpose = String(input.purpose ?? "").trim() || "chat.message";
	const invokeOrigin = String(input.invokeOrigin ?? "").trim() || "user";
	return {
		traceparent: newTraceparent(),
		ChatId: chatIdFor(input.sessionId),
		MsgId: msgId,
		TurnId: msgId,
		"X-Loomy-Request-Purpose": purpose,
		InvokeOrigin: invokeOrigin,
		"loomy-version": LOOMY_CHAT_VERSION
	};
}

//#endregion
//#region src/stream.mjs
const { businessCode: businessCode$1, isAuthErrorCode: isAuthErrorCode$1 } = _pure;
const SSE_HEADERS = {
	"content-type": "text/event-stream; charset=utf-8",
	"cache-control": "no-cache"
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
/** body 里的 stream 字段是否为 true（不是 JSON 就返回 null） */
function jsonStreamOf(bodyText) {
	if (!bodyText) return null;
	try {
		return JSON.parse(bodyText)?.stream === true;
	} catch {
		return null;
	}
}
/** 把 stream:true 改成 stream:false（stream_options 只对流式有意义，一并去掉） */
function withoutStream(bodyText) {
	try {
		const { stream_options: _ignored, ...rest } = JSON.parse(bodyText) ?? {};
		return JSON.stringify({
			...rest,
			stream: false
		});
	} catch {
		return bodyText;
	}
}
function sseData(payload) {
	return "data: " + JSON.stringify(payload) + "\n\n";
}
function* slices(text, size = 120) {
	const value = typeof text === "string" ? text : "";
	for (let index = 0; index < value.length; index += size) yield value.slice(index, index + size);
}
function contentTextOf(content) {
	if (typeof content === "string") return content;
	if (!Array.isArray(content)) return "";
	return content.map((block) => typeof block?.text === "string" ? block.text : "").join("");
}
function excerpt(text) {
	const value = String(text ?? "").replace(/\s+/g, " ").trim();
	return value.length > 300 ? value.slice(0, 300) + "…" : value;
}
/** chat.completion → OpenAI 流式帧序列（含末尾的 [DONE]） */
function* sseFramesOf(payload, fallbackModel) {
	const base = {
		id: payload?.id ?? "chatcmpl-" + Date.now().toString(36),
		object: "chat.completion.chunk",
		created: payload?.created ?? Math.floor(Date.now() / 1e3),
		model: payload?.model ?? fallbackModel
	};
	const chunk = (delta, finish = null) => sseData({
		...base,
		choices: [{
			index: 0,
			delta,
			finish_reason: finish
		}]
	});
	yield chunk({ role: "assistant" });
	const message = payload?.choices?.[0]?.message ?? {};
	const reasoning = typeof message.reasoning_content === "string" ? message.reasoning_content : "";
	for (const piece of slices(reasoning)) yield chunk({ reasoning_content: piece });
	for (const piece of slices(contentTextOf(message.content))) yield chunk({ content: piece });
	if (Array.isArray(message.tool_calls)) for (let index = 0; index < message.tool_calls.length; index += 1) {
		const call = message.tool_calls[index];
		yield chunk({ tool_calls: [{
			index,
			id: call?.id ?? "call_" + index,
			type: "function",
			function: {
				name: call?.function?.name ?? "",
				arguments: call?.function?.arguments ?? ""
			}
		}] });
	}
	yield chunk({}, payload?.choices?.[0]?.finish_reason ?? "stop");
	if (payload?.usage) yield sseData({
		...base,
		choices: [],
		usage: payload.usage
	});
	yield "data: [DONE]\n\n";
}
function streamOf(frames, headers) {
	const encoder = new TextEncoder();
	const body = new ReadableStream({ start(controller) {
		for (const frame of frames) controller.enqueue(encoder.encode(frame));
		controller.close();
	} });
	return new Response(body, {
		status: 200,
		headers
	});
}
function errorPayload(payload) {
	return { error: {
		message: payload?.desc ?? payload?.message ?? "Loomy 登录已失效，请重新登录",
		type: "api_error"
	} };
}
/** 上游已回 JSON：合成一条 SSE 流交回去 */
async function synthesizeStream(response, { session, model }) {
	let payload = null;
	try {
		payload = await response.clone().json();
	} catch {
		return response;
	}
	const headers = new Headers(SSE_HEADERS);
	headers.set("x-loomy-stream", "synthesized");
	if (payload && isAuthErrorCode$1(businessCode$1(payload))) {
		if (noteAuthFailure(session) === "expired") {
			headers.set("X-Magpie-Sign-In", "expired");
			return streamOf(sseFramesOf(errorPayload(payload), model), headers);
		}
	} else if (payload) noteSignedIn(session);
	return streamOf(sseFramesOf(payload, model), headers);
}
/** 上游还没回响应头：先交出 SSE，边发心跳边等 */
function streamWhileWaiting(pending, { session, model }) {
	const encoder = new TextEncoder();
	const headers = new Headers(SSE_HEADERS);
	headers.set("x-loomy-stream", "waiting");
	const body = new ReadableStream({ async start(controller) {
		const ping = () => {
			try {
				controller.enqueue(encoder.encode(": keep-alive\n\n"));
			} catch {}
		};
		ping();
		const beat = setInterval(ping, STREAM_HEARTBEAT_MS);
		try {
			const response = await pending;
			if (!response.ok) {
				const text = await response.text().catch(() => "");
				if (response.status === 401 && noteAuthFailure(session) === "expired") headers.set("X-Magpie-Sign-In", "expired");
				controller.enqueue(encoder.encode(sseData({ error: {
					message: "Loomy 上游返回 " + response.status + "：" + excerpt(text),
					type: "api_error",
					status: response.status
				} })));
				return;
			}
			if (!(response.headers.get("content-type") ?? "").toLowerCase().includes("application/json")) {
				const reader = response.body.getReader();
				for (;;) {
					const { done, value } = await reader.read();
					if (done) break;
					controller.enqueue(value);
				}
				return;
			}
			const payload = await response.json().catch(() => null);
			if (!payload) {
				controller.enqueue(encoder.encode(sseData({ error: {
					message: "Loomy 上游返回了无法解析的 JSON",
					type: "api_error"
				} })));
				return;
			}
			if (isAuthErrorCode$1(businessCode$1(payload)) && noteAuthFailure(session) === "expired") headers.set("X-Magpie-Sign-In", "expired");
			else noteSignedIn(session);
			for (const frame of sseFramesOf(payload, model)) controller.enqueue(encoder.encode(frame));
		} catch (error) {
			controller.enqueue(encoder.encode(sseData({ error: {
				message: "Loomy 请求失败：" + (error?.message ?? error),
				type: "api_error"
			} })));
		} finally {
			clearInterval(beat);
			try {
				controller.close();
			} catch {}
		}
	} });
	return new Response(body, {
		status: 200,
		headers
	});
}

//#endregion
//#region src/chat.mjs
const { businessCode, isAuthErrorCode, prefersTagFormat, rewriteImagesToTags } = _pure;
async function chatFetch({ input, init, credential, session, usageValue }) {
	const request = input instanceof Request ? new Request(input, init) : null;
	const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : request?.url ?? "";
	let bodyText = "";
	const rawBody = request ? request.body : init?.body;
	if (rawBody != null) bodyText = typeof rawBody === "string" ? rawBody : await new Response(rawBody).text();
	if (usageValue && exhausted(usageValue)) return jsonResponse(429, { error: {
		message: "Loomy 积分已耗尽（今日额度与永久积分均为 0），请签到或更换账号",
		type: "rate_limit_error",
		code: ERROR_CODES.rateLimited,
		status: 429
	} });
	let model = "";
	try {
		model = JSON.parse(bodyText)?.model ?? "";
	} catch {}
	const streamRequested = jsonStreamOf(bodyText) === true;
	if (streamRequested) bodyText = withoutStream(bodyText);
	let alreadyTagged = false;
	if (model && prefersTagFormat(model) && bodyText) {
		const tagged = taggedBody(bodyText);
		if (tagged !== null) {
			bodyText = tagged;
			alreadyTagged = true;
		}
	}
	const method = init?.method ?? request?.method ?? "POST";
	const callerSignal = init?.signal ?? request?.signal ?? null;
	const signal = callerSignal ?? AbortSignal.timeout(3e5);
	const target = request ? request.url : url;
	const incoming = new Headers(request ? request.headers : init?.headers);
	const magpieSession = incoming.get("x-loomy-session") ?? "";
	for (const key of [
		"authorization",
		"x-api-key",
		"token",
		"content-length",
		"host",
		"user-agent",
		"x-loomy-session"
	]) incoming.delete(key);
	incoming.set("token", session);
	incoming.set("Authorization", `Bearer ${session}`);
	incoming.set("user-agent", CLIENT_UA);
	if (bodyText) incoming.set("Content-Type", "application/json");
	if (/\/chat\/completions\/?$/.test(target)) for (const [key, value] of Object.entries(chatTracingHeaders({ sessionId: magpieSession }))) incoming.set(key, value);
	const sendOnce = (body) => fetch(target, {
		...init ?? {},
		method,
		headers: incoming,
		body: body || void 0,
		signal
	});
	const sendWithRetry = async () => {
		try {
			return await sendOnce(bodyText);
		} catch (error) {
			if (callerSignal?.aborted) throw error;
			await sleep(400);
			return sendOnce(bodyText);
		}
	};
	let response;
	if (streamRequested) {
		const pending = sendWithRetry();
		pending.catch(() => {});
		const settled = await Promise.race([pending.then((value) => ({ response: value }), (error) => ({ error })), sleep(FIRST_RESPONSE_GRACE_MS).then(() => null)]);
		if (settled === null) return streamWhileWaiting(pending, {
			session,
			model
		});
		if (settled.error) {
			if (callerSignal?.aborted) throw settled.error;
			return jsonResponse(502, { error: {
				message: `Loomy 请求失败：${settled.error?.message ?? settled.error}`,
				type: "api_error"
			} });
		}
		response = settled.response;
	} else try {
		response = await sendWithRetry();
	} catch (error) {
		if (callerSignal?.aborted) throw error;
		return jsonResponse(502, { error: {
			message: `Loomy 请求失败：${error?.message ?? error}`,
			type: "api_error"
		} });
	}
	if (!alreadyTagged && await isImageFormatRefusal(response)) {
		const retryBody = taggedBody(bodyText);
		if (retryBody !== null) try {
			response = withImageRetryHeader(await sendOnce(retryBody));
		} catch (error) {
			if (callerSignal?.aborted) throw error;
		}
	}
	if (streamRequested && response.ok) {
		if ((response.headers.get("content-type") ?? "").toLowerCase().includes("application/json")) return synthesizeStream(response, {
			session,
			model
		});
	}
	if ((response.headers.get("content-type") ?? "").toLowerCase().includes("application/json")) {
		const payload = await response.clone().json().catch(() => null);
		if (payload !== null && isAuthErrorCode(businessCode(payload))) {
			if (noteAuthFailure(session) === "expired") {
				const headers = new Headers(response.headers);
				headers.set("X-Magpie-Sign-In", "expired");
				return new Response(response.body, {
					status: response.status,
					statusText: response.statusText,
					headers
				});
			}
		} else if (payload !== null && response.ok) noteSignedIn(session);
	}
	const tooLong = await rewriteTooLongRefusal(response, bodyText.length);
	if (tooLong) return tooLong;
	return response;
}
/**
* 上游是不是因为图片投递形态整条拒了 —— 只认 **400 + 上面那两句文案**。
*
* ⚠ 用 `clone()` 读：不重发时原 Response 必须原样交回去（照 `rewriteTooLongRefusal` 的做法）。
* ⚠ 先判状态码再读 body：只有 400 会读，2xx/SSE 连 clone 都不做。
*/
async function isImageFormatRefusal(response) {
	if (response?.status !== 400) return false;
	let payload;
	try {
		payload = await response.clone().json();
	} catch {
		return false;
	}
	const message = payload?.error?.message;
	if (typeof payload?.error?.type !== "string" || typeof message !== "string") return false;
	return IMAGE_FORMAT_REFUSAL_MESSAGE.test(message.trim());
}
/**
* 上游错误信封里的**完整**文案（不是出现在任意位置的花絮）。
*
* 用 `^…` 锚定 `error.message` 的开头：`iflytek-spark-loomy` / `alibaba-dashscope`
* 就是把这句话当 `message` 整句给出的（实测原文，见 docs/internals.md 的矩阵节）。
*/
const IMAGE_FORMAT_REFUSAL_MESSAGE = /^(请求有误，请重试|暂不支持该图片格式)/;
/**
* 把 body 改写成 `<image_base64>` 标记形态；
* 没有 data URI 图片块时返回 `null`（用来判「本次请求到底带没带图」）。
*/
function taggedBody(bodyText) {
	if (!bodyText) return null;
	try {
		const parsed = JSON.parse(bodyText);
		if (hasImageBase64Tag(parsed)) return null;
		const rewritten = rewriteImagesToTags(parsed);
		return rewritten === parsed ? null : JSON.stringify(rewritten);
	} catch {
		return null;
	}
}
/** body 里是否已经有 `<image_base64>` 标记（说明上游要的形态已经就位） */
function hasImageBase64Tag(body) {
	const messages = Array.isArray(body?.messages) ? body.messages : [];
	for (const message of messages) {
		const content = message?.content;
		if (typeof content === "string") {
			if (content.includes(IMAGE_BASE64_OPEN)) return true;
		} else if (Array.isArray(content)) {
			for (const block of content) if (block?.type === "text" && typeof block.text === "string" && block.text.includes(IMAGE_BASE64_OPEN)) return true;
		}
	}
	return false;
}
const IMAGE_BASE64_OPEN = "<image_base64>";
/** 重发后的响应打上排障头（只加头，body 仍是上游那条流，不解包） */
function withImageRetryHeader(response) {
	const headers = new Headers(response.headers);
	headers.set("x-loomy-image-retry", "1");
	return new Response(response.body, {
		status: response.status,
		statusText: response.statusText,
		headers
	});
}
/** 「内容太长」的几种中文说法 —— 上游只说了长度，没说「上下文」 */
const TOO_LONG_SAID = /内容太长(了)?|内容过长/;
/**
* 上游「其实是超限」时才说得出的通用文案（2026-11-08 实测）。
*
* `iflytek-spark-loomy` / `volces-ark` / `alibaba-dashscope` 把「上下文超上限」统一抛成
* 这两句。⚠ 它们**只在请求体很大时**才算长度问题：请求体很小时多半是图片形态问题
* （走上面的兜底重发）或瞬时错误（按 502 换号）—— 所以不在这里、也不重发，
* 一律留给 `rewriteTooLongRefusal` 按请求体大小分流。
*/
const GENERIC_OVERFLOW_SAID = /请求有误，请重试|暂不支持该图片格式/;
/** 换成 magpie `tooLongRe` 认得的中文写法（`上下文…超` 命中） */
const TOO_LONG_REWORDED = "上下文超出长度限制";
/**
* 请求体小于这个字符数，就不可能是「超过模型上限」。
*
* 判据（2026-10-30 实测）：Loomy 的 DeepSeek-V4.1-Flash 声明 1,048,576 token，
* 而 **838,400 token 的请求是成功的**；按 2~4 字符/token 折算约 200~330 万字符。
* 取 200 万字符作界，落在它下面的一律当「上游瞬时错误」而不是长度问题。
*/
const NOT_TOO_LONG_MAX_CHARS = 2e6;
/**
* 这句错误体里「上游到底说了哪一句」—— 认不出就返回 `null`。
*
* 两种形态都接受，但**都必须在 `error.message` 上**（或整份 body 本身就是一个裸 message）：
*   ① 上游错误信封 `{"error":{"message":"…"}}` → 只看 `error.message`，且要求锚定开头
*   ② 纯文本错误体（无 JSON）→ 整份文本即 message，同样要求锚定开头
*
* 这样「用户把报错贴进对话」带来的回声（出现在消息正文中间）不会被误认成上游的话。
*/
function messagePattern(text) {
	const tooLong = /^(内容太长(了)?|内容过长)/;
	let message = null;
	try {
		const candidate = JSON.parse(text)?.error?.message;
		if (typeof candidate !== "string") return null;
		message = candidate.trim();
	} catch {
		message = text.trim();
	}
	if (tooLong.test(message)) return TOO_LONG_SAID;
	if (IMAGE_FORMAT_REFUSAL_MESSAGE.test(message)) return GENERIC_OVERFLOW_SAID;
	return null;
}
/**
* 处理「内容太长了」的 400/413/422：
*   · 请求体不大 → 502（让 magpie 换号重试）
*   · 请求体确实大 → 改写成 `tooLongRe` 认得的中文写法，状态码不变
*
* ⚠ 只读 400/413/422 的响应体（错误响应很小），其它状态码连 clone 都不做。
* ⚠ 只换那一句文案；JSON 结构、其它字段、状态码保留。解析/读取失败一律原样返回。
*/
async function rewriteTooLongRefusal(response, requestChars = 0) {
	const status = response?.status;
	if (status !== 400 && status !== 413 && status !== 422) return null;
	let text;
	try {
		text = await response.clone().text();
	} catch {
		return null;
	}
	const said = messagePattern(text);
	if (said === null) return null;
	const momentary = requestChars > 0 && requestChars < NOT_TOO_LONG_MAX_CHARS;
	const rewritten = momentary ? text : text.replace(said, TOO_LONG_REWORDED);
	const outStatus = momentary ? 502 : status;
	const headers = new Headers(response.headers);
	headers.delete("content-length");
	headers.delete("content-encoding");
	headers.set("x-loomy-vendor-status", String(status));
	if (momentary) headers.set("x-loomy-classified", "momentary");
	return new Response(rewritten, {
		status: outStatus,
		statusText: response.statusText,
		headers
	});
}
function jsonResponse(status, payload) {
	return new Response(JSON.stringify(payload), {
		status,
		headers: { "Content-Type": "application/json" }
	});
}

//#endregion
//#region src/models.mjs
const { splitRateSuffix, isFreeModel, modelShape, parseModels } = _pure;
const API_URL$1 = `${INTEGRATION_BASE}/api/v1`;
/**
* 上游 DeepSeek 的**裸名（未固定 ID）**：不固定快照，同一个 id 随时可能被上游指到
* 其它 dated 快照。**未固定裸名可能落到旧快照，不作为选项** ——
* 静态表只收录 dated（见 `DEEPSEEK_DATED_ID`），`liveModels` 遍历实时目录时跳过它。
*/
const DEEPSEEK_ALIAS_ID = "DeepSeek-V4.1-Flash";
/**
* 要固定给用户的 DeepSeek 选项：上游的 dated id，快照写在名字里。
* 除 id/展示名外与裸名条目完全一致（1M 上下文 / 384,000 输出 / 视觉 / 工具 / x2.0）。
*/
const DEEPSEEK_DATED_ID = "deepseek-v4-flash-1017";
/** 实测快照：[id, 展示名, context, output, 有无视觉, 有无工具]，efforts 统一为上游那 5 档 */
const SNAPSHOT = [
	[
		"spark-x2.6",
		"Spark-X2.6 正式版",
		1048576,
		131072,
		false,
		true
	],
	[
		"spark-x",
		"Spark-X2.5（限时免费）",
		1048576,
		65536,
		false,
		true
	],
	[
		DEEPSEEK_DATED_ID,
		"DeepSeek V4.1 Flash 1017",
		1048576,
		384e3,
		true,
		true
	],
	[
		"MiniMax-M3",
		"MiniMax M3",
		1048576,
		512e3,
		true,
		true
	],
	[
		"Kimi-k2.6",
		"Kimi k2.6",
		262144,
		65536,
		true,
		true
	],
	[
		"qwen-3.8-max",
		"Qwen 3.8 Max",
		1e6,
		65536,
		false,
		true
	],
	[
		"GLM-5.3-Flash",
		"GLM 5.3 Flash",
		1048576,
		131072,
		true,
		true
	],
	[
		"qwen3.8-flash",
		"qwen 3.8 flash",
		1e6,
		131072,
		true,
		true
	],
	[
		"mimo-v2.5",
		"MiMo V2.5",
		1048576,
		131072,
		true,
		true
	]
];
const EFFORTS = [
	"none",
	"low",
	"medium",
	"high",
	"xhigh"
];
/**
* 实测倍率（取自上游展示名尾部；2026-10-26 首测，2026-11-20 复核）。
*
* ⚠ 这个表**只用于静态兜底**；活目录走 `parseModels`，倍率从上游直接解析。
*
* ⚠ **2026-11-20 起 Spark-X2.6 不再免费**：展示名从 `(限时免费)(x0.0)` 变成 `(x2.5)`，
*   而且它成了上游的默认模型。这里必须跟着改 —— 静态表若还标 `free: true`，
*   magpie 的 Free-first 路由会把它当成零成本优先派发，用户以为免费却在烧积分。
*   现在只有 `spark-x` 仍是 `x0.0`。
*/
const RATE_HINT = {
	"spark-x2.6": "(x2.5)",
	"spark-x": "(x0.0)",
	[DEEPSEEK_DATED_ID]: "(x2.0)",
	"MiniMax-M3": "(x4.0)",
	"Kimi-k2.6": "(x6.5)",
	"qwen-3.8-max": "(x12.0)",
	"GLM-5.3-Flash": "(x0.8)",
	"qwen3.8-flash": "(x0.8)",
	"mimo-v2.5": "(x3.3)"
};
/** 静态兜底表：未登录 / 目录拉取失败时用。**必须有内容**，否则卡片显示 "0 models"。 */
function staticModels() {
	const out = {};
	for (const [id, name, context, output, vision, toolCall] of SNAPSHOT) out[id] = modelShape({
		id,
		name,
		context,
		output,
		reasoning: true,
		toolCall,
		images: vision,
		video: false,
		efforts: EFFORTS,
		defaultEffort: "low",
		rate: splitRateSuffix(RATE_HINT[id] ?? "")[1],
		free: isFreeModel(name, splitRateSuffix(RATE_HINT[id] ?? "")[1])
	}, { api: {
		url: API_URL$1,
		npm: NPM
	} });
	out.auto = modelShape({
		id: "auto",
		name: "自动 · 均衡",
		context: void 0,
		output: void 0,
		reasoning: false,
		toolCall: false,
		images: false,
		video: false,
		efforts: []
	}, { api: {
		url: API_URL$1,
		npm: NPM
	} });
	return out;
}
/**
* 每账号拉一次真实目录；任何失败都**原样退回**传入的 provider.models
* （不要标 `magpie.fellBack`：局部成功时标了 magpie 会整份丢弃）。
*/
async function liveModels(session, fallback, fetcher = fetch) {
	const rows = await fetchModels(session, fetcher);
	if (!rows.length) return fallback;
	const out = {};
	for (const row of rows) {
		if (row.id === DEEPSEEK_ALIAS_ID) continue;
		const base = fallback[row.id];
		const rowWithDefault = !row.defaultEffort && base?.defaultEffort ? {
			...row,
			defaultEffort: base.defaultEffort
		} : row;
		out[row.id] = modelShape(rowWithDefault, {
			api: {
				url: API_URL$1,
				npm: NPM
			},
			...base ? {
				limit: base.limit,
				capabilities: base.capabilities
			} : {}
		});
	}
	for (const [id, shape] of Object.entries(fallback)) if (!out[id]) out[id] = shape;
	return out;
}

//#endregion
//#region src/protocol.ts
function credentialOf(session) {
	return _pure.credentialOf({ access: session });
}

//#endregion
//#region src/catalog.ts
let cachedAt = 0;
let cachedModels;
let cachedSource = "fallback";
function fallbackModels() {
	return staticModels();
}
async function refreshModels(session, force = false) {
	const now = Date.now();
	if (!force && cachedModels && now - cachedAt < 6e5) return cachedModels;
	const fallback = fallbackModels();
	try {
		const live = session ? await liveModels(session, fallback) : fallback;
		cachedModels = live;
		cachedAt = now;
		cachedSource = session ? "remote" : "fallback";
		return live;
	} catch {
		cachedSource = "fallback";
		return fallback;
	}
}
async function discoveryModels(session) {
	return refreshModels(session);
}
function catalogStatus() {
	return {
		source: cachedSource,
		...cachedAt > 0 ? { refreshedAtMs: cachedAt } : {}
	};
}

//#endregion
//#region src/store.ts
const memoryByCtx = /* @__PURE__ */ new WeakMap();
function settingsOf(ctx) {
	const settings = ctx?.settings;
	return settings && typeof settings === "object" ? settings : void 0;
}
function fromContextConfig(ctx) {
	const raw = ctx?.config ?? ctx?.fiber?.entry?.options?.config;
	return raw && typeof raw === "object" ? raw : void 0;
}
function cleanPatch(input) {
	const out = {};
	for (const [k, v] of Object.entries(input)) if (v === void 0) out[k] = "";
	else out[k] = v;
	return out;
}
async function readConfig(ctx) {
	const ns = settingsNamespaceOf$1(ctx);
	const settings = settingsOf(ctx);
	if (settings && typeof settings.describe === "function") try {
		const row = settings.describe().find((item) => item?.ns === ns);
		if (row?.value && typeof row.value === "object") return row.value;
	} catch {}
	if (settings && typeof settings.get === "function") try {
		const value = await settings.get(ns);
		if (value && typeof value === "object") return value;
	} catch {}
	return memoryByCtx.get(ctx) ?? fromContextConfig(ctx) ?? {};
}
async function writeConfig(ctx, patch) {
	const ns = settingsNamespaceOf$1(ctx);
	const settings = settingsOf(ctx);
	const old = await readConfig(ctx);
	const nextObj = typeof patch === "function" ? patch(old) : {
		...old,
		...patch
	};
	const patchObj = typeof patch === "function" ? nextObj : patch;
	if (settings && typeof settings.update === "function") {
		const safePatch = {};
		for (const [key, value] of Object.entries(patchObj)) if (value === void 0) {
			if (key === "activeAccountId") safePatch[key] = "";
		} else safePatch[key] = value;
		await settings.update(ns, safePatch);
		memoryByCtx.set(ctx, nextObj);
		return;
	}
	if (settings && typeof patch === "function" && typeof settings.mutate === "function") {
		await settings.mutate(ns, (cur) => patch(cur && typeof cur === "object" ? cur : {}));
		memoryByCtx.set(ctx, nextObj);
		return;
	}
	if (settings && typeof settings.set === "function") {
		await settings.set(ns, cleanPatch(nextObj));
		memoryByCtx.set(ctx, nextObj);
		return;
	}
	throw new Error("DSH settings 服务不支持写入");
}

//#endregion
//#region src/logger.ts
const logs = [];
const MAX = 300;
function log(...args) {
	const line = (/* @__PURE__ */ new Date()).toISOString() + " " + args.map((x) => typeof x === "string" ? x : JSON.stringify(x)).join(" ");
	logs.push(line.slice(0, 1e3));
	if (logs.length > MAX) logs.splice(0, logs.length - MAX);
	console.log("[dsh-connect-loomy]", ...args);
}
function readLogs(limit = 100) {
	return logs.slice(-Math.max(1, Math.min(MAX, limit)));
}

//#endregion
//#region src/accounts.ts
function normalizeSession(value) {
	return typeof value === "string" ? value.trim() : "";
}
function accountId(session) {
	let hash = 2166136261;
	for (let i = 0; i < session.length; i++) {
		hash ^= session.charCodeAt(i);
		hash = Math.imul(hash, 16777619);
	}
	return (hash >>> 0).toString(16).padStart(8, "0");
}
function accountFromSession(session, extra = {}) {
	const clean = normalizeSession(session);
	if (!clean) throw new Error("session 不能为空");
	return {
		id: accountId(clean),
		label: extra.label || extra.phone || clean.slice(0, 6) + "…" + clean.slice(-4),
		session: clean,
		phone: extra.phone,
		userid: extra.userid,
		active: true,
		createdAt: Date.now(),
		...extra
	};
}
function readAccounts(config) {
	return Array.isArray(config.accounts) ? config.accounts.filter((a) => a && typeof a.session === "string" && a.session) : [];
}
function upsertAccount(config, account) {
	const list = readAccounts(config);
	const at = list.findIndex((a) => a.session === account.session || a.id === account.id);
	if (at < 0) list.push(account);
	else list[at] = {
		...list[at],
		...account
	};
	log("account upsert", account.id, account.label);
	return list;
}
function removeAccount(config, id) {
	return readAccounts(config).filter((a) => a.id !== id);
}
function selectAccount(config, id) {
	if (!readAccounts(config).some((a) => a.id === id)) throw new Error("账号不存在");
	log("account selected", id);
	return id;
}

//#endregion
//#region src/snapshot.ts
const probeStore = /* @__PURE__ */ new Map();
const failureHistory = [];
const accountCreditCache = /* @__PURE__ */ new Map();
function recordFailure(message) {
	const clean = message.trim().slice(0, 240);
	if (!clean) return;
	failureHistory.unshift(`${(/* @__PURE__ */ new Date()).toLocaleTimeString()} ${clean}`);
	if (failureHistory.length > 20) failureHistory.length = 20;
}
function clearAccountCreditCache(accountId) {
	if (accountId) accountCreditCache.delete(accountId);
	else accountCreditCache.clear();
}
function getProbes() {
	return Object.fromEntries(probeStore.entries());
}
function setProbeResult(result) {
	probeStore.set(result.modelId, result);
}
function toPublicModel(m) {
	const id = String(m?.id ?? "");
	const rateNum = typeof m?.rate === "number" && Number.isFinite(m.rate) ? m.rate : void 0;
	const free = m?.free === true || rateNum === 0;
	const contextWindow = Number(m?.limit?.context ?? m?.contextWindow ?? 0);
	const maxTokens = Number(m?.limit?.output ?? m?.maxTokens ?? 0);
	const efforts = declaredDshEfforts(m);
	const defaultEffort = resolveDefaultDshEffort(m);
	return {
		id,
		name: String(m?.name || id),
		...rateNum !== void 0 ? { rate: rateNum } : {},
		...free ? { free: true } : {},
		contextWindow: Number.isFinite(contextWindow) ? contextWindow : 0,
		maxTokens: Number.isFinite(maxTokens) ? maxTokens : 0,
		vision: Boolean(m?.capabilities?.input?.image),
		toolCall: Boolean(m?.capabilities?.toolcall ?? m?.capabilities?.toolCall ?? true),
		reasoning: Boolean(m?.capabilities?.reasoning || efforts.length > 0),
		efforts,
		...defaultEffort ? { defaultEffort } : {}
	};
}
function orderedAccountsForPool(accounts, orderIds) {
	if (!orderIds.length) return accounts;
	const byId = new Map(accounts.map((a) => [a.id, a]));
	const out = [];
	for (const id of orderIds) {
		const found = byId.get(id);
		if (found) {
			out.push(found);
			byId.delete(id);
		}
	}
	for (const rest of byId.values()) out.push(rest);
	return out;
}
function discoverDesktopCandidates(existingAccounts) {
	const found = readDesktopSession();
	if (!found?.session) return [];
	const already = existingAccounts.some((a) => a.session === found.session);
	return [{
		key: String(found.userid || found.maskedPhone || found.phone || "desktop-current"),
		source: "Loomy Desktop (LevelDB)",
		...found.maskedPhone ? { phone: String(found.maskedPhone) } : {},
		...found.maskedPhone ? { maskedPhone: String(found.maskedPhone) } : {},
		...found.userid ? { userid: String(found.userid) } : {},
		readable: true,
		alreadyAdded: already
	}];
}
async function readAccountCreditsOnce(account, ctx, force = false) {
	const cached = accountCreditCache.get(account.id);
	if (!force && cached && Date.now() - cached.atMs < 45e3) return {
		credits: cached.credits,
		error: cached.error
	};
	try {
		const cred = _pure.credentialOf({
			access: account.session,
			phone: account.phone,
			userid: account.userid,
			dailyQuota: account.dailyQuota,
			dailyCycleDate: account.dailyCycleDate
		});
		const [pools, usageVal] = await Promise.all([fetchBalances(account.session), readUsage(cred).catch(() => void 0)]);
		if (!pools) {
			const err = "积分接口未返回 balance";
			accountCreditCache.set(account.id, {
				atMs: Date.now(),
				error: err
			});
			return { error: err };
		}
		const cycleDate = _pure.beijingCycleDate(Date.now());
		const remembered = usageVal ? quotaToRemember(usageVal, cred) : void 0;
		if (remembered && ctx) try {
			const cfg = await readConfig(ctx);
			const nextAccounts = readAccounts(cfg).map((a) => a.id === account.id ? {
				...a,
				dailyQuota: remembered.dailyQuota,
				dailyCycleDate: remembered.dailyCycleDate
			} : a);
			await writeConfig(ctx, { accounts: nextAccounts });
		} catch {}
		const dailyQuota = remembered?.dailyQuota ?? (usageVal?._quota?.known ? usageVal._quota.value : void 0) ?? (_pure.quotaCoversCycle(account.dailyCycleDate, Date.now()) ? account.dailyQuota : void 0);
		const credits = {
			total: Number(pools.total ?? 0),
			daily: Number(pools.daily ?? 0),
			permanent: Number(pools.permanent ?? 0),
			...typeof dailyQuota === "number" && dailyQuota > 0 ? { dailyQuota } : {},
			dailyResetAt: _pure.beijingResetAt(cycleDate, Date.now())
		};
		accountCreditCache.set(account.id, {
			atMs: Date.now(),
			credits
		});
		return { credits };
	} catch (e) {
		const msg = e?.message || String(e);
		accountCreditCache.set(account.id, {
			atMs: Date.now(),
			error: msg
		});
		return { error: msg };
	}
}
async function buildSnapshot(ctx, options = {}) {
	const cfg = await readConfig(ctx);
	const caps = capabilitiesOf(cfg);
	const rawAccounts = orderedAccountsForPool(readAccounts(cfg), caps.poolOrderIds);
	const active = rawAccounts.find((a) => a.id === cfg.activeAccountId) ?? rawAccounts[0];
	const activeId = active?.id || "";
	const modelsMap = await refreshModels(active?.session, options.forceModels === true);
	const models = Object.values(modelsMap).map(toPublicModel);
	const visibleModelIds = Array.isArray(cfg.enabledModelIds) && cfg.enabledModelIds.length > 0 ? cfg.enabledModelIds.filter((id) => models.some((m) => m.id === id)) : models.map((m) => m.id);
	const cycleDate = _pure.beijingCycleDate(Date.now());
	let activeCredits;
	let creditsError;
	let onboarding;
	let inviteCodes;
	let activated;
	if (active) {
		const res = await readAccountCreditsOnce(active, ctx, options.forceCredits === true || options.detail === true);
		if (res.credits) activeCredits = {
			...res.credits,
			fetchedAtMs: Date.now()
		};
		else if (res.error) {
			creditsError = res.error;
			recordFailure(res.error);
		}
		if (options.detail) {
			const [obRes, invRes, actRes] = await Promise.allSettled([
				fetchOnboarding(active.session),
				fetchInviteCodes(active.session),
				fetchActivation(active.session)
			]);
			if (obRes.status === "fulfilled" && obRes.value) {
				const tasks = obRes.value.tasks;
				const titles = _pure.onboardingTitles();
				const pending = _pure.pendingTasks(tasks).map((item) => ({
					key: String(item.key),
					title: String(titles[item.key] || item.title || item.key),
					points: Number(item.points || 0)
				}));
				onboarding = {
					earned: Number(obRes.value.earned || 0),
					total: Number(obRes.value.total || 1e4),
					pending
				};
			}
			if (invRes.status === "fulfilled") inviteCodes = invRes.value;
			if (actRes.status === "fulfilled") activated = actRes.value.activated;
		}
	}
	const accountsWithCredits = await Promise.all(rawAccounts.map(async (acc) => {
		const pub = publicAccount(acc);
		const isCurrent = acc.id === activeId;
		let credInfo;
		if (isCurrent && activeCredits) credInfo = { credits: activeCredits };
		else if (options.forceCredits) credInfo = await readAccountCreditsOnce(acc, ctx, true);
		else {
			const cached = accountCreditCache.get(acc.id);
			if (cached) credInfo = {
				credits: cached.credits,
				error: cached.error
			};
		}
		return {
			...pub,
			current: isCurrent,
			...credInfo?.credits ? { credits: credInfo.credits } : {}
		};
	}));
	const cat = catalogStatus();
	return {
		plugin: LOOMY_PLUGIN_NAME,
		version: "1.0.1",
		providerId: LOOMY_PROVIDER,
		origin: "https://loomyad.xunfei.cn",
		enabled: cfg.enabled !== false,
		status: !active ? "signed-out" : creditsError ? "error" : "signed-in",
		accounts: accountsWithCredits,
		activeAccountId: activeId,
		...active ? { activeAccountName: active.label || active.maskedPhone || active.phone || active.id } : {},
		...activeCredits ? { credits: activeCredits } : {},
		...creditsError ? { creditsError } : {},
		...active ? { checkin: {
			todayCheckedIn: active.lastCheckinDate === cycleDate,
			cycleDate,
			...onboarding ? { onboarding } : {},
			...inviteCodes ? { inviteCodes } : {},
			...activated !== void 0 ? { activated } : {}
		} } : {},
		desktopCandidates: discoverDesktopCandidates(rawAccounts),
		models,
		visibleModelIds,
		capabilities: caps,
		probes: getProbes(),
		catalogSource: cat.source,
		...cat.refreshedAtMs ? { catalogRefreshedAtMs: cat.refreshedAtMs } : {},
		recentFailures: [...failureHistory],
		logs: readLogs(50)
	};
}
async function runModelProbe(ctx, modelId, speedtest = false) {
	const cfg = await readConfig(ctx);
	const rawAccounts = readAccounts(cfg);
	const active = rawAccounts.find((a) => a.id === cfg.activeAccountId) ?? rawAccounts[0];
	if (!active) {
		const res = {
			modelId,
			outcome: "rejected",
			atMs: Date.now(),
			message: "请先添加 Loomy 账号"
		};
		setProbeResult(res);
		return res;
	}
	const startedAt = Date.now();
	const prompt = speedtest ? "Reply with a concise 40-word explanation of how token streaming works." : "Reply with OK only.";
	try {
		const cred = credentialOf(active.session);
		const resp = await chatFetch({
			input: "https://loomyad.xunfei.cn/api/v1/chat/completions",
			init: {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({
					model: modelId,
					messages: [{
						role: "user",
						content: prompt
					}],
					max_tokens: speedtest ? 128 : 16,
					stream: false
				}),
				signal: AbortSignal.timeout(45e3)
			},
			credential: cred,
			session: cred.session
		});
		const latencyMs = Date.now() - startedAt;
		if (!resp.ok) {
			const txt = await resp.text().catch(() => "");
			let outcome = "error";
			if (resp.status === 401 || resp.status === 403) outcome = "rejected";
			else if (resp.status === 429) outcome = "rate-limited";
			else if (resp.status === 503 || resp.status === 504) outcome = "model-busy";
			else if (_pure.looksLikeInsufficientPoints(txt)) outcome = "out-of-credit";
			const res = {
				modelId,
				outcome,
				atMs: Date.now(),
				latencyMs,
				message: txt.slice(0, 180) || `HTTP ${resp.status}`
			};
			setProbeResult(res);
			recordFailure(`${modelId}: ${res.message}`);
			return res;
		}
		const json = await resp.json().catch(() => ({}));
		const outTokens = Number(json?.usage?.completion_tokens ?? 0);
		const sec = Math.max(.05, latencyMs / 1e3);
		const tps = speedtest && outTokens > 0 ? Math.round(outTokens / sec * 10) / 10 : void 0;
		const res = {
			modelId,
			outcome: "ok",
			atMs: Date.now(),
			latencyMs,
			ttftMs: latencyMs,
			...tps !== void 0 ? { tps } : {},
			...outTokens > 0 ? { outputTokens: outTokens } : {}
		};
		setProbeResult(res);
		return res;
	} catch (e) {
		const res = {
			modelId,
			outcome: "error",
			atMs: Date.now(),
			latencyMs: Date.now() - startedAt,
			message: (e?.message || String(e)).slice(0, 180)
		};
		setProbeResult(res);
		recordFailure(`${modelId}: ${res.message}`);
		return res;
	}
}
async function importDesktopIntoPool(ctx) {
	const found = readDesktopSession();
	if (!found?.session) throw new Error("未在本机 Loomy 桌面端找到登录态");
	const cfg = await readConfig(ctx);
	const label = String(found.maskedPhone || found.phone || found.userid || "Loomy 桌面账号");
	const account = accountFromSession(found.session, {
		phone: found.phone ? String(found.phone) : void 0,
		maskedPhone: found.maskedPhone ? String(found.maskedPhone) : void 0,
		userid: found.userid ? String(found.userid) : void 0,
		source: "desktop",
		label
	});
	const accounts = upsertAccount(cfg, account);
	await writeConfig(ctx, {
		accounts,
		activeAccountId: cfg.activeAccountId || account.id
	});
	log("desktop session imported", account.id, label);
	return { imported: 1 };
}
async function checkinAccount(ctx, accountId, options = {}) {
	const cfg = await readConfig(ctx);
	const list = readAccounts(cfg);
	const target = accountId ? list.find((a) => a.id === accountId) : list.find((a) => a.id === cfg.activeAccountId) ?? list[0];
	if (!target) throw new Error("没有可用账号");
	const result = await claimDailyQuota(target.session, { inviteCode: options.inviteCode });
	const cycleDate = result.dailyCycleDate || _pure.beijingCycleDate(Date.now());
	const outcome = !result.ok ? "failed" : result.alreadyProcessed ? "done" : "claimed";
	const message = !result.ok ? result.message || "签到失败" : result.alreadyProcessed ? "今日已签到，每日积分已就绪" : `签到成功${typeof result.dailyQuota === "number" ? `，今日上限 ${result.dailyQuota} 积分` : ""}`;
	if (result.ok) {
		const nextAccounts = list.map((a) => a.id === target.id ? {
			...a,
			lastCheckinDate: cycleDate,
			...typeof result.dailyQuota === "number" && result.dailyQuota > 0 ? {
				dailyQuota: result.dailyQuota,
				dailyCycleDate: cycleDate
			} : {}
		} : a);
		await writeConfig(ctx, { accounts: nextAccounts });
		clearAccountCreditCache(target.id);
	}
	let tasks;
	if (options.claimTasks) try {
		const ob = await fetchOnboarding(target.session);
		tasks = await claimAllTasks(target.session, ob?.tasks ?? {});
	} catch (e) {
		tasks = { error: e?.message || String(e) };
	}
	return {
		outcome,
		message,
		result,
		tasks
	};
}

//#endregion
//#region src/adapter.ts
const API_URL = "https://loomyad.xunfei.cn/api/v1/chat/completions";
function candidateAccounts(cfg) {
	const caps = capabilitiesOf(cfg);
	const ordered = orderedAccountsForPool(readAccounts(cfg), caps.poolOrderIds).filter((a) => !a.disabled);
	const idx = ordered.findIndex((a) => a.id === cfg.activeAccountId);
	if (idx <= 0) return ordered;
	return [
		ordered[idx],
		...ordered.slice(0, idx),
		...ordered.slice(idx + 1)
	];
}
function toDshModelInfo(m, imageIds) {
	const id = String(m?.id ?? "");
	const modalities = (imageIds ? imageIds.includes(id) : Boolean(m?.capabilities?.input?.image)) ? ["text", "image"] : ["text"];
	return {
		provider: LOOMY_PROVIDER,
		id,
		name: String(m?.name || id),
		inputModalities: modalities
	};
}
const DSH_EFFORT_ORDER = [
	"off",
	"minimal",
	"low",
	"medium",
	"high",
	"xhigh",
	"max"
];
const EFFORT_LABELS = {
	off: "Off",
	minimal: "Minimal",
	low: "Low",
	medium: "Medium",
	high: "High",
	xhigh: "Xhigh",
	max: "Max"
};
function toDshEffortId(raw) {
	if (typeof raw !== "string") return void 0;
	const norm = raw.trim().toLowerCase();
	if (!norm) return void 0;
	return norm === "none" ? "off" : norm;
}
function toUpstreamEffortId(raw) {
	if (typeof raw !== "string") return void 0;
	const norm = raw.trim().toLowerCase();
	if (!norm) return void 0;
	return norm === "off" ? "none" : norm;
}
function effortDisplayName(effortId) {
	const norm = toDshEffortId(effortId) ?? effortId;
	return EFFORT_LABELS[norm] ?? `${norm.charAt(0).toUpperCase()}${norm.slice(1)}`;
}
function declaredDshEfforts(m) {
	const rawKeys = Object.keys(m?.variants ?? {});
	if (rawKeys.length === 0) return [];
	const mapped = Array.from(new Set(rawKeys.map(toDshEffortId).filter((v) => Boolean(v))));
	const ordered = DSH_EFFORT_ORDER.filter((lvl) => mapped.includes(lvl));
	const extras = mapped.filter((lvl) => !ordered.includes(lvl));
	return [...ordered, ...extras];
}
function resolveDefaultDshEffort(m, cfg) {
	const efforts = declaredDshEfforts(m);
	if (efforts.length === 0) return void 0;
	const caps = cfg ? capabilitiesOf(cfg) : void 0;
	const id = String(m?.id ?? "");
	const saved = toDshEffortId(caps?.defaultEfforts?.[id]);
	if (saved && efforts.includes(saved)) return saved;
	const upstreamDefault = toDshEffortId(m?.defaultEffort);
	if (upstreamDefault && efforts.includes(upstreamDefault)) return upstreamDefault;
	if (efforts.includes("low")) return "low";
	return efforts[0];
}
function toDshResolvedModelInfo(m, cfg) {
	const caps = cfg ? capabilitiesOf(cfg) : void 0;
	const base = toDshModelInfo(m, caps?.imageModelIds?.length ? caps.imageModelIds : void 0);
	const id = String(m?.id ?? "");
	const rawCtx = Number(m?.limit?.context ?? m?.contextWindow ?? 0);
	const overrideCtx = caps?.contextOverrides?.[id];
	const contextWindow = typeof overrideCtx === "number" && overrideCtx > 0 ? rawCtx > 0 ? Math.min(rawCtx, overrideCtx) : overrideCtx : rawCtx;
	const outputLimit = Number(m?.limit?.output ?? m?.maxTokens ?? 0);
	const efforts = declaredDshEfforts(m);
	const defaultEffort = resolveDefaultDshEffort(m, cfg);
	return {
		...base,
		...Number.isFinite(contextWindow) && contextWindow > 0 ? { context: { contextWindow } } : {},
		...Number.isFinite(outputLimit) && outputLimit > 0 ? { defaultMaxTokens: outputLimit } : {},
		...efforts.length > 0 ? { reasoning: {
			efforts: efforts.map((eid) => ({
				id: ReasoningEffortId(eid),
				name: effortDisplayName(eid)
			})),
			...defaultEffort ? { defaultEffort: ReasoningEffortId(defaultEffort) } : {}
		} } : {}
	};
}
function blocksToText(content) {
	if (typeof content === "string") return content;
	if (!Array.isArray(content)) return "";
	const parts = [];
	for (const block of content) {
		if (!block || typeof block !== "object") continue;
		if (block.type === "text" && typeof block.text === "string") parts.push(block.text);
		else if (block.type === "image" && block.attachment) parts.push(`[image: ${block.attachment.name || block.attachment.id || "attachment"}]`);
		else if (block.type === "file" && block.attachment) parts.push(`[file: ${block.attachment.name || block.attachment.id || "attachment"}]`);
	}
	return parts.join("\n");
}
function toOpenAiMessages(options) {
	const out = [];
	if (typeof options.system === "string" && options.system.length > 0) out.push({
		role: "system",
		content: options.system
	});
	for (const msg of options.messages ?? []) {
		if (!msg || typeof msg !== "object") continue;
		if (msg.role === "system" || msg.role === "user") {
			const content = blocksToText(msg.content);
			if (msg.role === "system" && content.length === 0) continue;
			out.push({
				role: msg.role,
				content
			});
			continue;
		}
		if (msg.role === "developer") {
			const content = blocksToText(msg.content);
			if (content.length > 0) out.push({
				role: "system",
				content
			});
			continue;
		}
		if (msg.role === "assistant") {
			const blocks = Array.isArray(msg.content) ? msg.content : [];
			const textParts = [];
			const toolCalls = [];
			for (const b of blocks) if (b?.type === "text" && typeof b.text === "string") textParts.push(b.text);
			else if (b?.type === "tool-call") toolCalls.push({
				id: String(b.id),
				type: "function",
				function: {
					name: String(b.name || ""),
					arguments: typeof b.arguments === "string" ? b.arguments : JSON.stringify(b.arguments ?? {})
				}
			});
			const entry = {
				role: "assistant",
				content: textParts.join("") || (toolCalls.length ? null : "")
			};
			if (toolCalls.length) entry.tool_calls = toolCalls;
			out.push(entry);
			continue;
		}
		if (msg.role === "tool") {
			const toolCallId = msg.toolCallId ?? msg.source?.callId;
			out.push({
				role: "tool",
				...toolCallId ? { tool_call_id: String(toolCallId) } : {},
				content: blocksToText(msg.content)
			});
		}
	}
	return out;
}
function mapTokenUsage(raw) {
	if (!raw || typeof raw !== "object") return void 0;
	const promptTotal = Number(raw.prompt_tokens ?? raw.inputTokens ?? 0);
	const cacheRead = Number(raw.prompt_tokens_details?.cached_tokens ?? raw.cacheReadTokens ?? 0);
	const outputTokens = Number(raw.completion_tokens ?? raw.outputTokens ?? 0);
	const reasoningTokens = Number(raw.completion_tokens_details?.reasoning_tokens ?? raw.reasoningTokens ?? 0);
	const inputTokens = Math.max(0, promptTotal - (Number.isFinite(cacheRead) ? cacheRead : 0));
	const totalRaw = Number(raw.total_tokens ?? raw.totalTokens ?? promptTotal + outputTokens);
	return {
		inputTokens: Number.isFinite(inputTokens) ? inputTokens : 0,
		outputTokens: Number.isFinite(outputTokens) ? outputTokens : 0,
		...Number.isFinite(totalRaw) && totalRaw > 0 ? { totalTokens: totalRaw } : {},
		...Number.isFinite(cacheRead) && cacheRead > 0 ? { cacheReadTokens: cacheRead } : {},
		...Number.isFinite(reasoningTokens) && reasoningTokens > 0 ? { reasoningTokens } : {}
	};
}
var LoomyAdapter = class extends LlmAdapter {
	ctx;
	constructor(ctx) {
		super();
		this.ctx = ctx;
	}
	providerInfo(provider) {
		if (provider !== "loomy") throw new Error("unknown provider: " + provider);
		return {
			id: LOOMY_PROVIDER,
			name: LOOMY_PROVIDER_NAME
		};
	}
	async listModels(_provider) {
		const cfg = await readConfig(this.ctx);
		const caps = capabilitiesOf(cfg);
		const account = candidateAccounts(cfg)[0];
		const map = await discoveryModels(account?.session);
		const all = Object.values(map);
		const filtered = cfg?.enabledModelIds?.length ? all.filter((m) => cfg.enabledModelIds.includes(m.id)) : all;
		const imgIds = caps.imageModelIds.length ? caps.imageModelIds : void 0;
		return filtered.map((m) => toDshModelInfo(m, imgIds));
	}
	async resolveModel(_provider, model) {
		const cfg = await readConfig(this.ctx);
		const account = candidateAccounts(cfg)[0];
		const map = await discoveryModels(account?.session);
		const found = map[model] ?? Object.values(map).find((m) => m.id === model);
		if (found) return toDshResolvedModelInfo(found, cfg);
		return {
			provider: LOOMY_PROVIDER,
			id: model,
			name: model,
			inputModalities: ["text"]
		};
	}
	async *stream(options) {
		const cfg = await readConfig(this.ctx);
		if (cfg.enabled === false) throw new Error("Loomy provider is disabled");
		const caps = capabilitiesOf(cfg);
		const candidates = candidateAccounts(cfg);
		if (!candidates.length) throw Object.assign(/* @__PURE__ */ new Error("尚未添加 Loomy 账号，请在插件设置中导入会话或短信登录"), { status: 401 });
		const maxTry = caps.poolFailoverEnabled ? candidates.length : 1;
		const body = {
			model: options.model,
			messages: toOpenAiMessages(options),
			stream: true
		};
		if (options.tools?.length) body.tools = options.tools.map((t) => ({
			type: "function",
			function: {
				name: t.name,
				description: t.description,
				parameters: t.parameters
			}
		}));
		if (typeof options.temperature === "number") body.temperature = options.temperature;
		if (typeof options.maxTokens === "number") body.max_tokens = options.maxTokens;
		if (Array.isArray(options.stop) && options.stop.length) body.stop = options.stop;
		const modelCatalog = await discoveryModels(candidates[0]?.session).catch(() => ({}));
		const modelEntry = modelCatalog[options.model] ?? Object.values(modelCatalog).find((m) => m.id === options.model);
		const effort = toUpstreamEffortId(options.reasoningEffort ?? (modelEntry ? resolveDefaultDshEffort(modelEntry, cfg) : caps.defaultEfforts[options.model]));
		if (effort) body.reasoning = { effort };
		let response;
		let lastErr;
		for (let i = 0; i < maxTry; i++) {
			const account = candidates[i];
			const credential = _pureCredential(account);
			const usage = await readUsage(credential).catch(() => void 0);
			try {
				const res = await chatFetch({
					input: API_URL,
					init: {
						method: "POST",
						headers: { "content-type": "application/json" },
						body: JSON.stringify(body),
						signal: options.signal
					},
					credential,
					session: credential.session,
					usageValue: usage
				});
				if (res.ok) {
					response = res;
					if (i > 0 && caps.poolFailoverEnabled) await writeConfig(this.ctx, { activeAccountId: account.id }).catch(() => {});
					break;
				}
				const text = await res.text().catch(() => "");
				lastErr = Object.assign(new Error(text || "Loomy upstream error " + res.status), { status: res.status });
				recordFailure(`${options.model} [${account.label}]: ${lastErr.message}`);
				if (!(res.status === 401 || res.status === 403 || res.status === 429 || res.status === 503 || res.status === 504 || text.includes("积分")) || i + 1 >= maxTry) throw lastErr;
			} catch (err) {
				lastErr = err instanceof Error ? err : new Error(String(err));
				if (i + 1 >= maxTry) throw lastErr;
			}
		}
		if (!response) throw lastErr ?? /* @__PURE__ */ new Error("Loomy upstream failed");
		if (!(response.headers.get("content-type") || "").includes("text/event-stream")) {
			const data = await response.json().catch(() => ({}));
			const choice = data?.choices?.[0];
			const msg = choice?.message;
			let nextIdx = 0;
			const reasoning = msg?.reasoning_content ?? msg?.reasoning;
			if (reasoning) yield {
				type: "reasoning-delta",
				index: nextIdx++,
				text: String(reasoning)
			};
			const text = msg?.content ?? choice?.text;
			if (text) yield {
				type: "text-delta",
				index: nextIdx++,
				text: String(text)
			};
			let hasToolCalls = false;
			if (Array.isArray(msg?.tool_calls)) for (const tc of msg.tool_calls) {
				hasToolCalls = true;
				const idx = nextIdx++;
				yield {
					type: "tool-call-delta",
					index: idx,
					id: ToolCallId(String(tc?.id || `call_${idx}`)),
					name: tc?.function?.name ? String(tc.function.name) : void 0,
					argumentsDelta: typeof tc?.function?.arguments === "string" ? tc.function.arguments : JSON.stringify(tc?.function?.arguments ?? {})
				};
			}
			const mappedUsage = mapTokenUsage(data?.usage);
			if (mappedUsage) yield {
				type: "usage",
				usage: mappedUsage
			};
			yield {
				type: "finish",
				reason: choice?.finish_reason === "length" ? { kind: "max-tokens" } : hasToolCalls || choice?.finish_reason === "tool_calls" ? { kind: "tool-calls" } : { kind: "stop" }
			};
			return;
		}
		const reader = response.body?.getReader();
		if (!reader) throw new Error("upstream returned no stream body");
		const decoder = new TextDecoder();
		let buffer = "";
		let nextIdx = 0;
		let reasoningIdx;
		let textIdx;
		const toolIndices = /* @__PURE__ */ new Map();
		let upstreamFinishReason;
		while (true) {
			const { value, done } = await reader.read();
			if (done) break;
			buffer += decoder.decode(value, { stream: true });
			let split;
			while ((split = buffer.indexOf("\n\n")) >= 0) {
				const frame = buffer.slice(0, split);
				buffer = buffer.slice(split + 2);
				for (const line of frame.split("\n")) {
					const payload = line.startsWith("data:") ? line.slice(5).trim() : "";
					if (!payload || payload === "[DONE]") continue;
					let json;
					try {
						json = JSON.parse(payload);
					} catch {
						continue;
					}
					const choice = json?.choices?.[0];
					if (choice?.finish_reason) upstreamFinishReason = String(choice.finish_reason);
					const delta = choice?.delta || {};
					if (delta.reasoning_content || delta.reasoning) {
						if (reasoningIdx === void 0) reasoningIdx = nextIdx++;
						yield {
							type: "reasoning-delta",
							index: reasoningIdx,
							text: String(delta.reasoning_content || delta.reasoning)
						};
					}
					if (delta.content) {
						if (textIdx === void 0) textIdx = nextIdx++;
						yield {
							type: "text-delta",
							index: textIdx,
							text: String(delta.content)
						};
					}
					if (Array.isArray(delta.tool_calls)) for (const tc of delta.tool_calls) {
						const rawIdx = typeof tc?.index === "number" ? tc.index : 0;
						let slot = toolIndices.get(rawIdx);
						if (!slot) {
							slot = {
								blockIndex: nextIdx++,
								id: String(tc?.id || `call_${rawIdx}`)
							};
							toolIndices.set(rawIdx, slot);
						} else if (tc?.id) slot.id = String(tc.id);
						yield {
							type: "tool-call-delta",
							index: slot.blockIndex,
							id: ToolCallId(slot.id),
							...tc?.function?.name ? { name: String(tc.function.name) } : {},
							argumentsDelta: typeof tc?.function?.arguments === "string" ? tc.function.arguments : ""
						};
					}
					const mappedUsage = mapTokenUsage(json?.usage);
					if (mappedUsage) yield {
						type: "usage",
						usage: mappedUsage
					};
				}
			}
		}
		yield {
			type: "finish",
			reason: upstreamFinishReason === "length" ? { kind: "max-tokens" } : toolIndices.size > 0 || upstreamFinishReason === "tool_calls" ? { kind: "tool-calls" } : { kind: "stop" }
		};
	}
};
function _pureCredential(account) {
	const cred = credentialOf(account.session);
	if (account.dailyQuota) cred.dailyQuota = account.dailyQuota;
	if (account.dailyCycleDate) cred.dailyCycleDate = account.dailyCycleDate;
	if (account.phone) cred.phone = account.phone;
	if (account.userid) cred.accountId = account.userid;
	return cred;
}
function createLoomyAdapter(ctx) {
	return new LoomyAdapter(ctx);
}

//#endregion
//#region src/routes.ts
const MAX_BODY_BYTES = 1048576;
function sendJson(res, status, body) {
	const payload = JSON.stringify(body);
	res.writeHead(status, {
		"content-type": "application/json; charset=utf-8",
		"cache-control": "no-store"
	});
	res.end(payload);
}
async function readJsonBody(req) {
	if (req.body && typeof req.body === "object") return req.body;
	const chunks = [];
	let total = 0;
	for await (const chunk of req) {
		const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
		total += buf.length;
		if (total > MAX_BODY_BYTES) throw new Error("请求体过大");
		chunks.push(buf);
	}
	const text = Buffer.concat(chunks).toString("utf8").trim();
	if (!text) return {};
	try {
		return JSON.parse(text);
	} catch {
		throw new Error("JSON 请求体格式错误");
	}
}
function disposeHandle(handle) {
	if (typeof handle === "function") handle();
	else if (handle && typeof handle.dispose === "function") handle.dispose();
}
function refreshDiscovery(ctx) {
	try {
		ctx.emit?.("llm/models-updated", LOOMY_PROVIDER);
	} catch {}
	try {
		ctx.llm?.refreshModelDiscovery?.(settingsNamespaceOf$1(ctx));
	} catch {}
}
function registerRoutes(ctx) {
	ctx.inject(["webServer"], (services) => {
		const server = services.webServer;
		if (!server) return;
		const disposers = [];
		const mount = (subPath, method, fn) => {
			const fullPath = LOOMY_ROUTE_PREFIX + subPath;
			if (typeof server.register === "function") {
				const handle = server.register({
					kind: "exact",
					path: fullPath,
					handler: async (req, res) => {
						if (req.method !== method) {
							sendJson(res, 405, { error: "method not allowed" });
							return;
						}
						try {
							await fn(req, res, new URL(req.url ?? "/", "http://127.0.0.1"));
						} catch (error) {
							const msg = error?.message || String(error);
							recordFailure(msg);
							sendJson(res, 500, { error: msg });
						}
					}
				});
				disposers.push(() => disposeHandle(handle));
			} else if (typeof server[method.toLowerCase()] === "function") server[method.toLowerCase()](fullPath, async (c) => {
				const fakeReq = {
					method,
					url: fullPath,
					body: c?.body
				};
				const fakeRes = {
					_status: 200,
					writeHead: (status) => {
						fakeRes._status = status;
					},
					end: (text) => c.status(fakeRes._status || 200).json(JSON.parse(text))
				};
				const url = new URL("http://127.0.0.1" + fullPath);
				if (c?.query && typeof c.query === "object") {
					for (const [k, v] of Object.entries(c.query)) if (v !== void 0) url.searchParams.set(k, String(v));
				}
				await fn(fakeReq, fakeRes, url);
			});
		};
		mount("/status", "GET", async (_req, res, url) => {
			const detail = url.searchParams.get("detail") === "1";
			sendJson(res, 200, await buildSnapshot(ctx, { detail }));
		});
		mount("/snapshot", "GET", async (_req, res, url) => {
			const detail = url.searchParams.get("detail") === "1";
			const forceCredits = url.searchParams.get("refresh") === "1";
			sendJson(res, 200, await buildSnapshot(ctx, {
				detail,
				forceCredits
			}));
		});
		mount("/toggle", "POST", async (req, res) => {
			const body = await readJsonBody(req);
			await writeConfig(ctx, { enabled: body.enabled !== false });
			refreshDiscovery(ctx);
			sendJson(res, 200, await buildSnapshot(ctx));
		});
		mount("/account-credits", "GET", async (_req, res, url) => {
			const force = url.searchParams.get("refresh") === "1";
			sendJson(res, 200, { accounts: (await buildSnapshot(ctx, { forceCredits: force })).accounts.map((a) => ({
				id: a.id,
				accountName: a.label || a.maskedPhone || a.phone || a.id,
				selected: a.current,
				current: a.current,
				credits: a.credits?.total,
				daily: a.credits?.daily,
				permanent: a.credits?.permanent,
				dailyQuota: a.credits?.dailyQuota,
				nearestExpiryMs: a.credits?.dailyResetAt ? Date.parse(a.credits.dailyResetAt) : void 0
			})) });
		});
		mount("/accounts/import", "POST", async (req, res) => {
			const body = await readJsonBody(req);
			const session = typeof body.session === "string" ? body.session.trim() : "";
			if (!session) return sendJson(res, 400, { error: "缺少 session" });
			const cfg = await readConfig(ctx);
			const account = accountFromSession(session, {
				label: body.label,
				phone: body.phone,
				userid: body.userid,
				source: "manual"
			});
			const accounts = upsertAccount(cfg, account);
			await writeConfig(ctx, {
				accounts,
				activeAccountId: cfg.activeAccountId || account.id
			});
			clearAccountCreditCache(account.id);
			refreshDiscovery(ctx);
			sendJson(res, 200, {
				ok: true,
				account: publicAccount(account),
				snapshot: await buildSnapshot(ctx, { detail: true })
			});
		});
		mount("/accounts/desktop", "POST", async (_req, res) => {
			try {
				await importDesktopIntoPool(ctx);
				refreshDiscovery(ctx);
				sendJson(res, 200, {
					ok: true,
					snapshot: await buildSnapshot(ctx, { detail: true })
				});
			} catch (error) {
				sendJson(res, 404, { error: error?.message || String(error) });
			}
		});
		mount("/accounts/select", "POST", async (req, res) => {
			const body = await readJsonBody(req);
			const cfg = await readConfig(ctx);
			try {
				const activeAccountId = selectAccount(cfg, String(body.id || body.accountId || ""));
				await writeConfig(ctx, { activeAccountId });
				refreshDiscovery(ctx);
				sendJson(res, 200, {
					ok: true,
					activeAccountId,
					snapshot: await buildSnapshot(ctx, { detail: true })
				});
			} catch (error) {
				sendJson(res, 400, { error: error?.message || String(error) });
			}
		});
		mount("/accounts/remove", "POST", async (req, res) => {
			const body = await readJsonBody(req);
			const cfg = await readConfig(ctx);
			const targetId = String(body.id || body.accountId || "");
			const accounts = removeAccount(cfg, targetId);
			const activeAccountId = accounts.some((a) => a.id === cfg.activeAccountId) ? cfg.activeAccountId : accounts[0]?.id ?? "";
			await writeConfig(ctx, {
				accounts,
				activeAccountId
			});
			clearAccountCreditCache(targetId);
			refreshDiscovery(ctx);
			sendJson(res, 200, {
				ok: true,
				accounts: accounts.map(publicAccount),
				snapshot: await buildSnapshot(ctx, { detail: true })
			});
		});
		mount("/sms/send", "POST", async (req, res) => {
			const body = await readJsonBody(req);
			try {
				sendJson(res, 200, {
					ok: true,
					msgid: await sendSmsCode(String(body.phone || "")),
					maskedPhone: _pure.maskPhone(String(body.phone || ""))
				});
			} catch (error) {
				sendJson(res, 400, { error: error?.message || String(error) });
			}
		});
		mount("/sms/login", "POST", async (req, res) => {
			const body = await readJsonBody(req);
			try {
				const result = await loginBySmsCode(String(body.phone || ""), String(body.code || ""), String(body.msgid || ""));
				if (!result?.session) throw new Error("上游未返回 session");
				const cfg = await readConfig(ctx);
				const masked = _pure.maskPhone(String(body.phone || ""));
				const account = accountFromSession(result.session, {
					phone: body.phone,
					maskedPhone: masked || void 0,
					userid: result.userid,
					label: masked || String(body.phone || result.userid),
					source: "sms"
				});
				const accounts = upsertAccount(cfg, account);
				await writeConfig(ctx, {
					accounts,
					activeAccountId: account.id
				});
				clearAccountCreditCache(account.id);
				refreshDiscovery(ctx);
				sendJson(res, 200, {
					ok: true,
					account: publicAccount(account),
					snapshot: await buildSnapshot(ctx, { detail: true })
				});
			} catch (error) {
				sendJson(res, 400, { error: error?.message || String(error) });
			}
		});
		mount("/models", "GET", async (_req, res, url) => {
			const cfg = await readConfig(ctx);
			const account = readAccounts(cfg).find((a) => a.id === cfg.activeAccountId) ?? readAccounts(cfg)[0];
			const models = await refreshModels(account?.session, url.searchParams.get("force") === "1");
			sendJson(res, 200, {
				ok: true,
				models: Object.values(models)
			});
		});
		mount("/models/refresh", "POST", async (_req, res) => {
			sendJson(res, 200, await buildSnapshot(ctx, { forceModels: true }));
		});
		mount("/models/save", "POST", async (req, res) => {
			const body = await readJsonBody(req);
			const patch = {};
			if (Array.isArray(body.visibleModelIds)) patch.enabledModelIds = body.visibleModelIds.map(String);
			if (Array.isArray(body.imageModelIds)) patch.imageModelIds = body.imageModelIds.map(String);
			if (body.defaultEfforts && typeof body.defaultEfforts === "object") {
				const cleaned = {};
				for (const [k, v] of Object.entries(body.defaultEfforts)) {
					const norm = toDshEffortId(v);
					if (norm) cleaned[k] = norm;
				}
				patch.defaultEfforts = cleaned;
			}
			if (body.contextOverrides && typeof body.contextOverrides === "object") patch.contextOverrides = body.contextOverrides;
			await writeConfig(ctx, patch);
			refreshDiscovery(ctx);
			sendJson(res, 200, await buildSnapshot(ctx));
		});
		mount("/models/probe", "POST", async (req, res) => {
			const body = await readJsonBody(req);
			const modelId = String(body.modelId || "");
			if (!modelId) return sendJson(res, 400, { error: "缺少 modelId" });
			const probe = await runModelProbe(ctx, modelId, body.speedtest === true);
			const snap = await buildSnapshot(ctx);
			sendJson(res, 200, {
				ok: true,
				probe,
				probes: snap.probes,
				snapshot: snap
			});
		});
		mount("/models/probe-batch", "POST", async (req, res) => {
			const body = await readJsonBody(req);
			const snapBefore = await buildSnapshot(ctx);
			const mode = String(body.mode || "enabled");
			const targetIds = mode === "all" ? snapBefore.models.map((m) => m.id) : snapBefore.visibleModelIds;
			const speedtest = mode === "speedtest";
			for (const id of targetIds) await runModelProbe(ctx, id, speedtest);
			const snapAfter = await buildSnapshot(ctx);
			sendJson(res, 200, {
				ok: true,
				probes: snapAfter.probes,
				snapshot: snapAfter
			});
		});
		mount("/capabilities/save", "POST", async (req, res) => {
			const body = await readJsonBody(req);
			const patch = {};
			if (typeof body.showComposerCredits === "boolean") patch.showCreditsInMainUi = body.showComposerCredits;
			if (body.composerDockPosition === "dock" || body.composerDockPosition === "composer") patch.composerDockPosition = body.composerDockPosition;
			if (typeof body.pollIntervalSec === "number") patch.pollIntervalSec = Math.max(30, Math.round(body.pollIntervalSec));
			if (typeof body.sidebarPanelEnabled === "boolean") patch.sidebarPanelEnabled = body.sidebarPanelEnabled;
			if (body.iconStyle === "mono" || body.iconStyle === "color") patch.iconStyle = body.iconStyle;
			if (typeof body.autoCheckin === "boolean") patch.autoCheckin = body.autoCheckin;
			if (typeof body.autoClaimTasks === "boolean") patch.autoClaimTasks = body.autoClaimTasks;
			if (typeof body.poolFailoverEnabled === "boolean") patch.poolFailoverEnabled = body.poolFailoverEnabled;
			if (Array.isArray(body.poolOrderIds)) patch.poolOrderIds = body.poolOrderIds.map(String);
			await writeConfig(ctx, patch);
			sendJson(res, 200, await buildSnapshot(ctx));
		});
		mount("/pool/save", "POST", async (req, res) => {
			const body = await readJsonBody(req);
			const patch = {};
			if (typeof body.poolFailoverEnabled === "boolean") patch.poolFailoverEnabled = body.poolFailoverEnabled;
			if (typeof body.autoCheckin === "boolean") patch.autoCheckin = body.autoCheckin;
			if (typeof body.autoClaimTasks === "boolean") patch.autoClaimTasks = body.autoClaimTasks;
			if (Array.isArray(body.poolOrderIds)) patch.poolOrderIds = body.poolOrderIds.map(String);
			await writeConfig(ctx, patch);
			sendJson(res, 200, await buildSnapshot(ctx));
		});
		mount("/usage", "GET", async (_req, res) => {
			const cfg = await readConfig(ctx);
			const account = readAccounts(cfg).find((a) => a.id === cfg.activeAccountId) ?? readAccounts(cfg)[0];
			if (!account) return sendJson(res, 404, { error: "没有可用账号" });
			try {
				const value = await readUsage(credentialOf(account.session));
				sendJson(res, 200, {
					ok: true,
					usage: publicUsage(value),
					credits: await fetchBalances(account.session)
				});
			} catch (error) {
				sendJson(res, 400, { error: error?.message || String(error) });
			}
		});
		mount("/checkin", "POST", async (req, res) => {
			const body = await readJsonBody(req);
			try {
				const out = await checkinAccount(ctx, body.id || body.accountId, {
					inviteCode: body.inviteCode,
					claimTasks: body.tasks === true
				});
				const snapshot = await buildSnapshot(ctx, {
					detail: true,
					forceCredits: true
				});
				sendJson(res, 200, {
					ok: out.outcome !== "failed",
					...out,
					snapshot
				});
			} catch (error) {
				sendJson(res, 400, {
					error: error?.message || String(error),
					outcome: "failed"
				});
			}
		});
		mount("/tasks/claim", "POST", async (req, res) => {
			const body = await readJsonBody(req);
			const cfg = await readConfig(ctx);
			const account = readAccounts(cfg).find((a) => a.id === cfg.activeAccountId) ?? readAccounts(cfg)[0];
			if (!account) return sendJson(res, 404, { error: "没有可用账号" });
			try {
				const ob = await fetchOnboarding(account.session);
				const targetKey = typeof body.key === "string" && body.key ? body.key : void 0;
				const tasksObj = targetKey ? { [targetKey]: false } : ob?.tasks ?? {};
				const tasks = await claimAllTasks(account.session, tasksObj);
				clearAccountCreditCache(account.id);
				sendJson(res, 200, {
					ok: true,
					tasks,
					snapshot: await buildSnapshot(ctx, {
						detail: true,
						forceCredits: true
					})
				});
			} catch (error) {
				sendJson(res, 400, { error: error?.message || String(error) });
			}
		});
		mount("/invite/bind", "POST", async (req, res) => {
			const body = await readJsonBody(req);
			const cfg = await readConfig(ctx);
			const account = readAccounts(cfg).find((a) => a.id === cfg.activeAccountId) ?? readAccounts(cfg)[0];
			if (!account) return sendJson(res, 404, { error: "没有可用账号" });
			const code = _pure.normalizeInviteCode(String(body.inviteCode || body.code || ""));
			if (!code) return sendJson(res, 400, { error: "邀请码格式无效（6位字母/数字）" });
			const result = await bindInviteCode(account.session, code);
			clearAccountCreditCache(account.id);
			const snapshot = await buildSnapshot(ctx, {
				detail: true,
				forceCredits: true
			});
			sendJson(res, result.ok ? 200 : 400, {
				...result,
				snapshot
			});
		});
		mount("/logs", "GET", async (_req, res, url) => {
			const limit = Number(url.searchParams.get("limit")) || 200;
			sendJson(res, 200, {
				ok: true,
				lines: readLogs(limit)
			});
		});
		ctx.effect(() => () => {
			for (const dispose of disposers.splice(0)) dispose();
		});
	});
}

//#endregion
//#region src/index.ts
const name = LOOMY_PLUGIN_NAME;
const inject = ["llm", "settings"];
function settingsNamespaceOf(ctx) {
	return settingsNamespaceOf$1(ctx);
}
function apply(ctx, config) {
	log("apply", {
		version: "1.0.1",
		enabled: config?.enabled !== false
	});
	const adapter = createLoomyAdapter(ctx);
	const settingsNs = settingsNamespaceOf$1(ctx);
	const adapterHandle = ctx.llm.registerAdapter([LOOMY_PROVIDER], adapter);
	const providerHandle = ctx.llm.registerConfigurableProviders([{
		provider: LOOMY_PROVIDER,
		displayName: LOOMY_PROVIDER_NAME,
		settingsNs,
		settingsPath: [],
		declared: false
	}]);
	const discoveryHandle = ctx.llm.registerModelDiscovery(settingsNs, async (request) => {
		if (request?.provider && request.provider !== "loomy") return [];
		const cfg = await readConfig(ctx);
		if (cfg.enabled === false) return [];
		const caps = capabilitiesOf(cfg);
		const active = readAccounts(cfg).find((a) => a.id === cfg.activeAccountId) ?? readAccounts(cfg)[0];
		const models = await refreshModels(active?.session);
		const all = Object.values(models);
		return (cfg.enabledModelIds?.length ? all.filter((m) => cfg.enabledModelIds.includes(m.id)) : all).map((m) => {
			const id = String(m?.id ?? "");
			const modalities = (caps.imageModelIds.length ? caps.imageModelIds.includes(id) : Boolean(m?.capabilities?.input?.image)) ? ["text", "image"] : ["text"];
			const rawCtx = Number(m?.limit?.context ?? 0);
			const overrideCtx = caps.contextOverrides[id];
			const contextWindow = typeof overrideCtx === "number" && overrideCtx > 0 ? rawCtx > 0 ? Math.min(rawCtx, overrideCtx) : overrideCtx : rawCtx;
			const maxTokens = Number(m?.limit?.output ?? 0);
			return {
				id,
				name: String(m?.name || id),
				...contextWindow > 0 ? { contextWindow } : {},
				...maxTokens > 0 ? { maxTokens } : {},
				inputModalities: modalities
			};
		});
	});
	registerRoutes(ctx);
	const emitModelsUpdated = () => {
		try {
			ctx.emit?.("llm/models-updated", LOOMY_PROVIDER);
		} catch {}
	};
	const refresh = () => {
		refreshModels(void 0, true).then(() => emitModelsUpdated()).catch((error) => log("catalog refresh failed", error?.message ?? error));
	};
	refresh();
	const timer = setInterval(refresh, 6e5);
	timer.unref?.();
	ctx.on("loader/volatile-update", (event) => {
		const path = event?.path ?? event?.key ?? "";
		if (typeof path === "string" && (path.includes("account") || path.includes("enabled") || path.includes("model") || path.includes("Effort") || path.includes("context"))) refresh();
	});
	ctx.effect(() => () => {
		clearInterval(timer);
		adapterHandle?.dispose?.();
		providerHandle?.dispose?.();
		discoveryHandle?.dispose?.();
		log("disposed");
	});
}

//#endregion
export { Config, LOOMY_PLUGIN_NAME, LOOMY_PROVIDER, LOOMY_PROVIDER_NAME, accountFromSession, apply, createLoomyAdapter, inject, name, readAccounts, readConfig, registerRoutes, removeAccount, selectAccount, settingsNamespaceOf, upsertAccount, writeConfig };