/*
 * Casa Besports : supports interactifs dans les articles (Actualités, aperçu de l'admin, espace rédaction).
 *
 * Un article reste un texte simple : chaque support est une ligne « ![légende](adresse) ». L'image sert partout
 * (Gazette, partage, anciens navigateurs) et, sur la page de l'article, ce fichier la remplace par sa version interactive :
 *  - graphique : adresse de l'image suivie de « #graphique=… » (données du graphique) → survol/toucher = valeur,
 *    légende cliquable pour masquer une série, options « Barres / Courbe / Chiffres » ;
 *  - tableau : « #tableau=… » → tableau triable (clic sur un titre de colonne), recherche quand il est long ;
 *  - vidéo : vignette suivie de « #video=youtube:ID » (ou vimeo, dailymotion) → lecteur intégré, chargé seulement au clic.
 * Les données sont écrites par l'import d'articles (js/import-articles.js) ou le bouton « Graphique » de l'éditeur.
 *
 * CasaInteractifs.coder(objet) → texte court pour l'adresse ; CasaInteractifs.lire(adresse) → { type, donnees } | null
 */
(function (root) {
  'use strict';
  if (typeof document === 'undefined') return;
  var COUL = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'];
  var NS = 'http://www.w3.org/2000/svg';

  function coder(o) {
    var b = new TextEncoder().encode(JSON.stringify(o)), s = '';
    for (var i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decoder(t) {
    try { var s = atob(String(t).replace(/-/g, '+').replace(/_/g, '/')), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return JSON.parse(new TextDecoder().decode(u)); } catch (e) { return null; }
  }
  function video(u) {
    var m;
    if ((m = String(u).match(/^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{6,})/i))) return { site: 'YouTube', id: m[1], embed: 'https://www.youtube-nocookie.com/embed/' + m[1] + '?autoplay=1&rel=0', vignette: 'https://i.ytimg.com/vi/' + m[1] + '/hqdefault.jpg' };
    if ((m = String(u).match(/^https?:\/\/(?:www\.|player\.)?vimeo\.com\/(?:video\/)?(\d{5,})/i))) return { site: 'Vimeo', id: m[1], embed: 'https://player.vimeo.com/video/' + m[1] + '?autoplay=1&dnt=1' };
    if ((m = String(u).match(/^https?:\/\/(?:www\.)?(?:dailymotion\.com\/(?:embed\/)?video\/|dai\.ly\/)([a-z0-9]+)/i))) return { site: 'Dailymotion', id: m[1], embed: 'https://www.dailymotion.com/embed/video/' + m[1] + '?autoplay=1' };
    return null;
  }
  // ligne d'article pour une vidéo : vignette (visible partout) + repère #video=site:id (lecteur sur la page)
  function imageVideo(u) {
    var v = video(u); if (!v) return '';
    var site = v.site.toLowerCase();
    var vign = site === 'youtube' ? v.vignette : site === 'dailymotion' ? 'https://www.dailymotion.com/thumbnail/video/' + v.id : 'assets/app/icon-512.png';
    return vign + '#video=' + site + ':' + v.id;
  }
  function lire(src) {
    src = String(src || '');
    var m = src.match(/#(graphique|tableau)=([\w-]+)/);
    if (m) { var d = decoder(m[2]); return d ? { type: m[1], donnees: d } : null; }
    var mv = src.match(/#video=(youtube|vimeo|dailymotion):([\w-]+)/i);
    if (mv) { var s = mv[1].toLowerCase(), u = s === 'youtube' ? 'https://youtu.be/' + mv[2] : s === 'vimeo' ? 'https://vimeo.com/' + mv[2] : 'https://dai.ly/' + mv[2]; var v = video(u); return v ? { type: 'video', donnees: v } : null; }
    return null;
  }
  function el(tag, attrs, kids) {
    var e = document.createElement(tag); attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) { if (attrs[k] == null) return; if (k === 'text') e.textContent = attrs[k]; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]); else e.setAttribute(k, attrs[k]); });
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function sv(tag, a, p) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  function fr(n) { return n == null ? '–' : Number(n).toLocaleString('fr-FR', { maximumFractionDigits: 2 }); }
  function joli(m) { if (m <= 0) return 1; var p = Math.pow(10, Math.floor(Math.log10(m))), r = m / p; return (r <= 1 ? 1 : r <= 2 ? 2 : r <= 2.5 ? 2.5 : r <= 5 ? 5 : 10) * p; }

  var CSS = '.cbi{margin:1.6rem 0;background:#fff;color:#10283a;border:1px solid #e3e7ea;border-radius:0;padding:1rem 1rem .8rem;font-family:"League Spartan","Helvetica Neue",Arial,sans-serif;position:relative}' +
    '.cbi-t{font-weight:700;font-size:1.12rem;line-height:1.25;margin:0 0 .5rem}' +
    '.cbi-bar{display:flex;flex-wrap:wrap;gap:.4rem;align-items:center;justify-content:space-between;margin-bottom:.4rem}' +
    '.cbi-leg{display:flex;flex-wrap:wrap;gap:.35rem}.cbi-leg button{display:inline-flex;align-items:center;gap:.4rem;border:1px solid #d5dade;background:#fff;color:#10283a;border-radius:0;padding:.25rem .65rem;font:inherit;font-size:.85rem;cursor:pointer;min-height:32px}' +
    '.cbi-leg button[aria-pressed="false"]{opacity:.45;text-decoration:line-through}.cbi-leg i{width:12px;height:12px;border-radius:0;display:inline-block}' +
    '.cbi-opt{display:inline-flex;border:1px solid #d5dade;border-radius:0;overflow:hidden}.cbi-opt button{border:0;background:#fff;color:#10283a;font:inherit;font-size:.85rem;padding:.3rem .75rem;cursor:pointer;min-height:32px}.cbi-opt button[aria-pressed="true"]{background:#10283a;color:#fff}' +
    '.cbi svg{display:block;width:100%;height:auto;overflow:visible}.cbi svg text{font-family:inherit}' +
    '.cbi-tip{position:absolute;pointer-events:none;background:#10283a;color:#fff;border-radius:0;padding:.35rem .6rem;font-size:.85rem;line-height:1.3;white-space:nowrap;transform:translate(-50%,-115%);display:none;z-index:2}.cbi-tip b{font-weight:700}' +
    '.cbi-cap{font-size:13.5px;color:#5b6670;margin-top:.45rem}' +
    '.cbi table{width:100%;border-collapse:collapse;font-size:.95rem}.cbi th{background:#10283a;color:#fff;text-align:left;padding:.5rem .6rem;cursor:pointer;user-select:none;white-space:nowrap}.cbi th.n,.cbi td.n{text-align:right}' +
    '.cbi th[aria-sort="ascending"]::after{content:" ▲";font-size:.7em}.cbi th[aria-sort="descending"]::after{content:" ▼";font-size:.7em}.cbi td{padding:.45rem .6rem;border-bottom:1px solid #eef1f3}.cbi tr:nth-child(even) td{background:#f3f6f7}' +
    '.cbi-scroll{overflow-x:auto;-webkit-overflow-scrolling:touch}.cbi-q{font:inherit;border:1px solid #d5dade;border-radius:0;padding:.35rem .6rem;min-height:34px;width:min(260px,100%)}' +
    '.cbi-v{padding:0;overflow:hidden;background:#000;border:0}.cbi-v button{all:unset;cursor:pointer;display:block;position:relative;width:100%;aspect-ratio:16/9;background:#10283a center/cover no-repeat}' +
    '.cbi-v button span{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:rgba(16,40,58,.88);color:#fff;border-radius:0;padding:.7rem 1.2rem;font-weight:700;font-size:1rem;white-space:nowrap}' +
    '.cbi-v iframe{display:block;width:100%;aspect-ratio:16/9;border:0}.cbi-v .cbi-cap{background:#fff;margin:0;padding:.45rem .8rem}' +
    '.cbi-cache{display:none!important}';
  function styles() { if (document.getElementById('cbi-css')) return; var s = document.createElement('style'); s.id = 'cbi-css'; s.textContent = CSS; document.head.appendChild(s); }

  /* ---------- graphique interactif ---------- */
  function graphique(spec, legende) {
    var box = el('div', { class: 'cbi', role: 'figure', 'aria-label': spec.titre || legende || 'Graphique' });
    var tip = el('div', { class: 'cbi-tip', role: 'status' });
    var etat = { type: spec.type === 'barresH' ? 'barresH' : spec.type, vue: 'graph', caches: {} };
    var zone = el('div');
    if (spec.titre) box.appendChild(el('p', { class: 'cbi-t', text: spec.titre }));
    var bar = el('div', { class: 'cbi-bar' }), leg = el('div', { class: 'cbi-leg' }), opt = el('div', { class: 'cbi-opt', role: 'group', 'aria-label': 'Affichage' });
    var S = (spec.series || []).slice(0, 8);
    if (S.length > 1 && spec.type !== 'anneau') S.forEach(function (s, i) {
      var b = el('button', { type: 'button', 'aria-pressed': 'true', title: 'Afficher ou masquer « ' + s.nom + ' »', onclick: function () { etat.caches[i] = !etat.caches[i]; b.setAttribute('aria-pressed', String(!etat.caches[i])); dessiner(); } }, [el('i', { style: 'background:' + COUL[i] }), s.nom]);
      leg.appendChild(b);
    });
    var choix = spec.type === 'anneau' ? [['anneau', 'Anneau'], ['barresH', 'Barres']] : [[spec.type === 'barresH' ? 'barresH' : 'barres', 'Barres'], ['courbe', 'Courbe']];
    choix.concat([['chiffres', 'Chiffres']]).forEach(function (c) {
      var b = el('button', { type: 'button', 'aria-pressed': String(c[0] === etat.type), onclick: function () { if (c[0] === 'chiffres') etat.vue = 'chiffres'; else { etat.vue = 'graph'; etat.type = c[0]; } Array.prototype.forEach.call(opt.children, function (x) { x.setAttribute('aria-pressed', 'false'); }); b.setAttribute('aria-pressed', 'true'); dessiner(); } }, [c[1]]);
      opt.appendChild(b);
    });
    bar.appendChild(leg); bar.appendChild(opt); box.appendChild(bar); box.appendChild(zone); box.appendChild(tip);
    if (legende && legende !== spec.titre && !/^graphique\b/i.test(legende) && legende.indexOf(spec.titre + '.') !== 0 && legende.length < 160) box.appendChild(el('div', { class: 'cbi-cap', text: legende }));
    var montre = function (ev, html) {
      var r = box.getBoundingClientRect(), p = ev.touches ? ev.touches[0] : ev;
      tip.innerHTML = html; tip.style.display = 'block';
      var x = Math.min(r.width - 10 - tip.offsetWidth / 2, Math.max(10 + tip.offsetWidth / 2, p.clientX - r.left));
      tip.style.left = x + 'px'; tip.style.top = (p.clientY - r.top) + 'px';
    };
    var cache = function () { tip.style.display = 'none'; };
    var survol = function (n, html) { n.addEventListener('mousemove', function (e) { montre(e, html); }); n.addEventListener('mouseleave', cache); n.addEventListener('touchstart', function (e) { montre(e, html); }, { passive: true }); n.addEventListener('focus', function () { var b = n.getBoundingClientRect(); montre({ clientX: b.left + b.width / 2, clientY: b.top }, html); }); n.addEventListener('blur', cache); n.setAttribute('tabindex', '0'); };
    var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    function chiffres() {
      var t = el('table'), th = el('tr');
      th.appendChild(el('th', { text: '' })); S.forEach(function (s) { th.appendChild(el('th', { class: 'n', text: s.nom })); });
      t.appendChild(el('thead', {}, [th])); var tb = el('tbody');
      spec.categories.forEach(function (c, i) { var tr = el('tr'); tr.appendChild(el('td', { text: c })); S.forEach(function (s) { tr.appendChild(el('td', { class: 'n', text: fr(s.valeurs[i]) })); }); tb.appendChild(tr); });
      t.appendChild(tb); return el('div', { class: 'cbi-scroll' }, [t]);
    }
    function dessiner() {
      zone.textContent = ''; cache();
      leg.style.display = etat.vue === 'graph' && etat.type !== 'anneau' ? '' : 'none';
      if (etat.vue === 'chiffres') { zone.appendChild(chiffres()); return; }
      var W = Math.max(300, Math.round(zone.clientWidth || box.clientWidth || 640)), petit = W < 520;
      var vis = S.map(function (s, i) { return { s: s, i: i }; }).filter(function (x) { return !etat.caches[x.i]; });
      var cats = spec.categories || [], n = cats.length, F = petit ? 12 : 13;
      if (etat.type === 'anneau') {
        var s0 = S[0], tot = 0, parts = cats.map(function (c, i) { var v = Math.max(0, s0.valeurs[i] || 0); tot += v; return { c: c, v: v, i: i }; }).filter(function (p) { return p.v > 0; });
        var H = petit ? 300 + parts.length * 26 : 320, R = petit ? 110 : 130, cx = petit ? W / 2 : R + 30, cy = petit ? R + 10 : H / 2;
        var svg = sv('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': spec.titre || 'Graphique en anneau' }), a = -Math.PI / 2;
        parts.forEach(function (p) {
          var b = a + p.v / (tot || 1) * Math.PI * 2, gros = b - a > Math.PI ? 1 : 0, r2 = R * 0.58;
          var d = 'M' + (cx + R * Math.cos(a)) + ' ' + (cy + R * Math.sin(a)) + 'A' + R + ' ' + R + ' 0 ' + gros + ' 1 ' + (cx + R * Math.cos(b)) + ' ' + (cy + R * Math.sin(b)) + 'L' + (cx + r2 * Math.cos(b)) + ' ' + (cy + r2 * Math.sin(b)) + 'A' + r2 + ' ' + r2 + ' 0 ' + gros + ' 0 ' + (cx + r2 * Math.cos(a)) + ' ' + (cy + r2 * Math.sin(a)) + 'Z';
          var path = sv('path', { d: d, fill: COUL[p.i % 8], stroke: '#fff', 'stroke-width': 2 }, svg);
          survol(path, '<b>' + esc(p.c) + '</b> · ' + fr(p.v) + ' (' + Math.round(p.v / (tot || 1) * 100) + ' %)'); a = b;
        });
        sv('text', { x: cx, y: cy + 6, 'text-anchor': 'middle', 'font-size': 22, 'font-weight': 700, fill: '#10283a' }, svg).textContent = fr(tot);
        var lx = petit ? 20 : cx + R + 40, ly = petit ? cy + R + 34 : cy - parts.length * 13 + 8;
        parts.forEach(function (p, k) {
          sv('rect', { x: lx, y: ly + k * 26 - 11, width: 12, height: 12, rx: 3, fill: COUL[p.i % 8] }, svg);
          sv('text', { x: lx + 20, y: ly + k * 26, 'font-size': F + 1, fill: '#10283a' }, svg).textContent = p.c;
          sv('text', { x: W - 16, y: ly + k * 26, 'font-size': F + 1, 'font-weight': 700, 'text-anchor': 'end', fill: '#10283a' }, svg).textContent = Math.round(p.v / (tot || 1) * 100) + ' %';
        });
        zone.appendChild(svg); return;
      }
      var valeurs = []; vis.forEach(function (x) { x.s.valeurs.forEach(function (v) { if (v != null) valeurs.push(v); }); });
      if (!valeurs.length) { zone.appendChild(el('p', { class: 'cbi-cap', text: 'Toutes les séries sont masquées : touchez une pastille pour en afficher une.' })); return; }
      var vmax = Math.max.apply(null, valeurs.concat([0])), vmin = Math.min.apply(null, valeurs.concat([0]));
      var pas = joli((vmax - vmin) / 4 || 1); if (valeurs.every(function (v) { return v === Math.round(v); })) pas = Math.max(1, pas);
      var maxi = Math.ceil(vmax / pas) * pas || pas, mini = Math.floor(vmin / pas) * pas, nG = Math.round((maxi - mini) / pas);
      if (etat.type === 'barresH') {
        var lg = Math.min(petit ? 110 : 190, Math.max.apply(null, cats.map(function (c) { return String(c).length; })) * (F * 0.56) + 12), bande = petit ? 30 : 34;
        var H2 = 24 + n * bande + 26, X0 = lg, X1 = W - 46, svg2 = sv('svg', { viewBox: '0 0 ' + W + ' ' + H2, role: 'img', 'aria-label': spec.titre || 'Graphique en barres' });
        var ex = function (v) { return X0 + (v - mini) / (maxi - mini) * (X1 - X0); };
        for (var g = 0; g <= nG; g++) { var gx = ex(mini + pas * g); sv('line', { x1: gx, x2: gx, y1: 10, y2: H2 - 26, stroke: '#e6e9ec' }, svg2); sv('text', { x: gx, y: H2 - 8, 'text-anchor': 'middle', 'font-size': F, fill: '#5b6670' }, svg2).textContent = fr(mini + pas * g); }
        var eb = Math.min(22, (bande * 0.74) / vis.length);
        cats.forEach(function (c, i) {
          var yc = 12 + bande * i + bande / 2, lab = String(c); if (lab.length * F * 0.56 > lg - 12) lab = lab.slice(0, Math.max(3, Math.floor((lg - 12) / (F * 0.56)) - 1)) + '…';
          sv('text', { x: X0 - 8, y: yc + 4, 'text-anchor': 'end', 'font-size': F, fill: '#10283a' }, svg2).textContent = lab;
          vis.forEach(function (x, k) {
            var v = x.s.valeurs[i]; if (v == null) return;
            var y = yc - (eb * vis.length) / 2 + k * eb, xa = ex(Math.min(0, v)), xb = ex(Math.max(0, v));
            var r = sv('rect', { x: xa, y: y + 1, width: Math.max(2, xb - xa), height: eb - 2, rx: 3, fill: COUL[x.i] }, svg2);
            survol(r, '<b>' + esc(c) + '</b>' + (S.length > 1 ? ' · ' + esc(x.s.nom) : '') + ' : ' + fr(v));
            if (n * vis.length <= 20) sv('text', { x: xb + 5, y: y + eb / 2 + 4, 'font-size': F - 1, 'font-weight': 700, fill: '#10283a' }, svg2).textContent = fr(v);
          });
        });
        zone.appendChild(svg2); return;
      }
      var H3 = petit ? 240 : 320, Xa = 44, Xb = W - (etat.type === 'courbe' && vis.length <= 4 ? 46 : 10), Ya = 14, Yb = H3 - 30;
      var svg3 = sv('svg', { viewBox: '0 0 ' + W + ' ' + H3, role: 'img', 'aria-label': spec.titre || 'Graphique' });
      var ey = function (v) { return Yb - (v - mini) / (maxi - mini) * (Yb - Ya); };
      for (var gg = 0; gg <= nG; gg++) { var yy = ey(mini + pas * gg); sv('line', { x1: Xa, x2: Xb, y1: yy, y2: yy, stroke: '#e6e9ec' }, svg3); sv('text', { x: Xa - 6, y: yy + 4, 'text-anchor': 'end', 'font-size': F, fill: '#5b6670' }, svg3).textContent = fr(mini + pas * gg); }
      var pc = (Xb - Xa) / Math.max(1, n), chaque = Math.max(1, Math.ceil(n / Math.floor((Xb - Xa) / (petit ? 52 : 70))));
      cats.forEach(function (c, i) { if (i % chaque) return; var lab = String(c); var max = Math.floor(pc * chaque / (F * 0.55)); if (lab.length > max) lab = lab.slice(0, Math.max(2, max - 1)) + '…'; sv('text', { x: Xa + pc * i + pc / 2, y: Yb + 18, 'text-anchor': 'middle', 'font-size': F, fill: '#10283a' }, svg3).textContent = lab; });
      if (etat.type === 'courbe') {
        vis.forEach(function (x) {
          var d = '', deb = false;
          x.s.valeurs.forEach(function (v, i) { if (v == null) { deb = false; return; } d += (deb ? 'L' : 'M') + (Xa + pc * i + pc / 2) + ' ' + ey(v); deb = true; });
          sv('path', { d: d, fill: 'none', stroke: COUL[x.i], 'stroke-width': 2.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg3);
          var dern = -1; x.s.valeurs.forEach(function (v, i) { if (v != null) dern = i; });
          if (dern >= 0 && vis.length <= 4) sv('text', { x: Xa + pc * dern + pc / 2 + 8, y: ey(x.s.valeurs[dern]) + 4, 'font-size': F, 'font-weight': 700, fill: '#10283a' }, svg3).textContent = fr(x.s.valeurs[dern]);
        });
        // une colonne de survol par catégorie : toutes les séries à la fois (repère vertical)
        var reg = sv('line', { x1: 0, x2: 0, y1: Ya, y2: Yb, stroke: '#10283a', 'stroke-width': 1, 'stroke-dasharray': '3 3', opacity: 0 }, svg3);
        var pts = sv('g', {}, svg3);
        cats.forEach(function (c, i) {
          var cx = Xa + pc * i + pc / 2;
          vis.forEach(function (x) { var v = x.s.valeurs[i]; if (v != null && n <= 40) sv('circle', { cx: cx, cy: ey(v), r: 4, fill: COUL[x.i], stroke: '#fff', 'stroke-width': 2 }, pts); });
          var zoneS = sv('rect', { x: Xa + pc * i, y: Ya, width: pc, height: Yb - Ya, fill: 'transparent' }, svg3);
          survol(zoneS, '<b>' + esc(c) + '</b><br>' + vis.map(function (x) { return (S.length > 1 ? esc(x.s.nom) + ' : ' : '') + fr(x.s.valeurs[i]); }).join('<br>'));
          zoneS.addEventListener('mouseenter', function () { reg.setAttribute('x1', cx); reg.setAttribute('x2', cx); reg.setAttribute('opacity', 1); });
          zoneS.addEventListener('mouseleave', function () { reg.setAttribute('opacity', 0); });
        });
      } else {
        var lb = Math.min(46, (pc * 0.74) / vis.length);
        cats.forEach(function (c, i) {
          vis.forEach(function (x, k) {
            var v = x.s.valeurs[i]; if (v == null) return;
            var xb = Xa + pc * i + pc / 2 - (lb * vis.length) / 2 + k * lb, ya = ey(Math.max(0, v)), yb = ey(Math.min(0, v));
            var r = sv('rect', { x: xb + 1, y: ya, width: Math.max(2, lb - 2), height: Math.max(2, yb - ya), rx: 3, fill: COUL[x.i] }, svg3);
            survol(r, '<b>' + esc(c) + '</b>' + (S.length > 1 ? ' · ' + esc(x.s.nom) : '') + ' : ' + fr(v));
            if (n * vis.length <= (petit ? 8 : 16)) sv('text', { x: xb + lb / 2, y: v >= 0 ? ya - 5 : yb + 14, 'text-anchor': 'middle', 'font-size': F - 1, 'font-weight': 700, fill: '#10283a' }, svg3).textContent = fr(v);
          });
        });
      }
      sv('line', { x1: Xa, x2: Xb, y1: ey(0), y2: ey(0), stroke: '#5b6670' }, svg3);
      zone.appendChild(svg3);
    }
    box._redessiner = dessiner;
    setTimeout(dessiner, 0);
    return box;
  }

  /* ---------- tableau triable ---------- */
  function tableau(d, legende) {
    var lignes = (d.lignes || d).filter(function (l) { return Array.isArray(l); }), titre = d.titre || '';
    var box = el('div', { class: 'cbi', role: 'figure', 'aria-label': titre || legende || 'Tableau' });
    if (titre) box.appendChild(el('p', { class: 'cbi-t', text: titre }));
    var tete = lignes[0] || [], corps = lignes.slice(1), nc = Math.max.apply(null, lignes.map(function (l) { return l.length; }));
    var num = function (v) { var s = String(v == null ? '' : v).replace(/[\s\u00a0\u202f%€]/g, '').replace(',', '.'); return s !== '' && !isNaN(+s) ? +s : null; };
    var estNum = []; for (var j = 0; j < nc; j++) estNum[j] = corps.filter(function (l) { return num(l[j]) != null; }).length > corps.length * 0.6;
    var tri = { j: -1, sens: 1 }, filtre = '';
    var t = el('table'), thead = el('thead'), tb = el('tbody'), tr = el('tr');
    for (var k = 0; k < nc; k++) (function (k) {
      var th = el('th', { class: estNum[k] ? 'n' : null, scope: 'col', tabindex: '0', 'aria-sort': 'none', title: 'Trier par cette colonne', text: tete[k] || '' });
      var go = function () { tri = { j: k, sens: tri.j === k ? -tri.sens : (estNum[k] ? -1 : 1) }; Array.prototype.forEach.call(tr.children, function (x) { x.setAttribute('aria-sort', 'none'); }); th.setAttribute('aria-sort', tri.sens > 0 ? 'ascending' : 'descending'); remplir(); };
      th.addEventListener('click', go); th.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
      tr.appendChild(th);
    })(k);
    thead.appendChild(tr); t.appendChild(thead); t.appendChild(tb);
    function remplir() {
      tb.textContent = '';
      var rows = corps.filter(function (l) { return !filtre || l.join(' ').toLowerCase().indexOf(filtre) >= 0; });
      if (tri.j >= 0) rows = rows.slice().sort(function (a, b) { var x = a[tri.j], y = b[tri.j]; if (estNum[tri.j]) return ((num(x) == null ? -Infinity : num(x)) - (num(y) == null ? -Infinity : num(y))) * tri.sens; return String(x || '').localeCompare(String(y || ''), 'fr', { numeric: true }) * tri.sens; });
      rows.forEach(function (l) { var r = el('tr'); for (var j = 0; j < nc; j++) r.appendChild(el('td', { class: estNum[j] ? 'n' : null, text: l[j] == null ? '' : String(l[j]) })); tb.appendChild(r); });
    }
    remplir();
    if (corps.length > 10) box.appendChild(el('div', { class: 'cbi-bar' }, [el('input', { class: 'cbi-q', type: 'search', placeholder: 'Rechercher dans le tableau', 'aria-label': 'Rechercher dans le tableau', oninput: function (e) { filtre = e.target.value.toLowerCase().trim(); remplir(); } }), el('span', { class: 'cbi-cap', text: 'Touchez un titre de colonne pour trier' })]));
    box.appendChild(el('div', { class: 'cbi-scroll' }, [t]));
    if (corps.length <= 10) box.appendChild(el('div', { class: 'cbi-cap', text: (legende && legende !== titre && !/^tableau\b/i.test(legende) && legende.length < 160 ? legende + ' · ' : '') + 'Touchez un titre de colonne pour trier' }));
    return box;
  }

  /* ---------- vidéo (chargée au clic) ---------- */
  function lecteur(v, legende) {
    var box = el('div', { class: 'cbi cbi-v' });
    var b = el('button', { type: 'button', 'aria-label': 'Lire la vidéo ' + v.site + (legende ? ' : ' + legende : ''), style: v.vignette ? 'background-image:url(' + v.vignette + ')' : null }, [el('span', { text: '▶ Lire la vidéo' })]);
    b.addEventListener('click', function () { var f = el('iframe', { src: v.embed, title: legende || 'Vidéo ' + v.site, allow: 'autoplay; fullscreen; picture-in-picture; encrypted-media', allowfullscreen: '' }); b.replaceWith(f); });
    box.appendChild(b);
    box.appendChild(el('div', { class: 'cbi-cap', text: (legende ? legende + ' · ' : '') + 'Vidéo ' + v.site }));
    return box;
  }

  /* ---------- remplacement sur la page ---------- */
  function figureDe(img) { var f = img.closest('figure'); return f && f.querySelectorAll('img').length === 1 && !f.closest('.art-gallery') ? f : null; }
  function traiter(img) {
    var src = img.getAttribute('src') || '';
    var prev = img._cbi;
    if (prev && prev.src === src && prev.box.isConnected) return;
    if (prev) { prev.box.remove(); (prev.cache || img).classList.remove('cbi-cache'); img._cbi = null; }
    var info = lire(src); if (!info) return;
    if (img.closest('.cba-photo, .cba-photos, [contenteditable], .cba-tbar')) return; // vignettes de l'éditeur : on garde l'image
    var fig = figureDe(img), cible = fig || img, legende = img.getAttribute('alt') || '';
    var capN = fig && fig.querySelector('figcaption'); if (capN && capN.textContent.trim()) legende = capN.textContent.trim();
    var box = info.type === 'graphique' ? graphique(info.donnees, legende) : info.type === 'tableau' ? tableau(info.donnees, legende) : lecteur(info.donnees, legende);
    box.classList.add('cbi-bloc');
    if (fig) ['vis-avant', 'vis-apres'].forEach(function (c) { if (fig.classList.contains(c)) box.classList.add(c); });
    var k = fig && fig.querySelector('.art-vis-k'); if (k) box.insertBefore(k.cloneNode(true), box.firstChild); // étiquette « Chiffre n » de l'article
    cible.classList.add('cbi-cache');
    cible.parentNode.insertBefore(box, cible.nextSibling);
    img._cbi = { src: src, box: box, cache: cible };
  }
  var attente = null;
  function balayer() {
    attente = null; styles();
    Array.prototype.forEach.call(document.querySelectorAll('img[src*="#graphique="], img[src*="#tableau="], img[src*="#video="]'), traiter);
    // supports dont l'image a changé ou disparu
    Array.prototype.forEach.call(document.querySelectorAll('.cbi-bloc'), function (b) { var p = b.previousElementSibling, im = p && (p.tagName === 'IMG' ? p : p.querySelector && p.querySelector('img')); if (!im || !im._cbi || im._cbi.box !== b || im.getAttribute('src') !== im._cbi.src) { b.remove(); if (p) p.classList.remove('cbi-cache'); if (im) im._cbi = null; } });
  }
  /* Grand écran : les chiffres sont dans la colonne de droite (copie « vis-avant »). Si l'un d'eux tomberait plus bas
     que la fin de sa partie (texte plus court que les visuels), il est remis dans le fil du texte (copie « vis-apres »),
     pour ne laisser ni vide ni chiffre décalé. */
  var GRAND = '(min-width: 1360px)';
  function colonne() {
    Array.prototype.forEach.call(document.querySelectorAll('.art-txt'), function (txt) {
      var av = Array.prototype.filter.call(txt.querySelectorAll('.vis-avant'), function (e) { return !e.classList.contains('cbi-cache'); });
      var ap = Array.prototype.filter.call(txt.querySelectorAll('.vis-apres'), function (e) { return !e.classList.contains('cbi-cache'); });
      av.forEach(function (e) { e.classList.remove('vis-replie'); }); ap.forEach(function (e) { e.classList.remove('vis-deplie'); });
      if (!window.matchMedia || !window.matchMedia(GRAND).matches || av.length !== ap.length) return;
      var titres = Array.prototype.slice.call(txt.querySelectorAll('h2'));
      av.forEach(function (e, i) {
        var fin = null;
        for (var k = 0; k < titres.length; k++) if (e.compareDocumentPosition(titres[k]) & Node.DOCUMENT_POSITION_FOLLOWING) { fin = titres[k]; break; }
        if (!fin || !e.offsetParent) return;
        if (e.getBoundingClientRect().top > fin.getBoundingClientRect().top - 24) { e.classList.add('vis-replie'); ap[i].classList.add('vis-deplie'); }
      });
    });
  }
  var attenteCol = null;
  function colonnePlus() { clearTimeout(attenteCol); attenteCol = setTimeout(colonne, 80); }
  document.addEventListener('load', function (e) { if (e.target && e.target.tagName === 'IMG' && e.target.closest && e.target.closest('.art-txt')) colonnePlus(); }, true);
  window.addEventListener('resize', colonnePlus);
  function plus() { if (!attente) attente = setTimeout(balayer, 60); colonnePlus(); }
  if (typeof MutationObserver !== 'undefined') {
    var go = function () { new MutationObserver(plus).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] }); balayer(); };
    if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
  }
  var tl = null; window.addEventListener('resize', function () { clearTimeout(tl); tl = setTimeout(function () { Array.prototype.forEach.call(document.querySelectorAll('.cbi-bloc'), function (b) { if (b._redessiner) b._redessiner(); }); }, 150); });

  root.CasaInteractifs = { imageVideo: imageVideo, coder: coder, decoder: decoder, lire: lire, video: video, graphique: graphique, tableau: tableau, balayer: balayer };
})(typeof window !== 'undefined' ? window : this);
