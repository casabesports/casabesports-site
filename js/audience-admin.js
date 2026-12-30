/*!
 * Casa Besports — Admin › Statistiques : tableau de bord de l'audience (compteurs anonymes de js/audience.js, supabase/audience.sql).
 * Chargé à la demande (CASA_LIBS.audience) quand l'administrateur ouvre l'onglet.
 *  - chiffres clés comparés à la période précédente ;
 *  - courbe des visiteurs et des articles lus par jour ;
 *  - parcours d'achat (fiche vue → panier → commande → payée) ;
 *  - articles et produits les plus performants, centres d'intérêt par discipline, rubriques, clubs, partenaires ;
 *  - appareils, profils, provenance, carte de chaleur jour × heure ;
 *  - « Analyses et recommandations » écrites à partir des chiffres.
 * Graphiques en SVG, survol ou toucher = détail, et un tableau « Voir les chiffres » sous chaque graphique.
 * Couleurs : palette validée des bilans partenaires (js/bilan-graphiques.js), ordre fixe, clair et sombre.
 */
var CasaAudienceAdmin = (function () {
  'use strict';
  var st = { part: '', periode: 30, charge: false, enCours: false, err: '', D: null, P: null, depuis: '', jusqua: '', majLe: null };
  var PERIODES = [[7, '7 jours'], [30, '30 jours'], [90, '3 mois'], [365, '12 mois']];
  var JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
  var JC = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
  var PAGES = { home: 'Accueil', live: 'Le Terrain', news: 'Actualités', article: 'Articles', videos: 'Vidéos', video: 'Vidéo', clubs: 'Clubs et disciplines', club: 'Fiches des clubs', players: 'Joueurs', player: 'Fiches des joueurs', discipline: 'Disciplines', shop: 'Boutique', product: 'Fiches produits', cart: 'Panier', order: 'Commande', offers: 'Offres et abonnements', partners: 'Partenaires', podcast: 'Podcast', account: 'Mon espace', clubhouse: 'Club House', vestiaire: 'Vestiaire', jeux: 'Jeux', culture: 'Culture', about: 'À propos', contact: 'Contact', gazette: 'La Gazette', bibliotheque: 'Bibliothèque', avis: 'Avis sur BE+', meteo: 'Météo', handisport: 'Handisport', map: 'Territoire', work: 'Casa PRO', studio: 'Rédaction', recap: 'Le récap du lundi', trophees: 'Les Trophées BE+', private: 'Mon quotidien', cv: 'CV', verifier: 'Vérifier une carte', lineup: 'Casa Line Up', ar: 'Ma compo AR' };
  var APP = { mobile: 'Téléphone', tablette: 'Tablette', ordinateur: 'Ordinateur', appli: 'Appli installée' };
  var PROF = { visiteur: 'Visiteurs', membre: 'Membres connectés', abonne: 'Abonnés BE+' };
  var SRC = { direct: 'Accès direct', google: 'Moteurs de recherche', reseaux: 'Réseaux sociaux', partage: 'Liens partagés', ambassadeur: 'Ambassadeurs BE+', interne: 'Navigation interne', autre: 'Autres sites' };
  var QP = { vue: 'Vue', fiche: 'Fiche ouverte', site: 'Clic site', appli: 'Clic appli', tel: 'Appel', itineraire: 'Itinéraire', email: 'E-mail', offre: 'Offre vue', 'offre-clic': 'Offre cliquée', presente: 'Présenté', encart: 'Encart vu' };

  // ---------- outils ----------
  function fr(n) { return Number(n || 0).toLocaleString('fr-FR'); }
  function pc(a, b) { return b ? Math.round(a / b * 100) : 0; }
  function evol(a, b) { if (!b) return a ? null : 0; return Math.round((a - b) / b * 100); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function jourDe(s) { var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function dateCourte(s) { return jourDe(s).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }); }
  function dateLongue(s) { return jourDe(s).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }); }
  function Maj(t) { t = String(t || ''); return t.charAt(0).toUpperCase() + t.slice(1); }
  function somme(arr, f) { return (arr || []).reduce(function (n, r) { return n + (f(r) ? (r.n || 0) : 0); }, 0); }
  function joliMax(m) { if (m <= 5) return 5; var p = Math.pow(10, Math.floor(Math.log10(m))), r = m / p; return (r <= 1 ? 1 : r <= 2 ? 2 : r <= 2.5 ? 2.5 : r <= 5 ? 5 : 10) * p; }
  function idA(v) { return window.CasaAudience ? window.CasaAudience.id(v) : String(v); }

  // ---------- noms lisibles (articles, produits, clubs…) ----------
  function catalogue() {
    var S = window.CasaSite, c = { article: {}, produit: {}, video: {}, club: {}, joueur: {}, discipline: {}, partenaire: {} };
    var posts = []; try { posts = S && S.posts ? S.posts() : (window.CASA_ARTICLES || []); } catch (e) { posts = window.CASA_ARTICLES || []; }
    posts.forEach(function (p) { if (p && p.id != null) c.article[idA(p.id)] = { nom: p.title || p.titre || String(p.id), sport: p.sport || p.tag || '', premium: !!p.premium }; });
    var prods = []; try { prods = (S && S.more && S.more().products) || window.CASA_PRODUITS || []; } catch (e) { prods = window.CASA_PRODUITS || []; }
    prods.forEach(function (p) { if (p && p.id != null) c.produit[idA(p.id)] = { nom: p.name || String(p.id), prix: p.price, type: p.type || p.line || '' }; });
    (window.CASA_VIDEOS || []).forEach(function (v) { if (v && v.id != null) c.video[idA(v.id)] = { nom: v.title || String(v.id), sport: v.tag || '' }; });
    (window.CASA_CLUBS || []).forEach(function (v) { if (v && v.id != null) c.club[idA(v.id)] = { nom: v.name || String(v.id), sport: v.sport || '' }; });
    (window.CASA_JOUEURS || []).forEach(function (v) { if (v && v.id != null) c.joueur[idA(v.id)] = { nom: v.name || String(v.id), sport: '' }; });
    (window.CASA_PARTENAIRES || []).forEach(function (v) { if (v && v.id != null) c.partenaire[String(v.id)] = { nom: v.name || String(v.id) }; });
    return c;
  }
  function nomDe(cat, t, id) { var x = cat[t] && cat[t][id]; return x ? x.nom : (t === 'discipline' ? Maj(String(id).replace(/[-_]/g, ' ')) : Maj(String(id).replace(/[-_]/g, ' '))); }

  // ---------- chargement ----------
  function periodeDe(n) {
    var fin = new Date(); fin.setHours(0, 0, 0, 0);
    var debut = new Date(fin); debut.setDate(debut.getDate() - (n - 1));
    var pfin = new Date(debut); pfin.setDate(pfin.getDate() - 1);
    var pdeb = new Date(pfin); pdeb.setDate(pdeb.getDate() - (n - 1));
    return { debut: iso(debut), fin: iso(fin), pdebut: iso(pdeb), pfin: iso(pfin) };
  }
  function adCharger(ctx, n) {
    if (n) st.periode = n;
    var p = periodeDe(st.periode);
    st.enCours = true; st.err = ''; st.depuis = p.debut; st.jusqua = p.fin;
    var appel = function (a, b) { return ctx.db(function (c) { return c.rpc('audience_tableau', { p_debut: a, p_fin: b }); }); };
    Promise.all([appel(p.debut, p.fin), appel(p.pdebut, p.pfin)]).then(function (r) {
      st.D = r[0] || {}; st.P = r[1] || {}; st.charge = true; st.enCours = false; st.majLe = new Date(); ctx.render();
    }, function (e) {
      var m = String((e && e.message) || e || '');
      st.err = /audience_tableau|does not exist|schema cache|PGRST202|404|function/i.test(m) ? 'sql' : m;
      st.charge = true; st.enCours = false; ctx.render();
    });
  }

  // ---------- calculs ----------
  function chiffres(D) {
    D = D || {}; var J = D.jours || [];
    var f = function (t, q) { return somme(J, function (r) { return r.t === t && (Array.isArray(q) ? q.indexOf(r.q) >= 0 : r.q === q); }); };
    var k = {
      visiteurs: f('site', ['nouveau', 'retour']), nouveaux: f('site', 'nouveau'), retours: f('site', 'retour'),
      pages: f('page', 'vue'), articles: f('article', 'vue'), lectures: f('article', 'lecture'),
      reactions: somme(J, function (r) { return r.q === 'reaction'; }), partages: somme(J, function (r) { return r.q === 'partage'; }),
      fiches: f('produit', 'vue'), panier: f('produit', 'panier'), commandes: f('produit', 'commande'), achats: f('produit', 'achat'),
      videos: f('video', 'lecture'), gazette: f('gazette', 'lecture')
    };
    k.interactions = k.reactions + k.partages + k.lectures + k.videos + k.panier;
    return k;
  }
  function parCible(D, t) {
    var m = {}; (D.cibles || []).forEach(function (r) { if (r.t !== t) return; var o = m[r.c] || (m[r.c] = { id: r.c }); o[r.q] = (o[r.q] || 0) + r.n; });
    return Object.keys(m).map(function (k) { return m[k]; });
  }
  function serieJours(D, rows, ajoute) {
    var out = [], idx = {}, d = jourDe(st.depuis), fin = jourDe(st.jusqua);
    while (d <= fin) { var s = iso(d); idx[s] = out.length; out.push({ j: s, v: 0, l: 0, p: 0 }); d.setDate(d.getDate() + 1); }
    if (rows) rows.forEach(function (r) { var i = idx[r.j]; if (i != null) ajoute(out[i], r); });
    else (D.jours || []).forEach(function (r) { var i = idx[r.j]; if (i == null) return; if (r.t === 'site') out[i].v += r.n; else if (r.t === 'article' && r.q === 'lecture') out[i].l += r.n; else if (r.t === 'produit' && r.q === 'panier') out[i].p += r.n; });
    // 12 mois : une valeur par semaine, plus lisible
    if (out.length > 120) {
      var sem = []; for (var i = 0; i < out.length; i += 7) { var b = out.slice(i, i + 7); sem.push({ j: b[0].j, fin: b[b.length - 1].j, v: b.reduce(function (n, x) { return n + x.v; }, 0), l: b.reduce(function (n, x) { return n + x.l; }, 0), p: b.reduce(function (n, x) { return n + x.p; }, 0) }); }
      return sem;
    }
    return out;
  }
  function interetsSport(D, cat) {
    var m = {};
    var add = function (sport, n, k) { sport = String(sport || '').trim(); if (!sport || /multisport/i.test(sport)) return; var s = Maj(sport); var o = m[s] || (m[s] = { nom: s, vues: 0, lectures: 0 }); o[k] += n; };
    (D.cibles || []).forEach(function (r) {
      var x = cat[r.t] && cat[r.t][r.c];
      if (r.t === 'article' && x) add(x.sport, r.n, r.q === 'lecture' ? 'lectures' : r.q === 'vue' ? 'vues' : 'x');
      else if ((r.t === 'club' || r.t === 'video') && x && r.q === 'vue') add(x.sport, r.n, 'vues');
      else if (r.t === 'discipline' && r.q === 'vue') add(String(r.c).replace(/[-_]/g, ' '), r.n, 'vues');
    });
    return Object.keys(m).map(function (k) { var o = m[k]; delete o.x; return o; }).sort(function (a, b) { return (b.vues + b.lectures) - (a.vues + a.lectures); });
  }
  function grouper(arr, cle, filtre) { var m = {}; (arr || []).forEach(function (r) { if (filtre && !filtre(r)) return; m[r[cle]] = (m[r[cle]] || 0) + r.n; }); return m; }

  // ---------- dessins SVG ----------
  function svgOuvre(W, H, label) { return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="' + H + '" role="img" aria-label="' + esc(label) + '" preserveAspectRatio="none" style="display:block;max-width:100%">'; }
  // Courbe : visiteurs (trait plein) et articles lus (2e série), moyenne de la période précédente en pointillés
  function courbe(W, serie, moyAvant, tipDe, titre) {
    var H = W < 520 ? 220 : 270, L = 42, R = 14, T = 20, B = 30, n = serie.length;
    var max = joliMax(Math.max.apply(null, serie.map(function (d) { return Math.max(d.v, d.l); }).concat([moyAvant || 0, 1])));
    var x = function (i) { return L + (n > 1 ? i * (W - L - R) / (n - 1) : (W - L - R) / 2); }, y = function (v) { return T + (H - T - B) * (1 - v / max); };
    var s = svgOuvre(W, H, (titre || 'Visiteurs et articles lus') + ' par ' + (serie[0] && serie[0].fin ? 'semaine' : 'jour'));
    for (var g = 0; g <= 4; g++) { var v = max * g / 4, yy = y(v); s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + yy + '" y2="' + yy + '" class="' + (g ? 'au-grid' : 'au-axe') + '"/><text x="' + (L - 8) + '" y="' + (yy + 4) + '" text-anchor="end" class="au-tick">' + fr(Math.round(v)) + '</text>'; }
    var pas = Math.max(1, Math.ceil(n / (W < 520 ? 4 : 7)));
    serie.forEach(function (d, i) { if (i === 0 || i === n - 1 || (i % pas === 0 && n - 1 - i >= pas * 0.8)) s += '<text x="' + x(i) + '" y="' + (H - 9) + '" text-anchor="' + (i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle') + '" class="au-tick">' + esc(dateCourte(d.j)) + '</text>'; });
    if (moyAvant) { var ym = y(moyAvant); s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + ym + '" y2="' + ym + '" class="au-ref"/><text x="' + (W - R) + '" y="' + (ym - 6) + '" text-anchor="end" class="au-reft">' + (W < 520 ? 'moy. avant : ' : 'moyenne période précédente : ') + fr(Math.round(moyAvant)) + '</text>'; }
    var pts = function (k) { return serie.map(function (d, i) { return x(i).toFixed(1) + ',' + y(d[k]).toFixed(1); }).join(' '); };
    s += '<polygon points="' + L + ',' + y(0) + ' ' + pts('v') + ' ' + x(n - 1) + ',' + y(0) + '" class="au-aire"/>';
    s += '<polyline points="' + pts('l') + '" class="au-l2"/><polyline points="' + pts('v') + '" class="au-l1"/>';
    var top = 0; serie.forEach(function (d, i) { if (d.v > serie[top].v) top = i; });
    if (serie[top] && serie[top].v) s += '<circle cx="' + x(top) + '" cy="' + y(serie[top].v) + '" r="4.5" class="au-pt"/><text x="' + Math.min(W - R - 30, Math.max(L + 30, x(top))) + '" y="' + (y(serie[top].v) - 10) + '" text-anchor="middle" class="au-val">pic : ' + fr(serie[top].v) + '</text>';
    s += '<line class="au-croix" x1="0" x2="0" y1="' + T + '" y2="' + (H - B) + '" style="display:none"/>';
    var lw = n > 1 ? (W - L - R) / (n - 1) : W - L - R;
    serie.forEach(function (d, i) {
      var tip = tipDe ? '<b>' + esc(d.fin ? 'Semaine du ' + dateCourte(d.j) : Maj(dateLongue(d.j))) + '</b><br>' + tipDe(d) : '<b>' + esc(d.fin ? 'Semaine du ' + dateCourte(d.j) : Maj(dateLongue(d.j))) + '</b><br>' + fr(d.v) + ' visiteur' + (d.v > 1 ? 's' : '') + '<br>' + fr(d.l) + ' article' + (d.l > 1 ? 's' : '') + ' lu' + (d.l > 1 ? 's' : '') + '<br>' + fr(d.p) + ' ajout' + (d.p > 1 ? 's' : '') + ' au panier';
      s += '<rect x="' + (x(i) - lw / 2) + '" y="' + T + '" width="' + lw + '" height="' + (H - T - B) + '" fill="transparent" data-tip="' + esc(tip) + '" data-cx="' + x(i) + '"/>';
    });
    return s + '</svg>';
  }
  // Barres horizontales : [{nom, n, tip, sous}] ; une seule couleur (magnitude), valeur écrite au bout
  function barres(W, rows, cls) {
    if (!rows.length) return '<p class="au-vide">Pas encore de données sur la période.</p>';
    var lab = W < 420 ? 124 : 200, R = 52, h = 26, gap = 8, H = rows.length * (h + gap) + 4, max = Math.max.apply(null, rows.map(function (r) { return r.n; }).concat([1]));
    var s = svgOuvre(W, H, rows.map(function (r) { return r.nom + ' ' + r.n; }).join(', '));
    rows.forEach(function (r, i) {
      var yy = i * (h + gap) + 2, w = Math.max(3, (W - lab - R) * r.n / max), nom = r.nom.length > (W < 420 ? 15 : 24) ? r.nom.slice(0, W < 420 ? 14 : 23).trim() + '…' : r.nom;
      s += '<text x="' + (lab - 10) + '" y="' + (yy + h / 2 + 4) + '" text-anchor="end" class="au-lab">' + esc(nom) + '</text>';
      s += '<path d="M' + lab + ',' + yy + 'h' + (w - 4) + 'a4,4 0 0 1 4,4v' + (h - 8) + 'a4,4 0 0 1 -4,4h-' + (w - 4) + 'z" class="' + (cls || 'au-b1') + '" data-tip="' + esc(r.tip || ('<b>' + esc(r.nom) + '</b><br>' + fr(r.n))) + '"/>';
      s += '<text x="' + (lab + w + 6) + '" y="' + (yy + h / 2 + 4) + '" class="au-val">' + esc(r.lib || fr(r.n)) + '</text>';
    });
    return s + '</svg>';
  }
  // Anneau : parts (≤ 4 catégories), couleurs en ordre fixe, étiquettes directes
  function anneau(W, parts, titre) {
    var tot = parts.reduce(function (n, p) { return n + p.n; }, 0);
    if (!tot) return '<p class="au-vide">Pas encore de données sur la période.</p>';
    var H = 200, cx = 100, cy = 100, r = 84, ep = 26, a0 = -Math.PI / 2, s = svgOuvre(Math.max(W, 260), H, titre);
    parts.forEach(function (p) {
      if (!p.n) return;
      var a1 = a0 + Math.PI * 2 * p.n / tot - (parts.filter(function (q) { return q.n; }).length > 1 ? 0.025 : 0), grand = a1 - a0 > Math.PI ? 1 : 0;
      var P = function (a, rr) { return (cx + rr * Math.cos(a)).toFixed(2) + ',' + (cy + rr * Math.sin(a)).toFixed(2); };
      var d = p.n === tot ? 'M' + (cx - r) + ',' + cy + 'a' + r + ',' + r + ' 0 1 0 ' + 2 * r + ',0a' + r + ',' + r + ' 0 1 0 -' + 2 * r + ',0zM' + (cx - r + ep) + ',' + cy + 'a' + (r - ep) + ',' + (r - ep) + ' 0 1 1 ' + 2 * (r - ep) + ',0a' + (r - ep) + ',' + (r - ep) + ' 0 1 1 -' + 2 * (r - ep) + ',0z'
        : 'M' + P(a0, r) + 'A' + r + ',' + r + ' 0 ' + grand + ' 1 ' + P(a1, r) + 'L' + P(a1, r - ep) + 'A' + (r - ep) + ',' + (r - ep) + ' 0 ' + grand + ' 0 ' + P(a0, r - ep) + 'z';
      s += '<path d="' + d + '" class="' + p.cls + '" fill-rule="evenodd" data-tip="' + esc('<b>' + esc(p.nom) + '</b><br>' + fr(p.n) + ' · ' + pc(p.n, tot) + ' %') + '"/>';
      a0 = a0 + Math.PI * 2 * p.n / tot;
    });
    s += '<text x="' + cx + '" y="' + (cy - 2) + '" text-anchor="middle" class="au-big">' + fr(tot) + '</text><text x="' + cx + '" y="' + (cy + 16) + '" text-anchor="middle" class="au-tick">au total</text>';
    var lx = 212; parts.forEach(function (p, i) {
      var yy = 42 + i * 34;
      s += '<rect x="' + lx + '" y="' + (yy - 10) + '" width="12" height="12" rx="3" class="' + p.cls + '"/><text x="' + (lx + 20) + '" y="' + yy + '" class="au-lab" text-anchor="start">' + esc(p.nom) + '</text><text x="' + (lx + 20) + '" y="' + (yy + 15) + '" class="au-tick" text-anchor="start">' + pc(p.n, tot) + ' % · ' + fr(p.n) + '</text>';
    });
    return s + '</svg>';
  }
  // Carte de chaleur jour × heure : une seule teinte, du clair au foncé
  function chaleur(W, heures) {
    var m = {}, max = 1; (heures || []).forEach(function (r) { var k = r.d + ':' + r.h; m[k] = (m[k] || 0) + r.n; if (m[k] > max) max = m[k]; });
    var h0 = W < 520 ? 6 : 0, L = 38, T = 18, cw = (W - L - 4) / (24 - h0), ch = W < 520 ? 20 : 24, H = T + 7 * ch + 4, s = svgOuvre(W, H, 'Visites selon le jour et l’heure');
    for (var h = h0; h < 24; h += 3) s += '<text x="' + (L + (h - h0) * cw + cw / 2) + '" y="12" text-anchor="middle" class="au-tick">' + h + ' h</text>';
    for (var d = 1; d <= 7; d++) {
      s += '<text x="' + (L - 6) + '" y="' + (T + (d - 1) * ch + ch / 2 + 4) + '" text-anchor="end" class="au-tick">' + JC[d - 1] + '</text>';
      for (h = h0; h < 24; h++) {
        var n = m[d + ':' + h] || 0, o = n ? (0.2 + 0.8 * n / max) : 0;
        s += '<rect x="' + (L + (h - h0) * cw + 1) + '" y="' + (T + (d - 1) * ch + 1) + '" width="' + Math.max(1, cw - 2) + '" height="' + (ch - 2) + '" rx="3" class="' + (n ? 'au-hm' : 'au-hm0') + '"' + (n ? ' style="fill-opacity:' + o.toFixed(3) + '"' : '') + ' data-tip="' + esc('<b>' + Maj(JOURS[d - 1]) + ', ' + h + ' h – ' + (h + 1) + ' h</b><br>' + fr(n) + ' visite' + (n > 1 ? 's' : '')) + '"/>';
      }
    }
    return s + '</svg>';
  }
  function tableau(titre, tetes, lignes) {
    return '<details class="au-det"><summary>Voir les chiffres</summary><table class="au-tab"><caption>' + esc(titre) + '</caption><thead><tr>' + tetes.map(function (t, i) { return '<th' + (i ? ' class="n"' : '') + '>' + esc(t) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      (lignes.length ? lignes.map(function (l) { return '<tr>' + l.map(function (v, i) { return '<td' + (i ? ' class="n"' : '') + '>' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('') : '<tr><td colspan="' + tetes.length + '">Aucune donnée.</td></tr>') + '</tbody></table></details>';
  }

  // ---------- analyses écrites à partir des chiffres ----------
  function analyses(D, P, k, kp, cat) {
    var out = [];
    var add = function (tag, titre, texte, poids) { out.push({ tag: tag, titre: titre, texte: texte, poids: poids || 0 }); };
    if (!k.visiteurs && !k.pages) return out;
    var ev = evol(k.visiteurs, kp.visiteurs);
    if (ev != null && kp.visiteurs >= 5 && Math.abs(ev) >= 10) add('Audience', ev > 0 ? 'L’audience progresse de ' + ev + ' %' : 'L’audience recule de ' + Math.abs(ev) + ' %', ev > 0 ? fr(k.visiteurs) + ' visiteurs contre ' + fr(kp.visiteurs) + ' sur la période précédente. Gardez le rythme de publication qui a provoqué cette hausse et relayez les contenus qui marchent sur les réseaux.' : fr(k.visiteurs) + ' visiteurs contre ' + fr(kp.visiteurs) + ' avant. Publiez au moins un contenu fort par semaine (résultats du week-end, portrait, vidéo) et partagez-le aux heures de pointe indiquées ci-dessous.', 90);
    // Meilleur moment
    var hm = {}, best = null; (D.heures || []).forEach(function (r) { var kk = r.d + ':' + r.h; hm[kk] = (hm[kk] || 0) + r.n; if (!best || hm[kk] > hm[best]) best = kk; });
    var parJour = grouper(D.heures, 'd'), bj = Object.keys(parJour).sort(function (a, b) { return parJour[b] - parJour[a]; })[0];
    if (best && k.visiteurs >= 10) { var bd = +best.split(':')[0], bh = +best.split(':')[1]; add('Publier', 'Le meilleur moment pour publier : ' + JOURS[bd - 1] + ' vers ' + bh + ' h', 'C’est le créneau où vos visiteurs sont les plus nombreux' + (bj ? ', et le ' + JOURS[bj - 1] + ' est le jour le plus fréquenté' : '') + '. Programmez vos articles, la Gazette et vos posts Instagram juste avant (vers ' + (bh ? bh - 1 : 23) + ' h 30).', 80); }
    // Disciplines
    var sp = interetsSport(D, cat);
    if (sp.length) add('Contenus', sp[0].nom + ' est la discipline qui attire le plus', fr(sp[0].vues + sp[0].lectures) + ' consultations et lectures' + (sp[1] ? ', devant ' + sp[1].nom + (sp[2] ? ' et ' + sp[2].nom : '') : '') + '. Donnez-lui plus de place (résultats, portraits, vidéos) et proposez des avantages partenaires liés à cette discipline.' + (sp.length > 3 ? ' Les disciplines en bas du classement méritent un format court et régulier pour fidéliser leur public.' : ''), 70);
    // Articles
    var arts = parCible(D, 'article').filter(function (a) { return (a.vue || 0) >= 1; });
    arts.sort(function (a, b) { return (b.vue || 0) - (a.vue || 0); });
    if (arts.length) {
      var t = arts[0]; add('Contenus', 'L’article le plus lu : « ' + nomDe(cat, 'article', t.id) + ' »', fr(t.vue) + ' lecteurs, ' + pc(t.lecture || 0, t.vue) + ' % l’ont lu jusqu’au bout' + (t.partage ? ', ' + fr(t.partage) + ' partage' + (t.partage > 1 ? 's' : '') : '') + '. Faites-en une suite ou un format régulier, et mettez-le à la une.', 60);
      var faible = arts.filter(function (a) { return a.vue >= 10 && pc(a.lecture || 0, a.vue) < 25; })[0];
      if (faible) add('Contenus', 'Titre accrocheur, lecture qui décroche : « ' + nomDe(cat, 'article', faible.id) + ' »', fr(faible.vue) + ' ouvertures mais seulement ' + pc(faible.lecture || 0, faible.vue) + ' % de lecture complète. Raccourcissez l’article, ajoutez des intertitres, une photo ou une carte de statistiques dans le texte.', 55);
    }
    if (k.articles >= 10) { var tl = pc(k.lectures, k.articles); add('Contenus', 'Taux de lecture complète : ' + tl + ' %', tl >= 50 ? 'Très bon niveau : vos lecteurs vont au bout. Vous pouvez proposer plus d’articles réservés aux abonnés BE+.' : tl >= 30 ? 'Niveau correct. Le résumé en tête d’article et l’écoute audio aident à garder les lecteurs.' : 'Les lecteurs quittent souvent avant la fin. Visez des articles plus courts (3 à 4 paragraphes) avec une photo dès le début.', 40); }
    // Boutique
    var prods = parCible(D, 'produit').filter(function (p) { return (p.vue || 0) >= 1; });
    if (k.fiches >= 5) {
      var conv = pc(k.panier, k.fiches);
      add('Boutique', 'Parcours d’achat : ' + conv + ' % des fiches vues finissent dans le panier', fr(k.fiches) + ' fiches produit consultées, ' + fr(k.panier) + ' ajouts au panier, ' + fr(k.achats) + ' commande' + (k.achats > 1 ? 's' : '') + ' payée' + (k.achats > 1 ? 's' : '') + '.' + (k.panier && pc(k.achats, k.panier) < 30 ? ' Beaucoup de paniers ne vont pas jusqu’au paiement : rappelez la livraison offerte et le retrait gratuit chez Cherwood, et simplifiez le choix de taille.' : ''), 75);
      var regarde = prods.filter(function (p) { return p.vue >= 8 && pc(p.panier || 0, p.vue) < 5; }).sort(function (a, b) { return b.vue - a.vue; })[0];
      if (regarde) add('Boutique', '« ' + nomDe(cat, 'produit', regarde.id) + ' » est très regardé mais peu ajouté', fr(regarde.vue) + ' fiches vues pour ' + fr(regarde.panier || 0) + ' ajout' + ((regarde.panier || 0) > 1 ? 's' : '') + '. Le produit plaît : testez une meilleure photo portée, un guide des tailles ou une offre de lancement.', 65);
      var star = prods.filter(function (p) { return p.vue >= 3 && (p.panier || 0) > 0; }).sort(function (a, b) { return pc(b.panier, b.vue) - pc(a.panier, a.vue); })[0];
      if (star) add('Boutique', 'À mettre en avant : « ' + nomDe(cat, 'produit', star.id) + ' »', pc(star.panier, star.vue) + ' % de ceux qui l’ont vu l’ont ajouté au panier. Placez-le en tête de la boutique, dans la Gazette et dans les posts.', 50);
    }
    // Appareils
    var ap = grouper(D.appareils, 'a', function (r) { return r.t === 'site'; }), totA = Object.keys(ap).reduce(function (n, a) { return n + ap[a]; }, 0), mob = (ap.mobile || 0) + (ap.appli || 0);
    if (totA >= 10) add('Audience', pc(mob, totA) + ' % des visites se font sur téléphone', (pc(mob, totA) >= 60 ? 'Votre public est d’abord mobile : photos verticales, titres courts et vidéos au format 9:16 sont à privilégier.' : 'L’ordinateur reste important : soignez les grandes photos et les articles longs en pleine largeur.') + (ap.appli ? ' ' + fr(ap.appli) + ' visites viennent de l’appli installée.' : ' Invitez vos lecteurs à installer l’appli BE+ (bouton « Télécharger l’application »).'), 45);
    // Fidélité
    if (k.visiteurs >= 10) { var fid = pc(k.retours, k.visiteurs); add('Fidéliser', fid + ' % de vos visiteurs reviennent', fid >= 50 ? 'Une communauté fidèle s’installe : c’est le bon moment pour proposer l’abonnement BE+ et les notifications.' : 'Beaucoup de nouveaux visiteurs, peu de retours : proposez les notifications, le récap du lundi et la Gazette pour les faire revenir.', 58); }
    // Profils
    var pr = grouper(D.profils, 'p', function (r) { return r.t === 'site'; }), totP = (pr.visiteur || 0) + (pr.membre || 0) + (pr.abonne || 0);
    if (totP >= 10) add('Fidéliser', pc(pr.abonne || 0, totP) + ' % des visites viennent d’abonnés BE+', fr(pr.visiteur || 0) + ' visites de personnes non connectées : une invitation à créer un compte (gratuit) en fin d’article et un essai BE+ peuvent transformer ces lecteurs en abonnés.', 52);
    // Provenance
    var sr = grouper(D.sources, 's'), totS = Object.keys(sr).reduce(function (n, a) { return n + sr[a]; }, 0);
    if (totS >= 10) { var soc = pc((sr.reseaux || 0) + (sr.partage || 0), totS); add('Audience', soc + ' % des visiteurs arrivent par les réseaux et les liens partagés', soc >= 30 ? 'Les réseaux sont votre moteur : continuez à publier chaque contenu avec son lien direct.' : 'Les réseaux pèsent peu : ajoutez le lien de chaque article dans vos stories et demandez aux clubs de partager.' + ((sr.google || 0) ? '' : ' Aucun visiteur ne vient encore des moteurs de recherche : la bascule sur casabesports.fr aidera.'), 35); }
    // Partenaires
    var pa = {}; (D.partenaires || []).forEach(function (r) { var o = pa[r.c] || (pa[r.c] = { vue: 0, clic: 0 }); if (r.q === 'vue' || r.q === 'fiche') o.vue += r.n; else if (r.q !== 'presente' && r.q !== 'encart' && r.q !== 'offre') o.clic += r.n; });
    var pk = Object.keys(pa).sort(function (a, b) { return (pa[b].vue + pa[b].clic * 5) - (pa[a].vue + pa[a].clic * 5); });
    if (pk.length) add('Partenaires', nomDe(cat, 'partenaire', pk[0]) + ' est le partenaire le plus vu', fr(pa[pk[0]].vue) + ' affichages et ' + fr(pa[pk[0]].clic) + ' clics (site, appel, itinéraire). Un argument concret pour le bilan mensuel et le renouvellement de son pack.', 30);
    return out.sort(function (a, b) { return b.poids - a.poids; });
  }

  // ---------- détail d'un partenaire : quoi, où, quand, et par quel public ----------
  var PQ = [['vue', 'Logo vu'], ['fiche', 'Fiche ouverte'], ['site', 'Clic vers le site'], ['appli', 'Clic vers l’appli'], ['tel', 'Appel'], ['itineraire', 'Itinéraire'], ['email', 'E-mail'], ['offre', 'Offre vue'], ['offre-clic', 'Offre cliquée'], ['action', 'Bouton d’action'], ['demande', 'Demande envoyée'], ['presente', '« Présenté par » vu'], ['encart', 'Encart publicitaire vu']];
  var PA = { vue: 'Logo vu', fiche: 'Fiche ouverte', clic: 'Clics (site, appli, offre, bouton)', appel: 'Appels', itineraire: 'Itinéraires', contact: 'E-mails et demandes', offre: 'Offres vues' };
  function ouDe(src, cat) {
    src = String(src || '');
    if (!src) return 'Autre emplacement';
    var m = src.match(/^club:(.+)$/); if (m) return 'Page du club ' + nomDe(cat, 'club', m[1]);
    m = src.match(/^sport:(.+)$/); if (m) return 'Discipline ' + Maj(m[1]);
    return ({ partenaires: 'Page Partenaires', tableau: 'Tableau des logos', complete: 'Fiche complète', article: 'Articles', gazette: 'La Gazette', direct: 'Le Direct', accueil: 'Accueil', annonce: 'Fenêtre d’annonce', boutique: 'Boutique' })[src] || Maj(src.replace(/[-_:]/g, ' '));
  }
  function listePart(D, cat) {
    var m = {}; (window.CASA_PARTENAIRES || []).forEach(function (p) { if (p && p.id) m[p.id] = 0; });
    (D.partenaires || []).forEach(function (r) { m[r.c] = (m[r.c] || 0) + r.n; });
    return Object.keys(m).sort(function (a, b) { return (m[b] - m[a]) || nomDe(cat, 'partenaire', a).localeCompare(nomDe(cat, 'partenaire', b), 'fr'); });
  }
  function partDetail(D, cat) {
    var ids = listePart(D, cat), out = { html: '', dessins: {} };
    if (!ids.length) return out;
    if (!st.part || ids.indexOf(st.part) < 0) st.part = ids[0];
    var id = st.part, nom = nomDe(cat, 'partenaire', id);
    var q = {}; (D.partenaires || []).forEach(function (r) { if (r.c === id) q[r.q] = (q[r.q] || 0) + r.n; });
    var vus = (q.vue || 0) + (q.presente || 0) + (q.encart || 0), clics = (q.site || 0) + (q.appli || 0) + (q['offre-clic'] || 0) + (q.action || 0), contacts = (q.tel || 0) + (q.email || 0) + (q.itineraire || 0) + (q.demande || 0);
    var prof = {}, profQ = {}; (D.partProfils || []).forEach(function (r) { if (r.c !== id) return; if (r.q === 'vue') prof[r.p] = (prof[r.p] || 0) + r.n; var o = profQ[r.q] || (profQ[r.q] = {}); o[r.p] = (o[r.p] || 0) + r.n; });
    var app = {}; (D.partAppareils || []).forEach(function (r) { if (r.c === id) app[r.a] = (app[r.a] || 0) + r.n; });
    var srcs = {}; (D.partSources || []).forEach(function (r) { if (r.c === id) srcs[r.s] = (srcs[r.s] || 0) + r.n; });
    var ou = {}; (D.partOu || []).forEach(function (r) { if (r.c === id && (r.q === 'vue' || r.q === 'fiche' || r.q === 'presente' || r.q === 'encart')) { var l = ouDe(r.s, cat); ou[l] = (ou[l] || 0) + r.n; } });
    var hres = {}; (D.partHeures || []).forEach(function (r) { if (r.c === id) hres[r.h] = (hres[r.h] || 0) + r.n; });
    var serie = serieJours(D, (D.partJours || []).filter(function (r) { return r.c === id; }), function (o, r) { if (r.q === 'vue' || r.q === 'presente' || r.q === 'encart' || r.q === 'fiche') o.v += r.n; else if (r.q !== 'offre') o.l += r.n; });
    var aPublic = Object.keys(prof).length > 0;
    var h = '<div class="au-sec" id="au-part">Le détail d’un partenaire</div>';
    h += '<div class="au-chips" role="group" aria-label="Choisir un partenaire">' + ids.map(function (p) { return '<button type="button" class="au-chip" data-part="' + esc(p) + '" aria-pressed="' + (p === id) + '">' + esc(nomDe(cat, 'partenaire', p)) + '</button>'; }).join('') + '</div>';
    var kpi = function (l, n, d) { return '<div class="au-kpi"><div class="au-kpi-l">' + esc(l) + '</div><div class="au-kpi-n">' + fr(n) + '</div>' + (d ? '<div class="au-kpi-d">' + d + '</div>' : '') + '</div>'; };
    h += '<div class="au-grille"><section class="au-carte au-large"><h2 class="au-t">' + esc(nom) + '</h2><p class="au-s">Ce que le public a vu et fait de ' + esc(nom) + ' du ' + esc(dateCourte(st.depuis)) + ' au ' + esc(dateCourte(st.jusqua)).replace(/\.$/, '') + '.</p>' +
      '<div class="au-kpis">' + kpi('Vu', vus, 'logo, « présenté par », encarts') + kpi('Fiche ouverte', q.fiche || 0, pc(q.fiche || 0, vus) + ' % de ceux qui l’ont vu') + kpi('Clics', clics, 'site, appli, offres, boutons') + kpi('Contacts', contacts, fr(q.tel || 0) + ' appels · ' + fr(q.itineraire || 0) + ' itinéraires') + '</div>' +
      '<div class="au-leg"><span><i style="background:var(--au-c1)"></i>Vu (logo, fiche, encart)</span><span><i style="background:var(--au-c2)"></i>Clics et contacts</span></div><div class="au-g" data-g="p-courbe"></div>' +
      tableau('Ce qui a été fait', ['Action', 'Nombre', 'Visiteurs', 'Membres', 'Abonnés BE+'], PQ.filter(function (x) { return q[x[0]]; }).map(function (x) { var aq = { vue: 'vue', presente: 'vue', encart: 'vue', fiche: 'fiche', site: 'clic', appli: 'clic', 'offre-clic': 'clic', action: 'clic', tel: 'appel', itineraire: 'itineraire', email: 'contact', demande: 'contact', offre: 'offre' }[x[0]], o = profQ[aq] || {}; return [x[1], fr(q[x[0]]), fr(o.visiteur || 0), fr(o.membre || 0), fr(o.abonne || 0)]; })) +
      '<div class="au-bar" style="margin:.7rem 0 0"><button type="button" class="cba-btn" data-act="csv-part">Exporter le détail de ' + esc(nom) + '</button></div></section>';
    h += '<section class="au-carte"><h2 class="au-t">Où on l’a vu</h2><p class="au-s">Emplacements où son logo ou sa fiche ont été affichés.</p><div class="au-g" data-g="p-ou"></div></section>';
    h += '<section class="au-carte"><h2 class="au-t">Qui l’a vu</h2><p class="au-s">Personnes qui ont vu son logo : visiteurs, membres connectés, abonnés BE+.</p>' + (aPublic ? '<div class="au-g" data-g="p-qui"></div>' + tableau('Qui a fait quoi', ['Action', 'Visiteurs', 'Membres', 'Abonnés BE+'], Object.keys(PA).filter(function (k) { return profQ[k]; }).map(function (k) { var o = profQ[k]; return [PA[k], fr(o.visiteur || 0), fr(o.membre || 0), fr(o.abonne || 0)]; })) : '<p class="au-vide">Le détail par public démarre dès que vous relancez supabase/audience.sql (mise à jour du 30 décembre), puis aux prochaines visites.</p>') + '</section>';
    h += '<section class="au-carte"><h2 class="au-t">Sur quel appareil ?</h2><p class="au-s">Téléphone, ordinateur, appli installée ou tablette.</p>' + (aPublic ? '<div class="au-g" data-g="p-app"></div>' : '<p class="au-vide">Pas encore de données sur la période.</p>') + '</section>';
    h += '<section class="au-carte"><h2 class="au-t">D’où venaient-ils ?</h2><p class="au-s">Provenance des personnes qui l’ont vu.</p>' + (aPublic ? '<div class="au-g" data-g="p-src"></div>' : '<p class="au-vide">Pas encore de données sur la période.</p>') + '</section>';
    h += '</div><p class="au-priv">Le public est compté par profil (visiteur, membre connecté, abonné BE+), jamais par nom : on sait quel type de public a vu le partenaire, pas qui personnellement.</p>';
    out.html = h;
    out.dessins = {
      'p-courbe': function (W) { return courbe(W, serie, 0, function (d) { return fr(d.v) + ' vu' + (d.v > 1 ? 's' : '') + '<br>' + fr(d.l) + ' clic' + (d.l > 1 ? 's' : '') + ' ou contact' + (d.l > 1 ? 's' : ''); }, 'Vues et clics de ' + nom); },
      'p-ou': function (W) { return barres(W, Object.keys(ou).map(function (l) { return { nom: l, n: ou[l] }; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 8)); },
      'p-qui': function (W) { return anneau(W, [{ nom: 'Visiteurs', n: prof.visiteur || 0, cls: 'au-b1' }, { nom: 'Membres', n: prof.membre || 0, cls: 'au-b2' }, { nom: 'Abonnés BE+', n: prof.abonne || 0, cls: 'au-b3' }], 'Public de ' + nom); },
      'p-app': function (W) { return anneau(W, [{ nom: 'Téléphone', n: app.mobile || 0, cls: 'au-b1' }, { nom: 'Ordinateur', n: app.ordinateur || 0, cls: 'au-b2' }, { nom: 'Appli installée', n: app.appli || 0, cls: 'au-b3' }, { nom: 'Tablette', n: app.tablette || 0, cls: 'au-b4' }], 'Appareils'); },
      'p-src': function (W) { var tot = Object.keys(srcs).reduce(function (n, a) { return n + srcs[a]; }, 0); return barres(W, Object.keys(SRC).filter(function (a) { return srcs[a]; }).map(function (a) { return { nom: SRC[a], n: srcs[a], lib: pc(srcs[a], tot) + ' %' }; }).sort(function (a, b) { return b.n - a.n; })); }
    };
    return out;
  }
  function exporterPart() {
    var D = st.D || {}, cat = catalogue(), id = st.part, lignes = [['partenaire', 'mesure', 'detail', 'nombre']];
    (D.partenaires || []).forEach(function (r) { if (r.c === id) lignes.push([nomDe(cat, 'partenaire', id), QP[r.q] || r.q, 'total', r.n]); });
    (D.partOu || []).forEach(function (r) { if (r.c === id) lignes.push([nomDe(cat, 'partenaire', id), QP[r.q] || r.q, ouDe(r.s, cat), r.n]); });
    (D.partJours || []).forEach(function (r) { if (r.c === id) lignes.push([nomDe(cat, 'partenaire', id), QP[r.q] || r.q, r.j, r.n]); });
    (D.partProfils || []).forEach(function (r) { if (r.c === id) lignes.push([nomDe(cat, 'partenaire', id), PA[r.q] || r.q, PROF[r.p] || r.p, r.n]); });
    (D.partAppareils || []).forEach(function (r) { if (r.c === id) lignes.push([nomDe(cat, 'partenaire', id), 'appareil', APP[r.a] || r.a, r.n]); });
    (D.partSources || []).forEach(function (r) { if (r.c === id) lignes.push([nomDe(cat, 'partenaire', id), 'provenance', SRC[r.s] || r.s, r.n]); });
    telecharger(lignes, 'statistiques-' + id + '-' + st.depuis + '-au-' + st.jusqua + '.csv');
  }
  function telecharger(lignes, nom) {
    var csv = '\ufeff' + lignes.map(function (l) { return l.map(function (v) { v = String(v == null ? '' : v); return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(';'); }).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = nom;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  // ---------- export ----------
  function exporter() {
    var D = st.D || {}, cat = catalogue(), lignes = [['type', 'element', 'nom', 'mesure', 'nombre']];
    (D.cibles || []).forEach(function (r) { lignes.push([r.t, r.c, nomDe(cat, r.t, r.c), r.q, r.n]); });
    (D.jours || []).forEach(function (r) { lignes.push(['jour:' + r.t, r.j, '', r.q, r.n]); });
    (D.appareils || []).forEach(function (r) { lignes.push(['appareil:' + r.t, r.a, APP[r.a] || r.a, r.q, r.n]); });
    (D.sources || []).forEach(function (r) { lignes.push(['provenance', r.s, SRC[r.s] || r.s, r.q, r.n]); });
    var csv = '\ufeff' + lignes.map(function (l) { return l.map(function (v) { v = String(v == null ? '' : v); return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(';'); }).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = 'statistiques-be-plus-' + st.depuis + '-au-' + st.jusqua + '.csv';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  // ---------- page ----------
  var CSS = '' +
    // L'espace admin est toujours sur fond bleu nuit vitré (be-glass) : couleurs de la palette validée en version sombre
    '#au{--au-c1:#338ced;--au-c2:#e76624;--au-c3:#00a888;--au-c4:#d28e05;--au-seq:#6aabf1;--au-ink:var(--ink,#fff);--au-txt2:var(--muted,#c0d3de);--au-grid:rgba(192,211,222,.2);--au-axe:rgba(192,211,222,.5);--au-surf:var(--surface,#0b213766);--au-ring:#0e2a44;--au-or:#f2b33d;font-variant-numeric:tabular-nums}' +
    '#au .au-bar{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;margin:.2rem 0 1rem}' +
    '#au .au-per{display:inline-flex;border:1.5px solid var(--line-2,rgba(255,255,255,.3))}' +
    '#au .au-per button{border:0;background:transparent;color:var(--au-ink);font-family:inherit;font-size:13px;font-weight:700;line-height:1;padding:.6rem .8rem;cursor:pointer;min-height:40px}' +
    '#au .au-per button[aria-pressed=true]{background:var(--au-or);color:#10283a}' +
    '#au .au-maj{font-size:12.5px;color:var(--au-txt2);margin-left:auto}' +
    '#au .au-kpis{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:.7rem;margin:0 0 1.2rem}' +
    '#au .au-kpi{background:var(--au-surf);border:1px solid var(--line,rgba(0,0,0,.1));padding:.85rem .9rem .8rem;position:relative}' +
    '#au .au-kpi::before{content:"";position:absolute;left:0;top:0;width:28px;height:2px;background:var(--au-or)}' +
    '#au .au-kpi-l{font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--au-txt2)}' +
    '#au .au-kpi-n{font-family:var(--cf,inherit);font-size:30px;font-weight:800;line-height:1.1;margin:.3rem 0 .15rem;color:var(--au-ink)}' +
    '#au .au-kpi-d{font-size:12.5px;color:var(--au-txt2)}#au .au-up{color:#53c556;font-weight:700}#au .au-down{color:#f18a59;font-weight:700}' +
    '#au .au-grille{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}' +
    '@media (max-width:900px){#au .au-grille{grid-template-columns:minmax(0,1fr)}}' +
    '#au .au-carte{background:var(--au-surf);border:1px solid var(--line,rgba(0,0,0,.1));padding:1rem 1rem .8rem;min-width:0}' +
    '#au .au-large{grid-column:1/-1}' +
    '#au .au-t{font-family:var(--cf,inherit);font-size:18px;font-weight:800;margin:0 0 .15rem;color:var(--au-ink)}' +
    '#au .au-s{font-size:13px;color:var(--au-txt2);margin:0 0 .7rem}' +
    '#au .au-leg{display:flex;flex-wrap:wrap;gap:.9rem;font-size:12.5px;color:var(--au-txt2);margin:-.3rem 0 .5rem}#au .au-leg i{display:inline-block;width:14px;height:3px;border-radius:2px;vertical-align:middle;margin-right:.35rem}' +
    '#au .au-g{width:100%;min-height:60px;position:relative}' +
    '#au svg text{font-family:inherit}#au .au-tick{font-size:11px;fill:var(--au-txt2)}#au .au-lab{font-size:12.5px;fill:var(--text,var(--au-ink))}#au .au-val{font-size:12px;font-weight:700;fill:var(--text,var(--au-ink))}#au .au-big{font-size:24px;font-weight:800;fill:var(--au-ink)}' +
    '#au .au-grid{stroke:var(--au-grid);stroke-width:1}#au .au-axe{stroke:var(--au-axe);stroke-width:1}#au .au-ref{stroke:var(--au-txt2);stroke-width:1.2;stroke-dasharray:4 4}#au .au-reft{font-size:11px;fill:var(--au-txt2)}' +
    '#au .au-l1{fill:none;stroke:var(--au-c1);stroke-width:2;stroke-linejoin:round}#au .au-l2{fill:none;stroke:var(--au-c2);stroke-width:2;stroke-linejoin:round}#au .au-aire{fill:var(--au-c1);fill-opacity:.1}#au .au-pt{fill:var(--au-c1);stroke:var(--au-ring);stroke-width:2}#au .au-croix{stroke:var(--au-axe);stroke-width:1}' +
    '#au .au-b1{fill:var(--au-c1)}#au .au-b2{fill:var(--au-c2)}#au .au-b3{fill:var(--au-c3)}#au .au-b4{fill:var(--au-c4)}#au path.au-b1,#au path.au-b2,#au path.au-b3,#au path.au-b4{stroke:var(--au-ring);stroke-width:1.5}' +
    '#au .au-hm{fill:var(--au-seq)}#au .au-hm0{fill:var(--au-grid);fill-opacity:.35}' +
    '#au [data-tip]{cursor:pointer}#au [data-tip]:hover{filter:brightness(1.08)}' +
    '#au .au-vide{font-size:13.5px;color:var(--au-txt2);margin:.4rem 0}' +
    '#au .au-det{margin-top:.5rem;font-size:13px}#au .au-det summary{cursor:pointer;color:var(--au-txt2);font-weight:700;min-height:32px;display:flex;align-items:center}' +
    '#au .au-tab{width:100%;border-collapse:collapse;margin-top:.4rem;font-size:13px}#au .au-tab caption{text-align:left;font-weight:700;padding:.2rem 0}#au .au-tab th,#au .au-tab td{padding:.38rem .45rem;border-bottom:1px solid var(--au-grid);text-align:left}#au .au-tab .n{text-align:right}' +
    '#au .au-top{width:100%;border-collapse:collapse;font-size:13.5px}#au .au-top th{font-size:11.5px;letter-spacing:.05em;text-transform:uppercase;color:var(--au-txt2);text-align:right;padding:.3rem .4rem;font-weight:700}#au .au-top th:first-child{text-align:left}' +
    '#au .au-top td{padding:.5rem .4rem;border-bottom:1px solid var(--au-grid);text-align:right;vertical-align:middle}#au .au-top td:first-child{text-align:left;width:46%}' +
    '#au .au-nom{font-weight:700;display:block;line-height:1.25;color:var(--text,var(--au-ink))}#au .au-sub{font-size:12px;color:var(--au-txt2)}' +
    '#au .au-jauge{display:block;height:6px;background:var(--au-grid);border-radius:3px;margin-top:.3rem;overflow:hidden}#au .au-jauge i{display:block;height:100%;background:var(--au-c1);border-radius:3px}' +
    '#au .au-pct{font-weight:700}' +
    '#au .au-ana{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:.8rem}' +
    '#au .au-reco{border-left:3px solid var(--au-or);padding:.75rem .9rem;background:var(--au-surf);border-top:1px solid var(--line,rgba(0,0,0,.08));border-right:1px solid var(--line,rgba(0,0,0,.08));border-bottom:1px solid var(--line,rgba(0,0,0,.08))}' +
    '#au .au-reco-tag{font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--au-or)}#au .au-reco h3{font-size:15.5px;line-height:1.3;margin:.25rem 0 .35rem;color:var(--au-ink)}#au .au-reco p{font-size:13.5px;line-height:1.5;margin:0;color:var(--text,var(--au-ink))}' +
    '#au .au-sec{font-family:var(--cf,inherit);font-size:13px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:var(--au-txt2);margin:1.6rem 0 .6rem;display:flex;align-items:center;gap:.6rem}#au .au-sec::after{content:"";flex:1;height:1px;background:var(--au-grid)}' +
    '#au .au-ent{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:2px;margin:.4rem 0 .2rem}' +
    '@media (max-width:560px){#au .au-ent{grid-template-columns:repeat(2,minmax(0,1fr))}#au .au-kpi-n{font-size:25px}#au .au-carte{padding:.85rem .75rem .7rem}}' +
    '#au .au-et{background:var(--au-surf);border:1px solid var(--line,rgba(255,255,255,.14));color:var(--text,#fff);padding:.75rem .8rem .7rem;position:relative}#au .au-et b{display:block;font-family:var(--cf,inherit);font-size:24px;font-weight:800;line-height:1.1;color:var(--au-ink)}#au .au-et span{font-size:12.5px;font-weight:700}#au .au-et em{display:block;font-style:normal;font-size:12px;margin-top:.3rem;color:var(--au-txt2)}' +
    '#au .au-et-b{display:block;height:8px;border-radius:4px;background:var(--au-grid);margin-top:.55rem;overflow:hidden}#au .au-et-b i{display:block;height:100%;border-radius:4px;background:var(--au-c1)}#au .au-ent{gap:.5rem}' +
    '@media (max-width:560px){#au .au-opt{display:none}}' +
    '#au .au-chips{display:flex;flex-wrap:wrap;gap:.45rem;margin:0 0 .9rem}#au .au-chip{border:1.5px solid var(--line-2,rgba(255,255,255,.3));background:transparent;color:var(--au-ink);font-family:inherit;font-size:13.5px;font-weight:700;padding:.5rem .8rem;min-height:40px;cursor:pointer}#au .au-chip[aria-pressed=true]{background:var(--au-or);border-color:var(--au-or);color:#10283a}' +
    '#au .au-tr-part{cursor:pointer}#au .au-tr-part:hover td{background:rgba(255,255,255,.05)}' +
    '#au .au-priv{font-size:12.5px;color:var(--au-txt2);margin:1.4rem 0 .4rem;line-height:1.5}' +
    '#au-tip{position:fixed;display:none;z-index:2147483600;pointer-events:none;background:#10283a;border:1px solid rgba(242,179,61,.55);color:#fff;font-size:12.5px;line-height:1.45;padding:7px 10px;border-radius:4px;box-shadow:0 4px 14px rgba(0,0,0,.25);max-width:260px}#au-tip b{color:#f2b33d}';
  function styles() { if (document.getElementById('au-css')) return; var s = document.createElement('style'); s.id = 'au-css'; s.textContent = CSS; document.head.appendChild(s); }
  function tip() { var t = document.getElementById('au-tip'); if (!t) { t = document.createElement('div'); t.id = 'au-tip'; t.setAttribute('role', 'tooltip'); document.body.appendChild(t); } return t; }
  function montre(ev, html) { var t = tip(); t.innerHTML = html; t.style.display = 'block'; var x = ev.clientX, y = ev.clientY, w = t.offsetWidth, h = t.offsetHeight; t.style.left = Math.min(window.innerWidth - w - 8, Math.max(8, x - w / 2)) + 'px'; t.style.top = (y - h - 14 < 8 ? y + 18 : y - h - 14) + 'px'; }
  function cache() { var t = document.getElementById('au-tip'); if (t) t.style.display = 'none'; }
  function brancherSurvol(root) {
    var bouge = function (ev, src) {
      var el = ev.target && ev.target.closest ? ev.target.closest('[data-tip]') : null;
      var svg = ev.target && ev.target.closest ? ev.target.closest('svg') : null, croix = svg ? svg.querySelector('.au-croix') : null;
      root.querySelectorAll('.au-croix').forEach(function (c) { if (c !== croix) c.style.display = 'none'; });
      if (!el) { cache(); if (croix) croix.style.display = 'none'; return; }
      montre(src || ev, el.getAttribute('data-tip'));
      if (croix && el.hasAttribute('data-cx')) { croix.setAttribute('x1', el.getAttribute('data-cx')); croix.setAttribute('x2', el.getAttribute('data-cx')); croix.style.display = ''; }
    };
    root.addEventListener('mousemove', function (e) { bouge(e); });
    root.addEventListener('mouseleave', function () { cache(); });
    root.addEventListener('touchstart', function (e) { var t = e.touches[0]; bouge({ target: document.elementFromPoint(t.clientX, t.clientY) || e.target }, t); }, { passive: true });
  }

  function delta(a, b, inverse) {
    var e = evol(a, b);
    if (e == null) return '<span class="au-up">nouveau</span> sur la période';
    if (!b && !a) return 'aucune donnée avant';
    var cls = e > 0 ? (inverse ? 'au-down' : 'au-up') : e < 0 ? (inverse ? 'au-up' : 'au-down') : '';
    return '<span class="' + cls + '">' + (e > 0 ? '▲ +' : e < 0 ? '▼ ' : '= ') + e + ' %</span> vs ' + fr(b) + ' avant';
  }
  function topTable(rows, cols, opt) {
    if (!rows.length) return '<p class="au-vide">Pas encore de données sur la période.</p>';
    var max = Math.max.apply(null, rows.map(function (r) { return r.base || 0; }).concat([1]));
    return '<table class="au-top"><thead><tr>' + cols.map(function (c, i) { return '<th scope="col"' + (opt && i === opt ? ' class="au-opt"' : '') + '>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) {
      return '<tr' + (r.part ? ' class="au-tr-part" data-tr-part="' + esc(r.part) + '" title="Voir le détail"' : '') + '><td><span class="au-nom">' + esc(r.nom) + '</span>' + (r.sub ? '<span class="au-sub">' + esc(r.sub) + '</span>' : '') + '<span class="au-jauge" aria-hidden="true"><i style="width:' + Math.max(2, Math.round((r.base || 0) / max * 100)) + '%"></i></span></td>' + r.cells.map(function (c, i) { return '<td' + (i === r.cells.length - 1 ? ' class="au-pct"' : opt && i + 1 === opt ? ' class="au-opt"' : '') + '>' + esc(c) + '</td>'; }).join('') + '</tr>';
    }).join('') + '</tbody></table>';
  }

  function construire(ctx) {
    var D = st.D || {}, P = st.P || {}, k = chiffres(D), kp = chiffres(P), cat = catalogue();
    var serie = serieJours(D), nbJ = Math.max(1, st.periode), moyAvant = kp.visiteurs ? kp.visiteurs / nbJ * (serie[0] && serie[0].fin ? 7 : 1) : 0;
    var root = document.createElement('div'); root.id = 'au';
    var h = '';
    h += '<div class="au-bar"><div class="au-per" role="group" aria-label="Période">' + PERIODES.map(function (p) { return '<button type="button" data-per="' + p[0] + '" aria-pressed="' + (st.periode === p[0]) + '">' + p[1] + '</button>'; }).join('') + '</div>' +
      '<button type="button" class="cba-btn" data-act="maj">' + (st.enCours ? 'Mise à jour…' : 'Actualiser') + '</button><button type="button" class="cba-btn" data-act="csv">Exporter (tableur)</button>' +
      '<span class="au-maj">Du ' + esc(dateCourte(st.depuis)) + ' au ' + esc(dateCourte(st.jusqua)) + (st.majLe ? ' · à jour à ' + st.majLe.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '') + '</span></div>';
    if (!k.visiteurs && !k.pages) h += '<div class="cba-note"><strong>Les compteurs sont prêts. </strong>Aucune visite n’est encore comptée sur cette période : les chiffres apparaissent dès les premières visites (vos propres consultations d’administrateur ne sont pas comptées).</div>';
    var kpi = function (l, n, d, sous) { return '<div class="au-kpi"><div class="au-kpi-l">' + esc(l) + '</div><div class="au-kpi-n">' + n + '</div><div class="au-kpi-d">' + d + '</div>' + (sous ? '<div class="au-kpi-d">' + sous + '</div>' : '') + '</div>'; };
    h += '<div class="au-kpis">' +
      kpi('Visiteurs', fr(k.visiteurs), delta(k.visiteurs, kp.visiteurs), pc(k.nouveaux, k.visiteurs) + ' % de nouveaux') +
      kpi('Pages vues', fr(k.pages), delta(k.pages, kp.pages), k.visiteurs ? (k.pages / k.visiteurs).toFixed(1).replace('.', ',') + ' par visiteur' : '') +
      kpi('Articles lus', fr(k.lectures), delta(k.lectures, kp.lectures), pc(k.lectures, k.articles) + ' % de lecture complète') +
      kpi('Interactions', fr(k.reactions + k.partages + k.videos), delta(k.reactions + k.partages + k.videos, kp.reactions + kp.partages + kp.videos), fr(k.partages) + ' partages · ' + fr(k.reactions) + ' réactions') +
      kpi('Ajouts au panier', fr(k.panier), delta(k.panier, kp.panier), pc(k.panier, k.fiches) + ' % des fiches vues') +
      kpi('Commandes payées', fr(k.achats), delta(k.achats, kp.achats), pc(k.achats, k.panier) + ' % des paniers') + '</div>';

    var ana = analyses(D, P, k, kp, cat);
    h += '<div class="au-sec">Analyses et recommandations</div>';
    h += ana.length ? '<div class="au-ana">' + ana.slice(0, 9).map(function (a) { return '<article class="au-reco"><span class="au-reco-tag">' + esc(a.tag) + '</span><h3>' + esc(a.titre) + '</h3><p>' + esc(a.texte) + '</p></article>'; }).join('') + '</div>' : '<p class="au-vide">Les analyses s’écrivent toutes seules dès qu’il y a assez de visites (une dizaine).</p>';

    h += '<div class="au-sec">Audience</div><div class="au-grille">';
    h += '<section class="au-carte au-large"><h2 class="au-t">Visiteurs et articles lus</h2><p class="au-s">' + (serie[0] && serie[0].fin ? 'Par semaine' : 'Par jour') + ', comparé à la moyenne de la période précédente.</p>' +
      '<div class="au-leg"><span><i style="background:var(--au-c1)"></i>Visiteurs</span><span><i style="background:var(--au-c2)"></i>Articles lus jusqu’au bout</span></div><div class="au-g" data-g="courbe"></div>' +
      tableau('Visiteurs et articles lus', ['Date', 'Visiteurs', 'Articles lus', 'Ajouts au panier'], serie.map(function (d) { return [dateCourte(d.j), fr(d.v), fr(d.l), fr(d.p)]; })) + '</section>';
    var ap = grouper(D.appareils, 'a', function (r) { return r.t === 'site'; });
    h += '<section class="au-carte"><h2 class="au-t">Sur quel appareil ?</h2><p class="au-s">Répartition des visites.</p><div class="au-g" data-g="appareils"></div>' + tableau('Appareils', ['Appareil', 'Visites'], Object.keys(APP).map(function (a) { return [APP[a], fr(ap[a] || 0)]; })) + '</section>';
    var pr = grouper(D.profils, 'p', function (r) { return r.t === 'site'; });
    h += '<section class="au-carte"><h2 class="au-t">Qui sont vos visiteurs ?</h2><p class="au-s">Visiteurs, membres connectés et abonnés BE+.</p><div class="au-g" data-g="profils"></div>' + tableau('Profils', ['Profil', 'Visites'], Object.keys(PROF).map(function (a) { return [PROF[a], fr(pr[a] || 0)]; })) + '</section>';
    var sr = grouper(D.sources, 's');
    h += '<section class="au-carte"><h2 class="au-t">D’où viennent-ils ?</h2><p class="au-s">Provenance de la visite.</p><div class="au-g" data-g="sources"></div>' + tableau('Provenance', ['Provenance', 'Visites'], Object.keys(SRC).map(function (a) { return [SRC[a], fr(sr[a] || 0)]; })) + '</section>';
    h += '<section class="au-carte"><h2 class="au-t">Les rubriques les plus visitées</h2><p class="au-s">Personnes différentes par rubrique.</p><div class="au-g" data-g="rubriques"></div></section>';
    h += '<section class="au-carte au-large"><h2 class="au-t">Quand vos visiteurs sont-ils là ?</h2><p class="au-s">Visites selon le jour et l’heure : plus la case est foncée, plus il y a de monde.</p><div class="au-g" data-g="chaleur"></div>' +
      tableau('Visites par jour de la semaine', ['Jour', 'Visites'], JOURS.map(function (j, i) { return [Maj(j), fr(somme(D.heures, function (r) { return r.d === i + 1; }))]; })) + '</section>';
    h += '</div>';

    // Contenus
    var arts = parCible(D, 'article').map(function (a) { var x = cat.article[a.id] || {}; return { nom: nomDe(cat, 'article', a.id), sub: (x.sport || '') + (x.premium ? ' · abonnés' : ''), base: a.vue || 0, cells: [fr(a.vue || 0), fr(a.lecture || 0), fr((a.partage || 0) + (a.reaction || 0)), pc(a.lecture || 0, a.vue || 0) + ' %'] }; }).sort(function (a, b) { return b.base - a.base; }).slice(0, 10);
    h += '<div class="au-sec">Contenus</div><div class="au-grille">';
    h += '<section class="au-carte au-large"><h2 class="au-t">Les articles qui marchent</h2><p class="au-s">Lecteurs, lectures jusqu’au bout, partages et réactions, taux de lecture complète.</p>' + topTable(arts, ['Article', 'Lecteurs', 'Lus', 'Partages', 'Lecture'], 3) + '</section>';
    h += '<section class="au-carte"><h2 class="au-t">Centres d’intérêt par discipline</h2><p class="au-s">Articles, clubs, vidéos et disciplines consultés.</p><div class="au-g" data-g="sports"></div>' + tableau('Disciplines', ['Discipline', 'Consultations', 'Lectures'], interetsSport(D, cat).map(function (s) { return [s.nom, fr(s.vues), fr(s.lectures)]; })) + '</section>';
    h += '<section class="au-carte"><h2 class="au-t">Clubs, vidéos et joueurs suivis</h2><p class="au-s">Fiches les plus ouvertes.</p><div class="au-g" data-g="fiches"></div></section>';
    h += '</div>';

    // Boutique
    var prods = parCible(D, 'produit').map(function (p) { var x = cat.produit[p.id] || {}; return { nom: nomDe(cat, 'produit', p.id), sub: x.prix != null ? String(x.prix).replace('.', ',') + ' €' : '', base: p.vue || 0, cells: [fr(p.vue || 0), fr(p.panier || 0), fr(p.achat || 0), pc(p.panier || 0, p.vue || 0) + ' %'] }; }).sort(function (a, b) { return b.base - a.base; }).slice(0, 10);
    var etapes = [['Fiches produit vues', k.fiches], ['Ajoutés au panier', k.panier], ['Commandes lancées', k.commandes], ['Commandes payées', k.achats]];
    h += '<div class="au-sec">Boutique BE+</div><div class="au-grille">';
    h += '<section class="au-carte au-large"><h2 class="au-t">Le parcours d’achat</h2><p class="au-s">De la fiche produit au paiement : où vos clients s’arrêtent.</p><div class="au-ent">' + etapes.map(function (e, i) {
      var lg = Math.max(2, pc(e[1], etapes[0][1] || 1)); return '<div class="au-et" data-tip=""' + esc('<b>' + e[0] + '</b><br>' + fr(e[1]) + (i ? '<br>' + pc(e[1], etapes[i - 1][1]) + ' % de l’étape précédente' : '')) + '"><b>' + fr(e[1]) + '</b><span>' + esc(e[0]) + '</span>' + (i ? '<em>' + pc(e[1], etapes[i - 1][1]) + ' % de l’étape d’avant</em>' : '<em>point de départ</em>') + '<i class="au-et-b" aria-hidden="true"><i style="width:' + lg + '%"></i></i></div>';
    }).join('') + '</div>' + tableau('Parcours d’achat', ['Étape', 'Nombre', 'Passage'], etapes.map(function (e, i) { return [e[0], fr(e[1]), i ? pc(e[1], etapes[i - 1][1]) + ' %' : '—']; })) + '</section>';
    h += '<section class="au-carte au-large"><h2 class="au-t">Les produits</h2><p class="au-s">Fiches vues, ajouts au panier, commandes payées et taux d’ajout au panier.</p>' + topTable(prods, ['Produit', 'Vues', 'Panier', 'Payés', 'Ajout']) + '</section>';
    h += '</div>';

    // Partenaires
    var pa = {}; (D.partenaires || []).forEach(function (r) { var o = pa[r.c] || (pa[r.c] = { vue: 0, clic: 0 }); if (r.q === 'vue' || r.q === 'fiche') o.vue += r.n; else if (r.q !== 'presente' && r.q !== 'encart' && r.q !== 'offre') o.clic += r.n; });
    var prow = Object.keys(pa).map(function (id) { return { part: id, nom: nomDe(cat, 'partenaire', id), base: pa[id].vue, cells: [fr(pa[id].vue), fr(pa[id].clic), pc(pa[id].clic, pa[id].vue) + ' %'] }; }).sort(function (a, b) { return b.base - a.base; }).slice(0, 10);
    var bout = (D.boutiques || []).slice().sort(function (a, b) { return b.n - a.n; }).slice(0, 8).map(function (r) { return { nom: nomDe(cat, 'club', r.c), n: r.n }; });
    h += '<div class="au-sec">Partenaires et clubs</div><div class="au-grille">';
    h += '<section class="au-carte"><h2 class="au-t">Visibilité des partenaires</h2><p class="au-s">Logos et fiches vus, clics vers le site, l’appel ou l’itinéraire. Touchez un partenaire pour son détail.</p>' + topTable(prow, ['Partenaire', 'Vus', 'Clics', 'Clics/vus']) + '</section>';
    h += '<section class="au-carte"><h2 class="au-t">Boutiques des clubs</h2><p class="au-s">Visiteurs envoyés vers la boutique officielle de chaque club.</p><div class="au-g" data-g="boutiques"></div></section>';
    h += '</div>';
    var PD = partDetail(D, cat);
    h += PD.html;
    h += '<p class="au-priv">Comptage anonyme : aucun nom, e-mail ni adresse IP n’est enregistré, seulement des totaux par jour et par heure. Une même personne n’est comptée qu’une fois par jour et par élément. Vos propres visites d’administrateur ne sont pas comptées.</p>';
    root.innerHTML = h;

    // Graphiques, dessinés à la largeur réelle de leur cadre
    var rub = grouper(D.cibles, 'c', function (r) { return r.t === 'page' && r.q === 'vue'; });
    var fiches = [];
    ['club', 'video', 'joueur'].forEach(function (t) { parCible(D, t).forEach(function (r) { if (r.vue) fiches.push({ nom: nomDe(cat, t, r.id), n: r.vue, tip: '<b>' + esc(nomDe(cat, t, r.id)) + '</b><br>' + ({ club: 'Club', video: 'Vidéo', joueur: 'Joueur' })[t] + ' · ' + fr(r.vue) + ' vue' + (r.vue > 1 ? 's' : '') + (r.lecture ? '<br>' + fr(r.lecture) + ' lecture' + (r.lecture > 1 ? 's' : '') : '') }); }); });
    var dessins = {
      courbe: function (W) { return courbe(W, serie, moyAvant); },
      appareils: function (W) { return anneau(W, [{ nom: 'Téléphone', n: ap.mobile || 0, cls: 'au-b1' }, { nom: 'Ordinateur', n: ap.ordinateur || 0, cls: 'au-b2' }, { nom: 'Appli installée', n: ap.appli || 0, cls: 'au-b3' }, { nom: 'Tablette', n: ap.tablette || 0, cls: 'au-b4' }], 'Appareils'); },
      profils: function (W) { return anneau(W, [{ nom: 'Visiteurs', n: pr.visiteur || 0, cls: 'au-b1' }, { nom: 'Membres', n: pr.membre || 0, cls: 'au-b2' }, { nom: 'Abonnés BE+', n: pr.abonne || 0, cls: 'au-b3' }], 'Profils'); },
      sources: function (W) { var tot = Object.keys(sr).reduce(function (n, a) { return n + sr[a]; }, 0); return barres(W, Object.keys(SRC).filter(function (a) { return sr[a]; }).map(function (a) { return { nom: SRC[a], n: sr[a], lib: pc(sr[a], tot) + ' %', tip: '<b>' + SRC[a] + '</b><br>' + fr(sr[a]) + ' visites · ' + pc(sr[a], tot) + ' %' }; }).sort(function (a, b) { return b.n - a.n; })); },
      rubriques: function (W) { return barres(W, Object.keys(rub).map(function (v) { return { nom: PAGES[v] || Maj(v), n: rub[v] }; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 8)); },
      chaleur: function (W) { return chaleur(W, D.heures); },
      sports: function (W) { return barres(W, interetsSport(D, cat).slice(0, 8).map(function (s) { return { nom: s.nom, n: s.vues + s.lectures, tip: '<b>' + esc(s.nom) + '</b><br>' + fr(s.vues) + ' consultations<br>' + fr(s.lectures) + ' articles lus en entier' }; })); },
      fiches: function (W) { return barres(W, fiches.sort(function (a, b) { return b.n - a.n; }).slice(0, 8)); },
      boutiques: function (W) { return barres(W, bout); }
    };
    Object.keys(PD.dessins).forEach(function (k2) { dessins[k2] = PD.dessins[k2]; });
    var dessiner = function () { root.querySelectorAll('[data-g]').forEach(function (g) { var f = dessins[g.getAttribute('data-g')]; if (f) g.innerHTML = f(Math.max(260, Math.round(g.clientWidth || 600))); }); };
    root._dessiner = dessiner;
    root.addEventListener('click', function (e) {
      var tr = e.target.closest ? e.target.closest('[data-tr-part]') : null;
      if (tr) { cache(); st.part = tr.getAttribute('data-tr-part'); ctx.render(); setTimeout(function () { var el = document.getElementById('au-part'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 120); return; }
      var b = e.target.closest ? e.target.closest('button') : null; if (!b) return;
      if (b.hasAttribute('data-part')) { cache(); st.part = b.getAttribute('data-part'); ctx.render(); return; }
      if (b.getAttribute('data-act') === 'csv-part') { exporterPart(); return; }
      if (b.hasAttribute('data-per')) { cache(); adCharger(ctx, +b.getAttribute('data-per')); ctx.render(); }
      else if (b.getAttribute('data-act') === 'maj') { adCharger(ctx); ctx.render(); }
      else if (b.getAttribute('data-act') === 'csv') exporter();
    });
    brancherSurvol(root);
    return root;
  }

  var dernierRoot = null, rsT = null;
  window.addEventListener('resize', function () { clearTimeout(rsT); rsT = setTimeout(function () { if (dernierRoot && dernierRoot.isConnected && dernierRoot._dessiner) dernierRoot._dessiner(); }, 150); });
  function adVue(ctx) {
    styles();
    var E = ctx.E, head = [E('h1', { class: 'cba-h' }, 'Statistiques'), E('p', { class: 'cba-sub' }, 'Ce que votre public regarde, lit et achète sur BE+ : pour lui proposer ce qu’il aime.')];
    if (!st.charge) { if (!st.enCours) adCharger(ctx); return head.concat(E('p', {}, 'Chargement des statistiques…')); }
    if (st.err === 'sql') return head.concat(E('div', { class: 'cba-note' }, E('strong', {}, 'Une étape à faire une seule fois. '), 'Ouvrez Supabase › SQL Editor › New query, collez le contenu du fichier supabase/audience.sql du dépôt, puis cliquez sur Run. Les visites seront comptées à partir de ce moment.'), E('button', { type: 'button', class: 'cba-btn', onclick: function () { adCharger(ctx); ctx.render(); } }, 'Réessayer'));
    if (st.err) return head.concat(E('div', { class: 'cba-note' }, 'Les statistiques n’ont pas pu être lues : ' + st.err), E('button', { type: 'button', class: 'cba-btn', onclick: function () { adCharger(ctx); ctx.render(); } }, 'Réessayer'));
    var root = construire(ctx); dernierRoot = root;
    // Dessin dès que le cadre est dans la page (sa largeur est alors connue)
    var essai = 0; (function attendre() { if (root.isConnected) root._dessiner(); else if (essai++ < 40) requestAnimationFrame(attendre); })();
    return head.concat(root);
  }

  return { adVue: adVue, adCharger: adCharger, _st: st, _analyses: analyses, _chiffres: chiffres };
})();
window.CasaAudienceAdmin = CasaAudienceAdmin;
