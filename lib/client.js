window.__ModuleLoader__.load({
  id: "dsh-connect-loomy",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });
//#region \0rolldown/runtime.js
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
	if (from && typeof from === "object" || typeof from === "function") {
		for (var keys = __getOwnPropNames(from), i = 0, n = keys.length, key; i < n; i++) {
			key = keys[i];
			if (!__hasOwnProp.call(to, key) && key !== except) {
				__defProp(to, key, {
					get: ((k) => from[k]).bind(null, key),
					enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
				});
			}
		}
	}
	return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", {
	value: mod,
	enumerable: true
}) : target, mod));

//#endregion
let react = require("react");
react = __toESM(react, 1);
let react_jsx_runtime = require("react/jsx-runtime");
let react_dom = require("react-dom");

//#region src/client/styles.ts
const LOOMY_CARD_CSS = `
.dsm-loomy-btn{appearance:none;font:inherit;cursor:pointer;border:1px solid transparent;border-radius:8px;padding:5px 14px;font-size:13px;line-height:1.5;display:inline-flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap}
.dsm-loomy-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#5686fe);outline-offset:1px}
.dsm-loomy-btn:disabled{opacity:.45;cursor:default}
.dsm-loomy-btn-outline{border-color:var(--dsw-alias-border-l2,#3a3d45);color:var(--dsw-alias-label-secondary,#c6c9d0);background:transparent;font-weight:500}
.dsm-loomy-btn-outline:hover:not(:disabled){color:var(--dsw-alias-label-primary,#e6e6e6);border-color:var(--dsw-alias-label-dimmed,#777);background:rgba(127,127,127,.08)}
.dsm-loomy-btn-primary{background:var(--dsw-alias-label-primary,#e6e6e6);color:var(--dsw-alias-bg-layer-3,#202126);border-color:transparent;font-weight:600}
.dsm-loomy-btn-primary:hover:not(:disabled){opacity:.9}
.dsm-loomy-btn-danger{border-color:rgba(239,68,68,.4);color:var(--dsw-alias-state-error-primary,#ef4444);background:transparent;font-weight:500}
.dsm-loomy-btn-danger:hover:not(:disabled){background:rgba(239,68,68,.08)}
.dsm-loomy-btn-sm{padding:3px 10px;font-size:11px;line-height:16px}

.dsm-loomy-page{box-sizing:border-box;height:100%;display:flex;flex-direction:column;align-items:center;gap:20px;padding:28px clamp(24px,4vw,48px) 48px;overflow:auto;color:var(--dsw-alias-label-primary,#e6e6e6);font-family:inherit}
.dsm-loomy-page>*{width:100%;max-width:1120px}
.dsm-loomy-page-head{display:flex;flex-direction:column;gap:6px;background:var(--dsw-alias-bg-layer-1,#17181b);border-radius:12px;padding:10px 12px}
.dsm-loomy-page-back{appearance:none;font:inherit;cursor:pointer;border:1px solid var(--dsw-alias-border-l2,#36373b);background:var(--dsw-alias-bg-layer-1,#17181b);color:var(--dsw-alias-label-secondary,#c7c7c7);border-radius:8px;padding:5px 12px;display:inline-flex;align-items:center;gap:6px;align-self:flex-start;font-size:13px;line-height:20px}
.dsm-loomy-page-back:hover{color:var(--dsw-alias-label-primary,#e6e6e6);border-color:var(--dsw-alias-label-dimmed,#777)}
.dsm-loomy-page-icon{width:40px;height:40px;border-radius:9px;align-self:flex-start;margin-top:8px;flex:none}
.dsm-loomy-page-title{margin:0;font-size:20px;font-weight:600;line-height:1.4}
.dsm-loomy-page-desc{margin:0;font-size:13px;line-height:1.5;color:var(--dsw-alias-label-tertiary,#999)}

.dsm-loomy-settings{height:auto;min-height:0;padding:0;gap:14px;overflow:visible}
.dsm-loomy-settings>*{max-width:none}
.dsm-loomy-settings .dsm-loomy-settings-head{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:10px;row-gap:2px;align-items:center;background:var(--dsw-alias-bg-layer-1,#17181b);border-radius:12px;padding:10px 12px}
.dsm-loomy-settings .dsm-loomy-page-icon{width:28px;height:28px;border-radius:6px;margin-top:0;grid-row:1}
.dsm-loomy-settings .dsm-loomy-page-title{font-size:15px;line-height:22px;grid-row:1;min-width:0}
.dsm-loomy-settings .dsm-loomy-page-desc{grid-column:1/-1;font-size:12px;line-height:18px}

.dsm-loomy-usage{--dsm-loomy-surface:var(--dsw-alias-bg-layer-1,#17181b);display:flex;flex-direction:column;gap:16px;margin:0;padding:0;background:var(--dsm-loomy-surface);border-radius:12px}
.dsm-loomy-page:not(.dsm-loomy-settings) .dsm-loomy-page-body .dsm-loomy-usage{--dsm-loomy-surface:var(--dsw-alias-bg-layer-3,#202126);padding:20px;border:1px solid var(--dsw-alias-border-l2,#36373b)}

.dsm-loomy-status-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 12px;border:1px solid var(--dsw-alias-border-l2,#3a3d45);border-radius:10px;background:var(--dsw-alias-bg-layer-2,#232529)}
.dsm-loomy-status-left{display:flex;align-items:center;gap:8px;min-width:0;font-size:13px;font-weight:600}
.dsm-loomy-dot{display:inline-block;width:8px;height:8px;border-radius:50%;flex:none}
.dsm-loomy-switch{display:inline-flex;align-items:center;gap:8px;cursor:pointer;font-size:12px;color:var(--dsw-alias-label-secondary,#c6c9d0);flex:none}
.dsm-loomy-switch input{margin:0;cursor:pointer;accent-color:var(--dsw-alias-brand-primary,#5686fe)}

.dsm-loomy-panels{position:sticky;top:-1px;z-index:2;display:flex;align-items:stretch;gap:2px;margin:0;border-bottom:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.24));background:var(--dsm-loomy-surface)}
.dsm-loomy-panel-tab{appearance:none;font:inherit;cursor:pointer;border:0;background:transparent;padding:7px 11px;margin-bottom:-1px;border-bottom:2px solid transparent;color:var(--dsw-alias-label-tertiary,#999);font-size:13px;font-weight:600;line-height:20px;white-space:nowrap;transition:color .15s,border-color .15s}
.dsm-loomy-panel-tab:hover:not([aria-selected="true"]){color:var(--dsw-alias-label-primary,#e6e6e6)}
.dsm-loomy-panel-tab:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#5686fe);outline-offset:1px}
.dsm-loomy-panel-tab[aria-selected="true"]{color:var(--dsw-alias-label-primary,#e6e6e6);border-bottom-color:var(--dsw-alias-brand-primary,#5686fe)}
.dsm-loomy-panel{margin:0;display:flex;flex-direction:column;gap:16px}
.dsm-loomy-panel[hidden]{display:none!important}
.dsm-loomy-panel-stack{display:flex;flex-direction:column;gap:18px}

.dsm-loomy-off-notice{margin:0;padding:8px 10px;border-radius:8px;background:var(--dsw-alias-bg-layer-3,#2a2c33);border:1px solid var(--dsw-alias-border-l2,#36373b);font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary,#999)}
.dsm-loomy-error{margin:0;padding:8px 10px;border-radius:8px;background:rgba(239,68,68,.1);border:1px solid rgba(239,68,68,.35);font-size:12px;line-height:18px;color:var(--dsw-alias-state-error-primary,#ef4444)}
.dsm-loomy-ok-banner{margin:0;padding:8px 10px;border-radius:8px;background:rgba(34,160,107,.1);border:1px solid rgba(34,160,107,.35);font-size:12px;line-height:18px;color:var(--dsw-alias-state-success-primary,#22a06b)}

.dsm-loomy-section{display:flex;flex-direction:column;gap:10px;padding:0;border:0;background:transparent}
.dsm-loomy-section+.dsm-loomy-section{border-top:1px solid var(--dsw-alias-border-l2,#36373b);padding-top:14px}
.dsm-loomy-section-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px}
.dsm-loomy-section-title{margin:0;font-size:14px;font-weight:600;line-height:20px;color:var(--dsw-alias-label-primary,#e6e6e6)}

.dsm-loomy-credits-hero{display:flex;align-items:baseline;flex-wrap:wrap;gap:12px}
.dsm-loomy-credits-num{font-size:24px;font-weight:700;font-variant-numeric:tabular-nums;line-height:1.1}
.dsm-loomy-pool-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px}
.dsm-loomy-pool-card{padding:10px 12px;border:1px solid var(--dsw-alias-border-l2,#36373b);border-radius:10px;background:var(--dsw-alias-bg-layer-2,#232529);display:flex;flex-direction:column;gap:4px}
.dsm-loomy-pool-card-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;font-size:12px}
.dsm-loomy-pool-card-name{font-weight:600;color:var(--dsw-alias-label-primary,#e6e6e6)}
.dsm-loomy-pool-card-val{font-weight:600;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-primary,#e6e6e6)}
.dsm-loomy-pool-card-sub{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary,#999)}

.dsm-loomy-row{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
.dsm-loomy-input{font:inherit;font-size:12px;padding:6px 9px;border-radius:7px;border:1px solid var(--dsw-alias-border-l2,#3a3d45);background:var(--dsw-alias-bg-layer-3,#2a2c33);color:var(--dsw-alias-label-primary,#e6e6e6);min-width:160px;flex:1}
.dsm-loomy-select{font:inherit;font-size:12px;padding:6px 9px;border-radius:7px;border:1px solid var(--dsw-alias-border-l2,#3a3d45);background:var(--dsw-alias-bg-layer-3,#2a2c33);color:var(--dsw-alias-label-primary,#e6e6e6)}
.dsm-loomy-sub{margin:0;color:var(--dsw-alias-label-tertiary,#999);font-size:12px;line-height:18px}

.dsm-loomy-badge{flex:none;display:inline-flex;align-items:center;padding:0 7px;border-radius:999px;font-size:10px;line-height:16px;font-weight:600;white-space:nowrap;color:var(--dsm-loomy-promo,var(--dsw-alias-brand-primary,#5686fe));background:rgba(255,255,255,.08);background:color-mix(in srgb,var(--dsm-loomy-promo,var(--dsw-alias-brand-primary,#5686fe)) 16%,transparent);border:1px solid color-mix(in srgb,var(--dsm-loomy-promo,var(--dsw-alias-brand-primary,#5686fe)) 40%,transparent)}
.dsm-loomy-badge-green{--dsm-loomy-promo:var(--dsw-alias-state-success-primary,#22a06b)}
.dsm-loomy-badge-blue{--dsm-loomy-promo:var(--dsw-alias-brand-primary,#5686fe)}
.dsm-loomy-badge-amber{--dsm-loomy-promo:var(--dsw-alias-state-warn-primary,#f59e0b)}
.dsm-loomy-badge-red{--dsm-loomy-promo:var(--dsw-alias-state-error-primary,#ef4444)}
.dsm-loomy-badge-gray{--dsm-loomy-promo:var(--dsw-alias-label-tertiary,#888)}

.dsm-loomy-candidate{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 10px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2,#36373b);background:var(--dsw-alias-bg-layer-2,#232529)}

.dsm-loomy-models{display:flex;flex-direction:column;gap:10px}
.dsm-loomy-models-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px 12px;flex-wrap:wrap}
.dsm-loomy-models-title-wrap{min-width:0}
.dsm-loomy-models-title{margin:0;color:var(--dsw-alias-label-primary,#e6e6e6);font-size:14px;font-weight:600;line-height:20px;display:flex;align-items:center;gap:8px}
.dsm-loomy-models-dirty{padding:1px 6px;border-radius:6px;background:var(--dsw-alias-state-warn-primary,#f59e0b);color:#1b1d22;font-size:11px;font-weight:600;line-height:16px}
.dsm-loomy-models-head-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end}
.dsm-loomy-model-list{display:flex;flex-direction:column;border:1px solid var(--dsw-alias-border-l2,#36373b);border-radius:10px;overflow:hidden}
.dsm-loomy-model-row{display:grid;grid-template-columns:minmax(0,1fr);gap:7px;padding:10px 12px;background:var(--dsw-alias-bg-layer-2,#232529);transition:opacity .16s}
.dsm-loomy-model-row+.dsm-loomy-model-row{border-top:1px solid var(--dsw-alias-border-l2,#36373b)}
.dsm-loomy-model-row.is-disabled{opacity:.55}
.dsm-loomy-model-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;row-gap:8px;min-width:0}
.dsm-loomy-model-enabled{display:flex;align-items:center;gap:8px;min-width:0;cursor:pointer;flex:1}
.dsm-loomy-model-enabled input{margin:0;accent-color:var(--dsw-alias-brand-primary,#5686fe);flex:none}
.dsm-loomy-model-copy{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 8px;min-width:0}
.dsm-loomy-model-name{display:inline-flex;align-items:baseline;gap:7px;color:var(--dsw-alias-label-primary,#e6e6e6);font-size:13px;font-weight:500;line-height:19px}
.dsm-loomy-model-rate{color:var(--dsw-alias-label-tertiary,#999);font-size:11px;font-weight:400;line-height:16px;font-variant-numeric:tabular-nums}
.dsm-loomy-model-controls{display:flex;align-items:center;flex-wrap:wrap;gap:12px;row-gap:8px;flex:none}
.dsm-loomy-inline-check{display:inline-flex;align-items:center;gap:5px;cursor:pointer;color:var(--dsw-alias-label-secondary,#c6c9d0);font-size:11px;line-height:16px;white-space:nowrap}
.dsm-loomy-inline-check input{margin:0;accent-color:var(--dsw-alias-brand-primary,#5686fe)}
.dsm-loomy-context-budget{margin:0;min-inline-size:58px;padding:2px 4px;border:1px solid var(--dsw-alias-border-l2,#3a3d45);border-radius:6px;background:var(--dsw-alias-bg-layer-3,#2a2c33);color:var(--dsw-alias-label-secondary,#c6c9d0);font-family:inherit;font-size:11px;line-height:16px;cursor:pointer}
.dsm-loomy-model-details{display:flex;align-items:center;justify-content:space-between;gap:12px;min-width:0;padding-inline-start:22px}
.dsm-loomy-model-meta{display:flex;align-items:center;gap:7px 12px;flex-wrap:wrap;color:var(--dsw-alias-label-tertiary,#999);font-size:11px;line-height:16px}
.dsm-loomy-effort-select{font:inherit;font-size:11px;line-height:15px;color:var(--dsw-alias-label-secondary,#c6c9d0);background:rgba(174,179,187,.11);border:1px solid transparent;border-radius:999px;padding:1px 6px;cursor:pointer}
.dsm-loomy-probe-line{margin:0;padding-inline-start:22px;font-size:11px;line-height:16px;font-variant-numeric:tabular-nums;word-break:break-word}
.dsm-loomy-probe-ok{color:var(--dsw-alias-state-success-primary,#22a06b)}
.dsm-loomy-probe-warn{color:var(--dsw-alias-state-warn-primary,#f59e0b)}
.dsm-loomy-probe-bad{color:var(--dsw-alias-state-error-primary,#ef4444)}
.dsm-loomy-save-bar{display:flex;align-items:center;justify-content:flex-end;gap:8px;padding-top:12px;border-top:1px solid var(--dsw-alias-border-l2,#36373b)}

.dsm-loomy-prefs{display:flex;flex-direction:column;gap:12px;padding:0}
.dsm-loomy-pref{display:flex;align-items:flex-start;gap:10px;cursor:pointer;font-size:13px;line-height:18px;color:var(--dsw-alias-label-secondary,#c6c9d0)}
.dsm-loomy-pref input{margin:3px 0 0;flex:none;accent-color:var(--dsw-alias-brand-primary,#5686fe)}
.dsm-loomy-pref-copy{display:flex;flex-direction:column;gap:3px;min-width:0}
.dsm-loomy-pref-label{font-weight:500;color:var(--dsw-alias-label-primary,#e6e6e6)}
.dsm-loomy-pref-hint{margin:0;font-size:12px;line-height:17px;color:var(--dsw-alias-label-tertiary,#999)}
.dsm-loomy-pref-group{display:flex;flex-direction:column;gap:10px;border-top:1px solid var(--dsw-alias-border-l2,#36373b);padding-top:14px}
.dsm-loomy-panel-stack>.dsm-loomy-pref-group:first-child{border-top:0;padding-top:0}

.dsm-loomy-diag-grid{display:flex;flex-direction:column;border:1px solid var(--dsw-alias-border-l2,#36373b);border-radius:10px;overflow:hidden}
.dsm-loomy-diag-row{display:flex;align-items:baseline;justify-content:space-between;gap:16px;padding:8px 12px;font-size:12px}
.dsm-loomy-diag-row+.dsm-loomy-diag-row{border-top:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.24))}
.dsm-loomy-diag-label{flex:none;color:var(--dsw-alias-label-tertiary,#999);font-size:12px;line-height:18px}
.dsm-loomy-diag-mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;word-break:break-all;text-align:right}

.dsm-loomy-table{width:100%;border-collapse:collapse;font-size:12px}
.dsm-loomy-table th,.dsm-loomy-table td{padding:6px 8px;text-align:left;border-bottom:1px solid var(--dsw-alias-border-l2,#2e3038)}
.dsm-loomy-table th{color:var(--dsw-alias-label-tertiary,#999);font-weight:500}
.dsm-loomy-log-list{max-height:180px;overflow:auto;display:flex;flex-direction:column;gap:4px;padding:8px 10px;border:1px solid var(--dsw-alias-border-l2,#36373b);border-radius:8px;font-size:11px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--dsw-alias-label-tertiary,#9ca3af)}

.dsm-loomy-composer-credits{display:inline-flex;align-items:center;min-width:0}
.dsm-loomy-composer-trigger{appearance:none;display:inline-flex;align-items:center;padding:2px 6px;border:0;border-radius:6px;background:transparent;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary,#999);white-space:nowrap;cursor:pointer;font-variant-numeric:tabular-nums}
.dsm-loomy-composer-trigger:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.14))}
.dsm-loomy-composer-panel{position:fixed;z-index:1100;box-sizing:border-box;width:min(264px,calc(100vw - 24px));padding:12px;border:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.28));border-radius:var(--dsw-radius-lg,14px);background:var(--dsw-specific-menu,Canvas);box-shadow:var(--dsw-elevation-prominent,0 8px 32px rgba(0,0,0,.22));backdrop-filter:var(--dsw-menu-backdrop-filter,none);font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary,#444)}
.dsm-loomy-composer-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
.dsm-loomy-composer-title{font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary,CanvasText)}
.dsm-loomy-composer-table{width:100%;border-collapse:collapse;font-size:12px}
.dsm-loomy-composer-table th,.dsm-loomy-composer-table td{padding:4px 2px;text-align:left}
.dsm-loomy-composer-num{text-align:right!important;font-variant-numeric:tabular-nums}
.dsm-loomy-composer-switch{appearance:none;border:0;background:transparent;padding:2px 0;margin:0;font:inherit;color:inherit;display:inline-flex;align-items:center;gap:6px;cursor:pointer;text-align:left}
.dsm-loomy-composer-switch:hover:not(:disabled){color:var(--dsw-alias-brand-primary,#5686fe)}
`;

