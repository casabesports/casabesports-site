/*!
 * Casa Besports — Le Vestiaire : l'espace commun d'un club et de ses joueurs.
 *  - Planning des entraînements et des matchs (public), géré par le club
 *  - Annonce de présence (Présent / Absent / Peut-être) par les joueurs, ou par les parents pour les jeunes
 *  - Fil du club, public, séparé par section : tout le club, seniors, jeunes
 * Données chez Supabase (supabase/vestiaire.sql) : les droits sont vérifiés côté serveur.
 * Protection des jeunes : prénom + initiale seulement, noms et présences visibles du club et du parent uniquement.
 * Branché dans js/app.js (CasaVestiaire.vals) et index.html (page #/vestiaire et bloc de l'accueil).
 */
var CasaVestiaire = (function () {
  'use strict';
  var JOURS = ['DIM.', 'LUN.', 'MAR.', 'MER.', 'JEU.', 'VEN.', 'SAM.'];
  var JOURS_L = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  var MOIS = ['JANV.', 'FÉVR.', 'MARS', 'AVR.', 'MAI', 'JUIN', 'JUIL.', 'AOÛT', 'SEPT.', 'OCT.', 'NOV.', 'DÉC.'];
  var TYPES = { entrainement: 'Entraînement', match: 'Match', autre: 'Rendez-vous' };
  var SECTIONS = { club: 'Tout le club', seniors: 'Seniors', jeunes: 'Jeunes' };
  var REPS = [['present', 'Présent'], ['incertain', 'Peut-être'], ['absent', 'Absent']];
  var QUAL = { joueur: 'Joueur ou joueuse', parent: 'Parent d’un jeune', encadrant: 'Encadrant (coach, dirigeant)' };

  // ---------- données (cache du module) ----------
  var D = { user: null, mine: null, clubs: {}, home: null, sqlMissing: false, err: '' };
  var busy = {};
  function C() { return window.CasaAuth && window.CasaAuth.on ? window.CasaAuth : null; }
  function uid() { var A = C(); return A && A.user ? A.user.id : null; }
  function missing(e) { return /does not exist|schema cache|PGRST20|42P01|42883|Could not find/i.test(String(e && e.message || e)); }
  function fail(app, e) { if (missing(e)) D.sqlMissing = true; else D.err = String(e && e.message || e || 'Erreur'); tick(app); }
  function tick(app) { app.setState({ vsTick: Date.now() }); }
  function db(fn) { return C().db(fn); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function hhmm(d) { return pad(d.getHours()) + ' h ' + pad(d.getMinutes()); }
  function ilya(iso) {
    var d = new Date(iso), s = (Date.now() - d.getTime()) / 1000;
    if (s < 60) return 'à l’instant'; if (s < 3600) return 'il y a ' + Math.floor(s / 60) + ' min';
    if (s < 86400) return 'il y a ' + Math.floor(s / 3600) + ' h';
    if (s < 6 * 86400) return JOURS_L[d.getDay()] + ' ' + hhmm(d);
    return d.getDate() + ' ' + MOIS[d.getMonth()].toLowerCase() + ' · ' + hhmm(d);
  }
  function quandLong(d) { var a = new Date(); a.setHours(0, 0, 0, 0); var j = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - a) / 86400000);
    return (j === 0 ? 'Aujourd’hui' : j === 1 ? 'Demain' : JOURS_L[d.getDay()].charAt(0).toUpperCase() + JOURS_L[d.getDay()].slice(1) + ' ' + d.getDate() + ' ' + MOIS[d.getMonth()].toLowerCase()) + ' · ' + hhmm(d); }
  function clubsList() { return (Array.isArray(window.CASA_CLUBS) ? window.CASA_CLUBS : []).filter(function (c) { return c && c.id && c.name && !c.masquer; }); }
  function clubOf(id) { return clubsList().find(function (c) { return c.id === id; }) || null; }
  function initiales(n) { return String(n || '').split(/[\s’'-]+/).filter(Boolean).map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toUpperCase(); }
  // Section jeunes : prénom + initiale du nom, rien d'autre
  function nomCourt(prenom, nom) {
    var p = String(prenom || '').trim().replace(/\s+/g, ' ').slice(0, 30); var i = String(nom || '').trim().charAt(0).toUpperCase();
    return p ? (p.charAt(0).toUpperCase() + p.slice(1)) + (i ? ' ' + i + '.' : '') : '';
  }

  // ---------- chargements ----------
  function resetIfUserChanged() { var u = uid(); if (u !== D.user) { D.user = u; D.comptes = null; D.mine = null; D.clubs = {}; D.home = null; } }
  function loadMine(app) {
    if (!uid() || busy.mine) return; busy.mine = 1;
    db(function (c) { return c.from('vestiaire_membres').select('*').eq('user_id', uid()).order('cree_le'); })
      .then(function (r) { D.mine = r || []; }, function (e) { D.mine = []; fail(app, e); })
      .then(function () { busy.mine = 0; tick(app); });
  }
  function loadClub(app, club, force) {
    if (!club || busy['c' + club] || (!force && D.clubs[club])) return; busy['c' + club] = 1;
    var cd = D.clubs[club] || { events: [], posts: [], comptes: {}, presences: [], membres: [], staff: false };
    var A = C(); if (!A) { busy['c' + club] = 0; return; }
    var u = uid(); // si la personne connectée change pendant le chargement, le résultat est ignoré et relu
    // Les matchs et plateaux du jour restent affichés jusqu'à leur fin (et 8 heures après le début s'ils n'ont pas d'heure de fin),
    // pour que le direct reste ouvert ; le match d'un lien ?plateau= est toujours chargé.
    var iso = function (t) { return '"' + new Date(t).toISOString().replace(/\.\d+Z$/, 'Z') + '"'; };
    var lie = ui(app).plOpen;
    var evs = db(function (c) { return c.from('vestiaire_evenements').select('*').eq('club', club).or('debut.gte.' + iso(Date.now() - 3 * 3600000) + ',fin.gte.' + iso(Date.now()) + ',and(type.neq.entrainement,debut.gte.' + iso(Date.now() - 8 * 3600000) + ')').order('debut').limit(60); })
      .then(function (rows) {
        rows = rows || [];
        if (!lie || !/^[0-9a-f-]{36}$/i.test(lie) || rows.some(function (e) { return e.id === lie; })) return rows;
        return db(function (c) { return c.from('vestiaire_evenements').select('*').eq('id', lie).eq('club', club).limit(1); }).then(function (r) { return (r || []).concat(rows); }, function () { return rows; });
      });
    var fil = db(function (c) { return c.from('vestiaire_fil').select('*').eq('club', club).order('epingle', { ascending: false }).order('cree_le', { ascending: false }).limit(60); });
    var staff = uid() ? db(function (c) { return c.rpc('vs_staff', { c: club }); }).catch(function () { return false; }) : Promise.resolve(false);
    Promise.all([evs, fil, staff]).then(function (r) {
      cd = { events: r[0] || [], posts: r[1] || [], staff: r[2] === true, comptes: {}, presences: [], membres: [] };
      var ids = cd.events.map(function (e) { return e.id; });
      var jobs = [];
      if (ids.length) jobs.push(db(function (c) { return c.rpc('vs_comptes', { ids: ids }); }).then(function (rows) { (rows || []).forEach(function (x) { cd.comptes[x.evenement_id] = x; }); }, function () {}));
      if (uid() && ids.length) jobs.push(db(function (c) { return c.from('vestiaire_presences').select('evenement_id, membre_id, reponse, vestiaire_membres(nom, section)').in('evenement_id', ids); }).then(function (rows) { cd.presences = rows || []; }, function () {}));
      if (uid() && ids.length) jobs.push(resume(ids).then(function (m) { cd.covoit = m; }));
      if (uid() && cd.staff) jobs.push(db(function (c) { return c.from('vestiaire_membres').select('*').eq('club', club).order('cree_le'); }).then(function (rows) { cd.membres = rows || []; }, function () {}));
      return Promise.all(jobs);
    }).then(function () { if (D.user === u) { D.clubs[club] = cd; D.sqlMissing = false; } }, function (e) { if (D.user === u) { D.clubs[club] = cd; fail(app, e); } })
      .then(function () { busy['c' + club] = 0; tick(app); });
  }
  // Accueil : les clubs de l'abonné (s'il est membre), sinon les dernières nouvelles de tous les vestiaires
  function loadHome(app, clubs) {
    if (busy.home || (D.home && Date.now() - D.home.at < 120000 && D.home.key === clubs.join(','))) return; busy.home = 1;
    var u = uid(), iso = function (t) { return '"' + new Date(t).toISOString().replace(/\.\d+Z$/, 'Z') + '"'; };
    var evs = db(function (c) { var q = c.from('vestiaire_evenements').select('*').or('debut.gte.' + iso(Date.now() - 2 * 3600000) + ',fin.gte.' + iso(Date.now()) + ',and(type.neq.entrainement,debut.gte.' + iso(Date.now() - 8 * 3600000) + ')').eq('annule', false).order('debut').limit(clubs.length ? 8 : 4); return clubs.length ? q.in('club', clubs) : q; });
    var fil = db(function (c) { var q = c.from('vestiaire_fil').select('*').order('cree_le', { ascending: false }).limit(3); return clubs.length ? q.in('club', clubs) : q; });
    Promise.all([evs, fil]).then(function (r) {
      var h = { at: Date.now(), key: clubs.join(','), events: r[0] || [], posts: r[1] || [], comptes: {}, presences: [] };
      var ids = h.events.map(function (e) { return e.id; }); var jobs = [];
      if (ids.length) jobs.push(db(function (c) { return c.rpc('vs_comptes', { ids: ids }); }).then(function (rows) { (rows || []).forEach(function (x) { h.comptes[x.evenement_id] = x; }); }, function () {}));
      if (ids.length && clubs.length) jobs.push(resume(ids).then(function (m) { h.covoit = m; }));
      if (ids.length && clubs.length) jobs.push(db(function (c) { return c.from('vestiaire_presences').select('evenement_id, membre_id, reponse').in('evenement_id', ids); }).then(function (rows) { h.presences = rows || []; }, function () {}));
      return Promise.all(jobs).then(function () { if (D.user === u) { D.home = h; D.sqlMissing = false; } });
    }).catch(function (e) { D.home = { at: Date.now(), key: clubs.join(','), events: [], posts: [], comptes: {}, presences: [] }; fail(app, e); })
      .then(function () { busy.home = 0; tick(app); });
  }
  function refresh(app, club) { if (club) loadClub(app, club, true); D.home = null; tick(app); }

  // ---------- actions ----------
  function repondre(app, ev, m, rep) {
    var cur = presenceOf(ev.id, m.id);
    var p = cur === rep
      ? db(function (c) { return c.from('vestiaire_presences').delete().eq('evenement_id', ev.id).eq('membre_id', m.id); })
      : db(function (c) { return c.from('vestiaire_presences').upsert({ evenement_id: ev.id, membre_id: m.id, reponse: rep }, { onConflict: 'evenement_id,membre_id' }); });
    // Réponse affichée tout de suite, puis relue
    [D.clubs[ev.club], D.home].forEach(function (cd) {
      if (!cd) return; cd.presences = (cd.presences || []).filter(function (x) { return !(x.evenement_id === ev.id && x.membre_id === m.id); });
      if (cur !== rep) cd.presences.push({ evenement_id: ev.id, membre_id: m.id, reponse: rep, vestiaire_membres: { nom: m.nom, section: m.section } });
    });
    tick(app);
    p.then(function () { app.say(cur === rep ? 'Réponse retirée.' : 'C’est noté : ' + REPS.find(function (r) { return r[0] === rep; })[1].toLowerCase() + (m.qualite === 'parent' ? ' pour ' + m.nom : '') + '.'); refresh(app, ev.club); },
      function (e) { app.say('Réponse non enregistrée : ' + e.message); refresh(app, ev.club); });
  }
  function presenceOf(eid, mid) {
    var all = [];
    Object.keys(D.clubs).forEach(function (k) { all = all.concat(D.clubs[k].presences || []); });
    if (D.home) all = all.concat(D.home.presences || []);
    var p = all.find(function (x) { return x.evenement_id === eid && x.membre_id === mid; });
    return p ? p.reponse : null;
  }
  // Mes inscriptions validées qui peuvent répondre à cet événement
  function repondants(ev) {
    return (D.mine || []).filter(function (m) { return m.statut === 'valide' && m.club === ev.club && (ev.section === 'club' || ev.section === m.section) && m.qualite !== 'encadrant' && (!ev.equipe || !m.equipe || ev.equipe.toLowerCase() === m.equipe.toLowerCase()); });
  }

  // ---------- vues ----------
  function ui(app) { return app.state.vs || {}; }
  function set(app, patch) { app.setState({ vs: Object.assign({}, ui(app), patch) }); }
  function setForm(app, k, patch) { var o = {}; o[k] = Object.assign({}, ui(app)[k] || {}, patch); set(app, o); }
  function val(e) { return e && e.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e; }
  function onF(app, k, f) { return function (e) { var o = {}; o[f] = val(e); setForm(app, k, o); }; }
  function opts(map) { return Object.keys(map).map(function (k) { return { v: k, l: map[k] }; }); }

  // « CTC MONT VALÉRIEN - SURESNES » → « CTC Mont Valérien - Suresnes » (sigles courts gardés en capitales)
  var PETITS = { de: 1, du: 1, des: 1, la: 1, le: 1, les: 1, et: 1, en: 1, sur: 1, sous: 1, aux: 1, au: 1 };
  function nomEquipe(s) {
    s = String(s || '').trim();
    var lettres = s.replace(/[^A-Za-zÀ-ÿ]/g, '');
    if (lettres.length < 6 || lettres !== lettres.toUpperCase()) return s;
    var i = 0;
    return s.replace(/[A-Za-zÀ-ÿ]+/g, function (w) {
      var lw = w.toLowerCase(), first = i++ === 0;
      if (!first && PETITS[lw]) return lw;
      if (!first && /^[dl]$/.test(lw)) return lw;
      if (w.length <= 3 && !PETITS[lw]) return w;
      return lw.charAt(0).toUpperCase() + lw.slice(1);
    });
  }
  function eventVals(app, ev, cd, mode) {
    var d = new Date(ev.debut), f = ev.fin ? new Date(ev.fin) : null, U = ui(app);
    var cpt = (cd.comptes || {})[ev.id] || null;
    var nP = cpt ? cpt.presents : 0, nA = cpt ? cpt.absents : 0, nI = cpt ? cpt.incertains : 0;
    var bits = []; if (nP) bits.push(nP + (nP > 1 ? ' présents' : ' présent')); if (nI) bits.push(nI + ' peut-être'); if (nA) bits.push(nA + (nA > 1 ? ' absents' : ' absent'));
    var club = clubOf(ev.club);
    // Match : l'adversaire reste toujours affiché, précédé d'une icône (maison = à domicile, car = déplacement) ;
    // le titre éventuel s'inscrit au-dessus, sans le remplacer.
    var adv = ev.type === 'match' && ev.adversaire ? nomEquipe(ev.adversaire) : '', ext = ev.domicile === false;
    var matchTxt = adv ? (ext ? 'Déplacement à ' : 'Contre ') + adv : '';
    var titre = adv ? (ev.titre ? ev.titre + ' · ' + matchTxt : matchTxt) : ev.titre || (ev.type === 'match' ? 'Match' : TYPES[ev.type] || 'Rendez-vous');
    var reps = repondants(ev).map(function (m) {
      var cur = presenceOf(ev.id, m.id);
      return { nom: m.qualite === 'parent' ? 'Pour ' + m.nom : 'Ma réponse', boutons: REPS.map(function (r) { return { label: r[1], pressed: cur === r[0] ? 'true' : 'false', cls: 'vs-r-' + r[0] + (cur === r[0] ? ' is-on' : ''), pick: function () { repondre(app, ev, m, r[0]); } }; }) };
    });
    var open = U.evOpen === ev.id;
    var liste = [];
    if (open) {
      var pres = (cd.presences || []).filter(function (p) { return p.evenement_id === ev.id; });
      liste = REPS.map(function (r) { var noms = pres.filter(function (p) { return p.reponse === r[0]; }).map(function (p) { return (p.vestiaire_membres || {}).nom || 'Membre'; }).sort(); return { label: r[1], n: String(noms.length), noms: noms.join(', ') || '—', cls: 'vs-r-' + r[0] }; });
      if (cd.staff) {
        var deja = {}; pres.forEach(function (p) { deja[p.membre_id] = 1; });
        var sans = (cd.membres || []).filter(function (m) { return m.statut === 'valide' && m.qualite !== 'encadrant' && (ev.section === 'club' || ev.section === m.section) && !deja[m.id]; }).map(function (m) { return m.nom; }).sort();
        liste.push({ label: 'Sans réponse', n: String(sans.length), noms: sans.join(', ') || '—', cls: 'vs-r-sans' });
      }
    }
    var fe = ui(app).evForm || {}, editing = mode !== 'home' && !!fe.open && !!fe.id && fe.id === ev.id;
    var canSee = cd.staff || (ev.section !== 'jeunes' && (D.mine || []).some(function (m) { return m.statut === 'valide' && m.club === ev.club && m.section === 'seniors'; })); // les présences des jeunes : le club seulement
    return {
      id: ev.id, jour: JOURS[d.getDay()], num: String(d.getDate()), mois: MOIS[d.getMonth()], heure: hhmm(d) + (f ? ' – ' + hhmm(f) : ''), quand: quandLong(d),
      type: TYPES[ev.type] || 'Rendez-vous', typeCls: 'vs-t-' + ev.type, titre: titre, isMatch: !!adv, notMatch: !adv, sur: adv ? ev.titre || '' : '', hasSur: !!(adv && ev.titre), adv: adv, ext: ext, dom: !ext, lieuMatch: ext ? 'En déplacement' : 'À domicile', lieu: ev.lieu || '', hasLieu: !!ev.lieu,
      section: SECTIONS[ev.section] + (ev.equipe ? ' · ' + ev.equipe : ''), note: ev.note || '', hasNote: !!ev.note,
      annule: !!ev.annule, actif: !ev.annule, cls: (ev.annule ? 'is-annule' : '') + (editing ? ' is-edit' : ''),
      editing: editing,   // « Modifier » ouvre le formulaire sous cette séance, pas en haut du planning
      club: club ? club.name : '', hasClub: mode === 'home' && !!club, openClub: function () { app.go('vestiaire', { vsClub: ev.club }); },
      comptes: bits.join(' · '), hasComptes: bits.length > 0 && !ev.annule,
      reps: ev.annule ? [] : reps, canAnswer: !ev.annule && reps.length > 0,
      // Covoiturage : visible des familles concernées et du club, si supabase/vestiaire-covoiturage.sql est lancé
      hasCovoit: !ev.annule && !!uid() && !!(cd.covoit || {})[ev.id] && (mode !== 'home' || ev.type === 'match' || (cd.covoit[ev.id].voitures + cd.covoit[ev.id].besoins) > 0), covoitLabel: covoitLabel((cd.covoit || {})[ev.id]),
      covoitOpen: mode !== 'home' && U.cvOpen === ev.id, covoitPressed: U.cvOpen === ev.id ? 'true' : 'false',
      toggleCovoit: function () { if (mode === 'home') { app.go('vestiaire', { vsClub: ev.club, vs: Object.assign({}, ui(app), { cvOpen: ev.id }) }); return; } set(app, { cvOpen: U.cvOpen === ev.id ? null : ev.id }); },
      cv: mode !== 'home' && U.cvOpen === ev.id ? covoitVals(app, ev, cd) : { ready: false, loading: false },
      // Le direct du plateau : visible des familles de la section et du club (pas pour les entraînements)
      hasDirect: accesDirect(ev, cd) && (mode !== 'home' || aujourdhui(ev)), directLive: enDirect(ev) && aujourdhui(ev),
      directLabel: mode === 'home' ? 'Aujourd’hui : suivre le match en direct' : aujourdhui(ev) ? 'Le direct du match · prévenir les parents' : 'Le direct du match · me prévenir',
      directOpen: mode !== 'home' && U.plOpen === ev.id, directPressed: U.plOpen === ev.id ? 'true' : 'false',
      toggleDirect: function () { if (mode === 'home') { app.go('vestiaire', { vsClub: ev.club, vs: Object.assign({}, ui(app), { plOpen: ev.id }) }); return; } set(app, { plOpen: U.plOpen === ev.id ? null : ev.id }); },
      pl: mode !== 'home' && U.plOpen === ev.id && accesDirect(ev, cd) ? directVals(app, ev, cd, titre) : { ready: false, loading: false },
      canList: mode !== 'home' && canSee && !!uid(), listOpen: open, liste: liste, listLabel: open ? 'Masquer les réponses' : 'Qui vient ?',
      toggleList: function () { set(app, { evOpen: open ? null : ev.id }); },
      isStaff: mode !== 'home' && !!cd.staff,
      edit: function () { var dd = new Date(ev.debut); set(app, { evForm: { open: true, id: ev.id, type: ev.type, section: ev.section, equipe: ev.equipe || '', titre: ev.titre || '', date: dd.getFullYear() + '-' + pad(dd.getMonth() + 1) + '-' + pad(dd.getDate()), heure: pad(dd.getHours()) + ':' + pad(dd.getMinutes()), duree: ev.fin ? String(Math.round((new Date(ev.fin) - dd) / 60000)) : '', lieu: ev.lieu || '', adversaire: ev.adversaire || '', domicile: ev.domicile === false ? 'ext' : 'dom', note: ev.note || '', repeter: '1' }, imp: { open: false } }); setTimeout(function () { try { var el = document.getElementById('vs-ev-' + ev.id); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {} }, 60); },
      annuler: function () { db(function (c) { return c.from('vestiaire_evenements').update({ annule: !ev.annule }).eq('id', ev.id); }).then(function () { app.say(ev.annule ? 'Événement rétabli.' : 'Événement annulé : il reste affiché, barré.'); refresh(app, ev.club); }, function (e) { app.say(e.message); }); },
      annulerLabel: ev.annule ? 'Rétablir' : 'Annuler',
      suppr: function () { if (!window.confirm('Supprimer définitivement « ' + titre + ' » du planning ?')) return; db(function (c) { return c.from('vestiaire_evenements').delete().eq('id', ev.id); }).then(function () { app.say('Supprimé du planning.'); refresh(app, ev.club); }, function (e) { app.say(e.message); }); }
    };
  }

  // ---------- Covoiturage et messages du déplacement (supabase/vestiaire-covoiturage.sql) ----------
  // Privé : réservé au club et aux familles de la section concernée. Les enfants ne sont nommés que pour leur parent,
  // le conducteur qui les emmène et le club.
  var SENS = { aller_retour: 'Aller et retour', aller: 'Aller seulement', retour: 'Retour seulement' };
  D.cv = {}; D.cvMissing = false;
  function resume(ids) {
    return db(function (c) { return c.rpc('vs_covoit_resume', { ids: ids }); }).then(function (rows) {
      var m = {}; (rows || []).forEach(function (x) { m[x.evenement_id] = x; }); D.cvMissing = false; return m;
    }, function (e) { if (missing(e)) D.cvMissing = true; return {}; });
  }
  function loadCovoit(app, eid) {
    if (busy['cv' + eid]) return; busy['cv' + eid] = 1;
    Promise.all([
      db(function (c) { return c.from('vestiaire_trajets').select('*').eq('evenement_id', eid).order('cree_le'); }),
      db(function (c) { return c.rpc('vs_places_prises', { eid: eid }); }),
      db(function (c) { return c.from('vestiaire_passagers').select('trajet_id, membre_id, user_id, nom'); }),
      db(function (c) { return c.from('vestiaire_besoins').select('*').eq('evenement_id', eid); }),
      db(function (c) { return c.from('vestiaire_messages').select('*').eq('evenement_id', eid).order('cree_le').limit(200); })
    ]).then(function (r) {
      var prises = {}; (r[1] || []).forEach(function (x) { prises[x.trajet_id] = x.prises; });
      var tids = (r[0] || []).map(function (t) { return t.id; });
      D.cv[eid] = { at: Date.now(), trajets: r[0] || [], prises: prises, passagers: (r[2] || []).filter(function (p) { return tids.indexOf(p.trajet_id) >= 0; }), besoins: r[3] || [], messages: r[4] || [] };
    }, function (e) { D.cv[eid] = { at: Date.now(), trajets: [], prises: {}, passagers: [], besoins: [], messages: [], err: e.message }; })
      .then(function () { busy['cv' + eid] = 0; tick(app); });
  }
  function cvAct(app, ev, p, msg) {
    return p.then(function () { if (msg) app.say(msg); delete D.cv[ev.id]; loadCovoit(app, ev.id); if (D.clubs[ev.club]) loadClub(app, ev.club, true); D.home = null; },
      function (e) { app.say(e.message); });
  }
  function covoitLabel(r) {
    if (!r) return 'Covoiturage';
    var libres = Math.max(0, r.places - r.prises), bits = [];
    if (r.voitures) bits.push(libres ? libres + (libres > 1 ? ' places libres' : ' place libre') : 'voitures complètes');
    if (r.besoins) bits.push(r.besoins + ' cherche' + (r.besoins > 1 ? 'nt' : '') + ' une place');
    if (!r.voitures && !r.besoins) bits.push('proposer ou chercher une place');
    if (r.messages) bits.push(r.messages + ' message' + (r.messages > 1 ? 's' : ''));
    return 'Covoiturage · ' + bits.join(' · ');
  }
  function covoitVals(app, ev, cd) {
    var U = ui(app), x = D.cv[ev.id], me = uid();
    if (!x) { loadCovoit(app, ev.id); return { loading: true, ready: false }; }
    var miens = repondants(ev);
    var placeDe = function (mid) { var p = x.passagers.find(function (q) { return q.membre_id === mid; }); return p ? p.trajet_id : null; };
    var cherche = function (mid) { return x.besoins.some(function (b) { return b.membre_id === mid; }); };
    var pourQui = function (m) { return m.qualite === 'parent' ? m.nom : 'moi'; };
    var voitures = x.trajets.map(function (t) {
      var pris = x.prises[t.id] || 0, libres = Math.max(0, t.places - pris), mine = t.user_id === me;
      var noms = x.passagers.filter(function (p) { return p.trajet_id === t.id; }).map(function (p) { return p.nom || 'Passager'; });
      var actions = [];
      miens.forEach(function (m) {
        var ici = placeDe(m.id);
        if (ici === t.id) actions.push({ label: 'Annuler la place (' + pourQui(m) + ')', cls: 'btn-ghost', go: function () { cvAct(app, ev, db(function (c) { return c.from('vestiaire_passagers').delete().eq('trajet_id', t.id).eq('membre_id', m.id); }), 'Place annulée.'); } });
        else if (!ici && libres > 0 && !mine) actions.push({ label: 'Réserver une place (' + pourQui(m) + ')', cls: 'btn-gold', go: function () { cvAct(app, ev, db(function (c) { return c.from('vestiaire_passagers').insert({ trajet_id: t.id, membre_id: m.id }); }), 'Place réservée avec ' + String(t.conducteur || '').split(' · ')[0] + '.'); } });
      });
      return {
        conducteur: t.conducteur || 'Un parent', sens: SENS[t.sens] || '', rdv: [t.rdv_lieu, t.rdv_heure ? t.rdv_heure.replace(/^0/, '').replace(':', ' h ') : ''].filter(Boolean).join(' · '), hasRdv: !!(t.rdv_lieu || t.rdv_heure),
        places: libres ? libres + ' sur ' + t.places + (libres > 1 ? ' places libres' : ' place libre') : 'Complet (' + t.places + ' places)', complet: !libres, cls: libres ? '' : 'is-full',
        tel: t.telephone || '', hasTel: !!t.telephone, telHref: 'tel:' + String(t.telephone || '').replace(/[^+0-9]/g, ''), note: t.note || '', hasNote: !!t.note,
        noms: noms.join(', '), hasNoms: noms.length > 0, mine: mine, actions: actions, hasActions: actions.length > 0,
        canDel: mine || !!cd.staff, del: function () { if (!window.confirm('Retirer cette voiture ? Les familles inscrites devront trouver une autre place.')) return; cvAct(app, ev, db(function (c) { return c.from('vestiaire_trajets').delete().eq('id', t.id); }), 'Voiture retirée.'); }
      };
    });
    var besoinsMiens = miens.filter(function (m) { return !placeDe(m.id); }).map(function (m) {
      var deja = cherche(m.id);
      return { label: deja ? 'Je ne cherche plus de place (' + pourQui(m) + ')' : 'Je cherche une place (' + pourQui(m) + ')', cls: deja ? 'btn-ghost' : 'btn-dark',
        go: function () { cvAct(app, ev, deja ? db(function (c) { return c.from('vestiaire_besoins').delete().eq('evenement_id', ev.id).eq('membre_id', m.id); }) : db(function (c) { return c.from('vestiaire_besoins').insert({ evenement_id: ev.id, membre_id: m.id }); }), deja ? 'Demande retirée.' : 'C’est noté : les familles du déplacement voient qu’une place est cherchée.'); } };
    });
    var r = (cd.covoit || {})[ev.id] || {};
    var nB = r.besoins || x.besoins.length;
    var f = U.cvForm && U.cvForm.eid === ev.id ? U.cvForm : { eid: ev.id };
    var on = function (k) { return function (e) { var o = Object.assign({}, f); o[k] = val(e); set(app, { cvForm: o }); }; };
    var m = U.cvMsg && U.cvMsg.eid === ev.id ? U.cvMsg : { eid: ev.id };
    return {
      ready: true, loading: false, err: x.err || '', hasErr: !!x.err,
      voitures: voitures, hasVoitures: voitures.length > 0, noVoitures: !voitures.length,
      besoins: nB ? nB + (nB > 1 ? ' personnes cherchent une place' : ' personne cherche une place') : '', hasBesoins: nB > 0,
      besoinsNoms: cd.staff ? x.besoins.map(function (b) { var mm = (cd.membres || []).find(function (k) { return k.id === b.membre_id; }); return mm ? mm.nom : ''; }).filter(Boolean).join(', ') : '',
      besoinsMiens: besoinsMiens, hasBesoinsMiens: besoinsMiens.length > 0,
      offre: {
        open: !!f.open, closed: !f.open, toggle: function () { set(app, { cvForm: f.open ? { eid: ev.id } : { eid: ev.id, open: true, places: '3', sens: 'aller_retour' } }); },
        places: f.places || '3', onPlaces: on('places'), placesOpts: [1, 2, 3, 4, 5, 6, 7].map(function (k) { return { v: String(k), l: k + (k > 1 ? ' places' : ' place') }; }),
        sens: f.sens || 'aller_retour', onSens: on('sens'), sensOpts: opts(SENS),
        lieu: f.lieu || '', onLieu: on('lieu'), heure: f.heure || '', onHeure: on('heure'), note: f.note || '', onNote: on('note'),
        partageTel: !!f.partageTel, onPartageTel: on('partageTel'), tel: f.tel || '', onTel: on('tel'),
        err: f.err || '', hasErr: !!f.err, busy: !!f.busy, label: f.busy ? 'Envoi…' : 'Proposer ma voiture',
        send: function () {
          var tel = f.partageTel ? String(f.tel || '').trim() : '';
          if (f.partageTel && !/^\+?[0-9 .]{8,20}$/.test(tel)) return set(app, { cvForm: Object.assign({}, f, { err: 'Numéro de téléphone invalide.' }) });
          set(app, { cvForm: Object.assign({}, f, { busy: true, err: '' }) });
          db(function (c) { return c.from('vestiaire_trajets').insert({ evenement_id: ev.id, places: parseInt(f.places, 10) || 3, sens: f.sens || 'aller_retour', rdv_lieu: String(f.lieu || '').trim().slice(0, 120) || null, rdv_heure: /^\d\d:\d\d$/.test(f.heure || '') ? f.heure : null, telephone: tel || null, note: String(f.note || '').trim().slice(0, 200) || null }); })
            .then(function () { set(app, { cvForm: { eid: ev.id } }); app.say('Merci ! Votre voiture est proposée aux familles du déplacement.'); delete D.cv[ev.id]; loadCovoit(app, ev.id); if (D.clubs[ev.club]) loadClub(app, ev.club, true); },
              function (e) { set(app, { cvForm: Object.assign({}, f, { busy: false, err: e.message }) }); });
        }
      },
      messages: x.messages.map(function (k) { var a = String(k.auteur || 'Membre').split(' · '); return { auteur: a[0], role: a[1] || '', quand: ilya(k.cree_le), texte: k.texte, ini: initiales(a[0]), mine: k.user_id === me,
        canDel: k.user_id === me || !!cd.staff, del: function () { cvAct(app, ev, db(function (c) { return c.from('vestiaire_messages').delete().eq('id', k.id); }), 'Message supprimé.'); } }; }),
      hasMessages: x.messages.length > 0,
      msg: { texte: m.texte || '', onTexte: function (e) { set(app, { cvMsg: { eid: ev.id, texte: val(e) } }); }, busy: !!m.busy,
        send: function () { var t = String(m.texte || '').trim(); if (!t) return; set(app, { cvMsg: { eid: ev.id, texte: t, busy: true } });
          db(function (c) { return c.from('vestiaire_messages').insert({ evenement_id: ev.id, texte: t.slice(0, 500) }); }).then(function () { set(app, { cvMsg: { eid: ev.id } }); delete D.cv[ev.id]; loadCovoit(app, ev.id); }, function (e) { set(app, { cvMsg: { eid: ev.id, texte: t } }); app.say(e.message); }); } },
      refresh: function () { delete D.cv[ev.id]; loadCovoit(app, ev.id); }
    };
  }
  // ---------- Le direct du plateau (supabase/vestiaire-direct.sql) ----------
  // Pendant un match ou un plateau, le coach ou un parent sur place touche « Coup d'envoi », « But ! », « Fin du match » :
  // les parents absents qui ont touché « Me prévenir » reçoivent une notification. Lien à partager : /?plateau=<id>&club=<club>.
  // Le prénom d'un buteur (jeunes) n'est montré et envoyé qu'à son parent et au club.
  D.pl = {}; D.suivis = null; D.plMissing = false;
  var FAITS = { debut: 'Coup d’envoi', but: 'But !', fin: 'Fin du match', info: 'Message' };
  var plTimer = null;
  function lienPlateau(ev) { return location.origin + '/?plateau=' + ev.id + '&club=' + encodeURIComponent(ev.club); }
  // Fenêtre du direct : 6 heures avant le début, jusqu'à 18 heures après la fin (comme supabase/vestiaire-direct.sql)
  function enDirect(ev) { var t = Date.now(), d = new Date(ev.debut).getTime(), f = ev.fin ? new Date(ev.fin).getTime() : d; return !ev.annule && t >= d - 6 * 3600000 && t <= f + 18 * 3600000; }
  function aujourdhui(ev) { var t = Date.now(), d = new Date(ev.debut).getTime(), f = ev.fin ? new Date(ev.fin).getTime() : d + 3 * 3600000; return !ev.annule && t >= d - 2 * 3600000 && t <= f + 2 * 3600000; }
  // Le direct concerne les familles validées de la section et le club
  function accesDirect(ev, cd) {
    if (!uid() || ev.type === 'entrainement') return false;
    return !!(cd && cd.staff) || (D.mine || []).some(function (m) { return m.statut === 'valide' && m.club === ev.club && (m.staff || ev.section === 'club' || m.section === ev.section); });
  }
  function loadSuivis(app) {
    if (!uid() || busy.suivis || D.suivis) return; busy.suivis = 1;
    db(function (c) { return c.from('vestiaire_suivis').select('*').eq('user_id', uid()); })
      .then(function (r) { D.suivis = r || []; }, function (e) { D.suivis = []; if (missing(e)) D.plMissing = true; })
      .then(function () { busy.suivis = 0; tick(app); });
  }
  function loadDirect(app, eid) {
    if (busy['pl' + eid]) return; busy['pl' + eid] = 1;
    db(function (c) { return c.from('vestiaire_faits').select('*').eq('evenement_id', eid).order('cree_le', { ascending: false }).limit(120); })
      .then(function (r) { D.pl[eid] = { at: Date.now(), faits: r || [] }; D.plMissing = false; },
        function (e) { if (missing(e)) D.plMissing = true; D.pl[eid] = { at: Date.now(), faits: [], err: missing(e) ? '' : e.message }; })
      .then(function () { busy['pl' + eid] = 0; tick(app); });
  }
  // Tant que le direct est ouvert, on relit toutes les 20 secondes
  function suivreOuvert(app) {
    if (plTimer) return;
    plTimer = setInterval(function () {
      var eid = ui(app).plOpen;
      if (!eid || app.state.view !== 'vestiaire') { clearInterval(plTimer); plTimer = null; return; }
      if (document.hidden) return;
      loadDirect(app, eid);
    }, 20000);
  }
  function suiviDe(ev, tous) { return (D.suivis || []).find(function (s) { return tous ? (!s.evenement_id && s.club === ev.club) : s.evenement_id === ev.id; }) || null; }
  // Active les notifications de cet appareil (doit partir du toucher), puis enregistre le suivi
  function basculerSuivi(app, ev, tous) {
    var s = suiviDe(ev, tous);
    if (s) {
      db(function (c) { return c.from('vestiaire_suivis').delete().eq('id', s.id); })
        .then(function () { D.suivis = (D.suivis || []).filter(function (x) { return x.id !== s.id; }); app.say(tous ? 'Vous ne serez plus prévenu pour tous les matchs du club.' : 'Vous ne serez plus prévenu pour ce match.'); tick(app); }, function (e) { app.say(e.message); });
      return;
    }
    var N = window.CasaNotif;
    var notif = N && N.activer ? N.activer().then(function () { return ''; }, function (e) { return e.message || 'Notifications non activées.'; }) : Promise.resolve('Les notifications ne sont pas disponibles sur ce navigateur.');
    notif.then(function (avert) {
      return db(function (c) { return c.from('vestiaire_suivis').insert(tous ? { club: ev.club } : { club: ev.club, evenement_id: ev.id }).select('*'); }).then(function (r) {
        D.suivis = (D.suivis || []).concat(r || []);
        app.say(avert ? 'C’est noté, mais attention : ' + avert : tous ? 'C’est noté : vous serez prévenu pendant tous les matchs du club.' : 'C’est noté : vous serez prévenu au coup d’envoi, à chaque but et à la fin du match.');
        tick(app);
      });
    }).catch(function (e) { app.say(missing(e) ? 'Le direct du plateau n’est pas encore ouvert sur le site.' : e.message); });
  }
  function partagerLien(app, ev, titre) {
    var url = lienPlateau(ev), texte = 'Suivez le match en direct (' + titre + ') et soyez prévenu à chaque but :';
    if (navigator.share) { navigator.share({ title: 'Le direct du plateau · BE+', text: texte, url: url }).catch(function () {}); return; }
    var copie = navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(url) : Promise.reject();
    copie.then(function () { app.say('Lien copié : collez-le dans le groupe des parents.'); }, function () { window.prompt('Copiez ce lien et envoyez-le aux parents :', url); });
  }
  function directVals(app, ev, cd, titre) {
    var U = ui(app), x = D.pl[ev.id], me = uid();
    loadSuivis(app);
    if (!x) { loadDirect(app, ev.id); return { ready: false, loading: true }; }
    suivreOuvert(app);
    var f = U.plForm && U.plForm.eid === ev.id ? U.plForm : { eid: ev.id };
    var on = function (k) { return function (e) { var o = Object.assign({}, f); o[k] = val(e); set(app, { plForm: o }); }; };
    var nomDe = function (mid) {
      var m = (D.mine || []).find(function (k) { return k.id === mid; }) || (cd.membres || []).find(function (k) { return k.id === mid; });
      return m ? m.nom : '';
    };
    // Buteurs possibles : le club choisit n'importe quel joueur de la section ; un parent, seulement son enfant
    var buteurs = (cd.staff ? (cd.membres || []).filter(function (m) { return m.statut === 'valide' && m.qualite !== 'encadrant' && !m.staff && (ev.section === 'club' || m.section === ev.section) && (!ev.equipe || !m.equipe || ev.equipe.toLowerCase() === m.equipe.toLowerCase()); }) : repondants(ev))
      .map(function (m) { return { v: m.id, l: m.qualite === 'parent' || cd.staff ? m.nom : 'Moi (' + m.nom + ')' }; })
      .sort(function (a, b) { return a.l.localeCompare(b.l, 'fr'); });
    var live = enDirect(ev);
    var envoyer = function (type) {
      if (f.busy) return;
      var texte = String(f.texte || '').trim();
      if (type === 'info' && !texte) return set(app, { plForm: Object.assign({}, f, { err: 'Écrivez votre message.' }) });
      if (type === 'fin' && !window.confirm('Annoncer la fin du match aux parents' + (f.score ? ' (score ' + f.score + ')' : '') + ' ?')) return;
      var row = { evenement_id: ev.id, type: type, adversaire: String(f.adversaire || '').trim().slice(0, 60) || null, score: String(f.score || '').trim().slice(0, 15) || null };
      if (type === 'but' && f.buteur) row.membre_id = f.buteur;
      if (type === 'info') row.texte = texte.slice(0, 140);
      set(app, { plForm: Object.assign({}, f, { busy: type, err: '' }) });
      var co = clubOf(ev.club);
      db(function (c) { return c.from('vestiaire_faits').insert(row).select('id'); }).then(function (r) {
        var id = r && r[0] && r[0].id;
        set(app, { plForm: { eid: ev.id, adversaire: f.adversaire || '', score: type === 'fin' ? '' : f.score || '' } });
        delete D.pl[ev.id]; loadDirect(app, ev.id);
        var dit = type === 'but' ? 'But annoncé' : type === 'debut' ? 'Coup d’envoi annoncé' : type === 'fin' ? 'Fin du match annoncée' : 'Message envoyé';
        if (!id || !C().appel) { app.say(dit + '.'); return; }
        C().appel('notifications', { action: 'plateau', fait: id, club: co ? co.name : '' }).then(function (res) {
          var n = res && res.envoyees || 0;
          app.say(res && res.doublon ? dit + ' (déjà annoncé par quelqu’un d’autre à l’instant : pas de deuxième notification).' : n ? dit + ' : ' + n + ' téléphone' + (n > 1 ? 's' : '') + ' prévenu' + (n > 1 ? 's' : '') + '.' : dit + '. Aucun parent n’a encore demandé à être prévenu : partagez le lien.');
        }, function () { app.say(dit + ' (affiché dans le direct ; notification non envoyée).'); });
      }, function (e) { set(app, { plForm: Object.assign({}, f, { busy: false, err: missing(e) ? 'Le direct du plateau n’est pas encore ouvert sur le site.' : String(e.message || e).replace(/^.*?ERROR:\s*/, '') }) }); });
    };
    var btn = function (type, label, cls) { return { label: f.busy === type ? 'Envoi…' : label, cls: cls, go: function () { envoyer(type); }, busy: !!f.busy }; };
    var buts = x.faits.filter(function (k) { return k.type === 'but'; }).length;
    var sMatch = suiviDe(ev, false), sTous = suiviDe(ev, true);
    return {
      ready: true, loading: false, err: x.err || '', hasErr: !!x.err,
      // Les familles : être prévenu, partager le lien
      suivi: !!(sMatch || sTous), suiviLabel: sMatch ? '✓ Vous êtes prévenu pour ce match' : 'Me prévenir pendant ce match',
      suiviCls: sMatch ? 'btn-ghost' : 'btn-gold', suiviPressed: sMatch ? 'true' : 'false', basculer: function () { basculerSuivi(app, ev, false); },
      tousLabel: sTous ? '✓ Prévenu pour tous les matchs du club' : 'Tous les matchs du club', tousPressed: sTous ? 'true' : 'false', basculerTous: function () { basculerSuivi(app, ev, true); },
      iphone: !!(window.CasaNotif && window.CasaNotif.dernier && window.CasaNotif.dernier() === 'installer'),
      partager: function () { partagerLien(app, ev, titre); },
      // Le fil du direct
      faits: x.faits.map(function (k) {
        var nom = k.type === 'but' && k.membre_id ? nomDe(k.membre_id) : '';
        var t = k.type === 'but' ? (nom ? '⚽ But de ' + nom : '⚽ But !') : k.type === 'debut' ? '▶ Coup d’envoi' : k.type === 'fin' ? '⏹ Fin du match' : '📣 ' + (k.texte || '');
        var d = new Date(k.cree_le);
        return { t: t, sous: [k.adversaire ? 'contre ' + k.adversaire : '', k.score ? 'score ' + k.score : ''].filter(Boolean).join(' · '), heure: hhmm(d), auteur: String(k.auteur || '').split(' · ')[0],
          cls: 'vs-pl-' + k.type, canDel: k.user_id === me || !!cd.staff,
          del: function () { if (!window.confirm('Effacer ce message du direct ? (La notification déjà envoyée ne peut pas être reprise.)')) return; db(function (c) { return c.from('vestiaire_faits').delete().eq('id', k.id); }).then(function () { delete D.pl[ev.id]; loadDirect(app, ev.id); }, function (e) { app.say(e.message); }); } };
      }),
      hasFaits: x.faits.length > 0, noFaits: !x.faits.length, resume: buts ? buts + (buts > 1 ? ' buts annoncés' : ' but annoncé') : '',
      // Sur place : annoncer
      live: live, pasLive: !live,
      adversaire: f.adversaire || '', onAdversaire: on('adversaire'), score: f.score || '', onScore: on('score'),
      buteur: f.buteur || '', onButeur: on('buteur'), buteurs: [{ v: '', l: 'Un but de l’équipe (sans nom)' }].concat(buteurs), hasButeurs: buteurs.length > 0,
      buteurAide: cd.staff ? 'Le prénom n’est envoyé qu’au parent du buteur ; les autres familles reçoivent « But ! ».' : 'Vous pouvez nommer seulement votre enfant ; les autres familles reçoivent « But ! » sans prénom.',
      texte: f.texte || '', onTexte: on('texte'),
      debut: btn('debut', '▶ Coup d’envoi', 'btn-dark'), but: btn('but', '⚽ But !', 'btn-gold'), fin: btn('fin', '⏹ Fin du match', 'btn-dark'), info: btn('info', 'Envoyer', 'btn-ghost'),
      formErr: f.err || '', hasFormErr: !!f.err,
      refresh: function () { delete D.pl[ev.id]; loadDirect(app, ev.id); }
    };
  }
  function postVals(app, p, cd, mode) {
    var club = clubOf(p.club); var mine = !!uid() && p.user_id === uid();
    return {
      id: p.id, auteur: p.auteur_nom || 'Le club', ini: initiales(p.auteur_nom || 'Club'), role: p.auteur_role || '', section: SECTIONS[p.section] || '', secCls: 'vs-s-' + p.section,
      quand: ilya(p.cree_le), texte: p.texte, epingle: !!p.epingle, cls: p.epingle ? 'is-pin' : '',
      club: club ? club.name : '', hasClub: mode === 'home' && !!club, openClub: function () { app.go('vestiaire', { vsClub: p.club }); },
      canDel: mode !== 'home' && (mine || !!(cd && cd.staff)), canPin: mode !== 'home' && !!(cd && cd.staff), pinLabel: p.epingle ? 'Désépingler' : 'Épingler',
      pin: function () { db(function (c) { return c.from('vestiaire_fil').update({ epingle: !p.epingle }).eq('id', p.id); }).then(function () { refresh(app, p.club); }, function (e) { app.say(e.message); }); },
      del: function () { if (!window.confirm('Supprimer ce message du fil ?')) return; db(function (c) { return c.from('vestiaire_fil').delete().eq('id', p.id); }).then(function () { app.say('Message supprimé.'); refresh(app, p.club); }, function (e) { app.say(e.message); }); }
    };
  }

  // Formulaire « Rejoindre le vestiaire »
  function joinVals(app, club) {
    var f = ui(app).join || {}, sec = f.section || 'seniors', q = f.qualite || (sec === 'jeunes' ? 'parent' : 'joueur');
    var jeunes = sec === 'jeunes';
    var send = function () {
      var nom = jeunes ? nomCourt(f.prenom, f.nom) : String(f.affiche || '').trim().replace(/\s+/g, ' ').slice(0, 40);
      if (!club) return setForm(app, 'join', { err: 'Choisissez d’abord votre club.' });
      if (nom.length < 2) return setForm(app, 'join', { err: jeunes ? 'Indiquez le prénom du jeune.' : 'Indiquez le nom à afficher (par exemple « Kader A. »).' });
      if (jeunes && q === 'joueur' && !f.age15) return setForm(app, 'join', { err: 'Moins de 15 ans : c’est un parent qui inscrit le jeune, avec son propre compte.' });
      if (!f.consent) return setForm(app, 'join', { err: 'Cochez la case pour accepter que le club voie votre réponse aux convocations.' });
      setForm(app, 'join', { busy: true, err: '' });
      db(function (c) { return c.from('vestiaire_membres').insert({ club: club, user_id: uid(), nom: nom, section: sec, qualite: jeunes && q === 'encadrant' ? 'encadrant' : q, equipe: String(f.equipe || '').trim().slice(0, 30) || null }); })
        .then(function () { set(app, { join: { open: false } }); app.say('Demande envoyée au club. Vous serez dans le vestiaire dès qu’il l’aura validée.'); D.mine = null; loadMine(app); },
          function (e) { setForm(app, 'join', { busy: false, err: /duplicate|unique/i.test(e.message) ? 'Une demande à ce nom existe déjà pour ce club.' : e.message }); });
    };
    return {
      open: !!f.open, closed: !f.open, toggle: function () { setForm(app, 'join', { open: !f.open, err: '' }); },
      section: sec, onSection: function (e) { setForm(app, 'join', { section: val(e), qualite: val(e) === 'jeunes' ? 'parent' : 'joueur', err: '' }); },
      qualite: q, onQualite: onF(app, 'join', 'qualite'),
      secOpts: [{ v: 'seniors', l: 'Seniors (adultes)' }, { v: 'jeunes', l: 'Jeunes (école de sport, U7 à U18)' }],
      qualOpts: jeunes ? [{ v: 'parent', l: 'Je suis le parent' }, { v: 'joueur', l: 'Je suis le jeune (15 ans ou plus)' }, { v: 'encadrant', l: 'J’encadre une équipe de jeunes' }] : opts(QUAL),
      isJeunes: jeunes, notJeunes: !jeunes, isParent: jeunes && q === 'parent', isJeuneJoueur: jeunes && q === 'joueur',
      prenom: f.prenom || '', onPrenom: onF(app, 'join', 'prenom'), nom: f.nom || '', onNom: onF(app, 'join', 'nom'),
      affiche: f.affiche || '', onAffiche: onF(app, 'join', 'affiche'), equipe: f.equipe || '', onEquipe: onF(app, 'join', 'equipe'),
      age15: !!f.age15, onAge15: onF(app, 'join', 'age15'), consent: !!f.consent, onConsent: onF(app, 'join', 'consent'),
      apercu: jeunes ? (nomCourt(f.prenom, f.nom) || 'Prénom N.') : '', err: f.err || '', hasErr: !!f.err, busy: !!f.busy, send: send,
      sendLabel: f.busy ? 'Envoi…' : 'Envoyer ma demande au club'
    };
  }
  // Importer un planning : captures d'écran, fichiers exportés (PDF, Excel, Word, .csv, agenda .ics) ou texte collé.
  // Lecture dans le navigateur (js/import-resultats.js + js/import-planning.js), puis aperçu modifiable ligne par ligne :
  // rien n'est ajouté au planning avant « Ajouter au planning ».
  function impVals(app, club) {
    var f = ui(app).imp || {};
    var cur = function () { return ui(app).imp || {}; };
    var lire = function (texte, format) {
      var r = window.CasaImportPlanning ? window.CasaImportPlanning.lire(texte) : { lignes: [], ignorees: 0 };
      var c = cur();
      var lignes = (c.lignes || []).concat(r.lignes.map(function (x, i) { return Object.assign({ k: Date.now().toString(36) + i, on: true }, x, { duree: x.duree === '' ? '' : String(x.duree), repeter: String(x.repeter || 1) }); }));
      setForm(app, 'imp', { texte: texte, format: format || r.format || c.format || '', lignes: lignes, ignorees: (c.ignorees || 0) + r.ignorees, busy: false, prog: '', err: lignes.length ? '' : 'Aucune séance reconnue : vérifiez que chaque ligne a une date (ou un jour de la semaine) et une heure, corrigez le texte ci-dessous puis touchez « Relire le texte ».' });
    };
    var fichiers = function (liste) {
      if (!liste.length) return;
      if (!window.CasaImportRes) return setForm(app, 'imp', { err: 'Le lecteur de fichiers n’est pas chargé : rechargez la page.' });
      var textes = [], formats = [], i = 0;
      setForm(app, 'imp', { busy: true, err: '', prog: 'Lecture…' });
      var suivant = function () {
        if (i >= liste.length) { lire(textes.join('\n'), formats.filter(function (x, j) { return formats.indexOf(x) === j; }).join(', ')); return; }
        var fi = liste[i++];
        window.CasaImportRes.extraire(fi, { progres: function (m) { var t = typeof m === 'string' ? m : (m && m.status) || ''; var pc = m && m.progress ? ' ' + Math.round(m.progress * 100) + ' %' : ''; setForm(app, 'imp', { prog: (liste.length > 1 ? 'Fichier ' + i + '/' + liste.length + ' · ' : '') + t + pc }); } })
          .then(function (r) { textes.push(r.texte || ''); formats.push(r.format || ''); }, function (e) { textes.push(''); setForm(app, 'imp', { err: fi.name + ' : ' + (e && e.message || 'lecture impossible') }); })
          .then(suivant);
      };
      suivant();
    };
    var maj = function (k, champ) { return function (e) { var v = val(e); setForm(app, 'imp', { lignes: (cur().lignes || []).map(function (x) { if (x.k !== k) return x; var o = Object.assign({}, x); o[champ] = v; return o; }) }); }; };
    var lignes = (f.lignes || []);
    var choisies = lignes.filter(function (x) { return x.on && x.date && x.heure; });
    var total = choisies.reduce(function (t, x) { return t + Math.max(1, Math.min(20, parseInt(x.repeter, 10) || 1)); }, 0);
    var ajouter = function () {
      if (!choisies.length) return;
      var c = cur(), rows = [];
      choisies.forEach(function (x) {
        var d0 = new Date(x.date + 'T' + x.heure); if (isNaN(d0)) return;
        var dur = parseInt(x.duree, 10), n = Math.max(1, Math.min(20, parseInt(x.repeter, 10) || 1)), type = TYPES[x.type] ? x.type : 'entrainement';
        var base = { club: club, type: type, section: SECTIONS[x.section] ? x.section : (SECTIONS[c.section] ? c.section : 'club'), equipe: String(x.equipe || c.equipe || '').trim().slice(0, 30) || null, titre: String(x.titre || '').trim().slice(0, 80) || null,
          lieu: String(x.lieu || '').trim().slice(0, 120) || null, adversaire: (type === 'match' ? String(x.adversaire || '').trim().slice(0, 80) : '') || null, domicile: type === 'match' ? x.domicile !== 'ext' : null, note: String(x.note || '').trim().slice(0, 300) || null };
        for (var i = 0; i < n; i++) { var d = new Date(d0.getTime()); d.setDate(d.getDate() + 7 * i); rows.push(Object.assign({}, base, { debut: d.toISOString(), fin: dur > 0 ? new Date(d.getTime() + dur * 60000).toISOString() : null })); }
      });
      if (!rows.length) return setForm(app, 'imp', { err: 'Date ou heure invalide sur les lignes choisies.' });
      if (rows.length > 300) return setForm(app, 'imp', { err: rows.length + ' séances d’un coup, c’est trop : 300 au plus. Réduisez les répétitions ou importez en plusieurs fois.' });
      setForm(app, 'imp', { busy: true, err: '', prog: 'Ajout au planning…' });
      db(function (cl) { return cl.from('vestiaire_evenements').insert(rows); })
        .then(function () { set(app, { imp: { open: false } }); app.say(rows.length + (rows.length > 1 ? ' séances ajoutées' : ' séance ajoutée') + ' au planning.'); refresh(app, club); },
          function (e) { setForm(app, 'imp', { busy: false, prog: '', err: e.message }); });
    };
    var repOpts = [1, 2, 4, 6, 8, 10, 12, 16, 20].map(function (k) { return { v: String(k), l: k === 1 ? 'Une fois' : k + ' semaines' }; });
    return {
      open: !!f.open, toggle: function () { set(app, { imp: f.open ? { open: false } : { open: true, section: ui(app).sec && ui(app).sec !== 'club' && ui(app).sec !== 'tout' ? ui(app).sec : 'club', lignes: [] }, evForm: { open: false } }); },
      onFiles: function (e) { var l = Array.prototype.slice.call((e && e.target && e.target.files) || []); try { e.target.value = ''; } catch (x) {} fichiers(l); },
      colle: f.colle || '', onColle: onF(app, 'imp', 'colle'), lireColle: function () { var t = String(cur().colle || '').trim(); if (!t) return setForm(app, 'imp', { err: 'Collez d’abord le texte du planning.' }); setForm(app, 'imp', { colle: '' }); lire(t, 'Texte collé'); },
      hasTexte: !!f.texte, texte: f.texte || '', onTexte: onF(app, 'imp', 'texte'), format: f.format || '',
      relire: function () { setForm(app, 'imp', { lignes: [], ignorees: 0 }); lire(cur().texte || '', cur().format); },
      busy: !!f.busy, prog: f.prog || '', hasProg: !!f.prog, err: f.err || '', hasErr: !!f.err,
      section: f.section || 'club', onSection: onF(app, 'imp', 'section'), secOpts: opts(SECTIONS), equipe: f.equipe || '', onEquipe: onF(app, 'imp', 'equipe'),
      hasLignes: lignes.length > 0, resume: lignes.length + ' séance' + (lignes.length > 1 ? 's' : '') + ' reconnue' + (lignes.length > 1 ? 's' : '') + (f.ignorees ? ' · ' + f.ignorees + ' ligne' + (f.ignorees > 1 ? 's' : '') + ' ignorée' + (f.ignorees > 1 ? 's' : '') + ' (sans date ou sans heure)' : '') + (f.format ? ' · ' + f.format : ''),
      toutCocher: function () { var on = !lignes.every(function (x) { return x.on; }); setForm(app, 'imp', { lignes: lignes.map(function (x) { return Object.assign({}, x, { on: on }); }) }); },
      vider: function () { setForm(app, 'imp', { lignes: [], ignorees: 0, texte: '', format: '', err: '' }); },
      lignes: lignes.map(function (x) {
        return { k: x.k, on: !!x.on, onOn: maj(x.k, 'on'), cls: x.on ? '' : 'is-off', date: x.date || '', onDate: maj(x.k, 'date'), heure: x.heure || '', onHeure: maj(x.k, 'heure'), duree: x.duree || '', onDuree: maj(x.k, 'duree'),
          type: x.type || 'entrainement', onType: maj(x.k, 'type'), typeOpts: opts(TYPES), isMatch: x.type === 'match', equipe: x.equipe || '', onEquipe: maj(x.k, 'equipe'),
          titre: x.titre || '', onTitre: maj(x.k, 'titre'), lieu: x.lieu || '', onLieu: maj(x.k, 'lieu'), adversaire: x.adversaire || '', onAdversaire: maj(x.k, 'adversaire'),
          domicile: x.domicile || 'dom', onDomicile: maj(x.k, 'domicile'), domOpts: [{ v: 'dom', l: 'À domicile' }, { v: 'ext', l: 'À l’extérieur' }],
          repeter: x.repeter || '1', onRepeter: maj(x.k, 'repeter'), repOpts: repOpts, hebdo: !!x.hebdo,
          jour: x.date ? JOURS_L[new Date(x.date + 'T12:00').getDay()] : '',
          retirer: function () { setForm(app, 'imp', { lignes: (cur().lignes || []).filter(function (y) { return y.k !== x.k; }) }); } };
      }),
      ajouter: ajouter, bloque: !choisies.length || !!f.busy,
      ajouterLabel: f.busy ? 'Patientez…' : 'Ajouter ' + total + (total > 1 ? ' séances' : ' séance') + ' au planning'
    };
  }
  // Formulaire du club : ajouter ou modifier un entraînement, un match, un rendez-vous
  function evFormVals(app, club) {
    var f = ui(app).evForm || {};
    var save = function () {
      if (!f.date || !f.heure) return setForm(app, 'evForm', { err: 'Indiquez la date et l’heure.' });
      var d0 = new Date(f.date + 'T' + f.heure); if (isNaN(d0)) return setForm(app, 'evForm', { err: 'Date ou heure invalide.' });
      var dur = parseInt(f.duree, 10); var n = f.id ? 1 : Math.max(1, Math.min(20, parseInt(f.repeter, 10) || 1));
      var base = { club: club, type: f.type || 'entrainement', section: f.section || 'club', equipe: String(f.equipe || '').trim().slice(0, 30) || null, titre: String(f.titre || '').trim().slice(0, 80) || null,
        lieu: String(f.lieu || '').trim().slice(0, 120) || null, adversaire: (f.type === 'match' ? String(f.adversaire || '').trim().slice(0, 80) : '') || null,
        domicile: f.type === 'match' ? f.domicile !== 'ext' : null, note: String(f.note || '').trim().slice(0, 300) || null };
      var rows = []; for (var i = 0; i < n; i++) { var d = new Date(d0.getTime()); d.setDate(d.getDate() + 7 * i); rows.push(Object.assign({}, base, { debut: d.toISOString(), fin: dur > 0 ? new Date(d.getTime() + dur * 60000).toISOString() : null })); }
      setForm(app, 'evForm', { busy: true, err: '' });
      db(function (c) { return f.id ? c.from('vestiaire_evenements').update(rows[0]).eq('id', f.id) : c.from('vestiaire_evenements').insert(rows); })
        .then(function () { set(app, { evForm: { open: false } }); app.say(f.id ? 'Planning mis à jour.' : n > 1 ? n + ' séances ajoutées au planning.' : 'Ajouté au planning.'); refresh(app, club); },
          function (e) { setForm(app, 'evForm', { busy: false, err: e.message }); });
    };
    var type = f.type || 'entrainement';
    return {
      open: !!f.open, toggle: function () { set(app, { imp: { open: false }, evForm: f.open ? { open: false } : { open: true, type: 'entrainement', section: ui(app).sec && ui(app).sec !== 'club' ? ui(app).sec : 'club', repeter: '1', domicile: 'dom' } }); },
      editing: !!f.id, atTop: !!f.open && !f.id, titreForm: f.id ? 'Modifier' : 'Ajouter au planning',
      type: type, onType: onF(app, 'evForm', 'type'), typeOpts: opts(TYPES), isMatch: type === 'match',
      section: f.section || 'club', onSection: onF(app, 'evForm', 'section'), secOpts: opts(SECTIONS),
      equipe: f.equipe || '', onEquipe: onF(app, 'evForm', 'equipe'), titre: f.titre || '', onTitre: onF(app, 'evForm', 'titre'),
      date: f.date || '', onDate: onF(app, 'evForm', 'date'), heure: f.heure || '', onHeure: onF(app, 'evForm', 'heure'),
      duree: f.duree || '', onDuree: onF(app, 'evForm', 'duree'), lieu: f.lieu || '', onLieu: onF(app, 'evForm', 'lieu'),
      adversaire: f.adversaire || '', onAdversaire: onF(app, 'evForm', 'adversaire'), domicile: f.domicile || 'dom', onDomicile: onF(app, 'evForm', 'domicile'),
      domOpts: [{ v: 'dom', l: 'À domicile' }, { v: 'ext', l: 'À l’extérieur' }],
      note: f.note || '', onNote: onF(app, 'evForm', 'note'), repeter: f.repeter || '1', onRepeter: onF(app, 'evForm', 'repeter'), canRepeat: !f.id,
      repOpts: [1, 2, 4, 6, 8, 12, 16].map(function (k) { return { v: String(k), l: k === 1 ? 'Une seule fois' : 'Chaque semaine, ' + k + ' fois' }; }),
      err: f.err || '', hasErr: !!f.err, busy: !!f.busy, save: save, saveLabel: f.busy ? 'Enregistrement…' : f.id ? 'Enregistrer' : 'Ajouter'
    };
  }
  function composerVals(app, club, cd, sec) {
    var f = ui(app).post || {};
    var secs = ['club', 'seniors', 'jeunes'].filter(function (k) { return cd.staff || (k === 'seniors' && (D.mine || []).some(function (m) { return m.club === club && m.statut === 'valide' && m.section === 'seniors' && m.qualite !== 'parent'; })); });
    var cur = f.section && secs.indexOf(f.section) >= 0 ? f.section : (secs.indexOf(sec) >= 0 ? sec : secs[0]);
    var send = function () {
      var t = String(f.texte || '').trim(); if (!t) return setForm(app, 'post', { err: 'Écrivez votre message.' });
      setForm(app, 'post', { busy: true, err: '' });
      db(function (c) { return c.from('vestiaire_fil').insert({ club: club, section: cur, texte: t.slice(0, 1000) }); })
        .then(function () { set(app, { post: { section: cur } }); app.say('Publié dans le fil ' + (cur === 'club' ? 'du club' : cur) + '.'); refresh(app, club); }, function (e) { setForm(app, 'post', { busy: false, err: e.message }); });
    };
    return { can: secs.length > 0 && !!uid(), texte: f.texte || '', onTexte: onF(app, 'post', 'texte'), section: cur, onSection: onF(app, 'post', 'section'),
      secOpts: secs.map(function (k) { return { v: k, l: 'Fil ' + (k === 'club' ? 'de tout le club' : k) }; }), multi: secs.length > 1,
      reste: String(1000 - String(f.texte || '').length), isJeunes: cur === 'jeunes', send: send, busy: !!f.busy, err: f.err || '', hasErr: !!f.err, sendLabel: f.busy ? 'Publication…' : 'Publier' };
  }
  // ---------- ajout par l'administrateur : tous les comptes (rpc liste_abonnes) + admin_vestiaire (supabase/postes-notifications.sql) ----------
  function normA(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'\-]/g, ' ').replace(/\s+/g, ' ').trim(); }
  var COULEURS = ['#10283a', '#2f6b4f', '#b5532f', '#3a5a8c', '#7a4f8f', '#8a6d1f', '#2a7f8f'];
  function couleur(n) { var h = 0; String(n || '').split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) >>> 0; }); return COULEURS[h % COULEURS.length]; }
  function telA(u) { return u.telephone ? '+' + String(u.telephone).replace(/^\+/, '') : ''; }
  function nomA(u) { return u.nom || (u.email ? u.email.split('@')[0] : '') || telA(u) || 'Sans nom'; }
  function loadComptes(app) {
    if (D.comptes || busy.comptes) return; busy.comptes = 1; D.comptesErr = '';
    db(function (c) { return c.rpc('liste_abonnes'); }).then(function (r) { D.comptes = r || []; }, function (e) { D.comptes = []; D.comptesErr = String(e && e.message || e || 'Erreur'); })
      .then(function () { busy.comptes = 0; tick(app); });
  }
  function adminFinder(app, club, cd, aj, comme, sec) {
    var q = aj.q || '', k = normA(q), mots = k.split(' ').filter(Boolean);
    loadComptes(app);
    var dans = {}; (cd.membres || []).forEach(function (m) { if (m.statut === 'valide' && m.section === sec && m.qualite !== 'parent') dans[m.user_id] = 1; });
    var faits = aj.faits || {};
    var rows = k.length < 2 || !D.comptes ? [] : D.comptes.filter(function (u) {
      var t = normA([u.nom, u.email, u.telephone, u.numero_membre].join(' '));
      return mots.every(function (w) { return t.indexOf(w) >= 0; }) && (comme === 'parent' || !dans[u.id] || faits[u.id]);
    }).slice(0, 8);
    var res = rows.map(function (u) {
      var nom = nomA(u), fait = faits[u.id];
      var deja = (cd.membres || []).filter(function (m) { return m.user_id === u.id && m.statut !== 'refuse'; }).map(function (m) { return SECTIONS[m.section] + (m.statut === 'en_attente' ? ' (demande en attente)' : ''); });
      return { nom: nom, sous: [u.email, telA(u), deja.length ? 'déjà ici : ' + deja.join(', ') : ''].filter(Boolean).join(' · ') || 'Compte inscrit', ini: initiales(nom) || '?', color: couleur(nom),
        mode: 'Ajout direct', modeCls: 'is-direct', label: fait || 'Ajouter', fait: !!fait, pas: !fait,
        go: function () {
          if (fait || busy['a' + u.id]) return;
          var enfant = String(aj.enfant || '').trim();
          if (comme === 'parent' && enfant.length < 2) { app.say('Écrivez d’abord le prénom de l’enfant (et l’initiale du nom).'); return; }
          var n = comme === 'parent' ? nomCourt(enfant.split(' ')[0], enfant.split(' ').slice(1).join(' ')) || enfant : nom;
          // Un compte = une ligne par section : on ne remplace pas l'inscription d'un autre enfant
          var ex = (cd.membres || []).filter(function (m) { return m.user_id === u.id && m.section === sec && m.statut !== 'refuse'; })[0];
          if (ex && (comme === 'parent' || ex.qualite === 'parent') && normA(ex.nom) !== normA(n)) {
            app.say(nom + ' est déjà dans la section ' + SECTIONS[sec] + ' (pour ' + ex.nom + '). Un autre enfant s’inscrit depuis le compte du parent : « Rejoindre ce vestiaire » › « Inscrire une autre personne ».'); return;
          }
          busy['a' + u.id] = 1;
          db(function (c) { return c.rpc('admin_vestiaire', { u: u.id, club: club, section: sec, qualite: comme === 'staff' ? 'encadrant' : comme, staff: comme === 'staff', nom: n }); })
            .then(function (id) {
              var eq = String(aj.equipe || '').trim().slice(0, 30);
              return eq && id ? db(function (c) { return c.from('vestiaire_membres').update({ equipe: eq }).eq('id', id); }).catch(function () {}) : null;
            })
            .then(function () {
              var f = Object.assign({}, (ui(app).ajout || {}).faits || {}); f[u.id] = 'Ajouté ✓'; setForm(app, 'ajout', { faits: f });
              app.say((comme === 'parent' ? nom + ' (parent de ' + n + ')' : nom) + ' est dans le Vestiaire · ' + SECTIONS[sec] + '.'); refresh(app, club);
            }, function (e) {
              var m = String(e && e.message || e || '');
              app.say(/admin_vestiaire|schema cache|PGRST202|does not exist/i.test(m) ? 'Étape à faire une seule fois : lancez supabase/postes-notifications.sql dans Supabase › SQL Editor (guide docs/POSTES-ET-NOTIFICATIONS.md).' : 'Ajout impossible : ' + m.replace(/^.*?ERROR:\s*/, ''));
            }).then(function () { busy['a' + u.id] = 0; });
        } };
    });
    var sqlTxt = /liste_abonnes|schema cache|PGRST202|does not exist/i.test(D.comptesErr || '') ? 'Étape à faire une seule fois : lancez supabase/abonnes.sql puis supabase/postes-notifications.sql dans Supabase › SQL Editor.' : D.comptesErr ? 'Liste des comptes non chargée : ' + D.comptesErr : '';
    return { q: q, onQ: function (e) { setForm(app, 'ajout', { q: val(e) }); }, vider: function () { setForm(app, 'ajout', { q: '', faits: {} }); },
      res: res, has: res.length > 0, busy: k.length >= 2 && !D.comptes, court: k.length > 0 && k.length < 2,
      vide: k.length >= 2 && !!D.comptes && !D.comptesErr && res.length === 0, sql: !!sqlTxt, sqlTxt: sqlTxt,
      aide: 'Tapez au moins 2 lettres du nom, du prénom, de l’e-mail ou du téléphone.', placeholder: 'Nom, prénom, e-mail ou téléphone…', hasQ: !!q, off: !uid() };
  }
  function staffVals(app, club, cd, admin) {
    var upd = function (m, patch, msg) { db(function (c) { return c.from('vestiaire_membres').update(patch).eq('id', m.id); }).then(function () { app.say(msg); refresh(app, club); }, function (e) { app.say(e.message); }); };
    var info = function (m) { return [SECTIONS[m.section], m.equipe, QUAL[m.qualite]].filter(Boolean).join(' · '); };
    var pend = (cd.membres || []).filter(function (m) { return m.statut === 'en_attente'; });
    var val0 = (cd.membres || []).filter(function (m) { return m.statut === 'valide'; });
    // Ajouter par son nom (js/annuaire.js) : seniors seulement, ajout direct si la personne l'a autorisé, sinon demande
    // L'administrateur : tous les comptes inscrits, ajout direct, seniors ou jeunes, joueur / parent / encadrant / coach (adminFinder)
    var aj = ui(app).ajout || {}, comme = aj.comme === 'encadrant' ? 'encadrant' : 'joueur';
    if (admin) comme = ['joueur', 'parent', 'encadrant', 'staff'].indexOf(aj.comme) >= 0 ? aj.comme : 'joueur';
    var secA = admin && aj.sec === 'jeunes' ? 'jeunes' : 'seniors';
    var trouver = admin ? adminFinder(app, club, cd, aj, comme, secA) : window.CasaAnnuaire && cd.staff ? window.CasaAnnuaire.finder(app, 'vs-' + club, {
      exclure: (cd.membres || []).filter(function (m) { return m.statut !== 'refuse' && m.section === 'seniors'; }).map(function (m) { return m.user_id; }),
      label: function (p) { return p.direct ? 'Ajouter' : 'Envoyer une demande'; },
      action: function (p) { return window.CasaAnnuaire.inviterVestiaire(club, p, comme, aj.equipe || null).then(function (r) { refresh(app, club); return r.msg; }); } }) : {};
    var opt = function (k, b, sub) { return { b: b, sub: sub, cls: comme === k ? 'is-on' : '', p: comme === k ? 'true' : 'false', pick: function () { setForm(app, 'ajout', { comme: k }); } }; };
    var commes = admin ? [opt('joueur', 'Joueur ou joueuse', 'Répond aux convocations'), opt('parent', 'Parent d’un jeune', 'Répond pour son enfant (écrivez son prénom)'),
      opt('encadrant', 'Encadrant', 'Dirigeant, bénévole'), opt('staff', 'Coach / staff', 'Gère le planning et publie dans le fil')]
      : [opt('joueur', 'Joueur ou joueuse', 'Répond aux convocations'), opt('encadrant', 'Encadrant', 'Coach, dirigeant (nommez-le encadrant ensuite pour qu’il gère le planning)')];
    var secOpt = function (k, l) { return { l: l, cls: secA === k ? 'is-on' : '', p: secA === k ? 'true' : 'false', pick: function () { setForm(app, 'ajout', { sec: k }); } }; };
    return {
      admin: admin, commes: commes, sections: [secOpt('seniors', 'Seniors'), secOpt('jeunes', 'Jeunes')],
      parent: admin && comme === 'parent', enfant: aj.enfant || '', onEnfant: function (e) { setForm(app, 'ajout', { enfant: val(e) }); },
      jeuneJoueur: admin && secA === 'jeunes' && comme === 'joueur',
      ajoutLabel: admin ? '+ Ajouter un membre par son nom ou son prénom (administrateur)' : '+ Ajouter un joueur ou un encadrant par son nom',
      aideAjout: admin ? 'Vous êtes administrateur : la recherche porte sur tous les comptes inscrits sur le site, et la personne entre tout de suite dans le Vestiaire, sans demande à accepter. Choisissez d’abord la section et le rôle, puis tapez le nom ou le prénom.'
        : 'Tapez son nom ou son prénom : s’il l’a autorisé, il entre tout de suite dans le Vestiaire (section seniors) ; sinon il reçoit une demande à accepter. Les jeunes restent inscrits par leurs parents.',
      videTxt: admin ? 'Aucun compte inscrit à ce nom. Essayez le prénom seul, une partie de l’e-mail ou le numéro de téléphone. La personne doit d’abord créer son compte sur le site.'
        : 'Personne à ce nom parmi les membres qui acceptent d’être retrouvés. Essayez le prénom seul, ou son pseudo.',
      trouver: trouver, ajoutOuvert: !!aj.open, pAjout: aj.open ? 'true' : 'false', toggleAjout: function () { setForm(app, 'ajout', { open: !aj.open }); }, equipe: aj.equipe || '', onEquipe: function (e) { setForm(app, 'ajout', { equipe: val(e) }); },
      clsJoueur: comme === 'joueur' ? 'is-on' : '', clsEncadrant: comme === 'encadrant' ? 'is-on' : '', pJoueur: comme === 'joueur' ? 'true' : 'false', pEncadrant: comme === 'encadrant' ? 'true' : 'false',
      commeJoueur: function () { setForm(app, 'ajout', { comme: 'joueur' }); }, commeEncadrant: function () { setForm(app, 'ajout', { comme: 'encadrant' }); },
      is: !!cd.staff, hasPending: pend.length > 0, nPending: String(pend.length),
      pending: pend.map(function (m) { return { nom: m.nom, info: info(m), quand: ilya(m.cree_le), ok: function () { upd(m, { statut: 'valide' }, m.nom + ' rejoint le vestiaire.'); }, no: function () { upd(m, { statut: 'refuse' }, 'Demande refusée.'); } }; }),
      hasMembres: val0.length > 0, nMembres: String(val0.length), open: !!ui(app).membresOpen, toggle: function () { set(app, { membresOpen: !ui(app).membresOpen }); },
      membres: val0.map(function (m) { return { nom: m.nom, info: info(m), isStaff: !!m.staff, staffLabel: m.staff ? 'Retirer encadrant' : 'Nommer encadrant',
        toggleStaff: function () { upd(m, { staff: !m.staff }, m.staff ? m.nom + ' n’est plus encadrant.' : m.nom + ' est encadrant : il gère le planning et publie dans le fil.'); },
        remove: function () { if (!window.confirm('Retirer ' + m.nom + ' du vestiaire ?')) return; db(function (c) { return c.from('vestiaire_membres').delete().eq('id', m.id); }).then(function () { app.say(m.nom + ' a été retiré du vestiaire.'); refresh(app, club); }, function (e) { app.say(e.message); }); } }; })
    };
  }

  // ---------- point d'entrée : valeurs pour index.html ----------
  function vals(app, ctx) {
    var s = app.state, A = C(), on = !!A;
    if (on) resetIfUserChanged();
    var logged = !!(s.loggedIn && uid());
    if (on && logged && D.mine === null) loadMine(app);
    var mine = D.mine || [];
    var mesClubIds = []; mine.forEach(function (m) { if (m.statut !== 'refuse' && mesClubIds.indexOf(m.club) < 0) mesClubIds.push(m.club); });
    var valides = []; mine.forEach(function (m) { if (m.statut === 'valide' && valides.indexOf(m.club) < 0) valides.push(m.club); });
    var corresp = s.role === 'club' && s.clubRoleId ? s.clubRoleId : null;
    var favs = Array.isArray(s.favClubs) ? s.favClubs : [];
    var all = clubsList();

    // ----- bloc de l'accueil -----
    var homeClubs = valides.concat(corresp && valides.indexOf(corresp) < 0 ? [corresp] : []);
    var home = { on: on, sqlMissing: D.sqlMissing };
    if (on && ctx.V === 'home' && (!logged || D.mine !== null)) loadHome(app, homeClubs);
    var H = D.home || { events: [], posts: [], comptes: {}, presences: [] };
    var hcd = { comptes: H.comptes, presences: H.presences, covoit: H.covoit || {}, staff: false };
    home.mine = homeClubs.length > 0;
    // Un joueur senior ne voit pas le planning des jeunes (et inversement) ; le club voit tout
    var monPlanning = function (e) { return e.club === corresp || e.section === 'club' || mine.some(function (m) { return m.statut === 'valide' && m.club === e.club && (m.staff || m.section === e.section); }); };
    home.events = H.events.filter(function (e) { return !home.mine || monPlanning(e); }).slice(0, 3).map(function (e) { return eventVals(app, e, hcd, 'home'); });
    home.posts = H.posts.slice(0, home.mine ? 2 : 3).map(function (p) { return postVals(app, p, null, 'home'); });
    home.hasEvents = home.events.length > 0; home.hasPosts = home.posts.length > 0; home.vide = !home.hasEvents && !home.hasPosts;
    home.titre = home.mine ? (homeClubs.length === 1 && clubOf(homeClubs[0]) ? 'Le vestiaire · ' + clubOf(homeClubs[0]).name : 'Mon vestiaire') : 'Le Vestiaire';
    home.sous = home.mine ? 'Vos prochains rendez-vous : dites au coach si vous venez.' : 'L’espace commun des clubs et des joueurs : planning, présences et nouvelles du club.';
    home.ouvrir = function () { app.go('vestiaire', homeClubs[0] ? { vsClub: homeClubs[0] } : {}); };
    home.ouvrirLabel = home.mine ? 'Ouvrir mon vestiaire' : 'Trouver mon club';
    home.pending = mine.some(function (m) { return m.statut === 'en_attente'; }) && !home.mine;
    home.cta = !home.mine;

    // ----- page #/vestiaire -----
    if (ctx.V !== 'vestiaire') return { home: home, page: { club: '' } };
    var club = s.vsClub && clubOf(s.vsClub) ? s.vsClub : (valides[0] || corresp || mesClubIds[0] || favs.find(function (id) { return !!clubOf(id); }) || '');
    var co = clubOf(club);
    if (on && club) loadClub(app, club);
    var cd = D.clubs[club] || { events: [], posts: [], comptes: {}, presences: [], membres: [], staff: false };
    var sec = (s.vs && s.vs.sec) || 'tout';
    var inSec = function (x) { return sec === 'tout' || x.section === sec || x.section === 'club'; };
    var events = cd.events.filter(inSec);
    var posts = cd.posts.filter(inSec);
    var mesClub = mine.filter(function (m) { return m.club === club; });
    var membre = mesClub.some(function (m) { return m.statut === 'valide'; });
    var attente = mesClub.filter(function (m) { return m.statut === 'en_attente'; });
    var refus = mesClub.length > 0 && mesClub.every(function (m) { return m.statut === 'refuse'; });
    var pickClub = function (id) { app.setState({ vsClub: id, vs: Object.assign({}, ui(app), { evOpen: null, evForm: { open: false }, imp: { open: false }, join: { open: false }, post: {} }) }); app.syncRoute(Object.assign({}, app.state, { view: 'vestiaire', vsClub: id }), true); };
    var groupes = {}; events.forEach(function (e) { var d = new Date(e.debut); var k = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); (groupes[k] = groupes[k] || []).push(e); });
    var join = joinVals(app, club);
    if (D.plScroll && D.plScroll === (s.vs || {}).plOpen && cd.events.some(function (e) { return e.id === D.plScroll; })) {
      var cible = D.plScroll; D.plScroll = null;
      setTimeout(function () { try { var el = document.getElementById('vs-ev-' + cible); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }, 400);
    }
    var page = {
      on: on, off: !on, sqlMissing: D.sqlMissing, isAdmin: s.role === 'admin', err: D.err, hasErr: !!D.err && !D.sqlMissing,
      club: club, hasClub: !!co, noClub: !co, clubName: co ? co.name : '', clubSport: co ? [co.sport, co.city].filter(Boolean).join(' · ') : '',
      clubLogo: co && co.logo ? co.logo : '', hasLogo: !!(co && co.logo), noLogo: !(co && co.logo), clubIni: co ? initiales(co.name) : '',
      openFiche: function () { app.go('club', { clubId: club, clubTab: 'articles' }); },
      clubOpts: [{ v: '', l: 'Choisir un club…' }].concat(all.map(function (c) { return { v: c.id, l: c.name + (c.sport ? ' · ' + c.sport : '') }; })),
      onClub: function (e) { var v = val(e); if (v) pickClub(v); },
      // Recherche du club en tapant son nom (sans accents ni majuscules ; « cherb foot » trouve « AS Cherbourg Football »)
      cherche: (function () {
        var u = ui(app), q = String(u.cq || ''), tout = !!u.cTout;
        var nq = (window.cbNorm || function (t) { return String(t || '').toLowerCase(); })(q);
        var ok = function (c) { return !nq || (window.cbMatch ? window.cbMatch(q, [c.name, c.sport, c.city]) : String(c.name).toLowerCase().indexOf(nq) >= 0); };
        var liste = nq || tout ? all.filter(ok).slice().sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'fr', { sensitivity: 'base', numeric: true }); }) : [];
        var choisir = function (id) { set(app, { cq: '', cTout: false }); pickClub(id); };
        return {
          q: q, ph: co ? 'Changer de club : tapez son nom…' : 'Tapez le nom de votre club…',
          onQ: function (e) { set(app, { cq: val(e) }); },
          onKey: function (e) { if (!e) return; if (e.key === 'Escape') set(app, { cq: '', cTout: false }); if (e.key === 'Enter' && liste.length) { e.preventDefault(); choisir(liste[0].id); } },
          efface: function () { set(app, { cq: '', cTout: false }); }, aTexte: !!q,
          ouvert: liste.length > 0, vide: !!nq && !liste.length,
          toutLabel: tout ? 'Masquer la liste' : 'Voir tous les clubs (' + all.length + ')',
          toggleTout: function () { set(app, { cTout: !tout, cq: '' }); },
          res: liste.slice(0, nq ? 12 : 400).map(function (c) { return { name: c.name, sous: [c.sport, c.city].filter(Boolean).join(' · '), logo: c.logo || '', hasLogo: !!c.logo, noLogo: !c.logo, ini: initiales(c.name), cls: c.id === club ? 'is-on' : '', pick: function () { choisir(c.id); } }; })
        };
      })(),
      mesClubs: mesClubIds.concat(corresp && mesClubIds.indexOf(corresp) < 0 ? [corresp] : []).map(function (id) { var c = clubOf(id); return c ? { label: c.name, pressed: id === club ? 'true' : 'false', cls: id === club ? 'is-on' : '', pick: function () { pickClub(id); } } : null; }).filter(Boolean),
      secTabs: [['tout', 'Tout le club'], ['seniors', 'Seniors'], ['jeunes', 'Jeunes']].map(function (t) { return { label: t[1], sel: sec === t[0] ? 'true' : 'false', cls: sec === t[0] ? 'is-on' : '', pick: function () { set(app, { sec: t[0], evOpen: null }); } }; }),
      loading: !!busy['c' + club] && !D.clubs[club],
      jours: Object.keys(groupes).sort().map(function (k) { var d = new Date(k + 'T12:00'); return { label: quandLong(d).split(' · ')[0], events: groupes[k].map(function (e) { return eventVals(app, e, cd, 'page'); }) }; }),
      hasMatchs: events.some(function (e) { return e.type === 'match' && e.adversaire; }),
      noEvents: !events.length, posts: posts.map(function (p) { return postVals(app, p, cd, 'page'); }), noPosts: !posts.length,
      logged: logged, notLogged: !logged, login: function () { app.setState({ loginOpen: true, linkSent: false }); },
      membre: membre, staff: !!cd.staff, attente: attente.length > 0, attenteNoms: attente.map(function (m) { return m.nom; }).join(', '), refus: refus,
      canJoin: logged && !!co && !cd.staff, joinLabel: membre || attente.length ? 'Inscrire une autre personne' : 'Rejoindre ce vestiaire',
      monStatut: membre ? 'Vous êtes dans ce vestiaire' + (mesClub.filter(function (m) { return m.statut === 'valide' && m.qualite === 'parent'; }).length ? ' (pour ' + mesClub.filter(function (m) { return m.statut === 'valide' && m.qualite === 'parent'; }).map(function (m) { return m.nom; }).join(', ') + ')' : '') + '.' : '',
      join: join, evForm: evFormVals(app, club), imp: impVals(app, club), composer: composerVals(app, club, cd, sec === 'tout' ? 'club' : sec), gestion: staffVals(app, club, cd, s.role === 'admin' && !!cd.staff),
      quitter: membre ? function () { if (!window.confirm('Quitter le vestiaire de ' + (co ? co.name : 'ce club') + ' ? Vos réponses aux convocations seront effacées.')) return; Promise.all(mesClub.map(function (m) { return db(function (c) { return c.from('vestiaire_membres').delete().eq('id', m.id); }); })).then(function () { app.say('Vous avez quitté ce vestiaire.'); D.mine = null; loadMine(app); refresh(app, club); }, function (e) { app.say(e.message); }); } : null,
      canQuit: membre && !cd.staff,
      pro: window.CasaOffres && co ? window.CasaOffres.vestiaire(app, club, co.name, !!cd.staff) : { show: false },
      czOn: !!co && (membre || !!cd.staff || s.role === 'admin'), czStaff: !!cd.staff,
      openCauseries: function () { app.openCauseries({ club: club }); }, exempleCauseries: function () { app.openCauseries({ demo: true, presentation: true }); }, nouvelleCauserie: function () { app.openCauseries({ club: club, nouvelle: true }); },
      cvMissing: D.cvMissing && s.role === 'admin',
      plMissing: D.plMissing && s.role === 'admin',
      // Arrivée par le lien du direct (?plateau=) sans accès : on explique quoi faire
      plNotice: (function () {
        var eid = ui(app).plOpen; if (!eid || !D.clubs[club]) return '';
        var ev = cd.events.find(function (e) { return e.id === eid; });
        if (ev && accesDirect(ev, cd)) return '';
        if (!logged) return 'Le direct de ce match est réservé aux familles du club : connectez-vous pour être prévenu à chaque but.';
        if (!ev) return 'Ce match n’est plus au planning du club.';
        return 'Le direct de ce match est réservé aux familles du club : rejoignez d’abord le vestiaire (le club valide votre demande).';
      })(),
      secNote: sec === 'jeunes' ? 'Section jeunes : les prénoms et les présences des jeunes ne sont visibles que du club et de leurs parents.' : '', hasSecNote: sec === 'jeunes'
    };
    return { home: home, page: page };
  }

  // Lien du direct (notification ou lien partagé) : /?plateau=<événement>&club=<club>
  function ouvrirPlateau(app, eid, club) {
    if (!/^[0-9a-f-]{36}$/i.test(String(eid || '')) || !club) return;
    D.plScroll = eid; delete D.clubs[club]; delete D.pl[eid];
    app.go('vestiaire', { vsClub: club, vs: Object.assign({}, ui(app), { plOpen: eid, sec: 'tout' }) });
  }

  return { vals: vals, nomCourt: nomCourt, ouvrirPlateau: ouvrirPlateau, _data: D };
})();
