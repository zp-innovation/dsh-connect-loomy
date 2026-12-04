export const LOOMY_CARD_CSS = `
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

/* ── 任务中心（参照 AutoClaw 信息架构） ─────────────────────────── */
.dsm-loomy-tasks{display:flex;flex-direction:column;gap:16px}
.dsm-loomy-tasks-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}
.dsm-loomy-tasks-head-copy{display:flex;flex-direction:column;gap:3px;min-width:0}
.dsm-loomy-tasks-title{margin:0;font-size:14px;font-weight:700;line-height:20px;color:var(--dsw-alias-label-primary,#e6e6e6)}
.dsm-loomy-tasks-sub{margin:0;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary,#8f95a3)}
.dsm-loomy-tasks-head-actions{display:flex;align-items:center;gap:8px;flex:none}
.dsm-loomy-tasks-block{display:flex;flex-direction:column;gap:10px}
.dsm-loomy-tasks-block+.dsm-loomy-tasks-block{border-top:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.18));padding-top:14px}
.dsm-loomy-tasks-block-head{display:flex;align-items:baseline;justify-content:space-between;gap:10px;flex-wrap:wrap}
.dsm-loomy-tasks-block-title{margin:0;font-size:12px;font-weight:700;line-height:18px;color:var(--dsw-alias-label-primary,#e6e6e6)}
.dsm-loomy-tasks-block-hint{font-size:10px;line-height:16px;color:var(--dsw-alias-label-tertiary,#8f95a3)}
.dsm-loomy-checkin-summary{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:9px 11px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.2));background:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.06))}
.dsm-loomy-checkin-summary-text{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary,#c6c9d0);font-variant-numeric:tabular-nums}
.dsm-loomy-checkin-list,.dsm-loomy-task-list{display:flex;flex-direction:column;gap:6px}
.dsm-loomy-checkin-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 10px;border-radius:8px;border:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.14));background:var(--dsw-alias-bg-layer-1,transparent)}
.dsm-loomy-checkin-row.is-current{border-color:rgba(86,134,254,.55);background:rgba(86,134,254,.07)}
.dsm-loomy-checkin-row-main{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1}
.dsm-loomy-checkin-row-name{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:12px;line-height:18px;font-weight:600;color:var(--dsw-alias-label-primary,#e6e6e6)}
.dsm-loomy-checkin-current{padding:0 6px;border-radius:999px;background:rgba(86,134,254,.18);color:var(--dsw-alias-brand-primary,#7aa0ff);font-size:9px;line-height:15px;font-weight:600}
.dsm-loomy-checkin-row-meta{font-size:10px;line-height:15px;color:var(--dsw-alias-label-tertiary,#8f95a3);font-variant-numeric:tabular-nums}
.dsm-loomy-checkin-badge{flex:none;padding:0 7px;border-radius:999px;font-size:10px;line-height:16px;font-weight:600;white-space:nowrap}
.dsm-loomy-checkin-badge.is-done{background:rgba(34,160,107,.16);color:var(--dsw-alias-state-success-primary,#22a06b)}
.dsm-loomy-checkin-badge.is-pending{background:rgba(245,158,11,.16);color:var(--dsw-alias-state-warn-primary,#f59e0b)}
.dsm-loomy-checkin-row-result{font-size:10px;line-height:16px;max-width:240px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsm-loomy-checkin-row-result.is-ok{color:var(--dsw-alias-state-success-primary,#22a06b)}
.dsm-loomy-checkin-row-result.is-fail{color:var(--dsw-alias-state-error-primary,#ef4444)}
.dsm-loomy-checkin-row-actions{display:flex;align-items:center;gap:6px;flex:none;margin-left:auto}
.dsm-loomy-task-progress-wrap{display:flex;flex-direction:column;gap:5px}
.dsm-loomy-task-progress-label{font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary,#c6c9d0);font-variant-numeric:tabular-nums}
.dsm-loomy-task-progress{height:5px;border-radius:999px;background:var(--dsw-alias-bg-layer-3,rgba(127,127,127,.2));overflow:hidden}
.dsm-loomy-task-progress-fill{display:block;height:100%;border-radius:999px;background:var(--dsw-alias-brand-primary,#5686fe);transition:width .2s ease}
.dsm-loomy-task-row{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:8px;border:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.14));background:var(--dsw-alias-bg-layer-1,transparent)}
.dsm-loomy-task-icon{flex:none;width:20px;height:20px;display:inline-flex;align-items:center;justify-content:center;border-radius:6px;background:rgba(86,134,254,.12);color:var(--dsw-alias-brand-primary,#7aa0ff);font-size:12px}
.dsm-loomy-task-copy{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1}
.dsm-loomy-task-name{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:12px;line-height:18px;font-weight:600;color:var(--dsw-alias-label-primary,#e6e6e6)}
.dsm-loomy-task-reward{font-size:10px;line-height:16px;color:var(--dsw-alias-state-success-primary,#22a06b);font-weight:700}
.dsm-loomy-task-badge{flex:none;padding:0 6px;border-radius:999px;font-size:9px;line-height:15px;font-weight:600}
.dsm-loomy-task-badge.is-live{background:rgba(86,134,254,.16);color:var(--dsw-alias-brand-primary,#7aa0ff)}
.dsm-loomy-task-badge.is-done{background:rgba(34,160,107,.16);color:var(--dsw-alias-state-success-primary,#22a06b)}
.dsm-loomy-task-desc{font-size:10px;line-height:15px;color:var(--dsw-alias-label-tertiary,#8f95a3)}
.dsm-loomy-task-side{display:flex;align-items:center;gap:6px;flex:none;margin-left:auto}
.dsm-loomy-tasks-inline-action{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.dsm-loomy-tasks-auto{display:flex;align-items:center;gap:16px;flex-wrap:wrap;padding:8px 10px;border-radius:8px;border:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.14));background:var(--dsw-alias-bg-layer-1,transparent)}
.dsm-loomy-tasks-empty{font-size:11px;line-height:17px;color:var(--dsw-alias-label-tertiary,#8f95a3);margin:0}
.dsm-loomy-tasks-foot{font-size:10px;line-height:16px;color:var(--dsw-alias-label-tertiary,#8f95a3);margin:0;font-variant-numeric:tabular-nums}

`;