//#endregion
//#region src/client/PluginIcon.tsx
function PluginIcon({ size = 40, mono = false, className, style }) {
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("svg", {
		width: size,
		height: size,
		viewBox: "0 0 40 40",
		fill: "none",
		xmlns: "http://www.w3.org/2000/svg",
		className,
		style: {
			...className ? { flexShrink: 0 } : {
				borderRadius: size >= 28 ? 9 : 5,
				flexShrink: 0
			},
			...style
		},
		"aria-hidden": "true",
		children: [
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("defs", { children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("linearGradient", {
				id: "loomy-bg",
				x1: "0",
				y1: "0",
				x2: "40",
				y2: "40",
				gradientUnits: "userSpaceOnUse",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("stop", {
					offset: "0%",
					stopColor: mono ? "#3f3f46" : "#0f766e"
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("stop", {
					offset: "100%",
					stopColor: mono ? "#27272a" : "#2563eb"
				})]
			}) }),
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("rect", {
				width: "40",
				height: "40",
				rx: "9",
				fill: "url(#loomy-bg)"
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
				d: "M13 11.5v17h14",
				stroke: "#ffffff",
				strokeWidth: "3.4",
				strokeLinecap: "round",
				strokeLinejoin: "round"
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
				cx: "25.5",
				cy: "14",
				r: "3.2",
				fill: mono ? "#d4d4d8" : "#34d399"
			})
		]
	});
}

//#endregion
//#region src/client/AccountPanel.tsx
function healthBadge(health) {
	switch (health) {
		case "cooling": return {
			text: "冷却中",
			cls: "dsm-loomy-badge dsm-loomy-badge-amber"
		};
		case "out-of-credit": return {
			text: "积分不足",
			cls: "dsm-loomy-badge dsm-loomy-badge-red"
		};
		case "rejected": return {
			text: "需重登",
			cls: "dsm-loomy-badge dsm-loomy-badge-red"
		};
		case "disabled": return {
			text: "已停用",
			cls: "dsm-loomy-badge dsm-loomy-badge-gray"
		};
		default: return {
			text: "健康",
			cls: "dsm-loomy-badge dsm-loomy-badge-green"
		};
	}
}
function formatReset(iso) {
	if (!iso) return "次日 00:05";
	try {
		const d = new Date(iso);
		const mm = String(d.getMonth() + 1).padStart(2, "0");
		const dd = String(d.getDate()).padStart(2, "0");
		const hh = String(d.getHours()).padStart(2, "0");
		const mi = String(d.getMinutes()).padStart(2, "0");
		return mm + "/" + dd + " " + hh + ":" + mi;
	} catch {
		return iso;
	}
}
function AccountPanel(props) {
	const { snapshot, apiFetch, onUpdate } = props;
	const [busy, setBusy] = (0, react.useState)();
	const [err, setErr] = (0, react.useState)();
	const [notice, setNotice] = (0, react.useState)();
	const [sessionInput, setSessionInput] = (0, react.useState)("");
	const [phone, setPhone] = (0, react.useState)("");
	const [msgid, setMsgid] = (0, react.useState)("");
	const [smsCode, setSmsCode] = (0, react.useState)("");
	const [inviteInput, setInviteInput] = (0, react.useState)("");
	const [poolEnabled, setPoolEnabled] = (0, react.useState)(snapshot.capabilities.poolFailoverEnabled);
	const [autoCheckin, setAutoCheckin] = (0, react.useState)(snapshot.capabilities.autoCheckin);
	const [autoClaim, setAutoClaim] = (0, react.useState)(snapshot.capabilities.autoClaimTasks);
	const [poolOrder, setPoolOrder] = (0, react.useState)(snapshot.capabilities.poolOrderIds);
	(0, react.useEffect)(() => {
		setPoolEnabled(snapshot.capabilities.poolFailoverEnabled);
		setAutoCheckin(snapshot.capabilities.autoCheckin);
		setAutoClaim(snapshot.capabilities.autoClaimTasks);
		setPoolOrder(snapshot.capabilities.poolOrderIds);
	}, [
		snapshot.capabilities.poolFailoverEnabled,
		snapshot.capabilities.autoCheckin,
		snapshot.capabilities.autoClaimTasks,
		snapshot.capabilities.poolOrderIds.join(",")
	]);
	const runAction = async (key, fn) => {
		setBusy(key);
		setErr(void 0);
		setNotice(void 0);
		try {
			await fn();
		} catch (e) {
			setErr(e?.message || String(e));
		} finally {
			setBusy(void 0);
		}
	};
	const activeAccount = snapshot.accounts.find((a) => a.current) ?? snapshot.accounts[0];
	const credits = snapshot.credits;
	const moveOrder = (id, delta) => {
		const base = poolOrder.length > 0 ? [...poolOrder] : snapshot.accounts.map((a) => a.id);
		for (const acc of snapshot.accounts) if (!base.includes(acc.id)) base.push(acc.id);
		const idx = base.indexOf(id);
		const target = idx + delta;
		if (idx < 0 || target < 0 || target >= base.length) return;
		[base[idx], base[target]] = [base[target], base[idx]];
		setPoolOrder(base);
	};
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		className: "dsm-loomy-panel-stack",
		children: [
			err ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: "dsm-loomy-error",
				role: "alert",
				children: err
			}) : null,
			notice ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: "dsm-loomy-ok-banner",
				children: notice
			}) : null,
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
				className: "dsm-loomy-section",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsm-loomy-section-head",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h4", {
							className: "dsm-loomy-section-title",
							children: "剩余积分"
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: "dsm-loomy-row",
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm",
								disabled: !!busy,
								onClick: () => runAction("refresh", async () => {
									const snap = await apiFetch("/snapshot?detail=1&refresh=1");
									onUpdate(snap);
									setNotice("积分与账号状态已刷新");
								}),
								children: busy === "refresh" ? "刷新中…" : "刷新状态"
							})
						})]
					}),
					credits ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						style: {
							display: "flex",
							flexDirection: "column",
							gap: 10
						},
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dsm-loomy-credits-hero",
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: "dsm-loomy-credits-num",
									children: credits.total.toLocaleString()
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: "dsm-loomy-sub",
									children: "积分"
								}),
								credits.daily > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
									className: "dsm-loomy-badge dsm-loomy-badge-amber",
									children: ["今日重置 ", formatReset(credits.dailyResetAt)]
								}) : null,
								credits.dailyQuota ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
									className: "dsm-loomy-badge dsm-loomy-badge-blue",
									children: ["今日上限 ", credits.dailyQuota.toLocaleString()]
								}) : null
							]
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dsm-loomy-pool-cards",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "dsm-loomy-pool-card",
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: "dsm-loomy-pool-card-head",
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: "dsm-loomy-pool-card-name",
										children: "每日赠送积分"
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: "dsm-loomy-pool-card-val",
										children: credits.dailyQuota ? `${credits.daily.toLocaleString()} / ${credits.dailyQuota.toLocaleString()}` : credits.daily.toLocaleString()
									})]
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
									className: "dsm-loomy-pool-card-sub",
									children: [
										"重置时刻：",
										formatReset(credits.dailyResetAt),
										"（北京时间）"
									]
								})]
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "dsm-loomy-pool-card",
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: "dsm-loomy-pool-card-head",
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: "dsm-loomy-pool-card-name",
										children: "永久积分"
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: "dsm-loomy-pool-card-val",
										children: credits.permanent.toLocaleString()
									})]
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: "dsm-loomy-pool-card-sub",
									children: "永久有效 · 仅在今日积分耗尽后使用"
								})]
							})]
						})]
					}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "dsm-loomy-sub",
						children: snapshot.creditsError || "暂无积分读数，请先在下方导入或登录 Loomy 账号"
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsm-loomy-row",
						style: { marginTop: 4 },
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "dsm-loomy-sub",
							children: "当前账号："
						}), snapshot.accounts.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("select", {
							className: "dsm-loomy-select",
							value: activeAccount?.id ?? "",
							disabled: !!busy,
							onChange: (e) => {
								const id = e.target.value;
								runAction("select", async () => {
									const res = await apiFetch("/accounts/select", {
										method: "POST",
										body: JSON.stringify({ id })
									});
									onUpdate(res.snapshot);
								});
							},
							children: snapshot.accounts.map((a) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("option", {
								value: a.id,
								children: [
									a.label || a.maskedPhone || a.phone || a.id,
									" (",
									a.source || "session",
									")"
								]
							}, a.id))
						}), activeAccount ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: "dsm-loomy-btn dsm-loomy-btn-danger dsm-loomy-btn-sm",
							disabled: !!busy,
							onClick: () => runAction("remove", async () => {
								const res = await apiFetch("/accounts/remove", {
									method: "POST",
									body: JSON.stringify({ id: activeAccount.id })
								});
								onUpdate(res.snapshot);
							}),
							children: "移除账号"
						}) : null] }) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "dsm-loomy-sub",
							children: "尚未接入任何 Loomy 账号"
						})]
					})
				]
			}),
			activeAccount ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
				className: "dsm-loomy-section",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsm-loomy-section-head",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h4", {
							className: "dsm-loomy-section-title",
							children: "每日签到与积分任务"
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: "dsm-loomy-btn dsm-loomy-btn-primary dsm-loomy-btn-sm",
							disabled: !!busy,
							onClick: () => runAction("checkin", async () => {
								const res = await apiFetch("/checkin", {
									method: "POST",
									body: JSON.stringify({
										id: activeAccount.id,
										tasks: true
									})
								});
								if (res.snapshot) onUpdate(res.snapshot);
								setNotice(res.message);
							}),
							children: busy === "checkin" ? "签到中…" : snapshot.checkin?.todayCheckedIn ? "今日已签到" : "立即签到"
						})]
					}),
					snapshot.checkin?.onboarding ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						style: {
							display: "flex",
							flexDirection: "column",
							gap: 6
						},
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dsm-loomy-section-head",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
								className: "dsm-loomy-sub",
								children: [
									"新手任务进度：",
									snapshot.checkin.onboarding.earned,
									" / ",
									snapshot.checkin.onboarding.total,
									" 积分"
								]
							}), snapshot.checkin.onboarding.pending.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm",
								disabled: !!busy,
								onClick: () => runAction("claim-all", async () => {
									const res = await apiFetch("/tasks/claim", {
										method: "POST",
										body: "{}"
									});
									if (res.snapshot) onUpdate(res.snapshot);
									setNotice("已完成可领取新手任务");
								}),
								children: "一键领取全部任务"
							}) : null]
						}), snapshot.checkin.onboarding.pending.map((item) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dsm-loomy-row",
							style: { justifyContent: "space-between" },
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
								style: { fontSize: 12 },
								children: [
									item.title,
									" (+",
									item.points,
									" 积分)"
								]
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm",
								disabled: !!busy,
								onClick: () => runAction(`task-${item.key}`, async () => {
									const res = await apiFetch("/tasks/claim", {
										method: "POST",
										body: JSON.stringify({ key: item.key })
									});
									if (res.snapshot) onUpdate(res.snapshot);
									setNotice(`已领取 ${item.title}`);
								}),
								children: "领取"
							})]
						}, item.key))]
					}) : null,
					snapshot.checkin?.inviteCodes && snapshot.checkin.inviteCodes.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsm-loomy-row",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "dsm-loomy-sub",
							children: "我的邀请码："
						}), snapshot.checkin.inviteCodes.map((inv) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
							className: "dsm-loomy-badge dsm-loomy-badge-blue",
							children: [
								inv.code,
								" (",
								inv.usedCount,
								"/",
								inv.maxUses || "∞",
								")"
							]
						}, inv.code))]
					}) : null,
					snapshot.checkin?.activated === false ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsm-loomy-row",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
							className: "dsm-loomy-input",
							placeholder: "输入 6 位邀请码（双方各得 5000 积分，每账号限一次）",
							value: inviteInput,
							onChange: (e) => setInviteInput(e.target.value)
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: "dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm",
							disabled: !!busy || !inviteInput.trim(),
							onClick: () => runAction("invite", async () => {
								const res = await apiFetch("/invite/bind", {
									method: "POST",
									body: JSON.stringify({ inviteCode: inviteInput.trim() })
								});
								setInviteInput("");
								if (res.snapshot) onUpdate(res.snapshot);
								setNotice("邀请码绑定成功");
							}),
							children: "绑定邀请码"
						})]
					}) : null
				]
			}) : null,
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
				className: "dsm-loomy-section",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dsm-loomy-section-head",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h4", {
						className: "dsm-loomy-section-title",
						children: "本机 Loomy 客户端账号"
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						type: "button",
						className: "dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm",
						disabled: !!busy,
						onClick: () => runAction("scan-desktop", async () => {
							const snap = await apiFetch("/snapshot?detail=1");
							onUpdate(snap);
						}),
						children: "重新扫描本机"
					})]
				}), snapshot.desktopCandidates.length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
					className: "dsm-loomy-sub",
					children: "未检测到本机 Loomy 桌面端登录数据（LevelDB），可使用下方短信登录或手动导入 session。"
				}) : snapshot.desktopCandidates.map((cand) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dsm-loomy-candidate",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						style: {
							display: "flex",
							flexDirection: "column",
							gap: 2
						},
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
							style: {
								fontSize: 12,
								fontWeight: 600
							},
							children: [
								cand.maskedPhone || cand.phone || cand.userid || cand.key,
								" ",
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: "dsm-loomy-badge dsm-loomy-badge-green",
									children: "本机桌面已登录"
								})
							]
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
							className: "dsm-loomy-sub",
							children: [
								cand.source,
								" · ",
								cand.alreadyAdded ? "已在账号池中" : "可一键导入"
							]
						})]
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						type: "button",
						className: "dsm-loomy-btn dsm-loomy-btn-primary dsm-loomy-btn-sm",
						disabled: !!busy,
						onClick: () => runAction("import-desktop", async () => {
							const res = await apiFetch("/accounts/desktop", {
								method: "POST",
								body: "{}"
							});
							onUpdate(res.snapshot);
							setNotice("已读取并导入本机 Loomy 桌面端登录态");
						}),
						children: cand.alreadyAdded ? "重新同步" : "一键导入"
					})]
				}, cand.key))]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
				className: "dsm-loomy-section",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h4", {
						className: "dsm-loomy-section-title",
						children: "手机号短信登录"
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsm-loomy-row",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
							className: "dsm-loomy-input",
							placeholder: "请输入 11 位手机号（如 13800138000）",
							value: phone,
							onChange: (e) => setPhone(e.target.value)
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: "dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm",
							disabled: !!busy || !phone.trim(),
							onClick: () => runAction("sms-send", async () => {
								const res = await apiFetch("/sms/send", {
									method: "POST",
									body: JSON.stringify({ phone })
								});
								setMsgid(String(res.msgid || ""));
								setNotice(`验证码已发送至 ${res.maskedPhone || phone}`);
							}),
							children: "发送验证码"
						})]
					}),
					msgid || smsCode ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsm-loomy-row",
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								className: "dsm-loomy-input",
								placeholder: "短信验证码",
								value: smsCode,
								onChange: (e) => setSmsCode(e.target.value)
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								className: "dsm-loomy-input",
								placeholder: "msgid",
								value: msgid,
								onChange: (e) => setMsgid(e.target.value)
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "dsm-loomy-btn dsm-loomy-btn-primary dsm-loomy-btn-sm",
								disabled: !!busy || !smsCode.trim() || !msgid.trim(),
								onClick: () => runAction("sms-login", async () => {
									const res = await apiFetch("/sms/login", {
										method: "POST",
										body: JSON.stringify({
											phone,
											code: smsCode,
											msgid
										})
									});
									setSmsCode("");
									setMsgid("");
									onUpdate(res.snapshot);
									setNotice("短信登录成功并已添加到账号池");
								}),
								children: "验证并登录"
							})
						]
					}) : null
				]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
				className: "dsm-loomy-section",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h4", {
					className: "dsm-loomy-section-title",
					children: "手动导入 Session"
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dsm-loomy-row",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
						className: "dsm-loomy-input",
						placeholder: "粘贴 Loomy 登录 session token（14 天有效期）",
						value: sessionInput,
						onChange: (e) => setSessionInput(e.target.value)
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						type: "button",
						className: "dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm",
						disabled: !!busy || !sessionInput.trim(),
						onClick: () => runAction("import-session", async () => {
							const res = await apiFetch("/accounts/import", {
								method: "POST",
								body: JSON.stringify({ session: sessionInput })
							});
							setSessionInput("");
							onUpdate(res.snapshot);
							setNotice("Session 导入成功");
						}),
						children: "导入会话"
					})]
				})]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
				className: "dsm-loomy-section",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsm-loomy-section-head",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h4", {
							className: "dsm-loomy-section-title",
							children: "多账号故障转移池"
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dsm-loomy-row",
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: "dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm",
									disabled: !!busy || snapshot.accounts.length === 0,
									onClick: () => runAction("sweep-pool", async () => {
										const res = await apiFetch("/pool/sweep", {
											method: "POST",
											body: "{}"
										});
										if (res.snapshot) onUpdate(res.snapshot);
										setNotice("账号池巡检完成");
									}),
									children: busy === "sweep-pool" ? "巡检中…" : "巡检账号池"
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: "dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm",
									disabled: !!busy || snapshot.accounts.length === 0,
									onClick: () => runAction("reset-pool", async () => {
										const res = await apiFetch("/pool/reset", {
											method: "POST",
											body: "{}"
										});
										if (res.snapshot) onUpdate(res.snapshot);
										setNotice("已重置全部账号冷却状态");
									}),
									children: "重置冷却"
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: "dsm-loomy-btn dsm-loomy-btn-primary dsm-loomy-btn-sm",
									disabled: !!busy,
									onClick: () => runAction("save-pool", async () => {
										const snap = await apiFetch("/pool/save", {
											method: "POST",
											body: JSON.stringify({
												poolFailoverEnabled: poolEnabled,
												autoCheckin,
												autoClaimTasks: autoClaim,
												poolOrderIds: poolOrder
											})
										});
										onUpdate(snap);
										setNotice("账号池配置已保存");
									}),
									children: "保存配置"
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
						className: "dsm-loomy-pref",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
							type: "checkbox",
							checked: poolEnabled,
							onChange: (e) => setPoolEnabled(e.target.checked)
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "启用多账号故障转移（限流、余额不足、503/504 或疑似 401 时自动无感切换下一可用账号）" })]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
						className: "dsm-loomy-pref",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
							type: "checkbox",
							checked: autoCheckin,
							onChange: (e) => setAutoCheckin(e.target.checked)
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "后台自动执行每日签到（按北京时间每日周期触发）" })]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
						className: "dsm-loomy-pref",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
							type: "checkbox",
							checked: autoClaim,
							onChange: (e) => setAutoClaim(e.target.checked)
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "自动领取可完成的新手任务积分" })]
					}),
					snapshot.accounts.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("table", {
						className: "dsm-loomy-table",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("tr", { children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("th", { children: "账号" }),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("th", { children: "状态" }),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("th", { children: "来源" }),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("th", { children: "总积分" }),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("th", { children: "今日签到" }),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("th", { children: "优先级" })
						] }) }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("tbody", { children: snapshot.accounts.map((acc) => {
							const badge = healthBadge(acc.health);
							return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("tr", { children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("td", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", { children: acc.label || acc.maskedPhone || acc.id }), acc.current ? " · 当前" : ""] }),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("td", { children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: badge.cls,
									children: badge.text
								}) }),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("td", { children: acc.source || "session" }),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("td", { children: acc.credits ? acc.credits.total.toLocaleString() : "—" }),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("td", { children: acc.lastCheckinDate === snapshot.checkin?.cycleDate ? "已签" : "未签" }),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("td", { children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: "dsm-loomy-row",
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										type: "button",
										className: "dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm",
										onClick: () => moveOrder(acc.id, -1),
										children: "↑"
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										type: "button",
										className: "dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm",
										onClick: () => moveOrder(acc.id, 1),
										children: "↓"
									})]
								}) })
							] }, acc.id);
						}) })]
					}) : null
				]
			})
		]
	});
}

