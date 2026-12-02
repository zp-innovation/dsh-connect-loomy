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
let react_dom = require("react-dom");
let react_jsx_runtime = require("react/jsx-runtime");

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
.dsm-loomy-model-row-dragging{opacity:.45}
.dsm-loomy-model-row-drop-before{box-shadow:inset 0 2px 0 var(--dsw-alias-brand-primary,#5686fe)}
.dsm-loomy-model-row-drop-after{box-shadow:inset 0 -2px 0 var(--dsw-alias-brand-primary,#5686fe)}
.dsm-loomy-drag-handle{display:inline-flex;align-items:center;justify-content:center;width:18px;height:22px;flex:none;cursor:grab;user-select:none;color:var(--dsw-alias-label-tertiary,#888);font-size:13px;line-height:1;letter-spacing:-1px;border-radius:4px}
.dsm-loomy-drag-handle:hover{color:var(--dsw-alias-label-primary,#e6e6e6);background:rgba(127,127,127,.14)}
.dsm-loomy-drag-handle:active{cursor:grabbing}
.dsm-loomy-model-title-wrap{display:flex;align-items:center;gap:4px;flex:1;min-width:0}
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
.dsm-loomy-composer-panel{position:fixed;z-index:1100;box-sizing:border-box;width:min(284px,calc(100vw - 24px));padding:12px;border:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.28));border-radius:var(--dsw-radius-lg,14px);background:var(--dsw-specific-menu,Canvas);box-shadow:var(--dsw-elevation-prominent,0 8px 32px rgba(0,0,0,.22));backdrop-filter:var(--dsw-menu-backdrop-filter,none);font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary,#444)}
.dsm-loomy-composer-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
.dsm-loomy-composer-title{font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary,CanvasText)}
.dsm-loomy-composer-table{width:100%;border-collapse:collapse;font-size:12px}
.dsm-loomy-composer-table th,.dsm-loomy-composer-table td{padding:4px 2px;text-align:left}
.dsm-loomy-composer-num{text-align:right!important;font-variant-numeric:tabular-nums}
.dsm-loomy-composer-switch{appearance:none;border:0;background:transparent;padding:2px 0;margin:0;font:inherit;color:inherit;display:inline-flex;align-items:center;gap:6px;cursor:pointer;text-align:left}
.dsm-loomy-composer-switch:hover:not(:disabled){color:var(--dsw-alias-brand-primary,#5686fe)}
.dsm-loomy-acc-summary{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.dsm-loomy-acc-total{font-size:12px;color:var(--dsw-alias-label-secondary,#a1a1aa);font-variant-numeric:tabular-nums}
.dsm-loomy-acc-list{display:flex;flex-direction:column;gap:6px}
.dsm-loomy-acc-row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:8px 10px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2,#36373b);background:var(--dsw-alias-bg-layer-2,#232529)}
.dsm-loomy-acc-row-active{border-color:rgba(86,134,254,.55);background:rgba(86,134,254,.07)}
.dsm-loomy-acc-left{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0;flex:1 1 260px}
.dsm-loomy-acc-idx{font-size:11px;font-weight:600;color:var(--dsw-alias-label-tertiary,#888);font-variant-numeric:tabular-nums;min-width:18px}
.dsm-loomy-acc-pick{appearance:none;border:0;background:transparent;padding:0;margin:0;font:inherit;font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary,#e6e6e6);cursor:pointer;text-align:left}
.dsm-loomy-acc-pick:hover:not(:disabled){color:var(--dsw-alias-brand-primary,#5686fe)}
.dsm-loomy-acc-ttl{font-size:11px;color:var(--dsw-alias-label-tertiary,#888)}
.dsm-loomy-acc-right{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.dsm-loomy-credits-trigger{appearance:none;font:inherit;cursor:pointer;display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:999px;border:1px solid rgba(86,134,254,.38);background:rgba(86,134,254,.1);color:var(--dsw-alias-brand-primary,#7da4ff);font-size:12px;font-weight:600;font-variant-numeric:tabular-nums;line-height:18px}
.dsm-loomy-credits-trigger:hover{background:rgba(86,134,254,.18)}
.dsm-loomy-credits-popover{position:fixed;z-index:1200;box-sizing:border-box;width:min(312px,calc(100vw - 24px));padding:12px;border:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.28));border-radius:12px;background:var(--dsw-specific-menu,var(--dsw-alias-bg-layer-3,#232529));box-shadow:var(--dsw-elevation-prominent,0 10px 32px rgba(0,0,0,.32));backdrop-filter:var(--dsw-menu-backdrop-filter,none);font-size:12px;line-height:18px;color:var(--dsw-alias-label-primary,#e6e6e6)}
.dsm-loomy-pop-total{display:flex;align-items:baseline;justify-content:space-between;gap:8px;padding:6px 8px;margin-bottom:8px;border-radius:8px;background:rgba(86,134,254,.1)}
.dsm-loomy-pop-total-label{font-size:12px;font-weight:600;color:var(--dsw-alias-label-secondary,#c6c9d0)}
.dsm-loomy-pop-total-val{font-size:18px;font-weight:700;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-primary,#fff)}
.dsm-loomy-pop-sec{margin-top:8px}
.dsm-loomy-pop-sec-title{font-size:11px;font-weight:600;color:var(--dsw-alias-label-tertiary,#888);margin-bottom:4px}
.dsm-loomy-pop-rows{display:flex;flex-direction:column;gap:6px}
.dsm-loomy-pop-row{display:flex;flex-direction:column;gap:2px}
.dsm-loomy-pop-row-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px}
.dsm-loomy-pop-row-name{color:var(--dsw-alias-label-secondary,#c6c9d0)}
.dsm-loomy-pop-row-val{font-variant-numeric:tabular-nums;font-weight:600;color:var(--dsw-alias-label-primary,#e6e6e6)}
.dsm-loomy-pop-row-zero{opacity:.48}
.dsm-loomy-pop-bar{height:4px;border-radius:999px;background:rgba(127,127,127,.18);overflow:hidden}
.dsm-loomy-pop-bar-fill{height:100%;border-radius:999px;background:var(--dsw-alias-brand-primary,#5686fe)}
.dsm-loomy-pop-foot{margin-top:8px;padding-top:6px;border-top:1px solid var(--dsw-alias-border-l2,#36373b);display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11px;color:var(--dsw-alias-label-tertiary,#888)}
.dsm-loomy-pool-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:7px 10px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2,#36373b);background:var(--dsw-alias-bg-layer-2,#232529);font-size:12px}
.dsm-loomy-pool-left{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.dsm-loomy-icon-btn{padding:2px 6px;border-radius:5px;border:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.24));background:transparent;color:var(--dsw-alias-label-secondary,#a1a1aa);font-size:11px;line-height:16px;cursor:pointer}
.dsm-loomy-icon-btn:hover:not(:disabled){color:var(--dsw-alias-label-primary,#e6e6e6);background:rgba(127,127,127,.12)}
.dsm-loomy-icon-btn:disabled{opacity:.38;cursor:not-allowed}
.dsm-loomy-composer-total{font-size:11px;color:var(--dsw-alias-label-tertiary,#888);margin-bottom:6px;font-variant-numeric:tabular-nums}
.dsm-loomy-composer-sub{font-size:10px;color:var(--dsw-alias-label-tertiary,#888);line-height:14px}

.dsm-loomy-pop-batches{display:flex;flex-direction:column;gap:4px}
.dsm-loomy-pop-batch-row{display:flex;align-items:baseline;justify-content:space-between;gap:8px;font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary,#c6c9d0)}
.dsm-loomy-pop-batch-exp{font-variant-numeric:tabular-nums;color:var(--dsw-alias-state-warn-primary,#f59e0b);white-space:nowrap}
.dsm-loomy-pop-batch-urgent{color:var(--dsw-alias-state-error-primary,#ef4444)}
.dsm-loomy-exp-queue{margin-top:10px;padding-top:10px;border-top:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.16));display:flex;flex-direction:column;gap:6px}
.dsm-loomy-exp-queue-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px 10px}
.dsm-loomy-exp-queue-title{font-size:12px;font-weight:600;color:var(--dsw-alias-label-secondary,#c6c9d0)}
.dsm-loomy-exp-queue-hint{font-size:11px;color:var(--dsw-alias-label-tertiary,#8f95a3)}
.dsm-loomy-exp-queue-list{display:flex;flex-direction:column;gap:4px}
.dsm-loomy-exp-queue-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 10px;border-radius:7px;border:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.16));background:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.06));font-size:12px;line-height:18px}
.dsm-loomy-exp-queue-row-first{border-color:rgba(245,158,11,.36);background:rgba(245,158,11,.07)}
.dsm-loomy-exp-queue-left{display:flex;align-items:center;flex-wrap:wrap;gap:6px;min-width:0}
.dsm-loomy-exp-queue-right{display:flex;align-items:center;gap:8px;flex:none}
.dsm-loomy-exp-queue-time{font-variant-numeric:tabular-nums;font-weight:600}
.dsm-loomy-exp-queue-time-urgent{color:var(--dsw-alias-state-error-primary,#ef4444)}
.dsm-loomy-exp-queue-time-warn{color:var(--dsw-alias-state-warn-primary,#f59e0b)}
.dsm-loomy-exp-queue-amount{font-variant-numeric:tabular-nums;font-weight:700;color:var(--dsw-alias-label-primary,#e6e6e6)}


.dsm-loomy-toast-host{position:fixed;top:16px;right:20px;z-index:2147483000;display:flex;flex-direction:column;align-items:flex-end;gap:8px;pointer-events:none;max-width:min(420px,calc(100vw - 32px))}
.dsm-loomy-toast{pointer-events:auto;display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:10px;border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.26));background:var(--dsw-alias-bg-layer-2,#1f232b);color:var(--dsw-alias-label-primary,#f3f4f6);font-size:12px;line-height:18px;font-weight:500;box-shadow:0 12px 32px rgba(0,0,0,.32);animation:dsm-loomy-toast-in .16s ease-out}
.dsm-loomy-toast-ok{border-color:rgba(34,160,107,.45);background:linear-gradient(0deg,rgba(34,160,107,.14),rgba(34,160,107,.14)),var(--dsw-alias-bg-layer-2,#1f232b);color:var(--dsw-alias-state-success-primary,#22c55e)}
.dsm-loomy-toast-error{border-color:rgba(217,45,32,.48);background:linear-gradient(0deg,rgba(217,45,32,.14),rgba(217,45,32,.14)),var(--dsw-alias-bg-layer-2,#1f232b);color:var(--dsw-alias-state-error-primary,#f87171)}
.dsm-loomy-toast-icon{flex:none;font-weight:700;font-size:13px}
.dsm-loomy-toast-text{flex:1;min-width:0;word-break:break-word}
.dsm-loomy-toast-close{flex:none;width:20px;height:20px;display:inline-flex;align-items:center;justify-content:center;border:none;border-radius:5px;background:transparent;color:inherit;opacity:.7;cursor:pointer;font-size:14px;line-height:1;padding:0}
.dsm-loomy-toast-close:hover{opacity:1;background:rgba(127,127,127,.16)}
@keyframes dsm-loomy-toast-in{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:translateY(0)}}
`;

//#endregion
//#region src/client/icon.ts
const LOOMY_PLUGIN_ICON = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAABgCAYAAADimHc4AAA6PklEQVR42t29ebilV13n+/mttd733dOZ65yap4xFiowkzJAEBQRMCGJKWhBbUO+jt5FuEGmf5z63Uj3YHYF0K7e7VaS7wQ5qRSUGCEKQSkCZAiQkZKpUkkrNc51hD++w1vrdP959KhUETA3gvb2f51SqTvbZ++z1W+s3fr/fJfwTPjbrZsPd1xiuuTtukS3x5P/3/uOfXVfMdy9Im42LQvAXqI/n2iyZ0aiTMYQxorZQHACCx0jfWDsnRo6FojokzjxhrdteDvKHs9HO9psnXrfzub73j/MhP/Z3VORGtpqLeEhP/uC/vu8v1nZc9pIQwiuJ8SpjzTpVltgsQUTQEIkhonH4pQr6zKcQEcQYxBiMNYg1qCqhqBDhSAxxJ8bca639UtcXX/2vK3726ZON8TAb5TY2ReTEq/5vZgBV2cptZpNsCovf+le7tp7n0vQNGrle0RemrWZHrBDKilBURB9UQQVRRQURRFUQkR/wHqoiiiqLPyMgxlmxWYJNEzQoZX/QFeQbYrjDl+Vn/tOaTTsWX2KrbrWbuDEiov97GECRrWw9sfA3bt2crn7ZZa83Rn4R1VcnnVZbvacaFEQfI4aIihF+yEKfuvFVEUU0EjHGGZM0M8Q5qm6/h8hdMerHdv/9/XfetmlL+YwhfvQn4kdqgBt1q71tuPDvvf/j7WTl5FuDxl8zzl4mxlB1B8QYvSACGOTHdCIVBaKiaoxxSaeJxkj04X4r5r9Ve4/d+qHL3t773s/w/xsDbN682XDTTWwRiTdu3Zquu7bxDg36nrSVne+LiqpfRERUfpyL/kOMoRBRlaSVGZcllP3icbFyy85t+X+/bdOmcrNq/Xm2nP1gLT/KXf/+/XdcFwxbkmZ6uR+U+LwMiIgIhv8PPlSJqKprpNY1U6pBeZ+NbL55+fWf+lGdBjmbQfbG224zt23aFN6/d+uamDT/g7Hm5zUqVT8/s4XXE38MU54f8Bw9yV2LnPanWzRE0mpYMUIM8ROmGvz2zSs37bpx61Z7241nL0jL2cnn1WwRiQDvO/yptxL1FtdIZ/K5bqzXQk594aMSVcEAtk4tEUGjoj4gUTHG1KmpFSSx9XOQ2p+HgPqIiSBGaoOceuyOAI2xjvF5eQgj7/nA9HW3fu9n/ic1wOKxfO/+j7etGfvPNkt/uRoUhNIHMWJPdadrrBfUNhJSl+BKRWdzYrdAfESaCTLVpmhAMchptBqkOYSDC/jZPoSIa2fYiTZMNKgSKKuSmHsEEHPqe0GjBps6mzQzQlH+cYhz//JDy9/eOxsu6YwMsHnbNrfl2mv9+/bcfqEk8gnXalyRH+8GVTViTm3LaYhoYmi0mmSDSP7IQQ5/43EOf/dp5vcdxuc5RMWmliUrl7Hup1/I2NXP4/AXvsvOO7/F/L7D5P0+MXhc4miPjTK1fjnLX3ABoy9Yj66foHCRqjtAVOpTcWpGUBGJjYmO9f3821rpz39g1Q2PLa7Bj90Am3Wb2yLX+vfs/ctXuzT9X2LNTNkdeBFxp+pqgijN0TbpsZKDn3uQxz/1VfY+8gSD/gB1gstS0iwhS1JEFPWeidFxmlMT7HpsF6UvCRIZum7QCLH2Xs0kY3LJBMsuPpdVP3UlnZedR55EfK/AiDnlFVBVn3aaTkM85MvybbesfPNdi2vxYzPA1ds2u3uu3eLfs/f2t7rMfTT6kIWiOiWXI0AIAdvKaGvCwTvu41sf/Qx7Hn0CEkuj08Q5N4ylgrWOLEtpNBpYA0EDhw4cJuKGuaQupvegYI3BOYNNLM5Y8BGHY/XlG9jwz3+S5KrV9PsDTFA49dMQbJZY42zhC//OW1becOvimvzIDbB45H7zwO2/YpPkj/ygIMYYTzXQhhBojnfgkSN87T9u5btf/Bq2mdBst2pfjWKdkDhXfyUpxjq8j1hrCbFiz57dZNkoLknoFzmqHlGwYrHWYKzgrJAklizLSLOMkHuaaZvnXf8ylv3iy+g3QAcVYs0pB2hjjHHNjFBVv/rBZTd85HTckZyO2/nNA7f/ikvTPyr7edSonFJ6qfXuHRkb4/hf38/nNn+UublZOhNjBO+JvsQlljTLSNIEayyJc2RpinWWNE3pdfscPnKEI8cO45IOYgxR666BAYwxGCO4ofGMYWhES6vVIk0zirmC5Redx/N++wbKFU1irzwNIxDFCGmrYXxZ1kY4RXf0nA2wVbfaTbIpvGfvX741aTT+VzUoooYopxRsFQKR0c4Iu/7bF/nCf/oEyUgTaxN63TmUSJYmOJcMU/pAmiQ0m02sdZRVRQyBZjNjfm6e/QcP4jEkLsFah7MGa+yJ1VEiibOMdDqkaYIRGbqmhEa7RW9uwOTSZVz5795CvrZ9ekaIqmKNJs3MVHn+tltWvvnWxbU6awY4sfh7PvkTrpHcGYrKxRBOOb8PGhltd3j8g3fypY/cTmfJJGVZ0O/OIwKJSxCBED3GQJompGlGq9mm3W4TQmB+foFev0teDJidncVHGBmZILEJoFhjMCKYYe0QgydqYHpqgpFOBw2REAKD0pM1GuTdgmWrVnLF7/w8+aomDPypxwTVaKzFZon3efX6W1a96W+fqxHMcxmabJJN4X2HPnV+0kg+oT6k0Z/G4odIZ6TDU3+wjS9/9FOMLp1mMBjQW5hHAJckhBgoqhzVWBdZse7zN1sZzprFchfViPeeECLGOowYrDWkLsFag1hAIqqBJE1ptVrMzc/TG/Roj7Zothq0mgndhQVcw7Jn124e/J3bac0GYmKeXVE/l10sYqIPqA9p0kg+8b5Dnzp/k2wKm3WzOTMDqArcxHv3f64dQ9iKkRlfVkHMqS2+hkhzrMXxOx/i7//oU7SXTNDr9sgHfYwRbJLgfYUPftibU0IIGGvwVcXBAwfpLsyDRpLE1i4qgqoiAj4GBmXOwOcodYUsRkicxRrFWWFifIzuQp/Dh4/VtUaW0m6mDPpdmp2UXY/u4On/uo2WJMTTyA3FiPFlFTAyE0PY+t79n2vDTcM1PE0DXH333XaLSBQd/F7WaV5WLvS9yKlVtxoVaSWw/Tj3/t6ncc2MYlCQDwaIgE1SyqrEhzBsvUcUxVpDPsjJ85xly2ZwqeXwkcMcPnqI+e4CcfjaVZGzMH+UQW+WQX+OuYXjVFVOM0tw1tBuN2m1GlhjWLlsKUVRsXvXHrI0JU0TEifkvT5pO+GhL9xL946HyFoNYjj1LoOI2HKh77NO8zLRwe9tEYlX3323PS0DbNWt9p5rr/Xv3f+ptyTtxjsHswtejHGn+kupgWZpePDDn2NhoV64vMjBgEtSyrIgBj8MRgoI1ljyvCTGwOTUOEeOHGLPU08SunMkVYH1A6Iv6zGkRqZajmXtlOmmY9RG+t058jxndLSDqDIxNkan00GMsG7NSmKEXbv20MgykiQlhpIqL9Ak8PAn7ibZMY803Sm7ovokGDeYXfBJu/HO9+7/1FvuufZav1W32lMywObNm80mbozvO3z7CmPi71f9XInYU/1lYog0Ok0O3/Egu+7bgUkseX+AxoCzrt75PkfEYDDU00YoCo9qoNlImD12DOl3aVvQ6CEGmsbSNEoInkZiyYxhIS84tjBgUJZkRjh06DCDvGBqapKyrBgbG0GMoaoq1q1bhQ/K3n37ydIMROj3e4gIBw8d4Kn/+SVa6jjtTlvEVv1cjYm//77Dt6/YxI1x8+bvHw++7zc33rRRENFYcYtrZNOh9PFUezsoSGaRvV12/NXX8SYw6OeE4EkSh6pS5j0WOxch1i6o8oEQKhLnyPMcqpKjx+eZPT6HFgUtYxjLHNOdFutmJlk1OUHmEho2oWEMVRWZ6+U0LOzatYuy8jSaGf3+gE67RVGVhBhYuWoFg8Jz+MgRECGEQK/bJWllbP+7+ym+vhvbStEYTyceSCh9dI1sOlbcgohuvGmjPKc0dLHD91uH7nidOHtn1c0Dcpq7f7TF4T/+Ol/76J14B71uj6gBa4S5uaNYMYgYRD0qw3ZCVNLEYi00UZa1m5y3YgkXn38Oq1etYGbpDJ2xMaTRAoSF48fYt2cvjz/+FHt37eHo/AL7Zhc40h8wX3laoxNccN56ysoj1uCcY5DnZFmD2dk5Dh48irMR51JCUEZHJxAVzrvi+Wz4Dz9LL5aY0x4sEJJOw6oPr//dmes/+/26p+57B+gX3fSQ/p7eme3aX95sxaCqcsqz8cXdv7/HU5+/j2CgKirQSJZmzM0frVNNlxF9gUqs+/xRsUYwVpDgecl5K3n1iy9lzfnnsmTpSjqjYyRZXREblyEI+cw0MzMzTE1N8Uirxa4ndjKaNjg0v8Du7gL7F2bZs3c/ExNjDLoFSZKAGPJiDmOg02mxML9AjBXWGvr9LmMTk+z5zg7WfmMX7hVriL3ylGuDYX0gGpTg482/p3d+8dhNX69Q5ORB/7Nc0Fa2mi1btsTdB8u3Z53mxVU/P+WUs858IkmWMvt3T3Jk70HEWkKMJElKXgzI8x5J2oAYiARCDGiMdVZkBPWedRMjvOm1r+CiKy5nZtlqWq0WRgRVJcY6TY0KSdpgdGyKtWvXsuH5G5heu4qRsRGWjY2zenSU0dRy+MgR5ucXiCHQXVigyAcUg4J+f4AQaTXbhFBvghAqyrKiip79X/guSRDiaQ6/xIip+nnIOs2Ldx8s375ly5a4la3m+58ARTZxY3yvfq6t+wfvrwaFni4sRK3g+oFDX9kOiUV9xDlHjJ75uSN160CEKhQYUaJGwNa9HGOwoeQNL7uCDRsvgqRJ5mpwljUWax1iHWItOmwtGNdgxE6yXsGHSIyRY+YQSuTooM/88QWOHTvG2NgoMSpV2cNYR4gQY8SIodFoUhYFIkI+GJCNT3D4oV2s3j2LWdWBMpzWVA0RqQaFauT979XPfWITr+mffApOWGPz3ZstImoO5m/NOs1zfV7G05rhRsVkjuqp4xx5ch+S1O3iJElYmD8GRBrNNt7nKIEYQ70PBIyFypdsWLWUa176ArApibEYWxdfxlowtka/IRipoUPWOdJ2k87UFOeddy4XPe9CJiZHGB9tsmJkhE5SB/Rev1cHfx8YFDnBV4TgqaoCawWXpIQYqcqKEJW826f7wF5sktRzhtM5BYLxeRmzTvNcczB/KyK6+e7N9tkuSJGbrrkpvEvvzDTou3xeqlg5bciNc47eQ/soen2MMXX3sejT78/S6YzWridUQz9phj3/gDEGFyNvePmVTExMgNadzcUdj7Ug9dx30V2JqX/eWkfWbjO6ZJrzLriQNWvPod1us3RijJlOC2eEsqioqhIjQvCeoKEO/KKU5YA0TYbz40hZFBgn9B47iImc3u5fNIIVfF6qBn3Xu/TO7KZrbgpoHdnNou8XEU0PFK+xzfT5ZV4oeuqZz6LJrVcWHjsAVjBiMKLMHT9Eo9HEuZQi79WzWV2c0XqcNagPPH/dcl56xUZCAGctYu0Q82mHSAetAQkyLNsERCzGGJIkodEeZXLZMs7f+Hwmp5cy0mmxdnKCTurqNLeq0BgQEULwMPTvUZWqKmi2WiBQVRVYwR+aQ7qnF4RP2pW2zAu1zfT56YHiNSKii7HAADzEQ1rnpPIOYwThNKOOghqBhYr84Cxq6l06N38Y73M6nXHyvItqRFRBTP25VEmtJTPKda+4ilarQUDRRbCtqV1N/ZvJs5AnoMiwZBIxWGdptNssW7OSczdcQKvdYeXkOKvHOqABjVr3nETqSjeGoREN3gdi8LRbbaL3BJRyrk883gd36k26Z+f7osO1fcfJa24262azRbbE9+//7DpRfXXZG3D6wCnFOEOcHVDM97HGUBZ9jh8/RGdkEh88viywpkYuC0KMFZlzhMpzyTlreNEVGxn4WHeFYt3veaZiGbocrbeI1M1RYhy6kuECWWNotNqcc+H5rF6/jlaryXlLJmgPXU+d8kZEBB/CMAlQjIEyzzEIWSMlLwvKXo4/2qshL2eABBLBlL0Bovrq9+//7LotsiVu1s3GwDWmzlyq65NOqx1DDKc9rFfACLpQEooCrHDk6D5smpKkTcq8h7WWGm5jEIk4MxyixMCmn7qasfFxOu0RWs0mrUZK1sjAmCHuKp6oTHWY7moM9Qw+RkL0xFC3MdqtjGXLl3LVS65i/XnrWTUzyUXLZyjzskZgaDyBF4on/VuM0O3NkyYpGgP5ICfM52cDJywxxJB0Wm211fX1t64xjpvujigS9ocbjA9nDNUUEXx3QGITjh8/wmAwYHR8mkFvAYgIEFWwpl7ARprS7XX5uZ94KetXzHDvfQ8zt9BjkJcYa1m9ahVXXHYxjVYTIxEVqM1nUKNoNIgoEuqaQsQQqpyvfPPbHDpyHFXl4PwCu2cXmGg3WDvZYd/CgMRkNczF2hocEBUlYF0DiHS7s0wuWYoxQhxUZwmGKEQfCD7cgPJhbrq77ny/f+8dayrCwwJtDVFP2wpBMaMZ9iv7+Orv3MYTe7bTbIxQVSW97jEAvA9YY0A9qbUEH5joNLjqgnU8uXsfc90BPoIVQ2ItROU33vFz/NRrXlX/bOIw1mKp44M6U7evMWhUWo2MT995J3/4sU/QaDYR6wheOTo3x+7Dx3AY1FqSNEGNJVqLGFAfSV1CtAmJS4nqSRstzl22juf/+uvwP7GWODsAa84ICCzWiEIvwV5088rrd7m6ZRxfmrWa7cFsN5rTqHwXfUJ0Qmsu8NTffIf9h/cwNjZJqAIL/VmMyHDxLSIBi+CMkFclew92KbtdNqxfzUXnrKfdapIlKYmzlEXJ+GiHIh/U9YsI1LhqLCB+MRiHOpPxJVPj47zumpczMjoCKviq4vCxYzzw6A4e2LGTQ7MLjIy0aTZbVCGCsRjnKH1VbwoNpEkTI8KB2cMsueu7rL5wKd1Ji/h4+impIMGH2BzvtEM/fylQGyDAK50RRIan+7QArZEsa9L/5APs+Mq3mFyyhKr0HDy+G2Msla8w1mI0YpC67zIY4ET5yRdfyk+86ArWr15Dq9UiSzNc4jBG6p9xln5/QJamBAEVHVbOtoawiKACaCQf9LnskudzxeWXElFiUGLw5L0+h/bv55FHH+Xvvnk/n/vWwwwGfZrNFj5EXJLgk5SqLMmaBiXSyDq4LOXJbz/M6B3TNH/lKsqqOJOSABGiGDEBXgn8mdusanr7br8ylBXDKuf0DoAIJirloTkmppaQVznHjx7EuQQfI844VGvQbNBIQ4SZ6TE2verlXHL++WStBriEGJWyqvAxgtQZTeLqSthLDdB1Ihi3GAsiakx9KmKEGChCRYiB6CNBa2KMhsD45CSXXHIJM0umOW/1Sv7i7q8y1x9gbYqvDC5JUeeoqoBzHhFIkwbtZoIxw4zszGOxCWWFRL1ys6px3eOfWS3CuaH01Pvo9N7BKJRGGd24kua9j3J0bo40sQRfos6BeKq8pCxLNi6b4MJVy7j84otYv3IVxjokgvEBbI1u1uARI0QRfKinUyK16zFSf19OIIHq4K4x1LyXGMEH8B6rkRADxIhF6HQ6LF+1kqTRoN1u8/X7HuTY/ByPH17Ao5C1SF2TEDxl2SdtNGg224xcsIyeHaa+Z3ICUAmlB+Hc7vHPrHZhYXChy5KJUPrT6Ds/OwO1IoTSMygHZElChZC6BIOn8AVBPZetnuHaiy9k+erVTI1PITbBIcRuD/UlwZoalu5SXLOBs46QOIKGuhASxRpbQ0+Qegg/dEWqNQAA79GywOc9fK+HDNsjYi2C0EozVq5YTqszwsTICE9tf5zE7OTpY/PkWhIkIWt0atcWK4IvKeb7z+4jn0GaGCqvNnUTYWFwoUuybKNJrYTCxzPNQRWQxNBwKb3SYGxCohDyPnm/x8qJMV512cVMLJmh1Z4gSRs1jLDK6c0d48jx45S+YqzTZMnYKFo26dsGWbuJqtaDEStYl2CNIcb6V9Zh4V7XCZ5YFVTzx7F5F7xnvggMfKSZZiwZ65A4R+Ec6dJpGlmKMxbJmszf910OzS/QyjKCiaRZmySpY5KZbuM1njValE0TI5iNTonniTjkDBkfIoIvK7LLV7Lki0sZPJkjHWX+6BG6vQE9H5menGLFmvOQJCFzKU4NZtDnnu98hy/d/yCFClmrTShy1k2Pc80lG1i7dAnFXIEyjlBPtEIaiItc4ZNYM6IQQ0Xsd8l8wX1P7OJvvvYAu44cp9MZQYs+7TThVS++kldd/TJMYkmnp0gvv5S00eTh/Qd5cP9hpm2PlSNtRsabqEtoT48h502jVTgrxE0RURFBiefZF7/7xncba8+NPujpZkDPwJ0jMt4i7jjMgfseZX5+jgP799OemMZrZOO6dVx+6WVEVVpJilQ5/+PTn2Hb/Q/xoldey8YrX8Qjj23nwJ697D14iDvvfYAsTdmwYoYqKiZLcNaSpCkuqUFY1lmsM/XChEAs+riq5NNf/iY3f+yT7Nq9j2ro2t7wsz/H6MwKbrvjDnbufJqrLr2YRqtF2moyPjXB/n0HuH/HTlxzhIXDh0mqnBiVZGKS8Vc9j+DOPAYsBgJjrQlFddzYxM3EEFBVczZOVyDiW44OwnjwTKcJo60WGgMTk5M0RkexztFILX91zz18e8dTvONXfp2f/Jm38PW/vZNjjz9OrjDv4ZIXvoj7Dy7w0M69ZCi+KImx7tuIDEG4QzyoHXZXsyRh+9P7+cSn/xbKgrmgzBnHO9/zPh7ftZtXXvdm/u3v/yEPP72X//LRj+OM4Kxjatkyzjn3XBJnmRppc/HqFfzEFZfwyksuYWrpFKXVs7P49ajSxBCwiZtxik4Szw5ZTAWSILxofDn5lZfT685S9hb4+sHjPL43kDUaOJeQNZrsO3KAr373Yd74huu4/BWv5gt3/iVHH9tO3so4UERiWfHSn3wtWfcIX797G1c+/3n0yoqogjEWZ4cVsXMYZxEFHRrkoaf2IL0FZsWwu5+T0KNnM3Y8/CCf3PpnbP7dD/LL//K3+M+bf5vHd+zkeZdejDeOmWXLSLOUC5dN829+YRNLli8labeZswkftwU76ZFizjgQCydS2kkTQxzTRRDmmbyoKjF1rH+8z8h3d9K0BUs6lvNWTbF2epw4BMUKQpo4du3bw0SnxcbLXkQZA4PDe2i3hEN5RL3HGOHf/Zt/w1985A9oTy3BmwQNYTiksVhrazeU1JMyM+QDRCy+GJDZioO5RyxEX/DLv/hL7P7Ot+kf3c/83ByXv+ilXLh2FY9vfxTbbKBazx+sMWw8Zw2TK6Y5tu9pDj3xCJ1jh7h+LiMRNySBnIUgECMxxDFH1JbK2XA90FLL2HeeIMweoKlzaCxJyVjdcaRJSlEUWBHyQc5F69ewZOx1mCxDY8WSqQ5Xrnc8/UTC03OBJHVMt1NWj1asXL+WJM0oywIzHNDYJCHJmrg0wQz7+uos6lPGJsbYsCJje6Xsyw1iYGosYcN4zvKp8fq5KL/8jrczvXI5/bwkNY6yLBHgnCUj5E8/ysIT26Gs0PXnsSJJWDva5HHTp3FiAnFGbgiUlgPcmRpVFiGI/UB6+Bi9/lGC76KNBmVeMpE2mGw3GZQVMmQELVuznmVLl/PIgYP0x8dYcf5lpHvu5pemK+56OMEZYcOYJ2RTXPWyVxIPPU2j0ybNEuzQ9SSNBmmjRaxytMhrFo0qazdcyq6Hv8S/WFXw9ztzjg0qzh81dLImV1zzGmLRh95xNlxyCW50lH63izOOvChoOsf6JRMkY5OMnb+RwdNP0t+3i8mV57C86vBoA87GIRi+hnNnKa9FrZBUiul3qQbzaJYhJiFUntQE1o20WBjk9YzYpcSojE+Nc1H0HN77JDNT03Sf9yYGD/8Nb7wiR0Mgl1Eue+Ovc87UKPPdBtnoBC5NINYTNaOKaMAJBGOIWEzquPC8tfR/6q0cfvBOXjc+R1F6elXGipe9hQ0XnEexZwejVRc3OUkoCqwqiUC322dtM2FGSop+n9bkFBaY2/0kIe/T1iHfOJ49irsDPEJyxlZViAaQMPy7w4RAyHNyDVw8s4SDzuJjXVDJsOu9fMVSpid6DIoByy7awKGZGfq9oyRJwrrzn8fSmaXMHz/C2IpViCoh1q8ZB31MmkCo6jEodXBGMkZHHS97yUs4tHY9e596DC/C5MoLWLF0BnvoSRqpxY2N1B95CAz2ITLZavKL116FlD0GRyJJe4R0bJystwTQs1eInXAbeIeRvsCYqp7Ri4kqRWqJ7RYuzcAK0UeqPKfnK1YtnWHDuRdQhVDPdStPGAwImpC1R2iPGjRUrFw6gUs2IkMuWdnr0mx3CDESq4qy26fs55hGiqQJaBOsQFJPzmoOsMVJYM2aFaxfuRyGQk9VKDAjnbrpp4r6qn4+Qj8vuOrS55GeO03vwB5crOedtjNCc2KCJGswK35xMno24jAq9J2xZg5lTIM/fSAWYCP0G4Zy6SSNZotcAnm0VEVFCBVWhLF2B4MSFPygxBtP0KxejCRBjCVWShWKoUSBw2UpEYgC6g39uR7MHqVIILOWdJh6KgJZhhiHaE0S9iESNCAx1gvtmvVMOWpdtMVQz9nFIMbhrGCdoTM2QdXtkrTaSKNJY2SCqtVhfxJxehZCgKqKsSLCnBPkGIY1Z1pjiEJpIsfPW8rKB6cpyzlEhNgYIR7ajz+yj9g/HysGb4QqL/BiCSpoFGKm2CSpkQ9QA7CoIeihxnsxGBT0jh9Djh3hQG+WwfQUrZE2WbtDtmSmpitZhiDfWMPeE4exKRICYmw9S65K8KHWkxg+T53BBk+StSjn57GtDmZkjOgszfY4j40m7E8CSajrnTPumRkB5ZgLlT+UNDNEfI0PPN2HEWzp2X3BJMvPPwe7/UmM8SRTyygVpOhRzc/WQxZjKKtAqZFMBC8yhIbIEC3mUFFEHcGA10jpA735efq9AVIM6O3ci0s3onmXau4YdmY5ToQQqnruWgWMKtY43BD+IrGGpVCWaFXWc4Ko1FJogkUJ3mM6oyQjY6g1ECLBpXx5oiYZJnLmHVERicZaWw2KQ84kdodY8xrO8AjUbkhYSCKPvWoDlww8Zv9BPCmm2cSmKbYzihb9mpyhQlVVVBaG0zgW8TDGAGIJEaoYKHyF9zXmMxsbJZkcZ+SCixibHmd82TRJliLNun0cKgihYtBdIOSDIce4WTMwVTExQIjDrwBiiVZQX2EbDjuypDZg8DUfQeGuccfDzUjm5bT4Y98XPW4NJrE7nGB2DDE1cqadPhVwRWD/yibVyhE27D/G6hWTHO0PasScNfhBj7Q5SukMVRkoynrqJc6Ad9jEnoCcDIo+RVFSlNWwUk2ZnJ6m2UjpdNo0202ss4hJkLKsZW2GU7RWq8nRuVlmDx9iZHySTmeURASjEWLd16khXUpE8N5TeUP0SgwRJ5bYXeD27U/w9zdcTBLP3PU8C7auimB2uKooHnIkerakwxRoGMOD/Tn+x5/+Bb98w2u4/Nx1OAPBV2QMsMk4ZZoQgyX3HgkOfAXeoprU/XkLVX+Bo7v3kqRNnDhm+wOcCH2BBSOkxmLwdVc0TUnGxsjGxmiOj/HUY4/TPXaUdKRTw2CcQ7MGThUzXEk1pkbg2YQk5sR+DlVFGZVHdu3jD2+9nR2T47zsbVdR9PvDo3l28CmhrNQX1UPOjjQfI6+O28RNxur0M6GTU1IfAhNLp9h15Ag33XobF69Zw4XLl9BIDHO9Hr/wMzcy2mrRLwd4DVRViSSg0dICcAaTJUzPzHDbR27l27uP8Jaf+znWbbiIydWrSJopdoiKSJKEJGsgRvBVZH5+gS/c/UVuvfmDvO+3/wVLV64kX5inChWJpkM/G1kcaIaahMJ/+fhWjhw9jE1SZgcFD+0/xMH9s1z6ljcgTuph3Fna/jZxQtRjdqT5mOtMvGF3b9/tT9jMTYYqnP5Q+CTwkapimgmjnREKKr67aw/3PvLoiedMLl3Fr73pp+kvHEdIqWIFlYcQSUIkBWzicM1RfvrNb2Tb//UBbvngf+IlG89n3YYLmV69hsnlK2i2mqRWiGXBvu072PHYYzz1xJM8uXMfv/rOf8YrfuZ69u/bh3UWNYLXgGLRoaJKjEqr0+KbDz7K7/zZp/BAq5GwaukyGu0GY6Nt0tEmKmdPWVARtamTkFdPdCbesNttEYnv3X/7N22aXEUvj2eCjDiZG+waKcZZ1Je0my2c1qjkoorcdtc2rn/lixkZadNb6KHGUWqA0lNUJa6scFVKoZHlGy7g377/N7jz47cy/+TjbH/ycR4KkCbQyRyTnSZjrQbNRpOVLqPhAtf/wg1c965foV8UZI0Uo22Cr6hCJAqICkokBMWHyB/+6V8gAqunxmtOssuYG/QJMZK1G2dZ2lCjTRPjS//NLSLRUeeeX9Kov6aKOUtSqSfSTZHFQKcQlcQKx+bnueV/3cbNv/bPKauSKq/B8lXl6zQzTRADjWaTflUxc9E5/B+//a84eO+3OLRrNz5rkKQJo5PjTC5fyviyZWTtNv0ndtAeHWPyhVcwiHWhJUi9p9SgMeKH+NKy8oyPjfKnf/0ZPvfVe5kYbeKyFGMteVVReY9ddFR69rRbVTEaFQtfOkFRkmi+UnQHPevsmUETT4oD6sMzcG4V4pDREmMkSQx/e++3+cBYh3ff+AZ6GvBlzZIv8xydY8hcCdg0o0ToGWHZi17A+ZddgnUJ0shwnTam2Uasg1AyOjmOtposiCC+IvhAjHVWE4MSY8T7QOVL2lnCp7f9Hf/+I39Co+EwiQNjCBoJseahWRFiUZ29A6CoddYU3UEvwX4FwG3evNlsWXH97vfu/+Q3kkZ2bdkdnFlBNsTph35J8NUJG8ji4Hy4Dawz/PkXvsR8t8e7fvYNtNsNer0BGgK+16/x+VUk7ShGDN5Ynp6fJS1ymkArdbT6DZIsq6vmRgajY/WwRiCUJSFEfOXxVUWoPKX3NZq6LPjEXfdw8yduJ4aKkUZWNwhV0SGJNEYlECmOL5zN7mdMmpmt8uIbNy+/fvfmzZuN46ZrDLLF20P2duPstcqZHQBVRayhmO1S5AVkdlHe/ASM0KCEoezkZ7/2LXbtP8A73/BqrrhgPSFY+mXJIC+oVMl8IGk0scaRtTqUzlJFpW8NDWNJMKRZVg/Xk6TubPoaCecrT1kU5HmOrypsVPbu2c+ffPYL/PmX70UEOg2L14gbkj1CDMMYUbvNwdF5qMIZUZROpm8ZZ7HO3l5Dmq6xDu6utT1DckfV7f+OsaatUc+oLjZi6B88TlVVJI3kmbc3pm6Uac1OiVFxTnhs117e/0cf4+UXb+RnX/FCnrduFYil7z3dhXmSfECWZbgkodUZJUkdNk1x1pG6ZwSbRCFUFapKVZbkg5xYVWjwHNx/iC/83Te5/StfY+/sLEliiEEJXrEJSFQ0KNF7TJIMMUfK4Mgs2qsglTPtwqmxxlbdfs9I4476W3dHt8jU2CKv2/mb+2+/K201bsjn+1Hk9NyQDv3X/NOHCDGQGgOEeogni1SjZ2JFjEqSWAKRbfd9ly8/+AivuHgD173kSi5av5osdeRVSa/Ksamj0eqQpKMkLiWx9XBegOCVKnrUe3yowFfEouCpPfu562v3cedXv8XOQ0dJU8iylN6gGgr9DTutWp/eKkSypBZeDKL0j87hj3WR1SNQnP5JUCVm7aatBsVdNy9/3c5FZpID2MjG4QHU/x6j3qBnkvkaMEXk6I69RBnSkHSR+LH45zPHS7UWc1IFa2sI+7b7HuKe+x7m+ees4drLLuKq553DxGibWERyP4eWHj8oSLOExFqMqVk3tcsZUPQHPLnnAF/41nf4wrce5ODxOQAaSZ1hBx/rFdG6JWSHQddrxAdPEhIEQ4ieYq5LvvsYzfUThDyctidSVGJUFP3vJ6+5A9jEpqiq8ht89vOyr/xu2sg2+rIMp8yUVJDE4o8scPTJvdjUDRsocciKVKKhPur6zDGIQ/ElPZHCGlQjDzz5NA88+TRrZqb4jeuvZdn0FK1mE58XFPNztTKiDIussmTQHxDKPp//9iN87ItfpwphyBmrK9nSR4ypRw2LyYFXcCHUtKkQ8TFQBo9zlrKIFGXOwvZ9dK69gHC6nlkIaZaZMCi/W67IPq+qItSyx4t3sOhN225yH752S/G+A3/9YddI/7AaFKeuLquKTVL6O/Ywd+hYjWAYygsMQ+8z5Lshy3Hx6D8rVRjywJyp2S/RBxZmuxiFTiMhSQwy7G4yBOQGXxOuG4mhmVmqEEicHTLnnzGuKoSTjB1VqHxdkLlYU52M9xiT1CdEAsceepqVlZ42dlyD4hqpVDH/8Ifl9cXkts2Oa/HPkirYcs2WgKpEPn9rsX/wW66RnuOL6pTY8qpKYi37v/0Eg36/xuuYGqIuQ18bQqSKzyzGD2c81czHi5dP005S8BGfe6JXxOTDvWNInSNLHZ1ORpYmvHrJDJ+//3Ee23Ogrj2eVYdCObw0YPHYVgp55XHOgTcYF0isw1I3645v30042kNGXX1k5NR8v2ukpugOnmB581ZUZQsS/qFYh6Bbuc18SF7bE8PNSTM79RLQCmYQ2P/t7XgChlpMr36Z+kOH+MOhTXLSfwXlhSumuXTVMkIAExUNvgbJlopToZ0ljI22WDI1zvSSKcYnppiZmWbLL72Ji1YvQ4YwRr7HCN/7qHxdgOEjWtXAX2cTgkTmDxxmsP0gdjE6n6JbSJqZiOHmD8lre1u5zfxAtZRNbIqbN282q5emHy+6gweTVsNqfI7vqIpJLdWe4+x79CnECca4oX5nqJXgYt1/+cfhMouQDeHSmQlGnK0H6KHO7/GBxBpGWk1Gx0YYG59gfGoJY5OTjEyMkTSbvOSi87h87XLajZTxdpNGmmB+iEv1qlQx1Kc0hlog0DliVHq9BQ7f+zjOupNi13PqicWk1bBFd/Dg6qXpx2slsk3xBytmCfrwTRvl3fL6wjrzfrHynGHrGhWXpsw9spvjhw9jBIytFVIWkQSL2c4P2/0nLpMRoVTls0/sYf74Uca0JIkBG4VG4mg1GjTbHVpj47QnJ2mPj9Nqj7JkYpKl4x3++JN38cXvbGe8M0Kz0WDJaIel46OMd+qC7fudusJ7gsa6dxVr6czKR6KJHPnOE0i/4lQ0NEREpR70v//d8vri4Zs2/gOOxz/w77fJprBVt9rfnbn+sz6v/jwba1uNGp4bQ8Zw5OGnKYqcqDUrRWMYcoOVEOI/KGYWk9Na+cScGEeICIkz7On2+eNvP849jz7F3Nxx2laZGW2xdGqUpUunWL58GSuWLmN6coLEwncfe5zf+v0/4X/e9bWhUF9NdzVDXdHxVouZ8RFmJsfptJpDZo2ecEM+hhrnGiNmMXvSQH//UcLRfj25ew6eWaOGbKxtfV79+e/OXP/ZrT/groHvi4x76KaHFFUxR/76PT4vXmVTtySUXn+obpyAVJG5pw8SokfVYa3FV3UjJYa6Mba43YyYOt1ctIguwr+Hg3lRMErDGrox8MnHdrFt5wHWTo9ywcolrF0+zdSSKVyjReEDew4d46EdT7Nz3xGiwkinQxkDbiiJEYcK66LgMLhEaDZS2q0Gx+YWqCqPas1jDoliY/17W+fIywH5fJfy8Dx22VK0/OFwco2qNnXG58Vhk/AeVOWhm27SH4SM+wePLVu2xK03bbSbpjfte+/+T/1G2kr+NPiu/0HPX0RFSBkojs0RoiexrZrBPjzS3oeh/1SsTUiSZq2CyKLs/LAHtdi8k7o7aqiH9qZhyYk8emiW7YdmSR94CmeHZO2hy2pkKc1WA0TwMZCIrQcw8gwUrTZEXZtEoO0cziUcPHoM7z2+CsQ0glMgkNiEXrVAkfcpj3dpmeX/eG/OEJJWw5X96jc+tPS6fVt1q920ZUt4zgYA2CSbwtXbtrkPLb/2z35z3+0/2Rwfeefg2Pz31w5d1IgoPVW/IKKMTYwTyqL+0LHOxVGtdX2ao/UHCPVgpK7ghnXyieMdsWJrlAQ1dCQxUjNkhumtsQbj6mLMmvoyhsVWrhtyBk7GAS7qDAmGaGoySVUpzUbG9BQcOHgYH+uKWtOMqvSMTIyjLtZE8fIklZUfYAKN0TcnR125MPjoh1bc8GdXb9vmNv0QNfUfmuPfc801YbOqUWm+u+gO7k9HWk71B8cDHSqXILBs1TKsqVNPH4e7XyBtjGJteuI+F2td/WXMCdl56wSXWBJbIylMYrGJraWIrT3xvHrgU/MCrLE4m5A6Vxtm6OKMre8SsNYN5exTkqSWtXfW4YZE8JHOCJ1OrR3nYxhCIUsmVixh+pxVlEWB/iMBWFVDOtJyRXdwv0rz3ZtVzT3XXBNOXztaROEmPrT8tT1j7SaiHnJp8g9T0yFH1GQO16gr1KXnriJJE6LWhGmNikuapI02osOWgNTqJMbUu9gMoSvWmlpFRWq5MnF2aKShARZPgNQa0YvBW06aR5ghqbuWNqt/zg5PjVhbuy+tJ3Q1xSlhamICY0yNCRpqGrlOAxqONE2pb9z7/rgFjRpdmliiHjLWbvrQ8tf24Cb+seuu/tEqd4tsiVt1q/3AzHWPV3n18+JsaZw9ccXTyVpxmjk6M5PglWSiTbPTHkrB1E9ptUdrxvkiKsGYZy1a/ZUg4jBiwTnEpTib1DzfxA13vzlxc6qI+R7+rjwLIMDwllUzlLWXIZ1SY4Sg9Qkw9dRupDVKp92mKuMJdzi1aimqkDabZNOjxBC+v3y9s4izZZVXP/+Bmese36pb7XO5Jvc5tRk2DVPTW1a96W99UbzDNVIjxjCcGzxLrGP6ovVEBdtOWbJqBbHytY5c0iBrtNDo6xoBwcqzO6MnfLSaWgtikYo0dFEydD8ybGurgBnetSpDuQR91nWRwwHQcMdGqeGF3gcGRUkcqjSaofqTYhgfm6x7VNRY1cn1K8iPL9BZNoVbOop+z3BGo6oYg2ukxhfFO07l7gBOhZZa6+Fvc7esfPOtoap+NW01jFijWkfRoRpKxcwLNzCSpBzas5/lzz+3RqEB7fZYvavCYrpZDzzkmbTnmaNtFhfOQhHQvELMokRlTVHC1PJo+ox22XDi9szul2FtsRiDg0aK4BmUFUVV1flXPSBHRKmCp9MaZXR0hFBVdKYmSJaP0915kJUvvxQZzVD/TAqqShRrNG01TKiqX71l5Ztv3azb3KZTuFvslCAoW+Rav3nbNvfBZTd8xJflrybNzBgjRlUjRvD9kvala9nw8hfyyLZvsPSS8xibGMe4lGZrpBbJQxGpYwBm8aIFQajdyfCbNY+p8Iy/cA0TV58HXofaEQwh5nVDV61FjT1RPYsMlXeHBrOmjg2BiA+B4BdrkjoxqH390DVpjaCYnlmOVJE1L7qEQa+PzT1r3/hiyqo6cZrqS3zEJM3smftjtp36dVanjAHacu21/uptm90Hl93wkSqv3mYbaWHTxGjUIApFGnnBezaxsOsgh48d4/LrX0UmTYxz1Ddv6AmxvRpKHqkL7WGaOBToG7pllr39ctKZDr7nQevAHMpAMAKZQysPVUAaDjX1fQnqdWiwYXwYojFiVEKsDVGjIzyVr1n3oooxtXJumraZmV7OBf/sVTz611/inGtfSOviVYR+UafbUYNNE2MbaVHl1ds+uOyGj1y9bfNpXeh2WmPHpz92T9ys29x/HH3dd1707jd/3Sbuta6RjoTK+1BUZvR5q0iPFHzrr+7i1f/6l3hy20P0Bzkaq2FSUEtPWlffBVlfTZVihkMbMaBFoHPRDFOvWMf+P/gGzXUTLPvVK0nXTFEc7jH91ssYe8laQq9i8nUXMnrNuYy8ZC3ZpUvBK+0XLMOpYeKac1l4YD/RQBlqMEDw5VA/dAjFthYz3BjRQNUtufxtr6d50TK2/9HnePn/838S2g4JioJPR5pO4JAvyxtvWfkzt2/Wbe5j63/Jc3oDxNN7LLqjW1a++S4twiu18t9uTow4IyYszM7pC7a8nekVy/ny7/8lttnAV+WQ3BmfFXBDDIRYnXAfDLMhX3jGXraG+fv20n3qKDM/fzHlri52aZtlv/4iiseOEbsVU298PsnSEar5nJBXiLO0Xrya2MloX74K08kIpV/EAZy4QK6qKqrKEyo/vOinzs6M1OIfc3sP8/CH/oor//VbSM+fIfRKVSQ0J0acVv7bWoRX3rLyzXedjts5KwZYdEc36lb7gVU3PBbi3Ct9P//jbKxtrXXSFx+u/r1f49jOw8wfPY4xi+2GYcAdzgVDqF3CouKJGIg+kkw1WfKKcxA1LHn9BtySNoynDHYex88VNC+YoqoCYTan3LtA0knpP3wIMmpI4dIJOles5Pi3dqFOiKonZIKj91RFXl8EpLEGbg2bhoZA0knZ/vlvMrpuFct+7iUMjswG10ylMdqyvp//cYhzr/zAqhseu1G32jO5R/KHtiKe6+M22RSGV7v2gF953+FP3W2sucV2shmdLaNLm5RVOezY1IF0KC6DD1oTLxbvAjacuI7Wdpoc2fYULktIJ9oc/B/3k6wZpfelXeSTLVoXz9D72m7MdAsXoDeSURzp0TtwnGxyhNU3Xkk1KOg+chBpWEIZ8cNBvPeBvAoksVbUijXB9YSB0ABOEbExVoHmxKgNpT/kK/+eDyx948nX2Z7x5c5nBfC+RepU5satW+0Hpq+7tTgye1XazD6x/84HzYEn9hjjCIJGYxYrXxkO4wNx2JBjkR2mEXFCcaTH7o9+nT1/9BWO/M1j9B46yNynHkWqinBglrk7HiLM96keP0yx8yjdB/ZSHVogv/8g4xevgBA59JcPoP3qBNQwxrojWong9RkuWagvNcdorURnCNFmEvbe/aBh77zRRD5huvlVH5i+7tYbt261qMrZuEv4R36l+Qtf9Zobdu/YeVPI+5cOA/CQoyomRo+vChZ6A0QtI6MTJM4Roq8lhpH6Mk4HRmoBP2eHfbthllrXGIYgQzCw1tpZjTWTSCYUO45inKUMnqqWkwNV5hbmmZ+bZWykRaPRJMlSsiQlcy4mYjTUPQuMaX3n4je98v/++JZb7vhRXWnuzrYBbpNNYfPmzWYL8I0tW27/qXf91Gcf+OvHfjlU4T2GeA4qhBijalQfo4lxUahdn3VtuUg9fozDNBIjhKA1KVuGanFad01VBB9r3IUT8DsO1mluM0Wriqh1raGYE2TAWgBW0ViLzIUYRMUZ4xzRyhMmtbfM/MJLPvrxd99SLF7As+UsL/6P5AQ86zTceKO97bbbAsBFV1/d6R3Y/baqm/96jOFiX+UMBjm9fumNsTI6MmHS1EkMvoalmIgRHWrDJWDqPF2kBt/WHexaAHyx2VyfLcEuZlR6kjAGlqC1HGWv19Vjs8djp93QVtZwjeFNq41G84G0mf1B55yJP7nntnu6ADduvdHetum28KNaox+pAU56DzMUVGHtL17d8F/Z+fpqof/P+73uT3a7edOIZXRkjCR1AY0aYzCgQ2WvYUsCoZ5RD29MPandoCcZwJk6mIqcPGVWjVgNURRRev2uPXrsOJ12RrvZGmTNxhda453/ue7qcz/zNx/+m+KkzRPPkjTHP6kBvq8hEFiybsUFs4eOXSdRfrrdaF/VyLK2hkAIAcWzuLZiVA1OECvGBMSI1MFyCF4RXZw3aCKCMUZV6mBD3XoSsGAcIpFut9s/PD9378hI447JFUs+/dQDT23/nlP7I1/4fwoDfK8hdLEqEyPMnL9mXRaSl1X9/BW+qq5SDetE4iTDHS/RomIwttb/rBtyi25Gn8GcOksyvNC5HgYpKuYYYnaKS++VVL9szOAr2x/c/dRJw3Vzgr33Y1r4f0oDfG8avHgq9GQe7dpLLlgfev0LQwgXUVUXiqTnaGTamDhljYwZY9sSVUQV42zUGPsqOmeS5Ghik8NWeEKc214GfThrZ489cO8DT30PxEaGrZiTy/Mf++P/BQZ2gWo+JKJZAAAAAElFTkSuQmCC";

//#endregion
//#region src/client/PluginIcon.tsx
function PluginIcon({ size = 40, mono = false, className, style }) {
	return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("img", {
		src: LOOMY_PLUGIN_ICON,
		width: size,
		height: size,
		alt: "",
		"aria-hidden": "true",
		className,
		style: {
			display: "block",
			objectFit: "contain",
			flexShrink: 0,
			...mono ? { filter: "grayscale(1) contrast(1.1)" } : {},
			...className ? {} : { borderRadius: Math.max(4, Math.round(size * .18)) },
			...style
		},
		draggable: false
	});
}

//#endregion
//#region src/client/AccountPanel.tsx
function formatNum$1(n) {
	if (typeof n !== "number" || !Number.isFinite(n)) return "0";
	return Math.round(n).toLocaleString();
}
function formatReset(iso) {
	if (!iso) return "次日 00:05";
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return "次日 00:05";
	return d.toLocaleTimeString("zh-CN", {
		hour: "2-digit",
		minute: "2-digit",
		hour12: false
	});
}
function formatShortClock(ms) {
	const d = new Date(ms);
	if (Number.isNaN(d.getTime())) return "";
	return `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
function formatExpiryFull(ms) {
	if (!ms || !Number.isFinite(ms)) return "未知";
	const d = new Date(ms);
	if (Number.isNaN(d.getTime())) return "未知";
	return d.toLocaleString("zh-CN", {
		month: "2-digit",
		day: "2-digit",
		hour: "2-digit",
		minute: "2-digit",
		hour12: false
	});
}
function formatExpiryCountdown(ms, nowMs = Date.now()) {
	const diff = ms - nowMs;
	if (diff <= 0) return "已到期";
	if (diff < 6e4) return "即将到期";
	const mins = Math.round(diff / 6e4);
	if (mins < 60) return `${mins}分钟后到期`;
	const hours = diff / 36e5;
	if (hours < 24) return `${Math.max(1, Math.round(hours))}小时后到期`;
	return `${Math.max(1, Math.round(hours / 24))}天后到期`;
}
function resolveAccountExpiry(acc, fallbackCredits) {
	const c = acc.credits ?? (acc.current ? fallbackCredits : void 0);
	if (!c) return {
		credits: void 0,
		expiringSoon: 0,
		nearestExpiryMs: void 0,
		batches: []
	};
	const daily = typeof c.daily === "number" ? c.daily : 0;
	const fallbackResetMs = c.dailyResetAt ? Date.parse(c.dailyResetAt) : NaN;
	const nearestExpiryMs = c.nearestExpiryMs ?? (daily > 0 && Number.isFinite(fallbackResetMs) ? fallbackResetMs : void 0);
	return {
		credits: c,
		expiringSoon: typeof c.expiringSoon === "number" ? c.expiringSoon : daily,
		nearestExpiryMs,
		batches: Array.isArray(c.batches) && c.batches.length > 0 ? c.batches : daily > 0 && nearestExpiryMs ? [{
			name: "今日赠送积分",
			remain: daily,
			expireAt: nearestExpiryMs
		}] : []
	};
}
function poolBadgeOf(acc) {
	if (acc.disabled || acc.health === "disabled") return {
		text: "已停用",
		cls: "dsm-loomy-badge dsm-loomy-badge-gray"
	};
	if (acc.health === "rejected") return {
		text: "池:需重登",
		cls: "dsm-loomy-badge dsm-loomy-badge-red",
		title: acc.lastError
	};
	if (acc.health === "out-of-credit") return {
		text: "池:积分耗尽",
		cls: "dsm-loomy-badge dsm-loomy-badge-red",
		title: acc.lastError
	};
	if (acc.health === "cooling") {
		const leftSec = acc.cooldownUntilMs ? Math.max(1, Math.ceil((acc.cooldownUntilMs - Date.now()) / 1e3)) : 0;
		return {
			text: "池:冷却" + (leftSec > 0 ? " " + leftSec + "s" : ""),
			cls: "dsm-loomy-badge dsm-loomy-badge-amber",
			title: acc.lastError
		};
	}
	return {
		text: "池:可用",
		cls: "dsm-loomy-badge dsm-loomy-badge-green"
	};
}
function buildLoomyCreditBars(c, resetLabel) {
	const dailyQuota = typeof c.dailyQuota === "number" && c.dailyQuota > 0 ? c.dailyQuota : Math.max(c.daily, 5e3);
	return [{
		key: "daily",
		label: "今日赠送积分",
		remain: c.daily,
		total: dailyQuota,
		color: "var(--dsw-alias-state-success-primary,#22a06b)",
		hint: resetLabel + " 重置"
	}, {
		key: "permanent",
		label: "永久积分",
		remain: c.permanent,
		total: Math.max(c.permanent, 25e3),
		color: "var(--dsw-alias-brand-primary,#5686fe)",
		hint: "永久有效 · 今日耗尽后兜底"
	}];
}
function AccountPanel(props) {
	const { snapshot, apiFetch, onUpdate, onNotify } = props;
	const [phone, setPhone] = (0, react.useState)("");
	const [smsCode, setSmsCode] = (0, react.useState)("");
	const [msgid, setMsgid] = (0, react.useState)("");
	const [sessionInput, setSessionInput] = (0, react.useState)("");
	const [busy, setBusy] = (0, react.useState)();
	const [showAllExpiryQueue, setShowAllExpiryQueue] = (0, react.useState)(false);
	const [openCreditsId, setOpenCreditsId] = (0, react.useState)(null);
	const [popoverPos, setPopoverPos] = (0, react.useState)(null);
	const triggerRefs = (0, react.useRef)(/* @__PURE__ */ new Map());
	const popoverRef = (0, react.useRef)(null);
	const poolEnabled = snapshot.capabilities.poolFailoverEnabled;
	const prioritizeExpiring = snapshot.capabilities.prioritizeExpiring === true;
	const autoCheckin = snapshot.capabilities.autoCheckin;
	const autoClaim = snapshot.capabilities.autoClaimTasks;
	const poolOrder = snapshot.accounts.map((a) => a.id);
	const nowMs = Date.now();
	let totalAvailableCredits = 0;
	let totalExpiringSoon = 0;
	const expiringQueue = [];
	const expiringAccSet = /* @__PURE__ */ new Set();
	for (const acc of snapshot.accounts) {
		const info = resolveAccountExpiry(acc, snapshot.credits);
		if (info.credits && typeof info.credits.total === "number") totalAvailableCredits += info.credits.total;
		if (acc.disabled || info.credits && info.credits.total <= 0) continue;
		if (info.expiringSoon > 0) totalExpiringSoon += info.expiringSoon;
		for (let bi = 0; bi < info.batches.length; bi++) {
			const b = info.batches[bi];
			if (b.remain <= 0 || !b.expireAt || b.expireAt <= nowMs) continue;
			expiringAccSet.add(acc.id);
			expiringQueue.push({
				key: `${acc.id}:${bi}:${b.expireAt}`,
				accountId: acc.id,
				accountName: acc.label || acc.maskedPhone || acc.phone || acc.id,
				current: acc.current,
				name: b.name,
				remain: b.remain,
				expireAt: b.expireAt
			});
		}
	}
	expiringQueue.sort((a, b) => a.expireAt !== b.expireAt ? a.expireAt - b.expireAt : b.remain - a.remain);
	const earliestAccountId = expiringQueue[0]?.accountId;
	const distinctExpiringAccounts = expiringAccSet.size;
	const openAcc = openCreditsId ? snapshot.accounts.find((a) => a.id === openCreditsId) : void 0;
	const openInfo = openAcc ? resolveAccountExpiry(openAcc, snapshot.credits) : void 0;
	const openCredits = openInfo?.credits;
	(0, react.useEffect)(() => {
		if (!openCreditsId) return;
		const onDown = (e) => {
			const target = e.target;
			const trigger = triggerRefs.current.get(openCreditsId);
			if (!popoverRef.current?.contains(target) && !trigger?.contains(target)) setOpenCreditsId(null);
		};
		const onKey = (e) => {
			if (e.key === "Escape") setOpenCreditsId(null);
		};
		document.addEventListener("pointerdown", onDown);
		document.addEventListener("keydown", onKey);
		return () => {
			document.removeEventListener("pointerdown", onDown);
			document.removeEventListener("keydown", onKey);
		};
	}, [openCreditsId]);
	(0, react.useLayoutEffect)(() => {
		if (!openCreditsId) {
			setPopoverPos(null);
			return;
		}
		const place = () => {
			const trigger = triggerRefs.current.get(openCreditsId);
			const pop = popoverRef.current;
			if (!trigger) return;
			const r = trigger.getBoundingClientRect();
			const w = pop?.offsetWidth ?? 300;
			const h = pop?.offsetHeight ?? 240;
			const left = Math.min(Math.max(r.right - w, 12), window.innerWidth - w - 12);
			const top = r.bottom + 6 + h <= window.innerHeight - 12 ? r.bottom + 6 : Math.max(12, r.top - 6 - h);
			setPopoverPos({
				left,
				top
			});
		};
		place();
		window.addEventListener("resize", place);
		window.addEventListener("scroll", place, true);
		return () => {
			window.removeEventListener("resize", place);
			window.removeEventListener("scroll", place, true);
		};
	}, [
		openCreditsId,
		openCredits?.total,
		openInfo?.batches.length
	]);
	const runAction = async (key, fn) => {
		setBusy(key);
		try {
			const msg = await fn();
			if (msg) onNotify?.("ok", msg);
		} catch (e) {
			onNotify?.("error", e?.message || String(e));
		} finally {
			setBusy(void 0);
		}
	};
	const savePoolPatch = async (patch, okMsg) => {
		await runAction("save-pool", async () => {
			const snap = await apiFetch("/pool/save", {
				method: "POST",
				body: JSON.stringify(patch)
			});
			onUpdate(snap);
			return okMsg;
		});
	};
	const moveOrder = (id, delta) => {
		const idx = poolOrder.indexOf(id);
		const nextIdx = idx + delta;
		if (idx < 0 || nextIdx < 0 || nextIdx >= poolOrder.length) return;
		const next = [...poolOrder];
		[next[idx], next[nextIdx]] = [next[nextIdx], next[idx]];
		savePoolPatch({ poolOrderIds: next }, "账号池优先级已更新");
	};
	const sortPoolByExpiry = () => {
		const infoById = new Map(snapshot.accounts.map((a) => [a.id, resolveAccountExpiry(a, snapshot.credits)]));
		const sorted = [...snapshot.accounts].sort((a, b) => {
			if (a.disabled !== b.disabled) return a.disabled ? 1 : -1;
			const ia = infoById.get(a.id);
			const ib = infoById.get(b.id);
			const aTotal = ia?.credits?.total ?? 0;
			const bTotal = ib?.credits?.total ?? 0;
			if (aTotal <= 0 !== bTotal <= 0) return aTotal <= 0 ? 1 : -1;
			const aExp = ia && ia.expiringSoon > 0 && ia.nearestExpiryMs ? ia.nearestExpiryMs : Number.MAX_SAFE_INTEGER;
			const bExp = ib && ib.expiringSoon > 0 && ib.nearestExpiryMs ? ib.nearestExpiryMs : Number.MAX_SAFE_INTEGER;
			if (aExp !== bExp) return aExp - bExp;
			const aSoon = ia?.expiringSoon ?? 0;
			const bSoon = ib?.expiringSoon ?? 0;
			if (aSoon !== bSoon) return bSoon - aSoon;
			return bTotal - aTotal;
		}).map((a) => a.id);
		savePoolPatch({ poolOrderIds: sorted }, "已按先到期时间重排账号池顺序");
	};
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		className: "dsm-loomy-panel-stack",
		children: [
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
				className: "dsm-loomy-section",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dsm-loomy-section-head",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsm-loomy-acc-summary",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h4", {
							className: "dsm-loomy-section-title",
							children: "账号与积分"
						}), snapshot.accounts.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
								className: "dsm-loomy-acc-total",
								children: [
									"共 ",
									snapshot.accounts.length,
									" 个账号 · 合计可用 ",
									formatNum$1(totalAvailableCredits),
									" 积分"
								]
							}),
							totalExpiringSoon > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
								className: "dsm-loomy-badge dsm-loomy-badge-amber",
								children: ["今日到期 ", formatNum$1(totalExpiringSoon)]
							}) : null,
							expiringQueue[0] ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
								className: expiringQueue[0].expireAt - nowMs <= 864e5 ? "dsm-loomy-badge dsm-loomy-badge-red" : "dsm-loomy-badge dsm-loomy-badge-amber",
								title: formatExpiryFull(expiringQueue[0].expireAt),
								children: [
									"先到期 ",
									expiringQueue[0].accountName,
									" · ",
									formatNum$1(expiringQueue[0].remain),
									" (",
									formatExpiryCountdown(expiringQueue[0].expireAt, nowMs),
									")"
								]
							}) : null
						] }) : null]
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsm-loomy-row",
						children: [
							expiringQueue.length > 0 && snapshot.accounts.length > 1 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm",
								disabled: !!busy,
								onClick: sortPoolByExpiry,
								children: "按先到期重排"
							}) : null,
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
									return "账号池巡检完成";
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
									return "已重置全部账号冷却状态";
								}),
								children: "重置冷却"
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm",
								disabled: !!busy,
								onClick: () => runAction("refresh", async () => {
									const snap = await apiFetch("/snapshot?detail=1&refresh=1");
									onUpdate(snap);
									return "已刷新 Loomy 状态与积分";
								}),
								children: busy === "refresh" ? "刷新中…" : "刷新状态"
							})
						]
					})]
				}), snapshot.accounts.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsm-loomy-pool-bar",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dsm-loomy-pool-left",
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
									className: "dsm-loomy-row",
									style: {
										gap: 6,
										cursor: "pointer"
									},
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: poolEnabled,
										disabled: !!busy,
										onChange: (e) => {
											savePoolPatch({ poolFailoverEnabled: e.target.checked }, e.target.checked ? "已开启多账号故障转移" : "已关闭多账号故障转移");
										}
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										style: { fontWeight: 600 },
										children: "多账号故障转移"
									})]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
									className: "dsm-loomy-row",
									style: {
										gap: 6,
										cursor: "pointer"
									},
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: prioritizeExpiring,
										disabled: !!busy,
										onChange: (e) => {
											savePoolPatch({ prioritizeExpiring: e.target.checked }, e.target.checked ? "已开启优先消耗先到期积分" : "已关闭优先消耗先到期积分");
										}
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "优先消耗先到期积分" })]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
									className: "dsm-loomy-row",
									style: {
										gap: 6,
										cursor: "pointer"
									},
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: autoCheckin,
										disabled: !!busy,
										onChange: (e) => {
											savePoolPatch({ autoCheckin: e.target.checked }, e.target.checked ? "已开启后台自动每日签到" : "已关闭自动每日签到");
										}
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "自动每日签到" })]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
									className: "dsm-loomy-row",
									style: {
										gap: 6,
										cursor: "pointer"
									},
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: autoClaim,
										disabled: !!busy,
										onChange: (e) => {
											savePoolPatch({ autoClaimTasks: e.target.checked }, e.target.checked ? "已开启自动领取新手任务" : "已关闭自动领取新手任务");
										}
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "自动领新手任务" })]
								})
							]
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
							className: "dsm-loomy-acc-ttl",
							children: [
								"重置：",
								formatReset(snapshot.credits?.dailyResetAt),
								"（北京时间）"
							]
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "dsm-loomy-acc-list",
						children: snapshot.accounts.map((acc, idx) => {
							const badge = poolBadgeOf(acc);
							const info = resolveAccountExpiry(acc, snapshot.credits);
							const accCredits = info.credits;
							const accCreditsErr = acc.creditsError ?? (acc.current ? snapshot.creditsError : void 0);
							const isPopOpen = openCreditsId === acc.id;
							const checkedInToday = acc.lastCheckinDate === snapshot.checkin?.cycleDate;
							const nearestExp = info.nearestExpiryMs;
							const expiringVal = info.expiringSoon;
							return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "dsm-loomy-acc-row" + (acc.current ? " dsm-loomy-acc-row-active" : ""),
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: "dsm-loomy-acc-left",
									children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
											className: "dsm-loomy-acc-idx",
											children: ["#", idx + 1]
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
											type: "button",
											className: "dsm-loomy-acc-pick",
											disabled: !!busy || acc.current,
											title: acc.current ? "当前使用账号" : "点击切换为此账号",
											onClick: () => runAction("select-" + acc.id, async () => {
												const res = await apiFetch("/accounts/select", {
													method: "POST",
													body: JSON.stringify({ id: acc.id })
												});
												onUpdate(res.snapshot);
												return `已切换至账号 ${acc.label || acc.maskedPhone || acc.id}`;
											}),
											children: acc.label || acc.maskedPhone || acc.phone || acc.id
										}),
										acc.current ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: "dsm-loomy-badge dsm-loomy-badge-blue",
											children: "当前"
										}) : null,
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: badge.cls,
											title: badge.title,
											children: badge.text
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: checkedInToday ? "dsm-loomy-badge dsm-loomy-badge-green" : "dsm-loomy-badge dsm-loomy-badge-gray",
											children: checkedInToday ? "今日已签" : "未签"
										}),
										nearestExp && expiringVal > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
											className: nearestExp - nowMs <= 864e5 ? "dsm-loomy-badge dsm-loomy-badge-red" : "dsm-loomy-badge dsm-loomy-badge-amber",
											title: formatExpiryFull(nearestExp),
											children: [
												formatNum$1(expiringVal),
												" · ",
												formatExpiryCountdown(nearestExp, nowMs)
											]
										}) : null,
										distinctExpiringAccounts > 1 && acc.id === earliestAccountId ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: "dsm-loomy-badge dsm-loomy-badge-amber",
											children: "先到期"
										}) : null,
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: "dsm-loomy-acc-ttl",
											children: acc.source || "session"
										})
									]
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: "dsm-loomy-acc-right",
									children: [
										accCredits ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
											type: "button",
											ref: (el) => {
												if (el) triggerRefs.current.set(acc.id, el);
												else triggerRefs.current.delete(acc.id);
											},
											className: "dsm-loomy-credits-trigger",
											"aria-haspopup": "dialog",
											"aria-expanded": isPopOpen,
											onClick: () => setOpenCreditsId(isPopOpen ? null : acc.id),
											children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", { children: [
												"可用 ",
												formatNum$1(accCredits.total),
												" 积分"
											] }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												"aria-hidden": "true",
												children: isPopOpen ? "▴" : "▾"
											})]
										}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: "dsm-loomy-acc-ttl",
											title: accCreditsErr || void 0,
											children: accCreditsErr ? "积分读取失败" : "暂无积分"
										}),
										snapshot.accounts.length > 1 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
											type: "button",
											className: "dsm-loomy-icon-btn",
											title: "上移优先级",
											disabled: !!busy || idx <= 0,
											onClick: () => moveOrder(acc.id, -1),
											children: "↑"
										}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
											type: "button",
											className: "dsm-loomy-icon-btn",
											title: "下移优先级",
											disabled: !!busy || idx >= snapshot.accounts.length - 1,
											onClick: () => moveOrder(acc.id, 1),
											children: "↓"
										})] }) : null,
										!checkedInToday ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
											type: "button",
											className: "dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm",
											disabled: !!busy,
											onClick: () => runAction("checkin-" + acc.id, async () => {
												const res = await apiFetch("/checkin", {
													method: "POST",
													body: JSON.stringify({
														id: acc.id,
														tasks: true
													})
												});
												if (res.snapshot) onUpdate(res.snapshot);
												return res.message;
											}),
											children: busy === "checkin-" + acc.id ? "签到中…" : "签到"
										}) : null,
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
											type: "button",
											className: "dsm-loomy-btn dsm-loomy-btn-danger dsm-loomy-btn-sm",
											disabled: !!busy,
											onClick: () => runAction("remove-" + acc.id, async () => {
												const res = await apiFetch("/accounts/remove", {
													method: "POST",
													body: JSON.stringify({ id: acc.id })
												});
												if (openCreditsId === acc.id) setOpenCreditsId(null);
												onUpdate(res.snapshot);
												return "已移除账号";
											}),
											children: "移除"
										})
									]
								})]
							}, acc.id);
						})
					}),
					expiringQueue.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsm-loomy-exp-queue",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dsm-loomy-exp-queue-head",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "dsm-loomy-row",
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: "dsm-loomy-exp-queue-title",
									children: "到期积分排期（按到期先后）"
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: "dsm-loomy-exp-queue-hint",
									children: "优先消耗先到期的今日赠送积分，避免 00:05 重置清零"
								})]
							}), expiringQueue.length > 4 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm",
								onClick: () => setShowAllExpiryQueue((v) => !v),
								children: showAllExpiryQueue ? "收起" : `展开全部 ${expiringQueue.length} 条`
							}) : null]
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: "dsm-loomy-exp-queue-list",
							children: (showAllExpiryQueue ? expiringQueue : expiringQueue.slice(0, 4)).map((item, qi) => {
								const diff = item.expireAt - nowMs;
								const timeCls = diff <= 864e5 ? "dsm-loomy-exp-queue-time dsm-loomy-exp-queue-time-urgent" : diff <= 6048e5 ? "dsm-loomy-exp-queue-time dsm-loomy-exp-queue-time-warn" : "dsm-loomy-exp-queue-time";
								return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: qi === 0 ? "dsm-loomy-exp-queue-row dsm-loomy-exp-queue-row-first" : "dsm-loomy-exp-queue-row",
									title: formatExpiryFull(item.expireAt),
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: "dsm-loomy-exp-queue-left",
										children: [
											/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
												className: "dsm-loomy-acc-idx",
												children: ["#", qi + 1]
											}),
											qi === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: "dsm-loomy-badge dsm-loomy-badge-amber",
												children: "先到期"
											}) : null,
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: timeCls,
												children: formatExpiryCountdown(item.expireAt, nowMs)
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: "dsm-loomy-acc-ttl",
												children: formatShortClock(item.expireAt)
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												style: { fontWeight: item.current ? 600 : 500 },
												children: item.accountName
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: "dsm-loomy-acc-ttl",
												children: item.name
											})
										]
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: "dsm-loomy-exp-queue-right",
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
											className: "dsm-loomy-exp-queue-amount",
											children: [formatNum$1(item.remain), " 积分"]
										}), item.current ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: "dsm-loomy-badge dsm-loomy-badge-green",
											children: "当前"
										}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
											type: "button",
											className: "dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm",
											disabled: !!busy,
											onClick: () => runAction(`select-exp-${item.accountId}`, async () => {
												const res = await apiFetch("/accounts/select", {
													method: "POST",
													body: JSON.stringify({ id: item.accountId })
												});
												onUpdate(res.snapshot);
												return `已切换至账号 ${item.accountName}`;
											}),
											children: "切到此号"
										})]
									})]
								}, item.key);
							})
						})]
					}) : null
				] }) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
					className: "dsm-loomy-sub",
					children: snapshot.creditsError || "尚未接入任何 Loomy 账号，请使用下方本机导入、短信登录或粘贴会话。"
				})]
			}),
			openCreditsId && openCredits && typeof document !== "undefined" ? (0, react_dom.createPortal)(/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				ref: popoverRef,
				className: "dsm-loomy-credits-popover",
				style: popoverPos ?? {
					visibility: "hidden",
					left: 0,
					top: 0
				},
				role: "dialog",
				"aria-label": "Loomy 积分明细",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsm-loomy-pop-total",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "dsm-loomy-pop-total-label",
							children: "总可用积分"
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "dsm-loomy-pop-total-val",
							children: formatNum$1(openCredits.total)
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsm-loomy-pop-sec",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: "dsm-loomy-pop-sec-title",
							children: "积分构成"
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: "dsm-loomy-pop-rows",
							children: buildLoomyCreditBars(openCredits, formatReset(openCredits.dailyResetAt)).map((bar) => {
								const denom = bar.total && bar.total > 0 ? bar.total : Math.max(bar.remain, 1);
								const pct = Math.min(100, Math.max(0, Math.round(bar.remain / denom * 100)));
								return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: "dsm-loomy-pop-row" + (bar.remain <= 0 ? " dsm-loomy-pop-row-zero" : ""),
									children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
											className: "dsm-loomy-pop-row-head",
											children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: "dsm-loomy-pop-row-name",
												children: bar.label
											}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
												className: "dsm-loomy-pop-row-val",
												children: [formatNum$1(bar.remain), bar.key === "daily" && bar.total ? ` / ${formatNum$1(bar.total)}` : ""]
											})]
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
											className: "dsm-loomy-pop-bar",
											children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
												className: "dsm-loomy-pop-bar-fill",
												style: {
													width: `${pct}%`,
													background: bar.color
												}
											})
										}),
										bar.hint ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: "dsm-loomy-acc-ttl",
											children: bar.hint
										}) : null
									]
								}, bar.key);
							})
						})]
					}),
					openInfo && openInfo.batches.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsm-loomy-pop-sec",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dsm-loomy-pop-sec-title",
							children: [
								"即将到期（共 ",
								formatNum$1(openInfo.expiringSoon),
								"）"
							]
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: "dsm-loomy-pop-batches",
							children: openInfo.batches.map((b, bi) => {
								const urgent = b.expireAt - nowMs <= 864e5;
								return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: "dsm-loomy-pop-batch-row",
									title: formatExpiryFull(b.expireAt),
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", { children: [
										b.name,
										" · ",
										formatNum$1(b.remain)
									] }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
										className: urgent ? "dsm-loomy-pop-batch-exp dsm-loomy-pop-batch-urgent" : "dsm-loomy-pop-batch-exp",
										children: [
											formatExpiryCountdown(b.expireAt, nowMs),
											" · ",
											formatShortClock(b.expireAt)
										]
									})]
								}, bi);
							})
						})]
					}) : null,
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsm-loomy-pop-foot",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", { children: [formatReset(openCredits.dailyResetAt), "（北京时间）重置"] }), openAcc ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: "dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm",
							disabled: !!busy,
							onClick: () => runAction("checkin-pop-" + openAcc.id, async () => {
								const res = await apiFetch("/checkin", {
									method: "POST",
									body: JSON.stringify({
										id: openAcc.id,
										tasks: true
									})
								});
								if (res.snapshot) onUpdate(res.snapshot);
								return res.message;
							}),
							children: openAcc.lastCheckinDate === snapshot.checkin?.cycleDate ? "已签到" : "立即签到"
						}) : null]
					})
				]
			}), document.body) : null,
			snapshot.desktopCandidates.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
				className: "dsm-loomy-section",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dsm-loomy-section-head",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h4", {
						className: "dsm-loomy-section-title",
						children: "本机发现"
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: "dsm-loomy-sub",
						children: "自动检测本机 Loomy 桌面端登录态"
					})]
				}), snapshot.desktopCandidates.map((cand) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dsm-loomy-candidate-row",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsm-loomy-row",
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "dsm-loomy-badge dsm-loomy-badge-blue",
								children: "Loomy Desktop"
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: cand.maskedPhone || cand.phone || cand.userid || cand.key }),
							cand.alreadyAdded ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "dsm-loomy-badge dsm-loomy-badge-green",
								children: "已导入"
							}) : null
						]
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						type: "button",
						className: "dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm",
						disabled: !!busy,
						onClick: () => runAction("import-desktop", async () => {
							const res = await apiFetch("/accounts/desktop", {
								method: "POST",
								body: "{}"
							});
							onUpdate(res.snapshot);
							return "已导入本机 Loomy 登录态";
						}),
						children: cand.alreadyAdded ? "重新同步" : "一键导入"
					})]
				}, cand.key))]
			}) : null,
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
				className: "dsm-loomy-section",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dsm-loomy-section-head",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h4", {
						className: "dsm-loomy-section-title",
						children: "接入 Loomy 账号"
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: "dsm-loomy-sub",
						children: "支持手机号验证码登录或直接粘贴 session token"
					})]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dsm-loomy-field-grid",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsm-loomy-field",
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
								className: "dsm-loomy-label",
								children: "手机短信登录"
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "dsm-loomy-row",
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
									type: "text",
									className: "dsm-loomy-input",
									placeholder: "输入 11 位手机号",
									value: phone,
									onChange: (e) => setPhone(e.target.value)
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: "dsm-loomy-btn dsm-loomy-btn-outline",
									disabled: !!busy || !phone.trim(),
									onClick: () => runAction("sms-send", async () => {
										const res = await apiFetch("/sms/send", {
											method: "POST",
											body: JSON.stringify({ phone: phone.trim() })
										});
										setMsgid(res.msgid);
										return "验证码已发送，请查看手机短信";
									}),
									children: "发验证码"
								})]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "dsm-loomy-row",
								style: { marginTop: 4 },
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
									type: "text",
									className: "dsm-loomy-input",
									placeholder: "输入 6 位短信验证码",
									value: smsCode,
									onChange: (e) => setSmsCode(e.target.value)
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: "dsm-loomy-btn dsm-loomy-btn-primary",
									disabled: !!busy || !phone.trim() || !smsCode.trim(),
									onClick: () => runAction("sms-login", async () => {
										const res = await apiFetch("/sms/login", {
											method: "POST",
											body: JSON.stringify({
												phone: phone.trim(),
												code: smsCode.trim(),
												msgid
											})
										});
										onUpdate(res.snapshot);
										setSmsCode("");
										return "短信登录成功，账号已加入池中";
									}),
									children: "验证并登录"
								})]
							})
						]
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsm-loomy-field",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
							className: "dsm-loomy-label",
							children: "手动导入 Session Token"
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dsm-loomy-row",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								type: "password",
								className: "dsm-loomy-input",
								placeholder: "粘贴 Loomy session（如 1de86a...）",
								value: sessionInput,
								onChange: (e) => setSessionInput(e.target.value)
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "dsm-loomy-btn dsm-loomy-btn-outline",
								disabled: !!busy || !sessionInput.trim(),
								onClick: () => runAction("import-session", async () => {
									const res = await apiFetch("/accounts/import", {
										method: "POST",
										body: JSON.stringify({ session: sessionInput.trim() })
									});
									onUpdate(res.snapshot);
									setSessionInput("");
									return "Session 已导入账号池";
								}),
								children: "导入账号"
							})]
						})]
					})]
				})]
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
function sameOrder(a, b) {
	if (a.length !== b.length) return false;
	return a.every((v, i) => v === b[i]);
}
function moveModelId(ids, sourceId, targetId, pos) {
	const clean = ids.filter((id) => id !== sourceId);
	const idx = clean.indexOf(targetId);
	if (idx < 0) return ids;
	clean.splice(pos === "after" ? idx + 1 : idx, 0, sourceId);
	return clean;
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
function ModelsPanel(props) {
	const { snapshot, apiFetch, onUpdate, onNotify } = props;
	const defaultImgIds = snapshot.capabilities.imageModelIds.length > 0 ? snapshot.capabilities.imageModelIds : snapshot.models.filter((m) => m.vision).map((m) => m.id);
	const serverOrderIds = snapshot.models.map((m) => m.id);
	const [orderedIds, setOrderedIds] = (0, react.useState)(serverOrderIds);
	const [visibleIds, setVisibleIds] = (0, react.useState)(snapshot.visibleModelIds);
	const [imageIds, setImageIds] = (0, react.useState)(defaultImgIds);
	const [defaultEfforts, setDefaultEfforts] = (0, react.useState)(snapshot.capabilities.defaultEfforts);
	const [contextOverrides, setContextOverrides] = (0, react.useState)(snapshot.capabilities.contextOverrides);
	const [probes, setProbes] = (0, react.useState)(snapshot.probes);
	const [busy, setBusy] = (0, react.useState)();
	const dragIdRef = (0, react.useRef)(null);
	const [dragId, setDragId] = (0, react.useState)(null);
	const [dropTarget, setDropTarget] = (0, react.useState)(null);
	(0, react.useEffect)(() => {
		setOrderedIds(snapshot.models.map((m) => m.id));
		const nextImg = snapshot.capabilities.imageModelIds.length > 0 ? snapshot.capabilities.imageModelIds : snapshot.models.filter((m) => m.vision).map((m) => m.id);
		setVisibleIds(snapshot.visibleModelIds);
		setImageIds(nextImg);
		setDefaultEfforts(snapshot.capabilities.defaultEfforts);
		setContextOverrides(snapshot.capabilities.contextOverrides);
		setProbes(snapshot.probes);
	}, [
		snapshot.models.map((m) => m.id).join(","),
		snapshot.visibleModelIds.join(","),
		snapshot.capabilities.imageModelIds.join(","),
		JSON.stringify(snapshot.capabilities.defaultEfforts),
		JSON.stringify(snapshot.capabilities.contextOverrides),
		JSON.stringify(snapshot.probes)
	]);
	const orderedModels = (0, react.useMemo)(() => sortModelsByOrder(snapshot.models, orderedIds), [snapshot.models, orderedIds]);
	const dirty = !sameOrder(orderedIds, serverOrderIds) || visibleIds.join(",") !== snapshot.visibleModelIds.join(",") || imageIds.join(",") !== defaultImgIds.join(",") || JSON.stringify(defaultEfforts) !== JSON.stringify(snapshot.capabilities.defaultEfforts) || JSON.stringify(contextOverrides) !== JSON.stringify(snapshot.capabilities.contextOverrides);
	const toggleIn = (arr, id, checked) => checked ? arr.includes(id) ? arr : [...arr, id] : arr.filter((x) => x !== id);
	const runAction = async (key, fn) => {
		setBusy(key);
		try {
			const msg = await fn();
			if (msg) onNotify?.("ok", msg);
		} catch (e) {
			onNotify?.("error", e?.message || String(e));
		} finally {
			setBusy(void 0);
		}
	};
	const persistOrder = async (nextOrder) => {
		setOrderedIds(nextOrder);
		await runAction("saveOrder", async () => {
			const snap = await apiFetch("/models/save", {
				method: "POST",
				body: JSON.stringify({
					modelOrder: nextOrder,
					visibleModelIds: visibleIds,
					imageModelIds: imageIds,
					defaultEfforts,
					contextOverrides
				})
			});
			onUpdate(snap);
			return "模型排序已保存并同步至 DSH";
		});
	};
	const clearDrag = () => {
		dragIdRef.current = null;
		setDragId(null);
		setDropTarget(null);
	};
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
		className: "dsm-loomy-models",
		"aria-label": "模型",
		children: [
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
				onDragOver: (e) => {
					e.preventDefault();
				},
				children: orderedModels.map((model) => {
					const enabled = visibleIds.includes(model.id);
					const imgChecked = imageIds.includes(model.id);
					const ctxChoices = contextChoicesFor(model);
					const currentCtx = contextOverrides[model.id] ?? ctxChoices[ctxChoices.length - 1] ?? model.contextWindow;
					const probe = probes[model.id];
					const isDragging = dragId === model.id;
					const dropClass = dropTarget?.id === model.id ? dropTarget.pos === "before" ? " dsm-loomy-model-row-drop-before" : " dsm-loomy-model-row-drop-after" : "";
					return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						draggable: !busy,
						onDragStart: (e) => {
							const target = e.target;
							if (target && /^(INPUT|SELECT|OPTION|TEXTAREA|BUTTON)$/.test(target.tagName)) {
								e.preventDefault();
								return;
							}
							dragIdRef.current = model.id;
							setDragId(model.id);
							e.dataTransfer.effectAllowed = "move";
							e.dataTransfer.setData("text/plain", model.id);
						},
						onDragOver: (e) => {
							e.preventDefault();
							const sourceId = dragIdRef.current;
							if (!sourceId || sourceId === model.id) {
								if (dropTarget) setDropTarget(null);
								return;
							}
							e.dataTransfer.dropEffect = "move";
							const rect = e.currentTarget.getBoundingClientRect();
							const pos = e.clientY < rect.top + rect.height / 2 ? "before" : "after";
							if (dropTarget?.id !== model.id || dropTarget.pos !== pos) setDropTarget({
								id: model.id,
								pos
							});
						},
						onDrop: (e) => {
							e.preventDefault();
							const sourceId = dragIdRef.current || e.dataTransfer.getData("text/plain");
							const rect = e.currentTarget.getBoundingClientRect();
							const pos = dropTarget?.id === model.id ? dropTarget.pos : e.clientY < rect.top + rect.height / 2 ? "before" : "after";
							clearDrag();
							if (!sourceId || sourceId === model.id) return;
							const nextOrder = moveModelId(orderedModels.map((m) => m.id), sourceId, model.id, pos);
							if (!sameOrder(nextOrder, orderedModels.map((m) => m.id))) persistOrder(nextOrder);
						},
						onDragEnd: clearDrag,
						className: "dsm-loomy-model-row" + (enabled ? "" : " is-disabled") + (isDragging ? " dsm-loomy-model-row-dragging" : "") + dropClass,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "dsm-loomy-model-head",
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: "dsm-loomy-model-title-wrap",
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: "dsm-loomy-drag-handle",
										title: "拖拽调整模型顺序",
										"aria-label": `拖拽排序 ${model.name}`,
										children: "⋮⋮"
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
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
						setOrderedIds(serverOrderIds);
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
								modelOrder: orderedIds,
								visibleModelIds: visibleIds,
								imageModelIds: imageIds,
								defaultEfforts,
								contextOverrides
							})
						});
						onUpdate(snap);
						return "模型配置已保存并同步至 DSH";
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
	const { snapshot, apiFetch, onUpdate, onSidebarPanelChanged, onNotify } = props;
	const [draft, setDraft] = (0, react.useState)(snapshot.capabilities);
	const [busy, setBusy] = (0, react.useState)(false);
	const [sidebarBusy, setSidebarBusy] = (0, react.useState)(false);
	(0, react.useEffect)(() => {
		setDraft(snapshot.capabilities);
	}, [JSON.stringify(snapshot.capabilities)]);
	const saveSidebar = async (enabled) => {
		const prev = draft.sidebarPanelEnabled;
		setSidebarBusy(true);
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
			onNotify?.("ok", "侧边栏入口设置已更新");
		} catch (e) {
			setDraft((d) => ({
				...d,
				sidebarPanelEnabled: prev
			}));
			onNotify?.("error", e?.message || String(e));
		} finally {
			setSidebarBusy(false);
		}
	};
	const save = async () => {
		setBusy(true);
		try {
			const snap = await apiFetch("/capabilities/save", {
				method: "POST",
				body: JSON.stringify(draft)
			});
			onUpdate(snap);
			onSidebarPanelChanged?.(snap.capabilities.sidebarPanelEnabled);
			onNotify?.("ok", "界面与能力设置已保存");
		} catch (e) {
			onNotify?.("error", e?.message || String(e));
		} finally {
			setBusy(false);
		}
	};
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		className: "dsm-loomy-panel-stack",
		children: [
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
//#region src/client/TasksPanel.tsx
function formatNum(n) {
	if (typeof n !== "number" || !Number.isFinite(n)) return "0";
	return Math.round(n).toLocaleString();
}
function TasksPanel(props) {
	const { snapshot, apiFetch, onUpdate, onNotify } = props;
	const [inviteInput, setInviteInput] = (0, react.useState)("");
	const [copiedCode, setCopiedCode] = (0, react.useState)();
	const [busy, setBusy] = (0, react.useState)();
	const activeAccount = snapshot.accounts.find((a) => a.current) ?? snapshot.accounts[0];
	const cycleDate = snapshot.checkin?.cycleDate || "";
	const autoCheckin = snapshot.capabilities.autoCheckin;
	const autoClaim = snapshot.capabilities.autoClaimTasks;
	const onboarding = snapshot.checkin?.onboarding;
	const inviteCodes = snapshot.checkin?.inviteCodes ?? [];
	const runAction = async (key, fn) => {
		setBusy(key);
		try {
			const msg = await fn();
			if (msg) onNotify?.("ok", msg);
		} catch (e) {
			onNotify?.("error", e?.message || String(e));
		} finally {
			setBusy(void 0);
		}
	};
	const savePoolFlags = async (patch, okMsg) => {
		await runAction("save-task-flags", async () => {
			const snap = await apiFetch("/pool/save", {
				method: "POST",
				body: JSON.stringify(patch)
			});
			onUpdate(snap);
			return okMsg;
		});
	};
	const copyCode = async (code) => {
		try {
			if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) await navigator.clipboard.writeText(code);
			setCopiedCode(code);
			setTimeout(() => setCopiedCode((cur) => cur === code ? void 0 : cur), 1500);
		} catch {}
	};
	if (!activeAccount) return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
		className: "dsm-loomy-panel-stack",
		children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
			className: "dsm-loomy-section",
			children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: "dsm-loomy-section-head",
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("h4", {
					className: "dsm-loomy-section-title",
					children: "签到任务与邀请奖励"
				})
			}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: "dsm-loomy-sub",
				children: "尚未接入任何 Loomy 账号，请先在「账号与积分」页导入本机客户端、短信登录或添加 Session。"
			})]
		})
	});
	const obTotal = onboarding && onboarding.total > 0 ? onboarding.total : 1e4;
	const obEarned = onboarding?.earned ?? 0;
	const obPct = Math.min(100, Math.max(0, Math.round(obEarned / obTotal * 100)));
	const pendingTasks = onboarding?.pending ?? [];
	const enabledAccounts = snapshot.accounts.filter((a) => !a.disabled);
	const unCheckedCount = enabledAccounts.filter((a) => a.lastCheckinDate !== cycleDate).length;
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		className: "dsm-loomy-panel-stack",
		children: [
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
				className: "dsm-loomy-section",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsm-loomy-section-head",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dsm-loomy-acc-summary",
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h4", {
									className: "dsm-loomy-section-title",
									children: "每日签到"
								}),
								cycleDate ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
									className: "dsm-loomy-badge dsm-loomy-badge-gray",
									children: ["业务日 ", cycleDate]
								}) : null,
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
									className: snapshot.checkin?.todayCheckedIn ? "dsm-loomy-badge dsm-loomy-badge-green" : "dsm-loomy-badge dsm-loomy-badge-amber",
									children: ["当前号", snapshot.checkin?.todayCheckedIn ? "今日已签到" : "今日未签到"]
								})
							]
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dsm-loomy-row",
							children: [enabledAccounts.length > 1 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm",
								disabled: !!busy,
								onClick: () => runAction("checkin-all", async () => {
									const res = await apiFetch("/checkin", {
										method: "POST",
										body: JSON.stringify({
											all: true,
											tasks: true
										})
									});
									if (res.snapshot) onUpdate(res.snapshot);
									return res.message;
								}),
								children: busy === "checkin-all" ? "批量签到中…" : unCheckedCount > 0 ? `全部签到 (${unCheckedCount} 待签)` : "全部重新核对签到"
							}) : null, /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "dsm-loomy-btn dsm-loomy-btn-primary dsm-loomy-btn-sm",
								disabled: !!busy,
								onClick: () => runAction("checkin-active", async () => {
									const res = await apiFetch("/checkin", {
										method: "POST",
										body: JSON.stringify({
											id: activeAccount.id,
											tasks: true
										})
									});
									if (res.snapshot) onUpdate(res.snapshot);
									return res.message;
								}),
								children: busy === "checkin-active" ? "签到中…" : snapshot.checkin?.todayCheckedIn ? "今日已签到" : "立即每日签到"
							})]
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsm-loomy-pool-bar",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dsm-loomy-pool-left",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
								className: "dsm-loomy-row",
								style: {
									gap: 6,
									cursor: "pointer"
								},
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: autoCheckin,
									disabled: !!busy,
									onChange: (e) => {
										savePoolFlags({ autoCheckin: e.target.checked }, e.target.checked ? "已开启后台自动每日签到" : "已关闭自动每日签到");
									}
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "自动每日签到" })]
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
								className: "dsm-loomy-row",
								style: {
									gap: 6,
									cursor: "pointer"
								},
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: autoClaim,
									disabled: !!busy,
									onChange: (e) => {
										savePoolFlags({ autoClaimTasks: e.target.checked }, e.target.checked ? "已开启自动领取新手任务" : "已关闭自动领取新手任务");
									}
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "自动领新手任务" })]
							})]
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "dsm-loomy-acc-ttl",
							children: "每日赠送积分约 5,000，次日 00:05（北京时间）重置"
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "dsm-loomy-acc-list",
						children: snapshot.accounts.map((acc, idx) => {
							const checkedIn = acc.lastCheckinDate === cycleDate;
							const daily = acc.credits?.daily ?? (acc.current ? snapshot.credits?.daily : void 0);
							return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "dsm-loomy-acc-row" + (acc.current ? " dsm-loomy-acc-row-active" : ""),
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: "dsm-loomy-acc-left",
									children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
											className: "dsm-loomy-acc-idx",
											children: ["#", idx + 1]
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											style: { fontWeight: acc.current ? 600 : 500 },
											children: acc.label || acc.maskedPhone || acc.phone || acc.id
										}),
										acc.current ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: "dsm-loomy-badge dsm-loomy-badge-blue",
											children: "当前"
										}) : null,
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: checkedIn ? "dsm-loomy-badge dsm-loomy-badge-green" : "dsm-loomy-badge dsm-loomy-badge-amber",
											children: checkedIn ? "今日已签" : "未签"
										})
									]
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: "dsm-loomy-acc-right",
									children: [typeof daily === "number" ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
										className: "dsm-loomy-acc-ttl",
										children: ["今日积分 ", formatNum(daily)]
									}) : null, /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										type: "button",
										className: "dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm",
										disabled: !!busy || acc.disabled,
										onClick: () => runAction("checkin-" + acc.id, async () => {
											const res = await apiFetch("/checkin", {
												method: "POST",
												body: JSON.stringify({
													id: acc.id,
													tasks: true
												})
											});
											if (res.snapshot) onUpdate(res.snapshot);
											return res.message;
										}),
										children: busy === "checkin-" + acc.id ? "签到中…" : checkedIn ? "再核对" : "签到"
									})]
								})]
							}, acc.id);
						})
					})
				]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
				className: "dsm-loomy-section",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsm-loomy-section-head",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dsm-loomy-acc-summary",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h4", {
								className: "dsm-loomy-section-title",
								children: "新手任务奖励"
							}), onboarding ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
								className: "dsm-loomy-acc-total",
								children: [
									"已领 ",
									formatNum(obEarned),
									" / ",
									formatNum(obTotal),
									" 永久积分（",
									obPct,
									"%）"
								]
							}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "dsm-loomy-sub",
								children: "正在同步新手任务状态…"
							})]
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: "dsm-loomy-row",
							children: pendingTasks.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "dsm-loomy-btn dsm-loomy-btn-primary dsm-loomy-btn-sm",
								disabled: !!busy,
								onClick: () => runAction("claim-all-tasks", async () => {
									const res = await apiFetch("/tasks/claim", {
										method: "POST",
										body: "{}"
									});
									if (res.snapshot) onUpdate(res.snapshot);
									return "新手任务已尝试全部领取";
								}),
								children: busy === "claim-all-tasks" ? "领取中…" : `领取全部任务 (${pendingTasks.length})`
							}) : null
						})]
					}),
					onboarding ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "dsm-loomy-pop-bar",
						style: { height: 6 },
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: "dsm-loomy-pop-bar-fill",
							style: {
								width: `${obPct}%`,
								background: "var(--dsw-alias-brand-primary,#5686fe)"
							}
						})
					}) : null,
					pendingTasks.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "dsm-loomy-acc-list",
						children: pendingTasks.map((task) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dsm-loomy-acc-row",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "dsm-loomy-acc-left",
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									style: { fontWeight: 500 },
									children: task.title
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
									className: "dsm-loomy-badge dsm-loomy-badge-blue",
									children: [
										"+",
										formatNum(task.points),
										" 永久积分"
									]
								})]
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: "dsm-loomy-acc-right",
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: "dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm",
									disabled: !!busy,
									onClick: () => runAction("task-" + task.key, async () => {
										const res = await apiFetch("/tasks/claim", {
											method: "POST",
											body: JSON.stringify({ key: task.key })
										});
										if (res.snapshot) onUpdate(res.snapshot);
										return `已领取任务：${task.title}`;
									}),
									children: busy === "task-" + task.key ? "领取中…" : "领取"
								})
							})]
						}, task.key))
					}) : onboarding ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "dsm-loomy-sub",
						children: "当前账号的新手任务已全部领取完成。"
					}) : null
				]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
				className: "dsm-loomy-section",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "dsm-loomy-section-head",
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dsm-loomy-acc-summary",
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h4", {
									className: "dsm-loomy-section-title",
									children: "邀请奖励"
								}),
								snapshot.checkin?.activated !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: snapshot.checkin.activated ? "dsm-loomy-badge dsm-loomy-badge-blue" : "dsm-loomy-badge dsm-loomy-badge-gray",
									children: snapshot.checkin.activated ? "已绑定邀请" : "未绑定邀请码"
								}) : null,
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: "dsm-loomy-sub",
									children: "每成功绑定或邀请一次最高可得 5,000 永久积分"
								})
							]
						})
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsm-loomy-row",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
							type: "text",
							className: "dsm-loomy-input",
							style: { maxWidth: 220 },
							placeholder: "输入 6 位邀请码绑定",
							value: inviteInput,
							onChange: (e) => setInviteInput(e.target.value)
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: "dsm-loomy-btn dsm-loomy-btn-primary dsm-loomy-btn-sm",
							disabled: !!busy || !inviteInput.trim(),
							onClick: () => runAction("bind-invite", async () => {
								const res = await apiFetch("/invite/bind", {
									method: "POST",
									body: JSON.stringify({ inviteCode: inviteInput.trim() })
								});
								if (res.snapshot) onUpdate(res.snapshot);
								setInviteInput("");
								return res.message || "邀请码已绑定";
							}),
							children: busy === "bind-invite" ? "绑定中…" : "绑定邀请码"
						})]
					}),
					inviteCodes.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "dsm-loomy-acc-list",
						children: inviteCodes.map((ic) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dsm-loomy-acc-row",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "dsm-loomy-acc-left",
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										style: {
											fontFamily: "monospace",
											fontWeight: 700,
											fontSize: 13
										},
										children: ic.code
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: ic.status === "active" ? "dsm-loomy-badge dsm-loomy-badge-green" : "dsm-loomy-badge dsm-loomy-badge-gray",
										children: ic.status === "active" ? "有效" : ic.status
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
										className: "dsm-loomy-acc-ttl",
										children: [
											"已用 ",
											ic.usedCount,
											" / ",
											ic.maxUses > 0 ? ic.maxUses : "不限",
											" 次"
										]
									})
								]
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: "dsm-loomy-acc-right",
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: "dsm-loomy-btn dsm-loomy-btn-outline dsm-loomy-btn-sm",
									onClick: () => {
										copyCode(ic.code);
									},
									children: copiedCode === ic.code ? "已复制" : "复制邀请码"
								})
							})]
						}, ic.code))
					}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "dsm-loomy-sub",
						children: "当前账号暂无可展示的邀请码，可先点击右上角或「账号与积分」刷新状态。"
					})
				]
			})
		]
	});
}

