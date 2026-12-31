/*
 * Casa Besports — correspondance automatique des noms de clubs.
 *
 * Un même club arrive sous plusieurs orthographes : rubrique Clubs (admin), imports de résultats (captures, textes),
 * tâche planifiée et sites des fédérations (« FC Flers » / « Flers FC », « AS Tourlaville » / « AS Tourlaville Football »,
 * « US DUCEV ISIGNY » / « US Ducey Isigny », « FC ST LO MANCHE » / « FC Saint-Lô Manche »…).
 * Ce fichier reconnaît ces variantes pour que :
 *  - le club déjà enregistré reste et qu'aucun doublon ne s'ajoute à la rubrique Clubs ;
 *  - Le Terrain (classements, résultats, calendriers) affiche l'orthographe de la rubrique Clubs.
 *
 * Prudence (dans le doute, pas de correspondance) :
 *  - même discipline obligatoire (AS Cherbourg foot et un club de hand de Cherbourg restent séparés) ;
 *  - le numéro d'équipe et la catégorie restent affichés (« Agneaux FC 2 », « Saint-Lô Volley 1 - M15f ») :
 *    une réserve, une équipe féminine ou de jeunes reste une ligne à part dans un classement ;
 *  - les ententes (« Ent. », « / ») ne sont jamais rattachées d'office ;
 *  - une faute de frappe n'est acceptée que sur un seul mot long (5 lettres ou plus, une seule lettre de différence) ;
 *  - si deux clubs pourraient convenir, aucun n'est choisi.
 */