//#endregion
//#region src/client/ModelsPanel.tsx
function formatTokens(n) {
	if (n >= 1e6) return `${Math.round(n / 1e6 * 10) / 10}M`.replace(/\.0M$/, "M");
	if (n >= 1e3) return `${Math.round(n / 1e3)}K`;
	return n > 0 ? String(n) : "—";
}
function contextChoicesFor(model) {
	const max = model.contextWindow;
	if (!(max > 0)) return [];
	const presets = [
		2e5,
		5e5,
		1e6
	].filter((v) => v <= max);
	if (!presets.includes(max)) {
		if (max >= 1e6 && !presets.includes(1e6)) presets.push(1e6);
		else if (presets.length === 0) presets.push(max);
	}
	return presets;
}
const EFFORT_LABELS = {
	off: "Off",
	minimal: "Minimal",
	low: "Low",
	medium: "Medium",
	high: "High",
	xhigh: "Xhigh",
	max: "Max"
};
function normalizeEffortValue(val) {
	if (!val) return "";
	const norm = val.trim().toLowerCase();
	return norm === "none" ? "off" : norm;
}
function effortLabel(val) {
	const norm = normalizeEffortValue(val);
	return EFFORT_LABELS[norm] ?? (norm ? `${norm.charAt(0).toUpperCase()}${norm.slice(1)}` : "Low");
}
function outcomeLabel(outcome) {
	switch (outcome) {
		case "out-of-credit": return "积分不足";
		case "rate-limited": return "触发限流";
		case "model-busy": return "模型繁忙";
		case "rejected": return "凭据无效或未登录";
		default: return "请求异常";
	}
}
function ModelsPanel(props) {
	const { snapshot, apiFetch, onUpdate } = props;
	const defaultImgIds = snapshot.capabilities.imageModelIds.length > 0 ? snapshot.capabilities.imageModelIds : snapshot.models.filter((m) => m.vision).map((m) => m.id);
	const [visibleIds, setVisibleIds] = (0, react.useState)(snapshot.visibleModelIds);
	const [imageIds, setImageIds] = (0, react.useState)(defaultImgIds);
	const [defaultEfforts, setDefaultEfforts] = (0, react.useState)(snapshot.capabilities.defaultEfforts);
	const [contextOverrides, setContextOverrides] = (0, react.useState)(snapshot.capabilities.contextOverrides);
	const [probes, setProbes] = (0, react.useState)(snapshot.probes);
	const [busy, setBusy] = (0, react.useState)();
	const [err, setErr] = (0, react.useState)();
	(0, react.useEffect)(() => {
		const nextImg = snapshot.capabilities.imageModelIds.length > 0 ? snapshot.capabilities.imageModelIds : snapshot.models.filter((m) => m.vision).map((m) => m.id);
		setVisibleIds(snapshot.visibleModelIds);
		setImageIds(nextImg);
		setDefaultEfforts(snapshot.capabilities.defaultEfforts);
		setContextOverrides(snapshot.capabilities.contextOverrides);
		setProbes(snapshot.probes);
	}, [
		snapshot.visibleModelIds.join(","),
		snapshot.capabilities.imageModelIds.join(","),
		JSON.stringify(snapshot.capabilities.defaultEfforts),
		JSON.stringify(snapshot.capabilities.contextOverrides),
		JSON.stringify(snapshot.probes)
	]);
	const dirty = visibleIds.join(",") !== snapshot.visibleModelIds.join(",") || imageIds.join(",") !== defaultImgIds.join(",") || JSON.stringify(defaultEfforts) !== JSON.stringify(snapshot.capabilities.defaultEfforts) || JSON.stringify(contextOverrides) !== JSON.stringify(snapshot.capabilities.contextOverrides);
	const toggleIn = (arr, id, checked) => checked ? arr.includes(id) ? arr : [...arr, id] : arr.filter((x) => x !== id);
	const runAction = async (key, fn) => {
		setBusy(key);
		setErr(void 0);
		try {
			await fn();
		} catch (e) {
			setErr(e?.message || String(e));
		} finally {
			setBusy(void 0);
		}
	};
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
		className: "dsm-loomy-models",
		"aria-label": "模型",
		children: [
			err ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: "dsm-loomy-error",
				role: "alert",
				children: err
			}) : null,
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dsm-loomy-models-head",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dsm-loomy-models-title-wrap",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("h3", {
						className: "dsm-loomy-models-title",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", { children: [
							"模型目录 (",
							snapshot.models.length,
							")"
						] }), dirty ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "dsm-loomy-models-dirty",
							children: "有未保存修改"
						}) : null]
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
						className: "dsm-loomy-sub",
						children: [
							"已启用 ",
							visibleIds.length,
							" 个模型"
						]
					})]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dsm-loomy-models-head-actions",
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: "dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm",
							disabled: !!busy,
							onClick: () => runAction("refresh", async () => {
								const snap = await apiFetch("/models/refresh", {
									method: "POST",
									body: "{}"
								});
								onUpdate(snap);
							}),
							children: busy === "refresh" ? "刷新中…" : "从 Loomy 刷新"
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: "dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm",
							disabled: !!busy || visibleIds.length === 0,
							onClick: () => runAction("batch-enabled", async () => {
								const res = await apiFetch("/models/probe-batch", {
									method: "POST",
									body: JSON.stringify({ mode: "enabled" })
								});
								setProbes(res.probes);
							}),
							children: "一键测试启用模型"
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: "dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm",
							disabled: !!busy || visibleIds.length === 0,
							onClick: () => runAction("batch-speed", async () => {
								const res = await apiFetch("/models/probe-batch", {
									method: "POST",
									body: JSON.stringify({ mode: "speedtest" })
								});
								setProbes(res.probes);
							}),
							children: "一键测速启用模型"
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: "dsm-loomy-model-list",
				children: snapshot.models.map((model) => {
					const enabled = visibleIds.includes(model.id);
					const imgChecked = imageIds.includes(model.id);
					const ctxChoices = contextChoicesFor(model);
					const currentCtx = contextOverrides[model.id] ?? ctxChoices[ctxChoices.length - 1] ?? model.contextWindow;
					const probe = probes[model.id];
					return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: `dsm-loomy-model-row${enabled ? "" : " is-disabled"}`,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "dsm-loomy-model-head",
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
									className: "dsm-loomy-model-enabled",
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: enabled,
										onChange: (e) => setVisibleIds((prev) => toggleIn(prev, model.id, e.target.checked))
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
										className: "dsm-loomy-model-copy",
										children: [
											/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
												className: "dsm-loomy-model-name",
												children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: model.name }), model.rate !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
													className: "dsm-loomy-model-rate",
													children: ["x", model.rate.toFixed(1)]
												}) : null]
											}),
											model.free ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: "dsm-loomy-badge dsm-loomy-badge-green",
												children: "限时免费"
											}) : model.id === "auto" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: "dsm-loomy-badge dsm-loomy-badge-gray",
												children: "智能路由"
											}) : model.rate !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
												className: "dsm-loomy-badge dsm-loomy-badge-blue",
												children: [
													"x",
													model.rate.toFixed(1),
													" 积分"
												]
											}) : null,
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: "dsm-loomy-model-rate",
												children: model.id
											})
										]
									})]
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: "dsm-loomy-model-controls",
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
										className: "dsm-loomy-inline-check",
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked: imgChecked,
											onChange: (e) => setImageIds((prev) => toggleIn(prev, model.id, e.target.checked))
										}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "图片" })]
									}), ctxChoices.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("select", {
										className: "dsm-loomy-context-budget",
										value: String(currentCtx),
										onChange: (e) => setContextOverrides((prev) => ({
											...prev,
											[model.id]: Number(e.target.value)
										})),
										children: ctxChoices.map((v) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
											value: v,
											children: formatTokens(v)
										}, v))
									}) : null]
								})]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "dsm-loomy-model-details",
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: "dsm-loomy-model-meta",
									children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", { children: ["最大上下文 ", formatTokens(model.contextWindow)] }),
										/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", { children: ["最大输出 ", formatTokens(model.maxTokens)] }),
										model.efforts.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
											style: {
												display: "inline-flex",
												alignItems: "center",
												gap: 5
											},
											children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "默认推理:" }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("select", {
												className: "dsm-loomy-effort-select",
												value: normalizeEffortValue(defaultEfforts[model.id]),
												onChange: (e) => {
													const val = e.target.value;
													setDefaultEfforts((prev) => {
														const next = { ...prev };
														if (!val) delete next[model.id];
														else next[model.id] = val;
														return next;
													});
												},
												children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("option", {
													value: "",
													children: [
														"跟随默认 (",
														effortLabel(model.defaultEffort || "low"),
														")"
													]
												}), model.efforts.map((eff) => {
													const norm = normalizeEffortValue(eff);
													return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
														value: norm,
														children: effortLabel(norm)
													}, norm);
												})]
											})]
										}) : null
									]
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: "dsm-loomy-row",
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										type: "button",
										className: "dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm",
										disabled: !!busy,
										onClick: () => runAction(`test-${model.id}`, async () => {
											const res = await apiFetch("/models/probe", {
												method: "POST",
												body: JSON.stringify({
													modelId: model.id,
													speedtest: false
												})
											});
											setProbes(res.probes);
										}),
										children: busy === `test-${model.id}` ? "测试中…" : "测试"
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										type: "button",
										className: "dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm",
										disabled: !!busy,
										onClick: () => runAction(`speed-${model.id}`, async () => {
											const res = await apiFetch("/models/probe", {
												method: "POST",
												body: JSON.stringify({
													modelId: model.id,
													speedtest: true
												})
											});
											setProbes(res.probes);
										}),
										children: busy === `speed-${model.id}` ? "测速中…" : "测速"
									})]
								})]
							}),
							probe ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: `dsm-loomy-probe-line ${probe.outcome === "ok" ? "dsm-loomy-probe-ok" : probe.outcome === "model-busy" || probe.outcome === "rate-limited" ? "dsm-loomy-probe-warn" : "dsm-loomy-probe-bad"}`,
								children: probe.outcome === "ok" ? probe.tps !== void 0 ? `✓ ${probe.tps} tok/s · 延迟 ${probe.ttftMs ?? probe.latencyMs} ms · ${probe.outputTokens ?? 0} tokens` : `✓ 可用 · ${probe.latencyMs} ms` : `✕ ${outcomeLabel(probe.outcome)}：${probe.message ?? "请求失败"}`
							}) : null
						]
					}, model.id);
				})
			}),
			dirty ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dsm-loomy-save-bar",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
					type: "button",
					className: "dsm-loomy-btn dsm-loomy-btn-outline",
					disabled: !!busy,
					onClick: () => {
						setVisibleIds(snapshot.visibleModelIds);
						setImageIds(defaultImgIds);
						setDefaultEfforts(snapshot.capabilities.defaultEfforts);
						setContextOverrides(snapshot.capabilities.contextOverrides);
					},
					children: "放弃修改"
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
					type: "button",
					className: "dsm-loomy-btn dsm-loomy-btn-primary",
					disabled: !!busy,
					onClick: () => runAction("save", async () => {
						const snap = await apiFetch("/models/save", {
							method: "POST",
							body: JSON.stringify({
								visibleModelIds: visibleIds,
								imageModelIds: imageIds,
								defaultEfforts,
								contextOverrides
							})
						});
						onUpdate(snap);
					}),
					children: "保存模型配置"
				})]
			}) : null
		]
	});
}

