/*!
 * Casa Besports — visuels analytiques en couleurs BE+.
 *  - CasaVisuels.terrain(sport) : le plan du terrain « tableau noir » coté (dimensions officielles internationales),
 *    affiché sur la page de chaque discipline (Clubs et disciplines › un sport). Rendu en SVG par le gabarit (index.html).
 *  - CasaVisuels.pct(v) : pourcentage lisible dans un texte (« 64 % ») pour dessiner un anneau, sinon null.
 * Les cotes viennent des règles internationales (FIFA/IFAB, FIBA, IHF, FIVB, World Rugby). En compétition amateur,
 * les règlements locaux peuvent autoriser d'autres dimensions : la légende le rappelle.
 */
var CasaVisuels = (function () {
  'use strict';
  function f(n) { return Math.round(n * 100) / 100; }
  function L(x1, y1, x2, y2) { return 'M' + f(x1) + ' ' + f(y1) + 'L' + f(x2) + ' ' + f(y2); }
  function R(x, y, w, h) { return 'M' + f(x) + ' ' + f(y) + 'h' + f(w) + 'v' + f(h) + 'h' + f(-w) + 'Z'; }
  function C(cx, cy, r) { return 'M' + f(cx - r) + ' ' + f(cy) + 'a' + f(r) + ' ' + f(r) + ' 0 1 0 ' + f(2 * r) + ' 0a' + f(r) + ' ' + f(r) + ' 0 1 0 ' + f(-2 * r) + ' 0'; }
  // Arc de centre (cx, cy), rayon r, de l'angle a0 à a1 (degrés, sens des aiguilles d'une montre à l'écran)
  function A(cx, cy, r, a0, a1) {
    var p = function (a) { var t = a * Math.PI / 180; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; }, s = p(a0), e = p(a1);
    return 'M' + f(s[0]) + ' ' + f(s[1]) + 'A' + f(r) + ' ' + f(r) + ' 0 ' + (Math.abs(a1 - a0) > 180 ? 1 : 0) + ' 1 ' + f(e[0]) + ' ' + f(e[1]);
  }
  // Ligne de cote (flèche aux deux bouts) et son texte
  var K = 1; // écart du texte d'une cote, selon la taille du terrain
  function cote(out, x1, y1, x2, y2, t, pos) {
    out.cotes.push({ d: L(x1, y1, x2, y2) });
    var dx = x2 - x1, dy = y2 - y1, len = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / len, uy = dy / len, a = 0.6;
    out.cotes.push({ d: L(x1, y1, x1 + (ux - uy) * a, y1 + (uy + ux) * a) + L(x1, y1, x1 + (ux + uy) * a, y1 + (uy - ux) * a) + L(x2, y2, x2 - (ux - uy) * a, y2 - (uy + ux) * a) + L(x2, y2, x2 - (ux + uy) * a, y2 - (uy - ux) * a) });
    var vert = Math.abs(dy) > Math.abs(dx), mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    if (!t) return; var ox = mx + (vert ? (pos || -1) * K : 0); out.textes.push({ t: t, x: f(ox), y: f(my + (vert ? 0 : (pos || -1) * K)), rot: vert ? 'rotate(-90 ' + f(ox) + ' ' + f(my) + ')' : '', cls: 'vz-cote-t' });
  }
  function note(out, x, y, t, cls) { out.textes.push({ t: t, x: f(x), y: f(y), rot: '', cls: cls || 'vz-note' }); }

  function football() {
    K = 1.9;
    var W = 105, H = 68, o = { lignes: [], cotes: [], textes: [] }, m = 8;
    o.vb = (-m) + ' ' + (-m) + ' ' + (W + 2 * m) + ' ' + (H + 2 * m);
    var l = o.lignes;
    l.push({ d: R(0, 0, W, H) }, { d: L(W / 2, 0, W / 2, H) }, { d: C(W / 2, H / 2, 9.15) }, { d: C(W / 2, H / 2, 0.25) });
    [0, 1].forEach(function (side) {
      var x0 = side ? W : 0, s = side ? -1 : 1;
      l.push({ d: R(side ? W - 16.5 : 0, (H - 40.32) / 2, 16.5, 40.32) }, { d: R(side ? W - 5.5 : 0, (H - 18.32) / 2, 5.5, 18.32) });
      l.push({ d: C(x0 + s * 11, H / 2, 0.25) });
      var ang = Math.acos((16.5 - 11) / 9.15) * 180 / Math.PI;
      l.push({ d: side ? A(W - 11, H / 2, 9.15, 180 - ang, 180 + ang) : A(11, H / 2, 9.15, -ang, ang) });
      l.push({ d: R(side ? W : -2, H / 2 - 3.66, 2, 7.32), cls: 'vz-but' });
      l.push({ d: side ? A(W, 0, 1, 90, 180) : A(0, 0, 1, 0, 90) }, { d: side ? A(W, H, 1, 180, 270) : A(0, H, 1, 270, 360) });
    });
    cote(o, 0, H + 4, W, H + 4, '105 m (90 à 120 m)', 1);
    cote(o, -4, 0, -4, H, '68 m (45 à 90 m)', -1);
    cote(o, 0, 9, 16.5, 9, '16,5 m', -1);
    cote(o, 0, 21, 5.5, 21, '5,5 m', -1);
    cote(o, W - 16.5, H / 2 - 20.16, W - 16.5, H / 2 + 20.16, '40,32 m', -1);
    cote(o, W / 2, H / 2, W / 2 + 9.15, H / 2, '9,15 m', -1);
    cote(o, 0, H / 2 + 3, 11, H / 2 + 3, '11 m', 1);
    note(o, W - 3, H - 4, 'But 7,32 × 2,44 m', 'vz-note vz-r');
    return o;
  }
  function basket() {
    K = 0.55;
    var W = 28, H = 15, o = { lignes: [], cotes: [], textes: [] }, m = 2.6;
    o.vb = (-m) + ' ' + (-m) + ' ' + (W + 2 * m) + ' ' + (H + 2 * m);
    var l = o.lignes;
    l.push({ d: R(0, 0, W, H) }, { d: L(W / 2, 0, W / 2, H) }, { d: C(W / 2, H / 2, 1.8) });
    [0, 1].forEach(function (side) {
      var s = side ? -1 : 1, x0 = side ? W : 0, bx = x0 + s * 1.575;
      l.push({ d: R(side ? W - 5.8 : 0, (H - 4.9) / 2, 5.8, 4.9) });
      l.push({ d: C(x0 + s * 5.8, H / 2, 1.8) });
      l.push({ d: C(bx, H / 2, 0.225), cls: 'vz-but' }, { d: L(x0 + s * 1.2, H / 2 - 0.9, x0 + s * 1.2, H / 2 + 0.9), cls: 'vz-but' });
      // ligne à 3 points : droites à 0,9 m des lignes de côté, puis arc de 6,75 m autour du panier
      var yi = 0.9, dx = Math.sqrt(6.75 * 6.75 - (H / 2 - yi) * (H / 2 - yi)), ang = Math.asin((H / 2 - yi) / 6.75) * 180 / Math.PI;
      l.push({ d: L(x0, yi, bx + s * dx, yi) + L(x0, H - yi, bx + s * dx, H - yi) });
      l.push({ d: side ? A(bx, H / 2, 6.75, 180 - ang, 180 + ang) : A(bx, H / 2, 6.75, -ang, ang) });
      l.push({ d: side ? A(bx, H / 2, 1.25, 90, 270) : A(bx, H / 2, 1.25, -90, 90) });
    });
    cote(o, 0, H + 1.3, W, H + 1.3, '28 m', 1);
    cote(o, -1.3, 0, -1.3, H, '15 m', -1);
    cote(o, 0, (H - 4.9) / 2 - 0.6, 5.8, (H - 4.9) / 2 - 0.6, '5,8 m', -1);
    cote(o, 1.575, H / 2, 1.575 + 6.75 * Math.cos(Math.PI / 6), H / 2 + 6.75 * Math.sin(Math.PI / 6), '', 1);
    note(o, 6.2, H / 2 + 4.6, '3 points : 6,75 m');
    cote(o, W / 2, H / 2, W / 2 + 1.8, H / 2, '1,8 m', -1);
    cote(o, W - 5.8 - 0.5, (H - 4.9) / 2, W - 5.8 - 0.5, (H + 4.9) / 2, '4,9 m', -1);
    note(o, W - 2.4, H / 2 + 4.2, 'Panier à 3,05 m', 'vz-note vz-r');
    return o;
  }
  function hand() {
    K = 0.8;
    var W = 40, H = 20, o = { lignes: [], cotes: [], textes: [] }, m = 3.4;
    o.vb = (-m) + ' ' + (-m) + ' ' + (W + 2 * m) + ' ' + (H + 2 * m);
    var l = o.lignes;
    l.push({ d: R(0, 0, W, H) }, { d: L(W / 2, 0, W / 2, H) });
    [0, 1].forEach(function (side) {
      var s = side ? -1 : 1, x0 = side ? W : 0, p1 = H / 2 - 1.5, p2 = H / 2 + 1.5;
      // zone de but : quarts de cercle de 6 m autour des poteaux, reliés par une droite de 3 m
      l.push({ d: (side ? A(W, p1, 6, 180, 270) : A(0, p1, 6, 270, 360)) + L(x0 + s * 6, p1, x0 + s * 6, p2) + (side ? A(W, p2, 6, 90, 180) : A(0, p2, 6, 0, 90)) });
      var tr = 90 - Math.asin(p1 / 9) * 180 / Math.PI; // l'arc des 9 m s'arrête aux lignes de touche
      l.push({ d: (side ? A(W, p1, 9, 180, 270 - tr) : A(0, p1, 9, 270 + tr, 360)) + L(x0 + s * 9, p1, x0 + s * 9, p2) + (side ? A(W, p2, 9, 90 + tr, 180) : A(0, p2, 9, 0, 90 - tr)), cls: 'vz-tir' });
      l.push({ d: L(x0 + s * 7, H / 2 - 0.5, x0 + s * 7, H / 2 + 0.5) }, { d: L(x0 + s * 4, H / 2 - 0.075, x0 + s * 4, H / 2 + 0.075) });
      l.push({ d: R(side ? W : -1, p1, 1, 3), cls: 'vz-but' });
    });
    cote(o, 0, H + 1.8, W, H + 1.8, '40 m', 1);
    cote(o, -1.8, 0, -1.8, H, '20 m', -1);
    cote(o, W, H / 2 + 4, W - 6, H / 2 + 4, '6 m', 1);
    note(o, 9.6, 2.6, 'Ligne des 9 m');
    note(o, 7.7, H / 2 + 0.4, '7 m');
    note(o, W - 1.6, H / 2 - 2.4, 'But 3 × 2 m', 'vz-note vz-r');
    return o;
  }
  function volley() {
    K = 0.45;
    var W = 18, H = 9, o = { lignes: [], cotes: [], textes: [] }, m = 2.2;
    o.vb = (-m) + ' ' + (-m) + ' ' + (W + 2 * m) + ' ' + (H + 2 * m);
    var l = o.lignes;
    l.push({ d: R(0, 0, W, H) }, { d: L(W / 2, -0.6, W / 2, H + 0.6), cls: 'vz-but' }, { d: L(W / 2 - 3, 0, W / 2 - 3, H) }, { d: L(W / 2 + 3, 0, W / 2 + 3, H) });
    cote(o, 0, H + 1.1, W, H + 1.1, '18 m', 1);
    cote(o, -1.1, 0, -1.1, H, '9 m', -1);
    cote(o, W / 2, -0.9, W / 2 + 3, -0.9, '3 m', -1);
    note(o, W / 2 - 1.5, H / 2, 'Zone avant');
    note(o, W / 2 - 6.6, H / 2, 'Zone arrière');
    note(o, W / 2 + 0.4, H - 0.6, 'Filet : 2,43 m (H) · 2,24 m (F)');
    return o;
  }
  function rugby() {
    K = 2.2;
    var W = 100, IG = 10, H = 70, o = { lignes: [], cotes: [], textes: [] }, m = 7;
    o.vb = (-IG - m) + ' ' + (-m) + ' ' + (W + 2 * IG + 2 * m) + ' ' + (H + 2 * m);
    var l = o.lignes;
    l.push({ d: R(-IG, 0, W + 2 * IG, H) }, { d: L(0, 0, 0, H) + L(W, 0, W, H) }, { d: L(W / 2, 0, W / 2, H) }, { d: L(22, 0, 22, H) + L(W - 22, 0, W - 22, H) });
    l.push({ d: L(W / 2 - 10, 0, W / 2 - 10, H) + L(W / 2 + 10, 0, W / 2 + 10, H), cls: 'vz-tir' });
    l.push({ d: L(0, H / 2 - 2.8, 0, H / 2 + 2.8) + L(W, H / 2 - 2.8, W, H / 2 + 2.8), cls: 'vz-but' });
    cote(o, 0, H + 3.5, W, H + 3.5, '100 m au plus', 1);
    cote(o, -IG - 3.5, 0, -IG - 3.5, H, '70 m au plus', -1);
    cote(o, 0, -3, 22, -3, '22 m', -1);
    cote(o, W / 2, -3, W / 2 + 10, -3, '10 m', -1);
    note(o, -IG / 2, H / 2, 'En-but');
    note(o, W + IG / 2, H / 2, 'En-but');
    note(o, W - 1.5, H / 2 + 6, 'Poteaux : 5,6 m', 'vz-note vz-r');
    return o;
  }
  var SPORTS = {
    football: { nom: 'Football', f: football, src: 'Lois du jeu IFAB : 90 à 120 m × 45 à 90 m ; 105 × 68 m recommandé pour les matchs internationaux.' },
    basket: { nom: 'Basket-ball', f: basket, src: 'Règles officielles FIBA : 28 × 15 m, ligne à 3 points à 6,75 m.' },
    hand: { nom: 'Handball', f: hand, src: 'Règles IHF : 40 × 20 m, zone de but à 6 m, ligne de jet franc à 9 m.' },
    volley: { nom: 'Volley-ball', f: volley, src: 'Règles FIVB : 18 × 9 m, ligne d’attaque à 3 m du filet.' },
    rugby: { nom: 'Rugby à XV', f: rugby, src: 'Règles World Rugby : aire de jeu de 100 m × 70 m au plus, en-but de 6 à 22 m (10 m dessiné).' }
  };
  var CACHE = {};
  function cle(sport) {
    var s = String(sport || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    if (/foot|futsal/.test(s) && !/americ/.test(s)) return /futsal/.test(s) ? null : 'football';
    if (/basket/.test(s)) return 'basket';
    if (/hand/.test(s)) return 'hand';
    if (/volley/.test(s) && !/beach/.test(s)) return 'volley';
    if (/rugby/.test(s)) return 'rugby';
    return null;
  }
  function terrain(sport) {
    var k = cle(sport); if (!k) return null;
    if (!CACHE[k]) { var o = SPORTS[k].f(); o.nom = SPORTS[k].nom; o.source = SPORTS[k].src + ' Les règlements des ligues et districts peuvent prévoir d’autres dimensions.'; o.cle = k;
      var vb = o.vb.split(' ').map(Number); o.fs = f(vb[2] * 0.019); o.sw = f(vb[2] * 0.0032); o.csw = f(vb[2] * 0.0016);
      ['lignes', 'cotes', 'textes'].forEach(function (n) { o[n].forEach(function (x) { if (!x.cls) x.cls = ''; if (x.rot == null) x.rot = ''; }); });
      CACHE[k] = o; }
    return CACHE[k];
  }
  function pct(v) { var m = /^\s*(\d+(?:[.,]\d+)?)\s*%\s*$/.exec(String(v == null ? '' : v)); if (!m) return null; var n = parseFloat(m[1].replace(',', '.')); return n >= 0 && n <= 100 ? n : null; }
  // ---------- Anneau en segments (donut) : parts = [{ v, c, l }] → segments SVG (cercle r = 40, périmètre 251,3) ----------
  function donut(parts) {
    var tot = parts.reduce(function (a, p) { return a + (+p.v || 0); }, 0), P = 2 * Math.PI * 40, off = 0;
    return { vide: !tot, segs: parts.filter(function (p) { return +p.v > 0; }).map(function (p) {
      var len = (+p.v / tot) * P, s = { c: p.c, dash: f(Math.max(0, len - (parts.length > 1 ? 1.5 : 0))) + ' ' + f(P), off: f(-off) }; off += len; return s; }),
      leg: parts.map(function (p) { return { l: p.l, v: String(p.v), c: p.c, pc: tot ? Math.round(+p.v / tot * 100) + ' %' : '–' }; }) };
  }
  // ---------- Feuille de stats d'un match : seulement des données réelles ----------
  // 1. La saison des deux équipes dans la compétition, calculée à partir des résultats publiés (contenus/sport.js).
  // 2. Les statistiques du match si la rédaction les a saisies : match.stats = { 'Général': { 'Possession (%)': [55, 45], … }, 'Défense': {…}, 'Milieu': {…}, 'Attaque': {…} }
  //    (ou à plat : { 'Tirs': [12, 8] }). Sans saisie, rien n'est inventé : la section n'apparaît pas.
  function feuilleMatch(m, tous) {
    if (!m) return null;
    var nrm = function (x) { return String(x || '').toLowerCase().replace(/\s+/g, ' ').trim(); };
    function saison(eq) {
      var r = { j: 0, g: 0, n: 0, p: 0, bp: 0, bc: 0, forme: [] };
      (tous || []).filter(function (x) { return x.sport === m.sport && (x.compId || x.comp) === (m.compId || m.comp) && x.status === 'done' && x.hs !== '–' && x.hs != null && (nrm(x.home) === nrm(eq) || nrm(x.away) === nrm(eq)); })
        .sort(function (a, b) { return a.date < b.date ? -1 : 1; }).forEach(function (x) {
          var dom = nrm(x.home) === nrm(eq), pour = +(dom ? x.hs : x.as), contre = +(dom ? x.as : x.hs); if (isNaN(pour) || isNaN(contre)) return;
          r.j++; r.bp += pour; r.bc += contre; var res = pour > contre ? 'V' : pour < contre ? 'D' : 'N'; if (res === 'V') r.g++; else if (res === 'D') r.p++; else r.n++;
          r.forme.push({ r: res, cls: res === 'V' ? 'v' : res === 'D' ? 'd' : 'n', t: (dom ? x.away : x.home) + ' ' + pour + '-' + contre });
        });
      r.forme = r.forme.slice(-5);
      r.donut = donut([{ v: r.g, c: '#F2B33D', l: 'Victoires' }, { v: r.n, c: '#A9B7C3', l: 'Nuls' }, { v: r.p, c: '#E03040', l: 'Défaites' }]);
      r.moyP = r.j ? (Math.round(r.bp / r.j * 10) / 10).toString().replace('.', ',') : '–'; r.moyC = r.j ? (Math.round(r.bc / r.j * 10) / 10).toString().replace('.', ',') : '–';
      r.bil = r.j + ' match' + (r.j > 1 ? 's' : '') + ' · ' + r.g + ' V, ' + r.n + ' N, ' + r.p + ' D';
      return r;
    }
    var h = saison(m.home), a = saison(m.away);
    var duel = function (k, x, y) { x = +x || 0; y = +y || 0; var t = x + y || 1; return { k: k, x: String(x), y: String(y), wx: f(x / t * 100) + '%', wy: f(y / t * 100) + '%' }; };
    var comp = [duel('Matchs joués', h.j, a.j), duel('Victoires', h.g, a.g), duel('Buts marqués', h.bp, a.bp), duel('Buts encaissés', h.bc, a.bc)];
    var sections = [], poss = null, st = m.stats;
    if (st && typeof st === 'object') {
      var plat = Object.keys(st).every(function (k) { return Array.isArray(st[k]); });
      var groupes = plat ? { 'Le match': st } : st;
      Object.keys(groupes).forEach(function (g) {
        var lignes = []; var o = groupes[g] || {};
        Object.keys(o).forEach(function (k) { var p = o[k]; if (!Array.isArray(p) || p.length < 2) return;
          if (/possession/i.test(k)) poss = donut([{ v: +p[0] || 0, c: '#F2B33D', l: m.home }, { v: +p[1] || 0, c: '#5B8DB8', l: m.away }]);
          lignes.push(duel(k, p[0], p[1])); });
        if (lignes.length) sections.push({ titre: g, lignes: lignes });
      });
    }
    var hasSaison = h.j + a.j > 0;
    return { home: m.home, away: m.away, h: h, a: a, comp: comp, hasSaison: hasSaison, sections: sections, hasStats: sections.length > 0, poss: poss, hasPoss: !!(poss && !poss.vide), has: hasSaison || sections.length > 0 };
  }
  // ---------- Tableau de bord d'un joueur : radar des pourcentages, anneau des actions décisives, poste sur le terrain ----------
  function num(v) { var m = /^\s*(\d+(?:[.,]\d+)?)\s*$/.exec(String(v == null ? '' : v)); return m ? parseFloat(m[1].replace(',', '.')) : null; }
  function radar(stats) {
    var ax = stats.map(function (x) { return { k: x.k, p: pct(x.v) }; }).filter(function (x) { return x.p != null; });
    if (ax.length < 3) return null;
    var n = ax.length, R = 36, cx = 50, cy = 50, pt = function (i, r) { var a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
    var grille = [0.25, 0.5, 0.75, 1].map(function (q) { return { d: ax.map(function (_, i) { var p = pt(i, R * q); return (i ? 'L' : 'M') + f(p[0]) + ' ' + f(p[1]); }).join('') + 'Z' }; });
    var rayons = ax.map(function (_, i) { var p = pt(i, R); return { d: 'M50 50L' + f(p[0]) + ' ' + f(p[1]) }; });
    var poly = ax.map(function (x, i) { var p = pt(i, R * x.p / 100); return f(p[0]) + ',' + f(p[1]); }).join(' ');
    var pts = ax.map(function (x, i) { var p = pt(i, R * x.p / 100); return { x: f(p[0]), y: f(p[1]) }; });
    var etiq = ax.map(function (x, i) { var p = pt(i, R + 8); return { x: f(p[0]), y: f(p[1]), t: x.k.length > 16 ? x.k.slice(0, 15) + '…' : x.k, v: Math.round(x.p) + ' %', anc: Math.abs(p[0] - 50) < 4 ? 'middle' : (p[0] > 50 ? 'start' : 'end') }; });
    return { grille: grille, rayons: rayons, poly: poly, pts: pts, etiq: etiq };
  }
  var DECISIF = /but|passe|essai|point|panier|arr[eê]t|contre|interception|r[eé]cup|tir|ace|block/i;
  var COULS = ['#F2B33D', '#5B8DB8', '#2F6B4F', '#E03040', '#A9B7C3', '#C98A1B'];
  function poste(sport, role) {
    var t = terrain(sport); if (!t) return null;
    var r = String(role || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); if (!r || /entraine|arbitre|coach|staff|president|dirige/.test(r)) return null;
    var vb = t.vb.split(' ').map(Number), W = vb[2] + 2 * vb[0], H = vb[3] + 2 * vb[1], z;
    if (/gardien|portier|goal/.test(r)) z = [0, H * .25, W * .16, H * .5, 'Dans ses buts'];
    else if (/defen|arriere|lateral|central|libero|pilier|talon|2e ligne|deuxieme ligne/.test(r)) z = [0, 0, W / 3, H, 'Le tiers défensif'];
    else if (/milieu|demi|meneur|passeur|troisieme ligne|3e ligne|centre/.test(r)) z = [W / 3, 0, W / 3, H, 'Le cœur du jeu'];
    else if (/attaqu|avant|buteur|pointe|ailier|pivot|ailiere|ailier|receptionneur|attaquant/.test(r)) z = [W * 2 / 3, 0, W / 3, H, 'Le tiers offensif'];
    else return null;
    return { t: t, x: f(z[0]), y: f(z[1]), w: f(z[2]), h: f(z[3]), lbl: z[4], role: role };
  }
  function tableauJoueur(stats, sport, role) {
    stats = stats || [];
    var rd = radar(stats);
    var dec = stats.filter(function (x) { return DECISIF.test(x.k) && num(x.v) != null && pct(x.v) == null; });
    var dn = dec.length >= 2 ? donut(dec.slice(0, 6).map(function (x, i) { return { v: num(x.v), c: COULS[i], l: x.k }; })) : null;
    var po = poste(sport, role);
    return { radar: rd, hasRadar: !!rd, donut: dn, hasDonut: !!(dn && !dn.vide), poste: po, hasPoste: !!po, has: !!(rd || (dn && !dn.vide) || po) };
  }
  return { terrain: terrain, cle: cle, pct: pct, donut: donut, feuilleMatch: feuilleMatch, tableauJoueur: tableauJoueur, sports: function () { return Object.keys(SPORTS); } };
})();
