/*
 * Casa Besports — aligner la liste des clubs de l'admin (CASA_CLUBS) sur la rubrique Clubs.
 *
 * La rubrique Clubs affiche, en plus des clubs de l'admin :
 *  - les clubs créés d'office par l'import des résultats (CASA_SPORT.clubs, parfois des noms mal lus sur une capture) ;
 *  - les clubs lus sur les sites des fédérations (CASA_SPORT_AUTO, contenus/sport-federations.js).
 * Cet outil (Admin › Contenus du site › Clubs › « Comparer avec la rubrique Clubs ») :
 *  - propose d'ajouter à l'admin chaque club de la rubrique qui n'y est pas encore ;
 *  - repère les doublons (même club sous un autre nom : « Saint Lo 1 - M15f », « AGNEAUX FC © »…) et propose de les
 *    supprimer en gardant la fiche d'origine (celle de l'admin). L'ancien identifiant est noté dans « alias » de la fiche
 *    gardée : les matchs et liens qui le visaient mènent à la fiche d'origine (js/app.js).
 * Rien n'est changé avant « Appliquer et publier » (aperçu complet, chaque ligne modifiable).
 */
(function () {
  'use strict';
  var GENERIQUES = /\b(football|foot|basket|basketball|handball|hand|hb|hbc|rugby|volley|volleyball|ball|vb|vbc|water|polo|natation|judo|tennis|club|fc|bc|rc|bb)\b/g;
  function norm(t) { return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  // Nom d'équipe → nom du club : « Saint Lo 1 - M15f », « CVB 3 RÉG », « Cvb4 Dep », « Hainneville 2 - Mixte »
  function sansEquipe(t) {
    return norm(t).replace(/[®©@|\[\]{}]/g, ' ')
      .replace(/\s+\d+\s*-\s*.*$/, '')
      .replace(/\s+-\s*(m|u|f|g|mixte|seniors?|jeunes?)\b.*$/, '')
      .replace(/\b(\d+\s*)?(reg|dep|nat|regionale?|departementale?|nationale?|prenat|prenationale?)\b/g, ' ')
      .replace(/([a-z])\d+\b/g, '$1')
      .replace(/\s+\d+\s*$/, '');
  }
  function cle(t) {
    return sansEquipe(t).replace(/[^a-z0-9]+/g, ' ').replace(GENERIQUES, ' ').replace(/\b(de|du|des|la|le|les|l|d|et|sur)\b/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function aSuffixeEquipe(t) { return /\s\d+\s*(-|$)|\b(r[eé]g|dep|nat)\b|[a-z]\d+\b/i.test(String(t || '')); }
  // Nom illisible (débris d'une capture mal lue) : symboles, lettres et chiffres collés, ou rien de lisible
  function illisible(n) { n = String(n || '').trim(); return !n || /[®©@|\[\]{}]/.test(n) || /[A-Za-z]{3,}\d|\d[A-Za-z]{3,}/.test(n) || !/^[A-Za-zÀ-ÿ0-9]/.test(n) || cle(n).length < 2; }
  // Nom propre : symboles retirés, MAJUSCULES remises en forme (sigles de 3 lettres ou moins gardés)
  function nomPropre(n) {
    var s = String(n || '').replace(/[®©@|\[\]{}]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^[^A-Za-zÀ-ÿ0-9]+|[^A-Za-zÀ-ÿ0-9)]+$/g, '');
    if (s.length > 4 && s === s.toUpperCase() && /[A-Z]{4}/.test(s)) s = s.split(' ').map(function (w) { return w.length <= 3 ? w : w.charAt(0) + w.slice(1).toLowerCase(); }).join(' ');
    return s;
  }
  function memeSport(a, b) { return !a || !b || a === b || a === 'Multisport' || b === 'Multisport'; }
  function liste(x) { return Array.isArray(x) ? x : String(x || '').split(/[\s,;]+/); }
  function aliasDe(c) { return liste(c && c.alias).map(function (x) { return String(x).trim(); }).filter(Boolean); }

  /*
   * admin : la liste CASA_CLUBS en cours d'édition ; sport : CASA_SPORT ; auto : CASA_SPORT_AUTO
   * Renvoie { lignes: [{ id, name, nom, sport, source, origine, action, vers, raison }], admin: [...] }
   * action : 'ajouter' | 'doublon' (vers = id gardé) | 'supprimer'
   */
  function analyser(admin, sport, auto) {
    admin = (Array.isArray(admin) ? admin : []).filter(function (c) { return c && c.id && c.name; });
    var dejaId = {}, alias = {};
    admin.forEach(function (c) { dejaId[c.id] = 1; aliasDe(c).forEach(function (a) { alias[a] = c.id; }); });
    var cands = [];
    ((sport && sport.clubs) || []).forEach(function (c) { if (c && c.id && c.name) cands.push({ c: c, source: 'import', origine: 'Import des résultats' }); });
    Object.keys(auto || {}).forEach(function (sp) {
      (((auto || {})[sp] || {}).clubs || []).forEach(function (c) { if (c && c.id && c.name) cands.push({ c: Object.assign({ sport: sp }, c), source: 'federation', origine: 'Fédération (' + (c.sport || sp) + ')' }); });
    });
    // Gardés : d'abord l'admin, puis (sans équivalent dans l'admin) le meilleur nom de chaque groupe
    var gardes = admin.map(function (c) { return { id: c.id, name: c.name, sport: c.sport || 'Football', k: cle(c.name), admin: true }; });
    var vus = {}, lignes = [];
    // ordre : fédération avant import, noms sans numéro d'équipe avant les autres, puis nom le plus complet
    cands.sort(function (a, b) {
      return (a.source === 'federation' ? 0 : 1) - (b.source === 'federation' ? 0 : 1) || (aSuffixeEquipe(a.c.name) ? 1 : 0) - (aSuffixeEquipe(b.c.name) ? 1 : 0) || (illisible(a.c.name) ? 1 : 0) - (illisible(b.c.name) ? 1 : 0) || b.c.name.length - a.c.name.length;
    });
    cands.forEach(function (x) {
      var c = x.c, sp = c.sport || 'Football';
      if (dejaId[c.id] || vus[c.id]) return; // déjà dans l'admin (même identifiant) ou déjà vu
      vus[c.id] = 1;
      var nom = x.source === 'import' ? nomPropre(c.name) : c.name, k = cle(nom);
      var l = { id: c.id, name: c.name, nom: nom, sport: sp, city: c.city || '', zone: c.zone || '', source: x.source, origine: x.origine, action: 'ajouter', vers: '', raison: '', club: c };
      if (alias[c.id]) return; // déjà fusionné ou supprimé : n'apparaît plus dans la rubrique
      var g = k && gardes.find(function (y) { return y.k === k && memeSport(y.sport, sp); });
      if (g) { l.action = 'doublon'; l.vers = g.id; l.raison = g.admin ? 'Même club que la fiche de l’admin « ' + g.name + ' »' : 'Même club que « ' + g.name + ' » (ajouté juste au-dessus)'; }
      else if (/^(sans libell?e|s[eé]lection\b|selection\b)/i.test(norm(nom))) { l.action = 'supprimer'; l.raison = 'Pas un club (sélection départementale ou équipe sans nom)'; }
      else if (illisible(nom)) { l.action = 'supprimer'; l.raison = 'Nom illisible (capture mal lue) : à corriger ou supprimer'; }
      else gardes.push({ id: c.id, name: nom, sport: sp, k: k, admin: false });
      lignes.push(l);
    });
    lignes.sort(function (a, b) { return a.sport.localeCompare(b.sport, 'fr') || a.nom.localeCompare(b.nom, 'fr'); });
    return { lignes: lignes, gardes: gardes };
  }

  /*
   * Applique les décisions. Renvoie { admin, sport, sportChange, ajoutes, doublons, supprimes }.
   * - admin : nouvelle liste CASA_CLUBS (clubs ajoutés à la suite, alias notés sur les fiches gardées)
   * - sport : copie de CASA_SPORT sans les clubs traités, liens équipe → club redirigés vers la fiche gardée
   */
  function appliquer(admin, sport, lignes, modele, opts) {
    admin = JSON.parse(JSON.stringify(Array.isArray(admin) ? admin : []));
    sport = sport ? JSON.parse(JSON.stringify(sport)) : null;
    var parId = {}; admin.forEach(function (c) { if (c && c.id) parId[c.id] = c; });
    var r = { ajoutes: 0, doublons: 0, supprimes: 0 }, redirige = {}, retire = {};
    // d'abord les ajouts (une fiche ajoutée peut servir de fiche gardée pour un doublon)
    lignes.forEach(function (l) {
      if (l.action !== 'ajouter') return;
      var c = l.club || {}, f = Object.assign({}, modele || {}, { id: l.id, name: String(l.nom || l.name).trim(), sport: l.sport, city: c.city || '' });
      ['niveau', 'fondation', 'stade', 'logo', 'img', 'zone'].forEach(function (p) { if (c[p]) f[p] = c[p]; });
      admin.push(f); parId[f.id] = f; r.ajoutes++;
      if (l.source === 'import') retire[l.id] = 1;
    });
    lignes.forEach(function (l) {
      if (l.action === 'doublon' && l.vers && parId[l.vers]) {
        var g = parId[l.vers], al = aliasDe(g);
        if (al.indexOf(l.id) < 0) al.push(l.id);
        g.alias = al.join(', ');
        redirige[l.id] = l.vers; retire[l.id] = 1; r.doublons++;
      } else if (l.action === 'supprimer' || (l.action === 'doublon' && !parId[l.vers])) {
        retire[l.id] = 1; r.supprimes++;
        if (l.source === 'federation') masquer(admin, l.id);
      }
    });
    // Option « la rubrique n'affiche que les clubs de l'admin » : notée sur la fiche technique des clubs masqués
    if (opts && typeof opts.seulementAdmin === 'boolean') {
      var fm = admin.find(function (c) { return c && c.id === 'clubs-masques'; });
      if (opts.seulementAdmin && !fm) { masquer(admin, ''); fm = admin.find(function (c) { return c && c.id === 'clubs-masques'; }); }
      if (fm) fm.seulementAdmin = !!opts.seulementAdmin;
    }
    r.sportChange = false;
    if (sport) {
      var avant = (sport.clubs || []).length;
      sport.clubs = (sport.clubs || []).filter(function (c) { return !(c && retire[c.id]); });
      if (sport.clubs.length !== avant) r.sportChange = true;
      var tc = sport.teamClub || {};
      Object.keys(tc).forEach(function (t) {
        if (redirige[tc[t]]) { tc[t] = redirige[tc[t]]; r.sportChange = true; }
        else if (retire[tc[t]] && !parId[tc[t]]) { delete tc[t]; r.sportChange = true; }
      });
    }
    r.admin = admin; r.sport = sport;
    return r;
  }
  // Club des fédérations supprimé sans fiche gardée : noté dans la fiche technique « masques » (jamais affichée)
  function masquer(admin, id) {
    var m = admin.find(function (c) { return c && c.id === 'clubs-masques'; });
    if (!m) { m = { id: 'clubs-masques', name: 'Clubs masqués (ne pas supprimer)', sport: 'Multisport', city: '', masquer: true, alias: '' }; admin.push(m); }
    var al = aliasDe(m); if (id && al.indexOf(id) < 0) al.push(id); m.alias = al.join(', ');
  }

  function seulementAdmin(admin) { return (Array.isArray(admin) ? admin : []).some(function (c) { return c && c.id === 'clubs-masques' && c.seulementAdmin; }); }
  var api = { seulementAdmin: seulementAdmin, analyser: analyser, appliquer: appliquer, cle: cle, illisible: illisible, nomPropre: nomPropre, aliasDe: aliasDe };
  if (typeof window !== 'undefined') window.CasaClubsAlign = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