//#endregion
//#region src/client/CapabilitiesPanel.tsx
function CapabilitiesPanel(props) {
	const { snapshot, apiFetch, onUpdate, onSidebarPanelChanged } = props;
	const [draft, setDraft] = (0, react.useState)(snapshot.capabilities);
	const [busy, setBusy] = (0, react.useState)(false);
	const [sidebarBusy, setSidebarBusy] = (0, react.useState)(false);
	const [err, setErr] = (0, react.useState)();
	const [notice, setNotice] = (0, react.useState)();
	(0, react.useEffect)(() => {
		setDraft(snapshot.capabilities);
	}, [JSON.stringify(snapshot.capabilities)]);
	const saveSidebar = async (enabled) => {
		const prev = draft.sidebarPanelEnabled;
		setSidebarBusy(true);
		setErr(void 0);
		setNotice(void 0);
		setDraft((d) => ({
			...d,
			sidebarPanelEnabled: enabled
		}));
		try {
			const snap = await apiFetch("/capabilities/save", {
				method: "POST",
				body: JSON.stringify({ sidebarPanelEnabled: enabled })
			});
			onUpdate(snap);
			onSidebarPanelChanged?.(snap.capabilities.sidebarPanelEnabled);
			setNotice("侧边栏入口设置已更新");
		} catch (e) {
			setDraft((d) => ({
				...d,
				sidebarPanelEnabled: prev
			}));
			setErr(e?.message || String(e));
		} finally {
			setSidebarBusy(false);
		}
	};
	const save = async () => {
		setBusy(true);
		setErr(void 0);
		setNotice(void 0);
		try {
			const snap = await apiFetch("/capabilities/save", {
				method: "POST",
				body: JSON.stringify(draft)
			});
			onUpdate(snap);
			onSidebarPanelChanged?.(snap.capabilities.sidebarPanelEnabled);
			setNotice("界面与能力设置已保存");
		} catch (e) {
			setErr(e?.message || String(e));
		} finally {
			setBusy(false);
		}
	};
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		className: "dsm-loomy-panel-stack",
		children: [
			err ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: "dsm-loomy-error",
				role: "alert",
				children: err
			}) : null,
			notice ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: "dsm-loomy-ok-banner",
				children: notice
			}) : null,
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
				className: "dsm-loomy-prefs dsm-loomy-pref-group",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h4", {
						className: "dsm-loomy-section-title",
						children: "界面显示与积分胶囊"
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
						className: "dsm-loomy-pref",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
							type: "checkbox",
							checked: draft.showComposerCredits,
							onChange: (e) => setDraft((d) => ({
								...d,
								showComposerCredits: e.target.checked
							}))
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
							className: "dsm-loomy-pref-copy",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "dsm-loomy-pref-label",
								children: "在对话框显示 Loomy 剩余积分读数"
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "dsm-loomy-pref-hint",
								children: "仅在当前会话选用 Loomy 模型时显示，点击可快速切换账号与刷新余额。"
							})]
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsm-loomy-row",
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "dsm-loomy-sub",
								children: "积分显示位置："
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("select", {
								className: "dsm-loomy-select",
								value: draft.composerDockPosition,
								onChange: (e) => setDraft((d) => ({
									...d,
									composerDockPosition: e.target.value === "dock" ? "dock" : "composer"
								})),
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
									value: "composer",
									children: "输入框右侧（模型选择器旁）"
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
									value: "dock",
									children: "输入框底部状态栏"
								})]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "dsm-loomy-sub",
								style: { marginLeft: 8 },
								children: "图标风格："
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("select", {
								className: "dsm-loomy-select",
								value: draft.iconStyle,
								onChange: (e) => setDraft((d) => ({
									...d,
									iconStyle: e.target.value === "mono" ? "mono" : "color"
								})),
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
									value: "color",
									children: "彩色品牌图标"
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
									value: "mono",
									children: "单色极简图标"
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsm-loomy-row",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "dsm-loomy-sub",
							children: "积分轮询间隔："
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("select", {
							className: "dsm-loomy-select",
							value: String(draft.pollIntervalSec),
							onChange: (e) => setDraft((d) => ({
								...d,
								pollIntervalSec: Number(e.target.value)
							})),
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
									value: "60",
									children: "1 分钟"
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
									value: "300",
									children: "5 分钟"
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
									value: "600",
									children: "10 分钟"
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
									value: "1800",
									children: "30 分钟"
								})
							]
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
				className: "dsm-loomy-prefs dsm-loomy-pref-group",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h4", {
					className: "dsm-loomy-section-title",
					children: "独立全屏页面"
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
					className: "dsm-loomy-pref",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
						type: "checkbox",
						checked: draft.sidebarPanelEnabled,
						disabled: sidebarBusy,
						onChange: (e) => {
							saveSidebar(e.target.checked);
						}
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
						className: "dsm-loomy-pref-copy",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "dsm-loomy-pref-label",
							children: "在左侧边栏显示 Loomy 独立入口"
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "dsm-loomy-pref-hint",
							children: "开启后会在主界面左侧导航栏增加 Loomy 页面入口，点击可直接查看账号池与模型列表。"
						})]
					})]
				})]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
				className: "dsm-loomy-prefs dsm-loomy-pref-group",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h4", {
						className: "dsm-loomy-section-title",
						children: "上游协议保护（已内置启用）"
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "dsm-loomy-pref-hint",
						children: "• 官方客户端 UA（Loomy|Desktop|Electron|macOS）与 W3C traceparent / ChatId / MsgId 链路头自动补全。"
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "dsm-loomy-pref-hint",
						children: "• 上游 SSE 空响应自动切换非流式请求并在本地合成流式输出（含长耗时保活心跳）。"
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "dsm-loomy-pref-hint",
						children: "• 图片格式不兼容自动转写为 <image_base64> 标记并单次重发；DeepSeek 锁定 dated 快照 deepseek-v4-flash-1017。"
					})
				]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: "dsm-loomy-save-bar",
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
					type: "button",
					className: "dsm-loomy-btn dsm-loomy-btn-primary",
					disabled: busy,
					onClick: save,
					children: busy ? "保存中…" : "保存界面与能力配置"
				})
			})
		]
	});
}

