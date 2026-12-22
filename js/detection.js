/*!
 * Casa Besports — BE+ Détection : recrutement sportif physique et à distance (décembre 2026).
 *
 *  Avant   : événements, inscriptions, critères, catégories / postes / niveaux, profils POTENTIEL des inscrits et de la base,
 *            présélection, groupes, compositions sur le tableau tactique des Causeries (js/causeries-tableau.js),
 *            numéros, horaires et rotations, convocations avec notification, causerie écrite, audio ou vidéo
 *  Pendant : direct ou différé (staff autorisé), identification par numéro, notes privées, évaluations par critère,
 *            annotations horodatées sur la vidéo, statistiques, rapport intermédiaire
 *  Après   : comparaison des observations partagées, décisions publiées (le joueur voit le résultat, jamais les notes),
 *            listes privées (retenus, surveillance), demandes (infos, entretien, essai, discussion), rapport de recrutement
 *  Mineurs : accord parental (donné par le parent depuis son compte BE+), le parent accepte les demandes, il est membre
 *            de toute discussion ; l'administrateur supervise (onglet Supervision)
 *
 * Données et droits : supabase/detection.sql (règles tenues par la base). Guide : docs/DETECTION.md
 * Visible selon l'état du module « detection » réglé dans Admin › Écosystème BE+ › Modules (Projet = administrateur seul).
 * Ouverture : #/detection, Admin › Écosystème BE+ › Modules › BE+ Détection, Ma trajectoire › POTENTIEL.
 */
