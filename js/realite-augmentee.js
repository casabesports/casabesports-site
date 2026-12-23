/* Casa Besports · module immersif : compo en réalité augmentée, tableau d'affichage, phare 3D, photo supporter.
   Dépend de THREE (r128). Modes : WebXR immersive-ar (Android/Chrome) → caméra + 3D (iOS/Android) → 3D seule (ordinateur).
   La compo est posée à son VRAI emplacement : photos aériennes IGN autour du stade, bâtiments réels (OpenStreetMap),
   terrain réel le plus proche retrouvé automatiquement, soleil à sa vraie position selon l'heure.
   Lieux modifiables dans contenus/stades.js, règlements dans contenus/reglements.js. */
(function () {
  'use strict';
  var NAVY = '#10283a', GOLD = '#f2b33d', IVORY = '#f6f0e1';
  var FORMATIONS = {
    '4-4-2': [[50, 92], [15, 72], [38, 75], [62, 75], [85, 72], [15, 48], [38, 52], [62, 52], [85, 48], [38, 24], [62, 24]],
    '4-3-3': [[50, 92], [15, 72], [38, 75], [62, 75], [85, 72], [30, 52], [50, 56], [70, 52], [18, 26], [50, 20], [82, 26]],
    '3-5-2': [[50, 92], [28, 75], [50, 77], [72, 75], [10, 50], [32, 54], [50, 58], [68, 54], [90, 50], [38, 24], [62, 24]],
    '4-2-3-1': [[50, 92], [15, 72], [38, 75], [62, 75], [85, 72], [38, 58], [62, 58], [18, 38], [50, 40], [82, 38], [50, 18]]
  };
  var POSTES = { '4-4-2': ['G', 'DG', 'DC', 'DC', 'DD', 'MG', 'MC', 'MC', 'MD', 'BU', 'BU'], '4-3-3': ['G', 'DG', 'DC', 'DC', 'DD', 'MC', 'MDC', 'MC', 'AG', 'BU', 'AD'], '3-5-2': ['G', 'DC', 'DC', 'DC', 'PG', 'MC', 'MDC', 'MC', 'PD', 'BU', 'BU'], '4-2-3-1': ['G', 'DG', 'DC', 'DC', 'DD', 'MDC', 'MDC', 'AG', 'MOC', 'AD', 'BU'] };
  var TEAMS = ['ES Pointe-Hague', 'AS Cherbourg', 'FCEH', 'AS Tourlaville', 'CS Carentan', 'US Côte des Isles', 'Mon équipe'];
  var KITS = [['Marine', '#10283a', '#f2b33d'], ['Vert', '#1f5f3a', '#f6f0e1'], ['Bleu', '#1f4fa0', '#ffffff'], ['Rouge', '#b0202e', '#ffffff'], ['Jaune', '#e8c22a', '#10283a']];
  var LS = { get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };

  var st = null; // état de la session en cours

  function el(tag, attrs, html) { var e = document.createElement(tag); if (attrs) for (var k in attrs) { if (k === 'style') e.style.cssText = attrs[k]; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]); else e.setAttribute(k, attrs[k]); } if (html != null) e.innerHTML = html; return e; }
  function btn(label, fn, primary, extra) { return el('button', { type: 'button', class: 'cbar-btn' + (primary ? ' cbar-primary' : ''), onclick: fn, style: extra || '' }, label); }
  // outil de la barre sous le terrain : une icône + un mot, comme une barre d'appli
  // icônes au trait (style écran HUD), à la place des émojis
  var ICO = (function () {
    var P = {
      '📷': '<rect x="3" y="7" width="18" height="13" rx="1"/><path d="M8 7l1.5-3h5L16 7"/><circle cx="12" cy="13.5" r="3.6"/>',
      '✋': '<path d="M7 13V6.5a1.5 1.5 0 013 0V12M10 11V4.5a1.5 1.5 0 013 0V11M13 11V5.5a1.5 1.5 0 013 0V12M16 12V8.5a1.5 1.5 0 013 0V15a6 6 0 01-6 6h-1a6 6 0 01-5-2.7L4.3 14.4a1.5 1.5 0 012.5-1.7L8 14"/>',
      '▶': '<path d="M7 4.5v15l12-7.5z"/>', '⏵': '<path d="M7 4.5v15l12-7.5z"/>',
      '⏺': '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5" fill="currentColor"/>',
      '⏹': '<rect x="6" y="6" width="12" height="12"/>', '■': '<rect x="6" y="6" width="12" height="12"/>',
      '⏸': '<path d="M8.5 5v14M15.5 5v14"/>',
      '🎥': '<rect x="2.5" y="7" width="13" height="10"/><path d="M15.5 10.5l6-3.5v10l-6-3.5"/><path d="M6 4h6"/>',
      '📺': '<rect x="2.5" y="6" width="19" height="13"/><path d="M8 2.5l4 3.5 4-3.5M8 21.5h8"/>',
      '⛶': '<path d="M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6"/>',
      '🔄': '<path d="M20 12a8 8 0 01-14.3 4.9M4 12a8 8 0 0114.3-4.9"/><path d="M18.5 3v4.5H14M5.5 21v-4.5H10"/>',
      '🧊': '<path d="M12 2.5l8.5 4.8v9.4L12 21.5l-8.5-4.8V7.3z"/><path d="M3.5 7.3L12 12l8.5-4.7M12 12v9.5"/>',
      '✏': '<path d="M4 20l1.2-4.6L16.5 4.1a1.6 1.6 0 012.3 0l1.1 1.1a1.6 1.6 0 010 2.3L8.6 18.8z"/><path d="M14 6.5l3.5 3.5"/>',
      '⚽': '<circle cx="12" cy="12" r="8.5"/><path d="M12 8.2l3.2 2.3-1.2 3.8h-4l-1.2-3.8z"/><path d="M12 8.2V3.6M15.2 10.5l4.2-1.4M14 14.3l2.6 3.6M10 14.3l-2.6 3.6M8.8 10.5L4.6 9.1"/>',
      '📚': '<path d="M4 4h6v16H4zM10 4h5v16h-5z"/><path d="M15.5 5.2l4.3-1.1 3.2 15.6-4.3 1.1z"/><path d="M4 8h6M10 8h5M4 16h6M10 16h5"/>',
      '❓': '<circle cx="12" cy="12" r="9"/><path d="M9.3 9.4a2.8 2.8 0 015.4 1c0 1.9-2.7 2.3-2.7 4.1"/><path d="M12 17.6v.4"/>',
      '✕': '<path d="M5 5l14 14M19 5L5 19"/>',
      '▦': '<rect x="2.5" y="3.5" width="19" height="13"/><path d="M12 16.5v4M8 20.5h8"/><circle cx="7" cy="8" r="1.4"/><path d="M9 12.5c2.5-3 5-3.5 8-4"/><path d="M15 7.5l2 1-1 2"/>'
    };
    var o = {}; Object.keys(P).forEach(function (k) { o[k] = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" stroke-linejoin="miter">' + P[k] + '</svg>'; });
    return o;
  })();
  function tl(icon, label) { return '<i aria-hidden="true">' + (ICO[icon] || icon) + '</i><span>' + label + '</span>'; }
  function tool(icon, label, fn, title) { var b = el('button', { type: 'button', class: 'cbar-tool', onclick: fn }, tl(icon, label)); if (title) b.title = title; return b; }
  // menu déroulant avec son intitulé au-dessus : plus lisible qu'une liste de menus sans titre
  function field(label, s) { var w = el('label', { class: 'cbar-field' }); w.appendChild(el('span', null, esc(label))); w.appendChild(s); return w; }
  function toast(msg) { if (!st) return; var t = el('div', { class: 'cbar-toast', role: 'status' }, msg); st.root.appendChild(t); setTimeout(function () { t.remove(); }, 2400); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // nombre pseudo-aléatoire reproductible (le même stade donne le même public)
  function rng(seed) { var s = seed >>> 0 || 1; return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }

  // Ma compo AR, style « verre dépoli » : panneaux clairs translucides, noir / blanc / gris, typographie fine, coins arrondis, onglets en pilule
  function verreCss(SP) {
    var V = '#cbar.cbar-lineup.cbar-verre', G = 'background:rgba(255,255,255,.58);-webkit-backdrop-filter:blur(18px) saturate(1.2);backdrop-filter:blur(18px) saturate(1.2);border:1px solid rgba(255,255,255,.85);box-shadow:0 8px 28px rgba(30,34,40,.10),inset 0 1px 0 rgba(255,255,255,.9)';
    var F = 'font-family:Mulish,system-ui,sans-serif';
    return V + '{background:radial-gradient(120% 80% at 20% 0%,#ffffff 0%,#eceef0 45%,#d9dcdf 100%);color:#16181b;' + F + '}' +
      V + ' .cbar-top{' + G + ';margin:.5rem .6rem 0;border-radius:22px!important;border-bottom:1px solid rgba(255,255,255,.85)}' +
      V + ' .cbar-title{color:#111;font:300 22px/1.05 ' + SP + ';letter-spacing:.02em;text-transform:none;text-shadow:none}' +
      V + ' .cbar-sub{color:#6b7076}' + V + ' .cbar-sub b{color:#111;font-weight:600}' + V + ' .cbar-sub span{color:#8a8f95!important}' +
      V + ' .cbar-close{background:#111;color:#fff;border:0;border-radius:50%!important;width:40px;height:40px;box-shadow:0 4px 12px rgba(0,0,0,.18)}' +
      V + ' .cbar-stage{background:transparent;margin:.5rem .6rem 0;border-radius:24px!important;overflow:hidden;box-shadow:0 10px 30px rgba(30,34,40,.14)}' +
      V + ' .cbar-dock{' + G + ';margin:.5rem .6rem 0;padding:.4rem;gap:.35rem;border-radius:22px!important}' +
      V + ' .cbar-tool{background:rgba(255,255,255,.55);border:1px solid rgba(255,255,255,.9);border-radius:16px!important;color:#2a2d31;font:500 9.5px/1.1 ' + SP + ';letter-spacing:.08em;text-transform:uppercase;box-shadow:0 2px 8px rgba(30,34,40,.06)}' +
      V + ' .cbar-tool::before{display:none}' + V + ' .cbar-tool i{color:#111;filter:none}' +
      V + ' .cbar-tool:hover,' + V + ' .cbar-tool:focus-within{background:#fff;border-color:#fff}' +
      V + ' .cbar-tool[aria-pressed=true]{background:#111;border-color:#111;color:#fff;box-shadow:0 6px 16px rgba(0,0,0,.22)}' + V + ' .cbar-tool[aria-pressed=true] i{color:#fff}' +
      V + ' .cbar-panel{' + G + ';background-image:none;margin:.5rem .6rem .6rem;border-radius:24px!important;color:#16181b;padding:0 1rem 1rem}' +
      V + ' .cbar-tabs{background:rgba(236,238,240,.92);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);border:0;margin:.7rem 0 .9rem;padding:.3rem;border-radius:999px!important;gap:.2rem;box-shadow:inset 0 1px 3px rgba(0,0,0,.06)}' +
      V + ' .cbar-tab{color:#5d6268;font:400 12.5px ' + SP + ';letter-spacing:.03em;text-transform:none;border:0!important;border-radius:999px!important;min-height:38px;padding:0 .6rem;text-shadow:none}' +
      V + ' .cbar-tab b{border:0;background:rgba(0,0,0,.07);color:#5d6268;border-radius:50%!important;font-weight:500}' +
      V + ' .cbar-tab[aria-selected=true]{background:#111;color:#fff;text-shadow:none;box-shadow:0 4px 12px rgba(0,0,0,.2)}' + V + ' .cbar-tab[aria-selected=true] b{background:#fff;color:#111;border:0;box-shadow:none}' +
      V + ' .cbar-lbl{color:#111;font:500 11px ' + SP + ';letter-spacing:.14em}' + V + ' .cbar-lbl::before{content:none}' + V + ' .cbar-lbl::after{background:linear-gradient(90deg,rgba(0,0,0,.14),rgba(0,0,0,0))}' +
      V + ' .cbar-field>span{color:#7a7f85;font:500 10px ' + SP + ';letter-spacing:.14em}' + V + ' .cbar-note{color:#4d5258}' + V + ' .cbar-note b,' + V + ' .cbar-note b[style]{color:#111!important}' +
      V + ' select,' + V + ' input{background-color:rgba(255,255,255,.85);color:#16181b;border:1px solid rgba(0,0,0,.08);border-radius:14px!important;box-shadow:0 1px 3px rgba(0,0,0,.04)}' +
      V + ' select{background-image:linear-gradient(45deg,transparent 50%,#111 50%),linear-gradient(135deg,#111 50%,transparent 50%)}' + V + ' select option{background:#fff;color:#111}' + V + ' input::placeholder{color:#9a9fa5}' +
      V + ' select:focus-visible,' + V + ' input:focus-visible{outline:2px solid #111;box-shadow:none}' +
      V + ' .cbar-btn{background:rgba(255,255,255,.8);color:#16181b;border:1px solid rgba(0,0,0,.08);border-radius:999px!important;font:500 12px ' + SP + ';letter-spacing:.06em;box-shadow:0 2px 6px rgba(0,0,0,.05)}' +
      V + ' .cbar-btn:hover,' + V + ' .cbar-btn:focus-visible{background:#fff;border-color:rgba(0,0,0,.18)}' +
      V + ' .cbar-primary,' + V + ' .cbar-primary:hover,' + V + ' .cbar-btn[aria-pressed=true]{background:#111;color:#fff;border-color:#111;box-shadow:0 6px 16px rgba(0,0,0,.2)}' +
      V + ' .cbar-grid .cbar-btn{border-radius:50%!important}' +
      V + ' .cbar-brief{background:linear-gradient(135deg,#4a4d52,#2b2d31);color:#fff;border:0;border-radius:20px!important;box-shadow:0 10px 24px rgba(0,0,0,.18);padding:.9rem 1rem}' +
      V + ' .cbar-brief i{color:rgba(255,255,255,.7);font-weight:400;letter-spacing:.16em}' + V + ' .cbar-brief b{font-weight:500;color:#fff}' + V + ' .cbar-brief span{color:rgba(255,255,255,.75)}' +
      V + ' .cbar-grid{border-top:1px solid rgba(0,0,0,.08)}' + V + ' .cbar-grid label{border-bottom:1px solid rgba(0,0,0,.06);color:#16181b}' +
      V + ' .cbar-num{border:0;background:#111;color:#fff;box-shadow:none;border-radius:50%!important;font-weight:500}' + V + ' .cbar-pos{color:#7a7f85}' +
      V + ' .cbar-steps{border-top:1px solid rgba(0,0,0,.08)}' + V + ' .cbar-step{border-bottom:1px solid rgba(0,0,0,.06)}' + V + ' .cbar-link,' + V + ' .cbar-sheet a{color:#111}' +
      V + ' .cbar-hint{' + G + ';color:#16181b;border-radius:999px!important;letter-spacing:0}' +
      V + ' .cbar-toast{background:#111;color:#fff;border:0;border-radius:999px!important;box-shadow:0 8px 20px rgba(0,0,0,.25)}' +
      V + ' .cbar-sheet,' + V + ' .cbar-shot{background:rgba(236,238,240,.9);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);color:#16181b}' +
      V + ' .cbar-sheet .cbar-btn,' + V + ' .cbar-shot .cbar-btn{background:#fff;color:#111;border-color:rgba(0,0,0,.1)}' + V + ' .cbar-sheet .cbar-primary,' + V + ' .cbar-shot .cbar-primary{background:#111;color:#fff}' +
      V + ' .cbar-keys div{background:rgba(255,255,255,.7);border:1px solid rgba(255,255,255,.9);border-top:1px solid rgba(255,255,255,.9);border-radius:16px!important;color:#16181b}' + V + ' .cbar-keys b{color:#111}' +
      V + ' details.cbar-more>summary{color:#111}' + V + ' .cbar-framed{background:transparent}' +
      V + ' .cbar-drawbar{' + G + ';border-radius:999px!important}' + V + ' .cbar-swatch{border-radius:50%!important}' + V + ' .cbar-swatch[aria-pressed=true]{box-shadow:0 0 0 2px #111}' +
      '#cbar.cbar-full.cbar-verre .cbar-stage{margin:0;border-radius:0!important;box-shadow:none}' +
      '#cbar.cbar-full.cbar-lineup.cbar-verre .cbar-dock{' + G + ';border-radius:999px!important;margin:0 auto;padding:.4rem .6rem}' +
      '@media (max-width:700px){' + V + ' .cbar-dock{border-radius:20px!important}' + V + ' .cbar-tool{border-radius:14px!important}' + '#cbar.cbar-full.cbar-lineup.cbar-verre .cbar-dock{border-radius:22px!important}}' +
      '@media (max-width:560px){' + V + ' .cbar-tabs{border-radius:18px!important}' + V + ' .cbar-tab{font-size:11.5px;letter-spacing:0}}';
  }
  // variante « blanc technique » (posée sur le verre) : blanc mat, angles droits, cases séparées par des traits fins, léger relief, accents noirs
  function blancCss(SP) {
    var B = '#cbar.cbar-lineup.cbar-verre.cbar-blanc', LN = '1px solid #cfd4da', P = 'background:#f8f9fa;-webkit-backdrop-filter:none;backdrop-filter:none;border:' + LN + ';box-shadow:0 1px 0 #fff inset,0 10px 24px rgba(40,52,66,.10)';
    return B + '{background:linear-gradient(180deg,#eef1f4,#dfe4ea)}' + B + ' *{border-radius:0!important}' +
      B + ' .cbar-grid .cbar-btn,' + B + ' .cbar-num,' + B + ' .cbar-close,' + B + ' .cbar-tab b,' + B + ' .cbar-swatch{border-radius:0!important}' +
      B + ' .cbar-top{' + P + ';margin:.5rem .6rem 0}' + B + ' .cbar-title{font-weight:300;letter-spacing:.04em}' +
      B + ' .cbar-close{background:#f8f9fa;color:#111;border:' + LN + ';box-shadow:0 1px 0 #fff inset,0 2px 6px rgba(40,52,66,.12)}' +
      B + ' .cbar-stage{border:' + LN + ';box-shadow:0 10px 24px rgba(40,52,66,.12)}' +
      B + ' .cbar-dock{' + P + ';padding:0;gap:0;display:grid!important;grid-template-columns:repeat(auto-fit,minmax(100px,1fr))}' +
      B + ' .cbar-tool{background:transparent;border:0;border-right:' + LN + ';border-bottom:' + LN + ';box-shadow:none;color:#2a2f35;font-weight:400;min-height:70px;margin:0 -1px -1px 0}' +
      B + ' .cbar-tool i{color:#30363d}' + B + ' .cbar-tool:hover,' + B + ' .cbar-tool:focus-within{background:#fff}' +
      B + ' .cbar-tool[aria-pressed=true]{background:#14171a;color:#fff;box-shadow:none}' +
      B + ' .cbar-panel{' + P + ';margin:.5rem .6rem .6rem;background-image:linear-gradient(#e7eaee 1px,transparent 1px),linear-gradient(90deg,#e7eaee 1px,transparent 1px);background-size:28px 28px}' +
      B + ' .cbar-tabs{background:#f8f9fa;border:' + LN + ';padding:0;gap:0;box-shadow:none}' +
      B + ' .cbar-tab{border-right:' + LN + '!important;min-height:44px;color:#5d646c}' + B + ' .cbar-tab:last-child{border-right:0!important}' +
      B + ' .cbar-tab b{background:transparent;border:1px solid currentColor}' +
      B + ' .cbar-tab[aria-selected=true]{background:#14171a;color:#fff;box-shadow:none}' + B + ' .cbar-tab[aria-selected=true] b{background:#fff;color:#14171a;border-color:#fff}' +
      B + ' .cbar-brief{background:#14171a;box-shadow:0 10px 24px rgba(20,23,26,.22)}' +
      B + ' select,' + B + ' input{background-color:#fff;border:' + LN + ';box-shadow:0 1px 2px rgba(40,52,66,.08) inset}' +
      B + ' .cbar-btn{background:#f8f9fa;border:' + LN + ';box-shadow:0 1px 0 #fff inset,0 2px 4px rgba(40,52,66,.08)}' +
      B + ' .cbar-primary,' + B + ' .cbar-primary:hover,' + B + ' .cbar-btn[aria-pressed=true]{background:#14171a;color:#fff;border-color:#14171a}' +
      B + ' .cbar-num{background:#fff;color:#14171a;border:1px solid #14171a}' +
      B + ' .cbar-hint,' + B + ' .cbar-drawbar{' + P + '}' + B + ' .cbar-keys div{background:#fff;border:' + LN + ';border-top:2px solid #14171a}' +
      B + ' .cbar-sheet,' + B + ' .cbar-shot{background:rgba(238,241,244,.97)}' +
      '#cbar.cbar-full.cbar-lineup.cbar-verre.cbar-blanc .cbar-tool[aria-pressed=true] i,' + B + ' .cbar-tool[aria-pressed=true] i{color:#fff}' + '#cbar.cbar-full.cbar-lineup.cbar-verre.cbar-blanc .cbar-dock{' + P + ';border-radius:0!important;padding:0;max-width:980px;grid-template-columns:repeat(auto-fill,minmax(92px,1fr))}' +
      '@media (max-width:700px){' + B + ' .cbar-dock,#cbar.cbar-full.cbar-lineup.cbar-verre.cbar-blanc .cbar-dock{grid-template-columns:repeat(5,1fr);border-radius:0!important}' + B + ' .cbar-tool{min-height:58px}}' +
      '@media (max-width:560px){' + B + ' .cbar-tabs{display:grid!important;grid-template-columns:repeat(3,1fr)}' + B + ' .cbar-tab{border-bottom:' + LN + '!important}}';
  }
  // version claire aux couleurs BE+ (posée sur le blanc technique) : brume, bleu nuit (rade), or (soleil), titres League Spartan en capitales
  function beCss(SP) {
    var R = '#cbar.cbar-lineup.cbar-verre.cbar-blanc.cbar-be', N = '#10283a', O = '#f2b33d', LN = '1px solid #c5d3d6', P = 'background:#f7faf9;border:' + LN + ';box-shadow:0 1px 0 #fff inset,0 10px 24px rgba(16,40,58,.10)';
    return R + '{background:linear-gradient(180deg,#eef3f2,#dde7e6);color:' + N + '}' +
      R + ' .cbar-top{' + P + ';border-bottom:2px solid ' + O + '}' + R + ' .cbar-title{color:' + N + ';font:700 20px/1.05 ' + SP + ';letter-spacing:.06em;text-transform:uppercase}' +
      R + ' .cbar-sub{color:#5b7183}' + R + ' .cbar-sub b{color:' + N + '}' +
      R + ' .cbar-close{background:' + N + ';color:#fff;border:0;box-shadow:0 2px 6px rgba(16,40,58,.25)}' +
      R + ' .cbar-stage{border:' + LN + '}' +
      R + ' .cbar-dock{' + P + '}' + R + ' .cbar-tool{border-color:#c5d3d6;color:' + N + ';font-weight:600}' + R + ' .cbar-tool i{color:' + N + '}' +
      R + ' .cbar-tool:hover,' + R + ' .cbar-tool:focus-within{background:#fff}' +
      R + ' .cbar-tool[aria-pressed=true]{background:' + N + ';color:#fff;box-shadow:inset 0 -3px 0 ' + O + '}' + R + ' .cbar-tool[aria-pressed=true] i{color:' + O + '}' +
      R + ' .cbar-panel{' + P + ';background-image:linear-gradient(#e6eeed 1px,transparent 1px),linear-gradient(90deg,#e6eeed 1px,transparent 1px);background-size:28px 28px;color:' + N + '}' +
      R + ' .cbar-tabs{background:#f7faf9;border:' + LN + '}' + R + ' .cbar-tab{border-color:#c5d3d6!important;color:#5b7183;font-weight:600}' +
      R + ' .cbar-tab[aria-selected=true]{background:' + N + ';color:#fff;box-shadow:inset 0 -3px 0 ' + O + '}' + R + ' .cbar-tab[aria-selected=true] b{background:' + O + ';border-color:' + O + ';color:' + N + '}' +
      R + ' .cbar-brief{background:' + N + ';border-left:4px solid ' + O + ';box-shadow:0 10px 24px rgba(16,40,58,.22)}' + R + ' .cbar-brief i{color:' + O + ';font-weight:600}' + R + ' .cbar-brief span{color:#c6d3dd}' +
      R + ' .cbar-lbl{color:' + N + ';font-weight:700}' + R + ' .cbar-lbl::before{content:"";width:10px;height:2px;background:' + O + '}' + R + ' .cbar-lbl::after{background:linear-gradient(90deg,rgba(16,40,58,.25),rgba(16,40,58,0))}' +
      R + ' .cbar-field>span{color:#5b7183;font-weight:600}' + R + ' .cbar-note{color:#3f5a6e}' + R + ' .cbar-note b,' + R + ' .cbar-note b[style]{color:' + N + '!important}' +
      R + ' select,' + R + ' input{border-color:#c5d3d6;color:' + N + '}' + R + ' select{background-image:linear-gradient(45deg,transparent 50%,' + N + ' 50%),linear-gradient(135deg,' + N + ' 50%,transparent 50%)}' +
      R + ' select:focus-visible,' + R + ' input:focus-visible{outline:2px solid ' + O + '}' +
      R + ' .cbar-btn{border-color:#c5d3d6;color:' + N + '}' + R + ' .cbar-primary,' + R + ' .cbar-primary:hover,' + R + ' .cbar-btn[aria-pressed=true]{background:' + N + ';color:#fff;border-color:' + N + ';box-shadow:inset 0 -2px 0 ' + O + '}' +
      R + ' .cbar-num{background:' + N + ';color:#fff;border-color:' + N + '}' + R + ' .cbar-pos{color:#5b7183}' +
      R + ' .cbar-keys div{border-top:2px solid ' + O + '}' + R + ' .cbar-keys b,' + R + ' .cbar-link,' + R + ' .cbar-sheet a,' + R + ' details.cbar-more>summary{color:' + N + '}' +
      R + ' .cbar-toast{background:' + N + ';color:#fff;border-bottom:2px solid ' + O + '}' +
      '#cbar.cbar-full.cbar-lineup.cbar-verre.cbar-blanc.cbar-be .cbar-dock{' + P + ';border-top:2px solid ' + O + '}' + '#cbar.cbar-full.cbar-lineup.cbar-verre.cbar-blanc.cbar-be .cbar-tool[aria-pressed=true] i{color:' + O + '}';
  }
  function injectCss() {
    if (document.getElementById('cbar-css')) return;
    // Thème BE+ : bleu nuit #10283a, or #f2b33d, titres League Spartan (comme le menu Plus, l'admin et À propos)
    var SP = '"League Spartan","Arial Black",sans-serif';
    var css = '#cbar{position:fixed;inset:0;z-index:9999;background:#0c2131;color:#f6f0e1;font-family:Mulish,system-ui,sans-serif;display:flex;flex-direction:column;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}' +
      'body:has(#cbar) .rt-fab{display:none!important}' +
      '#cbar .cbar-top{display:flex;align-items:center;gap:.6rem;padding:.55rem .8rem;background:#10283a;border-bottom:2px solid #f2b33d;position:relative;z-index:3}' +
      '#cbar .cbar-head{flex:1;min-width:0;display:flex;flex-direction:column;gap:.15rem}' +
      '#cbar .cbar-title{font-family:' + SP + ';font-weight:700;font-size:19px;letter-spacing:-.01em;text-transform:uppercase;line-height:1.05;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '#cbar .cbar-sub{font-size:12px;line-height:1.35;color:#9fb3c8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;background:none;border:0;padding:0;text-align:left;font-family:inherit}' +
      '#cbar .cbar-sub:empty{display:none}#cbar .cbar-sub.open{white-space:normal}#cbar .cbar-sub b{color:#f2b33d;font-weight:700}#cbar .cbar-sub br{display:none}' +
      '#cbar .cbar-stage{position:relative;flex:1;min-height:0;overflow:hidden;touch-action:none;background:linear-gradient(#7fa7cf,#d7e4ee)}' +
      '#cbar video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}' +
      '#cbar canvas.cbar-gl{position:absolute;inset:0}#cbar .cbar-stage:not(.cbar-framed) canvas.cbar-gl{width:100%!important;height:100%!important}' +
      '#cbar .cbar-framed canvas.cbar-gl{right:auto;bottom:auto;outline:2px solid #f2b33d;outline-offset:0}' +
      // barre d'outils sous le terrain : tout est regroupé ici, le terrain reste dégagé
      '#cbar .cbar-dock{position:relative;z-index:4;display:flex;gap:.15rem;padding:.4rem .4rem;background:#10283a;border-top:1px solid rgba(242,179,61,.35);overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}' +
      '#cbar .cbar-dock::-webkit-scrollbar{display:none}' +
      '#cbar .cbar-tool{position:relative;flex:1 1 0;min-width:44px;min-height:56px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.2rem;padding:.3rem .2rem;border-radius:0;border:1px solid transparent;background:none;color:#f6f0e1;cursor:pointer;font:600 11px/1.05 ' + SP + ';text-align:center}' +
      '#cbar .cbar-tool i{font-style:normal;font-size:19px;line-height:1}' +
      '#cbar .cbar-tool:hover,#cbar .cbar-tool:focus-within{background:rgba(255,255,255,.07)}' +
      '#cbar .cbar-tool[aria-pressed=true]{background:#f2b33d;color:#10283a}' +
      '#cbar .cbar-tool select{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;min-height:0;border:0;padding:0}' +
      '#cbar .cbar-panel{position:relative;z-index:3;background:#0c2131;padding:0 .9rem .9rem;max-height:42vh;overflow-y:auto;overscroll-behavior:contain}' +
      '#cbar .cbar-tabs{position:sticky;top:0;z-index:2;display:flex;gap:.2rem;margin:0 -.9rem .8rem;padding:0 .6rem;background:#0c2131;border-bottom:1px solid rgba(255,255,255,.1)}' +
      '#cbar .cbar-tab{flex:1;min-height:46px;background:none;border:0;border-bottom:3px solid transparent;color:#9fb3c8;font:700 14px ' + SP + ';text-transform:uppercase;letter-spacing:.04em;cursor:pointer;padding:.2rem .3rem 0}' +
      '#cbar .cbar-tab[aria-selected=true]{color:#f6f0e1;border-bottom-color:#f2b33d}' +
      '#cbar .cbar-row{display:flex;gap:.45rem;flex-wrap:wrap;align-items:center;margin-bottom:.6rem}' +
      '#cbar .cbar-fields{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,150px),1fr));gap:.55rem .6rem;margin-bottom:.9rem}' +
      '#cbar .cbar-field{display:flex;flex-direction:column;gap:.25rem;min-width:0}' +
      '#cbar .cbar-field>span{font:600 10.5px ' + SP + ';letter-spacing:.16em;text-transform:uppercase;color:#9fb3c8}' +
      '#cbar .cbar-field select{width:100%}' +
      '#cbar .cbar-btn{min-height:44px;padding:0 1rem;border-radius:0;border:1.5px solid rgba(255,255,255,.25);background:rgba(255,255,255,.04);color:#f6f0e1;font:600 14.5px/1 ' + SP + ';cursor:pointer}' +
      '#cbar .cbar-btn:hover,#cbar .cbar-btn:focus-visible{border-color:#f2b33d}' +
      '#cbar .cbar-btn[aria-pressed=true],#cbar .cbar-primary{background:#f2b33d;border-color:#f2b33d;color:#10283a}' +
      '#cbar .cbar-close{flex:none;width:44px;height:44px;display:flex;align-items:center;justify-content:center;border-radius:50%;border:1px solid rgba(255,255,255,.18);background:none;color:#f6f0e1;font-size:22px;cursor:pointer}' +
      '#cbar .cbar-close:hover,#cbar .cbar-close:focus-visible{background:#f2b33d;color:#10283a;border-color:#f2b33d}' +
      '#cbar select,#cbar input{min-height:44px;border-radius:0;border:1px solid rgba(255,255,255,.2);background:#10283a;color:#f6f0e1;padding:0 .7rem;font:600 14.5px Mulish,sans-serif;max-width:100%;box-sizing:border-box}' +
      '#cbar select{-webkit-appearance:none;appearance:none;padding-right:2rem;background-image:linear-gradient(45deg,transparent 50%,#f2b33d 50%),linear-gradient(135deg,#f2b33d 50%,transparent 50%);background-position:calc(100% - 17px) 50%,calc(100% - 12px) 50%;background-size:5px 5px;background-repeat:no-repeat;text-overflow:ellipsis}' +
      '#cbar select:focus-visible,#cbar input:focus-visible{outline:2px solid #f2b33d;outline-offset:1px}' +
      '#cbar select option{color:#10283a;background:#fff}' +
      '#cbar .cbar-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,160px),1fr));gap:.4rem .6rem;margin-bottom:.9rem}' +
      '#cbar .cbar-grid label{display:flex;gap:.4rem;align-items:center;font:600 12px ' + SP + ';color:#9fb3c8}' +
      '#cbar .cbar-grid input{flex:1;min-width:0;min-height:40px}' +
      '#cbar .cbar-grid .cbar-btn{min-height:40px;width:40px;padding:0;flex:none}' +
      '#cbar .cbar-lbl{display:flex;align-items:center;gap:.7rem;font:600 11px ' + SP + ';letter-spacing:.22em;text-transform:uppercase;color:#f2b33d;width:100%;margin:.1rem 0 .55rem}' +
      '#cbar .cbar-lbl::after{content:"";flex:1;height:1px;background:rgba(242,179,61,.35)}' +
      '#cbar .cbar-note{font-size:12.5px;line-height:1.45;color:#9fb3c8;margin:-.3rem 0 .9rem}' +
      '#cbar .cbar-jfq{border:1px solid rgba(242,179,61,.55);border-top:3px solid #f2b33d;background:rgba(242,179,61,.08);padding:.8rem .9rem;margin:0 0 .9rem}' +
      '#cbar .cbar-jfq>b{display:block;font:800 16px/1.25 "League Spartan","Arial Black",sans-serif;color:#f2b33d;margin-bottom:.45rem}' +
      '#cbar .cbar-jfq ul{margin:0 0 .6rem;padding-left:1.1rem}#cbar .cbar-jfq li{font-size:13px;line-height:1.45;margin:.2rem 0}' +
      '#cbar .cbar-exs{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:6px;margin-bottom:1rem}' +
      '#cbar .cbar-ex{text-align:left;padding:.55rem .7rem !important;height:auto !important;white-space:normal !important}#cbar .cbar-ex b{display:block;font-size:13px}#cbar .cbar-ex span{display:block;font-size:11.5px;opacity:.75;font-weight:500;text-transform:none;letter-spacing:0;margin-top:.15rem}' +
      '#cbar .cbar-hint{position:absolute;left:50%;top:10px;transform:translateX(-50%);background:rgba(16,40,58,.82);border:1px solid rgba(242,179,61,.3);padding:.4rem .8rem;border-radius:0;font-size:12.5px;z-index:2;white-space:nowrap;max-width:92%;overflow:hidden;text-overflow:ellipsis;pointer-events:none;transition:opacity .5s}' +
      '#cbar .cbar-hint.off{opacity:0}' +
      '#cbar .cbar-toast{position:absolute;left:50%;bottom:22%;transform:translateX(-50%);background:#f2b33d;color:#10283a;font:700 14px ' + SP + ';padding:.65rem 1.1rem;border-radius:0;z-index:7;max-width:90%;text-align:center}' +
      '#cbar .cbar-attr{position:absolute;right:6px;bottom:4px;font-size:9.5px;color:rgba(255,255,255,.85);text-shadow:0 1px 2px #000;z-index:2;pointer-events:none;max-width:96%;text-align:right;line-height:1.3;opacity:.8}' +
      '#cbar.cbar-hubmode{background:#0b1d2b url(assets/ar/fond-char-a-voile.jpg) center 52%/cover no-repeat}#cbar.cbar-hubmode .cbar-top{background:rgba(8,22,35,.6)}#cbar.cbar-hubmode .cbar-close{border-radius:0}#cbar .cbar-card:hover{border-color:rgba(242,179,61,.6)}@media (max-aspect-ratio:3/4){#cbar.cbar-hubmode{background-position:center}}#cbar .cbar-hub{flex:1;overflow-y:auto;padding:1rem;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr));gap:.8rem;align-content:start;grid-auto-rows:max-content}' +
      '#cbar .cbar-card{text-align:left;border:1px solid rgba(255,255,255,.12);border-left:3px solid #f2b33d;background:rgba(9,25,40,.78);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);border-radius:0;padding:1.1rem;cursor:pointer;color:#f6f0e1;min-height:150px;display:flex;flex-direction:column;gap:.4rem}' +
      '#cbar .cbar-card b{font-family:' + SP + ';font-weight:700;font-size:23px;line-height:1.05;text-transform:uppercase;letter-spacing:-.01em}' +
      '#cbar .cbar-card span{font-size:13.5px;color:#c9d6e3;line-height:1.45}' +
      '#cbar .cbar-card i{font-style:normal;font:600 11px ' + SP + ';letter-spacing:.2em;text-transform:uppercase;color:#f2b33d}' +
      '#cbar .cbar-shot{position:absolute;inset:0;background:rgba(12,33,49,.94);z-index:8;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.8rem;padding:1rem}' +
      '#cbar .cbar-shot img{max-width:100%;max-height:70vh;border-radius:0;box-shadow:0 20px 60px rgba(0,0,0,.6)}' +
      '#cbar .cbar-sheet{position:absolute;inset:0;z-index:8;background:rgba(12,33,49,.97);overflow-y:auto;padding:calc(env(safe-area-inset-top,0px) + 1rem) 1rem 2rem}' +
      '#cbar .cbar-sheet>div{max-width:720px;margin:0 auto}' +
      '#cbar .cbar-sheet h3{font-family:' + SP + ';font-weight:700;font-size:28px;text-transform:uppercase;letter-spacing:-.01em;margin:.2rem 0 .6rem;line-height:1.02}' +
      '#cbar .cbar-sheet h4{font:600 12px ' + SP + ';letter-spacing:.2em;text-transform:uppercase;color:#f2b33d;margin:1.1rem 0 .4rem}' +
      '#cbar .cbar-sheet ul{margin:0;padding-left:1.1rem;line-height:1.55;font-size:14.5px;color:#dfe7ee}' +
      '#cbar .cbar-sheet li{margin-bottom:.3rem}' +
      '#cbar .cbar-keys{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:.4rem}' +
      // Règlement : encadrés en carrés BE+ (angles droits, liseré or), comme le sélecteur et le bouton Fermer
      '#cbar .cbar-keys div{background:#10283a;border:1px solid rgba(242,179,61,.28);border-top:2px solid #f2b33d;border-radius:0;padding:.55rem .65rem;font-size:13.5px;line-height:1.35}' +
      '#cbar .cbar-sheet select,#cbar .cbar-sheet .cbar-btn{border-radius:0}' +
      '#cbar .cbar-keys b{display:block;font:600 11px ' + SP + ';letter-spacing:.14em;text-transform:uppercase;color:#f2b33d;margin-bottom:.15rem}' +
      '#cbar .cbar-sheet a{color:#f2b33d}' +
      // plein écran / mode TV : le terrain prend tout l'écran, la barre d'outils flotte en bas
      '#cbar.cbar-full .cbar-top,#cbar.cbar-full .cbar-panel{display:none}' +
      '#cbar.cbar-full .cbar-stage{padding:env(safe-area-inset-top,0px) 0 0}' +
      '#cbar.cbar-full .cbar-dock{position:absolute;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom,0px));margin:0 auto;max-width:760px;border:1px solid rgba(242,179,61,.35);border-radius:0;background:rgba(16,40,58,.88);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}' +
      '#cbar.cbar-full .cbar-attr{bottom:auto;top:calc(env(safe-area-inset-top,0px) + 4px)}' +
      '#cbar.cbar-full .cbar-hint{font-size:clamp(13px,2vw,22px);line-height:1.3;top:auto;bottom:calc(var(--cbar-dockh,84px) + 18px + env(safe-area-inset-bottom,0px));white-space:normal;text-align:center;max-width:min(88%,640px);max-height:5.4em;overflow:hidden}' +
      '@media (max-width:600px){#cbar.cbar-full .cbar-dock{justify-content:flex-start}#cbar.cbar-full .cbar-tool{flex:0 0 auto;min-width:66px;padding:.3rem .45rem;white-space:nowrap}}' +
      '#cbar details.cbar-more{margin-bottom:.5rem}#cbar details.cbar-more>summary{cursor:pointer;font:600 11px ' + SP + ';letter-spacing:.2em;text-transform:uppercase;color:#f2b33d;padding:.3rem 0;list-style:none}#cbar details.cbar-more>summary::before{content:"▸ "}#cbar details.cbar-more[open]>summary::before{content:"▾ "}' +
      // Ma compo AR : écran futuriste façon HUD (bleu nuit profond, traits fins cyan lumineux, coins en équerre, petites capitales espacées)
      '#cbar.cbar-lineup *{border-radius:0!important}' +
      '#cbar.cbar-lineup{background:#020a14;color:#d8efff}' +
      '#cbar.cbar-lineup .cbar-top{background:linear-gradient(180deg,#041427,#020a14);border-bottom:1px solid rgba(63,208,255,.55);box-shadow:0 1px 14px rgba(63,208,255,.25)}' +
      '#cbar.cbar-lineup .cbar-top h2,#cbar.cbar-lineup .cbar-title{color:#eaf8ff;letter-spacing:.14em;text-shadow:0 0 10px rgba(63,208,255,.55)}' +
      '#cbar.cbar-lineup .cbar-sub{color:#7fb6d6}#cbar.cbar-lineup .cbar-sub b{color:#eaf8ff}' +
      '#cbar.cbar-lineup .cbar-close{border:1px solid rgba(63,208,255,.55);color:#bfeaff;background:rgba(63,208,255,.06)}' +
      '#cbar.cbar-lineup .cbar-stage{background:#020a14}' +
      '#cbar.cbar-lineup .cbar-dock{gap:.35rem;padding:.5rem;background:#020a14;border-top:1px solid rgba(63,208,255,.35);box-shadow:0 -1px 14px rgba(63,208,255,.12)}' +
      '#cbar.cbar-lineup .cbar-tool{background:rgba(8,30,52,.55);border:1px solid rgba(63,208,255,.22);color:#cdeeff;text-transform:uppercase;letter-spacing:.1em;font-size:9.5px}' +
      '#cbar.cbar-lineup .cbar-tool::before{content:"";position:absolute;inset:-1px;pointer-events:none;background:linear-gradient(#3fd0ff,#3fd0ff) top left/8px 1.5px,linear-gradient(#3fd0ff,#3fd0ff) top left/1.5px 8px,linear-gradient(#3fd0ff,#3fd0ff) top right/8px 1.5px,linear-gradient(#3fd0ff,#3fd0ff) top right/1.5px 8px,linear-gradient(#3fd0ff,#3fd0ff) bottom left/8px 1.5px,linear-gradient(#3fd0ff,#3fd0ff) bottom left/1.5px 8px,linear-gradient(#3fd0ff,#3fd0ff) bottom right/8px 1.5px,linear-gradient(#3fd0ff,#3fd0ff) bottom right/1.5px 8px;background-repeat:no-repeat;opacity:.75}' +
      '#cbar.cbar-lineup .cbar-tool i{color:#8fe1ff;filter:drop-shadow(0 0 4px rgba(63,208,255,.85))}#cbar .cbar-tool i svg{display:block}' +
      '#cbar.cbar-lineup .cbar-tool:hover,#cbar.cbar-lineup .cbar-tool:focus-within{background:rgba(63,208,255,.1);border-color:rgba(63,208,255,.6)}' +
      '#cbar.cbar-lineup .cbar-tool[aria-pressed=true]{background:rgba(63,208,255,.2);border-color:#3fd0ff;color:#fff;box-shadow:0 0 14px rgba(63,208,255,.55),inset 0 0 12px rgba(63,208,255,.25)}' +
      '#cbar.cbar-lineup .cbar-panel,#cbar.cbar-lineup .cbar-tabs{background:#030d1a;color:#d8efff}' +
      '#cbar.cbar-lineup .cbar-panel{background-image:linear-gradient(rgba(63,208,255,.045) 1px,transparent 1px),linear-gradient(90deg,rgba(63,208,255,.045) 1px,transparent 1px);background-size:22px 22px}' +
      '#cbar.cbar-lineup .cbar-tabs{border-bottom:1px solid rgba(63,208,255,.3)}' +
      '#cbar.cbar-lineup .cbar-tab{display:flex;align-items:center;justify-content:center;gap:.4rem;font-size:11.5px;letter-spacing:.18em;color:#6f9cbc;padding:.2rem .1rem 0}' +
      '#cbar.cbar-lineup .cbar-tab[aria-selected=true]{color:#eaf8ff;border-bottom:2px solid #3fd0ff;text-shadow:0 0 8px rgba(63,208,255,.7)}' +
      '#cbar .cbar-tab span{white-space:nowrap}@media (max-width:560px){#cbar.cbar-lineup .cbar-tabs{overflow-x:auto;scrollbar-width:none}#cbar.cbar-lineup .cbar-tab{letter-spacing:.06em;flex:none;padding:.2rem .55rem 0}}#cbar .cbar-tab b{flex:none;display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border:1px solid currentColor;font-size:11.5px}' +
      '#cbar .cbar-tab[aria-selected=true] b{background:#f2b33d;border-color:#f2b33d;color:#000}' +
      '#cbar.cbar-lineup .cbar-tab[aria-selected=true] b{background:rgba(63,208,255,.2);border-color:#3fd0ff;color:#fff;box-shadow:0 0 10px rgba(63,208,255,.6)}' +
      '#cbar.cbar-lineup .cbar-lbl{color:#7fd8ff;letter-spacing:.26em;font-size:10.5px}#cbar.cbar-lineup .cbar-lbl::before{content:"◢";font-size:8px;color:#3fd0ff}#cbar.cbar-lineup .cbar-lbl::after{background:linear-gradient(90deg,rgba(63,208,255,.6),rgba(63,208,255,0))}' +
      '#cbar.cbar-lineup .cbar-field>span{color:#6fa5c8;letter-spacing:.2em;font-size:10px}#cbar.cbar-lineup .cbar-note{color:#9cc3dc;margin:0 0 .9rem}#cbar.cbar-lineup .cbar-note b{color:#eaf8ff}' +
      '#cbar.cbar-lineup select,#cbar.cbar-lineup input{background-color:rgba(6,24,44,.9);color:#eaf8ff;border:1px solid rgba(63,208,255,.4)}' +
      '#cbar.cbar-lineup select{background-image:linear-gradient(45deg,transparent 50%,#3fd0ff 50%),linear-gradient(135deg,#3fd0ff 50%,transparent 50%)}' +
      '#cbar.cbar-lineup select option{background:#061a2e;color:#eaf8ff}' +
      '#cbar.cbar-lineup input::placeholder{color:#5f88a6}' +
      '#cbar.cbar-lineup select:focus-visible,#cbar.cbar-lineup input:focus-visible{outline:1px solid #3fd0ff;box-shadow:0 0 12px rgba(63,208,255,.5)}' +
      '#cbar.cbar-lineup .cbar-btn{position:relative;background:rgba(6,24,44,.7);color:#d8f3ff;border:1px solid rgba(63,208,255,.45);min-height:46px;text-transform:uppercase;letter-spacing:.12em;font-size:12px}' +
      '#cbar.cbar-lineup .cbar-btn:hover,#cbar.cbar-lineup .cbar-btn:focus-visible{background:rgba(63,208,255,.12);border-color:#3fd0ff}' +
      '#cbar.cbar-lineup .cbar-primary,#cbar.cbar-lineup .cbar-primary:hover,#cbar.cbar-lineup .cbar-primary:focus-visible{background:rgba(63,208,255,.22);border-color:#3fd0ff;color:#fff;box-shadow:0 0 14px rgba(63,208,255,.45),inset 0 0 10px rgba(63,208,255,.2)}' +
      '#cbar.cbar-lineup .cbar-btn[aria-pressed=true]{background:rgba(63,208,255,.25);border-color:#3fd0ff;color:#fff;box-shadow:0 0 12px rgba(63,208,255,.55)}' +
      '#cbar.cbar-lineup .cbar-hint{background:rgba(2,12,24,.82);border:1px solid rgba(63,208,255,.45);color:#cdeeff;letter-spacing:.04em;box-shadow:0 0 12px rgba(63,208,255,.25)}' +
      '#cbar.cbar-lineup .cbar-toast{background:#031224;color:#eaf8ff;border:1px solid #3fd0ff;box-shadow:0 0 14px rgba(63,208,255,.45)}' +
      '#cbar.cbar-lineup .cbar-sheet,#cbar.cbar-lineup .cbar-shot{background:rgba(2,10,20,.96)}' +
      '#cbar.cbar-lineup .cbar-sheet .cbar-btn,#cbar.cbar-lineup .cbar-shot .cbar-btn{background:rgba(6,24,44,.9);color:#eaf8ff;border-color:rgba(63,208,255,.6)}' +
      '#cbar.cbar-lineup .cbar-sheet .cbar-primary,#cbar.cbar-lineup .cbar-shot .cbar-primary{background:rgba(63,208,255,.25);border-color:#3fd0ff;color:#fff}' +
      '#cbar.cbar-lineup .cbar-sheet a{color:#3fd0ff}#cbar.cbar-lineup .cbar-keys div{background:rgba(6,24,44,.9);border-color:rgba(63,208,255,.3);border-top-color:#3fd0ff}#cbar.cbar-lineup .cbar-keys b{color:#3fd0ff}' +
      '#cbar.cbar-full.cbar-lineup .cbar-dock{background:rgba(2,10,20,.82);border:1px solid rgba(63,208,255,.45);box-shadow:0 0 18px rgba(63,208,255,.3)}' +
      '#cbar.cbar-lineup details.cbar-more>summary{color:#3fd0ff}' +
      '#cbar.cbar-lineup .cbar-note b[style]{color:#3fd0ff!important}' +
      '#cbar .cbar-drawbar{position:absolute;left:50%;transform:translateX(-50%);bottom:6px;z-index:3;display:flex;flex-wrap:nowrap;gap:.25rem;align-items:center;padding:.25rem;max-width:calc(100% - 12px);overflow-x:auto;background:rgba(2,10,20,.78);border:1px solid rgba(63,208,255,.4)}' +
      '#cbar .cbar-drawbar .cbar-btn{flex:none;min-height:34px!important;height:34px;min-width:38px;padding:0 .45rem;font-size:14px!important;letter-spacing:0!important}' +
      '#cbar .cbar-swatch{flex:none;width:24px;height:24px;border:2px solid rgba(255,255,255,.35);cursor:pointer;padding:0}#cbar .cbar-swatch[aria-pressed=true]{border-color:#fff;box-shadow:0 0 0 2px #3fd0ff}' +
      '#cbar .cbar-brief{position:relative;margin:.8rem 0 .2rem;padding:.65rem .8rem;background:linear-gradient(90deg,rgba(63,208,255,.14),rgba(63,208,255,.02));color:#eaf8ff;border:1px solid rgba(63,208,255,.35);border-left:3px solid #3fd0ff;box-shadow:0 0 16px rgba(63,208,255,.15);display:flex;flex-direction:column;gap:.15rem}' +
      '#cbar .cbar-brief i{font:600 10px ' + SP + ';font-style:normal;letter-spacing:.28em;text-transform:uppercase;color:#3fd0ff}' +
      '#cbar .cbar-brief b{font:700 17px/1.15 ' + SP + ';text-transform:uppercase;letter-spacing:-.005em}' +
      '#cbar .cbar-brief span{font-size:12.5px;color:#9cc3dc;line-height:1.35}' +
      '#cbar.cbar-lineup .cbar-grid{gap:0 1.2rem;border-top:1px solid rgba(63,208,255,.35);grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr))}' +
      '#cbar.cbar-lineup .cbar-grid label{padding:.3rem 0;border-bottom:1px solid rgba(63,208,255,.14);color:#d8efff}' +
      '#cbar.cbar-lineup .cbar-grid input,#cbar.cbar-lineup .cbar-grid .cbar-btn{min-height:40px;height:40px}' +
      '#cbar.cbar-lineup .cbar-grid .cbar-btn{display:inline-flex;align-items:center;justify-content:center;line-height:1}' +
      '#cbar .cbar-num{flex:none;width:30px;height:30px;display:inline-flex;align-items:center;justify-content:center;border:1px solid #3fd0ff;color:#bfeaff;box-shadow:inset 0 0 8px rgba(63,208,255,.25);font:700 14px ' + SP + '}' +
      '#cbar .cbar-pos{flex:none;width:2.6em;color:#6f9cbc;font:600 12px/30px ' + SP + ';letter-spacing:.06em}' +
      '#cbar .cbar-add{display:flex;gap:.4rem;margin-bottom:.6rem}#cbar .cbar-add input{flex:1;min-width:0}#cbar .cbar-add .cbar-btn{flex:none;white-space:nowrap}' +
      '#cbar .cbar-steps{display:flex;flex-direction:column;border-top:1px solid rgba(63,208,255,.35);margin-bottom:.9rem}' +
      '#cbar .cbar-step{display:grid;grid-template-columns:auto 1fr;gap:.35rem .5rem;align-items:center;padding:.45rem 0;border-bottom:1px solid rgba(63,208,255,.14)}' +
      '#cbar .cbar-step input{min-height:40px}#cbar .cbar-step-a{grid-column:2;display:flex;gap:.35rem}#cbar .cbar-step-a .cbar-btn{min-height:36px;height:36px;padding:0 .7rem;font-size:13px}' +
      '#cbar .cbar-send .cbar-btn{flex:1 1 40%}' +
      '#cbar .cbar-link{background:none;border:0;padding:0;font:inherit;color:#3fd0ff;text-decoration:underline;font-weight:700;cursor:pointer}' +
      '#cbar.cbar-lineup .cbar-framed{background:#020a14}' +
      // téléphone à l'horizontale (mode TV) : barre d'outils plus basse, icône et mot côte à côte
      '@media (max-height:500px){#cbar.cbar-full .cbar-tool{flex-direction:row;min-height:42px;gap:.35rem}#cbar.cbar-full .cbar-tool i{font-size:16px}#cbar.cbar-full .cbar-dock{padding:.25rem .4rem}#cbar.cbar-full .cbar-hint{font-size:13px;max-width:60%}#cbar.cbar-full .cbar-tool{flex:0 0 auto;padding:.2rem .5rem;white-space:nowrap}}' +
      // toutes les options visibles sans défilement latéral (outils en grille sur téléphone)
      '#cbar .cbar-dock,#cbar.cbar-full .cbar-dock{flex-wrap:wrap;overflow:visible}' +
      '#cbar .cbar-dock>.cbar-tool[hidden],#cbar .cbar-dock>.cbar-tool[style*="display: none"]{display:none!important}' +
      '@media (max-width:700px){#cbar .cbar-dock,#cbar.cbar-full .cbar-dock{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:.2rem;justify-content:stretch}#cbar .cbar-tool,#cbar.cbar-full .cbar-tool{min-width:0;min-height:46px;padding:.2rem .1rem;white-space:normal;font-size:10px}#cbar .cbar-tool i{font-size:16px}}' +
      '@media (max-height:500px){#cbar.cbar-full .cbar-dock{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:.15rem;max-width:none}#cbar.cbar-full .cbar-tool{min-width:0;min-height:34px;white-space:nowrap;font-size:10px}}' +
      '@media (max-width:560px){#cbar.cbar-lineup .cbar-tabs{display:grid!important;grid-template-columns:repeat(3,1fr);overflow:visible}#cbar.cbar-lineup .cbar-tab{flex:auto;justify-content:center;padding:.35rem .2rem;letter-spacing:.04em;font-size:11px}#cbar.cbar-lineup .cbar-tab span{white-space:normal}}' +
      '#cbar .cbar-drawbar{flex-wrap:wrap;overflow:visible;justify-content:center}' +
      '@media (prefers-reduced-motion:reduce){#cbar *{animation:none!important;transition:none!important}}';
    css += verreCss(SP) + blancCss(SP) + beCss(SP);
    document.head.appendChild(el('style', { id: 'cbar-css' }, css));
    // polices de la DA BE+ chargées avant de dessiner maillots, scores et sous-titres sur les toiles 3D
    try { if (document.fonts && document.fonts.load) ['900 32px "League Spartan"', '800 20px "League Spartan"', '700 20px "Barlow Condensed"', '700 20px Mulish'].forEach(function (f) { document.fonts.load(f); }); } catch (e) {}
  }

  /* ---------- Scène 3D commune ---------- */
  function setupScene(stage, opts) {
    var THREE = window.THREE;
    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(stage.clientWidth, stage.clientHeight);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.className = 'cbar-gl';
    stage.appendChild(renderer.domElement);
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(opts.real ? 45 : 50, stage.clientWidth / stage.clientHeight, opts.real ? 0.004 : 0.01, opts.real ? 900 : 100);
    if (opts.real) {
      // rendu photo-réaliste : couleurs sRGB, tonalité « cinéma », ombres douces
      renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    } else {
      scene.add(new THREE.HemisphereLight(0xffffff, 0x334455, 1.0));
      var sun = new THREE.DirectionalLight(0xffffff, 0.8); sun.position.set(2, 4, 3); scene.add(sun);
    }
    var root = new THREE.Group(); scene.add(root);
    var view = { yaw: opts.yaw || 0, pitch: opts.pitch || 0.9, dist: opts.dist || 1.6 };
    var limits = opts.limits || { dmin: 0.6, dmax: 4, pmin: 0.15, pmax: 1.45 };
    var target = new THREE.Vector3();
    function placeCam() { camera.position.set(target.x + Math.sin(view.yaw) * Math.cos(view.pitch) * view.dist, target.y + Math.sin(view.pitch) * view.dist, target.z + Math.cos(view.yaw) * Math.cos(view.pitch) * view.dist); camera.lookAt(target); }
    placeCam();
    // S.frame = largeur / hauteur voulue (story 9:16, post 4:5…) : la scène prend ce format, centrée, comme l'export final
    function resize() {
      var w = stage.clientWidth, h = stage.clientHeight, cv = renderer.domElement, f = out.frame; if (!w || !h) return;
      if (f) { var fw = Math.min(w, h * f), fh = fw / f; fw = Math.floor(fw); fh = Math.floor(fh); renderer.setSize(fw, fh); cv.style.left = Math.round((w - fw) / 2) + 'px'; cv.style.top = Math.round((h - fh) / 2) + 'px'; stage.classList.add('cbar-framed'); w = fw; h = fh; }
      else { renderer.setSize(w, h); cv.style.left = cv.style.top = ''; stage.classList.remove('cbar-framed'); }
      camera.aspect = w / h; camera.updateProjectionMatrix();
      if (out.onAspect) out.onAspect(w, h);
    }
    window.addEventListener('resize', resize);
    // précision de profondeur : le plan proche suit la distance de la caméra (sinon les surfaces très proches, parquet/bordure,
    // lignes/pelouse, « se battent » et dessinent des dents de scie qui scintillent)
    var rootW = new THREE.Vector3(), near0 = camera.near, render0 = renderer.render.bind(renderer);
    renderer.render = function (sc, cam) {
      if (cam === camera && !(renderer.xr && renderer.xr.isPresenting)) {
        root.getWorldPosition(rootW); var d = cam.position.distanceTo(target), h = Math.abs(cam.position.y - rootW.y), m = Math.min(d, Math.max(h, d * 0.2));
        var n = Math.max(near0, Math.min(2, m * 0.05)); if (Math.abs(n - cam.near) > cam.near * 0.05) { cam.near = n; cam.updateProjectionMatrix(); }
      }
      return render0(sc, cam);
    };
    var out = { THREE: THREE, renderer: renderer, scene: scene, camera: camera, root: root, view: view, limits: limits, target: target, placeCam: placeCam, resize: resize, real: !!opts.real, frame: null };
    return out;
  }
  // rotation par glisser / pincer (hors objets déplaçables) + gyroscope en mode caméra
  function orbitControls(S, stage, isBlocked) {
    var p = {}, pinch = null, Lm = S.limits;
    function clampD(d) { return Math.max(Lm.dmin, Math.min(Lm.dmax, d)); }
    stage.addEventListener('pointerdown', function (e) { if (isBlocked && isBlocked(e)) return; p[e.pointerId] = { x: e.clientX, y: e.clientY }; });
    stage.addEventListener('pointermove', function (e) {
      if (!p[e.pointerId]) return; var ids = Object.keys(p);
      if (ids.length === 2) { var a = p[ids[0]], b = p[ids[1]]; p[e.pointerId] = { x: e.clientX, y: e.clientY }; var d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) S.view.dist = clampD(S.view.dist * pinch / d); pinch = d; S.placeCam(); return; }
      var dx = e.clientX - p[e.pointerId].x, dy = e.clientY - p[e.pointerId].y; p[e.pointerId] = { x: e.clientX, y: e.clientY };
      S.view.yaw -= dx * 0.006; S.view.pitch = Math.max(Lm.pmin, Math.min(Lm.pmax, S.view.pitch + dy * 0.004)); S.placeCam();
    });
    function up(e) { delete p[e.pointerId]; pinch = null; }
    stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
    stage.addEventListener('wheel', function (e) { e.preventDefault(); S.view.dist = clampD(S.view.dist * (e.deltaY > 0 ? 1.08 : 0.92)); S.placeCam(); }, { passive: false });
  }
  // iPhone : l'autorisation des capteurs de mouvement doit être demandée pendant le toucher du bouton
  function askMotion() {
    try { if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') return DeviceOrientationEvent.requestPermission().catch(function () { return 'denied'; }); } catch (e) {}
    return Promise.resolve('granted');
  }
  function gyro(S, perm) {
    var base = null, Lm = S.limits, off = false;
    function on(e) { if (e.beta == null) return; if (!base) base = { b: e.beta, g: e.gamma }; S.view.pitch = Math.max(Lm.pmin, Math.min(Lm.pmax, 0.9 + (e.beta - base.b) * -0.012)); S.view.yaw = (e.gamma - base.g) * 0.012 + (S.view.yawOff || 0); S.placeCam(); }
    (perm || askMotion()).then(function (r) { if (r === 'granted' && !off) window.addEventListener('deviceorientation', on); });
    return function () { off = true; window.removeEventListener('deviceorientation', on); };
  }
  function startCamera(stage, facing) {
    if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { var e0 = new Error('Caméra indisponible'); e0.name = 'NoMediaDevices'; return Promise.reject(e0); }
    // la vidéo est préparée tout de suite (Safari exige « playsinline » et « muted » pour l'afficher dans la page)
    var v = document.createElement('video'); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', ''); v.setAttribute('muted', ''); v.setAttribute('autoplay', ''); v.muted = true; v.playsInline = true; v.autoplay = true;
    var md = navigator.mediaDevices;
    return md.getUserMedia({ video: { facingMode: { ideal: facing || 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false })
      .catch(function (err) { if (err && (err.name === 'OverconstrainedError' || err.name === 'NotFoundError' || err.name === 'TypeError')) return md.getUserMedia({ video: true, audio: false }); throw err; })
      .then(function (stream) {
        v.srcObject = stream; if (facing === 'user') v.style.transform = 'scaleX(-1)'; stage.insertBefore(v, stage.firstChild);
        st.stream = stream; st.video = v; return v.play().catch(function () {}).then(function () { return v; });
      });
  }
  function cameraMessage(err) {
    var n = err && err.name, ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
    if (n === 'NoMediaDevices' || n === 'NotSupportedError') return 'Ce navigateur ne donne pas accès à la caméra. ' + (ios ? 'Ouvrez le site directement dans Safari (bouton Partager › « Ouvrir dans Safari »), pas depuis une autre application.' : 'Ouvrez le site dans Chrome ou Safari.');
    if (n === 'NotAllowedError' || n === 'SecurityError' || n === 'PermissionDeniedError') return 'L’accès à la caméra a été refusé. ' + (ios ? 'Dans Safari : touchez « aA » dans la barre d’adresse › Réglages du site web › Caméra › Autoriser. Ou : Réglages de l’iPhone › Apps › Safari › Caméra › Autoriser. Puis rechargez la page.' : 'Autorisez la caméra pour ce site dans les réglages du navigateur, puis rechargez la page.');
    if (n === 'NotReadableError' || n === 'AbortError') return 'La caméra est déjà utilisée par une autre application. Fermez-la puis réessayez.';
    return 'La caméra n’a pas pu démarrer. Réessayez, ou ouvrez le site dans Safari ou Chrome.';
  }
  function notice(stage, msg) {
    var o = el('div', { role: 'alert', style: 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:5;max-width:min(92%,420px);background:#10283a;border:1px solid rgba(242,179,61,.45);border-radius:0;padding:1rem;font-size:14.5px;line-height:1.5;text-align:center' }, esc(msg));
    var r = el('div', { style: 'margin-top:.7rem' }); r.appendChild(btn('Compris', function () { o.remove(); }, true)); o.appendChild(r); stage.appendChild(o);
  }
  function texFromCanvas(THREE, c, srgb) { var t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (srgb) t.encoding = THREE.sRGBEncoding; return t; }
  function labelCanvas(num, name, kit) {
    var c = document.createElement('canvas'); c.width = 256; c.height = 128; var g = c.getContext('2d');
    if (name) { g.fillStyle = 'rgba(5,9,15,.82)'; roundRect(g, 8, 70, 240, 50, 14); g.fill(); }
    g.fillStyle = '#f6f0e1'; g.font = '700 28px Mulish, sans-serif'; g.textAlign = 'center'; if (name) g.fillText(name.slice(0, 14), 128, 106);
    g.fillStyle = kit[1]; g.beginPath(); g.arc(128, 36, 30, 0, Math.PI * 2); g.fill(); g.strokeStyle = kit[2]; g.lineWidth = 5; g.stroke();
    g.fillStyle = kit[2]; g.font = '900 32px "League Spartan", "Arial Black", sans-serif'; g.fillText(String(num), 128, 48);
    return c;
  }
  function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function lerpCol(a, b, t) { var A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16); var r = Math.round(((A >> 16) & 255) * (1 - t) + ((B >> 16) & 255) * t), g = Math.round(((A >> 8) & 255) * (1 - t) + ((B >> 8) & 255) * t), bl = Math.round((A & 255) * (1 - t) + (B & 255) * t); return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1); }

  /* ---------- Les disciplines (dimensions réelles en mètres) ---------- */
  // Positions en % : x = largeur, y = longueur (100 = notre but, en bas). Les joueurs se déplacent au doigt.
  // Piste d'athlétisme normalisée : lignes droites 84,39 m, rayon intérieur 36,50 m, 8 couloirs de 1,22 m.
  var TR = { S: 84.39, R: 36.5, LW: 1.22, N: 8 };
  var ATH_LEN = TR.S + 2 * (TR.R + TR.N * TR.LW), ATH_WID = 2 * (TR.R + TR.N * TR.LW);
  function trackXZ(lane, s) {
    var r = TR.R + TR.LW * (lane - 0.5), S = TR.S, L = 2 * S + 2 * Math.PI * r, a; s = ((s % L) + L) % L;
    if (s < Math.PI * r) { a = -s / r; return [r * Math.cos(a), -S / 2 + r * Math.sin(a)]; }
    s -= Math.PI * r; if (s < S) return [-r, -S / 2 + s];
    s -= S; if (s < Math.PI * r) { a = Math.PI - s / r; return [r * Math.cos(a), S / 2 + r * Math.sin(a)]; }
    s -= Math.PI * r; return [r, S / 2 - s];
  }
  function athPct(xz) { return [Math.round((xz[0] / ATH_WID + 0.5) * 1000) / 10, Math.round((xz[1] / ATH_LEN + 0.5) * 1000) / 10]; }
  var ATH_100 = [], ATH_RELAIS = [];
  for (var li = 1; li <= 8; li++) ATH_100.push(athPct([TR.R + TR.LW * (li - 0.5), -TR.S / 2 + 100]));
  for (var ri = 0; ri < 4; ri++) ATH_RELAIS.push(athPct(trackXZ(4, ri * 100)));

  var SPORTS = {
    football: { label: 'Football', len: 105, wid: 68, mg: 4, h: 0.05, kind: 'stade', gk: 0, forms: FORMATIONS, postes: POSTES, def: '4-3-3', ball: 'foot', osm: 'soccer', adapt: true },
    rugby: { label: 'Rugby à XV', len: 120, wid: 70, mg: 3, h: 0.05, kind: 'stade', gk: -1, def: 'XV', ball: 'rugby', osm: 'rugby_union|rugby|rugby_league',
      forms: { 'XV': [[40, 57], [50, 57], [60, 57], [45, 61], [55, 61], [33, 60], [67, 60], [50, 65], [57, 68], [66, 71], [12, 78], [73, 73], [81, 75], [90, 78], [50, 88]] },
      postes: { 'XV': ['Pilier', 'Talonneur', 'Pilier', '2e ligne', '2e ligne', '3e ligne', '3e ligne', 'N° 8', 'Demi de mêlée', 'Ouvreur', 'Ailier', 'Centre', 'Centre', 'Ailier', 'Arrière'] } },
    basket: { label: 'Basketball', len: 28, wid: 15, mg: 2, h: 0.13, kind: 'salle', gk: -1, def: 'Défense', ball: 'basket', osm: 'basketball',
      forms: { 'Défense': [[50, 62], [24, 70], [76, 70], [35, 84], [62, 86]] }, postes: { 'Défense': ['Meneur', 'Arrière', 'Ailier', 'Ailier fort', 'Pivot'] } },
    hand: { label: 'Handball', len: 40, wid: 20, mg: 2, h: 0.1, kind: 'salle', gk: 0, def: '6-0', ball: 'hand', osm: 'handball',
      forms: { '6-0': [[50, 96], [10, 84], [28, 79], [43, 77], [57, 77], [72, 79], [90, 84]], '5-1': [[50, 96], [10, 84], [30, 80], [50, 70], [50, 81], [70, 80], [90, 84]] },
      postes: { '6-0': ['Gardien', 'Ailier G', 'Arrière G', 'Demi-centre', 'Pivot', 'Arrière D', 'Ailier D'], '5-1': ['Gardien', 'Ailier G', 'Arrière G', 'Avancé', 'Pivot', 'Arrière D', 'Ailier D'] } },
    volley: { label: 'Volley-ball', len: 18, wid: 9, mg: 3, h: 0.11, kind: 'salle', gk: -1, libero: 5, def: '5-1', ball: 'volley', osm: 'volleyball',
      forms: { '5-1': [[80, 88], [80, 60], [50, 60], [20, 60], [20, 88], [50, 86]] }, postes: { '5-1': ['Passeur', 'Pointu', 'Central', 'Réceptionneur', 'Réceptionneur', 'Libéro'] } },
    waterpolo: { label: 'Water-polo', len: 30, wid: 20, mg: 1.5, h: 0.1, kind: 'piscine', pool: true, gk: 0, def: '3-3', ball: 'wp', osm: 'swimming|water_polo',
      forms: { '3-3': [[50, 95], [15, 76], [35, 72], [50, 66], [65, 72], [85, 76], [50, 84]] }, postes: { '3-3': ['Gardien', 'Ailier G', 'Arrière', 'Pointe', 'Arrière', 'Ailier D', 'Défenseur'] } },
    tennis: { label: 'Tennis', len: 36.57, wid: 18.29, mg: 1.2, h: 0.12, kind: 'tennis', gk: -1, def: 'Simple', ball: 'tennis', osm: 'tennis', fit: 1, ballAt: [60, 83],
      forms: { 'Simple': [[56, 85]], 'Double': [[33, 85], [64, 64]] }, postes: { 'Simple': ['Joueur'], 'Double': ['Fond de court', 'Au filet'] } },
    roller: { label: 'Roller hockey', len: 40, wid: 20, mg: 1.5, h: 0.1, kind: 'salle', rink: true, gk: 0, def: 'Carré', ball: 'palet', osm: 'roller_hockey|inline_hockey|hockey|roller_skating',
      forms: { 'Carré': [[50, 86], [30, 74], [70, 74], [30, 56], [70, 56]], 'Losange': [[50, 86], [50, 76], [22, 64], [78, 64], [50, 54]] },
      postes: { 'Carré': ['Gardien', 'Défenseur G', 'Défenseur D', 'Attaquant G', 'Attaquant D'], 'Losange': ['Gardien', 'Défenseur', 'Ailier G', 'Ailier D', 'Pointe'] } },
    athle: { label: 'Athlétisme', len: ATH_LEN, wid: ATH_WID, mg: 3, h: 0.032, kind: 'stade', track: true, gk: -1, def: '100 m', ball: 'poids', osm: 'athletics', fit: 1, ballAt: athPct([2.5, -TR.S / 2 - TR.R * 0.55]),
      forms: { '100 m': ATH_100, 'Relais 4×100': ATH_RELAIS }, postes: { '100 m': ['Couloir 1', 'Couloir 2', 'Couloir 3', 'Couloir 4', 'Couloir 5', 'Couloir 6', 'Couloir 7', 'Couloir 8'], 'Relais 4×100': ['1er relayeur', '2e relayeur', '3e relayeur', '4e relayeur'] } }
  };
  var SPORT_OF = { 'Football': 'football', 'Rugby': 'rugby', 'Basket': 'basket', 'Basketball': 'basket', 'Handball': 'hand', 'Volley-ball': 'volley', 'Volley': 'volley', 'Water-polo': 'waterpolo',
    'Tennis': 'tennis', 'Roller hockey': 'roller', 'Roller': 'roller', 'Rink hockey': 'roller', 'Athlétisme': 'athle', 'Course à pied': 'athle', 'Fractionné': 'athle' };
  var SKINS = ['#f1c7a5', '#c98f68', '#8d5a3b', '#e5b48c', '#5e3b26', '#f3d2b8', '#b07650'];
  var HAIRS = ['#2b1d14', '#5a3a22', '#111111', '#c49a5a', '#3b2a1e', '#8a5a2b', '#1c1c1c'];
  var TENNIS_SURF = { terre: 'Terre battue', dur: 'Surface dure', gazon: 'Gazon' };

  /* ---------- Textures réalistes des surfaces (dessinées en mètres) ---------- */
  function noise(g, w, h, amp, seed) {
    var R = rng(seed || 7), d = g.getImageData(0, 0, w, h), a = d.data;
    for (var i = 0; i < a.length; i += 4) { var n = (R() - 0.5) * amp; a[i] = Math.max(0, Math.min(255, a[i] + n)); a[i + 1] = Math.max(0, Math.min(255, a[i + 1] + n)); a[i + 2] = Math.max(0, Math.min(255, a[i + 2] + n * 0.8)); }
    g.putImageData(d, 0, 0);
  }
  function blotches(g, w, h, n, cols, seed, size) {
    var R = rng(seed || 3);
    for (var i = 0; i < n; i++) { var x = R() * w, y = R() * h, r = (size || 40) * (0.4 + R()); var gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, cols[i % cols.length]); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  }
  function grass(g, w, h, k, stripeM, seed) {
    g.fillStyle = '#3d7f35'; g.fillRect(0, 0, w, h);
    var n = Math.max(6, Math.round(h / (stripeM * k)));
    for (var i = 0; i < n; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,240,.07)' : 'rgba(0,30,0,.08)'; g.fillRect(0, i * h / n, w, h / n + 1); }
    blotches(g, w, h, 70, ['rgba(110,140,40,.10)', 'rgba(20,60,20,.12)', 'rgba(150,150,70,.07)'], seed, k * 6);
  }
  // usure de l'herbe : zones de but et rond central plus clairs
  function wear(g, pts, k) { pts.forEach(function (p) { var gr = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], p[2]); gr.addColorStop(0, 'rgba(160,140,80,.28)'); gr.addColorStop(1, 'rgba(160,140,80,0)'); g.fillStyle = gr; g.fillRect(p[0] - p[2], p[1] - p[2], p[2] * 2, p[2] * 2); }); }

  // mode caméra : on ne garde que les lignes blanches/colorées du terrain (pas de pelouse, de parquet ni d'eau),
  // avec un léger contour sombre pour rester lisibles sur une table ou un sol clair
  function rgbaOf(s) {
    if (typeof s !== 'string') return null;
    if (s[0] === '#') { var n = parseInt(s.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1]; }
    var m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; var q = m[1].split(',').map(parseFloat); return [q[0], q[1], q[2], q[3] == null ? 1 : q[3]];
  }
  function linesOnly(g) {
    function white(st) { var c = rgbaOf(st); return c && c[3] >= 0.6 && Math.min(c[0], c[1], c[2]) >= 200; }
    function inked(st) { var c = rgbaOf(st); return c && c[3] >= 0.5; }
    function halo(fn) { return function () { g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 5; g.lineWidth *= 1.7; var r = fn.apply(g, arguments); g.restore(); return r; }; }
    var fill = halo(g.fill), fillRect = halo(g.fillRect), fillText = halo(g.fillText), stroke = halo(g.stroke), strokeRect = halo(g.strokeRect);
    g.fill = function () { if (white(g.fillStyle)) fill.apply(g, arguments); };
    g.fillRect = function () { if (white(g.fillStyle)) fillRect.apply(g, arguments); };
    g.fillText = function () { if (white(g.fillStyle)) fillText.apply(g, arguments); };
    g.stroke = function () { if (inked(g.strokeStyle)) stroke.apply(g, arguments); };
    g.strokeRect = function () { if (inked(g.strokeStyle)) strokeRect.apply(g, arguments); };
    g.drawImage = g.putImageData = function () {};
  }
  function surfaceCanvas(sp, opt) {
    var Wm = sp.wid + 2 * sp.mg, Hm = sp.len + 2 * sp.mg, k = Math.min(1800 / Hm, 1200 / Wm, 60);
    var c = document.createElement('canvas'); c.width = Math.round(Wm * k); c.height = Math.round(Hm * k); var g = c.getContext('2d'); var w = c.width, h = c.height;
    if (opt && opt.linesOnly) linesOnly(g);
    var W = sp.wid, L = sp.len, id = sp.id;
    function M() { g.setTransform(k, 0, 0, k, sp.mg * k, sp.mg * k); }
    function P() { g.setTransform(1, 0, 0, 1, 0, 0); }
    function line(lw, col) { g.strokeStyle = col || 'rgba(250,250,245,.93)'; g.lineWidth = lw || 0.12; g.setLineDash([]); }
    function hl(y, x0, x1) { g.beginPath(); g.moveTo(x0 == null ? 0 : x0, y); g.lineTo(x1 == null ? W : x1, y); g.stroke(); }
    function vl(x, y0, y1) { g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke(); }
    function circ(x, y, r, a0, a1, fill) { g.beginPath(); g.arc(x, y, r, a0 || 0, a1 == null ? Math.PI * 2 : a1); if (fill) g.fill(); else g.stroke(); }
    if (id === 'athle') {
      var cx = W / 2, cy = L / 2, S = TR.S, R0 = TR.R, R8 = TR.R + TR.N * TR.LW;
      var stadium = function (r) { g.beginPath(); g.moveTo(cx + r, cy - S / 2); g.lineTo(cx + r, cy + S / 2); g.arc(cx, cy + S / 2, r, 0, Math.PI); g.lineTo(cx - r, cy - S / 2); g.arc(cx, cy - S / 2, r, Math.PI, 2 * Math.PI); g.closePath(); };
      g.fillStyle = '#8f9196'; g.fillRect(0, 0, w, h);
      M(); g.fillStyle = '#a8442f'; stadium(R8); g.fill(); g.fillRect(cx + R0, cy + S / 2 - 1, R8 - R0, 20); // ligne droite prolongée pour le 100 m
      P(); noise(g, w, h, 30, 5);
      var gc = document.createElement('canvas'); gc.width = w; gc.height = h; var gg = gc.getContext('2d'); grass(gg, w, h, k, 6, 4); noise(gg, w, h, 16, 9);
      g.save(); M(); stadium(R0); g.clip(); P(); g.drawImage(gc, 0, 0); g.restore();
      M(); line(0.05);
      for (var j = 0; j <= TR.N; j++) { stadium(R0 + j * TR.LW); g.stroke(); }
      for (j = 0; j <= TR.N; j++) vl(cx + R0 + j * TR.LW, cy + S / 2, cy + S / 2 + 19);
      line(0.08); hl(cy - S / 2, cx + R0, cx + R8); hl(cy - S / 2 + 100, cx + R0, cx + R8); // arrivée et départ du 100 m
      g.fillStyle = 'rgba(255,255,255,.9)'; g.font = 'bold 0.9px Arial'; g.textAlign = 'center';
      for (j = 1; j <= TR.N; j++) g.fillText(String(j), cx + R0 + (j - 0.5) * TR.LW, cy - S / 2 + 101.2);
      line(0.1, 'rgba(250,250,245,.8)'); var fw = 64, fl = 100, fx = cx - fw / 2, fy = cy - fl / 2; // terrain de football intérieur
      g.strokeRect(fx, fy, fw, fl); hl(cy, fx, fx + fw); circ(cx, cy, 9.15); g.strokeRect(cx - 20.16, fy, 40.32, 16.5); g.strokeRect(cx - 20.16, fy + fl - 16.5, 40.32, 16.5);
      var tc = [cx, cy - S / 2 - R0 * 0.55]; g.fillStyle = '#b9b2a6'; circ(tc[0], tc[1], 1.07, 0, null, true); line(0.06); circ(tc[0], tc[1], 1.07); // aire de lancer
      g.beginPath(); g.moveTo(tc[0], tc[1]); g.lineTo(tc[0] + Math.sin(0.305) * 20, tc[1] + Math.cos(0.305) * 20); g.moveTo(tc[0], tc[1]); g.lineTo(tc[0] - Math.sin(0.305) * 20, tc[1] + Math.cos(0.305) * 20); g.stroke();
      g.fillStyle = '#d8c79a'; g.fillRect(cx - R0 + 4, cy + S / 2 - 4, 3, 9); g.fillStyle = '#a8442f'; g.fillRect(cx - R0 + 4.9, cy - S / 2 + 6, 1.22, S - 10); // sautoir et piste d'élan
      P();
    } else if (id === 'football' || id === 'rugby') {
      grass(g, w, h, k, 5.25, id.length);
      if (id === 'football') wear(g, [[w / 2, sp.mg * k + 5 * k, 9 * k], [w / 2, h - sp.mg * k - 5 * k, 9 * k], [w / 2, h / 2, 7 * k]], k);
      noise(g, w, h, 9, 11);
      M(); line();
      if (id === 'football') {
        g.strokeRect(0, 0, W, L); hl(L / 2); circ(W / 2, L / 2, 9.15); g.fillStyle = '#fff'; circ(W / 2, L / 2, 0.15, 0, null, true);
        [0, 1].forEach(function (e) {
          var y0 = e ? L : 0, s = e ? -1 : 1;
          g.strokeRect(W / 2 - 20.16, e ? L - 16.5 : 0, 40.32, 16.5); g.strokeRect(W / 2 - 9.16, e ? L - 5.5 : 0, 18.32, 5.5);
          var a = Math.asin(5.5 / 9.15); if (e) circ(W / 2, y0 + s * 11, 9.15, Math.PI + a, 2 * Math.PI - a); else circ(W / 2, y0 + s * 11, 9.15, a, Math.PI - a);
          g.fillStyle = '#fff'; circ(W / 2, y0 + s * 11, 0.15, 0, null, true);
        });
        [[0, 0, 0, Math.PI / 2], [W, 0, Math.PI / 2, Math.PI], [0, L, -Math.PI / 2, 0], [W, L, Math.PI, Math.PI * 1.5]].forEach(function (q) { circ(q[0], q[1], 1, q[2], q[3]); });
      } else if (id === 'rugby') {
        P(); g.fillStyle = 'rgba(0,40,0,.18)'; g.fillRect(0, 0, w, (sp.mg + 10) * k); g.fillRect(0, h - (sp.mg + 10) * k, w, (sp.mg + 10) * k); M(); line();
        g.strokeRect(0, 0, W, L); hl(10); hl(L - 10); hl(32); hl(L - 32); hl(L / 2);
        g.setLineDash([2, 2]); hl(L / 2 - 10); hl(L / 2 + 10); g.setLineDash([1, 2]); hl(15); hl(L - 15); g.setLineDash([]);
        [5, 15, W - 15, W - 5].forEach(function (x) { for (var y = 15; y < L - 15; y += 10) vl(x, y - 0.5, y + 0.5); });
      }
      P();
    } else if (id === 'basket') {
      g.fillStyle = '#17324f'; g.fillRect(0, 0, w, h);
      M(); var R2 = rng(9); g.save(); g.beginPath(); g.rect(0, 0, W, L); g.clip(); // lames du parquet coupées net au bord du terrain
      for (var px = 0; px < W; px += 0.22) for (var py = -R2() * 2; py < L; py += 2.4) { g.fillStyle = lerpCol('#c08a52', '#d8a874', R2()); g.fillRect(px, py, Math.min(0.215, W - px), 2.38); }
      g.restore();
      g.fillStyle = 'rgba(17,40,70,.9)'; g.fillRect(W / 2 - 2.45, 0, 4.9, 5.8); g.fillRect(W / 2 - 2.45, L - 5.8, 4.9, 5.8);
      line(0.05); g.strokeRect(0, 0, W, L); hl(L / 2); circ(W / 2, L / 2, 1.8);
      [0, 1].forEach(function (e) {
        var yb = e ? L - 1.575 : 1.575, a = Math.acos((W / 2 - 0.9) / 6.75);
        g.beginPath(); g.moveTo(0.9, e ? L : 0); g.lineTo(0.9, yb + (e ? -1 : 1) * 6.75 * Math.sin(a));
        if (e) g.arc(W / 2, yb, 6.75, Math.PI + a, 2 * Math.PI - a); else g.arc(W / 2, yb, 6.75, Math.PI - a, a, true);
        g.lineTo(W - 0.9, e ? L : 0); g.stroke();
        g.strokeRect(W / 2 - 2.45, e ? L - 5.8 : 0, 4.9, 5.8); circ(W / 2, e ? L - 5.8 : 5.8, 1.8);
        if (e) circ(W / 2, yb, 1.25, Math.PI, 2 * Math.PI); else circ(W / 2, yb, 1.25, 0, Math.PI);
      });
      P(); noise(g, w, h, 10, 4);
    } else if (id === 'hand') {
      g.fillStyle = '#e57c25'; g.fillRect(0, 0, w, h); M(); g.fillStyle = '#2a68ad'; g.fillRect(0, 0, W, L);
      g.fillStyle = '#e57c25';
      [0, 1].forEach(function (e) { var yb = e ? L : 0, s = e ? -1 : 1; g.beginPath(); g.moveTo(W / 2 - 7.5, yb); g.arc(W / 2 - 1.5, yb, 6, Math.PI, Math.PI / 2 * (e ? 3 : 1), !e); g.lineTo(W / 2 + 1.5, yb + s * 6); g.arc(W / 2 + 1.5, yb, 6, Math.PI / 2 * (e ? 3 : 1), 0, !e); g.closePath(); g.fill(); });
      line(0.05); g.strokeRect(0, 0, W, L); hl(L / 2);
      [0, 1].forEach(function (e) { var yb = e ? L : 0, s = e ? -1 : 1;
        g.beginPath(); g.moveTo(W / 2 - 7.5, yb); g.arc(W / 2 - 1.5, yb, 6, Math.PI, Math.PI / 2 * (e ? 3 : 1), !e); g.lineTo(W / 2 + 1.5, yb + s * 6); g.arc(W / 2 + 1.5, yb, 6, Math.PI / 2 * (e ? 3 : 1), 0, !e); g.stroke();
        g.setLineDash([0.15, 0.15]); g.beginPath(); var a = Math.acos(8.5 / 9); g.arc(W / 2 - 1.5, yb, 9, e ? Math.PI + a : Math.PI - a, Math.PI / 2 * (e ? 3 : 1), !e); g.lineTo(W / 2 + 1.5, yb + s * 9); g.arc(W / 2 + 1.5, yb, 9, Math.PI / 2 * (e ? 3 : 1), e ? 2 * Math.PI - a : a, !e); g.stroke(); g.setLineDash([]);
        hl(yb + s * 7, W / 2 - 0.5, W / 2 + 0.5); hl(yb + s * 4, W / 2 - 0.075, W / 2 + 0.075); });
      P(); noise(g, w, h, 8, 6);
    } else if (id === 'volley') {
      g.fillStyle = '#2f7d5b'; g.fillRect(0, 0, w, h); M(); g.fillStyle = '#e2742c'; g.fillRect(0, 0, W, L);
      line(0.05); g.strokeRect(0, 0, W, L); hl(L / 2); hl(L / 2 - 3); hl(L / 2 + 3);
      [L / 2 - 3, L / 2 + 3].forEach(function (y) { for (var i = 0; i < 5; i++) { hl(y, -0.15 - 0.35 - i * 0.35, -0.15 - i * 0.35 - 0.2); hl(y, W + 0.2 + i * 0.35, W + 0.35 + i * 0.35); } });
      P(); noise(g, w, h, 8, 8);
    } else if (id === 'waterpolo') { // fond du bassin, vu à travers l'eau
      g.fillStyle = '#7cc4e4'; g.fillRect(0, 0, w, h); M();
      g.strokeStyle = 'rgba(40,90,120,.35)'; g.lineWidth = 0.02; for (var tx = -sp.mg; tx < W + sp.mg; tx += 0.25) vl(tx, -sp.mg, L + sp.mg); for (var ty = -sp.mg; ty < L + sp.mg; ty += 0.25) hl(ty, -sp.mg, W + sp.mg);
      g.fillStyle = '#163a66'; [2.5, 7.5, 12.5, 17.5].forEach(function (x) { g.fillRect(x - 0.12, 2, 0.25, L - 4); g.fillRect(x - 0.5, 2, 1, 0.25); g.fillRect(x - 0.5, L - 2.25, 1, 0.25); });
      P(); noise(g, w, h, 8, 12);
    } else if (id === 'tennis') {
      var sf = opt && opt.surface || 'terre';
      var cw = 10.97, cl = 23.77, ox = (W - cw) / 2, oy = (L - cl) / 2;
      if (sf === 'terre') { g.fillStyle = '#c1663e'; g.fillRect(0, 0, w, h); blotches(g, w, h, 90, ['rgba(220,140,90,.18)', 'rgba(120,50,30,.12)'], 21, k * 2); noise(g, w, h, 22, 21); }
      else if (sf === 'gazon') { grass(g, w, h, k, 1.8, 5); wear(g, [[w / 2, (sp.mg + oy) * k, 3 * k], [w / 2, (sp.mg + oy + cl) * k, 3 * k]], k); noise(g, w, h, 14, 5); }
      else { g.fillStyle = '#3c7a5a'; g.fillRect(0, 0, w, h); M(); g.fillStyle = '#2d5f9a'; g.fillRect(ox, oy, cw, cl); P(); noise(g, w, h, 8, 3); }
      M(); line(0.05, sf === 'terre' ? 'rgba(250,248,240,.95)' : 'rgba(255,255,255,.95)');
      g.strokeRect(ox, oy, cw, cl); vl(ox + 1.37, oy, oy + cl); vl(ox + cw - 1.37, oy, oy + cl);
      hl(oy + cl / 2 - 6.4, ox + 1.37, ox + cw - 1.37); hl(oy + cl / 2 + 6.4, ox + 1.37, ox + cw - 1.37); vl(W / 2, oy + cl / 2 - 6.4, oy + cl / 2 + 6.4);
      line(0.1); hl(oy, ox, ox + cw); hl(oy + cl, ox, ox + cw); vl(W / 2, oy, oy + 0.1); vl(W / 2, oy + cl - 0.1, oy + cl);
      P();
    } else if (id === 'roller') {
      g.fillStyle = '#23272e'; g.fillRect(0, 0, w, h); M();
      g.fillStyle = '#3d6f9e'; roundRect(g, 0, 0, W, L, 4); g.fill(); g.save(); roundRect(g, 0, 0, W, L, 4); g.clip();
      g.strokeStyle = 'rgba(10,30,50,.25)'; g.lineWidth = 0.02; for (var gx = 0; gx < W; gx += 0.305) vl(gx, 0, L); for (var gy = 0; gy < L; gy += 0.305) hl(gy, 0, W);
      g.fillStyle = '#c8282e'; g.fillRect(0, L / 2 - 0.15, W, 0.3); g.fillRect(0, 4, W, 0.05); g.fillRect(0, L - 4.05, W, 0.05);
      line(0.06, '#1d3fa0'); circ(W / 2, L / 2, 3); g.fillStyle = '#1d3fa0'; circ(W / 2, L / 2, 0.15, 0, null, true);
      [[W / 2 - 5.5, 9], [W / 2 + 5.5, 9], [W / 2 - 5.5, L - 9], [W / 2 + 5.5, L - 9]].forEach(function (p) { line(0.06, '#c8282e'); circ(p[0], p[1], 3); g.fillStyle = '#c8282e'; circ(p[0], p[1], 0.3, 0, null, true); });
      g.fillStyle = 'rgba(120,180,230,.85)'; circ(W / 2, 4, 1.8, 0, Math.PI, true); circ(W / 2, L - 4, 1.8, Math.PI, 2 * Math.PI, true);
      line(0.05, '#c8282e'); circ(W / 2, 4, 1.8, 0, Math.PI); circ(W / 2, L - 4, 1.8, Math.PI, 2 * Math.PI);
      g.restore(); P(); noise(g, w, h, 8, 14);
    }
    // mode caméra : les limites du terrain sont toujours tracées (bassin de water-polo, piste de roller…)
    if (opt && opt.linesOnly && id !== 'athle' && id !== 'tennis') { M(); line(0.1, 'rgba(250,250,245,.95)'); roundRect(g, 0, 0, W, L, id === 'roller' ? 3 : 0.01); g.stroke(); }
    g.setTransform(1, 0, 0, 1, 0, 0);
    return { canvas: c, Wm: Wm, Hm: Hm };
  }
  // petite texture de relief (grain de l'herbe, du parquet…) répétée sur la surface
  // relief doux (bruit flouté) : un bruit pixel par pixel scintille et dessine des moirés quand le terrain est vu de loin ou de biais
  function bumpCanvas(seed) { var s = document.createElement('canvas'); s.width = s.height = 64; var gs = s.getContext('2d'); gs.fillStyle = '#808080'; gs.fillRect(0, 0, 64, 64); noise(gs, 64, 64, 90, seed);
    var c = document.createElement('canvas'); c.width = c.height = 256; var g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) g.drawImage(s, i * 256, j * 256, 256, 256); return c; }
  function groundCanvas(col, amp, seed) { var c = document.createElement('canvas'); c.width = c.height = 256; var g = c.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, 256, 256); blotches(g, 256, 256, 30, ['rgba(0,0,0,.06)', 'rgba(255,255,255,.05)'], seed, 30); noise(g, 256, 256, amp, seed); return c; }

  /* ---------- Carte réelle : photos aériennes, plans, bâtiments, terrain retrouvé ---------- */
  function IGN(layer, fmt) { return 'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=' + layer + '&STYLE=normal&FORMAT=' + fmt + '&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}'; }
  var MAPS = {
    photo: { label: 'Vue satellite (photos IGN)', url: IGN('ORTHOIMAGERY.ORTHOPHOTOS', 'image/jpeg'), attr: 'Photos aériennes © IGN – Géoplateforme', alt: 'esri' },
    plan: { label: 'Plan IGN', url: IGN('GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2', 'image/png'), attr: 'Plan IGN v2 © IGN – Géoplateforme', alt: 'osm' },
    osm: { label: 'Plan OpenStreetMap', url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', attr: '© contributeurs OpenStreetMap' },
    esri: { label: 'Vue satellite (Esri)', url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', attr: 'Imagerie © Esri, Maxar, Earthstar Geographics', hidden: true },
    aucune: { label: 'Sans carte (pelouse)' }
  };
  var Z20 = Math.pow(2, 28); // pixels du monde au niveau de zoom 20
  function merc(lat, lon) { var s = Math.sin(lat * Math.PI / 180); return [(lon + 180) / 360 * Z20, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * Z20]; }
  function unmerc(X, Y) { var lon = X / Z20 * 360 - 180, n = Math.PI - 2 * Math.PI * Y / Z20; return [180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n))), lon]; }
  function m20(lat) { return 156543.03392 * Math.cos(lat * Math.PI / 180) / Math.pow(2, 20); } // mètres par pixel z20

  // OpenStreetMap (Overpass) : deux serveurs publics, résultats gardés en mémoire et sur l'appareil
  var OSM_MEM = {};
  function overpass(q) {
    if (OSM_MEM[q]) return Promise.resolve(OSM_MEM[q]);
    var key = 'cbar-osm-' + hash(q); var cached = null; try { cached = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) {}
    if (cached && cached.t > Date.now() - 30 * 864e5) { OSM_MEM[q] = cached.d; return Promise.resolve(cached.d); }
    var urls = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
    function tryAt(i) {
      if (i >= urls.length) return Promise.reject(new Error('osm'));
      var ctl = window.AbortController ? new AbortController() : null, tm = setTimeout(function () { if (ctl) ctl.abort(); }, 22000);
      return fetch(urls[i], { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, signal: ctl ? ctl.signal : undefined })
        .then(function (r) { clearTimeout(tm); if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
        .catch(function () { clearTimeout(tm); return tryAt(i + 1); });
    }
    return tryAt(0).then(function (d) { OSM_MEM[q] = d; try { var s = JSON.stringify({ t: Date.now(), d: d }); if (s.length < 900000) localStorage.setItem(key, s); } catch (e) {} return d; });
  }
  function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  function wayPoints(el) {
    if (el.geometry) return el.geometry.map(function (p) { return [p.lat, p.lon]; });
    if (el.members) { var best = null; el.members.forEach(function (m) { if (m.geometry && m.role !== 'inner' && (!best || m.geometry.length > best.length)) best = m.geometry; }); return best ? best.map(function (p) { return [p.lat, p.lon]; }) : null; }
    if (el.lat != null) return [[el.lat, el.lon]];
    return null;
  }
  // plus petit rectangle englobant (axe long, dimensions) d'un contour en mètres
  function minRect(pts) {
    if (pts.length < 3) return null;
    var best = null;
    for (var d = 0; d < 180; d += 1) {
      var a = d * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      pts.forEach(function (p) { var u = p[0] * c + p[1] * s, v = -p[0] * s + p[1] * c; if (u < x0) x0 = u; if (u > x1) x1 = u; if (v < y0) y0 = v; if (v > y1) y1 = v; });
      var A = (x1 - x0) * (y1 - y0);
      if (!best || A < best.A) { var cu = (x0 + x1) / 2, cv = (y0 + y1) / 2; best = { A: A, a: a, du: x1 - x0, dv: y1 - y0, cx: cu * c - cv * s, cz: cu * s + cv * c }; }
    }
    // axe long : direction (dx, dz) dans le repère est / sud
    var along = best.du >= best.dv ? best.a : best.a + Math.PI / 2;
    var dx = Math.cos(along), dz = Math.sin(along);
    var bearing = Math.atan2(dx, -dz); if (bearing < 0) bearing += Math.PI; if (bearing >= Math.PI) bearing -= Math.PI;
    return { cx: best.cx, cz: best.cz, len: Math.max(best.du, best.dv), wid: Math.min(best.du, best.dv), bearing: bearing };
  }
  // retrouve le terrain (ou la salle, la piscine, la piste) réel le plus proche du lieu choisi
  function findVenue(sp, place) {
    var lat = place.lat, lon = place.lon, R = place.rayon || 6000;
    var tags = sp.osm, kind = sp.kind;
    var q = '[out:json][timeout:20];(' +
      'nwr["sport"~"(^|;)(' + tags + ')($|;)"](around:' + R + ',' + lat + ',' + lon + ');' +
      (kind === 'piscine' ? 'nwr["leisure"="sports_centre"]["sport"~"swimming"](around:' + R + ',' + lat + ',' + lon + ');way["leisure"="swimming_pool"]["indoor"="yes"](around:' + R + ',' + lat + ',' + lon + ');' : '') +
      (kind === 'salle' ? 'way["building"="sports_hall"](around:' + R + ',' + lat + ',' + lon + ');way["leisure"="sports_hall"](around:' + R + ',' + lat + ',' + lon + ');way["leisure"="sports_centre"]["building"](around:' + R + ',' + lat + ',' + lon + ');' : '') +
      (kind === 'stade' && sp.track ? 'way["leisure"="track"](around:' + R + ',' + lat + ',' + lon + ');' : '') +
      ');out geom tags;';
    var X0 = merc(lat, lon), m = m20(lat), re = place.cherche ? new RegExp(place.cherche, 'i') : null;
    return overpass(q).then(function (d) {
      var best = null;
      (d.elements || []).forEach(function (el) {
        var t = el.tags || {}, pts = wayPoints(el); if (!pts || pts.length < 4) return;
        var P = pts.map(function (p) { var X = merc(p[0], p[1]); return [(X[0] - X0[0]) * m, (X[1] - X0[1]) * m]; });
        var r = minRect(P); if (!r) return;
        var sportOk = new RegExp('(^|;)(' + tags + ')($|;)').test(t.sport || ''), indoor = !!t.building || t.indoor === 'yes' || t.covered === 'yes' || t.leisure === 'sports_hall' || t.leisure === 'sports_centre';
        var score = Math.hypot(r.cx, r.cz);
        if (kind === 'stade' || kind === 'tennis') {
          if (t.building) return;
          if (kind === 'tennis' && (r.len < 18 || r.len > 45)) return;
          if (sp.id === 'football' && (r.len < 75 || r.len > 140 || r.wid < 40)) return;
          if (sp.id === 'rugby' && (r.len < 80 || r.len > 160)) return;
          if (sp.track && (r.len < 130 || r.len > 210)) return;
          if (!sportOk) score += 2500;
          if (t.leisure !== 'pitch' && t.leisure !== 'track') score += 400;
        } else {
          if (r.len < 14 || r.len > 140) return;
          if (!indoor) score += 3000; if (!sportOk) score += 900;
          if (kind === 'piscine' && !/swimming|water_polo/.test(t.sport || '') && t.leisure !== 'swimming_pool') return;
        }
        if (re && re.test(t.name || '')) score -= 50000;
        if (!best || score < best.score) best = { score: score, r: r, tags: t, id: el.type + '/' + el.id };
      });
      if (!best) return null;
      var c = unmerc(X0[0] + best.r.cx / m, X0[1] + best.r.cz / m);
      return { lat: c[0], lon: c[1], bearing: best.r.bearing, len: best.r.len, wid: best.r.wid, name: best.tags.name || '', osm: best.id, tags: best.tags };
    });
  }
  // bâtiments réels autour du stade (OpenStreetMap), extrudés à leur hauteur
  function fetchBuildings(lat, lon, R) {
    var q = '[out:json][timeout:25];(way["building"](around:' + Math.round(R) + ',' + lat.toFixed(5) + ',' + lon.toFixed(5) + '););out geom tags;';
    return overpass(q).then(function (d) { return d.elements || []; });
  }
  function buildingHeight(t, R) {
    if (t.height && parseFloat(t.height)) return parseFloat(t.height);
    if (t['building:levels'] && parseFloat(t['building:levels'])) return parseFloat(t['building:levels']) * 3 + 1.2;
    var b = t.building;
    return { garage: 2.8, garages: 2.8, shed: 2.6, roof: 4, hut: 2.6, house: 6.5 + R() * 2, detached: 7, semidetached_house: 7, terrace: 8, apartments: 15 + R() * 6, residential: 9 + R() * 4, commercial: 10, retail: 7, industrial: 9, warehouse: 9, church: 16, school: 10, sports_hall: 10, grandstand: 7, stadium: 12, hangar: 10, farm_auxiliary: 6, barn: 7, service: 4 }[b] || 7 + R() * 2;
  }

  /* ---------- Position réelle du soleil (heure, latitude, longitude) ---------- */
  function sunPosition(date, lat, lon) {
    var rad = Math.PI / 180, d = (date.getTime() - 946728000000) / 864e5;
    var g = (357.529 + 0.98560028 * d) * rad, q = 280.459 + 0.98564736 * d;
    var L = (q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * rad, e = (23.439 - 0.00000036 * d) * rad;
    var ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(e) * Math.sin(L));
    var gmst = (18.697374558 + 24.06570982441908 * d) % 24, H = ((gmst * 15 + lon) * rad) - ra, phi = lat * rad;
    var alt = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
    var az = Math.atan2(-Math.sin(H) * Math.cos(dec), Math.sin(dec) * Math.cos(phi) - Math.cos(dec) * Math.sin(phi) * Math.cos(H));
    return { alt: alt, az: (az + 2 * Math.PI) % (2 * Math.PI) };
  }

  /* ---------- Mosaïque de tuiles cartographiques ---------- */
  function tileUrl(tpl, z, x, y) { return tpl.replace('{z}', z).replace('{x}', x).replace('{y}', y); }
  function mosaic(mapId, z, Xc, Yc, N, lat, onTile) {
    var def = MAPS[mapId], alt = def.alt && MAPS[def.alt], sc = Math.pow(2, 20 - z), px = Xc / sc, py = Yc / sc;
    var tx0 = Math.floor(px / 256) - (N - 1) / 2, ty0 = Math.floor(py / 256) - (N - 1) / 2;
    var c = document.createElement('canvas'); c.width = c.height = N * 256; var g = c.getContext('2d');
    g.fillStyle = '#6f7d60'; g.fillRect(0, 0, c.width, c.height); noise(g, c.width, c.height, 10, z);
    var mpp = m20(lat) * sc, info = { canvas: c, size: N * 256 * mpp, ox: ((tx0 * 256 + N * 128) - px) * mpp, oz: ((ty0 * 256 + N * 128) - py) * mpp, usedAlt: false, ok: 0, ko: 0 };
    for (var i = 0; i < N; i++) for (var j = 0; j < N; j++) (function (i, j) {
      var img = new Image(); img.crossOrigin = 'anonymous'; var triedAlt = false;
      img.onload = function () { g.drawImage(img, i * 256, j * 256, 256, 256); info.ok++; onTile && onTile(info); };
      img.onerror = function () { if (alt && !triedAlt) { triedAlt = true; info.usedAlt = true; img.src = tileUrl(alt.url, z, tx0 + i, ty0 + j); } else { info.ko++; onTile && onTile(info); } };
      img.src = tileUrl(def.url, z, tx0 + i, ty0 + j);
    })(i, j);
    return info;
  }
  function fadeCanvas(inner) { var c = document.createElement('canvas'); c.width = c.height = 256; var g = c.getContext('2d'); var gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, '#fff'); gr.addColorStop(inner, '#fff'); gr.addColorStop(1, '#000'); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return c; }

  /* ---------- Briques 3D (en mètres réels) ---------- */
  function Kit(THREE) {
    function col(c) { return new THREE.Color(c).convertSRGBToLinear(); }
    function M(c, o) { return new THREE.MeshStandardMaterial(Object.assign({ color: col(c), roughness: 0.82, metalness: 0 }, o || {})); }
    function sh(m) { m.castShadow = true; m.receiveShadow = true; return m; }
    function box(p, w, h, d, mat, x, y, z) { var m = sh(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)); m.position.set(x || 0, y || 0, z || 0); if (p) p.add(m); return m; }
    function cyl(p, rt, rb, h, mat, x, y, z, seg) { var m = sh(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 12), mat)); m.position.set(x || 0, y || 0, z || 0); if (p) p.add(m); return m; }
    // tube entre deux points
    function bar(p, a, b, r, mat) { var A = new THREE.Vector3().fromArray(a), B = new THREE.Vector3().fromArray(b), d = B.clone().sub(A); var m = cyl(p, r, r, d.length(), mat, 0, 0, 0, 8); m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m; }
    var netTex = null;
    function netMat(rep, colr) {
      if (!netTex) { var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(0, 0, 64, 64); netTex = c; }
      var t = new THREE.CanvasTexture(netTex); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]);
      return new THREE.MeshStandardMaterial({ color: col(colr || '#f2f2f2'), map: t, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.9 });
    }
    function plane(p, w, h, mat, x, y, z, rx, ry) { var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x || 0, y || 0, z || 0); if (rx) m.rotation.x = rx; if (ry) m.rotation.y = ry; m.receiveShadow = true; if (p) p.add(m); return m; }
    function textCanvas(txt, bg, fg, w, h, font) { var c = document.createElement('canvas'); c.width = w || 1024; c.height = h || 128; var g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.fillStyle = fg; g.font = font || ('900 ' + Math.round(c.height * 0.62) + 'px "League Spartan", "Arial Black", sans-serif'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, c.width / 2, c.height / 2 + 2); return c; }
    function tex(c, rep) { var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
    // public et sièges en « instances » (des milliers d'objets pour le prix d'un)
    function people(p, list, seed, noShadow) {
      if (!list.length) return;
      var R = rng(seed || 1), dummy = new THREE.Object3D(), n = list.length;
      var torsoG = new THREE.BoxGeometry(0.44, 0.56, 0.28), headG = new THREE.SphereGeometry(0.115, 10, 8), legG = new THREE.BoxGeometry(0.34, 0.85, 0.22);
      var torso = new THREE.InstancedMesh(torsoG, M('#ffffff', { roughness: 0.9 }), n), head = new THREE.InstancedMesh(headG, M('#ffffff', { roughness: 0.7 }), n);
      var standing = list.filter(function (q) { return q.stand; }), legs = standing.length ? new THREE.InstancedMesh(legG, M('#ffffff', { roughness: 0.9 }), standing.length) : null;
      var cloth = ['#10283a', '#f2b33d', '#f6f0e1', '#b0202e', '#1f5f3a', '#1f4fa0', '#ffffff', '#333a44', '#d9d2c3', '#5b6b7c', '#8a2a3a', '#2a2a2a', '#c9c9c9'], skins = SKINS, li = 0, c = new THREE.Color();
      list.forEach(function (q, i) {
        var y0 = q.stand ? q.y + 0.85 : q.y + 0.08;
        dummy.position.set(q.x, y0 + 0.28, q.z); dummy.rotation.set(0, q.ry || 0, 0); dummy.scale.setScalar(0.9 + R() * 0.2); dummy.updateMatrix(); torso.setMatrixAt(i, dummy.matrix);
        c.set(cloth[Math.floor(R() * cloth.length)]).convertSRGBToLinear(); torso.setColorAt(i, c);
        dummy.position.set(q.x + (R() - 0.5) * 0.04, y0 + 0.68, q.z); dummy.updateMatrix(); head.setMatrixAt(i, dummy.matrix);
        c.set(skins[Math.floor(R() * skins.length)]).convertSRGBToLinear(); head.setColorAt(i, c);
        if (q.stand) { dummy.position.set(q.x, q.y + 0.43, q.z); dummy.updateMatrix(); legs.setMatrixAt(li, dummy.matrix); c.set(R() < 0.6 ? '#2b3240' : '#5a5a5a').convertSRGBToLinear(); legs.setColorAt(li, c); li++; }
      });
      [torso, head, legs].forEach(function (m) { if (m) { m.castShadow = !noShadow; m.receiveShadow = !noShadow; p.add(m); } });
    }
    function seats(p, list, colA, colB) {
      if (!list.length) return;
      var dummy = new THREE.Object3D(), seat = new THREE.InstancedMesh(new THREE.BoxGeometry(0.44, 0.1, 0.4), M('#ffffff', { roughness: 0.55 }), list.length), back = new THREE.InstancedMesh(new THREE.BoxGeometry(0.44, 0.38, 0.06), M('#ffffff', { roughness: 0.55 }), list.length), c = new THREE.Color();
      list.forEach(function (q, i) {
        var s = Math.sin(q.ry || 0), co = Math.cos(q.ry || 0);
        dummy.rotation.set(0, q.ry || 0, 0);
        dummy.position.set(q.x, q.y + 0.42, q.z); dummy.updateMatrix(); seat.setMatrixAt(i, dummy.matrix);
        dummy.position.set(q.x + s * 0.2, q.y + 0.66, q.z + co * 0.2); dummy.updateMatrix(); back.setMatrixAt(i, dummy.matrix);
        c.set(q.alt ? colB : colA).convertSRGBToLinear(); seat.setColorAt(i, c); back.setColorAt(i, c);
      });
      seat.receiveShadow = back.receiveShadow = true; seat.castShadow = back.castShadow = true; p.add(seat); p.add(back);
    }
    return { THREE: THREE, col: col, M: M, sh: sh, box: box, cyl: cyl, bar: bar, netMat: netMat, plane: plane, textCanvas: textCanvas, tex: tex, people: people, seats: seats };
  }

  /* ----- une tribune : avant à z = 0, gradins vers +z, public tourné vers -z ----- */
  function stand(K, parent, o) {
    var THREE = K.THREE, g = new THREE.Group(); parent.add(g);
    var len = o.len, rows = o.rows, dz = o.depth || 0.8, rise = o.rise || 0.4, base = o.base == null ? 1.1 : o.base, R = rng(o.seed || 5);
    var cc = o.dark ? '#2b313a' : '#b3b1aa', concrete = K.M(cc, { roughness: 0.95, map: K.tex(groundCanvas(cc, 26, 3), [len / 4, 1]) });
    K.box(g, len, base, 0.3, concrete, 0, base / 2, 0.15);
    var seatL = [], ppl = [], lite = len * rows > 520, maxP = lite ? 650 : 1e9, pf = o.fill == null ? 0.35 : o.fill;
    if (lite) pf = Math.min(pf, maxP / (len / 0.52 * rows));
    var seatTex = null;
    if (lite) { // grandes tribunes : rangées de sièges dessinées (beaucoup plus léger pour le téléphone)
      var scv = document.createElement('canvas'); scv.width = 64; scv.height = 32; var sg = scv.getContext('2d'); sg.fillStyle = o.dark ? '#262c34' : '#9d9b95'; sg.fillRect(0, 0, 64, 32); sg.fillStyle = o.seatA || NAVY; roundRect(sg, 4, 2, 56, 26, 6); sg.fill(); sg.fillStyle = 'rgba(255,255,255,.12)'; sg.fillRect(8, 4, 48, 5);
      seatTex = K.tex(scv, [len / 0.52, 1]);
    }
    for (var i = 0; i < rows; i++) {
      var top = base + rise * (i + 1), zc = 0.3 + dz * (i + 0.5);
      K.box(g, len, top, dz, concrete, 0, top / 2, zc);
      if (lite) { var strip = K.box(g, len - 0.6, 0.42, 0.42, new THREE.MeshStandardMaterial({ map: seatTex, roughness: 0.6 }), 0, top + 0.21, zc + 0.12); strip.castShadow = false; }
      for (var x = -len / 2 + 0.6; x < len / 2 - 0.4; x += 0.52) {
        if (o.aisle && Math.abs(((x + len / 2) % o.aisle) - o.aisle / 2) < 0.6) continue;
        if (!lite) seatL.push({ x: x, y: top, z: zc - 0.05, ry: 0, alt: o.pattern ? o.pattern(x, i) : false });
        if (R() < pf) ppl.push({ x: x, y: top + 0.32, z: zc - 0.02, ry: 0 });
      }
    }
    var D = 0.3 + dz * rows, H = base + rise * rows;
    K.seats(g, seatL, o.seatA || NAVY, o.seatB || GOLD); K.people(g, ppl, o.seed, lite);
    // murs de fond et joues latérales
    var wall = K.M(o.wall || (o.dark ? '#1b222b' : '#d9d7d0'), { roughness: 0.9 });
    K.box(g, len + 0.6, H + 2.6, 0.3, wall, 0, (H + 2.6) / 2, D + 0.15);
    var prof = new THREE.Shape(); prof.moveTo(0, 0); prof.lineTo(D + 0.3, 0); prof.lineTo(D + 0.3, H + 2.6); prof.lineTo(0, base + 0.9); prof.closePath();
    [-1, 1].forEach(function (s) { var cheek = K.sh(new THREE.Mesh(new THREE.ExtrudeGeometry(prof, { depth: 0.3, bevelEnabled: false }), wall)); cheek.rotation.y = -Math.PI / 2; cheek.position.set(s * (len / 2 + 0.15) + (s > 0 ? 0.15 : 0.15), 0, 0); g.add(cheek); });
    if (o.roof) {
      var rh = H + 3.4, steel = K.M(o.dark ? '#3b434d' : '#e4e6e8', { roughness: 0.45, metalness: 0.35 }), dark = K.M('#3a4048', { roughness: 0.6, metalness: 0.3 });
      for (var cx = -len / 2 + 0.4; cx <= len / 2 - 0.3; cx += Math.max(6, len / Math.round(len / 9))) { K.cyl(g, 0.16, 0.18, rh, steel, cx, rh / 2, D + 0.05); K.bar(g, [cx, rh - 0.2, D + 0.05], [cx, rh + 0.35, 0.6], 0.09, steel); }
      var roof = K.box(g, len + 1, 0.22, D + 1.6, steel, 0, rh + 0.2, D / 2 - 0.4); roof.rotation.x = 0.06;
      K.box(g, len + 1, 0.05, D + 1.5, dark, 0, rh + 0.06, D / 2 - 0.4).rotation.x = 0.06;
      var fascia = K.box(g, len + 1, 0.8, 0.12, [steel, steel, steel, steel, new THREE.MeshStandardMaterial({ map: K.tex(K.textCanvas(o.title || 'CASA BESPORTS', NAVY, GOLD, 2048, 128)), roughness: 0.6 }), steel], 0, rh + 0.1, -1.25);
      fascia.rotation.y = Math.PI;
      // soir de match : rampe de projecteurs LED sous le bord du toit (pas de pylônes)
      if (o.leds) { var led = K.box(g, len - 0.4, 0.14, 0.5, o.leds, 0, rh - 0.38, -0.95); led.castShadow = false; led.receiveShadow = false; }
    }
    g.userData.depth = D + 0.3; g.userData.height = H;
    return g;
  }
  function mast(K, parent, x, z, h, tx, tz, lamps) {
    var THREE = K.THREE, steel = K.M('#aeb4ba', { roughness: 0.5, metalness: 0.55 });
    K.cyl(parent, 0.22, 0.42, h, steel, x, h / 2, z, 10);
    var head = new THREE.Group(); head.position.set(x, h + 0.9, z); parent.add(head);
    var frame = K.box(head, 4.2, 2.4, 0.25, steel, 0, 0, 0);
    var lampM = new THREE.MeshStandardMaterial({ color: K.col('#fffbe8'), emissive: K.col('#fff3cf'), emissiveIntensity: 0.15, roughness: 0.3 }); lamps.push(lampM);
    for (var i = 0; i < 4; i++) for (var j = 0; j < 3; j++) K.box(head, 0.8, 0.6, 0.18, lampM, -1.5 + i, -0.75 + j * 0.75, 0.2);
    head.lookAt(tx, 0, tz);
    return head;
  }
  function railing(K, parent, hw, hl, h) {
    var THREE = K.THREE, mat = K.M('#d7dce0', { roughness: 0.4, metalness: 0.6 }), pts = [], dummy = new THREE.Object3D();
    for (var x = -hw; x <= hw + 0.01; x += 2.5) { pts.push([x, -hl]); pts.push([x, hl]); }
    for (var z = -hl + 2.5; z < hl - 0.01; z += 2.5) { pts.push([-hw, z]); pts.push([hw, z]); }
    var posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.03, h, 6), mat, pts.length);
    pts.forEach(function (p, i) { dummy.position.set(p[0], h / 2, p[1]); dummy.updateMatrix(); posts.setMatrixAt(i, dummy.matrix); }); posts.castShadow = true; parent.add(posts);
    [[0, -hl, hw * 2, 0], [0, hl, hw * 2, 0], [-hw, 0, hl * 2, 1], [hw, 0, hl * 2, 1]].forEach(function (r) { var b = K.box(parent, r[3] ? 0.06 : r[2], 0.06, r[3] ? r[2] : 0.06, mat, r[0], h, r[1]); b.receiveShadow = false; });
  }
  function adBoards(K, parent, hw, hl, h, sides) {
    var THREE = K.THREE, c = document.createElement('canvas'); c.width = 1024; c.height = 64; var g = c.getContext('2d');
    for (var i = 0; i < 4; i++) { g.fillStyle = i % 2 ? NAVY : '#000000'; g.fillRect(i * 256, 0, 256, 64); g.fillStyle = i % 2 ? GOLD : '#ffffff'; g.font = '900 34px "League Spartan", "Arial Black", sans-serif'; g.textAlign = 'center'; g.fillText(i % 2 ? 'OlistO' : 'BE+', i * 256 + 128, 44); }
    var dark = K.M('#16191d');
    (sides || [[0, -hl, hw * 2, 0], [0, hl, hw * 2, Math.PI], [-hw, 0, hl * 2, Math.PI / 2], [hw, 0, hl * 2, -Math.PI / 2]]).forEach(function (b) {
      var t = K.tex(c, [Math.max(1, Math.round(b[2] / 12)), 1]); t.wrapT = THREE.ClampToEdgeWrapping;
      var face = new THREE.MeshStandardMaterial({ map: t, emissive: K.col('#ffffff'), emissiveMap: t, emissiveIntensity: 0.35, roughness: 0.5 });
      var m = K.box(parent, b[2], h, 0.12, [dark, dark, dark, dark, face, dark], b[0], h / 2, b[1]); m.rotation.y = b[3];
    });
  }
  function dugout(K, parent, x, z, ry) {
    var THREE = K.THREE, g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
    var glass = new THREE.MeshStandardMaterial({ color: K.col('#cfe3ee'), transparent: true, opacity: 0.32, roughness: 0.1, metalness: 0.1, side: THREE.DoubleSide });
    var frame = K.M('#2b3036', { metalness: 0.4, roughness: 0.5 });
    var shell = K.box(g, 6, 2.1, 1.5, glass, 0, 1.05, 0); shell.castShadow = false;
    K.box(g, 6.1, 0.08, 1.6, frame, 0, 2.12, 0); K.box(g, 5.6, 0.45, 0.45, K.M(NAVY), 0, 0.45, 0.45);
    for (var i = 0; i < 9; i++) K.box(g, 0.45, 0.12, 0.45, K.M(GOLD, { roughness: 0.5 }), -2.4 + i * 0.6, 0.72, 0.45);
  }
  // un but (football, hand, roller, water-polo) : ligne de but en z, filet vers l'extérieur (dir = ±1)
  function goal(K, parent, o) {
    var THREE = K.THREE, g = new THREE.Group(); g.position.set(0, o.y || 0, o.z); parent.add(g);
    var w = o.w, h = o.h, r = o.r || 0.06, d0 = o.d0 || 1.0, d1 = o.d1 || 2.0, s = o.dir;
    var mat = o.stripe ? new THREE.MeshStandardMaterial({ map: K.tex(stripeCanvas(o.col || '#ffffff', o.stripe), [1, 1]), roughness: 0.4 }) : K.M(o.col || '#ffffff', { roughness: 0.35, metalness: o.metal ? 0.3 : 0 });
    var post = o.square ? function (x) { var m = K.box(g, r * 2, h + r, r * 2, mat, x, (h + r) / 2, 0); if (o.stripe) { m.material = mat.clone(); m.material.map = mat.map.clone(); m.material.map.repeat.set(1, (h + r) / 0.2 / 2); m.material.map.needsUpdate = true; } } : function (x) { K.cyl(g, r, r, h + r, mat, x, (h + r) / 2, 0, 12); };
    post(-w / 2 - r); post(w / 2 + r);
    if (o.square) { var cb = K.box(g, w + 4 * r, r * 2, r * 2, mat, 0, h + r, 0); if (o.stripe) { cb.material = mat.clone(); cb.material.map = mat.map.clone(); cb.material.map.rotation = Math.PI / 2; cb.material.map.repeat.set(1, (w + 4 * r) / 0.2 / 2); cb.material.map.needsUpdate = true; } }
    else { var bar = K.cyl(g, r, r, w + 4 * r, mat, 0, h + r, 0, 12); bar.rotation.z = Math.PI / 2; }
    var net = K.netMat([w / 0.12, h / 0.12], o.netCol), nets = new THREE.Group(); g.add(nets);
    var back = new THREE.Mesh(new THREE.PlaneGeometry(w, Math.hypot(h, d1 - d0)), net); back.position.set(0, h / 2, s * (d0 + d1) / 2); back.rotation.x = -s * Math.atan2(d1 - d0, h); nets.add(back);
    var top = new THREE.Mesh(new THREE.PlaneGeometry(w, d0), K.netMat([w / 0.12, d0 / 0.12], o.netCol)); top.rotation.x = -Math.PI / 2; top.position.set(0, h, s * d0 / 2); nets.add(top);
    var side = new THREE.Shape(); side.moveTo(0, 0); side.lineTo(d1, 0); side.lineTo(d0, h); side.lineTo(0, h); side.closePath();
    [-1, 1].forEach(function (k) { var m = new THREE.Mesh(new THREE.ShapeGeometry(side), K.netMat([d1 / 0.12, h / 0.12], o.netCol)); m.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; m.position.set(k * w / 2, 0, 0); nets.add(m); });
    // support arrière
    var sup = K.M('#d0d4d8', { metalness: 0.5, roughness: 0.4 }); K.bar(g, [-w / 2, 0.02, s * d1], [w / 2, 0.02, s * d1], 0.025, sup);
    return g;
  }
  function stripeCanvas(c1, c2) { var c = document.createElement('canvas'); c.width = 8; c.height = 64; var g = c.getContext('2d'); g.fillStyle = c1; g.fillRect(0, 0, 8, 32); g.fillStyle = c2; g.fillRect(0, 32, 8, 32); return c; }
  function rugbyPosts(K, parent, z, padCol) {
    var white = K.M('#ffffff', { roughness: 0.35 }), pad = K.M(padCol, { roughness: 0.8 });
    [-2.8, 2.8].forEach(function (x) { K.cyl(parent, 0.08, 0.1, 13, white, x, 6.5, z); K.box(parent, 0.65, 2, 0.65, pad, x, 1, z); });
    var cb = K.cyl(parent, 0.07, 0.07, 5.6, white, 0, 3, z); cb.rotation.z = Math.PI / 2;
  }
  function basketHoop(K, parent, s, L) {
    var THREE = K.THREE, g = new THREE.Group(); parent.add(g);
    var zb = s * (L / 2 - 1.2), zr = s * (L / 2 - 1.575), pad = K.M(NAVY), steel = K.M('#2a2f35', { metalness: 0.5, roughness: 0.4 });
    K.box(g, 1.3, 1.1, 2.2, pad, 0, 0.55, s * (L / 2 + 2.6));
    K.bar(g, [0, 1.1, s * (L / 2 + 2.2)], [0, 3.9, s * (L / 2 + 0.6)], 0.09, steel); K.bar(g, [0, 3.9, s * (L / 2 + 0.6)], [0, 3.45, zb + s * 0.1], 0.07, steel);
    var bc = document.createElement('canvas'); bc.width = 360; bc.height = 210; var bg = bc.getContext('2d'); bg.strokeStyle = '#fff'; bg.lineWidth = 10; bg.strokeRect(5, 5, 350, 200); bg.strokeRect(120, 90, 120, 90);
    var glass = new THREE.MeshStandardMaterial({ color: K.col('#dbe8ef'), map: K.tex(bc), transparent: true, opacity: 0.55, roughness: 0.05, metalness: 0.1 });
    var board = K.box(g, 1.8, 1.05, 0.03, glass, 0, 2.9 + 0.525, zb); board.castShadow = false;
    var ring = K.sh(new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.01, 8, 28), K.M('#e0601a', { metalness: 0.4, roughness: 0.4 }))); ring.rotation.x = Math.PI / 2; ring.position.set(0, 3.05, zr); g.add(ring);
    var net = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.15, 0.42, 16, 3, true), K.netMat([12, 4])); net.position.set(0, 3.05 - 0.21, zr); g.add(net);
  }
  function netLine(K, parent, width, top, height, postX, postH, opt) {
    var THREE = K.THREE, white = K.M('#ffffff', { roughness: 0.6 });
    var net = new THREE.Mesh(new THREE.PlaneGeometry(width, height), K.netMat([width / 0.1, height / 0.1], '#202428')); net.position.set(0, top - height / 2, 0); parent.add(net);
    K.box(parent, width, 0.07, 0.02, white, 0, top - 0.035, 0);
    [-1, 1].forEach(function (s) { K.cyl(parent, 0.04, 0.04, postH, K.M(opt && opt.postCol || '#d9dde1', { metalness: 0.5, roughness: 0.35 }), s * postX, postH / 2, 0); });
  }
  function hallShell(K, parent, o) {
    var THREE = K.THREE, g = new THREE.Group(); g.position.set(o.cx || 0, 0, 0); parent.add(g);
    var Lh = o.len, Wh = o.wid, H = o.h, t = 0.35;
    var cc = document.createElement('canvas'); cc.width = 64; cc.height = 64; var cg = cc.getContext('2d'); cg.fillStyle = o.clad || '#cfd6dc'; cg.fillRect(0, 0, 64, 64); cg.fillStyle = 'rgba(0,0,0,.12)'; for (var i = 0; i < 64; i += 8) cg.fillRect(i, 0, 2, 64);
    var clad = new THREE.MeshStandardMaterial({ map: K.tex(cc, [Lh / 2, H / 2]), roughness: 0.6, metalness: 0.2 }), cladZ = new THREE.MeshStandardMaterial({ map: K.tex(cc, [Wh / 2, H / 2]), roughness: 0.6, metalness: 0.2 });
    var inner = K.M(o.inner || '#f1f2ee', { roughness: 0.9 }), cap = K.M('#30353b', { roughness: 0.7 }), padM = K.M(o.pad || '#1f4fa0', { roughness: 0.8 });
    [[0, -Wh / 2, Lh + t, 1], [0, Wh / 2, Lh + t, 1], [-Lh / 2, 0, Wh, 0], [Lh / 2, 0, Wh, 0]].forEach(function (w) {
      var along = w[3]; var mats = along ? [w[1] > 0 ? clad : inner, w[1] > 0 ? inner : clad, cap, inner, inner, inner] : [inner, inner, cap, inner, w[0] > 0 ? cladZ : inner, w[0] > 0 ? inner : cladZ];
      // les murs suivent le grand côté de la salle (axe z du terrain)
      K.box(g, along ? t : w[2], H, along ? w[2] : t, mats, w[1], H / 2, w[0]);
      var inset = w[1] > 0 || w[0] > 0 ? -1 : 1; K.box(g, along ? 0.05 : w[2] - 0.8, 2, along ? w[2] - 0.8 : 0.05, padM, along ? w[1] + inset * (t / 2 + 0.03) : 0, (o.floorY || 0) + 1, along ? 0 : w[0] + inset * (t / 2 + 0.03));
    });
    if (!o.noFloor) K.plane(g, Wh, Lh, K.M(o.floor || '#2c3138', { roughness: 0.75 }), 0, (o.floorY || 0) + 0.015, 0, -Math.PI / 2);
    return g;
  }

  /* ----- un joueur ou une joueuse (taille 1, mise à l'échelle ensuite) ----- */
  // joueur réaliste (en mètres, puis mis à l'échelle) : silhouette d'athlète, genoux et coudes, maillot floqué dans le dos, chaussettes hautes, crampons
  function buildPlayer(K, opts) {
    var THREE = K.THREE, g = new THREE.Group(), fem = opts.gender === 'f', st = opts.style || 0;
    var M = function (c, r) { return K.M(c, { roughness: r || 0.78 }); };
    var skin = K.M(opts.skin, { roughness: 0.55 }), shirt = M(opts.shirt, 0.7), shorts = M(opts.shorts, 0.7), sock = M(opts.sock || opts.shirt, 0.85), trimM = M(opts.trim || '#ffffff', 0.6), boot = K.M(st % 3 === 0 ? '#111111' : st % 3 === 1 ? '#f2f2f2' : '#1f3a8a', { roughness: 0.4 }), hair = M(opts.hair, 0.9);
    var gear = opts.gear, y0 = opts.swim ? -0.42 : 0, V3 = function (x, y, z) { return new THREE.Vector3(x, y, z || 0); };
    function add(m) { K.sh(m); g.add(m); return m; }
    function seg(a, b, ra, rb, mat) { var d = b.clone().sub(a), m = add(new THREE.Mesh(new THREE.CylinderGeometry(rb, ra, d.length(), 14), mat)); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); return m; }
    function ball(r, mat, p, sc) { var m = add(new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat)); m.position.copy(p); if (sc) m.scale.set(sc[0], sc[1], sc[2]); return m; }
    function lathe(prof, mat, depth, y) { var m = add(new THREE.Mesh(new THREE.LatheGeometry(prof.map(function (q) { return new THREE.Vector2(q[0], q[1]); }), 24), mat)); m.scale.z = depth; m.position.y = y || 0; return m; }
    var shW = fem ? 0.106 : 0.12, hipW = fem ? 0.108 : 0.1, lx = fem ? 0.048 : 0.052;
    if (!opts.swim) {
      [-1, 1].forEach(function (s) {
        var hipP = V3(s * lx, 0.5, 0), knee = V3(s * (lx - 0.004), 0.285, 0.012), ank = V3(s * (lx - 0.006), 0.055, -0.004);
        // cuisse et mollet galbés
        seg(hipP, knee, fem ? 0.056 : 0.058, 0.037, skin); ball(0.037, skin, knee);
        var calf = lathe([[0.001, 0], [0.022, 0.01], [0.026, 0.05], [0.036, 0.15], [0.039, 0.19], [0.035, 0.235], [0.001, 0.24]], gear === 'athle' ? skin : sock, 1, 0); calf.position.set(ank.x, ank.y - 0.005, ank.z + 0.004);
        if (gear !== 'athle' && gear !== 'tennis') { var band = add(new THREE.Mesh(new THREE.CylinderGeometry(0.039, 0.039, 0.022, 14), trimM)); band.position.set(ank.x, 0.255, ank.z + 0.004); }
        if (gear === 'tennis') { var ts = add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.027, 0.06, 12), M('#f4f4f2'))); ts.position.set(ank.x, 0.07, ank.z); }
        if (gear === 'roller') { // patin à roues alignées
          K.box(g, 0.085, 0.1, 0.17, boot, s * lx, 0.08, 0.02);
          for (var w = 0; w < 4; w++) { var wh = K.cyl(g, 0.024, 0.024, 0.02, K.M('#f2b33d', { roughness: 0.5 }), s * lx, 0.024, -0.045 + w * 0.042, 10); wh.rotation.z = Math.PI / 2; }
        } else { // chaussure profilée + semelle
          ball(0.034, boot, V3(s * lx, 0.03, 0.03), [0.85, 0.62, 1.95]);
          K.box(g, 0.058, 0.012, 0.16, K.M(gear === 'athle' ? '#f2b33d' : '#1a1a1a', { roughness: 0.6 }), s * lx, 0.006, 0.03);
          var sw = add(new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.012, 0.06), trimM)); sw.position.set(s * (lx + 0.029), 0.032, 0.03);
        }
      });
      // short (deux jambes + bassin)
      lathe([[0.001, 0.47], [hipW - 0.01, 0.48], [hipW, 0.53], [hipW - 0.006, 0.595], [0.001, 0.6]], shorts, 0.66, 0);
      [-1, 1].forEach(function (s) { seg(V3(s * lx, 0.52, 0), V3(s * (lx + 0.004), 0.42, 0.006), 0.06, 0.057, shorts); seg(V3(s * (lx + 0.004), 0.428, 0.006), V3(s * (lx + 0.004), 0.42, 0.006), 0.058, 0.058, trimM); });
    }
    // buste : taille fine, poitrine et épaules (aplati devant-derrière)
    var tor = fem ? [[0.001, 0.555], [0.104, 0.56], [0.094, 0.64], [0.1, 0.7], [0.112, 0.755], [0.104, 0.81], [shW, 0.838], [0.09, 0.862], [0.055, 0.88], [0.001, 0.884]]
      : [[0.001, 0.555], [0.1, 0.56], [0.097, 0.63], [0.108, 0.7], [0.124, 0.77], [0.124, 0.815], [shW, 0.842], [0.095, 0.866], [0.058, 0.882], [0.001, 0.886]];
    var torso = lathe(tor, gear === 'athle' && fem ? M(opts.shirt) : shirt, 0.6, y0);
    var col = add(new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.008, 6, 20), trimM)); col.rotation.x = Math.PI / 2; col.position.y = y0 + 0.875; col.scale.y = 0.75;
    // numéro dans le dos (et petit numéro devant)
    if (opts.num != null && !opts.swim) {
      var nc = document.createElement('canvas'); nc.width = nc.height = 128; var ng = nc.getContext('2d'); ng.fillStyle = opts.trim || '#ffffff'; ng.font = '800 92px "League Spartan", "Arial Black", sans-serif'; ng.textAlign = 'center'; ng.textBaseline = 'middle'; ng.fillText(String(opts.num), 64, 70);
      var nm = new THREE.MeshStandardMaterial({ map: K.tex(nc), transparent: true, roughness: 0.7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
      var back = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.13), nm); back.position.set(0, y0 + 0.74, -0.074); back.rotation.y = Math.PI; g.add(back);
      var front = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.05), nm); front.position.set(0.045, y0 + 0.78, 0.079); front.rotation.x = -0.12; g.add(front);
    }
    if (gear === 'athle') { var bib = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.09), K.M('#ffffff')); bib.position.set(0, y0 + 0.7, 0.068); g.add(bib); }
    // bras : épaule, manche courte, coude, avant-bras, main
    var rightHand = null;
    [-1, 1].forEach(function (s) {
      var sho = V3(s * (shW + 0.006), y0 + 0.825, 0);
      ball(0.034, opts.swim || gear === 'athle' ? skin : shirt, sho, [1, 1, 0.95]);
      if (opts.swim && s > 0) { // bras levé, comme pour appeler le ballon
        var el = V3(sho.x + 0.03, y0 + 1.0, 0.01), wr = V3(sho.x + 0.04, y0 + 1.16, 0.02);
        seg(sho, el, 0.036, 0.03, skin); ball(0.03, skin, el); seg(el, wr, 0.03, 0.022, skin); ball(0.026, skin, V3(wr.x, wr.y + 0.035, wr.z), [0.8, 1.3, 0.55]); return;
      }
      var elb = V3(s * (shW + 0.034), y0 + 0.66, -0.012), wri = V3(s * (shW + 0.05), y0 + 0.51, 0.03);
      seg(sho, elb, 0.034, 0.028, skin); ball(0.03, skin, elb); seg(elb, wri, 0.029, 0.021, skin);
      if (!opts.swim && gear !== 'athle') { var sl = seg(sho, sho.clone().lerp(elb, 0.48), 0.046, 0.041, shirt); var cuff = seg(sho.clone().lerp(elb, 0.44), sho.clone().lerp(elb, 0.5), 0.042, 0.042, trimM); }
      var hand = ball(0.026, skin, V3(wri.x, wri.y - 0.04, wri.z + 0.004), [0.75, 1.35, 0.55]);
      if (s > 0) rightHand = hand.position.clone();
      if (s < 0 && opts.captain) { var cb = add(new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.009, 8, 18), K.M('#f2b33d', { roughness: 0.5 }))); cb.rotation.x = Math.PI / 2; cb.position.copy(sho.clone().lerp(elb, 0.38)); }
    });
    // cou et tête (mâchoire, nez, oreilles, yeux, sourcils)
    seg(V3(0, y0 + 0.855, 0), V3(0, y0 + 0.915, 0.006), 0.03, 0.027, skin);
    var hy = y0 + 0.968;
    ball(0.062, skin, V3(0, hy, 0), [0.92, 1.12, 1.04]);
    ball(0.04, skin, V3(0, hy - 0.034, 0.012), [1, 0.85, 1]);
    var nose = add(new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.028, 4), skin)); nose.position.set(0, hy - 0.006, 0.064); nose.rotation.x = Math.PI / 2 + 0.5;
    [-1, 1].forEach(function (s) {
      ball(0.014, skin, V3(s * 0.057, hy - 0.004, -0.002), [0.45, 1, 0.8]);
      var eye = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 8, 6), K.M('#1b1410', { roughness: 0.25 })); eye.position.set(s * 0.022, hy + 0.008, 0.056); g.add(eye);
      var brow = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.005, 0.006), hair); brow.position.set(s * 0.022, hy + 0.021, 0.059); brow.rotation.z = s * -0.12; g.add(brow);
    });
    var mouth = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.0035, 0.004), K.M('#7a3b33')); mouth.position.set(0, hy - 0.035, 0.06); g.add(mouth);
    if (opts.cap) { // bonnet de water-polo et protège-oreilles
      var capm = add(new THREE.Mesh(new THREE.SphereGeometry(0.068, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), M(opts.cap))); capm.position.y = hy + 0.008; capm.scale.set(0.94, 1.1, 1.06);
      [-1, 1].forEach(function (s) { ball(0.022, M('#ffffff'), V3(s * 0.06, hy - 0.004, 0), [0.5, 1, 1]); });
    } else if (gear === 'roller') {
      var helm = add(new THREE.Mesh(new THREE.SphereGeometry(0.074, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), K.M(opts.trim, { roughness: 0.35 }))); helm.position.y = hy + 0.01; helm.scale.set(0.95, 1.08, 1.08);
      var visor = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.045, 16, 1, true, -0.9, 1.8), new THREE.MeshStandardMaterial({ color: K.col('#cfe6f5'), transparent: true, opacity: 0.4, side: THREE.DoubleSide })); visor.position.set(0, hy - 0.01, 0); g.add(visor);
    } else { // coupes variées
      var cut = st % 4, hc = add(new THREE.Mesh(new THREE.SphereGeometry(0.066, 18, 12, 0, Math.PI * 2, 0, Math.PI * (fem ? 0.6 : 0.5)), hair));
      hc.position.set(0, hy + 0.012, -0.006); hc.rotation.x = -0.2; hc.scale.set(0.95, 1.1, 1.08);
      if (!fem && cut === 1) { hc.scale.set(1.12, 1.25, 1.18); } // coupe volumineuse
      if (!fem && cut === 2) { var top = ball(0.05, hair, V3(0, hy + 0.05, 0.005), [1, 0.55, 1.1]); } // dessus plus long
      if (!fem && cut === 3) hc.scale.set(0.93, 1.04, 1.04); // coupe rase
      if (fem) {
        ball(0.06, hair, V3(0, hy + 0.0, -0.022), [1, 1.05, 0.9]);
        if (st % 2) { var pt = ball(0.03, hair, V3(0, hy - 0.035, -0.075), [0.8, 2.2, 0.8]); pt.rotation.x = 0.35; }
        else ball(0.034, hair, V3(0, hy + 0.06, -0.05));
        var band = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.006, 6, 22), trimM); band.rotation.x = Math.PI / 2 - 0.25; band.position.y = hy + 0.03; g.add(band);
      }
    }
    if (rightHand && gear === 'roller') { var stick = K.M('#1b1b1b', { roughness: 0.5 }); K.bar(g, [rightHand.x, rightHand.y, 0.02], [0.28, 0.03, 0.36], 0.012, stick); K.box(g, 0.05, 0.05, 0.2, stick, 0.3, 0.03, 0.45); }
    if (rightHand && gear === 'tennis') {
      var frameM = K.M('#e8e8e8', { roughness: 0.35, metalness: 0.3 }); K.bar(g, [rightHand.x, rightHand.y, 0.02], [rightHand.x + 0.05, rightHand.y + 0.17, 0.08], 0.014, K.M('#222222'));
      var rk = new THREE.Group(); rk.position.set(rightHand.x + 0.09, rightHand.y + 0.32, 0.11); rk.rotation.set(-0.3, 0, -0.25); g.add(rk);
      var fr = K.sh(new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 6, 24), frameM)); fr.scale.set(0.8, 1.15, 1); rk.add(fr);
      var str = new THREE.Mesh(new THREE.CircleGeometry(0.1, 20), new THREE.MeshStandardMaterial({ color: K.col('#f4f4ea'), transparent: true, opacity: 0.35, side: THREE.DoubleSide })); str.scale.set(0.8, 1.15, 1); rk.add(str);
    }
    return g;
  }

  /* ----- le ballon (ou la balle, le palet, le poids) : origine au point de contact avec le sol, rayon en mètres ----- */
  var BALLS = { foot: { r: 0.11, label: 'Ballon de football (taille 5)' }, rugby: { r: 0.095, label: 'Ballon ovale (taille 5)' }, basket: { r: 0.12, label: 'Ballon de basket (taille 7)' }, hand: { r: 0.095, label: 'Ballon de handball (taille 3)' },
    volley: { r: 0.105, label: 'Ballon de volley' }, wp: { r: 0.11, label: 'Ballon de water-polo' }, tennis: { r: 0.0335, label: 'Balle de tennis' }, palet: { r: 0.038, label: 'Palet de roller hockey' }, poids: { r: 0.062, label: 'Poids (7,26 kg chez les hommes)' } };
  function ballTexture(type) {
    var c = document.createElement('canvas'); c.width = 512; c.height = 256; var g = c.getContext('2d');
    function wave(col, lw, y0, amp, per, ph) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); for (var x = 0; x <= 512; x += 4) { var y = y0 + amp * Math.sin((x / 512) * Math.PI * 2 * per + (ph || 0)); if (x) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); }
    if (type === 'basket') { g.fillStyle = '#d4651f'; g.fillRect(0, 0, 512, 256); noise(g, 512, 256, 40, 2); g.strokeStyle = '#1a1a1a'; g.lineWidth = 5; [0, 256].forEach(function (x) { g.beginPath(); g.moveTo(x + 2, 0); g.lineTo(x + 2, 256); g.stroke(); }); wave('#1a1a1a', 5, 128, 0, 1); wave('#1a1a1a', 5, 128, 80, 2, Math.PI / 2); }
    else if (type === 'volley') { var cols = ['#f4c430', '#1f4fa0', '#ffffff']; for (var i = 0; i < 9; i++) { g.fillStyle = cols[i % 3]; g.beginPath(); for (var x = 0; x <= 512; x += 8) { var y = i * 28.4 + 14 * Math.sin(x / 512 * Math.PI * 4); if (x) g.lineTo(x, y); else g.moveTo(x, y); } for (x = 512; x >= 0; x -= 8) g.lineTo(x, (i + 1) * 28.4 + 14 * Math.sin(x / 512 * Math.PI * 4)); g.closePath(); g.fill(); } noise(g, 512, 256, 10, 4); }
    else if (type === 'hand') { g.fillStyle = '#f6f6f2'; g.fillRect(0, 0, 512, 256); wave('#1f4fa0', 26, 90, 40, 2); wave('#f2c230', 18, 170, 36, 2, 1.4); wave('#c81e3a', 8, 128, 60, 1, 0.6); noise(g, 512, 256, 16, 6); }
    else if (type === 'wp') { g.fillStyle = '#f2cf2a'; g.fillRect(0, 0, 512, 256); wave('#1f4fa0', 14, 80, 40, 2); wave('#1f4fa0', 14, 176, 40, 2, Math.PI); noise(g, 512, 256, 30, 8); }
    else if (type === 'tennis') { g.fillStyle = '#cfe03a'; g.fillRect(0, 0, 512, 256); noise(g, 512, 256, 60, 9); wave('#f6f6ea', 8, 128, 70, 2); }
    else if (type === 'rugby') { g.fillStyle = '#f1efe8'; g.fillRect(0, 0, 512, 256); g.fillStyle = NAVY; g.fillRect(0, 40, 512, 18); g.fillRect(0, 198, 512, 18); g.fillStyle = GOLD; g.fillRect(0, 62, 512, 8); g.fillRect(0, 186, 512, 8); g.fillStyle = '#b8b2a4'; for (var s = 0; s < 4; s++) g.fillRect(s * 128, 0, 3, 256); noise(g, 512, 256, 24, 10); }
    return c;
  }
  function buildBall(K, type) {
    var THREE = K.THREE, def = BALLS[type] || BALLS.foot, r = def.r, g = new THREE.Group(), m;
    if (type === 'foot') {
      var geo = new THREE.IcosahedronGeometry(1, 2), pos = geo.attributes.position, phi = (1 + Math.sqrt(5)) / 2, V = [];
      [[-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0], [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi], [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]].forEach(function (v) { V.push(new THREE.Vector3().fromArray(v).normalize()); });
      var colors = new Float32Array(pos.count * 3), tmp = new THREE.Vector3(), white = K.col('#f4f4f2'), black = K.col('#141414');
      for (var t = 0; t < pos.count; t += 3) {
        var corner = false; for (var k = 0; k < 3 && !corner; k++) { tmp.fromBufferAttribute(pos, t + k); for (var q = 0; q < 12; q++) if (tmp.distanceTo(V[q]) < 0.01) { corner = true; break; } }
        for (k = 0; k < 3; k++) { var cc = corner ? black : white; colors.set([cc.r, cc.g, cc.b], (t + k) * 3); }
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3)); geo.setAttribute('normal', pos.clone());
      m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 })); m.scale.setScalar(r); m.position.y = r;
    } else if (type === 'rugby') {
      var pts = []; for (var i = 0; i <= 24; i++) { var yy = -1 + i / 12; pts.push(new THREE.Vector2(Math.max(0.001, Math.pow(1 - yy * yy, 0.62)), yy * 1.5)); }
      m = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), new THREE.MeshStandardMaterial({ map: K.tex(ballTexture('rugby')), roughness: 0.6 })); m.scale.setScalar(r); m.rotation.z = Math.PI / 2; m.position.y = r;
    } else if (type === 'palet') {
      m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.025, 24), K.M('#d23a1e', { roughness: 0.55 })); m.position.y = 0.0125;
    } else if (type === 'poids') {
      m = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), K.M('#8b8f94', { roughness: 0.32, metalness: 0.92 })); m.position.y = r;
    } else {
      m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 22), new THREE.MeshStandardMaterial({ map: K.tex(ballTexture(type)), roughness: type === 'tennis' ? 0.95 : 0.55 })); m.position.y = r;
    }
    K.sh(m); m.receiveShadow = false; g.add(m); g.userData.r = r;
    return g;
  }

  /* ----- le stade, la salle, la piscine ou le court autour du terrain (en mètres) ----- */
  function buildStadium(K, sp, o) {
    var THREE = K.THREE, V = new THREE.Group(), W = sp.wid, L = sp.len, mg = sp.mg, res = { group: V, lamps: [], masts: [], y0: 0, ticks: [] };
    var sc = surfaceCanvas(sp, { surface: o.surface });
    var bump = new THREE.CanvasTexture(bumpCanvas(3)); bump.anisotropy = 8; bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.repeat.set(sc.Wm / 1.5, sc.Hm / 1.5);
    var grassy = sp.kind === 'stade' || (sp.id === 'tennis' && o.surface === 'gazon'), clay = sp.id === 'tennis' && o.surface === 'terre';
    var surfMat = new THREE.MeshStandardMaterial({ map: K.tex(sc.canvas), bumpMap: bump, bumpScale: grassy || clay ? 0.008 : 0.002, roughness: grassy || clay ? 0.96 : sp.id === 'basket' ? 0.38 : 0.6, metalness: 0 });
    var path = 3, kitA = o.kit[1], kitB = o.kit[2];
    function surface(y) { var m = K.plane(V, sc.Wm, sc.Hm, surfMat, 0, y, 0, -Math.PI / 2); m.receiveShadow = true; return m; }
    var isl = !!o.island; // terrain posé sur une île : pas de tribunes, de murs ni de grillages (le décor vient de buildIsland)
    if (sp.kind === 'stade') {
      surface(0.04);
      var padW = W + 2 * mg + 2 * path, padL = L + 2 * mg + 2 * path;
      if (!isl) K.plane(V, padW, padL, K.M('#9a9a96', { map: K.tex(groundCanvas('#9a9a96', 26, 2), [padW / 6, padL / 6]), roughness: 0.95 }), 0, 0.025, 0, -Math.PI / 2);
      var grand = o.style === 'grand', hw = W / 2 + mg, hl = L / 2 + mg, rows = grand ? 14 : sp.track ? 10 : 7;
      if (isl) { /* décor de l'île */ } else if (!grand) {
        railing(K, V, hw - 0.4, hl - 0.4, 1.1);
        var st1 = stand(K, V, { len: Math.min(L * (sp.track ? 0.55 : 0.5), sp.track ? 90 : 60), rows: rows, roof: true, fill: 0.32, seed: 3, title: o.title });
        st1.rotation.y = Math.PI / 2; st1.position.set(hw + path, 0, 0);
        adBoards(K, V, hw, hl, 0.8, [[hw - 0.75, 0, L * 0.7, -Math.PI / 2], [-(hw - 0.75), 0, L * 0.7, Math.PI / 2]]);
        var spect = [], R = rng(17); for (var z = -hl + 3; z < hl - 3; z += 0.9) if (R() < 0.35) spect.push({ x: -(hw + 0.4 + R() * 0.8), y: 0.03, z: z + R() * 0.4, ry: 0, stand: true });
        for (var x = -hw + 4; x < hw - 4; x += 1.1) if (R() < 0.15) spect.push({ x: x, y: 0.03, z: -(hl + 0.5 + R()), ry: 0, stand: true });
        K.people(V, spect, 21);
        if (sp.id === 'football' || sp.id === 'rugby') { dugout(K, V, hw - mg * 0.45, -6.5, Math.PI / 2); dugout(K, V, hw - mg * 0.45, 6.5, Math.PI / 2); }
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { var mx = q[0] * (hw + path + (q[0] > 0 ? (st1.userData.depth + 2) : 1.5)), mz = q[1] * L * 0.3; res.masts.push(mast(K, V, mx, mz, sp.track ? 26 : 19, 0, 0, res.lamps)); });
      } else {
        var depth = 0;
        [[hw + path, 0, L + 2 * mg, Math.PI / 2], [-(hw + path), 0, L + 2 * mg, -Math.PI / 2], [0, hl + path, W + 2 * mg, 0], [0, -(hl + path), W + 2 * mg, Math.PI]].forEach(function (s, i) {
          var g = stand(K, V, { len: s[2], rows: rows, roof: true, fill: 0.78, seed: 7 + i, aisle: 12, title: o.title, dark: !!o.soir, leds: o.leds, seatA: o.soir ? '#16324a' : o.clair ? '#10283a' : null, seatB: o.soir ? '#7a5a1e' : o.clair ? '#f2b33d' : null, pattern: function (x, r) { return (r + Math.floor((x + 200) / 6)) % 5 === 0; } });
          g.rotation.y = s[3]; g.position.set(s[0], 0, s[1]); depth = g.userData.depth;
        });
        var bigPad = K.plane(V, padW + 2 * depth + 6, padL + 2 * depth + 6, K.M(o.soir ? '#23292f' : o.clair ? '#b9c6c6' : '#8c8d8a', { roughness: 0.95 }), 0, 0.02, 0, -Math.PI / 2);
        adBoards(K, V, hw - 1, hl - 1, 0.9);
        if (!o.soir && !o.noMasts) [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { res.masts.push(mast(K, V, q[0] * (hw + path + depth + 2), q[1] * (hl + path + depth + 2), 36, 0, 0, res.lamps)); });
        res.roofH = 1.1 + 0.4 * rows + 3.4; res.standD = depth;
      }
      if (sp.id === 'football') { goal(K, V, { z: -L / 2, dir: -1, w: 7.32, h: 2.44 }); goal(K, V, { z: L / 2, dir: 1, w: 7.32, h: 2.44 }); }
      if (sp.track) { goal(K, V, { z: -50, dir: -1, w: 7.32, h: 2.44 }); goal(K, V, { z: 50, dir: 1, w: 7.32, h: 2.44 });
        var cage = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 7, 20, 1, true, Math.PI * 0.2, Math.PI * 1.6), K.netMat([30, 30], '#d8d8d8')); cage.position.set(0, 3.5, -(TR.S / 2 + TR.R * 0.55)); V.add(cage);
        K.cyl(V, 0.06, 0.06, 7, K.M('#c0c4c8'), 3.6 * Math.sin(Math.PI * 0.2), 3.5, -(TR.S / 2 + TR.R * 0.55) + 3.6 * Math.cos(Math.PI * 0.2)); K.cyl(V, 0.06, 0.06, 7, K.M('#c0c4c8'), -3.6 * Math.sin(Math.PI * 0.2), 3.5, -(TR.S / 2 + TR.R * 0.55) + 3.6 * Math.cos(Math.PI * 0.2));
      }
      if (sp.id === 'rugby') { rugbyPosts(K, V, -(L / 2 - 10), kitA); rugbyPosts(K, V, L / 2 - 10, kitA); }
      res.foot = { hw: hw + path + (grand ? depth : 8) + 2, hl: hl + path + (grand ? depth : 2) + 2 };
      res.extent = Math.max(hw, hl) + path + (grand ? 30 : 16);
      res.spots = true;
    } else if (sp.kind === 'tennis') {
      surface(0.04);
      var fw = W / 2 + mg, fl = L / 2 + mg;
      if (!isl) K.plane(V, fw * 2 + 3, fl * 2 + 3, K.M('#8f8f8a', { roughness: 0.95 }), 0, 0.02, 0, -Math.PI / 2);
      var fc = document.createElement('canvas'); fc.width = fc.height = 64; var fg = fc.getContext('2d'); fg.strokeStyle = '#3a4a3a'; fg.lineWidth = 3; fg.beginPath(); fg.moveTo(0, 32); fg.lineTo(32, 0); fg.lineTo(64, 32); fg.lineTo(32, 64); fg.closePath(); fg.stroke();
      var fenceM = function (len) { var t = new THREE.CanvasTexture(fc); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(len / 0.12, 3.6 / 0.12); return new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, color: K.col('#556655') }); };
      var wind = K.M('#1f4a33', { roughness: 0.9, side: THREE.DoubleSide });
      if (!isl) [[0, -fl, fw * 2, 0], [0, fl, fw * 2, 0], [-fw, 0, fl * 2, Math.PI / 2], [fw, 0, fl * 2, Math.PI / 2]].forEach(function (f) {
        var p = K.plane(V, f[2], 3.6, fenceM(f[2]), f[0], 1.8, f[1], 0, f[3]); var wsc = K.plane(V, f[2], 2, wind, f[0] * 0.999, 1.05, f[1] * 0.999, 0, f[3]); wsc.castShadow = true;
        for (var t = -f[2] / 2; t <= f[2] / 2 + 0.01; t += 3) K.cyl(V, 0.035, 0.035, 3.7, K.M('#3a4a3a', { metalness: 0.4 }), f[3] ? f[0] : f[0] + t, 1.85, f[3] ? f[1] + t : f[1], 6);
      });
      netLine(K, V, 10.97 + 1.83, 1.0, 0.95, 6.4, 1.07, { postCol: '#2e5d3e' });
      var chair = new THREE.Group(); chair.position.set(7.3, 0, 0); V.add(chair); var cm = K.M('#2e5d3e', { roughness: 0.6 });
      [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]].forEach(function (q) { K.cyl(chair, 0.03, 0.03, 1.9, cm, q[0], 0.95, q[1], 6); });
      K.box(chair, 0.7, 0.08, 0.7, cm, 0, 1.9, 0); K.box(chair, 0.7, 0.6, 0.06, cm, 0.32, 2.2, 0).rotation.y = Math.PI / 2; K.box(chair, 0.06, 0.6, 0.7, cm, 0.34, 2.2, 0);
      [-2.5, 2.5].forEach(function (z) { K.box(V, 0.45, 0.45, 1.6, K.M(NAVY), 7.6, 0.25, z); });
      if (!isl) [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { res.masts.push(mast(K, V, q[0] * (fw + 1.2), q[1] * (fl - 4), 10, 0, 0, res.lamps)); res.masts[res.masts.length - 1].scale.setScalar(0.5); });
      res.foot = { hw: fw + 2, hl: fl + 2 }; res.extent = Math.max(fw, fl) + 8; res.spots = true;
    } else { // salle couverte ou piscine (vue en coupe, comme une maquette d'architecte)
      var pool = sp.kind === 'piscine', FY = pool ? 2 : 0, osm = o.osm || {};
      var Lh = Math.max(osm.len || 0, L + 2 * mg + (pool ? 10 : 8)), Wh = Math.max(osm.wid || 0, W + 2 * mg + (pool ? 13 : 10));
      Lh = Math.min(Lh, L + 2 * mg + 40); Wh = Math.min(Wh, W + 2 * mg + 30);
      var cx = -(W / 2 + mg + 1.5) + Wh / 2;
      if (!isl) hallShell(K, V, { len: Lh, wid: Wh, h: FY + 5.5, cx: cx, floor: pool ? '#d8d2c4' : '#3a3f47', floorY: FY, pad: sp.id === 'hand' ? '#e57c25' : '#1f4fa0', noFloor: pool });
      if (!isl) { var bl = stand(K, V, { len: Math.min(L + 2 * mg, Lh - 4), rows: 6, roof: false, base: 0.45, rise: 0.36, depth: 0.78, fill: 0.45, seed: 9, seatA: sp.id === 'hand' ? '#e57c25' : '#1f4fa0', seatB: GOLD });
      bl.rotation.y = Math.PI / 2; bl.position.set(W / 2 + mg + 1.2, FY, 0); }
      if (!pool) surface(0.035);
      if (sp.id === 'basket') { basketHoop(K, V, -1, L); basketHoop(K, V, 1, L); }
      if (sp.id === 'hand') { goal(K, V, { z: -L / 2, dir: -1, w: 3, h: 2, r: 0.04, square: true, stripe: '#d0202e', d0: 0.8, d1: 1.0 }); goal(K, V, { z: L / 2, dir: 1, w: 3, h: 2, r: 0.04, square: true, stripe: '#d0202e', d0: 0.8, d1: 1.0 }); }
      if (sp.id === 'volley') {
        var net = new THREE.Group(); V.add(net);
        netLine(K, net, W + 1.0, 2.43, 1.0, W / 2 + 1, 2.55, { postCol: '#d9dde1' });
        [-1, 1].forEach(function (s) { var a = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.8, 6), new THREE.MeshStandardMaterial({ map: K.tex(stripeCanvas('#ffffff', '#d0202e'), [1, 9]) })); a.position.set(s * W / 2, 2.43 - 0.1, 0); net.add(a); });
        var ref = new THREE.Group(); ref.position.set(-(W / 2 + 1.4), 0, 0); V.add(ref); K.box(ref, 0.7, 1.5, 0.7, K.M('#d9dde1', { metalness: 0.4 }), 0, 0.75, 0); K.box(ref, 0.8, 0.06, 0.8, K.M('#2b3036'), 0, 1.53, 0);
      }
      if (sp.rink) {
        var ring = function (wx, lz, r, hole) { var s = new THREE.Shape(); var x0 = -wx / 2, z0 = -lz / 2; s.moveTo(x0 + r, z0); s.lineTo(x0 + wx - r, z0); s.absarc(x0 + wx - r, z0 + r, r, -Math.PI / 2, 0, false); s.lineTo(x0 + wx, z0 + lz - r); s.absarc(x0 + wx - r, z0 + lz - r, r, 0, Math.PI / 2, false); s.lineTo(x0 + r, z0 + lz); s.absarc(x0 + r, z0 + lz - r, r, Math.PI / 2, Math.PI, false); s.lineTo(x0, z0 + r); s.absarc(x0 + r, z0 + r, r, Math.PI, Math.PI * 1.5, false); return s; };
        var outer = ring(W + 0.3, L + 0.3, 4.15), inner = ring(W, L, 4); outer.holes.push(inner);
        var boards = K.sh(new THREE.Mesh(new THREE.ExtrudeGeometry(outer, { depth: 1.0, bevelEnabled: false, curveSegments: 16 }), K.M('#f4f4f2', { roughness: 0.45 }))); boards.rotation.x = -Math.PI / 2; V.add(boards);
        var kick = K.sh(new THREE.Mesh(new THREE.ExtrudeGeometry(outer, { depth: 0.2, bevelEnabled: false, curveSegments: 16 }), K.M(GOLD, { roughness: 0.45 }))); kick.rotation.x = -Math.PI / 2; kick.scale.set(1.002, 1.002, 1); kick.position.y = 0.001; V.add(kick);
        var plexi = new THREE.MeshStandardMaterial({ color: K.col('#dfeef7'), transparent: true, opacity: 0.22, roughness: 0.05, side: THREE.DoubleSide });
        [-1, 1].forEach(function (s) { var pm = K.box(V, W - 8, 1.2, 0.03, plexi, 0, 1.6, s * (L / 2 + 0.15)); pm.castShadow = false; });
        goal(K, V, { z: -(L / 2 - 4), dir: -1, w: 1.83, h: 1.22, r: 0.03, col: '#c8282e', d0: 0.45, d1: 1.0, metal: true });
        goal(K, V, { z: L / 2 - 4, dir: 1, w: 1.83, h: 1.22, r: 0.03, col: '#c8282e', d0: 0.45, d1: 1.0, metal: true });
      }
      if (pool) {
        var Wp = W + 2 * mg, Lp = L + 2 * mg;
        var deck = new THREE.Shape(); deck.moveTo(cx - Wh / 2, -Lh / 2); deck.lineTo(cx + Wh / 2, -Lh / 2); deck.lineTo(cx + Wh / 2, Lh / 2); deck.lineTo(cx - Wh / 2, Lh / 2); deck.closePath();
        var hole = new THREE.Path(); hole.moveTo(-Wp / 2, -Lp / 2); hole.lineTo(-Wp / 2, Lp / 2); hole.lineTo(Wp / 2, Lp / 2); hole.lineTo(Wp / 2, -Lp / 2); hole.closePath(); deck.holes.push(hole);
        var tc = document.createElement('canvas'); tc.width = tc.height = 64; var tg = tc.getContext('2d'); tg.fillStyle = '#ddd6c8'; tg.fillRect(0, 0, 64, 64); tg.strokeStyle = 'rgba(0,0,0,.15)'; tg.lineWidth = 2; tg.strokeRect(0, 0, 64, 64); noise(tg, 64, 64, 14, 2);
        var deckM = new THREE.MeshStandardMaterial({ map: K.tex(tc, [1, 1]), roughness: 0.5 }); deckM.map.repeat.set(2, 2);
        if (!isl) { var dm = new THREE.Mesh(new THREE.ShapeGeometry(deck), deckM); dm.rotation.x = -Math.PI / 2; dm.position.y = FY; dm.receiveShadow = true; V.add(dm); }
        surface(0.1);
        var tiles = document.createElement('canvas'); tiles.width = tiles.height = 64; var tl = tiles.getContext('2d'); tl.fillStyle = '#6fbfe0'; tl.fillRect(0, 0, 64, 64); tl.strokeStyle = 'rgba(30,70,100,.35)'; tl.lineWidth = 2; tl.strokeRect(0, 0, 64, 64);
        [[0, -Lp / 2, Wp, 0], [0, Lp / 2, Wp, Math.PI], [-Wp / 2, 0, Lp, Math.PI / 2], [Wp / 2, 0, Lp, -Math.PI / 2]].forEach(function (w) { var t = K.tex(tiles, [w[2] / 0.25, FY / 0.25]); K.plane(V, w[2], FY - 0.1, new THREE.MeshStandardMaterial({ map: t, roughness: 0.3 }), w[0], (FY + 0.1) / 2, w[1], 0, w[3]); });
        var wc = document.createElement('canvas'); wc.width = wc.height = 256; var wg = wc.getContext('2d'); wg.fillStyle = '#2f93c8'; wg.fillRect(0, 0, 256, 256); var WR = rng(4);
        for (var k = 0; k < 160; k++) { wg.strokeStyle = 'rgba(255,255,255,' + (0.06 + WR() * 0.12) + ')'; wg.lineWidth = 1 + WR() * 2; wg.beginPath(); var x0 = WR() * 256, y0 = WR() * 256; wg.moveTo(x0, y0); wg.bezierCurveTo(x0 + 10, y0 - 8, x0 + 22, y0 + 8, x0 + 34, y0); wg.stroke(); }
        var wt = K.tex(wc, [Wp / 4, Lp / 4]);
        var water = new THREE.Mesh(new THREE.PlaneGeometry(Wp, Lp), new THREE.MeshStandardMaterial({ map: wt, transparent: true, opacity: 0.55, roughness: 0.04, metalness: 0.15 })); water.rotation.x = -Math.PI / 2; water.position.y = FY - 0.15; water.receiveShadow = true; V.add(water);
        res.ticks.push(function (t) { wt.offset.set(Math.sin(t / 4000) * 0.05, t / 30000); });
        goal(K, V, { z: -L / 2, dir: -1, w: 3, h: 0.9, r: 0.04, y: FY - 0.15, d0: 0.3, d1: 0.55 }); goal(K, V, { z: L / 2, dir: 1, w: 3, h: 0.9, r: 0.04, y: FY - 0.15, d0: 0.3, d1: 0.55 });
        var buoys = []; [-W / 2, W / 2].forEach(function (x) { for (var bz = -L / 2; bz <= L / 2 + 0.01; bz += 0.5) { var dd = L / 2 - Math.abs(bz); buoys.push([x, bz, dd <= 2 ? '#d0202e' : dd <= 5 ? '#f2c230' : Math.abs(bz) < 0.3 ? '#ffffff' : '#2a6fd0']); } });
        var bm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 8, 6), K.M('#ffffff', { roughness: 0.4 }), buoys.length), du = new THREE.Object3D(), bc = new THREE.Color();
        buoys.forEach(function (b, i) { du.position.set(b[0], FY - 0.15, b[1]); du.updateMatrix(); bm.setMatrixAt(i, du.matrix); bc.set(b[2]).convertSRGBToLinear(); bm.setColorAt(i, bc); }); V.add(bm);
        res.y0 = FY - 0.15;
      }
      res.foot = { hw: Wh / 2 + Math.abs(cx) + 1, hl: Lh / 2 + 1 }; res.extent = Math.max(Wh / 2 + Math.abs(cx), Lh / 2) + 8; res.indoor = !isl; res.hallAxis = { len: Lh, wid: Wh };
    }
    return res;
  }

  function dispose(o) { if (!o) return; o.traverse(function (n) { if (n.geometry) n.geometry.dispose(); var m = n.material; if (m) (Array.isArray(m) ? m : [m]).forEach(function (x) { ['map', 'alphaMap', 'bumpMap', 'emissiveMap'].forEach(function (k) { if (x[k]) x[k].dispose(); }); x.dispose(); }); }); }

  /* ---------- Ciel, soleil, projecteurs ---------- */
  /* ---------- Le terrain sur une île au milieu de la mer (toutes disciplines) ----------
     Rocher gris taillé, parvis clair autour du terrain, bosquet d'arbres sur la pointe, deux vestiaires blancs,
     eau turquoise sur le haut-fond qui plonge vers le bleu profond, un bateau qui fait le tour. Tout est en mètres. */
  // flotteurs bleus du ponton (cubes en plastique vus de dessus), 1 motif = 1 m
  function floatCanvas() {
    var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'); g.fillStyle = '#123f86'; g.fillRect(0, 0, 64, 64);
    [[2, 2], [34, 2], [2, 34], [34, 34]].forEach(function (q) { g.fillStyle = '#1f5fd0'; roundRect(g, q[0], q[1], 28, 28, 6); g.fill(); g.fillStyle = 'rgba(255,255,255,.18)'; roundRect(g, q[0] + 4, q[1] + 4, 20, 8, 3); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(q[0] + 14, q[1] + 16, 3, 0, 6.3); g.fill(); });
    return c;
  }
  function buildIsland(K, sp, o) {
    var THREE = K.THREE, res = buildStadium(K, sp, Object.assign({}, o, { island: true })), V = res.group;
    var pool = sp.kind === 'piscine', big = sp.kind === 'stade', T = pool ? 2 : 0, R = rng(31), pont = o.decor === 'ponton';
    var ax = sp.wid / 2 + sp.mg, az = sp.len / 2 + sp.mg;
    if (sp.kind === 'tennis') { ax = Math.max(ax, 8.4); }
    if (sp.id === 'volley') ax = Math.max(ax, sp.wid / 2 + 2.4);
    var apr = big ? 7 : Math.max(3, Math.min(5.5, sp.len * 0.13)), Ax = ax + apr, Az = az + apr;
    var rim = big ? 10 : 4.5, Bm = big ? 30 : 9, ys = T - (pont ? 0.55 : big ? 2.4 : 1.3);
    if (pont) { rim = 0.6; Bm = 0; }
    var thT = Math.atan2(-1, -0.32); // la pointe boisée : derrière un but, un peu sur la gauche
    function angD(a, b) { var d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }
    function rOf(th) {
      var c = Math.abs(Math.cos(th)), s = Math.abs(Math.sin(th)), n = 5, bx = Ax + rim, bz = Az + rim;
      var r = 1 / Math.pow(Math.pow(c / bx, n) + Math.pow(s / bz, n), 1 / n);
      var dt = angD(th, thT); r += Bm * Math.exp(-(dt * dt) / 0.12);
      return r + (pont ? 0 : rim * 0.28 * (Math.sin(5 * th + 1) + 0.6 * Math.sin(11 * th + 2.3) + 0.35 * Math.sin(23 * th + 0.4)));
    }
    var N = 200, outline = [];
    for (var i = 0; i < N; i++) { var th = i / N * Math.PI * 2, r = rOf(th); outline.push([Math.cos(th) * r, Math.sin(th) * r]); }
    function noise3(x, y, z) { return Math.sin(x * 0.31 + y * 0.53 + 1.3) * Math.sin(z * 0.27 - x * 0.11 + 0.7) + 0.5 * Math.sin(x * 0.73 + z * 0.61 + 2.1) * Math.sin(y * 0.9 + z * 0.43) + 0.25 * Math.sin(x * 1.7 - z * 1.3 + y * 2.1); }
    function hash(x, y, z) { var h = Math.sin(Math.round(x * 10) * 12.9898 + Math.round(y * 10) * 78.233 + Math.round(z * 10) * 37.719) * 43758.5453; return h - Math.floor(h); }

    if (!pont) { // le rocher (extrusion du contour, bords biseautés puis taillés au hasard)
    var shp = new THREE.Shape(); outline.forEach(function (p, k) { if (k) shp.lineTo(p[0], -p[1]); else shp.moveTo(p[0], -p[1]); }); shp.closePath();
    var bt = big ? 1.6 : 0.8, bs = rim * 0.45, Hr = (T - 0.25) - (ys - 4) - 2 * bt;
    var rg = new THREE.ExtrudeGeometry(shp, { depth: Hr, bevelEnabled: true, bevelThickness: bt, bevelSize: bs, bevelSegments: 3, steps: 2, curveSegments: 4 });
    if (rg.index) rg = rg.toNonIndexed();
    var pa = rg.attributes.position, cols = new Float32Array(pa.count * 3), top = Hr + bt, amp = big ? 1 : 0.5;
    for (var v = 0; v < pa.count; v++) {
      var x = pa.getX(v), y = pa.getY(v), z = pa.getZ(v), hgt = (z + bt) / (Hr + 2 * bt); // 0 en bas, 1 en haut
      var nz = noise3(x * 0.5, y * 0.5, z * 0.8), hh = hash(x, y, z), len = Math.hypot(x, y) || 1;
      var push = (nz * 0.6 + (hh - 0.5) * 0.8) * rim * 0.22 * (hgt < 0.98 ? 1 : 0.4);
      x += x / len * push; y += y / len * push;
      if (z > top - 0.01) z -= Math.abs(nz) * amp * 0.9 + hh * amp * 0.5; else z += (hh - 0.5) * amp * 1.2;
      pa.setXYZ(v, x, y, z);
      var wy = (ys - 4) + bt + z, wet = wy < ys + 0.5 ? 1 : 0, g = 0.16 + nz * 0.03 + (hh - 0.5) * 0.06 + hgt * 0.06;
      if (wet) { cols[v * 3] = g * 0.55; cols[v * 3 + 1] = g * 0.6; cols[v * 3 + 2] = g * 0.52; } else { cols[v * 3] = g * 1.0; cols[v * 3 + 1] = g * 0.98; cols[v * 3 + 2] = g * 0.94; }
    }
    rg.setAttribute('color', new THREE.BufferAttribute(cols, 3)); rg.computeVertexNormals();
    var rock = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, metalness: 0 }));
    rock.rotation.x = -Math.PI / 2; rock.position.y = ys - 4 + bt; rock.castShadow = true; rock.receiveShadow = true; V.add(rock);

    // gros blocs éboulés au pied du rocher, à fleur d'eau
    var nb = big ? 90 : 40, bg = new THREE.IcosahedronGeometry(1, 0), bmat = new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.95 });
    var blocks = new THREE.InstancedMesh(bg, bmat, nb), du = new THREE.Object3D(), bc = new THREE.Color();
    for (var b = 0; b < nb; b++) {
      var tb = R() * Math.PI * 2, rr = rOf(tb) + bs * (0.4 + R() * 0.9), s1 = (big ? 0.7 : 0.35) + R() * (big ? 1.8 : 0.8);
      du.position.set(Math.cos(tb) * rr, ys + (R() - 0.6) * s1, Math.sin(tb) * rr); du.rotation.set(R() * 3, R() * 3, R() * 3); du.scale.set(s1 * (0.8 + R() * 0.6), s1 * (0.6 + R() * 0.5), s1 * (0.8 + R() * 0.6)); du.updateMatrix();
      blocks.setMatrixAt(b, du.matrix); var gg = 0.12 + R() * 0.08; bc.setRGB(gg, gg * 0.99, gg * 0.95); blocks.setColorAt(b, bc);
    }
    blocks.castShadow = true; blocks.receiveShadow = true; V.add(blocks);
    }

    // le parvis en béton clair autour du terrain (troué par le bassin pour la piscine)
    function rrect(hx, hz, rc) { var s = new THREE.Shape(); s.moveTo(-hx + rc, -hz); s.lineTo(hx - rc, -hz); s.quadraticCurveTo(hx, -hz, hx, -hz + rc); s.lineTo(hx, hz - rc); s.quadraticCurveTo(hx, hz, hx - rc, hz); s.lineTo(-hx + rc, hz); s.quadraticCurveTo(-hx, hz, -hx, hz - rc); s.lineTo(-hx, -hz + rc); s.quadraticCurveTo(-hx, -hz, -hx + rc, -hz); return s; }
    var ap = rrect(Ax, Az, apr * 0.5);
    if (pool) { var hole = new THREE.Path(); hole.moveTo(-ax, -az); hole.lineTo(-ax, az); hole.lineTo(ax, az); hole.lineTo(ax, -az); hole.closePath(); ap.holes.push(hole); }
    var apT = pont ? K.tex(floatCanvas(), [Ax / 1.0, Az / 1.0]) : K.tex(groundCanvas('#e4e2dc', 9, 5), [Ax / 5, Az / 5]), apD = pont ? 1.1 : 0.5;
    if (pont) apT.repeat.set(1 / 1.0, 1 / 1.0); // ShapeGeometry : UV en mètres
    var apron = new THREE.Mesh(new THREE.ExtrudeGeometry(ap, { depth: apD, bevelEnabled: false, curveSegments: 6 }), new THREE.MeshStandardMaterial({ map: apT, roughness: pont ? 0.5 : 0.85 }));
    apron.rotation.x = -Math.PI / 2; apron.position.y = T + (pool ? 0 : 0.015) - apD; apron.receiveShadow = true; apron.castShadow = true; V.add(apron);
    if (pont) { // passerelle flottante jusqu'au quai, barques à longue queue amarrées, pitons calcaires au loin
      var fm = new THREE.MeshStandardMaterial({ map: K.tex(floatCanvas(), [1, 1]), roughness: 0.5 }), wW = big ? 4 : 2.2, wL = big ? 34 : 14;
      var walk = new THREE.Mesh(new THREE.BoxGeometry(wW, apD, wL), fm); walk.material.map.repeat.set(wW, wL); walk.position.set(-ax * 0.35, T + 0.015 - apD / 2, Az + wL / 2); K.sh(walk); V.add(walk);
      var deck2 = K.sh(new THREE.Mesh(new THREE.BoxGeometry(wW * 3, 0.4, wW * 2.2), K.M('#c9b48e', { roughness: 0.8, map: K.tex(groundCanvas('#c9b48e', 20, 8), [2, 2]) }))); deck2.position.set(-ax * 0.35, T - 0.1, Az + wL + wW); V.add(deck2);
      var longtail = function (x, z, ry, roofC) {
        var b = new THREE.Group(); b.position.set(x, ys, z); b.rotation.y = ry; V.add(b); var hs2 = new THREE.Shape();
        hs2.moveTo(0, 6); hs2.quadraticCurveTo(0.9, 3, 0.85, -1); hs2.lineTo(0.7, -5.5); hs2.lineTo(-0.7, -5.5); hs2.lineTo(-0.85, -1); hs2.quadraticCurveTo(-0.9, 3, 0, 6);
        var h2 = K.sh(new THREE.Mesh(new THREE.ExtrudeGeometry(hs2, { depth: 0.75, bevelEnabled: false }), K.M('#6b4a2e', { roughness: 0.75 }))); h2.rotation.x = -Math.PI / 2; h2.position.y = -0.25; b.add(h2);
        K.box(b, 1.5, 0.12, 9, K.M(['#d0473e', '#2a7fd0', '#e0a92a'][Math.floor(R() * 3)]), 0, 0.42, 0.3);
        var bow = K.sh(K.cyl(b, 0.08, 0.16, 2.2, K.M('#5a3d26'), 0, 1.1, -6.2, 6)); bow.rotation.x = -0.5;
        if (roofC) { [-1, 1].forEach(function (q) { [-3, 3].forEach(function (zz) { K.cyl(b, 0.04, 0.04, 1.5, K.M('#5a3d26'), q * 0.7, 1.2, zz, 6); }); }); K.sh(K.box(b, 1.9, 0.1, 8, K.M(roofC, { roughness: 0.8 }), 0, 2.0, 0)); }
        b.scale.setScalar(big ? 1 : 0.6); res.ticks.push(function (t) { b.position.y = ys + Math.sin(t / 800 + x) * 0.05; }); return b;
      };
      longtail(-ax * 0.35 + wW * 1.6, Az + wL * 0.45, 0.05, null); longtail(-ax * 0.35 + wW * 2.9, Az + wL * 0.55, -0.04, null); longtail(-ax * 0.35 + wW * 4.2, Az + wL * 0.6, 0.08, null);
      longtail(ax * 0.2, -(Az + (big ? 9 : 5)), Math.PI / 2 + 0.02, '#e07a3a');
      // pitons calcaires couverts de végétation, au loin dans la brume
      var rockM = new THREE.MeshStandardMaterial({ color: K.col('#3c5a3a'), flatShading: true, roughness: 0.95 }), Lm = sp.len;
      [[-1.6, -4.2, 1.5, 1.9], [-0.9, -5.2, 1.0, 1.1], [1.4, -4.6, 1.3, 1.5], [2.6, -3.4, 0.8, 0.9], [-3.0, -2.8, 0.9, 0.8], [0.4, -6.4, 0.7, 0.6]].forEach(function (k, i) {
        var prof = []; for (var j = 0; j <= 12; j++) { var tt = j / 12; prof.push(new THREE.Vector2(Math.max(0.02, Math.pow(1 - tt, 0.42) * (0.42 + 0.05 * Math.sin(tt * 7 + i)) * (tt > 0.85 ? 0.85 : 1)), tt)); }
        var mg2 = new THREE.LatheGeometry(prof, 14); var mp = mg2.attributes.position;
        for (var v2 = 0; v2 < mp.count; v2++) { var hn2 = Math.sin(mp.getX(v2) * 13 + mp.getY(v2) * 7 + i) * 0.04; mp.setX(v2, mp.getX(v2) * (1 + hn2)); mp.setZ(v2, mp.getZ(v2) * (1 - hn2)); }
        mg2.computeVertexNormals(); var mt = new THREE.Mesh(mg2, rockM); mt.scale.set(k[2] * Lm * 0.5, k[3] * Lm * 1.9, k[2] * Lm * 0.45); mt.position.set(k[0] * Lm, ys - 1, k[1] * Lm); V.add(mt);
      });
      var mang = K.M('#4b6a35', { roughness: 0.95 }); [[-2.2, -3.6, 3.2], [1.6, -3.9, 3.6]].forEach(function (k) { var mm = new THREE.Mesh(new THREE.BoxGeometry(k[2] * sp.len * 0.5, sp.len * 0.04, sp.len * 0.25), mang); mm.position.set(k[0] * sp.len, ys + sp.len * 0.015, k[1] * sp.len); V.add(mm); });
    }
    // petit muret blanc au bord du parvis
    var curbM = K.M('#f3f2ee', { roughness: 0.7 });
    if (!pont) [[0, -Az, Ax * 2 - apr, 0], [0, Az, Ax * 2 - apr, 0], [-Ax, 0, Az * 2 - apr, 1], [Ax, 0, Az * 2 - apr, 1]].forEach(function (c) { K.box(V, c[3] ? 0.25 : c[2], 0.35, c[3] ? c[2] : 0.25, curbM, c[0], T + 0.17, c[1]); });

    // bosquet sur la pointe (troncs + feuillages facettés)
    var greens = ['#3d6a34', '#4c7a3a', '#2f5a2e', '#5b8842', '#41723a'].map(function (c) { return K.M(c, { flatShading: true, roughness: 0.9 }); }), trunkM = K.M('#5b4636', { roughness: 0.9 });
    var leafG = new THREE.IcosahedronGeometry(1, 1), nt = pont ? 0 : big ? 22 : 8, placed = 0, tries = 0;
    while (placed < nt && tries++ < 400) {
      var ta = thT + (R() - 0.5) * (big ? 0.7 : 0.9), tr = rOf(ta) - bs * 0.2 - R() * (Bm + rim * 0.6), tx = Math.cos(ta) * tr, tz = Math.sin(ta) * tr;
      if (Math.abs(tx) < Ax + 1.2 && Math.abs(tz) < Az + 1.2) continue;
      var th2 = (big ? 6 : 4.5) + R() * (big ? 5 : 3), tree = new THREE.Group(); tree.position.set(tx, T - 0.4, tz); V.add(tree);
      K.sh(K.cyl(tree, 0.14 * th2 / 7, 0.24 * th2 / 7, th2 * 0.55, trunkM, 0, th2 * 0.27, 0, 6));
      for (var f = 0; f < 3; f++) { var lf = K.sh(new THREE.Mesh(leafG, greens[Math.floor(R() * greens.length)])); var ls = th2 * (0.24 + R() * 0.1); lf.scale.set(ls, ls * 0.85, ls); lf.position.set((R() - 0.5) * th2 * 0.25, th2 * (0.62 + f * 0.1), (R() - 0.5) * th2 * 0.25); lf.rotation.set(R(), R(), R()); tree.add(lf); }
      placed++;
    }
    // quelques buissons sur le rocher
    for (var k = 0; k < (pont ? 0 : big ? 26 : 10); k++) {
      var ka = R() * Math.PI * 2, kr = rOf(ka) - R() * rim * 0.7, kx = Math.cos(ka) * kr, kz = Math.sin(ka) * kr; if (Math.abs(kx) < Ax + 0.6 && Math.abs(kz) < Az + 0.6) continue;
      var bu = K.sh(new THREE.Mesh(leafG, greens[k % greens.length])), bsz = (big ? 1.2 : 0.6) + R() * (big ? 1.4 : 0.6); bu.scale.set(bsz, bsz * 0.55, bsz); bu.position.set(kx, T - 0.5, kz); V.add(bu);
    }
    // deux vestiaires blancs au coin du parvis, côté arbres
    var sc2 = big ? 1 : 0.72, white = K.M('#f7f7f4', { roughness: 0.6 }), roofM = K.M('#c9ccd0', { roughness: 0.5, metalness: 0.2 }), dark = K.M('#2c3238', { roughness: 0.4 }), glass = K.M('#7fa4bf', { roughness: 0.1, metalness: 0.3 });
    for (var c = 0; c < (pont ? 0 : 2); c++) {
      var cab = new THREE.Group(); cab.position.set(-ax + 2.2 * sc2 + c * 4.4 * sc2, T, -(az + apr * 0.52)); cab.scale.setScalar(sc2); V.add(cab);
      K.sh(K.box(cab, 3.4, 2.6, 2.4, white, 0, 1.3, 0)); K.sh(K.box(cab, 3.7, 0.18, 2.7, roofM, 0, 2.68, 0));
      K.box(cab, 0.9, 1.9, 0.04, dark, -0.8, 0.95, 1.21); K.box(cab, 1.1, 0.6, 0.04, glass, 0.75, 1.6, 1.21);
    }
    // projecteurs aux 4 coins du parvis (allumés la nuit : terrain sans zone d'ombre)

    // le bateau qui fait lentement le tour de l'île
    var boat = new THREE.Group(); if (!pont) V.add(boat); var hs = new THREE.Shape();
    hs.moveTo(0, 3.2); hs.quadraticCurveTo(1.15, 1.6, 1.1, -0.2); hs.lineTo(1.0, -2.6); hs.lineTo(-1.0, -2.6); hs.lineTo(-1.1, -0.2); hs.quadraticCurveTo(-1.15, 1.6, 0, 3.2);
    var hull = K.sh(new THREE.Mesh(new THREE.ExtrudeGeometry(hs, { depth: 0.8, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 2 }), K.M('#fbfbfb', { roughness: 0.35 }))); hull.rotation.x = -Math.PI / 2; hull.position.y = -0.3; boat.add(hull);
    K.sh(K.box(boat, 1.3, 0.75, 1.5, K.M('#f2f2f2', { roughness: 0.4 }), 0, 0.85, 0.2)); K.box(boat, 1.32, 0.35, 0.05, dark, 0, 1.0, -0.56);
    var wc = document.createElement('canvas'); wc.width = 64; wc.height = 256; var wg = wc.getContext('2d'), grd = wg.createLinearGradient(0, 0, 0, 256); grd.addColorStop(0, 'rgba(255,255,255,.85)'); grd.addColorStop(1, 'rgba(255,255,255,0)'); wg.fillStyle = grd; wg.beginPath(); wg.moveTo(28, 0); wg.lineTo(36, 0); wg.lineTo(64, 256); wg.lineTo(0, 256); wg.closePath(); wg.fill();
    var wake = new THREE.Mesh(new THREE.PlaneGeometry(9, 26), new THREE.MeshBasicMaterial({ map: K.tex(wc), transparent: true, depthWrite: false, opacity: 0.8 })); wake.rotation.x = -Math.PI / 2; wake.position.set(0, -0.28, 14.5); boat.add(wake);
    var bsc = big ? 1 : 0.6; boat.scale.setScalar(bsc);
    var Rx = Ax + rim + Bm * 0.4 + (big ? 40 : 14), Rz = Az + rim + Bm + (big ? 40 : 14);
    res.ticks.push(function (t) { var a = 2.2 + t / 140000, vx = -Rx * Math.sin(a), vz = Rz * Math.cos(a); boat.position.set(Rx * Math.cos(a), ys + 0.12 + Math.sin(t / 650) * 0.06, Rz * Math.sin(a)); boat.rotation.set(0, Math.atan2(-vx, -vz), Math.sin(t / 900) * 0.04); });

    // la mer : haut-fond turquoise contre le rocher, puis bleu profond, écume et reflets du soleil
    var Rm = Math.max(Ax, Az) + rim + Bm + 90, dc = document.createElement('canvas'); dc.width = dc.height = 512; var dg = dc.getContext('2d'), pxm = 256 / Rm;
    dg.fillStyle = '#000'; dg.fillRect(0, 0, 512, 512); dg.lineJoin = 'round'; dg.strokeStyle = dg.fillStyle = '#fff';
    function poly() { dg.beginPath(); outline.forEach(function (p, k) { var X = (p[0] / Rm + 1) * 256, Y = (p[1] / Rm + 1) * 256; if (k) dg.lineTo(X, Y); else dg.moveTo(X, Y); }); dg.closePath(); }
    var steps = 48, span = 85; dg.globalAlpha = 1 / steps;
    for (var q = steps; q >= 1; q--) { poly(); dg.lineWidth = 2 * q * span / steps * pxm; dg.stroke(); }
    dg.globalAlpha = 1; poly(); dg.fill();
    // les couches se superposent (1-(1-a)^k) : on remet la valeur à l'échelle de la distance au rocher
    var im = dg.getImageData(0, 0, 512, 512), d8 = im.data, la = Math.log(1 - 1 / steps);
    for (var e = 0; e < d8.length; e += 4) { var cv = d8[e] / 255, sv = cv >= 0.999 ? 1 : Math.min(1, Math.log(1 - cv) / la / steps * 0.97); d8[e] = d8[e + 1] = d8[e + 2] = Math.round(sv * 255); }
    dg.putImageData(im, 0, 0);
    var dtex = new THREE.CanvasTexture(dc); dtex.flipY = false; dtex.minFilter = THREE.LinearFilter;
    var oU = { dmap: { value: dtex }, Rm: { value: Rm }, time: { value: 0 }, dim: { value: 1 }, glow: { value: 0 }, sunDir: { value: new THREE.Vector3(0.3, 0.8, 0.2).normalize() }, hor: { value: (o.sky && o.sky.hor && o.sky.hor.value) || new THREE.Color('#d3e3ef') }, fadeN: { value: 6 }, fadeF: { value: 40 },
      cD: { value: new THREE.Vector3(0.04, 0.24, 0.45) }, cM: { value: new THREE.Vector3(0.07, 0.45, 0.66) }, cT: { value: new THREE.Vector3(0.16, 0.68, 0.74) }, cS: { value: new THREE.Vector3(0.50, 0.86, 0.80) } };
    if (pont) { oU.cD.value.set(0.13, 0.2, 0.28); oU.cM.value.set(0.17, 0.25, 0.33); oU.cT.value.set(0.2, 0.29, 0.36); oU.cS.value.set(0.25, 0.34, 0.4); }
    var ocean = new THREE.Mesh(new THREE.PlaneGeometry(sp.len * 90, sp.len * 90, 1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: oU, toneMapped: false, fog: false,
      vertexShader: 'varying vec3 vL; varying vec3 vW; void main(){ vL = position; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: [
        'uniform sampler2D dmap; uniform float Rm; uniform float time; uniform float dim; uniform float glow; uniform vec3 sunDir; uniform vec3 hor; uniform float fadeN; uniform float fadeF; uniform vec3 cD; uniform vec3 cM; uniform vec3 cT; uniform vec3 cS; varying vec3 vL; varying vec3 vW;',
        'void main(){',
        ' vec2 p = vL.xz; vec2 uv = (p / Rm + 1.0) * 0.5; float s = 0.0; if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) s = texture2D(dmap, uv).r;',
        ' float t = time * 0.001;',
        ' float w1 = sin(p.x * 0.21 + t * 1.1) + sin((p.x + p.y) * 0.13 - t * 0.8) + sin(p.y * 0.37 + t * 1.6) * 0.5 + sin((p.x * 0.8 - p.y) * 0.9 + t * 2.3) * 0.25;',
        ' float w2 = cos(p.y * 0.23 - t * 0.9) + cos((p.x - p.y) * 0.17 + t * 1.2) + cos(p.x * 0.41 - t * 1.7) * 0.5 + cos((p.y * 0.7 + p.x) * 1.1 - t * 2.1) * 0.25;',
        ' vec3 n = normalize(vec3(w1 * 0.06, 1.0, w2 * 0.06));',
        ' vec3 deep = cD, mid = cM, teal = cT, shal = cS;',
        ' vec3 col = mix(deep, mid, smoothstep(0.0, 0.35, s)); col = mix(col, teal, smoothstep(0.35, 0.75, s)); col = mix(col, shal, smoothstep(0.78, 0.95, s));',
        ' float ripple = sin(s * 140.0 - t * 2.0 + w1) * 0.5 + 0.5; col += vec3(0.05) * ripple * smoothstep(0.8, 0.97, s);',
        ' float foam = smoothstep(0.955, 0.985, s) * (0.55 + 0.45 * sin(p.x * 1.3 + p.y * 0.9 + t * 3.0 + w2 * 2.0));',
        ' col = mix(col, vec3(0.97, 0.99, 1.0), clamp(foam, 0.0, 1.0));',
        ' vec3 V = normalize(cameraPosition - vW); float fr = pow(1.0 - max(dot(V, n), 0.0), 4.0); col = mix(col, hor, fr * 0.55);',
        ' float sp = pow(max(dot(reflect(-V, n), normalize(sunDir)), 0.0), 90.0); col += vec3(1.0, 0.97, 0.9) * sp * 0.9 * dim;',
        ' col *= dim; col += glow * pow(s, 3.0) * vec3(0.10, 0.36, 0.42);',
        ' float fd = length(vW - cameraPosition); col = mix(col, hor, smoothstep(fadeN, fadeF, fd) * (0.6 + 0.4 * dim));',
        ' gl_FragColor = vec4(col, 1.0);',
        '}'].join('\n') }));
    ocean.position.y = ys; ocean.renderOrder = -5; ocean.receiveShadow = false; V.add(ocean);
    res.ticks.push(function (t) { oU.time.value = t % 1e7; });
    res.setPhase = function (phase, sunPos) { oU.dim.value = phase === 'nuit' ? 0.3 : phase === 'crepuscule' ? 0.55 : phase === 'dore' ? 0.88 : 1; oU.glow.value = phase === 'nuit' ? 1 : phase === 'crepuscule' ? 0.5 : 0; if (sunPos) oU.sunDir.value.copy(sunPos).normalize(); };
    res.island = true; res.indoor = false;
    var reach = Math.max.apply(null, outline.map(function (p) { return Math.hypot(p[0], p[1]); }));
    res.extent = reach + 6; res.foot = null;
    return res;
  }

  /* ---------- Autres décors au choix : parc d'automne, terrain de quartier au coucher du soleil, arène, maquette ---------- */
  function plinth(K, V, Ax, Az, hole, top, depth, mat) { // dalle rectangulaire (trouée pour un bassin)
    var THREE = K.THREE, s = new THREE.Shape(); s.moveTo(-Ax, -Az); s.lineTo(Ax, -Az); s.lineTo(Ax, Az); s.lineTo(-Ax, Az); s.closePath();
    if (hole) { var h = new THREE.Path(); h.moveTo(-hole[0], -hole[1]); h.lineTo(-hole[0], hole[1]); h.lineTo(hole[0], hole[1]); h.lineTo(hole[0], -hole[1]); h.closePath(); s.holes.push(h); }
    var m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: depth, bevelEnabled: false }), mat); m.rotation.x = -Math.PI / 2; m.position.y = top - depth; m.receiveShadow = true; m.castShadow = true; V.add(m); return m;
  }
  function treeAt(K, V, x, y, z, h, mats, trunkM, R) {
    var THREE = K.THREE, tr = new THREE.Group(); tr.position.set(x, y, z); V.add(tr);
    K.sh(K.cyl(tr, 0.14 * h / 7, 0.24 * h / 7, h * 0.55, trunkM, 0, h * 0.27, 0, 6));
    for (var f = 0; f < 3; f++) { var lf = K.sh(new THREE.Mesh(treeAt.g || (treeAt.g = new THREE.IcosahedronGeometry(1, 1)), mats[Math.floor(R() * mats.length)])); var ls = h * (0.26 + R() * 0.1); lf.scale.set(ls, ls * 0.85, ls); lf.position.set((R() - 0.5) * h * 0.25, h * (0.62 + f * 0.1), (R() - 0.5) * h * 0.25); lf.rotation.set(R(), R(), R()); tr.add(lf); }
    return tr;
  }
  function buildGround(K, sp, o) {
    var THREE = K.THREE, res = buildStadium(K, sp, Object.assign({}, o, { island: true })), V = res.group, R = rng(57);
    var quart = o.decor === 'quartier', pool = sp.kind === 'piscine', big = sp.kind === 'stade', T = pool ? 2 : 0;
    var ax = sp.wid / 2 + sp.mg, az = sp.len / 2 + sp.mg; if (sp.kind === 'tennis') ax = Math.max(ax, 8.4); if (sp.id === 'volley') ax = Math.max(ax, sp.wid / 2 + 2.4);
    var apr = big ? 6 : 3.5, Ax = ax + apr, Az = az + apr, sc = big ? 1 : 0.55, G = Math.max(sp.len, 40) * 14;
    // sol tout autour
    var gcol = quart ? '#7e5236' : '#4e6d33', ground = K.plane(V, G, G, new THREE.MeshStandardMaterial({ map: K.tex(groundCanvas(gcol, 30, quart ? 6 : 4), [G / 25, G / 25]), roughness: 0.96 }), 0, -0.04, 0, -Math.PI / 2); ground.receiveShadow = true;
    plinth(K, V, Ax, Az, pool ? [ax, az] : null, T + (pool ? 0 : 0.015), T + 0.3, new THREE.MeshStandardMaterial({ map: K.tex(groundCanvas(quart ? '#9b9184' : '#55585c', 16, 3), [Ax / 4, Az / 4]), roughness: 0.9 }));
    var trunkM = K.M('#4a3a2c', { roughness: 0.9 });
    if (!quart) { // parc : piste rouge aux deux bouts, bancs de touche blancs, couronne d'arbres d'automne
      [-1, 1].forEach(function (s) { K.plane(V, Ax * 2, apr * 0.55, K.M('#b0503a', { roughness: 0.9 }), 0, T + 0.03, s * (Az - apr * 0.35), -Math.PI / 2); });
      [-1, 1].forEach(function (s) { var bn = K.sh(K.box(V, 0.9 * sc, 1.6 * sc, az * 0.45, K.M('#f4f4f2', { roughness: 0.5 }), s * (ax + apr * 0.45), T + 0.8 * sc, 0)); });
      var fall = ['#d9822b', '#e3a92f', '#c4572a', '#9fae3a', '#4f7d3a', '#e6c04a', '#b8452a'].map(function (c) { return K.M(c, { flatShading: true, roughness: 0.9 }); });
      var nT = big ? 90 : 40;
      for (var i = 0; i < nT; i++) { var a = R() * Math.PI * 2, rx = Ax + 3 * sc + R() * 18 * sc, rz = Az + 3 * sc + R() * 16 * sc, c = Math.cos(a), sn = Math.sin(a), k2 = 1 / Math.max(Math.abs(c) / rx, Math.abs(sn) / rz); treeAt(K, V, c * k2, 0, sn * k2, (8 + R() * 6) * sc, fall, trunkM, R); }
      res.foliage = fall;
    } else { // quartier : grillage, colline couverte de maisons de brique, collines au loin, poteaux et fils, jeunes spectateurs
      var net = K.netMat([Ax * 2 / 0.25, 4 / 0.25], '#cfd4d6'), postM = K.M('#7d8488', { metalness: 0.5, roughness: 0.5 }), fh = 4 * sc;
      [[0, -Az, Ax * 2, 0], [-Ax, 0, Az * 2, Math.PI / 2], [Ax, 0, Az * 2, Math.PI / 2]].forEach(function (f) { K.plane(V, f[2], fh, net, f[0], T + fh / 2, f[1], 0, f[3]); for (var t = -f[2] / 2; t <= f[2] / 2 + 0.01; t += 3 * sc) K.cyl(V, 0.05 * sc, 0.05 * sc, fh, postM, f[3] ? f[0] : f[0] + t, T + fh / 2, f[3] ? f[1] + t : f[1], 6); });
      // colline derrière le but du fond
      var slope = 0.5, hill = K.plane(V, G, G * 0.5, new THREE.MeshStandardMaterial({ map: K.tex(groundCanvas('#5d6b3a', 30, 9), [G / 30, G / 60]), roughness: 0.95 }), 0, 0, 0, -Math.PI / 2 + Math.atan(slope)); hill.position.set(0, G * 0.25 * Math.sin(Math.atan(slope)) - 0.2, -(Az + 4 * sc) - G * 0.25 * Math.cos(Math.atan(slope)));
      var wc = function (col) { var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, 64, 64); noise(g, 64, 64, 22, 3); g.fillStyle = 'rgba(25,20,18,.75)'; for (var yy = 8; yy < 60; yy += 20) for (var xx = 6; xx < 60; xx += 18) g.fillRect(xx, yy, 9, 11); return c; };
      var hm = ['#a5553a', '#b8643f', '#8e4a33', '#c07a52', '#2f8f8a', '#3b7fc0', '#4b9a52', '#d9cfc0', '#a5553a', '#b8643f'].map(function (c) { return new THREE.MeshStandardMaterial({ map: K.tex(wc(c)), roughness: 0.9 }); }), roofM = K.M('#6f6a63', { roughness: 0.9 });
      var dHouse = 8 * sc;
      for (var r = 0; r < 9; r++) {
        var zz = -(Az + 6 * sc + r * dHouse), yy0 = (-(zz) - (Az + 4 * sc)) * slope - 0.3, wide = Ax * 1.4 + r * 10 * sc;
        for (var x = -wide; x < wide;) { var w = (5 + R() * 5) * sc, h = (4 + R() * 7) * sc; if (R() < 0.85) { var hb = K.sh(new THREE.Mesh(new THREE.BoxGeometry(w, h, dHouse * 0.85), hm[Math.floor(R() * hm.length)])); hb.position.set(x + w / 2, yy0 + h / 2, zz + (R() - 0.5) * sc); V.add(hb); K.box(V, w + 0.2, 0.25 * sc, dHouse * 0.9, roofM, x + w / 2, yy0 + h, hb.position.z); } x += w + R() * 1.5 * sc; }
      }
      // maisons aussi sur les côtés
      [-1, 1].forEach(function (s) { for (var z = -Az; z < Az; z += 9 * sc) { var w = (6 + R() * 4) * sc, h = (5 + R() * 6) * sc, hb = K.sh(new THREE.Mesh(new THREE.BoxGeometry(w, h, 7 * sc), hm[Math.floor(R() * hm.length)])); hb.position.set(s * (Ax + 6 * sc + w / 2 + R() * 3 * sc), h / 2, z); V.add(hb); } });
      // collines boisées au loin
      var far = new THREE.MeshStandardMaterial({ color: K.col('#3d4a2c'), flatShading: true, roughness: 1 }), Lm = Math.max(sp.len, 40);
      [[-2.4, -5.5, 2.2, 0.9], [0.6, -6.5, 2.8, 1.1], [3.0, -5.2, 2.0, 0.8]].forEach(function (k) { var m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), far); m.scale.set(k[2] * Lm, k[3] * Lm, k[2] * Lm * 0.6); m.position.set(k[0] * Lm, 0, k[1] * Lm); V.add(m); });
      // poteaux électriques et fils
      var pM = K.M('#4a3b2e'), pts = []; for (var i2 = 0; i2 < 4; i2++) { var px = Ax + 3 * sc, pz = -Az + i2 * (2 * Az / 3), ph = 9 * sc; K.cyl(V, 0.12 * sc, 0.15 * sc, ph, pM, px, ph / 2, pz, 6); K.box(V, 1.6 * sc, 0.12 * sc, 0.12 * sc, pM, px, ph - 0.4 * sc, pz); pts.push([px, ph - 0.4 * sc, pz]); }
      var wg = new THREE.BufferGeometry(), wv = []; [-0.7, 0, 0.7].forEach(function (dx) { for (var j = 0; j < pts.length - 1; j++) { for (var q = 0; q < 8; q++) { var t0 = q / 8, t1 = (q + 1) / 8; [t0, t1].forEach(function (t) { wv.push(pts[j][0] + dx * sc, pts[j][1] - Math.sin(t * Math.PI) * 0.8 * sc, pts[j][2] + (pts[j + 1][2] - pts[j][2]) * t); }); } } });
      wg.setAttribute('position', new THREE.Float32BufferAttribute(wv, 3)); V.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x1a1a1a })));
      var kids = [], RR = rng(23); for (var kx = -ax + 2; kx < ax - 2; kx += 1.3 * sc) if (RR() < 0.5) kids.push({ x: kx + RR() * 0.6, y: T, z: Az - 0.8 * sc + RR() * 0.6, ry: Math.PI, stand: true });
      K.people(V, kids, 33); res.dusk = true;
    }
    res.indoor = false; res.foot = null; res.extent = Math.max(Ax, Az) + (big ? 30 : 14);
    return res;
  }
  function buildArena(K, sp, o) {
    var THREE = K.THREE, tennis = sp.kind === 'tennis', res = buildStadium(K, sp, Object.assign({}, o, { style: 'grand', island: tennis })), V = res.group;
    if (tennis) { // central de tennis : grand pourtour orange, tribunes pleines sur les 4 côtés
      var fw = sp.wid / 2 + sp.mg + 3.5, fl = sp.len / 2 + sp.mg + 6;
      K.plane(V, fw * 2, fl * 2, K.M('#c8643a', { roughness: 0.9, map: K.tex(groundCanvas('#c8643a', 18, 4), [fw / 3, fl / 3]) }), 0, 0.02, 0, -Math.PI / 2);
      [[fw, 0, fl * 2, Math.PI / 2], [-fw, 0, fl * 2, -Math.PI / 2], [0, fl, fw * 2, 0], [0, -fl, fw * 2, Math.PI]].forEach(function (s, i) { var g = stand(K, V, { len: s[2], rows: 12, roof: false, fill: 0.85, seed: 11 + i, aisle: 8, title: o.title, seatA: '#1d8f96' }); g.rotation.y = s[3]; g.position.set(s[0], 0, s[1]); });
      if (!o.soir && !o.noMasts) [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { res.masts.push(mast(K, V, q[0] * (fw + 13), q[1] * (fl + 13), 22, 0, 0, res.lamps)); });
      res.extent = Math.max(fw, fl) + 22;
    }
    var gc = o.soir ? '#15191e' : o.clair ? '#dfe8e6' : '#8c8d8a', G = Math.max(sp.len, 40) * 12; K.plane(V, G, G, K.M(gc, { roughness: 0.95, map: K.tex(groundCanvas(gc, 18, 6), [G / 20, G / 20]) }), 0, -0.03, 0, -Math.PI / 2);
    res.foot = null; return res;
  }
  /* « Soir de match » : grand stade de nuit, pelouse sous la lumière, tribunes dans l'ombre, rampes LED sous les toits.
     Pas de pylônes : les projecteurs sont des points invisibles au bord des toits (mêmes spots que la nuit). */
  // « Stade clair » : grand stade blanc et gris en plein jour, assorti à l'interface en verre dépoli (pas de pylônes)
  function buildClair(K, sp, o) { var res = buildArena(K, sp, Object.assign({}, o, { noMasts: true, clair: true })); res.masts = []; res.clair = true; return res; }
  function buildSoir(K, sp, o) {
    var THREE = K.THREE, leds = new THREE.MeshStandardMaterial({ color: K.col('#ffffff'), emissive: K.col('#fff6e0'), emissiveIntensity: 2.2, roughness: 0.3 });
    var res = buildArena(K, sp, Object.assign({}, o, { soir: true, leds: leds })), V = res.group;
    res.masts = []; res.soir = true; res.indoor = false; res.lamps.push(leds);
    var e = sp.kind === 'stade' ? [sp.wid / 2 + sp.mg + 3 + (res.standD || 10) * 0.35, sp.len / 2 + sp.mg + 3 + (res.standD || 10) * 0.35, res.roofH || 10] : [sp.wid / 2 + sp.mg + 4, sp.len / 2 + sp.mg + 4, Math.max(8, sp.len * 0.35)];
    [[-1, -1], [1, -1], [-1, 1], [1, 1], [-1, 0], [1, 0]].forEach(function (q) { var a = new THREE.Object3D(); a.position.set(q[0] * e[0], e[2] + 2, q[1] * e[1] * 0.92); V.add(a); res.masts.push(a); });
    return res;
  }
  function buildMaquette(K, sp, o) { // maquette posée sur fond blanc : la dalle du terrain avec son épaisseur
    var res = buildStadium(K, sp, Object.assign({}, o, { island: true })), V = res.group, pool = sp.kind === 'piscine', T = pool ? 2 : 0;
    var ax = sp.wid / 2 + sp.mg + (sp.kind === 'tennis' ? 1.5 : 0.5), az = sp.len / 2 + sp.mg + 0.5, th = Math.max(1.2, sp.len * 0.03);
    plinth(K, V, ax, az, pool ? [sp.wid / 2 + sp.mg, sp.len / 2 + sp.mg] : null, T + (pool ? 0 : 0.03), T + th, K.M(sp.kind === 'stade' ? '#2f6b2a' : '#5a5f66', { roughness: 0.8 }));
    res.backdrop = '#eef0f2'; res.indoor = false; res.foot = null; res.extent = Math.max(ax, az) + 4;
    return res;
  }
  var DECORS = { clair: 'Stade clair (plein jour)', soir: 'Soir de match', ile: 'Île au milieu de la mer', ponton: 'Ponton flottant (baie, pitons)', parc: 'Parc en automne', quartier: 'Terrain de quartier au coucher du soleil', arene: 'Grande arène (tribunes pleines)', maquette: 'Maquette sur fond blanc', lieu: 'Vrai lieu (photos aériennes)' };
  var DECOR_DEF = { football: 'clair', rugby: 'parc', athle: 'parc', tennis: 'arene', basket: 'ponton', hand: 'quartier', volley: 'ponton', roller: 'quartier', waterpolo: 'ile' };
  function buildDecor(K, sp, o) {
    var d = o.decor;
    if (d === 'ile' || d === 'ponton') return buildIsland(K, sp, o);
    if (d === 'parc' || d === 'quartier') return buildGround(K, sp, o);
    if (d === 'arene') return buildArena(K, sp, o);
    if (d === 'soir') return buildSoir(K, sp, o);
    if (d === 'clair') return buildClair(K, sp, o);
    if (d === 'maquette') return buildMaquette(K, sp, o);
    return buildStadium(K, sp, o);
  }

  function Env(S, K) {
    var THREE = S.THREE, scene = S.scene;
    var hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.8); scene.add(hemi);
    var fill = new THREE.DirectionalLight(0xffffff, 1); fill.position.set(0, 10, 0.01); fill.visible = false; scene.add(fill); scene.add(fill.target); // projecteur d'appoint, à la verticale, sans ombre
    var sun = new THREE.DirectionalLight(0xffffff, 2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.015; scene.add(sun); scene.add(sun.target);
    var skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, bot: { value: new THREE.Color() } };
    var sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 hor; uniform vec3 bot; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(hor, top, pow(min(1.0, h * 1.8), 0.6)) : mix(hor, bot, min(1.0, -h * 5.0)); gl_FragColor = vec4(c, 1.0); }' }));
    sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
    scene.fog = new THREE.Fog(0xcfe0ee, 8, 40);
    var spots = [], ext = 1, state = { dio: false, phase: 'jour', label: '' }, hallLight = null;
    function setExtent(e) { ext = e; var c = sun.shadow.camera; c.left = c.bottom = -e; c.right = c.top = e; c.near = 0.05; c.far = e * 6 + 10; c.updateProjectionMatrix(); }
    function setFog(n, f) { scene.fog.near = n; scene.fog.far = f; state.fog = [n, f]; }
    var PH = {
      jour: { sun: ['#fff1dc', 2.5], hemi: ['#bcd5ee', '#5d5a48', 0.75], sky: ['#3a74bf', '#d3e3ef', '#9aa58f'], lamp: 0.1, spot: 0, exp: 1.0 },
      dore: { sun: ['#ffb46e', 2.1], hemi: ['#f0c9a6', '#4a3f35', 0.62], sky: ['#4565a0', '#f4b27c', '#7a6a58'], lamp: 0.8, spot: 0, exp: 1.05 },
      crepuscule: { sun: ['#ff8a5c', 0.55], hemi: ['#6a7fa8', '#2a2a33', 0.5], sky: ['#1b2a4b', '#d9875a', '#3a3438'], lamp: 2.2, spot: 1.0, exp: 1.12 },
      nuit: { sun: ['#93a8da', 0.22], hemi: ['#3a4a72', '#16171b', 0.34], sky: ['#040914', '#1c2b47', '#0b0e14'], lamp: 3, spot: 1.5, exp: 1.2 }
    };
    function apply(o) {
      // o : { mode, lat, lon, bearing, lamps, masts, indoor }
      var alt, az, now = new Date();
      if (o.mode === 'jour') { alt = 0.85; az = 3.6; }
      else if (o.mode === 'couchant') { alt = 0.07; az = 4.35; }
      else if (o.mode === 'nuit') { alt = -0.6; az = 3.3; }
      else { var p = sunPosition(now, o.lat || 49.64, o.lon || -1.62); alt = p.alt; az = p.az; }
      var phase = alt > 0.14 ? 'jour' : alt > 0 ? 'dore' : alt > -0.1 ? 'crepuscule' : 'nuit', P = PH[phase]; state.phase = phase;
      var la = phase === 'nuit' ? 0.9 : Math.max(alt, 0.05), aa = phase === 'nuit' ? az + 0.6 : az;
      var e = [Math.sin(aa) * Math.cos(la), Math.sin(la), -Math.cos(aa) * Math.cos(la)], b = o.bearing || 0;
      var d = new THREE.Vector3(e[0] * Math.cos(b) + e[2] * Math.sin(b), e[1], -e[0] * Math.sin(b) + e[2] * Math.cos(b)).normalize();
      sun.position.copy(d.multiplyScalar(ext * 3)); sun.target.position.set(0, 0, 0);
      sun.color.set(P.sun[0]).convertSRGBToLinear(); sun.intensity = P.sun[1];
      hemi.color.set(P.hemi[0]).convertSRGBToLinear(); hemi.groundColor.set(P.hemi[1]).convertSRGBToLinear(); hemi.intensity = P.hemi[2];
      skyU.top.value.set(P.sky[0]); skyU.hor.value.set(P.sky[1]); skyU.bot.value.set(P.sky[2]);
      scene.fog.color.set(P.sky[1]).convertSRGBToLinear();
      S.renderer.toneMappingExposure = P.exp;
      (o.lamps || []).forEach(function (m) { m.emissiveIntensity = P.lamp; });
      spots.forEach(function (s) { scene.remove(s); scene.remove(s.target); }); spots = [];
      if (hallLight) { scene.remove(hallLight); hallLight = null; }
      if (P.spot && !o.indoor) (o.masts || []).forEach(function (h) {
        var wp = new THREE.Vector3(); h.getWorldPosition(wp);
        var s = new THREE.SpotLight(0xfff2d6, P.spot, 0, 0.62, 0.55, 1); s.position.copy(wp); s.target.position.set(-wp.x * 0.15, 0, -wp.z * 0.15); scene.add(s); scene.add(s.target); spots.push(s);
      });
      // de nuit, le terrain est éclairé comme un stade pro : lumière blanche partout, aucune zone d'ombre
      var flood = phase === 'nuit' || phase === 'crepuscule'; sun.castShadow = !flood && !o.noShadow; fill.visible = flood || !!o.noShadow;
      if (flood) { hemi.color.set('#f4f6ff').convertSRGBToLinear(); hemi.groundColor.set('#b8bec8').convertSRGBToLinear(); hemi.intensity = 1.25; fill.intensity = 1.1; S.renderer.toneMappingExposure = 1.12; spots.forEach(function (s) { s.intensity = 2.2; }); }
      if (o.soir && flood) { // soir de match : la pelouse brille, les tribunes restent dans la pénombre
        hemi.color.set('#45608f').convertSRGBToLinear(); hemi.groundColor.set('#0a0d12').convertSRGBToLinear(); hemi.intensity = 0.5; fill.intensity = 0.55; sun.intensity = 0.15;
        skyU.top.value.set('#02050c'); skyU.hor.value.set('#0f2034'); skyU.bot.value.set('#05080d'); scene.fog.color.set('#0f2034').convertSRGBToLinear();
        S.renderer.toneMappingExposure = 1.15; spots.forEach(function (s) { s.intensity = 1.6; s.angle = 0.75; s.penumbra = 0.6; });
      }
      if (o.clair) { skyU.top.value.set('#c9dbe3'); skyU.hor.value.set('#eef3f2'); skyU.bot.value.set('#e4ecea'); scene.fog.color.set('#eaf0ef').convertSRGBToLinear(); hemi.color.set('#ffffff').convertSRGBToLinear(); hemi.groundColor.set('#9ea3a8').convertSRGBToLinear(); hemi.intensity = 0.55; S.renderer.toneMappingExposure = 0.92; }
      if (o.noShadow && !flood) { hemi.intensity = Math.max(hemi.intensity, 1.1); fill.intensity = 0.6; }
      if (o.indoor && phase !== 'jour') { hallLight = new THREE.PointLight(0xfff6e6, 1.1, 0, 1); hallLight.position.set(0, ext * 0.6, 0); scene.add(hallLight); }
      var hh = Math.round((now.getHours() + now.getMinutes() / 60) * 100) / 100;
      state.label = o.mode === 'reel' ? (phase === 'nuit' ? 'Il fait nuit : projecteurs allumés' : 'Soleil à sa vraie place (' + now.getHours() + ' h ' + String(now.getMinutes()).padStart(2, '0') + ')') : '';
      return state;
    }
    function setDiorama(on) { state.dio = on; sky.visible = !on; scene.fog.near = on ? 1e4 : (state.fog ? state.fog[0] : 8); scene.fog.far = on ? 2e4 : (state.fog ? state.fog[1] : 40); }
    function tick() { sky.position.copy(S.camera.position); }
    return { apply: apply, setExtent: setExtent, setFog: setFog, setDiorama: setDiorama, tick: tick, state: state, sun: sun, hemi: hemi, sky: skyU };
  }

  /* ---------- Carte autour du stade + bâtiments réels ---------- */
  function Geo(S, K, world) {
    var THREE = S.THREE, geo = new THREE.Group(); world.add(geo);
    var near = null, far = null, dio = null, bIn = null, bOut = null, info = null, ver = 0, dioOn = false, Rd = 100, attrCb = null, sp = null;
    function rm(o) { if (o) { geo.remove(o); dispose(o); } }
    function mapPlane(nm, inner, y, order) {
      var t = new THREE.CanvasTexture(nm.canvas); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; nm.tex = t;
      var mat = new THREE.MeshLambertMaterial({ map: t, alphaMap: new THREE.CanvasTexture(fadeCanvas(inner)), transparent: true, depthWrite: false });
      var m = new THREE.Mesh(new THREE.PlaneGeometry(nm.size, nm.size), mat); m.rotation.x = -Math.PI / 2; m.position.set(nm.ox, y, nm.oz); m.renderOrder = order; m.receiveShadow = true; geo.add(m); return m;
    }
    function lawn(size) { // pas de carte : une campagne normande stylisée plutôt que du noir
      var c = groundCanvas('#5f7d45', 30, 8); var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(size / 40, size / 40);
      var m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshLambertMaterial({ map: t, alphaMap: new THREE.CanvasTexture(fadeCanvas(0.55)), transparent: true, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.y = -0.05; m.renderOrder = -1; m.receiveShadow = true; geo.add(m); return m;
    }
    function buildDiorama() {
      rm(dio); dio = new THREE.Group(); geo.add(dio);
      var mat;
      if (info) { var t = info.tex.clone(); t.needsUpdate = true; info.dioTex = t; var P = info.size; t.repeat.set(2 * Rd / P, 2 * Rd / P); t.offset.set((-Rd - info.ox + P / 2) / P, (-Rd + info.oz + P / 2) / P); mat = new THREE.MeshLambertMaterial({ map: t }); }
      else mat = new THREE.MeshLambertMaterial({ color: K.col('#5f7d45') });
      var disc = new THREE.Mesh(new THREE.CircleGeometry(Rd, 96), mat); disc.rotation.x = -Math.PI / 2; disc.position.y = -0.05; disc.receiveShadow = true; dio.add(disc);
      var soil = K.M('#5a4632', { roughness: 1 }), th = Math.max(3, Rd * 0.07);
      var rim = new THREE.Mesh(new THREE.CylinderGeometry(Rd, Rd * 0.96, th, 96, 1, true), soil); rim.position.y = -0.05 - th / 2; dio.add(rim);
      var base = new THREE.Mesh(new THREE.CircleGeometry(Rd * 0.96, 64), soil); base.rotation.x = Math.PI / 2; base.position.y = -0.05 - th; dio.add(base);
      dio.visible = dioOn;
    }
    function buildBuildings(els, P, foot) {
      rm(bIn); rm(bOut); bIn = bOut = null;
      var X0 = merc(P.lat, P.lon), m = m20(P.lat), R = rng(9), cb = Math.cos(P.bearing), sb = Math.sin(P.bearing);
      var A = { i: { p: [], n: [], c: [] }, o: { p: [], n: [], c: [] } }, wallC = ['#ddd8cc', '#cfc9bb', '#e8e4da', '#bdb7aa', '#a99e8c', '#c8c2b4'], tmp = new THREE.Color(), tmp2 = new THREE.Color();
      els.slice(0, 3000).forEach(function (el) {
        if (P.osm && (el.type + '/' + el.id) === P.osm) return; // la salle réelle est remplacée par la maquette
        var pts = wayPoints(el); if (!pts || pts.length < 4) return;
        var loc = pts.map(function (p) { var X = merc(p[0], p[1]); return [(X[0] - X0[0]) * m, (X[1] - X0[1]) * m]; });
        if (loc.length > 1 && Math.abs(loc[0][0] - loc[loc.length - 1][0]) < 0.01 && Math.abs(loc[0][1] - loc[loc.length - 1][1]) < 0.01) loc.pop();
        if (loc.length < 3) return;
        if (foot && loc.some(function (q) { var x = q[0] * cb + q[1] * sb, z = -q[0] * sb + q[1] * cb; return Math.abs(x) < foot.hw && Math.abs(z) < foot.hl; })) return;
        var t = el.tags || {}, h = buildingHeight(t, R), gg;
        try { gg = new THREE.ExtrudeGeometry(new THREE.Shape(loc.map(function (q) { return new THREE.Vector2(q[0], -q[1]); })), { depth: h, bevelEnabled: false }); } catch (e) { return; }
        gg.rotateX(-Math.PI / 2); if (gg.index) gg = gg.toNonIndexed();
        var cx = 0, cz = 0; loc.forEach(function (q) { cx += q[0]; cz += q[1]; }); cx /= loc.length; cz /= loc.length;
        var T = Math.hypot(cx, cz) < Rd - 4 ? A.i : A.o;
        tmp.set(wallC[Math.floor(R() * wallC.length)]).convertSRGBToLinear();
        tmp2.set(/industrial|warehouse|retail|commercial|sports_hall|hangar/.test(t.building || '') ? '#9ca2a8' : R() < 0.78 ? '#4b5058' : '#8e5b45').convertSRGBToLinear();
        var pa = gg.attributes.position.array, na = gg.attributes.normal.array;
        for (var i = 0; i < pa.length; i += 3) { T.p.push(pa[i], pa[i + 1], pa[i + 2]); T.n.push(na[i], na[i + 1], na[i + 2]); var c = na[i + 1] > 0.7 ? tmp2 : tmp; T.c.push(c.r, c.g, c.b); }
        gg.dispose();
      });
      function mk(a) { if (!a.p.length) return null; var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(a.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(a.c, 3)); var me = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 })); me.castShadow = me.receiveShadow = true; geo.add(me); return me; }
      bIn = mk(A.i); bOut = mk(A.o); if (bOut) bOut.visible = !dioOn;
    }
    function load(P, spo, mapId, foot, onAttr) {
      var my = ++ver; sp = spo; attrCb = onAttr;
      geo.rotation.y = P.bearing || 0; rm(near); rm(far); rm(dio); rm(bIn); rm(bOut); near = far = dio = bIn = bOut = null; info = null;
      Rd = Math.max(sp.len, sp.wid) * 0.62 + (sp.kind === 'stade' ? 45 : 25);
      var s = world.scale.x, attr = [];
      if (mapId === 'aucune' || !MAPS[mapId]) { near = lawn(4000); onAttr && onAttr(''); if (S.env) S.env.setFog(Rd * 2 * s, 1900 * s); buildDiorama(); }
      else {
        var z = Math.max(15, Math.min(19, Math.round(Math.log(156543.03 * Math.cos(P.lat * Math.PI / 180) / (sp.len / 300)) / Math.LN2)));
        var XY = merc(P.lat, P.lon), pend = false;
        var upd = function (i) { if (my !== ver || pend) return; pend = true; requestAnimationFrame(function () { pend = false; if (i.tex) i.tex.needsUpdate = true; if (i.dioTex) i.dioTex.needsUpdate = true; }); var a = MAPS[mapId].attr + ((nm.usedAlt || fm.usedAlt) && MAPS[mapId].alt ? ' · ' + MAPS[MAPS[mapId].alt].attr : ''); onAttr && onAttr(a + ' · Bâtiments © contributeurs OpenStreetMap'); };
        var nm = mosaic(mapId, z, XY[0], XY[1], 7, P.lat, function (i) { upd(i); });
        var fm = mosaic(mapId, z - 3, XY[0], XY[1], 7, P.lat, function (i) { upd(i); });
        far = mapPlane(fm, 0.45, -0.6, -2); near = mapPlane(nm, 0.6, -0.05, -1); info = nm;
        if (S.env) S.env.setFog(nm.size * 0.42 * s, fm.size * 0.5 * s);
        onAttr && onAttr(MAPS[mapId].attr);
        buildDiorama();
      }
      if (far) far.visible = !dioOn; if (near) near.visible = !dioOn;
      fetchBuildings(P.lat, P.lon, Math.min(info ? info.size * 0.42 : 400, 450)).then(function (els) { if (my === ver) buildBuildings(els, P, foot); }).catch(function () {});
    }
    function setDiorama(on) { dioOn = on; if (near) near.visible = !on; if (far) far.visible = !on; if (dio) dio.visible = on; if (bOut) bOut.visible = !on; }
    function clear() { ver++; rm(near); rm(far); rm(dio); rm(bIn); rm(bOut); near = far = dio = bIn = bOut = null; }
    return { load: load, setDiorama: setDiorama, clear: clear, group: geo, radius: function () { return Rd; } };
  }

  /* ---------- Les lieux (contenus/stades.js) ---------- */
  function cfg() { return window.CASA_STADES || { lieux: [{ id: 'cherbourg', nom: 'Cherbourg-en-Cotentin', lat: 49.6386, lon: -1.6164 }], equipes: {}, exacts: [] }; }
  function lieux() { var c = cfg(), perso = LS.get('cbar-lieux-perso', []); return (c.lieux || []).concat(perso); }
  function lieuById(id) { var all = lieux(); for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i]; return all[0]; }
  function resolvePlace(spec, sp) {
    var ex = (cfg().exacts || []).filter(function (e) { return e.sport === sp.id && Math.hypot((e.lat - spec.lat) * 111, (e.lon - spec.lon) * 72) < (spec.rayon || 6000) / 1000; })[0];
    var fb = { lat: spec.lat, lon: spec.lon, bearing: 0, found: false, name: '', commune: spec.nom };
    if (ex) return Promise.resolve({ lat: ex.lat, lon: ex.lon, bearing: ((ex.angle || 0) % 180) * Math.PI / 180, found: true, name: ex.nom, commune: spec.nom, len: ex.longueur, wid: ex.largeur, exact: true });
    return findVenue(sp, spec).then(function (r) { if (!r) return fb; r.found = true; r.commune = spec.nom; return r; }).catch(function () { fb.offline = true; return fb; });
  }

  /* ---------- Fiche règlement ---------- */
  function rulesHtml(id) {
    var R = (window.CASA_REGLEMENTS || {})[id], sp = SPORTS[id];
    if (!R) return '<h3>' + esc(sp ? sp.label : 'Règlement') + '</h3><p>Règlement à venir.</p>';
    var h = '<div class="cbar-lbl">Règlement · l’essentiel</div><h3>' + esc(R.titre || sp.label) + '</h3>';
    if (R.intro) h += '<p style="color:#c9d6e3;line-height:1.55;margin:0 0 .6rem">' + esc(R.intro) + '</p>';
    if (R.cles && R.cles.length) h += '<div class="cbar-keys">' + R.cles.map(function (c) { return '<div><b>' + esc(c[0]) + '</b>' + esc(c[1]) + '</div>'; }).join('') + '</div>';
    (R.sections || []).forEach(function (s) { h += '<h4>' + esc(s.titre) + '</h4><ul>' + s.points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>'; });
    if (R.source) h += '<p style="font-size:12.5px;color:#9aa6b4;margin-top:1.2rem;line-height:1.5">' + esc(R.source.texte || '') + (R.source.url ? ' <a href="' + esc(R.source.url) + '" target="_blank" rel="noopener">' + esc(R.source.lien || 'Site officiel') + '</a>' : '') + '</p>';
    return h;
  }
  function showRules(id, onPick, onClose) {
    var o = el('div', { class: 'cbar-sheet', role: 'dialog', 'aria-label': 'Règlement' }), box = el('div');
    var row = el('div', { class: 'cbar-row', style: 'justify-content:space-between' });
    var pick = el('select', { 'aria-label': 'Discipline' }); Object.keys(SPORTS).forEach(function (k) { var op = el('option', { value: k }, SPORTS[k].label); if (k === id) op.selected = true; pick.appendChild(op); });
    var body = el('div');
    pick.onchange = function () { body.innerHTML = rulesHtml(pick.value); if (onPick) onPick(pick.value); };
    row.appendChild(pick); row.appendChild(btn('Fermer', function () { o.remove(); if (onClose) onClose(); }, true));
    box.appendChild(row); body.innerHTML = rulesHtml(id); box.appendChild(body); o.appendChild(box); st.root.appendChild(o);
  }

  /* ---------- Compo en AR : vrais joueurs, vrai stade, vrai lieu ---------- */
  function lineup(stage, panel, setHint, data) {
    var S = setupScene(stage, { real: true, pitch: 0.95, dist: 1.6, limits: { dmin: 0.12, dmax: 9, pmin: 0.06, pmax: 1.53 } }); var THREE = S.THREE, K = Kit(THREE);
    // écran en largeur (téléphone couché, plein écran) : le terrain passe en largeur et remplit l'écran
    var wide = false, WIDE_D = 0.62;
    S.onAspect = function (w, h) {
      var full = stage.closest && stage.closest('.cbar-full'), wd = w / h > 1.25 && (!!full || h < 560);
      if (wd === wide) return; wide = wd;
      S.wideK = wd ? WIDE_D : 1; S.wideYaw = wd ? -Math.PI / 2 : 0; // même côté que la caméra TV
      S.view.yaw += wd ? -Math.PI / 2 : Math.PI / 2; S.view.dist *= wd ? WIDE_D : 1 / WIDE_D; S.placeCam();
    };
    var saved = LS.get('cb-lineup-draft', null);
    var L = saved && saved.v === 2 ? saved : { v: 2, sport: 'football', gender: 'h', team: (saved && saved.team) || TEAMS[0], kit: saved && saved.kit != null ? saved.kit : 1, forms: {}, names: {}, pos: {}, captain: {} };
    ['map', 'amb', 'style', 'surface', 'scale', 'decor'].forEach(function (k, i) { if (!L[k]) L[k] = ['photo', 'reel', 'reel', 'terre', 'agrandie', 'ile'][i]; }); if (!L.ball) L.ball = {}; if (!(L.sport in SPORTS)) L.sport = 'football';
    if (data && data.sport && SPORTS[SPORT_OF[data.sport] || data.sport]) L.sport = SPORT_OF[data.sport] || data.sport;
    function save() { LS.set('cb-lineup-draft', L); }
    function base() { var x = SPORTS[L.sport] || SPORTS.football; x.id = L.sport in SPORTS ? L.sport : 'football'; return x; }
    var cur = null; // discipline + dimensions réelles du terrain retrouvé
    function sp() { return cur || base(); }
    function form() { var x = sp(); var f = L.forms[x.id]; return x.forms[f] ? f : x.def; }
    function names() { var x = sp(), F = x.forms[form()], arr = (L.names[x.id] || []).slice(0, F.length); while (arr.length < F.length) arr.push(arr.length === x.gk ? 'Gardien' : (x.id === 'athle' ? 'Athlète ' : 'Joueur ') + (arr.length + 1)); L.names[x.id] = arr; return arr; }
    function cap() { var x = sp(); return L.captain[x.id] != null ? L.captain[x.id] : Math.min(9, x.forms[form()].length - 1); }
    function teamLieu() { var e = (cfg().equipes || {})[L.team] || {}; var id = (L.lieux && L.lieux[L.team]) || e.lieu; var l = lieuById(id) || lieux()[0]; return Object.assign({}, l, e.cherche && !(L.lieux && L.lieux[L.team]) ? { cherche: e.cherche } : {}); }

    var world = new THREE.Group(); S.root.add(world);
    var env = Env(S, K); S.env = env; var geo = Geo(S, K, world);
    var W, H, u = 100, catcher = null, lines = null, board = null, stad = null, tokens = [], ball = null, place = null, token = 0, dioOn = false, y0u = 0;
    // le lieu s'affiche sous le titre (plus rien ne cache le gardien) ; on le touche pour lire la suite
    var placeChip = st.sub || el('div'), attr = el('div', { class: 'cbar-attr' }, ''); stage.appendChild(attr);
    function fitOf() { return sp().fit || 0.94; }
    function toPos(pct) { var f = fitOf(); return new THREE.Vector3((pct[0] / 100 - 0.5) * W * f, y0u, (pct[1] / 100 - 0.5) * H * f); }
    function fromPos(p) { var f = fitOf(); return [Math.round((p.x / (W * f) + 0.5) * 1000) / 10, Math.round((p.z / (H * f) + 0.5) * 1000) / 10]; }
    function hScale() { return L.scale === 'reelle' ? 1.75 / u : sp().h; }
    // arrière-plans « tableau » : le terrain dessiné seul (blanc, craie, ardoise, plan filaire, carte lumineuse)
    var BOARD = { tableau: { plank: '#ffffff', ink: [17, 17, 17], frame: '#111111', clear: 0xf4f4f2 }, craie: { plank: '#151716', ink: [242, 242, 238], chalk: true, frame: '#2b2b2b', clear: 0x0b0b0b },
      ardoise: { plank: '#1c1f1e', ink: [236, 222, 190], chalk: true, wood: true, clear: 0x0d0d0d }, carte: { plank: '#081a30', ink: [120, 215, 255], map: true, clear: 0x061224 } };
    var SUPPORTS = [['pelouse', 'Terrain en 3D (décor)'], ['tableau', 'Tableau blanc'], ['craie', 'Tableau noir à la craie'], ['ardoise', 'Ardoise cadre bois'], ['carte', 'Carte lumineuse']];
    function boardStyle() { return BOARD[L.support] || null; }
    function onBoard() { return !!boardStyle() && !dioOn; }
    function decor() { var id = sp().id; L.decors = L.decors || {}; return DECORS[L.decors[id]] ? L.decors[id] : (DECOR_DEF[id] || 'ile'); } // décor propre à chaque discipline
    function isle() { return decor() !== 'lieu'; }
    // pelouse (vrai stade, vrai lieu) ou tableau blanc (planche blanche, lignes noires) ; la caméra garde son propre rendu
    function applySupport() {
      var b = onBoard();
      if (stad) stad.group.visible = !dioOn && !b; geo.group.visible = !dioOn && !b && !isle(); if (board) board.visible = b;
      if (catcher) catcher.visible = dioOn; if (lines) lines.visible = dioOn;
      var bd = stad && stad.backdrop && !dioOn && !b; env.setDiorama(dioOn || b || bd); S.renderer.setClearColor(b ? boardStyle().clear : bd ? new THREE.Color(stad.backdrop) : 0x000000, b || bd ? 1 : 0);
      attr.style.display = dioOn || b || isle() ? 'none' : ''; placeChip.style.display = dioOn ? 'none' : '';
      ambience();
    }
    function ambience() { room = null; if (!stad) return; var s = env.apply({ clair: !!stad.clair && !onBoard(), soir: !!stad.soir && !onBoard(), noShadow: onBoard(), mode: onBoard() || stad.clair ? 'jour' : stad.soir ? 'nuit' : L.amb, lat: place ? place.lat : 49.64, lon: place ? place.lon : -1.62, bearing: place ? place.bearing : 0, lamps: stad.lamps, masts: stad.masts, indoor: stad.indoor }); if (stad.setPhase) stad.setPhase(s.phase, env.sun.position); renderChip(s.label); }
    function renderChip(extra) {
      var x = sp(), t;
      if (isle()) t = (decor() === 'ile' || decor() === 'ponton' ? '🌊' : '🏟') + ' <b>' + esc(x.label) + ' · ' + esc(DECORS[decor()].toLowerCase()) + '</b>' + (place && place.commune ? ' · <span style="color:#9fb3c8">soleil de ' + esc(place.commune) + '</span>' : '');
      else if (!place) t = 'Recherche du terrain réel autour de <b>' + esc(teamLieu().nom) + '</b>…';
      else if (place.found) t = '📍 <b>' + esc(place.name || (x.kind === 'salle' ? 'Salle de sport' : x.kind === 'piscine' ? 'Piscine' : 'Terrain')) + '</b> · ' + esc(place.commune || '') + '<br><span style="color:#9fb3c8">' + (place.exact ? 'Emplacement exact' : 'Terrain réel le plus proche, retrouvé sur la carte') + '</span>';
      else t = '📍 <b>' + esc(place.commune || '') + '</b> · <span style="color:#9fb3c8">' + (place.offline ? 'Carte des terrains injoignable : stade posé au centre de la commune' : 'Aucun terrain de ' + esc(x.label.toLowerCase()) + ' trouvé tout près : stade posé au centre de la commune') + '</span>';
      if (extra) t += ' · <span style="color:#c9bea7">' + esc(extra) + '</span>';
      placeChip.innerHTML = t;
    }
    function buildField() {
      var b = base(); cur = Object.assign({}, b);
      if (place && place.found && b.adapt && place.len && place.wid) { cur.len = Math.max(90, Math.min(110, Math.round(place.len - 2 * b.mg))); cur.wid = Math.max(50, Math.min(75, Math.round(place.wid - 2 * b.mg))); }
      if (stad) { world.remove(stad.group); dispose(stad.group); }
      u = cur.len / 1.05; H = 1.05; W = H * cur.wid / cur.len; world.scale.setScalar(1 / u);
      stad = (isle() ? buildDecor : buildStadium)(K, cur, { decor: decor(), style: L.style, surface: L.surface, kit: KITS[L.kit], sky: env.sky, title: (L.team || 'CASA BESPORTS').toUpperCase(), osm: !isle() && place && place.found && (cur.kind === 'salle' || cur.kind === 'piscine') ? { len: place.len, wid: place.wid } : null });
      if (isle()) { geo.clear(); attr.textContent = ''; env.setFog(stad.extent / u * 4, stad.extent / u * 22); }
      world.add(stad.group); y0u = stad.y0 / u;
      // en mode caméra, l'image réelle (table, sol) devient la plateforme : une ombre douce y pose le terrain
      if (catcher) { world.remove(catcher); dispose(catcher); }
      catcher = new THREE.Mesh(new THREE.PlaneGeometry(stad.extent * 2.4, stad.extent * 2.4), new THREE.ShadowMaterial({ opacity: 0.4, depthWrite: false }));
      catcher.rotation.x = -Math.PI / 2; catcher.position.y = stad.y0 + 0.005; catcher.receiveShadow = true; catcher.visible = dioOn; world.add(catcher);
      // en mode caméra, seules les lignes du terrain restent : la pelouse, les tribunes et les projecteurs disparaissent
      if (lines) { world.remove(lines); dispose(lines); }
      var lc = surfaceCanvas(cur, { surface: L.surface, linesOnly: true });
      lines = new THREE.Mesh(new THREE.PlaneGeometry(lc.Wm, lc.Hm), new THREE.MeshBasicMaterial({ map: K.tex(lc.canvas), transparent: true, depthWrite: false, toneMapped: false }));
      lines.rotation.x = -Math.PI / 2; lines.position.y = stad.y0 + 0.03; lines.renderOrder = 1; lines.visible = dioOn; world.add(lines);
      // tableau du coach : planche (blanche, noire à la craie, ardoise, plan filaire ou carte lumineuse) et lignes du terrain, sans ombre
      if (board) { world.remove(board); dispose(board); }
      var BS = boardStyle() || BOARD.tableau, RB = rng(77);
      // copie dans une toile neuve (celle des lignes a ses fonctions de dessin bridées)
      var lsrc = surfaceCanvas(cur, { surface: L.surface, linesOnly: true }).canvas, bc = document.createElement('canvas'); bc.width = lsrc.width; bc.height = lsrc.height;
      var bg = bc.getContext('2d'); bg.drawImage(lsrc, 0, 0); var id = bg.getImageData(0, 0, bc.width, bc.height), px = id.data;
      for (var q = 0; q < px.length; q += 4) { if (px[q + 3]) { px[q] = BS.ink[0]; px[q + 1] = BS.ink[1]; px[q + 2] = BS.ink[2]; px[q + 3] = Math.min(255, px[q + 3] * 1.6 * (BS.chalk ? 0.5 + RB() * 0.5 : 1)); } } // lignes à la couleur du support (trait de craie irrégulier)
      bg.putImageData(id, 0, 0);
      if (BS.map) { var gl2 = document.createElement('canvas'); gl2.width = bc.width; gl2.height = bc.height; var gg2 = gl2.getContext('2d'); gg2.shadowColor = '#3fd0ff'; gg2.shadowBlur = Math.max(4, bc.width / 160); gg2.drawImage(bc, 0, 0); gg2.drawImage(bc, 0, 0); bc = gl2; } // lignes lumineuses
      var bw = lc.Wm * 1.1, bh = lc.Hm * 1.06; board = new THREE.Group();
      var pc = document.createElement('canvas'); pc.width = pc.height = 512; var pg = pc.getContext('2d'); pg.fillStyle = BS.plank; pg.fillRect(0, 0, 512, 512);
      if (BS.chalk) { for (var cs = 0; cs < 260; cs++) { pg.fillStyle = 'rgba(255,255,255,' + (0.01 + RB() * 0.035) + ')'; pg.beginPath(); pg.ellipse(RB() * 512, RB() * 512, 10 + RB() * 60, 4 + RB() * 18, RB() * 3, 0, 6.3); pg.fill(); } noise(pg, 512, 512, 10, 5); } // poussière de craie, traces d'effaceur
      var plank = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), new THREE.MeshBasicMaterial({ map: K.tex(pc), toneMapped: false, depthWrite: false })); plank.rotation.x = -Math.PI / 2; plank.renderOrder = -3; board.add(plank);
      if (BS.wood) { // cadre en bois de l'ardoise
        var wc2 = document.createElement('canvas'); wc2.width = 256; wc2.height = 32; var wg2 = wc2.getContext('2d'); wg2.fillStyle = '#4a2e18'; wg2.fillRect(0, 0, 256, 32); for (var gr = 0; gr < 40; gr++) { wg2.strokeStyle = 'rgba(' + (RB() < 0.5 ? '40,22,10' : '150,100,60') + ',' + (0.15 + RB() * 0.25) + ')'; wg2.lineWidth = 1 + RB() * 1.5; wg2.beginPath(); var y2 = RB() * 32; wg2.moveTo(0, y2); wg2.bezierCurveTo(80, y2 + RB() * 6 - 3, 170, y2 + RB() * 6 - 3, 256, y2); wg2.stroke(); }
        var woodM = new THREE.MeshStandardMaterial({ map: K.tex(wc2), roughness: 0.7 }), fW = Math.max(bw, bh) * 0.035, fH = fW * 0.6;
        [[0, -bh / 2 - fW / 2, bw + fW * 2, fW], [0, bh / 2 + fW / 2, bw + fW * 2, fW], [-bw / 2 - fW / 2, 0, fW, bh], [bw / 2 + fW / 2, 0, fW, bh]].forEach(function (f) { var m = new THREE.Mesh(new THREE.BoxGeometry(f[2], fH, f[3]), woodM); m.position.set(f[0], fH / 2 - 0.05, f[1]); board.add(m); });
      } else if (!BS.map) {
        var frameM = new THREE.MeshBasicMaterial({ color: new THREE.Color(BS.frame), toneMapped: false, depthWrite: false }), fT = Math.max(bw, bh) * 0.012;
        [[0, -bh / 2, bw + fT * 2, fT], [0, bh / 2, bw + fT * 2, fT], [-bw / 2, 0, fT, bh], [bw / 2, 0, fT, bh]].forEach(function (f) { var m = new THREE.Mesh(new THREE.PlaneGeometry(f[2], f[3]), frameM); m.rotation.x = -Math.PI / 2; m.renderOrder = -2; m.position.set(f[0], 0.01, f[1]); board.add(m); });
      }
      if (BS.map) { // carte de ville lumineuse tout autour : rues bleues, grands axes orange, fleuve
        var MS = stad.extent * 3, mc = document.createElement('canvas'); mc.width = mc.height = 2048; var mg3 = mc.getContext('2d'); mg3.fillStyle = '#0a1f3a'; mg3.fillRect(0, 0, 2048, 2048); noise(mg3, 2048, 2048, 8, 3);
        mg3.strokeStyle = 'rgba(110,160,215,.75)'; mg3.lineWidth = 70; mg3.beginPath(); mg3.moveTo(1500, 0); mg3.bezierCurveTo(1350, 500, 1900, 700, 1600, 1100); mg3.bezierCurveTo(1350, 1450, 1700, 1700, 1550, 2048); mg3.stroke();
        for (var cl = 0; cl < 34; cl++) { // quartiers : petites rues en grille (orientée au hasard) qui s'éclaircissent vers le centre
          var cx2 = RB() * 2048, cy2 = RB() * 2048, rr2 = 90 + RB() * 220, rot = RB() * 1.6, stp = 9 + RB() * 9;
          mg3.save(); mg3.translate(cx2, cy2); mg3.rotate(rot);
          for (var gx = -rr2; gx <= rr2; gx += stp) for (var gy = -rr2; gy <= rr2; gy += stp) { var dd = Math.hypot(gx, gy) / rr2; if (dd > 1 || RB() < 0.35) continue; mg3.strokeStyle = 'rgba(150,200,255,' + (0.18 + (1 - dd) * 0.55) + ')'; mg3.lineWidth = 0.8 + (1 - dd) * 0.9; mg3.beginPath(); mg3.moveTo(gx, gy); if (RB() < 0.5) mg3.lineTo(gx + stp, gy + (RB() - 0.5) * 3); else mg3.lineTo(gx + (RB() - 0.5) * 3, gy + stp); mg3.stroke(); }
          mg3.restore();
        }
        mg3.shadowColor = '#ff8a3d'; mg3.shadowBlur = 12; mg3.strokeStyle = 'rgba(255,140,60,.9)'; mg3.lineWidth = 2.5;
        for (var ar = 0; ar < 7; ar++) { mg3.beginPath(); var x4 = RB() * 2048, y4 = -20, a4 = Math.PI / 2 + (RB() - 0.5) * 0.8; mg3.moveTo(x4, y4); for (var k4 = 0; k4 < 40; k4++) { a4 += (RB() - 0.5) * 0.25; x4 += Math.cos(a4) * 60; y4 += Math.sin(a4) * 60; mg3.lineTo(x4, y4); } mg3.stroke(); }
        mg3.shadowBlur = 0;
        var mapM = new THREE.MeshBasicMaterial({ map: K.tex(mc), toneMapped: false, depthWrite: false }), mpl = new THREE.Mesh(new THREE.PlaneGeometry(MS, MS), mapM); mpl.rotation.x = -Math.PI / 2; mpl.position.y = -0.03; mpl.renderOrder = -4; board.add(mpl);
        var edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(bw, bh).rotateX(-Math.PI / 2)), new THREE.LineBasicMaterial({ color: 0x3fd0ff })); edge.position.y = 0.02; board.add(edge);
      }
      var ink = new THREE.Mesh(new THREE.PlaneGeometry(lc.Wm, lc.Hm), new THREE.MeshBasicMaterial({ map: K.tex(bc), transparent: true, depthWrite: false, toneMapped: false })); ink.rotation.x = -Math.PI / 2; ink.position.y = 0.02; ink.renderOrder = -1; board.add(ink);
      board.position.y = stad.y0 + 0.002; world.add(board);
      applySupport();
      env.setExtent(stad.extent / u);
      var dk = { ile: 1, ponton: 0.92, parc: 0.95, quartier: 0.95, arene: 0.85, maquette: 0.75 }[decor()] || 1;
      var BS2 = onBoard() && boardStyle(); if (BS2 && !BS2.map) dk = 0.68;
      S.view.dist = (isle() ? dk * (cur.kind === 'stade' ? 2.3 : cur.kind === 'tennis' ? 2.6 : 2.5) : cur.kind === 'stade' ? 1.55 : cur.kind === 'tennis' ? 1.6 : 1.85) * (wide ? WIDE_D : 1); S.placeCam();
      ambience();
    }
    function loadMap() { if (!place || isle()) return; geo.load(place, sp(), L.map, stad.foot, function (a) { attr.textContent = a; }); geo.group.visible = !dioOn && !onBoard(); }
    function locate() {
      var my = ++token, b = base(), spec = teamLieu(); place = null; renderChip(); geo.clear(); attr.textContent = '';
      resolvePlace(spec, b).then(function (P) { if (my !== token) return; place = P; buildField(); build(); loadMap(); });
    }
    function oppOn() { var x = sp(); return x.id !== 'athle' && !!(L.opp && L.opp[x.id]); }
    function oppForm() { var x = sp(), f = L.oppForm && L.oppForm[x.id]; return x.forms[f] ? f : x.def; }
    function oppKit() { return L.oppKit != null && +L.oppKit !== +L.kit ? +L.oppKit : (+L.kit + 3) % KITS.length; }
    function oppBase() { var x = sp(), f = oppForm(), P = L.oppPos && L.oppPos[x.id] && L.oppPos[x.id].length === x.forms[f].length ? L.oppPos[x.id] : x.forms[f].map(function (p) { return [100 - p[0], 100 - p[1]]; }); return P; }
    // placement défensif de l'adversaire selon le ballon : il recule et coulisse quand on attaque, il presse quand on relance
    function oppAt(bpct) {
      var x = sp(), net = x.id === 'volley' || x.id === 'tennis', bx = bpct[0], by = bpct[1];
      return oppBase().map(function (p, j) {
        if (j === x.gk) return [Math.max(38, Math.min(62, 50 + (bx - 50) * 0.2)), p[1]];
        var px = p[0] + (bx - p[0]) * (x.id === 'tennis' ? 0.8 : 0.25), d = by - 50, py = d < 0 ? p[1] + d * 0.45 * p[1] / 50 : p[1] + d * 0.3;
        return [Math.max(3, Math.min(97, px)), Math.max(2, Math.min(net ? 46 : 97, py))];
      });
    }
    /* ----- Joueurs articulés et animés (course, passe, frappe, passe à la main) : mêmes joueurs que « Le match BE+ » ----- */
    var RIG_SPORTS = { football: 1, rugby: 1, basket: 1, hand: 1, volley: 1, athle: 1, waterpolo: 1, tennis: 1, roller: 1 }, HAND_SPORTS = { rugby: 1, basket: 1, hand: 1, volley: 1 };
    var SKIN_IDX = {}; SKINS.forEach(function (c, k) { SKIN_IDX[c] = k; });
    function rigV() { if (!window.CasaMatch || !window.CasaMatch.Visuals) return null; try { return S.rigV || (S.rigV = window.CasaMatch.Visuals(THREE)); } catch (e) { return null; } }
    function rigKit(a, b, c, d) { var key = [a, b, c, d].join('|'); S.rigKits = S.rigKits || {}; return S.rigKits[key] || (S.rigKits[key] = { shirt: a, shorts: b, socks: c, trim: d }); }
    function makeFig(o, i, own, gk, hs) {
      var V = RIG_SPORTS[sp().id] ? rigV() : null, sid = sp().id;
      if (!V) { var f = buildPlayer(K, o); f.scale.setScalar(hs); if (own) f.rotation.y = Math.PI; return { fig: f }; }
      var fem = o.gender === 'f', R = V.player(rigKit(o.shirt, o.shorts, o.sock || o.shirt, o.trim || '#ffffff'), { num: o.num, name: '', skin: (SKIN_IDX[o.skin] != null ? SKIN_IDX[o.skin] : i) % 5, hair: fem ? 3 : (i * 5 + 2) % 4, hcol: (i * 3 + 1) % 4, h: fem ? 1.72 : 1.8 + ((i * 7) % 5) * 0.02, keeper: !!gk && !o.swim, cap: !!o.captain, boot: i % 3, pony: fem,
        gear: sid === 'roller' ? 'skates' : sid === 'tennis' ? 'racket' : null, swimCap: o.swim ? (o.cap || o.shirt) : null });
      if (sid === 'roller') { var st0 = new THREE.Group(); R.arms[1].wr.add(st0); st0.position.y = -0.06; st0.rotation.x = 0.5; // crosse en plus des patins
        var sh0 = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 1.3, 6), new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.4 })); sh0.position.y = -0.55; st0.add(sh0);
        var bl0 = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.07, 0.3), new THREE.MeshStandardMaterial({ color: gk ? 0xf3f3f3 : 0xf2b33d, roughness: 0.5 })); bl0.position.set(0, -1.2, 0.12); st0.add(bl0); if (gk) st0.scale.set(1, 0.75, 1); }
      R.root.traverse(function (m) { if (m.isMesh) { m.castShadow = true; m.receiveShadow = false; } });
      var w = new THREE.Group(); w.add(R.root); w.scale.setScalar(hs / 1.8);
      var s0 = { x: 0, z: 0, yaw: own ? Math.PI : 0, spd: 0, phase: i * 1.3, act: null, actT: 0, actDur: 0, actSide: 1, seed: i, style: o.swim ? 'swim' : sid === 'roller' ? 'skate' : null, stick: sid === 'roller' };
      V.pose(R, s0, null);
      return { fig: w, rig: R, st: s0 };
    }
    function disposeRig(t) {
      t.rig.root.traverse(function (n) { if (n.isMesh && n.material && n.material.map) { n.material.map.dispose(); n.material.dispose(); } });
      t.g.children.forEach(function (c) { if (c !== t.wrap) dispose(c); });
    }
    var animLast = 0;
    function animRigs(now) {
      var dt = animLast ? Math.min(0.1, (now - animLast) / 1000) : 0; animLast = now; if (!dt) return;
      var V = S.rigV; if (!V) return; var k = hScale() / 1.8;
      tokens.forEach(function (tk) {
        if (!tk.rig) return; var p = tk.g.position, s = tk.st;
        if (!tk.lp) tk.lp = p.clone();
        var v = Math.hypot(p.x - tk.lp.x, p.z - tk.lp.z) / k / dt; tk.lp.copy(p);
        s.spd += (Math.min(9, v) - s.spd) * Math.min(1, dt * 7);
        s.phase = (s.phase + dt * (s.spd > 0.3 ? 0.9 + s.spd * 0.125 : 0.25) * Math.PI * 2) % (Math.PI * 2);
        if (s.act) { s.actT += dt; if (s.actT >= s.actDur) s.act = null; }
        V.pose(tk.rig, s, null);
      });
    }
    // au début de chaque phase de la simulation : le joueur qui a le ballon fait la passe (au pied ou à la main) ou frappe ; on fête les buts
    function rigActs(sm) {
      var n = sm.steps.length, A = sm.steps[sm.i], B = sm.steps[(sm.i + 1) % n], id = sp().id; if (!A || !B || !A.ball || !B.ball || id === 'athle') return;
      if (A.goal) tokens.forEach(function (tk, i) { if (tk.rig && tk.opp == null && A.pos[i] && Math.hypot(A.pos[i][0] - A.ball[0], A.pos[i][1] - A.ball[1]) < 30) { tk.st.act = 'celebrate'; tk.st.actT = 0; tk.st.actDur = 1.4; } });
      var bd = Math.hypot(B.ball[0] - A.ball[0], B.ball[1] - A.ball[1]); if (bd < 4) return;
      var best = null, md = 7;
      tokens.forEach(function (tk, i) { if (!tk.rig) return; var pa = tk.opp != null ? A.opp && A.opp[tk.opp] : A.pos[i]; if (!pa) return; var d = Math.hypot(pa[0] - A.ball[0], pa[1] - A.ball[1]); if (d < md) { md = d; best = tk; } });
      if (!best) return;
      var big = !!B.goal || bd > 30 || (B.lob || 0) > 0.5, act = HAND_SPORTS[id] && !(id === 'rugby' && big && (B.lob || 0) > 0.5) ? 'throw' : big ? 'kick' : 'pass';
      if (id === 'waterpolo') act = 'throw'; else if (id === 'tennis') { act = sm.i === 0 ? 'serve' : 'swing'; best.st.actSide = Math.random() < 0.6 ? 1 : -1; } else if (id === 'roller') act = 'slap';
      else if (id === 'basket') act = B.goal ? 'shoot' : 'throw'; else if (id === 'hand' && B.goal) act = 'jumpthrow';
      else if (id === 'volley') { var nx2 = sm.steps[(sm.i + 2) % n]; act = nx2 && nx2.goal ? 'set' : B.goal ? 'spike' : (sm.i === 0 ? 'dig' : 'set'); if (B.goal) act = 'spike'; }
      best.st.act = act; best.st.actT = 0; best.st.actDur = act === 'shoot' || act === 'jumpthrow' || act === 'spike' ? 0.8 : act === 'serve' ? 0.9 : act === 'set' || act === 'dig' ? 0.5 : act === 'throw' ? 0.55 : act === 'swing' ? 0.6 : act === 'slap' ? (big ? 0.5 : 0.38) : big ? 0.5 : 0.36;
    }
    function build() {
      if (sim) { sim = null; hush(); setSimBtn(); }
      tokens.forEach(function (t) { S.root.remove(t.g); if (t.rig) disposeRig(t); else dispose(t.g); }); tokens = []; clearJfqG(); jfqRes = null;
      var x = sp(), kit = KITS[L.kit], F = (L.pos[x.id] && L.pos[x.id].length === x.forms[form()].length) ? L.pos[x.id] : x.forms[form()], N = names(), C = cap(), hs = hScale();
      F.forEach(function (pct, i) {
        var gk = i === x.gk, lib = i === x.libero;
        var gender = L.gender === 'mixte' ? (i % 2 ? 'f' : 'h') : L.gender;
        var mk = makeFig({ gender: gender, skin: SKINS[(i * 3 + 1) % SKINS.length], hair: HAIRS[(i * 5 + 2) % HAIRS.length], style: i,
          shirt: gk ? (x.pool ? kit[1] : '#c6e03a') : lib ? kit[2] : kit[1], shorts: x.id === 'basket' ? kit[1] : (gk ? '#222222' : lerpCol(kit[1], '#000000', 0.35)), sock: gk ? '#222222' : kit[1], trim: kit[2],
          captain: i === C, num: i + 1, swim: !!x.pool, cap: x.pool ? (gk ? '#d0473e' : kit[1]) : null, gear: x.id === 'roller' ? 'roller' : x.id === 'tennis' ? 'tennis' : x.id === 'athle' ? 'athle' : null }, i, true, gk, hs), fig = mk.fig;
        var grp = new THREE.Group(); grp.add(fig); grp.position.copy(toPos(pct));
        var ring = new THREE.Mesh(new THREE.RingGeometry(hs * 0.22, hs * 0.3, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(kit[2]).convertSRGBToLinear(), transparent: true, opacity: 0.85, depthWrite: false })); ring.position.y = 0.0015; grp.add(ring);
        if (L.lab !== 'aucune') { var numOnly = L.lab === 'num', spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: texFromCanvas(THREE, labelCanvas(i + 1, numOnly ? (i === C ? 'C' : '') : N[i] + (i === C ? ' (C)' : ''), kit), true), depthTest: false }));
        if (numOnly) spr.scale.set(0.07, 0.035, 1); else spr.scale.set(0.11, 0.055, 1); spr.position.y = hs * (x.pool ? 0.85 : 1.1) + 0.03; grp.add(spr); }
        grp.userData.index = i; S.root.add(grp); tokens.push({ g: grp, rig: mk.rig, st: mk.st, wrap: mk.rig ? fig : null });
      });
      ball = buildBall(K, x.ball); var bs = Math.max(1, hs * u / 1.75) * 1.25 / u; ball.scale.setScalar(bs);
      // équipe adverse en face (à la demande) : système miroir, maillot d'une autre couleur, déplaçable au doigt
      if (oppOn()) oppBase().forEach(function (pct, j) {
        var ok = KITS[oppKit()], ogk = j === x.gk;
        var mk = makeFig({ gender: L.gender === 'mixte' ? (j % 2 ? 'h' : 'f') : L.gender, skin: SKINS[(j * 5 + 3) % SKINS.length], hair: HAIRS[(j * 3 + 1) % HAIRS.length], style: j + 3,
          shirt: ogk ? (x.pool ? ok[1] : '#e05a2a') : ok[1], shorts: ogk ? '#222222' : lerpCol(ok[1], '#000000', 0.35), sock: ogk ? '#222222' : ok[1], trim: ok[2], num: j + 1, swim: !!x.pool, cap: x.pool ? (ogk ? '#d0473e' : ok[1]) : null, gear: x.id === 'roller' ? 'roller' : x.id === 'tennis' ? 'tennis' : null }, j + 3, false, ogk, hs), fig = mk.fig;
        var grp = new THREE.Group(); grp.add(fig); grp.position.copy(toPos(pct));
        var ring = new THREE.Mesh(new THREE.RingGeometry(hs * 0.22, hs * 0.3, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(ok[2]).convertSRGBToLinear(), transparent: true, opacity: 0.85, depthWrite: false })); ring.position.y = 0.0015; grp.add(ring);
        if (L.lab !== 'aucune') { var spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: texFromCanvas(THREE, labelCanvas(j + 1, '', ok), true), depthTest: false })); spr.scale.set(0.07, 0.035, 1); spr.position.y = hs * (x.pool ? 0.85 : 1.1) + 0.025; grp.add(spr); }
        grp.userData.index = 'o' + j; S.root.add(grp); tokens.push({ g: grp, opp: j, rig: mk.rig, st: mk.st, wrap: mk.rig ? fig : null });
      });
      var bp = L.ball[x.id] || x.ballAt || [50, 50]; ball.position.copy(toPos(bp)); ball.userData.index = 'ball'; S.root.add(ball); tokens.push({ g: ball });
      if (typeof renderDraw === 'function' && drawBar) renderDraw();
    }
    /* ----- Dessin tactique au doigt : courses (pointillés), passes (trait plein), zones ; posé sur le terrain, donc visible dans les captures, vidéos et PDF ----- */
    var drawOn = false, drawTool = 'course', drawCol = '#f2d43d', drawG = null, drawCur = null, drawPrev = null;
    var DRAW_COLS = [['#f2d43d', 'Jaune'], ['#ffffff', 'Blanc'], ['#ff4b4b', 'Rouge'], ['#3fd0ff', 'Cyan']];
    function strokes() { L.draw = L.draw || {}; return L.draw[sp().id] || (L.draw[sp().id] = []); }
    function ribbon(pts, w, dash, closed) { // bande plate le long du tracé (coordonnées de la scène)
      var v = [], acc = 0, P = closed ? pts.concat([pts[0]]) : pts;
      for (var i = 0; i < P.length - 1; i++) {
        var a = P[i], b = P[i + 1], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); if (l < 1e-6) continue;
        var nx = -dz / l * w / 2, nz = dx / l * w / 2, seg = dash ? Math.max(1, Math.ceil(l / 0.004)) : 1;
        for (var s = 0; s < seg; s++) {
          var t0 = s / seg, t1 = (s + 1) / seg, mid = acc + l * (t0 + t1) / 2; if (dash && (mid % 0.03) > 0.017) continue;
          var x0 = a.x + dx * t0, z0 = a.z + dz * t0, x1 = a.x + dx * t1, z1 = a.z + dz * t1;
          v.push(x0 + nx, 0, z0 + nz, x0 - nx, 0, z0 - nz, x1 + nx, 0, z1 + nz, x1 + nx, 0, z1 + nz, x0 - nx, 0, z0 - nz, x1 - nx, 0, z1 - nz);
        }
        acc += l;
      }
      var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); return g;
    }
    function strokeMesh(st) {
      var grp = new THREE.Group(), pts = st.p.map(function (q) { var v = toPos(q); return new THREE.Vector3(v.x, 0, v.z); }); if (pts.length < 2) return grp;
      var mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(st.c), transparent: true, opacity: 0.95, depthWrite: false, depthTest: false, side: THREE.DoubleSide, toneMapped: false }), w = 0.0065;
      if (st.t === 'zone') {
        var sh = new THREE.Shape(); pts.forEach(function (p, i) { if (i) sh.lineTo(p.x, -p.z); else sh.moveTo(p.x, -p.z); });
        var fill = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: new THREE.Color(st.c), transparent: true, opacity: 0.22, depthWrite: false, depthTest: false, side: THREE.DoubleSide, toneMapped: false })); fill.rotation.x = -Math.PI / 2; fill.renderOrder = 4; grp.add(fill);
        var ol = new THREE.Mesh(ribbon(pts, w * 0.7, false, true), mat); ol.renderOrder = 5; grp.add(ol); return grp;
      }
      var line = new THREE.Mesh(ribbon(pts.slice(0, -1).concat([pts[pts.length - 1]]), w, st.t === 'course'), mat); line.renderOrder = 5; grp.add(line);
      // pointe de flèche orientée sur les derniers centimètres du tracé
      var e = pts[pts.length - 1], k = pts.length - 2; while (k > 0 && pts[k].distanceTo(e) < 0.02) k--; var d = e.clone().sub(pts[k]); d.y = 0; if (d.length() < 1e-6) return grp; d.normalize();
      var hl = 0.03, hw = 0.022, bx = e.x - d.x * hl, bz = e.z - d.z * hl, g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([e.x, 0, e.z, bx - d.z * hw / 2, 0, bz + d.x * hw / 2, bx + d.z * hw / 2, 0, bz - d.x * hw / 2], 3));
      var head = new THREE.Mesh(g, mat); head.renderOrder = 5; grp.add(head); return grp;
    }
    function renderDraw(list) {
      if (drawG) { S.root.remove(drawG); dispose(drawG); }
      drawG = new THREE.Group(); drawG.position.y = y0u + 0.002; S.root.add(drawG);
      (list || strokes()).forEach(function (st) { drawG.add(strokeMesh(st)); });
      if (drawCur && drawCur.p.length > 1) drawG.add(strokeMesh(drawCur));
    }
    function setDraw(on) {
      drawOn = on; drawBtn.setAttribute('aria-pressed', String(on)); drawBar.style.display = on ? '' : 'none';
      setHint(on ? 'Tracez au doigt sur le terrain · ' + { course: 'course du joueur (pointillés)', passe: 'passe (trait plein)', zone: 'zone (entourez-la)' }[drawTool] : 'Faites glisser un joueur ou le ballon · deux doigts pour zoomer');
    }
    var drawBtn = tool('✏', 'Dessiner', function () { if (sim) stopSim(); setDraw(!drawOn); }, 'Dessiner courses, passes et zones');
    var drawBar = el('div', { class: 'cbar-drawbar', role: 'toolbar', 'aria-label': 'Dessin tactique', style: 'display:none' });
    function drawBarUi() {
      drawBar.innerHTML = '';
      [['course', '┄➜', 'Course (pointillés)'], ['passe', '━➜', 'Passe (trait plein)'], ['zone', '◯', 'Zone']].forEach(function (t) { var b = btn(t[1], function () { drawTool = t[0]; drawBarUi(); setDraw(true); }); b.title = t[2]; b.setAttribute('aria-label', t[2]); b.setAttribute('aria-pressed', String(drawTool === t[0])); drawBar.appendChild(b); });
      DRAW_COLS.forEach(function (c) { var b = el('button', { type: 'button', class: 'cbar-swatch', title: c[1], 'aria-label': 'Couleur ' + c[1], style: 'background:' + c[0] }); b.setAttribute('aria-pressed', String(drawCol === c[0])); b.onclick = function () { drawCol = c[0]; drawBarUi(); }; drawBar.appendChild(b); });
      [['↶', 'Annuler le dernier trait', function () { strokes().pop(); save(); renderDraw(); }], ['✕', 'Tout effacer', function () { L.draw[sp().id] = []; save(); renderDraw(); }], ['✓', 'Terminer le dessin', function () { setDraw(false); }]].forEach(function (a, i) { var b = btn(a[0], a[2], i === 2); b.title = a[1]; b.setAttribute('aria-label', a[1]); drawBar.appendChild(b); });
    }
    drawBarUi(); stage.appendChild(drawBar);
    function drawPoint(e) { var p = groundAtDraw(e); if (!p) return null; var f = fitOf(), mx = W / 2 / (W * f) * 100 + 4, q = fromPos(p); return [Math.max(-4, Math.min(104, q[0])), Math.max(-4, Math.min(104, q[1]))]; }
    stage.addEventListener('pointerdown', function (e) { if (!drawOn || e.target !== S.renderer.domElement) return; var q = drawPoint(e); if (!q) return; drawCur = { t: drawTool, c: drawCol, p: [q] }; try { stage.setPointerCapture(e.pointerId); } catch (er) {} e.preventDefault(); });
    stage.addEventListener('pointermove', function (e) { if (!drawOn || !drawCur) return; var q = drawPoint(e); if (!q) return; var l = drawCur.p[drawCur.p.length - 1]; if (Math.hypot(q[0] - l[0], q[1] - l[1]) < 0.8) return; drawCur.p.push(q); renderDraw(); });
    stage.addEventListener('pointerup', function () { if (!drawOn || !drawCur) return; var c = drawCur; drawCur = null; if (c.p.length > 2 || (c.t !== 'zone' && c.p.length > 1)) { strokes().push(c); save(); } renderDraw(); });
    buildField(); build(); locate();
    var ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), drag = null;
    function ndc(e) { var r = S.renderer.domElement.getBoundingClientRect(); return new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); }
    function pick(e) { if (sim || drawOn) return null; ray.setFromCamera(ndc(e), S.camera); var hits = ray.intersectObjects(tokens.map(function (t) { return t.g; }), true); if (!hits.length) return null; var o = hits[0].object; while (o && o.userData.index == null) o = o.parent; return o; }
    function dragLabel(o) { return o.userData.index === 'ball' ? 'Déplacez ' + (BALLS[sp().ball] || {}).label.toLowerCase() : String(o.userData.index).charAt(0) === 'o' ? 'Déplacez l’adversaire n° ' + (+String(o.userData.index).slice(1) + 1) : 'Déplacez ' + names()[o.userData.index]; }
    var lift = 0; // hauteur du joueur « soulevé » par la main (il retombe en le lâchant)
    function groundAtDraw(e) { return groundAt(e); }
    function groundAt(e) { plane.constant = -y0u * S.root.scale.y - S.root.position.y; ray.setFromCamera(ndc(e), S.camera); var p = new THREE.Vector3(); if (!ray.ray.intersectPlane(plane, p)) return null; return S.root.worldToLocal(p); }
    function moveDrag(e, off) {
      var p = groundAt(e); if (!p) return; if (off) { p.x += off.x; p.z += off.z; }
      var mx = W / 2 + (drag.userData.index === 'ball' ? sp().mg / u : 0), mz = H / 2 + (drag.userData.index === 'ball' ? sp().mg / u : 0);
      p.x = Math.max(-mx, Math.min(mx, p.x)); p.z = Math.max(-mz, Math.min(mz, p.z)); drag.position.set(p.x, y0u + lift, p.z);
    }
    function endDrag() {
      var x = sp(); drag.position.y = y0u;
      if (drag.userData.index === 'ball') { L.ball[x.id] = fromPos(drag.position); }
      else if (String(drag.userData.index).charAt(0) === 'o') { var O = oppBase().slice(); O[+String(drag.userData.index).slice(1)] = fromPos(drag.position); L.oppPos = L.oppPos || {}; L.oppPos[x.id] = O; }
      else { var F = ((L.pos[x.id] && L.pos[x.id].length === x.forms[form()].length) ? L.pos[x.id] : x.forms[form()]).slice(); F[drag.userData.index] = fromPos(drag.position); L.pos[x.id] = F; }
      bounce(drag); save(); drag = null; lift = 0;
      if (jfqRes) askJfq(true);
    }
    stage.addEventListener('pointerdown', function (e) { if (hand.mode === 'drag') return; var o = pick(e); if (o) { drag = o; stage.setPointerCapture(e.pointerId); setHint(dragLabel(o)); } });
    stage.addEventListener('pointermove', function (e) { if (drag && hand.mode !== 'drag') moveDrag(e); });
    stage.addEventListener('pointerup', function () { if (!drag || hand.mode === 'drag') return; endDrag(); setHint('Faites glisser un joueur ou le ballon · deux doigts pour zoomer'); });
    /* ----- Pilotage à la main devant la caméra (js/ar-main.js) : pincer pour saisir, deux mains pour zoomer ----- */
    var handOn = false, hand = { mode: null, hover: null };
    function nearest(h) {
      // la main n'est pas aussi précise qu'un doigt sur l'écran : on prend le joueur le plus proche du point de pince
      var r = stage.getBoundingClientRect(), best = null, bd = Math.max(40, h.size * 0.3), v = new THREE.Vector3();
      var o = pick({ clientX: r.left + h.x, clientY: r.top + h.y }); if (o) return o;
      if (sim) return null;
      var cr = S.renderer.domElement.getBoundingClientRect();
      tokens.forEach(function (t) { t.g.getWorldPosition(v); v.project(S.camera); var sx = cr.left - r.left + (v.x + 1) / 2 * cr.width, sy = cr.top - r.top + (1 - v.y) / 2 * cr.height, d = Math.hypot(sx - h.x, sy - h.y); if (d < bd) { bd = d; best = t.g; } });
      return best;
    }
    function hover(o) { if (hand.hover === o) return; if (hand.hover) hand.hover.scale.setScalar(hand.hover.userData.s0 || 1); hand.hover = o; if (o) { o.userData.s0 = o.scale.x; o.scale.setScalar(o.userData.s0 * 1.18); } }
    function clampDist(d) { return Math.max(S.limits.dmin, Math.min(S.limits.dmax, d)); }
    function freeView() { if (L.angle !== 'libre') setAngle('libre'); }
    S.handFrame = function (hands) {
      if (!handOn) return;
      var r = stage.getBoundingClientRect(), P = hands.filter(function (h) { return h.pinch; });
      function ev(h) { return { clientX: r.left + h.x, clientY: r.top + h.y }; }
      if (P.length >= 2) {
        // deux mains qui pincent : on écarte pour zoomer, on fait tourner pour faire pivoter le terrain
        if (drag) endDrag();
        var a = P[0], b = P[1], D = Math.hypot(a.x - b.x, a.y - b.y) || 1, A = Math.atan2(b.y - a.y, b.x - a.x);
        if (hand.mode !== 'two') { hand.mode = 'two'; hand.D0 = D; hand.A0 = A; hand.d0 = S.view.dist; hand.y0 = S.view.yaw; hand.o0 = S.view.yawOff || 0; freeView(); hover(null); setHint('Écartez les mains pour zoomer, rapprochez-les pour dézoomer'); }
        S.view.dist = clampDist(hand.d0 * hand.D0 / D); var dy = A - hand.A0; S.view.yaw = hand.y0 - dy; S.view.yawOff = hand.o0 - dy; S.placeCam();
        return;
      }
      if (P.length === 1) {
        var h = P[0];
        if (hand.mode === 'two' || !hand.mode) {
          // on saisit le joueur qui était en surbrillance juste avant de pincer (sinon le plus proche de la pince)
          var o = hand.mode || sim ? null : (hand.hover || nearest(h));
          if (o) { hover(null); drag = o; lift = 0; hand.mode = 'drag'; var g0 = groundAt(ev(h)); hand.off = g0 ? { x: o.position.x - g0.x, z: o.position.z - g0.z } : null; setHint('✊ ' + dragLabel(o) + ' · ouvrez les doigts pour le poser'); }
          else { hand.mode = 'view'; hand.x0 = h.x; hand.yy0 = h.y; hand.s0 = h.size; hand.d0 = S.view.dist; hand.y0 = S.view.yaw; hand.o0 = S.view.yawOff || 0; hand.p0 = S.view.pitch; freeView(); hover(null); setHint('Main sur le terrain : glissez pour tourner, avancez la main pour zoomer'); }
        }
        if (hand.mode === 'drag' && drag) { lift += (0.012 - lift) * 0.25; moveDrag(ev(h), hand.off); return; }
        if (hand.mode === 'view') {
          // une main qui pince dans le vide : glisser = tourner autour, rapprocher la main de la caméra = zoomer
          var w = r.width || 1, dy2 = (h.x - hand.x0) / w * 3.2;
          S.view.yaw = hand.y0 - dy2; S.view.yawOff = hand.o0 - dy2;
          if (!dioOn) S.view.pitch = Math.max(S.limits.pmin, Math.min(S.limits.pmax, hand.p0 + (h.y - hand.yy0) / (r.height || 1) * 2));
          S.view.dist = clampDist(hand.d0 * Math.pow(hand.s0 / h.size, 1.6)); S.placeCam();
        }
        return;
      }
      // main ouverte : on lâche ce qu'on tenait, et le joueur visé grossit un peu
      if (drag && hand.mode === 'drag') { endDrag(); }
      if (hand.mode) setHint('✋ Pincez (pouce + index) un joueur pour le saisir · deux mains pour zoomer');
      hand.mode = null;
      hover(hands.length && !sim ? nearest(hands[0]) : null);
    };
    S.setHand = function (on) {
      handOn = on; if (!on) { if (drag && hand.mode === 'drag') endDrag(); hand.mode = null; hover(null); }
      setHint(on ? '✋ Montrez votre main à la caméra · pincez (pouce + index) un joueur pour le saisir' : (dioOn ? 'Joueurs, ballon et lignes du terrain posés sur l’image de votre caméra' : 'Faites glisser un joueur ou le ballon · deux doigts pour zoomer'));
    };
    // lumière de la pièce : en mode caméra, les joueurs prennent la couleur et la luminosité de ce que filme la caméra
    var room = null, roomT = 0;
    function roomTick() {
      if (!dioOn || !st.video || !window.CasaMain) { if (room) { room = null; ambience(); } return; }
      var now = performance.now(); if (now - roomT < 400) return; roomT = now;
      var m = window.CasaMain.roomLight(st.video); if (!m) return;
      if (!room) room = { exp: S.renderer.toneMappingExposure, hc: env.hemi.color.clone(), hg: env.hemi.groundColor.clone(), si: env.sun.intensity, sc: env.sun.color.clone() };
      var tint = new THREE.Color(m.r, m.g, m.b).convertSRGBToLinear(), mx = Math.max(tint.r, tint.g, tint.b, 1e-3); tint.multiplyScalar(1 / mx);
      var f = Math.max(0.55, Math.min(1.3, 0.5 + m.lum * 1.15));
      S.renderer.toneMappingExposure += (room.exp * f - S.renderer.toneMappingExposure) * 0.35;
      env.hemi.color.copy(room.hc).lerp(tint, 0.55); env.hemi.groundColor.copy(room.hg).lerp(tint.clone().multiplyScalar(0.6), 0.5);
      env.sun.color.copy(room.sc).lerp(tint, 0.35);
    }
    var bounceT = null; function bounce(g) { bounceT = { g: g, t0: performance.now() }; }
    orbitControls(S, stage, function (e) { return drawOn || !!pick(e); });
    S.tick = function (t) {
      env.tick(); if (stad) stad.ticks.forEach(function (f) { f(t); }); roomTick();
      if (sim) simTick(performance.now()); animRigs(performance.now()); camTick(); if (sim) return;
      if (bounceT) { var k = (performance.now() - bounceT.t0) / 700; if (k > 1) { bounceT.g.position.y = y0u; bounceT = null; } else bounceT.g.position.y = y0u + Math.abs(Math.sin(k * Math.PI * 2.5)) * (1 - k) * 0.03; }
    };
    S.onCamera = function (on) { dioOn = on; applySupport(); setHint(on ? 'Joueurs, ballon et lignes du terrain posés sur l’image de votre caméra' : 'Faites glisser un joueur ou le ballon · deux doigts pour zoomer'); };
    /* ----- Simulation de jeu : joueurs et ballon se déplacent selon le système de jeu choisi ----- */
    // Positions en % comme les systèmes (y = 0 : en-but / but adverse, en haut). Chaque étape = une phase de jeu,
    // avec son commentaire en français, anglais et arabe (lu par la voix du téléphone si le commentaire audio est activé).
    function simSteps(x, F, f) {
      var id = x.id, n = F.length, bp = fromPos(ball.position), P = (x.postes && x.postes[f]) || [];
      var NM = names(), team = L.team || 'Casa Besports';
      function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
      function S(say, pos, b, o) { return Object.assign({ say: say, label: say.fr, pos: pos.map(function (p) { return p.slice(); }), ball: b ? b.slice() : bp }, o || {}); }
      function at(p, dy) { return [p[0], p[1] + (dy == null ? -1.5 : dy)]; } // ballon au pied, juste devant le joueur
      function cp(Q) { return Q.map(function (p) { return p.slice(); }); }
      function nm(j, lg) { return pname(NM[j], lg); }
      // trois langues d'un coup : t('fr {a}', 'en {a}', 'ar {a}', { a: indice du joueur ou texte })
      function t(fr, en, ar, v) { var o = { fr: fr, en: en, ar: ar }; Object.keys(o).forEach(function (lg) { o[lg] = o[lg].replace(/\{(\w+)\}/g, function (m, k) { var val = v && v[k]; return typeof val === 'number' ? nm(val, lg) : val == null ? '' : (typeof val === 'object' ? val[lg] : val); }); o[lg] = (o[lg].charAt(0).toUpperCase() + o[lg].slice(1)).replace(/([.!?…]\s+)([a-zà-ÿ])/g, function (m, a, c) { return a + c.toUpperCase(); }); }); return o; }
      function poste(re, list) { for (var j = 0; j < n; j++) if (re.test(P[j] || '') && (!list || list.indexOf(j) >= 0)) return j; return null; }
      var G = { football: { push: [-8, -18, -28], minY: 9, goal: -4, box: 12 }, hand: { push: [-10, -22, -34], minY: 20, goal: -3, box: 18 },
        waterpolo: { push: [-10, -22, -34], minY: 10, goal: -3, box: 12 }, roller: { push: [-10, -22, -32], minY: 12, goal: 6, box: 14 },
        basket: { push: [-18, -34, -48], minY: 8, goal: 3, box: 14 } }[id];
      if (G) {
        var gk = x.gk, out = [], i; for (i = 0; i < n; i++) if (i !== gk) out.push(i);
        var byY = out.slice().sort(function (a, b) { return F[b][1] - F[a][1]; }), tt = Math.max(1, Math.round(byY.length / 3));
        var central = function (l) { return l.slice().sort(function (a, b) { return Math.abs(F[a][0] - 50) - Math.abs(F[b][0] - 50); })[0]; };
        var wide = function (l) { return l.slice().sort(function (a, b) { return Math.abs(F[b][0] - 50) - Math.abs(F[a][0] - 50); })[0]; };
        var deep = byY.slice(0, tt), front = byY.slice(byY.length - tt), mid = byY.slice(tt, byY.length - tt); if (!mid.length) mid = deep;
        var p0 = gk >= 0 ? gk : central(deep), p1 = central(deep.filter(function (j) { return j !== p0; })); if (p1 == null) p1 = central(mid);
        var p2 = central(mid.filter(function (j) { return j !== p1; })); if (p2 == null) p2 = central(mid);
        var p3 = wide(front.concat(mid).filter(function (j) { return j !== p2; })), p4 = central(front.filter(function (j) { return j !== p3; })); if (p4 == null) p4 = central(mid.filter(function (j) { return j !== p3; })); if (p4 == null) p4 = p3;
        // la logique de chaque système : qui construit, qui prend la largeur, qui finit
        var wideTxt = t('Débordement de {a} sur le côté !', '{a} goes wide down the flank!', '{a} ينطلق على الجهة!', { a: p3 }), finTxt = null, ex = {}, exEx = null;
        if (id === 'football') {
          var dc = poste(/^DC$/), mc = poste(/^(MDC|MC|MOC)$/); if (dc != null) p1 = dc; if (mc != null) p2 = mc;
          if (f === '4-3-3') { p3 = poste(/^(AG|AD)$/) != null ? poste(/^(AG|AD)$/) : p3; p4 = poste(/^BU$/) != null ? poste(/^BU$/) : p4; p2 = poste(/^MDC$/) != null ? poste(/^MDC$/) : p2;
            wideTxt = t('Le 4-3-3 s’étire : l’ailier {a} prend la largeur et élimine son vis-à-vis !', 'The 4-3-3 stretches play: winger {a} hugs the touchline and beats his man!', 'خطة 4-3-3 تفتح الملعب: الجناح {a} يتوسع ويتخطى مدافعه!', { a: p3 }); }
          else if (f === '3-5-2') { p3 = poste(/^(PG|PD)$/) != null ? poste(/^(PG|PD)$/) : p3; p4 = poste(/^BU$/) != null ? poste(/^BU$/) : p4; ex[p3] = [0, -14];
            wideTxt = t('En 3-5-2, c’est le piston {a} qui avale tout le couloir !', 'In the 3-5-2 it is wing-back {a} who bombs forward down the channel!', 'في خطة 3-5-2 الظهير الجناح {a} يكتسح الرواق!', { a: p3 }); }
          else if (f === '4-4-2') { p3 = poste(/^(MG|MD)$/) != null ? poste(/^(MG|MD)$/) : p3; p4 = poste(/^BU$/) != null ? poste(/^BU$/) : p4;
            var bu2 = null; for (var b2 = n - 1; b2 >= 0; b2--) if (P[b2] === 'BU' && b2 !== p4) { bu2 = b2; break; } if (bu2 != null) exEx = bu2;
            wideTxt = t('Le 4-4-2 bien en place : le milieu excentré {a} part dans le dos de la défense !', 'A classic 4-4-2: wide midfielder {a} runs in behind the defence!', 'خطة 4-4-2 الكلاسيكية: لاعب الوسط {a} ينطلق خلف الدفاع!', { a: p3 }); }
          else if (f === '4-2-3-1') { p3 = poste(/^(AG|AD)$/) != null ? poste(/^(AG|AD)$/) : p3; p4 = poste(/^MOC$/) != null ? poste(/^MOC$/) : p4;
            wideTxt = t('Le 4-2-3-1 joue entre les lignes : {a} attaque l’espace sur l’aile !', 'The 4-2-3-1 plays between the lines: {a} attacks the space out wide!', 'خطة 4-2-3-1 تلعب بين الخطوط: {a} يهاجم المساحة على الجناح!', { a: p3 }); }
          finTxt = t('Centre de {a}… {b} est là !', '{a} whips in the cross… {b} is there!', 'عرضية من {a}... و{b} في المكان المناسب!', { a: p3, b: p4 });
        } else if (id === 'hand') {
          var ar0 = poste(/^Arrière/), dmc = poste(/^(Demi-centre|Avancé)$/), ail = poste(/^Ailier/), piv = poste(/^Pivot$/);
          if (ar0 != null) p1 = ar0; if (dmc != null) p2 = dmc; if (ail != null) p3 = ail; if (piv != null) p4 = f === '5-1' && dmc != null ? dmc : piv;
          wideTxt = f === '5-1' ? t('En 5-1, l’avancé {a} harcèle la base arrière, le ballon file vers {b} !', 'In the 5-1 the advanced defender {a} presses high, the ball flies out to {b}!', 'في خطة 5-1 المدافع المتقدم {a} يضغط، والكرة تنتقل إلى {b}!', { a: dmc != null ? dmc : p2, b: p3 })
            : t('Défense 6-0 bien alignée, et la contre-attaque part vers l’ailier {a} !', 'A flat 6-0 defence, and the counter goes out to winger {a}!', 'دفاع 6-0 منظم، والهجمة المرتدة نحو الجناح {a}!', { a: p3 });
          finTxt = t('Passe pour {b}, il s’élève au-dessus de la zone !', 'Feed for {b}, he rises above the D!', 'تمريرة إلى {b}، يرتقي فوق المنطقة!', { b: p4 });
        } else if (id === 'basket') {
          var men = poste(/^Meneur$/), pv = poste(/^Pivot$/), ai = poste(/^Ailier$/); var arr = poste(/^Arrière$/); if (arr != null) p1 = arr; if (men != null) p2 = men; if (ai != null) p3 = ai; if (pv != null) p4 = pv;
          wideTxt = t('Transition rapide ! {a} remonte le ballon, {b} court dans le couloir.', 'Fast break! {a} pushes the ball, {b} sprints down the wing.', 'هجمة سريعة! {a} يتقدم بالكرة و{b} ينطلق على الجناح.', { a: p2, b: p3 });
          finTxt = t('Pick and roll… {b} se présente seul sous le cercle !', 'Pick and roll… {b} rolls to the rim all alone!', 'حاجز ودوران... {b} وحيد تحت السلة!', { b: p4 });
        } else if (id === 'roller') {
          wideTxt = f === 'Losange' ? t('En losange, {a} monte côté gauche, la pointe fixe la défense.', 'In the diamond, {a} attacks the left side while the point holds the defence.', 'في خطة المعين، {a} يتقدم من اليسار والمهاجم يثبت الدفاع.', { a: p3 })
            : t('Le carré se déplace en bloc, {a} porte le palet sur l’aile.', 'The box moves as one, {a} carries the puck down the wing.', 'المربع يتحرك ككتلة واحدة، {a} يحمل القرص على الجناح.', { a: p3 });
        } else if (id === 'waterpolo') {
          var pt = poste(/^Pointe$/); if (pt != null) p4 = pt;
          wideTxt = t('Contre-attaque à la nage ! {a} sur l’aile, le 3-3 s’ouvre.', 'Swimming counter-attack! {a} on the wing, the 3-3 opens up.', 'هجمة مرتدة بالسباحة! {a} على الجناح وخطة 3-3 تنفتح.', { a: p3 });
          finTxt = t('Ballon pour la pointe {b}, dos au but…', 'Ball into the centre-forward {b}, back to goal…', 'الكرة لرأس الحربة {b} وظهره للمرمى...', { b: p4 });
        }
        if (!finTxt) finTxt = t('Passe décisive pour {b} !', 'The killer pass for {b}!', 'تمريرة حاسمة إلى {b}!', { b: p4 });
        var shift = function (dy, spread, extra) { return F.map(function (p, j) { if (j === gk) return [p[0], cl(p[1] + dy * 0.12, 82, 99)]; var q = [cl(50 + (p[0] - 50) * spread, 3, 97), cl(p[1] + dy, G.minY, 98)]; if (extra && extra[j]) { q[0] = cl(q[0] + extra[j][0], 3, 97); q[1] = cl(q[1] + extra[j][1], G.minY - 8, 98); } return q; }); };
        var s1 = shift(G.push[0], 1.05), s2 = shift(G.push[1], 1.1); ex[p3] = [F[p3][0] < 50 ? -8 : 8, (ex[p3] ? ex[p3][1] : 0) - 10]; var s3 = shift(G.push[2], 1.15, ex);
        var s4 = cp(s3); s4[p4] = [cl(50 + (F[p4][0] - 50) * 0.35, 32, 68), G.goal + G.box]; if (exEx != null) s4[exEx] = [cl(s4[p4][0] + (s4[p4][0] < 50 ? 14 : -14), 20, 80), G.goal + G.box + 4];
        var back = F.map(function (p, j) { return j === gk ? p.slice() : [50 + (p[0] - 50) * 0.8, cl(p[1] + 4, 0, 98)]; });
        var goalTxt = id === 'basket' ? t('PANIER ! {b} ! Quelle action de {team} !', 'BUCKET! {b}! What a play by {team}!', 'سلة! {b}! يا لها من لعبة رائعة من {team}!', { b: p4, team: team })
          : t('BUUUUT ! {b} ! Quelle action collective de {team} !', 'GOAL! {b}! What a team move from {team}!', 'هدددف! {b}! يا لها من هجمة جماعية رائعة من {team}!', { b: p4, team: team });
        return [
          S(id === 'basket' ? t('Ballon récupéré par {team}, remise en jeu pour {a}.', 'Turnover won by {team}, {a} inbounds the ball.', '{team} يستعيد الكرة، و{a} يعيدها إلى اللعب.', { a: p0, team: team }) : gk >= 0 ? t('{team} en {f}. {a} relance proprement.', '{team} lining up in a {f}. {a} plays it out from the back.', '{team} بخطة {f}. {a} يبدأ اللعب من الخلف.', { a: p0, team: team, f: f }) : t('{team} en {f}, remise en jeu pour {a}.', '{team} in a {f}, {a} takes the inbound.', '{team} بخطة {f}، {a} يعيد الكرة إلى اللعب.', { a: p0, team: team, f: f }), F, at(F[p0], -2.5)),
          S(t('{a} reçoit, construction patiente.', '{a} receives, patient build-up.', '{a} يستلم الكرة، بناء هادئ للهجمة.', { a: p1 }), s1, at(s1[p1]), { lob: id === 'basket' ? 0 : 0.3 }),
          S(t('Le bloc monte ! {a} oriente le jeu.', 'The whole team pushes up! {a} dictates play.', 'الفريق يتقدم! {a} يوجه اللعب.', { a: p2 }), s2, at(s2[p2])),
          S(wideTxt, s3, at(s3[p3]), { lob: 0.4 }),
          S(finTxt, s4, at(s4[p4]), { lob: id === 'football' ? 1 : 0.5 }),
          S(goalTxt, s4, [50, G.goal], { dur: 2200, lob: id === 'basket' ? 1.4 : 0.2, goal: true }),
          S(t('Tout le monde se replace, le bloc se resserre.', 'Everyone drops back into shape.', 'الجميع يعود إلى مركزه، والفريق يتماسك.', null), back, [50, 48], { dur: 2000 })
        ];
      }
      if (id === 'rugby' && n === 15) {
        var mv = function (dF, dB, over) { return F.map(function (p, j) { return over && over[j] ? over[j] : [p[0], cl(p[1] + (j < 8 ? dF : dB), -4, 98)]; }); };
        var r1 = mv(-2, -3), r2 = mv(-4, -8), r3 = mv(-6, -15), r4 = mv(-8, -24), r5 = mv(-10, -28, { 13: [92, -3] });
        return [
          S(t('Mêlée pour {team}, les huit avants poussent ensemble.', 'Scrum to {team}, all eight forwards drive together.', 'مجموعة الدفع لصالح {team}، المهاجمون الثمانية يدفعون معا.', { team: team }), F, [50, 61]),
          S(t('{a}, le demi de mêlée, sort le ballon.', 'Scrum-half {a} whips the ball away.', 'نصف المجموعة {a} يُخرج الكرة.', { a: 8 }), r1, at(r1[8], 1)),
          S(t('Passe vers l’arrière pour l’ouvreur {a}.', 'Back to the fly-half, {a}.', 'تمريرة إلى الخلف لصانع اللعب {a}.', { a: 9 }), r2, at(r2[9], 1), { lob: 0.3 }),
          S(t('{a} au centre, la ligne de trois-quarts s’étire.', '{a} in the centre, the back line spreads wide.', '{a} في الوسط، وخط الظهير يتوسع.', { a: 11 }), r3, at(r3[11], 1), { lob: 0.3 }),
          S(t('{a} fixe son vis-à-vis et décale !', '{a} draws the man and passes!', '{a} يجذب المدافع ويمرر!', { a: 12 }), r4, at(r4[12], 1), { lob: 0.3 }),
          S(t('ESSAI ! L’ailier {a} aplatit en coin pour {team} !', 'TRY! Winger {a} goes over in the corner for {team}!', 'محاولة! الجناح {a} يسجل في الزاوية لصالح {team}!', { a: 13, team: team }), r5, at(r5[13], 1), { lob: 0.3, dur: 2200, goal: true }),
          S(t('Tout le monde se replace.', 'Everyone back in position.', 'الجميع يعود إلى مركزه.', null), F, [50, 61], { dur: 2000 })
        ];
      }
      if (id === 'volley' && n === 6) {
        var v1 = cp(F); v1[0] = [62, 54];
        var v2 = cp(v1); v2[1] = [80, 62];
        var v3 = cp(v2); v3[1] = [78, 53]; v3[2] = [55, 56];
        return [
          S(t('Service adverse, {team} en réception.', 'Opponents serving, {team} ready to receive.', 'إرسال المنافس، و{team} في الاستقبال.', { team: team }), F, [50, 3]),
          S(t('Belle réception du libéro {a}, le passeur {b} file au filet.', 'Great dig from libero {a}, setter {b} runs to the net.', 'استقبال رائع من الليبرو {a}، والمعد {b} يتقدم نحو الشبكة.', { a: 5, b: 0 }), v1, at(F[5], -3), { lob: 1.2 }),
          S(t('Passe haute de {a}…', 'High set from {a}…', 'تمريرة عالية من {a}...', { a: 0 }), v2, [62, 52], { lob: 1.2 }),
          S(t('{a} s’envole et frappe !', '{a} takes off and hammers it!', '{a} يرتقي ويضرب بقوة!', { a: 1 }), v3, [78, 51], { lob: 1.4 }),
          S(t('POINT pour {team} !', 'POINT to {team}!', 'نقطة لصالح {team}!', { team: team }), v3, [28, 18], { dur: 1800, goal: true }),
          S(t('Rotation et replacement.', 'Rotate and reset.', 'دوران وعودة إلى المراكز.', null), F, [50, 3], { dur: 1800 })
        ];
      }
      if (id === 'tennis') {
        var duo = n > 1, pl = function (x0, y0, bx) { var Q = [[x0, y0]]; if (duo) Q.push([cl(bx, 32, 68), 63]); return Q; };
        return [
          S(t('{a} au service.', '{a} to serve.', '{a} على الإرسال.', { a: 0 }), pl(F[0][0], F[0][1], 60), [F[0][0] + 2, F[0][1] - 1]),
          S(t('Service croisé, bien placé.', 'Cross-court serve, well placed.', 'إرسال قطري متقن.', null), pl(50, 86, 40), [36, 24], { lob: 0.5 }),
          S(t('Retour adverse, {a} se déplace.', 'The return comes back, {a} moves across.', 'الكرة تعود، و{a} يتحرك.', { a: 0 }), pl(32, 84, 34), [33, 81], { lob: 0.5 }),
          S(t('Coup droit croisé de {a} !', 'Cross-court forehand from {a}!', 'ضربة أمامية قطرية من {a}!', { a: 0 }), pl(50, 86, 66), [68, 22], { lob: 0.5 }),
          S(t('Ça revient sur le revers…', 'It comes back to the backhand…', 'الكرة تعود إلى الضربة الخلفية...', null), pl(68, 84, 66), [67, 81], { lob: 0.5 }),
          S(t('Revers le long de la ligne : point gagnant pour {a} !', 'Backhand down the line: a winner for {a}!', 'ضربة خلفية على طول الخط: نقطة رابحة لصالح {a}!', { a: 0 }), pl(50, 86, 70), [76, 20], { lob: 0.4, dur: 2000, goal: true })
        ];
      }
      if (id === 'athle' && f === 'Relais 4×100') {
        var leg = function (k, d) { return athPct(trackXZ(4, k * 100 + d)); }, out2 = [S(t('Relais 4 fois 100 mètres pour {team}. À vos marques…', '4 by 100 metres relay for {team}. On your marks…', 'سباق التتابع 4 في 100 متر لـ{team}. خذوا أماكنكم...', { team: team }), [0, 1, 2, 3].map(function (k) { return leg(k, 0); }), null, { dur: 1200 })];
        var ord = [t('premier', 'first', 'الأول', null), t('deuxième', 'second', 'الثاني', null), t('troisième', 'third', 'الثالث', null), t('dernier', 'final', 'الأخير', null)];
        for (var r = 0; r < 4; r++) for (var j = 1; j <= 5; j++) out2.push(S(j === 1 ? t('{a}, {o} relayeur, est lancé !', '{a}, the {o} leg, is off!', '{a}، العدّاء {o}، ينطلق!', { a: r, o: ord[r] }) : { fr: '', en: '', ar: '' },
          [0, 1, 2, 3].map(function (k) { return k < r ? leg(k, 100) : k === r ? leg(k, j * 20) : leg(k, 0); }), null, { dur: 700, lin: true, still: 0, label: NM[r] + ' · relais ' + (r + 1) }));
        var lastR = out2[out2.length - 1]; lastR.say = t('Et {a} franchit la ligne ! Superbe relais de {team} !', 'And {a} crosses the line! A superb relay from {team}!', 'و{a} يعبر خط النهاية! تتابع رائع من {team}!', { a: 3, team: team }); lastR.label = lastR.say.fr; lastR.still = 0.6; lastR.dur = 2200; lastR.goal = true;
        return out2;
      }
      if (id === 'athle') {
        var fin = athPct([0, -TR.S / 2])[1], sp100 = function (k) { return F.map(function (p, j) { var v = 1 - ((j * 37) % 8) * 0.012; return [p[0], p[1] + (fin - p[1]) * Math.min(1, k * v)]; }); };
        var win = 0; F.forEach(function (p, j) { if (((j * 37) % 8) < ((win * 37) % 8)) win = j; });
        return [
          S(t('Finale du 100 mètres. À vos marques… Prêts…', 'The 100 metres final. On your marks… Set…', 'نهائي سباق 100 متر. خذوا أماكنكم... استعد...', null), F, null, { dur: 1500 }),
          S(t('Partez !', 'Go!', 'انطلق!', null), sp100(0.35), null, { lin: true, still: 0, dur: 1100 }),
          S(t('{a} prend l’avantage à mi-course !', '{a} hits the front at halfway!', '{a} يتقدم في منتصف السباق!', { a: win }), sp100(0.7), null, { lin: true, still: 0, dur: 1100 }),
          S(t('Victoire de {a} !', 'Victory for {a}!', 'الفوز من نصيب {a}!', { a: win }), sp100(1), null, { lin: true, still: 0.5, dur: 1900, goal: true }),
          S(t('Retour aux blocs.', 'Back to the blocks.', 'العودة إلى نقطة الانطلاق.', null), F, null, { dur: 1600 })
        ];
      }
      return null;
    }
    // noms par défaut traduits (« Joueur 7 » → « Player 7 » / « اللاعب 7 »), noms saisis gardés tels quels
    function pname(s, lg) {
      if (!s) return s; if (lg === 'fr') return s === 'Gardien' ? 'le gardien' : s; var m = /^(Joueur|Athlète) (\d+)$/.exec(s);
      if (m) return (lg === 'en' ? (m[1] === 'Joueur' ? 'Player ' : 'Athlete ') : (m[1] === 'Joueur' ? 'اللاعب ' : 'العدّاء ')) + m[2];
      if (s === 'Gardien') return lg === 'en' ? 'the goalkeeper' : 'الحارس'; return s;
    }
    /* ----- Le commentateur : voix de synthèse du téléphone (gratuite, sans serveur) ----- */
    // Commentaire « vivant » : la voix monte en rythme et en hauteur à mesure que l'action avance (heat 0 à 3),
    // des relances varient d'une simulation à l'autre, et le but est crié puis commenté.
    var renderPanelRef = null;
    var VOIX = { off: 'Sans commentaire', fr: 'Commentaire en français', en: 'Commentary in English', ar: 'تعليق بالعربية' };
    var LANGS = { fr: 'fr-FR', en: 'en-GB', ar: 'ar-SA' };
    var TONS = { vif: 'Commentateur enflammé', pose: 'Commentateur posé (séance)' };
    var PUBLICS = { off: 'Sans public', ambiance: 'Public : ambiance', ferveur: 'Public : ferveur des tribunes' };
    var RELANCES = {
      2: { fr: ['Attention…', 'Ça s’accélère !', 'Oh, regardez ça…', 'Ça sent bon !'], en: ['Watch this…', 'Here they come!', 'Oh, look at this…', 'This is promising!'], ar: ['انتبهوا...', 'تتسارع الأمور!', 'انظروا إلى هذا...'] },
      3: { fr: ['Incroyable !', 'Le stade explose !', 'Quelle merveille !', 'Mais quel geste !'], en: ['Unbelievable!', 'The place erupts!', 'What a moment!', 'What a finish!'], ar: ['لا يصدق!', 'الملعب ينفجر!', 'يا لها من لحظة!'] }
    };
    function pick1(a) { return a[Math.floor(Math.random() * a.length)]; }
    function tts() { return window.speechSynthesis && window.SpeechSynthesisUtterance ? window.speechSynthesis : null; }
    function pickVoice(lg) {
      var vs = (tts() && tts().getVoices()) || [], pre = lg.toLowerCase();
      var mine = vs.filter(function (v) { return (v.lang || '').toLowerCase().replace('_', '-').indexOf(pre) === 0; });
      var pref = { fr: /thomas|daniel|nicolas|google français|paul/i, en: /daniel|arthur|google uk english male|oliver|alex/i, ar: /maged|majed|tarik|google/i }[pre];
      return mine.filter(function (v) { return pref && pref.test(v.name); })[0] || mine.filter(function (v) { return v.localService; })[0] || mine[0] || null;
    }
    // réglages de la voix selon l'intensité : posé = presque neutre, enflammé = monte franchement
    function voiceFx(heat) {
      var calm = L.tone === 'pose', h = calm ? Math.min(1, heat) : heat, j = (Math.random() - 0.5) * 0.06;
      return { rate: Math.min(1.35, 0.98 + h * 0.07 + j), pitch: Math.min(1.6, 1 + h * (calm ? 0.05 : 0.12) + j), volume: Math.min(1, 0.85 + h * 0.05) };
    }
    // découpe : au but, le cri (« BUUUT ! ») part plus haut et plus vite que le reste de la phrase
    function phrases(txt, heat) {
      if (heat < 3 || L.tone === 'pose') return [[txt, heat]];
      var m = /^(.+?[!！])\s+(.+)$/.exec(txt); return m ? [[m[1], 3], [m[2], 2]] : [[txt, 3]];
    }
    function enrich(txt, heat, lg) {
      if (L.tone === 'pose' || !txt) return txt;
      var r = RELANCES[heat] && RELANCES[heat][lg];
      if (heat === 2 && r && Math.random() < 0.45) return pick1(r) + ' ' + txt;
      if (heat === 3) {
        if (lg === 'fr') txt = txt.replace(/BU+T/, 'B' + new Array(4 + Math.floor(Math.random() * 5)).join('U') + 'T');
        if (r) txt += ' ' + pick1(r);
      }
      return txt;
    }
    function speak(txt, heat, onDone) {
      var T = tts(), lg = L.voice; if (!T || !lg || lg === 'off' || !txt) { if (onDone) onDone(); return; }
      var v = pickVoice(lg), done = false, parts = phrases(txt, heat || 0), left = parts.length;
      function fin() { if (done) return; done = true; foule.duck(false); if (onDone) onDone(); }
      try { T.cancel(); } catch (e) {}
      parts.forEach(function (pt) {
        var u = new SpeechSynthesisUtterance(pt[0]), fx = voiceFx(pt[1]);
        u.lang = v ? v.lang : LANGS[lg]; if (v) u.voice = v; u.rate = fx.rate; u.pitch = fx.pitch; u.volume = fx.volume;
        u.onend = u.onerror = function () { if (--left <= 0) fin(); };
        try { T.speak(u); } catch (e) { fin(); }
      });
      foule.duck(true);
      setTimeout(fin, 1800 + txt.length * 95); // garde-fou si la voix ne prévient pas la fin
    }
    function hush() { try { if (tts()) tts().cancel(); } catch (e) {} foule.calm(); }
    if (tts() && tts().getVoices && !tts().getVoices().length) try { tts().addEventListener('voiceschanged', function () {}); } catch (e) {}
    /* ----- La ferveur du public : une foule synthétisée en direct (Web Audio, aucun fichier, aucun serveur) ----- */
    // murmure de fond qui gonfle avec l'action, clameur au but, applaudissements rythmés en mode « ferveur ».
    var foule = (function () {
      var ctx = null, master = null, bed = null, bedF = null, dest = null, ducked = false, level = 0;
      function on() { return false; } // bruit de foule retiré de Ma compo AR (outil pro du coach)
      function k() { return L.crowd === 'ferveur' ? 1 : 0.55; }
      function noise(sec) { var b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0), l = 0; for (var i = 0; i < d.length; i++) { var w = Math.random() * 2 - 1; l = (l + 0.02 * w) / 1.02; d[i] = l * 3.2 + w * 0.12; } return b; }
      function init() {
        if (ctx) { if (ctx.state === 'suspended') try { ctx.resume(); } catch (e) {} return true; }
        var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
        try { ctx = new AC(); } catch (e) { return false; }
        master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
        try { dest = ctx.createMediaStreamDestination(); master.connect(dest); } catch (e) { dest = null; }
        var src = ctx.createBufferSource(); src.buffer = noise(4); src.loop = true;
        bedF = ctx.createBiquadFilter(); bedF.type = 'bandpass'; bedF.frequency.value = 520; bedF.Q.value = 0.7;
        bed = ctx.createGain(); bed.gain.value = 1; src.connect(bedF); bedF.connect(bed); bed.connect(master); src.start();
        return true;
      }
      function target(v, t) { if (!ctx) return; level = v; var g = master.gain, now = ctx.currentTime; g.cancelScheduledValues(now); g.setTargetAtTime((ducked ? 0.6 : 1) * v, now, t || 0.6); }
      function burst(at, f, len, vol) { // un claquement de mains ou un cri bref
        var s = ctx.createBufferSource(); s.buffer = noise(0.4); var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 1.2;
        var g = ctx.createGain(); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + 0.008); g.gain.exponentialRampToValueAtTime(0.001, at + len);
        s.connect(bp); bp.connect(g); g.connect(master); s.start(at); s.stop(at + len + 0.05);
      }
      function clameur() { // le but : la foule se lève, puis applaudit en rythme
        var now = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = noise(4);
        var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(700, now); bp.frequency.linearRampToValueAtTime(1300, now + 0.5); bp.Q.value = 0.6;
        var g = ctx.createGain(); g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(1.6 * k(), now + 0.35); g.gain.setTargetAtTime(0.0001, now + 1.6, 0.9);
        s.connect(bp); bp.connect(g); g.connect(master); s.start(now); s.stop(now + 4);
        if (L.crowd === 'ferveur') { var beat = [0, 0.42, 0.84, 1.05, 1.26]; for (var r = 0; r < 3; r++) beat.forEach(function (b) { for (var c = 0; c < 6; c++) burst(now + 1.4 + r * 1.9 + b + Math.random() * 0.03, 1800 + Math.random() * 900, 0.09, 0.35); }); }
      }
      return {
        stream: function () { return on() && dest ? dest.stream : null; },
        ctx: function () { return ctx; }, dest: function () { return dest; },
        start: function () { if (!on() || !init()) return; target(0.12 * k(), 1.2); },
        heat: function (h, goal) {
          if (!on()) { this.calm(); return; } if (!init()) return;
          target([0.12, 0.18, 0.3, 0.55][h || 0] * k(), goal ? 0.15 : 0.7);
          if (bedF) bedF.frequency.setTargetAtTime(480 + (h || 0) * 140, ctx.currentTime, 0.8);
          if (goal) clameur(); else if (h >= 2 && L.crowd === 'ferveur') for (var c = 0; c < 4; c++) burst(ctx.currentTime + Math.random() * 0.6, 1200 + Math.random() * 600, 0.25, 0.18);
        },
        duck: function (d) { ducked = d; if (ctx && level) target(level, 0.25); },
        calm: function () { if (ctx) target(0, 0.5); }
      };
    })();
    var sim = null, simBtn = tool('▶', 'Simuler', function () { if (sim) stopSim(); else startSim(); }, 'Simuler une action de jeu');
    var voiceSel = el('select', { 'aria-label': 'Commentaire audio', title: 'Commentaire audio' });
    Object.keys(VOIX).forEach(function (k) { var op = el('option', { value: k }, (k === 'off' ? '🔇 ' : '🎙 ') + VOIX[k]); voiceSel.appendChild(op); });
    voiceSel.value = L.voice || 'off'; voiceSel.onchange = function () { L.voice = voiceSel.value; save(); hush(); if (renderPanelRef) renderPanelRef();
      if (L.voice !== 'off' && !tts()) toast('Ce navigateur ne sait pas lire à voix haute');
      else if (L.voice !== 'off' && tts().getVoices().length && !pickVoice(L.voice)) toast(L.voice === 'ar' ? 'Pas de voix arabe sur cet appareil : ajoutez-la dans Réglages › Accessibilité › Contenu énoncé › Voix' : 'Pas de voix pour cette langue sur cet appareil');
      if (sim) sayStep(sim.steps[(sim.i + 1) % sim.steps.length]); };
    var toneSel = el('select', { 'aria-label': 'Ton du commentaire', title: 'Ton du commentaire' });
    Object.keys(TONS).forEach(function (k) { toneSel.appendChild(el('option', { value: k }, TONS[k])); });
    toneSel.value = L.tone === 'pose' ? 'pose' : 'vif'; toneSel.onchange = function () { L.tone = toneSel.value; save(); };
    var crowdSel = el('select', { 'aria-label': 'Ferveur du public', title: 'Ferveur du public' });
    Object.keys(PUBLICS).forEach(function (k) { crowdSel.appendChild(el('option', { value: k }, (k === 'off' ? '🔈 ' : '📣 ') + PUBLICS[k])); });
    crowdSel.value = PUBLICS[L.crowd] ? L.crowd : 'off'; crowdSel.onchange = function () { L.crowd = crowdSel.value; save();
      if (L.crowd === 'off') foule.calm(); else if (sim) { foule.start(); foule.heat(sim.steps[sim.i].heat || 0); }
      if (L.crowd !== 'off' && !(window.AudioContext || window.webkitAudioContext)) toast('Ce navigateur ne sait pas jouer l’ambiance du public'); };
    // vitesse de la simulation (×0,5 à ×2), gardée dans les réglages
    var SPDS = [0.5, 1, 1.5, 2];
    function simSpd() { return SPDS.indexOf(L.simSpd) >= 0 ? L.simSpd : 1; }
    function spdTxt(v) { return '×' + String(v).replace('.', ','); }
    var spdBtn = tool('⏩', 'Vitesse ' + spdTxt(simSpd()), function () {
      var old = simSpd(), nv = SPDS[(SPDS.indexOf(old) + 1) % SPDS.length], now = performance.now();
      if (sim && !sim.pending) sim.t0 = now - (now - sim.t0) * old / nv; // le mouvement en cours garde sa place
      L.simSpd = nv; save(); spdBtn.innerHTML = tl('⏩', 'Vitesse ' + spdTxt(nv)); toast('Vitesse de la simulation : ' + spdTxt(nv));
    }, 'Vitesse de la simulation : touchez pour changer (×0,5, ×1, ×1,5, ×2)');
    spdBtn.style.display = 'none';
    function setSimBtn() { simBtn.innerHTML = sim ? tl('■', 'Arrêter') : tl('▶', 'Simuler'); simBtn.setAttribute('aria-pressed', String(!!sim)); spdBtn.style.display = sim ? '' : 'none'; }
    function stepText(s) { var lg = L.voice && L.voice !== 'off' ? L.voice : 'fr'; return (s.say && s.say[lg]) || s.label || ''; }
    function sayStep(s) {
      var txt = stepText(s); if (txt) setHint(txt);
      if (sim && sim.seance && s.draw) renderDraw(s.draw); // les flèches de l'étape apparaissent quand les joueurs s'élancent
      if (!sim) return; var my = sim; my.talking = !!(L.voice && L.voice !== 'off' && s.say && s.say[L.voice]);
      foule.heat(s.heat || 0, !!s.goal);
      if (my.talking) speak(enrich(s.say[L.voice], s.heat || 0, L.voice), s.heat || 0, function () { my.talking = false; });
    }
    function startSim() {
      var x = sp(), F = (L.pos[x.id] && L.pos[x.id].length === x.forms[form()].length) ? L.pos[x.id] : x.forms[form()];
      var steps = simSteps(x, F, form()); if (!steps || steps.length < 2 || !tokens.length) { toast('Simulation indisponible pour cette discipline'); return; }
      steps.forEach(function (s) { s.opp = oppAt(s.ball); });
      // intensité de chaque phase : calme à la relance, monte jusqu'au but (3), retombe ensuite
      var gi = -1; steps.forEach(function (s, i) { if (s.goal && gi < 0) gi = i; });
      steps.forEach(function (s, i) { s.heat = s.goal ? 3 : gi > 0 && i < gi ? Math.min(2, Math.floor(i / gi * 3)) : 0; });
      drag = null; bounceT = null; sim = { steps: steps, i: 0, t0: performance.now() }; setSimBtn(); rigActs(sim);
      sayStep(steps[1]); // lancé dans le geste du doigt : indispensable pour que l'iPhone accepte de parler
    }
    // « Le match BE+ » (js/match-be.js) : match complet simulé avec la compo, le maillot et les noms saisis ici
    function openPostes(label) {
      if (!window.CasaPostes) { toast('Bibliothèque des postes indisponible'); return; }
      window.CasaPostes.open({ sport: sp().id, poste: label, direct: !!label });
    }
    /* ----- « Je fais quoi ? » : conseil de placement pour un joueur dans la situation posée sur le terrain (js/je-fais-quoi.js) ----- */
    var jfqG = null, jfqRes = null;
    function clearJfqG() { if (jfqG) { S.root.remove(jfqG); dispose(jfqG); jfqG = null; } }
    function jfqWho() { var x = sp(), n = x.forms[form()].length, w = L.jfqWho && L.jfqWho[x.id]; return w != null && w < n ? w : Math.min(1, n - 1); }
    function drawJfq(r, from) {
      clearJfqG(); if (!r || !r.target || !from) return;
      jfqG = new THREE.Group(); jfqG.position.y = y0u + 0.003;
      var a = toPos(from), z = toPos(r.target); a.y = 0; z.y = 0;
      var mat = function () { return new THREE.MeshBasicMaterial({ color: new THREE.Color(r.kind === 'course' ? '#3fd0ff' : '#f2b33d'), transparent: true, opacity: 0.95, depthWrite: false, depthTest: false, side: THREE.DoubleSide, toneMapped: false }); };
      var d = a.distanceTo(z), hs = hScale();
      if (d > 0.01) {
        var dir = new THREE.Vector3().subVectors(z, a).normalize(), h = Math.min(0.045, d * 0.4), e = z.clone().addScaledVector(dir, -h * 0.8);
        var line = new THREE.Mesh(ribbon([a, e], 0.013, r.kind === 'course', false), mat()); line.renderOrder = 6; jfqG.add(line);
        var n = new THREE.Vector3(-dir.z, 0, dir.x), tg = new THREE.BufferGeometry();
        tg.setAttribute('position', new THREE.Float32BufferAttribute([z.x, 0, z.z, z.x - dir.x * h + n.x * h * 0.6, 0, z.z - dir.z * h + n.z * h * 0.6, z.x - dir.x * h - n.x * h * 0.6, 0, z.z - dir.z * h - n.z * h * 0.6], 3));
        var head = new THREE.Mesh(tg, mat()); head.renderOrder = 6; jfqG.add(head);
      }
      if (r.kind === 'course') { var ring = new THREE.Mesh(new THREE.RingGeometry(hs * 0.3, hs * 0.4, 32).rotateX(-Math.PI / 2), mat()); ring.position.set(z.x, 0, z.z); ring.renderOrder = 6; jfqG.add(ring); }
      var me = new THREE.Mesh(new THREE.RingGeometry(hs * 0.34, hs * 0.44, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color('#f2b33d'), transparent: true, opacity: 0.9, depthWrite: false, depthTest: false, side: THREE.DoubleSide, toneMapped: false }));
      me.position.set(a.x, 0, a.z); me.renderOrder = 6; jfqG.add(me);
      S.root.add(jfqG);
    }
    function askJfq(quiet) {
      var x = sp(); if (!window.CasaJFQ) { toast('« Je fais quoi ? » n’est pas encore chargé'); return; }
      if (x.id === 'athle') { toast('Pas de situation de jeu collectif en athlétisme'); return; }
      if (sim) stopSim();
      var F = curPos(), who = jfqWho();
      var r = window.CasaJFQ.advise({ sport: x.id, len: x.len, wid: x.wid, P: F, O: oppOn() ? cpy(oppBase()) : [], ball: (L.ball[x.id] || x.ballAt || [50, 50]).slice(), who: who, base: x.forms[form()], postes: (x.postes && x.postes[form()]) || [], names: names(), gk: x.gk, oppGk: oppOn() && x.gk >= 0 ? x.gk : null });
      jfqRes = r; drawJfq(r, F[who]);
      if (r) setHint(names()[who] + ' : ' + r.title);
      if (L.tab === 'jfq' || !quiet) { if (L.tab !== 'jfq') { L.tab = 'jfq'; save(); } renderPanel(); }
    }
    function jfqExample(ex) {
      var x = sp(); if (sim) stopSim();
      if (ex.form && x.forms[ex.form]) L.forms[x.id] = ex.form;
      L.opp = L.opp || {}; L.opp[x.id] = true; L.oppForm = L.oppForm || {}; if (ex.oppForm && x.forms[ex.oppForm]) L.oppForm[x.id] = ex.oppForm;
      if (L.oppPos) L.oppPos[x.id] = null;
      var s2 = window.CasaJFQ.build(ex, x.forms[form()], oppBase());
      L.pos[x.id] = s2.pos; L.oppPos = L.oppPos || {}; L.oppPos[x.id] = s2.opp; L.ball[x.id] = s2.ball; L.jfqWho = L.jfqWho || {}; L.jfqWho[x.id] = s2.who;
      save(); build(); askJfq(true); renderPanel();
      setView(1.3, x.kind === 'stade' ? 1.9 : 1.7, 0); // vue du dessus, terrain entier, pour lire la situation
    }
    function openMatch() {
      if (!window.CasaMatch) { toast('Le match n’est pas encore chargé, réessayez dans un instant'); return; }
      if (sim) stopSim(); var x = sp();
      if (x.id !== 'football') { // les autres disciplines : même écran, moteur propre à chaque sport
        if (!window.CasaMatchSports || !window.CasaMatchSports.supports(x.id)) { toast('Le match n’est pas encore chargé, réessayez dans un instant'); return; }
        st.paused = true;
        window.CasaMatchSports.open({ sport: x.id, team: L.team, kit: KITS[L.kit], oppKit: KITS[oppKit()], form: form(), oppForm: oppOn() ? oppForm() : form(), names: names().slice(), cap: cap(), gender: L.gender, decor: decor(), surface: L.surface,
          onClose: function () { if (st) st.paused = false; } });
        return;
      }
      st.paused = true;
      window.CasaMatch.open({ team: L.team, kit: KITS[L.kit], oppKit: KITS[oppKit()], form: form(), oppForm: oppOn() ? oppForm() : '4-4-2', names: names().slice(), cap: cap(),
        onClose: function () { if (st) st.paused = false; } });
    }
    function stopSim() { if (!sim) return; sim = null; hush(); setSimBtn(); build(); setHint(dioOn ? 'Joueurs, ballon et lignes du terrain posés sur l’image de votre caméra' : 'Faites glisser un joueur ou le ballon · deux doigts pour zoomer'); }
    function angTo(a, b, k) { var d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + d * k; }
    function simTick(now) {
      var s = sim, n = s.steps.length, k = (now - s.t0) * simSpd() / (s.steps[(s.i + 1) % n].dur || 1600);
      // on passe à l'action suivante quand le mouvement est fini ET que le commentateur a fini sa phrase
      if (s.pending && now >= s.t0) { s.pending = false; sayStep(s.steps[1]); }
      if (s.seance && s.i === n - 1) { if (!s.endAt) s.endAt = now + 1500 / simSpd(); if (now >= s.endAt) { var film = s.film; stopSim(); if (film && rec) stopRec(); return; } k = 0; }
      else if (k >= 1 && !s.talking) { s.i = (s.i + 1) % n; s.t0 = now; k = 0; rigActs(s); if (!(s.seance && s.i === n - 1)) sayStep(s.steps[(s.i + 1) % n]); }
      k = Math.max(0, Math.min(1, k));
      var A = s.steps[s.i], B = s.steps[(s.i + 1) % n], still = B.still == null ? 0.3 : B.still, m = Math.min(1, k / (1 - still || 1));
      // trajectoires fluides : courbe passant par les positions précédente et suivante (pas d'arrêt sec entre deux phases), vitesse douce au départ et à l'arrivée
      var e = B.lin ? m : 0.45 * m + 0.55 * m * m * (3 - 2 * m), moving = m < 1, hs = hScale();
      var P0 = s.steps[(s.i + n - 1) % n], P3 = s.steps[(s.i + 2) % n], curve = !s.seance || (s.i > 0 && s.i < n - 2);
      tokens.forEach(function (tk, i) {
        var g = tk.g, op = tk.opp != null, pick = function (st) { return st ? (op ? st.opp && st.opp[tk.opp] : st.pos[i]) : null; }, pa = pick(A), pb = pick(B); if (g === ball || !pa || !pb) return;
        var a = toPos(pa), b = toPos(pb), q0 = curve && pick(P0) ? toPos(pick(P0)) : a, q3 = curve && pick(P3) ? toPos(pick(P3)) : b;
        var ox = g.position.x, oz = g.position.z, t = e, t2 = t * t, t3 = t2 * t;
        var cr = function (p0, p1, p2, p3) { return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3); };
        if (a.distanceTo(b) < 1e-5) g.position.copy(a); else { g.position.x = cr(q0.x, a.x, b.x, q3.x); g.position.z = cr(q0.z, a.z, b.z, q3.z); }
        var dx = g.position.x - ox, dz = g.position.z - oz, run = moving && Math.hypot(dx, dz) > 1e-4;
        g.position.y = y0u + (run && !tk.rig ? Math.abs(Math.sin(now / 85)) * hs * 0.12 : 0);
        g.rotation.y = angTo(g.rotation.y, run ? (op ? Math.atan2(dx, dz) : Math.atan2(-dx, -dz)) : 0, run ? 0.14 : 0.04);
      });
      if (ball && !placeBall(s, A, B, m, e, moving, now, hs)) { var ba = toPos(A.ball), bb = toPos(B.ball), d = ba.distanceTo(bb); ball.position.lerpVectors(ba, bb, e); ball.position.y = y0u + Math.sin(Math.PI * Math.min(1, e)) * Math.min(0.08, d * 0.12) * (B.lob == null ? 0.15 : B.lob) * (moving ? 1 : 0); }
    }
    /* ----- Le ballon selon les règles de chaque discipline : au pied (football), dans les mains (handball, rugby, water-polo),
       en dribble (basket), au bout de la crosse (roller). Il reste collé au porteur, part au début de l'action et arrive
       dans les mains (ou les pieds) du receveur. Au rugby, la passe part vers l'arrière, avant que le receveur ne s'élance. ----- */
    var BALL_MODE = { football: 'pied', hand: 'main', rugby: 'main', waterpolo: 'nage', basket: 'dribble', roller: 'crosse' };
    function holderOf(st, bp) { var best = null, md = 8; if (!st || !bp) return null; tokens.forEach(function (tk, i) { if (!tk.g || tk.g === ball) return; var q = tk.opp != null ? st.opp && st.opp[tk.opp] : st.pos[i]; if (!q) return; var d = Math.hypot(q[0] - bp[0], q[1] - bp[1]); if (d < md) { md = d; best = tk; } }); return best; }
    function handPos(tk, mode, hs, now) {
      var g = tk.g, r = g.rotation.y, op = tk.opp != null, fx = op ? Math.sin(r) : -Math.sin(r), fz = op ? Math.cos(r) : -Math.cos(r), sx = -fz, sz = fx, v = new THREE.Vector3(g.position.x, y0u, g.position.z);
      if (mode === 'pied') { v.x += fx * hs * 0.2; v.z += fz * hs * 0.2; }
      else if (mode === 'crosse') { v.x += fx * hs * 0.42 + sx * hs * 0.12; v.z += fz * hs * 0.42 + sz * hs * 0.12; }
      else if (mode === 'dribble') { v.x += fx * hs * 0.12 + sx * hs * 0.2; v.z += fz * hs * 0.12 + sz * hs * 0.2; v.y += hs * 0.42 * Math.abs(Math.sin(now / 190 + (tk.st ? tk.st.seed : 0))); }
      else if (mode === 'nage') { v.x += fx * hs * 0.1 + sx * hs * 0.1; v.z += fz * hs * 0.1 + sz * hs * 0.1; v.y += hs * 0.38; }
      else { v.x += fx * hs * 0.14 + sx * hs * 0.1; v.z += fz * hs * 0.14 + sz * hs * 0.1; v.y += hs * 0.55; }
      return v;
    }
    function placeBall(s, A, B, m, e, moving, now, hs) {
      var mode = BALL_MODE[sp().id]; if (!mode || !A.ball || !B.ball) return false;
      var c = s.bc && s.bc.i === s.i ? s.bc : (s.bc = { i: s.i, a: holderOf(A, A.ball), b: holderOf(B, B.ball), rel: null });
      if (!c.a) return false;
      tokens.forEach(function (tk) { if (tk.st) { tk.st.dribble = mode === 'dribble' && (tk === c.a || tk === c.b); tk.st.hold = mode === 'main' && sp().id === 'rugby' && (tk === c.a || tk === c.b); } });
      var target = c.b ? null : toPos(B.ball); if (!c.b && !B.goal && !moving) return false;
      if (c.b === c.a || (!c.b && !B.goal && Math.hypot(B.ball[0] - A.ball[0], B.ball[1] - A.ball[1]) < 4)) { ball.position.copy(handPos(c.a, mode, hs, now)); return true; } // il garde le ballon
      var pA = function (tk) { var i = tokens.indexOf(tk); return tk.opp != null ? A.opp && A.opp[tk.opp] : A.pos[i]; }, qa = pA(c.a), qb = c.b && pA(c.b);
      var dist = c.b && qa && qb ? Math.hypot(qb[0] - qa[0], qb[1] - qa[1]) : 30, r0 = 0.05, fd = Math.max(0.18, Math.min(0.6, dist / (mode === 'pied' ? 75 : 60))), f = Math.max(0, Math.min(1, (m - r0) / fd));
      if (m < r0) { ball.position.copy(handPos(c.a, mode, hs, now)); return true; }
      if (!c.rel) c.rel = handPos(c.a, mode === 'dribble' ? 'main' : mode, hs, now);
      var end = c.b ? handPos(c.b, mode === 'dribble' ? 'main' : mode, hs, now) : new THREE.Vector3(target.x, y0u + (sp().id === 'basket' ? hs * 1.7 : hs * 0.3), target.z);
      if (f >= 1) { ball.position.copy(c.b ? handPos(c.b, mode, hs, now) : end); if (!c.b && sp().id === 'basket') ball.position.y = Math.max(y0u, end.y - (m - r0 - fd) * hs * 6); return true; }
      var lob = B.lob == null ? (mode === 'pied' || mode === 'crosse' ? 0.15 : 0.35) : B.lob, d = c.rel.distanceTo(end);
      ball.position.lerpVectors(c.rel, end, f); ball.position.y += Math.sin(Math.PI * f) * Math.min(0.08, d * 0.12) * (mode === 'crosse' ? 0 : lob);
      if (mode === 'pied' && lob < 0.35) ball.position.y = Math.max(y0u, ball.position.y); return true;
    }
    /* ----- Outils du coach : vidéo (montage avec pause), affichage sur la TV ----- */
    var rec = null, recBtn = tool('⏺', 'Vidéo', function () { if (rec) stopRec(); else startRec(); }, 'Enregistrer une vidéo');
    var recPause = el('button', { type: 'button', class: 'cbar-tool', style: 'display:none', onclick: function () { if (!rec || !rec.mr) return; if (rec.paused) { rec.mr.resume(); rec.paused = false; rec.t0 = performance.now() - rec.acc; } else { rec.mr.pause(); rec.paused = true; rec.acc = performance.now() - rec.t0; } setRecUi(); } }, tl('⏸', 'Pause'));
    var tvBtn = tool('📺', 'TV', function () { showTv(); }, 'Afficher sur la télévision');
    function recMime() { var c = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']; for (var i = 0; i < c.length; i++) try { if (MediaRecorder.isTypeSupported(c[i])) return c[i]; } catch (e) {} return ''; }
    function mmss(ms) { var s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
    function setRecUi() {
      if (!rec) { recBtn.innerHTML = tl('⏺', 'Vidéo'); recBtn.setAttribute('aria-pressed', 'false'); recPause.style.display = 'none'; return; }
      var ms = rec.paused ? rec.acc : performance.now() - rec.t0; rec.shown = Math.floor(ms / 1000);
      recBtn.innerHTML = tl('⏹', 'Fin ' + mmss(ms)); recBtn.setAttribute('aria-pressed', 'true'); recBtn.style.background = rec.paused ? '' : '#c8282e'; recBtn.style.borderColor = rec.paused ? '' : '#c8282e'; recBtn.style.color = rec.paused ? '' : '#fff';
      recPause.style.display = ''; recPause.innerHTML = rec.paused ? tl('⏵', 'Reprendre') : tl('⏸', 'Pause');
    }
    function startRec() {
      var gl = S.renderer.domElement;
      if (!window.MediaRecorder || !document.createElement('canvas').captureStream) { toast('Enregistrement vidéo indisponible sur ce navigateur'); return; }
      var sc = Math.min(1, 1280 / Math.max(gl.width, gl.height)), c = document.createElement('canvas'); c.width = Math.max(2, Math.round(gl.width * sc / 2) * 2); c.height = Math.max(2, Math.round(gl.height * sc / 2) * 2);
      var FV = FORMATS[L.fmt]; if (FV && FV[1]) { c.width = FV[4]; c.height = FV[5]; } // vidéo aux dimensions du format choisi (story, post, carré, paysage)
      var stream = c.captureStream(30); rec = { c: c, g: c.getContext('2d'), chunks: [], t0: performance.now(), acc: 0, paused: false, shown: -1 }; var my = rec;
      function go(mic) {
        if (my !== rec) { if (mic) mic.getTracks().forEach(function (t) { t.stop(); }); return; }
        // avec la ferveur du public : la foule et la voix du coach sont mixées sur une seule piste son
        var fs = foule.stream();
        if (fs) { if (mic) try { foule.ctx().createMediaStreamSource(mic).connect(foule.dest()); } catch (e) {} fs.getAudioTracks().forEach(function (t) { stream.addTrack(t); }); }
        else if (mic) mic.getAudioTracks().forEach(function (t) { stream.addTrack(t); });
        rec.mic = mic;
        var mt = recMime(), mr; try { mr = new MediaRecorder(stream, mt ? { mimeType: mt, videoBitsPerSecond: 4000000 } : undefined); } catch (e) { mr = new MediaRecorder(stream); }
        rec.mr = mr; rec.type = (mr.mimeType || mt || 'video/webm').split(';')[0];
        mr.ondataavailable = function (e) { if (e.data && e.data.size) my.chunks.push(e.data); };
        mr.onstop = function () { finishRec(my); };
        mr.start(1000); rec.t0 = performance.now(); setRecUi();
        toast(fs ? (mic ? 'Enregistrement avec votre voix et le public' : 'Enregistrement avec le public') : mic ? 'Enregistrement avec votre voix' : 'Enregistrement (sans son)');
      }
      setRecUi(); drawFrame();
      if (L.recMic !== 'off' && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true } }).then(go, function () { go(null); });
      else go(null);
    }
    function stopRec() { var r = rec; if (!r) return; rec = null; setRecUi(); recBtn.style.background = recBtn.style.borderColor = recBtn.style.color = ''; if (r.mr && r.mr.state !== 'inactive') r.mr.stop(); else finishRec(r); if (r.mic) r.mic.getTracks().forEach(function (t) { t.stop(); }); }
    function drawFrame() {
      var r = rec; if (!r || r.paused) return; var g = r.g, c = r.c, gl = S.renderer.domElement;
      if (st.video && st.video.videoWidth) { var v = st.video, k = Math.max(c.width / v.videoWidth, c.height / v.videoHeight); g.drawImage(v, (c.width - v.videoWidth * k) / 2, (c.height - v.videoHeight * k) / 2, v.videoWidth * k, v.videoHeight * k); }
      else { var grd = g.createLinearGradient(0, 0, 0, c.height); grd.addColorStop(0, '#0b1520'); grd.addColorStop(1, '#1b2a3c'); g.fillStyle = grd; g.fillRect(0, 0, c.width, c.height); }
      g.drawImage(gl, 0, 0, c.width, c.height);
      var fs = Math.round(c.height / 30), hint = stage.querySelector('.cbar-hint'), txt = hint && hint.style.display !== 'none' ? hint.textContent : '';
      g.font = '700 ' + Math.round(fs * 0.9) + 'px "Barlow Condensed", sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top'; var info = (L.team || '') + ' · ' + sp().label + ' · ' + form(), two = g.measureText('CASA BESPORTS  ' + info).width + fs * 1.2 > c.width;
      g.save(); g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = fs * 0.3; g.font = '700 ' + Math.round(fs * 0.62) + 'px "League Spartan", sans-serif'; g.fillStyle = 'rgba(255,255,255,.85)'; g.fillText('BE+  ' + info, fs * 0.5, fs * 0.4, c.width - fs); g.restore(); // repère discret : rien ne cache le terrain
      g.fillStyle = '#f6f0e1'; if (two) g.fillText(info, fs * 0.6, fs * 1.4, c.width - fs * 1.2); else { g.textAlign = 'right'; g.fillText(info, c.width - fs * 0.6, fs * 0.4); }
      if (txt && !/glisser|zoomer|posés sur/.test(txt)) { g.font = '700 ' + fs + 'px Mulish, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; var tw = Math.min(c.width - fs, g.measureText(txt).width + fs * 1.4); g.fillStyle = 'rgba(5,9,15,.75)'; roundRect(g, (c.width - tw) / 2, c.height - fs * 2.6, tw, fs * 1.8, fs * 0.5); g.fill(); g.fillStyle = '#fff'; g.direction = /[؀-ۿ]/.test(txt) ? 'rtl' : 'ltr'; g.fillText(txt, c.width / 2, c.height - fs * 1.7, c.width - fs * 2); g.direction = 'ltr'; }
      if (Math.floor((performance.now() - r.t0) / 1000) !== r.shown) setRecUi();
    }
    S.afterRender = drawFrame;
    function finishRec(r) {
      if (!r.chunks.length) { toast('Vidéo vide'); return; }
      var type = r.type || 'video/webm', blob = new Blob(r.chunks, { type: type }), url = URL.createObjectURL(blob), ext = /mp4/.test(type) ? 'mp4' : 'webm';
      var name = 'casabesports-' + sp().id + '-' + new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '') + '.' + ext;
      var o = el('div', { class: 'cbar-shot', role: 'dialog', 'aria-label': 'Votre vidéo', style: 'justify-content:flex-start;overflow-y:auto;padding-top:calc(env(safe-area-inset-top,0px) + 1rem)' });
      var vid = el('video', { src: url, controls: '', playsinline: '', style: 'position:relative;inset:auto;flex:none;width:100%;max-width:720px;height:44vh;object-fit:contain;border-radius:0;background:#000' }); o.appendChild(vid);
      o.appendChild(el('div', { style: 'font-size:13px;color:#c9d6e3;text-align:center;max-width:520px' }, 'Votre montage est prêt. « Enregistrer » le garde sur l’appareil (sur iPhone : Partager › Enregistrer la vidéo). Le commentaire de la voix du téléphone apparaît en sous-titres ; votre voix est enregistrée si le micro était autorisé.'));
      var row = el('div', { class: 'cbar-row', style: 'justify-content:center' });
      row.appendChild(btn('Enregistrer / Partager', function () {
        var f = null; try { f = new File([blob], name, { type: type }); } catch (e) {}
        if (f && navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], title: 'Casa Besports · ' + sp().label }).catch(function () {});
        else { var a = el('a', { href: url, download: name }); document.body.appendChild(a); a.click(); a.remove(); }
      }, true));
      if ((vid.remote && vid.remote.prompt) || vid.webkitShowPlaybackTargetPicker) row.appendChild(btn('📺 Envoyer sur la TV', function () {
        if (vid.webkitShowPlaybackTargetPicker) vid.webkitShowPlaybackTargetPicker(); else vid.remote.prompt().catch(function () { toast('Aucune TV trouvée : utilisez la recopie de l’écran'); });
      }));
      row.appendChild(btn('Fermer', function () { o.remove(); URL.revokeObjectURL(url); }));
      o.appendChild(row); st.root.appendChild(o);
    }
    function showTv() {
      var ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), android = /Android/.test(ua);
      var tips = [
        ['iPhone / iPad', ios, 'Ouvrez le Centre de contrôle (glissez depuis le coin en haut à droite), touchez <b>Recopie de l’écran</b> et choisissez votre Apple TV ou votre TV compatible AirPlay. L’iPhone ne diffuse pas directement vers un Chromecast : pour un Chromecast, ouvrez le site sur un ordinateur avec Chrome (ci-dessous) ou enregistrez la vidéo puis lisez-la sur la TV.'],
        ['Android', android, 'Ouvrez les réglages rapides (glissez deux fois depuis le haut de l’écran), touchez <b>Caster l’écran</b> (ou <b>Smart View</b> sur Samsung) et choisissez la TV ou le Chromecast.'],
        ['Ordinateur (Chrome ou Edge)', !ios && !android, 'Menu <b>⋮</b> › <b>Caster…</b> › <b>Sources</b> › <b>Caster l’onglet</b>, puis choisissez le Chromecast. La salle de réunion voit tout ce que vous faites, en direct.']
      ].sort(function (a, b) { return b[1] - a[1]; });
      var sh = el('div', { class: 'cbar-sheet', role: 'dialog', 'aria-label': 'Afficher sur la TV' }), d = el('div');
      d.innerHTML = '<div class="cbar-lbl">Causerie, séance, avant-match</div><h3>Afficher sur la TV</h3><p style="color:#c9d6e3;line-height:1.5;margin:0 0 .4rem">Trois étapes : 1. passez en mode TV ci-dessous ; 2. lancez la diffusion depuis votre appareil ; 3. tournez le téléphone à l’horizontale. Le terrain, la simulation et les sous-titres du commentaire s’affichent en grand.</p>' +
        tips.map(function (t) { return '<h4>' + t[0] + (t[1] ? ' · votre appareil' : '') + '</h4><p style="color:#dfe7ee;line-height:1.5;margin:0">' + t[2] + '</p>'; }).join('');
      var row = el('div', { class: 'cbar-row', style: 'margin-top:1rem' });
      row.appendChild(btn('Passer en mode TV', function () { sh.remove(); if (st.setFull) st.setFull(true); }, true));
      row.appendChild(btn('Fermer', function () { sh.remove(); })); d.appendChild(row); sh.appendChild(d); stage.parentNode.appendChild(sh);
    }
    /* ----- Angles de vue façon retransmission TV (avant et pendant la simulation) ----- */
    var ANGLES = [['libre', '🖐 Vue libre (au doigt)'], ['auto', '🎬 Réalisation TV automatique'], ['tv', '📺 Caméra principale TV'], ['large', '🏟 Plan large'], ['but', '🥅 Derrière le but'], ['sol', '📷 Bord du terrain'], ['spider', '🕷 Spidercam (au-dessus du jeu)'], ['ciel', '🛰 Vue du ciel (tactique)']];
    var angleSel = el('select', { 'aria-label': 'Angle de vue', title: 'Angle de vue' }); ANGLES.forEach(function (a) { angleSel.appendChild(el('option', { value: a[0] }, a[1])); });
    if (!L.angle) L.angle = 'libre'; angleSel.value = L.angle;
    angleSel.onchange = function () { setAngle(angleSel.value); };
    // l'angle de vue tient dans un seul outil de la barre : on le touche, la liste des caméras s'ouvre
    var ANG_COURT = { libre: 'Vue libre', auto: 'Réal. TV', tv: 'Caméra TV', large: 'Plan large', but: 'Derrière but', sol: 'Bord terrain', spider: 'Spidercam', ciel: 'Vue du ciel' };
    var angleTool = el('label', { class: 'cbar-tool', title: 'Angle de vue' }), angleLbl = el('span');
    var angIco = el('i', { 'aria-hidden': 'true' }); angIco.innerHTML = ICO['🎥']; angleTool.appendChild(angIco); angleTool.appendChild(angleLbl); angleTool.appendChild(angleSel);
    function angleUi() { angleLbl.textContent = ANG_COURT[L.angle] || 'Vue libre'; }
    angleUi();
    var camShot = null, wpos = new THREE.Vector3();
    function setAngle(a) { L.angle = a; angleSel.value = a; angleUi(); camShot = null; save(); if (a !== 'libre' && dioOn) toast('En mode Caméra, c’est votre téléphone qui fait l’angle : coupez la caméra pour les vues TV'); }
    function shotFor() {
      if (L.angle !== 'auto') return L.angle;
      if (!sim) return 'tv'; var n = sim.steps.length, j = (sim.i + 1) % n, B = sim.steps[j];
      return B.goal ? 'but' : j === n - 1 ? 'large' : (B.lob || 0) >= 1 ? 'spider' : j === 3 ? 'sol' : 'tv';
    }
    function camTick() {
      if (L.angle === 'libre' || dioOn || st.xr || drag) return;
      var m = shotFor(), cut = m !== camShot; camShot = m;
      var bx = 0, bz = 0; if (ball) { ball.getWorldPosition(wpos); S.root.worldToLocal(wpos); bx = wpos.x; bz = wpos.z; }
      var big = sp().kind === 'stade', W2 = W || 0.6, H2 = H || 1.05, want;
      var side = -Math.PI / 2, land = stage.clientWidth > stage.clientHeight; // côté opposé à la tribune principale, comme la caméra TV
      if (m === 'tv') want = [side, 0.5, big ? 0.95 : 0.9, bx * 0.15, bz * 0.85];
      else if (m === 'large') want = [side, 0.6, big ? 1.45 : 1.35, 0, 0];
      else if (m === 'but') want = [Math.PI, 0.3, 0.72, bx * 0.5, -H2 * 0.28];
      else if (m === 'sol') want = [side - 0.25, 0.13, 0.55, bx * 0.6, bz];
      else if (m === 'spider') want = [0.15, 0.88, 0.55, bx, bz + 0.05];
      else want = [land ? side : 0, 1.52, land ? 1.0 : Math.max(1.35, H2 * 1.35), 0, 0];
      var k = cut ? 1 : 0.07, v = S.view;
      v.yaw += Math.atan2(Math.sin(want[0] - v.yaw), Math.cos(want[0] - v.yaw)) * k; v.pitch += (want[1] - v.pitch) * k; v.dist += (want[2] - v.dist) * k;
      S.target.x += (want[3] - S.target.x) * k; S.target.z += (want[4] - S.target.z) * k; S.placeCam();
    }
    // un glissé du doigt sur le terrain reprend la main : on repasse en vue libre
    (function () { var p0 = null; stage.addEventListener('pointerdown', function (e) { p0 = drawOn || pick(e) ? null : { x: e.clientX, y: e.clientY }; });
      stage.addEventListener('pointermove', function (e) { if (p0 && L.angle !== 'libre' && Math.hypot(e.clientX - p0.x, e.clientY - p0.y) > 12) { p0 = null; setAngle('libre'); setHint('Vue libre : tournez et zoomez au doigt'); } });
      stage.addEventListener('pointerup', function () { p0 = null; }); })();
    var matchBtn = tool('▶', 'Match', function () { openMatch(); }, 'Regarder un match avec vos consignes'); S.matchBtn = matchBtn;
    var jfqBtn = tool('❓', 'Je fais quoi ?', function () { askJfq(); }, 'Où me placer dans cette situation de match ?');
    var postesBtn = tool('📚', 'Postes', function () { openPostes(); }, 'Bibliothèque des postes : rôle, zone et déplacements de chaque poste');
    S.stageButtons = [drawBtn, simBtn, spdBtn, jfqBtn, matchBtn, postesBtn, recBtn, recPause, angleTool, tvBtn];
    S.stop = function () { sim = null; hush(); if (rec) stopRec(); try { if (foule.ctx()) foule.ctx().close(); } catch (e) {} };
    function sel(label, opts, cur0, fn) { var s = el('select', { 'aria-label': label, title: label }); opts.forEach(function (o) { var op = el('option', { value: o[0] }, o[1]); if (String(o[0]) === String(cur0)) op.selected = true; s.appendChild(op); }); s.onchange = function () { fn(s.value); }; return s; }
    function compoText(sep) { var x = sp(), N = names(), C = cap(); return L.team + ' · ' + x.label + ' (' + form() + ')' + sep + N.map(function (n, i) { return (sep === '\n' ? (i + 1) + '. ' : '') + n + (i === C ? ' (C)' : ''); }).join(sep === '\n' ? '\n' : ', '); }
    function setView(p, d, y) { setAngle('libre'); S.target.set(0, S.target.y, 0); S.view.pitch = p; S.view.dist = d * (S.wideK || 1); if (y != null) S.view.yaw = y + (S.wideYaw || 0); S.placeCam(); }
    function addPlace() {
      var q = window.prompt('Nom de la commune (en France) :'); if (!q) return;
      fetch('https://geo.api.gouv.fr/communes?nom=' + encodeURIComponent(q) + '&fields=nom,centre,codeDepartement&boost=population&limit=1').then(function (r) { return r.json(); }).then(function (a) {
        if (!a || !a[0] || !a[0].centre) { toast('Commune introuvable'); return; }
        var c = a[0], id = 'perso-' + hash(c.nom + c.codeDepartement), all = LS.get('cbar-lieux-perso', []).filter(function (l) { return l.id !== id; });
        all.unshift({ id: id, nom: c.nom + ' (' + c.codeDepartement + ')', lat: c.centre.coordinates[1], lon: c.centre.coordinates[0] }); LS.set('cbar-lieux-perso', all.slice(0, 12));
        L.lieux = L.lieux || {}; L.lieux[L.team] = id; save(); renderPanel(); locate();
      }).catch(function () { toast('Recherche indisponible hors connexion'); });
    }
    function myPosition() {
      if (!navigator.geolocation) { toast('Position indisponible'); return; }
      navigator.geolocation.getCurrentPosition(function (p) { var all = LS.get('cbar-lieux-perso', []).filter(function (l) { return l.id !== 'ma-position'; }); all.unshift({ id: 'ma-position', nom: 'Autour de moi', lat: p.coords.latitude, lon: p.coords.longitude, rayon: 4000 }); LS.set('cbar-lieux-perso', all); L.lieux = L.lieux || {}; L.lieux[L.team] = 'ma-position'; save(); renderPanel(); locate(); }, function () { toast('Position refusée'); }, { enableHighAccuracy: false, timeout: 10000 });
    }
    /* ----- Séance vidéo du coach : étapes de déplacements, lecture animée, exports aux formats des réseaux ----- */
    var FORMATS = { ecran: ['Écran entier', null], story: ['Story · vertical 9:16', 9 / 16, 1080, 1920, 720, 1280], post: ['Post · 4:5', 4 / 5, 1080, 1350, 864, 1080], carre: ['Carré · 1:1', 1, 1080, 1080, 900, 900], paysage: ['Paysage · 16:9', 16 / 9, 1920, 1080, 1280, 720] };
    function setFormat(k) { L.fmt = FORMATS[k] ? k : 'ecran'; save(); S.frame = FORMATS[L.fmt][1]; S.resize(); renderPanel(); }
    if (L.fmt && FORMATS[L.fmt] && FORMATS[L.fmt][1]) { S.frame = FORMATS[L.fmt][1]; setTimeout(S.resize, 0); }
    function seance() { var x = sp(); L.seances = L.seances || {}; var z = L.seances[x.id]; if (!z || !z.steps) z = L.seances[x.id] = { steps: [], dur: 2 }; return z; }
    function cpy(P) { return P ? P.map(function (p) { return p.slice(); }) : null; }
    function curPos() { var x = sp(); return cpy((L.pos[x.id] && L.pos[x.id].length === x.forms[form()].length) ? L.pos[x.id] : x.forms[form()]); }
    function snapStep(txt) { var x = sp(); return { f: form(), pos: curPos(), ball: (L.ball[x.id] || x.ballAt || [50, 50]).slice(), opp: oppOn() ? cpy(oppBase()) : null, txt: String(txt || '').slice(0, 90), draw: JSON.parse(JSON.stringify(strokes())) }; }
    function showStep(t) {
      var x = sp(); if (sim) stopSim(); if (t.f && x.forms[t.f] && t.f !== form()) L.forms[x.id] = t.f;
      L.pos[x.id] = cpy(t.pos); L.ball[x.id] = t.ball.slice(); L.draw = L.draw || {}; L.draw[x.id] = JSON.parse(JSON.stringify(t.draw || []));
      if (t.opp) { L.opp = L.opp || {}; L.opp[x.id] = true; L.oppPos = L.oppPos || {}; L.oppPos[x.id] = cpy(t.opp); }
      save(); build();
    }
    function poseStep(t) { tokens.forEach(function (tk) { var ix = tk.g.userData.index, p = ix === 'ball' ? t.ball : tk.opp != null ? (t.opp && t.opp[tk.opp]) : t.pos[ix]; if (p) tk.g.position.copy(toPos(p)); }); }
    function startSeance(film) {
      var z = seance(); if (z.steps.length < 2) { toast('Ajoutez au moins 2 étapes'); return false; }
      showStep(z.steps[0]); setAngle(L.angle);
      var steps = z.steps.map(function (t, i) { var tx = (i + 1) + '/' + z.steps.length + ' · ' + (t.txt || 'Étape ' + (i + 1)); return { say: { fr: tx, en: tx, ar: tx }, label: tx, pos: cpy(t.pos), ball: t.ball.slice(), opp: t.opp ? cpy(t.opp) : (oppOn() ? cpy(oppBase()) : null), dur: (z.dur || 2) * 1000, still: 0.2, lob: 0.4, heat: 0, draw: t.draw || [] }; });
      drag = null; bounceT = null; sim = { steps: steps, i: 0, t0: performance.now() + 1400, pending: true, seance: true, film: !!film }; setSimBtn();
      sayStep(steps[0]); // dans le geste du doigt (l'iPhone n'accepte de parler qu'ainsi)
      return true;
    }
    function filmSeance() { if (seance().steps.length < 2) { toast('Ajoutez au moins 2 étapes'); return; } if (rec) stopRec(); startRec(); startSeance(true); }
    // image du terrain au format choisi, en haute définition, avec le bandeau de la séance
    function frameShot(title, sub) {
      var cv = S.renderer.domElement, cw = cv.clientWidth || 1, ch = cv.clientHeight || 1, F = FORMATS[L.fmt] || FORMATS.ecran, tw = F[1] ? F[2] : Math.min(2160, cw * 3), pr0 = S.renderer.getPixelRatio();
      S.renderer.setPixelRatio(tw / cw); S.renderer.setSize(cw, ch, false); S.renderer.render(S.scene, S.camera);
      var c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; var g = c.getContext('2d');
      g.fillStyle = onBoard() ? '#' + new THREE.Color(boardStyle().clear).getHexString() : stad && stad.backdrop ? stad.backdrop : '#0b0b0b'; g.fillRect(0, 0, c.width, c.height);
      if (st.video && st.video.videoWidth) { var v = st.video, r = Math.max(c.width / v.videoWidth, c.height / v.videoHeight); g.drawImage(v, (c.width - v.videoWidth * r) / 2, (c.height - v.videoHeight * r) / 2, v.videoWidth * r, v.videoHeight * r); }
      g.drawImage(cv, 0, 0, c.width, c.height);
      S.renderer.setPixelRatio(pr0); S.resize();
      var bh = Math.round(Math.min(c.width, c.height) * 0.09), y = c.height - bh, pad = bh * 0.32;
      g.fillStyle = '#0b0b0b'; g.fillRect(0, y, c.width, bh); g.fillStyle = '#f2b33d'; g.fillRect(0, y, c.width, Math.max(3, bh * 0.05));
      g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillStyle = '#ffffff'; g.font = '700 ' + Math.round(bh * 0.3) + 'px "League Spartan", "Arial Black", sans-serif';
      g.fillText(String(title || '').toUpperCase(), pad, y + bh * 0.48, c.width - pad * 2 - bh * 1.6);
      g.fillStyle = '#c9c9c9'; g.font = '600 ' + Math.round(bh * 0.2) + 'px Mulish, sans-serif'; g.fillText(String(sub || ''), pad, y + bh * 0.8, c.width - pad * 2 - bh * 1.6);
      g.textAlign = 'right'; g.fillStyle = '#ffffff'; g.font = '800 ' + Math.round(bh * 0.36) + 'px "League Spartan", "Arial Black", sans-serif'; g.fillText('BE', c.width - pad - bh * 0.3, y + bh * 0.62);
      g.fillStyle = '#f2b33d'; g.textAlign = 'left'; g.fillText('+', c.width - pad - bh * 0.3, y + bh * 0.62);
      return c;
    }
    function shotInfo() { return L.team + ' · ' + sp().label + ' · ' + form(); }
    function capture() { var z = seance(), on = sim && sim.seance ? sim.steps[(sim.i + 1) % sim.steps.length].label : ''; showShot(frameShot(on || 'Ma compo', on ? shotInfo() : shotInfo() + ' · Capitaine : ' + (names()[cap()] || '')).toDataURL('image/jpeg', 0.92)); }
    function jpgBytes(c) { var b = atob(c.toDataURL('image/jpeg', 0.9).split(',')[1]), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return { jpg: a, w: c.width, h: c.height }; }
    function pdfSeance() {
      var z = seance(); if (!z.steps.length) { toast('Ajoutez au moins une étape'); return; }
      showStep(z.steps[0]); var imgs = [];
      z.steps.forEach(function (t, i) { poseStep(t); imgs.push(jpgBytes(frameShot('Étape ' + (i + 1) + '/' + z.steps.length + (t.txt ? ' · ' + t.txt : ''), shotInfo()))); });
      build(); saveFile(pdfOf(imgs, 'Séance ' + L.team), 'seance-' + sp().id + '-' + L.fmt + '.pdf', 'application/pdf');
    }
    function saveFile(blob, name, type) {
      var f = null; try { f = new File([blob], name, { type: type }); } catch (e) {}
      if (f && navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f], title: 'Casa Besports · séance' }).catch(function () {}); return; }
      var u = URL.createObjectURL(blob), a = el('a', { href: u, download: name }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); toast('Fichier enregistré : ' + name);
    }
    function exampleSeance() {
      var x = sp(), F = curPos(), steps = simSteps(x, F, form()); if (!steps || steps.length < 2) { toast('Exemple indisponible pour cette discipline'); return; }
      var z = seance(); z.steps = steps.slice(0, 5).map(function (t) { return { f: form(), pos: cpy(t.pos), ball: t.ball.slice(), opp: oppOn() ? cpy(oppAt(t.ball)) : null, txt: (t.say && t.say.fr || t.label || '').slice(0, 90) }; });
      save(); renderPanel(); toast('Exemple chargé : 5 étapes');
    }
    renderPanelRef = renderPanel;
    // panneau sous le terrain en trois onglets : on ne voit que ce dont on a besoin
    var TABS = [['equipe', 'Compo'], ['jfq', 'Je fais quoi ?'], ['seance', 'Séance'], ['match', 'Match'], ['decor', 'Terrain']];
    function renderPanel() {
      var keep = panel.scrollTop; panel.innerHTML = '';
      var x = sp(), tab = TABS.some(function (t) { return t[0] === L.tab; }) ? L.tab : 'equipe';
      if (S.matchBtn) { var mOk = x.id === 'football' ? !!window.CasaMatch : !!(window.CasaMatchSports && window.CasaMatchSports.supports(x.id)); S.matchBtn.style.display = mOk ? '' : 'none'; S.matchBtn.innerHTML = tl('▶', x.id === 'athle' ? 'Course' : 'Match'); }
      var tabs = el('div', { class: 'cbar-tabs', role: 'tablist' });
      // fiche d'avant-match : l'essentiel lisible d'un coup d'œil (à projeter ou à montrer au groupe)
      var NB = names(), CB = cap(), brief = el('div', { class: 'cbar-brief' });
      brief.innerHTML = '<i>Avant-match · ' + esc(x.label) + '</i><b>' + esc(L.team) + (oppOn() ? ' <span style="color:#f2b33d;font-size:inherit">vs</span> Adversaire' : '') + '</b><span>Système ' + esc(form()) + ' · Capitaine : ' + esc(NB[CB] || '') + ' · Maillot ' + esc(KITS[L.kit][0].toLowerCase()) + (oppOn() ? ' · Adversaire en ' + esc(oppForm()) : '') + '</span>';
      panel.appendChild(brief);
      TABS.forEach(function (t, k) {
        tabs.appendChild(el('button', { type: 'button', class: 'cbar-tab', role: 'tab', 'aria-selected': String(t[0] === tab), onclick: function () { if (L.tab === t[0]) return; L.tab = t[0]; save(); renderPanel(); panel.scrollTop = 0; } }, '<b>' + (k + 1) + '</b><span>' + t[1] + '</span>'));
      });
      panel.appendChild(tabs);
      var body = el('div', { role: 'tabpanel' }); panel.appendChild(body);
      function grid(list) { var g = el('div', { class: 'cbar-fields' }); list.forEach(function (f) { if (f) g.appendChild(field(f[0], f[1])); }); body.appendChild(g); }
      function lbl(t) { body.appendChild(el('div', { class: 'cbar-lbl' }, t)); }
      if (tab === 'equipe') {
        grid([
          ['Discipline', sel('Discipline', Object.keys(SPORTS).map(function (k) { return [k, SPORTS[k].label]; }), L.sport, function (v) { L.sport = v; save(); cur = null; place = null; buildField(); build(); renderPanel(); locate(); })],
          ['Équipe', sel('Équipe', TEAMS.map(function (t) { return [t, t]; }), L.team, function (v) { L.team = v; save(); buildField(); renderPanel(); locate(); })],
          Object.keys(x.forms).length > 1 ? ['Système de jeu', sel('Système de jeu', Object.keys(x.forms).map(function (f) { return [f, f]; }), form(), function (v) { L.forms[x.id] = v; L.pos[x.id] = null; save(); build(); renderPanel(); })] : null,
          ['Maillot', sel('Maillot', KITS.map(function (k, i) { return [i, k[0]]; }), L.kit, function (v) { L.kit = +v; save(); build(); if (x.kind === 'stade') buildField(); renderPanel(); })],
          ['Effectif', sel('Joueurs', [['h', 'Joueurs'], ['f', 'Joueuses'], ['mixte', 'Mixte']], L.gender, function (v) { L.gender = v; save(); build(); })],
          ['Étiquettes', sel('Étiquettes', [['nom', 'Numéro et nom'], ['num', 'Numéro seul'], ['aucune', 'Aucune']], L.lab === 'num' || L.lab === 'aucune' ? L.lab : 'nom', function (v) { L.lab = v; save(); build(); })]
        ]);
        lbl('Feuille de match · C = capitaine');
        var g = el('div', { class: 'cbar-grid' }), P = x.postes[form()], N = names(), C = cap();
        N.forEach(function (n, i) {
          var lab = el('label', null, '<span class="cbar-num">' + (i + 1) + '</span><span class="cbar-pos" role="button" tabindex="0" title="Voir la fiche du poste" style="cursor:pointer;text-decoration:underline dotted">' + esc(P[i]) + '</span>');
          lab.querySelector('.cbar-pos').addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); openPostes(P[i]); });
          var inp = el('input', { value: n, 'aria-label': 'Joueur ' + (i + 1) }); inp.onchange = function () { names()[i] = inp.value.slice(0, 18) || ('Joueur ' + (i + 1)); save(); build(); if (i === cap()) renderPanel(); };
          var cb = el('button', { type: 'button', title: 'Capitaine', 'aria-label': 'Nommer ' + n + ' capitaine', class: 'cbar-btn', 'aria-pressed': String(i === C), onclick: function () { L.captain[x.id] = i; save(); build(); renderPanel(); } }, 'C');
          lab.appendChild(inp); lab.appendChild(cb); g.appendChild(lab);
        });
        body.appendChild(g);
        lbl('Diffuser au groupe');
        var r2 = el('div', { class: 'cbar-row' });
        r2.appendChild(btn('Enregistrer', function () { var all = LS.get('cb-lineups', []); all.unshift({ at: new Date().toISOString(), sport: x.id, team: L.team, formation: form(), names: names().slice(), captain: cap() }); LS.set('cb-lineups', all.slice(0, 20)); toast('Compo enregistrée'); }, true));
        r2.appendChild(btn('Partager', function () { var txt = compoText('\n') + '\n#CasaBesports'; if (navigator.share) navigator.share({ title: 'Ma compo Casa Besports', text: txt }).catch(function () {}); else { try { navigator.clipboard.writeText(txt); toast('Compo copiée'); } catch (e) {} } }));
        r2.appendChild(btn('Photo', function () { snapshot(S); }));
        r2.appendChild(btn('Proposer au Club House', function () {
          var ch = LS.get('cb-clubhouse', null); var txt = 'Ma compo : ' + compoText(' : ') + '. Vous validez ?';
          if (ch && ch.posts) { ch.posts.unshift({ id: 'ar' + Date.now(), author: 'Vous', room: x.label, time: 'à l’instant', text: txt, likes: 0, liked: false, comments: [], mine: true }); LS.set('cb-clubhouse', ch); toast('Compo publiée au Club House'); }
          else { LS.set('cb-lineup-pending', txt); toast('Compo prête : ouvrez le Club House pour la publier'); }
        }));
        r2.appendChild(btn('📖 Règlement', function () { showRules(x.id); }));
        r2.appendChild(btn('📚 Postes', function () { openPostes(); }));
        r2.appendChild(btn('Réinitialiser', function () { L.pos[x.id] = null; L.ball[x.id] = null; save(); build(); }));
        body.appendChild(r2);
      } else if (tab === 'jfq') {
        lbl('Je fais quoi ? · où me placer');
        if (x.id === 'athle') body.appendChild(el('p', { class: 'cbar-note' }, 'En athlétisme, il n’y a pas de situation de jeu collectif : consultez plutôt les fiches des postes (📚 Postes).'));
        else {
          body.appendChild(el('p', { class: 'cbar-note' }, 'Placez vos joueurs, l’adversaire et le ballon comme dans une situation de match (faites-les glisser sur le terrain), choisissez le joueur, puis touchez <b style="color:#f2b33d">❓ Je fais quoi ?</b>. La flèche montre quoi faire : <b style="color:#3fd0ff">bleue</b> = se déplacer, <b style="color:#f2b33d">or</b> = passer ou frapper. Le conseil se met à jour quand vous déplacez quelqu’un.'));
          var PJ = (x.postes && x.postes[form()]) || [], NJ = names(), wj = jfqWho();
          grid([['Le joueur', sel('Le joueur', NJ.map(function (n, i) { return [i, (i + 1) + '. ' + n + (PJ[i] ? ' · ' + PJ[i] : '')]; }), wj, function (v) { L.jfqWho = L.jfqWho || {}; L.jfqWho[x.id] = +v; save(); askJfq(true); renderPanel(); })],
            ['Adversaire', sel('Adversaire', [['0', 'Sans adversaire'], ['1', 'Avec une équipe adverse']], oppOn() ? '1' : '0', function (v) { L.opp = L.opp || {}; L.opp[x.id] = v === '1'; save(); build(); renderPanel(); })]]);
          var rj = el('div', { class: 'cbar-row' }); rj.appendChild(btn('❓ Je fais quoi ?', function () { askJfq(); }, true));
          if (jfqRes) rj.appendChild(btn('Effacer le conseil', function () { jfqRes = null; clearJfqG(); renderPanel(); }));
          body.appendChild(rj);
          if (!oppOn()) body.appendChild(el('p', { class: 'cbar-note' }, 'Conseil plus précis avec l’équipe adverse sur le terrain (marquage, espaces libres, hors-jeu).'));
          if (jfqRes) {
            var bx = el('div', { class: 'cbar-jfq', role: 'status' }, '<b>' + esc(NJ[wj] + ' : ' + jfqRes.title) + '</b><ul>' + jfqRes.lines.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>');
            var ra = el('div', { class: 'cbar-row', style: 'margin:0' });
            if (jfqRes.kind === 'course' && jfqRes.target) ra.appendChild(btn('Placer le joueur ici', function () { var F2 = curPos(); F2[wj] = jfqRes.target.slice(); L.pos[x.id] = F2; save(); build(); askJfq(true); renderPanel(); }, true));
            if (jfqRes.kind === 'passe' && jfqRes.target) ra.appendChild(btn('Jouer la passe', function () { L.ball[x.id] = jfqRes.target.slice(); save(); build(); askJfq(true); renderPanel(); }, true));
            if (jfqRes.fiche) ra.appendChild(btn('📚 Fiche du poste', function () { openPostes(PJ[wj]); }));
            bx.appendChild(ra); body.appendChild(bx);
          }
          var EXS = window.CasaJFQ ? window.CasaJFQ.examples(x.id) : [];
          if (EXS.length) {
            lbl('Exemples de situations');
            var ge = el('div', { class: 'cbar-exs' });
            EXS.forEach(function (ex) { ge.appendChild(el('button', { type: 'button', class: 'cbar-btn cbar-ex', onclick: function () { jfqExample(ex); } }, '<b>' + esc(ex.t) + '</b><span>' + esc(ex.q) + '</span>')); });
            body.appendChild(ge);
          } else body.appendChild(el('p', { class: 'cbar-note' }, 'Pas encore d’exemple tout prêt pour cette discipline : placez la situation vous-même, le conseil fonctionne aussi.'));
        }
      } else if (tab === 'seance') {
        var z = seance();
        lbl('Séance en 3D');
        body.appendChild(el('p', { class: 'cbar-note' }, 'Placez les joueurs et le ballon au doigt, écrivez la consigne, puis <b>« Ajouter l’étape »</b>. Recommencez pour chaque temps de jeu : la lecture enchaîne les déplacements.'));
        grid([
          ['Arrière-plan', sel('Arrière-plan', SUPPORTS, BOARD[L.support] ? L.support : 'pelouse', function (v) { L.support = v; save(); buildField(); })],
          ['Format d’envoi', sel('Format d’envoi', Object.keys(FORMATS).map(function (k) { return [k, FORMATS[k][0]]; }), L.fmt || 'ecran', function (v) { setFormat(v); })],
          ['Vitesse', sel('Vitesse', [['3', 'Lente (3 s par étape)'], ['2', 'Normale (2 s)'], ['1.2', 'Rapide (1,2 s)']], String(z.dur || 2), function (v) { z.dur = +v; save(); })]
        ]);
        lbl('Les étapes · ' + z.steps.length);
        var addRow = el('div', { class: 'cbar-add' }), cons = el('input', { placeholder: 'Consigne de l’étape ' + (z.steps.length + 1) + ' (facultatif)', 'aria-label': 'Consigne de l’étape', maxlength: '90' });
        addRow.appendChild(cons); addRow.appendChild(btn('＋ Ajouter l’étape', function () { z.steps.push(snapStep(cons.value)); save(); renderPanel(); toast('Étape ' + z.steps.length + ' ajoutée'); }, true));
        body.appendChild(addRow);
        if (!z.steps.length) body.appendChild(el('p', { class: 'cbar-note' }, 'Aucune étape pour l’instant. Pour voir comment ça marche : <button type="button" class="cbar-link">charger un exemple</button>.'));
        var ex = body.querySelector('.cbar-link'); if (ex) ex.onclick = exampleSeance;
        var list = el('div', { class: 'cbar-steps' });
        z.steps.forEach(function (t, i) {
          var row = el('div', { class: 'cbar-step' }), ti = el('input', { value: t.txt || '', placeholder: 'Étape ' + (i + 1), 'aria-label': 'Consigne de l’étape ' + (i + 1), maxlength: '90' });
          ti.onchange = function () { t.txt = ti.value.slice(0, 90); save(); };
          row.appendChild(el('span', { class: 'cbar-num' }, String(i + 1))); row.appendChild(ti);
          var acts = el('div', { class: 'cbar-step-a' });
          acts.appendChild(btn('Voir', function () { showStep(t); toast('Étape ' + (i + 1) + ' : déplacez les joueurs puis « Remplacer »'); }));
          acts.appendChild(btn('Remplacer', function () { var n = snapStep(ti.value); z.steps[i] = n; save(); renderPanel(); toast('Étape ' + (i + 1) + ' mise à jour'); }));
          acts.appendChild(el('button', { type: 'button', class: 'cbar-btn', title: 'Supprimer l’étape', 'aria-label': 'Supprimer l’étape ' + (i + 1), onclick: function () { z.steps.splice(i, 1); save(); renderPanel(); } }, '✕'));
          row.appendChild(acts); list.appendChild(row);
        });
        body.appendChild(list);
        lbl('Lire et envoyer');
        var rr = el('div', { class: 'cbar-row cbar-send' });
        rr.appendChild(btn('▶ Lire la séance', function () { startSeance(false); }, true));
        rr.appendChild(btn('🎬 Vidéo MP4', filmSeance));
        rr.appendChild(btn('📷 Capture', capture));
        rr.appendChild(btn('📄 PDF', pdfSeance));
        body.appendChild(rr);
        body.appendChild(el('p', { class: 'cbar-note' }, 'La vidéo, la capture et le PDF sortent au format choisi (' + esc(FORMATS[L.fmt || 'ecran'][0]) + '), avec les consignes en sous-titres. Sur iPhone : Partager › Enregistrer la vidéo ou Instagram.'));
        if (z.steps.length) { var rz = el('div', { class: 'cbar-row' }); rz.appendChild(btn('Tout effacer', function () { if (window.confirm('Effacer toutes les étapes de la séance ?')) { z.steps = []; save(); renderPanel(); } })); body.appendChild(rz); }
      } else if (tab === 'match') {
        var MTXT = { football: ['Le match BE+ · 3 min', 'Regardez votre équipe jouer un match complet (90 minutes en 3 minutes au plus) avec vos consignes : pressing, bloc, couloirs, style de jeu. Réalisation TV sous plusieurs angles, ralentis, puis analyse de vos choix.', '⚽ Regarder un match'],
          rugby: ['Le match BE+', 'Rucks, plaquages, passes vers l’arrière, jeu au pied, essais et transformations, selon votre animation offensive, votre défense et votre façon de jouer les rucks. Réalisation TV, ralentis, analyse.', '🏉 Regarder un match'],
          basket: ['Le match BE+', 'Quatre quart-temps condensés : défense individuelle, zone ou press, pick and roll, jeu intérieur ou tirs à 3 points. 24 secondes, rebonds, lancers francs. Réalisation TV, ralentis, analyse.', '🏀 Regarder un match'],
          hand: ['Le match BE+', 'Défense 6-0, 5-1 ou 3-2-1, attaque placée ou jeu rapide, tirs de près ou de loin. Jets de 7 m, parades, contre-attaques. Réalisation TV, ralentis, analyse.', '🤾 Regarder un match'],
          volley: ['Le match BE+', 'Un set joué point par point : service, réception, passe, attaque, contre, rotations. Réalisation TV, ralentis, analyse.', '🏐 Regarder un match'],
          waterpolo: ['Le match BE+', 'Quatre périodes condensées dans le bassin : pressing ou zone, jeu sur la pointe ou tirs extérieurs, contre-attaques à la nage. Réalisation TV, ralentis, analyse.', '🤽 Regarder un match'],
          tennis: ['Le match BE+', 'Un jeu décisif ou un set court, point par point : service, échanges, montées au filet, comptage officiel. Réalisation TV, ralentis, analyse.', '🎾 Regarder un match'],
          roller: ['Le match BE+', 'Deux mi-temps condensées sur la piste : patinage, passes à la crosse, tirs, arrêts du gardien, pressing haut ou repli. Réalisation TV, ralentis, analyse.', '🏒 Regarder un match'],
          athle: ['La course BE+', '100 m, 200 m, 400 m ou relais 4 × 100 m, chrono en main : départ, gestion de course, passages de témoin. Caméra travelling, ligne d’arrivée, résultats et analyse.', '🏃 Regarder une course'] }[x.id];
        if (MTXT && (x.id === 'football' ? window.CasaMatch : window.CasaMatchSports)) {
          lbl(MTXT[0]);
          body.appendChild(el('p', { class: 'cbar-note' }, MTXT[1]));
          var rm = el('div', { class: 'cbar-row' }); rm.appendChild(btn(MTXT[2], openMatch, true)); body.appendChild(rm);
          lbl('Simulation d’une action');
        }
        body.appendChild(el('p', { class: 'cbar-note' }, 'Préparez l’opposition, puis touchez <b style="color:#f2b33d">▶ Simuler</b> sous le terrain. <b style="color:#f2b33d">⏺ Vidéo</b> enregistre la scène, <b style="color:#f2b33d">✏ Dessiner</b> trace courses, passes et zones.'));
        var list = [];
        if (x.id !== 'athle') {
          list.push(['Adversaire', sel('Adversaire', [['0', 'Sans adversaire'], ['1', 'Avec une équipe adverse']], oppOn() ? '1' : '0', function (v) { L.opp = L.opp || {}; L.opp[x.id] = v === '1'; save(); build(); renderPanel(); })]);
          if (oppOn()) {
            if (Object.keys(x.forms).length > 1) list.push(['Système adverse', sel('Système adverse', Object.keys(x.forms).map(function (f) { return [f, f]; }), oppForm(), function (v) { L.oppForm = L.oppForm || {}; L.oppForm[x.id] = v; if (L.oppPos) L.oppPos[x.id] = null; save(); build(); renderPanel(); })]);
            list.push(['Maillot adverse', sel('Maillot adverse', KITS.map(function (k, i) { return [i, k[0]]; }).filter(function (o) { return +o[0] !== +L.kit; }), oppKit(), function (v) { L.oppKit = +v; save(); build(); })]);
          }
        }
        list.push(['Commentaire', voiceSel]);
        list.push(['Son de la vidéo', sel('Son de la vidéo', [['on', '🎤 Avec ma voix'], ['off', 'Sans son']], L.recMic === 'off' ? 'off' : 'on', function (v) { L.recMic = v; save(); })]);
        grid(list);
      } else {
        lbl('Point de vue pour la causerie');
        var r4 = el('div', { class: 'cbar-row' });
        r4.appendChild(btn('Vue tribune', function () { setView(0.26, x.kind === 'stade' ? (L.style === 'grand' ? 0.62 : 0.9) : 1.1); }));
        r4.appendChild(btn('Vue d’ensemble', function () { setView(0.95, 1.6); }));
        r4.appendChild(btn('Vue d’oiseau', function () { setView(1.5, x.kind === 'stade' ? 4.2 : 3.4, 0); }));
        r4.appendChild(btn((x.ball === 'palet' ? 'Palet' : x.ball === 'poids' ? 'Poids' : x.ball === 'tennis' ? 'Balle' : 'Ballon') + ' au centre', function () { L.ball[x.id] = null; save(); ball.position.copy(toPos(x.ballAt || [50, 50])); bounce(ball); }));
        body.appendChild(r4);
        lbl('Le lieu');
        grid([['Arrière-plan', sel('Arrière-plan', SUPPORTS, BOARD[L.support] ? L.support : 'pelouse', function (v) { L.support = v; save(); buildField(); })],
          ['Stade', sel('Stade', Object.keys(DECORS).map(function (k) { return [k, DECORS[k]]; }), decor(), function (v) { L.decors = L.decors || {}; L.decors[sp().id] = v; if (v === 'quartier' && L.amb === 'reel') L.amb = 'couchant'; save(); buildField(); build(); loadMap(); renderPanel(); })]]);
        var cl = teamLieu(), lopts = lieux().map(function (l) { return [l.id, l.nom]; }).concat([['+pos', '📍 Autour de moi…'], ['+cherche', '🔎 Autre commune…']]);
        grid([
          ['Lieu', sel('Lieu', lopts, cl.id, function (v) { if (v === '+pos') return myPosition(); if (v === '+cherche') return addPlace(); L.lieux = L.lieux || {}; L.lieux[L.team] = v; save(); locate(); })],
          isle() ? null : ['Carte', sel('Carte', Object.keys(MAPS).filter(function (k) { return !MAPS[k].hidden; }).map(function (k) { return [k, MAPS[k].label]; }), L.map, function (v) { L.map = v; save(); loadMap(); })],
          ['Ambiance', sel('Ambiance', [['reel', 'Heure réelle'], ['jour', 'Plein jour'], ['couchant', 'Coucher de soleil'], ['nuit', 'Nocturne']], L.amb, function (v) { L.amb = v; save(); ambience(); })],
          x.kind === 'stade' && !isle() ? ['Tribunes', sel('Tribunes', [['reel', 'Stade de club (comme en vrai)'], ['grand', 'Grand stade 4 tribunes']], L.style, function (v) { L.style = v; save(); buildField(); loadMap(); })] : null,
          x.id === 'tennis' ? ['Surface', sel('Surface', Object.keys(TENNIS_SURF).map(function (k) { return [k, TENNIS_SURF[k]]; }), L.surface, function (v) { L.surface = v; save(); buildField(); })] : null,
          ['Taille des joueurs', sel('Taille des joueurs', [['agrandie', 'Agrandis (lisibles)'], ['reelle', 'Taille réelle']], L.scale, function (v) { L.scale = v; save(); build(); })]
        ]);
      }
      panel.scrollTop = keep;
    }
    renderPanel();
    return S;
  }
  /* ---------- Tableau d'affichage AR ---------- */
  function scoreboard(stage, panel, setHint, data) {
    var S = setupScene(stage, { pitch: 0.25, dist: 2.1 }); var THREE = S.THREE; S.root.position.y = -0.25;
    var m = (data && data.score) || { home: 'Domicile', away: 'Extérieur', hs: '0', as: '0', minute: '' };
    var c = document.createElement('canvas'); c.width = 1024; c.height = 512; var tex = texFromCanvas(THREE, c);
    function draw() {
      var g = c.getContext('2d'); g.clearRect(0, 0, 1024, 512);
      g.fillStyle = '#0b1520'; roundRect(g, 10, 10, 1004, 492, 40); g.fill(); g.strokeStyle = '#f2b33d'; g.lineWidth = 8; g.stroke();
      g.fillStyle = '#f2b33d'; g.font = '700 40px "Barlow Condensed", sans-serif'; g.textAlign = 'center'; g.fillText((m.label || 'LE DIRECT') + (m.minute ? ' · ' + m.minute : ''), 512, 80);
      g.fillStyle = '#f6f0e1'; g.font = '700 46px Mulish, sans-serif'; g.fillText(m.home.slice(0, 18), 256, 200); g.fillText(m.away.slice(0, 18), 768, 200);
      g.font = '900 170px "League Spartan", "Arial Black", sans-serif'; g.fillText(String(m.hs), 256, 390); g.fillText(String(m.as), 768, 390);
      g.fillStyle = '#f2b33d'; g.fillRect(500, 300, 24, 12);
      g.fillStyle = '#9aa6b4'; g.font = '600 30px Mulish, sans-serif'; g.fillText('casabesports.fr', 512, 470);
      tex.needsUpdate = true;
    }
    draw();
    var board = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide })); board.position.y = 0.3; S.root.add(board);
    var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 12), new THREE.MeshStandardMaterial({ color: 0x9aa6b4 })); pole.position.y = 0.05; S.root.add(pole);
    S.tick = function (t) { board.rotation.y = Math.sin(t / 2400) * 0.15; };
    orbitControls(S, stage);
    panel.innerHTML = '';
    var r = el('div', { class: 'cbar-row' });
    r.appendChild(btn('But ' + m.home.split(' ').slice(-1)[0], function () { m.hs = +m.hs + 1; draw(); toast('BUUUT !'); }, true));
    r.appendChild(btn('But ' + m.away.split(' ').slice(-1)[0], function () { m.as = +m.as + 1; draw(); toast('BUUUT !'); }, true));
    r.appendChild(btn('Photo', function () { snapshot(S); }));
    panel.appendChild(r);
    panel.appendChild(el('div', { style: 'font-size:12.5px;color:#9aa6b4' }, 'Score issu du Terrain au moment de l’ouverture. Les boutons « But » servent à rejouer le match avec vos amis.'));
    return S;
  }

  /* ---------- Phare de Gatteville 3D ---------- */
  function lighthouse(stage, panel) {
    var S = setupScene(stage, { pitch: 0.4, dist: 2.4 }); var THREE = S.THREE; S.root.position.y = -0.45;
    var rock = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.08, 9), new THREE.MeshStandardMaterial({ color: 0x5b6470, flatShading: true })); rock.position.y = 0.04; S.root.add(rock);
    var sea = new THREE.Mesh(new THREE.CircleGeometry(0.7, 48), new THREE.MeshStandardMaterial({ color: 0x1f4f6e, transparent: true, opacity: 0.85 })); sea.rotation.x = -Math.PI / 2; sea.position.y = 0.01; S.root.add(sea);
    var tower = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.1, 0.75, 32), new THREE.MeshStandardMaterial({ color: 0x9a9ea3, roughness: 0.95 })); tower.position.y = 0.455; S.root.add(tower);
    for (var i = 1; i < 6; i++) { var ring = new THREE.Mesh(new THREE.TorusGeometry(0.1 - i * 0.008, 0.004, 6, 32), new THREE.MeshStandardMaterial({ color: 0x7d8288 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.08 + i * 0.125; S.root.add(ring); }
    var gallery = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.025, 24), new THREE.MeshStandardMaterial({ color: 0x2b2f33 })); gallery.position.y = 0.84; S.root.add(gallery);
    var lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.07, 16), new THREE.MeshStandardMaterial({ color: 0xfff2c0, emissive: 0xffd36b, emissiveIntensity: 1 })); lantern.position.y = 0.885; S.root.add(lantern);
    var dome = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x10283a })); dome.position.y = 0.92; S.root.add(dome);
    var beams = new THREE.Group(); beams.position.y = 0.885; S.root.add(beams);
    [0, Math.PI].forEach(function (a) { var b = new THREE.Mesh(new THREE.ConeGeometry(0.09, 1.2, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })); b.rotation.z = Math.PI / 2; b.position.x = 0.6; var h = new THREE.Group(); h.rotation.y = a; h.add(b); beams.add(h); });
    S.tick = function (t) { beams.rotation.y = t / 900; };
    orbitControls(S, stage);
    panel.innerHTML = '<div style="font-family:League Spartan,Arial Black,sans-serif;font-size:19px;font-weight:800;text-transform:uppercase">Phare de Gatteville · 75 m</div><div style="font-size:13.5px;color:#c9d6e3;line-height:1.5;margin-top:.3rem">Allumé en 1835 à la pointe de Barfleur, deuxième plus haut phare de France. Au large, la Blanche-Nef sombra en 1120. Maquette 3D stylisée.</div>';
    return S;
  }

  /* ---------- Photo supporter (cadre) ---------- */
  function photo(stage, panel) {
    var frame = el('div', { style: 'position:absolute;inset:0;pointer-events:none;z-index:1' });
    frame.innerHTML = '<div style="position:absolute;left:0;right:0;bottom:0;height:22%;background:repeating-linear-gradient(90deg,#10283a 0 60px,#f2b33d 60px 120px);opacity:.92;display:flex;align-items:center;justify-content:center"><span style="background:#10283a;color:#f6f0e1;padding:.4rem 1rem;font:700 20px Barlow Condensed,sans-serif;letter-spacing:.2em">CASA BESPORTS · COTENTIN</span></div><div style="position:absolute;top:12px;right:12px;background:#f2b33d;color:#10283a;border-radius:0;padding:.4rem .8rem;font:900 16px Mulish,sans-serif">SUPPORTER</div>';
    stage.appendChild(frame);
    var facing = 'user';
    function go() { if (st.stream) { st.stream.getTracks().forEach(function (t) { t.stop(); }); if (st.video) st.video.remove(); } startCamera(stage, facing).catch(function (err) { stage.insertBefore(el('div', { style: 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:2rem;color:#c9d6e3' }, esc(cameraMessage(err))), stage.firstChild); }); }
    go();
    panel.innerHTML = '';
    var r = el('div', { class: 'cbar-row' });
    r.appendChild(btn('Prendre la photo', function () {
      var v = st.video; if (!v) { toast('Caméra indisponible'); return; }
      var c = document.createElement('canvas'); c.width = v.videoWidth || 720; c.height = v.videoHeight || 960; var g = c.getContext('2d');
      if (facing === 'user') { g.translate(c.width, 0); g.scale(-1, 1); } g.drawImage(v, 0, 0, c.width, c.height); g.setTransform(1, 0, 0, 1, 0, 0);
      var bh = c.height * 0.22; for (var x = 0; x < c.width; x += 120) { g.fillStyle = '#10283a'; g.fillRect(x, c.height - bh, 60, bh); g.fillStyle = '#f2b33d'; g.fillRect(x + 60, c.height - bh, 60, bh); }
      g.fillStyle = '#10283a'; g.fillRect(c.width * 0.15, c.height - bh * 0.68, c.width * 0.7, bh * 0.36); g.fillStyle = '#f6f0e1'; g.font = '700 ' + Math.round(bh * 0.2) + 'px Barlow Condensed, sans-serif'; g.textAlign = 'center'; g.fillText('CASA BESPORTS · COTENTIN', c.width / 2, c.height - bh * 0.43);
      showShot(c.toDataURL('image/jpeg', 0.9));
    }, true));
    r.appendChild(btn('Changer de caméra', function () { facing = facing === 'user' ? 'environment' : 'user'; go(); }));
    panel.appendChild(r);
    return null;
  }

  // PDF de plusieurs pages, une image JPEG par page (écrit à la main : aucune bibliothèque)
  function pdfOf(imgs, titre) {
    var enc = function (t) { var a = new Uint8Array(t.length); for (var i = 0; i < t.length; i++) a[i] = t.charCodeAt(i) & 255; return a; };
    var parts = [], off = 0, xref = [], n = imgs.length;
    function put(x) { var a = typeof x === 'string' ? enc(x) : x; parts.push(a); off += a.length; }
    function obj(k, body) { xref[k] = off; put(k + ' 0 obj\n'); body.forEach(put); put('\nendobj\n'); }
    put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    var kids = []; for (var i = 0; i < n; i++) kids.push((3 + i * 3) + ' 0 R');
    obj(1, ['<< /Type /Catalog /Pages 2 0 R >>']);
    obj(2, ['<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + n + ' >>']);
    imgs.forEach(function (im, i) {
      var p = 3 + i * 3, pw = im.w >= im.h ? 842 : 595.28, ph = (pw * im.h / im.w).toFixed(2), cs = 'q ' + pw + ' 0 0 ' + ph + ' 0 0 cm /Im' + i + ' Do Q';
      obj(p, ['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pw + ' ' + ph + '] /Resources << /XObject << /Im' + i + ' ' + (p + 1) + ' 0 R >> >> /Contents ' + (p + 2) + ' 0 R >>']);
      obj(p + 1, ['<< /Type /XObject /Subtype /Image /Width ' + im.w + ' /Height ' + im.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + im.jpg.length + ' >>\nstream\n', im.jpg, '\nendstream']);
      obj(p + 2, ['<< /Length ' + cs.length + ' >>\nstream\n' + cs + '\nendstream']);
    });
    var info = 3 + n * 3; obj(info, ['<< /Title (' + String(titre || 'Seance').replace(/[()\\]/g, '').replace(/[^\x20-\x7e]/g, '?') + ') /Producer (Ma compo AR - Casa Besports) >>']);
    var xo = off; put('xref\n0 ' + (info + 1) + '\n0000000000 65535 f \n'); for (var k = 1; k <= info; k++) put(('0000000000' + xref[k]).slice(-10) + ' 00000 n \n');
    put('trailer\n<< /Size ' + (info + 1) + ' /Root 1 0 R /Info ' + info + ' 0 R >>\nstartxref\n' + xo + '\n%%EOF');
    return new Blob(parts, { type: 'application/pdf' });
  }
  function snapshot(S) {
    var c = document.createElement('canvas'); var gl = S.renderer.domElement; c.width = gl.width; c.height = gl.height; var g = c.getContext('2d');
    if (st.video && st.video.videoWidth) { var v = st.video, r = Math.max(c.width / v.videoWidth, c.height / v.videoHeight); var w = v.videoWidth * r, h = v.videoHeight * r; g.drawImage(v, (c.width - w) / 2, (c.height - h) / 2, w, h); }
    else { var grd = g.createLinearGradient(0, 0, 0, c.height); grd.addColorStop(0, '#0b1520'); grd.addColorStop(1, '#1b2a3c'); g.fillStyle = grd; g.fillRect(0, 0, c.width, c.height); }
    S.renderer.render(S.scene, S.camera); g.drawImage(gl, 0, 0);
    g.fillStyle = 'rgba(5,9,15,.75)'; g.fillRect(0, c.height - 70, c.width, 70); g.fillStyle = '#f2b33d'; g.font = '700 30px Barlow Condensed, sans-serif'; g.textAlign = 'center'; g.fillText('CASA BESPORTS', c.width / 2, c.height - 25);
    showShot(c.toDataURL('image/jpeg', 0.9));
  }
  function showShot(url) {
    var o = el('div', { class: 'cbar-shot', role: 'dialog', 'aria-label': 'Photo' });
    o.appendChild(el('img', { src: url, alt: 'Votre photo Casa Besports' }));
    o.appendChild(el('div', { style: 'font-size:13px;color:#c9d6e3;text-align:center' }, 'Appui long sur l’image pour l’enregistrer.'));
    var row = el('div', { class: 'cbar-row' });
    row.appendChild(btn('Partager', function () {
      fetch(url).then(function (r) { return r.blob(); }).then(function (b) { var f = new File([b], 'casabesports.jpg', { type: 'image/jpeg' }); if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], title: 'Casa Besports' }).catch(function () {}); else { var a = el('a', { href: url, download: 'casabesports.jpg' }); document.body.appendChild(a); a.click(); a.remove(); } });
    }, true));
    row.appendChild(btn('Fermer', function () { o.remove(); }));
    o.appendChild(row); st.root.appendChild(o);
  }

  /* ---------- WebXR (Android) ---------- */
  function tryWebXR(S, dock, setHint) {
    if (!navigator.xr || !navigator.xr.isSessionSupported) return Promise.resolve(false);
    return navigator.xr.isSessionSupported('immersive-ar').then(function (ok) {
      if (!ok) return false;
      var b = tool('🧊', 'Poser (AR)', function () {
        navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['hit-test'], optionalFeatures: ['dom-overlay'], domOverlay: { root: st.root } }).then(function (session) {
          var THREE = S.THREE; S.renderer.xr.enabled = true; S.renderer.xr.setReferenceSpaceType('local'); S.renderer.xr.setSession(session); st.xr = session;
          S.root.visible = false; S.root.scale.setScalar(0.6); if (S.onCamera) S.onCamera(true);
          var reticle = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.08, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf2b33d, fog: false })); reticle.matrixAutoUpdate = false; reticle.visible = false; S.scene.add(reticle);
          var hitSource = null;
          session.requestReferenceSpace('viewer').then(function (vs) { return session.requestHitTestSource({ space: vs }); }).then(function (src) { hitSource = src; });
          session.addEventListener('select', function () { if (reticle.visible) { S.root.position.setFromMatrixPosition(reticle.matrix); S.root.visible = true; setHint('Compo posée ! Touchez ailleurs pour la déplacer'); } });
          session.addEventListener('end', function () { S.renderer.setAnimationLoop(null); st.xr = null; S.root.visible = true; S.root.scale.setScalar(1); S.root.position.set(0, 0, 0); reticle.visible = false; if (S.onCamera) S.onCamera(!!st.video); loop(S); });
          setHint('Visez une table ou le sol, puis touchez l’écran');
          S.renderer.setAnimationLoop(function (t, frame) {
            if (frame && hitSource) { var ref = S.renderer.xr.getReferenceSpace(); var hits = frame.getHitTestResults(hitSource); if (hits.length) { var pose = hits[0].getPose(ref); reticle.visible = true; reticle.matrix.fromArray(pose.transform.matrix); } else reticle.visible = false; }
            if (S.tick) S.tick(t); S.renderer.render(S.scene, S.camera);
          });
        }).catch(function () { toast('Réalité augmentée indisponible sur cet appareil'); });
      }, 'Placer sur une surface (réalité augmentée)');
      dock.insertBefore(b, dock.firstChild); return true;
    }).catch(function () { return false; });
  }

  function loop(S) { (function f(t) { if (!st || st.S !== S || st.xr) return; if (!st.paused) { if (S.tick) S.tick(t || 0); S.renderer.render(S.scene, S.camera); if (S.afterRender) S.afterRender(); } st.raf = requestAnimationFrame(f); })(); } // en pause pendant « Le match BE+ » : un seul rendu 3D à la fois

  /* ---------- Ouverture / fermeture ---------- */
  var TITLES = { hub: 'Expériences immersives', lineup: 'Ma compo en réalité augmentée', regles: 'Règlements des disciplines', score: 'Tableau d’affichage AR', phare: 'Le phare de Gatteville en 3D', photo: 'Photo supporter' };
  var SHORT = { lineup: 'Ma compo AR' }; // titre court à l'écran (le titre complet reste lu par les lecteurs d'écran)
  function close() {
    if (!st) return; try { if (st.xr) st.xr.end(); } catch (e) {} cancelAnimationFrame(st.raf);
    if (st.stream) st.stream.getTracks().forEach(function (t) { t.stop(); });
    if (st.stopGyro) st.stopGyro(); if (window.CasaMain) window.CasaMain.stop(); if (st.S && st.S.stop) st.S.stop(); if (st.dockH) window.removeEventListener('resize', st.dockH); if (st.S) { window.removeEventListener('resize', st.S.resize); st.S.renderer.dispose(); }
    st.root.remove(); document.documentElement.style.overflow = ''; st = null;
  }
  // Banc tactique ouvert depuis « Expériences immersives » (au-dessus de la page des expériences)
  function openBanc(data) {
    if (!window.CasaBanc) { toast('Le banc tactique n’est pas encore chargé, réessayez dans un instant'); return; }
    window.CasaBanc.open({ sport: (data && SPORT_OF[data.sport]) || 'football', onClose: function () {} });
  }
  function open(mode, data) {
    if (mode === 'banc') { open('hub', data); openBanc(data); return; }
    injectCss(); if (st) close();
    mode = TITLES[mode] ? mode : 'hub';
    var root = el('div', { id: 'cbar', role: 'dialog', 'aria-label': TITLES[mode] });
    st = { root: root, mode: mode };
    document.documentElement.style.overflow = 'hidden';
    var top = el('div', { class: 'cbar-top' });
    if (mode !== 'hub') top.appendChild(el('button', { type: 'button', class: 'cbar-close', 'aria-label': 'Retour', onclick: function () { open('hub', data); } }, '‹'));
    var head = el('div', { class: 'cbar-head' }); head.appendChild(el('div', { class: 'cbar-title' }, SHORT[mode] || TITLES[mode]));
    if (mode === 'lineup') { st.sub = el('button', { type: 'button', class: 'cbar-sub', title: 'Lieu du terrain (toucher pour tout lire)', onclick: function () { st.sub.classList.toggle('open'); } }); head.appendChild(st.sub); }
    top.appendChild(head);
    top.appendChild(el('button', { type: 'button', class: 'cbar-close', 'aria-label': 'Fermer', onclick: close }, '×'));
    root.appendChild(top); document.body.appendChild(root);
    if (mode === 'hub') {
      var hub = el('div', { class: 'cbar-hub' });
      [['lineup', 'Réalité augmentée', 'Ma compo en AR', 'Football, rugby, basket, hand, volley, water-polo, tennis, roller hockey ou athlétisme : votre équipe sur le vrai terrain, à son vrai emplacement, au milieu des photos aériennes et des bâtiments du quartier. Avec le ballon et le règlement.'],
       ['banc', 'Tableau blanc', 'Banc Tactique', 'Expliquez vos schémas, déplacements et mouvements pour chaque discipline, étape par étape, puis animez-les et exportez-les en vidéo.'],
       ['regles', 'Règlements', 'Les règles de chaque sport', 'L’essentiel du règlement de nos neuf disciplines : effectifs, durée, dimensions, points, fautes.']].forEach(function (x) {
        hub.appendChild(el('button', { type: 'button', class: 'cbar-card', onclick: function () { if (x[0] === 'banc') openBanc(data); else open(x[0], data); } }, '<i>' + x[1] + '</i><b>' + x[2] + '</b><span>' + x[3] + '</span>'));
      });
      root.classList.add('cbar-hubmode'); root.appendChild(hub);
      root.appendChild(el('div', { style: 'padding:.7rem 1rem calc(.9rem + env(safe-area-inset-bottom));font-size:12.5px;color:#c9d6e3;background:rgba(8,22,35,.82)' }, 'Réalité augmentée complète (pose sur une surface) : Chrome sur Android compatible ARCore. Sur iPhone et ailleurs : caméra + 3D, ou 3D seule. Cartes : photos aériennes et plan IGN (Géoplateforme), bâtiments et terrains OpenStreetMap.'));
      return;
    }
    if (mode === 'regles') { var pageR = el('div', { class: 'cbar-hub', style: 'display:block' }); root.appendChild(pageR); var sid = (data && SPORT_OF[data.sport]) || 'football'; showRules(sid, null, function () { open('hub', data); }); return; }
    var stage = el('div', { class: 'cbar-stage' }); root.appendChild(stage);
    var hint = el('div', { class: 'cbar-hint', dir: 'auto', 'aria-live': 'polite' }, ''); stage.appendChild(hint);
    // les consignes de base s'effacent au bout de quelques secondes pour laisser voir le terrain (les commentaires restent)
    var hintT = null;
    function setHint(t) { hint.textContent = t; hint.style.display = t ? '' : 'none'; hint.classList.remove('off'); clearTimeout(hintT); if (/glisser un joueur|posés sur l|posé sur ce que/.test(t || '')) hintT = setTimeout(function () { hint.classList.add('off'); }, 6000); }
    var panel = el('div', { class: 'cbar-panel' }); root.appendChild(panel);
    if (mode === 'photo') { photo(stage, panel); setHint('Cadrez-vous, puis « Prendre la photo »'); return; }
    if (!window.THREE) { setHint('Moteur 3D indisponible'); return; }
    if (mode === 'lineup') { root.classList.add('cbar-lineup'); root.classList.add('cbar-verre'); var lst = LS.get('cb-lineup-style', 'be'); if (lst === 'blanc' || lst === 'be') root.classList.add('cbar-blanc'); if (lst === 'be') root.classList.add('cbar-be'); }
    var S = mode === 'lineup' ? lineup(stage, panel, setHint, data) : mode === 'score' ? scoreboard(stage, panel, setHint, data) : lighthouse(stage, panel);
    st.S = S; loop(S);
    setHint(mode === 'lineup' ? 'Faites glisser un joueur ou le ballon · deux doigts pour zoomer' : 'Faites glisser pour tourner autour');
    // barre de modes : caméra / 3D / AR
    // barre d'outils sous le terrain (et flottante en plein écran) : le terrain reste dégagé
    var modes = el('div', { class: 'cbar-dock', role: 'toolbar', 'aria-label': 'Outils' });
    var bCam = tool('📷', 'Caméra', function () {
      if (st.video) { handStop(); stopCam(); return; }
      camOn(askMotion());
    });
    var facing = 'environment';
    function stopCam() { if (!st.video) return; st.stream.getTracks().forEach(function (t) { t.stop(); }); st.video.remove(); st.video = null; st.stream = null; if (st.stopGyro) st.stopGyro(); st.stopGyro = null; bCam.setAttribute('aria-pressed', 'false'); if (S.onCamera) S.onCamera(false); }
    function camOn(perm) {
      return startCamera(stage, facing).then(function (v) { bCam.setAttribute('aria-pressed', 'true'); if (S.onCamera) S.onCamera(true); if (st.stopGyro) st.stopGyro(); st.stopGyro = facing === 'user' ? null : gyro(S, perm); if (!handActive) setHint('Le terrain est posé sur ce que filme votre caméra · inclinez le téléphone'); return v; })
        .catch(function (err) { notice(stage, cameraMessage(err)); throw err; });
    }
    bCam.setAttribute('aria-pressed', 'false'); modes.appendChild(bCam);
    // ✋ Main : on pilote la compo avec la main devant la caméra, sans toucher l'écran (le doigt marche toujours)
    var handActive = false, bHand = null, bFlip = null;
    function handStop() { handActive = false; if (window.CasaMain) window.CasaMain.stop(); if (S.setHand) S.setHand(false); if (bHand) bHand.setAttribute('aria-pressed', 'false'); if (bFlip) bFlip.style.display = 'none'; }
    function handGuide() {
      if (LS.get('cbar-main-vu', false)) return; LS.set('cbar-main-vu', true);
      var o = el('div', { class: 'cbar-sheet', style: 'background:rgba(5,9,15,.88);display:flex;align-items:center' });
      o.innerHTML = '<div><h3>Piloter avec la main</h3><div class="cbar-keys">' +
        '<div><b>✋ Viser</b>Montrez votre main à la caméra : le joueur visé grossit.</div>' +
        '<div><b>🤏 Saisir</b>Pincez pouce + index sur un joueur, déplacez la main, ouvrez les doigts pour le poser.</div>' +
        '<div><b>↔ Tourner</b>Pincez dans le vide et glissez : le terrain tourne.</div>' +
        '<div><b>🔍 Zoomer</b>Pincez dans le vide et avancez la main vers la caméra (ou reculez-la). Téléphone posé : pincez avec les deux mains et écartez-les.</div>' +
        '</div><p style="font-size:13.5px;color:#c9d6e3;line-height:1.5">Astuce : tenez le téléphone d’une main et passez l’autre main devant la caméra arrière, à 30-50 cm, dans un endroit bien éclairé. Tout est calculé sur votre téléphone, aucune image n’est envoyée.</p></div>';
      var r = el('div', { class: 'cbar-row' }); r.appendChild(btn('C’est parti', function () { o.remove(); }, true)); o.firstChild.appendChild(r); stage.appendChild(o);
    }
    if (mode === 'lineup' && false) { // pilotage à la main retiré de Ma compo AR (gadget peu fiable, remplacé par le dessin tactique au doigt)
      bHand = tool('✋', 'Main', function () {
        if (handActive) { handStop(); return; }
        if (!window.CasaMain) { toast('Pilotage à la main indisponible'); return; }
        handActive = true; bHand.setAttribute('aria-pressed', 'true'); handGuide();
        var ready = st.video ? Promise.resolve(st.video) : camOn(askMotion());
        ready.then(function (v) {
          return window.CasaMain.start({ stage: stage, video: v, mirror: facing === 'user', onHands: function (h) { if (S.handFrame) S.handFrame(h); }, onStatus: setHint });
        }).then(function (ok) { if (!ok || !handActive) return; if (S.setHand) S.setHand(true); bFlip.style.display = ''; })
          .catch(function (e) { handStop(); if (window.console) console.warn(e); if (st.video) toast('Suivi de la main indisponible sur cet appareil : utilisez le doigt'); });
      });
      bHand.setAttribute('aria-pressed', 'false'); bHand.title = 'Piloter avec la main devant la caméra'; modes.appendChild(bHand);
      // caméra avant : téléphone posé ou ordinateur, pour jouer avec les deux mains
      bFlip = tool('🔄', 'Retourner', function () {
        facing = facing === 'user' ? 'environment' : 'user'; stopCam();
        camOn(null).then(function (v) { if (window.CasaMain && handActive) window.CasaMain.setVideo(v, facing === 'user'); toast(facing === 'user' ? 'Caméra avant : posez le téléphone et utilisez vos deux mains' : 'Caméra arrière'); }).catch(function () {});
      }); bFlip.style.display = 'none'; bFlip.title = 'Changer de caméra'; modes.appendChild(bFlip);
    }
    (S.stageButtons || []).forEach(function (b) { modes.appendChild(b); });
    // plein écran : on masque les barres et la scène prend tout l'écran (l'iPhone n'a pas le vrai plein écran du navigateur)
    var bFull = tool('⛶', 'Plein écran', function () { setFull(!root.classList.contains('cbar-full')); });
    st.setFull = setFull;
    function setFull(on) {
      root.classList.toggle('cbar-full', on); bFull.innerHTML = on ? tl('✕', 'Quitter') : tl('⛶', 'Plein écran'); bFull.setAttribute('aria-pressed', String(on));
      try {
        if (on && !document.fullscreenElement && !document.webkitFullscreenElement) { var rq = root.requestFullscreen || root.webkitRequestFullscreen; if (rq) { var pr = rq.call(root); if (pr && pr.catch) pr.catch(function () {}); } }
        if (!on && (document.fullscreenElement || document.webkitFullscreenElement)) { var ex = document.exitFullscreen || document.webkitExitFullscreen; if (ex) { var pe = ex.call(document); if (pe && pe.catch) pe.catch(function () {}); } }
      } catch (e) {}
      requestAnimationFrame(function () { S.resize(); dockH(); setTimeout(function () { S.resize(); dockH(); }, 300); });
    }
    function dockH() { if (modes.offsetHeight) root.style.setProperty('--cbar-dockh', modes.offsetHeight + 'px'); }
    window.addEventListener('resize', dockH); st.dockH = dockH;
    function fsSync() { if (!document.fullscreenElement && !document.webkitFullscreenElement && root.classList.contains('cbar-full') && st && st.root === root) setFull(false); }
    document.addEventListener('fullscreenchange', fsSync); document.addEventListener('webkitfullscreenchange', fsSync);
    modes.appendChild(bFull); root.insertBefore(modes, panel);
    tryWebXR(S, modes, setHint);
  }
  // Pour « Le match BE+ » de chaque discipline : le même terrain, le même décor et les mêmes ballons que Ma compo, en mètres
  function venue(THREE, id, o) {
    o = o || {}; var K = Kit(THREE), sp = Object.assign({}, SPORTS[id] || SPORTS.football); sp.id = SPORTS[id] ? id : 'football';
    var d = DECORS[o.decor] && o.decor !== 'lieu' ? o.decor : (DECOR_DEF[sp.id] || 'arene');
    var res = buildDecor(K, sp, { decor: d, style: o.style || 'reel', surface: o.surface || 'terre', kit: o.kit || KITS[0], sky: null, title: o.title || 'CASA BESPORTS' });
    res.decor = d; res.sp = sp; res.K = K; return res;
  }
  window.CasaAR = { open: open, close: close, venue: venue, trackXZ: trackXZ, TRACK: TR, SPORTS: SPORTS, DECORS: DECORS, DECOR_DEF: DECOR_DEF, KITS: KITS, ball: function (THREE, type) { return buildBall(Kit(THREE), type); }, dispose: dispose, available: function () { return !!window.THREE; }, _kit: function () { return { Kit: Kit, buildPlayer: buildPlayer, buildBall: buildBall }; }, diorama: function (on) { if (st && st.S && st.S.onCamera) st.S.onCamera(!!on); } };
})();
