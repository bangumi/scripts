// ==UserScript==
// @name         Bangumi 日语沉浸（难度统计 / 日语字幕 / 有声书）
// @namespace    local.bgm.jimaku.link
// @version      1.2.0
// @description  在 bgm.tv / bangumi.tv / chii.in 首页追番进度与条目页集成 jimaku.cc 日语字幕、jiten.moe 日语难度/字词统计与 Audible JP + audiobook.jp 双平台有声书联动（支持书籍分卷与无卷号系列智能对齐、单行本与关联系列封面底部毛玻璃角标、朗读者去重及 Bangumi 人物条目直跳、季数防串季与多版本游戏识别）。
// @match        https://bgm.tv/
// @match        https://www.bgm.tv/
// @match        https://bangumi.tv/
// @match        https://chii.in/
// @match        https://next.bgm.tv/
// @match        https://bgm.tv/subject/*
// @match        https://www.bgm.tv/subject/*
// @match        https://bangumi.tv/subject/*
// @match        https://chii.in/subject/*
// @match        https://next.bgm.tv/subject/*
// @connect      jimaku.cc
// @connect      graphql.anilist.co
// @connect      api.jiten.moe
// @connect      api.audible.co.jp
// @connect      audiobook.jp
// @connect      api.bgm.tv
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// @run-at       document-end
// ==/UserScript==

