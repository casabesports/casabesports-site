/*!
 * Casa Besports — la rubrique « Jeux » de l'application (#/jeux)
 *
 *  1. Le quiz du bus : culture générale du sport international (football, basket, handball, volley, hockey),
 *     tiré au hasard par sport et par thème. Deux façons de jouer :
 *       - un seul téléphone qui tourne, chacun son tour (marche sans réseau) ;
 *       - chacun son téléphone, en réseau : mêmes questions en même temps, salle à code (Supabase Realtime).
 *     Chrono de 20 s facultatif, 10 points par bonne réponse + bonus de rapidité, podium final.
 *     Questions : contenus/quiz-sports.js, plus celles ajoutées dans Admin › Contenus › « Jeux : questions du quiz ».
 *  2. Devine le joueur : le parcours d'un joueur sur une carte (ses clubs numérotés dans l'ordre), à trouver en 5 essais,
 *     avec un indice après chaque erreur. Le joueur du jour (le même pour tous) ou une partie libre.
 *     Parcours : contenus/devine-joueurs.js. Fond de carte : contenus/carte-monde.js (Natural Earth, chargé à l'ouverture).
 *  3. Mes cartes : les points gagnés aux jeux débloquent les cartes des joueurs des clubs (albums des clubs).
 *     100 points = 1 carte, 500 points au plus par jour. Chaque question affiche sa discipline en grand.
 *  4. Cadeaux BE+ : pour un compte connecté, les points sont aussi comptés en ligne (supabase/recompenses.sql) ;
 *     tous les 10 000 points, un cadeau au choix (carte cadeau partenaire, offre, commerçant : contenus/recompenses.js).
 *
 * Réglages, prénoms et parties gardés sur l'appareil (localStorage « cb-jeux-v1 »). En réseau, seuls le prénom,
 * les questions et les réponses de la partie passent par le canal, rien n'est enregistré en ligne.
 * Guide : docs/JEUX.md
 */
