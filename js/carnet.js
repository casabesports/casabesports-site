/*!
 * Casa Besports — « Mon carnet de bord » des Échappées (rubrique Les Échappées, ex-Culture).
 * Chargé avec js/parcours.js. Dessine dans #pc-carnet-slot : carte du Cotentin qui se remplit,
 * tampons des escales, badges, grade et journal des sorties.
 * Données : contenus/parcours.js (parcours et escales) et le carnet privé du membre BE+ (priv.carnet :
 * tampons { idParcours: { indexEscale: 'AAAA-MM-JJ' } } et sorties [{ pid, date, m, s, source }]).
 * Sans BE+, le carnet s'affiche en EXEMPLE (données fictives, signalées comme telles).
 */
var CasaCarnet = (function () {
  'use strict';

  var COUL = ['#1d4f7a', '#c0392b', '#2e7d4f', '#d68910', '#6c3483', '#16808a', '#9a4f1f', '#4a5a9c'];
  var MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  // Contour du Cotentin (simplifié, dessiné à la main d'après les coordonnées des caps et des ports)
  var COTE = [[49.716, -1.946], [49.726, -1.93], [49.72, -1.9], [49.713, -1.897], [49.706, -1.845], [49.69, -1.79], [49.677, -1.735], [49.667, -1.69], [49.662, -1.64], [49.648, -1.61], [49.655, -1.56], [49.665, -1.52], [49.695, -1.473], [49.69, -1.40], [49.70, -1.33], [49.697, -1.266], [49.672, -1.255], [49.62, -1.245], [49.585, -1.262], [49.513, -1.283], [49.47, -1.24], [49.415, -1.17], [49.36, -1.13], [49.30, -1.12], [49.255, -1.12], [49.255, -1.62], [49.30, -1.645], [49.335, -1.705], [49.375, -1.79], [49.40, -1.81], [49.48, -1.84], [49.535, -1.885], [49.56, -1.85], [49.63, -1.85], [49.672, -1.945], [49.69, -1.94]];
  // Repères pour situer les kilomètres (distance à vol d'oiseau depuis Cherbourg)
  var CHERBOURG = [49.6386, -1.6163];
  var REPERES = [['Barfleur', 49.6711, -1.2642], ['Carentan', 49.3033, -1.2483], ['Saint-Lô', 49.1158, -1.0906], ['Caen', 49.1829, -0.3707]];
  var THEMES = [
    { n: 'Phares et ports', ic: 'phare', re: /phare|port|quai|gare maritime|goury/i },
    { n: 'Mémoire 44', ic: 'etoile', re: /1944|6 juin|libération|débarquement|parachut|airborne|utah|omaha/i },
    { n: 'Peintres et poètes', ic: 'plume', re: /millet|prévert|peint|poète|écrivain|artiste/i },
    { n: 'Falaises et caps', ic: 'cap', re: /falaise|nez de|cap |pointe|jobourg/i }
  ];
  var ICO = {
    boucle: '<path d="M37 22a18 18 0 1 0 17 12" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M48 24l7 10-12 2z" fill="#fff"/>',
    phare: '<path d="M31 62h14l-3-30h-8z" fill="#fff"/><rect x="32" y="24" width="12" height="7" fill="#fff"/><path d="M44 27l14-6v12z" fill="#fff" opacity=".7"/>',
    etoile: '<path d="M38 20l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#fff"/>',
    plume: '<path d="M54 20C36 24 28 38 26 58l4-1c2-8 6-14 12-18-5 0-8 1-10 3 3-8 10-14 22-22z" fill="#fff"/>',
    cap: '<path d="M18 58l14-26 8 12 6-8 12 22z" fill="#fff"/>',
    km: '<text x="38" y="50" text-anchor="middle" fill="#fff" style="font:900 21px \'League Spartan\',sans-serif">KM</text>',
    sorties: '<path d="M26 58l6-20 8 6 4-16 8 30" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>',
    hiver: '<path d="M38 20v38M22 29l32 20M22 49l32-20" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'
  };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function dist(a, b) {
    var R = 6371, r = Math.PI / 180, dLat = (b[0] - a[0]) * r, dLon = (b[1] - a[1]) * r;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  function dateFr(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || '')); return m ? (+m[3]) + ' ' + MOIS[+m[2] - 1] : ''; }
  function kmTxt(km) { return (km < 10 ? km.toFixed(1) : String(Math.round(km))).replace('.', ','); }
  function X(lon) { return (lon + 2.0) * 649 + 10; }
  function Y(lat) { return (49.765 - lat) * 1000; }
  function dansCarte(e) { return e && typeof e.lat === 'number' && typeof e.lon === 'number' && e.lat > 49.2 && e.lat < 49.78 && e.lon > -2 && e.lon < -1.1; }
  function lisse(pts) {
    var p = pts.map(function (a) { return [X(a[1]), Y(a[0])]; }), n = p.length, f = function (v) { return v.toFixed(1); };
    var d = 'M' + f(p[0][0]) + ',' + f(p[0][1]);
    for (var i = 0; i < n; i++) {
      var p0 = p[(i - 1 + n) % n], p1 = p[i], p2 = p[(i + 1) % n], p3 = p[(i + 2) % n];
      d += 'C' + f(p1[0] + (p2[0] - p0[0]) / 6) + ',' + f(p1[1] + (p2[1] - p0[1]) / 6) + ' ' + f(p2[0] - (p3[0] - p1[0]) / 6) + ',' + f(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + f(p2[0]) + ',' + f(p2[1]);
    }
    return d + 'Z';
  }

  /* ---------- exemple pour les non-abonnés (fictif, signalé) ---------- */
  function exemple(P) {
    var T = {}, S = [], j = 0, dates = ['2026-10-12', '2026-11-02', '2026-11-23', '2026-12-07'];
    P.forEach(function (p, k) {
      var nb = k === 0 || k === 2 ? p.escales.length : (k < 4 ? 1 : 0);
      if (!nb) return; T[p.id] = {}; var d = dates[j++ % dates.length];
      for (var i = 0; i < nb; i++) T[p.id][i] = d;
      S.push({ pid: p.id, date: d, m: [9100, 6800, 2600, 9200][k % 4], s: [3060, 3900, 2400, 2700][k % 4], source: k % 2 ? 'gpx' : 'direct' });
    });
    return { tampons: T, sorties: S.reverse() };
  }

  /* ---------- calculs ---------- */
  function calcul(o) {
    var P = (o.parcours || []).filter(function (p) { return p && p.id && Array.isArray(p.escales) && p.escales.length; });
    var D = o.exemple ? exemple(P) : { tampons: o.tampons || {}, sorties: o.sorties || [] };
    var fait = function (pid, i) { return D.tampons[pid] && D.tampons[pid][i]; };
    var total = 0, nb = 0;
    P.forEach(function (p, k) { p._c = COUL[k % COUL.length]; p._n = 0; p.escales.forEach(function (e, i) { total++; if (fait(p.id, i)) { nb++; p._n++; } }); p._boucle = p._n >= p.escales.length; });
    var km = D.sorties.reduce(function (n, x) { return n + (x.m || 0); }, 0) / 1000;
    var badges = [];
    P.forEach(function (p) { badges.push({ n: p.name, s: 'Parcours bouclé', ic: 'boucle', c: p._c, v: p._n, t: p.escales.length }); });
    THEMES.forEach(function (t) {
      var L = []; P.forEach(function (p) { p.escales.forEach(function (e, i) { if (t.re.test(e.nom + ' ' + (e.d || ''))) L.push(fait(p.id, i) ? 1 : 0); }); });
      if (L.length >= 2) badges.push({ n: t.n, s: 'Thème', ic: t.ic, c: '#10283a', v: L.reduce(function (a, b) { return a + b; }, 0), t: L.length });
    });
    [[25, '25 km'], [100, '100 km'], [250, '250 km']].forEach(function (x) { badges.push({ n: x[1], s: 'Distance cumulée', ic: 'km', c: '#1d4f7a', v: Math.min(km, x[0]), t: x[0] }); });
    badges.push({ n: 'Fidèle', s: '5 sorties enregistrées', ic: 'sorties', c: '#2e7d4f', v: Math.min(D.sorties.length, 5), t: 5 });
    var hiver = D.sorties.some(function (x) { var m = /^\d{4}-(\d{2})/.exec(x.date || ''); return m && ['12', '01', '02'].indexOf(m[1]) >= 0; });
    badges.push({ n: 'Sortie d’hiver', s: 'Une sortie entre décembre et février', ic: 'hiver', c: '#5d7f9a', v: hiver ? 1 : 0, t: 1 });
    var part = total ? nb / total : 0;
    var GR = [['Mousse', 0], ['Matelot', 0.25], ['Second', 0.6], ['Capitaine', 1]], g = 0;
    GR.forEach(function (x, i) { if (part >= x[1] && (x[1] < 1 || nb === total)) g = i; });
    var suiv = GR[g + 1] ? { nom: GR[g + 1][0], reste: Math.max(1, Math.ceil(GR[g + 1][1] * total) - nb) } : null;
    var cible = P.filter(function (p) { return !p._boucle; }).sort(function (a, b) { return b._n / b.escales.length - a._n / a.escales.length; })[0] || null;
    return { P: P, D: D, fait: fait, total: total, nb: nb, km: km, badges: badges, obtenus: badges.filter(function (b) { return b.v >= b.t; }).length, boucles: P.filter(function (p) { return p._boucle; }).length, grade: GR[g][0], gradePct: suiv ? Math.round(100 * (part - GR[g][1]) / (GR[g + 1][1] - GR[g][1])) : 100, suiv: suiv, cible: cible };
  }

  /* ---------- rendu ---------- */
  function couverture(o, C) {
    var off = (314 * (1 - (C.total ? C.nb / C.total : 0))).toFixed(1);
    return '<aside class="cbd-couv">' +
      '<div><div class="cbd-rub">Les Échappées' + (o.exemple ? ' · exemple' : '') + '</div><div class="cbd-titre">Carnet de bord</div></div>' +
      (o.prenom ? '<div class="cbd-who"><span class="cbd-av">' + esc(o.prenom.charAt(0).toUpperCase()) + '</span><div><b>' + esc(o.prenom) + '</b><small>' + (o.exemple ? 'Carnet d’exemple' : 'Membre BE+') + '</small></div></div>' : '') +
      '<div class="cbd-anneau"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="12"/><circle cx="60" cy="60" r="50" fill="none" stroke="#f2b33d" stroke-width="12" stroke-linecap="round" transform="rotate(-90 60 60)" stroke-dasharray="314" stroke-dashoffset="' + off + '"/><text x="60" y="58" text-anchor="middle" fill="#fff" style="font:900 26px \'League Spartan\',sans-serif">' + Math.round(C.total ? 100 * C.nb / C.total : 0) + ' %</text><text x="60" y="78" text-anchor="middle" fill="#a9bcc6" style="font:700 11px Mulish,sans-serif">des escales</text></svg>' +
      '<div><b>' + C.nb + '</b><span>tampon' + (C.nb > 1 ? 's' : '') + ' sur ' + C.total + ' escales</span></div></div>' +
      '<div class="cbd-chiffres"><div><b>' + kmTxt(C.km) + '</b><span>km</span></div><div><b>' + C.boucles + '</b><span>parcours bouclé' + (C.boucles > 1 ? 's' : '') + '</span></div><div><b>' + C.obtenus + '</b><span>badge' + (C.obtenus > 1 ? 's' : '') + '</span></div></div>' +
      '<div class="cbd-grade">Grade : <b>' + C.grade + '</b><div class="cbd-bar"><i style="width:' + C.gradePct + '%"></i></div><small>' + (C.suiv ? 'Encore ' + C.suiv.reste + ' tampon' + (C.suiv.reste > 1 ? 's' : '') + ' pour devenir ' + C.suiv.nom : 'Grade le plus haut atteint') + '</small></div>' +
      (C.cible ? '<button type="button" class="cbd-obj" data-ouvrir="' + esc(C.cible.id) + '"><b>Prochain objectif</b><br>Boucler « ' + esc(C.cible.name) + ' » : encore ' + (C.cible.escales.length - C.cible._n) + ' escale' + (C.cible.escales.length - C.cible._n > 1 ? 's' : '') + '. <u>Voir le parcours</u></button>' : '<div class="cbd-obj"><b>Bravo</b><br>Tous les parcours sont bouclés.</div>') +
      '</aside>';
  }
  function carte(C, sel) {
    var s = '<defs><linearGradient id="cbd-fg" x1="0" y1="0" x2="0" y2="1"><stop offset=".82" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="cbd-m"><rect width="590" height="520" fill="url(#cbd-fg)"/></mask></defs>' +
      '<rect class="cbd-mer" width="590" height="520"/><path class="cbd-terre" d="' + lisse(COTE) + '" mask="url(#cbd-m)"/>' +
      '<text class="cbd-merlab" x="250" y="40">La Manche</text><text class="cbd-merlab" x="24" y="300">Côte des Isles</text>' +
      '<text class="cbd-ville" x="' + (X(-1.63) - 84) + '" y="' + (Y(49.64) + 8) + '">Cherbourg</text><text class="cbd-ville" x="' + (X(-1.25) - 46) + '" y="' + Y(49.30) + '">Carentan</text>';
    var pts = [], boites = [[X(-1.63) - 86, Y(49.64) - 6, 74, 18], [X(-1.25) - 48, Y(49.30) - 14, 66, 18], [248, 24, 90, 20], [22, 284, 100, 20]];
    C.P.forEach(function (p) {
      var L = p.escales.filter(dansCarte);
      if (L.length > 1) s += '<polyline class="cbd-route" stroke="' + p._c + '" points="' + L.map(function (e) { return X(e.lon).toFixed(1) + ',' + Y(e.lat).toFixed(1); }).join(' ') + '"/>';
      p.escales.forEach(function (e, i) { if (dansCarte(e)) { pts.push({ p: p, e: e, i: i, x: X(e.lon), y: Y(e.lat) }); boites.push([X(e.lon) - 8, Y(e.lat) - 8, 16, 16]); } });
    });
    var chev = function (a) { return boites.some(function (b) { return a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1]; }); };
    pts.forEach(function (q) {
      var ok = C.fait(q.p.id, q.i), on = sel && sel[0] === q.p.id && sel[1] === q.i;
      var nom = q.e.nom.length > 20 ? q.e.nom.split(/[ -]/)[0] : q.e.nom, w = nom.length * 7.2 + 4, lab = '';
      [[12, 4], [-12 - w, 4], [-w / 2, -14], [-w / 2, 24], [10, 20], [10, -10], [-10 - w, 20], [-10 - w, -10]].some(function (o) {
        var bx = [q.x + o[0], q.y + o[1] - 12, w, 15];
        if (bx[0] < 2 || bx[0] + w > 588 || chev(bx)) return false;
        boites.push(bx); lab = '<text x="' + (q.x + o[0]).toFixed(1) + '" y="' + (q.y + o[1]).toFixed(1) + '">' + esc(nom) + '</text>'; return true;
      });
      s += '<g class="cbd-pt' + (ok ? ' ok' : '') + (on ? ' sel' : '') + '" data-p="' + esc(q.p.id) + '" data-i="' + q.i + '" tabindex="0" role="button" aria-label="' + esc(q.e.nom) + (ok ? ', tamponnée' : '') + '"><circle cx="' + q.x.toFixed(1) + '" cy="' + q.y.toFixed(1) + '" r="16" fill="transparent"/><circle class="o" cx="' + q.x.toFixed(1) + '" cy="' + q.y.toFixed(1) + '" r="7"/>' + lab + '</g>';
    });
    return s;
  }
  function fiche(o, C, sel) {
    var p = C.P.filter(function (x) { return x.id === sel[0]; })[0]; if (!p) return '';
    var e = p.escales[sel[1]]; if (!e) return '';
    var ok = C.fait(p.id, sel[1]);
    return '<small style="color:' + p._c + ';font-weight:800">' + esc(p.name) + ' · escale ' + (sel[1] + 1) + '/' + p.escales.length + '</small><h3>' + esc(e.nom) + '</h3>' + (e.d ? '<div>' + esc(e.d) + '</div>' : '') +
      '<div class="cbd-hand">' + (ok ? 'Tamponnée le ' + esc(dateFr(ok)) + ' ✓' : 'Pas encore tamponnée') + '</div><small>' + p._n + '/' + p.escales.length + ' escales de ce parcours</small>' +
      '<button type="button" class="cbd-btn" data-ouvrir="' + esc(p.id) + '">Ouvrir le parcours</button><small>Le tampon s’obtient sur place avec le GPS du téléphone, ou en important le fichier GPX de votre sortie.</small>';
  }
  function tampons(C) {
    return C.P.map(function (p) {
      return '<div class="cbd-groupe" style="color:' + p._c + '">' + esc(p.name) + '</div><div class="cbd-tampons">' + p.escales.map(function (e, i) {
        var ok = C.fait(p.id, i), r = ((p.id.length * 7 + i * 13) % 17) - 8;
        return '<div class="cbd-tp' + (ok ? '' : ' vide') + '"><div class="cbd-st" style="--c:' + (ok ? p._c : '#9fb0b8') + ';--r:' + (ok ? r : 0) + 'deg"><div><b>' + esc(e.nom) + '</b><em>' + (ok ? esc(dateFr(ok)) : 'à découvrir') + '</em></div></div></div>';
      }).join('') + '</div>';
    }).join('');
  }
  function ecu(c, ic) { return '<svg viewBox="0 0 76 84" aria-hidden="true"><path d="M38 3l33 12v26c0 20-14 33-33 40C19 74 5 61 5 41V15z" fill="' + c + '" stroke="#f2b33d" stroke-width="3"/>' + ICO[ic] + '</svg>'; }
  function badges(C) {
    return '<div class="cbd-badges">' + C.badges.map(function (b) {
      var ok = b.v >= b.t;
      return '<div class="cbd-bd' + (ok ? '' : ' off') + '">' + ecu(b.c, b.ic) + '<b>' + esc(b.n) + '</b><small>' + esc(b.s) + '<br>' + (ok ? 'Obtenu' : Math.floor(b.v) + ' / ' + b.t) + '</small><div class="cbd-jauge"><i style="width:' + Math.round(100 * b.v / b.t) + '%"></i></div></div>';
    }).join('') + '</div>';
  }
  function journal(C) {
    var noms = {}; C.P.forEach(function (p) { noms[p.id] = p.name; });
    var L = C.D.sorties.slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }).slice(0, 12);
    var h = L.length ? '<div class="cbd-sorties">' + L.map(function (x) {
      var m = /^\d{4}-(\d{2})-(\d{2})/.exec(x.date || '') || ['', '', ''], min = Math.round((x.s || 0) / 60);
      return '<div class="cbd-so"><div class="cbd-d">' + (+m[2] || '') + '<small>' + (m[1] ? MOIS[+m[1] - 1] : '') + '</small></div><div><b>' + esc(noms[x.pid] || 'Sortie') + '</b><div class="cbd-mute">' + (x.source === 'gpx' ? 'Fichier GPX importé' : 'Suivi en direct') + (min ? ' · ' + (min >= 60 ? Math.floor(min / 60) + ' h ' + String(min % 60).padStart(2, '0') : min + ' min') : '') + '</div></div><div class="cbd-k">' + kmTxt((x.m || 0) / 1000) + '<small>km</small></div></div>';
    }).join('') + '</div>' : '<p class="cbd-mute">Aucune sortie pour l’instant. Lancez le suivi GPS dans un parcours, ou importez le fichier GPX d’une sortie Strava ou Garmin.</p>';
    var R = REPERES.map(function (r) { return [r[0], Math.round(dist(CHERBOURG, [r[1], r[2]]))]; });
    var max = Math.max(R[R.length - 1][1], C.km), pos = function (v) { return (Math.min(v, max) / max * 92 + 4).toFixed(1); };
    var passe = R.filter(function (r) { return r[1] <= C.km; }).pop();
    h += '<div class="cbd-equiv"><b class="cbd-h3">Vos kilomètres, à l’échelle de la Manche</b><div class="cbd-ligne">' +
      '<span class="cbd-jal debut" style="left:4%">Cherbourg</span>' + R.map(function (r, i) { return '<span class="cbd-jal' + (i % 2 ? '' : ' bas') + (i === R.length - 1 ? ' fin' : '') + '" style="left:' + pos(r[1]) + '%">' + esc(r[0]) + '</span>'; }).join('') +
      '<span class="cbd-moi" style="left:' + pos(C.km) + '%"></span></div><div class="cbd-hand">' + kmTxt(C.km) + ' km' + (passe ? ' : autant que de Cherbourg à ' + esc(passe[0]) + ' à vol d’oiseau (' + passe[1] + ' km), à la force des jambes.' : ' : premier objectif, Barfleur, à ' + R[0][1] + ' km de Cherbourg à vol d’oiseau.') + '</div></div>';
    return h;
  }

  function rendre(slot) {
    var o = slot._cbd, C = calcul(o), st = slot._cbdEtat;
    if (!st.sel || !C.P.some(function (p) { return p.id === st.sel[0] && p.escales[st.sel[1]]; })) {
      var p0 = C.cible || C.P[0]; st.sel = p0 ? [p0.id, Math.max(0, p0.escales.findIndex(function (e, i) { return !C.fait(p0.id, i); }))] : null;
    }
    var vues = [['carte', 'Carte'], ['tampons', 'Tampons'], ['badges', 'Badges'], ['journal', 'Journal']];
    var h = '';
    if (o.exemple) h += '<div class="cbd-bandeau"><span><b>Ceci est un carnet d’exemple.</b> Avec BE+, ce carnet devient le vôtre : vos tampons, vos badges et vos kilomètres, gardés dans votre compte sur tous vos appareils.</span><span class="cbd-actions"><button type="button" class="cbd-btn" data-act="decouvrir">Découvrir BE+</button>' + (o.connecte ? '' : '<button type="button" class="cbd-btn ghost" data-act="connexion">Me connecter</button>') + '</span></div>';
    h += '<div class="cbd">' + couverture(o, C) + '<div class="cbd-pages"><div class="cbd-onglets" role="tablist">' +
      vues.map(function (v) { return '<button type="button" role="tab" aria-selected="' + (st.vue === v[0]) + '" data-vue="' + v[0] + '">' + v[1] + '</button>'; }).join('') + '</div>';
    if (st.vue === 'tampons') h += tampons(C);
    else if (st.vue === 'badges') h += badges(C);
    else if (st.vue === 'journal') h += journal(C);
    else h += '<div class="cbd-cartebox"><div><svg class="cbd-carte" viewBox="0 0 590 520" role="img" aria-label="Carte du Cotentin avec les parcours et leurs escales">' + carte(C, st.sel) + '</svg><div class="cbd-legende">' +
      C.P.map(function (p) { return '<span><i style="background:' + p._c + '"></i>' + esc(p.name) + '</span>'; }).join('') + '<span><i class="pt"></i>escale tamponnée</span></div></div><div class="cbd-fiche">' + (st.sel ? fiche(o, C, st.sel) : '') + '</div></div>';
    h += '</div></div>';
    slot.innerHTML = h;
  }

  function evenements(slot) {
    var choisir = function (g) { slot._cbdEtat.sel = [g.getAttribute('data-p'), +g.getAttribute('data-i')]; rendre(slot); var n = slot.querySelector('.cbd-pt.sel'); if (n && n.focus) n.focus(); };
    slot.addEventListener('click', function (ev) {
      var t = ev.target, o = slot._cbd;
      var b = t.closest('[data-vue]'); if (b) { slot._cbdEtat.vue = b.getAttribute('data-vue'); rendre(slot); return; }
      var g = t.closest('.cbd-pt'); if (g) { choisir(g); return; }
      var ov = t.closest('[data-ouvrir]'); if (ov && o.ouvrir) { o.ouvrir(ov.getAttribute('data-ouvrir')); return; }
      var a = t.closest('[data-act]'); if (a && typeof o[a.getAttribute('data-act')] === 'function') o[a.getAttribute('data-act')]();
    });
    slot.addEventListener('keydown', function (ev) { if (ev.key !== 'Enter' && ev.key !== ' ') return; var g = ev.target.closest && ev.target.closest('.cbd-pt'); if (!g) return; ev.preventDefault(); choisir(g); });
  }

  // Appelé après chaque rendu de la page : ne redessine que si les données ont changé (garde l'onglet ouvert)
  function sync(slot, o) {
    if (!slot) return;
    var cle = JSON.stringify([o.exemple, o.prenom, o.connecte, (o.parcours || []).map(function (p) { return [p.id, p.name, (p.escales || []).map(function (e) { return [e.nom, e.lat, e.lon]; })]; }), o.exemple ? 0 : o.tampons, o.exemple ? 0 : o.sorties]);
    slot._cbd = o;
    if (!slot._cbdEtat) { slot._cbdEtat = { vue: 'carte', sel: null }; evenements(slot); }
    if (slot._cbdCle === cle && slot.firstChild) return;
    slot._cbdCle = cle; rendre(slot);
  }

  return { sync: sync, calcul: calcul };
})();
if (typeof window !== 'undefined') window.CasaCarnet = CasaCarnet;