//#endregion
//#region src/client/DiagPanel.tsx
function DiagPanel(props) {
	const { snapshot } = props;
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		className: "dsm-loomy-panel-stack",
		children: [
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dsm-loomy-diag-grid",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsm-loomy-diag-row",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "dsm-loomy-diag-label",
							children: "插件标识 / 版本"
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
							className: "dsm-loomy-diag-mono",
							children: [
								snapshot.plugin,
								" · v",
								snapshot.version
							]
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsm-loomy-diag-row",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "dsm-loomy-diag-label",
							children: "供应商 ID / 网关"
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
							className: "dsm-loomy-diag-mono",
							children: [
								snapshot.providerId,
								" · ",
								snapshot.origin
							]
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsm-loomy-diag-row",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "dsm-loomy-diag-label",
							children: "当前账号"
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: snapshot.activeAccountName || "未登录" })]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsm-loomy-diag-row",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "dsm-loomy-diag-label",
							children: "目录来源"
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", { children: [
							snapshot.catalogSource === "remote" ? "上游实时目录" : "内置实测兜底目录",
							" · ",
							snapshot.models.length,
							" 个模型",
							snapshot.catalogRefreshedAtMs ? ` (${new Date(snapshot.catalogRefreshedAtMs).toLocaleTimeString()})` : ""
						] })]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsm-loomy-diag-row",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "dsm-loomy-diag-label",
							children: "已启用模型"
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", { children: [
							snapshot.visibleModelIds.length,
							" / ",
							snapshot.models.length
						] })]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsm-loomy-diag-row",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "dsm-loomy-diag-label",
							children: "多账号故障转移"
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: snapshot.capabilities.poolFailoverEnabled ? `已启用（${snapshot.accounts.length} 个账号）` : "单账号直连" })]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsm-loomy-diag-row",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "dsm-loomy-diag-label",
							children: "连接与恢复策略"
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "dsm-loomy-diag-mono",
							children: "Keep-Alive 池 (16) + 自动故障转移 + DSH 指数退避重试"
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsm-loomy-diag-row",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "dsm-loomy-diag-label",
							children: "最近失败记录"
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "dsm-loomy-diag-mono",
							children: snapshot.recentFailures.length > 0 ? snapshot.recentFailures.join(" | ") : "无异常"
						})]
					})
				]
			}),
			snapshot.poolLogs && snapshot.poolLogs.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
				className: "dsm-loomy-section",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h4", {
					className: "dsm-loomy-section-title",
					children: "账号池调度日志"
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "dsm-loomy-log-list",
					children: snapshot.poolLogs.map((entry, i) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", { children: [
						"[",
						new Date(entry.atMs).toLocaleTimeString(),
						"] [",
						entry.level.toUpperCase(),
						"] ",
						entry.message
					] }, i))
				})]
			}) : null,
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
				className: "dsm-loomy-section",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h4", {
					className: "dsm-loomy-section-title",
					children: "运行日志"
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "dsm-loomy-log-list",
					children: snapshot.logs.length > 0 ? snapshot.logs.map((line, i) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", { children: line }, i)) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", { children: "暂无日志" })
				})]
			})
		]
	});
}