var CasaDetection = (typeof window !== 'undefined' && window.CasaDetection) || (function () {
  'use strict';

  // ---------------------------------------------------------------- référentiels
  var DISCIPLINES = ['Football', 'Futsal', 'Basketball', 'Handball', 'Volley-ball', 'Rugby', 'Roller hockey', 'Water-polo', 'Athlétisme', 'Tennis', 'Natation', 'Autre'];
  var FORMATS = { physique: 'Sur place', distance: 'À distance (vidéos, profils, entretiens)', mixte: 'Sur place + à distance' };
  var STATUTS_EV = { brouillon: 'Brouillon', inscriptions: 'Inscriptions ouvertes', preselection: 'Présélection', en_cours: 'En cours', termine: 'Terminé', archive: 'Archivé' };
  var STATUTS_I = { inscrit: 'Candidature reçue', convoque: 'Convoqué', liste_attente: 'Liste d’attente', retenu: 'Retenu', non_retenu: 'Non retenu', retire: 'Retiré' };
  var PRESEL = { a_voir: 'À voir', oui: 'Oui', peut_etre: 'Peut-être', non: 'Non' };
  var DECISIONS = { '': 'Pas encore', retenu: 'Retenu', liste_attente: 'Liste d’attente', non_retenu: 'Non retenu' };
  var TYPES_D = { infos: 'Demande d’informations', entretien: 'Proposition d’entretien', essai: 'Proposition d’essai', discussion: 'Invitation à discuter' };
  var STATUTS_D = { envoyee: 'En attente', acceptee: 'Acceptée', refusee: 'Déclinée', annulee: 'Annulée', signalee: 'Signalée' };
  var ROLES_S = { organisateur: 'Organisateur', recruteur: 'Recruteur', scout: 'Scout', observateur: 'Observateur' };
  var STATS = {
    football: ['Buts', 'Passes décisives', 'Tirs cadrés', 'Duels gagnés', 'Ballons récupérés', 'Dribbles réussis', 'Arrêts'],
    basket: ['Points', 'Rebonds', 'Passes décisives', 'Interceptions', 'Contres', 'Balles perdues'],
    handball: ['Buts', 'Tirs', 'Passes décisives', 'Interceptions', 'Arrêts', 'Exclusions'],
    volley: ['Points', 'Aces', 'Contres', 'Réceptions réussies', 'Fautes'],
    rugby: ['Essais', 'Plaquages', 'Franchissements', 'Turnovers', 'Points au pied'],
    autre: ['Action réussie', 'Action manquée', 'Point fort observé']
  };
  function statsDe(d) { d = String(d || '').toLowerCase(); return /foot|futsal/.test(d) ? STATS.football : /basket/.test(d) ? STATS.basket : /hand/.test(d) ? STATS.handball : /volley/.test(d) ? STATS.volley : /rugby/.test(d) ? STATS.rugby : STATS.autre; }

  // ---------------------------------------------------------------- outils
  function el(tag, attrs) {
    var e = document.createElement(tag); attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) { var v = attrs[k]; if (v == null || v === false) return;
      if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k === 'html') e.innerHTML = v; else if (k === 'style') e.style.cssText = v;
      else if (k === 'value') e.value = v; else if (k === 'checked') e.checked = !!v; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2).toLowerCase(), v); else e.setAttribute(k, v === true ? '' : v); });
    for (var i = 2; i < arguments.length; i++) add(e, arguments[i]);
    return e;
  }
  function add(e, c) { if (arguments.length > 2) { for (var k = 1; k < arguments.length; k++) add(e, arguments[k]); return; } if (c == null || c === false) return; if (Array.isArray(c)) { c.forEach(function (x) { add(e, x); }); return; } e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c))); }
  function A() { return window.CasaAuth && window.CasaAuth.on ? window.CasaAuth : null; }
  function moi() { var a = A(); return a && a.user ? a.user.id : null; }
  function db(fn) { var a = A(); return a ? a.db(fn) : Promise.reject(new Error('Comptes non configurés')); }
  function estSql(e) { return /be_det|does not exist|PGRST20[25]|42P01|42883|schema cache/i.test(String((e && (e.message || e.code)) || e || '')); }
  function msg(e) { return String((e && e.message) || e || 'Erreur').replace(/^.*?ERROR:\s*/, ''); }
  function txt(v, max) { return String(v == null ? '' : v).trim().slice(0, max || 200); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function dateFr(s, heure) { if (!s) return ''; var d = new Date(String(s).length === 10 ? s + 'T12:00:00' : s); if (isNaN(d)) return '';
    return d.toLocaleDateString('fr-FR', { weekday: heure ? 'short' : undefined, day: 'numeric', month: 'short', year: 'numeric' }) + (heure ? ' · ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : ''); }
  function versLocal(s) { if (!s) return ''; var d = new Date(s); if (isNaN(d)) return ''; d = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return d.toISOString().slice(0, 16); }
  function depuisLocal(v) { return v ? new Date(v).toISOString() : null; }
  function liste(v) { return String(v || '').split(/[,;\n]/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 40); }
  function https(v) { v = txt(v, 600); return /^https:\/\//i.test(v) ? v : null; }
  function age(ne, ref) { if (!ne) return null; var n = new Date(ne + 'T12:00:00'), r = ref ? new Date(ref) : new Date(); var a = r.getFullYear() - n.getFullYear(); if (r.getMonth() < n.getMonth() || (r.getMonth() === n.getMonth() && r.getDate() < n.getDate())) a--; return a; }
  function tc(s) { s = Math.max(0, Math.round(Number(s) || 0)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function pousser() { var a = A(); if (a && a.appel) a.appel('notifications', { action: 'detection' }).catch(function () {}); }

  // ---------------------------------------------------------------- état
  var st = null;
  function nouvelEtat(root, opts) {
    return { root: root, opts: opts || {}, vue: 'evenements', moi: null, err: '', events: null, mesInsc: [], ev: null, evTab: 'prep', d: {}, demandes: null, listes: null, rapports: null, avis: null, sup: null,
      filtre: { poste: '', presel: '', q: '' }, choix: {}, back: document.activeElement, ovf: document.body.style.overflow };
  }

  function ouvrir(opts) {
    if (st) fermer();
    var root = el('div', { id: 'det', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'BE+ Détection' });
    st = nouvelEtat(root, opts);
    st.onKey = function (e) { if (e.key === 'Escape') { if (root.querySelector('.det-modal')) fermerModal(); else fermer(); } };
    document.addEventListener('keydown', st.onKey); document.body.style.overflow = 'hidden';
    document.body.appendChild(root);
    draw(); charger();
  }
  function fermer() {
    if (!st) return;
    if (st.arretVideo) try { st.arretVideo(); } catch (e) {}
    document.removeEventListener('keydown', st.onKey); document.body.style.overflow = st.ovf || ''; st.root.remove();
    if (/^#\/detection/.test(location.hash)) try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    var b = st.back; st = null; if (b && b.focus) try { b.focus(); } catch (e) {}
  }
  function say(t) {
    if (!st) return; var o = st.root.querySelector('.det-toast'); if (o) o.remove();
    var n = el('div', { class: 'det-toast', role: 'status' }, t); st.root.appendChild(n); setTimeout(function () { n.remove(); }, 4200);
  }

  function charger() {
    if (!A() || !moi()) { st.moi = { connecte: false }; draw(); return; }
    db(function (c) { return c.rpc('be_det_moi'); }).then(function (m) {
      st.moi = Object.assign({ connecte: true }, m || {}); st.err = '';
      if (st.opts.vue) st.vue = st.opts.vue;
      return chargerEvents();
    }, function (e) { st.moi = { connecte: true }; st.err = estSql(e) ? 'sql' : msg(e); draw(); });
  }
  function chargerEvents() {
    return Promise.all([
      db(function (c) { return c.from('be_det_evenements').select('*').order('debut', { ascending: true, nullsFirst: false }).limit(300); }),
      db(function (c) { return c.from('be_det_inscriptions').select('*').or('joueur_id.eq.' + moi() + ',tuteur_user_id.eq.' + moi()); }),
      db(function (c) { return c.from('be_det_staff').select('event_id, role').eq('user_id', moi()); })
    ]).then(function (r) {
      st.events = r[0] || []; st.mesInsc = r[1] || []; st.monStaff = {}; (r[2] || []).forEach(function (s) { st.monStaff[s.event_id] = s.role; });
      if (st.opts.event && !st.ev) { var ev = st.events.filter(function (x) { return x.id === st.opts.event; })[0]; if (ev) ouvrirEv(ev); }
      draw();
    }, function (e) { st.err = estSql(e) ? 'sql' : msg(e); draw(); });
  }
  function estStaff(ev) { return !!(st.moi && (st.moi.admin || st.monStaff[ev.id] || ev.cree_par === moi())); }
  function estOrga(ev) { return !!(st.moi && (st.moi.admin || ev.cree_par === moi() || st.monStaff[ev.id] === 'organisateur')); }
  function monInsc(ev) { return st.mesInsc.filter(function (i) { return i.event_id === ev.id; }).sort(function (a, b) { return (b.joueur_id === moi()) - (a.joueur_id === moi()); })[0] || null; }

  // ---------------------------------------------------------------- rendu général
  function draw() {
    if (!st) return;
    var r = st.root, main0 = r.querySelector('.det-main'), y = main0 ? main0.scrollTop : 0;
    var garder = Array.prototype.slice.call(r.querySelectorAll(':scope > .det-modal, :scope > .det-toast'));   // fenêtre et message en cours
    r.innerHTML = '';
    var mod = window.CasaEco && window.CasaEco.etiquette ? window.CasaEco.etiquette('detection') : null;
    add(r, el('header', { class: 'det-top' },
      el('div', { class: 'det-brand' }, el('span', { class: 'det-k' }, 'BE+ · Scouting et recrutement'), el('b', null, 'BE+ Détection'), mod),
      el('button', { type: 'button', class: 'det-x', onclick: fermer }, 'Fermer')));
    var main = el('main', { class: 'det-main' }), wrap = el('div', { class: 'det-wrap' }); add(main, wrap);
    var m = st.moi;
    if (!m) { add(wrap, el('p', { class: 'det-muted' }, 'Chargement…')); add(r, main); garder.forEach(function (n) { r.appendChild(n); }); return; }
    if (!m.connecte) { add(wrap, boite('Connectez-vous', null, el('p', null, 'BE+ Détection protège les données des sportifs : connectez-vous à votre compte BE+ pour continuer.'))); add(r, main); garder.forEach(function (n) { r.appendChild(n); }); return; }
    if (st.err === 'sql') { add(wrap, etapeSql()); add(r, main); garder.forEach(function (n) { r.appendChild(n); }); return; }
    if (st.err) { add(wrap, el('p', { class: 'det-info is-warn' }, st.err), el('button', { type: 'button', class: 'det-btn', onclick: function () { st.err = ''; charger(); } }, 'Réessayer')); add(r, main); garder.forEach(function (n) { r.appendChild(n); }); return; }
    if (!m.ouvert && !m.admin && !st.mesInsc.length) { add(wrap, boite('Bientôt sur BE+', null, el('p', null, 'BE+ Détection est en préparation : il n’est pas encore disponible. Les détections s’annonceront ici et dans Ma trajectoire › POTENTIEL.'))); add(r, main); garder.forEach(function (n) { r.appendChild(n); }); return; }
    var onglets = [['evenements', 'Détections'], ['demandes', 'Mes demandes' + (m.demandes ? ' (' + m.demandes + ')' : '')]];
    if (m.recruteur) onglets.push(['listes', 'Mes listes']);
    onglets.push(['avis', 'Avis' + (m.avis ? ' (' + m.avis + ')' : '')]);
    if (m.admin) onglets.push(['supervision', 'Supervision']);
    add(r, el('nav', { class: 'det-tabs', 'aria-label': 'Rubriques' }, onglets.map(function (o) {
      return el('button', { type: 'button', class: 'det-tab' + (st.vue === o[0] ? ' is-on' : ''), 'aria-current': st.vue === o[0] ? 'page' : null, onclick: function () { if (st.arretVideo) try { st.arretVideo(); } catch (e) {} st.vue = o[0]; st.ev = null; draw(); if (o[0] === 'evenements') chargerEvents(); } }, o[1]);
    })));
    add(r, main);
    var corps = st.vue === 'demandes' ? vueDemandes() : st.vue === 'listes' ? vueListes() : st.vue === 'avis' ? vueAvis() : st.vue === 'supervision' ? vueSupervision()
      : st.ev ? (estStaff(st.ev) ? vueEvStaff() : vueEvJoueur()) : vueEvents();
    add(wrap, corps);
    main.scrollTop = y;
    garder.forEach(function (n) { r.appendChild(n); });
  }
  function etapeSql() {
    if (!st.moi || !window.CasaAuth) return boite('BE+ Détection', null, el('p', null, 'Bientôt disponible.'));
    return boite('Une étape à faire une seule fois (2 minutes)', 'Réservé à l’administrateur.', el('div', null,
      el('ol', { class: 'det-ol' },
        el('li', null, 'Vérifiez que supabase/ecosysteme.sql est déjà lancé (socle de l’écosystème).'),
        el('li', null, 'Ouvrez supabase.com, projet Casa Besports, menu « SQL Editor », puis « New query ».'),
        el('li', null, 'Sur GitHub, ouvrez supabase/detection.sql, cliquez « Copy raw file », collez tout dans Supabase.'),
        el('li', null, 'Cliquez « Run ». « Success » s’affiche : c’est bon.'),
        el('li', null, 'Revenez ici et cliquez « Actualiser ».')),
      el('p', { class: 'det-muted' }, 'Le module reste à l’état « Projet » : personne d’autre que vous ne le voit tant que vous ne l’ouvrez pas dans Écosystème BE+ › Modules. Guide : docs/DETECTION.md.'),
      el('button', { type: 'button', class: 'det-btn', onclick: function () { st.err = ''; charger(); } }, 'Actualiser')));
  }

  // ---------------------------------------------------------------- briques d'interface
  function boite(titre, sous, corps, actions) {
    return el('section', { class: 'det-box' }, el('div', { class: 'det-box-h' }, el('div', null, el('h2', { class: 'det-h2' }, titre), sous ? el('p', { class: 'det-muted' }, sous) : null), actions || null), corps);
  }
  function lab(t, champ, aide) { return el('label', { class: 'det-lab' }, el('span', { class: 'det-lbl' }, t), champ, aide ? el('span', { class: 'det-aide' }, aide) : null); }
  function inp(o, k, ph, type, max) { return el('input', { class: 'det-in', type: type || 'text', value: o[k] == null ? '' : o[k], maxlength: type === 'number' || type === 'date' || type === 'datetime-local' ? null : String(max || 160), placeholder: ph || '', oninput: function (e) { o[k] = e.target.value; } }); }
  function zone(o, k, ph, max, rows) { return el('textarea', { class: 'det-in det-ta', maxlength: String(max || 1500), placeholder: ph || '', rows: String(rows || 3), oninput: function (e) { o[k] = e.target.value; } }, o[k] || ''); }
  function sel(o, k, opts, vide, onch) { var s = el('select', { class: 'det-in', onchange: function (e) { o[k] = e.target.value; if (onch) onch(e.target.value); } }, vide ? el('option', { value: '' }, vide) : null, opts.map(function (x) { return el('option', { value: x[0] }, x[1]); })); s.value = o[k] == null ? '' : o[k]; return s; }
  function caseC(o, k, t) { return el('label', { class: 'det-case' }, el('input', { type: 'checkbox', checked: !!o[k], onchange: function (e) { o[k] = e.target.checked; } }), el('span', null, t)); }
  function paires(obj) { return Object.keys(obj).map(function (k) { return [k, obj[k]]; }); }
  function pill(t, cls) { return el('span', { class: 'det-pill' + (cls ? ' ' + cls : '') }, t); }
  function vide(t) { return el('p', { class: 'det-vide' }, t); }
  function bouton(t, f, cls, attrs) { return el('button', Object.assign({ type: 'button', class: 'det-btn' + (cls ? ' ' + cls : ''), onclick: f }, attrs || {}), t); }
  function modal(titre, corps, ok, okTxt, suppr) {
    fermerModal();
    var m = el('div', { class: 'det-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': titre },
      el('div', { class: 'det-modal-in' }, el('div', { class: 'det-modal-h' }, el('h2', { class: 'det-h2' }, titre), el('button', { type: 'button', class: 'det-lnk', onclick: fermerModal }, 'Fermer')),
        corps, el('div', { class: 'det-row det-modal-b' }, ok ? bouton(okTxt || 'Enregistrer', ok) : null, suppr ? bouton('Supprimer', suppr, 'det-btn-danger') : null, bouton('Annuler', fermerModal, 'det-btn2'))));
    st.root.appendChild(m);
    var f = m.querySelector('input, textarea, select'); if (f) try { f.focus(); } catch (e) {}
    return m;
  }
  function fermerModal() { if (!st) return; var m = st.root.querySelector('.det-modal'); if (m) m.remove(); }
  function action(p, ok, apres) { return p.then(function (r) { if (ok) say(ok); if (apres) apres(r); return r; }, function (e) { say(msg(e)); throw e; }); }

  // ---------------------------------------------------------------- liste des événements
  function vueEvents() {
    var m = st.moi, out = [];
    out.push(el('section', { class: 'det-hero' },
      el('span', { class: 'det-k' }, 'Joueurs · Clubs · Scouts · Recruteurs'),
      el('h1', { class: 'det-h1' }, 'Se montrer, être vu, être choisi'),
      el('p', null, 'Des détections sur place ou entièrement à distance. Votre profil POTENTIEL sert de dossier ; les observations des recruteurs restent confidentielles ; un mineur n’est jamais contacté sans l’accord de son parent.'),
      m.creer ? bouton('+ Créer une détection', function () { formEvenement(null); }) : null));
    if (!st.events) { out.push(el('p', { class: 'det-muted' }, 'Chargement…')); return out; }
    var miens = st.events.filter(estStaff), autres = st.events.filter(function (e) { return !estStaff(e) && (e.liste || monInsc(e) || e.id === st.opts.event); });
    if (miens.length) out.push(boite('Mes détections à organiser', 'Vous êtes organisateur ou membre du staff.', grilleEv(miens)));
    var inscrits = autres.filter(function (e) { return monInsc(e); }), ouvertes = autres.filter(function (e) { return !monInsc(e) && e.statut === 'inscriptions'; }), passees = autres.filter(function (e) { return !monInsc(e) && e.statut !== 'inscriptions'; });
    if (inscrits.length) out.push(boite(m.parent ? 'Mes candidatures et celles de mon enfant' : 'Mes candidatures', null, grilleEv(inscrits)));
    out.push(boite('Inscriptions ouvertes', 'Choisissez une détection et envoyez votre candidature.', ouvertes.length ? grilleEv(ouvertes) : vide('Aucune détection ouverte pour l’instant. Complétez votre profil POTENTIEL dans Ma trajectoire : les recruteurs habilités peuvent aussi vous repérer.')));
    if (passees.length) out.push(boite('Autres détections', null, grilleEv(passees)));
    return out;
  }
  function grilleEv(list) {
    return el('div', { class: 'det-cartes' }, list.map(function (ev) {
      var i = monInsc(ev), role = st.monStaff[ev.id] || (ev.cree_par === moi() ? 'organisateur' : null);
      return el('button', { type: 'button', class: 'det-carte', onclick: function () { ouvrirEv(ev); } },
        ev.image ? el('span', { class: 'det-carte-img', style: 'background-image:url("' + esc(ev.image) + '")' }) : el('span', { class: 'det-carte-img det-carte-img0' }, ev.discipline),
        el('span', { class: 'det-carte-c' },
          el('span', { class: 'det-k det-k-ink' }, ev.discipline + ' · ' + (FORMATS[ev.format] || '').split(' (')[0]),
          el('b', { class: 'det-carte-t' }, ev.titre),
          el('span', { class: 'det-muted' }, [ev.debut ? dateFr(ev.debut, true) : 'Date à venir', ev.lieu].filter(Boolean).join(' · ')),
          el('span', { class: 'det-row det-row-s' }, pill(STATUTS_EV[ev.statut], 'det-pill-' + ev.statut), role ? pill(ROLES_S[role] || role, 'det-pill-or') : null, i ? pill(STATUTS_I[i.statut], 'det-pill-i-' + i.statut) : null)));
    }));
  }
  function ouvrirEv(ev) {
    st.ev = ev; st.vue = 'evenements'; st.evTab = estStaff(ev) ? (st.evTab && st.ev === ev ? st.evTab : 'prep') : 'infos'; st.d = {}; st.choix = {};
    draw(); chargerEv();
  }
  function retourListe() { if (st.arretVideo) try { st.arretVideo(); } catch (e) {} st.arretVideo = null; st.ev = null; draw(); }

  // ---------------------------------------------------------------- créer / modifier un événement (organisateur)
  function formEvenement(ev) {
    var o = ev ? JSON.parse(JSON.stringify(ev)) : { titre: '', discipline: 'Football', format: 'physique', statut: 'brouillon', liste: true, categories: [], postes: [], niveaux: [], criteres: null };
    o._debut = versLocal(o.debut); o._fin = versLocal(o.fin); o._insc = versLocal(o.inscription_fin);
    o._cat = (o.categories || []).join(', '); o._postes = (o.postes || []).join(', '); o._niv = (o.niveaux || []).join(', ');
    o._crit = (o.criteres || [{ l: 'Technique' }, { l: 'Physique' }, { l: 'Intelligence de jeu' }, { l: 'Mental et attitude' }, { l: 'Marge de progression' }]).map(function (c) { return c.l; }).join('\n');
    var corps = el('div', { class: 'det-form' },
      lab('Titre', inp(o, 'titre', 'Ex. : Détection U17 du Cotentin', 'text', 120)),
      el('div', { class: 'det-g2' }, lab('Discipline', sel(o, 'discipline', DISCIPLINES.map(function (d) { return [d, d]; }))), lab('Format', sel(o, 'format', paires(FORMATS)))),
      lab('Lieu (ou « En ligne »)', inp(o, 'lieu', 'Stade, ville (ou « En ligne »)', 'text', 200)),
      el('div', { class: 'det-g3' }, lab('Début', inp(o, '_debut', '', 'datetime-local')), lab('Fin', inp(o, '_fin', '', 'datetime-local')), lab('Fin des inscriptions', inp(o, '_insc', '', 'datetime-local'))),
      lab('Catégories', inp(o, '_cat', 'U15, U17, U19, Seniors', 'text', 400), 'Séparées par des virgules.'),
      lab('Postes recherchés', inp(o, '_postes', 'Gardien, Défenseur central, Latéral, Milieu, Ailier, Attaquant', 'text', 600)),
      lab('Niveaux', inp(o, '_niv', 'Départemental, Régional, National', 'text', 400)),
      el('div', { class: 'det-g3' }, lab('Places', inp(o, 'places', '40', 'number')), lab('Âge minimum', inp(o, 'age_min', '', 'number')), lab('Âge maximum', inp(o, 'age_max', '', 'number'))),
      lab('Critères d’évaluation (un par ligne, 12 au plus)', zone(o, '_crit', '', 800, 5)),
      lab('Critères de sélection (lus par les candidats)', zone(o, 'selection', 'Ex. : licence en cours, profil POTENTIEL complété, vidéo de 3 minutes…', 2000)),
      lab('Présentation', zone(o, 'description', 'Déroulé, matériel, encadrement, partenaires…', 4000, 4)),
      el('div', { class: 'det-g2' }, lab('Participation (indicatif)', inp(o, 'tarif', 'Gratuit, ou 20 € sur place', 'text', 120), 'Aucun paiement n’est déclenché par BE+ Détection.'), lab('Affiche (lien https, facultatif)', inp(o, 'image', 'https://…', 'url', 600), 'Reprise dans les notifications.')),
      el('div', { class: 'det-g2' }, lab('État', sel(o, 'statut', paires(STATUTS_EV))), el('div', null, caseC(o, 'liste', 'Visible dans la liste des détections (sinon : sur invitation, par lien)')))
    );
    modal(ev ? 'Modifier la détection' : 'Nouvelle détection', corps, function () {
      if (txt(o.titre).length < 3) { say('Donnez un titre (3 caractères au moins).'); return; }
      var crit = liste(o._crit).slice(0, 12).map(function (l, i) { return { k: l.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'c' + i, l: l.slice(0, 60) }; });
      var row = { titre: txt(o.titre, 120), discipline: o.discipline, format: o.format, lieu: txt(o.lieu, 200) || null, debut: depuisLocal(o._debut), fin: depuisLocal(o._fin), inscription_fin: depuisLocal(o._insc),
        categories: liste(o._cat), postes: liste(o._postes), niveaux: liste(o._niv), criteres: crit.length ? crit : undefined, selection: txt(o.selection, 2000) || null, description: txt(o.description, 4000) || null,
        places: parseInt(o.places, 10) || null, age_min: parseInt(o.age_min, 10) || null, age_max: parseInt(o.age_max, 10) || null, tarif: txt(o.tarif, 120) || null, image: https(o.image), statut: o.statut, liste: !!o.liste };
      action(db(function (c) { return ev ? c.from('be_det_evenements').update(row).eq('id', ev.id).select('*') : c.from('be_det_evenements').insert(row).select('*'); }), ev ? 'Détection enregistrée' : 'Détection créée', function (r) {
        fermerModal(); var n = r && r[0];
        chargerEvents().then(function () { if (n) { st.ev = n; if (!ev) { st.monStaff[n.id] = 'organisateur'; st.evTab = 'prep'; } chargerEv(); } });
      });
    }, ev ? 'Enregistrer' : 'Créer', ev && ev.statut === 'brouillon' ? function () {
      if (!window.confirm('Supprimer définitivement ce brouillon ?')) return;
      action(db(function (c) { return c.from('be_det_evenements').delete().eq('id', ev.id).select('id'); }), 'Brouillon supprimé', function () { fermerModal(); st.ev = null; chargerEvents(); });
    } : null);
  }

  // ---------------------------------------------------------------- données d'un événement (staff)
  function chargerEv() {
    var ev = st.ev; if (!ev) return;
    if (!estStaff(ev)) {
      var i = monInsc(ev);
      if (i && (i.statut === 'convoque' || i.statut === 'retenu')) db(function (c) { return c.rpc('be_det_ma_convocation', { e: ev.id }); }).then(function (cv) { st.d.convocation = cv; draw(); }, function () {});
      if (i && i.joueur_id === moi()) db(function (c) { return c.from('be_det_tuteurs').select('*').eq('inscription_id', i.id).maybeSingle(); }).then(function (t) { st.d.tuteur = t; draw(); }, function () {});
      return;
    }
    var org = estOrga(ev);
    Promise.all([
      db(function (c) { return c.from('be_det_coulisses').select('*').eq('event_id', ev.id).maybeSingle(); }),
      db(function (c) { return c.rpc('be_det_staff_liste', { e: ev.id }); }),
      db(function (c) { return c.from('be_det_groupes').select('*').eq('event_id', ev.id).order('ordre'); }),
      db(function (c) { return c.rpc('be_det_profils', { e: ev.id }); }),
      db(function (c) { return c.from('be_det_compos').select('*').eq('event_id', ev.id).order('maj_le', { ascending: false }); }),
      db(function (c) { return c.from('be_det_notes').select('*').eq('event_id', ev.id).order('cree_le', { ascending: false }).limit(2000); }),
      org ? db(function (c) { return c.from('be_det_tuteurs').select('*'); }).catch(function () { return []; }) : Promise.resolve([])
    ]).then(function (r) {
      st.d = { coul: r[0] || { event_id: ev.id, causerie: {}, horaires: [] }, staff: r[1] || [], groupes: r[2] || [], profils: r[3] || [], compos: r[4] || [], notes: r[5] || [], tuteurs: {}, comparaison: st.d.comparaison || null };
      (r[6] || []).forEach(function (t) { st.d.tuteurs[t.inscription_id] = t; });
      draw();
    }, function (e) { say(msg(e)); });
  }
  function profil(iid) { return (st.d.profils || []).filter(function (p) { return p.inscription_id === iid; })[0] || null; }
  function nomJ(p) { return (p.numero ? '#' + p.numero + ' ' : '') + p.nom; }

  // ---------------------------------------------------------------- page d'un événement : staff
  function vueEvStaff() {
    var ev = st.ev, org = estOrga(ev), out = [];
    out.push(el('div', { class: 'det-fil' }, el('button', { type: 'button', class: 'det-lnk', onclick: retourListe }, '← Toutes les détections')));
    out.push(el('section', { class: 'det-box det-evh' },
      el('div', { class: 'det-box-h' }, el('div', null,
        el('span', { class: 'det-k det-k-ink' }, ev.discipline + ' · ' + FORMATS[ev.format]),
        el('h1', { class: 'det-h1' }, ev.titre),
        el('p', { class: 'det-muted' }, [ev.debut ? dateFr(ev.debut, true) : 'Date à fixer', ev.lieu, ev.places ? ev.places + ' places' : ''].filter(Boolean).join(' · ')),
        el('div', { class: 'det-row det-row-s' }, pill(STATUTS_EV[ev.statut], 'det-pill-' + ev.statut), pill(ROLES_S[st.monStaff[ev.id] || (st.moi.admin ? 'organisateur' : '')] || 'Administrateur', 'det-pill-or'), !ev.liste ? pill('Sur invitation') : null)),
        org ? bouton('Modifier', function () { formEvenement(ev); }, 'det-btn2') : null)));
    var tabs = [['prep', 'Préparation'], ['candidats', 'Candidats (' + (st.d.profils ? st.d.profils.filter(function (p) { return p.statut !== 'retire'; }).length : '…') + ')'], ['compos', 'Compositions'], ['pendant', 'Pendant'], ['comparer', 'Comparer'], ['decisions', 'Décisions'], ['staff', 'Staff']];
    out.push(el('nav', { class: 'det-stabs', 'aria-label': 'Étapes de la détection' }, tabs.map(function (t) {
      return el('button', { type: 'button', class: 'det-stab' + (st.evTab === t[0] ? ' is-on' : ''), 'aria-current': st.evTab === t[0] ? 'step' : null, onclick: function () { if (st.arretVideo && t[0] !== 'pendant') { try { st.arretVideo(); } catch (e) {} st.arretVideo = null; } st.evTab = t[0]; draw(); } }, t[1]);
    })));
    if (!st.d.profils) { out.push(el('p', { class: 'det-muted' }, 'Chargement…')); return out; }
    out.push(({ prep: tPrep, candidats: tCandidats, compos: tCompos, pendant: tPendant, comparer: tComparer, decisions: tDecisions, staff: tStaff })[st.evTab]());
    return out;
  }

  // ----- Préparation : critères, horaires et rotations, groupes, causerie, liens vidéo
  function tPrep() {
    var ev = st.ev, org = estOrga(ev), c = st.d.coul, out = [];
    var crit = (ev.criteres || []).map(function (x) { return x.l; });
    out.push(boite('Cadre de la détection', null, el('dl', { class: 'det-dl' },
      dt('Catégories', (ev.categories || []).join(', ') || '—'), dt('Postes', (ev.postes || []).join(', ') || '—'), dt('Niveaux', (ev.niveaux || []).join(', ') || '—'),
      dt('Âge', ev.age_min || ev.age_max ? [ev.age_min ? 'dès ' + ev.age_min + ' ans' : '', ev.age_max ? 'jusqu’à ' + ev.age_max + ' ans' : ''].filter(Boolean).join(', ') : 'Tous âges'),
      dt('Critères d’évaluation', crit.join(' · ') || '—'), dt('Critères de sélection', ev.selection || '—'), dt('Inscriptions jusqu’au', ev.inscription_fin ? dateFr(ev.inscription_fin, true) : '—'),
      dt('Lien à partager', location.origin + '/#/detection/' + ev.id)),
      el('div', { class: 'det-row' }, bouton('Copier le lien', function () { copier(location.origin + '/#/detection/' + ev.id); }, 'det-btn2'),
        org && ev.statut === 'brouillon' ? bouton('Ouvrir les inscriptions', function () { majEv({ statut: 'inscriptions' }, 'Inscriptions ouvertes'); }) : null,
        org && ev.statut === 'inscriptions' ? bouton('Clore les inscriptions', function () { majEv({ statut: 'preselection' }, 'Place à la présélection'); }, 'det-btn2') : null,
        org && (ev.statut === 'preselection' || ev.statut === 'inscriptions') ? bouton('Démarrer la détection', function () { majEv({ statut: 'en_cours' }, 'Détection en cours'); }, 'det-btn2') : null,
        org && ev.statut === 'en_cours' ? bouton('Terminer', function () { majEv({ statut: 'termine' }, 'Détection terminée'); }, 'det-btn2') : null)));
    // Horaires et rotations
    var h = { lignes: JSON.parse(JSON.stringify(c.horaires || [])) };
    var tab = el('div', { class: 'det-horaires' });
    function dessinerH() {
      tab.innerHTML = '';
      if (!h.lignes.length) add(tab, vide('Aucun créneau. Exemple : 9 h 00 – 9 h 30 · Groupe A · Échauffement · Terrain 1.'));
      h.lignes.forEach(function (l, i) {
        add(tab, el('div', { class: 'det-hl' }, inp(l, 'debut', '9:00', 'text', 10), inp(l, 'fin', '9:30', 'text', 10),
          sel(l, 'groupe', (st.d.groupes || []).map(function (g) { return [g.nom, g.nom]; }), 'Tous'), inp(l, 'activite', 'Échauffement, opposition 8 contre 8…', 'text', 80), inp(l, 'terrain', 'Terrain 1', 'text', 40),
          org ? el('button', { type: 'button', class: 'det-lnk', 'aria-label': 'Retirer ce créneau', onclick: function () { h.lignes.splice(i, 1); dessinerH(); } }, '✕') : null));
      });
    }
    dessinerH();
    out.push(boite('Horaires et rotations', 'Les convoqués voient les créneaux de leur groupe et ceux marqués « Tous ».', el('div', null, tab,
      org ? el('div', { class: 'det-row' }, bouton('+ Créneau', function () { h.lignes.push({ debut: '', fin: '', groupe: '', activite: '', terrain: '' }); dessinerH(); }, 'det-btn2'),
        bouton('Enregistrer les horaires', function () { majCoul({ horaires: h.lignes.filter(function (l) { return txt(l.debut) || txt(l.activite); }).slice(0, 80) }, 'Horaires enregistrés'); })) : null)));
    // Groupes
    out.push(boite('Groupes de joueurs', 'Répartissez les candidats par groupe dans l’onglet Candidats.', el('div', null,
      (st.d.groupes || []).length ? el('ul', { class: 'det-list' }, st.d.groupes.map(function (g) {
        var n = st.d.profils.filter(function (p) { return p.groupe_id === g.id; }).length;
        return el('li', { class: 'det-li' }, el('span', null, el('i', { class: 'det-pastille', style: 'background:' + (g.couleur || '#10283a') }), el('b', null, g.nom), ' · ' + n + ' joueur' + (n > 1 ? 's' : ''), g.creneau ? ' · ' + g.creneau : '', g.terrain ? ' · ' + g.terrain : ''),
          org ? el('button', { type: 'button', class: 'det-lnk', onclick: function () { formGroupe(g); } }, 'Modifier') : null);
      })) : vide('Aucun groupe.'),
      org ? bouton('+ Groupe', function () { formGroupe(null); }, 'det-btn2') : null)));
    // Causerie
    var cz = Object.assign({ texte: '', audio: '', video: '' }, c.causerie || {});
    out.push(boite('Causerie aux convoqués', 'Écrite, audio ou vidéo : lue par les convoqués dans leur convocation.', org ? el('div', null,
      lab('Texte', zone(cz, 'texte', 'Bienvenue. Arrivée 30 minutes avant, protège-tibias obligatoires, gourde…', 4000, 5)),
      el('div', { class: 'det-g2' }, lab('Audio (lien https : BE+ Cloud, Drive…)', inp(cz, 'audio', 'https://…', 'url', 600)), lab('Vidéo (lien https : YouTube, Vimeo, BE+ Cloud…)', inp(cz, 'video', 'https://…', 'url', 600))),
      bouton('Enregistrer la causerie', function () { majCoul({ causerie: { texte: txt(cz.texte, 4000), audio: https(cz.audio), video: https(cz.video) } }, 'Causerie enregistrée'); }))
      : causerieVue(cz)));
    // Vidéo et consignes du staff
    var v = { direct_url: c.direct_url || '', replay_url: c.replay_url || '', consignes: c.consignes || '' };
    out.push(boite('Diffusion et consignes du staff', 'Visible du staff seulement. Le direct peut venir du Direct BE+ (onglet Vidéos) ou d’une autre plateforme.', org ? el('div', null,
      el('div', { class: 'det-g2' }, lab('Lien du direct', inp(v, 'direct_url', 'https://…', 'url', 600)), lab('Lien du différé (replay)', inp(v, 'replay_url', 'https://… .mp4, YouTube, Vimeo', 'url', 600))),
      lab('Consignes au staff', zone(v, 'consignes', 'Qui observe quel groupe, critères prioritaires, joueurs à revoir…', 4000)),
      bouton('Enregistrer', function () { majCoul({ direct_url: https(v.direct_url), replay_url: https(v.replay_url), consignes: txt(v.consignes, 4000) || null }, 'Enregistré'); }))
      : el('div', null, c.consignes ? el('p', { class: 'det-pre' }, c.consignes) : vide('Pas de consigne.'))));
    return out;
  }
  function dt(t, v) { return [el('dt', null, t), el('dd', null, v)]; }
  function copier(t) { try { navigator.clipboard.writeText(t).then(function () { say('Lien copié'); }, function () { window.prompt('Copiez le lien :', t); }); } catch (e) { window.prompt('Copiez le lien :', t); } }
  function majEv(row, ok) { var ev = st.ev; return action(db(function (c) { return c.from('be_det_evenements').update(row).eq('id', ev.id).select('*'); }), ok, function (r) { if (r && r[0]) { Object.assign(ev, r[0]); } draw(); }); }
  function majCoul(row, ok) { var ev = st.ev; return action(db(function (c) { return c.from('be_det_coulisses').upsert(Object.assign({ event_id: ev.id, maj_le: new Date().toISOString() }, row), { onConflict: 'event_id' }).select('*'); }), ok, function (r) { if (r && r[0]) st.d.coul = r[0]; draw(); }); }
  function formGroupe(g) {
    var o = g ? Object.assign({}, g) : { nom: 'Groupe ' + String.fromCharCode(65 + (st.d.groupes || []).length), couleur: ['#10283a', '#f2b33d', '#2f6b4f', '#b5532f', '#5a7a8c'][(st.d.groupes || []).length % 5], creneau: '', terrain: '' };
    modal(g ? 'Modifier le groupe' : 'Nouveau groupe', el('div', { class: 'det-form' }, lab('Nom', inp(o, 'nom', 'Groupe A', 'text', 60)), el('div', { class: 'det-g3' }, lab('Couleur', inp(o, 'couleur', '', 'color')), lab('Créneau', inp(o, 'creneau', '9 h – 10 h 30', 'text', 80)), lab('Terrain', inp(o, 'terrain', 'Terrain 1', 'text', 80)))), function () {
      var row = { event_id: st.ev.id, nom: txt(o.nom, 60) || 'Groupe', couleur: /^#[0-9a-f]{6}$/i.test(o.couleur || '') ? o.couleur : null, creneau: txt(o.creneau, 80) || null, terrain: txt(o.terrain, 80) || null, ordre: g ? g.ordre : (st.d.groupes || []).length };
      action(db(function (c) { return g ? c.from('be_det_groupes').update(row).eq('id', g.id).select('id') : c.from('be_det_groupes').insert(row).select('id'); }), 'Groupe enregistré', function () { fermerModal(); chargerEv(); });
    }, null, g ? function () { if (!window.confirm('Supprimer ce groupe ? Les joueurs restent inscrits, sans groupe.')) return; action(db(function (c) { return c.from('be_det_groupes').delete().eq('id', g.id).select('id'); }), 'Groupe supprimé', function () { fermerModal(); chargerEv(); }); } : null);
  }
  function causerieVue(cz) {
    if (!cz || (!cz.texte && !cz.audio && !cz.video)) return vide('Pas encore de causerie.');
    return el('div', { class: 'det-causerie' }, cz.texte ? el('p', { class: 'det-pre' }, cz.texte) : null,
      cz.audio ? (/\.(mp3|m4a|aac|ogg|wav)(\?|$)/i.test(cz.audio) ? el('audio', { controls: true, preload: 'none', src: cz.audio, style: 'width:100%' }) : el('p', null, el('a', { href: cz.audio, target: '_blank', rel: 'noopener' }, '▶ Écouter la causerie audio'))) : null,
      cz.video ? lecteur(cz.video, { court: true }) : null);
  }

  // ----- Candidats : dossiers POTENTIEL, présélection, numéros, groupes, convocations, accord parental
  function tCandidats() {
    var ev = st.ev, org = estOrga(ev), f = st.filtre, out = [];
    var ps = st.d.profils.filter(function (p) {
      if (p.statut === 'retire') return false;
      if (f.poste && (p.poste || '') !== f.poste) return false;
      if (f.presel && (p.presel || 'a_voir') !== f.presel) return false;
      if (f.q && (p.nom + ' ' + (p.club || '') + ' ' + (p.numero || '')).toLowerCase().indexOf(f.q.toLowerCase()) < 0) return false;
      return true;
    });
    var postes = Array.from(new Set(st.d.profils.map(function (p) { return p.poste; }).filter(Boolean)));
    var attente = st.d.profils.filter(function (p) { return p.mineur && !p.accord_parental && p.statut !== 'retire'; }).length;
    out.push(el('div', { class: 'det-filtres' },
      el('input', { class: 'det-in', type: 'search', placeholder: 'Nom, club ou numéro', value: f.q, 'aria-label': 'Rechercher un candidat', oninput: function (e) { f.q = e.target.value; clearTimeout(st.tq); st.tq = setTimeout(draw, 250); } }),
      sel(f, 'poste', postes.map(function (x) { return [x, x]; }), 'Tous les postes', draw), sel(f, 'presel', paires(PRESEL), 'Toute présélection', draw)));
    if (attente) out.push(el('p', { class: 'det-info is-warn' }, attente + ' candidat' + (attente > 1 ? 's' : '') + ' mineur' + (attente > 1 ? 's' : '') + ' sans accord parental : ni convocation, ni évaluation, ni contact possible tant que le parent n’a pas donné son accord.'));
    var nChoix = Object.keys(st.choix).filter(function (k) { return st.choix[k]; }).length;
    if (org) out.push(el('div', { class: 'det-barre' }, el('span', null, nChoix ? nChoix + ' sélectionné' + (nChoix > 1 ? 's' : '') : 'Cochez des candidats pour les convoquer'),
      bouton('Tout cocher', function () { ps.forEach(function (p) { if (!(p.mineur && !p.accord_parental)) st.choix[p.inscription_id] = true; }); draw(); }, 'det-btn2 det-btn-s'),
      bouton('Convoquer', function () { convoquer(); }, 'det-btn-s', { disabled: nChoix ? null : true })));
    if (!ps.length) out.push(vide(st.d.profils.length ? 'Aucun candidat avec ces filtres.' : 'Aucune candidature pour l’instant. Partagez le lien de la détection (onglet Préparation).'));
    out.push(el('div', { class: 'det-dossiers' }, ps.map(function (p) { return dossier(p, org); })));
    if (st.moi.recruteur) out.push(rechercheBase());
    return out;
  }
  function dossier(p, org) {
    var pot = p.potentiel || {}, ver = p.verifie || {}, bloque = p.mineur && !p.accord_parental, t = st.d.tuteurs[p.inscription_id];
    var tri = { presel: p.presel || 'a_voir', note: p.note_tri || '' };
    var champ = function (l, k) { var v = ver[k] != null && ver[k] !== '' ? ver[k] : pot[k]; if (v == null || v === '') return null; return el('span', { class: 'det-c' }, el('small', null, l), el('b', null, String(v) + (k === 'taille' ? ' cm' : k === 'poids' ? ' kg' : '')), srcBadge(ver[k] != null && ver[k] !== '' ? 'verifie' : 'declare')); };
    return el('article', { class: 'det-dossier' + (bloque ? ' is-bloque' : '') },
      el('div', { class: 'det-dossier-h' },
        org && !bloque ? el('input', { type: 'checkbox', class: 'det-chk', 'aria-label': 'Sélectionner ' + p.nom, checked: !!st.choix[p.inscription_id], onchange: function (e) { st.choix[p.inscription_id] = e.target.checked; draw(); } }) : null,
        el('div', { class: 'det-dossier-t' }, el('b', null, nomJ(p)), el('span', { class: 'det-muted' }, [p.poste, p.categorie, p.niveau, p.club].filter(Boolean).join(' · '))),
        pill(STATUTS_I[p.statut], 'det-pill-i-' + p.statut)),
      el('div', { class: 'det-row det-row-s' },
        p.mineur ? pill(p.accord_parental ? 'Mineur · accord parental ✓' : 'Mineur · accord parental manquant', p.accord_parental ? 'det-pill-ok' : 'det-pill-warn') : null,
        p.consentement_image ? pill('Image : accord') : pill('Pas de diffusion de son image', 'det-pill-warn'),
        p.video_url ? el('a', { class: 'det-pill det-pill-lien', href: p.video_url, target: '_blank', rel: 'noopener' }, '▶ Vidéo') : null),
      bloque ? null : el('div', { class: 'det-carac' }, champ('Discipline', 'discipline'), champ('Poste', 'poste'), champ('Latéralité', 'lateralite'), champ('Taille', 'taille'), champ('Poids', 'poids'), champ('Niveau', 'niveau'), champ('Mobilité', 'mobilite')),
      !bloque && (pot.forces || pot.axes) ? el('p', { class: 'det-small' }, pot.forces ? [el('b', null, 'Points forts : '), pot.forces, ' '] : null, pot.axes ? [el('b', null, 'Axes de progression : '), pot.axes] : null) : null,
      p.motivation ? el('p', { class: 'det-small' }, el('b', null, 'Motivation : '), p.motivation) : null,
      p.disponibilites ? el('p', { class: 'det-small' }, el('b', null, 'Disponibilités : '), p.disponibilites) : null,
      org && t ? el('p', { class: 'det-small det-tuteur' }, el('b', null, 'Parent : '), [t.nom, t.lien, t.email, t.tel].filter(Boolean).join(' · ')) : null,
      el('div', { class: 'det-g3 det-dossier-f' },
        lab('Présélection', sel(tri, 'presel', paires(PRESEL), null, function (v) { majTri(p, { presel: v }); })),
        org ? lab('Numéro', el('input', { class: 'det-in', value: p.numero || '', maxlength: '4', inputmode: 'numeric', onchange: function (e) { majInsc(p, { numero: txt(e.target.value, 4) || null }, 'Numéro attribué'); } })) : null,
        org ? lab('Groupe', sel({ g: p.groupe_id || '' }, 'g', (st.d.groupes || []).map(function (g) { return [g.id, g.nom]; }), 'Aucun', function (v) { majInsc(p, { groupe_id: v || null }, 'Groupe enregistré'); })) : null),
      lab('Note de tri (staff)', el('input', { class: 'det-in', value: tri.note, maxlength: '1000', placeholder: 'Visible du staff, jamais du joueur', onchange: function (e) { majTri(p, { note: txt(e.target.value, 1000) || null }); } })),
      el('div', { class: 'det-row det-row-s' },
        org && p.mineur ? bouton(p.accord_parental ? 'Retirer l’accord parental' : 'Accord parental reçu sur papier', function () {
          if (!p.accord_parental && !window.confirm('Confirmez-vous avoir reçu l’autorisation signée du parent (ou du tuteur légal) de ' + p.nom + ' ? Gardez la pièce dans BE+ Cloud.')) return;
          majInsc(p, { accord_parental: !p.accord_parental }, p.accord_parental ? 'Accord retiré' : 'Accord parental enregistré');
        }, 'det-btn2 det-btn-s') : null,
        st.moi.recruteur && !bloque ? bouton('★ Retenir', function () { ajouterListe(p, 'retenus'); }, 'det-btn2 det-btn-s') : null,
        st.moi.recruteur && !bloque ? bouton('👁 Surveiller', function () { ajouterListe(p, 'surveillance'); }, 'det-btn2 det-btn-s') : null,
        st.moi.recruteur && !bloque ? bouton('Demande…', function () { formDemande({ joueur_id: p.joueur_id, nom: p.nom, event_id: st.ev.id }); }, 'det-btn2 det-btn-s') : null));
  }
  function srcBadge(s) { return el('span', { class: 'det-src det-src-' + s, title: s === 'verifie' ? 'Vérifié par BE+ ou un entraîneur habilité' : 'Déclaré par le sportif' }, s === 'verifie' ? 'Vérifié' : 'Déclaré'); }
  function majTri(p, row) { return action(db(function (c) { return c.from('be_det_tri').upsert(Object.assign({ inscription_id: p.inscription_id, event_id: st.ev.id }, row), { onConflict: 'inscription_id' }).select('presel, decision, note'); }), null, function (r) { var x = r && r[0]; if (x) { p.presel = x.presel; p.decision = x.decision; p.note_tri = x.note; } draw(); }); }
  function majInsc(p, row, ok) { return action(db(function (c) { return c.from('be_det_inscriptions').update(row).eq('id', p.inscription_id).select('*'); }), ok, function (r) { var x = r && r[0]; if (x) { Object.assign(p, { numero: x.numero, groupe_id: x.groupe_id, statut: x.statut, accord_parental: x.accord_parental }); } draw(); }); }
  function convoquer() {
    var ids = Object.keys(st.choix).filter(function (k) { return st.choix[k]; }), o = { message: '' };
    modal('Convoquer ' + ids.length + ' candidat' + (ids.length > 1 ? 's' : ''), el('div', { class: 'det-form' },
      el('p', { class: 'det-muted' }, 'Chaque convoqué reçoit un avis dans BE+ Détection et une notification (s’il les a activées), avec l’affiche de la détection. Il voit son numéro, son groupe, les horaires et la causerie. Les mineurs sans accord parental sont ignorés.'),
      lab('Message (facultatif)', zone(o, 'message', 'Rendez-vous samedi 9 h au stade, tenue de sport, protège-tibias…', 1500))), function () {
      action(db(function (c) { return c.rpc('be_det_convoquer', { e: st.ev.id, p_ids: ids, p_message: txt(o.message, 1500) || null }); }), null, function (r) {
        fermerModal(); st.choix = {}; pousser();
        say((r && r.convoques || 0) + ' convocation' + ((r && r.convoques) > 1 ? 's' : '') + ' envoyée' + ((r && r.convoques) > 1 ? 's' : '') + (r && r.sans_accord ? ' · ' + r.sans_accord + ' mineur(s) sans accord parental ignoré(s)' : ''));
        chargerEv();
      });
    }, 'Convoquer');
  }
  // Consultation des profils POTENTIEL de la base (recruteurs habilités ; profils rendus visibles par les sportifs eux-mêmes)
  function rechercheBase() {
    var ev = st.ev, f = st.filtreBase || (st.filtreBase = { poste: '', dispo: true });
    var res = st.d.base;
    return boite('Profils POTENTIEL de la base', 'Sportifs qui ont rendu leur profil visible aux recruteurs habilités. Les mineurs n’apparaissent qu’avec un accord parental validé.', el('div', null,
      el('div', { class: 'det-filtres' }, inp(f, 'poste', 'Poste recherché'), caseC(f, 'dispo', 'Disponibles pour un essai'),
        bouton('Chercher', function () {
          db(function (c) { return c.rpc('be_potentiel_recherche', { p_discipline: null, p_poste: txt(f.poste, 60) || null, p_dispo: f.dispo ? true : null }); }).then(function (r) { st.d.base = r || []; draw(); }, function (e) { say(estSql(e) ? 'POTENTIEL n’est pas encore installé.' : msg(e)); });
        }, 'det-btn2')),
      res ? (res.length ? el('ul', { class: 'det-list' }, res.map(function (x) {
        var p = x.potentiel || {};
        return el('li', { class: 'det-li' }, el('span', null, el('b', null, p.nom || 'Profil POTENTIEL'), ' · ', [p.discipline, p.poste, p.categorie, p.niveau, p.club].filter(Boolean).join(' · '), x.disponible_essais ? [' ', pill('Disponible pour un essai', 'det-pill-ok')] : null),
          el('span', { class: 'det-row det-row-s' }, bouton('👁 Surveiller', function () { ajouterListe({ joueur_id: x.user_id, nom: p.nom || 'Profil POTENTIEL' }, 'surveillance'); }, 'det-btn2 det-btn-s'),
            bouton('Inviter à la détection', function () { formDemande({ joueur_id: x.user_id, nom: p.nom || '', event_id: ev.id, type: 'essai', message: 'Bonjour, votre profil POTENTIEL a retenu notre attention. Nous vous invitons à vous inscrire à « ' + ev.titre + ' » : ' + location.origin + '/#/detection/' + ev.id }); }, 'det-btn2 det-btn-s')));
      })) : vide('Aucun profil ne correspond.')) : null));
  }

  // ----- Compositions : tableau tactique des Causeries, numéros, rotations ; proposées par les scouts, validées par l'organisateur
  function tCompos() {
    var ev = st.ev, org = estOrga(ev), out = [];
    out.push(boite('Compositions d’équipes', 'Chaque scout propose ses compositions ; l’organisateur valide celle qui sera jouée. Les joueurs sont identifiés par leur numéro.', el('div', null,
      (st.d.compos || []).length ? el('ul', { class: 'det-list' }, st.d.compos.map(function (c) {
        var g = (st.d.groupes || []).filter(function (x) { return x.id === c.groupe_id; })[0];
        var auteur = (st.d.staff || []).filter(function (s) { return s.user_id === c.auteur_id; })[0];
        return el('li', { class: 'det-li' }, el('span', null, el('b', null, c.nom), g ? ' · ' + g.nom : '', c.rotation ? ' · ' + c.rotation : '', ' ', pill({ brouillon: 'Brouillon', proposee: 'Proposée', validee: 'Validée' }[c.etat], c.etat === 'validee' ? 'det-pill-ok' : ''), el('span', { class: 'det-muted' }, ' par ' + (c.auteur_id === moi() ? 'vous' : auteur ? auteur.nom : 'le staff'))),
          el('span', { class: 'det-row det-row-s' }, bouton('Ouvrir', function () { editerCompo(c); }, 'det-btn2 det-btn-s'),
            org && c.etat === 'proposee' ? bouton('Valider', function () { action(db(function (k) { return k.from('be_det_compos').update({ etat: 'validee' }).eq('id', c.id).select('id'); }), 'Composition validée', chargerEv); }, 'det-btn-s') : null));
      })) : vide('Aucune composition.'),
      bouton('+ Nouvelle composition', function () { editerCompo(null); }))));
    return out;
  }
  function editerCompo(c) {
    var ev = st.ev, CT = window.CasaTableau;
    if (!CT) {
      if (window.CasaCharge && window.CASA_LIBS && window.CASA_LIBS.causeries) { say('Chargement du tableau tactique…'); window.CasaCharge(window.CASA_LIBS.causeries).then(function () { editerCompo(c); }, function () { say('Le tableau tactique n’a pas pu se charger.'); }); }
      else say('Le tableau tactique n’est pas disponible.');
      return;
    }
    var sport = CT.sportDe(ev.discipline);
    if (!sport) { say('Pas de tableau tactique pour une discipline individuelle : utilisez les groupes et les horaires.'); return; }
    var schema = c && c.schema && c.schema.etapes ? JSON.parse(JSON.stringify(c.schema)) : CT.nouveau(sport, 'Compo');
    if (!c) { var sys = Object.keys((CT.SPORTS[sport] || {}).systemes || {})[0]; if (sys) CT.avecSysteme(schema, sys); }
    var o = { nom: c ? c.nom : 'Composition ' + ((st.d.compos || []).length + 1), groupe_id: c ? c.groupe_id || '' : '', rotation: c ? c.rotation || '' : '' };
    var host = el('div', { class: 'det-tableau' }), dl = el('datalist', { id: 'det-joueurs' });
    st.d.profils.filter(function (p) { return p.statut !== 'retire' && !(p.mineur && !p.accord_parental); }).forEach(function (p) { add(dl, el('option', { value: (p.numero ? p.numero + ' ' : '') + p.nom.split(' ')[0] })); });
    var moiAuteur = !c || c.auteur_id === moi() || estOrga(ev);
    var m = modal(c ? c.nom : 'Nouvelle composition', el('div', { class: 'det-form' },
      el('div', { class: 'det-g3' }, lab('Nom', inp(o, 'nom', '4-3-3 Groupe A', 'text', 80)), lab('Groupe', sel(o, 'groupe_id', (st.d.groupes || []).map(function (g) { return [g.id, g.nom]; }), 'Tous')), lab('Rotation', inp(o, 'rotation', '1re mi-temps, 9 h 40', 'text', 200))),
      dl, host, el('p', { class: 'det-aide' }, 'Touchez un joueur pour lui donner un numéro et un nom (la liste propose les candidats). « Ajouter une étape » sert aux rotations et aux changements.')),
      moiAuteur ? function () {
        var row = { event_id: ev.id, nom: txt(o.nom, 80) || 'Composition', groupe_id: o.groupe_id || null, rotation: txt(o.rotation, 200) || null, schema: schema, etat: c && c.etat === 'validee' ? 'validee' : 'proposee' };
        action(db(function (k) { return c ? k.from('be_det_compos').update(row).eq('id', c.id).select('id') : k.from('be_det_compos').insert(row).select('id'); }), 'Composition enregistrée', function () { fermerModal(); chargerEv(); });
      } : null, !c || c.etat !== 'validee' ? 'Enregistrer et proposer' : 'Enregistrer',
      c && moiAuteur ? function () { if (!window.confirm('Supprimer cette composition ?')) return; action(db(function (k) { return k.from('be_det_compos').delete().eq('id', c.id).select('id'); }), 'Composition supprimée', function () { fermerModal(); chargerEv(); }); } : null);
    m.classList.add('det-modal-large');
    if (window.CasaCauseries && CasaCauseries.css) CasaCauseries.css(); // styles du tableau tactique partagé
    CT.editeur(host, schema, { listId: 'det-joueurs', change: function () {} });
  }

  // ----- Pendant : vidéo, identification, notes, évaluations, annotations, statistiques, rapport intermédiaire
  function lecteur(url, o) {
    o = o || {};
    var yt = String(url).match(/(?:youtube\.com\/(?:watch\?v=|live\/|embed\/)|youtu\.be\/)([\w-]{6,})/), vm = String(url).match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (yt) return el('div', { class: 'det-video' }, el('iframe', { src: 'https://www.youtube-nocookie.com/embed/' + yt[1] + '?rel=0', title: 'Vidéo de la détection', allow: 'autoplay; encrypted-media; picture-in-picture', allowfullscreen: true, loading: 'lazy' }));
    if (vm) return el('div', { class: 'det-video' }, el('iframe', { src: 'https://player.vimeo.com/video/' + vm[1], title: 'Vidéo de la détection', allow: 'autoplay; fullscreen; picture-in-picture', allowfullscreen: true, loading: 'lazy' }));
    if (/\.(mp4|webm|mov|m3u8)(\?|$)/i.test(url)) return el('div', { class: 'det-video' }, el('video', { src: url, controls: true, playsinline: true, preload: 'metadata', class: o.court ? '' : 'det-v-annot' }));
    return el('p', null, el('a', { class: 'det-btn det-btn2', href: url, target: '_blank', rel: 'noopener' }, '▶ Ouvrir la vidéo'));
  }
  function tempsVideo() { var v = st.root.querySelector('.det-v-annot'); return v && !isNaN(v.currentTime) ? v.currentTime : null; }
  function allerA(t) { var v = st.root.querySelector('.det-v-annot'); if (v) { v.currentTime = t; try { v.play(); } catch (e) {} } else say('Le repère ' + tc(t) + ' : avancez la vidéo à ce moment.'); }
  function tPendant() {
    var ev = st.ev, c = st.d.coul, out = [], url = c.direct_url || c.replay_url;
    var src = st.srcVideo || (c.direct_url ? 'direct' : 'replay');
    out.push(boite('Vidéo', 'Accès réservé au staff autorisé. Les joueurs sans accord d’image ne doivent pas être mis en avant.', el('div', null,
      c.direct_url && c.replay_url ? el('div', { class: 'det-seg' }, ['direct', 'replay'].map(function (k) { return el('button', { type: 'button', 'aria-pressed': src === k ? 'true' : 'false', onclick: function () { st.srcVideo = k; draw(); } }, k === 'direct' ? 'Direct' : 'Différé'); })) : null,
      url ? lecteur(src === 'direct' && c.direct_url ? c.direct_url : (c.replay_url || c.direct_url)) : vide('Ajoutez le lien du direct ou du différé dans Préparation › Diffusion. Pour une détection à distance, ouvrez la vidéo de chaque candidat depuis l’onglet Candidats.'))));
    // Identification : grille des numéros
    var ps = st.d.profils.filter(function (p) { return p.statut !== 'retire' && !(p.mineur && !p.accord_parental); });
    var cible = st.cible && profil(st.cible);
    out.push(boite('Identifier un joueur', 'Touchez un numéro pour noter ce que vous voyez.', ps.length ? el('div', { class: 'det-nums' }, ps.sort(function (a, b) { return (parseInt(a.numero, 10) || 999) - (parseInt(b.numero, 10) || 999); }).map(function (p) {
      var g = (st.d.groupes || []).filter(function (x) { return x.id === p.groupe_id; })[0];
      return el('button', { type: 'button', class: 'det-num' + (st.cible === p.inscription_id ? ' is-on' : ''), style: g && g.couleur ? '--g:' + g.couleur : null, title: p.nom, onclick: function () { st.cible = st.cible === p.inscription_id ? null : p.inscription_id; draw(); } },
        el('b', null, p.numero || '—'), el('span', null, p.nom.split(' ')[0]));
    })) : vide('Aucun joueur observable (convocations, accords parentaux).')));
    if (cible) out.push(panneauObs(cible));
    // Mes notes
    var mes = (st.d.notes || []).filter(function (n) { return n.auteur_id === moi() && n.type !== 'rapport'; });
    out.push(boite('Mes observations', 'Privées par défaut. « Partagée » : visible des autres membres du staff pour comparer. Jamais visibles du joueur.', mes.length ? el('ul', { class: 'det-list' }, mes.slice(0, 80).map(function (n) {
      var p = profil(n.inscription_id) || { nom: '?' }, k = n.contenu || {};
      return el('li', { class: 'det-li' }, el('span', null, el('b', null, nomJ(p)), ' · ', { note: 'Note', evaluation: 'Évaluation', annotation: 'Annotation', stat: 'Statistique' }[n.type] || n.type,
        k.t != null ? [' · ', el('button', { type: 'button', class: 'det-lnk', onclick: function () { allerA(k.t); } }, '⏱ ' + tc(k.t))] : null,
        k.stat ? ' · ' + k.stat + ' +' + (k.n || 1) : '', k.criteres ? ' · ' + Object.keys(k.criteres).map(function (c2) { return c2 + ' ' + k.criteres[c2]; }).join(', ') : '',
        k.texte ? el('span', { class: 'det-muted' }, ' « ' + txt(k.texte, 200) + ' »') : null, n.partage ? [' ', pill('Partagée')] : null),
        el('button', { type: 'button', class: 'det-lnk', onclick: function () { if (!window.confirm('Supprimer cette observation ?')) return; action(db(function (x) { return x.from('be_det_notes').delete().eq('id', n.id).select('id'); }), 'Supprimée', chargerEv); } }, 'Supprimer'));
    })) : vide('Rien pour l’instant.')));
    // Rapport intermédiaire
    var ri = { texte: '' };
    var rapports = (st.d.notes || []).filter(function (n) { return n.type === 'rapport'; });
    out.push(boite('Rapport intermédiaire', 'Un point d’étape pour le staff (mi-journée, fin de session).', el('div', null,
      rapports.length ? el('ul', { class: 'det-list' }, rapports.map(function (n) { var a = (st.d.staff || []).filter(function (s) { return s.user_id === n.auteur_id; })[0]; return el('li', { class: 'det-li det-li-col' }, el('span', { class: 'det-muted' }, dateFr(n.cree_le, true) + ' · ' + (n.auteur_id === moi() ? 'vous' : a ? a.nom : 'staff')), el('p', { class: 'det-pre' }, (n.contenu || {}).texte || '')); })) : null,
      lab('Nouveau point d’étape', zone(ri, 'texte', 'Groupe A : niveau homogène, #7 et #11 au-dessus. Revoir les gardiens à 14 h.', 4000, 4)),
      bouton('Publier pour le staff', function () { if (txt(ri.texte).length < 3) return; action(db(function (x) { return x.from('be_det_notes').insert({ event_id: ev.id, type: 'rapport', contenu: { texte: txt(ri.texte, 4000) }, partage: true }).select('id'); }), 'Rapport publié', chargerEv); }))));
    return out;
  }
  function panneauObs(p) {
    var ev = st.ev, crit = ev.criteres || [], o = { texte: '', partage: false, criteres: {} };
    var stats = statsDe(ev.discipline), compte = {};
    (st.d.notes || []).filter(function (n) { return n.inscription_id === p.inscription_id && n.type === 'stat' && (n.auteur_id === moi() || n.partage); }).forEach(function (n) { var k = (n.contenu || {}).stat; if (k) compte[k] = (compte[k] || 0) + ((n.contenu || {}).n || 1); });
    function enregistrer(type, contenu, ok) {
      var t = tempsVideo(); if (t != null && contenu.t == null && type !== 'evaluation') contenu.t = Math.round(t);
      return action(db(function (x) { return x.from('be_det_notes').insert({ event_id: ev.id, inscription_id: p.inscription_id, type: type, contenu: contenu, partage: !!o.partage }).select('*'); }), ok, function (r) { if (r && r[0]) st.d.notes.unshift(r[0]); draw(); });
    }
    return boite(nomJ(p), [p.poste, p.categorie, p.club].filter(Boolean).join(' · '), el('div', { class: 'det-obs' },
      el('div', { class: 'det-stats' }, stats.map(function (s) { return el('button', { type: 'button', class: 'det-stat', onclick: function () { enregistrer('stat', { stat: s, n: 1 }, s + ' +1'); } }, el('b', null, String(compte[s] || 0)), el('span', null, s)); })),
      el('div', { class: 'det-crits' }, crit.map(function (c) {
        return el('div', { class: 'det-crit' }, el('span', null, c.l), el('div', { class: 'det-crit-n', role: 'group', 'aria-label': c.l }, [1, 2, 3, 4, 5].map(function (n) {
          return el('button', { type: 'button', 'aria-pressed': o.criteres[c.k] === n ? 'true' : 'false', onclick: function (e) { o.criteres[c.k] = n; Array.prototype.forEach.call(e.target.parentNode.children, function (b) { b.setAttribute('aria-pressed', b === e.target ? 'true' : 'false'); }); } }, String(n));
        })));
      })),
      lab('Note ou annotation', zone(o, 'texte', 'Ce que vous voyez. Si la vidéo tourne ici, le moment est noté automatiquement.', 2000)),
      caseC(o, 'partage', 'Partager avec le staff (comparaison)'),
      el('div', { class: 'det-row' },
        bouton('Enregistrer l’évaluation', function () { if (!Object.keys(o.criteres).length) { say('Notez au moins un critère de 1 à 5.'); return; } enregistrer('evaluation', { criteres: o.criteres, texte: txt(o.texte, 2000) || undefined }, 'Évaluation enregistrée'); }),
        bouton('Note privée', function () { if (txt(o.texte).length < 2) { say('Écrivez votre note.'); return; } enregistrer(tempsVideo() != null ? 'annotation' : 'note', { texte: txt(o.texte, 2000) }, 'Note enregistrée'); }, 'det-btn2')),
      el('p', { class: 'det-aide' }, 'Les notes de 1 à 5 sont des appréciations humaines, pas des mesures : elles ne prédisent pas l’avenir d’un sportif.')));
  }

  // ----- Comparer : moyennes des évaluations partagées, sans nom d'auteur
  function tComparer() {
    var ev = st.ev, out = [], k = st.d.comparaison;
    if (!k) { db(function (c) { return c.rpc('be_det_comparaison', { e: ev.id }); }).then(function (r) { st.d.comparaison = r || {}; draw(); }, function (e) { say(msg(e)); }); return el('p', { class: 'det-muted' }, 'Calcul…'); }
    var crit = ev.criteres || [];
    var lignes = Object.keys(k).map(function (iid) { var p = profil(iid); if (!p) return null; var d = k[iid], vals = crit.map(function (c) { return d.criteres[c.k]; }).filter(function (v) { return v != null; });
      return { p: p, d: d, moy: vals.length ? vals.reduce(function (s, v) { return s + Number(v); }, 0) / vals.length : 0 }; }).filter(Boolean).sort(function (a, b) { return b.moy - a.moy; });
    out.push(boite('Comparaison des observations', 'Moyennes des évaluations partagées par le staff (et des vôtres). Un indicateur pour discuter, pas un classement définitif.', lignes.length ? el('div', { class: 'det-tw' }, el('table', { class: 'det-t' },
      el('thead', null, el('tr', null, el('th', null, 'Joueur'), crit.map(function (c) { return el('th', null, c.l); }), el('th', null, 'Moyenne'), el('th', null, 'Avis'))),
      el('tbody', null, lignes.map(function (l) {
        return el('tr', null, el('td', null, el('b', null, nomJ(l.p)), el('br'), el('small', { class: 'det-muted' }, l.p.poste || '')),
          crit.map(function (c) { var v = l.d.criteres[c.k]; return el('td', null, v == null ? '—' : barre(Number(v))); }),
          el('td', null, el('b', null, l.moy ? l.moy.toFixed(1).replace('.', ',') : '—')), el('td', null, l.d.n + ' éval. · ' + l.d.auteurs + ' obs.'));
      })))) : vide('Aucune évaluation partagée pour l’instant (onglet Pendant, case « Partager avec le staff »).'),
      bouton('Actualiser', function () { st.d.comparaison = null; draw(); }, 'det-btn2')));
    return out;
  }
  function barre(v) { return el('span', { class: 'det-barre-v', title: v.toFixed(2) + ' / 5' }, el('i', { style: 'width:' + Math.round(v / 5 * 100) + '%' }), el('em', null, v.toFixed(1).replace('.', ','))); }

  // ----- Décisions : retenu, liste d'attente, non retenu ; message respectueux ; publication avec notification
  function tDecisions() {
    var ev = st.ev, org = estOrga(ev), out = [];
    var ps = st.d.profils.filter(function (p) { return p.statut !== 'retire'; });
    var m = st.msgs || (st.msgs = { retenu: '', attente: '', non: '' });
    out.push(boite('Décisions', 'Le joueur reçoit seulement le résultat et votre message. Les notes, évaluations et présélections ne lui sont jamais transmises.', el('div', null,
      ps.length ? el('ul', { class: 'det-list' }, ps.map(function (p) {
        var bloque = p.mineur && !p.accord_parental, o = { d: p.decision || '' };
        return el('li', { class: 'det-li' }, el('span', null, el('b', null, nomJ(p)), ' · ', p.poste || '', ' ', pill(STATUTS_I[p.statut], 'det-pill-i-' + p.statut), bloque ? [' ', pill('Accord parental manquant', 'det-pill-warn')] : null),
          sel(o, 'd', paires(DECISIONS).filter(function (x) { return !bloque || x[0] === '' || x[0] === 'non_retenu'; }), null, function (v) { majTri(p, { decision: v }); }));
      })) : vide('Aucun candidat.'),
      org ? el('div', { class: 'det-form' },
        lab('Message aux retenus', zone(m, 'retenu', 'Félicitations : vous êtes retenu. Le staff vous contactera via BE+ pour la suite.', 1500)),
        lab('Message à la liste d’attente', zone(m, 'attente', 'Vous êtes sur liste d’attente. Nous revenons vers vous dès qu’une place se libère.', 1500)),
        lab('Message aux non retenus', zone(m, 'non', 'Merci pour votre engagement. Vous n’êtes pas retenu cette fois. Continuez à faire vivre votre profil POTENTIEL : d’autres détections arrivent.', 1500), 'Restez encourageant : pas de note, pas de comparaison.'),
        bouton('Publier les décisions', function () {
          var n = ps.filter(function (p) { return p.decision && p.decision !== p.statut; }).length;
          if (!n) { say('Aucune nouvelle décision à publier.'); return; }
          if (!window.confirm('Publier ' + n + ' décision' + (n > 1 ? 's' : '') + ' ? Chaque joueur (et son parent s’il est mineur) reçoit son résultat.')) return;
          action(db(function (c) { return c.rpc('be_det_publier', { e: ev.id, p_retenu: txt(m.retenu, 1500) || null, p_attente: txt(m.attente, 1500) || null, p_non: txt(m.non, 1500) || null }); }), null, function (r) {
            pousser(); say('Publié : ' + (r.retenu || 0) + ' retenu(s), ' + (r.liste_attente || 0) + ' en attente, ' + (r.non_retenu || 0) + ' non retenu(s)' + (r.sans_accord ? ' · ' + r.sans_accord + ' bloqué(s) sans accord parental' : '')); chargerEv();
          });
        })) : el('p', { class: 'det-muted' }, 'Proposez vos décisions : l’organisateur les publie.'))));
    return out;
  }

  // ----- Staff : organisateur, recruteurs, scouts, observateurs ; accès à distance
  function tStaff() {
    var ev = st.ev, org = estOrga(ev), o = { email: '', role: 'scout', distance: true, structure: '' };
    return boite('Staff de la détection', 'Seuls des recruteurs, scouts ou agents vérifiés par BE+ peuvent rejoindre le staff. L’accès à distance ouvre le direct et le différé.', el('div', null,
      el('ul', { class: 'det-list' }, (st.d.staff || []).map(function (s) {
        return el('li', { class: 'det-li' }, el('span', null, el('b', null, s.nom), ' · ', ROLES_S[s.role] || s.role, s.structure ? ' · ' + s.structure : '', s.email ? el('span', { class: 'det-muted' }, ' · ' + s.email) : null, ' ',
          s.verifie ? pill('Vérifié BE+', 'det-pill-ok') : null, s.acces_distance ? pill('Accès à distance') : null),
          org && s.user_id !== ev.cree_par ? el('button', { type: 'button', class: 'det-lnk', onclick: function () { if (!window.confirm('Retirer ' + s.nom + ' du staff ?')) return; action(db(function (c) { return c.from('be_det_staff').delete().eq('event_id', ev.id).eq('user_id', s.user_id).select('user_id'); }), 'Retiré du staff', chargerEv); } }, 'Retirer') : null);
      })),
      org ? el('div', { class: 'det-form det-box2' }, el('h3', { class: 'det-h3' }, 'Ajouter un membre'),
        el('div', { class: 'det-g2' }, lab('Adresse e-mail de son compte BE+', inp(o, 'email', 'scout@club.fr', 'email', 200)), lab('Rôle', sel(o, 'role', [['scout', 'Scout'], ['recruteur', 'Recruteur'], ['organisateur', 'Co-organisateur'], ['observateur', 'Observateur']]))),
        lab('Structure (club, agence…)', inp(o, 'structure', 'Nom du club ou de l’agence', 'text', 120)), caseC(o, 'distance', 'Accès à distance (direct et différé)'),
        bouton('Ajouter', function () { if (!/@/.test(o.email)) { say('Indiquez une adresse e-mail.'); return; } action(db(function (c) { return c.rpc('be_det_ajouter_staff', { e: ev.id, p_email: txt(o.email, 200), p_role: o.role, p_distance: !!o.distance, p_structure: txt(o.structure, 120) || null }); }), null, function (r) { say(r === 'observateur' && o.role !== 'observateur' ? 'Ajouté comme observateur : son rôle n’est pas encore vérifié par BE+.' : 'Ajouté au staff'); chargerEv(); }); })) : null));
  }

  // ---------------------------------------------------------------- page d'un événement : sportif (ou parent)
  function vueEvJoueur() {
    var ev = st.ev, i = monInsc(ev), out = [], parent = i && i.tuteur_user_id === moi() && i.joueur_id !== moi();
    out.push(el('div', { class: 'det-fil' }, el('button', { type: 'button', class: 'det-lnk', onclick: retourListe }, '← Toutes les détections')));
    out.push(el('section', { class: 'det-box det-evh' }, ev.image ? el('div', { class: 'det-affiche', style: 'background-image:url("' + esc(ev.image) + '")', role: 'img', 'aria-label': 'Affiche' }) : null,
      el('span', { class: 'det-k det-k-ink' }, ev.discipline + ' · ' + FORMATS[ev.format]),
      el('h1', { class: 'det-h1' }, ev.titre),
      el('p', { class: 'det-muted' }, [ev.debut ? dateFr(ev.debut, true) : 'Date à venir', ev.lieu].filter(Boolean).join(' · ')),
      el('dl', { class: 'det-dl' }, (ev.categories || []).length ? dt('Catégories', ev.categories.join(', ')) : null, (ev.postes || []).length ? dt('Postes recherchés', ev.postes.join(', ')) : null,
        (ev.niveaux || []).length ? dt('Niveaux', ev.niveaux.join(', ')) : null, ev.age_min || ev.age_max ? dt('Âge', [ev.age_min ? 'dès ' + ev.age_min + ' ans' : '', ev.age_max ? 'jusqu’à ' + ev.age_max + ' ans' : ''].filter(Boolean).join(', ')) : null,
        ev.inscription_fin ? dt('Inscriptions jusqu’au', dateFr(ev.inscription_fin, true)) : null, ev.tarif ? dt('Participation', ev.tarif) : null,
        (ev.criteres || []).length ? dt('Ce qui sera observé', ev.criteres.map(function (c) { return c.l; }).join(' · ')) : null),
      ev.selection ? el('p', null, el('b', null, 'Critères de sélection : '), ev.selection) : null,
      ev.description ? el('p', { class: 'det-pre' }, ev.description) : null));
    if (!i) {
      if (ev.statut === 'inscriptions' && (!ev.inscription_fin || new Date(ev.inscription_fin) > new Date())) out.push(formInscription(ev));
      else out.push(el('p', { class: 'det-info' }, 'Les inscriptions ne sont pas ouvertes pour cette détection.'));
      return out;
    }
    // Candidature existante
    out.push(boite(parent ? 'La candidature de ' + i.nom : 'Ma candidature', null, el('div', null,
      el('div', { class: 'det-row det-row-s' }, pill(STATUTS_I[i.statut], 'det-pill-i-' + i.statut), i.mineur ? pill(i.accord_parental ? 'Accord parental ✓' : 'Accord parental en attente', i.accord_parental ? 'det-pill-ok' : 'det-pill-warn') : null),
      i.message ? el('p', { class: 'det-msg' }, i.message) : null,
      i.mineur && !i.accord_parental && !parent ? el('p', { class: 'det-info is-warn' }, i.tuteur_user_id ? 'Votre parent doit donner son accord depuis son compte BE+ (BE+ Détection › cette détection). Sans cet accord, vous ne pouvez être ni convoqué, ni évalué, ni contacté.'
        : 'Votre parent doit créer son compte BE+ avec l’adresse e-mail que vous avez indiquée, puis donner son accord ici. L’organisateur peut aussi enregistrer une autorisation signée.') : null,
      parent ? el('div', { class: 'det-parent' },
        el('p', null, i.accord_parental ? 'Vous avez donné votre accord. Vous recevez une copie des convocations, des résultats et de toute demande de recruteur ; les demandes à votre enfant ne peuvent être acceptées que par vous.'
          : 'En donnant votre accord, vous autorisez ' + i.nom + ' à participer à cette détection, et le staff (recruteurs et scouts vérifiés par BE+) à consulter son dossier et à l’évaluer. Vous recevez une copie de tout ce qui lui est envoyé et vous seul pouvez accepter une demande de recruteur.'),
        bouton(i.accord_parental ? 'Retirer mon accord' : 'Je donne mon accord parental', function () {
          if (i.accord_parental && !window.confirm('Retirer votre accord ? ' + i.nom + ' ne pourra plus être convoqué ni contacté.')) return;
          action(db(function (c) { return c.from('be_det_inscriptions').update({ accord_parental: !i.accord_parental }).eq('id', i.id).select('*'); }), i.accord_parental ? 'Accord retiré' : 'Merci : accord enregistré', function (r) { if (r && r[0]) Object.assign(i, r[0]); draw(); });
        }, i.accord_parental ? 'det-btn2' : '')) : null,
      st.d.convocation ? convocationVue(st.d.convocation) : null,
      !parent && i.statut !== 'retire' && i.statut !== 'non_retenu' ? el('div', { class: 'det-row' }, bouton('Compléter mon dossier', function () { formDossier(i); }, 'det-btn2'),
        bouton('Retirer ma candidature', function () { if (!window.confirm('Retirer votre candidature ? Elle sera supprimée avec vos données pour cet événement.')) return; action(db(function (c) { return c.from('be_det_inscriptions').delete().eq('id', i.id).select('id'); }), 'Candidature retirée', function () { st.ev = null; chargerEvents(); }); }, 'det-btn2')) : null,
      el('p', { class: 'det-aide' }, 'Les observations et notes du staff sont confidentielles : vous recevez votre résultat et un message, jamais les évaluations.'))));
    return out;
  }
  function convocationVue(cv) {
    return el('div', { class: 'det-convoc' }, el('h3', { class: 'det-h3' }, 'Ma convocation'),
      el('div', { class: 'det-carac' }, cv.numero ? el('span', { class: 'det-c' }, el('small', null, 'Numéro'), el('b', null, cv.numero)) : null, cv.groupe ? el('span', { class: 'det-c' }, el('small', null, 'Groupe'), el('b', null, cv.groupe)) : null,
        cv.poste ? el('span', { class: 'det-c' }, el('small', null, 'Poste'), el('b', null, cv.poste)) : null, cv.creneau ? el('span', { class: 'det-c' }, el('small', null, 'Créneau'), el('b', null, cv.creneau)) : null, cv.terrain ? el('span', { class: 'det-c' }, el('small', null, 'Terrain'), el('b', null, cv.terrain)) : null),
      (cv.horaires || []).length ? el('ul', { class: 'det-list' }, cv.horaires.map(function (h) { return el('li', { class: 'det-li' }, el('span', null, el('b', null, [h.debut, h.fin].filter(Boolean).join(' – ')), ' · ', h.activite || '', h.terrain ? ' · ' + h.terrain : '')); })) : null,
      el('h3', { class: 'det-h3' }, 'La causerie'), causerieVue(cv.causerie));
  }
  function formInscription(ev) {
    var nomCompte = (A() && A().user && A().user.user_metadata && (A().user.user_metadata.name || A().user.user_metadata.full_name)) || '';
    var pot = {}; try { pot = (JSON.parse(localStorage.getItem('cb-eco-carriere') || 'null') || {}).potentiel || {}; } catch (e) {}   // profil POTENTIEL (js/ecosysteme.js)
    // l'état du formulaire survit à un nouvel affichage de la page (rien n'est perdu en cours de saisie)
    var o = st.fi && st.fi._ev === ev.id ? st.fi : st.fi = { _ev: ev.id, nom: pot.nom || nomCompte, poste: pot.poste || '', categorie: pot.categorie || '', niveau: pot.niveau || '', club: pot.club || '', ne_le: '', video_url: '', motivation: '', disponibilites: '', donnees: false, image: false,
      t_nom: '', t_email: '', t_tel: '', t_lien: 'Parent' };
    var zoneMineur = el('div', { class: 'det-mineur', hidden: true });
    function majMineur() {
      var a = age(o.ne_le, ev.debut), m = a != null && a < 18;
      if (m === zoneMineur._m) return;          // reconstruit seulement quand la situation change (la saisie en cours reste)
      zoneMineur._m = m; zoneMineur.hidden = !m; zoneMineur.innerHTML = '';
      if (!m) return;
      add(zoneMineur, el('p', { class: 'det-info is-warn' }, 'Vous avez moins de 18 ans : indiquez votre parent ou tuteur légal. Il donnera son accord depuis son compte BE+ (il le crée gratuitement avec cette adresse). Rien ne se passe sans lui : il reçoit une copie de tout et lui seul peut accepter une demande de recruteur.'),
        el('div', { class: 'det-g2' }, lab('Nom du parent', inp(o, 't_nom', 'Prénom Nom', 'text', 80)), lab('Lien', sel(o, 't_lien', [['Mère', 'Mère'], ['Père', 'Père'], ['Parent', 'Parent'], ['Tuteur légal', 'Tuteur légal']]))),
        el('div', { class: 'det-g2' }, lab('E-mail du parent', inp(o, 't_email', 'parent@exemple.fr', 'email', 200)), lab('Téléphone du parent (facultatif)', inp(o, 't_tel', '06…', 'tel', 30))));
    }
    var ne = inp(o, 'ne_le', '', 'date'); ne.addEventListener('change', majMineur); ne.addEventListener('input', majMineur); ne.addEventListener('blur', majMineur);
    var choix = function (arr, k, ph) { return arr && arr.length ? sel(o, k, arr.map(function (x) { return [x, x]; }), ph) : inp(o, k, ph, 'text', 60); };
    var corps = el('div', { class: 'det-form' },
      el('p', { class: 'det-muted' }, 'Votre profil POTENTIEL (Ma trajectoire) sert de dossier : complétez-le pour être bien vu. ' + (ev.format !== 'physique' ? 'Détection à distance : ajoutez une vidéo de vous en situation de jeu.' : '')),
      lab('Nom affiché au staff', inp(o, 'nom', 'Prénom Nom', 'text', 80)),
      el('div', { class: 'det-g3' }, lab('Poste', choix(ev.postes, 'poste', 'Choisir')), lab('Catégorie', choix(ev.categories, 'categorie', 'Choisir')), lab('Niveau', choix(ev.niveaux, 'niveau', 'Choisir'))),
      el('div', { class: 'det-g2' }, lab('Club actuel (facultatif)', inp(o, 'club', 'Votre club', 'text', 120)), lab('Date de naissance', ne)),
      zoneMineur,
      lab('Vidéo (lien https : YouTube, Vimeo, BE+ Cloud…)' + (ev.format === 'physique' ? ' · facultatif' : ''), inp(o, 'video_url', 'https://…', 'url', 600)),
      lab('Motivation', zone(o, 'motivation', 'Votre parcours, vos objectifs, pourquoi cette détection…', 2000)),
      lab('Disponibilités', inp(o, 'disponibilites', 'Week-ends, vacances scolaires…', 'text', 600)),
      el('div', { class: 'det-consent' },
        caseC(o, 'donnees', 'J’accepte que mon dossier et mon profil POTENTIEL soient consultés et évalués par le staff de cette détection (recruteurs et scouts vérifiés par BE+). Obligatoire.'),
        caseC(o, 'image', 'J’accepte d’être filmé pendant la détection et que ces images soient vues par le staff. Facultatif : sans cet accord, vous participez normalement.')),
      el('p', { class: 'det-aide' }, 'Vos données servent seulement à cette détection et sont effacées au plus tard 24 mois après. Vous pouvez retirer votre candidature à tout moment.'));
    majMineur();
    return boite('Je m’inscris', null, el('div', null, corps, bouton('Envoyer ma candidature', function () {
      if (txt(o.nom).length < 2) { say('Indiquez votre nom.'); return; }
      if (!o.donnees) { say('Cochez l’accord de consultation de votre dossier : il est nécessaire pour participer.'); return; }
      if ((ev.age_min || ev.age_max) && !o.ne_le) { say('Indiquez votre date de naissance.'); return; }
      if (ev.format === 'distance' && !https(o.video_url)) { say('Détection à distance : ajoutez le lien https de votre vidéo.'); return; }
      var a = age(o.ne_le, ev.debut), mineur = a != null && a < 18;
      if (mineur && (txt(o.t_nom).length < 2 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(txt(o.t_email)))) { say('Indiquez le nom et l’e-mail de votre parent.'); return; }
      var row = { event_id: ev.id, nom: txt(o.nom, 80), poste: txt(o.poste, 60) || null, categorie: txt(o.categorie, 60) || null, niveau: txt(o.niveau, 60) || null, club: txt(o.club, 120) || null, ne_le: o.ne_le || null,
        video_url: https(o.video_url), motivation: txt(o.motivation, 2000) || null, disponibilites: txt(o.disponibilites, 600) || null, consentement_donnees: true, consentement_image: !!o.image };
      action(db(function (c) { return c.from('be_det_inscriptions').insert(row).select('*'); }), null, function (r) {
        var ins = r && r[0];
        var fin = function () { say('Candidature envoyée' + (mineur ? ' · votre parent doit maintenant donner son accord' : '')); chargerEvents(); };
        if (ins && mineur) db(function (c) { return c.from('be_det_tuteurs').insert({ inscription_id: ins.id, nom: txt(o.t_nom, 80), email: txt(o.t_email, 200), tel: txt(o.t_tel, 30) || null, lien: o.t_lien }).select('inscription_id'); }).then(fin, function (e) { say('Candidature envoyée, mais le parent n’a pas pu être enregistré : ' + msg(e)); chargerEvents(); });
        else fin();
      });
    })));
  }
  function formDossier(i) {
    var o = { poste: i.poste || '', video_url: i.video_url || '', motivation: i.motivation || '', disponibilites: i.disponibilites || '', image: !!i.consentement_image };
    var t = st.d.tuteur ? Object.assign({}, st.d.tuteur) : { nom: '', email: '', tel: '', lien: 'Parent' };
    modal('Mon dossier', el('div', { class: 'det-form' },
      lab('Poste', inp(o, 'poste', '', 'text', 60)), lab('Vidéo (lien https)', inp(o, 'video_url', 'https://…', 'url', 600)), lab('Motivation', zone(o, 'motivation', '', 2000)), lab('Disponibilités', inp(o, 'disponibilites', '', 'text', 600)),
      caseC(o, 'image', 'J’accepte d’être filmé et vu par le staff'),
      i.mineur ? el('div', null, el('h3', { class: 'det-h3' }, 'Mon parent'), el('div', { class: 'det-g2' }, lab('Nom', inp(t, 'nom', '', 'text', 80)), lab('E-mail', inp(t, 'email', '', 'email', 200))), lab('Téléphone', inp(t, 'tel', '', 'tel', 30)),
        el('p', { class: 'det-aide' }, 'Changer de parent annule l’accord déjà donné.')) : null), function () {
      var row = { poste: txt(o.poste, 60) || null, video_url: https(o.video_url), motivation: txt(o.motivation, 2000) || null, disponibilites: txt(o.disponibilites, 600) || null, consentement_image: !!o.image };
      var p = db(function (c) { return c.from('be_det_inscriptions').update(row).eq('id', i.id).select('*'); });
      if (i.mineur && txt(t.nom).length >= 2 && /@/.test(t.email || '')) p = p.then(function (r) { return db(function (c) { return c.from('be_det_tuteurs').upsert({ inscription_id: i.id, nom: txt(t.nom, 80), email: txt(t.email, 200), tel: txt(t.tel, 30) || null, lien: t.lien || 'Parent' }, { onConflict: 'inscription_id' }).select('inscription_id'); }).then(function () { return r; }); });
      action(p, 'Dossier enregistré', function () { fermerModal(); chargerEvents().then(chargerEv); });
    });
  }

  // ---------------------------------------------------------------- listes privées, suivi, rapports (recruteurs)
  function ajouterListe(p, l) {
    return action(db(function (c) { return c.from('be_det_listes').upsert({ joueur_id: p.joueur_id, liste: l, nom: p.nom || null, event_id: st.ev ? st.ev.id : null }, { onConflict: 'recruteur_id,joueur_id,liste' }).select('id'); }),
      l === 'retenus' ? 'Ajouté à mes retenus' : 'Ajouté à ma liste de surveillance', function () { st.listes = null; });
  }
  function vueListes() {
    var out = [];
    if (!st.listes) {
      Promise.all([db(function (c) { return c.from('be_det_listes').select('*').order('maj_le', { ascending: false }); }), db(function (c) { return c.from('be_det_rapports').select('*').order('maj_le', { ascending: false }); })])
        .then(function (r) { st.listes = r[0] || []; st.rapports = r[1] || []; draw(); }, function (e) { say(msg(e)); st.listes = []; st.rapports = []; draw(); });
      return el('p', { class: 'det-muted' }, 'Chargement…');
    }
    ['retenus', 'surveillance'].forEach(function (l) {
      var items = st.listes.filter(function (x) { return x.liste === l; });
      out.push(boite(l === 'retenus' ? 'Mes joueurs retenus' : 'Ma liste de surveillance', l === 'retenus' ? 'Visible de vous seul. Poursuivez les échanges uniquement avec ces joueurs, s’ils sont d’accord.' : 'Visible de vous seul. Suivez l’évolution des profils qui vous intéressent.',
        items.length ? el('ul', { class: 'det-list' }, items.map(function (x) {
          return el('li', { class: 'det-li det-li-col' }, el('div', { class: 'det-li-h' }, el('b', null, x.nom || 'Joueur'), el('span', { class: 'det-muted' }, ' · suivi depuis le ' + dateFr(x.cree_le))),
            x.note ? el('p', { class: 'det-small' }, x.note) : null,
            (x.suivi || []).length ? el('ul', { class: 'det-suivi' }, x.suivi.slice(-5).reverse().map(function (s) { return el('li', null, el('b', null, dateFr(s.d)), ' · ', s.t); })) : null,
            el('div', { class: 'det-row det-row-s' },
              bouton('+ Suivi', function () { var o = { t: '' }; modal('Ajouter au suivi de ' + (x.nom || 'ce joueur'), lab('Ce qui a changé', zone(o, 't', 'Ex. : 2 buts ce week-end, titulaire en R1, vu en vidéo…', 600)), function () { if (txt(o.t).length < 2) return; var s = (x.suivi || []).concat([{ d: new Date().toISOString().slice(0, 10), t: txt(o.t, 600) }]).slice(-100); action(db(function (c) { return c.from('be_det_listes').update({ suivi: s }).eq('id', x.id).select('id'); }), 'Suivi enregistré', function () { fermerModal(); st.listes = null; draw(); }); }); }, 'det-btn2 det-btn-s'),
              bouton('Note', function () { var o = { n: x.note || '' }; modal('Note privée', zone(o, 'n', '', 2000), function () { action(db(function (c) { return c.from('be_det_listes').update({ note: txt(o.n, 2000) || null }).eq('id', x.id).select('id'); }), 'Note enregistrée', function () { fermerModal(); st.listes = null; draw(); }); }); }, 'det-btn2 det-btn-s'),
              bouton('Historique', function () { historique(x); }, 'det-btn2 det-btn-s'),
              bouton('Demande…', function () { formDemande({ joueur_id: x.joueur_id, nom: x.nom, event_id: x.event_id }); }, 'det-btn-s'),
              l === 'surveillance' ? bouton('★ Retenir', function () { ajouterListe({ joueur_id: x.joueur_id, nom: x.nom }, 'retenus').then(function () { draw(); }); }, 'det-btn2 det-btn-s') : null,
              el('button', { type: 'button', class: 'det-lnk', onclick: function () { if (!window.confirm('Retirer ' + (x.nom || 'ce joueur') + ' de la liste ?')) return; action(db(function (c) { return c.from('be_det_listes').delete().eq('id', x.id).select('id'); }), 'Retiré', function () { st.listes = null; draw(); }); } }, 'Retirer')));
        })) : vide(l === 'retenus' ? 'Aucun joueur retenu. Depuis une détection : « ★ Retenir ».' : 'Personne en surveillance.')));
    });
    // Rapports de recrutement
    out.push(boite('Rapports de recrutement', 'Rédigez, gardez, imprimez ou enregistrez en PDF. Privés.', el('div', null,
      st.rapports.length ? el('ul', { class: 'det-list' }, st.rapports.map(function (r) { return el('li', { class: 'det-li' }, el('span', null, el('b', null, r.titre), el('span', { class: 'det-muted' }, ' · ' + dateFr(r.maj_le))), el('span', { class: 'det-row det-row-s' }, bouton('Ouvrir', function () { formRapport(r); }, 'det-btn2 det-btn-s'), bouton('PDF', function () { imprimerRapport(r); }, 'det-btn2 det-btn-s'))); })) : null,
      bouton('+ Nouveau rapport', function () { formRapport(null); }))));
    return out;
  }
  function historique(x) {
    db(function (c) { return c.from('be_det_inscriptions').select('id, event_id, nom, statut').eq('joueur_id', x.joueur_id); }).then(function (ins) {
      var ids = (ins || []).map(function (i) { return i.id; });
      if (!ids.length) return [ins, []];
      return db(function (c) { return c.from('be_det_notes').select('*').in('inscription_id', ids).eq('auteur_id', moi()).order('cree_le', { ascending: false }); }).then(function (n) { return [ins, n || []]; });
    }).then(function (r) {
      var ins = r[0] || [], notes = r[1] || [], evs = {}; (st.events || []).forEach(function (e) { evs[e.id] = e; });
      modal('Historique · ' + (x.nom || 'joueur'), el('div', null,
        ins.length ? el('ul', { class: 'det-list' }, ins.map(function (i) { var e = evs[i.event_id]; return el('li', { class: 'det-li' }, el('span', null, el('b', null, e ? e.titre : 'Détection'), ' · ', STATUTS_I[i.statut] || i.statut)); })) : vide('Pas de détection commune visible.'),
        el('h3', { class: 'det-h3' }, 'Mes observations'),
        notes.length ? el('ul', { class: 'det-list' }, notes.map(function (n) { var k = n.contenu || {}; return el('li', { class: 'det-li det-li-col' }, el('span', { class: 'det-muted' }, dateFr(n.cree_le, true) + ' · ' + n.type), el('span', null, k.stat ? k.stat + ' +' + (k.n || 1) : '', k.criteres ? Object.keys(k.criteres).map(function (c2) { return c2 + ' ' + k.criteres[c2]; }).join(', ') : '', k.texte ? ' « ' + k.texte + ' »' : '')); })) : vide('Aucune observation.')));
    }, function (e) { say(msg(e)); });
  }
  function formRapport(r) {
    var o = r ? { titre: r.titre, texte: (r.contenu || {}).texte || '', joueurs: (r.contenu || {}).joueurs || [] } : { titre: 'Rapport de recrutement · ' + new Date().toLocaleDateString('fr-FR'), texte: '', joueurs: [] };
    var retenus = (st.listes || []).filter(function (x) { return x.liste === 'retenus'; });
    var coche = {}; o.joueurs.forEach(function (j) { coche[j.id] = true; });
    modal(r ? 'Rapport' : 'Nouveau rapport', el('div', { class: 'det-form' },
      lab('Titre', inp(o, 'titre', '', 'text', 120)),
      retenus.length ? el('fieldset', { class: 'det-fs' }, el('legend', null, 'Joueurs concernés'), retenus.map(function (x) { return el('label', { class: 'det-case' }, el('input', { type: 'checkbox', checked: !!coche[x.joueur_id], onchange: function (e) { coche[x.joueur_id] = e.target.checked; } }), el('span', null, x.nom || 'Joueur')); })) : null,
      lab('Rapport', zone(o, 'texte', 'Contexte, profils retenus, points forts, réserves, prochaine étape (entretien, essai)…', 20000, 12))), function () {
      var j = retenus.filter(function (x) { return coche[x.joueur_id]; }).map(function (x) { return { id: x.joueur_id, nom: x.nom, note: x.note || '' }; });
      var row = { titre: txt(o.titre, 120) || 'Rapport', contenu: { texte: txt(o.texte, 20000), joueurs: j }, event_id: st.ev ? st.ev.id : null };
      action(db(function (c) { return r ? c.from('be_det_rapports').update(row).eq('id', r.id).select('id') : c.from('be_det_rapports').insert(row).select('id'); }), 'Rapport enregistré', function () { fermerModal(); st.listes = null; draw(); });
    }, null, r ? function () { if (!window.confirm('Supprimer ce rapport ?')) return; action(db(function (c) { return c.from('be_det_rapports').delete().eq('id', r.id).select('id'); }), 'Rapport supprimé', function () { fermerModal(); st.listes = null; draw(); }); } : null);
  }
  function imprimerRapport(r) {
    var k = r.contenu || {}, w = window.open('', '_blank'); if (!w) { say('Autorisez les fenêtres pour imprimer.'); return; }
    w.document.write('<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>' + esc(r.titre) + '</title><style>body{font:14px/1.55 Inter,Arial,sans-serif;color:#10283a;max-width:760px;margin:32px auto;padding:0 20px}h1{font:800 26px/1.1 "League Spartan",Arial,sans-serif;text-transform:uppercase;border-bottom:4px solid #f2b33d;padding-bottom:8px}h2{font:800 15px "League Spartan",Arial,sans-serif;text-transform:uppercase;margin-top:22px}.k{font:700 11px Arial;letter-spacing:.14em;text-transform:uppercase;color:#8a6d1f}p{white-space:pre-wrap}.c{font-size:11px;color:#587080;border-top:1px solid #d3dedc;margin-top:30px;padding-top:8px}</style></head><body>' +
      '<div class="k">BE+ Détection · Rapport confidentiel</div><h1>' + esc(r.titre) + '</h1><p>' + esc(new Date(r.maj_le).toLocaleDateString('fr-FR')) + '</p>' +
      ((k.joueurs || []).length ? '<h2>Joueurs</h2><ul>' + k.joueurs.map(function (j) { return '<li><b>' + esc(j.nom || 'Joueur') + '</b>' + (j.note ? ' : ' + esc(j.note) : '') + '</li>'; }).join('') + '</ul>' : '') +
      '<h2>Rapport</h2><p>' + esc(k.texte || '') + '</p><div class="c">Document confidentiel, réservé à son auteur. Les appréciations sont humaines et ne constituent pas une prévision sur l’avenir d’un sportif. Ne pas diffuser sans l’accord des joueurs concernés.</div><script>setTimeout(function(){print()},300)<\/script></body></html>');
    w.document.close();
  }

  // ---------------------------------------------------------------- demandes (recruteur → joueur, parent pour un mineur)
  function formDemande(p) {
    var o = { type: p.type || 'infos', message: p.message || '', date: '', lieu: '' };
    var types = paires(TYPES_D);
    modal('Demande à ' + (p.nom || 'ce joueur'), el('div', { class: 'det-form' },
      lab('Type', sel(o, 'type', types)),
      lab('Message', zone(o, 'message', 'Présentez-vous, votre structure, ce que vous proposez. Restez factuel et respectueux.', 1500, 5)),
      el('div', { class: 'det-g2' }, lab('Date proposée (entretien, essai)', inp(o, 'date', '', 'datetime-local')), lab('Lieu ou lien de visio', inp(o, 'lieu', 'Stade…, ou https://…', 'text', 300))),
      el('p', { class: 'det-aide' }, 'Le joueur peut accepter, décliner, signaler ou vous bloquer. S’il est mineur, seul son parent peut accepter. 20 demandes par jour au plus ; une seule demande du même type en attente.')), function () {
      if (txt(o.message).length < 5) { say('Écrivez un message.'); return; }
      action(db(function (c) { return c.from('be_det_demandes').insert({ joueur_id: p.joueur_id, event_id: p.event_id || null, type: o.type, message: txt(o.message, 1500), propose_le: depuisLocal(o.date), lieu: txt(o.lieu, 300) || null }).select('id'); }), 'Demande envoyée', function () { fermerModal(); pousser(); st.demandes = null; });
    }, 'Envoyer');
  }
  function vueDemandes() {
    var out = [];
    if (!st.demandes) {
      db(function (c) { return c.from('be_det_demandes').select('*').order('cree_le', { ascending: false }).limit(300); }).then(function (r) { st.demandes = r || []; draw(); }, function (e) { say(msg(e)); st.demandes = []; draw(); });
      return el('p', { class: 'det-muted' }, 'Chargement…');
    }
    var recues = st.demandes.filter(function (d) { return d.joueur_id === moi() || d.tuteur_user_id === moi(); });
    var envoyees = st.demandes.filter(function (d) { return d.recruteur_id === moi(); });
    out.push(boite('Demandes reçues', 'Des recruteurs et scouts vérifiés par BE+. Vous décidez : rien n’est transmis sans votre accord.', recues.length ? el('ul', { class: 'det-list' }, recues.map(function (d) {
      var parent = d.tuteur_user_id === moi() && d.joueur_id !== moi(), peutAccepter = !d.mineur || parent;
      return el('li', { class: 'det-li det-li-col det-dem' },
        el('div', { class: 'det-li-h' }, el('b', null, d.recruteur_nom || 'Recruteur'), el('span', null, TYPES_D[d.type] + (parent ? ' · pour ' + (d.joueur_nom || 'votre enfant') : '')), pill(STATUTS_D[d.statut], 'det-pill-d-' + d.statut)),
        el('p', { class: 'det-pre' }, d.message),
        d.propose_le || d.lieu ? el('p', { class: 'det-small' }, [d.propose_le ? dateFr(d.propose_le, true) : '', d.lieu].filter(Boolean).join(' · ')) : null,
        d.reponse ? el('p', { class: 'det-small' }, el('b', null, 'Réponse : '), d.reponse) : null,
        d.mineur && !parent && d.statut === 'envoyee' ? el('p', { class: 'det-info is-warn' }, 'Votre parent doit accepter cette demande depuis son compte BE+. Vous pouvez la décliner ou la signaler.') : null,
        d.statut === 'envoyee' ? el('div', { class: 'det-row det-row-s' },
          peutAccepter ? bouton('Accepter', function () { repondre(d, 'acceptee'); }, 'det-btn-s') : null,
          bouton('Décliner', function () { repondre(d, 'refusee'); }, 'det-btn2 det-btn-s'),
          bouton('Signaler', function () { if (window.confirm('Signaler cette demande à BE+ ? L’administrateur la verra.')) repondre(d, 'signalee'); }, 'det-btn2 det-btn-s'),
          !parent ? bouton('Bloquer ce recruteur', function () { if (!window.confirm('Ne plus recevoir de demandes de ' + (d.recruteur_nom || 'ce recruteur') + ' ?')) return; action(db(function (c) { return c.from('be_det_blocages').insert({ recruteur_id: d.recruteur_id }).select('recruteur_id'); }), 'Recruteur bloqué', function () { repondre(d, 'refusee'); }); }, 'det-btn2 det-btn-s') : null) : null,
        d.statut === 'acceptee' && d.type === 'discussion' ? bouton('Ouvrir la discussion', function () { ouvrirDiscussion(d); }, 'det-btn-s') : null);
    })) : vide('Aucune demande reçue.')));
    if (st.moi.recruteur || envoyees.length) out.push(boite('Demandes envoyées', null, envoyees.length ? el('ul', { class: 'det-list' }, envoyees.map(function (d) {
      return el('li', { class: 'det-li det-li-col' }, el('div', { class: 'det-li-h' }, el('b', null, d.joueur_nom || 'Joueur'), ' · ', TYPES_D[d.type], ' ', pill(STATUTS_D[d.statut], 'det-pill-d-' + d.statut), d.mineur ? [' ', pill('Mineur : réponse du parent')] : null, el('span', { class: 'det-muted' }, ' · ' + dateFr(d.cree_le))),
        d.reponse ? el('p', { class: 'det-small' }, el('b', null, 'Réponse : '), d.reponse) : null,
        el('div', { class: 'det-row det-row-s' }, d.statut === 'envoyee' ? bouton('Annuler', function () { action(db(function (c) { return c.from('be_det_demandes').update({ statut: 'annulee' }).eq('id', d.id).select('id'); }), 'Demande annulée', function () { st.demandes = null; draw(); }); }, 'det-btn2 det-btn-s') : null,
          d.statut === 'acceptee' && d.type === 'discussion' ? bouton('Ouvrir la discussion', function () { ouvrirDiscussion(d); }, 'det-btn-s') : null));
    })) : vide('Aucune demande envoyée.')));
    return out;
  }
  function repondre(d, statut) {
    var o = { r: '' };
    var fin = function () { action(db(function (c) { return c.from('be_det_demandes').update({ statut: statut, reponse: txt(o.r, 1500) || null }).eq('id', d.id).select('id'); }), { acceptee: 'Demande acceptée', refusee: 'Demande déclinée', signalee: 'Demande signalée à BE+' }[statut], function () { fermerModal(); pousser(); st.demandes = null; charger(); }); };
    if (statut === 'signalee') { fin(); return; }
    modal(statut === 'acceptee' ? 'Accepter' : 'Décliner', lab('Un mot (facultatif)', zone(o, 'r', statut === 'acceptee' ? 'Avec plaisir. Disponible le…' : 'Merci, mais pas pour le moment.', 1500)), fin, statut === 'acceptee' ? 'Accepter' : 'Décliner');
  }
  function ouvrirDiscussion(d) {
    var aller = function (g) { fermer(); location.href = '/?discussion=' + encodeURIComponent(g); };
    if (d.groupe_id) { aller(d.groupe_id); return; }
    action(db(function (c) { return c.rpc('be_det_ouvrir_discussion', { d: d.id }); }), null, aller);
  }

  // ---------------------------------------------------------------- avis (convocations, résultats, demandes)
  function vueAvis() {
    if (!st.avis) {
      db(function (c) { return c.from('be_det_avis').select('*').order('cree_le', { ascending: false }).limit(200); }).then(function (r) {
        st.avis = r || []; var nl = st.avis.filter(function (a) { return !a.lu; }).map(function (a) { return a.id; });
        if (nl.length) db(function (c) { return c.from('be_det_avis').update({ lu: true }).in('id', nl).select('id'); }).then(function () { if (st && st.moi) st.moi.avis = 0; }, function () {});
        draw();
      }, function (e) { say(msg(e)); st.avis = []; draw(); });
      return el('p', { class: 'det-muted' }, 'Chargement…');
    }
    return boite('Avis', 'Convocations, résultats et demandes. Activez les notifications (Mon espace › cloche) pour les recevoir aussi sur votre téléphone.', st.avis.length ? el('ul', { class: 'det-list' }, st.avis.map(function (a) {
      return el('li', { class: 'det-li det-avis' + (a.lu ? '' : ' is-neuf') }, a.image ? el('span', { class: 'det-avis-img', style: 'background-image:url("' + esc(a.image) + '")' }) : null,
        el('span', { class: 'det-avis-c' }, el('b', null, a.titre), a.texte ? el('span', null, a.texte) : null, el('small', { class: 'det-muted' }, dateFr(a.cree_le, true))),
        a.event_id ? el('button', { type: 'button', class: 'det-lnk', onclick: function () { var ev = (st.events || []).filter(function (e) { return e.id === a.event_id; })[0]; if (ev) { st.vue = 'evenements'; ouvrirEv(ev); } } }, 'Voir') : null);
    })) : vide('Aucun avis.'));
  }

  // ---------------------------------------------------------------- supervision (administrateur)
  function vueSupervision() {
    if (!st.sup) {
      db(function (c) { return c.rpc('be_det_supervision'); }).then(function (r) { st.sup = r || {}; draw(); }, function (e) { say(msg(e)); st.sup = {}; draw(); });
      return el('p', { class: 'det-muted' }, 'Chargement…');
    }
    var k = st.sup.chiffres || {}, ev = k.evenements || {}, nEv = Object.keys(ev).reduce(function (s, x) { return s + ev[x]; }, 0);
    var tuile = function (l, v, s) { return el('div', { class: 'det-tuile' }, el('span', null, l), el('b', null, String(v)), s ? el('small', null, s) : null); };
    return [el('div', { class: 'det-tuiles' }, tuile('Détections', nEv, (ev.inscriptions || 0) + ' en inscriptions · ' + (ev.en_cours || 0) + ' en cours'), tuile('Candidatures', k.inscriptions || 0, (k.retenus || 0) + ' retenus'),
        tuile('Mineurs', k.mineurs || 0, (k.accords_attente || 0) + ' accords parentaux en attente'), tuile('Demandes', k.demandes || 0, (k.demandes_mineurs || 0) + ' à des mineurs'),
        tuile('Signalements', k.signalements || 0, 'à examiner'), tuile('Blocages', k.blocages || 0)),
      boite('Demandes à des mineurs et signalements', 'Supervision des échanges : vous voyez les demandes faites aux mineurs et toutes celles qui ont été signalées.', (st.sup.demandes || []).length ? el('div', { class: 'det-tw' }, el('table', { class: 'det-t' },
        el('thead', null, el('tr', null, ['Date', 'Recruteur', 'Joueur', 'Type', 'État', 'Message'].map(function (h) { return el('th', null, h); }))),
        el('tbody', null, st.sup.demandes.map(function (d) { return el('tr', { class: d.statut === 'signalee' ? 'is-alerte' : '' }, el('td', null, dateFr(d.cree_le)), el('td', null, (d.recruteur_nom || '') + ' ', el('small', { class: 'det-muted' }, d.recruteur_email)), el('td', null, d.joueur_email, d.mineur ? [' ', pill('Mineur', 'det-pill-warn')] : null), el('td', null, TYPES_D[d.type]), el('td', null, STATUTS_D[d.statut]), el('td', null, txt(d.message, 160))); })))) : vide('Rien à signaler.')),
      boite('Conservation des données', 'Efface les détections terminées ou archivées depuis plus de 24 mois (candidatures, notes, compositions comprises).', bouton('Effacer les détections de plus de 24 mois', function () {
        if (!window.confirm('Effacer définitivement les détections terminées depuis plus de 24 mois ?')) return;
        action(db(function (c) { return c.rpc('be_det_purger', { p_mois: 24 }); }), null, function (n) { say((n || 0) + ' détection(s) effacée(s)'); st.sup = null; chargerEvents(); });
      }, 'det-btn2')),
      el('p', { class: 'det-aide' }, 'L’état du module (Projet, Expérimentation, Disponible…) se règle dans Admin › Écosystème BE+ › Modules › BE+ Détection. Recruteurs et scouts : rôles à vérifier dans Écosystème BE+ › Rôles et accès.')];
  }

  // ---------------------------------------------------------------- styles (charte BE+ : bleu nuit, or, herbe, brique, papier ; angles droits ; League Spartan)
  function styles() {
    if (document.getElementById('det-css')) return;
    var s = document.createElement('style'); s.id = 'det-css';
    s.textContent = [
      '#det{--d-rade:var(--rade,#10283a);--cz-rade:var(--rade,#10283a);--cz-sun:var(--sun,#f2b33d);--cz-herbe:var(--herbe,#2f6b4f);--d-sun:var(--sun,#f2b33d);--d-herbe:var(--herbe,#2f6b4f);--d-brique:#b5532f;--d-papier:#f6f0e1;position:fixed;inset:0;z-index:9000;background:var(--bg,#e9efee);color:var(--text,#142b3b);display:flex;flex-direction:column;font:15px/1.5 Inter,system-ui,sans-serif}',
      '#det *{box-sizing:border-box}#det :focus-visible{outline:3px solid var(--d-sun);outline-offset:2px}',
      '.det-top{display:flex;align-items:center;gap:.8rem;background:var(--d-rade);color:#fff;padding:calc(.6rem + env(safe-area-inset-top,0px)) max(16px,env(safe-area-inset-right,0px)) .6rem max(16px,env(safe-area-inset-left,0px));border-bottom:3px solid var(--d-sun)}',
      '.det-brand{flex:1;min-width:0;display:flex;flex-direction:column}.det-brand b{font:800 20px/1.05 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.02em}.det-brand .eco-etat{color:#f6d68c;margin:.25rem 0 0;align-self:flex-start}',
      '.det-k{display:block;font:700 11.5px/1.2 "Barlow Condensed",sans-serif;text-transform:uppercase;letter-spacing:.12em;color:var(--d-sun)}.det-k-ink{color:var(--muted,#587080)}',
      '.det-x{min-height:40px;padding:.4rem .8rem;border:1.5px solid rgba(255,255,255,.6);background:transparent;color:#fff;font:800 12.5px/1 "League Spartan",sans-serif;text-transform:uppercase;cursor:pointer;border-radius:0}.det-x:hover{background:#fff;color:var(--d-rade)}',
      '.det-tabs{display:flex;overflow-x:auto;background:var(--surface,#fff);border-bottom:1px solid var(--line,#d3dedc);padding:0 max(8px,env(safe-area-inset-left,0px));scrollbar-width:none}.det-tabs::-webkit-scrollbar{display:none}',
      '.det-tab{flex:none;min-height:46px;padding:.6rem .9rem;border:0;border-bottom:3px solid transparent;background:none;color:var(--muted,#587080);font:800 13px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.03em;cursor:pointer}.det-tab.is-on{color:var(--ink,#10283a);border-bottom-color:var(--d-sun)}',
      '.det-main{flex:1;overflow:auto;-webkit-overflow-scrolling:touch}.det-wrap{max-width:1080px;margin:0 auto;padding:1rem max(14px,env(safe-area-inset-left,0px)) calc(2rem + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:1rem}',
      '.det-hero{background:radial-gradient(120% 90% at 50% 0%,#1d4561 0%,#10283a 55%,#0b1c29 100%);color:#fff;padding:1.3rem 1.2rem;border-bottom:3px solid var(--d-sun)}.det-hero p{max-width:62ch;color:#d5e1e8}.det-hero .det-h1{color:#fff}',
      '.det-h1{font:800 clamp(1.5rem,4.6vw,2.2rem)/1.04 "League Spartan",sans-serif;text-transform:uppercase;margin:.3rem 0 .5rem;letter-spacing:.01em}.det-h2{font:800 1.08rem/1.15 "League Spartan",sans-serif;text-transform:uppercase;margin:0 0 .2rem}.det-h3{font:800 .95rem "League Spartan",sans-serif;text-transform:uppercase;margin:1rem 0 .4rem}',
      '.det-box{background:var(--surface,#fff);border:1px solid var(--line,#d3dedc);padding:1rem 1.1rem 1.1rem;min-width:0}.det-box-h{display:flex;justify-content:space-between;align-items:flex-start;gap:.8rem;margin-bottom:.6rem}.det-box2{border-top:1px solid var(--line,#d3dedc);margin-top:.8rem;padding-top:.4rem}',
      '.det-evh{border-top:4px solid var(--d-sun)}.det-affiche{height:180px;background:#10283a center/cover;margin:-1rem -1.1rem .8rem}',
      '.det-muted{color:var(--muted,#587080);margin:0}.det-small{font-size:13.5px;margin:.3rem 0}.det-aide{display:block;font-size:12.5px;color:var(--muted,#587080);margin:.3rem 0 0}.det-pre{white-space:pre-wrap;margin:.3rem 0}.det-vide{color:var(--muted,#587080);font-size:14px;margin:.2rem 0}',
      '.det-info{margin:0;padding:.75rem .9rem;background:var(--note-bg,#f1f5f4);border-left:3px solid var(--d-herbe);font-size:14px}.det-info.is-warn{border-left-color:var(--d-sun);background:#fbf5e6;color:#5a4410}',
      '.det-msg{margin:.6rem 0;padding:.7rem .9rem;background:var(--d-papier);border-left:3px solid var(--d-sun);color:#10283a}',
      '.det-btn{display:inline-flex;align-items:center;justify-content:center;gap:.4rem;min-height:44px;padding:.55rem 1rem .45rem;border:0;background:var(--d-sun);color:#10283a;font:800 13px/1.1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.04em;cursor:pointer;border-radius:0;text-align:center;text-decoration:none}',
      '.det-btn:hover{background:var(--d-rade);color:#fff}.det-btn[disabled]{opacity:.5;cursor:not-allowed}.det-btn2{background:transparent;border:1.5px solid currentColor;color:inherit}.det-btn2:hover{background:var(--d-rade);color:#fff;border-color:var(--d-rade)}',
      '.det-btn-s{min-height:38px;padding:.4rem .7rem .32rem;font-size:12px}.det-btn-danger{background:#b3261e;color:#fff}.det-hero .det-btn{margin-top:.4rem}',
      '.det-lnk{border:0;background:none;color:inherit;font:700 13.5px Inter,sans-serif;text-decoration:underline;cursor:pointer;min-height:36px;padding:0 .2rem}',
      '.det-row{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;margin-top:.6rem}.det-row-s{gap:.35rem;margin-top:.35rem}',
      '.det-pill{display:inline-block;padding:.12rem .45rem;font:700 11px/1.35 "Barlow Condensed",sans-serif;text-transform:uppercase;letter-spacing:.06em;border:1px solid var(--line-2,#b4c6c4);color:var(--muted,#587080);white-space:nowrap;text-decoration:none}',
      '.det-pill-or,.det-pill-inscriptions,.det-pill-i-convoque{border-color:var(--d-sun);color:#7a5b10;background:#fbf2dc}.det-pill-ok,.det-pill-i-retenu,.det-pill-en_cours,.det-pill-d-acceptee{background:var(--d-herbe);border-color:var(--d-herbe);color:#fff}',
      '.det-pill-warn,.det-pill-d-signalee{background:#fbeae4;border-color:var(--d-brique);color:#8c3a1c}.det-pill-brouillon{border-style:dashed}.det-pill-lien{color:var(--d-rade);border-color:var(--d-rade)}.det-pill-i-non_retenu,.det-pill-d-refusee{color:#6b7c86}',
      '.det-cartes{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:1px;background:var(--line,#d3dedc);border:1px solid var(--line,#d3dedc)}',
      '.det-carte{display:flex;flex-direction:column;text-align:left;background:var(--surface,#fff);border:0;padding:0;cursor:pointer;color:inherit;font:inherit;min-width:0}.det-carte:hover .det-carte-t{text-decoration:underline}',
      '.det-carte-img{display:flex;align-items:flex-end;height:110px;background:#10283a center/cover;color:var(--d-sun);font:800 22px "League Spartan",sans-serif;text-transform:uppercase;padding:.6rem .8rem}.det-carte-img0{background:linear-gradient(135deg,#10283a,#1d4561)}',
      '.det-carte-c{display:flex;flex-direction:column;gap:.2rem;padding:.75rem .85rem .9rem}.det-carte-t{font:800 16px/1.15 "League Spartan",sans-serif;text-transform:uppercase}',
      '.det-fil{margin:-.3rem 0 -.4rem}.det-stabs{display:flex;overflow-x:auto;gap:0;border-bottom:2px solid var(--line,#d3dedc);scrollbar-width:none}.det-stabs::-webkit-scrollbar{display:none}',
      '.det-stab{flex:none;min-height:44px;padding:.55rem .85rem;border:0;border-bottom:3px solid transparent;margin-bottom:-2px;background:none;color:var(--muted,#587080);font:800 12.5px/1 "League Spartan",sans-serif;text-transform:uppercase;cursor:pointer}.det-stab.is-on{color:var(--ink,#10283a);border-bottom-color:var(--d-sun)}',
      '.det-dl{display:grid;grid-template-columns:minmax(120px,auto) 1fr;gap:.35rem .9rem;margin:.6rem 0;font-size:14px}.det-dl dt{font-weight:700;color:var(--muted,#587080)}.det-dl dd{margin:0;overflow-wrap:anywhere}',
      '.det-form{display:flex;flex-direction:column;gap:.7rem}.det-lab{display:flex;flex-direction:column;gap:.25rem;min-width:0}.det-lbl{font:700 12px/1.2 Inter,sans-serif;text-transform:uppercase;letter-spacing:.04em;color:var(--muted,#587080)}',
      '.det-in{width:100%;min-height:44px;border:1.5px solid var(--line-2,#b4c6c4);background:var(--surface,#fff);color:inherit;padding:.5rem .65rem;font:16px Inter,sans-serif;border-radius:0}.det-in:focus{border-color:var(--d-rade)}.det-ta{min-height:84px;resize:vertical;line-height:1.45}input[type=color].det-in{padding:.2rem;height:44px}',
      '.det-g2,.det-g3{display:grid;gap:.7rem}.det-g2{grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}.det-g3{grid-template-columns:repeat(auto-fit,minmax(160px,1fr))}',
      '.det-case{display:flex;gap:.55rem;align-items:flex-start;min-height:44px;padding:.35rem 0;font-size:14.5px;cursor:pointer}.det-case input{width:20px;height:20px;flex:none;margin-top:.15rem;accent-color:var(--d-rade)}',
      '.det-consent{border:1.5px solid var(--line-2,#b4c6c4);padding:.4rem .8rem;background:var(--surface-2,#f7faf9)}.det-mineur{display:flex;flex-direction:column;gap:.7rem}.det-mineur[hidden]{display:none}',
      '.det-list{list-style:none;margin:0;padding:0}.det-li{display:flex;justify-content:space-between;align-items:center;gap:.6rem;padding:.6rem 0;border-bottom:1px solid var(--line,#d3dedc);flex-wrap:wrap}.det-li:last-child{border-bottom:0}.det-li>span:first-child{min-width:0;flex:1;overflow-wrap:anywhere}',
      '.det-li-col{flex-direction:column;align-items:stretch;gap:.25rem}.det-li-h{display:flex;flex-wrap:wrap;gap:.3rem;align-items:center}.det-pastille{display:inline-block;width:12px;height:12px;margin-right:.45rem;vertical-align:-1px}',
      '.det-suivi{margin:.2rem 0 0;padding-left:1rem;font-size:13.5px}.det-ol{line-height:1.8;padding-left:1.2rem}',
      '.det-filtres{display:grid;grid-template-columns:2fr 1fr 1fr;gap:.5rem;align-items:center}@media (max-width:640px){.det-filtres{grid-template-columns:1fr}}',
      '.det-barre{position:sticky;top:0;z-index:2;display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;justify-content:space-between;background:var(--d-rade);color:#fff;padding:.5rem .8rem}.det-barre>span{flex:1;font-size:14px}.det-barre .det-btn2{color:#fff}',
      '.det-dossiers{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:.8rem}@media (max-width:420px){.det-dossiers{grid-template-columns:1fr}}',
      '.det-dossier{background:var(--surface,#fff);border:1px solid var(--line,#d3dedc);border-top:3px solid var(--d-rade);padding:.8rem .9rem;display:flex;flex-direction:column;gap:.45rem;min-width:0}.det-dossier.is-bloque{border-top-color:var(--d-brique);background:repeating-linear-gradient(135deg,var(--surface,#fff) 0 14px,#fbf3ef 14px 15px)}',
      '.det-dossier-h{display:flex;gap:.6rem;align-items:flex-start}.det-dossier-t{flex:1;min-width:0;display:flex;flex-direction:column}.det-dossier-t b{font:800 16px/1.15 "League Spartan",sans-serif;text-transform:uppercase}.det-chk{width:22px;height:22px;margin-top:.1rem;accent-color:var(--d-sun)}',
      '.det-dossier-f{margin-top:.2rem}.det-tuteur{background:var(--d-papier);padding:.35rem .5rem;color:#10283a}',
      '.det-carac{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:1px;background:var(--line,#d3dedc);border:1px solid var(--line,#d3dedc)}.det-c{background:var(--surface,#fff);padding:.45rem .55rem;display:flex;flex-direction:column;gap:.1rem;align-items:flex-start}.det-c small{font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:var(--muted,#587080)}.det-c b{font:800 15px/1.1 "League Spartan",sans-serif}',
      '.det-src{display:inline-block;padding:.02rem .3rem;font:700 9.5px/1.4 "Barlow Condensed",sans-serif;text-transform:uppercase;letter-spacing:.06em;border:1px solid}.det-src-declare{color:var(--muted,#587080);border-color:var(--line-2,#b4c6c4)}.det-src-verifie{color:#fff;background:var(--d-herbe);border-color:var(--d-herbe)}',
      '.det-horaires{display:flex;flex-direction:column;gap:.4rem;margin-bottom:.4rem}.det-hl{display:grid;grid-template-columns:70px 70px minmax(90px,1fr) 2fr minmax(80px,1fr) 32px;gap:.35rem;align-items:center}@media (max-width:700px){.det-hl{grid-template-columns:1fr 1fr;border-bottom:1px solid var(--line,#d3dedc);padding-bottom:.4rem}}',
      '.det-seg{display:inline-flex;margin-bottom:.6rem;border:1.5px solid var(--d-rade)}.det-seg button{min-height:40px;padding:.3rem .9rem;border:0;background:transparent;font:800 12.5px "League Spartan",sans-serif;text-transform:uppercase;cursor:pointer;color:inherit}.det-seg button[aria-pressed=true]{background:var(--d-rade);color:#fff}',
      '.det-video{position:relative;width:100%;aspect-ratio:16/9;background:#000}.det-video iframe,.det-video video{position:absolute;inset:0;width:100%;height:100%;border:0}',
      '.det-nums{display:grid;grid-template-columns:repeat(auto-fill,minmax(74px,1fr));gap:.4rem}.det-num{--g:#10283a;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:64px;border:2px solid var(--g);border-left-width:6px;background:var(--surface,#fff);color:inherit;cursor:pointer;padding:.3rem;font:inherit}',
      '.det-num b{font:800 22px/1 "League Spartan",sans-serif}.det-num span{font-size:11.5px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.det-num.is-on{background:var(--d-rade);color:#fff;border-color:var(--d-sun)}',
      '.det-obs{display:flex;flex-direction:column;gap:.8rem}.det-stats{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:.35rem}.det-stat{display:flex;flex-direction:column;align-items:flex-start;min-height:56px;padding:.4rem .55rem;border:1.5px solid var(--line-2,#b4c6c4);background:var(--surface,#fff);color:inherit;cursor:pointer;text-align:left;font:inherit}',
      '.det-stat b{font:800 20px/1 "League Spartan",sans-serif}.det-stat span{font-size:12px}.det-stat:active{background:var(--d-sun)}',
      '.det-crits{display:flex;flex-direction:column;gap:.35rem}.det-crit{display:grid;grid-template-columns:minmax(120px,1fr) auto;gap:.6rem;align-items:center}.det-crit-n{display:inline-flex}.det-crit-n button{width:44px;height:44px;border:1.5px solid var(--line-2,#b4c6c4);margin-left:-1.5px;background:var(--surface,#fff);color:inherit;font:800 16px "League Spartan",sans-serif;cursor:pointer}',
      '.det-crit-n button[aria-pressed=true]{background:var(--d-rade);color:#fff;border-color:var(--d-rade);position:relative}',
      '.det-tw{overflow-x:auto}.det-t{width:100%;border-collapse:collapse;font-size:14px}.det-t th,.det-t td{text-align:left;padding:.5rem;border-bottom:1px solid var(--line,#d3dedc);vertical-align:top}.det-t th{font:700 11.5px Inter,sans-serif;text-transform:uppercase;letter-spacing:.04em;color:var(--muted,#587080)}.det-t tr.is-alerte td{background:#fbeae4}',
      '.det-barre-v{position:relative;display:block;min-width:70px;height:20px;background:var(--surface-2,#eef3f2)}.det-barre-v i{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,var(--d-rade),#2c6a8f)}.det-barre-v em{position:relative;font:800 12px/20px "League Spartan",sans-serif;font-style:normal;color:#fff;padding-left:.35rem;mix-blend-mode:difference}',
      '.det-tuiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:1px;background:var(--line,#d3dedc);border:1px solid var(--line,#d3dedc)}.det-tuile{background:var(--surface,#fff);padding:.75rem .85rem;display:flex;flex-direction:column;gap:.15rem}.det-tuile span{font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:var(--muted,#587080)}.det-tuile b{font:800 1.6rem/1.1 "League Spartan",sans-serif}.det-tuile small{color:var(--muted,#587080)}',
      '.det-avis{justify-content:flex-start}.det-avis.is-neuf{border-left:3px solid var(--d-sun);padding-left:.6rem}.det-avis-img{width:64px;height:64px;flex:none;background:#10283a center/cover}.det-avis-c{flex:1;display:flex;flex-direction:column;gap:.1rem;min-width:0}',
      '.det-convoc{border:2px solid var(--d-sun);padding:.6rem .8rem;margin-top:.8rem;background:var(--surface,#fff)}.det-convoc .det-h3:first-child{margin-top:0}.det-parent{margin:.6rem 0;padding:.6rem .8rem;border:1.5px solid var(--d-herbe)}',
      '.det-fs{border:1.5px solid var(--line-2,#b4c6c4);padding:.4rem .8rem;margin:0}.det-fs legend{font:700 12px Inter;text-transform:uppercase;padding:0 .3rem}',
      '.det-modal{position:fixed;inset:0;z-index:2;background:rgba(6,18,28,.72);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:max(12px,env(safe-area-inset-top)) 10px 24px}',
      '.det-modal-in{background:var(--surface,#fff);color:var(--text,#142b3b);width:100%;max-width:680px;border-top:5px solid var(--d-sun);padding:1rem 1.1rem 1.2rem;margin-top:3vh}.det-modal-large .det-modal-in{max-width:1000px}.det-modal-h{display:flex;justify-content:space-between;align-items:center;margin-bottom:.6rem}.det-modal-b{position:sticky;bottom:-1.2rem;background:var(--surface,#fff);padding:.6rem 0 .2rem;margin-top:1rem}',
      '.det-tableau{min-height:200px}.det-toast{position:fixed;left:50%;bottom:calc(18px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:3;background:var(--d-rade);color:#fff;padding:.7rem 1rem;max-width:min(92vw,560px);border-left:4px solid var(--d-sun);font-size:14px;box-shadow:0 8px 24px rgba(0,0,0,.25)}',
      '[data-cb-theme="dark"] #det .det-info.is-warn{background:#3a3016;color:#f6e2b0}[data-cb-theme="dark"] #det .det-msg,[data-cb-theme="dark"] #det .det-tuteur{background:#2a3440;color:#f1f5f4}[data-cb-theme="dark"] #det .det-dossier.is-bloque{background:repeating-linear-gradient(135deg,var(--surface) 0 14px,#3a2a24 14px 15px)}',
      '@media (prefers-reduced-motion:reduce){#det *{transition:none!important;animation:none!important}}'
    ].join('');
    document.head.appendChild(s);
  }
  if (typeof document !== 'undefined') styles();

  return { ouvrir: ouvrir, fermer: fermer, _etat: function () { return st; } };
})();
if (typeof window !== 'undefined') window.CasaDetection = CasaDetection;