//#endregion
//#region src/client/LoomyCard.tsx
const BASE_ROUTE = "/plugins/dsh-connect-loomy";
const SNAPSHOT_CACHE_KEY = "dsh-connect-loomy/snapshot-cache/v1";
const SNAPSHOT_CACHE_MAX_CHARS = 524288;
const LOOMY_SYNC_EVENT = "loomy:snapshot-updated";
let memorySnapshot;
function readCachedSnapshot() {
	if (memorySnapshot) return memorySnapshot;
	try {
		if (typeof window === "undefined" || !window.localStorage) return void 0;
		const raw = window.localStorage.getItem(SNAPSHOT_CACHE_KEY);
		if (!raw) return void 0;
		const parsed = JSON.parse(raw);
		if (!parsed || typeof parsed !== "object") return void 0;
		if (!Array.isArray(parsed.accounts) || !parsed.capabilities) return void 0;
		memorySnapshot = parsed;
		return memorySnapshot;
	} catch {
		return;
	}
}
function writeCachedSnapshot(snap) {
	memorySnapshot = snap;
	try {
		if (typeof window === "undefined" || !window.localStorage) return;
		const text = JSON.stringify({
			...snap,
			logs: [],
			poolLogs: [],
			recentFailures: []
		});
		if (text.length > SNAPSHOT_CACHE_MAX_CHARS) return;
		window.localStorage.setItem(SNAPSHOT_CACHE_KEY, text);
	} catch {}
}
function mergeSnapshots(prev, next) {
	if (!prev) return next;
	const merged = { ...next };
	if (!next.models?.length && prev.models?.length) merged.models = prev.models;
	if (!next.visibleModelIds?.length && prev.visibleModelIds?.length) merged.visibleModelIds = prev.visibleModelIds;
	if (!next.credits && prev.credits) merged.credits = prev.credits;
	if (!next.checkin && prev.checkin) merged.checkin = prev.checkin;
	else if (next.checkin && prev.checkin) merged.checkin = {
		...next.checkin,
		onboarding: next.checkin.onboarding ?? prev.checkin.onboarding,
		inviteCodes: next.checkin.inviteCodes ?? prev.checkin.inviteCodes,
		activated: next.checkin.activated ?? prev.checkin.activated
	};
	if (Array.isArray(next.accounts) && Array.isArray(prev.accounts)) {
		const prevById = new Map(prev.accounts.map((a) => [a.id, a]));
		merged.accounts = next.accounts.map((acc) => {
			if (acc.credits) return acc;
			const old = prevById.get(acc.id);
			return old?.credits ? {
				...acc,
				credits: old.credits
			} : acc;
		});
	}
	return merged;
}
function broadcastSnapshot(snap) {
	writeCachedSnapshot(snap);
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
	const [snapshot, setSnapshot] = (0, react.useState)(() => readCachedSnapshot());
	const [loadErr, setLoadErr] = (0, react.useState)();
	const [toggling, setToggling] = (0, react.useState)(false);
	const [toast, setToast] = (0, react.useState)(null);
	const toastTimerRef = (0, react.useRef)(null);
	const toastSeqRef = (0, react.useRef)(0);
	const mounted = (0, react.useRef)(true);
	const painted = (0, react.useRef)(snapshot !== void 0);
	const snapshotRef = (0, react.useRef)(snapshot);
	const mutationEpoch = (0, react.useRef)(0);
	const detailAbortRef = (0, react.useRef)(null);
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
			detailAbortRef.current?.abort();
			if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
		};
	}, []);
	const syncSnapshot = (0, react.useCallback)((snap, opts = {}) => {
		if (!mounted.current) return;
		if (opts.fromMutation) {
			mutationEpoch.current += 1;
			detailAbortRef.current?.abort();
		}
		const merged = opts.fromMutation ? snap : mergeSnapshots(snapshotRef.current, snap);
		painted.current = true;
		snapshotRef.current = merged;
		writeCachedSnapshot(merged);
		setSnapshot(merged);
		setLoadErr(void 0);
		props.onSidebarPanelChanged?.(merged.capabilities.sidebarPanelEnabled);
		if (opts.broadcast !== false) broadcastSnapshot(merged);
	}, [props.onSidebarPanelChanged]);
	const dismissToast = (0, react.useCallback)(() => {
		if (toastTimerRef.current) {
			clearTimeout(toastTimerRef.current);
			toastTimerRef.current = null;
		}
		setToast(null);
	}, []);
	const notify = (0, react.useCallback)((kind, text) => {
		if (!mounted.current || !text) return;
		if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
		const id = ++toastSeqRef.current;
		setToast({
			id,
			kind,
			text
		});
		toastTimerRef.current = setTimeout(() => {
			if (mounted.current) setToast((cur) => cur?.id === id ? null : cur);
		}, kind === "error" ? 5500 : 3e3);
	}, []);
	const applyMutationSnapshot = (0, react.useCallback)((snap) => {
		syncSnapshot(snap, {
			fromMutation: true,
			broadcast: true
		});
	}, [syncSnapshot]);
	const loadSnapshot = (0, react.useCallback)(async (withDetail = true) => {
		const startEpoch = mutationEpoch.current;
		try {
			const fast = await apiFetch("/snapshot?fast=1");
			if (!mounted.current) return;
			if (startEpoch === mutationEpoch.current) syncSnapshot(fast, { broadcast: false });
		} catch (e) {
			if (mounted.current && !painted.current) setLoadErr(e?.message || String(e));
			return;
		}
		if (!withDetail) return;
		const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
		detailAbortRef.current?.abort();
		detailAbortRef.current = ctrl;
		try {
			const data = await apiFetch("/snapshot?detail=1", { ...ctrl ? { signal: ctrl.signal } : {} });
			if (!mounted.current || startEpoch !== mutationEpoch.current) return;
			syncSnapshot(data, { broadcast: true });
		} catch (e) {
			if (e?.name === "AbortError") return;
		}
	}, [syncSnapshot]);
	(0, react.useEffect)(() => {
		loadSnapshot(true);
	}, [loadSnapshot]);
	(0, react.useEffect)(() => {
		const sec = snapshot?.capabilities.pollIntervalSec ?? 300;
		const timer = setInterval(() => {
			if (typeof document !== "undefined" && document.hidden) return;
			loadSnapshot(false);
		}, Math.max(30, sec) * 1e3);
		const onVisibility = () => {
			if (typeof document !== "undefined" && !document.hidden) loadSnapshot(true);
		};
		const onExternalSync = (ev) => {
			const detail = ev.detail;
			if (detail && mounted.current) syncSnapshot(detail, { broadcast: false });
		};
		if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisibility);
		if (typeof window !== "undefined") window.addEventListener(LOOMY_SYNC_EVENT, onExternalSync);
		return () => {
			clearInterval(timer);
			if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisibility);
			if (typeof window !== "undefined") window.removeEventListener(LOOMY_SYNC_EVENT, onExternalSync);
		};
	}, [
		snapshot?.capabilities.pollIntervalSec,
		loadSnapshot,
		syncSnapshot
	]);
	const toggleEnabled = async (enabled) => {
		setToggling(true);
		try {
			const snap = await apiFetch("/toggle", {
				method: "POST",
				body: JSON.stringify({ enabled })
			});
			if (mounted.current) applyMutationSnapshot(snap);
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
							children: [
								"可用 ",
								snapshot.credits.total.toLocaleString(),
								" 积分"
							]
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
					["diag", "诊断"],
					["tasks", "签到任务"]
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
						onUpdate: applyMutationSnapshot,
						onNotify: notify
					})
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "dsm-loomy-panel",
					role: "tabpanel",
					hidden: panel !== "models",
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ModelsPanel, {
						snapshot,
						apiFetch,
						onUpdate: applyMutationSnapshot,
						onNotify: notify
					})
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "dsm-loomy-panel",
					role: "tabpanel",
					hidden: panel !== "capabilities",
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(CapabilitiesPanel, {
						snapshot,
						apiFetch,
						onUpdate: applyMutationSnapshot,
						onSidebarPanelChanged: props.onSidebarPanelChanged,
						onNotify: notify
					})
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "dsm-loomy-panel",
					role: "tabpanel",
					hidden: panel !== "diag",
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DiagPanel, { snapshot })
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "dsm-loomy-panel",
					role: "tabpanel",
					hidden: panel !== "tasks",
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(TasksPanel, {
						snapshot,
						apiFetch,
						onUpdate: applyMutationSnapshot,
						onNotify: notify
					})
				})
			] }) : null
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
		children: [
			pageHead,
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: "dsm-loomy-page-body",
				children: innerBody
			}),
			toast && typeof document !== "undefined" && document.body ? (0, react_dom.createPortal)(/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: "dsm-loomy-toast-host",
				"aria-live": "polite",
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					role: toast.kind === "error" ? "alert" : "status",
					className: toast.kind === "error" ? "dsm-loomy-toast dsm-loomy-toast-error" : "dsm-loomy-toast dsm-loomy-toast-ok",
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "dsm-loomy-toast-icon",
							"aria-hidden": "true",
							children: toast.kind === "error" ? "✕" : "✓"
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "dsm-loomy-toast-text",
							children: toast.text
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: "dsm-loomy-toast-close",
							"aria-label": "关闭提示",
							onClick: dismissToast,
							children: "×"
						})
					]
				}, toast.id)
			}), document.body) : null
		]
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
function formatComposerCountdown(ms, nowMs = Date.now()) {
	const diff = ms - nowMs;
	if (diff <= 0) return "已到期";
	if (diff < 6e4) return "即将到期";
	const mins = Math.round(diff / 6e4);
	if (mins < 60) return `${mins}分钟后到期`;
	const hours = Math.max(1, Math.round(diff / 36e5));
	return hours < 24 ? `${hours}小时后到期` : `${Math.max(1, Math.round(hours / 24))}天后到期`;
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
	const [snap, setSnap] = (0, react.useState)(() => readCachedSnapshot());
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
			const res = await fetch(resolveRequestUrl("/plugins/dsh-connect-loomy/snapshot" + (force ? "?detail=1&refresh=1" : "?fast=1")), {
				credentials: "same-origin",
				headers: { accept: "application/json" }
			});
			if (!res.ok) return;
			const data = await res.json();
			if (seq !== reqSeq.current) return;
			writeCachedSnapshot(data);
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
			const w = p?.offsetWidth ?? 284;
			const h = p?.offsetHeight ?? 160;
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
	const poolTotal = snap?.accounts.length ? snap.accounts.reduce((sum, acc) => {
		const val = acc.credits?.total ?? (acc.current ? snap.credits?.total : void 0);
		return sum + (typeof val === "number" && Number.isFinite(val) ? val : 0);
	}, 0) : snap?.credits?.total;
	const hasAnyCredits = Boolean(snap?.credits) || Boolean(snap?.accounts.some((a) => a.credits));
	const valueText = hasAnyCredits && typeof poolTotal === "number" ? poolTotal.toLocaleString() : "—";
	const nowMs = Date.now();
	const earliestRow = (snap?.accounts ?? []).map((acc) => {
		const c = acc.credits ?? (acc.current ? snap?.credits : void 0);
		const resetMs = c?.nearestExpiryMs ?? (c?.dailyResetAt ? Date.parse(c.dailyResetAt) : NaN);
		const daily = c?.daily ?? 0;
		return {
			id: acc.id,
			name: acc.label || acc.maskedPhone || acc.id,
			daily,
			expMs: daily > 0 && Number.isFinite(resetMs) ? resetMs : void 0
		};
	}).filter((r) => r.expMs !== void 0 && r.daily > 0).sort((a, b) => a.expMs !== b.expMs ? a.expMs - b.expMs : b.daily - a.daily)[0];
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
		}), open && typeof document !== "undefined" ? (0, react_dom.createPortal)(/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
			ref: panelRef,
			className: "dsm-loomy-composer-panel",
			style: pos ?? {
				visibility: "hidden",
				left: 0,
				top: 0
			},
			role: "dialog",
			"aria-label": "Loomy 积分",
			children: [
				/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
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
				}),
				snap && snap.accounts.length > 1 && hasAnyCredits ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dsm-loomy-composer-total",
					children: [
						"账号池合计可用：",
						valueText,
						" 积分"
					]
				}) : null,
				earliestRow?.expMs ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dsm-loomy-composer-total",
					style: { color: "#f59e0b" },
					children: [
						"先到期 ",
						earliestRow.name,
						" · ",
						earliestRow.daily.toLocaleString(),
						"（",
						formatComposerCountdown(earliestRow.expMs, nowMs),
						"）"
					]
				}) : null,
				snap?.accounts.length ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("table", {
					className: "dsm-loomy-composer-table",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("tr", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("th", { children: "账号" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("th", {
						className: "dsm-loomy-composer-num",
						children: "积分"
					})] }) }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("tbody", { children: snap.accounts.map((acc) => {
						const cred = acc.credits ?? (acc.current ? snap.credits : void 0);
						return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("tr", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("td", { children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
							type: "button",
							className: "dsm-loomy-composer-switch",
							disabled: busy || acc.current,
							onClick: () => {
								switchTo(acc.id);
							},
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "dsm-loomy-dot",
								style: { background: accountDotColor(acc.health, acc.current) }
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", { children: [acc.label || acc.maskedPhone || acc.id, acc.current ? " · 当前" : ""] }), cred ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "dsm-loomy-composer-sub",
								children: [
									"今日 ",
									cred.daily.toLocaleString(),
									cred.daily > 0 && (cred.nearestExpiryMs || cred.dailyResetAt) ? ` (${formatComposerCountdown(cred.nearestExpiryMs ?? Date.parse(cred.dailyResetAt), nowMs)})` : "",
									" · ",
									"永久 ",
									cred.permanent.toLocaleString()
								]
							}) : null] })]
						}) }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("td", {
							className: "dsm-loomy-composer-num",
							children: cred ? cred.total.toLocaleString() : "—"
						})] }, acc.id);
					}) })]
				}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
					className: "dsm-loomy-sub",
					children: "尚未添加 Loomy 账号"
				})
			]
		}), document.body) : null]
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
				const snap = await apiFetch("/snapshot?fast=1");
				writeCachedSnapshot(snap);
				iconMono = snap.capabilities?.iconStyle === "mono";
				if (snap.capabilities?.sidebarPanelEnabled) {
					sidebarEnabled = true;
					syncSidebarRow();
				}
				if (!snap.credits) {
					const detailSnap = await apiFetch("/snapshot?detail=1");
					writeCachedSnapshot(detailSnap);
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
