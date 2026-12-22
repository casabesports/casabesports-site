/*!
 * BE+ Network — le réseau d'échanges productifs de BE+ (décembre 2026)
 * Un réseau orienté opportunités et résultats, pas un réseau social :
 *   Pour vous (alertes, contacts et opportunités qui correspondent) · Opportunités (publier, répondre, suivre)
 *   Annuaire intelligent (recherche multicritère + score de correspondance) · Mises en relation (accord des deux côtés,
 *   résultat obtenu, valeur déclarée) · Espaces privés (messagerie professionnelle) · Ma fiche (visibilité, recommandations).
 * Administration : Espace admin › Écosystème BE+ › BE+ Network (modération, vérification, accords parentaux,
 *   mises en relation → registre des intermédiations, signalements, réglages, ménage).
 * Base : supabase/network.sql (à lancer après supabase/ecosysteme.sql). Guide : docs/NETWORK.md
 * Le module suit l'état réglé dans Écosystème BE+ › Modules (« network ») : en « Projet », seul l'admin le voit.
 * Ce fichier ne contient aucune clé : tout passe par la session Supabase de la personne et les règles RLS.
 */
var CasaNetwork = (typeof window !== 'undefined' && window.CasaNetwork) || (function () {
  'use strict';

  // ---------------------------------------------------------------- référentiels
  var TYPES_OPP = [
    ['club_cherche_joueur', 'Un club cherche un joueur', 'Gardien de but, seniors R1, entraînements mardi et jeudi'],
    ['joueur_cherche_club', 'Je cherche un club', 'Ailier droit, 22 ans, mobile dans la Manche'],
    ['profil_recherche', 'Profil recherché (scout, recruteur)', 'Meneur U17, 1,85 m minimum'],
    ['mission', 'Mission ponctuelle', 'Photographe pour le derby du 10 janvier'],
    ['emploi', 'Emploi, stage, service civique', 'Éducateur sportif BPJEPS, 24 h par semaine'],
    ['appel_projets', 'Appel à projets', 'Projets d’inclusion par le sport à soutenir'],
    ['sponsoring', 'Sponsoring', 'Entreprise cherche un club à accompagner'],
    ['partenaire', 'Recherche de partenaire', 'Sportif cherche un partenaire pour sa saison'],
    ['intervenant', 'Intervenant, conférencier', 'Préparateur mental pour une soirée de club'],
    ['associe', 'Associé, cofondateur', 'Projet de salle de sport à Cherbourg'],
    ['collaboration', 'Collaboration', 'Vidéaste et rédacteur pour une série de portraits'],
    ['sujet', 'Sujet ou reportage', 'Rédacteur cherche une histoire de club à raconter'],
    ['autre', 'Autre opportunité', '']
  ];
  var TYPE_OPP = {}; TYPES_OPP.forEach(function (t) { TYPE_OPP[t[0]] = t[1]; });
  var TYPES_PROFIL = [['personne', 'Personne'], ['club', 'Club'], ['association', 'Association'], ['entreprise', 'Entreprise'], ['institution', 'Institution'], ['organisateur', 'Organisateur d’événements'], ['agence', 'Agence']];
  var TYPE_PROFIL = {}; TYPES_PROFIL.forEach(function (t) { TYPE_PROFIL[t[0]] = t[1]; });
  var ACTIVITES = ['sportif', 'jeune sportif', 'entraîneur', 'éducateur', 'photographe', 'vidéaste', 'rédacteur', 'créateur de contenus', 'arbitre', 'préparateur physique',
    'recruteur', 'scout', 'agent', 'dirigeant', 'bénévole', 'professionnel du sport', 'reconversion', 'entreprise', 'institution'];
  var MOTIFS = [['collaboration', 'Collaboration'], ['mission', 'Mission'], ['recrutement', 'Recrutement'], ['sponsoring', 'Sponsoring'], ['partenariat', 'Partenariat'], ['projet', 'Projet à soutenir'], ['associe', 'Association, cofondation'], ['intervention', 'Intervention'], ['autre', 'Autre']];
  var MOTIF = {}; MOTIFS.forEach(function (m) { MOTIF[m[0]] = m[1]; });
  var RESULTATS = [['en_cours', 'En cours'], ['collaboration', 'Collaboration engagée'], ['mission', 'Mission réalisée'], ['contrat', 'Contrat signé'], ['financement', 'Financement obtenu'], ['recrutement', 'Recrutement'], ['sans_suite', 'Sans suite']];
  var RESULTAT = {}; RESULTATS.forEach(function (r) { RESULTAT[r[0]] = r[1]; });
  var MOBILITES = [['locale', 'Dans ma ville'], ['departement', 'Dans le département'], ['region', 'Dans la région'], ['national', 'Partout en France'], ['international', 'À l’international']];
  var MOBILITE = {}; MOBILITES.forEach(function (m) { MOBILITE[m[0]] = m[1]; });
  var ST_OPP = { brouillon: 'Brouillon', a_valider: 'En validation', publiee: 'Publiée', pourvue: 'Pourvue', close: 'Close', refusee: 'Non publiée' };
  var ST_REP = { envoyee: 'Envoyée', vue: 'Vue', retenue: 'Retenue', entretien: 'Échange proposé', declinee: 'Non retenue', retiree: 'Retirée' };
  var ST_REL = { envoyee: 'En attente', acceptee: 'Acceptée', declinee: 'Déclinée', close: 'Close' };
  var BADGES = { recruteur: 'Recruteur vérifié', scout: 'Scout vérifié', agent: 'Agent habilité', partenaire: 'Partenaire BE+', sponsor: 'Sponsor', institution: 'Institution',
    prestataire: 'Prestataire référencé', entreprise: 'Entreprise', gestionnaire_projet: 'Gestionnaire de projet', correspondant_international: 'Correspondant international' };
  var DISCIPLINES = ['football', 'handball', 'basket', 'volley', 'rugby', 'athlétisme', 'tennis', 'tennis de table', 'natation', 'cyclisme', 'judo', 'boxe', 'voile', 'surf', 'course à pied', 'hockey', 'handisport'];
  var MOTS = ['photographe', 'vidéaste', 'montage vidéo', 'rédaction', 'community management', 'drone', 'sponsoring', 'mécénat', 'visibilité', 'arbitrage', 'préparation physique',
    'préparation mentale', 'nutrition', 'kinésithérapie', 'coaching', 'gardien de but', 'détection', 'recrutement', 'événementiel', 'billetterie', 'graphisme', 'missions', 'club', 'joueur', 'emploi', 'bénévolat', 'financement'];

  // ---------------------------------------------------------------- fonctions pures (testées sans navigateur)
  function norm(t) { return String(t == null ? '' : t).toLowerCase().replace(/\s+/g, ' ').trim(); }
  // « Photo, vidéo ; drone » → ['drone', 'photo', 'vidéo'] (même règle que be_net_tags côté base)
  function tags(v) {
    var a = Array.isArray(v) ? v : String(v == null ? '' : v).split(/[,;\n]+/);
    var vu = {}, out = [];
    a.forEach(function (x) { x = norm(x); if (x && x.length <= 40 && !vu[x]) { vu[x] = 1; out.push(x); } });
    return out.sort().slice(0, 20);
  }
  function commun(a, b) { b = b || []; return (a || []).filter(function (x) { return b.indexOf(x) >= 0; }).length; }
  // Score de correspondance entre deux fiches (même barème que be_net_annuaire)
  function score(moi, autre) {
    if (!moi || !autre) return 0;
    return 3 * commun(moi.recherche, autre.propose) + 3 * commun(moi.propose, autre.recherche) + 2 * commun(moi.disciplines, autre.disciplines)
      + (moi.territoire && norm(moi.territoire) === norm(autre.territoire) ? 1 : 0) + (moi.a_distance && autre.a_distance ? 1 : 0) + (autre.verifie ? 1 : 0);
  }
  // Une opportunité me correspond-elle ? (compétences demandées que je propose, public visé, discipline, territoire)
  function scoreOpp(moi, o) {
    if (!moi || !o) return 0;
    var s = 3 * commun(moi.propose, o.competences) + 2 * commun(moi.activites, o.public_cible) + 2 * commun(moi.recherche, [norm(TYPE_OPP[o.type] || '')].concat(o.competences || []));
    if ((o.disciplines || []).length) { var d = commun(moi.disciplines, o.disciplines); if (!d && s) s = Math.max(0, s - 2); s += 2 * d; }
    if (moi.territoire && o.territoire && norm(o.territoire).indexOf(norm(moi.territoire)) >= 0) s += 1;
    if (o.a_distance) s += 1;
    return s;
  }
  // Pourquoi cette suggestion ? (affiché sous la carte : transparence du « matching »)
  function raisons(moi, autre) {
    var r = [], a = (moi && moi.recherche || []).filter(function (x) { return (autre.propose || []).indexOf(x) >= 0; }), b = (moi && moi.propose || []).filter(function (x) { return (autre.recherche || []).indexOf(x) >= 0; });
    if (a.length) r.push('propose ce que vous cherchez : ' + a.slice(0, 3).join(', '));
    if (b.length) r.push('cherche ce que vous proposez : ' + b.slice(0, 3).join(', '));
    var d = (moi && moi.disciplines || []).filter(function (x) { return (autre.disciplines || []).indexOf(x) >= 0; });
    if (d.length) r.push(d.slice(0, 2).join(', '));
    if (moi && moi.territoire && norm(moi.territoire) === norm(autre.territoire)) r.push('même territoire');
    return r;
  }
  function lienSur(u) { u = String(u || '').trim(); return /^https:\/\/[^\s<>"']+$/i.test(u) ? u : ''; }

  if (typeof document === 'undefined') {
    return { tags: tags, score: score, scoreOpp: scoreOpp, raisons: raisons, lienSur: lienSur, TYPES_OPP: TYPES_OPP, MOTIFS: MOTIFS, RESULTATS: RESULTATS };
  }

  // ---------------------------------------------------------------- outils DOM et données
  function el(tag, attrs) {
    var e = document.createElement(tag); attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) { var v = attrs[k]; if (v == null || v === false) return;
      if (k.slice(0, 2) === 'on' && typeof v === 'function') e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else if (k === 'value') e.value = v; else e.setAttribute(k, v === true ? '' : v); });
    for (var i = 2; i < arguments.length; i++) add(e, arguments[i]);
    return e;
  }
  // add(parent, enfant1, enfant2, …) : accepte plusieurs enfants (et des tableaux) ; null et false sont ignorés
  function add(e, c) {
    if (arguments.length > 2) { for (var i = 1; i < arguments.length; i++) add(e, arguments[i]); return; }
    if (c == null || c === false) return; if (Array.isArray(c)) { c.forEach(function (x) { add(e, x); }); return; } e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
  }
  function A() { return window.CasaAuth && window.CasaAuth.on ? window.CasaAuth : null; }
  function moi() { var a = A(); return a && a.user ? a.user.id : null; }
  function db(fn) { var a = A(); return a ? a.db(fn) : Promise.reject(new Error('Comptes non configurés')); }
  function rpc(nom, args) { return db(function (c) { return c.rpc(nom, args || {}); }); }
  function estSql(e) { return /be_net_[a-z_]+|does not exist|PGRST20[25]|42P01|42883|schema cache/i.test(String((e && (e.message || e.code)) || e || '')); }
  function msg(e) { return String((e && e.message) || e || 'Erreur'); }
  function txt(v, max) { return String(v == null ? '' : v).trim().slice(0, max || 200); }
  function dateFr(s) { if (!s) return ''; var d = new Date(String(s).length === 10 ? s + 'T12:00:00' : s); return isNaN(d) ? '' : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }); }
  function heure(s) { var d = new Date(s); return isNaN(d) ? '' : d.toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }
  function eur(n) { return (Number(n) || 0).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }); }
  function eco() { return window.CasaEco || null; }

  // ---------------------------------------------------------------- état de la fenêtre
  var st = null;
  var ONGLETS = [['pour', 'Pour vous'], ['opps', 'Opportunités'], ['annuaire', 'Annuaire'], ['relations', 'Mises en relation'], ['espaces', 'Espaces privés'], ['fiche', 'Ma fiche']];

  function ouvrir(opts) {
    opts = opts || {};
    if (st) { if (opts.vue) aller(opts.vue); return; }
    var root = el('div', { id: 'net', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'BE+ Network' });
    st = { root: root, opts: opts, vue: opts.vue || 'pour', back: document.activeElement, ovf: document.body.style.overflow,
      profil: null, alertes: [], suggestions: [], opps: [], mesOpps: [], mesRep: [], relations: [], espaces: [], espace: null, messages: [], noms: {},
      annuaire: null, filtres: { q: '', type: '', discipline: '', territoire: '', tag: '', verifie: false }, fOpp: { q: '', type: '', discipline: '', distance: false },
      vues: 0, recos: [], charge: false, sql: false, err: '', timer: null };
    st.onKey = function (e) { if (e.key === 'Escape') { if (root.querySelector('.net-modal')) fermerModal(); else fermer(); } };
    document.addEventListener('keydown', st.onKey); document.body.style.overflow = 'hidden';
    document.body.appendChild(root); draw();
    var E2 = eco();
    (E2 ? E2.charger() : Promise.resolve()).then(function () { if (st && st.root === root) { draw(); chargerTout(); } });
  }
  function fermer() {
    if (!st) return; clearInterval(st.timer); document.removeEventListener('keydown', st.onKey); document.body.style.overflow = st.ovf || ''; st.root.remove();
    var b = st.back; st = null; if (b && b.focus) try { b.focus(); } catch (e) {}
    if (/^#\/network/.test(location.hash)) try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  }
  function say(t) {
    if (!st) return; var b = st.root.querySelector('.net-toast'); if (!b) return;
    b.textContent = t; b.classList.add('is-on'); clearTimeout(st.tToast); st.tToast = setTimeout(function () { if (b) b.classList.remove('is-on'); }, 3600);
  }
  function aller(v) {
    if (!st) return; clearInterval(st.timer); st.timer = null;
    if (/^espace:/.test(v)) { st.vue = 'espaces'; ouvrirEspace(v.slice(7)); return; }
    if (/^opp:/.test(v)) { st.vue = 'opps'; st.focusOpp = v.slice(4); }
    else st.vue = ({ 'mes-opps': 'opps', 'mes-reponses': 'opps' })[v] || v;
    st.espace = null; draw(); var m = st.root.querySelector('.net-main'); if (m) m.scrollTop = 0;
    if (st.vue === 'annuaire' && !st.annuaire) chercher();
  }
  function redraw() { if (!st) return; var m = st.root.querySelector('.net-main'), y = m ? m.scrollTop : 0; draw(); m = st.root.querySelector('.net-main'); if (m) m.scrollTop = y; }

  // Accès : connecté + module ouvert (même règle que be_module_ouvert côté base)
  function acces() {
    if (!moi()) return 'connexion';
    var E2 = eco(); if (!E2 || !E2._etat.modules) return 'chargement';
    if (E2._etat.sql) return 'sql-eco';
    if (E2.ouvert('network')) return 'ok';
    return E2.visible('network') ? 'attente' : 'ferme';
  }

  function chargerTout() {
    if (!st || acces() !== 'ok') return;
    st.charge = true;
    return Promise.all([
      db(function (c) { return c.from('be_net_profils').select('*').eq('user_id', moi()).maybeSingle(); }),
      db(function (c) { return c.from('be_net_alertes').select('*').order('cree_le', { ascending: false }).limit(60); }),
      db(function (c) { return c.from('be_net_opportunites').select('*').eq('statut', 'publiee').order('publie_le', { ascending: false }).limit(200); }),
      db(function (c) { return c.from('be_net_opportunites').select('*').eq('auteur_id', moi()).order('cree_le', { ascending: false }).limit(100); }),
      rpc('be_net_mes_reponses'), rpc('be_net_mes_relations'), rpc('be_net_mes_espaces'),
      db(function (c) { return c.from('be_net_vues').select('jour, vues').eq('user_id', moi()).gte('jour', new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10)); }),
      rpc('be_net_recos_de', { p_user: moi() })
    ]).then(function (r) {
      if (!st) return;
      st.profil = r[0] || null; st.alertes = r[1] || []; st.opps = r[2] || []; st.mesOpps = r[3] || []; st.mesRep = r[4] || []; st.relations = r[5] || []; st.espaces = r[6] || [];
      st.vues = (r[7] || []).reduce(function (s, v) { return s + (v.vues || 0); }, 0); st.recos = r[8] || []; st.sql = false; st.err = '';
      return st.profil ? rpc('be_net_annuaire', { p_limite: 12 }).then(function (s) { if (st) st.suggestions = (s || []).filter(function (x) { return x.score > 0 && !x.relation; }).slice(0, 6); }, function () {}) : null;
    }).then(function () { if (st) { st.charge = false; if (st.opts.vue && /^(espace|opp):/.test(st.opts.vue)) { var v = st.opts.vue; st.opts.vue = null; aller(v); } else redraw(); } },
      function (e) { if (!st) return; st.charge = false; st.sql = estSql(e); st.err = st.sql ? '' : msg(e); redraw(); });
  }

  // ---------------------------------------------------------------- dessin général
  function draw() {
    if (!st) return; var r = st.root; r.innerHTML = '';
    var nonLues = st.alertes.filter(function (a) { return !a.lu; }).length, msgs = st.espaces.reduce(function (s, e) { return s + (e.non_lus || 0); }, 0);
    var attente = st.relations.filter(function (x) { return x.sens === 'recue' && x.statut === 'envoyee'; }).length;
    var E2 = eco();
    add(r, el('header', { class: 'net-top' },
      el('div', { class: 'net-brand' }, el('span', { class: 'net-k' }, 'BE+ · Relations et opportunités'), el('b', null, 'BE+ Network')),
      E2 && E2.etiquette ? E2.etiquette('network') : null,
      el('button', { type: 'button', class: 'net-x', onclick: fermer }, 'Fermer')));
    var ok = acces() === 'ok' && !st.sql;
    if (ok) add(r, el('nav', { class: 'net-tabs', 'aria-label': 'Rubriques de BE+ Network' }, ONGLETS.map(function (o) {
      var n = o[0] === 'pour' ? nonLues : o[0] === 'espaces' ? msgs : o[0] === 'relations' ? attente : 0;
      return el('button', { type: 'button', class: 'net-tab' + (st.vue === o[0] ? ' is-on' : ''), 'aria-current': st.vue === o[0] ? 'page' : null, onclick: function () { aller(o[0]); } },
        o[1], n ? el('span', { class: 'net-pastille', 'aria-label': n + ' nouveau' + (n > 1 ? 'x' : '') }, String(n)) : null);
    })));
    var main = el('main', { class: 'net-main' }), wrap = el('div', { class: 'net-wrap' }); add(main, wrap); add(r, main);
    add(r, el('div', { class: 'net-toast', role: 'status', 'aria-live': 'polite' }));
    var a = acces();
    if (a !== 'ok') { add(wrap, porte(a)); return; }
    if (st.sql) { add(wrap, etapeSql()); return; }
    if (st.err) add(wrap, el('p', { class: 'net-note' }, st.err));
    if (st.charge && !st.profil && !st.alertes.length) { add(wrap, el('p', { class: 'net-muted' }, 'Chargement…')); return; }
    var vue = ({ pour: vuePour, opps: vueOpps, annuaire: vueAnnuaire, relations: vueRelations, espaces: vueEspaces, fiche: vueFiche })[st.vue] || vuePour;
    add(wrap, vue());
  }
  function porte(a) {
    if (a === 'connexion') return boite('Connectez-vous', 'BE+ Network relie des personnes réelles : un compte BE+ est nécessaire.', null,
      el('button', { type: 'button', class: 'net-btn', onclick: function () { var o = st.opts; fermer(); if (o.connexion) o.connexion(); else if (window.CasaSite && window.CasaSite.setState) window.CasaSite.setState({ loginOpen: true, linkSent: false }); } }, 'Se connecter'));
    if (a === 'chargement') return el('p', { class: 'net-muted' }, 'Chargement…');
    if (a === 'sql-eco') return etapeSql(true);
    var E2 = eco(), m = E2 && E2._etat.modules && E2._etat.modules.network;
    if (a === 'attente') return boite('BE+ Network arrive bientôt', 'Le réseau qui relie joueurs, clubs, recruteurs, photographes, rédacteurs, entreprises et institutions autour d’opportunités concrètes. Il n’est pas encore ouvert.',
      null, m && m.reglages && m.reglages.sondage ? el('button', { type: 'button', class: 'net-btn', onclick: function () { E2.ouvrirSondage(m.reglages.sondage, 'site'); } }, 'Donner mon avis (3 min)') : null);
    return boite('BE+ Network n’est pas encore ouvert', 'Ce service est en préparation. Il sera annoncé dès son ouverture.');
  }
  function etapeSql(socle) {
    return boite('Une étape à faire une seule fois', 'BE+ Network a besoin de sa base de données.', el('ol', { class: 'net-ol' },
      el('li', null, 'Ouvrez supabase.com, puis le projet Casa Besports, puis « SQL Editor » › « New query ».'),
      socle ? el('li', null, 'Collez tout le fichier supabase/ecosysteme.sql du dépôt GitHub, puis « Run ».') : null,
      el('li', null, 'Collez tout le fichier supabase/network.sql, puis « Run ». Le message « Success » s’affiche.'),
      el('li', null, 'Revenez ici et rouvrez BE+ Network.')), null);
  }

  // ---------------------------------------------------------------- composants
  function boite(titre, sous, corps, actions) {
    return el('section', { class: 'net-box' }, el('div', { class: 'net-box-h' }, el('div', null, el('h2', { class: 'net-h2' }, titre), sous ? el('p', { class: 'net-muted' }, sous) : null), actions || null), corps || null);
  }
  function puce(t, cls) { return el('span', { class: 'net-puce' + (cls ? ' ' + cls : '') }, t); }
  function puces(a, cls) { return (a || []).length ? el('div', { class: 'net-puces' }, a.map(function (x) { return puce(x, cls); })) : null; }
  function badgesDe(p) {
    var b = [];
    if (p.verifie) b.push(puce('✓ Vérifié BE+', 'net-verif'));
    (p.badges || []).forEach(function (x) { if (BADGES[x]) b.push(puce(BADGES[x], 'net-habil')); });
    return b.length ? el('div', { class: 'net-puces' }, b) : null;
  }
  function lab(t, inp, aide) { return el('label', { class: 'net-lab' }, el('span', { class: 'net-lbl' }, t), inp, aide ? el('span', { class: 'net-aide' }, aide) : null); }
  function inp(o, k, ph, max, type) { return el('input', { class: 'net-in', type: type || 'text', value: o[k] == null ? '' : o[k], maxlength: String(max || 120), placeholder: ph || '', oninput: function (e) { o[k] = e.target.value; } }); }
  function zone(o, k, ph, max, rows) { return el('textarea', { class: 'net-in net-ta', maxlength: String(max || 1500), placeholder: ph || '', rows: String(rows || 4), oninput: function (e) { o[k] = e.target.value; } }, o[k] || ''); }
  function sel(o, k, opts, vide) { var s = el('select', { class: 'net-in', onchange: function (e) { o[k] = e.target.value; } }, vide != null ? el('option', { value: '' }, vide) : null, opts.map(function (x) { return el('option', { value: x[0] }, x[1]); })); s.value = o[k] || ''; return s; }
  function caseA(o, k, t) { return el('label', { class: 'net-case' }, el('input', { type: 'checkbox', checked: !!o[k], onchange: function (e) { o[k] = e.target.checked; } }), ' ', t); }
  function listeMots(id, mots) { return el('datalist', { id: id }, mots.map(function (m) { return el('option', { value: m }); })); }
  function vide(t) { return el('p', { class: 'net-vide' }, t); }
  function btn(t, f, cls) { return el('button', { type: 'button', class: 'net-btn' + (cls ? ' ' + cls : ''), onclick: f }, t); }
  function occupe(b, p) { if (b) { b.disabled = true; } return p.then(function (r) { if (b) b.disabled = false; return r; }, function (e) { if (b) b.disabled = false; throw e; }); }

  function modal(titre, corps, valider, libelle) {
    fermerModal();
    var m = el('div', { class: 'net-modal', onclick: function (e) { if (e.target === m) fermerModal(); } },
      el('div', { class: 'net-modal-c', role: 'dialog', 'aria-modal': 'true', 'aria-label': titre },
        el('div', { class: 'net-modal-h' }, el('h2', { class: 'net-h2' }, titre), el('button', { type: 'button', class: 'net-lnk', onclick: fermerModal }, 'Fermer')),
        el('div', { class: 'net-modal-b' }, corps),
        valider ? el('div', { class: 'net-modal-f' }, el('button', { type: 'button', class: 'net-btn', onclick: function (e) { valider(e.currentTarget); } }, libelle || 'Enregistrer'), btn('Annuler', fermerModal, 'net-btn2')) : null));
    st.root.appendChild(m);
    var f = m.querySelector('input, textarea, select, button'); if (f) try { f.focus(); } catch (e) {}
  }
  function fermerModal() { var m = st && st.root.querySelector('.net-modal'); if (m) m.remove(); }
  function signaler(type, id, espace) {
    var o = { motif: '' };
    modal('Signaler', el('div', null, el('p', { class: 'net-muted' }, 'Sollicitation inappropriée, faux profil, propos déplacés, contact d’un mineur : l’équipe BE+ examine chaque signalement. La personne signalée n’est pas informée de votre nom.'),
      lab('Motif', zone(o, 'motif', 'Décrivez ce qui ne va pas', 500, 3))), function (b) {
      if (txt(o.motif).length < 3) { say('Précisez le motif'); return; }
      occupe(b, db(function (c) { return c.from('be_net_signalements').insert({ cible_type: type, cible_id: id, motif: txt(o.motif, 500) }); })).then(function () { fermerModal(); say('Signalement transmis à l’équipe BE+. Merci.'); }, function (e) { say(/duplicate|unique/i.test(msg(e)) ? 'Vous avez déjà signalé cet élément.' : msg(e)); });
    }, 'Envoyer le signalement');
  }

  // ---------------------------------------------------------------- Pour vous
  function vuePour() {
    var w = el('div', { class: 'net-col' }), p = st.profil;
    add(w, el('section', { class: 'net-hero' },
      el('span', { class: 'net-k' }, 'Votre réseau utile'),
      el('h1', { class: 'net-h1' }, p ? 'Bonjour ' + p.nom_affiche : 'Des échanges qui débouchent sur du concret'),
      el('p', null, p ? 'Voici ce qui correspond à votre fiche aujourd’hui. Chaque mise en relation est suivie jusqu’à son résultat.'
        : 'Dites ce que vous proposez et ce que vous recherchez : BE+ Network vous présente les clubs, joueurs, recruteurs, photographes, rédacteurs, entreprises et institutions qui y correspondent.'),
      el('div', { class: 'net-row' }, p ? btn('Publier une opportunité', function () { formOpp(null); }) : btn('Créer ma fiche réseau', function () { aller('fiche'); }),
        btn('Parcourir l’annuaire', function () { aller('annuaire'); }, 'net-btn2 net-btn-clair'))));
    var ouvertes = st.relations.filter(function (x) { return x.statut === 'acceptee'; }).length;
    var repCours = st.mesRep.filter(function (x) { return /envoyee|vue|retenue|entretien/.test(x.statut); }).length;
    add(w, el('div', { class: 'net-kpi' }, [['Vues de ma fiche (30 j)', p && p.visible ? st.vues : '—'], ['Mises en relation actives', ouvertes], ['Réponses en cours', repCours],
      ['Opportunités publiées', st.mesOpps.filter(function (o) { return o.statut === 'publiee'; }).length]].map(function (k) { return el('div', { class: 'net-kpi-c' }, el('span', null, k[0]), el('b', null, String(k[1]))); })));
    // Alertes
    var al = st.alertes.slice(0, 12);
    add(w, boite('Notifications', 'Demandes, réponses, messages et opportunités qui vous correspondent.', al.length ? el('ul', { class: 'net-list' }, al.map(function (a) {
      return el('li', { class: 'net-li' + (a.lu ? '' : ' is-new') }, el('button', { type: 'button', class: 'net-alerte', onclick: function () { lire(a); if (a.cible) aller(a.cible); } },
        el('span', { class: 'net-alerte-t' }, a.titre), el('span', { class: 'net-muted net-d' }, heure(a.cree_le))));
    })) : vide('Rien de nouveau pour le moment.'), st.alertes.some(function (a) { return !a.lu; }) ? btn('Tout marquer comme lu', toutLire, 'net-btn2 net-sm') : null));
    // Suggestions de contacts
    if (p) add(w, boite('Contacts qui peuvent vous aider', 'Calculé à partir de votre fiche : ce que vous cherchez et ce que les autres proposent, vos disciplines, votre territoire.',
      st.suggestions.length ? el('div', { class: 'net-grille' }, st.suggestions.map(function (x) { return carteProfil(x); })) : vide('Complétez « Ce que je propose » et « Ce que je recherche » dans Ma fiche pour recevoir des suggestions.')));
    // Opportunités adaptées
    var adapt = p ? st.opps.filter(function (o) { return o.auteur_id !== moi(); }).map(function (o) { return { o: o, s: scoreOpp(p, o) }; }).filter(function (x) { return x.s > 0; })
      .sort(function (a, b) { return b.s - a.s; }).slice(0, 4) : [];
    add(w, boite('Opportunités pour vous', p ? 'Les plus proches de votre fiche.' : 'Les dernières publiées.', (adapt.length ? adapt.map(function (x) { return x.o; }) : st.opps.slice(0, 4)).length
      ? el('div', { class: 'net-col' }, (adapt.length ? adapt.map(function (x) { return x.o; }) : st.opps.slice(0, 4)).map(carteOpp)) : vide('Aucune opportunité publiée pour l’instant.'),
      btn('Toutes les opportunités', function () { aller('opps'); }, 'net-btn2 net-sm')));
    return w;
  }
  function lire(a) { if (a.lu) return; a.lu = true; db(function (c) { return c.from('be_net_alertes').update({ lu: true }).eq('id', a.id); }).catch(function () {}); }
  function toutLire() { st.alertes.forEach(function (a) { a.lu = true; }); db(function (c) { return c.from('be_net_alertes').update({ lu: true }).eq('user_id', moi()).eq('lu', false); }).then(redraw, function (e) { say(msg(e)); }); redraw(); }

  // ---------------------------------------------------------------- Opportunités
  function carteOpp(o) {
    var mienne = o.auteur_id === moi(), deja = st.mesRep.filter(function (r) { return r.opportunite_id === o.id; })[0];
    var c = el('article', { class: 'net-carte' + (st.focusOpp === o.id ? ' is-focus' : ''), id: 'net-opp-' + o.id },
      el('div', { class: 'net-carte-h' }, puce(TYPE_OPP[o.type] || 'Opportunité', 'net-type'), o.sponsorise ? puce('Sponsorisé', 'net-spons') : null, o.a_distance ? puce('À distance possible') : null),
      el('h3', { class: 'net-h3' }, o.titre),
      el('p', { class: 'net-desc' }, o.description),
      puces((o.disciplines || []).concat(o.competences || [])),
      el('p', { class: 'net-muted net-d' }, [o.territoire, o.remuneration, o.date_limite ? 'jusqu’au ' + dateFr(o.date_limite) : '', o.ref].filter(Boolean).join(' · ')),
      el('div', { class: 'net-row' },
        mienne ? btn('Voir les réponses', function () { voirReponses(o); }, 'net-sm')
          : deja ? puce('Votre réponse : ' + (ST_REP[deja.statut] || deja.statut), 'net-etat')
          : btn('Répondre', function () { repondre(o); }, 'net-sm'),
        !mienne ? el('button', { type: 'button', class: 'net-lnk', onclick: function () { signaler('opportunite', o.id); } }, 'Signaler') : null));
    return c;
  }
  function vueOpps() {
    var w = el('div', { class: 'net-col' }), f = st.fOpp;
    var filtre = el('div', { class: 'net-filtres' },
      lab('Rechercher', el('input', { class: 'net-in', type: 'search', value: f.q, placeholder: 'Photographe, gardien, sponsoring…', oninput: function (e) { f.q = e.target.value; maj(); } })),
      lab('Type', (function () { var s = sel(f, 'type', TYPES_OPP.map(function (t) { return [t[0], t[1]]; }), 'Tous'); s.addEventListener('change', maj); return s; })()),
      lab('Discipline', (function () { var s = el('input', { class: 'net-in', list: 'net-disc', value: f.discipline, placeholder: 'Toutes', oninput: function (e) { f.discipline = e.target.value; maj(); } }); return s; })()),
      el('label', { class: 'net-case net-case-b' }, el('input', { type: 'checkbox', checked: f.distance, onchange: function (e) { f.distance = e.target.checked; maj(); } }), ' À distance possible'),
      listeMots('net-disc', DISCIPLINES));
    var res = el('div', { class: 'net-col' });
    function maj() {
      res.innerHTML = '';
      var q = norm(f.q), d = norm(f.discipline);
      var l = st.opps.filter(function (o) {
        return (!f.type || o.type === f.type) && (!f.distance || o.a_distance) && (!d || (o.disciplines || []).some(function (x) { return x.indexOf(d) >= 0; }))
          && (!q || norm([o.titre, o.description, o.territoire, (o.competences || []).join(' ')].join(' ')).indexOf(q) >= 0);
      });
      if (st.profil) l = l.map(function (o) { return { o: o, s: scoreOpp(st.profil, o) + (o.sponsorise ? 0.5 : 0) }; }).sort(function (a, b) { return b.s - a.s || String(b.o.publie_le).localeCompare(String(a.o.publie_le)); }).map(function (x) { return x.o; });
      add(res, l.length ? l.map(carteOpp) : vide('Aucune opportunité ne correspond à ces critères.'));
    }
    maj();
    add(w, boite('Opportunités', 'Publiées par les membres de BE+ et vérifiées par l’équipe avant mise en ligne. Les contenus sponsorisés sont signalés.', el('div', null, filtre, res),
      btn('+ Publier une opportunité', function () { formOpp(null); })));
    // Mes opportunités
    add(w, boite('Mes opportunités', 'Suivez vos annonces et les réponses reçues.', st.mesOpps.length ? el('ul', { class: 'net-list' }, st.mesOpps.map(function (o) {
      return el('li', { class: 'net-li' }, el('div', { class: 'net-li-t' }, el('b', null, o.titre), ' ', puce(ST_OPP[o.statut] || o.statut, 'net-st-' + o.statut),
        o.statut === 'refusee' && o.motif_refus ? el('p', { class: 'net-muted' }, 'Motif : ' + o.motif_refus) : null, el('span', { class: 'net-muted net-d' }, ' ' + [TYPE_OPP[o.type], o.ref, dateFr(o.cree_le)].join(' · '))),
        el('div', { class: 'net-act' }, o.statut === 'publiee' || o.statut === 'pourvue' || o.statut === 'close' ? btn('Réponses', function () { voirReponses(o); }, 'net-sm') : null,
          btn('Modifier', function () { formOpp(o); }, 'net-sm net-btn2')));
    })) : vide('Vous n’avez encore rien publié.')));
    // Mes réponses
    add(w, boite('Mes réponses', 'Où en sont vos candidatures. Les appréciations des auteurs restent privées.', st.mesRep.length ? el('ul', { class: 'net-list' }, st.mesRep.map(function (r) {
      return el('li', { class: 'net-li' }, el('div', { class: 'net-li-t' }, el('b', null, r.titre), ' · ' + r.auteur, ' ', puce(ST_REP[r.statut] || r.statut, 'net-etat'), el('span', { class: 'net-muted net-d' }, ' ' + dateFr(r.cree_le))),
        el('div', { class: 'net-act' }, r.espace_id ? btn('Ouvrir l’échange', function () { aller('espace:' + r.espace_id); }, 'net-sm') : null,
          /envoyee|vue/.test(r.statut) ? btn('Retirer', function () { majReponse(r.id, 'retiree'); }, 'net-sm net-btn2') : null));
    })) : vide('Vous n’avez encore répondu à aucune opportunité.')));
    if (st.focusOpp) setTimeout(function () { var x = document.getElementById('net-opp-' + st.focusOpp); if (x) x.scrollIntoView({ block: 'center' }); st.focusOpp = null; }, 50);
    return w;
  }
  function formOpp(o) {
    var x = o ? Object.assign({}, o, { competences: (o.competences || []).join(', '), disciplines: (o.disciplines || []).join(', '), public_cible: (o.public_cible || []).join(', ') })
      : { type: 'mission', titre: '', description: '', competences: '', disciplines: '', public_cible: '', territoire: st.profil ? st.profil.territoire || '' : '', a_distance: false, remuneration: '', date_limite: '', mineurs_admis: false };
    var exemple = el('span', { class: 'net-aide' }, ''), majEx = function () { var t = TYPES_OPP.filter(function (t) { return t[0] === x.type; })[0]; exemple.textContent = t && t[2] ? 'Exemple : ' + t[2] : ''; };
    var sType = sel(x, 'type', TYPES_OPP.map(function (t) { return [t[0], t[1]]; })); sType.addEventListener('change', majEx); majEx();
    var corps = el('div', null,
      lab('Je publie', sType), exemple,
      lab('Titre', inp(x, 'titre', 'Ce que vous cherchez, en une ligne', 120)),
      lab('Description', zone(x, 'description', 'Contexte, dates, niveau attendu, conditions…', 4000, 6)),
      lab('Compétences ou profils recherchés', el('input', { class: 'net-in', list: 'net-mots', value: x.competences, maxlength: '600', placeholder: 'photographe, montage vidéo', oninput: function (e) { x.competences = e.target.value; } }), 'Séparez par des virgules : elles servent à prévenir les bonnes personnes.'),
      lab('Public visé', el('input', { class: 'net-in', list: 'net-act', value: x.public_cible, maxlength: '300', placeholder: 'photographe, vidéaste', oninput: function (e) { x.public_cible = e.target.value; } })),
      lab('Disciplines', el('input', { class: 'net-in', list: 'net-disc2', value: x.disciplines, maxlength: '300', placeholder: 'handball', oninput: function (e) { x.disciplines = e.target.value; } })),
      el('div', { class: 'net-2' }, lab('Lieu', inp(x, 'territoire', 'Cherbourg-en-Cotentin', 120)), lab('Date limite', inp(x, 'date_limite', '', 10, 'date'))),
      lab('Rémunération ou conditions', inp(x, 'remuneration', 'Bénévole, 250 € la journée, à discuter…', 200)),
      caseA(x, 'a_distance', 'Possible à distance'),
      caseA(x, 'mineurs_admis', 'Ouverte aux moins de 18 ans (avec accord parental validé par BE+)'),
      listeMots('net-mots', MOTS), listeMots('net-act', ACTIVITES), listeMots('net-disc2', DISCIPLINES),
      el('p', { class: 'net-aide' }, 'Votre annonce est relue par l’équipe BE+ avant publication. N’y mettez ni téléphone ni adresse e-mail : les échanges se font dans BE+ Network.'));
    modal(o ? 'Modifier l’opportunité' : 'Publier une opportunité', corps, function (b) {
      var d = { type: x.type, titre: txt(x.titre, 120), description: txt(x.description, 4000), competences: tags(x.competences), disciplines: tags(x.disciplines), public_cible: tags(x.public_cible),
        territoire: txt(x.territoire, 120) || null, remuneration: txt(x.remuneration, 200) || null, date_limite: x.date_limite || null, a_distance: !!x.a_distance, mineurs_admis: !!x.mineurs_admis };
      if (d.titre.length < 4 || d.description.length < 10) { say('Ajoutez un titre et une description.'); return; }
      if (/(\+33|0)[1-9](?:[\s.-]?\d{2}){4}|[\w.+-]+@[\w-]+\.[\w.]+/.test(d.description + ' ' + d.titre)) { say('Retirez le téléphone ou l’e-mail : les échanges passent par BE+ Network.'); return; }
      if (!o || o.statut === 'brouillon' || o.statut === 'refusee') d.statut = 'a_valider';
      occupe(b, db(function (c) { return o ? c.from('be_net_opportunites').update(d).eq('id', o.id).select() : c.from('be_net_opportunites').insert(d).select(); })).then(function (r) {
        var n = r && r[0]; fermerModal(); say(n && n.statut === 'publiee' ? 'Opportunité publiée.' : 'Envoyée à l’équipe BE+ pour validation. Vous serez prévenu.'); chargerTout();
      }, function (e) { say(msg(e)); });
    }, o ? 'Enregistrer' : 'Envoyer pour publication');
    if (o) {
      var f = st.root.querySelector('.net-modal-f');
      if (f && o.statut === 'publiee') { add(f, btn('Marquer comme pourvue', function () { statutOpp(o, 'pourvue'); }, 'net-btn2')); add(f, btn('Clore', function () { statutOpp(o, 'close'); }, 'net-btn2')); }
      if (f && /brouillon|a_valider|refusee/.test(o.statut)) add(f, btn('Supprimer', function () { if (!window.confirm('Supprimer cette opportunité ?')) return; db(function (c) { return c.from('be_net_opportunites').delete().eq('id', o.id); }).then(function () { fermerModal(); say('Supprimée'); chargerTout(); }, function (e) { say(msg(e)); }); }, 'net-btn2 net-danger'));
    }
  }
  function statutOpp(o, s) { db(function (c) { return c.from('be_net_opportunites').update({ statut: s }).eq('id', o.id); }).then(function () { fermerModal(); say(s === 'pourvue' ? 'Opportunité pourvue. Bravo !' : 'Opportunité close'); chargerTout(); }, function (e) { say(msg(e)); }); }
  function repondre(o) {
    if (!st.profil) { say('Créez d’abord votre fiche réseau : c’est elle que l’auteur verra.'); aller('fiche'); return; }
    var x = { message: '', lien: '' };
    modal('Répondre : ' + o.titre, el('div', null,
      el('p', { class: 'net-muted' }, 'L’auteur voit votre message, votre fiche réseau et vos badges. Pas votre e-mail ni votre téléphone. S’il retient votre réponse, un espace d’échange privé s’ouvre entre vous.'),
      lab('Votre message', zone(x, 'message', 'Pourquoi vous, vos disponibilités, vos références…', 2000, 6)),
      lab('Lien (facultatif)', inp(x, 'lien', 'https://… portfolio, vidéo, dossier BE+ Carrière', 300, 'url'), 'Adresse sécurisée en https:// uniquement.')), function (b) {
      var m = txt(x.message, 2000), l = txt(x.lien, 300);
      if (m.length < 10) { say('Écrivez quelques lignes.'); return; }
      if (l && !lienSur(l)) { say('Le lien doit commencer par https://'); return; }
      occupe(b, db(function (c) { return c.from('be_net_reponses').insert({ opportunite_id: o.id, message: m, lien: l || null }); })).then(function () { fermerModal(); say('Réponse envoyée. Vous serez prévenu de la suite.'); chargerTout(); }, function (e) { say(/duplicate|unique/i.test(msg(e)) ? 'Vous avez déjà répondu.' : msg(e)); });
    }, 'Envoyer ma réponse');
  }
  function majReponse(id, statut) { return db(function (c) { return c.from('be_net_reponses').update({ statut: statut }).eq('id', id); }).then(function () { say('Enregistré'); chargerTout(); }, function (e) { say(msg(e)); }); }
  function voirReponses(o) {
    var corps = el('div', null, el('p', { class: 'net-muted' }, 'Chargement…'));
    modal('Réponses : ' + o.titre, corps);
    rpc('be_net_reponses_opp', { p_opp: o.id }).then(function (rows) {
      corps.innerHTML = '';
      if (!(rows || []).length) { add(corps, vide('Pas encore de réponse.')); return; }
      add(corps, el('p', { class: 'net-muted' }, 'Le candidat est prévenu par un message neutre (« retenue », « échange proposé » ou « non retenue »). Vos impressions ne lui sont jamais montrées.'));
      add(corps, el('ul', { class: 'net-list' }, rows.map(function (r) {
        if (r.statut === 'envoyee') majReponseSilencieux(r.id);
        return el('li', { class: 'net-li net-li-col' },
          el('div', null, el('b', null, r.nom), r.titre ? ' · ' + r.titre : '', ' ', puce(ST_REP[r.statut === 'envoyee' ? 'vue' : r.statut] || r.statut, 'net-etat'), badgesDe({ verifie: r.verifie, badges: r.badges })),
          el('p', { class: 'net-desc' }, r.message), lienSur(r.lien) ? el('a', { href: lienSur(r.lien), target: '_blank', rel: 'noopener noreferrer nofollow', class: 'net-lnk' }, 'Ouvrir le lien joint') : null,
          el('div', { class: 'net-act net-act-g' },
            r.espace_id ? btn('Ouvrir l’échange', function () { fermerModal(); aller('espace:' + r.espace_id); }, 'net-sm')
              : btn('Ouvrir un échange privé', function (e) { occupe(e.currentTarget, rpc('be_net_espace_reponse', { p_reponse: r.id })).then(function (id) { fermerModal(); chargerTout(); aller('espace:' + id); }, function (er) { say(msg(er)); }); }, 'net-sm'),
            r.statut !== 'retenue' ? btn('Retenir', function () { majReponse(r.id, 'retenue').then(function () { voirReponses(o); }); }, 'net-sm net-btn2') : null,
            r.statut !== 'declinee' ? btn('Ne pas retenir', function () { if (window.confirm('Prévenir ' + r.nom + ' que sa réponse n’est pas retenue ?')) majReponse(r.id, 'declinee').then(function () { voirReponses(o); }); }, 'net-sm net-btn2') : null));
      })));
    }, function (e) { corps.innerHTML = ''; add(corps, el('p', { class: 'net-note' }, msg(e))); });
  }
  function majReponseSilencieux(id) { db(function (c) { return c.from('be_net_reponses').update({ statut: 'vue' }).eq('id', id).eq('statut', 'envoyee'); }).catch(function () {}); }

  // ---------------------------------------------------------------- Annuaire
  function chercher() {
    var f = st.filtres; st.annuaire = null; redraw();
    rpc('be_net_annuaire', { p_q: txt(f.q, 80) || null, p_type: f.type || null, p_discipline: norm(f.discipline) || null, p_territoire: txt(f.territoire, 80) || null, p_tag: norm(f.tag) || null, p_verifie: f.verifie ? true : null, p_limite: 80 })
      .then(function (r) { if (st) { st.annuaire = r || []; redraw(); } }, function (e) { if (st) { st.annuaire = []; say(msg(e)); redraw(); } });
  }
  function carteProfil(x) {
    var r = raisons(st.profil, x);
    return el('article', { class: 'net-carte net-profil' },
      el('div', { class: 'net-profil-h' }, el('span', { class: 'net-ini', 'aria-hidden': 'true' }, String(x.nom_affiche || '?').slice(0, 2).toUpperCase()),
        el('div', null, el('h3', { class: 'net-h3' }, x.nom_affiche), el('p', { class: 'net-muted net-d' }, [x.titre, TYPE_PROFIL[x.type_profil] !== 'Personne' ? TYPE_PROFIL[x.type_profil] : '', x.territoire].filter(Boolean).join(' · ')))),
      badgesDe(x), puces((x.propose || []).slice(0, 6)),
      x.score > 0 ? el('p', { class: 'net-match' }, el('b', null, 'Correspondance ' + Math.min(100, x.score * 10) + ' %'), r.length ? ' · ' + r.join(' · ') : '') : null,
      el('div', { class: 'net-row' }, btn('Voir la fiche', function () { voirFiche(x); }, 'net-sm'),
        x.relation === 'envoyee' ? puce('Demande en attente', 'net-etat') : x.relation === 'acceptee' ? puce('En relation', 'net-etat') : null));
  }
  function vueAnnuaire() {
    var f = st.filtres, w = el('div', { class: 'net-col' });
    var form = el('form', { class: 'net-filtres', onsubmit: function (e) { e.preventDefault(); chercher(); } },
      lab('Qui ou quoi', el('input', { class: 'net-in', type: 'search', value: f.q, placeholder: 'Nom, club, compétence…', oninput: function (e) { f.q = e.target.value; } })),
      lab('Type', sel(f, 'type', TYPES_PROFIL, 'Tous')),
      lab('Compétence ou activité', el('input', { class: 'net-in', list: 'net-mots3', value: f.tag, placeholder: 'photographe', oninput: function (e) { f.tag = e.target.value; } })),
      lab('Discipline', el('input', { class: 'net-in', list: 'net-disc3', value: f.discipline, placeholder: 'handball', oninput: function (e) { f.discipline = e.target.value; } })),
      lab('Territoire', inp(f, 'territoire', 'Cotentin, Manche…', 80)),
      caseA(f, 'verifie', 'Vérifiés BE+ seulement'),
      el('button', { type: 'submit', class: 'net-btn' }, 'Rechercher'),
      listeMots('net-mots3', MOTS.concat(ACTIVITES)), listeMots('net-disc3', DISCIPLINES));
    var res = st.annuaire == null ? el('p', { class: 'net-muted' }, 'Recherche…') : st.annuaire.length ? el('div', { class: 'net-grille' }, st.annuaire.map(carteProfil))
      : vide('Personne ne correspond. Élargissez la recherche (territoire, type) ou publiez une opportunité : les bonnes personnes seront prévenues.');
    add(w, boite('Annuaire', 'Seules les personnes qui l’ont choisi y figurent. Jamais d’e-mail ni de téléphone : on se contacte par une demande de mise en relation.' + (st.profil ? ' Classement par correspondance avec votre fiche.' : ''), el('div', null, form, res)));
    return w;
  }
  function voirFiche(x) {
    rpc('be_net_vue', { u: x.user_id }).catch(function () {});
    var corps = el('div', { class: 'net-fiche' },
      el('p', { class: 'net-muted' }, [x.titre, TYPE_PROFIL[x.type_profil], x.structure, x.territoire, MOBILITE[x.mobilite], x.a_distance ? 'travaille à distance' : ''].filter(Boolean).join(' · ')),
      badgesDe(x), x.bio ? el('p', { class: 'net-desc' }, x.bio) : null,
      (x.propose || []).length ? el('div', null, el('span', { class: 'net-lbl' }, 'Propose'), puces(x.propose)) : null,
      (x.recherche || []).length ? el('div', null, el('span', { class: 'net-lbl' }, 'Recherche'), puces(x.recherche, 'net-puce-r')) : null,
      (x.disciplines || []).length ? el('div', null, el('span', { class: 'net-lbl' }, 'Disciplines'), puces(x.disciplines)) : null,
      (x.liens || []).filter(function (l) { return lienSur(l && l.url); }).length ? el('ul', { class: 'net-liens' }, x.liens.filter(function (l) { return lienSur(l && l.url); }).map(function (l) { return el('li', null, el('a', { href: lienSur(l.url), target: '_blank', rel: 'noopener noreferrer nofollow' }, txt(l.titre, 60) || 'Lien')); })) : null);
    var recos = el('div', null); add(corps, recos);
    rpc('be_net_recos_de', { p_user: x.user_id }).then(function (r) { r = (r || []).filter(function (y) { return y.statut === 'publiee'; }); if (r.length) add(recos, el('span', { class: 'net-lbl' }, 'Recommandations'), r.map(function (y) { return el('blockquote', { class: 'net-reco' }, '« ' + y.texte + ' »', el('cite', null, y.auteur + (y.contexte ? ' · ' + y.contexte : ''))); })); }, function () {});
    var peut = x.accepte_contacts && !x.relation;
    modal(x.nom_affiche, corps, peut ? function () { demander(x); } : null, 'Demander une mise en relation');
    var f = st.root.querySelector('.net-modal-c');
    if (f) add(f, el('div', { class: 'net-modal-pied' }, !x.accepte_contacts ? el('span', { class: 'net-muted' }, 'Cette personne ne reçoit pas de demandes pour le moment.') : x.relation ? el('span', { class: 'net-muted' }, 'Mise en relation : ' + (ST_REL[x.relation] || x.relation)) : null,
      el('button', { type: 'button', class: 'net-lnk', onclick: function () { signaler('profil', x.user_id); } }, 'Signaler ce profil')));
  }
  function demander(x) {
    if (!st.profil) { fermerModal(); say('Créez d’abord votre fiche réseau : c’est elle que la personne verra.'); aller('fiche'); return; }
    var d = { motif: 'collaboration', message: '' };
    modal('Mise en relation avec ' + x.nom_affiche, el('div', null,
      el('p', { class: 'net-muted' }, 'La personne voit votre fiche et votre message, puis accepte ou décline. Si elle accepte, un espace d’échange privé s’ouvre entre vous. Restez précis : une demande claire est trois fois plus souvent acceptée.'),
      lab('Objet', sel(d, 'motif', MOTIFS)),
      lab('Votre message', zone(d, 'message', 'Qui vous êtes, ce que vous proposez, ce que vous attendez de l’échange…', 1500, 6))), function (b) {
      var m = txt(d.message, 1500); if (m.length < 10) { say('Écrivez quelques lignes.'); return; }
      occupe(b, db(function (c) { return c.from('be_net_relations').insert({ destinataire_id: x.user_id, motif: d.motif, message: m }); })).then(function () {
        fermerModal(); say('Demande envoyée. Vous serez prévenu de sa réponse.'); x.relation = 'envoyee'; chargerTout(); if (st.annuaire) redraw();
      }, function (e) { say(msg(e)); });
    }, 'Envoyer la demande');
  }

  // ---------------------------------------------------------------- Mises en relation
  function vueRelations() {
    var w = el('div', { class: 'net-col' }), R = st.relations;
    var recues = R.filter(function (x) { return x.sens === 'recue' && x.statut === 'envoyee'; }), envoyees = R.filter(function (x) { return x.sens === 'envoyee' && x.statut === 'envoyee'; });
    var actives = R.filter(function (x) { return x.statut === 'acceptee'; }), passees = R.filter(function (x) { return x.statut === 'declinee' || x.statut === 'close'; });
    var ligne = function (x, actions) {
      return el('li', { class: 'net-li net-li-col' },
        el('div', null, el('b', null, x.autre_nom), x.autre_titre ? ' · ' + x.autre_titre : '', ' ', puce(MOTIF[x.motif] || x.motif), ' ', puce(ST_REL[x.statut] || x.statut, 'net-etat'),
          x.resultat && x.resultat !== 'en_cours' ? puce(RESULTAT[x.resultat], 'net-verif') : null),
        x.opportunite ? el('span', { class: 'net-muted net-d' }, 'Opportunité : ' + x.opportunite) : null,
        el('p', { class: 'net-desc' }, x.message), el('span', { class: 'net-muted net-d' }, x.ref + ' · ' + dateFr(x.cree_le)),
        el('div', { class: 'net-act net-act-g' }, actions));
    };
    add(w, boite('Demandes reçues', 'Acceptez pour ouvrir un espace d’échange privé. Décliner est discret : la personne reçoit un message neutre.', recues.length ? el('ul', { class: 'net-list' }, recues.map(function (x) {
      return ligne(x, [btn('Accepter', function (e) { repondreRel(e.currentTarget, x, 'acceptee'); }, 'net-sm'), btn('Décliner', function (e) { repondreRel(e.currentTarget, x, 'declinee'); }, 'net-sm net-btn2'),
        el('button', { type: 'button', class: 'net-lnk', onclick: function () { signaler('relation', x.id); } }, 'Signaler')]);
    })) : vide('Aucune demande en attente.')));
    add(w, boite('Mises en relation actives', 'Échangez, puis indiquez le résultat obtenu : c’est ce qui mesure la valeur du réseau.', actives.length ? el('ul', { class: 'net-list' }, actives.map(function (x) {
      return ligne(x, [x.espace_id ? btn('Ouvrir l’échange', function () { aller('espace:' + x.espace_id); }, 'net-sm') : null, btn('Déclarer le résultat', function () { resultat(x); }, 'net-sm net-btn2'),
        btn('Recommander', function () { recommander(x); }, 'net-sm net-btn2')]);
    })) : vide('Aucune mise en relation active.')));
    add(w, boite('Demandes envoyées', null, envoyees.length ? el('ul', { class: 'net-list' }, envoyees.map(function (x) {
      return ligne(x, [btn('Retirer la demande', function (e) { repondreRel(e.currentTarget, x, 'close'); }, 'net-sm net-btn2')]);
    })) : vide('Aucune demande en attente de réponse.')));
    if (passees.length) add(w, boite('Historique', 'Vos mises en relation terminées, avec leur résultat.', el('ul', { class: 'net-list' }, passees.slice(0, 50).map(function (x) {
      return ligne(x, [x.statut === 'close' && x.repondu_le ? btn('Modifier le résultat', function () { resultat(x); }, 'net-sm net-btn2') : null]);
    }))));
    return w;
  }
  function repondreRel(b, x, s) {
    occupe(b, db(function (c) { return c.from('be_net_relations').update({ statut: s }).eq('id', x.id).select(); })).then(function (r) {
      var n = r && r[0]; say(s === 'acceptee' ? 'Acceptée : votre espace d’échange est ouvert.' : s === 'declinee' ? 'Demande déclinée.' : 'Demande retirée.');
      chargerTout(); if (s === 'acceptee' && n && n.espace_id) aller('espace:' + n.espace_id);
    }, function (e) { say(msg(e)); });
  }
  function resultat(x) {
    var d = { resultat: x.resultat || 'en_cours', valeur: x.valeur ? String(x.valeur) : '', resultat_note: x.resultat_note || '', clore: x.statut === 'close' };
    modal('Résultat de la mise en relation', el('div', null,
      el('p', { class: 'net-muted' }, 'Ces informations restent entre vous, l’autre partie et l’équipe BE+. Elles servent à mesurer ce que le réseau apporte réellement.'),
      lab('Résultat', sel(d, 'resultat', RESULTATS)),
      lab('Valeur estimée (facultatif)', inp(d, 'valeur', 'Montant de la mission, du contrat ou du financement, en euros', 12, 'number'), 'Déclaratif. Laissez vide si vous préférez ne pas le dire.'),
      lab('Précision (facultatif)', zone(d, 'resultat_note', 'Ex. : 3 reportages photo pour la saison', 1000, 3)),
      x.statut === 'acceptee' ? caseA(d, 'clore', 'Clore cette mise en relation (l’espace d’échange reste consultable)') : null), function (b) {
      var v = Math.max(0, Math.min(10000000, Number(String(d.valeur).replace(',', '.')) || 0));
      var up = { resultat: d.resultat, valeur: v, resultat_note: txt(d.resultat_note, 1000) || null }; if (d.clore && x.statut === 'acceptee') up.statut = 'close';
      occupe(b, db(function (c) { return c.from('be_net_relations').update(up).eq('id', x.id); })).then(function () { fermerModal(); say('Résultat enregistré. Merci !'); chargerTout(); }, function (e) { say(msg(e)); });
    });
  }
  function recommander(x) {
    var d = { texte: '', contexte: '' };
    modal('Recommander ' + x.autre_nom, el('div', null,
      el('p', { class: 'net-muted' }, 'Votre recommandation apparaîtra sur sa fiche seulement si elle l’accepte. Parlez de faits : ce que vous avez fait ensemble, comment cela s’est passé.'),
      lab('Contexte', inp(d, 'contexte', 'Mission photo, tournoi U13 de Valognes, mai 2026', 160)),
      lab('Recommandation', zone(d, 'texte', '20 caractères minimum', 1500, 5))), function (b) {
      var t = txt(d.texte, 1500); if (t.length < 20) { say('Écrivez au moins une phrase complète.'); return; }
      occupe(b, db(function (c) { return c.from('be_net_recos').upsert({ cible_id: x.autre_id, texte: t, contexte: txt(d.contexte, 160) || null }, { onConflict: 'auteur_id,cible_id' }); })).then(function () { fermerModal(); say('Recommandation envoyée.'); }, function (e) { say(msg(e)); });
    }, 'Envoyer');
  }

  // ---------------------------------------------------------------- Espaces privés et messagerie
  function vueEspaces() {
    if (st.espace) return vueEspace();
    var w = el('div', { class: 'net-col' });
    add(w, boite('Espaces privés', 'Un espace par mise en relation, ou un espace de projet à plusieurs avec des personnes déjà en relation avec vous. Seuls les membres lisent les messages.' ,
      st.espaces.length ? el('ul', { class: 'net-list' }, st.espaces.map(function (e) {
        return el('li', { class: 'net-li' }, el('button', { type: 'button', class: 'net-alerte', onclick: function () { ouvrirEspace(e.id); } },
          el('span', { class: 'net-alerte-t' }, e.titre, e.non_lus ? el('span', { class: 'net-pastille' }, String(e.non_lus)) : null, e.archive ? puce('Archivé') : null, e.supervise ? puce('Supervisé', 'net-habil') : null),
          el('span', { class: 'net-muted net-d' }, (e.membres || []).map(function (m) { return m.nom; }).join(', ') + ' · ' + heure(e.dernier_message))));
      })) : vide('Vos espaces apparaîtront ici dès qu’une mise en relation sera acceptée.'),
      btn('+ Espace de projet', creerEspace, 'net-btn2')));
    return w;
  }
  function relies() {
    var vu = {}, out = [];
    st.relations.forEach(function (x) { if ((x.statut === 'acceptee' || x.statut === 'close') && x.repondu_le && !vu[x.autre_id]) { vu[x.autre_id] = 1; out.push({ id: x.autre_id, nom: x.autre_nom }); } });
    return out;
  }
  function creerEspace() {
    var p = relies(), d = { titre: '', choix: {} };
    if (!p.length) { say('Un espace de projet réunit des personnes déjà en relation avec vous. Commencez par une mise en relation.'); return; }
    modal('Nouvel espace de projet', el('div', null,
      lab('Nom de l’espace', inp(d, 'titre', 'Tournoi de Pâques, série de portraits…', 100)),
      el('span', { class: 'net-lbl' }, 'Membres'), el('div', { class: 'net-choix' }, p.map(function (x) { return el('label', { class: 'net-case' }, el('input', { type: 'checkbox', onchange: function (e) { d.choix[x.id] = e.target.checked; } }), ' ', x.nom); }))), function (b) {
      var m = Object.keys(d.choix).filter(function (k) { return d.choix[k]; }); if (txt(d.titre).length < 2 || !m.length) { say('Donnez un nom et choisissez au moins une personne.'); return; }
      occupe(b, rpc('be_net_espace_creer', { p_titre: txt(d.titre, 100), p_membres: m })).then(function (id) { fermerModal(); chargerTout(); ouvrirEspace(id); }, function (e) { say(msg(e)); });
    }, 'Créer l’espace');
  }
  function ouvrirEspace(id) {
    if (!st) return; st.vue = 'espaces'; st.espace = id; st.messages = null; draw();
    clearInterval(st.timer); chargerMessages(true); st.timer = setInterval(function () { if (st && st.espace === id && !document.hidden) chargerMessages(false); }, 15000);
  }
  function chargerMessages(premier) {
    var id = st.espace;
    return Promise.all([db(function (c) { return c.from('be_net_messages').select('id, auteur_id, texte, lien, cree_le').eq('espace_id', id).order('cree_le', { ascending: false }).limit(200); }),
      premier ? rpc('be_net_noms_espace', { p_espace: id }) : Promise.resolve(st.noms)]).then(function (r) {
      if (!st || st.espace !== id) return;
      var avant = (st.messages || []).length; st.messages = (r[0] || []).reverse(); st.noms = r[1] || {};
      if (premier || st.messages.length !== avant) {
        db(function (c) { return c.from('be_net_espace_membres').update({ lu_le: new Date().toISOString() }).eq('espace_id', id).eq('user_id', moi()); }).catch(function () {});
        st.alertes.forEach(function (a) { if (a.cible === 'espace:' + id && !a.lu) lire(a); });
        var e = st.espaces.filter(function (x) { return x.id === id; })[0]; if (e) e.non_lus = 0;
        draw(); var fil = st.root.querySelector('.net-fil'); if (fil) fil.scrollTop = fil.scrollHeight;
      }
    }, function (e) { if (st) { st.messages = []; say(msg(e)); draw(); } });
  }
  function vueEspace() {
    var e = st.espaces.filter(function (x) { return x.id === st.espace; })[0] || { titre: 'Espace', membres: [] };
    var w = el('div', { class: 'net-col net-espace' });
    add(w, el('div', { class: 'net-esp-h' }, btn('← Espaces', function () { clearInterval(st.timer); st.espace = null; draw(); }, 'net-btn2 net-sm'),
      el('div', { class: 'net-esp-t' }, el('h2', { class: 'net-h2' }, e.titre), el('span', { class: 'net-muted net-d' }, (e.membres || []).map(function (m) { return m.nom; }).join(', '))),
      e.animateur ? btn('Inviter', function () { inviter(e); }, 'net-btn2 net-sm') : null,
      e.animateur ? btn(e.archive ? 'Réactiver' : 'Archiver', function () { db(function (c) { return c.from('be_net_espaces').update({ archive: !e.archive }).eq('id', e.id); }).then(function () { e.archive = !e.archive; chargerTout(); }, function (er) { say(msg(er)); }); }, 'net-btn2 net-sm') : null));
    if (e.supervise) add(w, el('p', { class: 'net-note' }, 'Espace supervisé : un mineur en fait partie. L’équipe BE+ peut relire les échanges pour sa protection.'));
    var fil = el('div', { class: 'net-fil', role: 'log', 'aria-live': 'polite' });
    if (st.messages == null) add(fil, el('p', { class: 'net-muted' }, 'Chargement…'));
    else if (!st.messages.length) add(fil, vide('Premier message : présentez-vous et proposez un prochain pas concret (un appel, un rendez-vous, un document).'));
    else st.messages.forEach(function (m) {
      var mien = m.auteur_id === moi();
      add(fil, el('div', { class: 'net-msg' + (mien ? ' is-moi' : '') },
        el('span', { class: 'net-msg-a' }, mien ? 'Vous' : (st.noms[m.auteur_id] || 'Membre BE+'), ' · ', heure(m.cree_le)),
        el('p', null, m.texte), lienSur(m.lien) ? el('a', { href: lienSur(m.lien), target: '_blank', rel: 'noopener noreferrer nofollow', class: 'net-lnk' }, 'Document joint') : null,
        !mien ? el('button', { type: 'button', class: 'net-lnk net-msg-s', onclick: function () { signaler('message', m.id); } }, 'Signaler') : null));
    });
    add(w, fil);
    if (!e.archive) {
      var d = { texte: '', lien: '' }, ta = zone(d, 'texte', 'Votre message', 2000, 2), li = inp(d, 'lien', 'Lien d’un document (https://…, facultatif)', 500, 'url');
      ta.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) envoyer(); });
      var envoyer = function () {
        var t = txt(d.texte, 2000), l = txt(d.lien, 500); if (!t) return;
        if (l && !lienSur(l)) { say('Le lien doit commencer par https://'); return; }
        db(function (c) { return c.from('be_net_messages').insert({ espace_id: st.espace, texte: t, lien: l || null }); }).then(function () { chargerMessages(false); }, function (er) { say(msg(er)); });
        d.texte = ''; d.lien = ''; ta.value = ''; li.value = '';
      };
      add(w, el('div', { class: 'net-saisie' }, ta, li, el('div', { class: 'net-row' }, btn('Envoyer', envoyer), el('span', { class: 'net-aide' }, 'Pour un fichier : déposez-le dans BE+ Cloud et collez son lien de partage.'))));
    }
    return w;
  }
  function inviter(e) {
    var deja = (e.membres || []).map(function (m) { return m.id; }), p = relies().filter(function (x) { return deja.indexOf(x.id) < 0; }), d = { u: '' };
    if (!p.length) { say('Personne d’autre à inviter : seules les personnes en relation avec vous peuvent rejoindre un espace.'); return; }
    modal('Inviter dans « ' + e.titre + ' »', lab('Personne', sel(d, 'u', p.map(function (x) { return [x.id, x.nom]; }), 'Choisir')), function (b) {
      if (!d.u) return; occupe(b, rpc('be_net_espace_inviter', { p_espace: e.id, p_user: d.u })).then(function () { fermerModal(); say('Invitation envoyée'); chargerTout(); ouvrirEspace(e.id); }, function (er) { say(msg(er)); });
    }, 'Inviter');
  }

  // ---------------------------------------------------------------- Ma fiche
  function vueFiche() {
    var p = st.profil, w = el('div', { class: 'net-col' });
    var x = p ? Object.assign({}, p, { activites: (p.activites || []).join(', '), propose: (p.propose || []).join(', '), recherche: (p.recherche || []).join(', '), disciplines: (p.disciplines || []).join(', '), liens: (p.liens || []).slice() })
      : { nom_affiche: txt(st.opts.nom, 80), titre: '', type_profil: 'personne', structure: '', activites: '', propose: '', recherche: '', disciplines: st.opts.discipline || '', territoire: '', mobilite: 'locale', a_distance: false, bio: '', liens: [], visible: false, accepte_contacts: true, alertes: true, mineur: false };
    while (x.liens.length < 3) x.liens.push({ titre: '', url: '' });
    var form = el('div', null,
      el('div', { class: 'net-2' }, lab('Nom affiché', inp(x, 'nom_affiche', 'Prénom Nom, ou nom du club', 80)), lab('Je suis', sel(x, 'type_profil', TYPES_PROFIL))),
      el('div', { class: 'net-2' }, lab('Titre', inp(x, 'titre', 'Photographe sportif, Club de handball N2…', 120)), lab('Structure', inp(x, 'structure', 'Club, entreprise, école…', 120))),
      lab('Mes activités', el('input', { class: 'net-in', list: 'net-act2', value: x.activites, maxlength: '300', placeholder: 'photographe, vidéaste', oninput: function (e) { x.activites = e.target.value; } })),
      lab('Ce que je propose', el('input', { class: 'net-in', list: 'net-mots2', value: x.propose, maxlength: '800', placeholder: 'photographe, drone, montage vidéo', oninput: function (e) { x.propose = e.target.value; } }), 'Compétences, services, ce que vous apportez. Séparez par des virgules.'),
      lab('Ce que je recherche', el('input', { class: 'net-in', list: 'net-mots2', value: x.recherche, maxlength: '800', placeholder: 'missions, club, sponsoring', oninput: function (e) { x.recherche = e.target.value; } }), 'Le matching rapproche ce que vous cherchez de ce que les autres proposent.'),
      el('div', { class: 'net-2' }, lab('Disciplines', el('input', { class: 'net-in', list: 'net-disc4', value: x.disciplines, maxlength: '300', placeholder: 'handball, football', oninput: function (e) { x.disciplines = e.target.value; } })), lab('Territoire', inp(x, 'territoire', 'Cherbourg-en-Cotentin', 120))),
      el('div', { class: 'net-2' }, lab('Mobilité', sel(x, 'mobilite', MOBILITES)), el('div', { class: 'net-lab' }, caseA(x, 'a_distance', 'Je peux travailler à distance'))),
      lab('Présentation', zone(x, 'bio', 'En quelques lignes : votre parcours, vos références, ce que vous cherchez à construire.', 1500, 5)),
      el('span', { class: 'net-lbl' }, 'Liens (portfolio, vidéo, site)'),
      x.liens.slice(0, 3).map(function (l) { return el('div', { class: 'net-2' }, inp(l, 'titre', 'Intitulé', 60), inp(l, 'url', 'https://…', 300, 'url')); }),
      listeMots('net-act2', ACTIVITES), listeMots('net-mots2', MOTS), listeMots('net-disc4', DISCIPLINES));
    var vis = el('div', { class: 'net-col-s' },
      caseA(x, 'visible', 'Apparaître dans l’annuaire BE+ Network'),
      caseA(x, 'accepte_contacts', 'Recevoir des demandes de mise en relation'),
      caseA(x, 'alertes', 'Être prévenu des opportunités qui me correspondent'),
      el('label', { class: 'net-case' }, el('input', { type: 'checkbox', checked: !!x.mineur, disabled: p && p.mineur ? true : null, onchange: function (e) { x.mineur = e.target.checked; } }), ' J’ai moins de 18 ans'),
      x.mineur || (p && p.mineur) ? el('p', { class: 'net-note' }, 'Moins de 18 ans : votre fiche reste privée et personne ne peut vous contacter tant que l’équipe BE+ n’a pas validé l’accord de vos parents. Demandez-leur d’écrire à BE+ depuis la page Contact.') : null,
      el('p', { class: 'net-aide' }, 'Votre e-mail et votre téléphone ne sont jamais affichés. Vous pouvez effacer votre fiche à tout moment.'));
    add(w, boite(p ? 'Ma fiche réseau' : 'Créer ma fiche réseau', 'C’est ce que voient les autres membres quand vous publiez, répondez ou demandez une mise en relation.', el('div', null, form,
      el('h3', { class: 'net-h3' }, 'Visibilité et confidentialité'), vis,
      el('div', { class: 'net-row' }, btn(p ? 'Enregistrer' : 'Créer ma fiche', function (e) { enregistrerFiche(e.currentTarget, x); }),
        p ? btn('Effacer ma fiche', effacerFiche, 'net-btn2 net-danger') : null)),
      p ? badgesDe(p) : null));
    if (p) {
      add(w, el('div', { class: 'net-kpi' }, [['Vues (30 j)', p.visible ? st.vues : '—'], ['Recommandations publiées', st.recos.filter(function (r) { return r.statut === 'publiee'; }).length],
        ['Mises en relation abouties', st.relations.filter(function (r) { return r.resultat && !/en_cours|sans_suite/.test(r.resultat); }).length]].map(function (k) { return el('div', { class: 'net-kpi-c' }, el('span', null, k[0]), el('b', null, String(k[1]))); })));
      add(w, boite('Recommandations reçues', 'Rien n’apparaît sur votre fiche sans votre accord.', st.recos.length ? el('ul', { class: 'net-list' }, st.recos.map(function (r) {
        return el('li', { class: 'net-li net-li-col' }, el('blockquote', { class: 'net-reco' }, '« ' + r.texte + ' »', el('cite', null, r.auteur + (r.contexte ? ' · ' + r.contexte : ''))),
          el('div', { class: 'net-act net-act-g' }, puce(r.statut === 'publiee' ? 'Publiée' : r.statut === 'masquee' ? 'Masquée' : 'À valider', 'net-etat'),
            r.statut !== 'publiee' ? btn('Publier', function () { statutReco(r, 'publiee'); }, 'net-sm') : null, r.statut !== 'masquee' ? btn('Masquer', function () { statutReco(r, 'masquee'); }, 'net-sm net-btn2') : null));
      })) : vide('Après une mise en relation, vos interlocuteurs peuvent vous recommander.')));
      if (!p.verifie) add(w, boite('Vérification BE+', 'La mention « Vérifié BE+ » est accordée par l’équipe après contrôle (licence, carte de presse, SIRET, diplôme). Les recruteurs, scouts et agents doivent en plus avoir un rôle habilité, à demander dans BE+ Carrière.'));
    }
    return w;
  }
  function enregistrerFiche(b, x) {
    var d = { nom_affiche: txt(x.nom_affiche, 80), titre: txt(x.titre, 120) || null, type_profil: x.type_profil, structure: txt(x.structure, 120) || null, activites: tags(x.activites).slice(0, 8),
      propose: tags(x.propose), recherche: tags(x.recherche), disciplines: tags(x.disciplines).slice(0, 8), territoire: txt(x.territoire, 120) || null, mobilite: x.mobilite, a_distance: !!x.a_distance,
      bio: txt(x.bio, 1500) || null, liens: x.liens.filter(function (l) { return lienSur(l.url); }).map(function (l) { return { titre: txt(l.titre, 60), url: lienSur(l.url) }; }).slice(0, 3),
      visible: !!x.visible, accepte_contacts: !!x.accepte_contacts, alertes: !!x.alertes, mineur: !!x.mineur, user_id: moi() };
    if (d.nom_affiche.length < 2) { say('Indiquez un nom affiché.'); return; }
    if (x.liens.some(function (l) { return txt(l.url) && !lienSur(l.url); })) { say('Les liens doivent commencer par https://'); return; }
    if (/(\+33|0)[1-9](?:[\s.-]?\d{2}){4}|[\w.+-]+@[\w-]+\.[\w.]+/.test(d.bio || '')) { say('Retirez le téléphone ou l’e-mail de la présentation : on vous contacte par BE+ Network.'); return; }
    occupe(b, db(function (c) { return c.from('be_net_profils').upsert(d, { onConflict: 'user_id' }).select(); })).then(function (r) {
      var n = r && r[0]; st.profil = n || st.profil;
      say(n && x.visible && !n.visible ? 'Enregistré. Votre fiche reste privée en attendant l’accord parental.' : 'Fiche enregistrée'); chargerTout();
    }, function (e) { say(msg(e)); });
  }
  function effacerFiche() {
    if (!window.confirm('Effacer votre fiche BE+ Network ? Vos mises en relation et messages restent visibles de vos interlocuteurs.')) return;
    db(function (c) { return c.from('be_net_profils').delete().eq('user_id', moi()); }).then(function () { st.profil = null; say('Fiche effacée'); chargerTout(); }, function (e) { say(msg(e)); });
  }
  function statutReco(r, s) { db(function (c) { return c.from('be_net_recos').update({ statut: s }).eq('id', r.id); }).then(function () { r.statut = s; redraw(); }, function (e) { say(msg(e)); }); }

  // ================================================================ ADMINISTRATION (Espace admin › Écosystème BE+ › BE+ Network)
  var ad = { charge: false, vue: 'bord', err: '', chiffres: null, opps: [], profils: [], relations: [], signal: [], q: '', fOpp: 'a_valider' };
  function adCharger(ctx) {
    ad.charge = true; ad.err = '';
    return Promise.all([
      ctx.db(function (c) { return c.rpc('be_net_chiffres'); }),
      ctx.db(function (c) { return c.from('be_net_opportunites').select('*').order('cree_le', { ascending: false }).limit(500); }),
      ctx.db(function (c) { return c.from('be_net_profils').select('user_id, nom_affiche, titre, type_profil, territoire, visible, verifie, mineur, accepte_contacts, maj_le').order('maj_le', { ascending: false }).limit(2000); }),
      ctx.db(function (c) { return c.rpc('be_net_admin_relations'); }),
      ctx.db(function (c) { return c.from('be_net_signalements').select('*').order('cree_le', { ascending: false }).limit(500); }),
      ctx.db(function (c) { return c.from('be_carriere').select('user_id, accord_parental').eq('mineur', true); }).catch(function () { return []; })
    ]).then(function (r) {
      ad.chiffres = r[0] || {}; ad.opps = r[1] || []; ad.profils = r[2] || []; ad.relations = r[3] || []; ad.signal = r[4] || [];
      ad.accords = {}; (r[5] || []).forEach(function (x) { ad.accords[x.user_id] = x.accord_parental; }); ctx.render();
    }, function (e) { ad.err = estSql(e) ? 'sql' : msg(e); ctx.render(); });
  }
  function adEnAttente() { return ad.opps.filter(function (o) { return o.statut === 'a_valider'; }).length + ad.signal.filter(function (s) { return !s.traite; }).length; }
  function adVue(ctx) {
    var E = ctx.E;
    var tete = [E('h2', { class: 'eco-ad-s' }, 'BE+ Network'), E('p', { class: 'cba-sub' }, 'Annuaire, opportunités, mises en relation, espaces privés. Modérez, vérifiez, protégez les mineurs et reportez les résultats au registre des intermédiations.'),
      E('div', { class: 'eco-ad-row' }, E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { ouvrir(); } }, 'Ouvrir BE+ Network comme un membre'))];
    if (!ad.charge) { adCharger(ctx); return tete.concat(E('p', {}, 'Chargement…')); }
    if (ad.err === 'sql') return tete.concat(E('div', { class: 'cba-card' }, E('strong', {}, 'Une étape à faire une seule fois (2 minutes)'),
      E('ol', { style: 'line-height:1.8;margin:.5rem 0 .8rem;padding-left:1.2rem' },
        E('li', {}, 'Ouvrez supabase.com, le projet Casa Besports, puis « SQL Editor » › « New query ».'),
        E('li', {}, 'Sur GitHub, ouvrez supabase/network.sql, cliquez « Copy raw file », collez tout dans Supabase.'),
        E('li', {}, 'Cliquez « Run ». « Success » s’affiche. (supabase/ecosysteme.sql doit avoir été lancé avant.)'),
        E('li', {}, 'Revenez ici et cliquez « Actualiser ».')),
      E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { ad.charge = false; ctx.render(); } }, 'Actualiser')));
    if (ad.err) return tete.concat(E('div', { class: 'cba-note' }, ad.err), E('button', { type: 'button', class: 'cba-btn', onclick: function () { ad.charge = false; ctx.render(); } }, 'Réessayer'));
    var nOpp = ad.opps.filter(function (o) { return o.statut === 'a_valider'; }).length, nSig = ad.signal.filter(function (s) { return !s.traite; }).length;
    var onglets = [['bord', 'Chiffres'], ['opps', 'Opportunités' + (nOpp ? ' (' + nOpp + ')' : '')], ['profils', 'Fiches et vérification'], ['relations', 'Mises en relation'], ['signal', 'Signalements' + (nSig ? ' (' + nSig + ')' : '')], ['reglages', 'Réglages']];
    var nav = E('div', { class: 'eco-ad-nav', role: 'tablist' }, onglets.map(function (o) { return E('button', { type: 'button', role: 'tab', 'aria-selected': ad.vue === o[0] ? 'true' : 'false', class: 'cba-btn sm' + (ad.vue === o[0] ? ' pri' : ''), onclick: function () { ad.vue = o[0]; ctx.render(); } }, o[1]); }),
      E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { ad.charge = false; ctx.render(); } }, '↻ Actualiser'));
    return tete.concat(nav, ({ bord: adBord, opps: adOpps, profils: adProfils, relations: adRelations, signal: adSignal, reglages: adReglages })[ad.vue](ctx));
  }
  function save(ctx, p, ok) { return ctx.db(p).then(function (r) { if (ok) ctx.toast(ok); adCharger(ctx); return r; }, function (e) { ctx.toast(msg(e)); throw e; }); }
  function tuiles(E, l) { return E('div', { class: 'eco-ad-tuiles' }, l.map(function (t) { return E('div', { class: 'eco-ad-tuile' }, E('span', {}, t[0]), E('b', {}, String(t[1])), t[2] ? E('small', {}, t[2]) : null); })); }
  function adBord(ctx) {
    var E = ctx.E, c = ad.chiffres || {}, rel = c.relations || {}, res = c.resultats || {}, opp = c.opp || {};
    var tot = Object.keys(rel).reduce(function (s, k) { return s + rel[k]; }, 0), acc = (rel.acceptee || 0) + (rel.close || 0);
    var abouties = Object.keys(res).filter(function (k) { return k !== 'en_cours' && k !== 'sans_suite'; }).reduce(function (s, k) { return s + res[k]; }, 0);
    var max = Math.max.apply(null, [1].concat((c.territoires || []).map(function (t) { return t.n; })));
    return [tuiles(E, [['Fiches réseau', c.profils || 0, (c.visibles || 0) + ' dans l’annuaire'], ['Vérifiées BE+', c.verifies || 0], ['Mineurs', c.mineurs || 0, 'protégés par défaut'],
        ['Opportunités publiées', opp.publiee || 0, (opp.a_valider || 0) + ' à valider'], ['Réponses', c.reponses || 0, (c.reponses_retenues || 0) + ' retenues ou en échange'],
        ['Mises en relation', tot, tot ? Math.round(100 * acc / tot) + ' % acceptées' : ''], ['Résultats obtenus', abouties, 'collaboration, mission, contrat…'],
        ['Valeur déclarée', eur(c.valeur_declaree), 'par les membres'], ['Au registre', c.au_registre || 0, 'intermédiations BE+'], ['Espaces actifs', c.espaces || 0, (c.messages_30j || 0) + ' messages en 30 j'], ['Signalements', c.signalements || 0, 'à traiter']]),
      E('h3', { class: 'eco-ad-s' }, 'Résultats des mises en relation'),
      E('div', {}, RESULTATS.map(function (r) { var n = res[r[0]] || 0; return E('div', { class: 'eco-ad-bar' }, E('span', {}, r[1]), E('i', { style: 'width:' + (acc ? Math.round(100 * n / acc) : 0) + '%' }), E('b', {}, String(n))); })),
      E('h3', { class: 'eco-ad-s' }, 'Fiches par territoire'),
      (c.territoires || []).length ? E('div', {}, c.territoires.map(function (t) { return E('div', { class: 'eco-ad-bar' }, E('span', {}, t.territoire), E('i', { style: 'width:' + Math.round(100 * t.n / max) + '%' }), E('b', {}, String(t.n))); })) : E('p', { class: 'cba-sub' }, 'Pas encore de fiche visible.')];
  }
  function adOpps(ctx) {
    var E = ctx.E, l = ad.opps.filter(function (o) { return !ad.fOpp || o.statut === ad.fOpp; });
    var filtre = E('div', { class: 'eco-ad-row' }, [['a_valider', 'À valider'], ['publiee', 'Publiées'], ['refusee', 'Non publiées'], ['pourvue', 'Pourvues'], ['close', 'Closes'], ['', 'Toutes']].map(function (f) {
      return E('button', { type: 'button', class: 'cba-btn sm' + (ad.fOpp === f[0] ? ' pri' : ''), onclick: function () { ad.fOpp = f[0]; ctx.render(); } }, f[1]);
    }));
    return [filtre, l.length ? E('div', {}, l.map(function (o) {
      return E('div', { class: 'cba-card' }, E('div', { class: 'eco-ad-mod-h' }, E('strong', {}, o.titre), E('span', { class: 'eco-ad-pill' }, ST_OPP[o.statut] || o.statut), o.sponsorise ? E('span', { class: 'eco-ad-pill eco-experimentation' }, 'Sponsorisé') : null),
        E('p', { class: 'cba-sub' }, [TYPE_OPP[o.type], o.ref, o.territoire, o.remuneration, o.date_limite ? 'jusqu’au ' + dateFr(o.date_limite) : '', o.mineurs_admis ? 'ouverte aux mineurs' : ''].filter(Boolean).join(' · ')),
        E('p', { style: 'white-space:pre-wrap' }, o.description), E('p', { class: 'cba-sub' }, (o.competences || []).concat(o.disciplines || []).join(', ')),
        E('div', { class: 'eco-ad-row' },
          o.statut !== 'publiee' ? E('button', { type: 'button', class: 'cba-btn sm pri', onclick: function () { save(ctx, function (c) { return c.from('be_net_opportunites').update({ statut: 'publiee' }).eq('id', o.id); }, 'Publiée : l’auteur et les profils correspondants sont prévenus.'); } }, 'Publier') : null,
          o.statut === 'a_valider' || o.statut === 'publiee' ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { var m = window.prompt('Motif communiqué à l’auteur (facultatif) :', ''); if (m === null) return; save(ctx, function (c) { return c.from('be_net_opportunites').update({ statut: 'refusee', motif_refus: txt(m, 500) || null }).eq('id', o.id); }, 'Non publiée'); } }, 'Refuser') : null,
          E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { save(ctx, function (c) { return c.from('be_net_opportunites').update({ sponsorise: !o.sponsorise }).eq('id', o.id); }, o.sponsorise ? 'Mention retirée' : 'Marquée « Sponsorisé »'); } }, o.sponsorise ? 'Retirer « Sponsorisé »' : 'Marquer « Sponsorisé »'),
          E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { if (window.confirm('Supprimer définitivement cette opportunité et ses réponses ?')) save(ctx, function (c) { return c.from('be_net_opportunites').delete().eq('id', o.id); }, 'Supprimée'); } }, 'Supprimer')));
    })) : E('p', { class: 'cba-sub' }, 'Rien ici.')];
  }
  function adProfils(ctx) {
    var E = ctx.E, q = norm(ad.q), l = ad.profils.filter(function (p) { return !q || norm([p.nom_affiche, p.titre, p.territoire].join(' ')).indexOf(q) >= 0; });
    return [E('div', { class: 'eco-ad-row' }, E('input', { class: 'cba-in', type: 'search', placeholder: 'Rechercher une fiche', value: ad.q, oninput: function (e) { ad.q = e.target.value; clearTimeout(ad.tq); ad.tq = setTimeout(ctx.render, 250); } })),
      E('p', { class: 'cba-sub' }, 'Vérifiez une fiche après contrôle d’un justificatif (licence, carte de presse, SIRET, diplôme). Pour un mineur, validez l’accord parental seulement après avoir reçu l’autorisation écrite d’un parent.'),
      E('div', { class: 'eco-ad-tw' }, E('table', { class: 'eco-ad-t' }, E('thead', {}, E('tr', {}, ['Fiche', 'Type', 'Annuaire', 'Mineur', 'Actions'].map(function (h) { return E('th', {}, h); }))),
        E('tbody', {}, l.slice(0, 300).map(function (p) {
          var acc = ad.accords[p.user_id];
          return E('tr', {}, E('td', {}, E('strong', {}, p.nom_affiche), p.verifie ? E('span', { class: 'eco-ad-pill eco-disponible' }, 'Vérifié') : null, E('br'), E('small', {}, [p.titre, p.territoire].filter(Boolean).join(' · '))),
            E('td', {}, TYPE_PROFIL[p.type_profil] || p.type_profil), E('td', {}, p.visible ? 'Oui' : 'Non'),
            E('td', {}, p.mineur ? (acc ? 'Oui, accord validé' : 'Oui, sans accord') : '—'),
            E('td', {}, E('div', { class: 'eco-ad-act' },
              E('button', { type: 'button', class: 'cba-btn sm' + (p.verifie ? '' : ' pri'), onclick: function () { save(ctx, function (c) { return c.from('be_net_profils').update({ verifie: !p.verifie }).eq('user_id', p.user_id); }, p.verifie ? 'Mention retirée' : 'Fiche vérifiée'); } }, p.verifie ? 'Retirer « Vérifié »' : 'Vérifier'),
              p.mineur ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { if (window.confirm(acc ? 'Retirer l’accord parental ? La fiche redevient privée.' : 'Confirmez-vous avoir reçu l’accord écrit d’un parent ?')) save(ctx, function (c) { return c.rpc('be_net_accord_parental', { p_user: p.user_id, p_accord: !acc }); }, acc ? 'Accord retiré' : 'Accord parental validé'); } }, acc ? 'Retirer l’accord' : 'Valider l’accord parental') : null)));
        }))))];
  }
  function adRelations(ctx) {
    var E = ctx.E, l = ad.relations;
    return [E('p', { class: 'cba-sub' }, 'Toutes les mises en relation, avec le résultat déclaré par les membres. « Inscrire au registre » crée la ligne correspondante dans l’onglet Registre (origine BE+ Network) ; la rémunération éventuelle se règle ensuite là-bas. Transfert, contrat sportif, crédit, assurance ou immobilier : cochez « réglementée », aucune rémunération ne sera possible sans validation juridique.'),
      E('div', { class: 'eco-ad-row' }, E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { exporterCsv(l); } }, 'Exporter (CSV)')),
      l.length ? E('div', { class: 'eco-ad-tw' }, E('table', { class: 'eco-ad-t' }, E('thead', {}, E('tr', {}, ['Réf.', 'Parties', 'Objet', 'État', 'Résultat', 'Valeur', 'Registre'].map(function (h) { return E('th', {}, h); }))),
        E('tbody', {}, l.slice(0, 500).map(function (r) {
          return E('tr', {}, E('td', {}, r.ref, E('br'), E('small', {}, dateFr(r.cree_le))), E('td', {}, r.demandeur + ' → ' + r.destinataire, r.opportunite ? E('small', {}, E('br'), r.opportunite) : null),
            E('td', {}, MOTIF[r.motif] || r.motif), E('td', {}, ST_REL[r.statut] || r.statut), E('td', {}, RESULTAT[r.resultat] || r.resultat, r.resultat_note ? E('small', {}, E('br'), r.resultat_note) : null),
            E('td', {}, r.valeur ? eur(r.valeur) : '—'),
            E('td', {}, r.intermediation_id ? 'Inscrite' : r.statut === 'envoyee' ? '—' : E('div', { class: 'eco-ad-act' },
              E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { save(ctx, function (c) { return c.rpc('be_net_vers_registre', { p_relation: r.id, p_reglementee: false }); }, 'Inscrite au registre'); } }, 'Inscrire au registre'),
              E('button', { type: 'button', class: 'cba-btn sm', title: 'Transfert, contrat sportif, crédit, assurance, immobilier', onclick: function () { save(ctx, function (c) { return c.rpc('be_net_vers_registre', { p_relation: r.id, p_reglementee: true }); }, 'Inscrite au registre (opération réglementée)'); } }, 'Inscrire (réglementée)'))));
        })))) : E('p', { class: 'cba-sub' }, 'Pas encore de mise en relation.')];
  }
  function exporterCsv(l) {
    var q = function (v) { v = v == null ? '' : String(v); if (/^[=+\-@]/.test(v)) v = "'" + v; return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var t = '\ufeff' + [['Référence', 'Date', 'Demandeur', 'Destinataire', 'Objet', 'État', 'Résultat', 'Valeur', 'Opportunité', 'Registre']].concat(l.map(function (r) {
      return [r.ref, (r.cree_le || '').slice(0, 10), r.demandeur, r.destinataire, MOTIF[r.motif] || r.motif, ST_REL[r.statut] || r.statut, RESULTAT[r.resultat] || r.resultat, r.valeur, r.opportunite || '', r.intermediation_id ? 'oui' : 'non'];
    })).map(function (x) { return x.map(q).join(';'); }).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv;charset=utf-8' })); a.download = 'be-network-mises-en-relation.csv'; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function adSignal(ctx) {
    var E = ctx.E, l = ad.signal;
    return [E('p', { class: 'cba-sub' }, 'Un message signalé rend son espace lisible par vous, et seulement celui-là. Les espaces où se trouve un mineur sont lisibles d’office (supervision).'),
      l.length ? E('div', {}, l.map(function (s) {
        var voir = E('div', {});
        return E('div', { class: 'cba-card' }, E('div', { class: 'eco-ad-mod-h' }, E('strong', {}, ({ message: 'Message', opportunite: 'Opportunité', profil: 'Fiche', relation: 'Demande de mise en relation' })[s.cible_type]), E('span', { class: 'eco-ad-pill' + (s.traite ? ' eco-disponible' : ' eco-experimentation') }, s.traite ? 'Traité' : 'À traiter')),
          E('p', {}, 'Motif : ' + s.motif), E('p', { class: 'cba-sub' }, dateFr(s.cree_le) + (s.decision ? ' · Décision : ' + s.decision : '')), voir,
          E('div', { class: 'eco-ad-row' },
            E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { voirCible(ctx, s, voir); } }, 'Voir l’élément signalé'),
            !s.traite ? E('button', { type: 'button', class: 'cba-btn sm pri', onclick: function () { var d = window.prompt('Décision prise (avertissement, retrait, fiche suspendue…) :', ''); if (d === null) return; save(ctx, function (c) { return c.from('be_net_signalements').update({ traite: true, decision: txt(d, 500) || 'Examiné' }).eq('id', s.id); }, 'Signalement traité'); } }, 'Marquer comme traité') : null));
      })) : E('p', { class: 'cba-sub' }, 'Aucun signalement.')];
  }
  function voirCible(ctx, s, box) {
    var E = ctx.E, t = { message: ['be_net_messages', 'id, texte, lien, cree_le, auteur_id'], opportunite: ['be_net_opportunites', 'titre, description, statut, auteur_id'], profil: ['be_net_profils', 'nom_affiche, titre, bio, visible'], relation: ['be_net_relations', 'ref, message, statut'] }[s.cible_type];
    ctx.db(function (c) { return c.from(t[0]).select(t[1]).eq(s.cible_type === 'profil' ? 'user_id' : 'id', s.cible_id).maybeSingle(); }).then(function (x) {
      box.innerHTML = ''; box.appendChild(E('pre', { style: 'white-space:pre-wrap;background:var(--surface-2,#f3f5f5);padding:.6rem;font:inherit' }, x ? Object.keys(x).map(function (k) { return k + ' : ' + (x[k] == null ? '' : typeof x[k] === 'object' ? JSON.stringify(x[k]) : x[k]); }).join('\n') : 'Élément supprimé.'));
      if (x && s.cible_type === 'message') box.appendChild(E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { if (window.confirm('Supprimer ce message ?')) save(ctx, function (c) { return c.from('be_net_messages').delete().eq('id', s.cible_id); }, 'Message supprimé'); } }, 'Supprimer le message'));
      if (x && s.cible_type === 'profil') box.appendChild(E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { if (window.confirm('Retirer cette fiche de l’annuaire ?')) save(ctx, function (c) { return c.from('be_net_profils').update({ visible: false, accepte_contacts: false }).eq('user_id', s.cible_id); }, 'Fiche retirée de l’annuaire'); } }, 'Retirer de l’annuaire'));
    }, function (e) { ctx.toast(msg(e)); });
  }
  function adReglages(ctx) {
    var E = ctx.E, E2 = eco(), m = (E2 && E2._etat.modules && E2._etat.modules.network) || {}, r = Object.assign({ moderation: true, demandes_jour: 15, opportunites_mois: 10 }, m.reglages || {});
    var d = { moderation: r.moderation !== false, demandes_jour: String(r.demandes_jour), opportunites_mois: String(r.opportunites_mois) };
    return [E('div', { class: 'cba-card' },
      E('p', { class: 'cba-sub' }, 'État actuel du module : ' + ((E2 && E2.ETATS[m.etat]) || m.etat || 'inconnu') + '. Il se change dans l’onglet « Modules » (Projet, Expérimentation, Liste d’attente, Disponible, Suspendu).'),
      E('label', { class: 'eco-ad-chip' }, E('input', { type: 'checkbox', checked: d.moderation ? true : null, onchange: function (e) { d.moderation = e.target.checked; } }), ' Relire chaque opportunité avant publication (conseillé)'),
      E('label', { class: 'eco-ad-l' }, 'Demandes de mise en relation par compte et par 24 h', E('input', { class: 'cba-in', type: 'number', min: '1', max: '100', value: d.demandes_jour, oninput: function (e) { d.demandes_jour = e.target.value; } })),
      E('label', { class: 'eco-ad-l' }, 'Opportunités publiées par compte et par 30 jours', E('input', { class: 'cba-in', type: 'number', min: '1', max: '100', value: d.opportunites_mois, oninput: function (e) { d.opportunites_mois = e.target.value; } })),
      E('div', { class: 'eco-ad-row' }, E('button', { type: 'button', class: 'cba-btn pri', onclick: function () {
        var nv = Object.assign({}, m.reglages || {}, { moderation: !!d.moderation, demandes_jour: Math.max(1, Math.min(100, parseInt(d.demandes_jour, 10) || 15)), opportunites_mois: Math.max(1, Math.min(100, parseInt(d.opportunites_mois, 10) || 10)) });
        save(ctx, function (c) { return c.from('be_modules').update({ reglages: nv }).eq('id', 'network'); }, 'Réglages enregistrés').then(function () { if (E2) E2.charger(true); });
      } }, 'Enregistrer'))),
      E('div', { class: 'cba-card' }, E('strong', {}, 'Ménage des données anciennes'),
        E('p', { class: 'cba-sub' }, 'Ferme les opportunités échues depuis 30 jours, efface les notifications lues de plus de 90 jours, clôt les demandes restées sans réponse 60 jours, archive les espaces sans message depuis 12 mois. Conseillé une fois par mois (conservation limitée, RGPD).'),
        E('button', { type: 'button', class: 'cba-btn', onclick: function () { save(ctx, function (c) { return c.rpc('be_net_menage'); }).then(function (x) { x = x || {}; ctx.toast('Ménage fait : ' + (x.opportunites || 0) + ' opportunités, ' + (x.alertes || 0) + ' notifications, ' + (x.demandes || 0) + ' demandes, ' + (x.espaces || 0) + ' espaces.'); }); } }, 'Lancer le ménage'))];
  }

  // ---------------------------------------------------------------- styles (charte BE+ : League Spartan, bleu de rade, soleil, herbe, bordures carrées)
  function injecterStyles() {
    if (document.getElementById('net-css')) return;
    var s = document.createElement('style'); s.id = 'net-css';
    s.textContent = [
      '#net{--n-rade:var(--rade,#10283a);--n-sun:var(--sun,#f2b33d);--n-herbe:var(--herbe,#2f6b4f);position:fixed;inset:0;z-index:9050;background:var(--bg,#e9efee);color:var(--text,#142b3b);display:flex;flex-direction:column;font-family:Inter,system-ui,sans-serif;font-size:15px;line-height:1.5}',
      '#net *{box-sizing:border-box;border-radius:0}',
      '.net-top{display:flex;align-items:center;gap:.8rem;background:var(--n-rade);color:#fff;padding:calc(.6rem + env(safe-area-inset-top,0px)) max(16px,env(safe-area-inset-right,0px)) .6rem max(16px,env(safe-area-inset-left,0px));border-bottom:3px solid var(--n-sun)}',
      '.net-brand{display:flex;flex-direction:column;flex:1;min-width:0}.net-brand b{font:800 20px/1.1 "League Spartan",sans-serif;text-transform:uppercase}',
      '.net-k{display:block;font:700 11.5px/1.2 "Barlow Condensed","League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.12em;color:var(--n-sun)}',
      '.net-top .eco-etat{font-size:11px;padding:.2rem .45rem;border:1px solid var(--n-sun);color:var(--n-sun);text-transform:uppercase;letter-spacing:.05em}@media(max-width:560px){.net-top .eco-etat{display:none}}',
      '.net-x{min-height:40px;padding:.4rem .8rem;border:1.5px solid rgba(255,255,255,.6);background:transparent;color:#fff;font:800 12.5px/1 "League Spartan",sans-serif;text-transform:uppercase;cursor:pointer}.net-x:hover,.net-x:focus-visible{background:#fff;color:var(--n-rade)}',
      '.net-tabs{display:flex;overflow-x:auto;background:var(--surface,#fff);border-bottom:1px solid var(--line,#d3dedc);padding:0 max(8px,env(safe-area-inset-left,0px));scrollbar-width:none}.net-tabs::-webkit-scrollbar{display:none}',
      '.net-tab{flex:none;display:inline-flex;align-items:center;gap:.35rem;min-height:46px;padding:.6rem .9rem;border:0;border-bottom:3px solid transparent;background:none;color:var(--muted,#587080);font:800 13px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.03em;cursor:pointer}.net-tab.is-on{color:var(--ink,#10283a);border-bottom-color:var(--n-sun)}',
      '.net-pastille{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 4px;background:var(--n-sun);color:#10283a;font:800 11px/1 "League Spartan",sans-serif;margin-left:.3rem}',
      '.net-main{flex:1;overflow:auto;-webkit-overflow-scrolling:touch}',
      '.net-wrap{max-width:1120px;margin:0 auto;padding:1.1rem max(16px,env(safe-area-inset-right,0px)) calc(3rem + env(safe-area-inset-bottom,0px)) max(16px,env(safe-area-inset-left,0px))}',
      '.net-col{display:flex;flex-direction:column;gap:1rem}.net-col-s{display:flex;flex-direction:column;gap:.35rem}',
      '.net-hero{background:radial-gradient(120% 90% at 50% 0%,#1d4561 0%,#10283a 55%,#0b1c29 100%);color:#fff;padding:1.3rem 1.1rem;border-bottom:3px solid var(--n-sun)}.net-hero p{color:#d6e2e7;max-width:62ch;margin:.3rem 0 .9rem}',
      '.net-h1{font:800 clamp(22px,4vw,30px)/1.1 "League Spartan",sans-serif;text-transform:uppercase;margin:.25rem 0}',
      '.net-h2{font:800 17px/1.2 "League Spartan",sans-serif;text-transform:uppercase;margin:0}.net-h3{font:800 16px/1.25 "League Spartan",sans-serif;margin:.3rem 0}',
      '.net-box{background:var(--surface,#fff);border:1px solid var(--line,#d3dedc);padding:1rem}.net-box-h{display:flex;justify-content:space-between;gap:.8rem;align-items:flex-start;margin-bottom:.6rem}',
      '.net-muted{color:var(--muted,#587080);font-size:13.5px;margin:.2rem 0 0}.net-d{font-size:12.5px}.net-aide{display:block;color:var(--muted,#587080);font-size:12.5px;margin-top:.2rem}',
      '.net-note{background:rgba(242,179,61,.16);border-left:3px solid var(--n-sun);padding:.55rem .7rem;font-size:13.5px;margin:.3rem 0}',
      '.net-vide{color:var(--muted,#587080);font-style:italic;margin:.2rem 0}',
      '.net-kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:1px;background:var(--line,#d3dedc);border:1px solid var(--line,#d3dedc)}.net-kpi-c{background:var(--surface,#fff);padding:.7rem .8rem;display:flex;flex-direction:column}',
      '.net-kpi-c span{font-size:11.5px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted,#587080)}.net-kpi-c b{font:800 24px/1.1 "League Spartan",sans-serif;color:var(--ink,#10283a)}',
      '.net-btn{display:inline-flex;align-items:center;justify-content:center;min-height:42px;padding:.5rem .95rem;border:2px solid var(--n-rade);background:var(--n-rade);color:#fff;font:800 13px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.03em;cursor:pointer}',
      '.net-btn:hover,.net-btn:focus-visible{background:#1d4561}.net-btn:disabled{opacity:.55;cursor:wait}.net-btn2{background:transparent;color:var(--ink,#10283a)}.net-btn2:hover,.net-btn2:focus-visible{background:rgba(16,40,58,.07)}',
      '.net-hero .net-btn:not(.net-btn-clair){background:var(--n-sun);border-color:var(--n-sun);color:#10283a}.net-hero .net-btn:not(.net-btn-clair):hover{background:#ffc75a}',
      '.net-btn-clair{border-color:#fff;color:#fff}.net-btn-clair:hover{background:rgba(255,255,255,.12)}.net-sm{min-height:36px;padding:.35rem .7rem;font-size:12px}.net-danger{border-color:#b3261e;color:#b3261e}',
      '.net-lnk{background:none;border:0;padding:.2rem 0;color:var(--ink,#10283a);text-decoration:underline;font:inherit;font-size:13px;cursor:pointer}',
      '.net-row{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;margin-top:.6rem}.net-2{display:grid;grid-template-columns:1fr 1fr;gap:.6rem}@media(max-width:600px){.net-2{grid-template-columns:1fr}}',
      '.net-lab{display:flex;flex-direction:column;gap:.25rem;margin:.45rem 0}.net-lbl{font:800 12px/1.2 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.05em;color:var(--ink,#10283a);margin-top:.4rem;display:block}',
      '.net-in{width:100%;min-height:42px;padding:.5rem .6rem;border:1.5px solid var(--line,#b9c8c6);background:var(--surface,#fff);color:inherit;font:inherit}.net-in:focus{outline:3px solid var(--n-sun);outline-offset:0;border-color:var(--n-rade)}.net-ta{min-height:90px;resize:vertical}',
      '.net-case{display:flex;align-items:center;gap:.45rem;min-height:36px;font-size:14px}.net-case input{width:20px;height:20px;flex:none}.net-case-b{align-self:end}',
      '.net-filtres{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:.2rem .7rem;align-items:end;margin-bottom:.8rem}.net-filtres .net-btn{margin:.45rem 0}',
      '.net-grille{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:.8rem}',
      '.net-carte{border:1px solid var(--line,#d3dedc);border-left:3px solid var(--n-rade);padding:.8rem .9rem;background:var(--surface,#fff)}.net-carte.is-focus{border-left-color:var(--n-sun);box-shadow:0 0 0 2px var(--n-sun)}',
      '.net-carte-h{display:flex;flex-wrap:wrap;gap:.3rem}.net-desc{white-space:pre-wrap;margin:.3rem 0;overflow-wrap:anywhere}',
      '.net-profil-h{display:flex;gap:.6rem;align-items:center}.net-ini{flex:none;width:42px;height:42px;display:flex;align-items:center;justify-content:center;background:var(--n-rade);color:var(--n-sun);font:800 15px/1 "League Spartan",sans-serif}',
      '.net-puces{display:flex;flex-wrap:wrap;gap:.3rem;margin:.35rem 0}.net-puce{display:inline-block;padding:.12rem .45rem;border:1px solid var(--line,#c4d2d0);font-size:12px;line-height:1.4;background:var(--surface,#fff)}',
      '.net-type{background:var(--n-rade);color:#fff;border-color:var(--n-rade);font-weight:700}.net-spons{background:var(--n-sun);color:#10283a;border-color:var(--n-sun);font-weight:700}.net-verif{background:var(--n-herbe);color:#fff;border-color:var(--n-herbe);font-weight:700}',
      '.net-habil{border-color:var(--n-herbe);color:var(--n-herbe);font-weight:700}.net-etat{border-color:var(--n-rade);font-weight:700}.net-puce-r{border-style:dashed}',
      '.net-st-a_valider{background:rgba(242,179,61,.25)}.net-st-publiee{background:var(--n-herbe);color:#fff}.net-st-refusee{border-color:#b3261e;color:#b3261e}',
      '.net-match{font-size:13px;color:var(--n-herbe);margin:.3rem 0}',
      '.net-list{list-style:none;margin:0;padding:0}.net-li{display:flex;gap:.6rem;align-items:flex-start;justify-content:space-between;padding:.6rem 0;border-top:1px solid var(--line,#e0e8e6)}.net-li:first-child{border-top:0}',
      '.net-li-col{flex-direction:column;align-items:stretch}.net-li-t{flex:1;min-width:0;overflow-wrap:anywhere}.net-li.is-new .net-alerte-t{font-weight:700}.net-li.is-new{border-left:3px solid var(--n-sun);padding-left:.5rem}',
      '.net-act{display:flex;flex-wrap:wrap;gap:.35rem;justify-content:flex-end}.net-act-g{justify-content:flex-start;align-items:center}',
      '.net-alerte{display:flex;flex-direction:column;align-items:flex-start;gap:.1rem;width:100%;background:none;border:0;padding:0;text-align:left;color:inherit;font:inherit;cursor:pointer}.net-alerte:hover .net-alerte-t{text-decoration:underline}',
      '.net-alerte-t{display:flex;flex-wrap:wrap;gap:.3rem;align-items:center}',
      '.net-reco{margin:.3rem 0;padding:.4rem .7rem;border-left:3px solid var(--n-sun);font-style:italic}.net-reco cite{display:block;font-style:normal;font-size:12.5px;color:var(--muted,#587080);margin-top:.2rem}',
      '.net-liens{margin:.4rem 0;padding-left:1.1rem}.net-ol{line-height:1.8;padding-left:1.2rem}.net-choix{display:flex;flex-direction:column}',
      '.net-espace{gap:.6rem}.net-esp-h{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center}.net-esp-t{flex:1;min-width:180px}',
      '.net-fil{background:var(--surface,#fff);border:1px solid var(--line,#d3dedc);padding:.8rem;min-height:240px;max-height:56vh;overflow:auto;display:flex;flex-direction:column;gap:.55rem}',
      '.net-msg{max-width:78%;align-self:flex-start;background:var(--bg,#e9efee);padding:.5rem .7rem;border-left:3px solid var(--n-rade)}.net-msg.is-moi{align-self:flex-end;background:rgba(242,179,61,.18);border-left:0;border-right:3px solid var(--n-sun)}',
      '.net-msg p{margin:.15rem 0;white-space:pre-wrap;overflow-wrap:anywhere}.net-msg-a{font-size:12px;color:var(--muted,#587080)}.net-msg-s{font-size:11.5px}',
      '.net-saisie{display:flex;flex-direction:column;gap:.4rem}',
      '.net-modal{position:fixed;inset:0;z-index:9150;background:rgba(16,40,58,.55);display:flex;align-items:flex-end;justify-content:center}@media(min-width:640px){.net-modal{align-items:center;padding:1rem}}',
      '.net-modal-c{background:var(--surface,#fff);color:var(--text,#142b3b);width:100%;max-width:640px;max-height:92vh;display:flex;flex-direction:column;border-top:3px solid var(--n-sun)}',
      '.net-modal-h{display:flex;justify-content:space-between;align-items:center;gap:.6rem;padding:.8rem 1rem;border-bottom:1px solid var(--line,#d3dedc)}.net-modal-b{padding:.6rem 1rem 1rem;overflow:auto}',
      '.net-modal-f{display:flex;flex-wrap:wrap;gap:.5rem;padding:.7rem 1rem calc(.7rem + env(safe-area-inset-bottom,0px));border-top:1px solid var(--line,#d3dedc)}.net-modal-pied{display:flex;justify-content:space-between;gap:.6rem;padding:.5rem 1rem;border-top:1px solid var(--line,#d3dedc)}',
      '.net-toast{position:fixed;left:50%;bottom:calc(1rem + env(safe-area-inset-bottom,0px));transform:translate(-50%,150%);background:var(--n-rade);color:#fff;padding:.65rem 1rem;border-left:3px solid var(--n-sun);z-index:9200;max-width:92vw;transition:transform .25s;font-size:14px}.net-toast.is-on{transform:translate(-50%,0)}',
      '#net :focus-visible{outline:3px solid var(--n-sun);outline-offset:2px}',
      '@media(prefers-reduced-motion:reduce){.net-toast{transition:none}}',
      '@media(max-width:600px){.net-filtres{grid-template-columns:1fr 1fr}.net-filtres>.net-lab:first-child,.net-filtres>.net-btn{grid-column:1/-1}.net-box{padding:.85rem}.net-box-h{flex-direction:column}.net-li{flex-wrap:wrap}.net-act{width:100%;justify-content:flex-start}.net-msg{max-width:92%}}'
    ].join('');
    document.head.appendChild(s);
  }
  injecterStyles();

  return {
    ouvrir: ouvrir, fermer: fermer,
    adVue: adVue, adCharger: function (ctx) { ad.charge = false; return adCharger(ctx); }, adEnAttente: adEnAttente,
    tags: tags, score: score, scoreOpp: scoreOpp, raisons: raisons, lienSur: lienSur
  };
})();
if (typeof window !== 'undefined') window.CasaNetwork = CasaNetwork;
if (typeof module !== 'undefined' && module.exports) module.exports = CasaNetwork;