//#endregion
//#region src/client/LoomyCard.tsx
const BASE_ROUTE = "/plugins/dsh-connect-loomy";
const LOOMY_SYNC_EVENT = "loomy:snapshot-updated";
function broadcastSnapshot(snap) {
	if (typeof window === "undefined") return;
	try {
		window.dispatchEvent(new CustomEvent(LOOMY_SYNC_EVENT, { detail: snap }));
	} catch {}
}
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
async function apiFetch(subPath, init) {
	const res = await fetch(resolveRequestUrl(`${BASE_ROUTE}${subPath}`), {
		credentials: "same-origin",
		...init,
		headers: {
			accept: "application/json",
			...init?.body ? { "content-type": "application/json" } : {},
			...init?.headers ?? {}
		}
	});
	const text = await res.text();
	let data;
	try {
		data = text ? JSON.parse(text) : {};
	} catch {
		throw new Error(`Invalid response (${res.status})`);
	}
	if (!res.ok || data?.error) throw new Error(data?.error || `Request failed (${res.status})`);
	return data;
}
function dotColor(status, enabled = true) {
	if (!enabled) return "var(--dsw-alias-label-dimmed, #71717a)";
	if (status === "signed-in") return "var(--dsw-alias-state-success-primary, #22a06b)";
	if (status === "error") return "var(--dsw-alias-state-error-primary, #d92d20)";
	return "var(--dsw-alias-label-dimmed, #71717a)";
}
function LoomyCard(props) {
	const [panel, setPanel] = (0, react.useState)("accounts");
	const [snapshot, setSnapshot] = (0, react.useState)();
	const [loadErr, setLoadErr] = (0, react.useState)();
	const [toggling, setToggling] = (0, react.useState)(false);
	const mounted = (0, react.useRef)(true);
	const reqSeq = (0, react.useRef)(0);
	const abortRef = (0, react.useRef)(null);
	(0, react.useEffect)(() => {
		mounted.current = true;
		if (typeof document !== "undefined") {
			const cssId = "dsh-connect-loomy/client.css";
			let tag = document.querySelector(`style[data-plugin-css="${cssId}"]`);
			if (!tag) {
				tag = document.createElement("style");
				tag.dataset.plugin = "dsh-connect-loomy";
				tag.dataset.pluginCss = cssId;
				document.head.appendChild(tag);
			}
			tag.textContent = LOOMY_CARD_CSS;
		}
		return () => {
			mounted.current = false;
			abortRef.current?.abort();
		};
	}, []);
	const applySnapshot = (0, react.useCallback)((snap) => {
		reqSeq.current += 1;
		setSnapshot(snap);
		setLoadErr(void 0);
		broadcastSnapshot(snap);
	}, []);
	const refresh = (0, react.useCallback)(async (opts = {}) => {
		const fast = opts.fast === true;
		const detail = opts.detail === true;
		const seq = ++reqSeq.current;
		const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
		if (!fast) {
			abortRef.current?.abort();
			abortRef.current = ctrl;
		}
		const query = fast ? "?fast=1" : detail ? "?detail=1" : "";
		try {
			const snap = await apiFetch(`/snapshot${query}`, { ...ctrl ? { signal: ctrl.signal } : {} });
			if (!mounted.current || seq !== reqSeq.current) return;
			setSnapshot(snap);
			setLoadErr(void 0);
		} catch (e) {
			if (e?.name === "AbortError") return;
			if (!mounted.current || seq !== reqSeq.current) return;
			if (!fast) setLoadErr(e?.message || String(e));
		}
	}, []);
	(0, react.useEffect)(() => {
		refresh({ fast: true });
		refresh({ detail: true });
	}, [refresh]);
	(0, react.useEffect)(() => {
		const sec = snapshot?.capabilities.pollIntervalSec ?? 300;
		const timer = setInterval(() => {
			if (typeof document !== "undefined" && document.hidden) return;
			refresh({ fast: true });
		}, Math.max(30, sec) * 1e3);
		const onVisibility = () => {
			if (typeof document !== "undefined" && !document.hidden) {
				refresh({ fast: true });
				refresh({ detail: true });
			}
		};
		const onExternalSync = (ev) => {
			const detail = ev.detail;
			if (detail && mounted.current) {
				setSnapshot(detail);
				setLoadErr(void 0);
			}
		};
		if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisibility);
		if (typeof window !== "undefined") window.addEventListener(LOOMY_SYNC_EVENT, onExternalSync);
		return () => {
			clearInterval(timer);
			if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisibility);
			if (typeof window !== "undefined") window.removeEventListener(LOOMY_SYNC_EVENT, onExternalSync);
		};
	}, [snapshot?.capabilities.pollIntervalSec, refresh]);
	const toggleEnabled = async (enabled) => {
		setToggling(true);
		try {
			const snap = await apiFetch("/toggle", {
				method: "POST",
				body: JSON.stringify({ enabled })
			});
			if (mounted.current) applySnapshot(snap);
		} catch (e) {
			if (mounted.current) setLoadErr(e?.message || String(e));
		} finally {
			if (mounted.current) setToggling(false);
		}
	};
	const iconMono = snapshot?.capabilities.iconStyle === "mono";
	const enabled = snapshot?.enabled !== false;
	const innerBody = /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		className: "dsm-loomy-usage",
		children: [
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dsm-loomy-status-bar",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dsm-loomy-status-left",
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "dsm-loomy-dot",
							style: { background: dotColor(snapshot?.status, enabled) }
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", { children: ["Loomy · 讯飞聚合", snapshot?.activeAccountName ? ` · ${snapshot.activeAccountName}` : ""] }),
						snapshot?.credits ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
							className: "dsm-loomy-badge dsm-loomy-badge-blue",
							children: [snapshot.credits.total.toLocaleString(), " 积分"]
						}) : null
					]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
					className: "dsm-loomy-switch",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: enabled ? "已启用" : "已停用" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
						type: "checkbox",
						checked: enabled,
						disabled: toggling,
						onChange: (e) => {
							toggleEnabled(e.target.checked);
						}
					})]
				})]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: "dsm-loomy-panels",
				role: "tablist",
				children: [
					["accounts", "账号与积分"],
					["models", `模型 (${snapshot?.models.length ?? 0})`],
					["capabilities", "界面与能力"],
					["diag", "诊断"]
				].map(([id, label]) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
					type: "button",
					role: "tab",
					"aria-selected": panel === id,
					className: "dsm-loomy-panel-tab",
					onClick: () => setPanel(id),
					children: label
				}, id))
			}),
			loadErr ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: "dsm-loomy-error",
				role: "alert",
				children: loadErr
			}) : null,
			snapshot && !enabled ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: "dsm-loomy-off-notice",
				children: "当前 Loomy 供应商已停用，开启上方开关后可在 DSH 模型选择器中使用。"
			}) : null,
			snapshot ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "dsm-loomy-panel",
					role: "tabpanel",
					hidden: panel !== "accounts",
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(AccountPanel, {
						snapshot,
						apiFetch,
						onUpdate: applySnapshot
					})
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "dsm-loomy-panel",
					role: "tabpanel",
					hidden: panel !== "models",
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ModelsPanel, {
						snapshot,
						apiFetch,
						onUpdate: applySnapshot
					})
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "dsm-loomy-panel",
					role: "tabpanel",
					hidden: panel !== "capabilities",
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(CapabilitiesPanel, {
						snapshot,
						apiFetch,
						onUpdate: applySnapshot,
						onSidebarPanelChanged: props.onSidebarPanelChanged
					})
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "dsm-loomy-panel",
					role: "tabpanel",
					hidden: panel !== "diag",
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DiagPanel, { snapshot })
				})
			] }) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: "dsm-loomy-sub",
				children: "正在加载 Loomy 状态…"
			})
		]
	});
	const pageHead = /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		className: props.surface === "settings" ? "dsm-loomy-page-head dsm-loomy-settings-head" : "dsm-loomy-page-head",
		children: [
			props.surface === "main" && props.backToConversation !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
				type: "button",
				className: "dsm-loomy-page-back",
				onClick: props.backToConversation,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("svg", {
					width: "14",
					height: "14",
					viewBox: "0 0 16 16",
					fill: "none",
					"aria-hidden": "true",
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
						d: "M10 3.5 5.5 8l4.5 4.5",
						stroke: "currentColor",
						strokeWidth: "1.6",
						strokeLinecap: "round",
						strokeLinejoin: "round"
					})
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "返回会话" })]
			}) : null,
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)(PluginIcon, {
				className: "dsm-loomy-page-icon",
				mono: iconMono
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
				className: "dsm-loomy-page-title",
				children: "接入使用 Loomy 积分与模型（dsh-connect-loomy）"
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
				className: "dsm-loomy-page-desc",
				children: "在 DSH 中使用讯飞聚合 Loomy 模型：支持本机客户端一键导入、手机短信登录与多账号智能故障转移、每日签到/新手任务/邀请码、逐模型图片与推理强度配置，以及 Keep-Alive 连接池与链路自愈。"
			})
		]
	});
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		className: props.surface === "settings" ? "dsm-loomy-page dsm-loomy-settings" : "dsm-loomy-page",
		children: [pageHead, /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
			className: "dsm-loomy-page-body",
			children: innerBody
		})]
	});
}

