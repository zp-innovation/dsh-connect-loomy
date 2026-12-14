// src/config.ts
import z from "@deepseek-ai/schemastery";
var accountSchema = z.object({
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
var Config = z.object({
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
  prioritizeExpiring: z.boolean().default(false).volatile(),
  poolOrderIds: z.array(z.string()).default([]).volatile(),
  trustedHosts: z.array(z.string()).default([]).volatile(),
  lastCatalog: z.array(z.any()).default([]).volatile(),
  enabledModelIds: z.array(z.string()).default([]).volatile(),
  modelOrder: z.array(z.string()).default([]).volatile(),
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
    prioritizeExpiring: cfg.prioritizeExpiring === true,
    poolOrderIds: Array.isArray(cfg.poolOrderIds) ? cfg.poolOrderIds : [],
    imageModelIds: Array.isArray(cfg.imageModelIds) ? cfg.imageModelIds : [],
    defaultEfforts: cfg.defaultEfforts && typeof cfg.defaultEfforts === "object" ? Object.fromEntries(
      Object.entries(cfg.defaultEfforts).filter(([, v]) => typeof v === "string" && v.trim() !== "").map(([k, v]) => {
        const norm = String(v).trim().toLowerCase();
        return [k, norm === "none" ? "off" : norm];
      })
    ) : {},
    contextOverrides: cfg.contextOverrides && typeof cfg.contextOverrides === "object" ? cfg.contextOverrides : {}
  };
}
function settingsNamespaceOf(ctx) {
  const c = ctx;
  const id = c?.fiber?.entry?.options?.id;
  if (typeof id === "string" && id) return id;
  try {
    const row = c?.settings?.describe?.()?.find?.((r) => String(r?.ns ?? "").includes("loomy"));
    if (typeof row?.ns === "string" && row.ns) return row.ns;
  } catch {
  }
  return "dsh-connect-loomy";
}
function publicAccount(account) {
  return { ...account, session: account.session ? "[redacted]" : "" };
}
function sortModelsByOrder(models, order) {
  const list = [...models];
  if (!Array.isArray(order) || order.length === 0) return list;
  const rank = /* @__PURE__ */ new Map();
  for (let i = 0; i < order.length; i++) {
    const key = String(order[i] ?? "").trim();
    if (key && !rank.has(key)) rank.set(key, i);
  }
  if (rank.size === 0) return list;
  return list.map((item, idx) => ({
    item,
    idx,
    rank: rank.has(item.id) ? rank.get(item.id) : Number.MAX_SAFE_INTEGER
  })).sort((a, b) => a.rank !== b.rank ? a.rank - b.rank : a.idx - b.idx).map((entry) => entry.item);
}

// src/constants.ts
var LOOMY_PLUGIN_NAME = "dsh-connect-loomy";
var LOOMY_PROVIDER = "loomy";
var LOOMY_PROVIDER_NAME = "Loomy \xB7 \u8BAF\u98DE\u805A\u5408";
var LOOMY_ROUTE_PREFIX = "/plugins/dsh-connect-loomy";
var LOOMY_CATALOG_TTL_MS = 10 * 6e4;

// src/adapter.ts
import { readFile } from "node:fs/promises";
import { requestImageDimensions } from "@deepseek-ai/dsh-attachment";
import {
  CONTEXT_WINDOW_EXCEEDED_CODE,
  EMPTY_RESPONSE_CODE,
  IMAGE_OFFLOAD_REQUIRED_CODE,
  LlmAdapter,
  LlmError,
  QUOTA_EXCEEDED_CODE,
  ReasoningEffortId,
  ToolCallId,
  isContextWindowExceededError,
  isQuotaExceededError,
  offloadedImageText,
  requestImageHandleText,
  requiredImageOffload,
  resolveImageAttachmentAccess,
  resolveRetryPolicy
} from "@deepseek-ai/dsh-llm";

// src/constants.mjs
var PROVIDER = "loomy";
var INTEGRATION_BASE = trim(process.env.LOOMY_POINTS_BASE_URL) || "https://loomyad.xunfei.cn";
var XFYUN_ACCOUNT_BASE = trim(process.env.LOOMY_ACCOUNT_BASE_URL) || "https://account.xfinfr.com";
var NPM = "@ai-sdk/openai-compatible";
var SESSION_TTL_MS = 14 * 24 * 36e5;
var CATALOG_TTL_MS = 10 * 6e4;
var USAGE_CACHE_TTL_MS = 6e4;
var USAGE_FAIL_TTL_MS = 5e3;
var USAGE_LEAD_POINTS = 1;
var LEDGER_PAGE_SIZE = 50;
var LEDGER_MAX_PAGES = 6;
var ERROR_CODES = Object.freeze({
  /** 429 · 可退避 · 换号有救 —— 限流 / 账号冷却，本地额度闸也归这一桶 */
  rateLimited: "rate_limited",
  /** 503 · 可重试 —— 连不上上游（断连 / 拒连 / DNS），是上游那边出事，不是请求的问题 */
  upstreamUnavailable: "upstream_unavailable",
  /** 504 · 可重试 —— 等到超时 / 流被截断，宿主该退避或换号，不是「业务错误」 */
  upstreamTimeout: "upstream_timeout"
});
var REQUEST_TIMEOUT_MS = 2e4;
var CHAT_TIMEOUT_MS = 3e5;
var FIRST_RESPONSE_GRACE_MS = 8e3;
var STREAM_HEARTBEAT_MS = 1e4;
var BEIJING_UTC_OFFSET_MS = 8 * 36e5;
var SIGN_ACCESS_KEY_ID = trim(process.env.LOOMY_XFYUN_ACCESS_KEY_ID) || "2thryby66wxi53sk";
var SIGN_ACCESS_KEY_SECRET = trim(process.env.LOOMY_XFYUN_ACCESS_KEY_SECRET) || "zsak6eadrbawz683wf5r3m2snrwj868r";
var APP_ID = trim(process.env.LOOMY_XFYUN_APP_ID) || "GM3LOOMY";
var CLIENT_MODEL_ID = "Web";
var CLIENT_DEVICE_ID = "web";
var CLIENT_UA = "Loomy|Desktop|Electron|macOS";
var CLIENT_VERSION = "1.0.1";
var LOOMY_CHAT_VERSION = "0.9.39";
function trim(v) {
  return typeof v === "string" ? v.trim().replace(/\/+$/, "") : "";
}

// src/pure.mjs
var INVITE_REWARD_POINTS = 5e3;
var _pure = {
  windowsOf,
  balanceLine,
  beijingCycleDate,
  beijingResetAt,
  beijingMidnightOf,
  quotaCoversCycle,
  parseCycle,
  dailyConsumedByCycle,
  mergeQuotaReadings,
  credentialOf,
  maskPhone,
  normalizePhone,
  normalizeCode,
  splitRateSuffix,
  isFreeModel,
  parseModels,
  modelShape,
  prefersTagFormat,
  rewriteImagesToTags,
  buildEscapedPath,
  signedHeaders,
  businessCode,
  upstreamMessage,
  isAuthErrorCode,
  ensureSuccess,
  looksLikeInsufficientPoints,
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
var round = (n) => Math.round(n * 100) / 100;
function num(value, fallback) {
  const n = typeof value === "string" && value.trim() !== "" ? Number(value.trim()) : Number(value);
  return Number.isFinite(n) ? n : fallback;
}
function windowsOf(pools, quota, now) {
  const permanent = Math.max(0, num(pools?.permanent, 0));
  const daily = Math.max(0, num(pools?.daily, 0));
  const total = num(pools?.total, permanent + daily);
  const windows = [];
  if (total <= 0) {
    windows.push({
      name: "\u4ECA\u65E5\u79EF\u5206",
      used: 100,
      display: "\u79EF\u5206\u5DF2\u8017\u5C3D",
      unit: "\u79EF\u5206",
      ...quota?.cycleDate ? { resetsAt: beijingResetAt(quota.cycleDate, now) } : {}
    });
    return windows;
  }
  const ceiling = num(quota?.value, void 0);
  if (quota?.known && ceiling !== void 0 && ceiling > 0) {
    const consumed = num(quota?.consumed, void 0) ?? Math.max(0, ceiling - daily);
    const used = round(Math.max(0, Math.min(100, 100 * Math.max(0, consumed) / ceiling)));
    windows.push({
      name: "\u4ECA\u65E5\u79EF\u5206",
      used,
      display: `${daily} / ${ceiling} \u79EF\u5206`,
      amount: Math.max(0, ceiling - daily),
      limit: ceiling,
      unit: "\u79EF\u5206",
      resetsAt: beijingResetAt(quota.cycleDate, now)
    });
  } else {
    windows.push({
      name: "\u4ECA\u65E5\u79EF\u5206",
      used: 0,
      aside: true,
      display: `${daily} \u79EF\u5206\u5269\u4F59\uFF08\u4ECA\u65E5\u4E0A\u9650\u672A\u77E5\uFF09`,
      unit: "\u79EF\u5206",
      ...quota?.cycleDate ? { resetsAt: beijingResetAt(quota.cycleDate, now) } : {}
    });
  }
  if (permanent > 0) {
    windows.push({
      name: "\u6C38\u4E45\u79EF\u5206",
      used: 0,
      aside: true,
      display: `${permanent} \u79EF\u5206`,
      unit: "\u79EF\u5206"
    });
  }
  return windows;
}
function balanceLine(total) {
  const n = num(total, 0);
  return `${Math.max(0, Math.round(n))} \u79EF\u5206`;
}
function beijingCycleDate(now) {
  return new Date(now + BEIJING_UTC_OFFSET_MS).toISOString().slice(0, 10);
}
function parseCycle(cycleDate) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(cycleDate ?? "").trim());
  if (!m) return void 0;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) - BEIJING_UTC_OFFSET_MS;
}
function beijingResetAt(cycleDate, now) {
  const parsed = parseCycle(cycleDate);
  const day = parsed !== void 0 ? parsed : beijingMidnightOf(now);
  let reset = day + 864e5 + 5 * 6e4;
  while (reset <= now) reset += 864e5;
  return new Date(reset).toISOString();
}
function beijingMidnightOf(now) {
  const d = new Date(now + BEIJING_UTC_OFFSET_MS);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - BEIJING_UTC_OFFSET_MS;
}
function quotaCoversCycle(cycleDate, now) {
  const parsed = parseCycle(cycleDate);
  if (parsed === void 0) return true;
  return parsed + 864e5 + 5 * 6e4 > now + 6e4;
}
function dailyConsumedByCycle(list, cycleDate) {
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
function mergeQuotaReadings(remembered, derived, now) {
  const remValue = num(remembered?.value, void 0);
  if (remValue !== void 0 && remValue > 0 && quotaCoversCycle(remembered?.cycleDate, now)) {
    return {
      value: remValue,
      cycleDate: remembered?.cycleDate ?? void 0,
      consumed: num(derived?.consumed, void 0),
      known: true,
      source: "checkin"
    };
  }
  const derValue = num(derived?.value, void 0);
  if (derValue !== void 0 && derValue > 0) {
    return {
      value: derValue,
      cycleDate: derived?.cycleDate ?? void 0,
      consumed: num(derived?.consumed, 0),
      known: true,
      source: "derived"
    };
  }
  return { value: void 0, cycleDate: void 0, consumed: void 0, known: false, source: "unknown" };
}
function credentialOf(auth) {
  if (typeof auth === "string") {
    const session = auth.trim();
    return session ? { session, accountId: "", uid: "", phone: "" } : null;
  }
  if (!auth || typeof auth !== "object") return null;
  if (typeof auth.access === "string" && auth.access.trim()) return fromRecord(auth);
  const candidates = [auth[PROVIDER], ...Object.values(auth)].filter(
    (v) => v && typeof v === "object" && typeof v.access === "string" && v.access.trim()
  );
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
function normalizePhone(raw) {
  const trimmed = String(raw ?? "").replace(/[\s-]/g, "").replace(/^\+86/, "");
  const digits = /^86\d{11}$/.test(trimmed) ? trimmed.slice(2) : trimmed;
  if (!/^1[3-9]\d{9}$/.test(digits)) throw Object.assign(new Error("\u8BF7\u586B\u5199 11 \u4F4D\u4E2D\u56FD\u5927\u9646\u624B\u673A\u53F7"), { status: 400 });
  return digits;
}
function normalizeCode(raw) {
  const trimmed = String(raw ?? "").trim();
  if (!/^\d{6}$/.test(trimmed)) throw Object.assign(new Error("\u8BF7\u586B\u5199 6 \u4F4D\u6570\u5B57\u9A8C\u8BC1\u7801"), { status: 400 });
  return trimmed;
}
function splitRateSuffix(name2) {
  const trimmed = String(name2 ?? "").trimEnd();
  const half = trimmed.endsWith(")");
  const full = trimmed.endsWith("\uFF09");
  if (!half && !full) return [trimmed, void 0];
  const open = trimmed.lastIndexOf(half ? "(" : "\uFF08");
  if (open < 0) return [trimmed, void 0];
  const inner = trimmed.slice(open + 1, trimmed.length - 1).trim();
  const digits = /^[xX]([\d.]+)$/.exec(inner)?.[1];
  if (!digits || !/\d/.test(digits)) return [trimmed, void 0];
  const body = trimmed.slice(0, open).trimEnd();
  return [body || trimmed, `x${digits}`];
}
function isFreeModel(displayName, rate) {
  const name2 = String(displayName ?? "");
  if (/免费/.test(name2)) return true;
  return typeof rate === "string" && /^x0(\.0+)?$/i.test(rate.trim());
}
function parseModels(payload) {
  const rows = Array.isArray(payload?.data) ? payload.data : Array.isArray(payload) ? payload : [];
  const out = [];
  for (const row of rows) {
    const id = typeof row?.id === "string" ? row.id.trim() : "";
    if (!id) continue;
    if (typeof row?.type === "string" && row.type !== "chat") continue;
    const caps = row?.capabilities && typeof row.capabilities === "object" ? row.capabilities : void 0;
    if (Array.isArray(caps?.output_modalities) && !hasModality(caps.output_modalities, "text")) continue;
    const [name2, rate] = splitRateSuffix(typeof row?.name === "string" && row.name.trim() ? row.name : id);
    const efforts = Array.isArray(row?.reasoning_efforts) ? row.reasoning_efforts.filter((e) => typeof e === "string" && e.trim() !== "") : [];
    out.push({
      id,
      name: name2 || id,
      context: positive(row?.context_length) ?? positive(row?.context_window) ?? positive(row?.max_input_tokens),
      output: positive(row?.max_output_tokens) ?? positive(row?.max_completion_tokens),
      reasoning: caps?.reasoning === true || efforts.length > 0,
      toolCall: caps?.function_calling !== false,
      images: caps?.vision === true || hasModality(caps?.input_modalities, "image"),
      video: hasModality(caps?.input_modalities, "video"),
      efforts,
      defaultEffort: typeof row?.default_reasoning_effort === "string" ? row.default_reasoning_effort : void 0,
      rate,
      free: isFreeModel(row?.name, rate)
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
function modelShape(m, base = {}) {
  const efforts = m.efforts ?? [];
  const shape = {
    ...base,
    id: m.id,
    name: m.name || m.id,
    api: { id: m.id, url: base?.api?.url, npm: base?.api?.npm },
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
      input: { text: true, image: !!m.images, audio: false, video: !!m.video, pdf: false },
      output: { text: true, image: false, audio: false, video: false, pdf: false },
      interleaved: false
    },
    variants: m.reasoning ? Object.fromEntries((efforts.length ? efforts : ["low", "medium", "high"]).map((e) => [e, {}])) : {}
  };
  if (typeof m.defaultEffort === "string" && m.defaultEffort.trim()) shape.defaultEffort = m.defaultEffort.trim();
  if (m.rate) shape.rate = m.rate;
  shape.free = m.free === true;
  return shape;
}
function prefersTagFormat(modelId) {
  const id = String(modelId ?? "").trim().toLowerCase();
  if (!id) return false;
  const bare = id.slice(id.lastIndexOf("/") + 1);
  return [bare, id].some((name2) => TAG_FORMAT_MODELS.some((re) => re.test(name2)));
}
var TAG_FORMAT_MODELS = [
  /minimax/,
  // MiniMax-M3 → spark
  /qwen-?3\.8-?max/,
  // qwen-3.8-max → spark
  /qwen-?3\.8-?flash/,
  // qwen3.8-flash → dashscope
  /kimi/,
  // Kimi-k2.6 → spark
  /spark-/,
  // spark-x2.6 → spark（讯飞自研）
  /^auto$/
  // 路由可能落到 spark —— 标记形态全模型都 200，统一按标记发
];
function tagOfBlock(block) {
  if (!block || block.type !== "image_url") return null;
  const url = block?.image_url?.url;
  if (typeof url !== "string" || !url.startsWith("data:")) return null;
  const comma = url.indexOf(",");
  if (comma < 0) return null;
  return `<image_base64>${url.slice(comma + 1)}</image_base64>`;
}
function rewriteImagesToTags(body) {
  const messages = Array.isArray(body?.messages) ? body.messages : null;
  if (!messages) return body;
  const convertible = messages.some(
    (msg) => Array.isArray(msg?.content) && msg.content.some((b) => tagOfBlock(b) !== null)
  );
  if (!convertible) return body;
  const next = JSON.parse(JSON.stringify(body));
  for (const message of next.messages) {
    if (!Array.isArray(message?.content)) continue;
    const content = message.content;
    for (let index = content.length - 1; index >= 0; index--) {
      const tag = tagOfBlock(content[index]);
      if (tag === null) continue;
      content.splice(index, 1);
      const previous = index > 0 ? content[index - 1] : null;
      if (previous?.type === "text" && typeof previous.text === "string") {
        previous.text += `
${tag}`;
      } else if (content[index]?.type === "text" && typeof content[index].text === "string") {
        content[index].text = `${tag}
${content[index].text}`;
      } else {
        content.splice(index, 0, { type: "text", text: tag });
      }
    }
  }
  return next;
}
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
function signedHeaders(method, path3, bodyString, secrets2) {
  const md5 = bodyString ? secrets2.md5Base64(bodyString) : "";
  const date = secrets2.utcnow();
  const nonce = secrets2.uuid();
  const stringToSign = [
    String(method).toUpperCase(),
    buildEscapedPath(path3),
    "",
    md5,
    "application/json",
    date,
    nonce,
    "",
    ""
  ].join("\n");
  const signature = secrets2.hmacSha1Base64(secrets2.accessKeySecret, stringToSign);
  const headers = {
    Authorization: `account ${secrets2.accessKeyId}:${signature}`,
    Date: date,
    Nonce: nonce
  };
  if (md5) headers["Content-MD5"] = md5;
  return headers;
}
function businessCode(payload) {
  return typeof payload?.code === "string" ? payload.code.trim() : "";
}
function upstreamMessage(payload) {
  const text = payload?.desc ?? payload?.message ?? payload?.msg;
  return typeof text === "string" ? text.trim() : "";
}
function isAuthErrorCode(code) {
  return ["020002", "100002"].includes(code);
}
function ensureSuccess(payload, what) {
  const code = businessCode(payload);
  if (code === "000000") return;
  const message = upstreamMessage(payload);
  const detail = message ? `${what}\uFF1A${message}` : `${what}\u5931\u8D25\uFF08\u4E0A\u6E38 code=${code || "\u65E0"}\uFF09`;
  if (isAuthErrorCode(code)) throw Object.assign(new Error(detail), { signIn: "expired", status: 401 });
  throw Object.assign(new Error(detail), { status: 502 });
}
function looksLikeInsufficientPoints(text) {
  const t = String(text ?? "");
  return /积分余额不足|积分不足|余额不足，请获取积分|请获取积分后再试/.test(t);
}
function checkinOutcome(raw) {
  if (raw?.ok === false) {
    return { outcome: "failed", message: raw.message || "\u6BCF\u65E5\u989D\u5EA6\u5237\u65B0\u5931\u8D25" };
  }
  if (raw?.alreadyProcessed === true) {
    const quota2 = num(raw?.dailyQuota, void 0);
    const balance2 = num(raw?.dailyBalance, void 0);
    return {
      outcome: "done",
      message: quota2 === void 0 ? "\u4ECA\u65E5\u989D\u5EA6\u5DF2\u5237\u65B0" : `\u4ECA\u65E5\u989D\u5EA6\u5DF2\u5237\u65B0\uFF08${balance2 ?? 0}/${quota2} \u79EF\u5206\uFF09`
    };
  }
  const quota = num(raw?.dailyQuota, void 0);
  const consumed = num(raw?.dailyConsumed, void 0);
  const balance = num(raw?.dailyBalance, void 0);
  const credit = quota !== void 0 && consumed !== void 0 ? Math.max(0, quota - consumed) : balance ?? quota ?? 0;
  return {
    outcome: "claimed",
    credit,
    message: `\u6BCF\u65E5\u8D60\u9001\u989D\u5EA6\u5DF2\u5237\u65B0\uFF08+${credit} \u79EF\u5206\uFF09`
  };
}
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
    first_message: "\u53D1\u9001\u7B2C\u4E00\u6761\u6D88\u606F",
    pick_skill: "\u9009\u62E9\u4E00\u4E2A\u6280\u80FD",
    generate_ppt: "\u751F\u6210\u7B2C\u4E00\u4EFD PPT",
    set_schedule: "\u8BBE\u7F6E\u5B9A\u65F6\u4EFB\u52A1",
    install_skill: "\u5B89\u88C5\u4E00\u4E2A\u6280\u80FD",
    configure_remote: "\u914D\u7F6E\u8FDC\u7A0B\u63A7\u5236",
    create_soul: "\u521B\u5EFA\u7B2C\u4E00\u4E2A\u642D\u5B50",
    share_soul: "\u5206\u4EAB\u642D\u5B50\u7ED9\u670B\u53CB"
  };
}
function normalizeTasks(raw) {
  const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const out = {};
  for (const key of Object.keys(onboardingPoints())) out[key] = src[key] === true;
  return out;
}
function earnedPoints(tasks) {
  const points2 = onboardingPoints();
  let sum = 0;
  for (const [key, value] of Object.entries(points2)) if (tasks?.[key] === true) sum += value;
  return sum;
}
function pendingTasks(tasks) {
  const points2 = onboardingPoints();
  const titles = onboardingTitles();
  return Object.entries(points2).filter(([key]) => tasks?.[key] !== true).map(([key, value]) => ({ key, points: value, title: titles[key] })).sort((a, b) => b.points - a.points);
}
function onboardingWindow(tasks, total) {
  const points2 = onboardingPoints();
  const earned = earnedPoints(tasks);
  const cap = Number.isFinite(total) && total > 0 ? total : Object.values(points2).reduce((a, b) => a + b, 0);
  const left = Math.max(0, cap - earned);
  if (left <= 0) return null;
  const pending = pendingTasks(tasks).length;
  return {
    name: "\u65B0\u624B\u4EFB\u52A1",
    used: 0,
    aside: true,
    display: `\u53EF\u9886 ${left} \u79EF\u5206\uFF08${pending} \u9879\u5F85\u5B8C\u6210\uFF09`,
    unit: "\u79EF\u5206"
  };
}
function normalizeInviteCode(raw) {
  const code = String(raw ?? "").trim().toUpperCase();
  if (!code) return "";
  if (!/^[A-Z0-9]{4,16}$/.test(code)) return "";
  return code;
}
function pickInviteCode(candidates, selfCode) {
  const usable = (Array.isArray(candidates) ? candidates : []).filter(
    (x) => x && typeof x.code === "string" && x.code && x.code !== selfCode && (x.status === "" || x.status === "active") && (x.maxUses <= 0 || x.usedCount < x.maxUses)
  );
  if (!usable.length) return void 0;
  return usable.sort((a, b) => a.usedCount - b.usedCount || a.code.localeCompare(b.code))[0];
}

// src/crypto.mjs
import { createHash, createHmac, randomUUID } from "node:crypto";
var secrets = {
  accessKeyId: SIGN_ACCESS_KEY_ID,
  accessKeySecret: SIGN_ACCESS_KEY_SECRET,
  md5Base64: (text) => createHash("md5").update(text, "utf8").digest("base64"),
  hmacSha1Base64: (key, text) => createHmac("sha1", key).update(text, "utf8").digest("base64"),
  utcnow: () => (/* @__PURE__ */ new Date()).toUTCString(),
  uuid: () => randomUUID()
};
function traceId() {
  return randomUUID().replace(/-/g, "");
}

// src/transport.mjs
import { createRequire } from "node:module";
var NATIVE_FETCH = globalThis.fetch;
var TRANSIENT_NET_CODES = /* @__PURE__ */ new Set([
  "ECONNRESET",
  "ECONNREFUSED",
  "ETIMEDOUT",
  "EPIPE",
  "ENOTFOUND",
  "EAI_AGAIN",
  "UND_ERR_SOCKET",
  "UND_ERR_CONNECT_TIMEOUT",
  "UND_ERR_HEADERS_TIMEOUT",
  "UND_ERR_BODY_TIMEOUT"
]);
var TIMEOUT_CODES = /* @__PURE__ */ new Set([
  "ETIMEDOUT",
  "ABORT_ERR",
  "UND_ERR_CONNECT_TIMEOUT",
  "UND_ERR_HEADERS_TIMEOUT",
  "UND_ERR_BODY_TIMEOUT"
]);
function loadUndici() {
  try {
    const req = createRequire(import.meta.url);
    return req("undici");
  } catch {
    try {
      const req = createRequire("C:\\Users\\Administrator\\AppData\\Local\\Programs\\DSH NEXT\\resources\\app.asar\\package.json");
      return req("undici");
    } catch {
      return void 0;
    }
  }
}
var sharedAgent;
var agentClosed = false;
function getAgent() {
  if (sharedAgent && !agentClosed) return sharedAgent;
  const undici = loadUndici();
  if (!undici?.EnvHttpProxyAgent || !undici?.fetch) return void 0;
  agentClosed = false;
  sharedAgent = new undici.EnvHttpProxyAgent({
    keepAliveTimeout: 3e4,
    keepAliveMaxTimeout: 12e4,
    connectTimeout: 15e3,
    headersTimeout: 24e4,
    bodyTimeout: 0,
    connections: 16
  });
  return sharedAgent;
}
async function closeTransport() {
  const agent = sharedAgent;
  sharedAgent = void 0;
  agentClosed = true;
  if (agent && typeof agent.close === "function") {
    try {
      await agent.close();
    } catch {
    }
  }
}
function transportFetch(input, init) {
  if (globalThis.fetch !== NATIVE_FETCH) {
    return globalThis.fetch(input, init);
  }
  const agent = getAgent();
  const undici = agent ? loadUndici() : void 0;
  if (agent && undici?.fetch) {
    return undici.fetch(input, { ...init ?? {}, dispatcher: agent });
  }
  return NATIVE_FETCH(input, init);
}
function isTimeoutError(error) {
  if (!error || typeof error !== "object") return false;
  const name2 = typeof error.name === "string" ? error.name : "";
  const code = typeof error.code === "string" ? error.code : typeof error.cause?.code === "string" ? error.cause.code : "";
  if (name2 === "TimeoutError" || TIMEOUT_CODES.has(code)) return true;
  const msg = String(error.message ?? "") + " " + String(error.cause?.message ?? "");
  return /timed?s*out|timeout/i.test(msg);
}
function isTransientNetworkError(error) {
  if (!error || typeof error !== "object") return false;
  const code = typeof error.code === "string" ? error.code : typeof error.cause?.code === "string" ? error.cause.code : "";
  if (TRANSIENT_NET_CODES.has(code)) return true;
  const msg = String(error.message ?? "") + " " + String(error.cause?.message ?? "");
  return /ECONNRESET|EPIPE|socket hang up|other side closed|UND_ERR_SOCKET|fetch failed|reset before headers|premature close/i.test(msg);
}
function fuseSignals(callerSignal, timeoutMs) {
  const timeoutController = new AbortController();
  let timedOut = false;
  const timer = Number.isFinite(timeoutMs) && timeoutMs > 0 ? setTimeout(() => {
    timedOut = true;
    timeoutController.abort(Object.assign(new Error(`Request timed out after ${timeoutMs}ms`), { name: "TimeoutError" }));
  }, timeoutMs) : void 0;
  timer?.unref?.();
  const signal = callerSignal ? AbortSignal.any([callerSignal, timeoutController.signal]) : timeoutController.signal;
  return {
    signal,
    isTimedOut: () => timedOut,
    dispose: () => {
      if (timer !== void 0) clearTimeout(timer);
    }
  };
}
function sleepAbortable(ms, signal) {
  if (!(ms > 0)) return Promise.resolve(true);
  if (signal?.aborted) return Promise.resolve(false);
  return new Promise((resolve) => {
    const onAbort = () => {
      clearTimeout(timer);
      resolve(false);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve(true);
    }, ms);
    timer?.unref?.();
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

// src/api.mjs
var {
  businessCode: businessCode2,
  dailyConsumedByCycle: dailyConsumedByCycle2,
  ensureSuccess: ensureSuccess2,
  isAuthErrorCode: isAuthErrorCode2,
  looksLikeInsufficientPoints: looksLikeInsufficientPoints2,
  normalizeCode: normalizeCode2,
  normalizePhone: normalizePhone2,
  parseModels: parseModels2,
  signedHeaders: signedHeaders2
} = _pure;
function integrationHeaders(session) {
  return { token: session, Authorization: `Bearer ${session}`, "user-agent": CLIENT_UA };
}
async function tokenRequest(method, pathAndQuery, session, body, what, fetcher = transportFetch, options = {}) {
  const maxTransient = options.transientRetry === false ? 0 : 2;
  let authRetried = false;
  let transientCount = 0;
  for (; ; ) {
    try {
      return await tokenOnce(method, pathAndQuery, session, body, what, fetcher, options.signal);
    } catch (error) {
      if (options.signal?.aborted) throw error;
      if (error?.signIn === "expired" && options.authRetry !== false && !authRetried) {
        authRetried = true;
        const ok = await sleepAbortable(AUTH_RETRY_DELAY_MS, options.signal);
        if (!ok) throw error;
        continue;
      }
      const isTransient = error?.status === 503 || error?.status === 504 || error?.status === 429;
      if (isTransient && transientCount < maxTransient) {
        transientCount += 1;
        const delayMs = transientCount === 1 ? 180 : 420;
        const ok = await sleepAbortable(delayMs, options.signal);
        if (!ok) throw error;
        continue;
      }
      throw error;
    }
  }
}
async function tokenOnce(method, pathAndQuery, session, body, what, fetcher = transportFetch, callerSignal) {
  const headers = { ...integrationHeaders(assertSession(session)), Accept: "application/json" };
  let payload;
  if (body !== void 0) headers["Content-Type"] = "application/json";
  if (body !== void 0) payload = JSON.stringify(body);
  const fused = fuseSignals(callerSignal, REQUEST_TIMEOUT_MS);
  let res;
  try {
    res = await fetcher(`${INTEGRATION_BASE}${pathAndQuery}`, {
      method,
      headers,
      ...payload === void 0 ? {} : { body: payload },
      signal: fused.signal
    });
  } catch (error) {
    if (callerSignal?.aborted && !fused.isTimedOut()) throw error;
    throw networkError(what, error, fused.isTimedOut());
  } finally {
    fused.dispose();
  }
  const json = await readJson(res);
  if (!res.ok) {
    const message = json === null ? "" : businessMessage(json);
    if (json !== null && isAuthErrorCode2(businessCode2(json))) throw signInExpired(message || `${what}\uFF1A\u767B\u5F55\u5DF2\u5931\u6548`);
    throw httpError(res.status, `${what}\u8FD4\u56DE HTTP ${res.status}${message ? `\uFF1A${message}` : ""}`);
  }
  if (json === null) throw httpError(502, `${what}\u5931\u8D25\uFF1A\u54CD\u5E94\u4E0D\u662F JSON`);
  ensureSuccess2(json, what);
  return unwrap(json);
}
function unwrap(json) {
  return json?.data?.data ?? json?.data ?? {};
}
function businessMessage(json) {
  const t = json?.desc ?? json?.message ?? json?.msg;
  return typeof t === "string" ? t.trim() : "";
}
function assertSession(session) {
  const s = typeof session === "string" ? session.trim() : "";
  if (!s) throw signInExpired("Loomy \u8D26\u53F7\u7F3A\u5C11 session\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55");
  return s;
}
function signInExpired(message) {
  return Object.assign(new Error(message), { signIn: "expired", status: 401 });
}
function httpError(status, message, code) {
  const error = Object.assign(new Error(message), { status });
  if (code) error.code = code;
  return error;
}
function networkError(what, error, forceTimedOut = false) {
  const detail = String(error?.message ?? error);
  const timedOut = forceTimedOut || error?.name === "AbortError" || isTimeoutError(error);
  return timedOut ? httpError(
    504,
    `${what}\u8D85\u65F6\uFF1A${REQUEST_TIMEOUT_MS / 1e3} \u79D2\u5185\u6CA1\u6709\u54CD\u5E94\uFF08${detail}\uFF09`,
    ERROR_CODES.upstreamTimeout
  ) : httpError(503, `${what}\u8FDE\u4E0D\u4E0A\u4E0A\u6E38\uFF08${detail}\uFF09`, ERROR_CODES.upstreamUnavailable);
}
var AUTH_RETRY_DELAY_MS = 400;
var sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function readJson(res) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}
async function fetchBalances(session, fetcher = transportFetch) {
  const data = await tokenRequest("GET", "/api/v1/points/balance", session, void 0, "\u79EF\u5206\u67E5\u8BE2", fetcher);
  const permanent = readNum(data.balance);
  if (permanent === void 0) return null;
  const daily = readNum(data.dailyBalance) ?? 0;
  const total = readNum(data.availableBalance) ?? permanent + daily;
  return { permanent, daily, total };
}
async function fetchDailyLedger(session, cycleDate, fetcher = transportFetch) {
  const dateOf = (r) => typeof r?.dailyCycleDate === "string" ? r.dailyCycleDate.trim() : "";
  const isDailyDebit = (r) => r?.direction === "debit" && r?.consumeSource === "daily";
  let rows = [];
  let total = 0;
  let complete = false;
  for (let page = 1; page <= LEDGER_MAX_PAGES; page++) {
    const data = await tokenRequest(
      "GET",
      `/api/v1/points/records?pageNo=${page}&pageSize=${LEDGER_PAGE_SIZE}&recordType=all`,
      session,
      void 0,
      "\u79EF\u5206\u6D41\u6C34\u67E5\u8BE2",
      fetcher
    );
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
  if (!complete) return { partial: true, consumed: 0, latestCycle: void 0 };
  const consumed = dailyConsumedByCycle2(rows, cycleDate);
  const cycles = /* @__PURE__ */ new Set();
  for (const r of rows) {
    if (r?.consumeSource === "daily" && typeof r.dailyCycleDate === "string" && r.dailyCycleDate.trim()) {
      cycles.add(r.dailyCycleDate.trim());
    }
  }
  const latestCycle = cycles.size ? [...cycles].sort().at(-1) : void 0;
  return { partial: false, consumed, latestCycle, today: latestCycle === cycleDate };
}
async function claimDailyQuota(session, options = {}) {
  const { fetcher = transportFetch, inviteCode, deviceId } = options;
  const body = {};
  if (inviteCode) body.inviteCode = String(inviteCode).trim();
  if (body.inviteCode && deviceId) body.deviceId = String(deviceId);
  try {
    const data = await tokenRequest("POST", "/api/v1/points/first-login", session, body, "\u6BCF\u65E5\u7B7E\u5230", fetcher);
    return {
      ok: true,
      alreadyProcessed: data?.alreadyProcessed === true,
      dailyQuota: readNum(data?.dailyQuota),
      dailyBalance: readNum(data?.dailyBalance),
      dailyConsumed: readNum(data?.dailyConsumed),
      dailyCycleDate: typeof data?.dailyCycleDate === "string" ? data.dailyCycleDate.trim() : void 0
    };
  } catch (error) {
    return { ok: false, message: String(error?.message ?? error).slice(0, 300) };
  }
}
async function fetchModels(session, fetcher = transportFetch) {
  const headers = integrationHeaders(assertSession(session));
  let json = await rawGet(`${INTEGRATION_BASE}/api/v1/models`, headers, fetcher);
  if (json === null || !json.ok && (json.status === 503 || json.status === 504 || json.status === 429)) {
    await sleep(250);
    json = await rawGet(`${INTEGRATION_BASE}/api/v1/models`, headers, fetcher);
  }
  if (json === null || !json.ok) {
    const status = json?.status && json.status >= 400 ? json.status : 503;
    throw httpError(status, `\u6A21\u578B\u76EE\u5F55\u67E5\u8BE2\u5931\u8D25${json?.message ? `\uFF1A${json.message}` : ""}`);
  }
  const models = parseModels2(json.body);
  if (!models.length) throw httpError(502, "Loomy \u6A21\u578B\u76EE\u5F55\u4E3A\u7A7A\u6216\u683C\u5F0F\u4E0D\u8BA4\u8BC6");
  return models;
}
function readNum(value) {
  const n = typeof value === "string" ? Number(value.trim()) : Number(value);
  return Number.isFinite(n) ? n : void 0;
}
function clientBase() {
  return {
    appid: APP_ID,
    modelid: CLIENT_MODEL_ID,
    version: CLIENT_VERSION,
    devid: CLIENT_DEVICE_ID,
    ua: CLIENT_UA,
    traceid: traceId()
  };
}
async function signedPost(path3, param, what, fetcher = transportFetch) {
  const body = JSON.stringify({ base: clientBase(), param });
  const headers = {
    ...signedHeaders2("POST", path3, body, secrets),
    "Content-Type": "application/json",
    // 签名只覆盖 method/path/digest/content-type/date/nonce，UA 不在签名内；
    // 但出站请求仍必须带官方客户端 UA（见 constants.mjs 的 CLIENT_UA）。
    "user-agent": CLIENT_UA
  };
  const fused = fuseSignals(void 0, REQUEST_TIMEOUT_MS);
  let res;
  try {
    res = await fetcher(`${XFYUN_ACCOUNT_BASE}${path3}`, { method: "POST", headers, body, signal: fused.signal });
  } catch (error) {
    throw networkError(what, error, fused.isTimedOut());
  } finally {
    fused.dispose();
  }
  const json = await readJson(res);
  if (!res.ok) throw httpError(res.status, `${what}\u8FD4\u56DE HTTP ${res.status}`);
  ensureSuccess2(json ?? {}, what);
  return json ?? {};
}
async function sendSmsCode(phone, fetcher = transportFetch) {
  const payload = await signedPost("/login/phone/sendMsgCode", { ccode: "86", phone: normalizePhone2(phone), expire: 300 }, "\u53D1\u9001\u9A8C\u8BC1\u7801", fetcher);
  const msgid = pickMsgid(payload);
  if (!msgid) throw httpError(502, "\u9A8C\u8BC1\u7801\u5DF2\u53D1\u51FA\u4F46\u4E0A\u6E38\u6CA1\u6709\u8FD4\u56DE msgid");
  return msgid;
}
async function loginBySmsCode(phone, code, msgid, fetcher = transportFetch) {
  const payload = await signedPost(
    "/login/phone/checkCode",
    { ccode: "86", phone: normalizePhone2(phone), mcode: normalizeCode2(code), msgid, expire: 14 * 24 * 3600 },
    "\u767B\u5F55",
    fetcher
  );
  const data = payload?.data ?? {};
  const session = typeof data.session === "string" ? data.session.trim() : "";
  const userid = typeof data.userid === "string" ? data.userid.trim() : "";
  if (!session) throw httpError(502, "\u767B\u5F55\u6210\u529F\u4F46\u4E0A\u6E38\u6CA1\u6709\u8FD4\u56DE session");
  return { session, userid };
}
function pickMsgid(payload) {
  for (const v of [payload?.data?.msgid, payload?.data?.msgId, payload?.data?.data?.msgid, payload?.data?.data?.msgId]) {
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return "";
}
async function rawGet(url, headers, fetcher) {
  const fused = fuseSignals(void 0, REQUEST_TIMEOUT_MS);
  try {
    const res = await fetcher(url, { method: "GET", headers, signal: fused.signal });
    const body = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, body };
  } catch {
    return null;
  } finally {
    fused.dispose();
  }
}
async function fetchOnboarding(session, fetcher = transportFetch) {
  const data = await tokenRequest("GET", "/api/v1/onboarding/tasks", session, void 0, "\u65B0\u624B\u4EFB\u52A1\u67E5\u8BE2", fetcher);
  return {
    tasks: _pure.normalizeTasks(data?.tasks),
    earned: readNum(data?.earned) ?? _pure.earnedPoints(_pure.normalizeTasks(data?.tasks)),
    total: readNum(data?.total)
  };
}
async function completeTask(session, key, fetcher = transportFetch) {
  try {
    const data = await tokenRequest(
      "POST",
      "/api/v1/onboarding/tasks/complete",
      session,
      { key },
      "\u65B0\u624B\u4EFB\u52A1\u9886\u53D6",
      fetcher
    );
    return {
      ok: true,
      alreadyCompleted: data?.alreadyCompleted === true,
      balance: readNum(data?.balance)
    };
  } catch (error) {
    return { ok: false, message: String(error?.message ?? error).slice(0, 200) };
  }
}
async function claimAllTasks(session, tasks, fetcher = transportFetch) {
  const pending = _pure.pendingTasks(tasks ?? {});
  const claimed = [];
  const failed = [];
  for (const item of pending) {
    const r = await completeTask(session, item.key, fetcher);
    if (r.ok) claimed.push({ ...item, alreadyCompleted: r.alreadyCompleted });
    else failed.push({ ...item, message: r.message });
  }
  return { claimed, failed };
}
async function fetchInviteCodes(session, fetcher = transportFetch) {
  const data = await tokenRequest("GET", "/api/v1/invitation-codes", session, void 0, "\u9080\u8BF7\u7801\u67E5\u8BE2", fetcher);
  const list = Array.isArray(data?.list) ? data.list : [];
  return list.map((x) => ({
    code: typeof x?.inviteCode === "string" ? x.inviteCode.trim() : "",
    usedCount: readNum(x?.usedCount) ?? 0,
    maxUses: readNum(x?.maxUses) ?? 0,
    status: typeof x?.status === "string" ? x.status.trim() : ""
  })).filter((x) => x.code);
}
async function fetchActivation(session, fetcher = transportFetch) {
  const data = await tokenRequest("GET", "/api/v1/points/activation", session, void 0, "\u9080\u8BF7\u72B6\u6001\u67E5\u8BE2", fetcher);
  return { activated: data?.activated === true };
}
async function bindInviteCode(session, inviteCode, deviceId, fetcher = transportFetch) {
  const code = String(inviteCode ?? "").trim();
  if (!code) return { ok: false, message: "\u7F3A\u5C11\u9080\u8BF7\u7801" };
  const body = { inviteCode: code };
  if (deviceId) body.deviceId = String(deviceId);
  try {
    const data = await tokenRequest("POST", "/api/v1/points/activation", session, body, "\u9080\u8BF7\u7801\u7ED1\u5B9A", fetcher);
    return {
      ok: true,
      activated: data?.activated === true,
      alreadyActivated: data?.alreadyActivated === true
    };
  } catch (error) {
    return { ok: false, message: String(error?.message ?? error).slice(0, 200) };
  }
}

// src/signin.mjs
var SUSPECT_TTL_MS = 30 * 6e4;
var CONFIRM_GAP_MS = 15e3;
var suspects = /* @__PURE__ */ new Map();
function noteAuthFailure(session, now = Date.now()) {
  const key = typeof session === "string" ? session : "";
  if (!key) return "expired";
  const prev = suspects.get(key);
  if (!prev || now - prev.firstAt > SUSPECT_TTL_MS) {
    suspects.set(key, { firstAt: now, count: 1 });
    return "suspected";
  }
  prev.count += 1;
  if (now - prev.firstAt >= CONFIRM_GAP_MS) {
    suspects.delete(key);
    return "expired";
  }
  return "suspected";
}
function noteSignedIn(session) {
  const key = typeof session === "string" ? session : "";
  if (key) suspects.delete(key);
}

// src/usage.mjs
var { beijingCycleDate: beijingCycleDate2, beijingMidnightOf: beijingMidnightOf2 } = _pure;
var points = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0;
};
var cache = /* @__PURE__ */ new Map();
async function readUsage(credential, { now = Date.now(), fetcher = fetch } = {}) {
  const key = credential.session;
  const hit = cache.get(key);
  if (hit && now - hit.at < (hit.value?.error ? USAGE_FAIL_TTL_MS : USAGE_CACHE_TTL_MS)) {
    return hit.value;
  }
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
      if (verdict !== "expired") {
        suspected = { status: error?.status ?? null, at: now, message };
      }
    }
    value = {
      error: message,
      windows: [],
      ...signIn ? { signIn } : {},
      ...suspected ? { _suspectedAuth: suspected } : {}
    };
  }
  cache.set(key, { at: now, value });
  return value;
}
async function compute(credential, now, fetcher) {
  const pools = await fetchBalances(credential.session, fetcher);
  noteSignedIn(credential.session);
  if (!pools) {
    return { error: "\u79EF\u5206\u8BFB\u6570\u5F02\u5E38\uFF08\u4E0A\u6E38\u6CA1\u6709\u8FD4\u56DE balance\uFF09", windows: [], signIn: "kept" };
  }
  const cycleDate = beijingCycleDate2(now);
  const remembered = { value: credential.dailyQuota, cycleDate: credential.dailyCycleDate };
  const covered = _pure.quotaCoversCycle(credential.dailyCycleDate, now);
  let derived;
  if (!covered || !(credential.dailyQuota > 0)) {
    try {
      const ledger = await fetchDailyLedger(credential.session, cycleDate, fetcher);
      if (!ledger.partial && (ledger.today || pools.daily > 0)) {
        const value = pools.daily + ledger.consumed;
        if (value > 0) {
          derived = { value, cycleDate, consumed: ledger.consumed, source: "derived" };
        }
      }
    } catch {
      derived = void 0;
    }
  }
  const quota = _pure.mergeQuotaReadings(remembered, derived, now);
  const permanent = points(pools.permanent);
  const daily = points(pools.daily);
  const total = points(pools.total ?? permanent + daily);
  return {
    ...credential.accountId || credential.phone ? { user: credential.accountId || credential.phone } : {},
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
    unit: "\u79EF\u5206",
    credits: [
      { name: "\u6C38\u4E45\u79EF\u5206", remain: permanent, unit: "\u79EF\u5206" },
      // remain=0 的行前端本来就不进倒计时（remain<=0 排除），expireAt 带不带无妨。
      // unit 必填：组徽 compact 判定 amountsOf 只认「行上有 unit 且非 '%'」才把 remain
      // 相加成「即将过期 N 积分」；缺 unit 的行退化成「N 份」。弹层行同样显示单位。
      { name: "\u6BCF\u65E5\u8D60\u9001\u79EF\u5206", remain: daily, unit: "\u79EF\u5206", expireAt: beijingMidnightOf2(now) + 864e5 }
    ],
    signIn: "kept",
    // 内部字段，交给 index.mjs 决定要不要写回凭据；
    // _windows 不进 publicUsage() 的公开对象，只给同进程的热路径用
    _quota: quota,
    _windows: _pure.windowsOf(pools, quota, now)
  };
}
function quotaToRemember(value, credential, now = Date.now()) {
  const quota = value?._quota;
  if (!quota?.known || !(quota.value > 0)) return void 0;
  if (!quota.cycleDate) return void 0;
  if (!_pure.quotaCoversCycle(quota.cycleDate, now)) return void 0;
  const same = credential.dailyQuota === quota.value && credential.dailyCycleDate === quota.cycleDate;
  return same ? void 0 : { dailyQuota: quota.value, dailyCycleDate: quota.cycleDate };
}
function publicUsage(value) {
  if (!value) return { error: "\u67E5\u8BE2\u5931\u8D25", windows: [] };
  const { _quota, _windows, _suspectedAuth, ...rest } = value;
  return rest;
}
function exhausted(value) {
  if (!value || value.error) return false;
  const windows = Array.isArray(value._windows) ? value._windows : Array.isArray(value.windows) ? value.windows : [];
  if (!windows.length) return false;
  const total = Number(String(value.balance ?? "").replace(/[^\d.-]/g, ""));
  return Number.isFinite(total) && total <= USAGE_LEAD_POINTS;
}

// src/desktop.mjs
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import os from "node:os";
var DESKTOP_SESSION_KEY = "loomy-auth-session";
function desktopStorageDirs() {
  const home = os.homedir();
  const dirs = [];
  if (process.platform === "win32") {
    const appData = process.env.APPDATA || path.join(home, "AppData", "Roaming");
    dirs.push(path.join(appData, "Loomy", "Local Storage", "leveldb"));
  } else if (process.platform === "darwin") {
    dirs.push(path.join(home, "Library", "Application Support", "Loomy", "Local Storage", "leveldb"));
  } else {
    const cfg = process.env.XDG_CONFIG_HOME || path.join(home, ".config");
    dirs.push(path.join(cfg, "Loomy", "Local Storage", "leveldb"));
  }
  return dirs;
}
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
  const logs2 = entries.filter((e) => e.isFile() && e.name.endsWith(".log")).map((e) => e.name).sort().reverse();
  for (const name2 of logs2) {
    let bytes;
    try {
      bytes = readFileSync(path.join(dir, name2));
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
    else if (byte === 125 && --depth === 0) {
      try {
        return JSON.parse(bytes.subarray(open, i + 1).toString("utf8"));
      } catch {
        return null;
      }
    }
  }
  return null;
}

// src/tracing.mjs
import crypto from "node:crypto";
function newTraceparent() {
  return `00-${crypto.randomBytes(16).toString("hex")}-${crypto.randomBytes(8).toString("hex")}-01`;
}
function chatIdFor(sessionId) {
  const seed = String(sessionId ?? "").trim();
  if (!seed) return `chat-${crypto.randomUUID()}`;
  const hex = crypto.createHash("sha256").update(seed).digest("hex");
  return `chat-${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}
function newMsgId() {
  return `msg-${crypto.randomUUID()}`;
}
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

// src/stream.mjs
var { businessCode: businessCode3, isAuthErrorCode: isAuthErrorCode3 } = _pure;
var SSE_HEADERS = {
  "content-type": "text/event-stream; charset=utf-8",
  "cache-control": "no-cache"
};
function jsonStreamOf(bodyText) {
  if (!bodyText) return null;
  try {
    return JSON.parse(bodyText)?.stream === true;
  } catch {
    return null;
  }
}
function withoutStream(bodyText) {
  try {
    const parsed = JSON.parse(bodyText);
    const { stream_options: _ignored, ...rest } = parsed ?? {};
    return JSON.stringify({ ...rest, stream: false });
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
  return value.length > 300 ? value.slice(0, 300) + "\u2026" : value;
}
function* sseFramesOf(payload, fallbackModel) {
  const base = {
    id: payload?.id ?? "chatcmpl-" + Date.now().toString(36),
    object: "chat.completion.chunk",
    created: payload?.created ?? Math.floor(Date.now() / 1e3),
    model: payload?.model ?? fallbackModel
  };
  const chunk = (delta, finish = null) => sseData({ ...base, choices: [{ index: 0, delta, finish_reason: finish }] });
  yield chunk({ role: "assistant" });
  const message = payload?.choices?.[0]?.message ?? {};
  const reasoning = typeof message.reasoning_content === "string" ? message.reasoning_content : "";
  for (const piece of slices(reasoning)) yield chunk({ reasoning_content: piece });
  for (const piece of slices(contentTextOf(message.content))) yield chunk({ content: piece });
  if (Array.isArray(message.tool_calls)) {
    for (let index = 0; index < message.tool_calls.length; index += 1) {
      const call = message.tool_calls[index];
      yield chunk({
        tool_calls: [
          {
            index,
            id: call?.id ?? "call_" + index,
            type: "function",
            function: {
              name: call?.function?.name ?? "",
              arguments: call?.function?.arguments ?? ""
            }
          }
        ]
      });
    }
  }
  yield chunk({}, payload?.choices?.[0]?.finish_reason ?? "stop");
  if (payload?.usage) yield sseData({ ...base, choices: [], usage: payload.usage });
  yield "data: [DONE]\n\n";
}
function streamOf(frames, headers) {
  const encoder = new TextEncoder();
  const body = new ReadableStream({
    start(controller) {
      for (const frame of frames) controller.enqueue(encoder.encode(frame));
      controller.close();
    }
  });
  return new Response(body, { status: 200, headers });
}
function errorPayload(payload) {
  return {
    error: {
      message: payload?.desc ?? payload?.message ?? "Loomy \u767B\u5F55\u5DF2\u5931\u6548\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55",
      type: "api_error"
    }
  };
}
async function synthesizeStream(response, { session, model }) {
  let payload = null;
  try {
    payload = await response.clone().json();
  } catch {
    return response;
  }
  const headers = new Headers(SSE_HEADERS);
  headers.set("x-loomy-stream", "synthesized");
  if (payload && isAuthErrorCode3(businessCode3(payload))) {
    if (noteAuthFailure(session) === "expired") {
      headers.set("X-Magpie-Sign-In", "expired");
      return streamOf(sseFramesOf(errorPayload(payload), model), headers);
    }
  } else if (payload) {
    noteSignedIn(session);
  }
  return streamOf(sseFramesOf(payload, model), headers);
}
function streamWhileWaiting(pending, { session, model }) {
  const encoder = new TextEncoder();
  const headers = new Headers(SSE_HEADERS);
  headers.set("x-loomy-stream", "waiting");
  let beat;
  let closed = false;
  const body = new ReadableStream({
    async start(controller) {
      const ping = () => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(": keep-alive\n\n"));
        } catch {
        }
      };
      ping();
      beat = setInterval(ping, STREAM_HEARTBEAT_MS);
      beat?.unref?.();
      try {
        const response = await pending;
        if (closed) return;
        if (!response.ok) {
          const text = await response.text().catch(() => "");
          let authExpired = false;
          if (response.status === 401 && noteAuthFailure(session) === "expired") {
            authExpired = true;
          }
          const errCode = response.status === 429 ? ERROR_CODES.rateLimited : response.status === 504 ? ERROR_CODES.upstreamTimeout : response.status === 503 ? ERROR_CODES.upstreamUnavailable : void 0;
          controller.enqueue(
            encoder.encode(
              sseData({
                error: {
                  message: "Loomy \u4E0A\u6E38\u8FD4\u56DE " + response.status + "\uFF1A" + excerpt(text),
                  type: "api_error",
                  status: response.status,
                  ...errCode ? { code: errCode } : {},
                  ...authExpired ? { signIn: "expired" } : {}
                }
              })
            )
          );
          return;
        }
        const type = (response.headers.get("content-type") ?? "").toLowerCase();
        if (!type.includes("application/json")) {
          const reader = response.body?.getReader?.();
          if (!reader) return;
          for (; ; ) {
            if (closed) {
              try {
                await reader.cancel();
              } catch {
              }
              break;
            }
            const { done, value } = await reader.read();
            if (done) break;
            controller.enqueue(value);
          }
          return;
        }
        const payload = await response.json().catch(() => null);
        if (!payload) {
          controller.enqueue(
            encoder.encode(sseData({ error: { message: "Loomy \u4E0A\u6E38\u8FD4\u56DE\u4E86\u65E0\u6CD5\u89E3\u6790\u7684 JSON", type: "api_error", status: 502 } }))
          );
          return;
        }
        if (isAuthErrorCode3(businessCode3(payload))) {
          const verdict = noteAuthFailure(session);
          controller.enqueue(
            encoder.encode(
              sseData({
                error: {
                  message: payload?.desc ?? payload?.message ?? "Loomy \u767B\u5F55\u5DF2\u5931\u6548\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55",
                  type: "api_error",
                  status: 401,
                  ...verdict === "expired" ? { signIn: "expired" } : {}
                }
              })
            )
          );
          return;
        }
        noteSignedIn(session);
        for (const frame of sseFramesOf(payload, model)) {
          if (closed) break;
          controller.enqueue(encoder.encode(frame));
        }
      } catch (error) {
        if (!closed) {
          const timedOut = isTimeoutError(error);
          controller.enqueue(
            encoder.encode(
              sseData({
                error: {
                  message: "Loomy \u8BF7\u6C42\u5931\u8D25\uFF1A" + (error?.message ?? error),
                  type: "api_error",
                  status: timedOut ? 504 : 503,
                  code: timedOut ? ERROR_CODES.upstreamTimeout : ERROR_CODES.upstreamUnavailable
                }
              })
            )
          );
        }
      } finally {
        clearInterval(beat);
        if (!closed) {
          closed = true;
          try {
            controller.close();
          } catch {
          }
        }
      }
    },
    cancel() {
      closed = true;
      clearInterval(beat);
    }
  });
  return new Response(body, { status: 200, headers });
}

// src/chat.mjs
var { businessCode: businessCode4, isAuthErrorCode: isAuthErrorCode4, prefersTagFormat: prefersTagFormat2, rewriteImagesToTags: rewriteImagesToTags2 } = _pure;
async function chatFetch({ input, init, credential, session, usageValue, waitGraceMs = FIRST_RESPONSE_GRACE_MS }) {
  const request = input instanceof Request ? new Request(input, init) : null;
  const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : request?.url ?? "";
  let bodyText = "";
  const rawBody = request ? request.body : init?.body;
  if (rawBody != null) {
    bodyText = typeof rawBody === "string" ? rawBody : await new Response(rawBody).text();
  }
  if (usageValue && exhausted(usageValue)) {
    return jsonResponse(429, {
      error: {
        message: "Loomy \u79EF\u5206\u5DF2\u8017\u5C3D\uFF08\u4ECA\u65E5\u989D\u5EA6\u4E0E\u6C38\u4E45\u79EF\u5206\u5747\u4E3A 0\uFF09\uFF0C\u8BF7\u7B7E\u5230\u6216\u66F4\u6362\u8D26\u53F7",
        type: "rate_limit_error",
        code: ERROR_CODES.rateLimited,
        status: 429
      }
    });
  }
  let model = "";
  try {
    model = JSON.parse(bodyText)?.model ?? "";
  } catch {
  }
  const streamRequested = jsonStreamOf(bodyText) === true;
  if (streamRequested) bodyText = withoutStream(bodyText);
  let alreadyTagged = false;
  if (model && prefersTagFormat2(model) && bodyText) {
    const tagged = taggedBody(bodyText);
    if (tagged !== null) {
      bodyText = tagged;
      alreadyTagged = true;
    }
  }
  const method = init?.method ?? request?.method ?? "POST";
  const callerSignal = init?.signal ?? request?.signal ?? null;
  const fused = fuseSignals(callerSignal, CHAT_TIMEOUT_MS);
  const signal = fused.signal;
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
  ]) {
    incoming.delete(key);
  }
  incoming.set("token", session);
  incoming.set("Authorization", `Bearer ${session}`);
  incoming.set("user-agent", CLIENT_UA);
  if (bodyText) incoming.set("Content-Type", "application/json");
  if (/\/chat\/completions\/?$/.test(target)) {
    for (const [key, value] of Object.entries(chatTracingHeaders({ sessionId: magpieSession }))) {
      incoming.set(key, value);
    }
  }
  const sendOnce = (body) => transportFetch(target, { ...init ?? {}, method, headers: incoming, body: body || void 0, signal });
  const sendWithRetry = async () => {
    let attempt = 0;
    for (; ; ) {
      try {
        return await sendOnce(bodyText);
      } catch (error) {
        if (callerSignal?.aborted || fused.isTimedOut()) throw error;
        const canRetry = attempt < 2 && (attempt === 0 || isTransientNetworkError(error));
        if (!canRetry) throw error;
        attempt += 1;
        const ok = await sleepAbortable(attempt === 1 ? 300 : 700, signal);
        if (!ok) throw error;
      }
    }
  };
  const transportErrorResponse = (error) => {
    const timedOut = fused.isTimedOut() || isTimeoutError(error);
    const status = timedOut ? 504 : 503;
    const code = timedOut ? ERROR_CODES.upstreamTimeout : ERROR_CODES.upstreamUnavailable;
    return jsonResponse(status, {
      error: {
        message: `Loomy \u8BF7\u6C42\u5931\u8D25\uFF1A${error?.message ?? error}`,
        type: "api_error",
        code,
        status
      }
    });
  };
  let response;
  if (streamRequested) {
    const pending = sendWithRetry().finally(() => fused.dispose());
    pending.catch(() => {
    });
    const grace = Math.max(100, Number(waitGraceMs) || FIRST_RESPONSE_GRACE_MS);
    const settled = await Promise.race([
      pending.then((value) => ({ response: value }), (error) => ({ error })),
      sleepAbortable(grace, signal).then(() => null)
    ]);
    if (settled === null) return streamWhileWaiting(pending, { session, model });
    if (settled.error) {
      if (callerSignal?.aborted && !fused.isTimedOut()) throw settled.error;
      return transportErrorResponse(settled.error);
    }
    response = settled.response;
  } else {
    try {
      response = await sendWithRetry();
    } catch (error) {
      if (callerSignal?.aborted && !fused.isTimedOut()) throw error;
      return transportErrorResponse(error);
    } finally {
      fused.dispose();
    }
  }
  if (!alreadyTagged && await isImageFormatRefusal(response)) {
    const retryBody = taggedBody(bodyText);
    if (retryBody !== null) {
      try {
        const retried = await sendOnce(retryBody);
        response = withImageRetryHeader(retried);
      } catch (error) {
        if (callerSignal?.aborted) throw error;
      }
    }
  }
  if (streamRequested && response.ok) {
    const type = (response.headers.get("content-type") ?? "").toLowerCase();
    if (type.includes("application/json")) return synthesizeStream(response, { session, model });
  }
  const contentType = (response.headers.get("content-type") ?? "").toLowerCase();
  if (contentType.includes("application/json")) {
    const payload = await response.clone().json().catch(() => null);
    if (payload !== null && isAuthErrorCode4(businessCode4(payload))) {
      if (noteAuthFailure(session) === "expired") {
        const headers = new Headers(response.headers);
        headers.set("X-Magpie-Sign-In", "expired");
        return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
      }
    } else if (payload !== null && response.ok) {
      noteSignedIn(session);
    }
  }
  const tooLong = await rewriteTooLongRefusal(response, bodyText.length);
  if (tooLong) return tooLong;
  return response;
}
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
var IMAGE_FORMAT_REFUSAL_MESSAGE = /^(请求有误，请重试|暂不支持该图片格式)/;
function taggedBody(bodyText) {
  if (!bodyText) return null;
  try {
    const parsed = JSON.parse(bodyText);
    if (hasImageBase64Tag(parsed)) return null;
    const rewritten = rewriteImagesToTags2(parsed);
    return rewritten === parsed ? null : JSON.stringify(rewritten);
  } catch {
    return null;
  }
}
function hasImageBase64Tag(body) {
  const messages = Array.isArray(body?.messages) ? body.messages : [];
  for (const message of messages) {
    const content = message?.content;
    if (typeof content === "string") {
      if (content.includes(IMAGE_BASE64_OPEN)) return true;
    } else if (Array.isArray(content)) {
      for (const block of content) {
        if (block?.type === "text" && typeof block.text === "string" && block.text.includes(IMAGE_BASE64_OPEN)) {
          return true;
        }
      }
    }
  }
  return false;
}
var IMAGE_BASE64_OPEN = "<image_base64>";
function withImageRetryHeader(response) {
  const headers = new Headers(response.headers);
  headers.set("x-loomy-image-retry", "1");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
var TOO_LONG_SAID = /内容太长(了)?|内容过长/;
var GENERIC_OVERFLOW_SAID = /请求有误，请重试|暂不支持该图片格式/;
var TOO_LONG_REWORDED = "\u4E0A\u4E0B\u6587\u8D85\u51FA\u957F\u5EA6\u9650\u5236";
var NOT_TOO_LONG_MAX_CHARS = 2e6;
function messagePattern(text) {
  const tooLong = /^(内容太长(了)?|内容过长)/;
  let message = null;
  try {
    const payload = JSON.parse(text);
    const candidate = payload?.error?.message;
    if (typeof candidate !== "string") return null;
    message = candidate.trim();
  } catch {
    message = text.trim();
  }
  if (tooLong.test(message)) return TOO_LONG_SAID;
  if (IMAGE_FORMAT_REFUSAL_MESSAGE.test(message)) return GENERIC_OVERFLOW_SAID;
  return null;
}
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
  return new Response(rewritten, { status: outStatus, statusText: response.statusText, headers });
}
function jsonResponse(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}

// src/models.mjs
var { splitRateSuffix: splitRateSuffix2, isFreeModel: isFreeModel2, modelShape: modelShape2, parseModels: parseModels3 } = _pure;
var API_URL = `${INTEGRATION_BASE}/api/v1`;
var DEEPSEEK_ALIAS_ID = "DeepSeek-V4.1-Flash";
var DEEPSEEK_DATED_ID = "deepseek-v4-flash-1017";
var SNAPSHOT = [
  ["spark-x2.6", "Spark-X2.6 \u6B63\u5F0F\u7248", 1048576, 131072, false, true],
  ["spark-x", "Spark-X2.5\uFF08\u9650\u65F6\u514D\u8D39\uFF09", 1048576, 65536, false, true],
  [DEEPSEEK_DATED_ID, "DeepSeek V4.1 Flash 1017", 1048576, 384e3, true, true],
  ["MiniMax-M3", "MiniMax M3", 1048576, 512e3, true, true],
  ["Kimi-k2.6", "Kimi k2.6", 262144, 65536, true, true],
  ["qwen-3.8-max", "Qwen 3.8 Max", 1e6, 65536, false, true],
  ["GLM-5.3-Flash", "GLM 5.3 Flash", 1048576, 131072, true, true],
  ["qwen3.8-flash", "qwen 3.8 flash", 1e6, 131072, true, true],
  ["mimo-v2.5", "MiMo V2.5", 1048576, 131072, true, true]
];
var EFFORTS = ["none", "low", "medium", "high", "xhigh"];
var RATE_HINT = {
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
function staticModels() {
  const out = {};
  for (const [id, name2, context, output, vision, toolCall] of SNAPSHOT) {
    out[id] = modelShape2(
      {
        id,
        name: name2,
        context,
        output,
        reasoning: true,
        toolCall,
        images: vision,
        video: false,
        efforts: EFFORTS,
        defaultEffort: "low",
        // 上游把倍率写在展示名尾部，静态表里补回来 —— `free` 的判据要用它
        // （`x0.0` = 不扣分 = 免费；`auto` 没有倍率，因此不是免费）
        rate: splitRateSuffix2(RATE_HINT[id] ?? "")[1],
        free: isFreeModel2(name2, splitRateSuffix2(RATE_HINT[id] ?? "")[1])
      },
      { api: { url: API_URL, npm: NPM } }
    );
  }
  out.auto = modelShape2(
    { id: "auto", name: "\u81EA\u52A8 \xB7 \u5747\u8861", context: void 0, output: void 0, reasoning: false, toolCall: false, images: false, video: false, efforts: [] },
    { api: { url: API_URL, npm: NPM } }
  );
  return out;
}
async function liveModels(session, fallback, fetcher = fetch) {
  const rows = await fetchModels(session, fetcher);
  if (!rows.length) return fallback;
  const out = {};
  for (const row of rows) {
    if (row.id === DEEPSEEK_ALIAS_ID) continue;
    const base = fallback[row.id];
    const rowWithDefault = !row.defaultEffort && base?.defaultEffort ? { ...row, defaultEffort: base.defaultEffort } : row;
    out[row.id] = modelShape2(rowWithDefault, {
      api: { url: API_URL, npm: NPM },
      ...base ? { limit: base.limit, capabilities: base.capabilities } : {}
    });
  }
  for (const [id, shape] of Object.entries(fallback)) if (!out[id]) out[id] = shape;
  return out;
}

// src/protocol.ts
function credentialOf2(session) {
  return _pure.credentialOf({ access: session });
}

// src/catalog.ts
var CATALOG_RETRY_BACKOFF_MS = 3e4;
var cachedAt = 0;
var lastFailedAt = 0;
var cachedModels;
var cachedSource = "fallback";
var inFlight;
function fallbackModels() {
  return staticModels();
}
async function refreshModels(session, force = false) {
  const now = Date.now();
  if (!force && cachedModels) {
    if (cachedSource === "remote" && now - cachedAt < LOOMY_CATALOG_TTL_MS) return cachedModels;
    if (cachedSource === "fallback" && !session && now - cachedAt < LOOMY_CATALOG_TTL_MS) return cachedModels;
    if (lastFailedAt > 0 && now - lastFailedAt < CATALOG_RETRY_BACKOFF_MS) return cachedModels;
  }
  if (!session) {
    if (cachedModels && cachedSource === "remote") return cachedModels;
    const fb = fallbackModels();
    cachedModels = fb;
    cachedAt = now;
    cachedSource = "fallback";
    return fb;
  }
  if (inFlight && !force) return inFlight;
  const task = (async () => {
    const fallback = fallbackModels();
    try {
      const live = await liveModels(session, fallback);
      cachedModels = live;
      cachedAt = Date.now();
      lastFailedAt = 0;
      cachedSource = "remote";
      return live;
    } catch {
      lastFailedAt = Date.now();
      if (cachedModels && cachedSource === "remote") {
        return cachedModels;
      }
      cachedModels = fallback;
      cachedAt = Date.now();
      cachedSource = "fallback";
      return fallback;
    }
  })();
  inFlight = task;
  try {
    return await task;
  } finally {
    if (inFlight === task) inFlight = void 0;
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

// src/store.ts
var memoryByCtx = /* @__PURE__ */ new WeakMap();
var writeQueueByCtx = /* @__PURE__ */ new WeakMap();
function settingsOf(ctx) {
  const settings = ctx?.settings;
  return settings && typeof settings === "object" ? settings : void 0;
}
function seedConfig(ctx, config) {
  if (ctx && typeof ctx === "object" && config && typeof config === "object") {
    memoryByCtx.set(ctx, config);
  }
}
function fromContextConfig(ctx) {
  try {
    const fiberCfg = ctx?.fiber?.entry?.options?.config;
    if (fiberCfg && typeof fiberCfg === "object") return fiberCfg;
  } catch {
  }
  try {
    const raw = ctx?.config;
    if (raw && typeof raw === "object") return raw;
  } catch {
  }
  return void 0;
}
function cleanPatch(input) {
  const out = {};
  for (const [k, v] of Object.entries(input)) {
    if (v === void 0) out[k] = "";
    else out[k] = v;
  }
  return out;
}
async function readConfig(ctx) {
  const ns = settingsNamespaceOf(ctx);
  const settings = settingsOf(ctx);
  if (settings && typeof settings.describe === "function") {
    try {
      const row = settings.describe().find((item) => item?.ns === ns);
      if (row?.value && typeof row.value === "object") return row.value;
    } catch {
    }
  }
  if (settings && typeof settings.get === "function") {
    try {
      const value = await settings.get(ns);
      if (value && typeof value === "object") return value;
    } catch {
    }
  }
  return memoryByCtx.get(ctx) ?? fromContextConfig(ctx) ?? {};
}
async function applyWriteConfig(ctx, patch) {
  const ns = settingsNamespaceOf(ctx);
  const settings = settingsOf(ctx);
  const old = await readConfig(ctx);
  const nextObj = typeof patch === "function" ? patch(old) : { ...old, ...patch };
  const patchObj = typeof patch === "function" ? nextObj : patch;
  if (settings && typeof settings.update === "function") {
    const safePatch = {};
    for (const [key, value] of Object.entries(patchObj)) {
      if (value === void 0) {
        if (key === "activeAccountId") safePatch[key] = "";
      } else {
        safePatch[key] = value;
      }
    }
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
  throw new Error("DSH settings \u670D\u52A1\u4E0D\u652F\u6301\u5199\u5165");
}
function writeConfig(ctx, patch) {
  const key = ctx || {};
  const prev = writeQueueByCtx.get(key) ?? Promise.resolve();
  const next = prev.catch(() => {
  }).then(() => applyWriteConfig(ctx, patch));
  writeQueueByCtx.set(key, next);
  return next;
}

// src/logger.ts
var logs = [];
var MAX = 300;
function log(...args) {
  const line = (/* @__PURE__ */ new Date()).toISOString() + " " + args.map((x) => typeof x === "string" ? x : JSON.stringify(x)).join(" ");
  logs.push(line.slice(0, 1e3));
  if (logs.length > MAX) logs.splice(0, logs.length - MAX);
  console.log("[dsh-connect-loomy]", ...args);
}
function readLogs(limit = 100) {
  return logs.slice(-Math.max(1, Math.min(MAX, limit)));
}

// src/accounts.ts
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
  if (!clean) throw new Error("session \u4E0D\u80FD\u4E3A\u7A7A");
  return {
    id: accountId(clean),
    label: extra.label || extra.phone || clean.slice(0, 6) + "\u2026" + clean.slice(-4),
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
  else list[at] = { ...list[at], ...account };
  log("account upsert", account.id, account.label);
  return list;
}
function removeAccount(config, id) {
  return readAccounts(config).filter((a) => a.id !== id);
}
function selectAccount(config, id) {
  const list = readAccounts(config);
  if (!list.some((a) => a.id === id)) throw new Error("\u8D26\u53F7\u4E0D\u5B58\u5728");
  log("account selected", id);
  return id;
}

// src/pool.ts
var runtimeByAccount = /* @__PURE__ */ new Map();
var creditMetaByAccount = /* @__PURE__ */ new Map();
function syncAccountCreditMeta(accountId2, meta) {
  creditMetaByAccount.set(accountId2, meta);
}
var modelBusyUntil = /* @__PURE__ */ new Map();
var poolLogs = [];
function addPoolLog(level, message, extra) {
  poolLogs.unshift({
    atMs: Date.now(),
    level,
    message,
    ...extra?.accountId ? { accountId: extra.accountId } : {},
    ...extra?.modelId ? { modelId: extra.modelId } : {}
  });
  if (poolLogs.length > 80) poolLogs.length = 80;
}
function getPoolLogs() {
  return [...poolLogs];
}
function getAccountHealth(accountId2, disabled = false, nowMs = Date.now()) {
  if (disabled) return { health: "disabled", consecutiveFailures: 0 };
  const rt = runtimeByAccount.get(accountId2);
  if (!rt) return { health: "ok", consecutiveFailures: 0 };
  const cycle = _pure.beijingCycleDate(nowMs);
  if (rt.excludedReason === "out-of-credit" && rt.excludedCycleDate && rt.excludedCycleDate !== cycle) {
    rt.excludedReason = void 0;
    rt.excludedCycleDate = void 0;
    rt.cooldownUntilMs = void 0;
  }
  if (rt.cooldownUntilMs && rt.cooldownUntilMs <= nowMs) {
    rt.cooldownUntilMs = void 0;
    if (rt.excludedReason === "rate-limited") rt.excludedReason = void 0;
  }
  if (rt.excludedReason === "rejected") {
    return {
      health: "rejected",
      excludedReason: rt.excludedReason,
      consecutiveFailures: rt.consecutiveFailures,
      lastSuccessAtMs: rt.lastSuccessAtMs
    };
  }
  if (rt.excludedReason === "out-of-credit") {
    return {
      health: "out-of-credit",
      cooldownUntilMs: rt.cooldownUntilMs,
      excludedReason: rt.excludedReason,
      consecutiveFailures: rt.consecutiveFailures,
      lastSuccessAtMs: rt.lastSuccessAtMs
    };
  }
  if (rt.cooldownUntilMs && rt.cooldownUntilMs > nowMs) {
    return {
      health: "cooling",
      cooldownUntilMs: rt.cooldownUntilMs,
      excludedReason: rt.excludedReason,
      consecutiveFailures: rt.consecutiveFailures,
      lastSuccessAtMs: rt.lastSuccessAtMs
    };
  }
  return {
    health: "ok",
    consecutiveFailures: rt.consecutiveFailures,
    lastSuccessAtMs: rt.lastSuccessAtMs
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
function selectPoolCandidates(cfg, _modelId, nowMs = Date.now()) {
  const caps = capabilitiesOf(cfg);
  const enabledAccounts = orderedAccountsForPool(readAccounts(cfg), caps.poolOrderIds).filter((a) => !a.disabled);
  if (!enabledAccounts.length) return [];
  const active = enabledAccounts.find((a) => a.id === cfg.activeAccountId) ?? enabledAccounts[0];
  if (!caps.poolFailoverEnabled) {
    return active ? [active] : [];
  }
  const ordered = caps.poolOrderIds.length > 0 || !active ? enabledAccounts : [active, ...enabledAccounts.filter((a) => a.id !== active.id)];
  const healthy = [];
  const cooling = [];
  const outOfCredit = [];
  const rejected = [];
  for (const acc of ordered) {
    const status = getAccountHealth(acc.id, acc.disabled, nowMs);
    if (status.health === "ok") healthy.push(acc);
    else if (status.health === "cooling") cooling.push(acc);
    else if (status.health === "out-of-credit") outOfCredit.push(acc);
    else if (status.health === "rejected") rejected.push(acc);
  }
  if (caps.prioritizeExpiring) {
    const byExpiry = (a, b) => {
      const ma = creditMetaByAccount.get(a.id);
      const mb = creditMetaByAccount.get(b.id);
      const aExp = ma && ma.daily > 0 && ma.nearestExpiryMs ? ma.nearestExpiryMs : Number.MAX_SAFE_INTEGER;
      const bExp = mb && mb.daily > 0 && mb.nearestExpiryMs ? mb.nearestExpiryMs : Number.MAX_SAFE_INTEGER;
      if (aExp !== bExp) return aExp - bExp;
      const aDaily = ma?.daily ?? 0;
      const bDaily = mb?.daily ?? 0;
      if (aDaily !== bDaily) return bDaily - aDaily;
      return 0;
    };
    healthy.sort(byExpiry);
    cooling.sort(byExpiry);
  }
  if (healthy.length > 0) return [...healthy, ...cooling];
  if (cooling.length > 0) return cooling;
  if (outOfCredit.length > 0) return outOfCredit;
  return rejected.length > 0 ? [rejected[0]] : [];
}
function pickBestAccountSession(cfg) {
  return selectPoolCandidates(cfg)[0];
}
function recordAccountSuccess(account, modelId) {
  if (account.session) noteSignedIn(account.session);
  const prev = runtimeByAccount.get(account.id);
  const hadIssue = Boolean(prev?.excludedReason || (prev?.consecutiveFailures ?? 0) > 0);
  runtimeByAccount.set(account.id, {
    consecutiveFailures: 0,
    lastSuccessAtMs: Date.now(),
    lastFailureAtMs: prev?.lastFailureAtMs
  });
  if (hadIssue) {
    addPoolLog("info", `\u8D26\u53F7 ${account.label || account.id} \u6062\u590D\u6B63\u5E38`, { accountId: account.id, modelId });
  }
}
function recordAccountOutcome(account, outcome, message, opts) {
  const now = opts?.nowMs ?? Date.now();
  const cur = runtimeByAccount.get(account.id) ?? { consecutiveFailures: 0 };
  cur.consecutiveFailures += 1;
  cur.lastFailureAtMs = now;
  cur.lastError = message.slice(0, 220);
  if (outcome === "rejected") {
    const verdict = noteAuthFailure(account.session, now);
    if (verdict === "expired") {
      cur.excludedReason = "rejected";
      cur.cooldownUntilMs = void 0;
      runtimeByAccount.set(account.id, cur);
      addPoolLog("error", `\u8D26\u53F7 ${account.label || account.id} \u767B\u5F55\u6001\u786E\u8BA4\u5931\u6548\uFF1A${cur.lastError}`, {
        accountId: account.id,
        modelId: opts?.modelId
      });
      return { confirmedRejected: true };
    }
    cur.cooldownUntilMs = now + 1e4;
    runtimeByAccount.set(account.id, cur);
    addPoolLog("warn", `\u8D26\u53F7 ${account.label || account.id} \u51FA\u73B0\u7591\u4F3C\u9274\u6743\u6296\u52A8\uFF0C\u6682\u907F 10 \u79D2`, {
      accountId: account.id,
      modelId: opts?.modelId
    });
    return { confirmedRejected: false };
  }
  if (outcome === "out-of-credit") {
    cur.excludedReason = "out-of-credit";
    cur.excludedCycleDate = _pure.beijingCycleDate(now);
    cur.cooldownUntilMs = now + 15 * 6e4;
    runtimeByAccount.set(account.id, cur);
    addPoolLog("warn", `\u8D26\u53F7 ${account.label || account.id} \u79EF\u5206\u5DF2\u8017\u5C3D\uFF0C\u5DF2\u79FB\u51FA\u5F53\u524D\u8DEF\u7531`, {
      accountId: account.id,
      modelId: opts?.modelId
    });
    return { confirmedRejected: false };
  }
  if (outcome === "rate-limited") {
    const backoff = opts?.retryAfterMs && opts.retryAfterMs > 0 ? Math.min(opts.retryAfterMs, 6e5) : Math.min(3e5, 3e4 * Math.pow(2, Math.min(cur.consecutiveFailures - 1, 3)));
    cur.excludedReason = "rate-limited";
    cur.cooldownUntilMs = now + backoff;
    runtimeByAccount.set(account.id, cur);
    addPoolLog("warn", `\u8D26\u53F7 ${account.label || account.id} \u89E6\u53D1\u9650\u6D41\uFF0C\u51B7\u5374 ${Math.round(backoff / 1e3)}s`, {
      accountId: account.id,
      modelId: opts?.modelId
    });
    return { confirmedRejected: false };
  }
  if (outcome === "model-busy") {
    if (opts?.modelId) {
      modelBusyUntil.set(opts.modelId, now + 45e3);
    }
    cur.cooldownUntilMs = now + 4e3;
    runtimeByAccount.set(account.id, cur);
    addPoolLog("warn", `\u6A21\u578B ${opts?.modelId || ""} \u901A\u9053\u7E41\u5FD9\uFF0C\u77ED\u6682\u907F\u8BA9\uFF1A${cur.lastError}`, {
      accountId: account.id,
      modelId: opts?.modelId
    });
    return { confirmedRejected: false };
  }
  const transientCooldown = Math.min(24e3, 3e3 * cur.consecutiveFailures);
  cur.cooldownUntilMs = now + transientCooldown;
  runtimeByAccount.set(account.id, cur);
  addPoolLog("warn", `\u8D26\u53F7 ${account.label || account.id} \u77AC\u65F6\u9519\u8BEF\uFF08\u7B2C ${cur.consecutiveFailures} \u6B21\uFF09\uFF1A${cur.lastError}`, {
    accountId: account.id,
    modelId: opts?.modelId
  });
  return { confirmedRejected: false };
}
function resetAccountHealth(accountId2) {
  if (accountId2) {
    runtimeByAccount.delete(accountId2);
    addPoolLog("info", `\u5DF2\u91CD\u7F6E\u8D26\u53F7 ${accountId2} \u7684\u5065\u5EB7\u4E0E\u51B7\u5374\u72B6\u6001`, { accountId: accountId2 });
  } else {
    runtimeByAccount.clear();
    modelBusyUntil.clear();
    addPoolLog("info", "\u5DF2\u91CD\u7F6E\u5168\u90E8\u8D26\u53F7\u6C60\u51B7\u5374\u72B6\u6001");
  }
}
function syncAccountCreditHealth(accountId2, totalCredits, nowMs = Date.now()) {
  if (typeof totalCredits !== "number" || !Number.isFinite(totalCredits)) return;
  const cur = runtimeByAccount.get(accountId2) ?? { consecutiveFailures: 0 };
  if (totalCredits <= 1) {
    cur.excludedReason = "out-of-credit";
    cur.excludedCycleDate = _pure.beijingCycleDate(nowMs);
    cur.cooldownUntilMs = nowMs + 15 * 6e4;
    runtimeByAccount.set(accountId2, cur);
  } else if (cur.excludedReason === "out-of-credit" || cur.excludedReason === "rejected") {
    cur.excludedReason = void 0;
    cur.excludedCycleDate = void 0;
    cur.cooldownUntilMs = void 0;
    cur.consecutiveFailures = 0;
    runtimeByAccount.set(accountId2, cur);
  }
}
async function runWithConcurrency(items, concurrency, worker) {
  if (!items.length) return;
  const limit = Math.max(1, Math.min(concurrency, items.length));
  let idx = 0;
  const workers = Array.from({ length: limit }, async () => {
    while (idx < items.length) {
      const current = items[idx++];
      if (current !== void 0) await worker(current);
    }
  });
  await Promise.all(workers);
}
async function setActiveAccountSafe(ctx, accountId2) {
  try {
    const cfg = await readConfig(ctx);
    if (cfg.activeAccountId === accountId2) return;
    await writeConfig(ctx, { activeAccountId: accountId2 });
    log("pool failover switched active account", accountId2);
  } catch {
  }
}

// src/snapshot.ts
import { mkdirSync, readFileSync as readFileSync2, writeFileSync } from "node:fs";
import os2 from "node:os";
import path2 from "node:path";
var probeStore = /* @__PURE__ */ new Map();
var failureHistory = [];
var accountCreditCache = /* @__PURE__ */ new Map();
var inFlightCreditReads = /* @__PURE__ */ new Map();
var inFlightBackground;
var lastAutoCheckinCycle = "";
var DETAIL_CACHE_TTL_MS = 5 * 6e4;
var DETAIL_UPSTREAM_TIMEOUT_MS = 6e3;
var lastSnapshot;
var lastSnapshotAtMs = 0;
var inFlightDetailSnapshot;
var diskLoaded = false;
function isTestProcess() {
  return process.env.LOOMY_DISABLE_DISK_CACHE === "1" || process.argv.includes("--test") || process.execArgv.includes("--test") || Boolean(process.env.NODE_TEST_CONTEXT);
}
function diskSnapshotPath() {
  return path2.join(os2.homedir(), ".dsh", "cache", "dsh-connect-loomy-snapshot.json");
}
function loadDiskSnapshotOnce() {
  if (diskLoaded || isTestProcess()) return;
  diskLoaded = true;
  try {
    const raw = readFileSync2(diskSnapshotPath(), "utf8");
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && Array.isArray(parsed.accounts) && Array.isArray(parsed.models) && parsed.capabilities) {
      lastSnapshot = parsed;
      lastSnapshotAtMs = Number(parsed.credits?.fetchedAtMs || parsed.catalogRefreshedAtMs || Date.now());
    }
  } catch {
  }
}
function saveDiskSnapshot(snap) {
  if (isTestProcess()) return;
  try {
    const file = diskSnapshotPath();
    mkdirSync(path2.dirname(file), { recursive: true });
    const slim = { ...snap, logs: [], poolLogs: [], recentFailures: [] };
    writeFileSync(file, JSON.stringify(slim), "utf8");
  } catch {
  }
}
function withTimeout(promise, ms) {
  return new Promise((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(void 0);
      }
    }, ms);
    timer.unref?.();
    promise.then(
      (v) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(v);
        }
      },
      () => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(void 0);
        }
      }
    );
  });
}
var detailCache = /* @__PURE__ */ new Map();
function recordFailure(message) {
  const clean = message.trim().slice(0, 240);
  if (!clean) return;
  failureHistory.unshift(`${(/* @__PURE__ */ new Date()).toLocaleTimeString()} ${clean}`);
  if (failureHistory.length > 20) failureHistory.length = 20;
}
function clearAccountCreditCache(accountId2) {
  if (accountId2) accountCreditCache.delete(accountId2);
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
  if (!force && cached && Date.now() - cached.atMs < 45e3) {
    return { credits: cached.credits, error: cached.error };
  }
  const existingFlight = inFlightCreditReads.get(account.id);
  if (existingFlight && !force) return existingFlight;
  const task = (async () => {
    try {
      const cred = _pure.credentialOf({
        access: account.session,
        phone: account.phone,
        userid: account.userid,
        dailyQuota: account.dailyQuota,
        dailyCycleDate: account.dailyCycleDate
      });
      const hasCycleQuota = _pure.quotaCoversCycle(account.dailyCycleDate, Date.now()) && Number(account.dailyQuota ?? 0) > 0;
      const pools = await fetchBalances(account.session);
      let usageVal;
      if (pools && Number(pools.daily ?? 0) > 0 && !hasCycleQuota) {
        usageVal = await withTimeout(readUsage(cred), 2500);
      }
      if (!pools) {
        const err = "\u79EF\u5206\u63A5\u53E3\u672A\u8FD4\u56DE balance";
        accountCreditCache.set(account.id, { atMs: Date.now(), error: err });
        return { error: err };
      }
      const cycleDate = _pure.beijingCycleDate(Date.now());
      const remembered = usageVal ? quotaToRemember(usageVal, cred) : void 0;
      if (remembered && ctx) {
        try {
          const cfg = await readConfig(ctx);
          const nextAccounts = readAccounts(cfg).map(
            (a) => a.id === account.id ? { ...a, dailyQuota: remembered.dailyQuota, dailyCycleDate: remembered.dailyCycleDate } : a
          );
          await writeConfig(ctx, { accounts: nextAccounts });
        } catch {
        }
      }
      const dailyQuota = remembered?.dailyQuota ?? (usageVal?._quota?.known ? usageVal._quota.value : void 0) ?? (_pure.quotaCoversCycle(account.dailyCycleDate, Date.now()) ? account.dailyQuota : void 0);
      const daily = Number(pools.daily ?? 0);
      const dailyResetAt = _pure.beijingResetAt(cycleDate, Date.now());
      const resetMs = Date.parse(dailyResetAt);
      const nearestExpiryMs = daily > 0 && Number.isFinite(resetMs) ? resetMs : void 0;
      const batches = daily > 0 && nearestExpiryMs ? [{ name: "\u4ECA\u65E5\u8D60\u9001\u79EF\u5206", remain: daily, expireAt: nearestExpiryMs }] : [];
      const credits = {
        total: Number(pools.total ?? 0),
        daily,
        permanent: Number(pools.permanent ?? 0),
        ...typeof dailyQuota === "number" && dailyQuota > 0 ? { dailyQuota } : {},
        dailyResetAt,
        expiringSoon: daily,
        ...nearestExpiryMs ? { nearestExpiryMs } : {},
        batches
      };
      accountCreditCache.set(account.id, { atMs: Date.now(), credits });
      syncAccountCreditHealth(account.id, credits.total);
      syncAccountCreditMeta(account.id, { daily, total: credits.total, nearestExpiryMs });
      return { credits };
    } catch (e) {
      const msg = e?.message || String(e);
      if (e?.signIn === "expired" || e?.status === 401) {
        recordAccountOutcome(account, "rejected", msg);
      }
      accountCreditCache.set(account.id, { atMs: Date.now(), error: msg });
      return { error: msg };
    }
  })();
  inFlightCreditReads.set(account.id, task);
  try {
    return await task;
  } finally {
    if (inFlightCreditReads.get(account.id) === task) inFlightCreditReads.delete(account.id);
  }
}
async function buildSnapshot(ctx, options = {}) {
  if (options.fast) loadDiskSnapshotOnce();
  if (options.fast && lastSnapshot) {
    if (lastSnapshot.accounts.length > 0) return lastSnapshot;
    const quickCfg = await readConfig(ctx);
    if (readAccounts(quickCfg).length === 0) return lastSnapshot;
  }
  if (options.detail && !options.forceModels && !options.forceCredits && inFlightDetailSnapshot) {
    return inFlightDetailSnapshot;
  }
  const run = async () => {
    const fast = options.fast === true;
    const cfg = await readConfig(ctx);
    const caps = capabilitiesOf(cfg);
    const rawAccounts = orderedAccountsForPool(readAccounts(cfg), caps.poolOrderIds);
    const active = rawAccounts.find((a) => a.id === cfg.activeAccountId) ?? rawAccounts[0];
    const activeId = active?.id || "";
    const catalogAccount = fast ? void 0 : pickBestAccountSession(cfg) ?? active;
    const modelsMap = await refreshModels(catalogAccount?.session, options.forceModels === true && !fast);
    const models = sortModelsByOrder(Object.values(modelsMap).map(toPublicModel), cfg.modelOrder);
    const enabledSet = new Set(Array.isArray(cfg.enabledModelIds) ? cfg.enabledModelIds.map(String) : []);
    const visibleModelIds = enabledSet.size > 0 ? models.filter((m) => enabledSet.has(m.id)).map((m) => m.id) : models.map((m) => m.id);
    const cycleDate = _pure.beijingCycleDate(Date.now());
    let activeCredits;
    let creditsError;
    let onboarding;
    let inviteCodes;
    let activated;
    if (active) {
      const cachedCredit = accountCreditCache.get(active.id);
      const res = fast ? cachedCredit ? { credits: cachedCredit.credits, error: cachedCredit.error } : {} : await withTimeout(
        readAccountCreditsOnce(active, ctx, options.forceCredits === true || options.detail === true),
        DETAIL_UPSTREAM_TIMEOUT_MS
      ) ?? (cachedCredit ? { credits: cachedCredit.credits, error: cachedCredit.error } : {});
      if (res.credits) {
        activeCredits = { ...res.credits, fetchedAtMs: Date.now() };
      } else if (res.error) {
        creditsError = res.error;
        if (!fast) recordFailure(res.error);
      }
      const dc = detailCache.get(active.session);
      if (dc && Date.now() - dc.atMs < DETAIL_CACHE_TTL_MS) {
        onboarding = dc.onboarding;
        inviteCodes = dc.inviteCodes;
        activated = dc.activated;
      }
      if (options.detail && !fast) {
        const [obVal, invVal, actVal] = await Promise.all([
          withTimeout(fetchOnboarding(active.session), DETAIL_UPSTREAM_TIMEOUT_MS),
          withTimeout(fetchInviteCodes(active.session), DETAIL_UPSTREAM_TIMEOUT_MS),
          withTimeout(fetchActivation(active.session), DETAIL_UPSTREAM_TIMEOUT_MS)
        ]);
        if (obVal) {
          const tasks = obVal.tasks;
          const titles = _pure.onboardingTitles();
          const pending = _pure.pendingTasks(tasks).map((item) => ({
            key: String(item.key),
            title: String(titles[item.key] || item.title || item.key),
            points: Number(item.points || 0)
          }));
          onboarding = {
            earned: Number(obVal.earned || 0),
            total: Number(obVal.total || 1e4),
            pending
          };
        }
        if (invVal) inviteCodes = invVal;
        if (actVal) activated = actVal.activated;
        detailCache.set(active.session, { atMs: Date.now(), onboarding, inviteCodes, activated });
      }
    }
    const creditResults = /* @__PURE__ */ new Map();
    if (active && activeCredits) creditResults.set(active.id, { credits: activeCredits });
    const targets = rawAccounts.filter((acc) => acc.id !== activeId || !activeCredits);
    if (!fast && (options.forceCredits || options.detail)) {
      await withTimeout(
        runWithConcurrency(targets, 3, async (acc) => {
          creditResults.set(acc.id, await readAccountCreditsOnce(acc, ctx, options.forceCredits === true));
        }),
        DETAIL_UPSTREAM_TIMEOUT_MS + 2e3
      );
      for (const acc of targets) {
        if (!creditResults.has(acc.id)) {
          const cached = accountCreditCache.get(acc.id);
          if (cached) creditResults.set(acc.id, { credits: cached.credits, error: cached.error });
        }
      }
    } else {
      for (const acc of targets) {
        const cached = accountCreditCache.get(acc.id);
        if (cached) creditResults.set(acc.id, { credits: cached.credits, error: cached.error });
      }
    }
    const nowMs = Date.now();
    const accountsWithCredits = rawAccounts.map((acc) => {
      const pub = publicAccount(acc);
      const isCurrent = acc.id === activeId;
      const credInfo = creditResults.get(acc.id);
      const h = getAccountHealth(acc.id, Boolean(acc.disabled), nowMs);
      return {
        ...pub,
        current: isCurrent,
        health: h.health,
        ...h.cooldownUntilMs ? { cooldownUntilMs: h.cooldownUntilMs } : {},
        ...h.excludedReason ? { excludedReason: h.excludedReason } : {},
        ...h.consecutiveFailures > 0 ? { consecutiveFailures: h.consecutiveFailures } : {},
        ...h.lastSuccessAtMs ? { lastSuccessAtMs: h.lastSuccessAtMs } : {},
        ...credInfo?.credits ? { credits: credInfo.credits } : {},
        ...credInfo?.error ? { creditsError: credInfo.error } : {}
      };
    });
    const cat = catalogStatus();
    const result = {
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
      ...active ? {
        checkin: {
          todayCheckedIn: active.lastCheckinDate === cycleDate,
          cycleDate,
          ...onboarding ? { onboarding } : {},
          ...inviteCodes ? { inviteCodes } : {},
          ...activated !== void 0 ? { activated } : {}
        }
      } : {},
      desktopCandidates: discoverDesktopCandidates(rawAccounts),
      models,
      visibleModelIds,
      capabilities: caps,
      probes: getProbes(),
      catalogSource: cat.source,
      ...cat.refreshedAtMs ? { catalogRefreshedAtMs: cat.refreshedAtMs } : {},
      recentFailures: [...failureHistory],
      poolLogs: getPoolLogs(),
      logs: readLogs(50)
    };
    if (!fast) {
      lastSnapshot = result;
      lastSnapshotAtMs = Date.now();
      saveDiskSnapshot(result);
    }
    return result;
  };
  if (options.detail && !options.forceModels && !options.forceCredits) {
    const p = run();
    inFlightDetailSnapshot = p;
    try {
      return await p;
    } finally {
      if (inFlightDetailSnapshot === p) inFlightDetailSnapshot = void 0;
    }
  }
  return run();
}
async function probeAccountWithModel(account, modelId, speedtest = false) {
  const startedAt = Date.now();
  const prompt = speedtest ? "Reply with a concise 40-word explanation of how token streaming works." : "Reply with OK only.";
  try {
    const cred = credentialOf2(account.session);
    const resp = await chatFetch({
      input: "https://loomyad.xunfei.cn/api/v1/chat/completions",
      init: {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          model: modelId,
          messages: [{ role: "user", content: prompt }],
          ...modelId !== "auto" ? { reasoning: { effort: "none" } } : {},
          max_tokens: speedtest ? 128 : 32,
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
      return {
        modelId,
        outcome,
        atMs: Date.now(),
        latencyMs,
        message: txt.slice(0, 180) || `HTTP ${resp.status}`
      };
    }
    const json = await resp.json().catch(() => ({}));
    const outTokens = Number(json?.usage?.completion_tokens ?? 0);
    const sec = Math.max(0.05, latencyMs / 1e3);
    const tps = speedtest && outTokens > 0 ? Math.round(outTokens / sec * 10) / 10 : void 0;
    return {
      modelId,
      outcome: "ok",
      atMs: Date.now(),
      latencyMs,
      ttftMs: latencyMs,
      ...tps !== void 0 ? { tps } : {},
      ...outTokens > 0 ? { outputTokens: outTokens } : {}
    };
  } catch (e) {
    return {
      modelId,
      outcome: "error",
      atMs: Date.now(),
      latencyMs: Date.now() - startedAt,
      message: (e?.message || String(e)).slice(0, 180)
    };
  }
}
async function runModelProbe(ctx, modelId, speedtest = false) {
  const cfg = await readConfig(ctx);
  const active = pickBestAccountSession(cfg) ?? readAccounts(cfg)[0];
  if (!active) {
    const res2 = {
      modelId,
      outcome: "rejected",
      atMs: Date.now(),
      message: "\u8BF7\u5148\u6DFB\u52A0 Loomy \u8D26\u53F7"
    };
    setProbeResult(res2);
    return res2;
  }
  const res = await probeAccountWithModel(active, modelId, speedtest);
  setProbeResult(res);
  if (res.outcome === "ok") {
    recordAccountSuccess(active, modelId);
  } else {
    recordFailure(`${modelId}: ${res.message || res.outcome}`);
  }
  return res;
}
async function sweepPool(ctx, modelId) {
  const cfg = await readConfig(ctx);
  const accounts = readAccounts(cfg).filter((a) => !a.disabled);
  const targetModel = modelId || "spark-x";
  await runWithConcurrency(accounts, 3, async (acc) => {
    const credRes = await readAccountCreditsOnce(acc, ctx, true);
    const probe = await probeAccountWithModel(acc, targetModel, false);
    if (probe.outcome === "ok") {
      recordAccountSuccess(acc, targetModel);
      if (credRes.credits) syncAccountCreditHealth(acc.id, credRes.credits.total);
    } else {
      const poolOutcome = probe.outcome === "rejected" ? "rejected" : probe.outcome === "out-of-credit" ? "out-of-credit" : probe.outcome === "rate-limited" ? "rate-limited" : probe.outcome === "model-busy" ? "model-busy" : "error";
      recordAccountOutcome(acc, poolOutcome, probe.message || probe.outcome, { modelId: targetModel });
    }
  });
  return buildSnapshot(ctx, { detail: true, forceCredits: false });
}
async function maintainPoolBackground(ctx) {
  if (inFlightBackground) return inFlightBackground;
  const task = (async () => {
    try {
      const cfg = await readConfig(ctx);
      if (cfg.enabled === false) return;
      const caps = capabilitiesOf(cfg);
      const accounts = readAccounts(cfg).filter((a) => !a.disabled);
      if (!accounts.length) return;
      await runWithConcurrency(accounts, 3, async (acc) => {
        await readAccountCreditsOnce(acc, ctx, false);
      });
      const cycle = _pure.beijingCycleDate(Date.now());
      if (caps.autoCheckin && lastAutoCheckinCycle !== cycle) {
        lastAutoCheckinCycle = cycle;
        await runWithConcurrency(accounts, 2, async (acc) => {
          if (acc.lastCheckinDate === cycle) return;
          try {
            const res = await checkinAccount(ctx, acc.id, { claimTasks: caps.autoClaimTasks });
            log("auto checkin", acc.label || acc.id, res.outcome, res.message);
          } catch (e) {
            log("auto checkin failed", acc.label || acc.id, e?.message || String(e));
          }
        });
      }
      const best = pickBestAccountSession(cfg) ?? accounts[0];
      if (best?.session) {
        await refreshModels(best.session, false);
      }
    } catch (e) {
      log("background maintain failed", e?.message || String(e));
    }
  })();
  inFlightBackground = task;
  try {
    await task;
  } finally {
    if (inFlightBackground === task) inFlightBackground = void 0;
  }
}
async function importDesktopIntoPool(ctx) {
  const found = readDesktopSession();
  if (!found?.session) throw new Error("\u672A\u5728\u672C\u673A Loomy \u684C\u9762\u7AEF\u627E\u5230\u767B\u5F55\u6001");
  const cfg = await readConfig(ctx);
  const label = String(found.maskedPhone || found.phone || found.userid || "Loomy \u684C\u9762\u8D26\u53F7");
  const account = accountFromSession(found.session, {
    phone: found.phone ? String(found.phone) : void 0,
    maskedPhone: found.maskedPhone ? String(found.maskedPhone) : void 0,
    userid: found.userid ? String(found.userid) : void 0,
    source: "desktop",
    label
  });
  const accounts = upsertAccount(cfg, account);
  await writeConfig(ctx, { accounts, activeAccountId: cfg.activeAccountId || account.id });
  clearAccountCreditCache(account.id);
  resetAccountHealth(account.id);
  log("desktop session imported", account.id, label);
  return { imported: 1 };
}
async function checkinAccount(ctx, accountId2, options = {}) {
  const cfg = await readConfig(ctx);
  const list = readAccounts(cfg);
  const target = accountId2 ? list.find((a) => a.id === accountId2) : list.find((a) => a.id === cfg.activeAccountId) ?? list[0];
  if (!target) throw new Error("\u6CA1\u6709\u53EF\u7528\u8D26\u53F7");
  const result = await claimDailyQuota(target.session, { inviteCode: options.inviteCode });
  const cycleDate = result.dailyCycleDate || _pure.beijingCycleDate(Date.now());
  const outcome = !result.ok ? "failed" : result.alreadyProcessed ? "done" : "claimed";
  const message = !result.ok ? result.message || "\u7B7E\u5230\u5931\u8D25" : result.alreadyProcessed ? "\u4ECA\u65E5\u5DF2\u7B7E\u5230\uFF0C\u6BCF\u65E5\u79EF\u5206\u5DF2\u5C31\u7EEA" : `\u7B7E\u5230\u6210\u529F${typeof result.dailyQuota === "number" ? `\uFF0C\u4ECA\u65E5\u4E0A\u9650 ${result.dailyQuota} \u79EF\u5206` : ""}`;
  if (result.ok) {
    const nextAccounts = list.map(
      (a) => a.id === target.id ? {
        ...a,
        lastCheckinDate: cycleDate,
        ...typeof result.dailyQuota === "number" && result.dailyQuota > 0 ? { dailyQuota: result.dailyQuota, dailyCycleDate: cycleDate } : {}
      } : a
    );
    await writeConfig(ctx, { accounts: nextAccounts });
    clearAccountCreditCache(target.id);
    recordAccountSuccess(target);
  }
  let tasks;
  if (options.claimTasks) {
    try {
      const ob = await fetchOnboarding(target.session);
      tasks = await claimAllTasks(target.session, ob?.tasks ?? {});
    } catch (e) {
      tasks = { error: e?.message || String(e) };
    }
  }
  return { outcome, message, result, tasks };
}

// src/adapter.ts
var API_URL2 = "https://loomyad.xunfei.cn/api/v1/chat/completions";
var STREAM_IDLE_TIMEOUT_MS = 18e4;
var REQUEST_IMAGE_MAX_PIXELS = 4194304;
var REQUEST_IMAGE_MAX_BYTES = 1048576;
var MAX_REQUEST_IMAGE_BYTES = 10 * 1024 * 1024;
var MAX_REQUEST_IMAGES = 8;
var LOOMY_RETRY_POLICY = resolveRetryPolicy(
  {
    mode: "normal",
    maxRetries: 4,
    retryableCodes: [EMPTY_RESPONSE_CODE, "RATE_LIMIT", "SERVER", "TIMEOUT", "TRANSPORT"],
    backoff: {
      initialDelayMs: 600,
      maxDelayMs: 8e3,
      jitterRatio: 0.2
    }
  },
  "dsh-connect-loomy retryPolicy"
);
function toDshModelInfo(m, imageIds) {
  const id = String(m?.id ?? "");
  const imgAllowed = imageIds ? imageIds.includes(id) : Boolean(m?.capabilities?.input?.image);
  const modalities = imgAllowed ? ["text", "image"] : ["text"];
  return {
    provider: LOOMY_PROVIDER,
    id,
    name: String(m?.name || id),
    inputModalities: modalities
  };
}
var DSH_EFFORT_ORDER = ["off", "minimal", "low", "medium", "high", "xhigh", "max"];
var EFFORT_LABELS = {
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
    ...efforts.length > 0 ? {
      reasoning: {
        efforts: efforts.map((eid) => ({ id: ReasoningEffortId(eid), name: effortDisplayName(eid) })),
        ...defaultEffort ? { defaultEffort: ReasoningEffortId(defaultEffort) } : {}
      }
    } : {}
  };
}
function blocksToText(content) {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  const parts = [];
  for (const block of content) {
    if (!block || typeof block !== "object") continue;
    if (block.type === "text" && typeof block.text === "string") {
      parts.push(block.text);
    } else if (block.type === "image" && block.attachment) {
      parts.push(`[image: ${block.attachment.name || block.attachment.id || "attachment"}]`);
    } else if (block.type === "file" && block.attachment) {
      parts.push(`[file: ${block.attachment.name || block.attachment.id || "attachment"}]`);
    }
  }
  return parts.join("\n");
}
function toOpenAiMessages(options) {
  const out = [];
  if (typeof options.system === "string" && options.system.length > 0) {
    out.push({ role: "system", content: options.system });
  }
  for (const msg of options.messages ?? []) {
    if (!msg || typeof msg !== "object") continue;
    if (msg.role === "system" || msg.role === "user") {
      const content = blocksToText(msg.content);
      if (msg.role === "system" && content.length === 0) continue;
      out.push({ role: msg.role, content });
      continue;
    }
    if (msg.role === "developer") {
      const content = blocksToText(msg.content);
      if (content.length > 0) out.push({ role: "system", content });
      continue;
    }
    if (msg.role === "assistant") {
      const blocks = Array.isArray(msg.content) ? msg.content : [];
      const textParts = [];
      const toolCalls = [];
      for (const b of blocks) {
        if (b?.type === "text" && typeof b.text === "string") textParts.push(b.text);
        else if (b?.type === "tool-call") {
          const rawArgs = typeof b.arguments === "string" ? b.arguments : JSON.stringify(b.arguments ?? {});
          toolCalls.push({
            id: String(b.id),
            type: "function",
            function: {
              name: String(b.name || ""),
              arguments: rawArgs || "{}"
            }
          });
        }
      }
      const entry = { role: "assistant", content: textParts.join("") || (toolCalls.length ? null : "") };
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
async function resolveImageDataUri(attachments, ref, signal) {
  if (!attachments || !ref) return void 0;
  try {
    if (typeof attachments.readImageRequest === "function") {
      const target = {
        ...requestImageDimensions(ref.width || 1024, ref.height || 1024, REQUEST_IMAGE_MAX_PIXELS),
        maxBytes: REQUEST_IMAGE_MAX_BYTES
      };
      const ver = await attachments.readImageRequest(ref, target, signal);
      if (ver?.data) {
        const buf = Buffer.from(ver.data);
        const mime = ver.mediaType || ref.mediaType || "image/jpeg";
        return {
          dataUri: `data:${mime};base64,${buf.toString("base64")}`,
          bytes: buf.byteLength,
          width: ver.width || ref.width || 0,
          height: ver.height || ref.height || 0
        };
      }
    }
  } catch (err) {
    if (signal?.aborted) throw err;
  }
  try {
    if (typeof attachments.imageHostPath === "function") {
      const hostPath = attachments.imageHostPath(ref);
      if (hostPath) {
        const buf = await readFile(hostPath);
        const mime = ref.mediaType || "image/png";
        return {
          dataUri: `data:${mime};base64,${buf.toString("base64")}`,
          bytes: buf.byteLength,
          width: ref.width || 0,
          height: ref.height || 0
        };
      }
    }
  } catch {
  }
  return void 0;
}
async function buildOpenAiMessages(ctx, options, supportsImages) {
  const messages = options.messages ?? [];
  const hasImages = supportsImages && messages.some(
    (m) => Array.isArray(m?.content) && m.content.some((b) => b?.type === "image")
  );
  if (!hasImages) return toOpenAiMessages(options);
  let attachments;
  try {
    attachments = ctx.get?.("attachments");
  } catch {
  }
  if (!attachments) return toOpenAiMessages(options);
  const fsSvc = (() => {
    try {
      return ctx.get?.("fs");
    } catch {
      return void 0;
    }
  })();
  const resolveAccess = (ref) => {
    try {
      if (fsSvc && typeof fsSvc.processPathFromHostPath === "function") {
        return resolveImageAttachmentAccess(attachments, (p) => fsSvc.processPathFromHostPath(p), ref);
      }
    } catch {
    }
    return void 0;
  };
  const imageCache = /* @__PURE__ */ new Map();
  for (const m of messages) {
    if (!Array.isArray(m?.content)) continue;
    for (const b of m.content) {
      if (b?.type === "image" && b.offloaded !== true && b.attachment?.attachmentId) {
        const id = String(b.attachment.attachmentId);
        if (!imageCache.has(id)) {
          const loaded = await resolveImageDataUri(attachments, b.attachment, options.signal);
          if (loaded) imageCache.set(id, loaded);
        }
      }
    }
  }
  if (imageCache.size > 0) {
    const offloadCount = requiredImageOffload(
      messages,
      {
        representation: "base64",
        maxBytes: MAX_REQUEST_IMAGE_BYTES,
        maxImages: MAX_REQUEST_IMAGES
      },
      (block) => imageCache.get(String(block?.attachment?.attachmentId))?.bytes ?? 0
    );
    if (offloadCount > 0) {
      throw new LlmError(
        `Loomy \u8BF7\u6C42\u5305\u542B\u8FC7\u591A\u56FE\u7247\uFF0C\u9700\u8981\u5378\u8F7D\u6700\u65E7\u7684 ${offloadCount} \u5F20\u56FE\u7247`,
        IMAGE_OFFLOAD_REQUIRED_CODE,
        { offloadImages: offloadCount }
      );
    }
  }
  const out = [];
  if (typeof options.system === "string" && options.system.length > 0) {
    out.push({ role: "system", content: options.system });
  }
  const convertBlocks = (blocks) => {
    if (typeof blocks === "string") return blocks;
    if (!Array.isArray(blocks)) return "";
    const parts = [];
    let sawImageUrl = false;
    for (const b of blocks) {
      if (!b || typeof b !== "object") continue;
      if (b.type === "text" && typeof b.text === "string" && b.text.length > 0) {
        parts.push({ type: "text", text: b.text });
      } else if (b.type === "file" && b.attachment) {
        parts.push({ type: "text", text: `[file: ${b.attachment.name || b.attachment.id || "attachment"}]` });
      } else if (b.type === "image" && b.attachment) {
        if (b.offloaded === true) {
          parts.push({ type: "text", text: offloadedImageText(b.attachment, resolveAccess(b.attachment)) });
          continue;
        }
        const loaded = imageCache.get(String(b.attachment.attachmentId));
        if (!loaded) {
          parts.push({ type: "text", text: `[image: ${b.attachment.name || b.attachment.id || "attachment"}]` });
          continue;
        }
        sawImageUrl = true;
        parts.push({
          type: "text",
          text: requestImageHandleText(
            b.attachment,
            { width: loaded.width, height: loaded.height },
            resolveAccess(b.attachment)
          )
        });
        parts.push({
          type: "image_url",
          image_url: { url: loaded.dataUri }
        });
      }
    }
    if (!sawImageUrl) {
      return parts.map((p) => p.type === "text" ? p.text : "").join("\n");
    }
    return parts;
  };
  for (const msg of messages) {
    if (!msg || typeof msg !== "object") continue;
    if (msg.role === "system" || msg.role === "user") {
      const content = convertBlocks(msg.content);
      if (msg.role === "system" && (!content || typeof content === "string" && content.length === 0)) continue;
      out.push({ role: msg.role, content });
      continue;
    }
    if (msg.role === "developer") {
      const content = blocksToText(msg.content);
      if (content.length > 0) out.push({ role: "system", content });
      continue;
    }
    if (msg.role === "assistant") {
      const blocks = Array.isArray(msg.content) ? msg.content : [];
      const textParts = [];
      const toolCalls = [];
      for (const b of blocks) {
        if (b?.type === "text" && typeof b.text === "string") textParts.push(b.text);
        else if (b?.type === "tool-call") {
          const rawArgs = typeof b.arguments === "string" ? b.arguments : JSON.stringify(b.arguments ?? {});
          toolCalls.push({
            id: String(b.id),
            type: "function",
            function: {
              name: String(b.name || ""),
              arguments: rawArgs || "{}"
            }
          });
        }
      }
      const entry = { role: "assistant", content: textParts.join("") || (toolCalls.length ? null : "") };
      if (toolCalls.length) entry.tool_calls = toolCalls;
      out.push(entry);
      continue;
    }
    if (msg.role === "tool") {
      const toolCallId = msg.toolCallId ?? msg.source?.callId;
      out.push({
        role: "tool",
        ...toolCallId ? { tool_call_id: String(toolCallId) } : {},
        content: convertBlocks(msg.content)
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
  const usage = {
    inputTokens: Number.isFinite(inputTokens) ? inputTokens : 0,
    outputTokens: Number.isFinite(outputTokens) ? outputTokens : 0,
    ...Number.isFinite(totalRaw) && totalRaw > 0 ? { totalTokens: totalRaw } : {},
    ...Number.isFinite(cacheRead) && cacheRead > 0 ? { cacheReadTokens: cacheRead } : {},
    ...Number.isFinite(reasoningTokens) && reasoningTokens > 0 ? { reasoningTokens } : {}
  };
  return usage;
}
function extractErrorDetails(rawText, status) {
  const trimmed = rawText.trim();
  if (!trimmed) return { message: status ? `Loomy \u4E0A\u6E38\u8FD4\u56DE HTTP ${status}` : "Loomy \u4E0A\u6E38\u8BF7\u6C42\u5931\u8D25" };
  try {
    const parsed = JSON.parse(trimmed);
    const errObj = parsed?.error && typeof parsed.error === "object" ? parsed.error : parsed;
    const message = String(errObj?.message || parsed?.desc || parsed?.msg || trimmed).slice(0, 320);
    const code = typeof errObj?.code === "string" ? errObj.code : typeof parsed?.code === "string" ? parsed.code : void 0;
    const retryAfterSec = Number(errObj?.retry_after ?? parsed?.retry_after);
    const retryAfterMs = Number.isFinite(retryAfterSec) && retryAfterSec > 0 ? Math.round(retryAfterSec * 1e3) : void 0;
    return { message, code, retryAfterMs };
  } catch {
    return { message: trimmed.slice(0, 320) };
  }
}
function classifyFailure(error, opts) {
  if (opts.callerAborted) {
    return {
      poolOutcome: "error",
      failoverEligible: false,
      llmError: new LlmError("\u8BF7\u6C42\u5DF2\u53D6\u6D88", "ABORTED", { cause: error })
    };
  }
  const rawMsg = opts.message || (error instanceof Error ? error.message : String(error ?? "Loomy \u4E0A\u6E38\u9519\u8BEF"));
  const status = opts.status ?? error?.status;
  const code = opts.code ?? error?.code;
  if (status === 413 || isContextWindowExceededError(rawMsg) || /上下文超出长度限制|context_length_exceeded|maximum context length|prompt is too long|too many tokens/i.test(rawMsg)) {
    return {
      poolOutcome: "error",
      failoverEligible: false,
      llmError: new LlmError(rawMsg, CONTEXT_WINDOW_EXCEEDED_CODE, {
        ...status && status >= 100 && status <= 599 ? { status } : {},
        cause: error
      })
    };
  }
  if (status === 401 || status === 403 || _pure.isAuthErrorCode(code || "") || error?.signIn === "expired") {
    return {
      poolOutcome: "rejected",
      failoverEligible: true,
      llmError: new LlmError(rawMsg, "AUTH", {
        ...status && status >= 100 && status <= 599 ? { status } : { status: 401 },
        cause: error
      })
    };
  }
  if (_pure.looksLikeInsufficientPoints(rawMsg) || isQuotaExceededError(rawMsg)) {
    return {
      poolOutcome: "out-of-credit",
      failoverEligible: true,
      llmError: new LlmError(rawMsg, QUOTA_EXCEEDED_CODE, { status: 429, cause: error })
    };
  }
  if (status === 429 || code === "rate_limited") {
    const busy = /模型服务当前繁忙|model.?busy|overloaded/i.test(rawMsg);
    return {
      poolOutcome: busy ? "model-busy" : "rate-limited",
      failoverEligible: true,
      retryAfterMs: opts.retryAfterMs,
      llmError: new LlmError(rawMsg, "RATE_LIMIT", {
        status: 429,
        ...opts.retryAfterMs ? { providerRetryAfterMs: opts.retryAfterMs } : {},
        cause: error
      })
    };
  }
  if (status === 504 || code === "upstream_timeout" || isTimeoutError(error)) {
    return {
      poolOutcome: "error",
      failoverEligible: true,
      llmError: new LlmError(rawMsg, "TIMEOUT", { status: 504, cause: error })
    };
  }
  if (status === 503 || status === 502 || status === 500 || code === "upstream_unavailable") {
    const busy = /no_provider_error|模型服务当前繁忙|temporarily unavailable|overloaded/i.test(rawMsg);
    return {
      poolOutcome: busy ? "model-busy" : "error",
      failoverEligible: true,
      llmError: new LlmError(rawMsg, "SERVER", { status: status ?? 503, cause: error })
    };
  }
  if (isTransientNetworkError(error)) {
    return {
      poolOutcome: "error",
      failoverEligible: true,
      llmError: new LlmError(rawMsg, "TRANSPORT", { cause: error })
    };
  }
  if (status === 400 || status === 422) {
    return {
      poolOutcome: "error",
      failoverEligible: false,
      llmError: new LlmError(rawMsg, "INVALID_REQUEST", { status, cause: error })
    };
  }
  return {
    poolOutcome: "error",
    failoverEligible: true,
    llmError: new LlmError(rawMsg, "SERVER", {
      ...status && status >= 100 && status <= 599 ? { status } : {},
      cause: error
    })
  };
}
var InBandStreamError = class extends Error {
  status;
  code;
  retryAfterMs;
  signIn;
  constructor(message, opts) {
    super(message);
    this.name = "InBandStreamError";
    this.status = opts?.status;
    this.code = opts?.code;
    this.retryAfterMs = opts?.retryAfterMs;
    this.signIn = opts?.signIn;
  }
};
async function readWithIdleWatchdog(reader, idleMs, callerSignal) {
  if (callerSignal?.aborted) {
    try {
      await reader.cancel();
    } catch {
    }
    throw new LlmError("\u8BF7\u6C42\u5DF2\u53D6\u6D88", "ABORTED");
  }
  let timer;
  let onAbort;
  try {
    return await Promise.race([
      reader.read(),
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          void reader.cancel().catch(() => {
          });
          reject(Object.assign(new Error(`Loomy \u6D41\u5F0F\u901A\u9053 ${Math.round(idleMs / 1e3)} \u79D2\u65E0\u6570\u636E\u54CD\u5E94`), { name: "TimeoutError", status: 504 }));
        }, idleMs);
        timer?.unref?.();
        if (callerSignal) {
          onAbort = () => {
            void reader.cancel().catch(() => {
            });
            reject(new LlmError("\u8BF7\u6C42\u5DF2\u53D6\u6D88", "ABORTED"));
          };
          callerSignal.addEventListener("abort", onAbort, { once: true });
        }
      })
    ]);
  } finally {
    if (timer !== void 0) clearTimeout(timer);
    if (callerSignal && onAbort) callerSignal.removeEventListener("abort", onAbort);
  }
}
var LoomyAdapter = class extends LlmAdapter {
  constructor(ctx) {
    super();
    this.ctx = ctx;
  }
  ctx;
  providerInfo(provider) {
    if (provider !== LOOMY_PROVIDER) throw new Error("unknown provider: " + provider);
    return { id: LOOMY_PROVIDER, name: LOOMY_PROVIDER_NAME };
  }
  providerRetryPolicy(_provider) {
    return LOOMY_RETRY_POLICY;
  }
  async listModels(_provider) {
    const cfg = await readConfig(this.ctx);
    if (cfg.enabled === false) return [];
    const caps = capabilitiesOf(cfg);
    const account = pickBestAccountSession(cfg);
    const map = await discoveryModels(account?.session);
    const all = sortModelsByOrder(Object.values(map), cfg.modelOrder);
    const enabledSet = new Set(cfg?.enabledModelIds?.map(String) ?? []);
    const filtered = enabledSet.size > 0 ? all.filter((m) => enabledSet.has(String(m.id))) : all;
    const imgIds = caps.imageModelIds.length ? caps.imageModelIds : void 0;
    return filtered.map((m) => toDshModelInfo(m, imgIds));
  }
  async resolveModel(_provider, model, _signal) {
    const cfg = await readConfig(this.ctx);
    if (cfg.enabled === false) {
      throw new LlmError("Loomy \u4F9B\u5E94\u5546\u5DF2\u505C\u7528\uFF0C\u8BF7\u5728\u8BBE\u7F6E\u4E2D\u91CD\u65B0\u542F\u7528", "INVALID_CONFIG");
    }
    const account = pickBestAccountSession(cfg);
    const map = await discoveryModels(account?.session);
    const found = map[model] ?? Object.values(map).find((m) => m.id === model);
    if (found) return toDshResolvedModelInfo(found, cfg);
    return { provider: LOOMY_PROVIDER, id: model, name: model, inputModalities: ["text"] };
  }
  async prepareCall(provider, model, signal) {
    const modelInfo = await this.resolveModel(provider, model, signal);
    return {
      model: modelInfo,
      stream: (options) => this.streamWithModelInfo(options, modelInfo)
    };
  }
  async *stream(options) {
    const modelInfo = await this.resolveModel(options.provider || LOOMY_PROVIDER, options.model, options.signal);
    yield* this.streamWithModelInfo(options, modelInfo);
  }
  async *streamWithModelInfo(options, modelInfo) {
    if (options.signal?.aborted) {
      throw new LlmError("\u8BF7\u6C42\u5DF2\u53D6\u6D88", "ABORTED");
    }
    const cfg = await readConfig(this.ctx);
    if (cfg.enabled === false) {
      throw new LlmError("Loomy \u4F9B\u5E94\u5546\u5DF2\u505C\u7528\uFF0C\u8BF7\u5728\u8BBE\u7F6E\u4E2D\u91CD\u65B0\u542F\u7528", "INVALID_CONFIG");
    }
    const caps = capabilitiesOf(cfg);
    const candidates = selectPoolCandidates(cfg, options.model);
    if (!candidates.length) {
      throw new LlmError("\u5C1A\u672A\u6DFB\u52A0 Loomy \u8D26\u53F7\uFF0C\u8BF7\u5728\u63D2\u4EF6\u8BBE\u7F6E\u4E2D\u5BFC\u5165\u4F1A\u8BDD\u6216\u77ED\u4FE1\u767B\u5F55", "MISSING_CREDENTIAL", { status: 401 });
    }
    const maxTry = caps.poolFailoverEnabled ? candidates.length : 1;
    const supportsImages = Boolean(modelInfo.inputModalities?.includes("image"));
    const openAiMessages = await buildOpenAiMessages(this.ctx, options, supportsImages);
    const body = {
      model: options.model,
      messages: openAiMessages,
      stream: true
    };
    if (options.tools?.length) {
      body.tools = options.tools.map((t) => ({
        type: "function",
        function: {
          name: t.name,
          description: t.description,
          parameters: t.parameters
        }
      }));
    }
    if (typeof options.temperature === "number") body.temperature = options.temperature;
    if (typeof options.maxTokens === "number") body.max_tokens = options.maxTokens;
    if (Array.isArray(options.stop) && options.stop.length) body.stop = options.stop;
    const bestSession = candidates[0]?.session;
    const modelCatalog = await discoveryModels(bestSession).catch(() => ({}));
    const modelEntry = modelCatalog[options.model] ?? Object.values(modelCatalog).find((m) => m.id === options.model);
    const effort = toUpstreamEffortId(
      options.reasoningEffort ?? (modelEntry ? resolveDefaultDshEffort(modelEntry, cfg) : caps.defaultEfforts[options.model])
    );
    if (effort) body.reasoning = { effort };
    const serializedBody = JSON.stringify(body);
    const sessionHeader = options.sessionId ? String(options.sessionId) : "";
    let lastLlmError;
    for (let i = 0; i < maxTry; i++) {
      const account = candidates[i];
      if (options.signal?.aborted) {
        throw new LlmError("\u8BF7\u6C42\u5DF2\u53D6\u6D88", "ABORTED");
      }
      let emittedVisible = false;
      const credential = _pureCredential(account);
      const usage = await readUsage(credential).catch(() => void 0);
      try {
        const headers = { "content-type": "application/json" };
        if (sessionHeader) headers["x-loomy-session"] = sessionHeader;
        const response = await chatFetch({
          input: API_URL2,
          init: {
            method: "POST",
            headers,
            body: serializedBody,
            signal: options.signal
          },
          credential,
          session: credential.session,
          usageValue: usage
        });
        if (!response.ok) {
          const text = await response.text().catch(() => "");
          const details = extractErrorDetails(text, response.status);
          const classified = classifyFailure(void 0, {
            status: response.status,
            message: details.message,
            code: details.code,
            retryAfterMs: details.retryAfterMs,
            callerAborted: options.signal?.aborted
          });
          throw Object.assign(classified.llmError, { _classified: classified });
        }
        const contentType = (response.headers.get("content-type") || "").toLowerCase();
        if (!contentType.includes("text/event-stream")) {
          const data = await response.json().catch(() => ({}));
          if (data?.error) {
            const msg2 = String(data.error.message || data.error.msg || "Loomy \u4E0A\u6E38\u8FD4\u56DE\u9519\u8BEF");
            throw new InBandStreamError(msg2, {
              status: Number(data.error.status) || 502,
              code: typeof data.error.code === "string" ? data.error.code : void 0,
              signIn: typeof data.error.signIn === "string" ? data.error.signIn : void 0
            });
          }
          const choice = data?.choices?.[0];
          const msg = choice?.message;
          let nextIdx2 = 0;
          const reasoning = msg?.reasoning_content ?? msg?.reasoning;
          if (reasoning) {
            emittedVisible = true;
            yield { type: "reasoning-delta", index: nextIdx2++, text: String(reasoning) };
          }
          const text = msg?.content ?? choice?.text;
          if (text) {
            emittedVisible = true;
            yield { type: "text-delta", index: nextIdx2++, text: String(text) };
          }
          let hasToolCalls = false;
          if (Array.isArray(msg?.tool_calls)) {
            for (const tc of msg.tool_calls) {
              hasToolCalls = true;
              emittedVisible = true;
              const idx = nextIdx2++;
              const argsStr = typeof tc?.function?.arguments === "string" ? tc.function.arguments : JSON.stringify(tc?.function?.arguments ?? {});
              yield {
                type: "tool-call-delta",
                index: idx,
                id: ToolCallId(String(tc?.id || `call_${idx}`)),
                name: tc?.function?.name ? String(tc.function.name) : void 0,
                argumentsDelta: argsStr || "{}"
              };
            }
          }
          if (!emittedVisible) {
            throw new LlmError("Loomy \u4E0A\u6E38\u8FD4\u56DE\u4E86\u7A7A\u54CD\u5E94\uFF08\u672A\u751F\u6210\u5185\u5BB9\uFF09", EMPTY_RESPONSE_CODE);
          }
          recordAccountSuccess(account, options.model);
          if (i > 0 && caps.poolFailoverEnabled) {
            void setActiveAccountSafe(this.ctx, account.id);
          }
          const mappedUsage = mapTokenUsage(data?.usage);
          if (mappedUsage) yield { type: "usage", usage: mappedUsage };
          const finishReason = choice?.finish_reason === "length" ? { kind: "max-tokens" } : hasToolCalls || choice?.finish_reason === "tool_calls" ? { kind: "tool-calls" } : { kind: "stop" };
          yield { type: "finish", reason: finishReason };
          return;
        }
        const reader = response.body?.getReader();
        if (!reader) throw new LlmError("Loomy \u4E0A\u6E38\u8FD4\u56DE\u7A7A\u54CD\u5E94\u6D41", "TRANSPORT");
        const decoder = new TextDecoder();
        let buffer = "";
        let nextIdx = 0;
        let reasoningIdx;
        let textIdx;
        const toolIndices = /* @__PURE__ */ new Map();
        let upstreamFinishReason;
        let sawDone = false;
        const processFrame = (frame) => {
          const chunks = [];
          for (const rawLine of frame.split("\n")) {
            const line = rawLine.trimEnd();
            if (!line || line.startsWith(":")) continue;
            if (!line.startsWith("data:")) continue;
            const payload = line.slice(5).trim();
            if (!payload) continue;
            if (payload === "[DONE]") {
              sawDone = true;
              continue;
            }
            let json;
            try {
              json = JSON.parse(payload);
            } catch {
              continue;
            }
            if (json?.error) {
              const msg = String(json.error.message || json.error.msg || "Loomy \u4E0A\u6E38\u6D41\u5F0F\u9519\u8BEF");
              throw new InBandStreamError(msg, {
                status: Number(json.error.status) || void 0,
                code: typeof json.error.code === "string" ? json.error.code : void 0,
                signIn: typeof json.error.signIn === "string" ? json.error.signIn : void 0
              });
            }
            const choice = json?.choices?.[0];
            if (choice?.finish_reason) upstreamFinishReason = String(choice.finish_reason);
            const delta = choice?.delta || {};
            if (delta.reasoning_content || delta.reasoning) {
              if (reasoningIdx === void 0) reasoningIdx = nextIdx++;
              emittedVisible = true;
              chunks.push({ type: "reasoning-delta", index: reasoningIdx, text: String(delta.reasoning_content || delta.reasoning) });
            }
            if (delta.content) {
              if (textIdx === void 0) textIdx = nextIdx++;
              emittedVisible = true;
              chunks.push({ type: "text-delta", index: textIdx, text: String(delta.content) });
            }
            if (Array.isArray(delta.tool_calls)) {
              for (const tc of delta.tool_calls) {
                const rawIdx = typeof tc?.index === "number" ? tc.index : 0;
                let slot = toolIndices.get(rawIdx);
                if (!slot) {
                  slot = { blockIndex: nextIdx++, id: String(tc?.id || `call_${rawIdx}`) };
                  toolIndices.set(rawIdx, slot);
                } else if (tc?.id) {
                  slot.id = String(tc.id);
                }
                emittedVisible = true;
                const argsDelta = typeof tc?.function?.arguments === "string" ? tc.function.arguments : tc?.function?.arguments !== void 0 ? JSON.stringify(tc.function.arguments) : "";
                chunks.push({
                  type: "tool-call-delta",
                  index: slot.blockIndex,
                  id: ToolCallId(slot.id),
                  ...tc?.function?.name ? { name: String(tc.function.name) } : {},
                  argumentsDelta: argsDelta
                });
              }
            }
            const mappedUsage = mapTokenUsage(json?.usage);
            if (mappedUsage) chunks.push({ type: "usage", usage: mappedUsage });
          }
          return chunks;
        };
        try {
          while (true) {
            const { value, done } = await readWithIdleWatchdog(reader, STREAM_IDLE_TIMEOUT_MS, options.signal);
            if (done) break;
            buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");
            let split;
            while ((split = buffer.indexOf("\n\n")) >= 0) {
              const frame = buffer.slice(0, split);
              buffer = buffer.slice(split + 2);
              for (const chunk of processFrame(frame)) yield chunk;
            }
          }
          buffer += decoder.decode().replace(/\r\n/g, "\n");
          if (buffer.trim()) {
            for (const chunk of processFrame(buffer)) yield chunk;
          }
        } finally {
          try {
            await reader.cancel();
          } catch {
          }
        }
        if (!emittedVisible) {
          throw new LlmError("Loomy \u4E0A\u6E38\u8FD4\u56DE\u4E86\u7A7A\u54CD\u5E94\uFF08\u672A\u751F\u6210\u5185\u5BB9\uFF09", EMPTY_RESPONSE_CODE);
        }
        if (!sawDone && !upstreamFinishReason) {
          throw new LlmError("Loomy \u6D41\u5F0F\u54CD\u5E94\u63D0\u524D\u65AD\u5F00\uFF08\u672A\u6536\u5230\u7ED3\u675F\u6807\u8BB0\uFF09", "TRANSPORT");
        }
        recordAccountSuccess(account, options.model);
        if (i > 0 && caps.poolFailoverEnabled) {
          void setActiveAccountSafe(this.ctx, account.id);
        }
        const reason = upstreamFinishReason === "length" ? { kind: "max-tokens" } : toolIndices.size > 0 || upstreamFinishReason === "tool_calls" ? { kind: "tool-calls" } : { kind: "stop" };
        yield { type: "finish", reason };
        return;
      } catch (err) {
        if (options.signal?.aborted || err?.code === "ABORTED") {
          throw err instanceof LlmError ? err : new LlmError("\u8BF7\u6C42\u5DF2\u53D6\u6D88", "ABORTED", { cause: err });
        }
        if (err instanceof LlmError && err.code === IMAGE_OFFLOAD_REQUIRED_CODE) {
          throw err;
        }
        if (emittedVisible) {
          if (err instanceof LlmError) throw err;
          const classified2 = classifyFailure(err, {
            status: err?.status,
            message: err?.message,
            code: err?.code
          });
          throw classified2.llmError;
        }
        let classified;
        if (err?._classified) {
          classified = err._classified;
        } else if (err instanceof LlmError && err.code === EMPTY_RESPONSE_CODE) {
          classified = {
            poolOutcome: "error",
            failoverEligible: true,
            llmError: err
          };
        } else {
          classified = classifyFailure(err, {
            status: err?.status,
            message: err?.message,
            code: err?.code,
            retryAfterMs: err?.retryAfterMs,
            callerAborted: options.signal?.aborted
          });
        }
        recordFailure(`${options.model} [${account.label || account.id}]: ${classified.llmError.message}`);
        recordAccountOutcome(account, classified.poolOutcome, classified.llmError.message, {
          modelId: options.model,
          retryAfterMs: classified.retryAfterMs
        });
        lastLlmError = classified.llmError;
        const hasMore = i + 1 < maxTry;
        if (!classified.failoverEligible || !hasMore) {
          throw classified.llmError;
        }
        const ok = await sleepAbortable(250, options.signal);
        if (!ok) throw new LlmError("\u8BF7\u6C42\u5DF2\u53D6\u6D88", "ABORTED");
      }
    }
    throw lastLlmError ?? new LlmError("Loomy \u6240\u6709\u5019\u9009\u8D26\u53F7\u5747\u8BF7\u6C42\u5931\u8D25", "SERVER");
  }
};
function _pureCredential(account) {
  const cred = credentialOf2(account.session);
  if (account.dailyQuota) cred.dailyQuota = account.dailyQuota;
  if (account.dailyCycleDate) cred.dailyCycleDate = account.dailyCycleDate;
  if (account.phone) cred.phone = account.phone;
  if (account.userid) cred.accountId = account.userid;
  return cred;
}
function createLoomyAdapter(ctx) {
  return new LoomyAdapter(ctx);
}

// src/routes.ts
var MAX_BODY_BYTES = 1024 * 1024;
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
    if (total > MAX_BODY_BYTES) throw new Error("\u8BF7\u6C42\u4F53\u8FC7\u5927");
    chunks.push(buf);
  }
  const text = Buffer.concat(chunks).toString("utf8").trim();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("JSON \u8BF7\u6C42\u4F53\u683C\u5F0F\u9519\u8BEF");
  }
}
function disposeHandle(handle) {
  if (typeof handle === "function") handle();
  else if (handle && typeof handle.dispose === "function") {
    handle.dispose();
  }
}
function refreshDiscovery(ctx) {
  try {
    ;
    ctx.emit?.("llm/models-updated", { provider: LOOMY_PROVIDER });
  } catch {
  }
  try {
    ;
    ctx.emit?.("llm/adapters-updated");
  } catch {
  }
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
              const url = new URL(req.url ?? "/", "http://127.0.0.1");
              await fn(req, res, url);
            } catch (error) {
              const msg = error?.message || String(error);
              recordFailure(msg);
              sendJson(res, 500, { error: msg });
            }
          }
        });
        disposers.push(() => disposeHandle(handle));
      } else if (typeof server[method.toLowerCase()] === "function") {
        server[method.toLowerCase()](fullPath, async (c) => {
          const fakeReq = { method, url: fullPath, body: c?.body };
          const fakeRes = {
            _status: 200,
            writeHead: (status) => {
              fakeRes._status = status;
            },
            end: (text) => c.status(fakeRes._status || 200).json(JSON.parse(text))
          };
          const url = new URL("http://127.0.0.1" + fullPath);
          if (c?.query && typeof c.query === "object") {
            for (const [k, v] of Object.entries(c.query)) {
              if (v !== void 0) url.searchParams.set(k, String(v));
            }
          }
          await fn(fakeReq, fakeRes, url);
        });
      }
    };
    mount("/status", "GET", async (_req, res, url) => {
      const detail = url.searchParams.get("detail") === "1";
      const snap = await buildSnapshot(ctx, { detail });
      sendJson(res, 200, snap);
    });
    mount("/snapshot", "GET", async (_req, res, url) => {
      const fast = url.searchParams.get("fast") === "1";
      const detail = url.searchParams.get("detail") === "1";
      const forceCredits = url.searchParams.get("refresh") === "1";
      const snap = await buildSnapshot(ctx, { detail, forceCredits, fast });
      sendJson(res, 200, snap);
    });
    mount("/toggle", "POST", async (req, res) => {
      const body = await readJsonBody(req);
      await writeConfig(ctx, { enabled: body.enabled !== false });
      refreshDiscovery(ctx);
      sendJson(res, 200, await buildSnapshot(ctx));
    });
    mount("/account-credits", "GET", async (_req, res, url) => {
      const force = url.searchParams.get("refresh") === "1";
      const snap = await buildSnapshot(ctx, { forceCredits: force });
      sendJson(res, 200, {
        accounts: snap.accounts.map((a) => ({
          id: a.id,
          accountName: a.label || a.maskedPhone || a.phone || a.id,
          selected: a.current,
          current: a.current,
          credits: a.credits?.total,
          daily: a.credits?.daily,
          permanent: a.credits?.permanent,
          dailyQuota: a.credits?.dailyQuota,
          nearestExpiryMs: a.credits?.dailyResetAt ? Date.parse(a.credits.dailyResetAt) : void 0
        }))
      });
    });
    mount("/accounts/import", "POST", async (req, res) => {
      const body = await readJsonBody(req);
      const session = typeof body.session === "string" ? body.session.trim() : "";
      if (!session) return sendJson(res, 400, { error: "\u7F3A\u5C11 session" });
      const cfg = await readConfig(ctx);
      const account = accountFromSession(session, {
        label: body.label,
        phone: body.phone,
        userid: body.userid,
        source: "manual"
      });
      const accounts = upsertAccount(cfg, account);
      await writeConfig(ctx, { accounts, activeAccountId: cfg.activeAccountId || account.id });
      clearAccountCreditCache(account.id);
      resetAccountHealth(account.id);
      refreshDiscovery(ctx);
      sendJson(res, 200, { ok: true, account: publicAccount(account), snapshot: await buildSnapshot(ctx, { detail: true }) });
    });
    mount("/accounts/desktop", "POST", async (_req, res) => {
      try {
        await importDesktopIntoPool(ctx);
        refreshDiscovery(ctx);
        sendJson(res, 200, { ok: true, snapshot: await buildSnapshot(ctx, { detail: true }) });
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
        sendJson(res, 200, { ok: true, activeAccountId, snapshot: await buildSnapshot(ctx, { detail: true }) });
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
      await writeConfig(ctx, { accounts, activeAccountId });
      clearAccountCreditCache(targetId);
      resetAccountHealth(targetId);
      refreshDiscovery(ctx);
      sendJson(res, 200, { ok: true, accounts: accounts.map(publicAccount), snapshot: await buildSnapshot(ctx, { detail: true }) });
    });
    mount("/sms/send", "POST", async (req, res) => {
      const body = await readJsonBody(req);
      try {
        const msgid = await sendSmsCode(String(body.phone || ""));
        sendJson(res, 200, { ok: true, msgid, maskedPhone: _pure.maskPhone(String(body.phone || "")) });
      } catch (error) {
        sendJson(res, 400, { error: error?.message || String(error) });
      }
    });
    mount("/sms/login", "POST", async (req, res) => {
      const body = await readJsonBody(req);
      try {
        const result = await loginBySmsCode(String(body.phone || ""), String(body.code || ""), String(body.msgid || ""));
        if (!result?.session) throw new Error("\u4E0A\u6E38\u672A\u8FD4\u56DE session");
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
        await writeConfig(ctx, { accounts, activeAccountId: account.id });
        clearAccountCreditCache(account.id);
        resetAccountHealth(account.id);
        refreshDiscovery(ctx);
        sendJson(res, 200, { ok: true, account: publicAccount(account), snapshot: await buildSnapshot(ctx, { detail: true }) });
      } catch (error) {
        sendJson(res, 400, { error: error?.message || String(error) });
      }
    });
    mount("/models", "GET", async (_req, res, url) => {
      const cfg = await readConfig(ctx);
      const account = readAccounts(cfg).find((a) => a.id === cfg.activeAccountId) ?? readAccounts(cfg)[0];
      const models = await refreshModels(account?.session, url.searchParams.get("force") === "1");
      sendJson(res, 200, { ok: true, models: Object.values(models) });
    });
    mount("/models/refresh", "POST", async (_req, res) => {
      sendJson(res, 200, await buildSnapshot(ctx, { forceModels: true }));
    });
    mount("/models/save", "POST", async (req, res) => {
      const body = await readJsonBody(req);
      const patch = {};
      if (Array.isArray(body.visibleModelIds)) patch.enabledModelIds = body.visibleModelIds.map(String);
      if (Array.isArray(body.modelOrder)) patch.modelOrder = body.modelOrder.map(String);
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
      if (!modelId) return sendJson(res, 400, { error: "\u7F3A\u5C11 modelId" });
      const probe = await runModelProbe(ctx, modelId, body.speedtest === true);
      const snap = await buildSnapshot(ctx);
      sendJson(res, 200, { ok: true, probe, probes: snap.probes, snapshot: snap });
    });
    mount("/models/probe-batch", "POST", async (req, res) => {
      const body = await readJsonBody(req);
      const snapBefore = await buildSnapshot(ctx);
      const mode = String(body.mode || "enabled");
      const targetIds = mode === "all" ? snapBefore.models.map((m) => m.id) : snapBefore.visibleModelIds;
      const speedtest = mode === "speedtest";
      for (const id of targetIds) {
        await runModelProbe(ctx, id, speedtest);
      }
      const snapAfter = await buildSnapshot(ctx);
      sendJson(res, 200, { ok: true, probes: snapAfter.probes, snapshot: snapAfter });
    });
    mount("/capabilities/save", "POST", async (req, res) => {
      const body = await readJsonBody(req);
      const patch = {};
      if (typeof body.showComposerCredits === "boolean") patch.showCreditsInMainUi = body.showComposerCredits;
      if (body.composerDockPosition === "dock" || body.composerDockPosition === "composer") patch.composerDockPosition = body.composerDockPosition;
      if (typeof body.pollIntervalSec === "number") patch.pollIntervalSec = Math.min(3600, Math.max(30, Math.round(body.pollIntervalSec)));
      if (typeof body.sidebarPanelEnabled === "boolean") patch.sidebarPanelEnabled = body.sidebarPanelEnabled;
      if (body.iconStyle === "mono" || body.iconStyle === "color") patch.iconStyle = body.iconStyle;
      if (typeof body.autoCheckin === "boolean") patch.autoCheckin = body.autoCheckin;
      if (typeof body.autoClaimTasks === "boolean") patch.autoClaimTasks = body.autoClaimTasks;
      if (typeof body.poolFailoverEnabled === "boolean") patch.poolFailoverEnabled = body.poolFailoverEnabled;
      if (typeof body.prioritizeExpiring === "boolean") patch.prioritizeExpiring = body.prioritizeExpiring;
      if (Array.isArray(body.poolOrderIds)) patch.poolOrderIds = body.poolOrderIds.map(String);
      await writeConfig(ctx, patch);
      try {
        ;
        ctx.emit?.("loomy/config-updated");
      } catch {
      }
      sendJson(res, 200, await buildSnapshot(ctx));
    });
    mount("/pool/save", "POST", async (req, res) => {
      const body = await readJsonBody(req);
      const patch = {};
      if (typeof body.poolFailoverEnabled === "boolean") patch.poolFailoverEnabled = body.poolFailoverEnabled;
      if (typeof body.prioritizeExpiring === "boolean") patch.prioritizeExpiring = body.prioritizeExpiring;
      if (typeof body.autoCheckin === "boolean") patch.autoCheckin = body.autoCheckin;
      if (typeof body.autoClaimTasks === "boolean") patch.autoClaimTasks = body.autoClaimTasks;
      if (Array.isArray(body.poolOrderIds)) patch.poolOrderIds = body.poolOrderIds.map(String);
      await writeConfig(ctx, patch);
      try {
        ;
        ctx.emit?.("loomy/config-updated");
      } catch {
      }
      sendJson(res, 200, await buildSnapshot(ctx));
    });
    mount("/pool/sweep", "POST", async (req, res) => {
      const body = await readJsonBody(req);
      const snapshot = await sweepPool(ctx, typeof body.modelId === "string" ? body.modelId : void 0);
      sendJson(res, 200, { ok: true, snapshot });
    });
    mount("/pool/reset", "POST", async (req, res) => {
      const body = await readJsonBody(req);
      resetAccountHealth(typeof body.accountId === "string" && body.accountId ? body.accountId : void 0);
      sendJson(res, 200, { ok: true, snapshot: await buildSnapshot(ctx, { detail: true }) });
    });
    mount("/usage", "GET", async (_req, res) => {
      const cfg = await readConfig(ctx);
      const account = readAccounts(cfg).find((a) => a.id === cfg.activeAccountId) ?? readAccounts(cfg)[0];
      if (!account) return sendJson(res, 404, { error: "\u6CA1\u6709\u53EF\u7528\u8D26\u53F7" });
      try {
        const value = await readUsage(credentialOf2(account.session));
        sendJson(res, 200, { ok: true, usage: publicUsage(value), credits: await fetchBalances(account.session) });
      } catch (error) {
        sendJson(res, 400, { error: error?.message || String(error) });
      }
    });
    mount("/checkin", "POST", async (req, res) => {
      const body = await readJsonBody(req);
      try {
        if (body.all === true) {
          const cfg = await readConfig(ctx);
          const activeList = readAccounts(cfg).filter((a) => !a.disabled);
          if (!activeList.length) throw new Error("\u6CA1\u6709\u53EF\u7528\u8D26\u53F7");
          let claimed = 0;
          let done = 0;
          let failed = 0;
          const results = [];
          for (const acc of activeList) {
            try {
              const out2 = await checkinAccount(ctx, acc.id, {
                inviteCode: body.inviteCode,
                claimTasks: body.tasks === true
              });
              results.push({ accountId: acc.id, outcome: out2.outcome, message: out2.message });
              if (out2.outcome === "claimed") claimed += 1;
              else if (out2.outcome === "done") done += 1;
              else failed += 1;
            } catch (e) {
              results.push({ accountId: acc.id, outcome: "failed", message: e?.message || String(e) });
              failed += 1;
            }
          }
          const snapshot2 = await buildSnapshot(ctx, { detail: true, forceCredits: true });
          const parts = [];
          if (claimed > 0) parts.push(`\u65B0\u7B7E ${claimed} \u4E2A`);
          if (done > 0) parts.push(`\u5DF2\u7B7E ${done} \u4E2A`);
          if (failed > 0) parts.push(`\u5931\u8D25 ${failed} \u4E2A`);
          const message = `\u6279\u91CF\u7B7E\u5230\u5B8C\u6210\uFF1A${parts.join("\uFF0C") || "\u65E0\u53EF\u7528\u8D26\u53F7"}`;
          sendJson(res, 200, {
            ok: failed === 0 || claimed > 0 || done > 0,
            outcome: claimed > 0 ? "claimed" : done > 0 ? "done" : "failed",
            message,
            summary: { claimed, done, failed },
            results,
            snapshot: snapshot2
          });
          return;
        }
        const out = await checkinAccount(ctx, body.id || body.accountId, {
          inviteCode: body.inviteCode,
          claimTasks: body.tasks === true
        });
        const snapshot = await buildSnapshot(ctx, { detail: true, forceCredits: true });
        sendJson(res, 200, { ok: out.outcome !== "failed", ...out, snapshot });
      } catch (error) {
        sendJson(res, 400, { error: error?.message || String(error), outcome: "failed" });
      }
    });
    mount("/tasks/claim", "POST", async (req, res) => {
      const body = await readJsonBody(req);
      const cfg = await readConfig(ctx);
      const account = readAccounts(cfg).find((a) => a.id === cfg.activeAccountId) ?? readAccounts(cfg)[0];
      if (!account) return sendJson(res, 404, { error: "\u6CA1\u6709\u53EF\u7528\u8D26\u53F7" });
      try {
        const ob = await fetchOnboarding(account.session);
        const targetKey = typeof body.key === "string" && body.key ? body.key : void 0;
        const tasksObj = targetKey ? { [targetKey]: false } : ob?.tasks ?? {};
        const tasks = await claimAllTasks(account.session, tasksObj);
        clearAccountCreditCache(account.id);
        const snapshot = await buildSnapshot(ctx, { detail: true, forceCredits: true });
        sendJson(res, 200, { ok: true, tasks, snapshot });
      } catch (error) {
        sendJson(res, 400, { error: error?.message || String(error) });
      }
    });
    mount("/invite/bind", "POST", async (req, res) => {
      const body = await readJsonBody(req);
      const cfg = await readConfig(ctx);
      const account = readAccounts(cfg).find((a) => a.id === cfg.activeAccountId) ?? readAccounts(cfg)[0];
      if (!account) return sendJson(res, 404, { error: "\u6CA1\u6709\u53EF\u7528\u8D26\u53F7" });
      const code = _pure.normalizeInviteCode(String(body.inviteCode || body.code || ""));
      if (!code) return sendJson(res, 400, { error: "\u9080\u8BF7\u7801\u683C\u5F0F\u65E0\u6548\uFF086\u4F4D\u5B57\u6BCD/\u6570\u5B57\uFF09" });
      const result = await bindInviteCode(account.session, code);
      clearAccountCreditCache(account.id);
      const snapshot = await buildSnapshot(ctx, { detail: true, forceCredits: true });
      sendJson(res, result.ok ? 200 : 400, { ...result, snapshot });
    });
    mount("/logs", "GET", async (_req, res, url) => {
      const limit = Number(url.searchParams.get("limit")) || 200;
      sendJson(res, 200, { ok: true, lines: readLogs(limit) });
    });
    ctx.effect(() => () => {
      for (const dispose of disposers.splice(0)) dispose();
    });
  });
}

// src/index.ts
var name = LOOMY_PLUGIN_NAME;
var inject = ["llm", "settings"];
function settingsNamespaceOf3(ctx) {
  return settingsNamespaceOf(ctx);
}
function apply(ctx, config) {
  seedConfig(ctx, config);
  log("apply", { version: "1.0.1", enabled: config?.enabled !== false });
  const adapter = createLoomyAdapter(ctx);
  const settingsNs = settingsNamespaceOf(ctx);
  const adapterHandle = ctx.llm.registerAdapter([LOOMY_PROVIDER], adapter);
  const providerHandle = ctx.llm.registerConfigurableProviders([{
    provider: LOOMY_PROVIDER,
    displayName: LOOMY_PROVIDER_NAME,
    settingsNs,
    settingsPath: [],
    declared: false
  }]);
  const discoveryHandle = ctx.llm.registerModelDiscovery(settingsNs, async (request) => {
    if (request?.provider && request.provider !== LOOMY_PROVIDER) return [];
    const cfg = await readConfig(ctx);
    if (cfg.enabled === false) return [];
    const caps = capabilitiesOf(cfg);
    const active = pickBestAccountSession(cfg);
    const models = await refreshModels(active?.session);
    const all = sortModelsByOrder(Object.values(models), cfg.modelOrder);
    const enabledSet = new Set(cfg.enabledModelIds?.map(String) ?? []);
    const list = enabledSet.size > 0 ? all.filter((m) => enabledSet.has(String(m.id))) : all;
    return list.map((m) => {
      const id = String(m?.id ?? "");
      const imgAllowed = caps.imageModelIds.length ? caps.imageModelIds.includes(id) : Boolean(m?.capabilities?.input?.image);
      const modalities = imgAllowed ? ["text", "image"] : ["text"];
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
      ;
      ctx.emit?.("llm/models-updated", { provider: LOOMY_PROVIDER });
    } catch {
    }
  };
  let disposed = false;
  const refresh = async () => {
    if (disposed) return;
    try {
      const cfg = await readConfig(ctx);
      const best = pickBestAccountSession(cfg);
      await refreshModels(best?.session, true);
      emitModelsUpdated();
      void buildSnapshot(ctx, { detail: true }).catch(() => {
      });
    } catch (error) {
      log("catalog refresh failed", error?.message ?? error);
    }
  };
  const catalogTimer = setInterval(() => {
    void refresh();
  }, 10 * 6e4);
  catalogTimer.unref?.();
  let maintainTimer;
  let currentIntervalMs = 0;
  const scheduleMaintain = async () => {
    if (disposed) return;
    try {
      const cfg = await readConfig(ctx);
      const sec = capabilitiesOf(cfg).pollIntervalSec;
      const intervalMs = Math.min(3600, Math.max(30, sec)) * 1e3;
      if (maintainTimer && currentIntervalMs === intervalMs) return;
      if (maintainTimer) clearInterval(maintainTimer);
      currentIntervalMs = intervalMs;
      maintainTimer = setInterval(() => {
        if (!disposed) void maintainPoolBackground(ctx);
      }, intervalMs);
      maintainTimer.unref?.();
    } catch {
    }
  };
  void scheduleMaintain();
  const warmSnapshot = () => {
    if (disposed) return;
    void buildSnapshot(ctx, { detail: true }).catch((error) => {
      log("snapshot warm failed", error?.message ?? error);
    });
  };
  const initTimer = setTimeout(() => {
    if (!disposed) {
      void refresh();
      warmSnapshot();
    }
  }, 200);
  initTimer.unref?.();
  const warmupTimer = setTimeout(() => {
    if (!disposed) {
      void maintainPoolBackground(ctx);
    }
  }, 1800);
  warmupTimer.unref?.();
  ctx.on("loomy/config-updated", () => {
    void scheduleMaintain();
  });
  ctx.on("loader/volatile-update", (event) => {
    const path3 = event?.path ?? event?.key ?? "";
    if (typeof path3 === "string" && (path3.includes("account") || path3.includes("enabled") || path3.includes("model") || path3.includes("Effort") || path3.includes("context"))) {
      void refresh();
    }
    if (typeof path3 === "string" && (path3.includes("poll") || path3.includes("Checkin") || path3.includes("Claim"))) {
      void scheduleMaintain();
    }
  });
  ctx.effect(() => () => {
    disposed = true;
    clearTimeout(initTimer);
    clearTimeout(warmupTimer);
    clearInterval(catalogTimer);
    if (maintainTimer) clearInterval(maintainTimer);
    adapterHandle?.dispose?.();
    providerHandle?.dispose?.();
    discoveryHandle?.dispose?.();
    void closeTransport();
    log("disposed");
  });
}
export {
  Config,
  LOOMY_PLUGIN_NAME,
  LOOMY_PROVIDER,
  LOOMY_PROVIDER_NAME,
  accountFromSession,
  apply,
  createLoomyAdapter,
  inject,
  name,
  readAccounts,
  readConfig,
  registerRoutes,
  removeAccount,
  selectAccount,
  settingsNamespaceOf3 as settingsNamespaceOf,
  upsertAccount,
  writeConfig
};