var CasaJeux = (function () {
  'use strict';
  var KEY = 'cb-jeux-v1';
  var mem = (function () { try { var v = JSON.parse(localStorage.getItem(KEY) || '{}'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } })();
  ['devine'].forEach(function (k) { if (!mem[k] || typeof mem[k] !== 'object') mem[k] = {}; });
  function save() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} }

  var norm = function (t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim(); };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var isoDay = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var jour = function () { return isoDay(new Date()); };
  var veille = function (iso) { var d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() - 1); return isoDay(d); };
  // Tirage identique pour tout le monde le même jour (le joueur du jour de « Devine le joueur »)
  function hash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function melange(arr, r) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var x = a[i]; a[i] = a[j]; a[j] = x; } return a; }

  var app = null;
  function rafraichir() { if (app) app.setState({ jxT: Date.now() }); }
  function dire(t) { if (app && app.say) app.say(t); }
  function partager(texte) {
    try { if (navigator.share) { navigator.share({ text: texte }).catch(function () {}); return; } } catch (e) {}
    try { navigator.clipboard.writeText(texte).then(function () { dire('Résultat copié : collez-le où vous voulez'); }, function () { dire(texte); }); } catch (e) { dire(texte); }
  }
  // Petite vibration au toucher (téléphones qui le permettent) : bonne réponse = un tap, raté = deux
  function vibrer(ok) { try { if (navigator.vibrate && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) navigator.vibrate(ok ? 18 : [30, 50, 30]); } catch (e) {} }
  function adresse() { try { var u = window.CASA_SITE_URL; return (u && /^https?:/.test(u) ? u.replace(/\/$/, '') : location.origin) + '/#/jeux'; } catch (e) { return ''; } }

  /* ================= 1. Le quiz du bus : culture sport internationale ================= */
  // Deux façons de jouer : un seul téléphone qui tourne (chacun son tour), ou chacun son téléphone en réseau
  // (mêmes questions en même temps, salle à code, via Supabase Realtime ; voir « 3. En réseau »).
  var CHRONO = 20, MAX_JOUEURS = 10, NB_RESEAU = [5, 10, 15];
  var SPORTS = ['Football', 'Basket', 'Handball', 'Volley-ball', 'Hockey'];
  // La discipline de chaque question, bien visible pendant le jeu : pictogramme, nom, couleur
  var SPORT_INFO = { 'Football': ['⚽', 'is-foot'], 'Basket': ['🏀', 'is-basket'], 'Handball': ['🤾', 'is-hand'], 'Volley-ball': ['🏐', 'is-volley'], 'Hockey': ['🏒', 'is-hockey'] };
  function sportNorm(x) {
    var n = norm(x); if (!n) return '';
    if (/foot/.test(n)) return 'Football'; if (/basket/.test(n)) return 'Basket'; if (/hand/.test(n)) return 'Handball'; if (/volley/.test(n)) return 'Volley-ball'; if (/hockey/.test(n)) return 'Hockey';
    return String(x).trim().slice(0, 30);
  }
  function badgeSport(sport) {
    var inf = SPORT_INFO[sport] || ['🏟️', 'is-autre'];
    return { sport: sport || 'Culture sport', sportIc: inf[0], sportCls: inf[1], hasSport: true };
  }
  var reglages = (function () {
    var r = mem.quizReg || {};
    return { mode: r.mode === 'reseau' ? 'reseau' : 'tour', sport: SPORTS.indexOf(r.sport) >= 0 ? r.sport : '', themes: Array.isArray(r.themes) ? r.themes : [],
      joueurs: Array.isArray(r.joueurs) ? r.joueurs.slice(0, MAX_JOUEURS) : [], parJoueur: [3, 5, 10].indexOf(r.parJoueur) >= 0 ? r.parJoueur : 5,
      nbReseau: NB_RESEAU.indexOf(r.nbReseau) >= 0 ? r.nbReseau : 10, chrono: r.chrono !== false, prenom: String(r.prenom || '').slice(0, 20),
      devineMode: r.devineMode === 'libre' ? 'libre' : 'jour' };
  })();
  function garderReglages() { mem.quizReg = reglages; save(); }
  if (!Array.isArray(mem.vus)) mem.vus = [];
  var partie = null, minuteur = null;
  function themes() { var t = Array.isArray(window.CASA_QUIZ_FOOT_THEMES) ? window.CASA_QUIZ_FOOT_THEMES.slice() : []; if (questionsRedaction().length) t.push({ id: 'redaction', sport: '', label: 'Questions de la rédaction' }); return t; }
  function sportDe(themeId) { return (themes().find(function (t) { return t.id === themeId; }) || {}).sport || ''; }
  function questionsRedaction() {
    return (Array.isArray(window.CASA_QUIZ) ? window.CASA_QUIZ : []).filter(function (q) { return q && q.actif !== false && q.question && q.bonne && (q.faux1 || q.faux2 || q.faux3); })
      .map(function (q, i) { return { id: 'r-' + (q.id || i), theme: 'redaction', sport: sportNorm(q.sport), q: q.question, bonne: q.bonne, faux: [q.faux1, q.faux2, q.faux3].filter(Boolean), why: q.explication || '' }; });
  }
  function banque() {
    return (Array.isArray(window.CASA_QUIZ_FOOT) ? window.CASA_QUIZ_FOOT : []).filter(function (x) { return Array.isArray(x) && x[1] && x[2]; })
      .map(function (x) { return { id: 'f-' + hash(x[1]).toString(36), theme: x[0], q: x[1], bonne: x[2], faux: [x[3], x[4], x[5]].filter(Boolean), why: x[6] || '' }; })
      .concat(questionsRedaction());
  }
  // Les questions retenues par les réglages (sport, thèmes)
  function selection() {
    var sp = reglages.sport, choix = reglages.themes;
    return banque().filter(function (q) {
      if (choix.length) return choix.indexOf(q.theme) >= 0;
      return !sp || sportDe(q.theme) === sp || (q.theme === 'redaction');
    });
  }
  // Tirage : d'abord les questions pas encore vues sur cet appareil, puis les autres
  function tirer(n) {
    var r = Math.random, vus = {}; mem.vus.forEach(function (id) { vus[id] = 1; });
    var pool = selection();
    var neuves = melange(pool.filter(function (q) { return !vus[q.id]; }), r), deja = melange(pool.filter(function (q) { return vus[q.id]; }), r);
    return neuves.concat(deja).slice(0, Math.min(n, pool.length)).map(function (q) { return Object.assign({}, q, { options: melange([q.bonne].concat(q.faux), r) }); });
  }
  function marquerVue(id) { mem.vus = mem.vus.filter(function (x) { return x !== id; }).concat([id]).slice(-600); save(); }
  function sportQ(q) { return (q && (q.sport || sportDe(q.theme))) || ''; }
  function themeLabel(id) { var t = themes().find(function (x) { return x.id === id; }); return t ? t.label : ''; }
  function pointsPour(ms) { var reste = Math.max(0, CHRONO - Math.floor(ms / 1000)); return reglages.chrono ? 10 + Math.round(reste / 2) : 10; }

  function arreterMinuteur() { if (minuteur) { clearInterval(minuteur); minuteur = null; } }
  function lancerMinuteur() {
    arreterMinuteur(); if (!reglages.chrono) return;
    minuteur = setInterval(function () {
      if (!partie || partie.fini || partie.reponse != null) return;
      if (!app || app.state.view !== 'jeux') return;
      if (Date.now() - partie.debut >= CHRONO * 1000) repondre('__temps'); else rafraichir();
    }, 1000);
  }
  // Remonte au début du jeu (barre « Quitter » en partie, sinon les onglets), après le nouvel affichage
  function versLeJeu(toujours) {
    setTimeout(function () { try { var el = document.querySelector('.jx-fbar') || document.querySelector('.jx-tabs'); if (el && (toujours || el.getBoundingClientRect().top < 60)) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }, 30);
  }
  function demarrer() {
    var joueurs = reglages.joueurs.length ? reglages.joueurs : ['Vous'];
    var qs = tirer(joueurs.length * reglages.parJoueur);
    if (!qs.length) { dire('Aucune question avec ces réglages.'); return; }
    partie = { id: 'q' + Date.now().toString(36), credit: null, qs: qs, tour: 0, reponse: null, debut: Date.now(), fini: false, solo: !reglages.joueurs.length, joueurs: joueurs.map(function (nom) { return { nom: nom, pts: 0, bonnes: 0, rep: 0 }; }) };
    lancerMinuteur(); rafraichir(); versLeJeu(true);
  }
  function joueurCourant() { return partie.joueurs[partie.tour % partie.joueurs.length]; }
  function repondre(o) {
    if (!partie || partie.fini || partie.reponse != null) return;
    var q = partie.qs[partie.tour], j = joueurCourant();
    partie.reponse = o; j.rep++;
    if (o === q.bonne) { j.bonnes++; j.pts += pointsPour(Date.now() - partie.debut); }
    if (o !== '__temps') vibrer(o === q.bonne);
    marquerVue(q.id); rafraichir();
  }
  function suivant() {
    if (!partie) return;
    partie.tour++; partie.reponse = null; partie.debut = Date.now();
    if (partie.tour >= partie.qs.length) { partie.fini = true; arreterMinuteur(); if (partie.solo) recupererTour(partie.joueurs[0]); }
    rafraichir(); versLeJeu();
  }
  function quitter() { partie = null; arreterMinuteur(); rafraichir(); }
  function ajouterJoueur(nom) {
    nom = String(nom || '').trim().replace(/\s+/g, ' ').slice(0, 20); if (!nom) return;
    if (reglages.joueurs.length >= MAX_JOUEURS) { dire(MAX_JOUEURS + ' joueurs au maximum.'); return; }
    if (reglages.joueurs.some(function (x) { return norm(x) === norm(nom); })) { dire(nom + ' est déjà dans la partie.'); return; }
    reglages.joueurs.push(nom); garderReglages(); app.setState({ jxNom: '' });
  }
  // Fin de partie sur un téléphone : les points du propriétaire du téléphone vont à ses cartes joueurs (une fois par partie)
  function recupererTour(j) {
    if (!partie || !partie.fini || partie.credit) return;
    var g = crediter(j.pts, partie.id);
    partie.credit = { nom: j.nom, pts: g.pts, plafond: g.plafond };
    rafraichir();
  }
  var MEDAILLES = ['🥇', '🥈', '🥉'];
  function podium(joueurs) {
    return joueurs.slice().sort(function (a, b) { return b.pts - a.pts || b.bonnes - a.bonnes; });
  }
  function textePartage(cl) { return 'Quiz du bus BE+\n' + cl.map(function (j, i) { return (MEDAILLES[i] || (i + 1) + '.') + ' ' + j.nom + ' : ' + j.pts + ' pts (' + j.bonnes + '/' + j.rep + ')'; }).join('\n') + '\n' + adresse(); }

  // Réglages communs aux deux modes : sport, thèmes, chrono
  function valsReglages(s) {
    var th = themes(), tout = banque(), compte = {};
    tout.forEach(function (q) { compte[q.theme] = (compte[q.theme] || 0) + 1; });
    var parSport = {}; tout.forEach(function (q) { var sp = sportDe(q.theme); if (sp) parSport[sp] = (parSport[sp] || 0) + 1; });
    var sp = reglages.sport;
    var thVisibles = th.filter(function (t) { return compte[t.id] && (sp ? t.sport === sp : false); });
    if (!sp && compte.redaction) thVisibles = th.filter(function (t) { return t.id === 'redaction'; });
    return {
      sports: [{ id: '', label: 'Tous les sports', n: tout.length }].concat(SPORTS.map(function (x) { return { id: x, label: x, n: parSport[x] || 0 }; })).filter(function (x) { return x.n > 0; }).map(function (x) {
        var on = reglages.sport === x.id;
        return { label: (SPORT_INFO[x.id] ? SPORT_INFO[x.id][0] + ' ' : '') + x.label, n: String(x.n), cls: on ? 'is-on' : '', sel: on ? 'true' : 'false', pick: function () { reglages.sport = x.id; reglages.themes = []; garderReglages(); rafraichir(); } };
      }),
      hasThemes: thVisibles.length > 0,
      themes: (sp && thVisibles.length > 1 ? [{ id: '', label: 'Tout ' + (sp === 'Football' ? 'le foot' : sp === 'Hockey' ? 'le hockey' : sp === 'Handball' ? 'le hand' : sp === 'Basket' ? 'le basket' : 'le volley'), n: thVisibles.reduce(function (a, t) { return a + compte[t.id]; }, 0) }] : []).concat(thVisibles.map(function (t) { return { id: t.id, label: t.label, n: compte[t.id] }; })).map(function (t) {
        var on = t.id ? reglages.themes.indexOf(t.id) >= 0 : !reglages.themes.length;
        return { label: t.label, n: String(t.n), cls: on ? 'is-on' : '', sel: on ? 'true' : 'false', pick: function () {
          if (!t.id) reglages.themes = []; else if (on) reglages.themes = reglages.themes.filter(function (x) { return x !== t.id; }); else reglages.themes = reglages.themes.concat([t.id]);
          garderReglages(); rafraichir(); } };
      }),
      dispo: String(selection().length),
      chrono: reglages.chrono, chronoLabel: reglages.chrono ? 'Chrono ' + CHRONO + ' s : activé' : 'Chrono : désactivé', chronoPressed: reglages.chrono ? 'true' : 'false',
      basculerChrono: function () { reglages.chrono = !reglages.chrono; garderReglages(); rafraichir(); },
      modes: [['tour', 'Un téléphone', 'On se le passe, chacun son tour'], ['reseau', 'Chacun son téléphone', 'Tous en même temps, mêmes questions']].map(function (m) {
        var on = reglages.mode === m[0];
        return { label: m[1], sub: m[2], cls: on ? 'is-on' : '', sel: on ? 'true' : 'false', pick: function () { reglages.mode = m[0]; garderReglages(); rafraichir(); } };
      }),
      modeTour: reglages.mode === 'tour', modeReseau: reglages.mode === 'reseau'
    };
  }

  function valsQuiz(s) {
    if (!partie) {
      var nbJ = reglages.joueurs.length, R = valsReglages(s);
      return Object.assign(R, {
        reglage: true, enJeu: false, fini: false,
        joueurs: reglages.joueurs.map(function (nom, i) { return { nom: nom, retirer: function () { reglages.joueurs.splice(i, 1); garderReglages(); rafraichir(); }, aria: 'Retirer ' + nom }; }),
        hasJoueurs: nbJ > 0,
        nom: s.jxNom || '', onNom: function (e) { app.setState({ jxNom: e.target.value }); },
        onTouche: function (e) { if (e && e.key === 'Enter') { e.preventDefault(); ajouterJoueur(e.target.value); } },
        ajouter: function () { ajouterJoueur(s.jxNom); },
        nbs: [3, 5, 10].map(function (n) { var on = reglages.parJoueur === n; return { label: String(n), cls: on ? 'is-on' : '', sel: on ? 'true' : 'false', pick: function () { reglages.parJoueur = n; garderReglages(); rafraichir(); } }; }),
        nbLabel: nbJ > 1 ? 'Questions par joueur' : 'Nombre de questions',
        resume: (nbJ > 1 ? nbJ + ' joueurs · ' + nbJ * reglages.parJoueur + ' questions, chacun son tour' : nbJ === 1 ? reglages.joueurs[0] + ' · ' + reglages.parJoueur + ' questions' : 'En solo · ' + reglages.parJoueur + ' questions'),
        lancer: demarrer
      });
    }
    var classement = podium(partie.joueurs);
    if (partie.fini) {
      var meilleur = classement[0];
      return {
        reglage: false, enJeu: false, fini: true, solo: partie.solo, multi: !partie.solo,
        titre: partie.solo ? meilleur.bonnes + ' bonne' + (meilleur.bonnes > 1 ? 's' : '') + ' réponse' + (meilleur.bonnes > 1 ? 's' : '') + ' sur ' + meilleur.rep : meilleur.nom + ' gagne !',
        sous: partie.solo ? meilleur.pts + ' points' : 'avec ' + meilleur.pts + ' points',
        podium: classement.map(function (j, i) { return { rang: MEDAILLES[i] || String(i + 1), nom: j.nom, pts: String(j.pts), detail: j.bonnes + '/' + j.rep, cls: i === 0 ? 'is-top' : '',
          cMoi: !partie.solo && !partie.credit, cMoiCls: !partie.solo && !partie.credit ? 'has-moi' : '', moi: function () { recupererTour(j); }, moiAria: 'C’est moi, ' + j.nom + ' : récupérer mes points' }; }),
        demandeMoi: !partie.solo && !partie.credit,
        gain: partie.credit ? texteGain(partie.credit.pts, partie.credit.plafond, partie.solo ? '' : partie.credit.nom) : '', hasGain: !!partie.credit, voirCartes: voirCartes,
        rejouer: demarrer, reglages: quitter, partager: function () { partager(textePartage(classement)); }
      };
    }
    var q = partie.qs[partie.tour], j = joueurCourant(), rep = partie.reponse, repondu = rep != null;
    var ecoule = Math.min(CHRONO, (Date.now() - partie.debut) / 1000), reste = Math.max(0, Math.ceil(CHRONO - ecoule));
    var prochain = partie.joueurs[(partie.tour + 1) % partie.joueurs.length];
    var dernier = partie.tour >= partie.qs.length - 1;
    return {
      reglage: false, enJeu: true, fini: false, solo: partie.solo, multi: !partie.solo,
      tourDe: j.nom, num: 'Question ' + (partie.tour + 1) + ' / ' + partie.qs.length, theme: themeLabel(q.theme), q: q.q,
      sport: badgeSport(sportQ(q)),
      chrono: reglages.chrono && !repondu, reste: String(reste), chronoPct: Math.round((CHRONO - ecoule) / CHRONO * 100) + '%', urgent: reste <= 5 ? 'is-urgent' : '',
      options: q.options.map(function (o) {
        var juste = o === q.bonne, choisi = rep === o;
        return { label: o, cls: repondu ? (juste ? 'is-juste' : choisi ? 'is-faux' : 'is-off') : '', dis: repondu ? 'true' : 'false', pick: function () { repondre(o); } };
      }),
      repondu: repondu, verdict: !repondu ? '' : rep === q.bonne ? 'Bonne réponse' + (partie.solo ? '' : ', ' + j.nom) + ' !' : rep === '__temps' ? 'Temps écoulé : c’était « ' + q.bonne + ' »' : 'Raté : c’était « ' + q.bonne + ' »',
      verdictCls: repondu && rep === q.bonne ? 'is-juste' : 'is-faux', why: repondu ? q.why : '', hasWhy: repondu && !!q.why,
      suivant: suivant, suivantLabel: dernier ? 'Voir le classement' : partie.solo ? 'Question suivante' : 'Au tour de ' + prochain.nom,
      scores: classement.map(function (x) { return { nom: x.nom, pts: String(x.pts), cls: x === j ? 'is-on' : '' }; }),
      quitter: quitter
    };
  }

  /* ================= 3. En réseau : chacun son téléphone, mêmes questions en même temps ================= */
  // L'organisateur crée une salle (code de 4 caractères) ; les autres la rejoignent avec le code.
  // Le téléphone de l'organisateur fait l'arbitre : il envoie les questions, reçoit les réponses, compte les points
  // et renvoie l'état de la partie à tous. Transport : Supabase Realtime (canal « broadcast », sans table ni SQL).
  // Sans Supabase (ou avec ?jeux=local), les onglets d'un même navigateur se parlent (BroadcastChannel) : utile pour tester.
  // Identifiant de joueur propre à l'onglet (sessionStorage) : survit à un rechargement, distinct entre deux onglets
  var MOI = (function () {
    var id = ''; try { id = sessionStorage.getItem('cb-jeux-id') || ''; } catch (e) {}
    if (!id) { id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); try { sessionStorage.setItem('cb-jeux-id', id); } catch (e) {} }
    return id;
  })(), CODE_CAR = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  var net = null;
  function nouveauCode() { var c = ''; for (var i = 0; i < 4; i++) c += CODE_CAR.charAt(Math.floor(Math.random() * CODE_CAR.length)); return c; }
  function ouvrirCanal(code, recevoir, statut, prefixe) {
    var nom = (prefixe || 'casa-quiz-') + code.toLowerCase(), A = window.CasaAuth;
    var local = !(A && A.on && A.client) || /jeux=local/.test(String(location.search) + String(location.hash));
    if (local) {
      if (typeof BroadcastChannel === 'undefined') { setTimeout(function () { statut('err'); }, 0); return { envoyer: function () {}, fermer: function () {} }; }
      var bc = new BroadcastChannel(nom); bc.onmessage = function (e) { recevoir(e.data); }; setTimeout(function () { statut('ok'); }, 0);
      return { envoyer: function (m) { try { bc.postMessage(m); } catch (e) {} }, fermer: function () { try { bc.close(); } catch (e) {} } };
    }
    var ch = null, pret = false, file = [], ferme = false;
    function envoyer(m) { if (!pret) { file.push(m); return; } try { ch.send({ type: 'broadcast', event: 'm', payload: m }); } catch (e) {} }
    Promise.resolve(A.client()).then(function (c) {
      if (ferme) return;
      ch = c.channel(nom, { config: { broadcast: { self: false, ack: false } } });
      ch.on('broadcast', { event: 'm' }, function (x) { recevoir(x && x.payload); });
      ch.subscribe(function (st) {
        if (st === 'SUBSCRIBED') { pret = true; file.splice(0).forEach(envoyer); statut('ok'); }
        else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') statut('err');
      });
    }).catch(function () { statut('err'); });
    return { envoyer: envoyer, fermer: function () { ferme = true; try { if (ch) ch.unsubscribe(); } catch (e) {} } };
  }
  function prenomReseau() { return String(reglages.prenom || '').trim().replace(/\s+/g, ' ').slice(0, 20); }
  function fermerNet(silencieux) {
    if (!net) return;
    clearInterval(net.battement); clearInterval(net.tic); clearTimeout(net.attente);
    if (net.role === 'hote' && !silencieux) net.canal.envoyer({ t: 'fin-hote' });
    if (net.role === 'invite' && !silencieux) net.canal.envoyer({ t: 'part', id: MOI });
    setTimeout(function (c) { c.fermer(); }.bind(null, net.canal), 300);
    net = null; rafraichir();
  }
  function statutNet(st) { if (!net) return; net.statut = st; rafraichir(); }

  // ----- côté organisateur -----
  function etatPublic() {
    var e = net.etat, q = e.i >= 0 && e.i < net.qs.length ? net.qs[e.i] : null;
    var m = { t: 'etat', phase: e.phase, joueurs: e.joueurs, i: e.i, total: net.qs.length, chrono: net.chrono, repondus: Object.keys(net.reponses) };
    m.pid = net.pid;
    if (q && (e.phase === 'q' || e.phase === 'rev')) m.q = { q: q.q, options: q.options, theme: themeLabel(q.theme), sport: sportQ(q) };
    if (e.phase === 'q' && net.chrono) m.restant = Math.max(0, CHRONO * 1000 - (Date.now() - net.debut));
    if (e.phase === 'rev') { m.rev = { bonne: q.bonne, why: q.why, choix: {} }; Object.keys(net.reponses).forEach(function (id) { m.rev.choix[id] = net.reponses[id].o; }); }
    return m;
  }
  function diffuser() { if (!net || net.role !== 'hote') return; net.canal.envoyer(etatPublic()); rafraichir(); }
  function creerSalle() {
    var nom = prenomReseau(); if (!nom) { dire('Écrivez d’abord votre prénom.'); return; }
    var qs = tirer(reglages.nbReseau); if (!qs.length) { dire('Aucune question avec ces réglages.'); return; }
    net = { role: 'hote', code: nouveauCode(), pid: Date.now().toString(36), statut: 'connexion', qs: qs, chrono: reglages.chrono, reponses: {}, debut: 0,
      etat: { phase: 'salle', i: -1, joueurs: [{ id: MOI, nom: nom, pts: 0, bonnes: 0, rep: 0 }] } };
    net.canal = ouvrirCanal(net.code, recuHote, statutNet);
    net.battement = setInterval(diffuser, 2500);
    net.tic = setInterval(function () {
      if (!net || net.etat.phase !== 'q') return;
      if (net.chrono && Date.now() - net.debut >= CHRONO * 1000) reveler(); else if (app && app.state.view === 'jeux') rafraichir();
    }, 1000);
    rafraichir(); versLeJeu();
  }
  function recuHote(m) {
    if (!net || !m || !m.t) return;
    var e = net.etat;
    if (m.t === 'rejoint' && m.id && m.nom) {
      var j = e.joueurs.find(function (x) { return x.id === m.id; });
      if (j) j.nom = String(m.nom).slice(0, 20);
      else if (e.joueurs.length < 30) e.joueurs.push({ id: m.id, nom: String(m.nom).slice(0, 20), pts: 0, bonnes: 0, rep: 0 });
      diffuser();
    } else if (m.t === 'part' && m.id && m.id !== MOI) {
      e.joueurs = e.joueurs.filter(function (x) { return x.id !== m.id; }); delete net.reponses[m.id]; diffuser(); verifierTous();
    } else if (m.t === 'reponse' && e.phase === 'q' && m.i === e.i) enregistrer(m.id, m.o);
  }
  function enregistrer(id, o) {
    if (!net || net.etat.phase !== 'q' || net.reponses[id] || !net.etat.joueurs.some(function (x) { return x.id === id; })) return;
    net.reponses[id] = { o: o, ms: Date.now() - net.debut };
    diffuser(); verifierTous();
  }
  function verifierTous() { if (net && net.etat.phase === 'q' && net.etat.joueurs.every(function (x) { return net.reponses[x.id]; })) reveler(); }
  function reveler() {
    var e = net.etat, q = net.qs[e.i]; if (e.phase !== 'q') return;
    e.joueurs.forEach(function (j) { var r = net.reponses[j.id]; if (!r) return; j.rep++; if (r.o === q.bonne) { j.bonnes++; j.pts += pointsPour(r.ms); } });
    marquerVue(q.id); e.phase = 'rev'; diffuser();
  }
  function questionSuivante() {
    var e = net.etat; e.i++; net.reponses = {}; net.debut = Date.now();
    e.phase = e.i >= net.qs.length ? 'fin' : 'q';
    if (e.phase === 'fin') { var moi = e.joueurs.find(function (x) { return x.id === MOI; }); if (moi) net.credit = crediter(moi.pts, net.code + ':' + net.pid + ':' + MOI); }
    diffuser(); versLeJeu();
  }
  function rejouerSalle() {
    var qs = tirer(reglages.nbReseau); if (!qs.length) return;
    net.qs = qs; net.reponses = {}; net.etat.i = -1; net.etat.phase = 'salle'; net.pid = Date.now().toString(36); net.credit = null;
    net.etat.joueurs.forEach(function (j) { j.pts = 0; j.bonnes = 0; j.rep = 0; });
    diffuser();
  }

  // ----- côté invité -----
  function rejoindreSalle(code) {
    var nom = prenomReseau(); if (!nom) { dire('Écrivez d’abord votre prénom.'); return; }
    code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    if (code.length !== 4) { dire('Le code de la partie a 4 caractères.'); return; }
    net = { role: 'invite', code: code, statut: 'connexion', etat: null, fin: 0, maRep: null, introuvable: false };
    net.canal = ouvrirCanal(code, recuInvite, statutNet);
    var dire_bonjour = function () { if (net && net.role === 'invite' && (!net.etat || !net.etat.joueurs.some(function (x) { return x.id === MOI; }))) net.canal.envoyer({ t: 'rejoint', id: MOI, nom: nom }); };
    dire_bonjour(); net.battement = setInterval(dire_bonjour, 2500);
    net.attente = setTimeout(function () { if (net && net.role === 'invite' && !net.etat) { net.introuvable = true; rafraichir(); } }, 9000);
    net.tic = setInterval(function () { if (net && net.etat && net.etat.phase === 'q' && net.etat.chrono && app && app.state.view === 'jeux') rafraichir(); }, 1000);
    rafraichir(); versLeJeu();
  }
  function recuInvite(m) {
    if (!net || !m) return;
    if (m.t === 'fin-hote') { net.ferme = true; rafraichir(); return; }
    if (m.t !== 'etat') return;
    var avant = net.etat;
    if (!avant || avant.i !== m.i || avant.phase !== m.phase) { if (!avant || avant.i !== m.i) net.maRep = null; if (m.phase === 'q') versLeJeu(); }
    if (m.phase === 'q' && m.restant != null && (!avant || avant.i !== m.i || avant.phase !== 'q')) net.fin = Date.now() + m.restant;
    if (m.phase === 'fin' && m.pid && (!avant || avant.phase !== 'fin')) {
      var moi = (m.joueurs || []).find(function (x) { return x.id === MOI; });
      if (moi) net.credit = crediter(moi.pts, net.code + ':' + m.pid + ':' + MOI);
    }
    if (m.phase !== 'fin') net.credit = null;
    net.etat = m; net.introuvable = false; rafraichir();
  }
  function repondreReseau(o) {
    if (!net || !net.etat || net.etat.phase !== 'q') return;
    if (net.role === 'hote') { enregistrer(MOI, o); return; }
    if (net.maRep) return;
    net.maRep = { i: net.etat.i, o: o }; net.canal.envoyer({ t: 'reponse', id: MOI, i: net.etat.i, o: o }); rafraichir();
  }

  function valsReseau(s) {
    if (!net) {
      return {
        actif: false, prenom: reglages.prenom, onPrenom: function (e) { reglages.prenom = String(e.target.value || '').slice(0, 20); garderReglages(); rafraichir(); },
        nbs: NB_RESEAU.map(function (n) { var on = reglages.nbReseau === n; return { label: String(n), cls: on ? 'is-on' : '', sel: on ? 'true' : 'false', pick: function () { reglages.nbReseau = n; garderReglages(); rafraichir(); } }; }),
        creer: creerSalle,
        code: s.jxCode || '', onCode: function (e) { app.setState({ jxCode: String(e.target.value || '').toUpperCase().slice(0, 4) }); },
        onToucheCode: function (e) { if (e && e.key === 'Enter') { e.preventDefault(); rejoindreSalle(e.target.value); } },
        rejoindre: function () { rejoindreSalle(s.jxCode); }
      };
    }
    var hote = net.role === 'hote', e = hote ? etatPublic() : net.etat;
    var base = { actif: true, hote: hote, invite: !hote, code: net.code, quitter: function () { fermerNet(false); },
      connexion: net.statut === 'connexion' || (!hote && !e && !net.introuvable), erreur: net.statut === 'err', introuvable: !hote && net.introuvable && !e, ferme: !!net.ferme,
      salle: false, question: false, revele: false, fin: false };
    if (base.erreur || base.ferme || !e) return base;
    var joueurs = e.joueurs || [], cl = podium(joueurs), monRep = hote ? (net.reponses[MOI] && net.reponses[MOI].o) : (net.maRep && net.maRep.i === e.i ? net.maRep.o : null);
    var dejaLa = joueurs.some(function (x) { return x.id === MOI; });
    base.connexion = false;
    base.joueurs = joueurs.map(function (j) { var a = (e.repondus || []).indexOf(j.id) >= 0; return { nom: j.nom + (j.id === MOI ? ' (vous)' : ''), pts: String(j.pts), cls: (j.id === MOI ? 'is-moi ' : '') + (e.phase === 'q' && a ? 'is-ok' : ''), etat: e.phase === 'q' ? (a ? '✓' : '…') : '' }; });
    base.nbJoueurs = joueurs.length + ' joueur' + (joueurs.length > 1 ? 's' : '');
    if (e.phase === 'salle') {
      base.salle = true; base.attente = !dejaLa ? 'Connexion à la partie…' : 'En attente du lancement par l’organisateur…';
      base.lancer = function () { if (net.etat.joueurs.length < 1) return; questionSuivante(); };
      base.lancerLabel = joueurs.length > 1 ? 'Lancer la partie (' + joueurs.length + ' joueurs)' : 'Lancer quand tout le monde est là';
      base.total = String(e.total) + ' questions';
      return base;
    }
    if (e.phase === 'fin') {
      var best = cl[0] || { nom: '', pts: 0 };
      base.fin = true; base.titre = best.nom + (best.id === MOI ? ' (vous)' : '') + ' gagne !'; base.sous = 'avec ' + best.pts + ' points';
      base.podium = cl.map(function (j, i) { return { rang: MEDAILLES[i] || String(i + 1), nom: j.nom + (j.id === MOI ? ' (vous)' : ''), pts: String(j.pts), detail: j.bonnes + '/' + j.rep, cls: i === 0 ? 'is-top' : '' }; });
      base.rejouer = rejouerSalle; base.partager = function () { partager(textePartage(cl)); };
      base.gain = net.credit ? texteGain(net.credit.pts, net.credit.plafond, '') : ''; base.hasGain = !!net.credit; base.voirCartes = voirCartes;
      return base;
    }
    var q = e.q || { q: '', options: [] };
    var restantMs = hote ? (e.restant || 0) : Math.max(0, net.fin - Date.now()), reste = Math.ceil(restantMs / 1000);
    var rev = e.phase === 'rev' ? e.rev : null, nbRep = (e.repondus || []).length;
    base.question = e.phase === 'q'; base.revele = !!rev;
    base.num = 'Question ' + (e.i + 1) + ' / ' + e.total; base.theme = q.theme; base.q = q.q; base.sport = badgeSport(q.sport || '');
    base.chrono = e.chrono && e.phase === 'q'; base.reste = String(reste); base.chronoPct = Math.round(restantMs / (CHRONO * 10)) + '%'; base.urgent = reste <= 5 ? 'is-urgent' : '';
    base.options = (q.options || []).map(function (o) {
      var cls = rev ? (o === rev.bonne ? 'is-juste' : o === monRep ? 'is-faux' : 'is-off') : (monRep ? (o === monRep ? 'is-choisi' : 'is-off') : '');
      return { label: o, cls: cls, dis: rev || monRep ? 'true' : 'false', pick: function () { repondreReseau(o); } };
    });
    base.aRepondu = !!monRep && !rev; base.attenteRep = 'Réponse envoyée · ' + nbRep + ' sur ' + joueurs.length + ' ont répondu';
    if (rev) {
      var trouve = joueurs.filter(function (j) { return rev.choix[j.id] === rev.bonne; }).map(function (j) { return j.nom; });
      base.verdict = monRep === rev.bonne ? 'Bonne réponse !' : monRep ? 'Raté : c’était « ' + rev.bonne + ' »' : 'Pas de réponse : c’était « ' + rev.bonne + ' »';
      base.verdictCls = monRep === rev.bonne ? 'is-juste' : 'is-faux';
      base.why = rev.why || ''; base.hasWhy = !!rev.why;
      base.trouve = trouve.length ? 'Trouvé par ' + trouve.join(', ') : 'Personne n’a trouvé';
      base.suivant = questionSuivante; base.suivantLabel = e.i >= e.total - 1 ? 'Voir le classement' : 'Question suivante';
      base.attenteSuite = 'L’organisateur lance la question suivante…';
    }
    base.scores = cl.map(function (j) { return { nom: j.nom, pts: String(j.pts), cls: j.id === MOI ? 'is-on' : '' }; });
    return base;
  }

  /* ================= 2. Devine le joueur : le parcours d'un joueur sur la carte ================= */
  // La carte montre les clubs d'un joueur, numérotés dans l'ordre de sa carrière (1 = premier club pro).
  // Il faut trouver le joueur en 5 essais. Après chaque erreur, un indice : nationalité, poste, années, initiales.
  // Le joueur du jour (le même pour tout le monde) ou la partie libre (un joueur au hasard, puis un autre…).
  // Parcours et clubs : contenus/devine-joueurs.js. Fond de carte : contenus/carte-monde.js (chargé à l'ouverture du jeu).
  // Points pour les cartes : 50 au premier essai, puis 40, 30, 20, 10.
  function serie(obj, gagne) {
    var n = 0, d = jour(); if (!obj[d] || !obj[d].fini) d = veille(d);
    while (obj[d] && obj[d].fini && (!gagne || gagne(obj[d]))) { n++; d = veille(d); }
    return n;
  }
  var DV_ESSAIS = 5, DV_PTS = [50, 40, 30, 20, 10];
  var DV_INDICES = [['Nationalité', function (j) { return j.pays; }], ['Poste', function (j) { return j.poste; }],
    ['Carrière', function (j) { return j.annees.replace('-', ' – '); }], ['Initiales', function (j) { return j.nom.split(/[\s-]+/).map(function (w) { return w.charAt(0).toUpperCase() + '.'; }).join(' '); }]];
  function dvJoueurs() {
    var C = window.CASA_DEVINE_CLUBS || {};
    return (window.CASA_DEVINE_JOUEURS || []).filter(function (l) { return Array.isArray(l) && l[0] && Array.isArray(l[3]) && l[3].length; })
      .map(function (l) { return { nom: String(l[0]), pays: String(l[1] || ''), poste: String(l[2] || ''), annees: String(l[4] || ''),
        clubs: l[3].filter(function (k) { return C[k]; }) }; })
      .filter(function (j) { return j.clubs.length > 0; });
  }
  function dvTrouver(nom) { var n = norm(nom); return dvJoueurs().find(function (j) { return norm(j.nom) === n; }) || null; }
  // Le joueur du jour : tiré d'après la date, jamais le même deux jours de suite
  function dvDuJour(d) {
    var J = dvJoueurs(); if (!J.length) return null;
    var pick = function (x) { return J[Math.floor(rng(hash('devine:' + x))() * J.length)]; };
    var j = pick(d);
    if (J.length > 1 && j === pick(veille(d))) j = J[(J.indexOf(j) + 1) % J.length];
    return j;
  }
  // Fond de carte : chargé une seule fois, quand on ouvre le jeu (136 Ko)
  var dvCarteEtat = '', dvPays = null;
  function dvChargerCarte() {
    if (window.CASA_CARTE_MONDE || dvCarteEtat) return;
    dvCarteEtat = 'charge';
    try {
      var moi = document.querySelector('script[src*="js/jeux.js"]'), src = moi ? moi.getAttribute('src').replace('js/jeux.js', 'contenus/carte-monde.js') : 'contenus/carte-monde.js';
      var sc = document.createElement('script'); sc.src = src; sc.async = true;
      sc.onload = function () { dvCarteEtat = 'ok'; rafraichir(); };
      sc.onerror = function () { dvCarteEtat = 'err'; rafraichir(); };
      document.head.appendChild(sc);
    } catch (e) { dvCarteEtat = 'err'; }
  }
  // Pays du fond de carte avec leur cadre (pour ne dessiner que ceux qu'on voit)
  function dvPaysCadres() {
    if (dvPays || !Array.isArray(window.CASA_CARTE_MONDE)) return dvPays || [];
    dvPays = window.CASA_CARTE_MONDE.map(function (d) {
      var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, x = 0, y = 0, re = /([Mlz])([^Mlz]*)/g, m;
      while ((m = re.exec(d))) {
        var n = (m[2].match(/-?\d+(\.\d+)?/g) || []).map(Number);
        for (var i = 0; i + 1 < n.length; i += 2) {
          if (m[1] === 'M' && i === 0) { x = n[0]; y = n[1]; } else { x += n[i]; y += n[i + 1]; }
          if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        }
      }
      return { d: d, x0: x0, y0: y0, x1: x1, y1: y1 };
    });
    return dvPays;
  }
  function dvProj(lat, lon) { var R = Math.PI / 180, la = Math.max(-80, Math.min(84, lat)); return [lon * 10, -Math.log(Math.tan(Math.PI / 4 + la * R / 2)) / R * 10]; }
  var dvCarteCache = {};
  // Logos des clubs : contenus/devine-logos.js, modifiables dans Admin › Contenus › « Jeux : logos des clubs »
  function dvLogos() {
    var m = {};
    (Array.isArray(window.CASA_DEVINE_LOGOS) ? window.CASA_DEVINE_LOGOS : []).forEach(function (l) { if (l && l.club && l.img && l.actif !== false) m[String(l.club).trim()] = String(l.img); });
    return m;
  }
  // Méridiens et parallèles tous les 10 degrés, en fines lignes bleues
  function dvGrille(x0, y0, w, h) {
    var out = [], R = Math.PI / 180, f = function (v) { return Math.round(v * 10) / 10; };
    for (var lo = Math.ceil(x0 / 100) * 100; lo <= x0 + w; lo += 100) out.push('M' + f(lo) + ' ' + f(y0) + 'V' + f(y0 + h));
    for (var la = -80; la <= 80; la += 10) { var y = -Math.log(Math.tan(Math.PI / 4 + la * R / 2)) / R * 10; if (y > y0 && y < y0 + h) out.push('M' + f(x0) + ' ' + f(y) + 'H' + f(x0 + w)); }
    return out;
  }
  // La carte d'un parcours : cadre ajusté aux clubs, pastilles écartées quand deux clubs sont dans la même ville
  function dvCarte(j) {
    var tel = typeof window !== 'undefined' && window.innerWidth < 640; // téléphone : carte plus haute, pastilles plus grandes
    var cle = j.nom + (dvPays ? ':p' : '') + (tel ? ':t' : '') + ':' + Object.keys(dvLogos()).join(',');
    if (dvCarteCache[cle]) return dvCarteCache[cle];
    var C = window.CASA_DEVINE_CLUBS || {}, ordre = {}, liste = [], LOGOS = dvLogos();
    j.clubs.forEach(function (k, i) { if (!ordre[k]) { ordre[k] = []; liste.push(k); } ordre[k].push(i + 1); });
    var pts = liste.map(function (k) { var c = C[k], p = dvProj(c[3], c[4]); return { k: k, nom: c[0], sigle: c[1], ville: c[2], px: p[0], py: p[1], x: p[0], y: p[1], n: ordre[k] }; });
    // Carrière surtout en Europe avec un ou deux clubs lointains : la carte reste sur l'Europe,
    // les clubs lointains se posent au bord, dans leur direction, avec leur ville
    var med = function (a) { var b = a.slice().sort(function (x, y) { return x - y; }); return b[Math.floor(b.length / 2)]; };
    var mx = med(pts.map(function (p) { return p.px; })), my = med(pts.map(function (p) { return p.py; }));
    var coeur = pts.filter(function (p) { return Math.hypot(p.px - mx, p.py - my) <= 420; });
    if (coeur.length < 2 || coeur.length < pts.length / 2) coeur = pts;
    pts.forEach(function (p) { p.loin = coeur.indexOf(p) < 0; });
    var xs = coeur.map(function (p) { return p.px; }), ys = coeur.map(function (p) { return p.py; });
    var cx = (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2, cy = (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2;
    var RAT = tel ? 0.9 : 1.12; // largeur / hauteur de la carte
    var w = Math.max(220, (Math.max.apply(null, xs) - Math.min.apply(null, xs)) * 1.5 + 90, ((Math.max.apply(null, ys) - Math.min.apply(null, ys)) * 1.5 + 110) * RAT), h = w / RAT;
    var r = w * (pts.length > 6 ? 0.034 : 0.038) * (tel ? 1.45 : 1);
    // On écarte les pastilles qui se touchent (même ville, villes voisines) : chaque club occupe un cadre (pastille + nom),
    // deux cadres ne se chevauchent pas. Un trait blanc mène alors au vrai lieu.
    // Chaque club = une épingle : le logo en tête, la pointe plantée sur la ville (PIN plus bas que le centre du logo)
    var PIN = r * 1.75;
    pts.forEach(function (p, i) {
      p.y = p.py - PIN; p.x += Math.cos(i * 2.4) * 0.01; p.y += Math.sin(i * 2.4) * 0.01;
      p.hw = Math.max(r * 1.25, p.nom.length * r * 0.19 + r * 0.2); p.hh = r * (p.loin ? 2.45 : 2.1);
    });
    var bx0 = cx - w / 2, by0 = cy - h / 2;
    pts.forEach(function (p) {
      if (!p.loin) return;
      var dx = p.px - cx, dy = p.py - cy, ax = (w / 2 - p.hw - r * 0.4) / (Math.abs(dx) || 1e-6), ay = (h / 2 - r * 2.6) / (Math.abs(dy) || 1e-6), t = Math.min(ax, ay);
      p.x = cx + dx * t; p.y = cy + dy * t - PIN * 0.5;
    });
    for (var it = 0; it < 200; it++) {
      var bouge = false;
      for (var a = 0; a < pts.length; a++) for (var b = a + 1; b < pts.length; b++) {
        var A = pts[a], B = pts[b], dx = B.x - A.x, dy = B.y - A.y;
        var ox = A.hw + B.hw - Math.abs(dx), oy = A.hh + B.hh - Math.abs(dy);
        if (ox > 0 && oy > 0) {
          bouge = true;
          if (ox * 1.4 < oy) { var sx = (dx >= 0 ? 1 : -1) * ox / 2; A.x -= sx; B.x += sx; }
          else { var sy = (dy >= 0 ? 1 : -1) * oy / 2; A.y -= sy; B.y += sy; }
        }
      }
      // chaque pastille reste dans la carte
      pts.forEach(function (p) { p.x = Math.max(bx0 + p.hw, Math.min(bx0 + w - p.hw, p.x)); p.y = Math.max(by0 + r * 1.35, Math.min(by0 + h - r * (p.loin ? 3.4 : 2.9), p.y)); });
      if (!bouge) break;
    }
    var x0 = cx - w / 2, y0 = cy - h / 2;
    var f2 = function (v) { return Math.round(v * 10) / 10; };
    // La carte se déplace et se zoome : on dessine une zone plus large que le cadre de départ (bornes du déplacement)
    var EX0 = x0 - w * 0.8, EY0 = y0 - h * 0.8, EW = w * 2.6, EH = h * 2.6;
    var pays = dvPaysCadres().filter(function (c) { return c.x1 >= EX0 && c.x0 <= EX0 + EW && c.y1 >= EY0 && c.y0 <= EY0 + EH; }).map(function (c) { return { d: c.d }; });
    var parcours = j.clubs.map(function (k) { var p = pts.find(function (q) { return q.k === k; }); return f2(p.x) + ',' + f2(p.y + PIN); });
    var res = {
      vb: [x0, y0, w, h].map(f2).join(' '), x0: f2(EX0), y0: f2(EY0), w: f2(EW), h: f2(EH), bornes: [EX0, EY0, EW, EH].map(f2).join(' '), pays: pays, route: parcours.join(' '),
      sw: f2(r * 0.07), dash: f2(r * 0.32) + ' ' + f2(r * 0.22), grain: (0.55 * 720 / w).toFixed(4), taches: (0.035 * 720 / w).toFixed(4),
      // Style « carte de nuit » : un seul tracé des terres, des courbes de niveau le long des côtes (traits concentriques)
      terre: pays.map(function (c) { return c.d; }).join(''),
      anneaux: (function () { var st = w * 0.0065, lw = w * 0.0011, out = []; for (var k = 7; k >= 1; k--) { out.push({ sw: f2(2 * k * st), c: 'dv-an-l', o: (0.55 - k * 0.055).toFixed(2) }); out.push({ sw: f2(2 * k * st - lw * 2), c: 'dv-an-f', o: '1' }); } return out; })(),
      topo: (0.012 * 720 / w).toFixed(4), lueur: f2(r * 0.22),
      grille: dvGrille(EX0, EY0, EW, EH).map(function (l) { return { d: l }; }),
      liens: pts.filter(function (p) { return !p.loin && Math.hypot(p.x - p.px, p.y + PIN - p.py) > r * 0.4; }).map(function (p) { return { x1: f2(p.px), y1: f2(p.py), x2: f2(p.x), y2: f2(p.y + PIN), rr: f2(r * 0.14) }; }),
      clubs: pts.map(function (p) {
        var num = p.n.join('·'), nw = r * (0.62 + 0.42 * num.length);
        var logo = LOGOS[p.k] || '';
        return { tr: 'translate(' + f2(p.x) + ' ' + f2(p.y) + ')', r: f2(r), sigle: p.sigle, fs: f2(r * (p.sigle.length > 3 ? 0.42 : 0.52)), sy: f2(r * 0.18),
          logo: logo, lx: f2(-r * 0.78), ly0: f2(-r * 0.78), lw: f2(r * 1.56), disque: logo ? 'dv-disque' : 'dv-disque is-cache', dr: f2(r * 1.0), pr: f2(r * 0.2), boule: logo ? 'dv-boule is-cache' : 'dv-boule', br: f2(r * 0.8),
          aig1: f2(r * (logo ? 1.0 : 0.8)), aig2: f2(PIN), aigw: f2(r * 0.09), ombx: f2(r * 0.32), omby: f2(PIN + r * 0.05), ombrx: f2(r * 0.5), ombry: f2(r * 0.14),
          // Un cercle par passage au club (ex. 6 et 10), côte à côte en haut à gauche de la tête
          nums: p.n.map(function (n, i) { var cr = r * (String(n).length > 1 ? 0.5 : 0.44), x = -r * 0.95 - (p.n.length - 1 - i) * r * 0.98; return { cx: f2(x), cy: f2(-r * 0.92), cr: f2(cr), t: String(n), tfs: f2(r * (String(n).length > 1 ? 0.5 : 0.58)) }; }),
          nom: p.nom, ly: f2(PIN + r * 0.75), lfs: f2(r * 0.54), ville: p.loin ? '→ ' + p.ville : '', vy: f2(PIN + r * 1.35), vfs: f2(r * 0.48), cls: p.loin ? 'dv-club is-loin' : 'dv-club', aria: p.n.join(' et ') + ' : ' + p.nom + ' (' + p.ville + ')' };
      }),
      etapes: j.clubs.map(function (k, i) { return (i + 1) + '. ' + C[k][0]; }).join(' · ')
    };
    dvCarteCache[cle] = res;
    return res;
  }
  // Carte interactive : glisser pour déplacer, molette / pincement / double-clic / boutons pour zoomer.
  // On change directement le viewBox du SVG (pas de nouveau rendu de la page à chaque mouvement).
  function dvInteractions() {
    if (typeof document === 'undefined' || document.__dvCarteOk) return;
    document.__dvCarteOk = true;
    var doigts = {}, geste = null;
    var nb = function (t) { return String(t || '').split(/[\s,]+/).map(Number); };
    var etat = function (svg) {
      var base = svg.getAttribute('data-vb');
      if (!svg.__dv || svg.__dv.base !== base) svg.__dv = { base: base, b: nb(base), lim: nb(svg.getAttribute('data-bornes')) };
      return svg.__dv;
    };
    var vb = function (svg) { return nb(svg.getAttribute('viewBox')); };
    var poser = function (svg, v) {
      var e = etat(svg), b = e.b, L = e.lim;
      var w = Math.max(b[2] / 4, Math.min(L[2] * 0.9, v[2])), h = w * b[3] / b[2];
      var cx = v[0] + v[2] / 2, cy = v[1] + v[3] / 2;
      cx = Math.max(L[0] + w / 2, Math.min(L[0] + L[2] - w / 2, cx)); cy = Math.max(L[1] + h / 2, Math.min(L[1] + L[3] - h / 2, cy));
      svg.setAttribute('viewBox', [cx - w / 2, cy - h / 2, w, h].map(function (x) { return Math.round(x * 100) / 100; }).join(' '));
    };
    // unités de carte par pixel (preserveAspectRatio « slice »)
    var ech = function (svg, v) { var r = svg.getBoundingClientRect(); return Math.min(v[2] / r.width, v[3] / r.height); };
    var point = function (svg, v, X, Y) { var r = svg.getBoundingClientRect(), k = ech(svg, v); return [v[0] + v[2] / 2 + (X - r.left - r.width / 2) * k, v[1] + v[3] / 2 + (Y - r.top - r.height / 2) * k]; };
    var zoomer = function (svg, f, X, Y) {
      var v = vb(svg), r = svg.getBoundingClientRect();
      if (X == null) { X = r.left + r.width / 2; Y = r.top + r.height / 2; }
      var p = point(svg, v, X, Y), w = v[2] / f, h = v[3] / f;
      var cx = p[0] - (p[0] - (v[0] + v[2] / 2)) / f, cy = p[1] - (p[1] - (v[1] + v[3] / 2)) / f;
      poser(svg, [cx - w / 2, cy - h / 2, w, h]);
    };
    var svgDe = function (el) { return el && el.closest ? el.closest('.dv-svg') : null; };
    document.addEventListener('pointerdown', function (e) {
      var svg = svgDe(e.target); if (!svg) return;
      etat(svg); doigts[e.pointerId] = [e.clientX, e.clientY];
      try { svg.setPointerCapture(e.pointerId); } catch (x) {}
      var ids = Object.keys(doigts);
      if (ids.length === 1) geste = { svg: svg, x: e.clientX, y: e.clientY, v: vb(svg) };
      else if (ids.length === 2) { var a = doigts[ids[0]], b = doigts[ids[1]]; geste = { svg: svg, pince: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1 }; }
      svg.classList.add('is-glisse');
    });
    document.addEventListener('pointermove', function (e) {
      if (!geste || !doigts[e.pointerId]) return;
      doigts[e.pointerId] = [e.clientX, e.clientY];
      var svg = geste.svg, ids = Object.keys(doigts);
      if (ids.length >= 2 && geste.pince) {
        var a = doigts[ids[0]], b = doigts[ids[1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
        zoomer(svg, d / geste.pince, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); geste.pince = d;
      } else if (geste.v) {
        var v = geste.v, k = ech(svg, v);
        poser(svg, [v[0] - (e.clientX - geste.x) * k, v[1] - (e.clientY - geste.y) * k, v[2], v[3]]);
      }
      e.preventDefault();
    }, { passive: false });
    var fin = function (e) {
      if (!doigts[e.pointerId]) return;
      delete doigts[e.pointerId];
      var ids = Object.keys(doigts);
      if (!ids.length) { if (geste) geste.svg.classList.remove('is-glisse'); geste = null; }
      else if (geste) { var p = doigts[ids[0]]; geste = { svg: geste.svg, x: p[0], y: p[1], v: vb(geste.svg) }; }
    };
    document.addEventListener('pointerup', fin); document.addEventListener('pointercancel', fin);
    document.addEventListener('wheel', function (e) {
      var svg = svgDe(e.target); if (!svg) return;
      e.preventDefault(); zoomer(svg, e.deltaY < 0 ? 1.18 : 1 / 1.18, e.clientX, e.clientY);
    }, { passive: false });
    document.addEventListener('dblclick', function (e) { var svg = svgDe(e.target); if (svg) { e.preventDefault(); zoomer(svg, 1.6, e.clientX, e.clientY); } });
    document.addEventListener('click', function (e) {
      var bt = e.target && e.target.closest ? e.target.closest('[data-dv-zoom]') : null; if (!bt) return;
      var fig = bt.closest('.dv-carte'), svg = fig && fig.querySelector('.dv-svg'); if (!svg) return;
      var z = bt.getAttribute('data-dv-zoom');
      if (z === '0') svg.setAttribute('viewBox', etat(svg).base); else zoomer(svg, z === '+' ? 1.4 : 1 / 1.4);
    });
  }
  function dvEtatNeuf(j, id) { return { id: id, nom: j.nom, essais: [], fini: false, trouve: false, pts: 0 }; }
  function valsDevine(s) {
    dvChargerCarte(); dvInteractions();
    var J = dvJoueurs(); if (!J.length) return { has: false, vide: true };
    var mode = reglages.devineMode === 'libre' ? 'libre' : 'jour', d = jour(), j, etat;
    if (!mem.devine || typeof mem.devine !== 'object') mem.devine = {};
    if (mode === 'jour') {
      j = dvDuJour(d); etat = mem.devine[d];
      if (!etat || etat.nom !== j.nom) etat = mem.devine[d] = dvEtatNeuf(j, 'devine:' + d);
    } else {
      etat = mem.devineLibre; j = etat && dvTrouver(etat.nom);
      if (!j) { j = J[Math.floor(Math.random() * J.length)]; etat = mem.devineLibre = dvEtatNeuf(j, 'devine-libre:' + Date.now().toString(36)); save(); }
    }
    // On ne garde que les 30 derniers jours
    Object.keys(mem.devine).sort().slice(0, -30).forEach(function (k) { delete mem.devine[k]; });
    var suivantLibre = function () {
      var vus = (mem.dvVus || []).concat([etat.nom]).slice(-Math.max(1, J.length - 5)); mem.dvVus = vus;
      var pool = J.filter(function (x) { return vus.indexOf(x.nom) < 0; }); if (!pool.length) pool = J;
      var n = pool[Math.floor(Math.random() * pool.length)];
      mem.devineLibre = dvEtatNeuf(n, 'devine-libre:' + Date.now().toString(36)); save();
      app.setState({ jxDv: '' }); versLeJeu();
    };
    var terminer = function (trouve) {
      etat.fini = true; etat.trouve = !!trouve;
      etat.pts = trouve ? DV_PTS[Math.min(etat.essais.length - 1, DV_PTS.length - 1)] : 0;
      var g = crediter(etat.pts, etat.id); etat.credit = { pts: g.pts, plafond: g.plafond };
      save(); vibrer(!!trouve); app.setState({ jxDv: '' });
    };
    var tenter = function (essai) {
      if (etat.fini) return;
      var g = String(essai == null ? s.jxDv || '' : essai).trim(); if (!g) { dire('Écrivez le nom d’un joueur.'); return; }
      var x = dvTrouver(g);
      if (!x) { dire('Ce joueur n’est pas dans la liste : choisissez un nom parmi les suggestions.'); return; }
      if (etat.essais.some(function (n) { return norm(n) === norm(x.nom); })) { dire('Vous avez déjà proposé ' + x.nom + '.'); return; }
      etat.essais.push(x.nom); save();
      if (norm(x.nom) === norm(j.nom)) { dire('Bravo : c’est bien ' + j.nom + ' !'); terminer(true); return; }
      if (etat.essais.length >= DV_ESSAIS) { dire('Perdu : c’était ' + j.nom + '.'); terminer(false); return; }
      vibrer(false); dire('Raté : ce n’est pas ' + x.nom + '. Nouvel indice : ' + DV_INDICES[etat.essais.length - 1][0].toLowerCase() + '.');
      app.setState({ jxDv: '' });
    };
    var nbRates = etat.essais.filter(function (n) { return norm(n) !== norm(j.nom); }).length;
    var indices = DV_INDICES.map(function (ix, i) { var vu = etat.fini || i < nbRates; return { label: ix[0], val: vu ? ix[1](j) : '?', cls: vu ? 'is-vu' : '' }; });
    var carte = window.CASA_CARTE_MONDE ? dvCarte(j) : null;
    var reste = DV_ESSAIS - etat.essais.length, rang = etat.essais.length;
    var emoji = etat.essais.map(function (n) { return norm(n) === norm(j.nom) ? '🟨' : '🟥'; }).join('') + Array(Math.max(0, DV_ESSAIS - etat.essais.length) + 1).join('⬛');
    return {
      has: true, vide: false, jour: mode === 'jour', libre: mode === 'libre', fini: etat.fini, joue: !etat.fini,
      modes: [['jour', 'Le joueur du jour', 'Le même pour tout le monde'], ['libre', 'Partie libre', 'Un joueur au hasard, puis un autre']].map(function (m) {
        var on = mode === m[0];
        return { label: m[1], sub: m[2], cls: on ? 'is-on' : '', sel: on ? 'true' : 'false', pick: function () { reglages.devineMode = m[0]; garderReglages(); app.setState({ jxDv: '' }); } };
      }),
      carte: carte || {}, hasCarte: !!carte, carteCharge: !carte && dvCarteEtat !== 'err', carteErr: !carte && dvCarteEtat === 'err',
      nbClubs: j.clubs.length + ' étape' + (j.clubs.length > 1 ? 's' : ''), etapes: carte ? carte.etapes : '',
      aria: 'Carte du parcours : ' + (carte ? carte.etapes : ''),
      indices: indices,
      saisie: s.jxDv || '', onSaisie: function (e) { app.setState({ jxDv: e.target.value }); },
      onTouche: function (e) { if (e && e.key === 'Enter') { e.preventDefault(); tenter(e.target.value); } },
      valider: function () { tenter(); },
      abandon: function () { if (confirm('Voir la réponse ? La partie s’arrête sans points.')) { dire('C’était ' + j.nom + '.'); terminer(false); } },
      noms: J.map(function (x) { return { n: x.nom }; }).sort(function (a, b) { return a.n.localeCompare(b.n, 'fr'); }),
      reste: reste + ' essai' + (reste > 1 ? 's' : '') + ' restant' + (reste > 1 ? 's' : ''), gainPossible: String(DV_PTS[Math.min(rang, DV_PTS.length - 1)]),
      rates: etat.essais.filter(function (n) { return norm(n) !== norm(j.nom); }).map(function (n) { return { nom: n }; }), hasRates: nbRates > 0,
      reponse: j.nom, fiche: j.pays + ' · ' + j.poste + ' · ' + j.annees.replace('-', ' – '),
      resultat: etat.trouve ? 'Trouvé en ' + rang + ' essai' + (rang > 1 ? 's' : '') + ' : ' + etat.pts + ' points' : 'Pas trouvé cette fois',
      resCls: etat.trouve ? 'is-ok' : 'is-rate',
      gain: etat.credit ? texteGain(etat.credit.pts, etat.credit.plafond, '') : '', hasGain: !!(etat.fini && etat.credit), voirCartes: voirCartes,
      serie: String(serie(mem.devine, function (x) { return x.trouve; })),
      suivant: suivantLibre,
      partager: function () {
        partager('Devine le joueur BE+' + (mode === 'jour' ? ' · ' + d.split('-').reverse().slice(0, 2).join('/') : '') + ' · ' + (etat.trouve ? rang + '/' + DV_ESSAIS : 'X/' + DV_ESSAIS) + '\n' + emoji + '\n' + adresse());
      }
    };
  }

  /* ================= 3. Mes cartes : les points des jeux débloquent les cartes des joueurs des clubs ================= */
  // Les points gagnés au quiz et à Devine le joueur s'additionnent dans une cagnotte (sur l'appareil, par compte).
  // 100 points = 1 carte, au choix du club ; la carte rejoint l'album du club (même album que la pochette du jour).
  var PRIX_CARTE = 100, MAX_JOUR = 500;
  function clePts() { return 'cb-jeux-points:' + (app && app.profileKey ? app.profileKey() : 'compte'); }
  function cleAlbum() { return 'cb-album:' + (app && app.profileKey ? app.profileKey() : 'compte'); }
  function lireLS(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function ecrireLS(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function cagnotte() {
    var v = lireLS(clePts(), {}) || {};
    return { solde: Math.max(0, +v.solde || 0), total: Math.max(0, +v.total || 0), cartes: Math.max(0, +v.cartes || 0), jour: v.jour || '', duJour: +v.duJour || 0,
      parties: Array.isArray(v.parties) ? v.parties : [], derniere: v.derniere || null };
  }
  // Ajoute des points (une seule fois par partie), dans la limite de MAX_JOUR par jour
  function crediter(pts, idPartie) {
    pts = Math.max(0, Math.round(+pts || 0));
    var c = cagnotte(), d = jour();
    if (idPartie && c.parties.indexOf(idPartie) >= 0) return { pts: 0, plafond: false, deja: true };
    if (c.jour !== d) { c.jour = d; c.duJour = 0; }
    var gain = Math.min(pts, Math.max(0, MAX_JOUR - c.duJour));
    c.solde += gain; c.total += gain; c.duJour += gain;
    if (idPartie) c.parties = c.parties.concat([idPartie]).slice(-80);
    ecrireLS(clePts(), c);
    if (idPartie && pts > 0) EnLigne.envoyer(idPartie, pts);
    if (gain > 0) dire('+' + gain + ' points pour vos cartes joueurs');
    return { pts: gain, plafond: gain < pts };
  }
  function texteGain(pts, plafond, nom) {
    var c = cagnotte(), n = Math.floor(c.solde / PRIX_CARTE);
    var t = (nom ? nom + ' : ' : '') + (pts > 0 ? '+' + pts + ' points pour vos cartes joueurs' : 'Pas de points cette fois');
    if (plafond) t += ' (limite de ' + MAX_JOUR + ' points par jour atteinte)';
    return t + ' · ' + (n > 0 ? n + ' carte' + (n > 1 ? 's' : '') + ' à débloquer' : 'encore ' + (PRIX_CARTE - c.solde % PRIX_CARTE) + ' points pour la prochaine carte');
  }
  function voirCartes() { if (app) { app.setState({ jxTab: 'cartes' }); versLeJeu(true); } }
  function initiales(n) { return String(n || '').split(/\s+/).map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toUpperCase(); }
  function debloquer(club, manquants) {
    var c = cagnotte();
    if (c.solde < PRIX_CARTE) { dire('Il faut ' + PRIX_CARTE + ' points pour débloquer une carte. Jouez au quiz ou à Devine le joueur.'); return; }
    if (!manquants.length) { dire('Vous avez déjà toutes les cartes de ' + club.name + '.'); return; }
    var p = manquants[Math.floor(Math.random() * manquants.length)];
    var alb = lireLS(cleAlbum(), {}) || {}, m = alb[club.id] && Array.isArray(alb[club.id].cartes) ? alb[club.id] : { cartes: [], jour: '' };
    if (m.cartes.indexOf(p.id) < 0) m.cartes = m.cartes.concat([p.id]);
    alb[club.id] = m; ecrireLS(cleAlbum(), alb);
    c.solde -= PRIX_CARTE; c.cartes += 1; c.derniere = { id: p.id, club: club.id, jour: jour() };
    ecrireLS(clePts(), c);
    dire('Nouvelle carte : ' + p.name);
    app.setState({ jxClub: club.id, albTick: (app.state.albTick || 0) + 1 }); rafraichir();
  }
  function valsCartes(s, ctx) {
    var D = ctx.D || {}, c = cagnotte(), follows = s.follows || [], suivis = s.followPlayers || [];
    var alb = lireLS(cleAlbum(), {}) || {};
    var aCarte = function (clubId, p) { var m = alb[clubId]; return (m && Array.isArray(m.cartes) && m.cartes.indexOf(p.id) >= 0) || suivis.indexOf(p.id) >= 0; };
    var clubs = (D.clubs || []).map(function (cl) {
      var joueurs = (D.players || []).filter(function (p) { return p.club === cl.id; });
      return { c: cl, joueurs: joueurs, manquants: joueurs.filter(function (p) { return !aCarte(cl.id, p); }), suivi: follows.indexOf(cl.id) >= 0 };
    }).filter(function (x) { return x.joueurs.length > 0; });
    clubs.sort(function (a, b) { return (b.suivi - a.suivi) || a.c.name.localeCompare(b.c.name, 'fr'); });
    var peut = c.solde >= PRIX_CARTE;
    var ligne = function (x) {
      var n = x.joueurs.length - x.manquants.length, complet = !x.manquants.length;
      return { name: x.c.name, how: [x.c.sport, x.c.city].filter(Boolean).join(' · '), logo: x.c.logo || '', hasLogo: !!x.c.logo, noLogo: !x.c.logo, ini: initiales(x.c.name),
        n: String(n), total: String(x.joueurs.length), pct: Math.round(n / x.joueurs.length * 100) + '%', suivi: x.suivi,
        complet: complet, peut: peut && !complet, bloque: !peut && !complet, cls: x.c.id === s.jxClub ? 'is-on' : '',
        btn: complet ? 'Album complet' : 'Débloquer · ' + PRIX_CARTE + ' pts', dis: complet || !peut ? 'true' : 'false',
        debloquer: function () { debloquer(x.c, x.manquants); },
        album: function () { app.go('club', { clubId: x.c.id, clubTab: 'album' }); } };
    };
    var vos = clubs.filter(function (x) { return x.suivi; }).map(ligne), autres = clubs.filter(function (x) { return !x.suivi; }).map(ligne);
    var der = null;
    if (c.derniere) {
      var p = (D.players || []).find(function (x) { return x.id === c.derniere.id; }), cl = (D.clubs || []).find(function (x) { return x.id === c.derniere.club; });
      if (p && cl) der = { name: p.name, role: p.role || '', club: cl.name, num: p.num || '', hasNum: !!p.num, img: p.img || '', hasImg: !!p.img, noImg: !p.img, ini: initiales(p.name),
        neuve: c.derniere.jour === jour(), neuveCls: c.derniere.jour === jour() ? 'is-neuve' : '', pasSuivi: follows.indexOf(cl.id) < 0,
        fiche: function () { app.go('player', { playerId: p.id }); }, album: function () { app.go('club', { clubId: cl.id, clubTab: 'album' }); },
        suivre: function () { app.toggleIn('follows', cl.id, 'Vous suivez ' + cl.name + ' : son album est ouvert', 'Vous ne suivez plus ' + cl.name); } };
    }
    var dj = c.jour === jour() ? c.duJour : 0;
    return {
      solde: String(c.solde), dispo: String(Math.floor(c.solde / PRIX_CARTE)), prix: String(PRIX_CARTE), max: String(MAX_JOUR), devine: String(DV_PTS[DV_PTS.length - 1]), devineMax: String(DV_PTS[0]),
      prochaine: c.solde >= PRIX_CARTE ? 'Vous pouvez débloquer ' + Math.floor(c.solde / PRIX_CARTE) + ' carte' + (Math.floor(c.solde / PRIX_CARTE) > 1 ? 's' : '') + ' : choisissez le club ci-dessous.' : 'Encore ' + (PRIX_CARTE - c.solde) + ' points pour débloquer une carte.',
      pct: (c.solde >= PRIX_CARTE ? 100 : Math.round(c.solde / PRIX_CARTE * 100)) + '%',
      total: String(c.total), cartes: String(c.cartes), aujourdhui: dj + ' / ' + MAX_JOUR + ' points gagnés aujourd’hui',
      der: der, hasDer: !!der,
      vos: vos, hasVos: vos.length > 0, pasVos: !vos.length, autres: autres, hasAutres: autres.length > 0, rien: !clubs.length,
      jouer: function () { app.setState({ jxTab: 'quiz' }); }
    };
  }

  /* ================= 4. Cadeaux BE+ : les points comptés en ligne, un cadeau au choix tous les 10 000 points ================= */
  // Chaque partie gagnée par un compte connecté est aussi envoyée en ligne (supabase/recompenses.sql, fonction jeux_crediter) :
  // une seule fois par partie, 500 points au plus par jour, vérifié par la base (impossible de tricher en modifiant le téléphone).
  // Sans réseau (dans le bus), l'envoi attend sur l'appareil et part tout seul plus tard.
  // Les cartes joueurs ne font pas baisser ces points : ils servent seulement aux cadeaux (catalogue : contenus/recompenses.js).
  var PALIER = 10000;
  var EnLigne = (function () {
    var e = { qui: '', pts: null, cadeaux: null, err: '', lu: 0, envoi: false, demande: false };
    function A() { return window.CasaAuth; }
    function connecte() { var s = app && app.state; return !!(A() && A().on && A().db && s && s.loggedIn); }
    function qui() { var s = app.state; return String(s.email || s.phone || 'compte').toLowerCase(); }
    function cleFile() { return 'cb-jeux-envoi:' + qui(); }
    function sqlManquant(x) { return /jeux_points|jeux_crediter|recompense|does not exist|schema cache|PGRST20[25]|42P01|42883/i.test(String((x && (x.message || x.code)) || '')); }
    function compte() { if (!connecte()) return false; var q = qui(); if (e.qui !== q) { e.qui = q; e.pts = null; e.cadeaux = null; e.err = ''; e.lu = 0; } return true; }
    function envoyer(partie, pts) {
      if (!compte() || !(pts > 0) || !partie) return;
      var f = lireLS(cleFile(), []) || []; if (!Array.isArray(f)) f = [];
      if (!f.some(function (x) { return x.p === partie; })) f.push({ p: String(partie).slice(0, 120), n: Math.round(pts) });
      ecrireLS(cleFile(), f.slice(-40)); vider();
    }
    function vider() {
      if (!compte() || e.envoi) return;
      var f = lireLS(cleFile(), []) || []; if (!Array.isArray(f) || !f.length) return;
      var x = f[0]; e.envoi = true;
      A().db(function (c) { return c.rpc('jeux_crediter', { partie: x.p, points: x.n }); }).then(function (r) {
        e.envoi = false; var g = lireLS(cleFile(), []) || []; ecrireLS(cleFile(), (Array.isArray(g) ? g : []).filter(function (y) { return y.p !== x.p; }));
        if (r && typeof r === 'object') { e.pts = { total: +r.total || 0, depenses: +r.depenses || 0, du_jour: +r.du_jour || 0 }; e.err = ''; }
        rafraichir(); vider();
      }, function (err) { e.envoi = false; if (sqlManquant(err)) { e.err = 'sql'; rafraichir(); } });
    }
    function charger(force) {
      if (!compte()) return;
      if (!force && e.lu && Date.now() - e.lu < 60000) return;
      e.lu = Date.now(); vider();
      A().db(function (c) { return c.from('jeux_points').select('total, depenses, du_jour, jour').maybeSingle(); }).then(function (r) {
        var auj = jour(); e.pts = { total: r ? +r.total || 0 : 0, depenses: r ? +r.depenses || 0 : 0, du_jour: r && r.jour === auj ? +r.du_jour || 0 : 0 }; e.err = ''; rafraichir();
      }, function (err) { e.err = sqlManquant(err) ? 'sql' : 'reseau'; rafraichir(); });
      A().db(function (c) { return c.from('recompenses_demandes').select('*').order('cree_le', { ascending: false }).limit(50); }).then(function (r) { e.cadeaux = r || []; rafraichir(); }, function () { e.cadeaux = []; });
    }
    function demander(id, details) {
      if (!compte() || e.demande) return;
      e.demande = true; rafraichir();
      A().db(function (c) { return c.rpc('recompense_demander', { recompense: id, details: String(details || '').trim().slice(0, 500) || null }); }).then(function () {
        e.demande = false; dire('C’est demandé ! Votre cadeau est en préparation : le code ou les infos arrivent dans « Mes cadeaux ».');
        if (app) app.setState({ jxCad: '', jxCadTxt: '' }); charger(true);
      }, function (err) { e.demande = false; dire(sqlManquant(err) ? 'Les cadeaux ne sont pas encore ouverts : revenez bientôt.' : String((err && err.message) || 'Demande impossible pour le moment.').replace(/^ERROR:\s*/, '')); rafraichir(); });
    }
    return { etat: e, envoyer: envoyer, vider: vider, charger: charger, demander: demander, connecte: connecte };
  })();
  function fmtPts(n) { return String(Math.max(0, Math.round(+n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function catalogueCadeaux(admin) {
    return (Array.isArray(window.CASA_RECOMPENSES) ? window.CASA_RECOMPENSES : []).filter(function (r) { return r && r.titre && r.id && (r.actif === true || admin); });
  }
  var TYPES_CADEAU = { 'carte-cadeau': 'Carte cadeau', offre: 'Offre partenaire', commercant: 'Commerçant', 'be-plus': 'Avantage BE+' };
  function valsCadeaux(s) {
    var admin = s.role === 'admin', co = !!s.loggedIn && EnLigne.connecte();
    if (co && s.jxTab === 'cadeaux') EnLigne.charger(false);
    var E = EnLigne.etat, pts = E.pts || { total: 0, depenses: 0, du_jour: 0 }, solde = Math.max(0, pts.total - pts.depenses), pret = co && !!E.pts && !E.err;
    var cat = catalogueCadeaux(admin);
    var prochain = cat.filter(function (r) { return r.actif === true; }).map(function (r) { return +r.cout > 0 ? Math.round(+r.cout) : PALIER; }).sort(function (a, b) { return a - b; })[0] || PALIER;
    var items = cat.map(function (r) {
      var cout = +r.cout > 0 ? Math.round(+r.cout) : PALIER, ok = pret && r.actif === true && solde >= cout, ouvert = s.jxCad === r.id && ok;
      return { titre: r.titre, type: TYPES_CADEAU[r.type] || 'Cadeau', partenaire: r.partenaire || '', hasPartenaire: !!r.partenaire, valeur: r.valeur || '', hasValeur: !!r.valeur,
        description: r.description || '', hasDescription: !!r.description, conditions: r.conditions || '', hasConditions: !!r.conditions,
        img: r.img || '', hasImg: !!r.img, noImg: !r.img, ini: initiales(r.partenaire || r.titre), cout: fmtPts(cout), cache: r.actif !== true,
        btn: ok ? 'Choisir ce cadeau' : !co ? 'Connectez-vous pour le choisir' : 'Encore ' + fmtPts(cout - solde) + ' points', dis: ok ? 'false' : 'true', cls: ok ? 'is-dispo' : '',
        ouvert: ouvert, choisir: function () { if (ok) app.setState({ jxCad: r.id, jxCadTxt: '' }); },
        txt: s.jxCadTxt || '', onTxt: function (e) { app.setState({ jxCadTxt: e.target.value }); },
        confirmer: function () { EnLigne.demander(r.id, s.jxCadTxt); }, annuler: function () { app.setState({ jxCad: '', jxCadTxt: '' }); },
        attente: E.demande ? 'true' : 'false', confirmerLabel: E.demande ? 'Envoi…' : 'Oui, échanger ' + fmtPts(cout) + ' points' };
    });
    var ST = { en_attente: ['En préparation', 'is-att'], validee: ['Prêt', 'is-ok'], remise: ['Remis', 'is-fini'], refusee: ['Refusé, points rendus', 'is-non'] };
    var mes = (E.cadeaux || []).map(function (d) {
      var st = ST[d.statut] || [d.statut, ''];
      return { titre: d.titre || d.recompense_id, partenaire: [d.partenaire, d.valeur].filter(Boolean).join(' · '), statut: st[0], cls: st[1], date: d.cree_le ? new Date(d.cree_le).toLocaleDateString('fr-FR') : '',
        cout: fmtPts(d.cout), code: d.code || '', hasCode: !!d.code && d.statut !== 'refusee', note: d.note || '', hasNote: !!d.note && d.statut === 'refusee' };
    });
    var pct = Math.min(100, Math.round(solde / prochain * 100));
    return {
      connecte: co, deconnecte: !s.loggedIn, sql: co && E.err === 'sql', sqlAdmin: admin && E.err === 'sql', reseau: co && E.err === 'reseau', charge: co && !E.pts && !E.err, pret: pret,
      solde: fmtPts(solde), total: fmtPts(pts.total), depenses: fmtPts(pts.depenses), duJour: fmtPts(pts.du_jour) + ' / ' + MAX_JOUR + ' points gagnés aujourd’hui', palier: fmtPts(prochain),
      pct: pct + '%', msg: solde >= prochain ? 'Vous pouvez choisir un cadeau !' : 'Encore ' + fmtPts(prochain - solde) + ' points avant votre prochain cadeau.',
      items: items, hasItems: items.length > 0, rien: !items.length, mes: mes, hasMes: mes.length > 0, admin: admin,
      connexion: function () { app.setState({ loginOpen: true, linkSent: false }); dire('Connectez-vous : vos points des jeux comptent alors pour les cadeaux, sur tous vos appareils.'); },
      jouer: function () { app.setState({ jxTab: 'devine' }); },
      gerer: function () { if (window.CasaAdmin && window.CasaAdmin.editSection) window.CasaAdmin.editSection('CASA_RECOMPENSES'); }
    };
  }

  /* ================= la page ================= */
  function vals(a, ctx) {
    app = a;
    var s = a.state, tab = ['devine', 'cartes', 'cadeaux'].indexOf(s.jxTab) >= 0 ? s.jxTab : 'quiz';
    var cg = cagnotte();
    if (s.loggedIn) EnLigne.vider();
    var ongl = [['quiz', 'Le quiz du bus', 'Foot, basket, hand, volley, hockey', '🚌', 'Quiz'], ['devine', 'Devine le joueur', 'Son parcours sur la carte', '📍', 'Devine'], ['cartes', 'Mes cartes', cg.solde + ' points', '🎴', 'Cartes'], ['cadeaux', 'Cadeaux BE+', fmtPts(PALIER) + ' points', '🎁', 'Cadeaux']];
    var dv = mem.devine[jour()];
    var Q = tab === 'quiz' ? valsQuiz(s) : {}, N = tab === 'quiz' ? valsReseau(s) : {};
    if (N.actif) { Q.reglage = false; Q.enJeu = false; Q.fini = false; }
    Q.reglageTour = !!(Q.reglage && Q.modeTour); Q.reglageReseau = !!(Q.reglage && Q.modeReseau);
    // Pendant une partie, la page se concentre sur le jeu : en-tête et onglets repliés, une barre « Quitter » en haut
    var F = Q.enJeu ? { titre: 'Le quiz du bus', quitter: Q.quitter } : N.actif ? { titre: 'Quiz · chacun son téléphone', quitter: N.quitter } : null;
    var prochain = PRIX_CARTE - (cg.solde % PRIX_CARTE);
    return {
      focus: !!F, focusCls: F ? 'is-focus' : '', focusTitre: F ? F.titre : '', focusQuitter: F ? F.quitter : function () {},
      tabs: ongl.map(function (o) {
        var ep = EnLigne.etat.pts, badge = o[0] === 'devine' && dv && dv.fini ? '✓' : o[0] === 'cartes' && cg.solde >= PRIX_CARTE ? String(Math.floor(cg.solde / PRIX_CARTE)) : o[0] === 'cadeaux' && ep && ep.total - ep.depenses >= PALIER ? '🎁' : '';
        return { label: o[1], sub: o[2], ic: o[3], court: o[4], badge: badge, hasBadge: !!badge, cls: tab === o[0] ? 'is-on' : '', sel: tab === o[0] ? 'true' : 'false', go: function () { a.setState({ jxTab: o[0] }); } };
      }),
      isQuiz: tab === 'quiz', isDevine: tab === 'devine', isCartes: tab === 'cartes', isCadeaux: tab === 'cadeaux',
      pts: { solde: String(cg.solde), dispo: Math.floor(cg.solde / PRIX_CARTE), msg: cg.solde >= PRIX_CARTE ? Math.floor(cg.solde / PRIX_CARTE) + ' carte' + (cg.solde >= 2 * PRIX_CARTE ? 's' : '') + ' joueur à débloquer' : 'Encore ' + (PRIX_CARTE - cg.solde) + ' points pour une carte joueur', voir: voirCartes, show: tab !== 'cartes' && tab !== 'cadeaux',
        pct: Math.round((PRIX_CARTE - prochain) / PRIX_CARTE * 100) + '%', aDebloquer: cg.solde >= PRIX_CARTE },
      quiz: Q, net: N, devine: tab === 'devine' ? valsDevine(s) : {},
      cartes: tab === 'cartes' ? valsCartes(s, ctx) : {}, cadeaux: tab === 'cadeaux' ? valsCadeaux(s) : {}
    };
  }
  return { vals: vals, _banque: banque, _devine: dvDuJour, _dvJoueurs: dvJoueurs, _selection: selection, _crediter: crediter, _cagnotte: cagnotte, _enLigne: EnLigne, PRIX_CARTE: PRIX_CARTE, PALIER: PALIER };
})();
