/*!
 * Casa Besports — Fichier « bilan en graphiques interactifs » d'un partenaire (une page HTML autonome).
 * Joint à l'e-mail du bilan mensuel et téléchargeable dans l'espace partenaire et l'admin (js/bilan-partenaires.js).
 * Le fichier s'ouvre dans n'importe quel navigateur, sans connexion : graphiques dessinés en SVG, survol = détail.
 *  - courbe : vues par jour, avec la moyenne du mois précédent en pointillés ;
 *  - anneau : où on vous a vu ;
 *  - barres groupées : actions du mois comparées au mois précédent ;
 *  - barres : vues du bandeau dans chaque club soutenu.
 * Couleurs : palette validée (outil dataviz) ; « ce mois » bleu foncé, « mois précédent » bleu clair ; chiffres écrits sur chaque barre,
 * et un tableau pour chaque graphique (« Voir les chiffres »).
 */
var CasaBilanGraphiques = (function () {
  'use strict';

  // Dessin, exécuté DANS le fichier téléchargé (sérialisé avec toString : rien d'extérieur ici)
  function dessiner(D) {
    var NS = 'http://www.w3.org/2000/svg';
    var tip = document.getElementById('tip');
    function fr(n) { return Number(n || 0).toLocaleString('fr-FR'); }
    function S(tag, a, parent) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); if (parent) parent.appendChild(e); return e; }
    function montre(ev, html) { tip.innerHTML = html; tip.style.display = 'block'; var x = ev.clientX, y = ev.clientY, w = tip.offsetWidth, h = tip.offsetHeight; tip.style.left = Math.min(window.innerWidth - w - 8, Math.max(8, x - w / 2)) + 'px'; tip.style.top = (y - h - 14 < 8 ? y + 18 : y - h - 14) + 'px'; }
    function cache() { tip.style.display = 'none'; }
    function survol(el, html) { el.addEventListener('mousemove', function (e) { montre(e, html); }); el.addEventListener('mouseleave', cache); el.addEventListener('touchstart', function (e) { var t = e.touches[0]; montre(t, html); }, { passive: true }); }
    document.addEventListener('touchstart', function (e) { if (!e.target.closest || !e.target.closest('svg')) cache(); }, { passive: true });
    function largeur(box) { return Math.max(280, Math.round(box.clientWidth || 760)); }
    function joliMax(m) { if (m <= 5) return 5; var p = Math.pow(10, Math.floor(Math.log10(m))), r = m / p; return (r <= 1 ? 1 : r <= 2 ? 2 : r <= 2.5 ? 2.5 : r <= 5 ? 5 : 10) * p; }

    var graphes = [];
    // ---------- 1. Courbe : vues par jour ----------
    graphes.push(function () {
      var box = document.getElementById('g-courbe'); if (!box) return;
      box.textContent = '';
      var W = largeur(box), H = W < 520 ? 230 : 280, L = 40, R = 12, T = 18, B = 34, j = D.jours, n = j.length;
      var max = joliMax(Math.max.apply(null, j.map(function (d) { return d.vues; }).concat([D.moyAvant, 1])));
      var svg = S('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Vues par jour en ' + D.mois + '. Total ' + fr(D.vues) + '.' }, box);
      var x = function (i) { return L + (n > 1 ? i * (W - L - R) / (n - 1) : 0); }, y = function (v) { return T + (H - T - B) * (1 - v / max); };
      for (var g = 0; g <= 4; g++) { var v = max * g / 4, yy = y(v); S('line', { x1: L, x2: W - R, y1: yy, y2: yy, class: g ? 'grid' : 'axe' }, svg); S('text', { x: L - 8, y: yy + 4, 'text-anchor': 'end', class: 'tick' }, svg).textContent = fr(Math.round(v)); }
      var pas = W < 520 ? 10 : 5;
      j.forEach(function (d, i) { if (i === 0 || i === n - 1 || ((i + 1) % pas === 0 && n - 1 - i >= 3)) S('text', { x: x(i), y: H - 12, 'text-anchor': 'middle', class: 'tick' }, svg).textContent = d.j; });
      if (D.moyAvant) {
        var ym = y(D.moyAvant); S('line', { x1: L, x2: W - R, y1: ym, y2: ym, class: 'ref' }, svg);
        var refT; refT = S('text', { x: L + 6, y: ym + 16, class: 'reft' }); refT.textContent = 'moyenne ' + D.moisAvantDe + ' : ' + fr(Math.round(D.moyAvant)) + ' par jour';
      }
      var pts = j.map(function (d, i) { return x(i) + ',' + y(d.vues); }).join(' ');
      S('polygon', { points: L + ',' + y(0) + ' ' + pts + ' ' + x(n - 1) + ',' + y(0), class: 'aire' }, svg);
      S('polyline', { points: pts, class: 'ligne' }, svg);
      if (D.moyAvant) svg.appendChild(refT);
      var top = 0; j.forEach(function (d, i) { if (d.vues > j[top].vues) top = i; });
      S('circle', { cx: x(top), cy: y(j[top].vues), r: 4.5, class: 'pt' }, svg);
      S('text', { x: x(top), y: y(j[top].vues) - 10, 'text-anchor': 'middle', class: 'val' }, svg).textContent = 'pic : ' + fr(j[top].vues);
      var croix = S('line', { x1: 0, x2: 0, y1: T, y2: H - B, class: 'croix', style: 'display:none' }, svg), rond = S('circle', { r: 5, class: 'pt', style: 'display:none' }, svg);
      var zone = S('rect', { x: L, y: T, width: W - L - R, height: H - T - B, fill: 'transparent' }, svg);
      function bouge(ev) {
        var r = svg.getBoundingClientRect(), px = (ev.clientX - r.left) * W / r.width, i = Math.max(0, Math.min(n - 1, Math.round((px - L) / ((W - L - R) / Math.max(1, n - 1))))), d = j[i];
        croix.setAttribute('x1', x(i)); croix.setAttribute('x2', x(i)); croix.style.display = ''; rond.setAttribute('cx', x(i)); rond.setAttribute('cy', y(d.vues)); rond.style.display = '';
        montre(ev, '<b>' + d.date + '</b><br>' + fr(d.vues) + ' vue' + (d.vues > 1 ? 's' : '') + '<br>' + fr(d.clics) + ' clic' + (d.clics > 1 ? 's' : '') + ' · ' + fr(d.tel) + ' appel' + (d.tel > 1 ? 's' : ''));
      }
      zone.addEventListener('mousemove', bouge); zone.addEventListener('touchmove', function (e) { bouge(e.touches[0]); }, { passive: true }); zone.addEventListener('touchstart', function (e) { bouge(e.touches[0]); }, { passive: true });
      zone.addEventListener('mouseleave', function () { croix.style.display = 'none'; rond.style.display = 'none'; cache(); });
    });

    // ---------- 2. Anneau : où on vous a vu ----------
    (function () {
      var box = document.getElementById('g-anneau'); if (!box) return;
      var tot = D.sources.reduce(function (t, s) { return t + s.n; }, 0); if (!tot) { box.innerHTML = '<p class="vide">Pas encore de vue ce mois-ci.</p>'; return; }
      var W = 260, c = W / 2, r = 104, e = 34;
      var svg = S('svg', { viewBox: '0 0 ' + W + ' ' + W, class: 'anneau', role: 'img', 'aria-label': 'Répartition des vues : ' + D.sources.map(function (s) { return s.nom + ' ' + s.n; }).join(', ') }, box);
      var a0 = -Math.PI / 2;
      D.sources.forEach(function (s, i) {
        var a1 = a0 + s.n / tot * Math.PI * 2, gap = D.sources.length > 1 ? 0.012 : 0;
        var p = function (a, rr) { return [c + rr * Math.cos(a), c + rr * Math.sin(a)]; }, big = a1 - a0 > Math.PI ? 1 : 0;
        var o0 = p(a0 + gap, r), o1 = p(a1 - gap, r), i1 = p(a1 - gap, r - e), i0 = p(a0 + gap, r - e);
        var d = s.n === tot ? 'M' + (c - r) + ',' + c + 'a' + r + ',' + r + ' 0 1,0 ' + 2 * r + ',0a' + r + ',' + r + ' 0 1,0 ' + -2 * r + ',0M' + (c - r + e) + ',' + c + 'a' + (r - e) + ',' + (r - e) + ' 0 1,1 ' + 2 * (r - e) + ',0a' + (r - e) + ',' + (r - e) + ' 0 1,1 ' + -2 * (r - e) + ',0'
          : 'M' + o0 + 'A' + r + ',' + r + ' 0 ' + big + ',1 ' + o1 + 'L' + i1 + 'A' + (r - e) + ',' + (r - e) + ' 0 ' + big + ',0 ' + i0 + 'Z';
        var seg = S('path', { d: d, class: 'seg c' + s.c, 'fill-rule': 'evenodd' }, svg);
        survol(seg, '<b>' + s.nom + '</b><br>' + fr(s.n) + ' vues · ' + Math.round(s.n / tot * 100) + ' %');
        a0 = a1;
      });
      S('text', { x: c, y: c - 2, 'text-anchor': 'middle', class: 'centre' }, svg).textContent = fr(tot);
      S('text', { x: c, y: c + 18, 'text-anchor': 'middle', class: 'tick' }, svg).textContent = 'vues';
      var leg = document.createElement('ul'); leg.className = 'leg';
      D.sources.forEach(function (s) { var li = document.createElement('li'); li.innerHTML = '<i class="c' + s.c + '"></i><span>' + s.nom + '</span><b>' + fr(s.n) + '</b><em>' + Math.round(s.n / tot * 100) + ' %</em>'; leg.appendChild(li); });
      box.appendChild(leg);
    })();

    // ---------- 3. Barres groupées : actions, ce mois et le mois précédent ----------
    graphes.push(function () {
      var box = document.getElementById('g-actions'); if (!box) return;
      box.textContent = '';
      var A = D.actions, W = largeur(box), etroit = W < 520, rh = etroit ? 62 : 46, L = etroit ? 0 : 170, R = 44, T = etroit ? 4 : 8, H = T + A.length * rh + 6, dy = etroit ? 18 : 0;
      var max = joliMax(Math.max.apply(null, A.map(function (a) { return Math.max(a.n, a.avant); }).concat([1])));
      var svg = S('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Actions du mois comparées au mois précédent' }, box);
      var w = function (v) { return (W - L - R) * v / max; };
      if (!etroit) S('line', { x1: L, x2: L, y1: T - 4, y2: H - 4, class: 'axe' }, svg);
      A.forEach(function (a, i) {
        var y0 = T + i * rh;
        if (etroit) S('text', { x: 0, y: y0 + 12, class: 'lab' }, svg).textContent = a.nom;
        else S('text', { x: L - 10, y: y0 + 22, 'text-anchor': 'end', class: 'lab' }, svg).textContent = a.nom;
        [['n', 'cur', 4 + dy, D.mois], ['avant', 'prev', 22 + dy, D.moisAvant]].forEach(function (b) {
          var v = a[b[0]], bw = Math.max(v ? 3 : 0, w(v));
          var r = S('path', { d: 'M' + L + ',' + (y0 + b[2]) + 'h' + Math.max(0, bw - 4) + 'a4,4 0 0 1 4,4v8a4,4 0 0 1 -4,4h' + -Math.max(0, bw - 4) + 'z', class: 'bar ' + b[1] }, svg);
          if (!v) r.setAttribute('d', '');
          S('text', { x: L + bw + 6, y: y0 + b[2] + 12, class: b[1] === 'cur' ? 'val' : 'val2' }, svg).textContent = fr(v);
          var hit = S('rect', { x: L, y: y0 + b[2] - 2, width: W - L, height: 20, fill: 'transparent' }, svg);
          survol(hit, '<b>' + a.nom + '</b><br>' + b[3] + ' : ' + fr(v));
        });
      });
    });

    // ---------- 4. Barres : clubs soutenus ----------
    graphes.push(function () {
      var box = document.getElementById('g-clubs'); if (!box) return;
      var C = D.clubs; if (!C.length) { box.innerHTML = '<p class="vide">Aucun club relié pour l’instant.</p>'; return; }
      box.textContent = '';
      var W = largeur(box), etroit = W < 520, rh = etroit ? 46 : 34, L = etroit ? 0 : 210, R = 44, H = C.length * rh + 6, dy = etroit ? 16 : 0, max = joliMax(Math.max.apply(null, C.map(function (c) { return c.n; }).concat([1])));
      var svg = S('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Vues du bandeau par club' }, box);
      if (!etroit) S('line', { x1: L, x2: L, y1: 0, y2: H - 4, class: 'axe' }, svg);
      C.forEach(function (c, i) {
        var y0 = 6 + i * rh + dy, bw = Math.max(c.n ? 3 : 0, (W - L - R) * c.n / max);
        if (etroit) S('text', { x: 0, y: y0 - 6, class: 'lab' }, svg).textContent = c.nom;
        else S('text', { x: L - 10, y: y0 + 15, 'text-anchor': 'end', class: 'lab' }, svg).textContent = c.nom;
        if (c.n) S('path', { d: 'M' + L + ',' + y0 + 'h' + Math.max(0, bw - 4) + 'a4,4 0 0 1 4,4v12a4,4 0 0 1 -4,4h' + -Math.max(0, bw - 4) + 'z', class: 'bar cur' }, svg);
        S('text', { x: L + bw + 6, y: y0 + 15, class: 'val' }, svg).textContent = fr(c.n);
        survol(S('rect', { x: 0, y: y0 - 4 - dy, width: W, height: rh - 4, fill: 'transparent' }, svg), '<b>' + c.nom + '</b><br>' + fr(c.n) + ' vues du bandeau « Ils soutiennent le club »');
      });
    });
    var dessine = function () { graphes.forEach(function (g) { g(); }); }, lw = 0, tmr = null;
    dessine(); lw = window.innerWidth;
    window.addEventListener('resize', function () { if (Math.abs(window.innerWidth - lw) < 40) return; clearTimeout(tmr); tmr = setTimeout(function () { lw = window.innerWidth; cache(); dessine(); }, 150); });
  }

  var CSS = '' +
    ':root{color-scheme:light;--page:#f3f6f7;--surf:#fff;--ink:#10283a;--txt:#191919;--txt2:#5b6670;--grid:#e7e7e7;--axe:#c2c2c2;--cur:#1b64be;--prev:#84b9f3;--or:#f2b33d;--up:#006c10;--down:#9a3412;' +
    '--c1:#257de0;--c2:#f47230;--c3:#00b894;--c4:#f2a600;--c5:#ee7fac;--c6:#008a17}' +
    '@media (prefers-color-scheme:dark){:root{color-scheme:dark;--page:#0b1620;--surf:#10202d;--ink:#f3f6f7;--txt:#efefef;--txt2:#9fb0bd;--grid:#22384a;--axe:#3d5466;--cur:#6aabf1;--prev:#1757ac;--up:#53c556;--down:#f18a59;' +
    '--c1:#338ced;--c2:#e76624;--c3:#00a888;--c4:#d28e05;--c5:#e24d8b;--c6:#0aac23}}' +
    '*{box-sizing:border-box}body{margin:0;background:var(--page);color:var(--txt);font:15px/1.5 Inter,"Segoe UI",system-ui,-apple-system,Arial,sans-serif}' +
    '.w{max-width:900px;margin:0 auto;padding:28px 18px 40px}' +
    'header{border-bottom:3px solid var(--or);padding-bottom:14px;margin-bottom:18px}' +
    '.marque{font:900 22px/1 "League Spartan","Arial Black",sans-serif;color:var(--ink)}.marque span{color:var(--or)}' +
    '.sur{font:700 11.5px/1 Arial,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--txt2);margin-top:16px}' +
    'h1{font:900 34px/1 "League Spartan","Arial Black",sans-serif;text-transform:uppercase;color:var(--ink);margin:.3rem 0 .4rem}' +
    '.qui{font-weight:600}.pack{display:inline-block;background:#10283a;color:#f2b33d;font:800 11px/1 Arial,sans-serif;letter-spacing:.12em;padding:5px 7px;margin-left:6px;text-transform:uppercase}' +
    '.resume{font-size:16.5px;font-weight:600;color:var(--ink);margin:16px 0}' +
    '.kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}' +
    '.k{background:var(--surf);border:1px solid var(--grid);padding:12px 14px}.k .l{font:700 10.5px/1.3 Arial,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:var(--txt2)}' +
    '.k .n{font:900 30px/1 "League Spartan","Arial Black",sans-serif;color:var(--ink);margin:8px 0 4px}.k .d{font-size:12.5px;color:var(--txt2)}.up{color:var(--up);font-weight:700}.down{color:var(--down);font-weight:700}' +
    'section{background:var(--surf);border:1px solid var(--grid);padding:16px 18px;margin-top:12px}' +
    'h2{font:800 15px/1.2 "League Spartan","Arial Black",sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--ink);margin:0 0 4px}' +
    '.sous{font-size:13px;color:var(--txt2);margin:0 0 10px}' +
    '.legende{display:flex;gap:16px;font-size:13px;color:var(--txt2);margin:0 0 6px}.legende i{display:inline-block;width:12px;height:12px;border-radius:2px;margin-right:6px;vertical-align:-1px}' +
    'svg{display:block;width:100%;height:auto;overflow:visible;font-family:inherit}' +
    '.grid{stroke:var(--grid);stroke-width:1}.axe{stroke:var(--axe);stroke-width:1}.tick{fill:var(--txt2);font-size:11.5px}.lab{fill:var(--txt);font-size:13px}' +
    '.val{fill:var(--txt);font-size:12.5px;font-weight:700;stroke:var(--surf);stroke-width:4px;paint-order:stroke;stroke-linejoin:round}.val2{fill:var(--txt2);font-size:12px}' +
    '.ligne{fill:none;stroke:var(--cur);stroke-width:2;stroke-linejoin:round}.aire{fill:var(--cur);opacity:.1}.pt{fill:var(--cur);stroke:var(--surf);stroke-width:2}' +
    '.ref{stroke:var(--txt2);stroke-width:1.2;stroke-dasharray:4 4}.reft{fill:var(--txt2);font-size:11.5px;stroke:var(--surf);stroke-width:4px;paint-order:stroke;stroke-linejoin:round}.croix{stroke:var(--txt2);stroke-width:1}' +
    '.bar.cur{fill:var(--cur)}.bar.prev{fill:var(--prev)}' +
    '.duo{display:grid;grid-template-columns:260px 1fr;gap:20px;align-items:center}.anneau{max-width:260px}.seg{stroke:var(--surf);stroke-width:2;cursor:default}.seg:hover{opacity:.85}' +
    '.centre{fill:var(--ink);font:900 26px "League Spartan","Arial Black",sans-serif}' +
    '.c1{fill:var(--c1);background:var(--c1)}.c2{fill:var(--c2);background:var(--c2)}.c3{fill:var(--c3);background:var(--c3)}.c4{fill:var(--c4);background:var(--c4)}.c5{fill:var(--c5);background:var(--c5)}.c6{fill:var(--c6);background:var(--c6)}' +
    '.leg{list-style:none;margin:0;padding:0}.leg li{display:grid;grid-template-columns:14px 1fr auto 46px;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--grid);font-size:13.5px}.leg li:last-child{border:0}' +
    '.leg i{width:12px;height:12px;border-radius:2px;display:block}.leg b{color:var(--ink)}.leg em{font-style:normal;color:var(--txt2);text-align:right}' +
    'details{margin-top:8px;font-size:13px}summary{cursor:pointer;color:var(--txt2)}table{border-collapse:collapse;width:100%;margin-top:6px}th,td{text-align:left;padding:4px 8px;border-bottom:1px solid var(--grid)}td.n,th.n{text-align:right;font-variant-numeric:tabular-nums}' +
    '.pub{margin:0;padding-left:1.1rem;line-height:1.75}.vide{color:var(--txt2);margin:0}' +
    '.pied{font-size:12px;color:var(--txt2);margin-top:16px}' +
    '#tip{position:fixed;display:none;z-index:9;pointer-events:none;background:#10283a;border:1px solid rgba(242,179,61,.55);color:#fff;font-size:12.5px;line-height:1.45;padding:7px 10px;border-radius:4px;box-shadow:0 4px 14px rgba(0,0,0,.25);max-width:260px}#tip b{color:#f2b33d}' +
    '@media (max-width:640px){h1{font-size:26px}.kpis{grid-template-columns:1fr 1fr}.k .n{font-size:24px}.duo{grid-template-columns:1fr}.anneau{margin:0 auto}section{padding:14px}}' +
    '@media print{#tip,details{display:none}section,.k{break-inside:avoid}}';

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fr(n) { return Number(n || 0).toLocaleString('fr-FR'); }
  function table(t, cols, rows) { return '<details><summary>Voir les chiffres en tableau</summary><table><caption class="sr" style="position:absolute;left:-9999px">' + esc(t) + '</caption><thead><tr>' + cols.map(function (c, i) { return '<th' + (i ? ' class="n"' : '') + '>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return '<td' + (i ? ' class="n"' : '') + '>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></details>'; }

  // d = { partenaire, pack, mois, moisAvant, vues, vuesAvant, kpis:[{l,n,avant}], jours:[{j,date,vues,clics,tel}], moyAvant,
  //       sources:[{nom,n,c}], actions:[{nom,n,avant}], clubs:[{nom,n}], publie:[], prochain:[], mot }
  function html(d) {
    var ev = function (a, b) { if (!b) return a ? '<span class="up">nouveau</span>' : d.moisAvant + ' : 0'; var e = Math.round((a - b) / b * 100); return '<span class="' + (e >= 0 ? 'up' : 'down') + '">' + (e > 0 ? '+' : '') + e + ' %</span> vs ' + esc(d.moisAvant) + ' (' + fr(b) + ')'; };
    var corps = '' +
      '<header><div class="marque">BE<span>+</span></div><div class="sur">Bilan partenaire · graphiques interactifs</div><h1>' + esc(d.moisTitre) + '</h1>' +
      '<div class="qui">' + esc(d.partenaire) + '<span class="pack">Pack ' + esc(d.pack) + '</span></div></header>' +
      '<p class="resume">' + esc(d.resume) + '</p>' +
      '<div class="kpis">' + d.kpis.map(function (k) { return '<div class="k"><div class="l">' + esc(k.l) + '</div><div class="n">' + fr(k.n) + '</div><div class="d">' + ev(k.n, k.avant) + '</div></div>'; }).join('') + '</div>' +
      '<section><h2>Vos vues jour par jour</h2><p class="sous">Logo et fiche. Survolez ou touchez la courbe pour voir le détail d’un jour.</p><div id="g-courbe"></div>' +
        table('Vues par jour', ['Jour', 'Vues', 'Clics', 'Appels'], d.jours.map(function (j) { return [j.date, fr(j.vues), fr(j.clics), fr(j.tel)]; })) + '</section>' +
      '<section><h2>Où on vous a vu</h2><p class="sous">La part de chaque emplacement dans les vues de votre logo et de votre fiche.</p><div class="duo" id="g-anneau"></div>' +
        table('Où on vous a vu', ['Emplacement', 'Vues'], d.sources.map(function (s) { return [s.nom, fr(s.n)]; })) + '</section>' +
      '<section><h2>Ce que les gens ont fait</h2><p class="sous">Chaque action comptée depuis BE+, comparée au mois précédent.</p>' +
        '<div class="legende"><span><i style="background:var(--cur)"></i>' + esc(d.moisCourt) + '</span><span><i style="background:var(--prev)"></i>' + esc(d.moisAvantMaj) + '</span></div><div id="g-actions"></div>' +
        table('Actions', ['Action', d.moisCourt, d.moisAvantMaj], d.actions.map(function (a) { return [a.nom, fr(a.n), fr(a.avant)]; })) + '</section>' +
      '<section><h2>Les clubs que vous soutenez</h2><p class="sous">Vues de votre logo dans le bandeau « Ils soutiennent le club ».</p><div id="g-clubs"></div>' +
        (d.clubs.length ? table('Clubs', ['Club', 'Vues du bandeau'], d.clubs.map(function (c) { return [c.nom, fr(c.n)]; })) : '') + '</section>' +
      (d.publie.length ? '<section><h2>Ce que nous avons publié pour vous</h2><ul class="pub">' + d.publie.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul></section>' : '') +
      (d.prochain.length ? '<section><h2>Le mois prochain</h2><ul class="pub">' + d.prochain.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul></section>' : '') +
      (d.mot ? '<section><p style="margin:0;white-space:pre-line">' + esc(d.mot) + '</p></section>' : '') +
      '<p class="pied">Chiffres comptés sans aucune donnée personnelle : on compte les affichages (une fois par visiteur et par jour) et les clics, jamais qui les fait. Document réservé à ' + esc(d.partenaire) + ' et à l’équipe Casa Besports. Fichier créé le ' + esc(d.cree) + '.</p>';
    var data = JSON.stringify(d).replace(/</g, '\\u003c');
    return '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Bilan BE+ ' + esc(d.moisTitre) + ' · ' + esc(d.partenaire) + '</title>' +
      '<style>' + CSS + '</style></head><body><div class="w">' + corps + '</div><div id="tip" role="tooltip"></div>' +
      '<script>(' + dessiner.toString() + ')(' + data + ');<\/script></body></html>';
  }
  function nomFichier(d) { var s = (d.partenaire + '-' + d.moisTitre).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); return 'bilan-be-plus-' + s + '.html'; }
  function telecharger(d) {
    var b = new Blob([html(d)], { type: 'text/html;charset=utf-8' }), u = URL.createObjectURL(b), a = document.createElement('a');
    a.href = u; a.download = nomFichier(d); document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
  }
  function fichier(d) { return new File([html(d)], nomFichier(d), { type: 'text/html' }); }
  return { html: html, telecharger: telecharger, fichier: fichier, nomFichier: nomFichier };
})();