(function () {
  'use strict';

  const IS_HOME = location.pathname === '/' || location.pathname === '';
  const subjectMatch = location.pathname.match(/^\/subject\/(\d+)\/?$/);
  if (!IS_HOME && !subjectMatch) return;
  const SUBJECT_ID = subjectMatch ? subjectMatch[1] : null;

  // 存储内存缓存层 + 请求适配层 + 样式注入
  const memStore = new Map();
  function storeGet(key, fallback = null) {
    if (memStore.has(key)) return memStore.get(key);
    const val = GM_getValue(key, fallback);
    if (val !== fallback) memStore.set(key, val);
    return val;
  }
  function storeSet(key, value) {
    memStore.set(key, value);
    GM_setValue(key, value);
  }
  function rawRequest(opts) {
    GM_xmlhttpRequest(opts);
  }
  const INLINE_CSS = ".bgm-jimaku-badge{display:inline-flex;align-items:center;gap:4px;margin-left:8px;padding:2px 9px;border-radius:999px;font-size:11.5px;font-weight:600;line-height:1.4;font-variant-numeric:tabular-nums;vertical-align:middle;text-decoration:none !important;background:transparent;color:#1565c0 !important;border:1px solid rgba(25,118,210,.45);transition:background-color .15s ease,border-color .15s ease}.bgm-jimaku-badge:hover{background:rgba(25,118,210,.1)}html[data-theme=\"dark\"] .bgm-jimaku-badge{border-color:rgba(96,165,250,.45);color:#93c5fd !important}html[data-theme=\"dark\"] .bgm-jimaku-badge:hover{background:rgba(96,165,250,.14)}.bgm-jimaku-card{margin:0 0 14px 0;padding:13px 16px;border-radius:12px;border:1px solid #e2e8f0;background:#fff;color:#1e293b;font-size:13px;line-height:1.5;box-shadow:0 1px 3px rgba(15,23,42,.04)}html[data-theme=\"dark\"] .bgm-jimaku-card{border-color:rgba(148,163,184,.2);background:#1b1f27;color:#e2e8f0;box-shadow:0 2px 8px rgba(0,0,0,.24)}.bgm-jimaku-card-top{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}.bgm-jimaku-card-title{display:flex;align-items:center;gap:9px;flex-wrap:wrap;font-weight:700;font-size:14px;min-width:0}.bgm-jimaku-tag-brand{display:inline-flex;align-items:center;gap:5px;padding:2px 8px;border-radius:6px;background:rgba(25,118,210,.1);color:#1976d2;font-size:11px;font-weight:700;letter-spacing:.4px;flex-shrink:0}html[data-theme=\"dark\"] .bgm-jimaku-tag-brand{background:rgba(59,130,246,.18);color:#60a5fa}.bgm-jimaku-brand-dot{width:6px;height:6px;border-radius:50%;background:currentColor;flex-shrink:0}.bgm-jimaku-main-link{color:inherit;text-decoration:none}.bgm-jimaku-main-link:hover{text-decoration:underline;color:#1976d2}html[data-theme=\"dark\"] .bgm-jimaku-main-link:hover{color:#60a5fa}.bgm-jimaku-go-btn{display:inline-flex;align-items:center;gap:4px;padding:5px 13px;border-radius:8px;background:#1976d2;color:#fff !important;font-size:12px;font-weight:600;text-decoration:none !important;white-space:nowrap;flex-shrink:0;transition:background .15s ease}.bgm-jimaku-go-btn:hover{background:#1565c0}html[data-theme=\"dark\"] .bgm-jimaku-go-btn{background:#3b82f6}html[data-theme=\"dark\"] .bgm-jimaku-go-btn:hover{background:#2563eb}.bgm-jimaku-mid{margin-top:11px;display:flex;align-items:center;justify-content:space-between;gap:10px 16px;flex-wrap:wrap}.bgm-jimaku-prog-wrap{flex:1 1 250px;min-width:190px}.bgm-jimaku-prog-text{display:flex;align-items:baseline;justify-content:space-between;gap:8px;font-size:12px;margin-bottom:5px}.bgm-jimaku-prog-main{font-weight:600;color:#1e293b}html[data-theme=\"dark\"] .bgm-jimaku-prog-main{color:#e2e8f0}.bgm-jimaku-prog-ok{color:#16a34a}html[data-theme=\"dark\"] .bgm-jimaku-prog-ok{color:#4ade80}.bgm-jimaku-prog-miss{color:#d97706;font-weight:600}html[data-theme=\"dark\"] .bgm-jimaku-prog-miss{color:#fbbf24}.bgm-jimaku-prog-ratio{font-size:11.5px;font-variant-numeric:tabular-nums;color:#64748b;font-weight:600;flex-shrink:0}html[data-theme=\"dark\"] .bgm-jimaku-prog-ratio{color:#94a3b8}.bgm-jimaku-bar{height:6px;border-radius:999px;background:rgba(148,163,184,.22);overflow:hidden}.bgm-jimaku-bar-fill{height:100%;border-radius:999px;background:linear-gradient(90deg,#22c55e,#16a34a);transition:width .25s ease}.bgm-jimaku-specs{display:flex;align-items:center;gap:8px 10px;font-size:12px;color:#64748b;flex-wrap:wrap}html[data-theme=\"dark\"] .bgm-jimaku-specs{color:#94a3b8}.bgm-jimaku-fmt-group{display:inline-flex;align-items:center;gap:4px}.bgm-jimaku-fmt{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10.5px;font-weight:600;padding:1px 5px;border-radius:4px;background:#f8fafc;border:1px solid #e2e8f0;color:#1e293b}html[data-theme=\"dark\"] .bgm-jimaku-fmt{background:#232833;border-color:rgba(148,163,184,.22);color:#e2e8f0}.bgm-jimaku-pills{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.bgm-jimaku-pill{display:inline-flex;align-items:center;padding:2px 8px;border-radius:6px;font-size:12px;background:rgba(27,110,194,.1);color:#155699}html[data-theme=\"dark\"] .bgm-jimaku-pill{background:rgba(106,176,243,.14);color:#8cc4f8}.bgm-jimaku-pill-ok{background:rgba(22,163,74,.12);color:#15803d;font-weight:600}html[data-theme=\"dark\"] .bgm-jimaku-pill-ok{background:rgba(74,222,128,.15);color:#86efac}.bgm-jimaku-others{display:flex;align-items:center;flex-wrap:wrap;gap:5px 8px;margin-top:10px;padding-top:8px;border-top:1px solid #e2e8f0;font-size:11.5px;color:#64748b}html[data-theme=\"dark\"] .bgm-jimaku-others{border-top-color:rgba(148,163,184,.2);color:#94a3b8}.bgm-jimaku-others a{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;background:rgba(27,110,194,.08);color:#1b6ec2;font-size:11.5px;text-decoration:none;transition:background .15s ease,color .15s ease}.bgm-jimaku-others a:hover{background:rgba(27,110,194,.16);text-decoration:none}html[data-theme=\"dark\"] .bgm-jimaku-others a{background:rgba(106,176,243,.12);color:#7cc0ff}html[data-theme=\"dark\"] .bgm-jimaku-others a:hover{background:rgba(106,176,243,.22)}.bgm-jiten-card .bgm-jimaku-others a{background:rgba(124,58,237,.08);color:#6d28d9}.bgm-jiten-card .bgm-jimaku-others a:hover{background:rgba(124,58,237,.16)}html[data-theme=\"dark\"] .bgm-jiten-card .bgm-jimaku-others a{background:rgba(167,139,250,.14);color:#c4b5fd}html[data-theme=\"dark\"] .bgm-jiten-card .bgm-jimaku-others a:hover{background:rgba(167,139,250,.24)}.bgm-jimaku-info-link{color:#1b6ec2;text-decoration:none;font-weight:500}.bgm-jimaku-info-link:hover{text-decoration:underline}.bgm-jiten-badge{display:inline-flex;align-items:center;gap:4px;margin-left:8px;padding:2px 9px;border-radius:999px;font-size:11.5px;font-weight:600;line-height:1.4;font-variant-numeric:tabular-nums;vertical-align:middle;text-decoration:none !important;background:transparent;color:#6d28d9 !important;border:1px solid rgba(124,58,237,.45);transition:background-color .15s ease,border-color .15s ease}.bgm-jiten-badge:hover{background:rgba(124,58,237,.1)}html[data-theme=\"dark\"] .bgm-jiten-badge{border-color:rgba(167,139,250,.45);color:#c4b5fd !important}html[data-theme=\"dark\"] .bgm-jiten-badge:hover{background:rgba(167,139,250,.14)}.bgm-jiten-card{margin:0 0 14px 0;padding:13px 16px;border-radius:12px;border:1px solid #e2e8f0;background:#fff;box-shadow:0 1px 3px rgba(15,23,42,.04);color:#1e293b;font-size:13px;line-height:1.5}html[data-theme=\"dark\"] .bgm-jiten-card{border-color:rgba(148,163,184,.2);background:#1b1f27;box-shadow:0 2px 8px rgba(0,0,0,.28);color:#e2e8f0}.bgm-jiten-tag-brand{display:inline-flex;align-items:center;gap:5px;padding:2px 8px;border-radius:6px;background:rgba(124,58,237,.1);color:#6d28d9;font-size:11px;font-weight:700;letter-spacing:.4px}.bgm-jiten-tag-brand::before{content:'';width:6px;height:6px;border-radius:50%;background:currentColor}html[data-theme=\"dark\"] .bgm-jiten-tag-brand{background:rgba(167,139,250,.16);color:#c4b5fd}.bgm-jiten-type-tag{display:inline-block;padding:1px 7px;border-radius:999px;font-size:11px;font-weight:600;border:1px solid #e2e8f0;color:#64748b}html[data-theme=\"dark\"] .bgm-jiten-type-tag{border-color:rgba(148,163,184,.24);color:#94a3b8}.bgm-jiten-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.bgm-jiten-btn{display:inline-flex;align-items:center;padding:4px 12px;border-radius:7px;background:#7c3aed;color:#fff !important;font-size:12px;font-weight:600;text-decoration:none !important;white-space:nowrap;transition:background .15s ease}.bgm-jiten-btn:hover{background:#6d28d9}.bgm-jiten-btn-sec{background:rgba(124,58,237,.1);color:#6d28d9 !important}.bgm-jiten-btn-sec:hover{background:rgba(124,58,237,.18)}html[data-theme=\"dark\"] .bgm-jiten-btn-sec{background:rgba(167,139,250,.16);color:#c4b5fd !important}html[data-theme=\"dark\"] .bgm-jiten-btn-sec:hover{background:rgba(167,139,250,.26)}.bgm-jiten-diff-row{margin-top:11px;padding-bottom:10px;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between;gap:10px 14px;flex-wrap:wrap}html[data-theme=\"dark\"] .bgm-jiten-diff-row{border-bottom-color:rgba(148,163,184,.18)}.bgm-jiten-diff-trigger{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap;padding:3px 9px 3px 3px;margin-left:-3px;border-radius:999px;cursor:help;transition:background .14s ease}.bgm-jiten-diff-trigger:hover,.bgm-jiten-diff-trigger:focus{background:rgba(148,163,184,.12);outline:none}.bgm-jiten-diff-meter{display:inline-flex;align-items:center;gap:3px}.bgm-jiten-diff-seg{width:18px;height:5px;border-radius:999px;background:rgba(148,163,184,.24)}.bgm-jiten-diff-seg.on{background:currentColor}.bgm-jiten-diff-seg.half{background:linear-gradient(90deg,currentColor 48%,rgba(148,163,184,.24) 48%)}.bgm-jiten-diff-score{font-size:12px;font-weight:700;font-variant-numeric:tabular-nums;color:#1e293b}html[data-theme=\"dark\"] .bgm-jiten-diff-score{color:#e2e8f0}.bgm-jiten-adj-mark{display:inline-block;font-size:10px;font-weight:800;margin-left:4px;vertical-align:1px}.bgm-jiten-adj-mark.up{color:#d97706}.bgm-jiten-adj-mark.down{color:#0d9488}.bgm-jiten-adj-mark.eq{color:#64748b}html[data-theme=\"dark\"] .bgm-jiten-adj-mark.up{color:#fbbf24}html[data-theme=\"dark\"] .bgm-jiten-adj-mark.down{color:#2dd4bf}html[data-theme=\"dark\"] .bgm-jiten-adj-mark.eq{color:#94a3b8}.bgm-jiten-sec-inline{display:flex;align-items:center;gap:6px 12px;font-size:12px;color:#64748b;flex-wrap:wrap;font-variant-numeric:tabular-nums}.bgm-jiten-sec-inline strong{color:#1e293b;font-weight:600;margin-left:3px}html[data-theme=\"dark\"] .bgm-jiten-sec-inline{color:#94a3b8}html[data-theme=\"dark\"] .bgm-jiten-sec-inline strong{color:#e2e8f0}.bgm-jiten-kpis{margin-top:10px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr))}@media (max-width:620px){.bgm-jiten-kpis{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 0}}.bgm-jiten-kpi{padding:2px 12px;border-right:1px solid #e2e8f0}.bgm-jiten-kpi:first-child{padding-left:0}.bgm-jiten-kpi:last-child{border-right:none}html[data-theme=\"dark\"] .bgm-jiten-kpi{border-right-color:rgba(148,163,184,.18)}.bgm-jiten-kpi-l{font-size:11px;color:#64748b;line-height:1.3}html[data-theme=\"dark\"] .bgm-jiten-kpi-l{color:#94a3b8}.bgm-jiten-kpi-v{font-size:15px;font-weight:700;font-variant-numeric:tabular-nums;color:#1e293b;margin-top:1px;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}html[data-theme=\"dark\"] .bgm-jiten-kpi-v{color:#f1f5f9}.bgm-jiten-kpi-s{font-size:11px;font-weight:500;color:#64748b;margin-left:3px}html[data-theme=\"dark\"] .bgm-jiten-kpi-s{color:#94a3b8}.bgm-jiten-foot{margin-top:10px;padding-top:8px;border-top:1px solid #e2e8f0;display:flex;align-items:center;gap:8px;flex-wrap:wrap}html[data-theme=\"dark\"] .bgm-jiten-foot{border-top-color:rgba(148,163,184,.18)}.bgm-jiten-foot .bgm-jiten-vol-toggle{margin-left:0}.bgm-jiten-diff-popover{position:fixed;z-index:99999;min-width:224px;max-width:280px;background:#fff;border:1px solid rgba(15,23,42,.13);border-radius:10px;padding:10px 12px;box-shadow:0 12px 28px -4px rgba(15,23,42,.16),0 4px 10px -2px rgba(15,23,42,.08);color:#1e293b;font-size:12px;line-height:1.45;font-variant-numeric:tabular-nums;opacity:0;transform:translateY(4px) scale(.985);pointer-events:none;transition:opacity .14s ease,transform .14s ease}.bgm-jiten-diff-popover.visible{opacity:1;transform:translateY(0) scale(1);pointer-events:auto}html[data-theme=\"dark\"] .bgm-jiten-diff-popover{background:#1e2330;border-color:rgba(148,163,184,.24);box-shadow:0 16px 36px -4px rgba(0,0,0,.55),0 4px 12px -2px rgba(0,0,0,.35);color:#e2e8f0}.bgm-jiten-pop-top{display:flex;align-items:baseline;justify-content:space-between;gap:8px;padding-bottom:7px;border-bottom:1px solid #e2e8f0}html[data-theme=\"dark\"] .bgm-jiten-pop-top{border-bottom-color:rgba(148,163,184,.2)}.bgm-jiten-pop-score{font-size:16px;font-weight:800;line-height:1.1}.bgm-jiten-pop-score span{font-size:11.5px;font-weight:600;color:#64748b}html[data-theme=\"dark\"] .bgm-jiten-pop-score span{color:#94a3b8}.bgm-jiten-pop-rows{margin-top:7px;display:flex;flex-direction:column;gap:5px}.bgm-jiten-pop-row{display:flex;align-items:center;justify-content:space-between;gap:10px}.bgm-jiten-pop-k{color:#64748b;font-size:11.5px;white-space:nowrap}html[data-theme=\"dark\"] .bgm-jiten-pop-k{color:#94a3b8}.bgm-jiten-pop-v{font-weight:600;display:inline-flex;align-items:center;gap:4px;white-space:nowrap}.bgm-jiten-pop-band{font-weight:500;color:#64748b;font-size:11px}html[data-theme=\"dark\"] .bgm-jiten-pop-band{color:#94a3b8}.bgm-jiten-pop-delta{display:inline-flex;align-items:center;padding:0 5px;border-radius:4px;font-size:11px;font-weight:700;line-height:1.45}.bgm-jiten-pop-delta.up{color:#d97706;background:rgba(217,119,6,.12)}.bgm-jiten-pop-delta.down{color:#0d9488;background:rgba(13,148,136,.12)}.bgm-jiten-pop-delta.eq{color:#64748b;background:rgba(100,116,139,.12)}html[data-theme=\"dark\"] .bgm-jiten-pop-delta.up{color:#fbbf24;background:rgba(251,191,36,.16)}html[data-theme=\"dark\"] .bgm-jiten-pop-delta.down{color:#2dd4bf;background:rgba(45,212,191,.16)}html[data-theme=\"dark\"] .bgm-jiten-pop-delta.eq{color:#94a3b8;background:rgba(148,163,184,.16)}.bgm-jiten-pop-votes{margin-top:7px;padding-top:6px;border-top:1px dashed #e2e8f0;font-size:11px;color:#64748b}html[data-theme=\"dark\"] .bgm-jiten-pop-votes{border-top-color:rgba(148,163,184,.2);color:#94a3b8}.bgm-jiten-diff-0{color:#15803d}.bgm-jiten-diff-1{color:#16a34a}.bgm-jiten-diff-2{color:#0891b2}.bgm-jiten-diff-3{color:#d97706}.bgm-jiten-diff-4{color:#dc2626}.bgm-jiten-diff-5{color:#991b1b}html[data-theme=\"dark\"] .bgm-jiten-diff-0{color:#86efac}html[data-theme=\"dark\"] .bgm-jiten-diff-1{color:#4ade80}html[data-theme=\"dark\"] .bgm-jiten-diff-2{color:#67e8f9}html[data-theme=\"dark\"] .bgm-jiten-diff-3{color:#fbbf24}html[data-theme=\"dark\"] .bgm-jiten-diff-4{color:#f87171}html[data-theme=\"dark\"] .bgm-jiten-diff-5{color:#fca5a5}.bgm-jiten-diff-pill{display:inline-flex;align-items:center;padding:1px 7px;border-radius:999px;font-size:11.5px;font-weight:600;font-variant-numeric:tabular-nums;background:rgba(124,58,237,.08)}.bgm-jiten-diff-pill.bgm-jiten-diff-0{background:rgba(21,128,61,.11)}.bgm-jiten-diff-pill.bgm-jiten-diff-1{background:rgba(22,163,74,.11)}.bgm-jiten-diff-pill.bgm-jiten-diff-2{background:rgba(8,145,178,.11)}.bgm-jiten-diff-pill.bgm-jiten-diff-3{background:rgba(217,119,6,.12)}.bgm-jiten-diff-pill.bgm-jiten-diff-4{background:rgba(220,38,38,.12)}.bgm-jiten-diff-pill.bgm-jiten-diff-5{background:rgba(153,27,27,.14)}html[data-theme=\"dark\"] .bgm-jiten-diff-pill.bgm-jiten-diff-0{background:rgba(134,239,172,.14)}html[data-theme=\"dark\"] .bgm-jiten-diff-pill.bgm-jiten-diff-1{background:rgba(74,222,128,.14)}html[data-theme=\"dark\"] .bgm-jiten-diff-pill.bgm-jiten-diff-2{background:rgba(103,232,249,.14)}html[data-theme=\"dark\"] .bgm-jiten-diff-pill.bgm-jiten-diff-3{background:rgba(251,191,36,.14)}html[data-theme=\"dark\"] .bgm-jiten-diff-pill.bgm-jiten-diff-4{background:rgba(248,113,113,.15)}html[data-theme=\"dark\"] .bgm-jiten-diff-pill.bgm-jiten-diff-5{background:rgba(252,165,165,.16)}.bgm-jiten-vol-toggle{display:inline-flex;align-items:center;gap:4px;margin-left:4px;padding:3px 10px;border-radius:999px;border:1px solid rgba(124,58,237,.28);background:rgba(124,58,237,.08);color:#6d28d9;font-size:11.5px;font-weight:600;cursor:pointer;transition:background .15s ease,border-color .15s ease}.bgm-jiten-vol-toggle:hover{background:rgba(124,58,237,.16);border-color:rgba(124,58,237,.42)}html[data-theme=\"dark\"] .bgm-jiten-vol-toggle{border-color:rgba(167,139,250,.36);background:rgba(167,139,250,.14);color:#c4b5fd}html[data-theme=\"dark\"] .bgm-jiten-vol-toggle:hover{background:rgba(167,139,250,.24)}.bgm-jiten-vols-panel{margin-top:10px}.bgm-jiten-vols-scroll{max-height:300px;overflow-y:auto;scrollbar-width:thin;border:1px solid rgba(124,58,237,.15);border-radius:9px;background:rgba(255,255,255,.9)}html[data-theme=\"dark\"] .bgm-jiten-vols-scroll{border-color:rgba(167,139,250,.2);background:rgba(15,12,24,.58)}.bgm-jiten-vols-table{width:100%;border-collapse:collapse;font-size:12px;font-variant-numeric:tabular-nums}.bgm-jiten-vols-table th,.bgm-jiten-vols-table td{padding:6px 10px;text-align:left;border-bottom:1px solid rgba(124,58,237,.08);white-space:nowrap}.bgm-jiten-vols-table th{position:sticky;top:0;background:#f3effc;color:#5b21b6;font-weight:600;font-size:11px;letter-spacing:.2px;z-index:1}html[data-theme=\"dark\"] .bgm-jiten-vols-table th{background:#2a2240;color:#c4b5fd}.bgm-jiten-vols-table tbody tr:nth-child(even){background:rgba(124,58,237,.025)}html[data-theme=\"dark\"] .bgm-jiten-vols-table tbody tr:nth-child(even){background:rgba(255,255,255,.02)}.bgm-jiten-vols-table tbody tr:hover{background:rgba(124,58,237,.075)}html[data-theme=\"dark\"] .bgm-jiten-vols-table tbody tr:hover{background:rgba(167,139,250,.12)}.bgm-jiten-vols-table td.num,.bgm-jiten-vols-table th.num{text-align:right;padding-left:14px;padding-right:14px}.bgm-jiten-vols-table td.center,.bgm-jiten-vols-table th.center{text-align:center}.bgm-jiten-vols-table tr.bgm-jiten-vol-current{background:rgba(124,58,237,.13) !important;font-weight:600}html[data-theme=\"dark\"] .bgm-jiten-vols-table tr.bgm-jiten-vol-current{background:rgba(167,139,250,.22) !important}.bgm-jiten-vols-table a{color:#6d28d9;text-decoration:none}.bgm-jiten-vols-table a:hover{text-decoration:underline}html[data-theme=\"dark\"] .bgm-jiten-vols-table a{color:#c4b5fd}.bgm-jiten-row-links{display:inline-flex;align-items:center;justify-content:center;gap:5px}.bgm-jiten-row-chip{display:inline-flex;align-items:center;padding:1px 7px;border-radius:5px;font-size:11px;font-weight:600;text-decoration:none !important;background:rgba(124,58,237,.1);color:#6d28d9 !important;transition:background .15s ease}.bgm-jiten-row-chip:hover{background:rgba(124,58,237,.2)}html[data-theme=\"dark\"] .bgm-jiten-row-chip{background:rgba(167,139,250,.16);color:#c4b5fd !important}html[data-theme=\"dark\"] .bgm-jiten-row-chip:hover{background:rgba(167,139,250,.28)}.bgm-jiten-vols-status{padding:8px 10px;font-size:12px;color:#627d98}html[data-theme=\"dark\"] .bgm-jiten-vols-status{color:#a5a0bd}.bgm-jiten-series-bar{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px 10px;margin-top:9px;padding:7px 10px;border-radius:7px;background:rgba(124,58,237,.06);border:1px solid rgba(124,58,237,.16);font-size:12px}html[data-theme=\"dark\"] .bgm-jiten-series-bar{background:rgba(167,139,250,.1);border-color:rgba(167,139,250,.22)}.bgm-jiten-series-info{display:flex;align-items:center;flex-wrap:wrap;gap:4px 10px}.bgm-jiten-series-metrics{color:#52606d;font-size:11px}html[data-theme=\"dark\"] .bgm-jiten-series-metrics{color:#b8b3cc}.bgm-jiten-cover-host{position:relative !important}.bgm-jiten-cover-badge{position:absolute;right:3px;bottom:3px;z-index:3;display:inline-flex;align-items:center;gap:3px;height:17px;max-width:calc(100% - 6px);padding:0 5px;box-sizing:border-box;border-radius:999px;font-size:10px;font-weight:600;line-height:1;font-variant-numeric:tabular-nums;letter-spacing:-0.01em;text-decoration:none !important;white-space:nowrap;overflow:hidden;cursor:pointer;background:rgba(15,23,42,.72);border:1px solid rgba(255,255,255,.16);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px);color:#f8fafc !important;box-shadow:0 1px 4px rgba(0,0,0,.25);transition:background-color .22s cubic-bezier(.22,1,.36,1),border-color .22s cubic-bezier(.22,1,.36,1),padding .22s cubic-bezier(.22,1,.36,1),border-radius .22s cubic-bezier(.22,1,.36,1)}.bgm-jiten-cover-badge-extra{display:inline-block;overflow:hidden;max-width:0;opacity:0;font-size:9.5px;font-weight:500;color:rgba(226,232,240,.9);transform:translateX(3px);transition:max-width .26s cubic-bezier(.22,1,.36,1),opacity .2s ease,margin-left .22s ease,transform .24s cubic-bezier(.22,1,.36,1)}.bgm-jiten-cover-card:hover .bgm-jiten-cover-badge,.bgm-jiten-cover-badge:hover,.bgm-jiten-cover-badge:focus-visible{padding:0 6px;border-radius:5px;background:rgba(15,23,42,.9);border-color:rgba(255,255,255,.26);color:#f8fafc !important}.bgm-jiten-cover-card:hover .bgm-jiten-cover-badge-extra,.bgm-jiten-cover-badge:hover .bgm-jiten-cover-badge-extra,.bgm-jiten-cover-badge:focus-visible .bgm-jiten-cover-badge-extra{max-width:48px;opacity:1;margin-left:2px;transform:translateX(0)}.bgm-jiten-cover-badge:hover{background:rgba(109,40,217,.92);border-color:rgba(196,181,253,.55);color:#fff !important}.bgm-jiten-cover-badge-dot{width:5px;height:5px;border-radius:50%;flex-shrink:0;background:#a78bfa}.bgm-jiten-cover-badge.bgm-jiten-diff-0 .bgm-jiten-cover-badge-dot{background:#4ade80}.bgm-jiten-cover-badge.bgm-jiten-diff-1 .bgm-jiten-cover-badge-dot{background:#22c55e}.bgm-jiten-cover-badge.bgm-jiten-diff-2 .bgm-jiten-cover-badge-dot{background:#38bdf8}.bgm-jiten-cover-badge.bgm-jiten-diff-3 .bgm-jiten-cover-badge-dot{background:#fbbf24}.bgm-jiten-cover-badge.bgm-jiten-diff-4 .bgm-jiten-cover-badge-dot{background:#f87171}.bgm-jiten-cover-badge.bgm-jiten-diff-5 .bgm-jiten-cover-badge-dot{background:#ef4444}.bgm-jiten-cover-badge.bgm-jiten-cover-badge-inline{position:static;display:inline-flex;margin:3px auto 0;max-width:75px}.bgm-jiten-vols-table a.bgm-jiten-bgm-link{background:rgba(27,110,194,.1);color:#1b6ec2 !important}.bgm-jiten-vols-table a.bgm-jiten-bgm-link:hover{background:rgba(27,110,194,.2)}html[data-theme=\"dark\"] .bgm-jiten-vols-table a.bgm-jiten-bgm-link{background:rgba(106,176,243,.16);color:#7cc0ff !important}html[data-theme=\"dark\"] .bgm-jiten-vols-table a.bgm-jiten-bgm-link:hover{background:rgba(106,176,243,.28)}.bgm-jiten-ep-tip{--ep-d-color:#7c3aed;--ep-d-text:#6d28d9;--ep-d-bg:rgba(124,58,237,.12);--ep-d-track:rgba(124,58,237,.2);display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:6px;padding-top:6px;min-height:25px;border-top:1px solid rgba(15,23,42,.1);font-size:11px;line-height:1;color:#64748b;font-variant-numeric:tabular-nums;box-sizing:border-box;position:relative}html[data-theme=\"dark\"] .bgm-jiten-ep-tip{border-top-color:rgba(148,163,184,.2);color:#94a3b8}.bgm-jiten-ep-tip.bgm-jiten-diff-0,.bgm-jiten-ep-tip.bgm-jiten-diff-1{--ep-d-color:#16a34a;--ep-d-text:#15803d;--ep-d-bg:rgba(22,163,74,.12);--ep-d-track:rgba(22,163,74,.2)}.bgm-jiten-ep-tip.bgm-jiten-diff-2{--ep-d-color:#0284c7;--ep-d-text:#0369a1;--ep-d-bg:rgba(2,132,199,.12);--ep-d-track:rgba(2,132,199,.2)}.bgm-jiten-ep-tip.bgm-jiten-diff-3{--ep-d-color:#d97706;--ep-d-text:#b45309;--ep-d-bg:rgba(217,119,6,.12);--ep-d-track:rgba(217,119,6,.2)}.bgm-jiten-ep-tip.bgm-jiten-diff-4{--ep-d-color:#ea580c;--ep-d-text:#c2410c;--ep-d-bg:rgba(234,88,12,.13);--ep-d-track:rgba(234,88,12,.22)}.bgm-jiten-ep-tip.bgm-jiten-diff-5{--ep-d-color:#dc2626;--ep-d-text:#b91c1c;--ep-d-bg:rgba(220,38,38,.13);--ep-d-track:rgba(220,38,38,.22)}html[data-theme=\"dark\"] .bgm-jiten-ep-tip.bgm-jiten-diff-0,html[data-theme=\"dark\"] .bgm-jiten-ep-tip.bgm-jiten-diff-1{--ep-d-color:#4ade80;--ep-d-text:#86efac;--ep-d-bg:rgba(74,222,128,.16);--ep-d-track:rgba(74,222,128,.22)}html[data-theme=\"dark\"] .bgm-jiten-ep-tip.bgm-jiten-diff-2{--ep-d-color:#38bdf8;--ep-d-text:#7dd3fc;--ep-d-bg:rgba(56,189,248,.16);--ep-d-track:rgba(56,189,248,.22)}html[data-theme=\"dark\"] .bgm-jiten-ep-tip.bgm-jiten-diff-3{--ep-d-color:#fbbf24;--ep-d-text:#fde68a;--ep-d-bg:rgba(251,191,36,.16);--ep-d-track:rgba(251,191,36,.22)}html[data-theme=\"dark\"] .bgm-jiten-ep-tip.bgm-jiten-diff-4{--ep-d-color:#fb923c;--ep-d-text:#fdba74;--ep-d-bg:rgba(251,146,60,.18);--ep-d-track:rgba(251,146,60,.24)}html[data-theme=\"dark\"] .bgm-jiten-ep-tip.bgm-jiten-diff-5{--ep-d-color:#f87171;--ep-d-text:#fca5a5;--ep-d-bg:rgba(248,113,113,.18);--ep-d-track:rgba(248,113,113,.24)}.bgm-jiten-ep-tip-left{display:inline-flex;align-items:center;gap:4px;flex-shrink:0;white-space:nowrap}.bgm-jiten-ep-ring{width:14px;height:14px;display:block;flex-shrink:0}.bgm-jiten-ep-ring-track{fill:none;stroke:var(--ep-d-track);stroke-width:1.8}.bgm-jiten-ep-ring-arc{fill:none;stroke:var(--ep-d-color);stroke-width:1.8;stroke-linecap:round}.bgm-jiten-ep-diff-text{font-size:11px;font-weight:700;color:var(--ep-d-text);line-height:1}.bgm-jiten-ep-tip-right{position:relative;flex:1;min-width:0;height:19px;display:flex;align-items:center;justify-content:flex-end;overflow:hidden}.bgm-jiten-ep-tip-metrics{display:inline-flex;align-items:center;justify-content:flex-end;gap:5px;white-space:nowrap;transition:opacity .18s ease,transform .2s cubic-bezier(.22,1,.36,1)}.bgm-jiten-ep-metric{display:inline-flex;align-items:baseline;gap:1px;white-space:nowrap;font-size:10.5px;color:#64748b}.bgm-jiten-ep-metric strong{font-weight:600;color:#1f2937;font-variant-numeric:tabular-nums}html[data-theme=\"dark\"] .bgm-jiten-ep-metric{color:#94a3b8}html[data-theme=\"dark\"] .bgm-jiten-ep-metric strong{color:#e5e7eb}.bgm-jiten-ep-tip-actions{position:absolute;right:0;display:inline-flex;align-items:center;gap:5px;opacity:0;transform:translateY(7px);pointer-events:none;transition:opacity .18s ease,transform .2s cubic-bezier(.22,1,.36,1)}.bgm-jiten-ep-tip:hover .bgm-jiten-ep-tip-metrics,.bgm-jiten-ep-tip:focus-within .bgm-jiten-ep-tip-metrics{opacity:0;transform:translateY(-7px)}.bgm-jiten-ep-tip:hover .bgm-jiten-ep-tip-actions,.bgm-jiten-ep-tip:focus-within .bgm-jiten-ep-tip-actions,.bgm-jiten-ep-tip.bgm-jiten-ep-tip-no-metrics .bgm-jiten-ep-tip-actions{opacity:1;transform:translateY(0);pointer-events:auto}.bgm-jiten-ep-tip a{display:inline-flex;align-items:center;height:18px;padding:0 6px;border-radius:999px;background:var(--ep-d-bg);color:var(--ep-d-text) !important;text-decoration:none !important;font-size:10px;font-weight:600;line-height:18px;white-space:nowrap;transition:filter .15s ease}.bgm-jiten-ep-tip a:hover{filter:brightness(.93);text-decoration:none !important}html[data-theme=\"dark\"] .bgm-jimaku-info-link{color:#6ab0f3}.bgm-jimaku-home-badge{display:inline-flex;align-items:center;gap:0;height:19px;margin-left:5px;padding:0 1px;box-sizing:border-box;border-radius:999px;border:1px solid transparent;background:transparent;color:#155699 !important;font-size:11px;font-weight:600;line-height:1;font-variant-numeric:tabular-nums;vertical-align:middle;text-decoration:none !important;white-space:nowrap;flex-shrink:0;cursor:pointer;transition:background-color .22s cubic-bezier(.22,1,.36,1),border-color .22s cubic-bezier(.22,1,.36,1),padding .22s cubic-bezier(.22,1,.36,1),gap .22s cubic-bezier(.22,1,.36,1),color .18s ease}.bgm-jimaku-home-ring{width:15px;height:15px;flex-shrink:0;display:block}.bgm-jimaku-home-ring-track{fill:none;stroke:rgba(27,110,194,.22);stroke-width:1.8}.bgm-jimaku-home-ring-arc{fill:none;stroke:#1b6ec2;stroke-width:1.8;stroke-linecap:round}.bgm-jimaku-home-ring-check{fill:none;stroke:#16a34a;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}.bgm-jimaku-home-badge-label{display:inline-block;overflow:hidden;max-width:0;opacity:0;white-space:nowrap;line-height:17px;transform:translateX(-3px);transition:max-width .26s cubic-bezier(.22,1,.36,1),opacity .2s ease,transform .24s cubic-bezier(.22,1,.36,1)}[data-bgm-jiten-sid]:hover .bgm-jimaku-home-badge,.bgm-jimaku-home-badge:hover,.bgm-jimaku-home-badge:focus-visible{gap:4px;padding:0 7px 0 3px;background:rgba(27,110,194,.1);border-color:rgba(27,110,194,.28);color:#155699 !important}[data-bgm-jiten-sid]:hover .bgm-jimaku-home-badge-label,.bgm-jimaku-home-badge:hover .bgm-jimaku-home-badge-label,.bgm-jimaku-home-badge:focus-visible .bgm-jimaku-home-badge-label{max-width:140px;opacity:1;transform:translateX(0)}.bgm-jimaku-home-badge:hover{background:rgba(27,110,194,.18);border-color:rgba(27,110,194,.45);color:#0f4680 !important}.bgm-jimaku-home-badge-full{color:#15803d !important}.bgm-jimaku-home-badge-full .bgm-jimaku-home-ring-track{stroke:rgba(22,163,74,.2)}.bgm-jimaku-home-badge-full .bgm-jimaku-home-ring-arc{stroke:#16a34a}.bgm-jimaku-home-badge-loading .bgm-jimaku-home-ring-arc{opacity:.72}[data-bgm-jiten-sid]:hover .bgm-jimaku-home-badge-full,.bgm-jimaku-home-badge-full:hover,.bgm-jimaku-home-badge-full:focus-visible{background:rgba(22,163,74,.1);border-color:rgba(22,163,74,.3);color:#15803d !important}.bgm-jimaku-home-badge-full:hover{background:rgba(22,163,74,.18);border-color:rgba(22,163,74,.48);color:#166534 !important}html[data-theme=\"dark\"] .bgm-jimaku-home-badge{background:transparent;border-color:transparent;color:#8cc4f8 !important}html[data-theme=\"dark\"] .bgm-jimaku-home-ring-track{stroke:rgba(106,176,243,.24)}html[data-theme=\"dark\"] .bgm-jimaku-home-ring-arc{stroke:#6ab0f3}html[data-theme=\"dark\"] [data-bgm-jiten-sid]:hover .bgm-jimaku-home-badge,html[data-theme=\"dark\"] .bgm-jimaku-home-badge:hover,html[data-theme=\"dark\"] .bgm-jimaku-home-badge:focus-visible{background:rgba(106,176,243,.14);border-color:rgba(106,176,243,.34);color:#8cc4f8 !important}html[data-theme=\"dark\"] .bgm-jimaku-home-badge:hover{background:rgba(106,176,243,.24);border-color:rgba(106,176,243,.54);color:#bfdbfe !important}html[data-theme=\"dark\"] .bgm-jimaku-home-badge-full{color:#86efac !important}html[data-theme=\"dark\"] .bgm-jimaku-home-badge-full .bgm-jimaku-home-ring-track{stroke:rgba(74,222,128,.22)}html[data-theme=\"dark\"] .bgm-jimaku-home-badge-full .bgm-jimaku-home-ring-arc,html[data-theme=\"dark\"] .bgm-jimaku-home-badge-full .bgm-jimaku-home-ring-check{stroke:#4ade80}html[data-theme=\"dark\"] [data-bgm-jiten-sid]:hover .bgm-jimaku-home-badge-full,html[data-theme=\"dark\"] .bgm-jimaku-home-badge-full:hover,html[data-theme=\"dark\"] .bgm-jimaku-home-badge-full:focus-visible{background:rgba(74,222,128,.14);border-color:rgba(74,222,128,.36);color:#86efac !important}html[data-theme=\"dark\"] .bgm-jimaku-home-badge-full:hover{background:rgba(74,222,128,.24);border-color:rgba(74,222,128,.56);color:#bbf7d0 !important}.bgm-ab-badge{display:inline-flex;align-items:center;gap:4px;margin-left:8px;padding:2px 9px;border-radius:999px;background:transparent;color:#c2410c !important;border:1px solid rgba(234,88,12,.45);font-size:11.5px;font-weight:600;line-height:1.4;font-variant-numeric:tabular-nums;text-decoration:none !important;vertical-align:middle;transition:background-color .15s ease,border-color .15s ease}.bgm-ab-badge:hover{background:rgba(234,88,12,.1)}html[data-theme=\"dark\"] .bgm-ab-badge{border-color:rgba(251,146,60,.45);color:#fdba74 !important}html[data-theme=\"dark\"] .bgm-ab-badge:hover{background:rgba(251,146,60,.14)}.bgm-ab-card{margin:0 0 14px 0;padding:13px 16px;border-radius:12px;border:1px solid #e2e8f0;background:#fff;box-shadow:0 1px 3px rgba(15,23,42,.04);font-size:13px;line-height:1.5}html[data-theme=\"dark\"] .bgm-ab-card{border-color:rgba(148,163,184,.2);background:#1b1f27;box-shadow:0 1px 4px rgba(0,0,0,.22)}.bgm-ab-top{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}.bgm-ab-title-wrap{display:flex;align-items:center;gap:8px;min-width:0;flex-wrap:wrap}.bgm-ab-brand{display:inline-flex;align-items:center;gap:5px;padding:2px 8px;border-radius:6px;background:rgba(217,119,6,.11);color:#b45309;font-size:11px;font-weight:700;letter-spacing:.3px;flex-shrink:0}.bgm-ab-brand::before{content:'';width:6px;height:6px;border-radius:50%;background:currentColor}html[data-theme=\"dark\"] .bgm-ab-brand{background:rgba(245,158,11,.16);color:#fbbf24}.bgm-ab-title{font-size:14px;font-weight:700;color:#1e293b;word-break:break-word}html[data-theme=\"dark\"] .bgm-ab-title{color:#e2e8f0}.bgm-ab-author{font-size:12px;color:#64748b}html[data-theme=\"dark\"] .bgm-ab-author{color:#94a3b8}.bgm-ab-actions{display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;flex-shrink:0}.bgm-ab-btn{display:inline-flex;align-items:center;padding:4px 12px;border-radius:7px;font-size:12px;font-weight:600;text-decoration:none !important;white-space:nowrap;transition:background .15s ease}.bgm-ab-btn-audible{background:#d97706;color:#fff !important}.bgm-ab-btn-audible:hover{background:#b45309}.bgm-ab-btn-abjp{padding:4px 11px;background:rgba(13,148,136,.11);color:#0d9488 !important}.bgm-ab-btn-abjp:hover{background:rgba(13,148,136,.2)}html[data-theme=\"dark\"] .bgm-ab-btn-abjp{background:rgba(45,212,191,.16);color:#2dd4bf !important}html[data-theme=\"dark\"] .bgm-ab-btn-abjp:hover{background:rgba(45,212,191,.24)}.bgm-ab-meta-bar{margin-top:10px;padding-top:9px;border-top:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}html[data-theme=\"dark\"] .bgm-ab-meta-bar{border-top-color:rgba(148,163,184,.2)}.bgm-ab-meta-items{display:flex;align-items:center;gap:8px 14px;flex-wrap:wrap;font-size:12px;color:#64748b;font-variant-numeric:tabular-nums}html[data-theme=\"dark\"] .bgm-ab-meta-items{color:#94a3b8}.bgm-ab-meta-items strong{color:#1e293b;font-weight:600;margin-left:3px}html[data-theme=\"dark\"] .bgm-ab-meta-items strong{color:#e2e8f0}.bgm-ab-meta-sep{color:#cbd5e1;margin:0 5px}html[data-theme=\"dark\"] .bgm-ab-meta-sep{color:rgba(148,163,184,.35)}.bgm-ab-hit-pill{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;background:rgba(21,128,61,.11);color:#15803d;font-size:11.5px;font-weight:700}html[data-theme=\"dark\"] .bgm-ab-hit-pill{background:rgba(74,222,128,.16);color:#4ade80}.bgm-ab-star{color:#f59e0b;margin-right:2px}html[data-theme=\"dark\"] .bgm-ab-star{color:#fbbf24}.bgm-ab-star-val{font-variant-numeric:tabular-nums;font-weight:600;color:#1e293b;white-space:nowrap}html[data-theme=\"dark\"] .bgm-ab-star-val{color:#e2e8f0}.bgm-ab-star-cnt{font-weight:400;color:#64748b;font-size:11px;margin-left:2px}html[data-theme=\"dark\"] .bgm-ab-star-cnt{color:#94a3b8}.bgm-ab-muted{color:#64748b}html[data-theme=\"dark\"] .bgm-ab-muted{color:#94a3b8}.bgm-ab-person-link{color:#1e293b !important;font-weight:600;text-decoration:none !important;border-bottom:1px dashed rgba(100,116,139,.45)}.bgm-ab-person-link:hover{color:#b45309 !important;border-bottom-color:currentColor}html[data-theme=\"dark\"] .bgm-ab-person-link{color:#e2e8f0 !important;border-bottom-color:rgba(148,163,184,.45)}html[data-theme=\"dark\"] .bgm-ab-person-link:hover{color:#fbbf24 !important}.bgm-ab-toggle{appearance:none;display:inline-flex;align-items:center;gap:4px;border:1px solid rgba(217,119,6,.34);background:transparent;color:#b45309;border-radius:999px;padding:3px 10px;font-size:11.5px;font-weight:600;cursor:pointer;white-space:nowrap;transition:background .15s ease}.bgm-ab-toggle:hover{background:rgba(217,119,6,.11)}html[data-theme=\"dark\"] .bgm-ab-toggle{border-color:rgba(245,158,11,.38);background:transparent;color:#fbbf24}html[data-theme=\"dark\"] .bgm-ab-toggle:hover{background:rgba(245,158,11,.16)}.bgm-ab-panel{margin-top:10px;max-height:290px;overflow-y:auto;border:1px solid #e2e8f0;border-radius:9px}html[data-theme=\"dark\"] .bgm-ab-panel{border-color:rgba(148,163,184,.2)}.bgm-ab-table{width:100%;border-collapse:collapse;font-size:12.5px;font-variant-numeric:tabular-nums}.bgm-ab-table th{position:sticky;top:0;background:#f8fafc;color:#64748b;font-size:11px;font-weight:600;padding:7px 12px;text-align:left;border-bottom:1px solid #e2e8f0;z-index:1;white-space:nowrap}html[data-theme=\"dark\"] .bgm-ab-table th{background:#232833;color:#94a3b8;border-bottom-color:rgba(148,163,184,.2)}.bgm-ab-table td{padding:8px 12px;text-align:left;border-bottom:1px solid #e2e8f0;vertical-align:middle}html[data-theme=\"dark\"] .bgm-ab-table td{border-bottom-color:rgba(148,163,184,.2)}.bgm-ab-table tbody tr:last-child td{border-bottom:none}.bgm-ab-table tbody tr:hover{background:#f8fafc}html[data-theme=\"dark\"] .bgm-ab-table tbody tr:hover{background:rgba(148,163,184,.08)}.bgm-ab-table th.center,.bgm-ab-table td.center{text-align:center}.bgm-ab-table th.num,.bgm-ab-table td.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.bgm-ab-table td.bgm-ab-narr-cell{white-space:normal;word-break:break-word;line-height:1.45}.bgm-ab-table tr.is-current-vol{background:rgba(217,119,6,.11)}.bgm-ab-table tr.is-current-vol td:first-child{box-shadow:inset 3px 0 0 #d97706}html[data-theme=\"dark\"] .bgm-ab-table tr.is-current-vol{background:rgba(245,158,11,.16)}html[data-theme=\"dark\"] .bgm-ab-table tr.is-current-vol td:first-child{box-shadow:inset 3px 0 0 #fbbf24}.bgm-ab-vol-num{display:inline-block;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;font-weight:600;padding:0 5px;border-radius:4px;background:#f8fafc;border:1px solid #e2e8f0;color:#64748b;margin-right:6px;vertical-align:middle}html[data-theme=\"dark\"] .bgm-ab-vol-num{background:#232833;border-color:rgba(148,163,184,.2);color:#94a3b8}.bgm-ab-current-tag{display:inline-flex;align-items:center;margin-right:5px;padding:0 5px;border-radius:4px;font-size:10px;font-weight:700;background:#d97706;color:#fff;white-space:nowrap;vertical-align:middle}.bgm-ab-link{color:#1e293b !important;font-weight:500;text-decoration:none !important}.bgm-ab-link:hover{color:#b45309 !important;text-decoration:underline !important}html[data-theme=\"dark\"] .bgm-ab-link{color:#e2e8f0 !important}html[data-theme=\"dark\"] .bgm-ab-link:hover{color:#fbbf24 !important}.bgm-ab-plat-tag{display:inline-flex;align-items:center;padding:1px 7px;border-radius:5px;font-size:11px;font-weight:600;white-space:nowrap}.bgm-ab-plat-audible{background:rgba(217,119,6,.11);color:#b45309}.bgm-ab-plat-abjp{background:rgba(13,148,136,.11);color:#0d9488}html[data-theme=\"dark\"] .bgm-ab-plat-audible{background:rgba(245,158,11,.16);color:#fbbf24}html[data-theme=\"dark\"] .bgm-ab-plat-abjp{background:rgba(45,212,191,.16);color:#2dd4bf}.bgm-ab-unlimited-tag{display:inline-flex;align-items:center;margin-left:4px;padding:0 5px;border-radius:4px;font-size:10px;font-weight:600;background:rgba(22,163,74,.13);color:#15803d;white-space:nowrap}html[data-theme=\"dark\"] .bgm-ab-unlimited-tag{background:rgba(74,222,128,.18);color:#86efac}";
  function injectStyle() {
    if (document.getElementById('bgm-jimaku-style')) return;
    const style = document.createElement('style');
    style.id = 'bgm-jimaku-style';
    style.textContent = INLINE_CSS;
    document.head.appendChild(style);
  }

  const CATALOG_CACHE_KEY = 'bgm_jimaku_catalog_v3';
  const CATALOG_TTL_MS = 24 * 60 * 60 * 1000; // 目录缓存 24 小时
  const ANILIST_CACHE_PREFIX = 'bgm_anilist_titles_v4_';
  const ANILIST_REL_CACHE_PREFIX = 'bgm_anilist_rel_v2_';
  const ENTRY_CACHE_PREFIX = 'bgm_jimaku_entry_v7_';
  const ENTRY_TTL_MS = 6 * 60 * 60 * 1000; // 字幕详情缓存 6 小时
  const MATCH_CACHE_PREFIX = 'bgm_jimaku_match_v2_';
  const MATCH_TTL_MS = 24 * 60 * 60 * 1000; // 单条目匹配结果缓存 24 小时
  const JITEN_CACHE_PREFIX = 'bgm_jiten_deck_v16_';
  const JITEN_SUBDECKS_CACHE_PREFIX = 'bgm_jiten_subdecks_v2_';
  const JITEN_TTL_MS = 12 * 60 * 60 * 1000; // Jiten 条目信息缓存 12 小时
  const AUDIOBOOK_CACHE_PREFIX = 'bgm_audiobook_v5_';
  const AUDIOBOOK_TTL_MS = 12 * 60 * 60 * 1000; // 有声书匹配缓存 12 小时
  const BGM_PERSON_CACHE_PREFIX = 'bgm_person_lookup_v1_';
  const BGM_PERSON_TTL_MS = 30 * 24 * 60 * 60 * 1000; // Bangumi 人物条目反查缓存 30 天
  const AUDIBLE_API_BASE = 'https://api.audible.co.jp/1.0/catalog/products';
  const AUDIBLE_WEB_BASE = 'https://www.audible.co.jp';
  const AUDIOBOOK_JP_BASE = 'https://audiobook.jp';
  const DISPLAY_LANG_KEY = 'bgm_jimaku_display_lang_v1'; // 'jp' | 'romaji'
  const MIN_CATALOG_COUNT = 150;

  function getDisplayLang() {
    return storeGet(DISPLAY_LANG_KEY, 'jp') === 'romaji' ? 'romaji' : 'jp';
  }

  function setDisplayLang(lang) {
    storeSet(DISPLAY_LANG_KEY, lang === 'romaji' ? 'romaji' : 'jp');
  }

  function memoizeStr(fn, limit = 2000) {
    const cache = new Map();
    return (str) => {
      const key = str == null ? '' : String(str);
      if (cache.has(key)) return cache.get(key);
      const val = fn(key);
      if (cache.size >= limit) cache.clear();
      cache.set(key, val);
      return val;
    };
  }

  function getFreshCache(key, ttl) {
    const saved = storeGet(key, null);
    return saved && Date.now() - (saved.ts || 0) < ttl ? saved : null;
  }

  function setFreshCache(key, data) {
    storeSet(key, { ts: Date.now(), ...data });
  }

  const inFlightGet = new Map();
  function httpReq(opts) {
    const method = (opts.method || 'GET').toUpperCase();
    const dedupeKey = method === 'GET' ? opts.url : '';
    if (dedupeKey && inFlightGet.has(dedupeKey)) return inFlightGet.get(dedupeKey);
    const p = new Promise((resolve, reject) => {
      rawRequest({
        method,
        url: opts.url,
        headers: opts.headers || {},
        data: opts.data,
        timeout: opts.timeout || 15000,
        onload: resolve,
        onerror: () => reject(new Error('网络请求失败')),
        ontimeout: () => reject(new Error('请求超时'))
      });
    });
    if (dedupeKey) {
      inFlightGet.set(dedupeKey, p);
      const cleanup = () => inFlightGet.delete(dedupeKey);
      p.then(cleanup, cleanup);
    }
    return p;
  }

  async function httpGetText(url, timeout = 15000, headers = {}) {
    const resp = await httpReq({ url, timeout, headers });
    if (resp.status < 200 || resp.status >= 300) throw new Error(`HTTP ${resp.status}`);
    return resp.responseText || '';
  }

  async function httpGetJson(url, timeout = 12000, fallback = null) {
    try {
      const text = await httpGetText(url, timeout, { Accept: 'application/json' });
      return JSON.parse(text || '{}') || fallback;
    } catch {
      return fallback;
    }
  }

  function el(tag, cls = '', text = '', attrs = null) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== '' && text != null) node.textContent = text;
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v == null || v === false) continue;
        if (k === 'dataset') Object.assign(node.dataset, v);
        else if (k === 'title' || k === 'href' || k === 'type' || k === 'tabIndex' || k === 'id') node[k] = v;
        else node.setAttribute(k, String(v));
      }
    }
    return node;
  }

  function extLink(href, text, cls = '', title = '') {
    const a = el('a', cls, text, { href, title: title || null });
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    return a;
  }

  function insertInMainCol(card, afterSel) {
    const mainCol = document.querySelector('#columnSubjectHomeB');
    if (!mainCol) return;
    const anchor = afterSel ? mainCol.querySelector(afterSel) : null;
    if (anchor && anchor.nextSibling) mainCol.insertBefore(card, anchor.nextSibling);
    else if (anchor) mainCol.appendChild(card);
    else mainCol.insertBefore(card, mainCol.firstChild);
  }

  const UNICODE_ROMAN_MAP = { 'Ⅱ': 2, 'Ⅲ': 3, 'Ⅳ': 4, 'Ⅴ': 5, 'Ⅵ': 6, 'Ⅶ': 7, 'Ⅷ': 8 };
  const CN_SEASON_MAP = { '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9, '十': 10 };
  const ASCII_ROMAN_MAP = { II: 2, III: 3, IV: 4 };
  const CJK_4_RE = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]{4,}/;
  const ANILIST_URL_RE = /anilist\.co\/anime\/(\d+)/i;
  const EXPLICIT_EP_PATTERNS = [
    /s(?!00\b)\d{1,2}\s*e0*(\d{1,3})(?!\d)/i,
    /[#＃]\s*0*(\d{1,3})(?!\d)/,
    /\b(?:ep?\.?|episode)\s*0*(\d{1,3})(?!\d)/i,
    /第\s*0*(\d{1,3})\s*[話话集回]/,
    /\s-\s+0*(\d{1,3})(?:v\d)?(?:\s|\[|\(|$)/
  ];

  // 1. 判断 Bangumi 条目分类（动画显示 Jimaku + Jiten；漫画/小说/游戏/三次元显示 Jiten）
  function getSubjectCategory() {
    const activeNav = document.querySelector('#navMenuNeue a.focus');
    const navHref = activeNav ? (activeNav.getAttribute('href') || '') : '';
    const headerSubject = document.querySelector('#headerSubject');
    const headerTypeof = headerSubject ? (headerSubject.getAttribute('typeof') || '') : '';
    const typeTagText = Array.from(document.querySelectorAll('#headerSubject h1.nameSingle small.grey, h1.nameSingle small.grey'))
      .map((el) => (el.textContent || '').trim())
      .filter(Boolean)
      .join(' ');
    const infoText = (document.querySelector('#infobox')?.textContent || '').slice(0, 600);

    let kind = null;
    if (/(?:^|\/)anime(?:\/|$|\?)/.test(navHref)) kind = 'anime';
    else if (/(?:^|\/)book(?:\/|$|\?)/.test(navHref)) kind = 'book';
    else if (/(?:^|\/)game(?:\/|$|\?)/.test(navHref)) kind = 'game';
    else if (/(?:^|\/)real(?:\/|$|\?)/.test(navHref)) kind = 'real';
    else if (/(?:^|\/)music(?:\/|$|\?)/.test(navHref)) kind = 'music';
    else if (/v:Game/i.test(headerTypeof)) kind = 'game';
    else if (/v:Book/i.test(headerTypeof)) kind = 'book';
    else if (/TV|OVA|OAD|剧场版|WEB|动画|Animation/i.test(typeTagText)) kind = 'anime';
    else if (/漫画|小说|画集|绘本|书籍|Book|Manga|Novel/i.test(typeTagText)) kind = 'book';
    else if (/游戏|Game|VN|ADV|AVG|Galgame|视觉小说|RPG|SLG|ACT/i.test(typeTagText)) kind = 'game';
    else if (/日剧|美剧|电视剧|电影|三次元|Drama/i.test(typeTagText)) kind = 'real';

    if (kind === 'anime') {
      return { kind: 'anime', isAnime: true, preferredMediaTypes: [1, 3], allowedMediaTypes: [1, 3] };
    }
    if (kind === 'book') {
      const isNovel = /小说|軽小説|轻小说|文库|文庫|Web小说|Novel/i.test(typeTagText + ' ' + infoText);
      const isManga = !isNovel && /漫画|コミック|Manga|画集|绘本/i.test(typeTagText);
      return {
        kind: 'book',
        isAnime: false,
        isNovel,
        isManga,
        preferredMediaTypes: isNovel ? [4, 8, 5, 9] : [9, 4, 8, 5],
        allowedMediaTypes: [9, 4, 8, 5]
      };
    }
    if (kind === 'game') {
      return { kind: 'game', isAnime: false, preferredMediaTypes: [7, 6], allowedMediaTypes: [7, 6] };
    }
    if (kind === 'real') {
      return { kind: 'real', isAnime: false, preferredMediaTypes: [2, 3], allowedMediaTypes: [2, 3] };
    }
    return null;
  }

  const SUBJECT_CATEGORY = IS_HOME ? null : getSubjectCategory();
  if (!IS_HOME && !SUBJECT_CATEGORY) return;

  // 2. 标题清洗与变体生成
  const SUFFIX_PATTERNS = [
    /\s*(?:the\s+animation|animation|tv\s+series|tv\s+anime|anime|ova|oad|ona|specials?)\s*$/i,
    /\s*(?:season\s*\d+|\d+(?:st|nd|rd|th)\s+(?:season|cour)|part\s*\d+|cour\s*\d+)\s*$/i,
    /\s*(?:第\s*\d+\s*(?:クール|期|部|章|シーズン|巻|卷)|\d+\s*年目)\s*$/,
    /\s*(?:シリーズ|系列|series|小说版|小説版|漫画版|コミック版|ノベル版|文庫版|完全版|新装版|愛蔵版)\s*$/i,
    /\s*(?:vol\.?\s*\d+|[（(]\s*\d+\s*[)）])\s*$/i,
    /\s*(?:劇場版|映画|短編|特別編|総集編)\s*$/,
    /\s*[（(][^）)]*(?:animation|tv|ova|oad|movie|film|season|series|版|編|作|系列)[^）)]*[)）]\s*$/i
  ];

  const detectSeasonOrPart = memoizeStr((raw) => {
    if (!raw) return null;
    const uRoman = raw.match(/[ⅡⅢⅣⅤⅥⅦⅧ]/);
    if (uRoman && UNICODE_ROMAN_MAP[uRoman[0]]) return UNICODE_ROMAN_MAP[uRoman[0]];
    const s = raw.normalize('NFKC');
    if (/(?:final\s+season|the\s+final\b|ファイナル\s*シーズン|最終章)/i.test(s)) return 'final';
    const m = s.match(/(?:season\s*|part\s*|cour\s*|第\s*)(\d+)(?:\s*(?:クール|期|季|部|シーズン))?|(\d+)(?:st|nd|rd|th)\s+(?:season|cour)|(?<![\d.])(\d{1,2})\s*(?:期|クール|シーズン)|(?:^|\s)s([2-9])(?=$|\s)/i);
    if (m) {
      const n = Number(m[1] || m[2] || m[3] || m[4]);
      if (n >= 2 && n <= 20) return n;
    }
    const cnM = s.match(/第\s*([二三四五六七八九十])\s*(?:季|期|部|クール|シーズン)/);
    if (cnM && CN_SEASON_MAP[cnM[1]]) return CN_SEASON_MAP[cnM[1]];
    const aRoman = s.match(/(?<![A-Za-z])(III|II|IV)(?![A-Za-z])/);
    if (aRoman && ASCII_ROMAN_MAP[aRoman[1]]) return ASCII_ROMAN_MAP[aRoman[1]];
    return null;
  });

  function generateCoreVariants(raw) {
    const variants = new Set();
    const base = (raw || '').normalize('NFKC').trim().replace(/\s+/g, ' ');
    if (!base) return [];

    variants.add(base);

    let cur = base;
    for (let i = 0; i < 3; i++) {
      let changed = false;
      for (const re of SUFFIX_PATTERNS) {
        const next = cur.replace(re, '').trim();
        if (next && next !== cur && next.length >= 2) {
          variants.add(next);
          cur = next;
          changed = true;
        }
      }
      if (!changed) break;
    }

    const jpPrefix = cur.match(/^([\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fffー・\s]{3,}?)\s+[A-Za-z][A-Za-z0-9\s:：\-!'’&]*$/);
    if (jpPrefix && jpPrefix[1].trim().length >= 3) {
      variants.add(jpPrefix[1].trim());
    }

    const colonParts = cur.split(/\s*[:：]\s*|\s+[-－–—]\s+/);
    if (colonParts.length >= 2) {
      const head = colonParts[0].trim();
      const hasCjk = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]/.test(head);
      if ((hasCjk && head.length >= 4) || (!hasCjk && head.length >= 8 && /\s/.test(head))) {
        variants.add(head);
      }
    }

    return Array.from(variants);
  }

  function extractBangumiTitles() {
    const titles = [];
    const seen = new Set();

    const addWithVariants = (raw, priority) => {
      const variants = generateCoreVariants(raw);
      variants.forEach((v, idx) => {
        const key = v.toLowerCase();
        if (key.length < 2 || seen.has(key)) return;
        seen.add(key);
        titles.push({
          text: v,
          priority: idx === 0 ? priority : Math.max(2, priority - 4),
          isVariant: idx > 0
        });
      });
    };

    const h1Link = document.querySelector('#headerSubject h1.nameSingle a, h1.nameSingle a');
    const primaryTitle = h1Link ? (h1Link.textContent || '').trim() : '';
    if (primaryTitle) addWithVariants(primaryTitle, 12);
    if (h1Link && h1Link.title) addWithVariants(h1Link.title, 10);

    document.querySelectorAll('#infobox li').forEach((li) => {
      const tipEl = li.querySelector('span.tip');
      if (!tipEl) return;
      const label = (tipEl.textContent || '').trim();
      if (/^(别名|英文名|日文名|原名)/.test(label)) {
        const clone = li.cloneNode(true);
        clone.querySelectorAll('span.tip').forEach((el) => el.remove());
        addWithVariants(clone.textContent, 8);
      }
    });

    return { primaryTitle, titles };
  }

  function extractBangumiAnimeMeta() {
    const rel = extractBangumiReleaseDate();
    const year = rel && rel.year ? Number(rel.year) : null;
    const typeTagText = Array.from(document.querySelectorAll('#headerSubject h1.nameSingle small.grey, h1.nameSingle small.grey'))
      .map((el) => (el.textContent || '').trim())
      .filter(Boolean)
      .join(' ');
    let format = null;
    if (/\bTV\b/i.test(typeTagText)) format = 'TV';
    else if (/剧场版|劇場版|Movie|Film/i.test(typeTagText)) format = 'MOVIE';
    else if (/\bOVA\b|\bOAD\b/i.test(typeTagText)) format = 'OVA';
    else if (/\bWEB\b|\bONA\b/i.test(typeTagText)) format = 'ONA';
    else if (/\bSP\b|特别篇|特別編|Special/i.test(typeTagText)) format = 'SPECIAL';
    return { year: Number.isFinite(year) ? year : null, format };
  }

  function hasLatinTitle(titles) {
    return titles.some((t) => /[A-Za-z]{4,}/.test(t.text) && !/[\u3040-\u30ff\u4e00-\u9fff]/.test(t.text));
  }

  // 3. 通过 AniList GraphQL 免费接口补全罗马音/英文名（支持单条与 8 合 1 批量查询 + 429 自动退避重试）
  function extractAniListMediaTitles(media) {
    if (!media) return [];
    const out = [];
    if (media.title) {
      if (media.title.romaji) out.push(media.title.romaji);
      if (media.title.english) out.push(media.title.english);
      if (media.title.native) out.push(media.title.native);
    }
    if (Array.isArray(media.synonyms)) {
      media.synonyms.forEach((s) => {
        if (typeof s === 'string' && s.trim()) out.push(s.trim());
      });
    }
    return Array.from(new Set(out));
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function postAniListGraphQL(query, variables, retryLeft = 2) {
    try {
      const resp = await httpReq({
        method: 'POST',
        url: 'https://graphql.anilist.co',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        data: JSON.stringify({ query, variables }),
        timeout: 12000
      });
      if (resp.status === 429 && retryLeft > 0) {
        const retryM = (resp.responseHeaders || '').match(/retry-after:\s*(\d+)/i);
        await sleep((retryM ? Math.min(Number(retryM[1]), 6) : 2) * 1000);
        return postAniListGraphQL(query, variables, retryLeft - 1);
      }
      const json = JSON.parse(resp.responseText || '{}');
      return (json && json.data) || null;
    } catch {
      return null;
    }
  }

  async function fetchJitenRomajiFallback(searchTitle) {
    if (!searchTitle || searchTitle.length < 2) return [];
    try {
      const list = await queryJitenApi(searchTitle);
      if (!Array.isArray(list) || list.length === 0) return [];
      const qStrict = normalizeStrict(searchTitle);
      const animeList = list.filter((d) => d && (d.mediaType === 1 || d.mediaType === 3));
      const pool = animeList.length > 0 ? animeList : list;
      let best = null;
      for (const d of pool) {
        const cands = [d.originalTitle, d.romajiTitle, d.englishTitle].filter(Boolean);
        if (cands.some((c) => normalizeStrict(c) === qStrict)) {
          best = d;
          break;
        }
      }
      if (!best) best = pool[0];
      if (!best) return [];
      const out = [];
      if (best.romajiTitle) out.push(best.romajiTitle);
      if (best.englishTitle) out.push(best.englishTitle);
      if (best.originalTitle) out.push(best.originalTitle);
      if (Array.isArray(best.aliases)) {
        best.aliases.forEach((a) => {
          if (typeof a === 'string' && a.trim()) out.push(a.trim());
        });
      }
      return Array.from(new Set(out));
    } catch {
      return [];
    }
  }

  const tokenizeTitle = memoizeStr(function tokenizeTitle(str) {
    const loose = normalizeLoose(str);
    if (!loose) return [];
    return loose.split(/\s+/).filter(Boolean);
  });

  function computeTokenOverlap(tokensA, tokensB) {
    if (!tokensA || !tokensB || tokensA.length === 0 || tokensB.length === 0) return 0;
    const setA = new Set(tokensA);
    const setB = new Set(tokensB);
    let inter = 0;
    for (const t of setA) {
      if (setB.has(t)) inter++;
    }
    if (inter === 0) return 0;
    return (2 * inter) / (setA.size + setB.size);
  }

  function selectBestAniListMedia(mediaList, searchTitle, hint = null) {
    if (!Array.isArray(mediaList) || mediaList.length === 0) return null;
    if (mediaList.length === 1) return mediaList[0];

    const qStrict = normalizeStrict(searchTitle);
    const qTokens = tokenizeTitle(searchTitle);
    const desiredPart = detectSeasonOrPart(searchTitle);
    const hintYear = hint && Number.isFinite(hint.year) ? hint.year : null;
    const hintFormat = hint && hint.format ? String(hint.format).toUpperCase() : null;
    const extraStricts = new Set();
    if (hint && Array.isArray(hint.bgmTitles)) {
      hint.bgmTitles.forEach((t) => {
        if (t && !t.isVariant && t.text) {
          const s = normalizeStrict(t.text);
          if (s.length >= 2) extraStricts.add(s);
        }
      });
    }

    let bestMedia = mediaList[0];
    let bestScore = -Infinity;

    for (let idx = 0; idx < mediaList.length; idx++) {
      const m = mediaList[idx];
      if (!m) continue;
      const t = m.title || {};
      const nativeStr = (t.native || '').trim();
      const romajiStr = (t.romaji || '').trim();
      const englishStr = (t.english || '').trim();
      const syns = Array.isArray(m.synonyms) ? m.synonyms.filter((s) => typeof s === 'string' && s.trim()) : [];

      let titleScore = 0;
      const checkField = (raw, exactPts) => {
        if (!raw) return;
        const ts = normalizeStrict(raw);
        if (!ts) return;
        if (qStrict && ts === qStrict) {
          titleScore = Math.max(titleScore, exactPts);
        } else if (extraStricts.has(ts)) {
          titleScore = Math.max(titleScore, exactPts - 10);
        } else if (qStrict && qStrict.length >= 4 && (ts.includes(qStrict) || qStrict.includes(ts))) {
          const ratio = Math.min(ts.length, qStrict.length) / Math.max(ts.length, qStrict.length);
          if (ratio >= 0.45) {
            titleScore = Math.max(titleScore, Math.round(18 + ratio * 22));
          }
        } else if (qTokens.length >= 2) {
          const ov = computeTokenOverlap(qTokens, tokenizeTitle(raw));
          if (ov >= 0.5) {
            titleScore = Math.max(titleScore, Math.round(ov * 20));
          }
        }
      };

      checkField(nativeStr, 65);
      checkField(romajiStr, 55);
      checkField(englishStr, 55);
      syns.forEach((s) => checkField(s, 40));

      let score = titleScore - idx * 1.5;

      const candPart = detectSeasonOrPart(`${nativeStr} ${romajiStr} ${englishStr}`);
      if (desiredPart != null) {
        if (candPart === desiredPart) score += 25;
        else if (candPart != null && candPart !== desiredPart) score -= 35;
        else score -= 10;
      } else if (candPart != null) {
        score -= 15;
      }

      if (hintYear != null) {
        const mediaYear = Number(m.seasonYear || (m.startDate && m.startDate.year) || 0) || null;
        if (mediaYear) {
          const diff = Math.abs(mediaYear - hintYear);
          if (diff === 0) score += 50;
          else if (diff === 1) score += 15;
          else if (diff <= 3) score -= 25;
          else score -= 50;
        }
      }

      if (hintFormat) {
        const mf = m.format ? String(m.format).toUpperCase() : null;
        if (mf) {
          const formatMatch = mf === hintFormat || (hintFormat === 'TV' && mf === 'TV_SHORT');
          score += formatMatch ? 35 : -30;
        }
      }

      if (score > bestScore) {
        bestScore = score;
        bestMedia = m;
      }
    }

    return bestMedia;
  }

  async function fetchAniListTitles(searchTitle, subjectId = SUBJECT_ID, hint = null, forceRefresh = false) {
    const cacheKey = ANILIST_CACHE_PREFIX + (subjectId || searchTitle);
    if (!forceRefresh) {
      const cached = storeGet(cacheKey, null);
      if (cached && Array.isArray(cached.titles) && cached.titles.length > 0) {
        return { titles: cached.titles, anilistId: cached.anilistId || null };
      }
    }

    const query = `
      query ($search: String) {
        Page(perPage: 10) {
          media(search: $search, type: ANIME) {
            id
            seasonYear
            startDate { year }
            format
            title { romaji english native }
            synonyms
          }
        }
      }
    `;

    const data = await postAniListGraphQL(query, { search: searchTitle });
    const mediaList = data && data.Page && Array.isArray(data.Page.media) ? data.Page.media : [];
    const media = selectBestAniListMedia(mediaList, searchTitle, hint);
    const anilistId = media && Number.isFinite(Number(media.id)) ? Number(media.id) : null;
    let unique = extractAniListMediaTitles(media);
    if (unique.length === 0) {
      unique = await fetchJitenRomajiFallback(searchTitle);
    }
    if (unique.length > 0 || anilistId) {
      storeSet(cacheKey, { ts: Date.now(), titles: unique, anilistId });
    }
    return { titles: unique, anilistId };
  }

  async function fetchAniListRelatedJimaku(primaryTitle, topMatch, catalog, subjectId, forceRefresh = false, anilistId = null) {
    const cacheKey = subjectId ? ANILIST_REL_CACHE_PREFIX + subjectId : null;
    if (!forceRefresh && cacheKey) {
      const saved = storeGet(cacheKey, null);
      if (saved && Array.isArray(saved.items) && Date.now() - (saved.ts || 0) < MATCH_TTL_MS) {
        return saved.items;
      }
    }

    const searchTitle = (topMatch && topMatch.title) || primaryTitle || '';
    if ((!searchTitle && !anilistId) || !Array.isArray(catalog) || catalog.length === 0) return [];

    let media = null;
    if (anilistId) {
      const idQuery = `
        query ($id: Int) {
          Media(id: $id, type: ANIME) {
            relations {
              edges {
                relationType(version: 2)
                node {
                  type
                  title { romaji english native }
                }
              }
            }
          }
        }
      `;
      const idData = await postAniListGraphQL(idQuery, { id: Number(anilistId) });
      media = idData && idData.Media ? idData.Media : null;
    }
    if (!media && searchTitle) {
      const query = `
        query ($search: String) {
          Page(perPage: 1) {
            media(search: $search, type: ANIME) {
              relations {
                edges {
                  relationType(version: 2)
                  node {
                    type
                    title { romaji english native }
                  }
                }
              }
            }
          }
        }
      `;
      const data = await postAniListGraphQL(query, { search: searchTitle });
      media = data && data.Page && Array.isArray(data.Page.media) ? data.Page.media[0] : null;
    }
    const edges = media && media.relations && Array.isArray(media.relations.edges) ? media.relations.edges : [];
    if (edges.length === 0) return [];

    const allowedTypes = new Set(['PREQUEL', 'SEQUEL', 'SIDE_STORY', 'SPIN_OFF', 'ALTERNATIVE', 'PARENT', 'SUMMARY', 'CHARACTER']);
    const seenHref = new Set(topMatch && topMatch.href ? [topMatch.href] : []);
    const related = [];

    for (const edge of edges) {
      const node = edge && edge.node;
      if (!node || node.type !== 'ANIME') continue;
      if (edge.relationType && !allowedTypes.has(edge.relationType)) continue;
      const t = node.title || {};
      const nodeTitles = [];
      const seenT = new Set();
      [t.romaji, t.english, t.native].forEach((raw, idx) => {
        if (typeof raw !== 'string' || raw.trim().length < 2) return;
        const clean = raw.trim();
        const k = clean.toLowerCase();
        if (seenT.has(k)) return;
        seenT.add(k);
        nodeTitles.push({ text: clean, priority: idx === 0 ? 10 : 8, isVariant: false });
      });
      if (nodeTitles.length === 0) continue;

      const part = detectSeasonOrPart(`${t.romaji || ''} ${t.english || ''} ${t.native || ''}`);
      const hits = matchCatalog(nodeTitles, catalog, part);
      const best = hits && hits[0];
      if (!best || best.score < 88 || seenHref.has(best.href)) continue;

      seenHref.add(best.href);
      related.push({
        href: best.href,
        title: best.title,
        jpTitle: (t.native || '').trim()
      });
      if (related.length >= 12) break;
    }

    if (cacheKey) {
      storeSet(cacheKey, { ts: Date.now(), items: related });
    }
    return related;
  }

  async function fetchAniListTitlesBatch(items, forceRefresh = false) {
    const resultMap = new Map();
    const pending = [];

    for (const item of items) {
      if (!item || !item.search) continue;
      const cacheKey = ANILIST_CACHE_PREFIX + item.key;
      if (!forceRefresh) {
        const cached = storeGet(cacheKey, null);
        if (cached && Array.isArray(cached.titles) && cached.titles.length > 0) {
          resultMap.set(item.key, { titles: cached.titles, anilistId: cached.anilistId || null });
          continue;
        }
      }
      pending.push({ key: item.key, search: item.search, hint: item.hint || null, cacheKey });
    }

    const CHUNK_SIZE = 5;
    for (let i = 0; i < pending.length; i += CHUNK_SIZE) {
      if (i > 0) await sleep(250);
      const chunk = pending.slice(i, i + CHUNK_SIZE);
      const varDefs = chunk.map((_, idx) => `$s${idx}: String`).join(', ');
      const fields = chunk
        .map(
          (_, idx) =>
            `p${idx}: Page(perPage: 6) { media(search: $s${idx}, type: ANIME) { id seasonYear startDate { year } format title { romaji english native } synonyms } }`
        )
        .join('\n');
      const query = `query (${varDefs}) {\n${fields}\n}`;
      const variables = {};
      chunk.forEach((it, idx) => {
        variables[`s${idx}`] = it.search;
      });

      const data = await postAniListGraphQL(query, variables);
      if (!data) {
        for (const it of chunk) {
          const fallback = await fetchAniListTitles(it.search, it.key, it.hint, forceRefresh);
          resultMap.set(it.key, fallback);
        }
        continue;
      }

      for (let idx = 0; idx < chunk.length; idx++) {
        const it = chunk[idx];
        const pageObj = data[`p${idx}`];
        const mediaList = pageObj && Array.isArray(pageObj.media) ? pageObj.media : [];
        const media = selectBestAniListMedia(mediaList, it.search, it.hint);
        const anilistId = media && Number.isFinite(Number(media.id)) ? Number(media.id) : null;
        let unique = extractAniListMediaTitles(media);
        if (unique.length === 0) {
          unique = await fetchJitenRomajiFallback(it.search);
        }
        if (unique.length > 0 || anilistId) {
          storeSet(it.cacheKey, { ts: Date.now(), titles: unique, anilistId });
        }
        resultMap.set(it.key, { titles: unique, anilistId });
      }
    }

    return resultMap;
  }

  // 4. 文本规范化与匹配打分（含日文旧字体/常见简繁异体折叠，如 櫻↔桜、黑↔黒、劍↔剣、學↔学）
  const KANJI_VARIANT_MAP = {
    '櫻': '桜', '黑': '黒', '學': '学', '劍': '剣', '戀': '恋', '聲': '声', '繪': '絵', '續': '続',
    '國': '国', '澤': '沢', '邊': '辺', '邉': '辺', '齊': '斉', '齋': '斎', '廣': '広', '氣': '気',
    '實': '実', '寶': '宝', '樂': '楽', '變': '変', '鐵': '鉄', '戰': '戦', '曉': '暁', '殘': '残',
    '滿': '満', '點': '点', '獨': '独', '當': '当', '發': '発', '眞': '真', '禮': '礼', '萬': '万',
    '號': '号', '觀': '観', '譯': '訳', '讀': '読', '豐': '豊', '轉': '転', '輕': '軽', '靈': '霊',
    '靜': '静', '關': '関', '龍': '竜', '雙': '双', '歸': '帰', '舊': '旧', '藝': '芸', '嚴': '厳',
    '權': '権', '雜': '雑', '參': '参', '絲': '糸', '辭': '辞', '寫': '写', '壽': '寿', '從': '従',
    '獸': '獣', '縱': '縦', '處': '処', '將': '将', '燒': '焼', '稱': '称', '證': '証', '條': '条',
    '淨': '浄', '狀': '状', '疊': '畳', '讓': '譲', '觸': '触', '盡': '尽', '圖': '図', '粹': '粋',
    '醉': '酔', '隨': '随', '數': '数', '專': '専', '淺': '浅', '潛': '潜', '纖': '繊', '錢': '銭',
    '禪': '禅', '裝': '装', '總': '総', '臟': '臓', '藏': '蔵', '體': '体', '對': '対', '帶': '帯',
    '臺': '台', '擇': '択', '單': '単', '擔': '担', '團': '団', '彈': '弾', '斷': '断', '晝': '昼',
    '蟲': '虫', '廳': '庁', '聽': '聴', '傳': '伝', '黨': '党', '盜': '盗', '燈': '灯', '惱': '悩',
    '腦': '脳', '廢': '廃', '賣': '売', '麥': '麦', '髮': '髪', '拔': '抜', '濱': '浜', '拂': '払',
    '佛': '仏', '辨': '弁', '瓣': '弁', '辯': '弁', '藥': '薬', '豫': '予', '餘': '余', '與': '与',
    '譽': '誉', '樣': '様', '來': '来', '賴': '頼', '亂': '乱', '覽': '覧', '兩': '両', '獵': '猟',
    '綠': '緑', '鄰': '隣', '淚': '涙', '勵': '励', '齡': '齢', '曆': '暦', '歷': '歴', '勞': '労',
    '樓': '楼', '錄': '録', '灣': '湾', '藪': '薮', '髙': '高', '﨑': '崎', '惠': '恵', '遙': '遥', '东': '東', '维': '維'
  };
  const KANJI_VARIANT_RE = new RegExp(`[${Object.keys(KANJI_VARIANT_MAP).join('')}]`, 'g');
  function foldKanjiVariants(str) {
    return str ? str.replace(KANJI_VARIANT_RE, (ch) => KANJI_VARIANT_MAP[ch] || ch) : '';
  }

  const normalizeStrict = memoizeStr((str) =>
    foldKanjiVariants(str.normalize('NFKC'))
      .toLowerCase()
      .replace(/[\s\-‐–—―_~〜～!！?？:：;；.,。，、'"`’‘“”()（）\[\]【】「」『』〈〉《》・·\/\\†‡☆★♪♥♡×+＋]+/g, '')
  );

  const normalizeLoose = memoizeStr((str) =>
    foldKanjiVariants(str.normalize('NFKC'))
      .toLowerCase()
      .replace(/[：:·・\-‐–—―_~〜～!！?？()（）\[\]【】「」『』〈〉《》†‡☆★♪♥♡×+＋]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  );

  let cachedIndexSource = null;
  let cachedIndexEntries = null;

  function getCatalogIndex(catalogItems) {
    if (cachedIndexSource === catalogItems && cachedIndexEntries) {
      return cachedIndexEntries;
    }
    const entries = new Array(catalogItems.length);
    for (let i = 0; i < catalogItems.length; i++) {
      const [href, title, meta] = catalogItems[i];
      const titleVariants = generateCoreVariants(title);
      const titleStricts = titleVariants.map(normalizeStrict).filter(Boolean);
      const fullStrict = titleStricts[0] || normalizeStrict(title);
      const coreStrict = titleStricts[titleStricts.length - 1] || fullStrict || '';
      const titleTokens = tokenizeTitle(title);
      const metaStrict = normalizeStrict(meta);
      const combinedStrict = normalizeStrict(title + ' ' + (meta || ''));
      const combinedLoose = normalizeLoose(title + ' ' + (meta || ''));
      const partNum = detectSeasonOrPart(title);

      entries[i] = {
        href,
        title,
        meta: meta || '',
        fullStrict,
        titleStricts,
        titleTokens,
        coreStrict,
        metaStrict,
        combinedStrict,
        combinedLoose,
        partNum
      };
    }
    cachedIndexSource = catalogItems;
    cachedIndexEntries = entries;
    return entries;
  }

  function matchCatalog(bgmTitles, catalogItems, desiredPart = null) {
    const queries = bgmTitles
      .map((t) => ({
        raw: t.text,
        priority: t.priority,
        isVariant: Boolean(t.isVariant),
        strict: normalizeStrict(t.text),
        loose: normalizeLoose(t.text),
        tokens: tokenizeTitle(t.text)
      }))
      .filter((q) => q.strict.length >= 2);

    if (queries.length === 0) return [];

    const indexed = getCatalogIndex(catalogItems);
    const bestByHref = new Map();

    for (let i = 0; i < indexed.length; i++) {
      const entry = indexed[i];
      let score = 0;
      let exactFull = false;

      for (let j = 0; j < queries.length; j++) {
        const q = queries[j];
        let s = 0;
        let isExactFull = false;

        if (q.strict === entry.fullStrict || (entry.metaStrict && entry.metaStrict === q.strict)) {
          if (!q.isVariant) {
            s = 125 + q.priority;
            isExactFull = true;
          } else {
            s = 110 + q.priority;
          }
        } else if (entry.titleStricts.includes(q.strict)) {
          s = (q.isVariant ? 82 : 102) + q.priority;
        } else if (q.strict.length >= 4) {
          for (let k = 0; k < entry.titleStricts.length; k++) {
            const ts = entry.titleStricts[k];
            if (!ts || ts.length < 3) continue;
            if (ts.includes(q.strict) || q.strict.includes(ts)) {
              const shorter = Math.min(q.strict.length, ts.length);
              const longer = Math.max(q.strict.length, ts.length);
              const ratio = shorter / longer;
              const isCjkShorter = CJK_4_RE.test(
                shorter === q.strict.length ? q.strict : ts
              );
              if (ratio >= 0.5 || (isCjkShorter && shorter >= 4 && ratio >= 0.32)) {
                const subScore = Math.min(116, Math.round(70 + ratio * 25) + q.priority);
                s = Math.max(s, subScore);
              }
            }
          }
          if (s === 0 && q.strict.length >= 6 && entry.combinedStrict.includes(q.strict)) {
            const ratio = q.strict.length / Math.max(1, entry.combinedStrict.length);
            if (ratio >= 0.42) s = Math.min(112, Math.round(68 + ratio * 20) + q.priority);
          } else if (s === 0 && q.loose.length >= 8 && entry.combinedLoose.includes(q.loose)) {
            const ratio = q.loose.length / Math.max(1, entry.combinedLoose.length);
            if (ratio >= 0.42) s = Math.min(110, Math.round(66 + ratio * 20) + q.priority);
          }
        }

        if (s < 90 && q.tokens.length >= 2 && entry.titleTokens.length >= 2) {
          const bagOverlap = computeTokenOverlap(q.tokens, entry.titleTokens);
          if (bagOverlap >= 0.72) {
            const bagScore = Math.min(96, Math.round(68 + bagOverlap * 18) + Math.min(q.priority, 8));
            if (bagScore > s) s = bagScore;
          }
        }

        if (s > score) {
          score = s;
          exactFull = isExactFull;
        } else if (s === score && isExactFull) {
          exactFull = true;
        }
      }

      if (score >= 72) {
        if (desiredPart != null) {
          if (entry.partNum === desiredPart) score += 14;
          else if (entry.partNum != null && entry.partNum !== desiredPart) score -= 10;
        } else if (entry.partNum != null) {
          score -= 4;
        }

        const prev = bestByHref.get(entry.href);
        if (!prev || score > prev.score || (score === prev.score && exactFull && !prev.exactFull)) {
          bestByHref.set(entry.href, {
            href: `https://jimaku.cc${entry.href}`,
            path: entry.href,
            title: entry.title,
            meta: entry.meta,
            coreStrict: entry.coreStrict,
            titleTokens: entry.titleTokens,
            exactFull,
            score
          });
        }
      }
    }

    const sorted = Array.from(bestByHref.values()).sort((a, b) => b.score - a.score || (b.exactFull ? 1 : 0) - (a.exactFull ? 1 : 0));
    if (sorted.length <= 1) return sorted;

    const top = sorted[0];
    const topCore = top.coreStrict;
    const topTokens = top.titleTokens || tokenizeTitle(top.title);

    const related = [top];
    for (let i = 1; i < sorted.length && related.length < 6; i++) {
      const cand = sorted[i];
      if (cand.score < 80 || top.score - cand.score > 45) continue;

      const candCore = cand.coreStrict;
      const candTokens = cand.titleTokens || tokenizeTitle(cand.title);
      let overlap = false;
      let prefixMatch = false;
      if (topCore && candCore) {
        const shorter = Math.min(topCore.length, candCore.length);
        const longer = Math.max(topCore.length, candCore.length);
        overlap = (topCore.includes(candCore) || candCore.includes(topCore)) && (shorter / longer >= 0.45);

        let commonPrefix = 0;
        while (commonPrefix < shorter && topCore[commonPrefix] === candCore[commonPrefix]) {
          commonPrefix++;
        }
        prefixMatch = commonPrefix >= 6 && (commonPrefix / shorter >= 0.65);
      }
      const tokenOverlap = computeTokenOverlap(topTokens, candTokens) >= 0.5;

      if (overlap || prefixMatch || tokenOverlap) {
        related.push(cand);
      }
    }

    return related;
  }

  // 5. 获取并解析 jimaku.cc 目录
  function parseJimakuCatalog(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const links = doc.querySelectorAll('a[href^="/entry/"]');
    if (links.length < MIN_CATALOG_COUNT) return null;

    const parentCounts = new Map();
    for (let i = 0; i < links.length; i++) {
      const a = links[i];
      let row = a.closest('tr, li, article');
      if (!row || !row.parentElement) row = a.parentElement;
      const container = row && row.parentElement;
      if (!container || container === doc.body || container === doc.documentElement) continue;
      parentCounts.set(container, (parentCounts.get(container) || 0) + 1);
    }

    let bestContainer = null;
    let bestCount = 0;
    for (const [el, count] of parentCounts.entries()) {
      if (count > bestCount) {
        bestCount = count;
        bestContainer = el;
      }
    }
    if (!bestContainer || bestCount < MIN_CATALOG_COUNT) return null;

    const items = [];
    const rows = bestContainer.children;
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const link = row.tagName === 'A' ? row : row.querySelector('a[href^="/entry/"]');
      if (!link) continue;
      const href = link.getAttribute('href');
      const title = (link.textContent || '').trim().replace(/\s+/g, ' ');
      if (!href || !title) continue;

      const fullText = (row.textContent || '').trim().replace(/\s+/g, ' ');
      let meta = fullText.length > title.length ? fullText.replace(title, '').trim() : '';

      const dataValues = [];
      [row, link].forEach((el) => {
        if (!el || !el.attributes) return;
        for (let aIdx = 0; aIdx < el.attributes.length; aIdx++) {
          const attr = el.attributes[aIdx];
          if (attr.name.startsWith('data-') && attr.value && attr.value.length <= 120) {
            if (!/^\d+$/.test(attr.value)) dataValues.push(attr.value.trim());
          }
        }
      });
      if (dataValues.length > 0) meta = (meta + ' ' + dataValues.join(' ')).trim();
      items.push([href, title, meta]);
    }
    return items.length >= MIN_CATALOG_COUNT ? items : null;
  }

  async function fetchCatalogFromServer() {
    const html = await httpGetText('https://jimaku.cc/', 20000);
    const items = parseJimakuCatalog(html);
    if (!items) throw new Error('未能解析 jimaku.cc 目录');
    setFreshCache(CATALOG_CACHE_KEY, { items });
    return items;
  }

  async function getCatalog(forceRefresh = false) {
    if (!forceRefresh) {
      const cached = storeGet(CATALOG_CACHE_KEY, null);
      if (cached && Array.isArray(cached.items) && cached.items.length >= MIN_CATALOG_COUNT) {
        if (Date.now() - (cached.ts || 0) > CATALOG_TTL_MS) {
          fetchCatalogFromServer().catch(() => {});
        }
        return cached.items;
      }
    }
    return fetchCatalogFromServer();
  }

  // 6. 解析 Jimaku 条目详情页（统计集数、打包数、字幕格式）
  const SUB_EXT_RE = /\.(srt|ass|ssa|vtt|sub|sup)$/i;
  const ARCHIVE_EXT_RE = /\.(zip|7z|rar|tar\.gz|tgz)$/i;
  const SPECIAL_FILE_RE = /(?:^|[\s\-_.\[\(])(?:s00e\d+|sp\d*|ncop\d*|nced\d*|op\d*|ed\d*|pv\d*|cm\d*|ova\d*|oad\d*|specials?|bonus|extra|trailer|preview|menu|特典|预告)(?:[\s\-_.\]\)]|$)/i;

  function extractBangumiTotalEps() {
    let total = 0;
    document.querySelectorAll('#infobox li').forEach((li) => {
      if (total > 0) return;
      const tipEl = li.querySelector('span.tip');
      if (!tipEl) return;
      if (/^话数/.test((tipEl.textContent || '').trim())) {
        const m = (li.textContent || '').match(/\d+/);
        if (m) total = Number(m[0]);
      }
    });
    return total;
  }

  function extractBangumiEpisodes(rootEl = document) {
    const episodes = [];
    const list = rootEl.querySelector('ul.prg_list');
    if (!list) return episodes;

    let rel = 0;
    const children = list.children;
    for (let i = 0; i < children.length; i++) {
      const li = children[i];
      if (li.classList.contains('subtitle') || li.classList.contains('cat')) {
        if (episodes.length > 0) break;
        continue;
      }
      const a = li.querySelector('a');
      if (!a) continue;

      const numText = (a.textContent || '').trim();
      const numMatch = numText.match(/^0*(\d+)$/);
      if (!numMatch) continue; // 跳过 13.5 等小数集或 SP

      const abs = Number(numMatch[1]);
      if (abs < 1 || abs > 2000) continue;
      rel++;

      let rawTitle = (a.getAttribute('data-original-title') || a.getAttribute('title') || '').trim();
      if (!rawTitle || /^ep\.?\s*\d+\s*$/i.test(rawTitle)) {
        const relAttr = a.getAttribute('rel');
        if (relAttr && relAttr.startsWith('#')) {
          const popup = document.querySelector(relAttr);
          if (popup) {
            const popupTitle = popup.querySelector('.epStatusTool, h3, .tip, .title') || popup;
            const firstLine = (popupTitle.textContent || '').split('\n')[0].trim();
            if (firstLine) rawTitle = firstLine;
          }
        }
      }

      const cleanTitle = rawTitle.replace(/^ep\.?\s*\d+(?:\.\d+)?\s*/i, '').trim();
      const normTitle = normalizeStrict(cleanTitle);

      episodes.push({
        abs,
        rel,
        title: cleanTitle,
        normTitle
      });
    }

    return episodes;
  }

  function cleanFilenameForEp(name) {
    return name
      .replace(/\.[a-z0-9]{2,5}$/i, '')
      .replace(/\[[0-9a-f]{8}\]/gi, ' ')
      .replace(/(?:19|20)\d{2}\s*[-_.\/年]\s*\d{1,2}\s*[-_.\/月]\s*\d{1,2}日?/g, ' ')
      .replace(/\b(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\b/g, ' ')
      .replace(/\b\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\b/g, ' ')
      .replace(/\b\d+\.\d+\b/g, ' ')
      .replace(/\b\d{3,4}x\d{3,4}\b/gi, ' ')
      .replace(/\b(?:2160p|1080p|720p|576p|480p|4k|x264|x265|h\.?264|h\.?265|hevc|av1|10bit|8bit|aac2?|ddp\d*|dd\+?\d*|dts|ac3|eac3|flac|opus|bdrip|webrip|web-dl|dvdrip|bluray|remux|jpn|ja|jp|chs|cht|eng|v\d)\b/gi, ' ')
      .replace(/\b(?:19\d\d|20\d\d)\b/g, ' ');
  }

  function extractEpisodesFromFilename(name, isArchive = false) {
    const cleaned = cleanFilenameForEp(name);

    if (!isArchive && SPECIAL_FILE_RE.test(cleaned)) {
      return { range: null, ep: null, explicit: false, isSpecial: true };
    }

    if (isArchive) {
      const rangeMatch = cleaned.match(/(?:e|ep|第|#)?\s*0*(\d{1,3})\s*[-~〜～]\s*(?:e|ep|第|#)?\s*0*(\d{1,3})/i);
      if (rangeMatch) {
        const a = Number(rangeMatch[1]);
        const b = Number(rangeMatch[2]);
        if (a >= 1 && b > a && b - a <= 200) {
          return { range: [a, b], ep: null, explicit: true, isSpecial: false };
        }
      }
    }

    for (const re of EXPLICIT_EP_PATTERNS) {
      const m = cleaned.match(re);
      if (m) {
        const n = Number(m[1]);
        if (n >= 1 && n <= 500) {
          return { range: null, ep: n, explicit: true, isSpecial: false };
        }
      }
    }

    const looseMatch = cleaned.match(/(?:^|[\s\-_.\[\(])0*(\d{1,3})(?:v\d)?(?:[\s\-_.\]\)]|$)/);
    if (looseMatch) {
      const n = Number(looseMatch[1]);
      if (n >= 1 && n <= 500) {
        return { range: null, ep: n, explicit: false, isSpecial: false };
      }
    }

    return { range: null, ep: null, explicit: false, isSpecial: false };
  }

  function extractJimakuRelatedLinks(doc, entryUrl = '') {
    if (!doc) return [];
    const currentId = (entryUrl.match(/\/entry\/(\d+)/) || [])[1] || '';
    let origin = '';
    try {
      origin = entryUrl ? new URL(entryUrl).origin : '';
    } catch {
      origin = '';
    }
    const seen = new Set();
    const out = [];

    const collectFrom = (root) => {
      if (!root) return;
      const anchors = root.querySelectorAll('a[href*="/entry/"]');
      for (const a of anchors) {
        if (a.closest('nav, header, footer')) continue;
        const hrefRaw = a.getAttribute('href') || '';
        const m = hrefRaw.match(/\/entry\/(\d+)/);
        if (!m) continue;
        const id = m[1];
        if ((currentId && id === currentId) || seen.has(id)) continue;
        const title = (a.textContent || '').trim().replace(/\s+/g, ' ');
        if (!title || title.length < 2) continue;
        seen.add(id);
        const fullHref = origin ? `${origin}/entry/${id}` : hrefRaw;
        out.push({ href: fullHref, title });
        if (out.length >= 12) break;
      }
    };

    const allBlocks = doc.querySelectorAll('p, div, section, li, dd, td');
    for (const el of allBlocks) {
      if (el.closest('nav, header, footer')) continue;
      const txt = (el.textContent || '').trim();
      if (txt.length <= 1200 && /(?:^|\s)Related\s*:/i.test(txt) && el.querySelector('a[href*="/entry/"]')) {
        collectFrom(el);
        if (out.length > 0) return out;
      }
    }

    collectFrom(doc.querySelector('main') || doc.body);
    return out;
  }

  function parseEntryDetailHtml(html, entryUrl = '') {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const links = Array.from(doc.querySelectorAll('a[href]'));
    const fileNames = [];
    const seen = new Set();

    for (const a of links) {
      const href = a.getAttribute('href') || '';
      const text = (a.textContent || '').trim();
      const candidate = SUB_EXT_RE.test(text) || ARCHIVE_EXT_RE.test(text)
        ? text
        : (SUB_EXT_RE.test(href) || ARCHIVE_EXT_RE.test(href) ? decodeURIComponent(href.split('/').pop() || '') : '');

      if (!candidate) continue;
      if (seen.has(candidate)) continue;
      seen.add(candidate);
      fileNames.push(candidate);
    }

    const formats = new Set();
    const explicitEpSet = new Set();
    const looseEpSet = new Set();
    let archiveCount = 0;
    let subFileCount = 0;
    let spCount = 0;
    let bestRange = null;

    for (const fname of fileNames) {
      const subM = fname.match(SUB_EXT_RE);
      const arcM = fname.match(ARCHIVE_EXT_RE);
      if (subM) {
        subFileCount++;
        formats.add(subM[1].toUpperCase());
      } else if (arcM) {
        archiveCount++;
        formats.add(arcM[1].toUpperCase());
      }

      const parsed = extractEpisodesFromFilename(fname, Boolean(arcM));
      if (parsed.isSpecial) {
        spCount++;
        continue;
      }
      if (parsed.range) {
        if (!bestRange || (parsed.range[1] - parsed.range[0]) > (bestRange[1] - bestRange[0])) {
          bestRange = parsed.range;
        }
      }
      if (parsed.ep != null) {
        if (parsed.explicit) explicitEpSet.add(parsed.ep);
        else looseEpSet.add(parsed.ep);
      }
    }

    const rawEpSet = explicitEpSet.size >= 2
      ? explicitEpSet
      : new Set([...explicitEpSet, ...looseEpSet]);

    const sortedEps = Array.from(rawEpSet).sort((a, b) => a - b);

    const h1El = doc.querySelector('h1');
    const jpTitle = h1El ? (h1El.textContent || '').trim().replace(/\s+/g, ' ') : '';

    const anilistRe = ANILIST_URL_RE;
    let anilistId = null;
    for (const a of links) {
      const m = (a.getAttribute('href') || '').match(anilistRe);
      if (m) {
        anilistId = Number(m[1]);
        break;
      }
    }
    if (!anilistId) {
      const rawM = String(html || '').match(anilistRe);
      if (rawM) anilistId = Number(rawM[1]);
    }

    const metaTitleSet = new Set();
    const addMetaTitle = (raw) => {
      const s = String(raw || '').trim().replace(/\s+/g, ' ');
      if (s && s.length >= 2 && s.length <= 240) metaTitleSet.add(s);
    };
    if (jpTitle) addMetaTitle(jpTitle);
    doc.querySelectorAll('h2, .subtitle, .entry-subtitle').forEach((el) => {
      if (el.closest('nav, header, footer')) return;
      const txt = (el.textContent || '').trim().replace(/\s+/g, ' ');
      if (txt.length >= 2 && txt.length <= 140) addMetaTitle(txt);
    });
    const metaDesc = doc.querySelector('meta[name="description"]')?.getAttribute('content') || '';
    const ogTitle = doc.querySelector('meta[property="og:title"]')?.getAttribute('content') || '';
    const ogDesc = doc.querySelector('meta[property="og:description"]')?.getAttribute('content') || '';
    const pageTitle = doc.querySelector('title')?.textContent || '';
    [ogTitle, metaDesc, ogDesc, pageTitle].forEach(addMetaTitle);

    const metaTitles = Array.from(metaTitleSet);
    const hasJpChar = (s) => /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]/.test(s || '');
    let metaJpTitle = hasJpChar(jpTitle) ? jpTitle : '';
    if (!metaJpTitle) {
      const jpCand = metaTitles.find((t) => hasJpChar(t) && t.length <= 120);
      if (jpCand) metaJpTitle = jpCand;
    }
    const metaText = metaTitles.join(' | ');

    const related = extractJimakuRelatedLinks(doc, entryUrl);
    const hxRelEl = related.length === 0 ? doc.querySelector('[hx-get*="related" i]') : null;
    const relatedHxPath = hxRelEl ? (hxRelEl.getAttribute('hx-get') || '') : '';

    return {
      jpTitle,
      metaJpTitle,
      metaTitles,
      metaText,
      anilistId,
      totalFiles: fileNames.length,
      subFileCount,
      archiveCount,
      spCount,
      epList: sortedEps,
      bestRange,
      formats: Array.from(formats),
      fileNames,
      related,
      relatedHxPath
    };
  }

  async function fetchJimakuRelatedFragment(hxUrl, entryUrl) {
    try {
      const html = await httpGetText(hxUrl, 10000);
      return extractJimakuRelatedLinks(new DOMParser().parseFromString(html, 'text/html'), entryUrl);
    } catch {
      return [];
    }
  }

  function getCachedEntryDetail(entryUrl) {
    const entryId = (entryUrl.match(/\/entry\/(\d+)/) || [])[1] || entryUrl;
    const cached = getFreshCache(ENTRY_CACHE_PREFIX + entryId, ENTRY_TTL_MS);
    return cached && cached.detail ? cached.detail : null;
  }

  async function fetchEntryDetail(entryUrl, forceRefresh = false) {
    const entryId = (entryUrl.match(/\/entry\/(\d+)/) || [])[1] || entryUrl;
    if (!forceRefresh) {
      const cachedDetail = getCachedEntryDetail(entryUrl);
      if (cachedDetail) return cachedDetail;
    }
    try {
      const html = await httpGetText(entryUrl, 15000);
      const detail = parseEntryDetailHtml(html, entryUrl);
      if (detail && detail.related.length === 0 && detail.relatedHxPath) {
        try {
          detail.related = await fetchJimakuRelatedFragment(new URL(detail.relatedHxPath, entryUrl).toString(), entryUrl);
        } catch {}
      }
      if (detail) delete detail.relatedHxPath;
      setFreshCache(ENTRY_CACHE_PREFIX + entryId, { detail });
      return detail;
    } catch {
      return null;
    }
  }

  // 7. 渲染优化后的展示 UI（标题徽章 + 主栏字幕信息卡 + 左侧 infobox 行）
  function matchEpisodesWithBangumi(detail, bgmEpisodes, bgmTotalEps) {
    const fileNames = Array.isArray(detail.fileNames) ? detail.fileNames : [];

    if (!bgmEpisodes || bgmEpisodes.length === 0) {
      const rawList = Array.isArray(detail.epList) ? detail.epList : [];
      const validList = bgmTotalEps > 0 ? rawList.filter((n) => n >= 1 && n <= bgmTotalEps) : rawList;
      return {
        matchedAbs: validList,
        total: bgmTotalEps || 0,
        missingAbs: []
      };
    }

    const total = bgmEpisodes.length;
    const absSet = new Set(bgmEpisodes.map((e) => e.abs));
    const relToAbs = new Map(bgmEpisodes.map((e) => [e.rel, e.abs]));

    const titleMatchedAbs = new Set();
    const explicitMatchedAbs = new Set();
    const looseMatchedAbs = new Set();

    for (let i = 0; i < fileNames.length; i++) {
      const fname = fileNames[i];
      const isArchive = ARCHIVE_EXT_RE.test(fname);
      const cleaned = cleanFilenameForEp(fname);
      if (!isArchive && SPECIAL_FILE_RE.test(cleaned)) continue;

      const normFname = normalizeStrict(cleaned);
      let hitByTitle = false;
      if (normFname.length >= 3) {
        for (let j = 0; j < bgmEpisodes.length; j++) {
          const ep = bgmEpisodes[j];
          if (ep.normTitle && ep.normTitle.length >= 3 && normFname.includes(ep.normTitle)) {
            titleMatchedAbs.add(ep.abs);
            hitByTitle = true;
            break;
          }
        }
      }
      if (hitByTitle) continue;

      const parsed = extractEpisodesFromFilename(fname, isArchive);
      if (parsed.range) {
        const [a, b] = parsed.range;
        for (let n = a; n <= b; n++) {
          if (absSet.has(n)) explicitMatchedAbs.add(n);
          else if (relToAbs.has(n)) explicitMatchedAbs.add(relToAbs.get(n));
        }
        continue;
      }

      if (parsed.ep != null) {
        let mapped = null;
        if (absSet.has(parsed.ep)) {
          mapped = parsed.ep;
        } else if (relToAbs.has(parsed.ep)) {
          mapped = relToAbs.get(parsed.ep);
        }
        if (mapped != null) {
          if (parsed.explicit) explicitMatchedAbs.add(mapped);
          else looseMatchedAbs.add(mapped);
        }
      }
    }

    const strongSet = new Set([...titleMatchedAbs, ...explicitMatchedAbs]);
    const finalSet = strongSet.size >= 2
      ? strongSet
      : new Set([...strongSet, ...looseMatchedAbs]);

    const matchedAbs = Array.from(finalSet).sort((a, b) => a - b);
    const missingAbs = bgmEpisodes.map((e) => e.abs).filter((n) => !finalSet.has(n));

    return { matchedAbs, total, missingAbs };
  }

  function formatEpSummary(detail, bgmEpisodes, bgmTotalEps) {
    if (!detail) {
      return {
        badgeText: 'Jimaku 字幕 ↗',
        pills: ['正在读取集数…'],
        epCount: 0,
        totalEps: bgmTotalEps || 0,
        statusText: '正在读取集数…',
        statusOk: false,
        rangeText: '',
        missingText: '',
        pct: null,
        filesText: '',
        formats: []
      };
    }
    const pills = [];
    let badgeText = 'Jimaku 字幕 ↗';

    const { matchedAbs, total, missingAbs } = matchEpisodesWithBangumi(detail, bgmEpisodes, bgmTotalEps);
    const totalEps = total || bgmTotalEps || 0;

    let epCount = matchedAbs.length;
    let epMin = epCount > 0 ? matchedAbs[0] : null;
    let epMax = epCount > 0 ? matchedAbs[epCount - 1] : null;

    if (epCount === 0 && detail.bestRange) {
      const [a, b] = detail.bestRange;
      const cappedMax = totalEps > 0 ? Math.min(b, a + totalEps - 1) : b;
      if (cappedMax >= a) {
        epCount = cappedMax - a + 1;
        epMin = a;
        epMax = cappedMax;
      }
    }

    let statusText = '';
    let statusOk = false;
    let rangeText = '';
    let missingText = '';
    let pct = null;

    if (epCount > 0) {
      const rangeStr = epMin != null && epMax != null && epMin !== epMax
        ? `（第 ${epMin}–${epMax} 集）`
        : (epMin != null ? `（第 ${epMin} 集）` : '');
      const progressStr = totalEps > 0 ? `${epCount}/${totalEps}` : `${epCount}`;
      const missingHint = missingAbs.length > 0 && missingAbs.length <= 3
        ? `，缺第 ${missingAbs.join('、')} 集`
        : '';
      const isComplete = totalEps > 0 && epCount >= totalEps && missingAbs.length === 0;
      statusText = `${isComplete ? '已齐' : '已出'} ${progressStr} 集`;
      statusOk = true;
      rangeText = rangeStr;
      missingText = missingAbs.length > 0 && missingAbs.length <= 3 ? `缺第 ${missingAbs.join('、')} 集` : '';
      pct = totalEps > 0 ? Math.min(100, Math.round((epCount / totalEps) * 100)) : 100;
      pills.push({ text: `已出 ${progressStr} 集字幕${rangeStr}${missingHint}`, ok: true });
      badgeText = `Jimaku · ${progressStr} 集字幕 ↗`;
    } else if (detail.archiveCount > 0) {
      statusText = `含 ${detail.archiveCount} 个字幕压缩包`;
      statusOk = true;
      pct = 100;
      pills.push({ text: statusText, ok: true });
      badgeText = `Jimaku · ${detail.archiveCount} 个合集包 ↗`;
    } else if (detail.totalFiles > 0) {
      statusText = `共 ${detail.totalFiles} 个字幕文件`;
      statusOk = true;
      pct = 100;
      pills.push({ text: statusText, ok: true });
      badgeText = `Jimaku · ${detail.totalFiles} 个文件 ↗`;
    } else {
      statusText = '已收录条目（点击查看详情）';
      pills.push({ text: statusText, ok: false });
    }

    let filesText = '';
    if (detail.totalFiles > 0) {
      const parts = [];
      if (detail.subFileCount > 0) parts.push(`${detail.subFileCount} 个单集文件`);
      if (detail.archiveCount > 0) parts.push(`${detail.archiveCount} 个打包`);
      if (detail.spCount > 0) parts.push(`含 ${detail.spCount} 个特典/SP`);
      if (parts.length > 0) {
        filesText = parts.join(' · ');
        pills.push({ text: filesText, ok: false });
      }
    }

    const formats = Array.isArray(detail.formats) ? detail.formats.filter(Boolean) : [];
    if (formats.length > 0) {
      pills.push({ text: `格式: ${formats.join(' / ')}`, ok: false });
    }

    return { badgeText, pills, epCount, totalEps, statusText, statusOk, rangeText, missingText, pct, filesText, formats };
  }

  function resolveDisplayTitle(match, detail, fallbackJp = '') {
    const lang = getDisplayLang();
    const hasJp = (s) => Boolean(s && /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]/.test(s));
    if (lang === 'jp') {
      if (detail && hasJp(detail.jpTitle)) return detail.jpTitle;
      if (detail && hasJp(detail.metaJpTitle) && detail.metaJpTitle.length <= 80) return detail.metaJpTitle;
      if (hasJp(fallbackJp)) return fallbackJp;
    }
    return match.title;
  }

  function renderUI(matches, detail, primaryTitle = '') {
    if (!matches || matches.length === 0) return;
    injectStyle();
    document.querySelectorAll('.bgm-jimaku-badge, .bgm-jimaku-card, .bgm-jimaku-info-row').forEach((n) => n.remove());

    const top = matches[0];
    const displayTitle = resolveDisplayTitle(top, detail, primaryTitle);
    const bgmEpisodes = extractBangumiEpisodes();
    const summary = formatEpSummary(detail, bgmEpisodes, bgmEpisodes.length || extractBangumiTotalEps());

    const h1 = document.querySelector('#headerSubject h1.nameSingle, h1.nameSingle');
    if (h1) h1.appendChild(extLink(top.href, summary.badgeText, 'bgm-jimaku-badge', `Jimaku: ${displayTitle}`));

    const card = el('div', 'bgm-jimaku-card');
    const brand = el('span', 'bgm-jimaku-tag-brand');
    brand.append(el('span', 'bgm-jimaku-brand-dot'), 'JIMAKU');
    const titleWrap = el('div', 'bgm-jimaku-card-title');
    titleWrap.append(brand, extLink(top.href, displayTitle, 'bgm-jimaku-main-link', top.title !== displayTitle ? `罗马音: ${top.title}` : top.title));
    const topRow = el('div', 'bgm-jimaku-card-top');
    topRow.append(titleWrap, extLink(top.href, '下载日语字幕 ↗', 'bgm-jimaku-go-btn'));
    card.appendChild(topRow);

    const progMain = el('span', 'bgm-jimaku-prog-main');
    progMain.appendChild(el('span', summary.statusOk ? 'bgm-jimaku-prog-ok' : '', summary.statusText));
    if (summary.rangeText) progMain.append(summary.rangeText);
    if (summary.missingText) progMain.append(' · ', el('span', 'bgm-jimaku-prog-miss', summary.missingText));

    const progText = el('div', 'bgm-jimaku-prog-text');
    progText.appendChild(progMain);
    if (summary.pct != null && (summary.totalEps > 0 || summary.epCount === 0)) {
      progText.appendChild(el('span', 'bgm-jimaku-prog-ratio', `${summary.pct}%`));
    }

    const progWrap = el('div', 'bgm-jimaku-prog-wrap');
    progWrap.appendChild(progText);
    if (summary.pct != null) {
      const bar = el('div', 'bgm-jimaku-bar');
      const fill = el('div', 'bgm-jimaku-bar-fill');
      fill.style.width = `${summary.pct}%`;
      bar.appendChild(fill);
      progWrap.appendChild(bar);
    }

    const midRow = el('div', 'bgm-jimaku-mid');
    midRow.appendChild(progWrap);
    if (summary.filesText || summary.formats.length > 0) {
      const specs = el('div', 'bgm-jimaku-specs');
      if (summary.filesText) specs.appendChild(el('span', '', summary.filesText));
      if (summary.formats.length > 0) {
        const fmtGroup = el('span', 'bgm-jimaku-fmt-group');
        summary.formats.forEach((fmt) => fmtGroup.appendChild(el('span', 'bgm-jimaku-fmt', fmt)));
        specs.appendChild(fmtGroup);
      }
      midRow.appendChild(specs);
    }
    card.appendChild(midRow);

    const relatedItems = detail?.related?.length > 0 ? detail.related : matches.slice(1);
    if (relatedItems.length > 0) {
      const lang = getDisplayLang();
      const others = el('div', 'bgm-jimaku-others');
      others.appendChild(el('span', '', '其他相关条目'));
      relatedItems.forEach((m) => {
        const shown = lang === 'jp' && m.jpTitle ? m.jpTitle : m.title;
        others.appendChild(extLink(m.href, `${shown} ↗`, '', m.title && shown !== m.title ? m.title : ''));
      });
      card.appendChild(others);
    }
    insertInMainCol(card);
  }

  let lastDebug = null;

  function scoreEntryDetailVerification(detail, primaryTitle, anilistId) {
    if (!detail) return { status: 'unknown', priority: 0 };

    const expectedId = Number.isFinite(Number(anilistId)) && Number(anilistId) > 0 ? Number(anilistId) : null;
    const detailId = Number.isFinite(Number(detail.anilistId)) && Number(detail.anilistId) > 0 ? Number(detail.anilistId) : null;

    if (expectedId && detailId) {
      if (detailId === expectedId) return { status: 'anilist_exact', priority: 100 };
      return { status: 'anilist_mismatch', priority: -100 };
    }

    const hasJp = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]/.test(primaryTitle || '');
    const pStrict = normalizeStrict(primaryTitle);
    if (hasJp && pStrict.length >= 2) {
      const detailTitles = [detail.jpTitle, detail.metaJpTitle, ...(Array.isArray(detail.metaTitles) ? detail.metaTitles : [])]
        .filter(Boolean);
      for (const dt of detailTitles) {
        if (normalizeStrict(dt) === pStrict) {
          return { status: 'jp_exact', priority: 80 };
        }
      }
      const metaStrict = normalizeStrict(detail.metaText || '');
      if (metaStrict && metaStrict.includes(pStrict)) {
        return { status: 'jp_meta_match', priority: 60 };
      }
      const detailJpOnly = detailTitles.filter((t) => /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]/.test(t));
      if (detailJpOnly.length > 0) {
        return { status: 'jp_mismatch', priority: -30 };
      }
    }

    return { status: 'unverified', priority: 0 };
  }

  async function verifyAndSelectJimakuMatch(matches, primaryTitle, anilistId, fetchDetailFn = fetchEntryDetail, forceRefresh = false) {
    if (!Array.isArray(matches) || matches.length === 0) {
      return { matches: [], detail: null, verifiedBy: null };
    }
    if (matches.length === 1) {
      const detail = await fetchDetailFn(matches[0].href, forceRefresh);
      return { matches, detail, verifiedBy: 'single' };
    }

    const maxCheck = Math.min(matches.length, 5);
    let bestIdx = 0;
    let bestDetail = null;
    let bestPriority = -Infinity;
    let bestStatus = 'unverified';

    for (let i = 0; i < maxCheck; i++) {
      const cand = matches[i];
      const detail = await fetchDetailFn(cand.href, forceRefresh);
      const verdict = scoreEntryDetailVerification(detail, primaryTitle, anilistId);

      if (verdict.priority > bestPriority) {
        bestPriority = verdict.priority;
        bestIdx = i;
        bestDetail = detail;
        bestStatus = verdict.status;
      }

      if (verdict.status === 'anilist_exact' || (!anilistId && verdict.status === 'jp_exact')) {
        break;
      }
    }

    if (bestIdx === 0) {
      return { matches, detail: bestDetail, verifiedBy: bestStatus };
    }

    const reordered = [matches[bestIdx], ...matches.filter((_, idx) => idx !== bestIdx)];
    return { matches: reordered, detail: bestDetail, verifiedBy: bestStatus };
  }

  async function matchTitlesWithAniList(primaryTitle, bgmTitles, catalog, subjectId, forceRefresh = false, animeMeta = null) {
    const cacheKey = subjectId ? MATCH_CACHE_PREFIX + subjectId : null;
    if (!forceRefresh && cacheKey) {
      const saved = storeGet(cacheKey, null);
      if (saved && Array.isArray(saved.matches) && saved.matches.length > 0 && Date.now() - (saved.ts || 0) < MATCH_TTL_MS) {
        return {
          matches: saved.matches,
          anilistTitles: saved.anilistTitles || [],
          anilistId: saved.anilistId || null,
          verified: Boolean(saved.verified)
        };
      }
    }

    const desiredPart = detectSeasonOrPart(primaryTitle);
    let matches = matchCatalog(bgmTitles, catalog, desiredPart);
    let anilistTitles = [];
    let anilistId = null;

    const needAniList =
      matches.length === 0 ||
      !hasLatinTitle(bgmTitles) ||
      matches.length > 1 ||
      !matches[0].exactFull;

    if (needAniList) {
      const lookupTitle = primaryTitle || (bgmTitles[0] && bgmTitles[0].text) || '';
      if (lookupTitle) {
        const hint = {
          year: animeMeta && Number.isFinite(animeMeta.year) ? animeMeta.year : null,
          format: animeMeta && animeMeta.format ? animeMeta.format : null,
          bgmTitles
        };
        let alRes = await fetchAniListTitles(lookupTitle, subjectId, hint, forceRefresh);
        anilistTitles = alRes.titles || [];
        anilistId = alRes.anilistId || null;

        if (anilistTitles.length === 0) {
          const coreVariants = generateCoreVariants(lookupTitle);
          const stripped = coreVariants.length > 1 ? coreVariants[coreVariants.length - 1] : '';
          if (stripped && stripped !== lookupTitle) {
            alRes = await fetchAniListTitles(stripped, subjectId ? `${subjectId}_core` : stripped, hint, forceRefresh);
            anilistTitles = alRes.titles || [];
            anilistId = alRes.anilistId || null;
          }
        }

        if (anilistTitles.length > 0) {
          const merged = [...bgmTitles];
          const seen = new Set(merged.map((t) => t.text.toLowerCase()));
          anilistTitles.forEach((raw) => {
            generateCoreVariants(raw).forEach((v, idx) => {
              const k = v.toLowerCase();
              if (k.length >= 2 && !seen.has(k)) {
                seen.add(k);
                merged.push({ text: v, priority: idx === 0 ? 10 : 6, isVariant: idx > 0 });
              }
            });
          });
          const anilistMatches = matchCatalog(merged, catalog, desiredPart);
          if (anilistMatches.length > 0 && (matches.length === 0 || anilistMatches[0].score >= matches[0].score)) {
            matches = anilistMatches;
          }
        }
      }
    }

    if (cacheKey && matches.length > 0) {
      storeSet(cacheKey, { ts: Date.now(), matches, anilistTitles, anilistId, verified: false });
    }

    return { matches, anilistTitles, anilistId, verified: false };
  }

  // ===== Jiten.moe 公开 API 查询与条目展示卡 =====
  const JITEN_MEDIA_BASE_URL = 'https://jiten.moe/decks/media';
  const JITEN_API_LIST_URL = 'https://api.jiten.moe/api/media-deck/get-media-decks';

  const JITEN_MEDIA_TYPE_LABELS = {
    1: '动画',
    2: '日剧',
    3: '电影',
    4: '小说',
    5: '非虚构',
    6: '游戏',
    7: '视觉小说',
    8: '网络小说',
    9: '漫画',
    10: '音频',
    11: 'YouTube'
  };

  const JITEN_DIFF_NAMES = ['Beginner', 'Easy', 'Average', 'Hard', 'Expert', 'Insane'];
  const JITEN_DIFF_SHORT = ['Beg', 'Easy', 'Avg', 'Hard', 'Exp', 'Max'];
  const JITEN_DIFF_CN = ['入门', '简单', '适中', '偏难', '进阶', '地狱'];

  function getDeckDiff(deck) {
    const raw = typeof deck?.difficultyRaw === 'number' && deck.difficultyRaw > 0
      ? deck.difficultyRaw
      : (typeof deck?.difficulty === 'number' ? deck.difficulty : 0);
    const band = Math.min(Math.max(Math.floor(raw), 0), 5);
    const name = JITEN_DIFF_NAMES[band];
    const num = raw > 0 ? ` ${raw.toFixed(1)}` : '';
    return { raw, band, name, cn: JITEN_DIFF_CN[band], shortLabel: JITEN_DIFF_SHORT[band] + num, fullLabel: name + num };
  }

  async function queryJitenApi(titleFilter) {
    const urlObj = new URL(JITEN_API_LIST_URL);
    urlObj.searchParams.set('titleFilter', titleFilter);
    const json = await httpGetJson(urlObj.toString(), 12000, null);
    return Array.isArray(json?.data) ? json.data : [];
  }

  function queryJitenDeckDetail(deckId, offset = 0) {
    const urlObj = new URL(`/api/media-deck/${deckId}/detail`, new URL(JITEN_API_LIST_URL).origin);
    if (offset > 0) urlObj.searchParams.set('offset', String(offset));
    return httpGetJson(urlObj.toString(), 12000, null);
  }

  const jitenSubDecksMemCache = new Map();

  const ROMAN_VOL_MAP = {
    I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10
  };

  function parseRomanVolume(token) {
    const up = (token || '').normalize('NFKC').trim().toUpperCase();
    return Object.prototype.hasOwnProperty.call(ROMAN_VOL_MAP, up) ? ROMAN_VOL_MAP[up] : null;
  }

  function extractVolumeInfo(title) {
    const s = (title || '').normalize('NFKC').trim();
    if (!s) return null;

    const partMatch = s.match(/(?:[（(\[【]\s*(上|中|下|前|後)\s*[巻卷編编]?\s*[)）\]】]|\s+(上|中|下|前|後)\s*[巻卷編编]|\s+(上|中|下))\s*$/);
    if (partMatch) {
      const token = partMatch[1] || partMatch[2] || partMatch[3];
      const partOrder = (token === '上' || token === '前') ? 'first' : (token === '中' ? 'middle' : 'last');
      return { num: null, rawNum: token, partOrder, suffix: '' };
    }

    const patterns = [
      /[（(\[【〈《]\s*(?:第\s*|vol(?:ume)?\.?\s*|#\s*)?(\d{1,3}(?:\.\d)?)\s*[巻卷]?\s*[)）\]】〉》](?:\s+(.+))?$/i,
      /(?:第\s*(\d{1,3}(?:\.\d)?)\s*[巻卷]|(?:vol\.?|volume)\s*(\d{1,3}(?:\.\d)?)|#\s*(\d{1,3}(?:\.\d)?)|(\d{1,3}(?:\.\d)?)\s*[巻卷])(?:\s+(.+))?$/i,
      /\s+(\d{1,3}(?:\.\d)?)\s*$/
    ];
    for (let i = 0; i < patterns.length; i++) {
      const m = s.match(patterns[i]);
      if (m) {
        const rawNum = i === 0 ? m[1] : (i === 1 ? (m[1] || m[2] || m[3] || m[4]) : m[1]);
        const suffix = (i === 0 ? m[2] : (i === 1 ? m[5] : '')) || '';
        const num = Number(rawNum);
        if (Number.isFinite(num) && num >= 0.5 && num <= 250) {
          return { num, rawNum: String(num), partOrder: null, suffix: suffix.trim() };
        }
      }
    }

    const inlineBracket = s.match(/[〈《（(\[【]\s*(?:第\s*|vol\.?\s*)?(\d{1,3}(?:\.\d)?)\s*[巻卷]?\s*[〉》)）\]】]\s*(?:[―—–\-:：~〜～\/]|$)/i);
    if (inlineBracket) {
      const num = Number(inlineBracket[1]);
      if (Number.isFinite(num) && num >= 0.5 && num <= 250) {
        return { num, rawNum: String(num), partOrder: null, suffix: '' };
      }
    }

    const attachedMatch = s.match(/^([\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fffー・。！？!?\s]{3,}?)(\d{1,3}(?:\.\d)?)$/);
    if (attachedMatch) {
      const num = Number(attachedMatch[2]);
      if (Number.isFinite(num) && num >= 1 && num <= 250) {
        return { num, rawNum: String(num), partOrder: null, suffix: '' };
      }
    }

    const romanMatch = s.match(/(?:[（(\[【]\s*([IVX]{1,4})\s*[)）\]】]|\s+([IVX]{1,4})|([\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff])([IVX]{1,4}))\s*$/);
    if (romanMatch) {
      const token = romanMatch[1] || romanMatch[2] || romanMatch[4];
      const num = parseRomanVolume(token);
      if (num != null) {
        return { num, rawNum: String(num), partOrder: null, suffix: '' };
      }
    }

    return null;
  }

  function stripVolumeInfo(title) {
    const s = (title || '').normalize('NFKC').trim();
    const stripped = s
      .replace(/\s*(?:[（(\[【]\s*(?:上|中|下|前|後)\s*[巻卷編编]?\s*[)）\]】]|\s+(?:上|中|下|前|後)\s*[巻卷編编]|\s+(?:上|中|下))\s*$/, '')
      .replace(/\s*[（(\[【〈《]\s*(?:第\s*|vol(?:ume)?\.?\s*|#\s*)?\d{1,3}(?:\.\d)?\s*[巻卷]?\s*[)）\]】〉》](?:\s+.+)?$/i, '')
      .replace(/\s*[〈《（(\[【]\s*(?:第\s*|vol\.?\s*)?\d{1,3}(?:\.\d)?\s*[巻卷]?\s*[〉》)）\]】](?=\s*[―—–\-:：~〜～\/])/i, '')
      .replace(/\s*(?:第\s*\d{1,3}(?:\.\d)?\s*[巻卷]|(?:vol\.?|volume)\s*\d{1,3}(?:\.\d)?|#\s*\d{1,3}(?:\.\d)?|\d{1,3}(?:\.\d)?\s*[巻卷])(?:\s+.+)?$/i, '')
      .replace(/\s+\d{1,3}(?:\.\d)?\s*$/, '')
      .replace(/\s*[（(\[【]\s*[IVX]{1,4}\s*[)）\]】]\s*$/, '')
      .replace(/\s+[IVX]{1,4}\s*$/, '')
      .trim();
    if (stripped !== s) return stripped;
    const attached = s.match(/^([\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fffー・\s]{3,}?)(?:\d{1,3}(?:\.\d)?|[IVX]{1,4})$/);
    return attached ? attached[1].trim() : s;
  }

  function extractBangumiParentSeriesInfo() {
    const items = document.querySelectorAll('#subject_detail li, .subject_section li');
    for (const box of items) {
      const subText = (box.querySelector('.sub, span.tip, small')?.textContent || '').trim();
      if (!/^(系列|所属系列|总集|合集)$/.test(subText)) continue;
      const titleLink = box.querySelector('a.title[href*="/subject/"]');
      const anyLink = titleLink || box.querySelector('a[href*="/subject/"]');
      if (!anyLink) continue;
      const avatarLink = box.querySelector('a.avatar[href*="/subject/"]');
      const href = anyLink.getAttribute('href') || '';
      const idMatch = href.match(/\/subject\/(\d+)/);
      const cleanTitle = extractCleanBgmItemTitle(box);
      const getLinkTip = (el) => (el ? (el.getAttribute('data-original-title') || el.getAttribute('title') || '') : '').trim();
      const origTitle = (titleLink ? titleLink.textContent : (anyLink.textContent || getLinkTip(anyLink))).trim();
      const altTitle = (avatarLink ? getLinkTip(avatarLink) : getLinkTip(anyLink)).trim();
      const title = cleanTitle.length >= 2 ? cleanTitle : (origTitle.length >= 2 ? origTitle : altTitle);
      if (title.length >= 2) {
        return {
          title,
          altTitle: altTitle && altTitle !== title ? altTitle : '',
          href,
          subjectId: idMatch ? idMatch[1] : null,
          liEl: box
        };
      }
    }
    return null;
  }

  function extractCleanBgmItemTitle(li) {
    if (!li) return '';
    const links = Array.from(li.querySelectorAll('a[href*="/subject/"]'));
    if (links.length === 0) return '';
    const titleLink = li.querySelector('a.title[href*="/subject/"]');
    const candidates = [];
    const pushCand = (raw) => {
      const s = (raw || '').replace(/<[^>]+>/g, '').trim();
      if (!s || /^\d{4}[-\/]\d{1,2}(?:[-\/]\d{1,2})?$/.test(s)) return;
      if (!candidates.includes(s)) candidates.push(s);
    };
    if (titleLink && titleLink.textContent) pushCand(titleLink.textContent);
    for (const link of links) {
      const rawAttr = (link.getAttribute('data-original-title') || link.getAttribute('title') || '').trim();
      if (!rawAttr) continue;
      const firstLine = rawAttr.split(/<br\s*\/?>|[\r\n]+/i)[0].trim();
      if (!firstLine) continue;
      if (/\s+\/\s+/.test(firstLine)) {
        firstLine.split(/\s+\/\s+/).forEach((part) => pushCand(part));
      } else {
        pushCand(firstLine);
      }
    }
    for (const link of links) {
      if (link.textContent) pushCand(link.textContent);
    }
    const jpHit = candidates.find((c) => /[\u3040-\u30ff]/.test(c));
    return jpHit || candidates[0] || '';
  }

  function parseReleaseDateText(rawDate) {
    const s = (rawDate || '').trim();
    if (!s) return null;
    const m = s.match(/(\d{4})[年\/\-](\d{1,2})[月\/\-](\d{1,2})/);
    if (m) {
      const y = m[1];
      const mo = m[2].padStart(2, '0');
      const d = m[3].padStart(2, '0');
      return { full: `${y}-${mo}-${d}`, ym: `${y}-${mo}`, year: y };
    }
    const ym = s.match(/(\d{4})[年\/\-](\d{1,2})/);
    if (ym) {
      return { full: null, ym: `${ym[1]}-${ym[2].padStart(2, '0')}`, year: ym[1] };
    }
    const y = s.match(/(\d{4})/);
    return y ? { full: null, ym: null, year: y[1] } : null;
  }

  function extractBgmItemReleaseDate(li) {
    if (!li) return null;
    const links = li.querySelectorAll('a[href*="/subject/"]');
    for (const link of links) {
      const rawAttr = (link.getAttribute('data-original-title') || link.getAttribute('title') || '').trim();
      if (!rawAttr) continue;
      const parsed = parseReleaseDateText(rawAttr);
      if (parsed && (parsed.full || parsed.ym)) return parsed;
    }
    return null;
  }

  function isSpecialOrZeroVolumeTitle(rawTitle) {
    const s = (rawTitle || '').normalize('NFKC').trim();
    if (!s) return true;
    if (/(?:外伝|番外|短編集|アンソロジー|ファンブック|ガイドブック|画集|設定資料|公式|スピンオフ|\bSSS\b|\bSS\b|\bEX\b)/i.test(s)) {
      return true;
    }
    if (/(?:[（(\[【〈《]\s*(?:第\s*|vol\.?\s*)?0\s*[巻卷]?\s*[)）\]】〉》]|(?:第\s*0\s*[巻卷]|vol\.?\s*0|0\s*[巻卷]|\s+0))\s*$/i.test(s)) {
      return true;
    }
    return false;
  }

  function extractBangumiSeriesVolumes(doc = document) {
    const results = [];
    const sections = doc.querySelectorAll('.subject_section');
    for (const sec of sections) {
      const h2 = sec.querySelector('h2.subtitle');
      const heading = (h2?.textContent || '').trim();
      if (!/^单行本/.test(heading)) continue;
      sec.querySelectorAll('ul li').forEach((li) => {
        const a = li.querySelector('a[href*="/subject/"]');
        if (!a) return;
        const href = a.getAttribute('href') || '';
        const m = href.match(/\/subject\/(\d+)/);
        if (!m) return;
        const title = extractCleanBgmItemTitle(li);
        if (!title) return;
        results.push({
          subjectId: m[1],
          href,
          title,
          volInfo: extractVolumeInfo(title),
          releaseDateInfo: extractBgmItemReleaseDate(li),
          liEl: li
        });
      });
      if (results.length > 0) break;
    }
    if (results.length >= 2) {
      const hasExplicitVol1 = results.some((v) => v.volInfo && (v.volInfo.num === 1 || v.volInfo.partOrder === 'first'));
      const followIdx = results.findIndex((v) => v.volInfo && (v.volInfo.num === 2 || v.volInfo.num === 3));
      if (!hasExplicitVol1 && followIdx >= 1) {
        for (let i = 0; i < Math.min(followIdx, 2); i++) {
          if (!results[i].volInfo && !isSpecialOrZeroVolumeTitle(results[i].title)) {
            results[i].volInfo = { num: 1, rawNum: '1', partOrder: null, suffix: '', inferred: true };
            break;
          }
        }
      }
    }
    return results;
  }

  function extractBangumiRelatedAdaptationTitles(doc = document) {
    const out = [];
    const seen = new Set();
    const sections = doc.querySelectorAll('.subject_section');
    for (const sec of sections) {
      const h2 = sec.querySelector('h2.subtitle');
      const heading = (h2?.textContent || '').trim();
      if (!/^关联条目/.test(heading)) continue;
      let curSub = '';
      sec.querySelectorAll('ul li').forEach((li) => {
        const subEl = li.querySelector('.sub, span.tip, small');
        const subTxt = (subEl?.textContent || '').trim();
        if (subTxt) curSub = subTxt;
        if (!/^(动画|改编|动画版)$/.test(curSub)) return;
        const title = extractCleanBgmItemTitle(li);
        if (!title || title.length < 2) return;
        if (/(?:Lv\.?\s*\d|第\s*\d+\s*[期季]|Season\s*\d|OVA|OAD|劇場版|映画|総集編|外伝|スピンオフ|アンソロジー|画集|設定資料)/i.test(title)) return;
        const key = title.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          out.push(title);
        }
      });
      if (out.length > 0) break;
    }
    return out.slice(0, 2);
  }

  function extractSeriesFallbackTitlesFromDoc(doc, seriesTitle) {
    const out = [];
    const push = (t) => {
      const s = (t || '').trim();
      if (s.length >= 2 && !out.includes(s)) out.push(s);
    };
    const pNorm = (seriesTitle || '').normalize('NFKC').trim();
    const pCore = pNorm.replace(/\s*(?:シリーズ|系列|series)\s*$/i, '').trim();
    const vols = extractBangumiSeriesVolumes(doc);
    if (vols.length > 0) {
      const vol1 = vols.find((v) => v.volInfo && (v.volInfo.num === 1 || v.volInfo.partOrder === 'first')) || vols[0];
      const vol1Base = stripVolumeInfo(vol1.title || '').trim();
      if (vol1Base && vol1Base.length >= 2) {
        let vol1Core = vol1Base;
        if (pCore && pCore.length >= 2 && vol1Core.includes(pCore) && vol1Core !== pCore) {
          vol1Core = vol1Core
            .replace(pCore, '')
            .replace(/^\s*\d{1,3}(?:\.\d)?\s+/, '')
            .replace(/\s+\d{1,3}(?:\.\d)?\s*$/, '')
            .replace(/^[\s:：―—–\-~〜～]+|[\s:：―—–\-~〜～]+$/g, '')
            .trim();
        }
        if (vol1Core && vol1Core !== pNorm) push(vol1Core);
        if (vol1Base !== vol1Core && vol1Base !== pNorm) push(vol1Base);
      }
    }
    extractBangumiRelatedAdaptationTitles(doc).forEach((at) => {
      if (at !== pNorm && at !== pCore) push(at);
    });
    return out;
  }

  async function fetchParentSeriesFallbackTitles(parentSeriesInfo) {
    if (!parentSeriesInfo || !parentSeriesInfo.subjectId) return [];
    try {
      const url = `/subject/${parentSeriesInfo.subjectId}`;
      const res = await fetch(url, { credentials: 'same-origin' });
      if (!res.ok) return [];
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const h1 = doc.querySelector('#headerSubject h1.nameSingle a, h1.nameSingle a');
      const parentTitle = (h1?.textContent || parentSeriesInfo.title || '').trim();
      return extractSeriesFallbackTitlesFromDoc(doc, parentTitle);
    } catch {
      return [];
    }
  }

  function parseSubDeckVol(rawTitle) {
    const st = (rawTitle || '').normalize('NFKC').trim();
    if (!st) return null;
    let m = st.match(/(?:vol(?:ume)?\.?\s*|(?:^|[\s_\-–—:：])v\.?\s*|第\s*|#\s*|[（(\[【〈《]\s*|\s+|^)(\d{1,3}(?:\.\d)?)(?:\s*[巻卷)）\]】〉》](?:\s+(.+)|$)|\s+(.+)|$)/i);
    if (m) return { num: Number(m[1]), rest: (m[2] || m[3] || '').trim() };
    m = st.match(/(\d{1,3}(?:\.\d)?)\s*[巻卷](?:\s+(.+)|$)/);
    if (m) return { num: Number(m[1]), rest: (m[2] || '').trim() };
    m = st.match(/[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fffー・。！？!?_\-–—:：](\d{1,3}(?:\.\d)?)$/);
    if (m) return { num: Number(m[1]), rest: '' };
    m = st.match(/^0*(\d{1,3}(?:\.\d)?)(?:\s*[\.\-–—:：]\s*|\s+)(.*)$/);
    if (m) return { num: Number(m[1]), rest: (m[2] || '').trim() };
    return null;
  }

  function shouldInferFirstVolume(primaryTitle, volumeInfo, parentSeriesInfo, parentDeck, releaseDateInfo) {
    if (volumeInfo || !parentSeriesInfo) return false;
    if (isSpecialOrZeroVolumeTitle(primaryTitle)) return false;
    const normP = normalizeStrict(primaryTitle);
    if (!normP) return false;
    const parentBase = (parentSeriesInfo.title || '').normalize('NFKC').replace(/\s*(?:シリーズ|系列|series)\s*$/i, '').trim();
    const normParent = normalizeStrict(parentBase);
    const normParentDeck = parentDeck ? normalizeStrict(parentDeck.originalTitle || '') : '';
    if ((normParent && normP === normParent) || (normParentDeck && normP === normParentDeck)) {
      return true;
    }
    if (releaseDateInfo && parentDeck && parentDeck.releaseDate) {
      const pd = String(parentDeck.releaseDate).slice(0, 10);
      if ((releaseDateInfo.full && pd === releaseDateInfo.full) ||
          (releaseDateInfo.ym && pd.slice(0, 7) === releaseDateInfo.ym)) {
        return true;
      }
    }
    return false;
  }

  function resolveMatchedVolumeMeta(volumeInfo, subDeck, inferredFirst) {
    if (volumeInfo) {
      return {
        volumeNumber: volumeInfo.num,
        volumeLabel: volumeInfo.suffix ? `${volumeInfo.rawNum} ${volumeInfo.suffix}` : volumeInfo.rawNum
      };
    }
    if (subDeck) {
      const parsed = parseSubDeckVol(subDeck.originalTitle) || parseSubDeckVol(subDeck.romajiTitle) || parseSubDeckVol(subDeck.englishTitle);
      if (parsed && Number.isFinite(parsed.num)) {
        return {
          volumeNumber: parsed.num,
          volumeLabel: parsed.rest ? `${parsed.num} ${parsed.rest}` : String(parsed.num)
        };
      }
      if (inferredFirst) {
        return { volumeNumber: 1, volumeLabel: '1' };
      }
    }
    return { volumeNumber: null, volumeLabel: null };
  }

  function matchSubDeckByVolume(subDecks, volInfo, primaryTitle, options = {}) {
    if (!Array.isArray(subDecks) || subDecks.length === 0 || (!volInfo && !primaryTitle && !options?.inferFirstVolume)) return null;
    const normPrimary = normalizeStrict(primaryTitle);
    const normSuffix = volInfo && volInfo.suffix ? normalizeStrict(volInfo.suffix) : '';
    const releaseDateInfo = options && options.releaseDateInfo ? options.releaseDateInfo : null;
    const inferFirstVolume = Boolean(options && options.inferFirstVolume);

    if (normPrimary) {
      const exactSub = subDecks.find((sub) => {
        if (!sub) return false;
        const subTitle = (sub.originalTitle || sub.romajiTitle || sub.englishTitle || '').normalize('NFKC').trim();
        return normalizeStrict(subTitle) === normPrimary;
      });
      if (exactSub) return exactSub;
    }

    let targetNum = volInfo ? volInfo.num : null;
    if (targetNum == null && volInfo && volInfo.partOrder) {
      const tokenRe = volInfo.partOrder === 'first'
        ? /(?:^|[\s(（\[【])(?:上|前)[巻卷編编]?(?:[\s)）\]】]|$)/
        : (volInfo.partOrder === 'middle'
          ? /(?:^|[\s(（\[【])中[巻卷編编]?(?:[\s)）\]】]|$)/
          : /(?:^|[\s(（\[【])(?:下|後)[巻卷編编]?(?:[\s)）\]】]|$)/);
      const directPart = subDecks.find((sub) => sub && tokenRe.test((sub.originalTitle || sub.romajiTitle || '').normalize('NFKC')));
      if (directPart) return directPart;
      if (volInfo.partOrder === 'first') targetNum = 1;
      else if (volInfo.partOrder === 'middle') targetNum = subDecks.length >= 3 ? 2 : null;
      else if (volInfo.partOrder === 'last') targetNum = subDecks.length >= 2 ? subDecks.length : null;
    }

    if (targetNum == null && releaseDateInfo) {
      if (releaseDateInfo.full) {
        const fullMatches = subDecks.filter((sub) => sub && String(sub.releaseDate || '').slice(0, 10) === releaseDateInfo.full);
        if (fullMatches.length === 1) return fullMatches[0];
        if (fullMatches.length > 1 && inferFirstVolume) {
          const vol1Full = fullMatches.find((sub) => (parseSubDeckVol(sub.originalTitle) || parseSubDeckVol(sub.romajiTitle))?.num === 1);
          if (vol1Full) return vol1Full;
        }
      }
      if (releaseDateInfo.ym) {
        const ymMatches = subDecks.filter((sub) => sub && String(sub.releaseDate || '').slice(0, 7) === releaseDateInfo.ym);
        if (ymMatches.length === 1) return ymMatches[0];
      }
    }

    if (targetNum == null && inferFirstVolume) {
      targetNum = 1;
    }

    let bestSub = null;
    let bestScore = 0;

    for (const sub of subDecks) {
      if (!sub) continue;
      if (targetNum != null) {
        const parsed = parseSubDeckVol(sub.originalTitle) || parseSubDeckVol(sub.romajiTitle) || parseSubDeckVol(sub.englishTitle);
        if (!parsed || parsed.num !== targetNum) continue;

        const subRest = parsed.rest;
        const normSubRest = normalizeStrict(subRest);
        let score = 100;

        if (normSuffix) {
          if (normSubRest && (normSubRest === normSuffix || normSubRest.includes(normSuffix) || normSuffix.includes(normSubRest))) {
            score += 45;
          } else if (!normSubRest) {
            score -= 15;
          } else {
            score -= 30;
          }
        } else {
          if (!normSubRest) score += 20;
          else score -= 12;
        }

        if (releaseDateInfo && sub.releaseDate) {
          const sd = String(sub.releaseDate).slice(0, 10);
          if (releaseDateInfo.full && sd === releaseDateInfo.full) score += 20;
          else if (releaseDateInfo.ym && sd.slice(0, 7) === releaseDateInfo.ym) score += 10;
        }

        if (score > bestScore) {
          bestScore = score;
          bestSub = sub;
        }
      }
    }

    if (!bestSub && targetNum === 1 && subDecks.length >= 2) {
      const firstSub = subDecks[0];
      const firstParsed = firstSub ? (parseSubDeckVol(firstSub.originalTitle) || parseSubDeckVol(firstSub.romajiTitle) || parseSubDeckVol(firstSub.englishTitle)) : null;
      const hasVol2 = subDecks.slice(1).some((sub) => {
        if (!sub) return false;
        const p = parseSubDeckVol(sub.originalTitle) || parseSubDeckVol(sub.romajiTitle) || parseSubDeckVol(sub.englishTitle);
        return p && p.num === 2;
      });
      if (firstSub && !firstParsed && hasVol2) return firstSub;
    }

    if (!bestSub && normPrimary && normPrimary.length >= 4) {
      const normStripped = normalizeStrict(stripVolumeInfo(primaryTitle));
      let bestSubMatch = null;
      let bestSubLen = 0;
      for (const sub of subDecks) {
        if (!sub) continue;
        const subParsed = parseSubDeckVol(sub.originalTitle) || parseSubDeckVol(sub.romajiTitle) || parseSubDeckVol(sub.englishTitle);
        if (targetNum == null && subParsed) continue;
        const normSub = normalizeStrict(sub.originalTitle || sub.romajiTitle || '');
        if (normSub.length < 4) continue;
        if (targetNum != null && targetNum !== 1 && normStripped && normSub === normStripped) continue;
        const hit = normPrimary.startsWith(normSub) ||
          normPrimary.endsWith(normSub) ||
          normSub.startsWith(normPrimary) ||
          normSub.endsWith(normPrimary) ||
          normPrimary.includes(normSub) ||
          (normStripped && normStripped.length >= 4 && (normStripped === normSub || normStripped.startsWith(normSub) || normStripped.endsWith(normSub)));
        if (hit && normSub.length > bestSubLen) {
          bestSubLen = normSub.length;
          bestSubMatch = sub;
        }
      }
      if (bestSubMatch) return bestSubMatch;
    }

    if (!bestSub && targetNum != null && Number.isInteger(targetNum) && targetNum >= 1 && targetNum <= subDecks.length) {
      const numberedCount = subDecks.filter((sub) => {
        if (!sub) return false;
        const st = (sub.originalTitle || sub.romajiTitle || '').normalize('NFKC').trim();
        return /(?:vol(?:ume)?\.?\s*|第\s*|#\s*|[（(\[【]\s*|\s+|^)(\d{1,3}(?:\.\d)?)(?:\s*[巻卷)）\]】]|\s+|$)/i.test(st);
      }).length;
      if (numberedCount === 0 || numberedCount < subDecks.length / 2) {
        return subDecks[targetNum - 1] || null;
      }
    }

    return bestSub;
  }

  async function fetchAllJitenSubDecks(deckId, expectedCount = 0, forceRefresh = false) {
    if (!deckId) return [];
    const memKey = String(deckId);
    if (!forceRefresh && jitenSubDecksMemCache.has(memKey)) {
      return jitenSubDecksMemCache.get(memKey);
    }
    const cacheKey = JITEN_SUBDECKS_CACHE_PREFIX + deckId;
    if (!forceRefresh) {
      const saved = storeGet(cacheKey, null);
      if (saved && Array.isArray(saved.items) && Date.now() - (saved.ts || 0) < JITEN_TTL_MS) {
        jitenSubDecksMemCache.set(memKey, saved.items);
        return saved.items;
      }
    }

    const pageSize = 25;
    const maxPages = 10;
    const all = [];
    let total = expectedCount || 0;
    for (let page = 0; page < maxPages; page++) {
      const offset = page * pageSize;
      if (page > 0 && total > 0 && offset >= total) break;
      const resp = await queryJitenDeckDetail(deckId, offset);
      const subs = resp && resp.data && Array.isArray(resp.data.subDecks) ? resp.data.subDecks : [];
      if (typeof resp?.totalItems === 'number' && resp.totalItems > 0) total = resp.totalItems;
      if (subs.length === 0) break;
      all.push(...subs);
      if (subs.length < pageSize) break;
    }

    if (all.length > 0) {
      jitenSubDecksMemCache.set(memKey, all);
      storeSet(cacheKey, { ts: Date.now(), items: all });
    }
    return all;
  }

  async function findMatchingSubDeck(parentDeck, volInfo, primaryTitle, options = {}) {
    if (!parentDeck || !parentDeck.deckId || !(parentDeck.childrenDeckCount > 0) || (!volInfo && !primaryTitle && !options?.inferFirstVolume)) return null;
    const allSubs = await fetchAllJitenSubDecks(parentDeck.deckId, parentDeck.childrenDeckCount);
    return matchSubDeckByVolume(allSubs, volInfo, primaryTitle, options);
  }

  function extractBangumiReleaseDate() {
    let rawDate = '';
    document.querySelectorAll('#infobox li').forEach((li) => {
      if (rawDate) return;
      const tipEl = li.querySelector('span.tip');
      if (!tipEl) return;
      const label = (tipEl.textContent || '').trim();
      if (/^(发售日|発売日|放送开始|放送開始|开始|开始连载|连载开始|上映年度|发行日期|出版日期)/.test(label)) {
        const clone = li.cloneNode(true);
        clone.querySelectorAll('span.tip').forEach((el) => el.remove());
        rawDate = (clone.textContent || '').trim();
      }
    });
    if (!rawDate) return null;
    const m = rawDate.match(/(\d{4})[年\/\-](\d{1,2})[月\/\-](\d{1,2})/);
    if (m) {
      const y = m[1];
      const mo = m[2].padStart(2, '0');
      const d = m[3].padStart(2, '0');
      return { full: `${y}-${mo}-${d}`, ym: `${y}-${mo}`, year: y };
    }
    const ym = rawDate.match(/(\d{4})[年\/\-](\d{1,2})/);
    if (ym) {
      return { full: null, ym: `${ym[1]}-${ym[2].padStart(2, '0')}`, year: ym[1] };
    }
    const y = rawDate.match(/(\d{4})/);
    return y ? { full: null, ym: null, year: y[1] } : null;
  }

  function isSeriesSubjectPage(primaryTitle) {
    const typeTags = Array.from(document.querySelectorAll('#headerSubject h1.nameSingle small.grey, h1.nameSingle small.grey'))
      .map((el) => (el.textContent || '').trim())
      .join(' ');
    if (/系列|シリーズ|series/i.test(typeTags)) return true;
    const hasVolumeSection = Array.from(document.querySelectorAll('.subject_section h2.subtitle'))
      .some((el) => /^单行本/.test((el.textContent || '').trim()));
    if (hasVolumeSection) return true;
    return /(?:シリーズ|系列|series)\s*$/i.test((primaryTitle || '').trim());
  }

  const JITEN_EDITION_TERM = '(?:final\\s+complete|complete\\s+edition|complete|hd[-\\s]?2d(?:\\s+remake)?|hd\\s+remaster(?:ed)?|remaster(?:ed)?|remake|definitive\\s+edition|director\'?s\\s+cut|extended(?:\\s+edition)?|steam\\s+edition|switch\\s+edition|pc\\s+edition|full\\s*voice(?:\\s+edition)?|deluxe\\s+edition|ultimate\\s+edition|special\\s+edition|standard\\s+edition|anniversary\\s+edition|memorial\\s+edition|memorial\\s+box|limited\\s+edition|renewal|re:boot|realta\\s+nua|all\\s+ages|hd\\s+edition|hd|plus|elite|(?:the\\s+)?royal|(?:the\\s+)?golden|reload|portable|fes|vengeance|international|final\\s+mix|(?:ザ[・\\s]?)?ロイヤル|(?:ザ[・\\s]?)?ゴールデン|リロード|ポータブル|フェス|ヴェンジェンス|ファイナル\\s*ミックス|インターナショナル|デラックス|アルティメット|コンプリート|ディレクターズ\\s*カット|ディフィニティブ|エクステンデッド|プラス|エリート|完全版|新装版|豪華版|決定版|復刻版|特別版|通常版|記念版|限定版|フルボイス(?:hd)?版?|hd版|リマスター版?|リメイク版?|全年齢(?:対象)?版|リニューアル版?)';
  const JITEN_EDITION_WRAPPED_RE = new RegExp(`\\s*(?:[-－–—~〜～]+\\s*${JITEN_EDITION_TERM}\\s*[-－–—~〜～]*|[（(\\[【]\\s*${JITEN_EDITION_TERM}\\s*[)）\\]】]|\\s+${JITEN_EDITION_TERM})\\s*$`, 'i');

  function stripJitenEditionSuffix(raw) {
    let cur = (raw || '').normalize('NFKC').trim();
    for (let i = 0; i < 4; i++) {
      const next = cur.replace(JITEN_EDITION_WRAPPED_RE, '').replace(/[\s\-－–—]+$/, '').trim();
      if (!next || next === cur || next.length < 3) break;
      cur = next;
    }
    return cur;
  }

  function extractGameInstallmentNum(raw) {
    const base = stripJitenEditionSuffix(raw || '');
    if (!base) return null;
    const uRomanMap = { 'Ⅱ': 2, 'Ⅲ': 3, 'Ⅳ': 4, 'Ⅴ': 5, 'Ⅵ': 6, 'Ⅶ': 7, 'Ⅷ': 8, 'Ⅸ': 9, 'Ⅹ': 10, 'Ⅺ': 11, 'Ⅻ': 12 };
    const uM = base.match(/[ⅡⅢⅣⅤⅥⅦⅧⅨⅩⅪⅫ]/);
    if (uM && uRomanMap[uM[0]]) return uRomanMap[uM[0]];
    const s = base.normalize('NFKC').trim();
    const head = s.split(/\s*(?:[:：]|[~〜～]|\s+[-－–—]\s+)\s*/)[0].trim();
    const arabM = head.match(/(?:^|[^\d.])(\d{1,2})(?:\s*$|(?=\s+[^\d]))/);
    if (arabM) {
      const n = Number(arabM[1]);
      if (n >= 0 && n <= 20) return n;
    }
    const romanMap = { II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10, XI: 11, XII: 12 };
    const rM = head.match(/(?:^|[^A-Za-z])(XII|XI|IX|VIII|VII|VI|IV|III|II|X|V)(?=\s*$|\s+)/);
    if (rM && romanMap[rM[1]]) return romanMap[rM[1]];
    return null;
  }

  function insertSpaceBeforeTrailingNum(raw) {
    const s = (raw || '').normalize('NFKC').trim();
    if (!s) return '';
    return s
      .replace(/([^\d\s])(\d{1,2})(?=$|\s|[:：~〜～\-－–—])/g, '$1 $2')
      .replace(/([\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff])(XII|XI|IX|VIII|VII|VI|IV|III|II|X|V|I)(?=$|\s|[:：~〜～\-－–—])/g, '$1 $2');
  }

  function splitMajorClauses(raw) {
    return (raw || '')
      .normalize('NFKC')
      .split(/\s*(?:[:：]|[~〜～]+|[―—–]+|\s+[-‐]\s+|\s*[／/]\s*)\s*/)
      .map((s) => normalizeStrict(s))
      .filter((s) => s.length >= 3);
  }

  function extractKatakanaCoreSuffix(raw) {
    const s = (raw || '').normalize('NFKC').trim();
    const m = s.match(/^[\u4e00-\u9fff・·\s]{2,12}([\u30a0-\u30ffー]{4,20})$/);
    return m ? m[1].trim() : '';
  }

  const GAME_SPINOFF_RE = /(?:^|\s)(?:q\d?|striker[s]?|scramble|tactica|dancing|arena|ultimax|warriors|musou|gaiden|spinoff|spin-off)(?=$|\s|[:：\-])|(?:スクランブル|タクティカ|ダンシング|アリーナ|無双|外伝|スピンオフ|番外)/i;

  function stripSubtitleDelimiters(raw) {
    const cur = (raw || '').normalize('NFKC').trim();
    if (!cur) return '';
    const stripped = cur
      .replace(/\s*[~〜～][^~〜～]{2,60}[~〜～]\s*$/, '')
      .replace(/\s+[-－–—][^-－–—]{2,45}[-－–—]\s*$/, '')
      .replace(/\s*[\[【][^\]】]{2,40}[\]】]\s*$/, '')
      .trim();
    return stripped.length >= 4 ? stripped : cur;
  }

  function sanitizeTitleForJitenSearch(raw) {
    return (raw || '')
      .normalize('NFKC')
      .replace(/[†‡✝✟+＋×☆★♪♥♡・·／/]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function stripInlinePartMarker(raw) {
    const cur = (raw || '').normalize('NFKC').trim();
    if (!cur) return '';
    const cleaned = cur
      .replace(/(?:\s|^)(?:part|season|cour)\s*\d+(?=\s|[『「《【(\[]|$)/gi, ' ')
      .replace(/(?:\s|^)第\s*\d+\s*[部章編编期シーズン](?=\s|[『「《【(\[]|$)/g, ' ')
      .replace(/[『』「」《》]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return cleaned.length >= 3 ? cleaned : cur;
  }

  function extractQuotedSubtitle(raw) {
    const cur = (raw || '').normalize('NFKC').trim();
    const m = cur.match(/[『「《]([^』」》]{3,40})[』」》]/);
    return m ? m[1].trim() : '';
  }

  function splitTitleSegments(raw) {
    return (raw || '')
      .normalize('NFKC')
      .split(/\s*[―—–:：~〜～]+\s*|\s+[-‐]\s+|\s+/)
      .map((seg) => normalizeStrict(seg))
      .filter((seg) => seg.length >= 2);
  }

  function isSegmentPermutationMatch(rawA, rawB) {
    const segsA = splitTitleSegments(rawA);
    const segsB = splitTitleSegments(rawB);
    if (segsA.length < 2 || segsB.length < 2) return false;
    const joinedA = segsA.join('');
    const joinedB = segsB.join('');
    if (joinedA.length < 6 || joinedA.length !== joinedB.length) return false;
    if (segsA.length === segsB.length) {
      const sortedA = [...segsA].sort().join('|');
      const sortedB = [...segsB].sort().join('|');
      if (sortedA === sortedB) return true;
    }
    const revA = [...segsA].reverse().join('');
    return revA === joinedB;
  }

  function scoreJitenDeck(deck, bgmTitles, desiredPart, categoryInfo, releaseDateInfo, isSeries) {
    if (!deck || !categoryInfo.allowedMediaTypes.includes(deck.mediaType)) {
      return { score: 0, matchKind: 'none' };
    }

    const rawCandidateTexts = [deck.originalTitle, deck.romajiTitle, deck.englishTitle];
    if (Array.isArray(deck.aliases)) rawCandidateTexts.push(...deck.aliases);

    const exactCands = [];
    const editionCands = [];
    const seenExact = new Set();
    const seenEdition = new Set();

    rawCandidateTexts.forEach((t) => {
      if (typeof t !== 'string' || t.trim().length < 2) return;
      const clean = t.trim();
      const sStrict = normalizeStrict(clean);
      const sLoose = normalizeLoose(clean);
      if (sStrict.length >= 2 && !seenExact.has(sStrict)) {
        seenExact.add(sStrict);
        exactCands.push({
          raw: clean,
          strict: sStrict,
          loose: sLoose,
          segs: splitTitleSegments(clean),
          clauses: splitMajorClauses(clean),
          isSpinoff: categoryInfo.kind === 'game' && GAME_SPINOFF_RE.test(clean)
        });
      }
      const edStripped = stripJitenEditionSuffix(clean);
      const eStrict = normalizeStrict(edStripped);
      if (eStrict.length >= 2 && eStrict !== sStrict && !seenEdition.has(eStrict)) {
        seenEdition.add(eStrict);
        editionCands.push({ strict: eStrict, loose: normalizeLoose(edStripped) });
      }
      if (categoryInfo.kind === 'game') {
        const subStripped = stripJitenEditionSuffix(stripSubtitleDelimiters(clean));
        const subStrict = normalizeStrict(subStripped);
        if (subStrict.length >= 3 && subStrict !== sStrict && !seenEdition.has(subStrict)) {
          seenEdition.add(subStrict);
          editionCands.push({ strict: subStrict, loose: normalizeLoose(subStripped) });
        }
      }
    });

    if (exactCands.length === 0) return { score: 0, matchKind: 'none' };

    const bgmHasGameSpinoff = categoryInfo.kind === 'game' && bgmTitles.some((t) => GAME_SPINOFF_RE.test(t.text || ''));
    let bestScore = 0;
    let bestKind = 'none';
    let jpBestScore = 0;
    let latinBestScore = 0;

    const updateBest = (s, kind, isCjkQuery) => {
      if (s > bestScore) {
        bestScore = s;
        bestKind = kind;
      }
      if (isCjkQuery) {
        if (s > jpBestScore) jpBestScore = s;
      } else if (s > latinBestScore) {
        latinBestScore = s;
      }
    };

    for (const bgm of bgmTitles) {
      const priBonus = Math.min(bgm.priority, 12) * 0.5;
      const qRawStrict = normalizeStrict(bgm.text);
      const qRawLoose = normalizeLoose(bgm.text);
      const qEdText = stripJitenEditionSuffix(bgm.text);
      const qEdStrict = normalizeStrict(qEdText);
      const qSubText = categoryInfo.kind === 'game' ? stripJitenEditionSuffix(stripSubtitleDelimiters(bgm.text)) : qEdText;
      const qSubStrict = normalizeStrict(qSubText);
      const qClauses = splitMajorClauses(bgm.text);
      const qKataCore = extractKatakanaCoreSuffix(bgm.text);
      const qKataCoreStrict = qKataCore ? normalizeStrict(qKataCore) : '';

      if (qRawStrict.length < 2) continue;
      const qHasCjk = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]/.test(qRawStrict);
      const qInstNum = categoryInfo.kind === 'game' ? extractGameInstallmentNum(bgm.text) : null;

      for (const c of exactCands) {
        const cInstNum = categoryInfo.kind === 'game' ? extractGameInstallmentNum(c.raw) : null;
        const gameInstallmentMismatch = categoryInfo.kind === 'game' && qInstNum !== cInstNum;
        const gameSpinoffMismatch = categoryInfo.kind === 'game' && !bgmHasGameSpinoff && c.isSpinoff;
        const gameGuardOk = !gameInstallmentMismatch && !gameSpinoffMismatch;

        if (qRawStrict === c.strict) {
          updateBest(106 + priBonus, 'exact', qHasCjk);
        } else if (qRawLoose && qRawLoose === c.loose) {
          updateBest(98 + priBonus, 'exact', qHasCjk);
        } else if (isSegmentPermutationMatch(bgm.text, c.raw)) {
          updateBest(102 + priBonus, 'exact', qHasCjk);
        } else if (qEdStrict && qEdStrict !== qRawStrict && qEdStrict === c.strict) {
          updateBest(96 + priBonus, 'edition', qHasCjk);
        } else if (
          gameGuardOk &&
          c.clauses.length >= 2 &&
          ((qHasCjk && qRawStrict.length >= 4) || (!qHasCjk && qRawStrict.length >= 5)) &&
          (c.clauses[0] === qRawStrict || c.clauses[c.clauses.length - 1] === qRawStrict)
        ) {
          updateBest(94 + priBonus, 'exact', qHasCjk);
        } else if (
          gameGuardOk &&
          qClauses.length >= 2 &&
          c.strict.length >= 4 &&
          (qClauses[0] === c.strict || qClauses[qClauses.length - 1] === c.strict)
        ) {
          updateBest(94 + priBonus, 'exact', qHasCjk);
        } else if (gameGuardOk && qKataCoreStrict && qKataCoreStrict === c.strict) {
          updateBest(86 + priBonus, 'exact', qHasCjk);
        } else if (categoryInfo.kind === 'game' && gameGuardOk && qSubStrict && qSubStrict !== qRawStrict && qSubStrict === c.strict) {
          updateBest(88 + priBonus, 'edition', qHasCjk);
        } else if (gameGuardOk && c.segs && c.segs.length >= 2 && qRawStrict.length >= 4 && c.segs[0] === qRawStrict) {
          updateBest(90 + priBonus, 'exact', qHasCjk);
        } else if (gameGuardOk && c.strict.startsWith(qRawStrict) && ((qHasCjk && qRawStrict.length >= 4) || (!qHasCjk && qRawStrict.length >= 6))) {
          const ratio = qRawStrict.length / c.strict.length;
          const minRatio = isSeries ? 0.42 : 0.45;
          if (ratio >= minRatio) {
            updateBest((isSeries ? 74 : 70) + Math.round(ratio * 18) + priBonus, 'fuzzy', qHasCjk);
          }
        } else if (gameGuardOk && (c.strict.includes(qRawStrict) || qRawStrict.includes(c.strict))) {
          const ratio = Math.min(qRawStrict.length, c.strict.length) / Math.max(qRawStrict.length, c.strict.length);
          if (ratio >= 0.72) {
            updateBest(70 + Math.round(ratio * 18) + priBonus, 'fuzzy', qHasCjk);
          }
        }
      }

      for (const c of editionCands) {
        if (qRawStrict === c.strict || (qEdStrict && qEdStrict === c.strict)) {
          updateBest(96 + priBonus, 'edition', qHasCjk);
        } else if (categoryInfo.kind === 'game' && qSubStrict && qSubStrict === c.strict) {
          updateBest(88 + priBonus, 'edition', qHasCjk);
        }
      }
    }

    if (jpBestScore >= 70 && latinBestScore >= 70) {
      bestScore += 10;
    }

    if (bestScore < 70) return { score: 0, matchKind: 'none' };

    const prefIdx = categoryInfo.preferredMediaTypes.indexOf(deck.mediaType);
    if (prefIdx === 0) bestScore += 10;
    else if (prefIdx > 0) bestScore += Math.max(0, 6 - prefIdx * 2);

    const deckPart = detectSeasonOrPart(`${deck.originalTitle || ''} ${deck.romajiTitle || ''} ${deck.englishTitle || ''}`);
    const deckDate = typeof deck.releaseDate === 'string' ? deck.releaseDate.slice(0, 10) : '';
    const isEpisodicKind = categoryInfo.kind === 'anime' || categoryInfo.kind === 'real';

    if (isEpisodicKind) {
      if (desiredPart != null) {
        if (deckPart === desiredPart) {
          bestScore += 14;
        } else if (deckPart != null) {
          return { score: 0, matchKind: 'none' };
        } else {
          const rawPrimaryStrict = bgmTitles[0] ? normalizeStrict(bgmTitles[0].text) : '';
          const matchedFullUnstripped = Boolean(rawPrimaryStrict) && exactCands.some((c) => c.strict === rawPrimaryStrict);
          const sameReleaseYm = Boolean(releaseDateInfo && releaseDateInfo.ym && deckDate.length >= 7 && deckDate.slice(0, 7) === releaseDateInfo.ym);
          if (!matchedFullUnstripped && !sameReleaseYm) {
            return { score: 0, matchKind: 'none' };
          }
          bestScore -= 10;
        }
      } else if (deckPart != null) {
        const rawPrimaryStrict = bgmTitles[0] ? normalizeStrict(bgmTitles[0].text) : '';
        const matchedFullUnstripped = Boolean(rawPrimaryStrict) && exactCands.some((c) => c.strict === rawPrimaryStrict);
        if (!matchedFullUnstripped) {
          return { score: 0, matchKind: 'none' };
        }
      }
    } else {
      if (desiredPart != null) {
        if (deckPart === desiredPart) bestScore += 14;
        else if (deckPart == null) bestScore -= 10;
        else bestScore -= 20;
      } else if (deckPart != null) {
        bestScore -= 14;
      }
    }

    if (releaseDateInfo && deckDate.length >= 4) {
      if (releaseDateInfo.full && deckDate === releaseDateInfo.full) bestScore += 22;
      else if (releaseDateInfo.ym && deckDate.slice(0, 7) === releaseDateInfo.ym) bestScore += 12;
      else if (releaseDateInfo.year && deckDate.slice(0, 4) === releaseDateInfo.year) bestScore += 6;
    }

    if (typeof deck.popularityRank === 'number' && deck.popularityRank > 0 && deck.popularityRank <= 500) {
      bestScore += 3;
    }

    return { score: bestScore, matchKind: bestKind };
  }

  async function fetchJitenDecks(primaryTitle, bgmTitles, categoryInfo, subjectId, forceRefresh = false) {
    const cacheKey = subjectId ? JITEN_CACHE_PREFIX + subjectId : null;
    if (!forceRefresh && cacheKey) {
      const saved = storeGet(cacheKey, null);
      if (saved && saved.primary && Date.now() - (saved.ts || 0) < JITEN_TTL_MS) {
        return {
          primary: saved.primary,
          parentDeck: saved.parentDeck || null,
          volumeNumber: saved.volumeNumber || null,
          volumeLabel: saved.volumeLabel || null,
          isSeriesFallback: Boolean(saved.isSeriesFallback),
          isSeriesPage: Boolean(saved.isSeriesPage),
          matchKind: saved.matchKind || 'exact',
          related: Array.isArray(saved.related) ? saved.related : []
        };
      }
    }

    const isBook = categoryInfo.kind === 'book';
    const isGame = categoryInfo.kind === 'game';
    const isSeries = isSeriesSubjectPage(primaryTitle);
    const volumeInfo = isBook && !isSeries ? extractVolumeInfo(primaryTitle) : null;
    let volumeNumber = volumeInfo ? volumeInfo.num : null;
    let volumeLabel = volumeInfo ? (volumeInfo.suffix ? `${volumeInfo.rawNum} ${volumeInfo.suffix}` : volumeInfo.rawNum) : null;
    const strippedVolTitle = volumeInfo ? stripVolumeInfo(primaryTitle) : '';
    const parentSeriesInfo = isBook && !isSeries ? extractBangumiParentSeriesInfo() : null;
    const parentSeriesTitle = parentSeriesInfo ? parentSeriesInfo.title : '';
    const releaseDateInfo = extractBangumiReleaseDate();

    if (isBook && !isSeries && !forceRefresh && parentSeriesInfo && parentSeriesInfo.subjectId && (volumeInfo || primaryTitle)) {
      const parentCached = storeGet(JITEN_CACHE_PREFIX + parentSeriesInfo.subjectId, null);
      if (parentCached && parentCached.primary && parentCached.primary.childrenDeckCount > 0 && Date.now() - (parentCached.ts || 0) < JITEN_TTL_MS) {
        const inferFirstVolume = shouldInferFirstVolume(primaryTitle, volumeInfo, parentSeriesInfo, parentCached.primary, releaseDateInfo);
        const subDeck = await findMatchingSubDeck(parentCached.primary, volumeInfo, primaryTitle, { releaseDateInfo, inferFirstVolume });
        if (subDeck) {
          const resolvedVol = resolveMatchedVolumeMeta(volumeInfo, subDeck, inferFirstVolume);
          const fastResult = {
            primary: {
              ...subDeck,
              mediaType: parentCached.primary.mediaType,
              externalRating: parentCached.primary.externalRating
            },
            parentDeck: parentCached.primary,
            volumeNumber: resolvedVol.volumeNumber,
            volumeLabel: resolvedVol.volumeLabel,
            isSeriesFallback: false,
            isSeriesPage: false,
            matchKind: 'exact',
            related: []
          };
          if (cacheKey) storeSet(cacheKey, { ts: Date.now(), ...fastResult });
          return fastResult;
        }
      }
    }

    const seriesVol1Titles = (isBook && isSeries) ? extractSeriesFallbackTitlesFromDoc(document, primaryTitle) : [];

    const effectiveTitles = [...bgmTitles];
    const seenT = new Set(effectiveTitles.map((t) => t.text.toLowerCase()));
    const addEffective = (raw, priority) => {
      if (!raw) return;
      generateCoreVariants(raw).forEach((v) => {
        const k = v.toLowerCase();
        if (k.length >= 2 && !seenT.has(k)) {
          seenT.add(k);
          effectiveTitles.push({ text: v, priority });
        }
      });
    };

    addEffective(strippedVolTitle, 11);
    addEffective(parentSeriesTitle, 10);
    seriesVol1Titles.forEach((vt, idx) => addEffective(vt, idx === 0 ? 9 : 8));
    if (parentSeriesInfo && parentSeriesInfo.altTitle) addEffective(parentSeriesInfo.altTitle, 7);
    const partStrippedBase = stripInlinePartMarker(strippedVolTitle || primaryTitle);
    if (partStrippedBase && partStrippedBase !== primaryTitle && partStrippedBase !== strippedVolTitle) {
      addEffective(partStrippedBase, 11);
    }
    const partStrippedParent = parentSeriesTitle ? stripInlinePartMarker(parentSeriesTitle) : '';
    if (partStrippedParent && partStrippedParent !== parentSeriesTitle) {
      addEffective(partStrippedParent, 10);
    }
    if (isGame) {
      const edCore = stripJitenEditionSuffix(primaryTitle);
      const subCore = stripJitenEditionSuffix(stripSubtitleDelimiters(primaryTitle));
      addEffective(edCore, 11);
      addEffective(subCore, 10);
    }

    const searchQueries = [];
    const pushQuery = (q) => {
      const clean = (q || '').trim();
      if (clean.length >= 2 && !searchQueries.includes(clean)) searchQueries.push(clean);
    };

    const coreVariants = generateCoreVariants(primaryTitle);
    if (volumeInfo && strippedVolTitle && strippedVolTitle !== primaryTitle) {
      pushQuery(strippedVolTitle);
    }
    if (partStrippedBase && partStrippedBase !== primaryTitle) {
      pushQuery(partStrippedBase);
    }
    if (isSeries && coreVariants.length > 1) {
      pushQuery(coreVariants[coreVariants.length - 1]);
    }
    pushQuery(primaryTitle);
    const spacedPrimary = insertSpaceBeforeTrailingNum(primaryTitle);
    if (spacedPrimary && spacedPrimary !== primaryTitle) pushQuery(spacedPrimary);
    const quotedSub = extractQuotedSubtitle(strippedVolTitle || primaryTitle);
    if (quotedSub) pushQuery(quotedSub);
    if (isGame) {
      const edCore = stripJitenEditionSuffix(primaryTitle);
      const subCore = stripJitenEditionSuffix(stripSubtitleDelimiters(primaryTitle));
      if (edCore && edCore !== primaryTitle) {
        pushQuery(edCore);
        const spacedEd = insertSpaceBeforeTrailingNum(edCore);
        if (spacedEd && spacedEd !== edCore) pushQuery(spacedEd);
      }
      if (subCore && subCore !== primaryTitle) pushQuery(subCore);
      const sanitizedSub = sanitizeTitleForJitenSearch(subCore || edCore || primaryTitle);
      if (sanitizedSub && sanitizedSub !== primaryTitle) pushQuery(sanitizedSub);
    }
    for (let i = coreVariants.length - 1; i >= 0; i--) {
      pushQuery(coreVariants[i]);
    }
    const sanitizedPrimary = sanitizeTitleForJitenSearch(partStrippedBase || strippedVolTitle || primaryTitle);
    if (sanitizedPrimary && sanitizedPrimary !== primaryTitle) {
      pushQuery(sanitizedPrimary);
    }
    if (partStrippedParent) pushQuery(partStrippedParent);
    if (parentSeriesTitle) {
      const pCore = generateCoreVariants(parentSeriesTitle);
      pushQuery(pCore[pCore.length - 1] || parentSeriesTitle);
    }
    const jpAlias = effectiveTitles.find((t) =>
      t.text !== primaryTitle &&
      /[\u3040-\u30ff]/.test(t.text) &&
      t.text.length >= 3
    );
    if (jpAlias) pushQuery(jpAlias.text);
    const cjkAlias = effectiveTitles.find((t) =>
      t.text !== primaryTitle &&
      t.priority === 8 &&
      /[\u3400-\u4dbf\u4e00-\u9fff]{3,}/.test(t.text) &&
      t.text.length >= 3
    );
    if (cjkAlias) pushQuery(cjkAlias.text);
    const rawSegs = (strippedVolTitle || primaryTitle)
      .normalize('NFKC')
      .split(/\s*[―—–:：~〜～]+\s*|\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 4);
    if (rawSegs.length >= 2) {
      pushQuery(rawSegs[rawSegs.length - 1]);
      pushQuery(rawSegs[0]);
    }
    seriesVol1Titles.forEach((vt) => pushQuery(vt));
    const kataCoreQuery = extractKatakanaCoreSuffix(strippedVolTitle || primaryTitle);
    if (kataCoreQuery && kataCoreQuery !== primaryTitle) pushQuery(kataCoreQuery);
    const latinFallbacks = effectiveTitles
      .filter((t) => /[A-Za-z]{4,}/.test(t.text) && !/[\u3040-\u30ff\u4e00-\u9fff]/.test(t.text))
      .slice(0, 2);
    latinFallbacks.forEach((lf) => {
      pushQuery(lf.text);
      const spacedLatin = insertSpaceBeforeTrailingNum(lf.text);
      if (spacedLatin && spacedLatin !== lf.text) pushQuery(spacedLatin);
      const sanitizedLatin = sanitizeTitleForJitenSearch(lf.text);
      if (sanitizedLatin !== lf.text) pushQuery(sanitizedLatin);
    });

    let desiredPart = detectSeasonOrPart(primaryTitle);
    if (desiredPart == null) {
      for (const t of bgmTitles) {
        const p = detectSeasonOrPart(t.text);
        if (p != null) {
          desiredPart = p;
          break;
        }
      }
    }
    const deckMap = new Map();

    for (const q of searchQueries.slice(0, 9)) {
      const list = await queryJitenApi(q);
      let topInQuery = 0;
      for (const deck of list) {
        const { score, matchKind } = scoreJitenDeck(deck, effectiveTitles, desiredPart, categoryInfo, releaseDateInfo, isSeries);
        if (score > 0) {
          const prev = deckMap.get(deck.deckId);
          if (!prev || score > prev.score) {
            deckMap.set(deck.deckId, { deck, score, matchKind });
          }
          if (score > topInQuery) topInQuery = score;
        }
      }
      if (!isSeries && topInQuery >= 110) break;
      if (isSeries && deckMap.size >= 3 && topInQuery >= 100) break;
    }

    const ranked = Array.from(deckMap.values()).sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const da = (a.deck.releaseDate || '9999').slice(0, 10);
      const db = (b.deck.releaseDate || '9999').slice(0, 10);
      return da.localeCompare(db);
    });

    if (ranked.length === 0 && isBook && !isSeries && parentSeriesInfo && parentSeriesInfo.subjectId) {
      const parentFallbacks = await fetchParentSeriesFallbackTitles(parentSeriesInfo);
      if (parentFallbacks.length > 0) {
        parentFallbacks.forEach((ft, idx) => addEffective(ft, idx === 0 ? 9 : 8));
        for (const fq of parentFallbacks.slice(0, 3)) {
          if (searchQueries.includes(fq)) continue;
          const list = await queryJitenApi(fq);
          let topInQuery = 0;
          for (const deck of list) {
            const { score, matchKind } = scoreJitenDeck(deck, effectiveTitles, desiredPart, categoryInfo, releaseDateInfo, true);
            if (score > 0) {
              const prev = deckMap.get(deck.deckId);
              if (!prev || score > prev.score) {
                deckMap.set(deck.deckId, { deck, score, matchKind });
              }
              if (score > topInQuery) topInQuery = score;
            }
          }
          if (topInQuery >= 100) break;
        }
        const reRanked = Array.from(deckMap.values()).sort((a, b) => {
          if (b.score !== a.score) return b.score - a.score;
          const da = (a.deck.releaseDate || '9999').slice(0, 10);
          const db = (b.deck.releaseDate || '9999').slice(0, 10);
          return da.localeCompare(db);
        });
        ranked.push(...reRanked);
      }
    }

    if (ranked.length === 0) {
      return {
        primary: null,
        parentDeck: null,
        volumeNumber,
        volumeLabel,
        isSeriesFallback: false,
        isSeriesPage: isSeries,
        matchKind: 'none',
        related: []
      };
    }

    let primary = ranked[0].deck;
    const matchKind = ranked[0].matchKind || 'exact';
    let parentDeck = null;
    let isSeriesFallback = false;

    if (isBook && !isSeries && primary.childrenDeckCount > 0) {
      const inferFirstVolume = shouldInferFirstVolume(primaryTitle, volumeInfo, parentSeriesInfo, primary, releaseDateInfo);
      const subDeck = await findMatchingSubDeck(primary, volumeInfo, primaryTitle, { releaseDateInfo, inferFirstVolume });
      if (subDeck) {
        parentDeck = primary;
        primary = {
          ...subDeck,
          mediaType: primary.mediaType,
          externalRating: primary.externalRating
        };
        const resolvedVol = resolveMatchedVolumeMeta(volumeInfo, subDeck, inferFirstVolume);
        volumeNumber = resolvedVol.volumeNumber;
        volumeLabel = resolvedVol.volumeLabel;
      } else {
        const normP = normalizeStrict(primaryTitle);
        const normDeck = normalizeStrict(primary.originalTitle || '');
        if (volumeInfo || parentSeriesInfo || normP !== normDeck) {
          isSeriesFallback = true;
        }
      }
    }

    const related = parentDeck
      ? []
      : ranked
          .slice(1)
          .filter((r) => r.deck.mediaType === primary.mediaType && r.score >= ranked[0].score - 35)
          .sort((a, b) => (a.deck.releaseDate || '9999').localeCompare(b.deck.releaseDate || '9999'))
          .slice(0, 5)
          .map((r) => r.deck);

    const result = {
      primary,
      parentDeck,
      volumeNumber,
      volumeLabel,
      isSeriesFallback,
      isSeriesPage: isSeries,
      matchKind,
      related
    };
    if (cacheKey) {
      storeSet(cacheKey, { ts: Date.now(), ...result });
    }
    return result;
  }

  function formatInt(n) {
    return typeof n === 'number' && Number.isFinite(n) ? Math.round(n).toLocaleString('en-US') : '—';
  }

  function formatCompactChars(n) {
    if (typeof n !== 'number' || !Number.isFinite(n) || n <= 0) return '';
    if (n >= 1000000) return `${Math.round(n / 10000)}万`;
    if (n >= 10000) return `${(n / 10000).toFixed(1).replace(/\.0$/, '')}万`;
    if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
    return `${Math.round(n)}`;
  }

  function mountJitenCoverBadge(liEl, deck) {
    if (!liEl || !deck || liEl.querySelector('.bgm-jiten-cover-badge')) return;
    const { raw: rawDiff, band, name: diffName, cn: diffCn } = getDeckDiff(deck);
    const compactChars = formatCompactChars(deck.characterCount);
    const jitenUrl = `${JITEN_MEDIA_BASE_URL}/${deck.deckId}/detail`;
    const coverHost = liEl.querySelector('.coverNeue') || liEl.querySelector('a.avatar');
    const isOverlay = Boolean(coverHost);
    const cls = `bgm-jiten-cover-badge bgm-jiten-diff-${band}${isOverlay ? '' : ' bgm-jiten-cover-badge-inline'}`;
    const badge = isOverlay ? el('span', cls) : extLink(jitenUrl, '', cls);
    if (isOverlay) {
      badge.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        window.open(jitenUrl, '_blank', 'noopener,noreferrer');
      });
    }
    badge.append(el('span', 'bgm-jiten-cover-badge-dot'), el('span', '', rawDiff > 0 ? rawDiff.toFixed(1) : (compactChars || diffCn)));
    if (rawDiff > 0 && compactChars) badge.appendChild(el('span', 'bgm-jiten-cover-badge-extra', compactChars));

    const tipLines = [
      `Jiten: ${deck.originalTitle || deck.romajiTitle || `#${deck.deckId}`}`,
      `难度: ${diffName} (${diffCn})${rawDiff > 0 ? ` ${rawDiff.toFixed(2)}/5` : ''}`
    ];
    if (deck.characterCount > 0) tipLines.push(`总字数: ${formatInt(deck.characterCount)}`);
    if (deck.uniqueWordCount > 0) tipLines.push(`不重复词: ${formatInt(deck.uniqueWordCount)}`);
    if (deck.uniqueKanjiCount > 0) tipLines.push(`不重复汉字: ${formatInt(deck.uniqueKanjiCount)}`);
    if (deck.childrenDeckCount > 0) tipLines.push(`收录卷数: ${deck.childrenDeckCount} 卷`);
    badge.title = tipLines.join('\n');

    liEl.classList.add('bgm-jiten-cover-card');
    if (isOverlay) {
      coverHost.classList.add('bgm-jiten-cover-host');
      coverHost.appendChild(badge);
    } else {
      liEl.appendChild(badge);
    }
  }

  function extractBangumiEpisodeSlots() {
    const slots = [];
    const list = document.querySelector('ul.prg_list');
    if (!list) return slots;
    let rel = 0;
    for (const li of list.children) {
      if (li.classList.contains('subtitle') || li.classList.contains('cat')) {
        if (slots.length > 0) break;
        continue;
      }
      const a = li.querySelector('a[href*="/ep/"]');
      if (!a) continue;
      const m = (a.textContent || '').trim().match(/^0*(\d+)$/);
      if (!m) continue;
      const abs = Number(m[1]);
      if (abs < 1 || abs > 2000) continue;
      rel++;
      const href = a.getAttribute('href') || '';
      const rawTitle = (a.getAttribute('data-original-title') || a.getAttribute('title') || '').trim();
      const relAttr = a.getAttribute('rel') || '';
      const popupEl = relAttr.startsWith('#') ? document.querySelector(relAttr) : null;
      slots.push({ abs, rel, href, title: rawTitle, aEl: a, popupEl });
    }
    return slots;
  }

  function extractSubDeckEpNum(sub) {
    const s = (sub && (sub.originalTitle || sub.romajiTitle || '')).normalize('NFKC').trim();
    if (!s) return null;
    const m = s.match(/(?:episode|ep\.?|第|#|\b)\s*0*(\d{1,4})(?:\s*[話话集回]|\b|$)/i);
    if (!m) return null;
    const n = Number(m[1]);
    return Number.isFinite(n) && n >= 1 && n <= 2000 ? n : null;
  }

  function getJitenAdjMeta(adj, votes) {
    if (!votes || votes <= 0) return { symbol: '', cls: 'eq', text: '' };
    const num = typeof adj === 'number' && Number.isFinite(adj) ? adj : 0;
    const abs = Math.abs(num);
    if (abs < 0.05) return { symbol: '≈', cls: 'eq', text: '≈ 0.0' };
    const sign = num > 0 ? '+' : '-';
    const arrow = num > 0 ? (abs >= 0.5 ? '▲▲' : '▲') : (abs >= 0.5 ? '▼▼' : '▼');
    return {
      symbol: arrow,
      cls: num > 0 ? 'up' : 'down',
      text: `${arrow} ${sign}${abs.toFixed(1)}`
    };
  }

  function attachJitenDiffPopover(triggerEl, deck, rawDiff) {
    let popover = document.getElementById('bgm-jiten-diff-popover');
    if (!popover) {
      popover = el('div', 'bgm-jiten-diff-popover', '', { id: 'bgm-jiten-diff-popover', role: 'tooltip' });
      document.body.appendChild(popover);
    }

    let hideTimer = null;
    const hide = () => popover.classList.remove('visible');
    const scheduleHide = () => {
      clearTimeout(hideTimer);
      hideTimer = setTimeout(hide, 120);
    };

    const renderContent = () => {
      const finalBand = Math.min(Math.max(Math.floor(rawDiff), 0), 5);
      const algoScore = typeof deck.difficultyAlgorithmic === 'number' && deck.difficultyAlgorithmic > 0 ? deck.difficultyAlgorithmic : rawDiff;
      const algoBand = Math.min(Math.max(Math.floor(algoScore), 0), 5);
      const votes = typeof deck.distinctVoterCount === 'number' && deck.distinctVoterCount > 0 ? deck.distinctVoterCount : 0;
      const adj = getJitenAdjMeta(deck.userAdjustment, votes);

      popover.innerHTML = '';
      const scoreEl = el('div', `bgm-jiten-pop-score bgm-jiten-diff-${finalBand}`, rawDiff > 0 ? rawDiff.toFixed(1) : String(finalBand));
      scoreEl.appendChild(el('span', '', '/5'));
      const top = el('div', 'bgm-jiten-pop-top');
      top.append(scoreEl, el('span', `bgm-jiten-diff-pill bgm-jiten-diff-${finalBand}`, JITEN_DIFF_NAMES[finalBand]));

      const rows = el('div', 'bgm-jiten-pop-rows');
      const addRow = (kText, scoreVal, bandIdx, deltaMeta) => {
        const v = el('span', 'bgm-jiten-pop-v');
        v.append(`${scoreVal.toFixed(1)}/5 `, el('span', 'bgm-jiten-pop-band', `(${JITEN_DIFF_NAMES[bandIdx]})`));
        if (deltaMeta?.text) v.appendChild(el('span', `bgm-jiten-pop-delta ${deltaMeta.cls}`, deltaMeta.text));
        const row = el('div', 'bgm-jiten-pop-row');
        row.append(el('span', 'bgm-jiten-pop-k', kText), v);
        rows.appendChild(row);
      };
      addRow('Algorithmic', algoScore, algoBand, null);
      if (votes > 0) addRow('Community', rawDiff, finalBand, adj);

      const foot = el('div', 'bgm-jiten-pop-votes', votes > 0 ? `Based on ${votes} vote${votes === 1 ? '' : 's'}` : 'Algorithmic score only');
      popover.append(top, rows, foot);
    };

    const show = () => {
      clearTimeout(hideTimer);
      renderContent();
      popover.classList.add('visible');
      const rect = triggerEl.getBoundingClientRect();
      const popW = popover.offsetWidth || 240;
      const popH = popover.offsetHeight || 110;
      const pad = 10;
      const left = Math.max(pad, Math.min(rect.left + rect.width / 2 - popW / 2, window.innerWidth - popW - pad));
      let top = rect.bottom + 8;
      if (top + popH > window.innerHeight - pad && rect.top - popH - 8 > pad) top = rect.top - popH - 8;
      popover.style.left = `${Math.round(left)}px`;
      popover.style.top = `${Math.round(top)}px`;
    };

    triggerEl.addEventListener('mouseenter', show);
    triggerEl.addEventListener('mouseleave', scheduleHide);
    triggerEl.addEventListener('focus', show);
    triggerEl.addEventListener('blur', scheduleHide);
    popover.onmouseenter = () => clearTimeout(hideTimer);
    popover.onmouseleave = scheduleHide;
    window.addEventListener('scroll', hide, { passive: true });
  }

  function renderJitenUI(jitenResult, primaryTitle = '') {
    document.querySelectorAll('.bgm-jiten-badge, .bgm-jiten-card, .bgm-jiten-cover-badge, .bgm-jiten-ep-tip, .bgm-jiten-diff-popover').forEach((n) => n.remove());
    const deck = jitenResult?.primary || null;
    if (!deck) return;
    injectStyle();

    const parentDeck = jitenResult.parentDeck || null;
    const volumeNumber = jitenResult.volumeNumber || null;
    const volumeLabel = jitenResult.volumeLabel || (volumeNumber != null ? String(volumeNumber) : null);
    const isSeriesFallback = Boolean(jitenResult.isSeriesFallback);
    const isSeriesPage = Boolean(jitenResult.isSeriesPage);
    const matchKind = jitenResult.matchKind || 'exact';
    const relatedDecks = Array.isArray(jitenResult.related) ? jitenResult.related : [];

    const detailUrl = `${JITEN_MEDIA_BASE_URL}/${deck.deckId}/detail`;
    const vocabUrl = `${JITEN_MEDIA_BASE_URL}/${deck.deckId}/vocabulary`;

    const { raw: rawDiff, band: diffBand, name: diffName } = getDeckDiff(deck);
    const diffScoreStr = rawDiff > 0 ? `${rawDiff.toFixed(1)}/5` : '';
    const diffVotes = typeof deck.distinctVoterCount === 'number' && deck.distinctVoterCount > 0 ? deck.distinctVoterCount : 0;
    const diffAdj = getJitenAdjMeta(deck.userAdjustment, diffVotes);

    const lang = getDisplayLang();
    const pickDeckTitle = (d, fb = '') => lang === 'jp'
      ? (d.originalTitle || fb || d.romajiTitle || d.englishTitle || '')
      : (d.romajiTitle || d.englishTitle || d.originalTitle || fb || '');
    const baseTitle = parentDeck ? pickDeckTitle(parentDeck, primaryTitle) : pickDeckTitle(deck, primaryTitle);
    const displayTitle = parentDeck ? `${baseTitle} · ${deck.originalTitle || `第 ${volumeLabel} 卷`}` : baseTitle;

    const typeLabel = JITEN_MEDIA_TYPE_LABELS[deck.mediaType] || '媒体';
    const isEditionMatch = !parentDeck && matchKind === 'edition' && normalizeStrict(deck.originalTitle || '') !== normalizeStrict(primaryTitle);
    const volDisplayName = volumeLabel && /^(上|中|下|前|後)$/.test(volumeLabel) ? `${volumeLabel}卷` : (volumeLabel ? `第 ${volumeLabel} 卷` : '分卷');
    const scopeTagText = parentDeck
      ? `单行本 · ${volDisplayName}`
      : (isSeriesFallback
        ? (volumeLabel ? `系列参考（未收录${volDisplayName}）` : '系列数据参考')
        : (isSeriesPage && deck.childrenDeckCount > 0 ? `${typeLabel}系列 · 全 ${deck.childrenDeckCount} 卷` : (isEditionMatch ? `${typeLabel} · 同作版本` : typeLabel)));

    const h1 = document.querySelector('#headerSubject h1.nameSingle, h1.nameSingle');
    if (h1) {
      const volPrefix = parentDeck && volumeLabel
        ? `${/^(上|中|下|前|後)$/.test(volumeLabel) ? `${volumeLabel}卷` : `第${volumeLabel}卷`} · `
        : ((isSeriesFallback || (isSeriesPage && deck.childrenDeckCount > 0)) ? '系列 · ' : '');
      h1.appendChild(extLink(detailUrl, `Jiten · ${volPrefix}${diffName}${rawDiff > 0 ? ` ${rawDiff.toFixed(1)}` : ''} ↗`, 'bgm-jiten-badge', `Jiten.moe: ${displayTitle} (${diffName} ${diffScoreStr})`));
    }

    const card = el('div', 'bgm-jiten-card');
    const titleWrap = el('div', 'bgm-jimaku-card-title');
    titleWrap.append(
      el('span', 'bgm-jiten-tag-brand', 'JITEN'),
      el('span', 'bgm-jiten-type-tag', scopeTagText),
      extLink(detailUrl, displayTitle, 'bgm-jimaku-main-link', deck.romajiTitle && deck.romajiTitle !== displayTitle ? deck.romajiTitle : '')
    );
    const actions = el('div', 'bgm-jiten-actions');
    actions.append(extLink(vocabUrl, '词汇表 ↗', 'bgm-jiten-btn bgm-jiten-btn-sec'), extLink(detailUrl, 'Jiten 详情 ↗', 'bgm-jiten-btn'));
    const topRow = el('div', 'bgm-jimaku-card-top');
    topRow.append(titleWrap, actions);
    card.appendChild(topRow);

    const diffTrigger = el('div', `bgm-jiten-diff-trigger bgm-jiten-diff-${diffBand}`, '', { tabIndex: 0 });
    const meter = el('span', 'bgm-jiten-diff-meter');
    for (let i = 1; i <= 5; i++) {
      meter.appendChild(el('span', rawDiff >= i ? 'bgm-jiten-diff-seg on' : (rawDiff >= i - 0.8 ? 'bgm-jiten-diff-seg half' : 'bgm-jiten-diff-seg')));
    }
    const scoreSpan = el('span', 'bgm-jiten-diff-score', rawDiff > 0 ? `${rawDiff.toFixed(1)} / 5` : `${diffBand} / 5`);
    if (diffAdj.symbol) scoreSpan.appendChild(el('span', `bgm-jiten-adj-mark ${diffAdj.cls}`, diffAdj.symbol));
    diffTrigger.append(el('span', `bgm-jiten-diff-pill bgm-jiten-diff-${diffBand}`, diffName), meter, scoreSpan);
    attachJitenDiffPopover(diffTrigger, deck, rawDiff);

    const secInline = el('div', 'bgm-jiten-sec-inline');
    const addSecMetric = (label, valText) => {
      const item = el('span');
      item.append(label, el('strong', '', valText));
      secInline.appendChild(item);
    };
    if (deck.childrenDeckCount > 0) {
      const isEpType = deck.mediaType === 1 || deck.mediaType === 2;
      addSecMetric(isEpType ? '收录集数' : '收录卷数', `${deck.childrenDeckCount} ${isEpType ? '集' : '卷'}`);
      if (isSeriesFallback && deck.characterCount > 0) addSecMetric('单卷均值', `约 ${formatInt(deck.characterCount / deck.childrenDeckCount)} 字/卷`);
    }
    if (deck.speechSpeed > 0) addSecMetric('平均语速', `${Math.round(deck.speechSpeed)} 拍/分`);
    if (deck.averageSentenceLength > 0) addSecMetric('平均句长', `${deck.averageSentenceLength.toFixed(1)} 字`);
    if (typeof deck.dialoguePercentage === 'number' && deck.dialoguePercentage > 0 && deck.dialoguePercentage < 99) addSecMetric('对话占比', `${deck.dialoguePercentage.toFixed(1)}%`);
    if (deck.externalRating > 0) addSecMetric('外部评分', `${Math.round(deck.externalRating)}%`);

    const diffRow = el('div', 'bgm-jiten-diff-row');
    diffRow.append(diffTrigger, secInline);
    card.appendChild(diffRow);

    const kpis = el('div', 'bgm-jiten-kpis');
    const addKpi = (label, valText, subText = '') => {
      const v = el('div', 'bgm-jiten-kpi-v', valText);
      if (subText) v.appendChild(el('span', 'bgm-jiten-kpi-s', subText));
      const box = el('div', 'bgm-jiten-kpi');
      box.append(el('div', 'bgm-jiten-kpi-l', label), v);
      kpis.appendChild(box);
    };
    if (deck.characterCount > 0) addKpi('总字数', formatInt(deck.characterCount));
    if (deck.wordCount > 0) addKpi('总词数', formatInt(deck.wordCount));
    if (deck.uniqueWordCount > 0) addKpi('不重复词', formatInt(deck.uniqueWordCount), deck.uniqueWordUsedOnceCount > 0 ? `(${formatInt(deck.uniqueWordUsedOnceCount)} 仅1次)` : '');
    if (deck.uniqueKanjiCount > 0) addKpi('不重复汉字', formatInt(deck.uniqueKanjiCount), deck.uniqueKanjiUsedOnceCount > 0 ? `(${formatInt(deck.uniqueKanjiUsedOnceCount)} 仅1次)` : '');
    if (kpis.childElementCount > 0) card.appendChild(kpis);

    const seriesDeckForVols = parentDeck?.childrenDeckCount > 0
      ? parentDeck
      : (deck.childrenDeckCount > 0 && [1, 2, 4, 5, 8, 9].includes(deck.mediaType) ? deck : null);
    const isEpisodicSeries = Boolean(seriesDeckForVols && (seriesDeckForVols.mediaType === 1 || seriesDeckForVols.mediaType === 2));

    const bgmSeriesVolumes = (!parentDeck && seriesDeckForVols && !isEpisodicSeries) ? extractBangumiSeriesVolumes() : [];
    const bgmEpisodeSlots = (!parentDeck && seriesDeckForVols && isEpisodicSeries) ? extractBangumiEpisodeSlots() : [];
    const subDeckToBgmVol = new Map();
    const subDeckToBgmEp = new Map();

    const populateSeriesVolumeBadges = (subs) => {
      if (!Array.isArray(subs) || subs.length === 0) return;
      if (bgmSeriesVolumes.length > 0) {
        bgmSeriesVolumes.forEach((bv) => {
          const matched = (bv.volInfo || bv.title) ? matchSubDeckByVolume(subs, bv.volInfo, bv.title, { releaseDateInfo: bv.releaseDateInfo || null }) : null;
          if (!matched) return;
          if (!subDeckToBgmVol.has(matched.deckId)) subDeckToBgmVol.set(matched.deckId, bv);
          if (bv.liEl) mountJitenCoverBadge(bv.liEl, matched);
        });
      }
      if (bgmEpisodeSlots.length > 0) {
        const subByEp = new Map();
        subs.forEach((sub, idx) => {
          const epNum = extractSubDeckEpNum(sub) ?? (idx + 1);
          if (!subByEp.has(epNum)) subByEp.set(epNum, sub);
        });
        bgmEpisodeSlots.forEach((slot) => {
          const matched = subByEp.get(slot.abs) || subByEp.get(slot.rel);
          if (!matched) return;
          if (!subDeckToBgmEp.has(matched.deckId)) subDeckToBgmEp.set(matched.deckId, slot);
          if (slot.aEl && !String(slot.aEl.title || '').includes('[Jiten:')) {
            const parts = [getDeckDiff(matched).fullLabel];
            if (matched.characterCount > 0) parts.push(`${formatInt(matched.characterCount)}字`);
            if (matched.speechSpeed > 0) parts.push(`${Math.round(matched.speechSpeed)}拍/分`);
            slot.aEl.title = `${slot.title ? `${slot.title} ` : ''}[Jiten: ${parts.join(' · ')}]`;
          }
          if (slot.popupEl && !slot.popupEl.querySelector('.bgm-jiten-ep-tip')) {
            slot.popupEl.appendChild(buildHomeJitenEpTip(matched, `sub_${matched.deckId}`));
          }
        });
      }
    };

    const mountVolumesToggle = (containerEl, btnTextClosed, btnTextOpen) => {
      if (!seriesDeckForVols) return;
      const toggleBtn = el('button', 'bgm-jiten-vol-toggle', btnTextClosed, { type: 'button' });
      const panel = el('div', 'bgm-jiten-vols-panel');
      panel.style.display = 'none';
      let loaded = false;
      let expanded = false;

      toggleBtn.addEventListener('click', async () => {
        expanded = !expanded;
        panel.style.display = expanded ? 'block' : 'none';
        toggleBtn.textContent = expanded ? btnTextOpen : btnTextClosed;
        if (!expanded || loaded) return;

        const unitWord = isEpisodicSeries ? '集' : '卷';
        panel.innerHTML = `<div class="bgm-jiten-vols-status">正在加载各${unitWord}数据…</div>`;
        const subs = await fetchAllJitenSubDecks(seriesDeckForVols.deckId, seriesDeckForVols.childrenDeckCount);
        loaded = true;
        if (!subs || subs.length === 0) {
          panel.innerHTML = `<div class="bgm-jiten-vols-status">未能获取到各${unitWord}详细数据。</div>`;
          return;
        }
        populateSeriesVolumeBadges(subs);

        const table = el('table', 'bgm-jiten-vols-table');
        table.innerHTML = isEpisodicSeries
          ? '<thead><tr><th>分集</th><th class="center">难度</th><th class="num">总字数</th><th class="num">不重复词</th><th class="center">语速</th><th class="center">链接</th></tr></thead>'
          : '<thead><tr><th>分卷</th><th class="center">难度</th><th class="num">总字数</th><th class="num">不重复词</th><th class="num">不重复汉字</th><th class="center">链接</th></tr></thead>';

        const tbody = el('tbody');
        const frag = document.createDocumentFragment();
        subs.forEach((sub) => {
          const isCur = Boolean(parentDeck && sub.deckId === deck.deckId);
          const tr = el('tr', isCur ? 'bgm-jiten-vol-current' : '');
          const matchedBgmEp = isEpisodicSeries ? subDeckToBgmEp.get(sub.deckId) : null;
          const tdTitle = el('td');
          tdTitle.appendChild(extLink(`${JITEN_MEDIA_BASE_URL}/${sub.deckId}/detail`, sub.originalTitle || sub.romajiTitle || `#${sub.deckId}`, '', matchedBgmEp?.title || ''));
          if (isCur) {
            const curTag = el('span', '', ' (当前)');
            curTag.style.cssText = 'font-size:11px;opacity:.8';
            tdTitle.appendChild(curTag);
          }

          const sd = getDeckDiff(sub);
          const tdDiff = el('td', 'center');
          tdDiff.appendChild(el('span', `bgm-jiten-diff-pill bgm-jiten-diff-${sd.band}`, sd.fullLabel));

          const tdChars = el('td', 'num', sub.characterCount > 0 ? formatInt(sub.characterCount) : '—');
          const tdWords = el('td', 'num', sub.uniqueWordCount > 0 ? formatInt(sub.uniqueWordCount) : '—');
          const tdCol5 = el('td', isEpisodicSeries ? 'center' : 'num', isEpisodicSeries
            ? (sub.speechSpeed > 0 ? `${Math.round(sub.speechSpeed)} 拍/分` : (sub.uniqueKanjiCount > 0 ? `${formatInt(sub.uniqueKanjiCount)} 字` : '—'))
            : (sub.uniqueKanjiCount > 0 ? formatInt(sub.uniqueKanjiCount) : '—'));

          const linkGroup = el('span', 'bgm-jiten-row-links');
          const matchedBgm = isEpisodicSeries ? matchedBgmEp : subDeckToBgmVol.get(sub.deckId);
          if (matchedBgm) {
            linkGroup.appendChild(el('a', 'bgm-jiten-row-chip bgm-jiten-bgm-link', isEpisodicSeries ? '讨论' : '条目', {
              href: matchedBgm.href,
              title: isEpisodicSeries ? `查看 Bangumi 单集讨论: ${matchedBgm.title}` : `查看 Bangumi 单行本条目: ${matchedBgm.title}`
            }));
          }
          linkGroup.appendChild(extLink(`${JITEN_MEDIA_BASE_URL}/${sub.deckId}/vocabulary`, '词汇 ↗', 'bgm-jiten-row-chip'));
          const tdLink = el('td', 'center');
          tdLink.appendChild(linkGroup);

          tr.append(tdTitle, tdDiff, tdChars, tdWords, tdCol5, tdLink);
          frag.appendChild(tr);
        });
        tbody.appendChild(frag);
        table.appendChild(tbody);
        const scrollWrap = el('div', 'bgm-jiten-vols-scroll');
        scrollWrap.appendChild(table);
        panel.innerHTML = '';
        panel.appendChild(scrollWrap);
      });

      containerEl.appendChild(toggleBtn);
      card.appendChild(panel);
    };

    if (parentDeck) {
      const pd = getDeckDiff(parentDeck);
      const metricsParts = [];
      if (parentDeck.childrenDeckCount > 0) metricsParts.push(`全 ${parentDeck.childrenDeckCount} 卷`);
      if (pd.raw > 0) metricsParts.push(`难度 ${pd.fullLabel}`);
      if (parentDeck.characterCount > 0) metricsParts.push(`${formatInt(parentDeck.characterCount)} 字`);
      if (parentDeck.uniqueWordCount > 0) metricsParts.push(`${formatInt(parentDeck.uniqueWordCount)} 词`);
      if (parentDeck.uniqueKanjiCount > 0) metricsParts.push(`${formatInt(parentDeck.uniqueKanjiCount)} 汉字`);

      const seriesInfo = el('div', 'bgm-jiten-series-info');
      seriesInfo.append(el('strong', '', '所属系列总计：'), extLink(`${JITEN_MEDIA_BASE_URL}/${parentDeck.deckId}/detail`, `${baseTitle} ↗`, 'bgm-jimaku-main-link'), el('span', 'bgm-jiten-series-metrics', metricsParts.join(' · ')));
      const seriesBar = el('div', 'bgm-jiten-series-bar');
      seriesBar.appendChild(seriesInfo);
      card.appendChild(seriesBar);

      if (seriesDeckForVols) mountVolumesToggle(seriesBar, `查看全系列各卷 (${seriesDeckForVols.childrenDeckCount} 卷) ▾`, '收起各卷数据 ▴');
      const parentRel = extractBangumiParentSeriesInfo();
      if (parentRel?.liEl) mountJitenCoverBadge(parentRel.liEl, parentDeck);
    } else {
      if (seriesDeckForVols) {
        const volBar = el('div', 'bgm-jiten-foot');
        card.appendChild(volBar);
        mountVolumesToggle(
          volBar,
          isEpisodicSeries ? `展开各集数据 (${seriesDeckForVols.childrenDeckCount} 集) ▾` : `展开各卷数据 (${seriesDeckForVols.childrenDeckCount} 卷) ▾`,
          isEpisodicSeries ? '收起各集数据 ▴' : '收起各卷数据 ▴'
        );
        if (bgmSeriesVolumes.length > 0 || bgmEpisodeSlots.length > 0) {
          fetchAllJitenSubDecks(seriesDeckForVols.deckId, seriesDeckForVols.childrenDeckCount).then(populateSeriesVolumeBadges).catch(() => {});
        }
      }
      if (relatedDecks.length > 0) {
        const others = el('div', 'bgm-jimaku-others');
        others.appendChild(el('span', '', '同系列条目：'));
        relatedDecks.forEach((rd) => others.appendChild(extLink(`${JITEN_MEDIA_BASE_URL}/${rd.deckId}/detail`, `${pickDeckTitle(rd)} ↗`)));
        card.appendChild(others);
      }
    }
    insertInMainCol(card, '.bgm-jimaku-card');
  }

  // ===== 有声书联动：Audible JP (api.audible.co.jp) + audiobook.jp =====
  function formatAudioRuntime(totalMin) {
    const m = Math.round(Number(totalMin) || 0);
    if (m <= 0) return '';
    const h = Math.floor(m / 60);
    const r = m % 60;
    if (h <= 0) return `${r}分`;
    return r > 0 ? `${h}小时${r}分` : `${h}小时`;
  }

  function extractBangumiAuthor() {
    const items = Array.from(document.querySelectorAll('#infobox li'));
    for (const li of items) {
      const txt = (li.textContent || '').trim();
      const m = txt.match(/^(?:作者|原作)\s*[:：]\s*(.+)$/);
      if (m && m[1]) {
        return m[1].replace(/[（(][^）)]*[)）]/g, '').trim();
      }
    }
    return '';
  }

  function cleanAudiobookTitle(raw) {
    return String(raw || '')
      .normalize('NFKC')
      .replace(/^\s*(?:\[\s*\d+(?:\.\d)?\s*[巻卷]\s*\]|【[^】]{1,20}】|(?:オーディオブック|Audiobook)\s*[:：]?)\s*/gi, '')
      .replace(/(?:\s*(?:【[^】]{1,25}】|\([^()]{1,25}\)|オーディオブック|Audiobook))+\s*$/gi, '')
      .trim();
  }

  function extractAudiobookVolumeNum(rawTitle, seriesSeq) {
    const s = String(rawTitle || '').normalize('NFKC');
    const leadM = s.match(/^\s*\[\s*(\d{1,3}(?:\.\d)?)\s*[巻卷]?\s*\]/);
    if (leadM) {
      const n = Number(leadM[1]);
      if (Number.isFinite(n) && n >= 0.5 && n <= 250) return n;
    }
    const vi = extractVolumeInfo(cleanAudiobookTitle(s));
    if (vi && typeof vi.num === 'number') return vi.num;

    if (seriesSeq !== undefined && seriesSeq !== null && seriesSeq !== '') {
      const seqNum = Number(String(seriesSeq).replace(/[^0-9.]/g, ''));
      if (Number.isFinite(seqNum) && seqNum >= 0.5 && seqNum <= 250) return seqNum;
    }
    return null;
  }

  function buildAudiobookSearchTerms(primaryTitle, bgmTitles, bgmAuthor = '') {
    const terms = [];
    const seen = new Set();
    const pushTerm = (s) => {
      const t = String(s || '').normalize('NFKC').replace(/\s+/g, ' ').trim();
      if (t.length < 2) return;
      const key = t.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      terms.push(t);
    };

    const jpCandidates = [primaryTitle, ...(bgmTitles || []).map((t) => t.text)]
      .filter((t) => /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]/.test(t || ''));
    const baseRaw = jpCandidates[0] || primaryTitle || '';
    const stripped = stripVolumeInfo(baseRaw) || baseRaw;

    const strippedNorm = normalizeStrict(stripped);
    if (bgmAuthor && (isSeriesSubjectPage(baseRaw) || strippedNorm.length <= 6)) {
      pushTerm(`${stripped} ${bgmAuthor}`);
    }

    pushTerm(stripped);

    const shortHead = stripped.split(/\s*(?:[:：]|[~〜～―—–]|\s+-\s+)\s*/)[0].trim();
    if (shortHead && shortHead.length >= 2 && shortHead !== stripped) {
      pushTerm(shortHead);
    }
    return terms.slice(0, 2);
  }

  function buildAudiobookQueryNorms(primaryTitle, bgmTitles) {
    const normMap = new Map();
    const push = (raw, weight) => {
      if (!raw) return;
      const candidates = [raw, stripVolumeInfo(raw)];
      candidates.forEach((c, idx) => {
        const n = normalizeStrict(c);
        if (n.length >= 2) {
          const w = idx === 0 ? weight : weight - 1;
          if (!normMap.has(n) || normMap.get(n) < w) normMap.set(n, w);
        }
      });
    };
    push(primaryTitle, 100);
    const hasJpPrimary = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]/.test(primaryTitle || '')
      && normalizeStrict(primaryTitle || '').length >= 2;
    if (!hasJpPrimary) {
      (bgmTitles || []).forEach((t) => {
        if (!t || !t.text || AUDIOBOOK_SPINOFF_RE.test(t.text)) return;
        push(t.text, Math.min(96, (t.priority || 8) * 8 + 20));
      });
    }
    return Array.from(normMap.entries()).map(([norm, weight]) => ({ norm, weight }));
  }

  const AUDIOBOOK_SPINOFF_RE = /(?:蛇足編|外伝|スピンオフ|アンソロジー|公式ガイド|ファンブック|設定資料|短編集|コミック版)/;

  function scoreAudiobookMatch(candRawTitles, candAuthors, queryNorms, bgmAuthorNorm, primaryHasSpinoff) {
    const candNorms = new Set();
    (candRawTitles || []).forEach((raw) => {
      if (!raw) return;
      const cleaned = cleanAudiobookTitle(raw);
      [raw, cleaned, stripVolumeInfo(cleaned)].forEach((s) => {
        const n = normalizeStrict(s);
        if (n.length >= 2) candNorms.add(n);
      });
    });
    if (candNorms.size === 0) return null;

    let score = 0;
    let exactMatched = false;
    let maxExactLen = 0;
    for (const q of queryNorms) {
      for (const cn of candNorms) {
        if (q.norm === cn) {
          score = Math.max(score, q.weight);
          exactMatched = true;
          maxExactLen = Math.max(maxExactLen, q.norm.length);
        } else if (q.norm.length >= 3 && cn.length >= 3) {
          const shorter = Math.min(q.norm.length, cn.length);
          const longer = Math.max(q.norm.length, cn.length);
          const ratio = shorter / longer;
          const prefixAligned = cn.startsWith(q.norm) || q.norm.startsWith(cn);
          if (prefixAligned && shorter >= 4 && (ratio >= 0.45 || shorter >= 6)) {
            score = Math.max(score, Math.round(q.weight * 0.8 + ratio * 15));
          }
        }
      }
    }
    if (score <= 0) return null;

    let authorMatched = false;
    let authorConflict = false;
    if (bgmAuthorNorm && Array.isArray(candAuthors) && candAuthors.length > 0) {
      const validCandAuthors = candAuthors.map((a) => normalizeStrict(a)).filter((an) => an.length >= 2);
      if (validCandAuthors.length > 0) {
        for (const an of validCandAuthors) {
          if (bgmAuthorNorm.includes(an) || an.includes(bgmAuthorNorm)) {
            authorMatched = true;
            break;
          }
        }
        if (!authorMatched) {
          authorConflict = true;
        }
      }
    }

    if (authorConflict) {
      if (!exactMatched || maxExactLen < 4) return null;
      score -= 18;
    } else if (authorMatched) {
      score += 16;
    }

    const joinedRaw = (candRawTitles || []).join(' ');
    if (!primaryHasSpinoff && AUDIOBOOK_SPINOFF_RE.test(joinedRaw)) {
      score -= 14;
    }

    return { score, authorMatched };
  }

  const gmGetText = httpGetText;

  async function fetchAudibleJP(searchTerms, queryNorms, bgmAuthorNorm, primaryHasSpinoff) {
    const matchedMap = new Map();
    for (let i = 0; i < searchTerms.length; i++) {
      const kw = searchTerms[i];
      const url = `${AUDIBLE_API_BASE}?keywords=${encodeURIComponent(kw)}&num_results=50&response_groups=product_desc,contributors,rating,series,product_attrs`;
      let data = null;
      try {
        const text = await gmGetText(url, 15000, { Accept: 'application/json' });
        data = JSON.parse(text);
      } catch {
        continue;
      }
      const products = Array.isArray(data && data.products) ? data.products : [];
      for (const p of products) {
        if (!p || !p.asin || !p.title) continue;
        if (p.language && !/^japanese/i.test(String(p.language))) continue;

        const authors = Array.isArray(p.authors) ? p.authors.map((a) => a && a.name).filter(Boolean) : [];
        const narrators = Array.isArray(p.narrators) ? p.narrators.map((n) => n && n.name).filter(Boolean) : [];
        const seriesObj = Array.isArray(p.series) && p.series[0] ? p.series[0] : null;
        const candTitles = [p.title, p.publication_name, seriesObj && seriesObj.title].filter(Boolean);

        const res = scoreAudiobookMatch(candTitles, authors, queryNorms, bgmAuthorNorm, primaryHasSpinoff);
        if (!res) continue;
        const minScore = res.authorMatched ? 68 : 78;
        if (res.score < minScore) continue;

        const volNum = extractAudiobookVolumeNum(p.title, seriesObj && seriesObj.sequence);
        const overall = p.rating && p.rating.overall_distribution ? p.rating.overall_distribution : null;
        const rating = overall && Number(overall.average_rating) > 0 ? Number(overall.average_rating) : 0;
        const ratingCount = overall && Number(overall.num_ratings) > 0 ? Number(overall.num_ratings) : 0;

        const prev = matchedMap.get(p.asin);
        if (!prev || res.score > prev.score) {
          matchedMap.set(p.asin, {
            platform: 'audible',
            id: p.asin,
            title: p.title,
            url: `${AUDIBLE_WEB_BASE}/pd/${p.asin}`,
            authors,
            narrators,
            runtimeMin: Number(p.runtime_length_min) || 0,
            rating,
            ratingCount,
            seriesTitle: seriesObj && seriesObj.title ? seriesObj.title : '',
            seriesUrl: seriesObj && seriesObj.url ? `${AUDIBLE_WEB_BASE}${seriesObj.url}` : '',
            volNum,
            isUnlimited: false,
            score: res.score
          });
        }
      }
      if (matchedMap.size > 0) break;
    }

    return Array.from(matchedMap.values()).sort((a, b) => {
      if (a.volNum != null && b.volNum != null && a.volNum !== b.volNum) return a.volNum - b.volNum;
      if (a.volNum != null && b.volNum == null) return -1;
      if (a.volNum == null && b.volNum != null) return 1;
      return b.score - a.score;
    });
  }

  function parseAudiobookJpHtml(html) {
    if (!html || html.length < 1000) return [];
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const boxes = Array.from(doc.querySelectorAll('.product-box[data-product-id]'));
    const out = [];
    const seen = new Set();

    for (const box of boxes) {
      const id = (box.getAttribute('data-product-id') || '').trim();
      if (!id || seen.has(id)) continue;
      seen.add(id);

      const titleEl = box.querySelector('.product-box__title, a[href*="/product/"] strong');
      const imgEl = box.querySelector('img[alt]');
      const title = ((titleEl && titleEl.textContent) || (imgEl && imgEl.getAttribute('alt')) || '').replace(/\s+/g, ' ').trim();
      if (!title) continue;

      const authors = Array.from(box.querySelectorAll('a[href*="/author/"], .product-box__author, .product-box__authors'))
        .map((el) => (el.textContent || '').replace(/^(?:著者|著|作)\s*[：:]\s*/, '').trim())
        .filter(Boolean);
      const narrators = Array.from(box.querySelectorAll('a[href*="/narrator/"], .product-box__narrator, .product-box__narrators'))
        .map((el) => (el.textContent || '').replace(/^(?:ナレーター|朗読|出演)\s*[：:]\s*/, '').trim())
        .filter(Boolean);

      const fullText = (box.textContent || '').replace(/\s+/g, ' ');
      if (authors.length === 0) {
        const am = fullText.match(/(?:著者|著)\s*[：:]\s*([^\n/｜|]{1,30})/);
        if (am && am[1]) authors.push(am[1].trim());
      }
      if (narrators.length === 0) {
        const nm = fullText.match(/(?:ナレーター|朗読)\s*[：:]\s*([^\n/｜|]{1,30})/);
        if (nm && nm[1]) narrators.push(nm[1].trim());
      }

      let runtimeMin = 0;
      const hm = fullText.match(/(\d+)\s*時間(?:\s*(\d+)\s*分)?/);
      if (hm) {
        runtimeMin = Number(hm[1]) * 60 + (hm[2] ? Number(hm[2]) : 0);
      } else {
        const mm = fullText.match(/(\d{2,4})\s*分/);
        if (mm) runtimeMin = Number(mm[1]);
      }

      const isUnlimited = Boolean(box.querySelector('.audiobook-tag__unlimited'));
      const volNum = extractAudiobookVolumeNum(title, null);

      out.push({
        platform: 'audiobookjp',
        id,
        title,
        url: `${AUDIOBOOK_JP_BASE}/product/${id}`,
        authors: Array.from(new Set(authors)),
        narrators: Array.from(new Set(narrators)),
        runtimeMin,
        rating: 0,
        ratingCount: 0,
        seriesTitle: '',
        seriesUrl: '',
        volNum,
        isUnlimited,
        score: 0
      });
    }
    return out;
  }

  async function fetchAudiobookJP(searchTerms, queryNorms, bgmAuthorNorm, primaryHasSpinoff) {
    const matchedMap = new Map();
    for (let i = 0; i < searchTerms.length; i++) {
      const kw = searchTerms[i];
      const url = `${AUDIOBOOK_JP_BASE}/search?q=${encodeURIComponent(kw)}`;
      let html = '';
      try {
        html = await gmGetText(url, 15000, { Accept: 'text/html,application/xhtml+xml,*/*;q=0.8' });
      } catch {
        continue;
      }
      const parsed = parseAudiobookJpHtml(html);
      for (const item of parsed) {
        const res = scoreAudiobookMatch([item.title], item.authors, queryNorms, bgmAuthorNorm, primaryHasSpinoff);
        if (!res) continue;
        const minScore = res.authorMatched ? 68 : 78;
        if (res.score < minScore) continue;

        const prev = matchedMap.get(item.id);
        if (!prev || res.score > prev.score) {
          matchedMap.set(item.id, { ...item, score: res.score });
        }
      }
      if (matchedMap.size > 0) break;
    }

    const sorted = Array.from(matchedMap.values()).sort((a, b) => {
      if (a.volNum != null && b.volNum != null && a.volNum !== b.volNum) return a.volNum - b.volNum;
      if (a.volNum != null && b.volNum == null) return -1;
      if (a.volNum == null && b.volNum != null) return 1;
      return b.score - a.score;
    });
    return sorted;
  }

  function parseIsoDurationMin(iso) {
    const m = String(iso || '').match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/i);
    if (!m) return 0;
    const h = Number(m[1] || 0);
    const min = Number(m[2] || 0);
    const sec = Number(m[3] || 0);
    return h * 60 + min + (sec >= 30 ? 1 : 0);
  }

  function parseClockDurationMin(text) {
    const s = String(text || '');
    const hms = s.match(/(\d{1,3})\s*:\s*(\d{2})(?:\s*:\s*(\d{2}))?/);
    if (hms) {
      if (hms[3] !== undefined) {
        return Number(hms[1]) * 60 + Number(hms[2]) + (Number(hms[3]) >= 30 ? 1 : 0);
      }
      return Number(hms[1]) * 60 + Number(hms[2]);
    }
    const hm = s.match(/(\d+)\s*時間(?:\s*(\d+)\s*分)?/);
    if (hm) return Number(hm[1]) * 60 + (hm[2] ? Number(hm[2]) : 0);
    const mm = s.match(/(\d{1,4})\s*分/);
    if (mm) return Number(mm[1]);
    return 0;
  }

  function parseAudiobookJpDetailHtml(html) {
    if (!html || html.length < 500) return null;
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const authors = [];
    const narrators = [];
    let runtimeMin = 0;
    let rating = 0;
    let ratingCount = 0;
    let isUnlimited = Boolean(doc.querySelector('.audiobook-tag__unlimited'));

    const pushNames = (arr, raw) => {
      String(raw || '')
        .split(/[,、\/／\n]+/)
        .map((x) => x.replace(/\s+/g, ' ').trim())
        .filter((x) => x.length >= 1 && x.length <= 40 && !/^(?:なし|無し|-)$/.test(x))
        .forEach((x) => {
          if (!arr.includes(x)) arr.push(x);
        });
    };

    doc.querySelectorAll('script[type="application/ld+json"]').forEach((sc) => {
      try {
        const parsed = JSON.parse(sc.textContent || '');
        const nodes = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed['@graph']) ? parsed['@graph'] : [parsed]);
        for (const node of nodes) {
          if (!node || typeof node !== 'object') continue;
          const collectPeople = (val, target) => {
            const list = Array.isArray(val) ? val : (val ? [val] : []);
            list.forEach((p) => {
              if (typeof p === 'string') pushNames(target, p);
              else if (p && p.name) pushNames(target, p.name);
            });
          };
          if (node.author) collectPeople(node.author, authors);
          if (node.readBy) collectPeople(node.readBy, narrators);
          if (!runtimeMin && node.duration) runtimeMin = parseIsoDurationMin(node.duration);
          if (!rating && node.aggregateRating) {
            const rv = Number(node.aggregateRating.ratingValue);
            const rc = Number(node.aggregateRating.ratingCount || node.aggregateRating.reviewCount);
            if (rv > 0 && rv <= 5) rating = rv;
            if (rc > 0) ratingCount = rc;
          }
        }
      } catch {
      }
    });

    const extractFromContainer = (labelText, valueEl) => {
      if (!valueEl) return;
      const lbl = labelText.replace(/\s+/g, '').replace(/[：:]/g, '');
      const links = Array.from(valueEl.querySelectorAll('a'))
        .map((a) => (a.textContent || '').replace(/\s+/g, ' ').trim())
        .filter(Boolean);
      const rawText = (valueEl.textContent || '').replace(/\s+/g, ' ').trim();
      if (/^(?:著者|原作|作者)$/.test(lbl)) {
        if (links.length > 0) links.forEach((n) => pushNames(authors, n));
        else pushNames(authors, rawText);
      } else if (/^(?:ナレーター|朗読|出演)$/.test(lbl)) {
        if (links.length > 0) links.forEach((n) => pushNames(narrators, n));
        else pushNames(narrators, rawText);
      } else if (/^再生時間$/.test(lbl) && !runtimeMin) {
        runtimeMin = parseClockDurationMin(rawText);
      }
    };

    doc.querySelectorAll('dt').forEach((dt) => {
      const dd = dt.nextElementSibling;
      if (dd && dd.tagName === 'DD') extractFromContainer(dt.textContent || '', dd);
    });
    doc.querySelectorAll('tr').forEach((tr) => {
      const th = tr.querySelector('th');
      const td = tr.querySelector('td');
      if (th && td) extractFromContainer(th.textContent || '', td);
    });
    doc.querySelectorAll('li, p, div').forEach((el) => {
      if (el.children.length > 30) return;
      const first = el.firstElementChild;
      if (!first) return;
      const lbl = (first.textContent || '').replace(/\s+/g, '').replace(/[：:]/g, '');
      if (!/^(?:著者|原作|作者|ナレーター|朗読|再生時間)$/.test(lbl)) return;
      const clone = el.cloneNode(true);
      if (clone.firstElementChild) clone.firstElementChild.remove();
      extractFromContainer(lbl, clone);
    });

    const bodyText = (doc.body ? doc.body.textContent : '').replace(/\s+/g, ' ');
    if (!runtimeMin) {
      const rm = bodyText.match(/再生時間\s*[：:]?\s*(\d{1,3}:\d{2}(?::\d{2})?|\d+\s*時間(?:\s*\d+\s*分)?|\d+\s*分)/);
      if (rm && rm[1]) runtimeMin = parseClockDurationMin(rm[1]);
    }
    if (authors.length === 0) {
      const am = bodyText.match(/著者\s*[：:]?\s*(.+?)(?=\s+(?:出版社|ナレーター|再生時間|添付資料|出版日|販売開始日|トラック数)|$)/);
      if (am && am[1] && am[1].length <= 120) pushNames(authors, am[1]);
    }
    if (narrators.length === 0) {
      const nm = bodyText.match(/ナレーター\s*[：:]?\s*(.+?)(?=\s+(?:再生時間|添付資料|出版日|販売開始日|トラック数|出版社|シリーズ)|$)/);
      if (nm && nm[1] && nm[1].length <= 400) pushNames(narrators, nm[1]);
    }
    if (!isUnlimited && /聴き放題対象|聴き放題で聴く/.test(bodyText)) {
      isUnlimited = true;
    }

    return { authors, narrators, runtimeMin, rating, ratingCount, isUnlimited };
  }

  async function enrichAudiobookJpDetails(items, desiredVol) {
    if (!Array.isArray(items) || items.length === 0) return items;
    const targets = items
      .filter((x) => !x.runtimeMin || !x.narrators || x.narrators.length === 0)
      .sort((a, b) => {
        const aCur = desiredVol != null && a.volNum === desiredVol ? 0 : 1;
        const bCur = desiredVol != null && b.volNum === desiredVol ? 0 : 1;
        return aCur - bCur;
      })
      .slice(0, 8);

    let idx = 0;
    const workers = Array.from({ length: Math.min(4, targets.length) }, async () => {
      while (idx < targets.length) {
        const item = targets[idx++];
        try {
          const html = await gmGetText(item.url, 12000, { Accept: 'text/html,application/xhtml+xml,*/*;q=0.8' });
          const detail = parseAudiobookJpDetailHtml(html);
          if (!detail) continue;
          if (detail.authors.length > 0 && item.authors.length === 0) item.authors = detail.authors;
          if (detail.narrators.length > 0) item.narrators = detail.narrators;
          if (detail.runtimeMin > 0) item.runtimeMin = detail.runtimeMin;
          if (detail.rating > 0) item.rating = detail.rating;
          if (detail.ratingCount > 0) item.ratingCount = detail.ratingCount;
          if (detail.isUnlimited) item.isUnlimited = true;
        } catch {
        }
      }
    });
    await Promise.all(workers);
    return items;
  }

  async function fetchAudiobooksForSubject(primaryTitle, bgmTitles, subjectId, forceRefresh = false) {
    const cacheKey = AUDIOBOOK_CACHE_PREFIX + subjectId;
    if (!forceRefresh) {
      const cached = storeGet(cacheKey, null);
      if (cached && cached.ts && (Date.now() - cached.ts < AUDIOBOOK_TTL_MS)) {
        return cached.data || null;
      }
    }

    const bgmAuthor = extractBangumiAuthor();
    const bgmAuthorNorm = normalizeStrict(bgmAuthor);
    const searchTerms = buildAudiobookSearchTerms(primaryTitle, bgmTitles, bgmAuthor);
    if (searchTerms.length === 0) return null;

    const queryNorms = buildAudiobookQueryNorms(primaryTitle, bgmTitles);
    const primaryHasSpinoff = AUDIOBOOK_SPINOFF_RE.test(primaryTitle || '');
    const volInfo = extractVolumeInfo(primaryTitle);
    const desiredVol = volInfo && typeof volInfo.num === 'number' ? volInfo.num : null;

    const [audRes, abjpRes] = await Promise.allSettled([
      fetchAudibleJP(searchTerms, queryNorms, bgmAuthorNorm, primaryHasSpinoff),
      fetchAudiobookJP(searchTerms, queryNorms, bgmAuthorNorm, primaryHasSpinoff)
    ]);

    const audible = audRes.status === 'fulfilled' && Array.isArray(audRes.value) ? audRes.value : [];
    const audiobookjp = abjpRes.status === 'fulfilled' && Array.isArray(abjpRes.value)
      ? await enrichAudiobookJpDetails(abjpRes.value, desiredVol)
      : [];

    const data = (audible.length === 0 && audiobookjp.length === 0)
      ? null
      : {
          searchTerm: stripVolumeInfo(primaryTitle) || primaryTitle || searchTerms[0],
          desiredVol,
          audible,
          audiobookjp
        };

    storeSet(cacheKey, { ts: Date.now(), data });
    return data;
  }

  const bgmPersonMemCache = new Map();

  async function lookupBangumiPerson(name, normalizePersonKey) {
    const clean = (name || '').normalize('NFKC').replace(/\s+/g, ' ').trim();
    const key = normalizePersonKey(clean);
    if (!key || key.length < 2) return null;
    if (bgmPersonMemCache.has(key)) return bgmPersonMemCache.get(key);
    const cacheKey = BGM_PERSON_CACHE_PREFIX + key;
    const saved = getFreshCache(cacheKey, BGM_PERSON_TTL_MS);
    if (saved) {
      const id = saved.id || null;
      bgmPersonMemCache.set(key, id);
      return id;
    }
    const apiUrl = new URL('/v0/search/persons', 'https://api.bgm.tv');
    apiUrl.searchParams.set('limit', '5');
    try {
      const resp = await httpReq({
        method: 'POST',
        url: apiUrl.toString(),
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        data: JSON.stringify({ keyword: clean.replace(/\s+/g, '') }),
        timeout: 10000
      });
      if (resp.status < 200 || resp.status >= 300) return null;
      let matchedId = null;
      try {
        const parsed = JSON.parse(resp.responseText || '{}');
        const list = Array.isArray(parsed.data) ? parsed.data : [];
        const exactHits = list.filter((p) => {
          if (!p?.id) return false;
          if (normalizePersonKey(p.name) === key) return true;
          return Array.isArray(p.infobox) && p.infobox.some((item) => {
            if (!item || !/^(别名|纯假名|简体中文名)$/.test(String(item.key || ''))) return false;
            const vals = Array.isArray(item.value) ? item.value.map((v) => v?.v || '') : [item.value || ''];
            return vals.some((v) => normalizePersonKey(String(v)) === key);
          });
        });
        if (exactHits.length > 0) {
          matchedId = (exactHits.find((p) => Array.isArray(p.career) && (p.career.includes('seiyu') || p.career.includes('actor'))) || exactHits[0]).id;
        }
      } catch {
        matchedId = null;
      }
      bgmPersonMemCache.set(key, matchedId);
      setFreshCache(cacheKey, { id: matchedId });
      return matchedId;
    } catch {
      return null;
    }
  }

  async function hydrateAudiobookNarratorLinks(card, narratorNames, normalizePersonKey, createPersonLink) {
    const queue = [];
    const seen = new Set();
    for (const name of narratorNames || []) {
      const key = normalizePersonKey(name);
      if (!key || seen.has(key) || bgmPersonMemCache.has(key)) continue;
      seen.add(key);
      queue.push({ name, key });
      if (queue.length >= 25) break;
    }
    if (queue.length === 0) return;
    await runWithConcurrency(queue, 3, async (cur) => {
      const id = await lookupBangumiPerson(cur.name, normalizePersonKey);
      if (!id || !card?.isConnected) return;
      card.querySelectorAll('span[data-bgm-narr-key]').forEach((sp) => {
        if (sp.dataset.bgmNarrKey === cur.key) sp.replaceWith(createPersonLink(sp.textContent || '', id));
      });
    });
  }

  function renderAudiobookUI(abData) {
    document.querySelectorAll('.bgm-ab-badge, .bgm-ab-card, .bgm-ab-infobox-row').forEach((el) => el.remove());
    if (!abData) return;

    const audible = Array.isArray(abData.audible) ? abData.audible : [];
    const audiobookjp = Array.isArray(abData.audiobookjp) ? abData.audiobookjp : [];
    const allItems = [...audible, ...audiobookjp];
    if (allItems.length === 0) return;

    injectStyle();
    const desiredVol = abData.desiredVol;
    const matchedAudVol = desiredVol != null ? audible.find((x) => x.volNum === desiredVol) || null : null;
    const matchedAbjpVol = desiredVol != null ? audiobookjp.find((x) => x.volNum === desiredVol) || null : null;
    const matchedAnyVol = matchedAudVol || matchedAbjpVol;

    const bestAudSeriesValid = audible[0] && audible[0].seriesUrl && audible[0].seriesTitle && audible[0].seriesTitle.length >= 3
      && normalizeStrict(audible[0].seriesTitle).length >= 3
      && (normalizeStrict(abData.searchTerm).includes(normalizeStrict(audible[0].seriesTitle))
        || normalizeStrict(audible[0].seriesTitle).includes(normalizeStrict(abData.searchTerm)));
    const audibleMainUrl = matchedAudVol
      ? matchedAudVol.url
      : (audible[0] ? (audible.length > 1 && bestAudSeriesValid ? audible[0].seriesUrl : audible[0].url) : '');
    const abjpMainUrl = matchedAbjpVol
      ? matchedAbjpVol.url
      : (audiobookjp[0] ? audiobookjp[0].url : '');
    const primaryUrl = audibleMainUrl || abjpMainUrl;

    const h1 = document.querySelector('#headerSubject h1.nameSingle, h1.nameSingle');
    if (h1 && primaryUrl) {
      const badgeLabel = matchedAnyVol ? `有声书 · 第${desiredVol}卷 ↗`
        : (audible.length > 0 && audiobookjp.length > 0 ? '有声书 · 双平台 ↗'
          : (audible.length > 0 ? '有声书 · Audible ↗' : (audiobookjp.length > 0 ? '有声书 · audiobook.jp ↗' : '有声书 ↗')));
      const tip = `有声书：${audible.length > 0 ? `Audible JP ${audible.length} 部` : ''}${audible.length > 0 && audiobookjp.length > 0 ? ' / ' : ''}${audiobookjp.length > 0 ? `audiobook.jp ${audiobookjp.length} 部` : ''}`;
      h1.appendChild(extLink(primaryUrl, badgeLabel, 'bgm-ab-badge', tip));
    }

    const infobox = document.querySelector('#infobox');
    if (infobox) {
      const li = el('li', 'bgm-ab-infobox-row');
      li.appendChild(el('span', 'tip', '有声书: '));
      if (audibleMainUrl) li.appendChild(extLink(audibleMainUrl, `Audible JP (${audible.length}) ↗`, 'l'));
      if (audibleMainUrl && abjpMainUrl) li.append(' / ');
      if (abjpMainUrl) li.appendChild(extLink(abjpMainUrl, `audiobook.jp (${audiobookjp.length}) ↗`, 'l'));
      infobox.appendChild(li);
    }

    const card = el('div', 'bgm-ab-card');
    const titleWrap = el('div', 'bgm-ab-title-wrap');
    const displayTitle = matchedAnyVol
      ? (cleanAudiobookTitle(matchedAnyVol.title) || matchedAnyVol.title)
      : (abData.searchTerm || (audible[0] && cleanAudiobookTitle(audible[0].title)) || audiobookjp[0]?.title || '');
    titleWrap.append(el('span', 'bgm-ab-brand', 'AUDIOBOOK'), el('span', 'bgm-ab-title', displayTitle));

    const firstAuthors = (matchedAnyVol?.authors?.length > 0 && matchedAnyVol.authors)
      || (audible[0]?.authors?.length > 0 && audible[0].authors)
      || (audiobookjp[0]?.authors?.length > 0 && audiobookjp[0].authors) || null;
    if (firstAuthors) titleWrap.appendChild(el('span', 'bgm-ab-author', firstAuthors.slice(0, 2).join(' / ')));

    const actions = el('div', 'bgm-ab-actions');
    if (audibleMainUrl) actions.appendChild(extLink(audibleMainUrl, matchedAudVol ? 'Audible 本卷 ↗' : 'Audible JP ↗', 'bgm-ab-btn bgm-ab-btn-audible'));
    if (abjpMainUrl) actions.appendChild(extLink(abjpMainUrl, matchedAbjpVol ? 'audiobook.jp 本卷 ↗' : 'audiobook.jp ↗', 'bgm-ab-btn bgm-ab-btn-abjp'));
    const topRow = el('div', 'bgm-ab-top');
    topRow.append(titleWrap, actions);
    card.appendChild(topRow);

    const metaBar = el('div', 'bgm-ab-meta-bar');
    const metaItems = el('div', 'bgm-ab-meta-items');
    if (matchedAnyVol) {
      const rt = formatAudioRuntime(matchedAnyVol.runtimeMin);
      metaItems.appendChild(el('span', 'bgm-ab-hit-pill', `✓ 第 ${desiredVol} 卷已有声化${rt ? ` · ${rt}` : ''}`));
    }
    if (audible.length > 0 || audiobookjp.length > 0) {
      const platSpan = el('span');
      if (audible.length > 0) platSpan.append('Audible JP', el('strong', '', `${audible.length} 部`));
      if (audible.length > 0 && audiobookjp.length > 0) platSpan.appendChild(el('span', 'bgm-ab-meta-sep', '·'));
      if (audiobookjp.length > 0) {
        platSpan.append('audiobook.jp', el('strong', '', `${audiobookjp.length} 部`));
        if (audiobookjp.some((x) => x.isUnlimited)) platSpan.appendChild(el('span', 'bgm-ab-unlimited-tag', '含聴き放題'));
      }
      metaItems.appendChild(platSpan);
    }

    const normalizePersonKey = (raw) => foldKanjiVariants((raw || '').normalize('NFKC')).replace(/[\s・·]+/g, '').toLowerCase();
    const dedupePersonNames = (names) => {
      const map = new Map();
      for (const raw of names || []) {
        const clean = (raw || '').normalize('NFKC').replace(/\s+/g, ' ').trim();
        const key = clean ? normalizePersonKey(clean) : '';
        if (key && !map.has(key)) map.set(key, clean);
      }
      return Array.from(map.values());
    };
    const getCachedPersonId = (key) => {
      if (bgmPersonMemCache.has(key)) return bgmPersonMemCache.get(key);
      const saved = getFreshCache(BGM_PERSON_CACHE_PREFIX + key, BGM_PERSON_TTL_MS);
      if (saved) {
        const id = saved.id || null;
        bgmPersonMemCache.set(key, id);
        return id;
      }
      return undefined;
    };
    const createPersonLink = (name, personId) => extLink(`/person/${personId}`, name, 'bgm-ab-person-link', `查看 Bangumi 人物条目: ${name}`);
    const appendNarratorList = (container, names) => {
      names.forEach((name, idx) => {
        if (idx > 0) container.append(' / ');
        const key = normalizePersonKey(name);
        const cachedId = getCachedPersonId(key);
        container.appendChild(cachedId ? createPersonLink(name, cachedId) : el('span', '', name, { dataset: { bgmNarrKey: key } }));
      });
    };

    const currentVolNarrators = dedupePersonNames([matchedAudVol, matchedAbjpVol].filter(Boolean).flatMap((x) => x.narrators || []));
    const allNarrators = dedupePersonNames(allItems.flatMap((x) => x.narrators || []));
    const displayNarrators = currentVolNarrators.length > 0 ? currentVolNarrators : allNarrators;
    if (displayNarrators.length > 0) {
      const narrSpan = el('span');
      narrSpan.append(`${currentVolNarrators.length > 0 ? '本卷朗读' : '朗读'} `);
      appendNarratorList(narrSpan, displayNarrators);
      metaItems.appendChild(narrSpan);
    }

    const audTotalMin = audible.reduce((sum, x) => sum + (Number(x.runtimeMin) || 0), 0);
    const abjpTotalMin = audiobookjp.reduce((sum, x) => sum + (Number(x.runtimeMin) || 0), 0);
    if (!matchedAnyVol) {
      const src = audTotalMin > 0 ? { list: audible, min: audTotalMin } : (abjpTotalMin > 0 ? { list: audiobookjp, min: abjpTotalMin } : null);
      const durText = src ? formatAudioRuntime(src.min) : '';
      if (durText) {
        const durSpan = el('span');
        durSpan.append(src.list.length > 1 ? '总时长' : '时长', el('strong', '', durText));
        metaItems.appendChild(durSpan);
      }
    }

    const ratedAud = audible.filter((x) => x.rating > 0);
    if (ratedAud.length > 0) {
      const ref = matchedAudVol?.rating > 0 ? matchedAudVol : null;
      const rateSpan = el('span');
      const st = el('strong');
      st.append(el('span', 'bgm-ab-star', '★'), ref ? ref.rating.toFixed(1) : (ratedAud.reduce((s, x) => s + x.rating, 0) / ratedAud.length).toFixed(1));
      rateSpan.append(ref ? '评分' : '均分', st);
      if (ref?.ratingCount > 0) rateSpan.appendChild(el('span', 'bgm-ab-star-cnt', `(${ref.ratingCount})`));
      metaItems.appendChild(rateSpan);
    }

    let expanded = allItems.length <= 3;
    let built = false;
    const toggleBtn = el('button', 'bgm-ab-toggle', '', { type: 'button' });
    const panel = el('div', 'bgm-ab-panel');
    panel.style.display = expanded ? 'block' : 'none';

    const buildTable = () => {
      if (built) return;
      built = true;
      const table = el('table', 'bgm-ab-table');
      table.innerHTML = '<thead><tr><th class="center">平台</th><th>标题</th><th>朗读</th><th class="num">时长</th><th class="num">评分 / 标签</th></tr></thead>';
      const tbody = el('tbody');
      const frag = document.createDocumentFragment();
      allItems.forEach((item) => {
        const isCurrentVol = desiredVol != null && item.volNum === desiredVol;
        const tr = el('tr', isCurrentVol ? 'is-current-vol' : '');

        const tdPlat = el('td', 'center');
        tdPlat.appendChild(el('span', `bgm-ab-plat-tag ${item.platform === 'audible' ? 'bgm-ab-plat-audible' : 'bgm-ab-plat-abjp'}`, item.platform === 'audible' ? 'Audible' : 'audiobook.jp'));

        const tdTitle = el('td');
        if (isCurrentVol) tdTitle.appendChild(el('span', 'bgm-ab-current-tag', '本卷'));
        const rawTitle = String(item.title || '');
        const volMatch = rawTitle.match(/^\[([^\]]+)\]\s*(.+)$/);
        if (volMatch) tdTitle.appendChild(el('span', 'bgm-ab-vol-num', volMatch[1]));
        tdTitle.appendChild(extLink(item.url, `${volMatch ? volMatch[2] : rawTitle} ↗`, 'bgm-ab-link'));

        const tdNarr = el('td', 'bgm-ab-narr-cell');
        const rowNarrs = dedupePersonNames(item.narrators);
        if (rowNarrs.length > 0) appendNarratorList(tdNarr, rowNarrs);
        else tdNarr.appendChild(el('span', 'bgm-ab-muted', '—'));

        const tdDur = el('td', 'num');
        const durStr = formatAudioRuntime(item.runtimeMin);
        if (durStr) tdDur.textContent = durStr;
        else tdDur.appendChild(el('span', 'bgm-ab-muted', '—'));

        const tdMeta = el('td', 'num');
        if (item.rating > 0) {
          const sv = el('span', 'bgm-ab-star-val');
          sv.append(el('span', 'bgm-ab-star', '★'), item.rating.toFixed(1));
          if (item.ratingCount > 0) sv.appendChild(el('span', 'bgm-ab-star-cnt', `(${item.ratingCount})`));
          tdMeta.appendChild(sv);
        }
        if (item.isUnlimited) tdMeta.appendChild(el('span', 'bgm-ab-unlimited-tag', '聴き放題'));
        if (item.rating <= 0 && !item.isUnlimited) tdMeta.appendChild(el('span', 'bgm-ab-muted', '—'));

        tr.append(tdPlat, tdTitle, tdNarr, tdDur, tdMeta);
        frag.appendChild(tr);
      });
      tbody.appendChild(frag);
      table.appendChild(tbody);
      panel.appendChild(table);
    };

    const syncToggleText = () => {
      toggleBtn.textContent = expanded ? `收起列表 (${allItems.length}) ▴` : `展开列表 (${allItems.length}) ▾`;
    };
    if (expanded) buildTable();
    syncToggleText();
    toggleBtn.addEventListener('click', () => {
      expanded = !expanded;
      if (expanded) buildTable();
      panel.style.display = expanded ? 'block' : 'none';
      if (expanded) {
        const curRow = panel.querySelector('tr.is-current-vol');
        if (curRow) panel.scrollTop = Math.max(0, curRow.offsetTop - Math.floor(panel.clientHeight / 3));
      }
      syncToggleText();
    });

    metaBar.append(metaItems, toggleBtn);
    card.append(metaBar, panel);
    insertInMainCol(card, '.bgm-jiten-card, .bgm-jimaku-card');

    if (allNarrators.length > 0) {
      hydrateAudiobookNarratorLinks(card, allNarrators, normalizePersonKey, createPersonLink);
    }
  }

  async function runSubject(forceRefresh = false) {
    const { primaryTitle, titles: bgmTitles } = extractBangumiTitles();
    if (bgmTitles.length === 0) return;

    lastDebug = {
      mode: 'subject',
      category: SUBJECT_CATEGORY ? SUBJECT_CATEGORY.kind : 'unknown',
      primaryTitle,
      bgmTitles: bgmTitles.map((t) => t.text),
      anilistTitles: [],
      catalogCount: 0,
      matches: [],
      jitenDeck: null,
      audiobooks: null
    };

    const tasks = [];

    if (SUBJECT_CATEGORY && SUBJECT_CATEGORY.isAnime) {
      tasks.push((async () => {
        try {
          const catalog = await getCatalog(forceRefresh);
          const animeMeta = extractBangumiAnimeMeta();
          const { matches, anilistTitles, anilistId, verified } = await matchTitlesWithAniList(primaryTitle, bgmTitles, catalog, SUBJECT_ID, forceRefresh, animeMeta);
          lastDebug.animeMeta = animeMeta;
          lastDebug.anilistId = anilistId;
          lastDebug.anilistTitles = anilistTitles;
          lastDebug.catalogCount = catalog.length;
          lastDebug.matches = matches;

          if (matches.length === 0) {
            console.info('[BGM-Jimaku] 未匹配到字幕条目:', lastDebug);
            return;
          }

          renderUI(matches, null, primaryTitle);
          const verifyPromise = (!verified && matches.length > 1)
            ? verifyAndSelectJimakuMatch(matches, primaryTitle, anilistId, fetchEntryDetail, forceRefresh)
            : fetchEntryDetail(matches[0].href, forceRefresh).then((detail) => ({ matches, detail, verifiedBy: verified ? 'cached' : 'single' }));
          const [{ matches: finalMatches, detail, verifiedBy }, anilistRelated] = await Promise.all([
            verifyPromise,
            fetchAniListRelatedJimaku(primaryTitle, matches[0], catalog, SUBJECT_ID, forceRefresh, anilistId)
          ]);
          lastDebug.matches = finalMatches;
          lastDebug.verifiedBy = verifiedBy;
          if (SUBJECT_ID && finalMatches.length > 0 && !verified) {
            storeSet(MATCH_CACHE_PREFIX + SUBJECT_ID, {
              ts: Date.now(),
              matches: finalMatches,
              anilistTitles,
              anilistId,
              verified: true
            });
          }
          const mergedDetail = detail
            ? {
                ...detail,
                related: (Array.isArray(detail.related) && detail.related.length > 0) ? detail.related : anilistRelated
              }
            : (anilistRelated.length > 0 ? { related: anilistRelated } : null);
          lastDebug.detail = mergedDetail;
          renderUI(finalMatches, mergedDetail, primaryTitle);
        } catch (err) {
          console.warn('[BGM-Jimaku] Jimaku 运行出错:', err);
        }
      })());
    }

    if (SUBJECT_CATEGORY) {
      tasks.push((async () => {
        try {
          const jitenResult = await fetchJitenDecks(primaryTitle, bgmTitles, SUBJECT_CATEGORY, SUBJECT_ID, forceRefresh);
          lastDebug.jitenDeck = jitenResult.primary
            ? {
                deckId: jitenResult.primary.deckId,
                title: jitenResult.primary.originalTitle,
                mediaType: jitenResult.primary.mediaType,
                diff: jitenResult.primary.difficultyRaw,
                volumeNumber: jitenResult.volumeNumber,
                volumeLabel: jitenResult.volumeLabel,
                isSubDeck: Boolean(jitenResult.parentDeck),
                parentDeckId: jitenResult.parentDeck ? jitenResult.parentDeck.deckId : null,
                isSeriesPage: Boolean(jitenResult.isSeriesPage),
                isSeriesFallback: jitenResult.isSeriesFallback,
                matchKind: jitenResult.matchKind
              }
            : null;
          renderJitenUI(jitenResult, primaryTitle);
        } catch (err) {
          console.warn('[BGM-Jimaku] Jiten 运行出错:', err);
        }
      })());
    }

    if (SUBJECT_CATEGORY && SUBJECT_CATEGORY.kind === 'book' && !SUBJECT_CATEGORY.isManga) {
      tasks.push((async () => {
        try {
          const abData = await fetchAudiobooksForSubject(primaryTitle, bgmTitles, SUBJECT_ID, forceRefresh);
          lastDebug.audiobooks = abData
            ? {
                searchTerm: abData.searchTerm,
                desiredVol: abData.desiredVol,
                audibleCount: abData.audible.length,
                audiobookjpCount: abData.audiobookjp.length
              }
            : null;
          renderAudiobookUI(abData);
        } catch (err) {
          console.warn('[BGM-Jimaku] 有声书联动运行出错:', err);
        }
      })());
    }

    await Promise.all(tasks);
  }

  // ===== 首页追番进度栏：极简进度环，悬停番剧条目行或徽章时丝滑展开为胶囊 =====
  function createHomeRingSvg(ratio, isFull, isLoading = false) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'bgm-jimaku-home-ring');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('width', '15');
    svg.setAttribute('height', '15');
    svg.setAttribute('aria-hidden', 'true');

    const r = 6;
    const c = 2 * Math.PI * r;

    const track = document.createElementNS(NS, 'circle');
    track.setAttribute('class', 'bgm-jimaku-home-ring-track');
    track.setAttribute('cx', '8');
    track.setAttribute('cy', '8');
    track.setAttribute('r', String(r));
    svg.appendChild(track);

    const arc = document.createElementNS(NS, 'circle');
    arc.setAttribute('class', 'bgm-jimaku-home-ring-arc');
    arc.setAttribute('cx', '8');
    arc.setAttribute('cy', '8');
    arc.setAttribute('r', String(r));
    arc.setAttribute('transform', 'rotate(-90 8 8)');
    const clamped = isFull ? 1 : isLoading ? 0.3 : Math.max(0.08, Math.min(1, ratio));
    arc.setAttribute('stroke-dasharray', c.toFixed(2));
    arc.setAttribute('stroke-dashoffset', (c * (1 - clamped)).toFixed(2));
    svg.appendChild(arc);

    if (isFull) {
      const check = document.createElementNS(NS, 'path');
      check.setAttribute('class', 'bgm-jimaku-home-ring-check');
      check.setAttribute('d', 'M5.2 8.2 L7.1 10.1 L10.9 6.0');
      svg.appendChild(check);
    }

    return svg;
  }

  function renderHomeBadge(headerEl, match, summary, detail = null, fallbackJp = '') {
    const old = headerEl.querySelector('.bgm-jimaku-home-badge');
    if (old) old.remove();

    const a = document.createElement('a');
    a.className = 'bgm-jimaku-home-badge';
    a.href = match.href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';

    const displayTitle = resolveDisplayTitle(match, detail, fallbackJp);
    let labelText = '字幕 ↗';
    let isFull = false;
    let isLoading = false;
    let ratio = 0.5;

    if (!summary) {
      isLoading = true;
      a.classList.add('bgm-jimaku-home-badge-loading');
      labelText = '字幕 ↗';
      a.title = `Jimaku: ${displayTitle}（正在统计集数…）`;
    } else {
      isFull = summary.totalEps > 0 && summary.epCount >= summary.totalEps;
      if (isFull) {
        a.classList.add('bgm-jimaku-home-badge-full');
        ratio = 1;
      } else if (summary.totalEps > 0 && summary.epCount > 0) {
        ratio = summary.epCount / summary.totalEps;
      } else if (summary.epCount > 0) {
        ratio = 0.65;
      } else {
        ratio = 0.5;
      }

      if (summary.epCount > 0) {
        const progress = summary.totalEps > 0 ? `${summary.epCount}/${summary.totalEps}` : `${summary.epCount}集`;
        labelText = `字幕 ${progress} ↗`;
      } else {
        labelText = '有字幕 ↗';
      }

      const lines = [`Jimaku: ${displayTitle}`];
      summary.pills.forEach((p) => lines.push(typeof p === 'object' ? p.text : p));
      a.title = lines.join('\n');
    }

    a.setAttribute('aria-label', `${labelText} - ${displayTitle}`);
    const ring = createHomeRingSvg(ratio, isFull, isLoading);
    const label = document.createElement('span');
    label.className = 'bgm-jimaku-home-badge-label';
    label.textContent = labelText;

    a.append(ring, label);
    headerEl.appendChild(a);
  }

  async function runWithConcurrency(items, limit, worker) {
    let idx = 0;
    const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (idx < items.length) {
        const current = items[idx++];
        await worker(current);
      }
    });
    await Promise.all(workers);
  }

  const homeResultCache = new Map();
  const homeCardMetaMap = new Map();
  const homeJitenMemCache = new Map();
  const homeJitenInFlight = new Map();
  let homeObserverStarted = false;
  let homeJitenHoverBound = false;
  let homeScanRunning = false;
  let homeScanQueued = false;

  function findHomepageAnimeCards() {
    const results = [];
    const seenHeaders = new Set();

    const scope = document.querySelector('#columnHomeA, #prgManagerMain, #cloumnSubjectInfo, #main') || document.body;
    const links = Array.from(scope.querySelectorAll('a[href*="/subject/"]'));

    for (const a of links) {
      const href = a.getAttribute('href') || '';
      const m = href.match(/\/subject\/(\d+)\/?(?:\?.*)?$/);
      if (!m) continue;

      const text = (a.textContent || '').trim();
      if (!text || text.length < 2) continue;
      if (a.querySelector('img') || a.classList.contains('bgm-jimaku-home-badge')) continue;
      if (/^(edit|修改|管理|详情|吐槽|讨论)$/i.test(text)) continue;

      let card = null;
      let cur = a.parentElement;
      for (let depth = 0; depth < 6 && cur && cur !== document.body; depth++) {
        const hasEps = Boolean(
          cur.querySelector('ul.prg_list, .prg_list, a[id^="prg_"], a[class*="epBtn"], .epGird')
        );
        if (hasEps) {
          const idSet = new Set();
          cur.querySelectorAll('a[href*="/subject/"]').forEach((subA) => {
            const sm = (subA.getAttribute('href') || '').match(/\/subject\/(\d+)/);
            if (sm) idSet.add(sm[1]);
          });
          if (idSet.size === 1) {
            card = cur;
            break;
          }
        }
        cur = cur.parentElement;
      }
      if (!card) continue;

      const stEl = card.hasAttribute('subject_type') ? card : card.closest('[subject_type]');
      const st = stEl ? stEl.getAttribute('subject_type') : null;
      if (st && st !== '2') continue;

      const headerEl = a.parentElement;
      if (!headerEl || seenHeaders.has(headerEl)) continue;
      seenHeaders.add(headerEl);
      card.dataset.bgmJitenSid = m[1];
      const meta = {
        subjectId: m[1],
        primaryTitle: text,
        attrTitle: (a.getAttribute('data-original-title') || a.getAttribute('title') || '').trim()
      };
      homeCardMetaMap.set(m[1], meta);

      results.push({
        ...meta,
        card,
        headerEl
      });
    }

    return results;
  }

  function startHomeObserver() {
    if (homeObserverStarted || !document.body) return;
    homeObserverStarted = true;

    let timer = null;
    const observer = new MutationObserver((mutations) => {
      let hasNewSubjectCard = false;
      for (const mut of mutations) {
        for (const node of mut.addedNodes) {
          if (node.nodeType !== 1) continue;
          if (node.classList.contains('bgm-jimaku-home-badge')) continue;
          if (
            (node.matches && node.matches('a[href*="/subject/"]')) ||
            (node.querySelector && node.querySelector('a[href*="/subject/"]'))
          ) {
            hasNewSubjectCard = true;
            break;
          }
        }
        if (hasNewSubjectCard) break;
      }
      if (!hasNewSubjectCard) return;

      clearTimeout(timer);
      timer = setTimeout(() => {
        runHome(false);
      }, 450);
    });

    observer.observe(document.querySelector('#columnHomeA, #prgManagerMain, #main') || document.body, {
      childList: true,
      subtree: true
    });
  }

  function mergeAniListIntoBgmTitles(bgmTitles, anilistTitles) {
    if (!anilistTitles || anilistTitles.length === 0) return bgmTitles;
    const merged = [...bgmTitles];
    const seen = new Set(merged.map((t) => t.text.toLowerCase()));
    anilistTitles.forEach((raw) => {
      generateCoreVariants(raw).forEach((v, idx) => {
        const k = v.toLowerCase();
        if (k.length >= 2 && !seen.has(k)) {
          seen.add(k);
          merged.push({ text: v, priority: idx === 0 ? 10 : 6, isVariant: idx > 0 });
        }
      });
    });
    return merged;
  }

  async function getHomeJitenForSubject(meta, forceRefresh = false) {
    if (!meta || !meta.subjectId) return null;
    const sid = meta.subjectId;
    if (!forceRefresh && homeJitenMemCache.has(sid)) {
      return homeJitenMemCache.get(sid);
    }
    if (!forceRefresh && homeJitenInFlight.has(sid)) {
      return homeJitenInFlight.get(sid);
    }

    const promise = (async () => {
      try {
        const bgmTitles = [];
        const seen = new Set();
        const addTitle = (raw, priority) => {
          generateCoreVariants(raw).forEach((v, idx) => {
            const k = v.toLowerCase();
            if (k.length < 2 || seen.has(k)) return;
            seen.add(k);
            bgmTitles.push({ text: v, priority: idx === 0 ? priority : Math.max(2, priority - 2) });
          });
        };
        addTitle(meta.primaryTitle, 12);
        if (meta.attrTitle && meta.attrTitle !== meta.primaryTitle) addTitle(meta.attrTitle, 10);

        const savedMatch = storeGet(MATCH_CACHE_PREFIX + sid, null);
        if (savedMatch && Array.isArray(savedMatch.anilistTitles)) {
          savedMatch.anilistTitles.forEach((t) => addTitle(t, 9));
        }

        const animeCat = { kind: 'anime', isAnime: true, preferredMediaTypes: [1, 3], allowedMediaTypes: [1, 3] };
        const res = await fetchJitenDecks(meta.primaryTitle, bgmTitles, animeCat, sid, forceRefresh);
        const primary = res && res.primary ? res.primary : null;
        if (!primary) {
          homeJitenMemCache.set(sid, null);
          return null;
        }

        const subByEp = new Map();
        if (primary.childrenDeckCount > 0) {
          const subs = await fetchAllJitenSubDecks(primary.deckId, primary.childrenDeckCount, forceRefresh);
          subs.forEach((sub, idx) => {
            const epNum = extractSubDeckEpNum(sub) ?? (idx + 1);
            if (!subByEp.has(epNum)) subByEp.set(epNum, sub);
          });
        }

        const payload = { primary, subByEp };
        homeJitenMemCache.set(sid, payload);
        return payload;
      } catch {
        return null;
      } finally {
        homeJitenInFlight.delete(sid);
      }
    })();

    homeJitenInFlight.set(sid, promise);
    return promise;
  }

  function createJitenEpRingSvg(rawDiff) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'bgm-jiten-ep-ring');
    svg.setAttribute('viewBox', '0 0 14 14');
    svg.setAttribute('width', '14');
    svg.setAttribute('height', '14');
    svg.setAttribute('aria-hidden', 'true');

    const r = 5.5;
    const c = 2 * Math.PI * r;
    const pct = rawDiff > 0 ? Math.max(0.1, Math.min(1, rawDiff / 5)) : 0.2;

    const track = document.createElementNS(NS, 'circle');
    track.setAttribute('class', 'bgm-jiten-ep-ring-track');
    track.setAttribute('cx', '7');
    track.setAttribute('cy', '7');
    track.setAttribute('r', String(r));
    svg.appendChild(track);

    const arc = document.createElementNS(NS, 'circle');
    arc.setAttribute('class', 'bgm-jiten-ep-ring-arc');
    arc.setAttribute('cx', '7');
    arc.setAttribute('cy', '7');
    arc.setAttribute('r', String(r));
    arc.setAttribute('transform', 'rotate(-90 7 7)');
    arc.setAttribute('stroke-dasharray', c.toFixed(2));
    arc.setAttribute('stroke-dashoffset', (c * (1 - pct)).toFixed(2));
    svg.appendChild(arc);
    return svg;
  }

  function buildHomeJitenEpTip(deck, epKey) {
    const { raw: rawDiff, band, shortLabel, fullLabel } = getDeckDiff(deck);
    const metricDefs = [];
    if (deck.characterCount > 0) metricDefs.push([formatInt(deck.characterCount), '字']);
    if (deck.uniqueWordCount > 0) metricDefs.push([formatInt(deck.uniqueWordCount), '词']);
    if (deck.speechSpeed > 0) metricDefs.push([String(Math.round(deck.speechSpeed)), '拍']);

    const titleParts = [`Jiten: ${fullLabel}`];
    if (deck.characterCount > 0) titleParts.push(`${formatInt(deck.characterCount)} 字`);
    if (deck.uniqueWordCount > 0) titleParts.push(`${formatInt(deck.uniqueWordCount)} 不重复词`);
    if (deck.speechSpeed > 0) titleParts.push(`${Math.round(deck.speechSpeed)} 拍/分`);

    const tip = el('div', `bgm-jiten-ep-tip bgm-jiten-diff-${band}${metricDefs.length === 0 ? ' bgm-jiten-ep-tip-no-metrics' : ''}`, '', {
      dataset: { epKey },
      title: titleParts.join(' · ')
    });
    const left = el('span', 'bgm-jiten-ep-tip-left');
    left.append(createJitenEpRingSvg(rawDiff), el('span', 'bgm-jiten-ep-diff-text', shortLabel));

    const right = el('div', 'bgm-jiten-ep-tip-right');
    if (metricDefs.length > 0) {
      const metricsRow = el('span', 'bgm-jiten-ep-tip-metrics');
      for (const [val, unit] of metricDefs) {
        const item = el('span', 'bgm-jiten-ep-metric');
        item.append(el('strong', '', val), unit);
        metricsRow.appendChild(item);
      }
      right.appendChild(metricsRow);
    }
    const actions = el('span', 'bgm-jiten-ep-tip-actions');
    actions.append(
      extLink(`${JITEN_MEDIA_BASE_URL}/${deck.deckId}/detail`, '详情 ↗'),
      extLink(`${JITEN_MEDIA_BASE_URL}/${deck.deckId}/vocabulary`, '词汇 ↗')
    );
    right.appendChild(actions);
    tip.append(left, right);
    return tip;
  }

  function findActiveHomeEpPopups(epEl, card, epId, abs) {
    const targets = new Set();

    const relAttr = epEl && epEl.getAttribute ? (epEl.getAttribute('rel') || '') : '';
    if (relAttr.startsWith('#')) {
      const relEl = document.querySelector(relAttr);
      if (relEl) targets.add(relEl);
    }

    const cluetip = document.querySelector('#cluetip');
    if (cluetip && cluetip.offsetParent !== null) {
      const inner = cluetip.querySelector('.prg_popup, .tip_j, #cluetip-inner');
      if (inner) targets.add(inner);
    }

    if (epId) {
      document.querySelectorAll(`a[href*="/ep/${epId}"]`).forEach((a) => {
        if (a === epEl || a.closest('ul.prg_list, .prg_list, .epGird')) return;
        const box = a.closest('.prg_popup, .ep_popup, [class*="popup"], [class*="popover"], [class*="tooltip"], [class*="tip"], [style*="position"]') || (a.parentElement && a.parentElement.parentElement);
        if (box && box !== document.body && box !== card && box.offsetParent !== null) {
          targets.add(box);
        }
      });
    }

    if (targets.size === 0 && abs) {
      const epRe = new RegExp(`^\\s*ep\\.?\\s*0*${abs}(?:\\D|$)`, 'i');
      const scopes = [card, document.body].filter(Boolean);
      for (const sc of scopes) {
        const boxes = sc.querySelectorAll('.prg_popup, .ep_popup, [class*="popup"], [class*="popover"], [class*="tooltip"]');
        for (const box of boxes) {
          if (box === card || box.offsetParent === null) continue;
          const txt = (box.textContent || '').trim();
          if (txt.length <= 600 && epRe.test(txt)) {
            targets.add(box);
          }
        }
        if (targets.size > 0) break;
      }
    }

    const arr = Array.from(targets);
    return arr.filter((el) => !arr.some((other) => other !== el && other.contains(el)));
  }

  function upsertTipIntoPopups(popups, tipFactory, epKey) {
    popups.forEach((box) => {
      const existing = box.querySelector('.bgm-jiten-ep-tip');
      if (existing && existing.dataset.epKey === epKey && !existing.dataset.loading) return;
      if (existing) existing.remove();
      const node = tipFactory();
      if (!node) return;
      const footer = box.querySelector('.tip_j_footer, .ep_popup_footer, [class*="footer"]');
      if (footer && footer.parentElement === box) {
        box.insertBefore(node, footer);
      } else {
        box.appendChild(node);
      }
    });
  }

  function setupHomeJitenEpisodeHover() {
    if (homeJitenHoverBound) return;
    homeJitenHoverBound = true;

    let lastHoverKey = '';
    let hoverTimers = [];
    const clearHoverTimers = () => {
      for (const id of hoverTimers) clearTimeout(id);
      hoverTimers = [];
    };

    document.addEventListener('mouseover', (e) => {
      const target = e.target?.nodeType === 1 ? e.target : null;
      if (!target) return;
      const anchor = target.tagName === 'A' ? target : target.closest('a');
      if (!anchor) return;
      const epEl = anchor.matches('a[href*="/ep/"], a[id^="prg_"], a[class*="epBtn"], .prg_list a, .epGird a') ? anchor : null;
      if (!epEl) return;

      const card = epEl.closest('[data-bgm-jiten-sid]');
      if (!card) return;
      const sid = card.dataset.bgmJitenSid;
      const meta = homeCardMetaMap.get(sid);
      if (!meta) return;

      const epM = (epEl.textContent || '').trim().match(/^0*(\d+)$/);
      if (!epM) return;
      const abs = Number(epM[1]);
      if (abs < 1 || abs > 2000) return;

      const href = epEl.getAttribute('href') || '';
      const idAttr = epEl.getAttribute('id') || '';
      const relAttr = epEl.getAttribute('rel') || '';
      const epId = (href.match(/\/ep\/(\d+)/) || idAttr.match(/prg_(\d+)/) || relAttr.match(/#prginfo_(\d+)/) || [])[1] || '';

      let rel = Number(epEl.dataset.bgmEpRel || 0);
      if (!rel) {
        const epAnchors = card.querySelectorAll('a[href*="/ep/"], a[id^="prg_"], a[class*="epBtn"]');
        for (const a of epAnchors) {
          const li = a.closest('li');
          if (li && (li.classList.contains('subtitle') || li.classList.contains('cat'))) {
            if (rel > 0) break;
            continue;
          }
          if (/^0*\d+$/.test((a.textContent || '').trim())) {
            rel++;
            a.dataset.bgmEpRel = String(rel);
            if (a === epEl) break;
          }
        }
      }

      const epKey = `${sid}_${epId || abs}`;
      clearHoverTimers();
      lastHoverKey = epKey;

      const applyJitenData = (data) => {
        const matchedSub = data?.subByEp ? (data.subByEp.get(abs) || (rel > 0 ? data.subByEp.get(rel) : null) || null) : null;
        if (!matchedSub) {
          findActiveHomeEpPopups(epEl, card, epId, abs).forEach((box) => box.querySelector('.bgm-jiten-ep-tip[data-loading="1"]')?.remove());
          return;
        }
        if (!String(epEl.title || '').includes('[Jiten:')) {
          const tParts = [getDeckDiff(matchedSub).fullLabel];
          if (matchedSub.characterCount > 0) tParts.push(`${formatInt(matchedSub.characterCount)}字`);
          if (matchedSub.speechSpeed > 0) tParts.push(`${Math.round(matchedSub.speechSpeed)}拍/分`);
          epEl.title = `${epEl.title ? `${epEl.title} ` : ''}[Jiten: ${tParts.join(' · ')}]`;
        }
        const injectNow = () => {
          if (lastHoverKey !== epKey) return;
          const popups = findActiveHomeEpPopups(epEl, card, epId, abs);
          if (popups.length > 0) upsertTipIntoPopups(popups, () => buildHomeJitenEpTip(matchedSub, epKey), epKey);
        };
        injectNow();
        hoverTimers.push(setTimeout(injectNow, 100), setTimeout(injectNow, 280), setTimeout(injectNow, 480));
      };

      if (homeJitenMemCache.has(sid)) {
        applyJitenData(homeJitenMemCache.get(sid));
        return;
      }

      hoverTimers.push(setTimeout(() => {
        if (lastHoverKey !== epKey || homeJitenMemCache.has(sid)) return;
        const popups = findActiveHomeEpPopups(epEl, card, epId, abs);
        upsertTipIntoPopups(popups, () => el('div', 'bgm-jiten-ep-tip', 'Jiten 难度加载中…', { dataset: { epKey, loading: '1' } }), epKey);
      }, 120));

      getHomeJitenForSubject(meta, false).then((data) => {
        if (lastHoverKey === epKey) applyJitenData(data);
      });
    }, true);
  }

  async function runHome(forceRefresh = false) {
    startHomeObserver();
    setupHomeJitenEpisodeHover();

    if (homeScanRunning) {
      homeScanQueued = true;
      return;
    }
    homeScanRunning = true;

    try {
      injectStyle();
      const cards = findHomepageAnimeCards();
      if (cards.length === 0) return;

      if (forceRefresh) {
        homeResultCache.clear();
      }

      const debugList = [];
      const uncachedTasks = [];
      const detailQueue = [];

      for (const item of cards) {
        const hasBadge = Boolean(item.headerEl.querySelector('.bgm-jimaku-home-badge'));
        if (!forceRefresh && hasBadge && homeResultCache.has(item.subjectId)) {
          const cached = homeResultCache.get(item.subjectId);
          debugList.push({
            title: item.primaryTitle,
            matched: cached && cached.match ? cached.match.title : null,
            skipped: true
          });
          continue;
        }

        if (!forceRefresh && homeResultCache.has(item.subjectId)) {
          const cached = homeResultCache.get(item.subjectId);
          if (cached && cached.match) {
            renderHomeBadge(item.headerEl, cached.match, cached.summary, cached.detail, cached.primaryTitle);
          }
          debugList.push({
            title: item.primaryTitle,
            matched: cached && cached.match ? cached.match.title : null,
            fromMemCache: true
          });
          continue;
        }

        const bgmEpisodes = extractBangumiEpisodes(item.card);
        let totalFromHeader = 0;
        const progM = (item.headerEl.textContent || '').match(/\[\s*\d+\s*\/\s*(\d+)\s*\]/);
        if (progM) totalFromHeader = Number(progM[1]);
        const bgmTotalEps = bgmEpisodes.length || totalFromHeader;

        if (!forceRefresh) {
          const savedMatch = storeGet(MATCH_CACHE_PREFIX + item.subjectId, null);
          if (
            savedMatch &&
            Array.isArray(savedMatch.matches) &&
            savedMatch.matches.length > 0 &&
            Date.now() - (savedMatch.ts || 0) < MATCH_TTL_MS
          ) {
            const best = savedMatch.matches[0];
            const cachedDetail = getCachedEntryDetail(best.href);
            if (cachedDetail) {
              const summary = formatEpSummary(cachedDetail, bgmEpisodes, bgmTotalEps);
              homeResultCache.set(item.subjectId, {
                match: best,
                summary,
                detail: cachedDetail,
                primaryTitle: item.primaryTitle
              });
              renderHomeBadge(item.headerEl, best, summary, cachedDetail, item.primaryTitle);
            } else {
              renderHomeBadge(item.headerEl, best, null, null, item.primaryTitle);
              detailQueue.push({
                subjectId: item.subjectId,
                headerEl: item.headerEl,
                primaryTitle: item.primaryTitle,
                match: best,
                bgmEpisodes,
                bgmTotalEps
              });
            }
            debugList.push({
              title: item.primaryTitle,
              matched: best.title,
              fromStorageCache: true
            });
            continue;
          }
        }

        const bgmTitles = [];
        const seen = new Set();
        [item.primaryTitle, item.attrTitle].forEach((raw, idx) => {
          generateCoreVariants(raw).forEach((v) => {
            const k = v.toLowerCase();
            if (k.length >= 2 && !seen.has(k)) {
              seen.add(k);
              bgmTitles.push({ text: v, priority: idx === 0 ? 12 : 9 });
            }
          });
        });
        if (bgmTitles.length === 0) continue;

        uncachedTasks.push({
          subjectId: item.subjectId,
          headerEl: item.headerEl,
          primaryTitle: item.primaryTitle,
          bgmTitles,
          bgmEpisodes,
          bgmTotalEps,
          desiredPart: detectSeasonOrPart(item.primaryTitle),
          matches: [],
          anilistTitles: []
        });
      }

      let catalogCount = 0;

      if (uncachedTasks.length > 0) {
        const catalog = await getCatalog(forceRefresh);
        catalogCount = catalog.length;

        const needAniList = [];
        for (const task of uncachedTasks) {
          task.matches = matchCatalog(task.bgmTitles, catalog, task.desiredPart);
          task.anilistId = null;
          const isHighConfidence = task.matches.length === 1 && task.matches[0].exactFull;
          if (task.matches.length === 0 || task.matches.length > 1 || (!hasLatinTitle(task.bgmTitles) && !isHighConfidence)) {
            const lookupTitle = task.primaryTitle || (task.bgmTitles[0] && task.bgmTitles[0].text) || '';
            if (lookupTitle) {
              needAniList.push({ task, key: task.subjectId, search: lookupTitle, hint: { bgmTitles: task.bgmTitles } });
            }
          }
        }

        if (needAniList.length > 0) {
          const batchMap = await fetchAniListTitlesBatch(
            needAniList.map((n) => ({ key: n.key, search: n.search, hint: n.hint })),
            forceRefresh
          );

          const retryCore = [];
          for (const entry of needAniList) {
            const alRes = batchMap.get(entry.key) || { titles: [], anilistId: null };
            if (alRes.titles && alRes.titles.length > 0) {
              entry.task.anilistTitles = alRes.titles;
              entry.task.anilistId = alRes.anilistId || null;
            } else {
              const coreVariants = generateCoreVariants(entry.search);
              const stripped = coreVariants.length > 1 ? coreVariants[coreVariants.length - 1] : '';
              if (stripped && stripped !== entry.search) {
                retryCore.push({
                  task: entry.task,
                  key: `${entry.key}_core`,
                  search: stripped,
                  hint: entry.hint
                });
              }
            }
          }

          if (retryCore.length > 0) {
            const retryMap = await fetchAniListTitlesBatch(
              retryCore.map((n) => ({ key: n.key, search: n.search, hint: n.hint })),
              forceRefresh
            );
            for (const entry of retryCore) {
              const alRes = retryMap.get(entry.key) || { titles: [], anilistId: null };
              if (alRes.titles && alRes.titles.length > 0) {
                entry.task.anilistTitles = alRes.titles;
                entry.task.anilistId = alRes.anilistId || null;
              }
            }
          }

          for (const entry of needAniList) {
            const task = entry.task;
            if (task.anilistTitles.length === 0) continue;
            const merged = mergeAniListIntoBgmTitles(task.bgmTitles, task.anilistTitles);
            const anilistMatches = matchCatalog(merged, catalog, task.desiredPart);
            if (
              anilistMatches.length > 0 &&
              (task.matches.length === 0 || anilistMatches[0].score >= task.matches[0].score)
            ) {
              task.matches = anilistMatches;
            }
          }
        }

        for (const task of uncachedTasks) {
          debugList.push({
            title: task.primaryTitle,
            matched: task.matches.length > 0 ? task.matches[0].title : null,
            anilistId: task.anilistId || null,
            anilist: task.anilistTitles
          });

          if (task.matches.length === 0) {
            homeResultCache.set(task.subjectId, { match: null });
            continue;
          }

          storeSet(MATCH_CACHE_PREFIX + task.subjectId, {
            ts: Date.now(),
            matches: task.matches,
            anilistTitles: task.anilistTitles,
            anilistId: task.anilistId || null,
            verified: task.matches.length <= 1
          });

          const best = task.matches[0];
          const cachedDetail = !forceRefresh && task.matches.length <= 1 ? getCachedEntryDetail(best.href) : null;
          if (cachedDetail) {
            const summary = formatEpSummary(cachedDetail, task.bgmEpisodes, task.bgmTotalEps);
            homeResultCache.set(task.subjectId, {
              match: best,
              summary,
              detail: cachedDetail,
              primaryTitle: task.primaryTitle
            });
            renderHomeBadge(task.headerEl, best, summary, cachedDetail, task.primaryTitle);
          } else {
            renderHomeBadge(task.headerEl, best, null, null, task.primaryTitle);
            detailQueue.push({
              subjectId: task.subjectId,
              headerEl: task.headerEl,
              primaryTitle: task.primaryTitle,
              match: best,
              matches: task.matches,
              anilistTitles: task.anilistTitles,
              anilistId: task.anilistId || null,
              bgmEpisodes: task.bgmEpisodes,
              bgmTotalEps: task.bgmTotalEps
            });
          }
        }
      }

      if (detailQueue.length > 0) {
        await runWithConcurrency(detailQueue, 5, async (job) => {
          let chosenMatch = job.match;
          let detail = null;
          if (Array.isArray(job.matches) && job.matches.length > 1) {
            const verified = await verifyAndSelectJimakuMatch(job.matches, job.primaryTitle, job.anilistId, fetchEntryDetail, forceRefresh);
            if (verified.matches.length > 0) {
              chosenMatch = verified.matches[0];
              detail = verified.detail;
              storeSet(MATCH_CACHE_PREFIX + job.subjectId, {
                ts: Date.now(),
                matches: verified.matches,
                anilistTitles: job.anilistTitles || [],
                anilistId: job.anilistId || null,
                verified: true
              });
            }
          } else {
            detail = await fetchEntryDetail(job.match.href, forceRefresh);
          }
          const summary = formatEpSummary(detail, job.bgmEpisodes, job.bgmTotalEps);
          homeResultCache.set(job.subjectId, {
            match: chosenMatch,
            summary,
            detail,
            primaryTitle: job.primaryTitle
          });
          renderHomeBadge(job.headerEl, chosenMatch, summary, detail, job.primaryTitle);
        });
      }

      lastDebug = {
        mode: 'home',
        catalogCount,
        totalAnime: cards.length,
        matchedCount: debugList.filter((d) => d.matched).length,
        items: debugList
      };
    } catch (err) {
      console.warn('[BGM-Jimaku] 首页检测出错:', err);
    } finally {
      homeScanRunning = false;
      if (homeScanQueued) {
        homeScanQueued = false;
        setTimeout(() => runHome(false), 150);
      }
    }
  }

  function run(forceRefresh = false) {
    return IS_HOME ? runHome(forceRefresh) : runSubject(forceRefresh);
  }

  let langMenuId = null;
  function registerLangMenu() {
    if (typeof GM_registerMenuCommand !== 'function') return;
    if (langMenuId !== null && typeof GM_unregisterMenuCommand === 'function') {
      GM_unregisterMenuCommand(langMenuId);
    }
    langMenuId = GM_registerMenuCommand(`切换标题显示：当前【${getDisplayLang() === 'jp' ? '日语' : '罗马音'}】`, () => {
      const next = getDisplayLang() === 'jp' ? 'romaji' : 'jp';
      setDisplayLang(next);
      registerLangMenu();
      run(false);
    });
  }

  if (typeof GM_registerMenuCommand === 'function') {
    registerLangMenu();
    GM_registerMenuCommand('刷新 Jimaku 目录与当前页字幕信息', () => {
      run(true);
    });
    GM_registerMenuCommand('查看当前页面 Jimaku 匹配调试信息', () => {
      console.log('[BGM-Jimaku DEBUG]', lastDebug);
      if (!lastDebug) {
        alert('尚未完成匹配，请稍后再试');
      } else if (lastDebug.mode === 'home') {
        alert(`首页在看动画: ${lastDebug.totalAnime} 部\n命中字幕: ${lastDebug.matchedCount} 部\n目录总数: ${lastDebug.catalogCount}\n详情请按 F12 查看 Console`);
      } else {
        const jd = lastDebug.jitenDeck;
        const jitenLine = jd
          ? `${jd.title} (id=${jd.deckId}, type=${jd.mediaType}, diff=${jd.diff}, kind=${jd.matchKind}, sub=${jd.isSubDeck}, parent=${jd.parentDeckId || '-'}, seriesPage=${jd.isSeriesPage}, fallback=${jd.isSeriesFallback})`
          : '无';
        alert(
          `分类: ${lastDebug.category || '未知'}\n主标题: ${lastDebug.primaryTitle}\nJimaku 命中: ${lastDebug.matches.map((m) => m.title).join(' | ') || '无'}\nJiten 命中: ${jitenLine}`
        );
      }
    });
  }

  run(false);
})();
