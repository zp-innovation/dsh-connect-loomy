window.__ModuleLoader__.load({
  id: "dsh-connect-loomy",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });
let react = require("react");

//#region src/client/index.tsx
const name = "dsh-connect-loomy";
const inject = ["slots", "locale"];
const CSS = [
	".dsm-loomy-page{display:flex;flex-direction:column;gap:16px;padding:16px 0;color:var(--dsw-alias-label-primary,#e6e6e6)}",
	".dsm-loomy-page-head{display:flex;align-items:center;gap:12px}",
	".dsm-loomy-page-title{font-size:16px;font-weight:600}",
	".dsm-loomy-page-desc{font-size:12px;color:var(--dsw-alias-label-tertiary,#999)}",
	".dsm-loomy-panel{border:1px solid var(--dsw-alias-border-l2,#36373b);background:var(--dsw-alias-bg-layer-3,#202126);border-radius:12px;padding:14px}",
	".dsm-loomy-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:8px}",
	".dsm-loomy-input{font:inherit;background:var(--dsw-alias-bg-layer-1,#17181b);color:inherit;border:1px solid var(--dsw-alias-border-l2,#36373b);border-radius:8px;padding:7px 10px}",
	".dsm-loomy-btn{appearance:none;font:inherit;cursor:pointer;border:1px solid var(--dsw-alias-border-l2,#36373b);border-radius:8px;padding:6px 12px;background:transparent;color:inherit}",
	".dsm-loomy-btn-primary{background:var(--dsw-alias-label-primary,#e6e6e6);color:var(--dsw-alias-bg-layer-3,#202126)}",
	".dsm-loomy-list{list-style:none;margin:8px 0 0;padding:0;display:flex;flex-direction:column;gap:6px}",
	".dsm-loomy-list li{display:flex;align-items:center;justify-content:space-between;gap:8px;border:1px solid var(--dsw-alias-border-l2,#36373b);border-radius:8px;padding:8px 10px}",
	".dsm-loomy-muted{color:var(--dsw-alias-label-tertiary,#999);font-size:12px}",
	".dsm-loomy-error{color:var(--dsw-alias-state-error-primary,#c33);font-size:12px}",
	".dsm-loomy-code{font-family:var(--dsw-alias-font-mono,monospace);font-size:11px;white-space:pre-wrap;max-height:180px;overflow:auto}",
	""
].join("\n");
const NS = "settings.loomy";
const zh = {
	"nav.panel": "Loomy",
	"title": "Loomy · 讯飞聚合",
	"desc": "导入 Loomy 会话或短信登录，在 DSH 中使用讯飞聚合模型、积分与签到。",
	"accounts": "账号池",
	"models": "模型目录",
	"credits": "积分",
	"logs": "日志",
	"refresh": "刷新",
	"import": "导入会话",
	"desktop": "读取桌面登录态",
	"send": "发送验证码",
	"login": "登录并添加",
	"select": "选用",
	"remove": "移除",
	"checkin": "签到",
	"session": "会话 session",
	"phone": "手机号",
	"code": "验证码",
	"msgid": "msgid",
	"loading": "加载中…",
	"noAccounts": "暂无账号",
	"saved": "已保存"
};
const en = {
	"nav.panel": "Loomy",
	"title": "Loomy · iFlytek Aggregation",
	"desc": "Import a Loomy session or sign in by SMS to use iFlytek aggregate models, credits and check-in in DSH.",
	"accounts": "Accounts",
	"models": "Models",
	"credits": "Credits",
	"logs": "Logs",
	"refresh": "Refresh",
	"import": "Import session",
	"desktop": "Read desktop sign-in",
	"send": "Send code",
	"login": "Sign in & add",
	"select": "Use",
	"remove": "Remove",
	"checkin": "Check in",
	"session": "Session",
	"phone": "Phone",
	"code": "Code",
	"msgid": "msgid",
	"loading": "Loading…",
	"noAccounts": "No accounts",
	"saved": "Saved"
};
const BASE = "/plugins/dsh-connect-loomy";
function resolveRequestUrl(logical) {
	const base = typeof document !== "undefined" ? document.baseURI : void 0;
	if (!base) return logical;
	try {
		const u = new URL(logical.replace(/^\//, ""), base);
		return u.pathname + u.search;
	} catch {
		return logical;
	}
}
async function api(path, init) {
	const response = await fetch(resolveRequestUrl(BASE + path), {
		credentials: "same-origin",
		...init,
		headers: {
			accept: "application/json",
			...init?.body ? { "content-type": "application/json" } : {},
			...init?.headers || {}
		}
	});
	const text = await response.text();
	let body = {};
	try {
		body = text ? JSON.parse(text) : {};
	} catch {
		body = { error: text };
	}
	if (!response.ok || body.error) throw new Error(body.error || `HTTP ${response.status}`);
	return body;
}
function field(value, setValue, placeholder, key) {
	return (0, react.createElement)("input", {
		key,
		className: "dsm-loomy-input",
		value,
		placeholder,
		onChange: (e) => setValue(e.target.value)
	});
}
function button(label, onClick, primary = false, key = label) {
	return (0, react.createElement)("button", {
		key,
		className: "dsm-loomy-btn" + (primary ? " dsm-loomy-btn-primary" : ""),
		onClick
	}, label);
}
function LoomyPage() {
	const [status, setStatus] = (0, react.useState)(null);
	const [message, setMessage] = (0, react.useState)("");
	const [error, setError] = (0, react.useState)(false);
	const [session, setSession] = (0, react.useState)("");
	const [phone, setPhone] = (0, react.useState)("");
	const [code, setCode] = (0, react.useState)("");
	const [msgid, setMsgid] = (0, react.useState)("");
	const [models, setModels] = (0, react.useState)([]);
	const [logs, setLogs] = (0, react.useState)([]);
	async function run(action, ok) {
		setError(false);
		setMessage(zh.loading);
		try {
			const result = await action();
			if (ok) setMessage(ok);
			return result;
		} catch (e) {
			setError(true);
			setMessage(e?.message || String(e));
			return;
		}
	}
	async function refresh() {
		await run(async () => {
			const s = await api("/status");
			setStatus(s);
			const m = await api("/models");
			setModels(m.models || []);
			const l = await api("/logs?limit=50");
			setLogs(l.lines || []);
		});
	}
	(0, react.useEffect)(() => {
		refresh();
	}, []);
	const accounts = status?.accounts || [];
	const accountRows = accounts.length ? accounts.map((a) => (0, react.createElement)("li", { key: a.id }, (0, react.createElement)("span", {}, (a.label || a.id) + (a.id === status?.activeAccountId ? " ✓" : "")), (0, react.createElement)("span", { className: "dsm-loomy-row" }, button(zh.select, async () => {
		await run(() => api("/accounts/select", {
			method: "POST",
			body: JSON.stringify({ id: a.id })
		}), zh.saved);
		await refresh();
	}, false, "select-" + a.id), button(zh.remove, async () => {
		await run(() => api("/accounts/remove", {
			method: "POST",
			body: JSON.stringify({ id: a.id })
		}), zh.saved);
		await refresh();
	}, false, "remove-" + a.id)))) : [(0, react.createElement)("li", {
		key: "empty",
		className: "dsm-loomy-muted"
	}, zh.noAccounts)];
	return (0, react.createElement)("div", { className: "dsm-loomy-page" }, (0, react.createElement)("style", { key: "css" }, CSS), (0, react.createElement)("div", { className: "dsm-loomy-page-head" }, (0, react.createElement)("div", {}, (0, react.createElement)("div", { className: "dsm-loomy-page-title" }, zh.title), (0, react.createElement)("div", { className: "dsm-loomy-page-desc" }, zh.desc)), button(zh.refresh, () => void refresh())), (0, react.createElement)("div", { className: "dsm-loomy-panel" }, (0, react.createElement)("strong", {}, zh.accounts), (0, react.createElement)("div", { className: "dsm-loomy-row" }, field(session, setSession, zh.session, "session"), button(zh.import, async () => {
		await run(async () => {
			await api("/accounts/import", {
				method: "POST",
				body: JSON.stringify({ session })
			});
			setSession("");
		}, zh.saved);
		await refresh();
	}, true, "import"), button(zh.desktop, async () => {
		await run(() => api("/accounts/desktop", {
			method: "POST",
			body: "{}"
		}), zh.saved);
		await refresh();
	}, false, "desktop"), button(zh.checkin, async () => {
		const r = await run(() => api("/checkin", {
			method: "POST",
			body: "{}"
		}));
		if (r) setMessage("checkin: " + r.outcome);
	}, false, "checkin")), (0, react.createElement)("div", { className: "dsm-loomy-row" }, field(phone, setPhone, zh.phone, "phone"), field(code, setCode, zh.code, "code"), field(msgid, setMsgid, zh.msgid, "msgid"), button(zh.send, async () => {
		const r = await run(() => api("/sms/send", {
			method: "POST",
			body: JSON.stringify({ phone })
		}));
		if (r?.msgid) setMsgid(String(r.msgid));
	}, false, "send"), button(zh.login, async () => {
		await run(() => api("/sms/login", {
			method: "POST",
			body: JSON.stringify({
				phone,
				code,
				msgid
			})
		}), zh.saved);
		await refresh();
	}, false, "login")), (0, react.createElement)("ul", { className: "dsm-loomy-list" }, ...accountRows), (0, react.createElement)("div", { className: error ? "dsm-loomy-error" : "dsm-loomy-muted" }, message)), (0, react.createElement)("div", { className: "dsm-loomy-panel" }, (0, react.createElement)("strong", {}, zh.models + " (" + models.length + ")"), (0, react.createElement)("div", { className: "dsm-loomy-code" }, models.map((m) => String(m.id ?? m.name ?? m)).join("\n"))), (0, react.createElement)("div", { className: "dsm-loomy-panel" }, (0, react.createElement)("strong", {}, zh.logs), (0, react.createElement)("div", { className: "dsm-loomy-code" }, logs.join("\n"))));
}
function LoomyNavIcon(props) {
	const size = typeof props?.size === "number" && props.size > 0 ? props.size : 16;
	return (0, react.createElement)("svg", {
		width: size,
		height: size,
		viewBox: "0 0 24 24",
		fill: "none",
		style: {
			display: "block",
			opacity: props?.active === false ? .78 : 1
		}
	}, (0, react.createElement)("rect", {
		x: 2,
		y: 2,
		width: 20,
		height: 20,
		rx: 6,
		fill: "currentColor",
		fillOpacity: .14,
		stroke: "currentColor",
		strokeWidth: 1.6
	}), (0, react.createElement)("path", {
		d: "M8 7v10h8",
		stroke: "currentColor",
		strokeWidth: 2,
		strokeLinecap: "round",
		strokeLinejoin: "round"
	}), (0, react.createElement)("circle", {
		cx: 15.5,
		cy: 8.5,
		r: 1.5,
		fill: "currentColor"
	}));
}
function apply(ctx) {
	try {
		const anyCtx = ctx;
		const locale = anyCtx?.get?.("locale") ?? anyCtx?.locale;
		if (locale?.register) try {
			ctx.effect(() => locale.register(NS, {
				zh,
				en
			}));
		} catch {
			try {
				locale.register({ [NS]: {
					zh,
					en
				} });
			} catch {}
		}
		const t = typeof locale?.bind === "function" ? locale.bind(NS) : (key) => zh[key] ?? key;
		const slots = anyCtx?.get?.("slots") ?? anyCtx?.slots;
		if (typeof slots?.inject !== "function" || typeof slots?.register !== "function") {
			console.warn("[dsh-connect-loomy] settings slot API unavailable; HTTP routes remain active");
			return;
		}
		ctx.effect(() => slots.inject("settings.section", () => {
			const disposers = [];
			disposers.push(slots.register({
				name: "settings.section",
				id: "dsh-connect-loomy",
				order: 35,
				label: () => t("nav.panel"),
				locale: NS,
				inject: () => ({ t })
			}, LoomyPage));
			try {
				const iconInject = slots.inject("settings.section.icon", () => {
					const d = slots.register({
						name: "settings.section.icon",
						id: "dsh-connect-loomy",
						locale: NS
					}, LoomyNavIcon);
					disposers.push(d);
					return d;
				});
				if (typeof iconInject === "function") disposers.push(iconInject);
			} catch {}
			return () => {
				for (const d of disposers) try {
					d();
				} catch {}
			};
		}));
		console.info("[dsh-connect-loomy] client slots registered");
	} catch (error) {
		console.error("[dsh-connect-loomy] client apply failed", error);
	}
}

//#endregion
exports.CSS = CSS;
exports.apply = apply;
exports.inject = inject;
exports.name = name;
    return module.exports;
  },
});
