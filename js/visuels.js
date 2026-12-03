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
    note(o, W - 3, H / 2 + 6.5, 'But 7,32 × 2,44 m', 'vz-note vz-r');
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
  return { terrain: terrain, cle: cle, pct: pct, sports: function () { return Object.keys(SPORTS); } };
})();
