/* Casa Besports · Bibliothèque des postes (Ma compo AR, Le match BE+).
   Lit contenus/postes.js (window.CASA_POSTES) et affiche, par discipline :
   - une carte d'ensemble (toutes les zones des postes sur le terrain) ;
   - une fiche par poste : schéma (zone + courses / passes / repli), rôle, avec et sans ballon, qualités, erreurs, conseil.
   API : CasaPostes.open({ sport: 'football', poste: 'DG' }) · CasaPostes.find(sport, libellé) · CasaPostes.close()
   Angles droits partout (règle du site). */
(function () {
  'use strict';
  var GOLD = '#f2b33d', IVORY = '#f6f0e1', MUTED = '#9fb3c8', NAVY = '#0c2131', PANEL = '#10283a', RED = '#ff6b5e', CYAN = '#7fd4ff';
  var SP = '"League Spartan","Arial Black",sans-serif';
  var ORDER = ['football', 'rugby', 'basket', 'hand', 'volley', 'waterpolo', 'roller', 'tennis', 'athle'];
  // Hauteur du schéma (largeur = 100) et couleur de fond par type de terrain.
  var T = {
    foot: { h: 154, bg: '#174a33' }, rugby: { h: 140, bg: '#174a33' }, basket: { h: 100, bg: '#5a3d22' },
    hand: { h: 160, bg: '#1d3f66' }, volley: { h: 170, bg: '#7a4a24' }, waterpolo: { h: 150, bg: '#145a80' },
    tennis: { h: 180, bg: '#2a5f8a' }, roller: { h: 160, bg: '#2b4054' }, athle: { h: 160, bg: '#8a3a2a' }
  };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function data() { return window.CASA_POSTES || {}; }

  function find(sport, label) {
    var D = data()[sport]; if (!D) return null;
    for (var i = 0; i < D.postes.length; i++) if (D.postes[i].ap.indexOf(label) >= 0 || D.postes[i].id === label) return D.postes[i];
    return null;
  }

  /* ---------- Dessin des terrains (SVG, vu depuis son propre but en bas) ---------- */
  function lines(kind, H) {
    var y = function (p) { return (p * H / 100).toFixed(2); };
    var s = '', L = 'stroke="rgba(246,240,225,.55)" stroke-width="0.5" fill="none"';
    s += '<rect x="0" y="0" width="100" height="' + H + '" ' + L + '/>';
    if (kind === 'foot') {
      s += '<line x1="0" y1="' + y(50) + '" x2="100" y2="' + y(50) + '" ' + L + '/><circle cx="50" cy="' + y(50) + '" r="13.5" ' + L + '/><circle cx="50" cy="' + y(50) + '" r="0.8" fill="rgba(246,240,225,.6)"/>';
      [0, 1].forEach(function (top) {
        var d = top ? 1 : -1, b = top ? 0 : 100;
        var pa = b + d * 15.7, ga = b + d * 5;
        s += '<rect x="20.4" y="' + y(Math.min(b, pa)) + '" width="59.2" height="' + y(15.7) + '" ' + L + '/>';
        s += '<rect x="36.5" y="' + y(Math.min(b, ga)) + '" width="27" height="' + y(5) + '" ' + L + '/>';
        s += '<rect x="44.6" y="' + (top ? -2 : H) + '" width="10.8" height="2" fill="rgba(246,240,225,.7)"/>';
      });
    } else if (kind === 'rugby') {
      [7, 93].forEach(function (p) { s += '<line x1="0" y1="' + y(p) + '" x2="100" y2="' + y(p) + '" ' + L + '/>'; });
      [7 + 86 * 0.22, 93 - 86 * 0.22, 50].forEach(function (p) { s += '<line x1="0" y1="' + y(p) + '" x2="100" y2="' + y(p) + '" ' + L + '/>'; });
      [50 - 8.6, 50 + 8.6].forEach(function (p) { s += '<line x1="0" y1="' + y(p) + '" x2="100" y2="' + y(p) + '" ' + L + ' stroke-dasharray="2 2"/>'; });
      [7, 93].forEach(function (p) { s += '<line x1="46" y1="' + y(p) + '" x2="54" y2="' + y(p) + '" stroke="' + IVORY + '" stroke-width="1.2"/>'; });
    } else if (kind === 'basket') {
      s += '<line x1="0" y1="' + y(100) + '" x2="100" y2="' + y(100) + '" ' + L + '/>';
      s += '<rect x="34" y="0" width="32" height="' + y(39) + '" ' + L + '/><circle cx="50" cy="' + y(39) + '" r="12" ' + L + '/>';
      s += '<path d="M6 0 L6 ' + y(20) + ' A44 44 0 0 0 94 ' + y(20) + ' L94 0" ' + L + '/>';
      s += '<circle cx="50" cy="' + y(10) + '" r="2" stroke="' + GOLD + '" stroke-width="0.7" fill="none"/><line x1="44" y1="' + y(7.5) + '" x2="56" y2="' + y(7.5) + '" stroke="' + IVORY + '" stroke-width="0.9"/>';
      s += '<path d="M38 ' + H + ' A12 12 0 0 1 62 ' + H + '" ' + L + '/>';
    } else if (kind === 'hand') {
      s += '<line x1="0" y1="' + y(50) + '" x2="100" y2="' + y(50) + '" ' + L + '/>';
      [0, 1].forEach(function (top) {
        var b = top ? 0 : H, sg = top ? 1 : -1;
        s += '<path d="M20 ' + b + ' A30 ' + (30 * H / 200 * 1.0).toFixed(1) + ' 0 0 ' + (top ? 0 : 1) + ' 80 ' + b + '" ' + L + '/>';
        s += '<path d="M5 ' + b + ' A45 ' + (45 * H / 200).toFixed(1) + ' 0 0 ' + (top ? 0 : 1) + ' 95 ' + b + '" ' + L + ' stroke-dasharray="2 2"/>';
        s += '<rect x="42.5" y="' + (top ? -2 : H) + '" width="15" height="2" fill="rgba(246,240,225,.7)"/>';
        void sg;
      });
    } else if (kind === 'volley') {
      s += '<line x1="-3" y1="' + y(50) + '" x2="103" y2="' + y(50) + '" stroke="' + IVORY + '" stroke-width="1.2"/>';
      [50 - 16.7, 50 + 16.7].forEach(function (p) { s += '<line x1="0" y1="' + y(p) + '" x2="100" y2="' + y(p) + '" ' + L + '/>'; });
      s += '<text x="98" y="' + (+y(50) - 1.5) + '" fill="' + MUTED + '" font-size="3" text-anchor="end" font-family="Mulish,sans-serif">filet</text>';
    } else if (kind === 'waterpolo') {
      s += '<line x1="0" y1="' + y(50) + '" x2="100" y2="' + y(50) + '" stroke="rgba(246,240,225,.5)" stroke-width="0.5"/>';
      [[2, '#e23b3b'], [5, '#f2d23d'], [6.7, '#e23b3b']].forEach(function (k) {
        var p = k[0] * 100 / 30;
        [p, 100 - p].forEach(function (q) { s += '<line x1="0" y1="' + y(q) + '" x2="100" y2="' + y(q) + '" stroke="' + k[1] + '" stroke-width="0.5" stroke-dasharray="1.5 1.5" opacity=".8"/>'; });
      });
      s += '<rect x="35" y="-2" width="30" height="2" fill="rgba(246,240,225,.7)"/><rect x="35" y="' + H + '" width="30" height="2" fill="rgba(246,240,225,.7)"/>';
    } else if (kind === 'tennis') {
      s += '<line x1="-3" y1="' + y(50) + '" x2="103" y2="' + y(50) + '" stroke="' + IVORY + '" stroke-width="1.2"/>';
      s += '<line x1="12.5" y1="0" x2="12.5" y2="' + H + '" ' + L + '/><line x1="87.5" y1="0" x2="87.5" y2="' + H + '" ' + L + '/>';
      [50 - 27, 50 + 27].forEach(function (p) { s += '<line x1="12.5" y1="' + y(p) + '" x2="87.5" y2="' + y(p) + '" ' + L + '/>'; });
      s += '<line x1="50" y1="' + y(23) + '" x2="50" y2="' + y(77) + '" ' + L + '/>';
    } else if (kind === 'roller') {
      s = '<rect x="0" y="0" width="100" height="' + H + '" rx="0" ' + L + '/>';
      s += '<line x1="0" y1="' + y(50) + '" x2="100" y2="' + y(50) + '" stroke="#e23b3b" stroke-width="0.7"/><circle cx="50" cy="' + y(50) + '" r="10" ' + L + '/>';
      [8, 92].forEach(function (p) { s += '<line x1="0" y1="' + y(p) + '" x2="100" y2="' + y(p) + '" stroke="#e23b3b" stroke-width="0.5"/>'; });
      s += '<rect x="44" y="' + y(4) + '" width="12" height="' + y(4) + '" stroke="' + IVORY + '" stroke-width="0.7" fill="none"/><rect x="44" y="' + y(92) + '" width="12" height="' + y(4) + '" stroke="' + IVORY + '" stroke-width="0.7" fill="none"/>';
    } else if (kind === 'athle') {
      for (var i = 1; i < 8; i++) s += '<line x1="' + (10 + i * 10) + '" y1="0" x2="' + (10 + i * 10) + '" y2="' + H + '" ' + L + '/>';
      s += '<line x1="10" y1="0" x2="10" y2="' + H + '" ' + L + '/><line x1="90" y1="0" x2="90" y2="' + H + '" ' + L + '/>';
      s += '<line x1="10" y1="' + y(94) + '" x2="90" y2="' + y(94) + '" stroke="' + IVORY + '" stroke-width="0.8"/><text x="50" y="' + (+y(94) + 4) + '" fill="' + MUTED + '" font-size="3" text-anchor="middle" font-family="Mulish,sans-serif">départ</text>';
      s += '<line x1="10" y1="' + y(6) + '" x2="90" y2="' + y(6) + '" stroke="' + GOLD + '" stroke-width="0.9"/><text x="50" y="' + (+y(6) - 1.5) + '" fill="' + GOLD + '" font-size="3" text-anchor="middle" font-family="Mulish,sans-serif">arrivée</text>';
    }
    return s;
  }

  function arrowDefs(id) {
    function m(n, c) { return '<marker id="' + id + n + '" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="' + c + '"/></marker>'; }
    return '<defs>' + m('c', CYAN) + m('p', GOLD) + m('d', RED) + '</defs>';
  }

  var uid = 0;
  // Schéma d'un poste (ou de tous les postes si P est un tableau).
  function svg(sport, P, opts) {
    opts = opts || {};
    var D = data()[sport], t = T[D.terrain] || T.foot, H = t.h, id = 'cbp' + (++uid), k = H / 100, s;
    s = '<svg class="cbp-svg" viewBox="-4 -4 108 ' + (H + 8) + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="' + esc(opts.aria || 'Schéma') + '">' + arrowDefs(id);
    s += '<rect x="-4" y="-4" width="108" height="' + (H + 8) + '" fill="' + t.bg + '"/>';
    if (D.terrain === 'foot' || D.terrain === 'rugby') for (var i = 0; i < 10; i++) if (i % 2) s += '<rect x="0" y="' + (i * H / 10) + '" width="100" height="' + (H / 10) + '" fill="rgba(255,255,255,.035)"/>';
    s += lines(D.terrain, H);
    var list = Array.isArray(P) ? P : [P], wide = 0;
    // Vue d'ensemble : un poste de couloir sur deux passe à droite pour ne pas tout empiler à gauche.
    if (Array.isArray(P)) list = list.map(function (p) { if (p.zone[0] >= 30) return p; if (wide++ % 2 === 0) return p; return Object.assign({}, p, { zone: [100 - p.zone[0], p.zone[1], p.zone[2], p.zone[3]] }); });
    var all = Array.isArray(P);
    list.forEach(function (p) {
      var z = p.zone, sel = !all || opts.hi === p.id;
      s += '<ellipse cx="' + z[0] + '" cy="' + (z[1] * k) + '" rx="' + z[2] + '" ry="' + (z[3] * k) + '" fill="' + (sel ? 'rgba(242,179,61,.28)' : 'rgba(246,240,225,.08)') + '" stroke="' + (sel ? GOLD : 'rgba(246,240,225,.35)') + '" stroke-width="' + (sel ? 0.7 : 0.35) + '"' + (all ? ' data-p="' + esc(p.id) + '" class="cbp-hit"' : '') + '/>';
      if (!all && !opts.mini) (p.fl || []).forEach(function (f) {
        var c = f[4] === 'p' ? GOLD : f[4] === 'd' ? RED : CYAN;
        s += '<line x1="' + f[0] + '" y1="' + (f[1] * k) + '" x2="' + f[2] + '" y2="' + (f[3] * k) + '" stroke="' + c + '" stroke-width="1.1"' + (f[4] === 'c' ? ' stroke-dasharray="2.4 1.6"' : '') + ' marker-end="url(#' + id + f[4] + ')"/>';
      });
    });
    // Pions : au centre de la zone ; en vue d'ensemble, écartés les uns des autres pour que chaque nom reste lisible.
    var pts = list.map(function (p) { var w = all ? Math.max(8, short(p).length * 1.95) : 6; return { p: p, x0: p.zone[0], y0: p.zone[1] * k, x: p.zone[0], y: p.zone[1] * k, w: w }; });
    if (all) for (var it = 0; it < 120; it++) {
      var moved = false;
      for (var a = 0; a < pts.length; a++) for (var c2 = a + 1; c2 < pts.length; c2++) {
        var A = pts[a], B = pts[c2], ox = (A.w + B.w) / 2 + 1.5 - Math.abs(A.x - B.x), oy = 12.5 - Math.abs(A.y - B.y);
        if (ox > 0 && oy > 0) {
          moved = true;
          if (ox * 0.8 < oy) { var sx = (A.x === B.x ? (a % 2 ? 1 : -1) : Math.sign(A.x - B.x)) * ox / 2 * 0.6; A.x += sx; B.x -= sx; }
          else { var sy = (A.y === B.y ? -1 : Math.sign(A.y - B.y)) * oy / 2 * 0.6; A.y += sy; B.y -= sy; }
        }
      }
      pts.forEach(function (q) { q.x = Math.min(100 - q.w / 2, Math.max(q.w / 2, q.x)); q.y = Math.min(H - 9, Math.max(4, q.y)); });
      if (!moved) break;
    }
    pts.forEach(function (q) {
      var p = q.p, sel = !all || opts.hi === p.id;
      if (all && Math.hypot(q.x - q.x0, q.y - q.y0) > 2.5) s += '<line x1="' + q.x0.toFixed(1) + '" y1="' + q.y0.toFixed(1) + '" x2="' + q.x.toFixed(1) + '" y2="' + q.y.toFixed(1) + '" stroke="rgba(246,240,225,.5)" stroke-width="0.35"/><circle cx="' + q.x0.toFixed(1) + '" cy="' + q.y0.toFixed(1) + '" r="0.8" fill="rgba(246,240,225,.6)"/>';
      s += '<circle cx="' + q.x.toFixed(1) + '" cy="' + q.y.toFixed(1) + '" r="' + (opts.mini ? 4.2 : all ? 3.2 : 3) + '" fill="' + (sel ? GOLD : NAVY) + '" stroke="' + IVORY + '" stroke-width="0.6"' + (all ? ' data-p="' + esc(p.id) + '" class="cbp-hit"' : '') + '/>';
      if (all) s += '<text x="' + q.x.toFixed(1) + '" y="' + (q.y + 7).toFixed(1) + '" text-anchor="middle" font-size="3.4" font-weight="700" fill="' + IVORY + '" font-family="Mulish,sans-serif" data-p="' + esc(p.id) + '" class="cbp-hit" style="paint-order:stroke" stroke="rgba(12,33,49,.9)" stroke-width="1">' + esc(short(p)) + '</text>';
    });
    if (!opts.mini) s += '<text x="98" y="' + (H - 2) + '" text-anchor="end" font-size="2.8" fill="rgba(246,240,225,.6)" font-family="Mulish,sans-serif">notre camp ↓</text>';
    return s + '</svg>';
  }
  function short(p) { var n = p.nom.replace(/\s*\(.*\)\s*/, ''); return n.length > 18 ? n.split(/[ :\/]/)[0] : n; }

  /* ---------- Interface ---------- */
  var CSS = '#cbp{position:fixed;inset:0;z-index:10080;background:' + NAVY + ';color:' + IVORY + ';font-family:Mulish,system-ui,sans-serif;display:flex;flex-direction:column;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}' +
    '#cbp *{box-sizing:border-box;border-radius:0}' +
    '#cbp .cbp-top{display:flex;align-items:center;gap:12px;padding:12px 16px;border-bottom:1px solid rgba(246,240,225,.12);background:' + PANEL + '}' +
    '#cbp .cbp-top h2{margin:0;font:800 18px/1.1 ' + SP + ';letter-spacing:.02em;text-transform:uppercase;flex:1}' +
    '#cbp .cbp-top h2 small{display:block;font:600 11px/1.3 Mulish,sans-serif;color:' + MUTED + ';text-transform:none;letter-spacing:0;margin-top:3px}' +
    '#cbp button{font:inherit;color:inherit;cursor:pointer}' +
    '#cbp .cbp-x,#cbp .cbp-back{background:transparent;border:1px solid rgba(246,240,225,.35);width:38px;height:38px;font-size:18px;line-height:1;flex:none}' +
    '#cbp .cbp-x:hover,#cbp .cbp-back:hover{border-color:' + GOLD + ';color:' + GOLD + '}' +
    '#cbp .cbp-chips{display:flex;gap:6px;overflow-x:auto;padding:10px 16px;border-bottom:1px solid rgba(246,240,225,.08);scrollbar-width:none;flex:none}' +
    '#cbp .cbp-chips::-webkit-scrollbar{display:none}' +
    '#cbp .cbp-chip{flex:none;background:transparent;border:1px solid rgba(246,240,225,.25);padding:7px 12px;font:700 12px/1 ' + SP + ';letter-spacing:.04em;text-transform:uppercase}' +
    '#cbp .cbp-chip[aria-pressed=true]{background:' + GOLD + ';border-color:' + GOLD + ';color:' + NAVY + '}' +
    '#cbp .cbp-body{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:16px}' +
    '#cbp .cbp-wrap{max-width:1100px;margin:0 auto}' +
    '#cbp .cbp-intro{display:grid;grid-template-columns:minmax(220px,340px) 1fr;gap:20px;align-items:start;margin-bottom:22px}' +
    '#cbp .cbp-intro p{margin:0 0 10px;font-size:15px;line-height:1.55}' +
    '#cbp .cbp-k{font:800 11px/1 ' + SP + ';letter-spacing:.12em;text-transform:uppercase;color:' + GOLD + ';margin:0 0 8px}' +
    '#cbp .cbp-map{border:1px solid rgba(246,240,225,.18);border-top:3px solid ' + GOLD + ';background:' + PANEL + ';padding:8px}' +
    '#cbp .cbp-svg{display:block;width:100%;height:auto;max-height:60vh}' +
    '#cbp .cbp-hit{cursor:pointer}' +
    '#cbp .cbp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px}' +
    '#cbp .cbp-card{display:flex;flex-direction:column;text-align:left;background:' + PANEL + ';border:1px solid rgba(246,240,225,.14);border-top:3px solid ' + GOLD + ';padding:0}' +
    '#cbp .cbp-card:hover,#cbp .cbp-card:focus-visible{border-color:' + GOLD + ';outline:none}' +
    '#cbp .cbp-card .cbp-svg{height:110px;max-height:none}' +
    '#cbp .cbp-card b{display:block;padding:9px 10px 2px;font:800 14px/1.15 ' + SP + '}' +
    '#cbp .cbp-card span{display:block;padding:0 10px 10px;font-size:12px;line-height:1.4;color:' + MUTED + '}' +
    '#cbp .cbp-fiche{display:grid;grid-template-columns:minmax(240px,380px) 1fr;gap:22px;align-items:start}' +
    '#cbp .cbp-fiche .cbp-map{position:sticky;top:0}' +
    '#cbp .cbp-role{font:700 19px/1.35 ' + SP + ';margin:0 0 16px;padding-left:12px;border-left:3px solid ' + GOLD + '}' +
    '#cbp .cbp-cols{display:grid;grid-template-columns:1fr 1fr;gap:12px}' +
    '#cbp .cbp-box{background:' + PANEL + ';border:1px solid rgba(246,240,225,.12);border-top:3px solid ' + GOLD + ';padding:12px 14px}' +
    '#cbp .cbp-box.cbp-red{border-top-color:' + RED + '}' +
    '#cbp .cbp-box.cbp-cyan{border-top-color:' + CYAN + '}' +
    '#cbp .cbp-box ul{margin:0;padding:0 0 0 18px}' +
    '#cbp .cbp-box li{font-size:14px;line-height:1.45;margin:0 0 6px}' +
    '#cbp .cbp-tags{display:flex;flex-wrap:wrap;gap:6px}' +
    '#cbp .cbp-tags i{font-style:normal;font:700 12px/1 Mulish,sans-serif;padding:6px 9px;border:1px solid rgba(242,179,61,.5);color:' + IVORY + '}' +
    '#cbp .cbp-tip{margin-top:12px;background:rgba(242,179,61,.12);border:1px solid rgba(242,179,61,.45);padding:12px 14px;font-size:14px;line-height:1.5}' +
    '#cbp .cbp-tip b{color:' + GOLD + ';font-family:' + SP + ';text-transform:uppercase;font-size:11px;letter-spacing:.1em;display:block;margin-bottom:4px}' +
    '#cbp .cbp-leg{display:flex;flex-wrap:wrap;gap:12px;font-size:12px;color:' + MUTED + ';margin-top:8px}' +
    '#cbp .cbp-leg em{font-style:normal;display:inline-flex;align-items:center;gap:6px}' +
    '#cbp .cbp-leg svg{width:26px;height:8px}' +
    '#cbp .cbp-also{margin-top:10px;font-size:12px;color:' + MUTED + '}' +
    '#cbp .cbp-nav{display:flex;gap:8px;margin-top:16px}' +
    '#cbp .cbp-nav button{flex:1;background:transparent;border:1px solid rgba(246,240,225,.25);padding:10px;font:700 12px/1.2 ' + SP + ';text-transform:uppercase;letter-spacing:.04em}' +
    '#cbp .cbp-nav button:hover{border-color:' + GOLD + ';color:' + GOLD + '}' +
    '@media (max-width:760px){#cbp .cbp-intro,#cbp .cbp-fiche{grid-template-columns:1fr}#cbp .cbp-fiche .cbp-map{position:static}#cbp .cbp-fiche .cbp-svg{max-height:44vh}#cbp .cbp-cols{grid-template-columns:1fr}#cbp .cbp-grid{grid-template-columns:repeat(2,1fr)}#cbp .cbp-card .cbp-svg{height:92px}#cbp .cbp-role{font-size:17px}#cbp .cbp-intro .cbp-svg{max-height:48vh}}';

  var cur = null;
  function legend() {
    function l(c, d, t) { return '<em><svg viewBox="0 0 26 8"><line x1="1" y1="4" x2="22" y2="4" stroke="' + c + '" stroke-width="2"' + (d ? ' stroke-dasharray="4 3"' : '') + '/><path d="M20 0 L26 4 L20 8z" fill="' + c + '"/></svg>' + t + '</em>'; }
    return '<div class="cbp-leg">' + l(CYAN, 1, 'Course / appel') + l(GOLD, 0, 'Passe') + l(RED, 0, 'Repli, défense') + '<em><svg viewBox="0 0 26 8"><ellipse cx="13" cy="4" rx="11" ry="3.4" fill="rgba(242,179,61,.3)" stroke="' + GOLD + '"/></svg>Zone d’action</em></div>';
  }

  function ul(a) { return '<ul>' + (a || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'; }

  function render() {
    var root = document.getElementById('cbp'); if (!root || !cur) return;
    var D = data()[cur.sport]; if (!D) return;
    var P = cur.poste ? D.postes.filter(function (p) { return p.id === cur.poste; })[0] : null;
    root.querySelector('.cbp-top h2').innerHTML = P ? esc(P.nom) + '<small>' + esc(D.label) + ' · Bibliothèque des postes</small>' : 'Bibliothèque des postes<small>' + esc(D.label) + ' · ' + D.postes.length + ' fiche' + (D.postes.length > 1 ? 's' : '') + ' · touchez un poste</small>';
    root.querySelector('.cbp-back').style.visibility = P ? 'visible' : 'hidden';
    [].forEach.call(root.querySelectorAll('.cbp-chip'), function (c) { c.setAttribute('aria-pressed', String(c.getAttribute('data-s') === cur.sport)); });
    var b = root.querySelector('.cbp-wrap'), h = '';
    if (!P) {
      h += '<div class="cbp-intro"><div class="cbp-map">' + svg(cur.sport, D.postes, { aria: 'Toutes les zones des postes' }) + '</div><div><p class="cbp-k">Comment lire</p><p>' + esc(D.intro) + '</p>' +
        '<p style="color:' + MUTED + ';font-size:13px">Chaque fiche montre où le joueur évolue (zone dorée), ses courses, ses passes et son repli, puis ce qu’il fait avec et sans le ballon. On regarde toujours le terrain depuis notre but, en bas.</p>' + legend() + '</div></div>';
      h += '<p class="cbp-k">Les postes</p><div class="cbp-grid">' + D.postes.map(function (p) {
        return '<button type="button" class="cbp-card" data-p="' + esc(p.id) + '">' + svg(cur.sport, p, { mini: true, aria: p.nom }) + '<b>' + esc(p.nom) + '</b><span>' + esc(p.role) + '</span></button>';
      }).join('') + '</div>';
    } else {
      var i = D.postes.indexOf(P), prev = D.postes[(i - 1 + D.postes.length) % D.postes.length], next = D.postes[(i + 1) % D.postes.length];
      h += '<div class="cbp-fiche"><div class="cbp-map">' + svg(cur.sport, P, { aria: 'Schéma du poste ' + P.nom }) + legend() + '</div><div>';
      h += '<p class="cbp-k">Son rôle</p><p class="cbp-role">' + esc(P.role) + '</p>';
      h += '<div class="cbp-cols"><div class="cbp-box"><p class="cbp-k">Avec le ballon</p>' + ul(P.avec) + '</div><div class="cbp-box cbp-cyan"><p class="cbp-k" style="color:' + CYAN + '">Sans le ballon</p>' + ul(P.sans) + '</div></div>';
      h += '<div class="cbp-cols" style="margin-top:12px"><div class="cbp-box"><p class="cbp-k">Qualités clés</p><div class="cbp-tags">' + (P.qualites || []).map(function (q) { return '<i>' + esc(q) + '</i>'; }).join('') + '</div></div><div class="cbp-box cbp-red"><p class="cbp-k" style="color:' + RED + '">Erreurs à éviter</p>' + ul(P.erreurs) + '</div></div>';
      if (P.conseil) h += '<div class="cbp-tip"><b>Conseil du coach</b>' + esc(P.conseil) + '</div>';
      if (P.ap && P.ap.length > 1) h += '<p class="cbp-also">Dans le Banc Tactique : ' + P.ap.map(esc).join(' · ') + '</p>';
      if (D.postes.length > 1) h += '<div class="cbp-nav"><button type="button" data-p="' + esc(prev.id) + '">← ' + esc(short(prev)) + '</button><button type="button" data-p="' + esc(next.id) + '">' + esc(short(next)) + ' →</button></div>';
      h += '</div></div>';
    }
    b.innerHTML = h;
    root.querySelector('.cbp-body').scrollTop = 0;
  }

  function onKey(e) { if (e.key === 'Escape') { if (cur && cur.poste && !cur.direct) { cur.poste = null; render(); } else close(); } }

  function open(o) {
    o = o || {};
    var D = data(); if (!D.football) return;
    var sport = D[o.sport] ? o.sport : 'football', p = o.poste ? find(sport, o.poste) : null;
    cur = { sport: sport, poste: p ? p.id : null, onClose: o.onClose, direct: !!p && !!o.direct };
    var root = document.getElementById('cbp');
    if (!root) {
      if (!document.getElementById('cbp-css')) { var st = document.createElement('style'); st.id = 'cbp-css'; st.textContent = CSS; document.head.appendChild(st); }
      root = document.createElement('div'); root.id = 'cbp'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Bibliothèque des postes');
      root.innerHTML = '<div class="cbp-top"><button type="button" class="cbp-back" aria-label="Tous les postes">←</button><h2></h2><button type="button" class="cbp-x" aria-label="Fermer">✕</button></div>' +
        '<div class="cbp-chips" role="tablist">' + ORDER.filter(function (k) { return D[k]; }).map(function (k) { return '<button type="button" class="cbp-chip" data-s="' + k + '">' + esc(D[k].label.replace(/ \(.*\)/, '').replace('Rugby à XV', 'Rugby')) + '</button>'; }).join('') + '</div>' +
        '<div class="cbp-body"><div class="cbp-wrap"></div></div>';
      root.addEventListener('click', function (e) {
        var t = e.target.closest ? e.target : e.target.parentNode;
        var x = t.closest('.cbp-x'); if (x) { close(); return; }
        if (t.closest('.cbp-back')) { cur.poste = null; cur.direct = false; render(); return; }
        var c = t.closest('.cbp-chip'); if (c) { cur.sport = c.getAttribute('data-s'); cur.poste = null; cur.direct = false; render(); return; }
        var p = t.closest('[data-p]'); if (p) { cur.poste = p.getAttribute('data-p'); render(); }
      });
      var fs = document.fullscreenElement || document.webkitFullscreenElement; // en plein écran, la fiche doit s'ouvrir dans l'élément affiché
      (fs && !/^(VIDEO|CANVAS|IMG|IFRAME)$/.test(fs.tagName) ? fs : document.body).appendChild(root);
      document.addEventListener('keydown', onKey);
    }
    render();
    var chip = root.querySelector('.cbp-chip[aria-pressed=true]'); if (chip && chip.scrollIntoView) try { chip.scrollIntoView({ block: 'nearest', inline: 'center' }); } catch (e) {}
  }

  function close() {
    var root = document.getElementById('cbp'); if (root) root.remove();
    document.removeEventListener('keydown', onKey);
    var cb = cur && cur.onClose; cur = null; if (cb) try { cb(); } catch (e) {}
  }

  window.CasaPostes = { open: open, close: close, find: find, svg: svg };
})();