//#endregion
//#region src/client/ComposerCredits.tsx
function unwrapVolatile(value) {
	if (value !== null && typeof value === "object") {
		if (typeof value.get === "function") return unwrapVolatile(value.get());
		if (Array.isArray(value)) return value.map(unwrapVolatile);
		const out = {};
		for (const k of Object.keys(value)) out[k] = unwrapVolatile(value[k]);
		return out;
	}
	return value;
}
function selectedProviderOf(projection) {
	const view = projection;
	const sel = view?.next ?? view?.lastUsed;
	return typeof sel?.provider === "string" && sel.provider ? sel.provider : void 0;
}
function accountDotColor(health, current) {
	if (health === "rejected" || health === "out-of-credit") return "#d92d20";
	if (health === "cooling") return "#f59e0b";
	return current ? "#22a06b" : "#71717a";
}
function ComposerCreditsGate(props) {
	const { position, useProjection, settingsScope, onOpenSettings } = props;
	const [, setRev] = (0, react.useState)(0);
	(0, react.useEffect)(() => settingsScope?.subscribe?.(() => setRev((v) => v + 1)), [settingsScope]);
	if (selectedProviderOf(useProjection ? useProjection("modelSelection") : void 0) !== "loomy") return null;
	const settings = settingsScope ? unwrapVolatile(settingsScope.getSnapshot()) : void 0;
	if (settings && settings.showCreditsInMainUi === false) return null;
	if ((settings?.composerDockPosition === "dock" ? "dock" : "composer") !== position) return null;
	return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ComposerCredits, {
		position,
		onOpenSettings
	});
}
function ComposerCredits(props) {
	const { position, onOpenSettings } = props;
	const [snap, setSnap] = (0, react.useState)();
	const [open, setOpen] = (0, react.useState)(false);
	const [busy, setBusy] = (0, react.useState)(false);
	const rootRef = (0, react.useRef)(null);
	const panelRef = (0, react.useRef)(null);
	const [pos, setPos] = (0, react.useState)(null);
	const reqSeq = (0, react.useRef)(0);
	(0, react.useEffect)(() => {
		if (typeof document !== "undefined") {
			const cssId = "dsh-connect-loomy/client.css";
			let tag = document.querySelector(`style[data-plugin-css="${cssId}"]`);
			if (!tag) {
				tag = document.createElement("style");
				tag.dataset.plugin = "dsh-connect-loomy";
				tag.dataset.pluginCss = cssId;
				document.head.appendChild(tag);
			}
			tag.textContent = LOOMY_CARD_CSS;
		}
	}, []);
	const load = (0, react.useCallback)(async (force = false) => {
		const seq = ++reqSeq.current;
		try {
			const res = await fetch(resolveRequestUrl("/plugins/dsh-connect-loomy/snapshot" + (force ? "?refresh=1" : "?fast=1")), {
				credentials: "same-origin",
				headers: { accept: "application/json" }
			});
			if (!res.ok) return;
			const data = await res.json();
			if (seq !== reqSeq.current) return;
			setSnap(data);
		} catch {}
	}, []);
	(0, react.useEffect)(() => {
		load(false);
		const sec = snap?.capabilities.pollIntervalSec ?? 300;
		const timer = window.setInterval(() => {
			if (!document.hidden) load(false);
		}, Math.max(30, sec) * 1e3);
		const onVis = () => {
			if (!document.hidden) load(false);
		};
		const onSync = (ev) => {
			const detail = ev.detail;
			if (detail) {
				reqSeq.current += 1;
				setSnap(detail);
			}
		};
		document.addEventListener("visibilitychange", onVis);
		window.addEventListener(LOOMY_SYNC_EVENT, onSync);
		return () => {
			window.clearInterval(timer);
			document.removeEventListener("visibilitychange", onVis);
			window.removeEventListener(LOOMY_SYNC_EVENT, onSync);
		};
	}, [load, snap?.capabilities.pollIntervalSec]);
	(0, react.useEffect)(() => {
		if (!open) return;
		load(true);
		const onDown = (e) => {
			if (e.target instanceof Node && !rootRef.current?.contains(e.target) && !panelRef.current?.contains(e.target)) setOpen(false);
		};
		const onKey = (e) => {
			if (e.key === "Escape") setOpen(false);
		};
		document.addEventListener("pointerdown", onDown);
		document.addEventListener("keydown", onKey);
		return () => {
			document.removeEventListener("pointerdown", onDown);
			document.removeEventListener("keydown", onKey);
		};
	}, [open, load]);
	(0, react.useLayoutEffect)(() => {
		if (!open) {
			setPos(null);
			return;
		}
		const place = () => {
			const r = rootRef.current?.getBoundingClientRect();
			const p = panelRef.current;
			if (!r) return;
			const w = p?.offsetWidth ?? 240;
			const h = p?.offsetHeight ?? 140;
			const left = Math.min(Math.max(r.left, 12), window.innerWidth - w - 12);
			const top = Math.min(Math.max(r.top - 8 - h, 48), window.innerHeight - h - 12);
			setPos({
				left,
				top
			});
		};
		place();
		window.addEventListener("resize", place);
		return () => window.removeEventListener("resize", place);
	}, [open, snap]);
	if (snap?.capabilities.showComposerCredits === false) return null;
	if (snap && snap.capabilities.composerDockPosition !== position) return null;
	const total = snap?.credits?.total;
	const valueText = typeof total === "number" ? total.toLocaleString() : "—";
	const switchTo = async (id) => {
		setBusy(true);
		try {
			const res = await apiFetch("/accounts/select", {
				method: "POST",
				body: JSON.stringify({ id })
			});
			if (res?.snapshot) {
				reqSeq.current += 1;
				setSnap(res.snapshot);
				broadcastSnapshot(res.snapshot);
			} else await load(true);
		} finally {
			setBusy(false);
		}
	};
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
		ref: rootRef,
		className: "dsm-loomy-composer-credits",
		children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
			type: "button",
			className: "dsm-loomy-composer-trigger",
			"aria-haspopup": "dialog",
			"aria-expanded": open,
			onClick: () => setOpen(!open),
			children: ["Loomy · ", valueText]
		}), open && (0, react_dom.createPortal)(/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
			ref: panelRef,
			className: "dsm-loomy-composer-panel",
			style: pos ?? {
				visibility: "hidden",
				left: 0,
				top: 0
			},
			role: "dialog",
			"aria-label": "Loomy 积分",
			children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dsm-loomy-composer-head",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
					className: "dsm-loomy-composer-title",
					children: "Loomy 积分"
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dsm-loomy-row",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						type: "button",
						className: "dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm",
						disabled: busy,
						onClick: () => {
							setBusy(true);
							load(true).finally(() => setBusy(false));
						},
						children: busy ? "刷新中" : "刷新"
					}), onOpenSettings ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						type: "button",
						className: "dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm",
						onClick: () => {
							onOpenSettings();
							setOpen(false);
						},
						children: "设置"
					}) : null]
				})]
			}), snap?.accounts.length ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("table", {
				className: "dsm-loomy-composer-table",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("tr", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("th", { children: "账号" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("th", {
					className: "dsm-loomy-composer-num",
					children: "积分"
				})] }) }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("tbody", { children: snap.accounts.map((acc) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("tr", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("td", { children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
					type: "button",
					className: "dsm-loomy-composer-switch",
					disabled: busy || acc.current,
					onClick: () => {
						switchTo(acc.id);
					},
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: "dsm-loomy-dot",
						style: { background: accountDotColor(acc.health, acc.current) }
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", { children: [acc.label || acc.maskedPhone || acc.id, acc.current ? " · 当前" : ""] })]
				}) }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("td", {
					className: "dsm-loomy-composer-num",
					children: acc.credits ? acc.credits.total.toLocaleString() : "—"
				})] }, acc.id)) })]
			}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: "dsm-loomy-sub",
				children: "尚未添加 Loomy 账号"
			})]
		}), document.body)]
	});
}