(function (root) {
  'use strict';
  // mots qui ne distinguent pas deux clubs d'une même discipline (nom de la discipline, « club », sigles de discipline)
  var GENERIQUES = { football: 1, foot: 1, basket: 1, basketball: 1, handball: 1, hand: 1, volley: 1, volleyball: 1, ball: 1, rugby: 1, water: 1, polo: 1, natation: 1, club: 1, sport: 1, sports: 1, sportif: 1, fc: 1, bc: 1, bb: 1, hb: 1, hbc: 1, vb: 1, vbc: 1, rc: 1, xv: 1 };
  var VIDES = { de: 1, du: 1, des: 1, la: 1, le: 1, les: 1, l: 1, d: 1, et: 1, sur: 1, en: 1, a: 1, au: 1, aux: 1 };
  function norm(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function sportDe(s) { return norm(s).replace(/[^a-z]/g, ''); }

  // « Agneaux FC 2 » → { base: 'Agneaux FC', suite: ' 2' } ; « Saint Lo 1 - M15f » → { base: 'Saint Lo', suite: ' 1 - M15f' }
  var FIN = /(\s*\([^()]*\)|\s+-\s+(?:[UM<]?\s?\d.*|<.*|mixtes?\b.*|s[eé]niors?\b.*|f[eé]m.*|masc.*|jeunes\b.*|r[eé]serves?\b.*|v[eé]t[eé]rans?\b.*)|\s*<\s?\d{1,2}\s?[FGM]?|\s+\d{1,2}|\s+(?:I{1,3}|IV)|\s+(?:[UM]\s?\d{1,2}[FGM]?|-\s?\d{1,2}\s?ans|s[eé]niors?|f[eé]minines?|f[eé]m\.?|masculins?|mixtes?|r[eé]serves?|jeunes|v[eé]t[eé]rans?|r[eé]g\.?|d[eé]p\.?|nat\.?|[A-H]))$/i;
  function decouper(nom) {
    var n = String(nom || '').replace(/\s+/g, ' ').trim(), suite = '', m;
    while ((m = n.match(FIN)) && n.length - m[0].length >= 2) { suite = m[0] + suite; n = n.slice(0, n.length - m[0].length).trim(); }
    return { base: n, suite: suite };
  }
  // une entente (plusieurs clubs) n'est jamais rattachée à un seul club
  function entente(nom) { return /(^|[\s.])(ent|entente|gj|gje)([\s.]|$)|\/|\+/i.test(String(nom || '')); }
  // clé : sans accents, majuscules, ponctuation, mots génériques ; « St » = « Saint » ; ordre des mots indifférent
  function mots(nom) {
    return norm(nom).replace(/['’`´]/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim().split(' ')
      .map(function (w) { return w === 'st' ? 'saint' : w === 'ste' ? 'sainte' : w; })
      .filter(function (w) { return w && !GENERIQUES[w] && !VIDES[w]; }).sort();
  }
  function cle(nom) { return mots(decouper(nom).base).join(' '); }
  function distance(a, b) {
    var m = a.length, n = b.length, p = [], i, j; for (j = 0; j <= n; j++) p[j] = j;
    for (i = 1; i <= m; i++) { var prec = p[0]; p[0] = i; for (j = 1; j <= n; j++) { var t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, prec + (a[i - 1] === b[j - 1] ? 0 : 1)); prec = t; } }
    return p[n];
  }
  // même liste de mots, sauf un seul mot long qui diffère d'une lettre (lettre mal lue sur une capture)
  function presque(a, b) {
    if (a.length !== b.length || !a.length || a.join(' ').length < 10) return false;
    var diff = 0, ok = true;
    // les mots sont triés : on aligne d'abord les mots identiques
    var ra = a.slice(), rb = b.slice();
    a.forEach(function (w) { var i = rb.indexOf(w); if (i >= 0) { rb.splice(i, 1); ra.splice(ra.indexOf(w), 1); } });
    if (ra.length !== 1 || rb.length !== 1) return false;
    var x = ra[0], y = rb[0];
    if (x.length < 5 || y.length < 5 || /\d/.test(x + y)) return false;
    diff = distance(x, y);
    return ok && diff === 1;
  }
  function memoMots(c) {
    if (!c) return [];
    var k = String(c.name || '');
    if (c.__cbmK !== k) { try { Object.defineProperty(c, '__cbmK', { value: k, writable: true, configurable: true }); Object.defineProperty(c, '__cbmM', { value: mots(decouper(k).base), writable: true, configurable: true }); } catch (e) { return mots(decouper(k).base); } }
    return c.__cbmM;
  }
  /*
   * Cherche le club déjà enregistré qui correspond à « nom » dans la discipline « sport ».
   * clubs : liste { id, name, sport } (ordre = priorité : rubrique Clubs d'abord). Renvoie le club, ou null.
   * opts.sauf : identifiant à ignorer (le club lui-même) ; opts.filtre(c) : clubs admis.
   */
  function trouver(nom, sport, clubs, opts) {
    opts = opts || {};
    if (!nom || entente(nom)) return null;
    var m = mots(decouper(nom).base); if (!m.length) return null;
    var sp = sportDe(sport), k = m.join(' ');
    var exacts = [], proches = [];
    (clubs || []).forEach(function (c) {
      if (!c || !c.id || !c.name || c.masquer || c.id === opts.sauf) return;
      if (sp && sportDe(c.sport || 'Football') !== sp) return;
      if (opts.filtre && !opts.filtre(c)) return;
      var mc = memoMots(c); if (!mc.length) return;
      if (mc.join(' ') === k) exacts.push(c); else if (presque(m, mc)) proches.push(c);
    });
    var uniques = function (l) { var ids = {}; return l.filter(function (c) { if (ids[c.id]) return false; ids[c.id] = 1; return true; }); };
    exacts = uniques(exacts); proches = uniques(proches);
    if (exacts.length) return exacts.length === 1 ? exacts[0] : null;
    return proches.length === 1 ? proches[0] : null;
  }
  // deux noms désignent-ils le même club (pour un lien déjà noté : l'un peut contenir l'autre, « Les Marais Cherbourg Basketball » / « Cherbourg Basketball ») ?
  function semblables(a, b, large) {
    var ma = mots(decouper(a).base), mb = mots(decouper(b).base);
    if (!ma.length || !mb.length) return false;
    if (ma.join(' ') === mb.join(' ') || presque(ma, mb)) return true;
    if (!large) return false;
    var petit = ma.length <= mb.length ? ma : mb, grand = petit === ma ? mb : ma;
    return petit.join('').length >= 4 && petit.every(function (w) { return grand.indexOf(w) >= 0; });
  }
  // nom d'équipe affiché avec l'orthographe du club : « FC ST LO MANCHE 2 » → « FC Saint-Lô Manche 2 »
  function nomAvecClub(equipe, club) {
    if (!club || !club.name) return equipe;
    var d = decouper(equipe);
    return String(club.name).replace(/\s+/g, ' ').trim() + d.suite;
  }

  var api = { cle: cle, mots: mots, decouper: decouper, entente: entente, trouver: trouver, semblables: semblables, nomAvecClub: nomAvecClub, distance: distance };
  root.CasaClubMatch = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