//#endregion
//#region src/client/settings-jump.ts
const SETTINGS_PANEL_SELECTOR = "[data-shortcut-modal=\"settings\"]";
const TRIGGER_SELECTOR = "button[aria-haspopup=\"dialog\"][aria-expanded]";
const SETTINGS_SLOT = "sidebar.settings";
const RETRY_DELAYS_MS = [
	0,
	60,
	70,
	80,
	90
];
function defaultSchedule(run, ms) {
	try {
		window.setTimeout(run, ms);
	} catch {
		run();
	}
}
function findSectionRow(scope, label) {
	const want = label.trim();
	if (!want) return void 0;
	return Array.from(scope.querySelectorAll("button")).find((btn) => (btn.textContent ?? "").trim() === want);
}
function openLoomySettingsSection(options) {
	if (options.get) try {
		const inst = (options.get("slots")?.entries?.(SETTINGS_SLOT)?.[0]?.store)?.create?.();
		if (typeof inst?.actions?.openSection === "function") {
			inst.actions.openSection(options.sectionId);
			return true;
		}
		if (typeof inst?.actions?.open === "function") inst.actions.open();
	} catch {}
	const doc = typeof document !== "undefined" ? document : void 0;
	if (!doc) {
		options.onGiveUp?.();
		return false;
	}
	try {
		if (doc.querySelector(SETTINGS_PANEL_SELECTOR) === null) {
			const collapsed = Array.from(doc.querySelectorAll(TRIGGER_SELECTOR)).find((b) => b.getAttribute("aria-expanded") !== "true");
			if (!collapsed) {
				options.onGiveUp?.();
				return false;
			}
			collapsed.click();
		}
		let clicked = false;
		let remaining = RETRY_DELAYS_MS.length;
		for (const delay of RETRY_DELAYS_MS) defaultSchedule(() => {
			if (clicked) return;
			remaining -= 1;
			try {
				const row = findSectionRow(doc.querySelector(SETTINGS_PANEL_SELECTOR) ?? doc, options.label());
				if (row) {
					clicked = true;
					row.click();
					return;
				}
			} catch {}
			if (remaining === 0) options.onGiveUp?.();
		}, delay);
		return true;
	} catch {
		return false;
	}
}

//#endregion
//#region src/client/index.tsx
const name = "dsh-connect-loomy";
const inject = ["slots", "locale"];
const SETTINGS_SECTION_ID = "dsh-connect-loomy";
const PANEL_ID = SETTINGS_SECTION_ID;
const NS = "settings.loomy";
const zh = {
	"nav.panel": "Loomy",
	"nav.back": "返回会话",
	"title": "接入使用 Loomy 积分与模型（dsh-connect-loomy）"
};
const en = {
	"nav.panel": "Loomy",
	"nav.back": "Back to conversation",
	"title": "Loomy · iFlytek Aggregation (dsh-connect-loomy)"
};
function apply(ctx) {
	try {
		const anyCtx = ctx;
		const softGet = (serviceName) => {
			try {
				return anyCtx?.get?.(serviceName);
			} catch {
				return;
			}
		};
		const locale = softGet("locale") ?? anyCtx?.locale;
		if (locale && typeof locale.register === "function") try {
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
		const slots = softGet("slots") ?? anyCtx?.slots;
		if (typeof slots?.inject !== "function" || typeof slots?.register !== "function") {
			console.warn("[dsh-connect-loomy] settings slot API unavailable; HTTP routes remain active");
			return;
		}
		const disposers = [];
		let panelDisposers = [];
		let sidebarEnabled = false;
		let iconMono = false;
		let settingsScope;
		const openSettingsSection = () => openLoomySettingsSection({
			sectionId: SETTINGS_SECTION_ID,
			label: () => t("nav.panel"),
			get: softGet,
			onGiveUp: () => {
				const nav = softGet("pluginNavigation");
				try {
					nav?.openBundle?.(SETTINGS_SECTION_ID);
				} catch {}
			}
		});
		const backToConversation = () => {
			try {
				softGet("layout")?.selectPanel?.(null);
			} catch {}
		};
		const syncSidebarRow = () => {
			for (const d of panelDisposers) try {
				d();
			} catch {}
			panelDisposers = [];
			if (!sidebarEnabled) return;
			try {
				const d = slots.inject("sidebar.panellist", () => slots.register({
					name: "sidebar.panellist",
					id: PANEL_ID,
					order: 5,
					label: () => t("nav.panel")
				}, (iconProps) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(PluginIcon, {
					size: typeof iconProps?.size === "number" ? iconProps.size : 16,
					mono: iconMono,
					style: { opacity: iconProps?.active === false ? .78 : 1 }
				})));
				if (typeof d === "function") panelDisposers.push(d);
			} catch {}
		};
		const rebindSlots = () => {
			for (const d of disposers) try {
				d();
			} catch {}
			disposers.length = 0;
			const dSec = slots.inject("settings.section", () => {
				const inner = [];
				inner.push(slots.register({
					name: "settings.section",
					id: SETTINGS_SECTION_ID,
					order: 35,
					locale: NS,
					label: () => t("nav.panel"),
					inject: () => ({
						surface: "settings",
						onSidebarPanelChanged: (v) => {
							sidebarEnabled = v;
							syncSidebarRow();
						}
					})
				}, LoomyCard));
				try {
					const dIcon = slots.inject("settings.section.icon", () => slots.register({
						name: "settings.section.icon",
						id: SETTINGS_SECTION_ID,
						locale: NS
					}, (iconProps) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(PluginIcon, {
						size: typeof iconProps?.size === "number" ? iconProps.size : 16,
						mono: iconMono,
						style: { opacity: iconProps?.active === false ? .78 : 1 }
					})));
					if (typeof dIcon === "function") inner.push(dIcon);
				} catch {}
				return () => {
					for (const d of inner) try {
						d();
					} catch {}
				};
			});
			if (typeof dSec === "function") disposers.push(dSec);
			try {
				const dMain = slots.inject("main", () => slots.register({
					name: "main",
					key: PANEL_ID,
					locale: NS,
					inject: () => ({
						surface: "main",
						backToConversation,
						onSidebarPanelChanged: (v) => {
							sidebarEnabled = v;
							syncSidebarRow();
						}
					})
				}, LoomyCard));
				if (typeof dMain === "function") disposers.push(dMain);
			} catch {}
			try {
				const dComp = slots.inject("conversation.input.right", () => slots.register({
					name: "conversation.input.right",
					id: "dsh-connect-loomy-composer-credits",
					order: 6,
					locale: NS,
					inject: () => ({
						position: "composer",
						...settingsScope ? { settingsScope } : {},
						onOpenSettings: openSettingsSection
					})
				}, ComposerCreditsGate));
				if (typeof dComp === "function") disposers.push(dComp);
			} catch {}
			try {
				const dDock = slots.inject("conversation.composer.dock", () => slots.register({
					name: "conversation.composer.dock",
					id: "dsh-connect-loomy-dock-credits",
					order: 13,
					locale: NS,
					inject: () => ({
						position: "dock",
						...settingsScope ? { settingsScope } : {},
						onOpenSettings: openSettingsSection
					})
				}, ComposerCreditsGate));
				if (typeof dDock === "function") disposers.push(dDock);
			} catch {}
		};
		const forms = softGet("configForms");
		if (forms && typeof forms.whileServed === "function") ctx.effect(() => forms.whileServed(["dsh-connect-loomy", "loomy"], (served) => {
			const ns = served.has("dsh-connect-loomy") ? "dsh-connect-loomy" : served.has("loomy") ? "loomy" : void 0;
			settingsScope = ns ? forms.get(ns) : void 0;
			rebindSlots();
			return () => {
				for (const d of disposers) try {
					d();
				} catch {}
				disposers.length = 0;
				for (const d of panelDisposers) try {
					d();
				} catch {}
				panelDisposers = [];
			};
		}));
		rebindSlots();
		ctx.effect(() => () => {
			for (const d of disposers) try {
				d();
			} catch {}
			disposers.length = 0;
			for (const d of panelDisposers) try {
				d();
			} catch {}
			panelDisposers = [];
		});
		(async () => {
			try {
				const snap = await apiFetch("/snapshot");
				iconMono = snap.capabilities?.iconStyle === "mono";
				if (snap.capabilities?.sidebarPanelEnabled) {
					sidebarEnabled = true;
					syncSidebarRow();
				}
			} catch {}
		})();
		console.info("[dsh-connect-loomy] client slots registered");
	} catch (error) {
		console.error("[dsh-connect-loomy] client apply failed", error);
	}
}

//#endregion
exports.apply = apply;
exports.inject = inject;
exports.name = name;
    return module.exports;
  },
});
