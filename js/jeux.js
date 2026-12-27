/*!
 * Casa Besports — la rubrique « Jeux » de l'application (#/jeux)
 *
 *  1. Le quiz du bus : culture générale du sport international (football, basket, handball, volley, hockey),
 *     tiré au hasard par sport et par thème. Deux façons de jouer :
 *       - un seul téléphone qui tourne, chacun son tour (marche sans réseau) ;
 *       - chacun son téléphone, en réseau : mêmes questions en même temps, salle à code (Supabase Realtime).
 *     Chrono de 20 s facultatif, 10 points par bonne réponse + bonus de rapidité, podium final.
 *     Questions : contenus/quiz-sports.js, plus celles ajoutées dans Admin › Contenus › « Jeux : questions du quiz ».
 *  2. La Grille BE+ : une grille 3 × 3 par jour (clubs, pays, palmarès), trouver un joueur par case en 9 essais.
 *     Joueurs et critères : contenus/grille-joueurs.js.
 *     À deux : une grille neuve, chacun son tour, trois cases alignées pour gagner (un téléphone, ou chacun le sien avec un code).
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
  ['grille'].forEach(function (k) { if (!mem[k] || typeof mem[k] !== 'object') mem[k] = {}; });
  function save() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} }

  var norm = function (t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim(); };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var isoDay = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var jour = function () { return isoDay(new Date()); };
  var veille = function (iso) { var d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() - 1); return isoDay(d); };
  // Tirage identique pour tout le monde le même jour (La Grille BE+)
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
      grilleMode: ['solo', 'deux', 'reseau'].indexOf(r.grilleMode) >= 0 ? r.grilleMode : 'solo', duelChrono: r.duelChrono !== false,
      duelNoms: Array.isArray(r.duelNoms) ? [String(r.duelNoms[0] || '').slice(0, 20), String(r.duelNoms[1] || '').slice(0, 20)] : ['', ''] };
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

  /* ================= 2. La Grille BE+ : une grille 3 × 3 par jour ================= */
  // Chaque jour, 3 critères en ligne (clubs) et 3 en colonne (clubs, pays, palmarès), les mêmes pour tout le monde.
  // Pour chaque case, un joueur qui coche les deux critères. 9 essais, un joueur ne sert qu'une fois.
  // Joueurs et critères : contenus/grille-joueurs.js. Une case n'est tirée que si au moins 2 joueurs y répondent.
  function serie(obj, gagne) {
    var n = 0, d = jour(); if (!obj[d] || !obj[d].fini) d = veille(d);
    while (obj[d] && obj[d].fini && (!gagne || gagne(obj[d]))) { n++; d = veille(d); }
    return n;
  }
  var ESSAIS = 9, POINTS_CASE = 15, BONUS_GRILLE = 15, MIN_REPONSES = 2;
  function grilleJoueurs() {
    return (window.CASA_GRILLE_JOUEURS || []).filter(function (l) { return Array.isArray(l) && l[0]; })
      .map(function (l) { return { nom: String(l[0]), pays: String(l[1] || ''), clubs: Array.isArray(l[2]) ? l[2] : [], pal: Array.isArray(l[3]) ? l[3] : [] }; });
  }
  function grilleCriteres() {
    var C = window.CASA_GRILLE_CRITERES || {}, out = { clubs: [], autres: [] };
    Object.keys(C.clubs || {}).forEach(function (k) { out.clubs.push({ id: 'club:' + k, type: 'Club', label: C.clubs[k], test: function (j) { return j.clubs.indexOf(k) >= 0; } }); });
    Object.keys(C.pays || {}).forEach(function (k) { out.autres.push({ id: 'pays:' + k, type: 'Pays', label: C.pays[k], test: function (j) { return j.pays === k; } }); });
    Object.keys(C.palmares || {}).forEach(function (k) { out.autres.push({ id: 'pal:' + k, type: 'Palmarès', label: C.palmares[k], test: function (j) { return j.pal.indexOf(k) >= 0; } }); });
    return out;
  }
  var grilleCache = {};
  function tirerGrille(d) { return tirerGrilleCle('grille:' + d); }
  // Même tirage pour une même clé (la grille du jour : « grille:2026-12-10 » ; une partie à deux : clé au hasard)
  function tirerGrilleCle(d) {
    if (grilleCache[d] !== undefined) return grilleCache[d];
    var J = grilleJoueurs(), C = grilleCriteres(), r = rng(hash(d)), res = null;
    if (J.length && C.clubs.length >= 4) {
      for (var t = 0; t < 600 && !res; t++) {
        var lignes = melange(C.clubs, r).slice(0, 3);
        // En colonne : un mélange de clubs, de pays et de palmarès (au moins un critère qui n'est pas un club)
        var pool = melange(C.clubs.filter(function (c) { return lignes.indexOf(c) < 0; }).concat(C.autres), r);
        var cols = pool.slice(0, 3);
        if (!cols.some(function (c) { return c.type !== 'Club'; })) continue;
        var ok = true, rep = [];
        for (var i = 0; i < 3 && ok; i++) for (var k = 0; k < 3 && ok; k++) {
          var m = J.filter(function (j) { return lignes[i].test(j) && cols[k].test(j); });
          if (m.length < MIN_REPONSES) ok = false; else rep.push(m.map(function (j) { return j.nom; }));
        }
        if (ok) res = { lignes: lignes, cols: cols, rep: rep, id: lignes.concat(cols).map(function (c) { return c.id; }).join('|') };
      }
    }
    grilleCache[d] = res;
    return res;
  }
  function valsGrille(s) {
    var d = jour(), G = tirerGrille(d);
    if (!G) return { has: false, vide: true };
    var J = grilleJoueurs();
    var etat = mem.grille[d];
    if (!etat || etat.id !== G.id) etat = mem.grille[d] = { id: G.id, c: [null, null, null, null, null, null, null, null, null], e: 0, rates: [], fini: false };
    var nbOk = etat.c.filter(Boolean).length;
    var sel = typeof s.jxCase === 'number' && s.jxCase >= 0 && s.jxCase < 9 && !etat.c[s.jxCase] && !etat.fini ? s.jxCase : -1;
    var saisie = s.jxGr || '';
    var terminer = function () {
      if (etat.fini) return;
      etat.fini = true; nbOk = etat.c.filter(Boolean).length;
      etat.pts = nbOk * POINTS_CASE + (nbOk === 9 ? BONUS_GRILLE : 0);
      etat.credit = crediter(etat.pts, 'grille:' + d);
      save(); app.setState({ jxCase: -1, jxGr: '' });
    };
    var tenter = function (essai) {
      if (etat.fini || sel < 0) return;
      var g = String(essai == null ? saisie : essai).trim(); if (!g) { dire('Écrivez le nom d’un joueur.'); return; }
      var j = J.find(function (x) { return norm(x.nom) === norm(g); });
      if (!j) { dire('Ce joueur n’est pas dans la grille : choisissez un nom parmi les suggestions.'); return; }
      if (etat.c.some(function (x) { return x && norm(x) === norm(j.nom); })) { dire(j.nom + ' est déjà dans votre grille : un joueur ne sert qu’une fois.'); return; }
      etat.e++;
      var li = Math.floor(sel / 3), co = sel % 3;
      if (G.lignes[li].test(j) && G.cols[co].test(j)) { etat.c[sel] = j.nom; dire('Bien joué : ' + j.nom); }
      else { etat.rates = (etat.rates || []).concat([j.nom]).slice(-9); dire('Raté : ' + j.nom + ' ne coche pas « ' + G.lignes[li].label + ' » et « ' + G.cols[co].label + ' ».'); }
      save();
      if (etat.e >= ESSAIS || etat.c.every(Boolean)) { terminer(); return; }
      app.setState({ jxCase: etat.c[sel] ? -1 : sel, jxGr: '' });
    };
    var reste = ESSAIS - etat.e;
    var lignes = G.lignes.map(function (L, li) {
      return { label: L.label, type: L.type, cases: [0, 1, 2].map(function (co) {
        var i = li * 3 + co, nom = etat.c[i], rep = G.rep[i];
        return { nom: nom || '', ok: !!nom, libre: !nom && !etat.fini, manque: !nom && etat.fini,
          cls: (nom ? 'is-ok' : '') + (i === sel ? ' is-sel' : '') + (!nom && etat.fini ? ' is-manque' : ''),
          aria: L.label + ' et ' + G.cols[co].label + (nom ? ' : ' + nom : ' : case à remplir'),
          exemples: etat.fini ? rep.filter(function (n) { return n !== nom; }).slice(0, 3).join(', ') : '', nbRep: String(rep.length),
          choisir: function () { if (!nom && !etat.fini) app.setState({ jxCase: i, jxGr: '' }); } };
      }) };
    });
    var emoji = [0, 1, 2].map(function (li) { return [0, 1, 2].map(function (co) { return etat.c[li * 3 + co] ? '🟨' : '⬛'; }).join(''); }).join('\n');
    return {
      has: true, vide: false, fini: etat.fini, joue: !etat.fini,
      pts: String(POINTS_CASE), bonus: String(BONUS_GRILLE), max: String(9 * POINTS_CASE + BONUS_GRILLE),
      cols: G.cols.map(function (c) { return { label: c.label, type: c.type }; }), lignes: lignes,
      choix: sel >= 0, choixTxt: sel >= 0 ? G.lignes[Math.floor(sel / 3)].label + ' × ' + G.cols[sel % 3].label : '',
      saisie: saisie, onSaisie: function (e) { app.setState({ jxGr: e.target.value }); },
      onTouche: function (e) { if (e && e.key === 'Enter') { e.preventDefault(); tenter(e.target.value); } },
      valider: function () { tenter(); }, annuler: function () { app.setState({ jxCase: -1, jxGr: '' }); },
      terminer: terminer,
      noms: J.map(function (j) { return { n: j.nom }; }).sort(function (a, b) { return a.n.localeCompare(b.n, 'fr'); }),
      reste: reste + ' essai' + (reste > 1 ? 's' : '') + ' restant' + (reste > 1 ? 's' : ''), score: nbOk + ' / 9',
      rates: (etat.rates || []).map(function (n) { return { nom: n }; }), hasRates: !!(etat.rates && etat.rates.length),
      resultat: nbOk === 9 ? 'Grille parfaite ! 9 cases sur 9.' : nbOk + ' case' + (nbOk > 1 ? 's' : '') + ' sur 9 : ' + (etat.pts || 0) + ' points.',
      gain: etat.credit ? texteGain(etat.credit.pts, etat.credit.plafond, '') : '', hasGain: !!(etat.fini && etat.credit), voirCartes: voirCartes,
      serie: String(serie(mem.grille, function (x) { return x.c && x.c.filter(Boolean).length >= 5; })),
      partager: function () { partager('La Grille BE+ · ' + d.split('-').reverse().slice(0, 2).join('/') + ' · ' + nbOk + '/9\n' + emoji + '\n' + adresse()); }
    };
  }
  /* ================= 2 bis. La Grille BE+ à deux ================= */
  // Une grille neuve à chaque partie (la grille du jour reste intacte). Chacun son tour : on touche une case libre
  // et on donne un joueur qui coche sa ligne et sa colonne. Bonne réponse : la case prend votre couleur.
  // Raté, « Passer » ou temps écoulé (30 s, facultatif) : la main passe. Un joueur ne sert qu'une fois dans la partie.
  // Trois cases alignées (ligne, colonne, diagonale) : gagné. Grille pleine : celui qui a le plus de cases gagne.
  // Points pour les cartes : 15 par case prise, 30 de bonus pour le gagnant.
  // Deux façons : un téléphone qu'on se passe, ou chacun le sien (code à 4 caractères, même canal que le quiz).
  var DUEL_TOUR = 30, DUEL_BONUS = 30, ALIGNES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  function duelNouveau(joueurs, commence) {
    var cle = 'duel:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    var G = tirerGrilleCle(cle); if (!G) return null;
    return { cle: cle, G: G, c: [null, null, null, null, null, null, null, null, null], commence: commence || 0, tour: commence || 0,
      joueurs: joueurs.map(function (j) { return { id: j.id || '', nom: j.nom, cases: 0, pts: 0 }; }),
      utilises: [], dernier: '', dernierOk: false, fini: false, gagnant: -1, ligne: null, debutTour: Date.now(), chrono: !!reglages.duelChrono };
  }
  function duelCoup(D, k, i, saisie) {
    if (!D || D.fini) return { err: 'La partie est terminée.' };
    if (k !== D.tour) return { err: 'Ce n’est pas votre tour.' };
    if (!(i >= 0 && i < 9) || D.c[i]) return { err: 'Touchez d’abord une case libre.' };
    var g = String(saisie == null ? '' : saisie).trim(); if (!g) return { err: 'Écrivez le nom d’un joueur.' };
    var j = grilleJoueurs().find(function (x) { return norm(x.nom) === norm(g); });
    if (!j) return { err: 'Ce joueur n’est pas dans la liste : choisissez un nom parmi les suggestions.' };
    if (D.utilises.some(function (n) { return norm(n) === norm(j.nom); })) return { err: j.nom + ' a déjà servi dans cette partie : un joueur ne sert qu’une fois.' };
    var li = Math.floor(i / 3), co = i % 3, qui = D.joueurs[k], ok = D.G.lignes[li].test(j) && D.G.cols[co].test(j);
    if (ok) { D.c[i] = { nom: j.nom, j: k }; qui.cases++; D.utilises.push(j.nom); D.dernier = qui.nom + ' prend la case avec ' + j.nom + '.'; }
    else D.dernier = qui.nom + ' rate : ' + j.nom + ' ne coche pas « ' + D.G.lignes[li].label + ' » et « ' + D.G.cols[co].label + ' ».';
    D.dernierOk = ok;
    var a = ALIGNES.find(function (l) { return D.c[l[0]] && D.c[l[1]] && D.c[l[2]] && D.c[l[0]].j === D.c[l[1]].j && D.c[l[1]].j === D.c[l[2]].j; });
    if (a) duelFinir(D, D.c[a[0]].j, a);
    else if (D.c.every(Boolean)) duelArreter(D);
    else { D.tour = 1 - D.tour; D.debutTour = Date.now(); }
    return { ok: ok };
  }
  function duelPasser(D, k, temps) {
    if (!D || D.fini || k !== D.tour) return;
    D.dernier = D.joueurs[k].nom + (temps ? ' : temps écoulé, la main passe.' : ' passe son tour.'); D.dernierOk = false;
    D.tour = 1 - D.tour; D.debutTour = Date.now();
  }
  function duelFinir(D, g, ligne) {
    D.fini = true; D.gagnant = g; D.ligne = ligne || null;
    D.joueurs.forEach(function (j, k) { j.pts = j.cases * POINTS_CASE + (k === g ? DUEL_BONUS : 0); });
  }
  // Fin sans alignement (grille pleine, ou « Terminer la partie ») : le plus de cases gagne
  function duelArreter(D) {
    if (!D || D.fini) return;
    var a = D.joueurs[0].cases, b = D.joueurs[1].cases;
    duelFinir(D, a > b ? 0 : b > a ? 1 : -1, null);
  }
  // Ce que voient les joueurs (envoyé tel quel au téléphone de l'adversaire en réseau)
  function duelPublic(D) {
    return { cle: D.cle, lignes: D.G.lignes.map(function (c) { return { label: c.label, type: c.type }; }), cols: D.G.cols.map(function (c) { return { label: c.label, type: c.type }; }),
      c: D.c, joueurs: D.joueurs, tour: D.tour, utilises: D.utilises, dernier: D.dernier, dernierOk: D.dernierOk, fini: D.fini, gagnant: D.gagnant, ligne: D.ligne,
      chrono: D.chrono, restant: D.chrono && !D.fini ? Math.max(0, DUEL_TOUR * 1000 - (Date.now() - D.debutTour)) : 0, rep: D.fini ? D.G.rep : null };
  }
  function nomDuel(i) { var n = String(reglages.duelNoms[i] || '').trim(); return n || 'Joueur ' + (i + 1); }
  function textePartageDuel(P) {
    var t = P.gagnant >= 0 ? P.joueurs[P.gagnant].nom + ' gagne' : 'Égalité';
    var g = [0, 1, 2].map(function (li) { return [0, 1, 2].map(function (co) { var x = P.c[li * 3 + co]; return x ? (x.j === 0 ? '🟦' : '🟨') : '⬜'; }).join(''); }).join('\n');
    return 'La Grille BE+ à deux · ' + t + '\n' + P.joueurs.map(function (j) { return j.nom + ' : ' + j.cases + ' case' + (j.cases > 1 ? 's' : ''); }).join(' · ') + '\n' + g + '\n' + adresse();
  }

  // ----- un téléphone qu'on se passe -----
  var duel = null, duelTic = null;
  function duelLancer() {
    var D = duelNouveau([{ nom: nomDuel(0) }, { nom: nomDuel(1) }], duel && duel.D ? 1 - duel.D.commence : 0);
    if (!D) { dire('La grille se prépare : réessayez dans un instant.'); return; }
    duel = { D: D, credit: null };
    if (duelTic) clearInterval(duelTic);
    duelTic = setInterval(function () {
      if (!duel || duel.D.fini) { clearInterval(duelTic); duelTic = null; return; }
      if (duel.D.chrono && Date.now() - duel.D.debutTour >= DUEL_TOUR * 1000) { duelPasser(duel.D, duel.D.tour, true); if (app) app.setState({ jxDCase: -1, jxDGr: '' }); }
      if (duel.D.chrono && app && app.state.view === 'jeux') rafraichir();
    }, 1000);
    if (app) app.setState({ jxDCase: -1, jxDGr: '' }); rafraichir(); versLeJeu();
  }
  function duelQuitter() { duel = null; if (duelTic) { clearInterval(duelTic); duelTic = null; } rafraichir(); }
  function duelMoi(k) {
    if (!duel || !duel.D.fini || duel.credit) return;
    var j = duel.D.joueurs[k], g = crediter(j.pts, 'gduel:' + duel.D.cle);
    duel.credit = { nom: j.nom, pts: g.pts, plafond: g.plafond }; rafraichir();
  }

  // ----- chacun son téléphone : l'organisateur fait l'arbitre -----
  var dnet = null;
  function dStatut(st) { if (!dnet) return; dnet.statut = st; rafraichir(); }
  function dEtat() { return { t: 'etat', code: dnet.code, salle: dnet.salle, P: dnet.D ? duelPublic(dnet.D) : null }; }
  function dDiffuser() { if (!dnet || dnet.role !== 'hote') return; var m = dEtat(); dnet.canal.envoyer(m); dnet.P = m.P; dnet.recuLe = Date.now(); dCredit(); rafraichir(); }
  function dIdx(P, id) { return P ? P.joueurs.findIndex(function (j) { return j.id === id; }) : -1; }
  function dCredit() {
    var P = dnet && dnet.P; if (!P || !P.fini || dnet.creditCle === P.cle) return;
    var k = dIdx(P, MOI); dnet.creditCle = P.cle;
    if (k >= 0) { var g = crediter(P.joueurs[k].pts, 'gduel:' + P.cle + ':' + MOI); dnet.credit = { nom: P.joueurs[k].nom, pts: g.pts, plafond: g.plafond }; } else dnet.credit = null;
  }
  function dCreer() {
    var nom = prenomReseau(); if (!nom) { dire('Écrivez d’abord votre prénom.'); return; }
    dnet = { role: 'hote', code: nouveauCode(), statut: 'connexion', salle: [{ id: MOI, nom: nom }], D: null, P: null, credit: null };
    dnet.canal = ouvrirCanal(dnet.code, dRecuHote, dStatut, 'casa-grille-');
    dnet.battement = setInterval(dDiffuser, 2500);
    dnet.tic = setInterval(function () {
      var D = dnet && dnet.D; if (!D || D.fini || !D.chrono) return;
      if (Date.now() - D.debutTour >= DUEL_TOUR * 1000) { duelPasser(D, D.tour, true); if (app) app.setState({ jxDCase: -1, jxDGr: '' }); dDiffuser(); }
      else if (app && app.state.view === 'jeux') rafraichir();
    }, 1000);
    rafraichir(); versLeJeu();
  }
  function dRecuHote(m) {
    if (!dnet || !m || !m.t) return;
    var D = dnet.D;
    if (m.t === 'rejoint' && m.id && m.nom) {
      var x = dnet.salle.find(function (j) { return j.id === m.id; });
      if (x) x.nom = String(m.nom).slice(0, 20);
      else if (dnet.salle.length < 2 && !D) dnet.salle.push({ id: m.id, nom: String(m.nom).slice(0, 20) });
      dDiffuser();
    } else if (m.t === 'part' && m.id && m.id !== MOI) {
      if (D && !D.fini && dIdx(D, m.id) >= 0) { duelArreter(D); D.dernier = (D.joueurs[dIdx(D, m.id)].nom) + ' a quitté la partie.'; }
      dnet.salle = dnet.salle.filter(function (j) { return j.id !== m.id; }); dDiffuser();
    } else if (m.t === 'coup' && D) {
      var r = duelCoup(D, dIdx(D, m.id), +m.i, m.nom);
      if (r.err) dnet.canal.envoyer({ t: 'refus', id: m.id, msg: r.err }); else dDiffuser();
    } else if (m.t === 'passe' && D) { duelPasser(D, dIdx(D, m.id), false); dDiffuser(); }
  }
  function dLancer() {
    if (!dnet || dnet.role !== 'hote') return;
    if (dnet.salle.length < 2) { dire('Attendez que votre adversaire rejoigne la partie avec le code ' + dnet.code + '.'); return; }
    var D = duelNouveau(dnet.salle, dnet.D ? 1 - dnet.D.commence : Math.floor(Math.random() * 2));
    if (!D) { dire('La grille se prépare : réessayez dans un instant.'); return; }
    dnet.D = D; dnet.credit = null; if (app) app.setState({ jxDCase: -1, jxDGr: '' }); dDiffuser(); versLeJeu();
  }
  function dRejoindre(code) {
    var nom = prenomReseau(); if (!nom) { dire('Écrivez d’abord votre prénom.'); return; }
    code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    if (code.length !== 4) { dire('Le code de la partie a 4 caractères.'); return; }
    dnet = { role: 'invite', code: code, statut: 'connexion', salle: null, P: null, credit: null, introuvable: false };
    dnet.canal = ouvrirCanal(code, dRecuInvite, dStatut, 'casa-grille-');
    var bonjour = function () { if (dnet && dnet.role === 'invite' && (!dnet.salle || !dnet.salle.some(function (j) { return j.id === MOI; })) && !dnet.P) dnet.canal.envoyer({ t: 'rejoint', id: MOI, nom: nom }); };
    bonjour(); dnet.battement = setInterval(bonjour, 2500);
    dnet.attente = setTimeout(function () { if (dnet && dnet.role === 'invite' && !dnet.salle) { dnet.introuvable = true; rafraichir(); } }, 9000);
    dnet.tic = setInterval(function () { if (dnet && dnet.P && dnet.P.chrono && !dnet.P.fini && app && app.state.view === 'jeux') rafraichir(); }, 1000);
    rafraichir(); versLeJeu();
  }
  function dRecuInvite(m) {
    if (!dnet || !m) return;
    if (m.t === 'fin-hote') { dnet.ferme = true; rafraichir(); return; }
    if (m.t === 'refus' && m.id === MOI) { dire(m.msg || 'Coup refusé.'); return; }
    if (m.t !== 'etat') return;
    var avant = dnet.P;
    if (m.P && (!avant || avant.cle !== m.P.cle || avant.tour !== m.P.tour)) { if (app) app.setState({ jxDCase: -1, jxDGr: '' }); }
    dnet.salle = m.salle || []; dnet.P = m.P || null; dnet.recuLe = Date.now(); dnet.introuvable = false;
    dCredit(); rafraichir();
  }
  function dJouer(i, nom) {
    var P = dnet && dnet.P; if (!P) return;
    if (dnet.role === 'hote') {
      var r = duelCoup(dnet.D, dIdx(P, MOI), i, nom);
      if (r.err) { dire(r.err); return; }
      if (app) app.setState({ jxDCase: -1, jxDGr: '' }); dDiffuser(); return;
    }
    // Côté invité : on vérifie ce qu'on peut avant d'envoyer, l'organisateur revérifie tout
    var g = String(nom == null ? '' : nom).trim(); if (!g) { dire('Écrivez le nom d’un joueur.'); return; }
    var j = grilleJoueurs().find(function (x) { return norm(x.nom) === norm(g); });
    if (!j) { dire('Ce joueur n’est pas dans la liste : choisissez un nom parmi les suggestions.'); return; }
    if ((P.utilises || []).some(function (n) { return norm(n) === norm(j.nom); })) { dire(j.nom + ' a déjà servi dans cette partie : un joueur ne sert qu’une fois.'); return; }
    dnet.canal.envoyer({ t: 'coup', id: MOI, i: i, nom: j.nom });
    if (app) app.setState({ jxDCase: -1, jxDGr: '' });
  }
  function dPasser() {
    if (!dnet || !dnet.P) return;
    if (dnet.role === 'hote') { duelPasser(dnet.D, dIdx(dnet.P, MOI), false); dDiffuser(); }
    else dnet.canal.envoyer({ t: 'passe', id: MOI });
  }
  function dQuitter() {
    if (!dnet) return;
    clearInterval(dnet.battement); clearInterval(dnet.tic); clearTimeout(dnet.attente);
    dnet.canal.envoyer(dnet.role === 'hote' ? { t: 'fin-hote' } : { t: 'part', id: MOI });
    setTimeout(function (c) { c.fermer(); }.bind(null, dnet.canal), 300);
    dnet = null; rafraichir();
  }

  // ----- l'écran de la partie à deux (le même pour les deux façons de jouer) -----
  function valsPlateau(P, o, s) {
    var peut = !P.fini && o.peut;
    var sel = peut && typeof s.jxDCase === 'number' && s.jxDCase >= 0 && s.jxDCase < 9 && !P.c[s.jxDCase] ? s.jxDCase : -1;
    var restant = P.chrono && !P.fini ? Math.max(0, P.restant - (o.recuLe ? Date.now() - o.recuLe : 0)) : 0, reste = Math.ceil(restant / 1000);
    var jouer = function (v) { if (sel < 0) { dire('Touchez d’abord une case libre.'); return; } o.jouer(sel, v); };
    var lignes = P.lignes.map(function (L, li) {
      return { label: L.label, type: L.type, cases: [0, 1, 2].map(function (co) {
        var i = li * 3 + co, x = P.c[i], gagne = !!(P.ligne && P.ligne.indexOf(i) >= 0), rep = P.rep && P.rep[i] ? P.rep[i] : [];
        return { nom: x ? x.nom : '', qui: x ? P.joueurs[x.j].nom : '', ok: !!x, libre: !x && peut, manque: !x && P.fini,
          cls: (x ? 'is-j' + (x.j + 1) : '') + (i === sel ? ' is-sel' : '') + (gagne ? ' is-gagne' : '') + (!x && P.fini ? ' is-manque' : '') + (!x && !peut && !P.fini ? ' is-attente' : ''),
          aria: L.label + ' et ' + P.cols[co].label + (x ? ' : ' + x.nom + ', case de ' + P.joueurs[x.j].nom : ' : case libre'),
          exemples: P.fini ? rep.filter(function (n) { return !x || n !== x.nom; }).slice(0, 3).join(', ') : '', nbRep: String(rep.length),
          choisir: function () { if (!x && peut) app.setState({ jxDCase: i, jxDGr: '' }); } };
      }) };
    });
    var tourDe = P.joueurs[P.tour] ? P.joueurs[P.tour].nom : '';
    var fin = null;
    if (P.fini) {
      var g = P.gagnant;
      fin = { titre: g >= 0 ? P.joueurs[g].nom + ' gagne !' : 'Égalité !',
        sous: P.ligne ? 'Trois cases alignées' : g >= 0 ? 'Avec le plus de cases' : 'Autant de cases chacun',
        podium: P.joueurs.map(function (j, k) { return { k: k, j: j }; }).sort(function (a, b) { return (b.k === g) - (a.k === g) || b.j.cases - a.j.cases; }).map(function (x, n) {
          var moiOk = o.local && !o.credit;
          return { rang: x.k === g ? '🥇' : g < 0 ? '🤝' : '🥈', nom: x.j.nom + (o.moi === x.k ? ' (vous)' : ''), detail: x.j.cases + ' case' + (x.j.cases > 1 ? 's' : ''), pts: String(x.j.pts), cls: (x.k === g ? 'is-top ' : '') + 'is-j' + (x.k + 1) + (moiOk ? ' has-moi' : ''),
            cMoi: moiOk, moi: function () { o.moiFn(x.k); }, moiAria: 'C’est moi, ' + x.j.nom + ' : récupérer mes points' };
        }) };
    }
    return {
      peut: peut, attend: !P.fini && !o.peut, enCours: !P.fini, fini: P.fini, fin: fin || {},
      tourLabel: o.peut ? (o.local ? 'Au tour de' : 'À vous') : 'Au tour de', tourDe: o.peut && !o.local ? tourDe : tourDe, tourCls: 'is-j' + (P.tour + 1),
      score: P.joueurs.map(function (j, k) { return { nom: j.nom + (o.moi === k ? ' (vous)' : ''), cases: String(j.cases), cls: 'is-j' + (k + 1) + ((k === P.tour && !P.fini) || (P.fini && (P.gagnant === k || P.gagnant < 0)) ? ' is-on' : '') }; }),
      dernier: P.dernier || '', hasDernier: !!P.dernier && !P.fini, dernierCls: P.dernierOk ? 'is-ok' : 'is-rate',
      chrono: !!P.chrono && !P.fini, reste: String(reste), chronoPct: Math.round(restant / (DUEL_TOUR * 10)) + '%', urgent: reste <= 5 ? 'is-urgent' : '',
      cols: P.cols, lignes: lignes,
      choix: sel >= 0, choixTxt: sel >= 0 ? P.lignes[Math.floor(sel / 3)].label + ' × ' + P.cols[sel % 3].label : '',
      aide: peut && sel < 0, attente: 'Au tour de ' + tourDe + ' : attendez son coup.',
      saisie: s.jxDGr || '', onSaisie: function (e) { app.setState({ jxDGr: e.target.value }); },
      onTouche: function (e) { if (e && e.key === 'Enter') { e.preventDefault(); jouer(e.target.value); } },
      valider: function () { jouer(s.jxDGr); }, annuler: function () { app.setState({ jxDCase: -1, jxDGr: '' }); },
      passer: o.passer, peutArreter: !P.fini && !!o.arreter, arreter: o.arreter || function () {},
      utilises: (P.utilises || []).length ? 'Déjà utilisés : ' + P.utilises.join(', ') : '',
      hasGain: !!(P.fini && o.credit), gain: o.credit ? texteGain(o.credit.pts, o.credit.plafond, o.local ? o.credit.nom : '') : '', voirCartes: voirCartes,
      demandeMoi: !!(P.fini && o.local && !o.credit),
      rejouer: o.rejouer || null, peutRejouer: !!(P.fini && o.rejouer), reglages: o.reglages || function () {}, peutReglages: !!(P.fini && o.reglages),
      partager: function () { partager(textePartageDuel(P)); }
    };
  }
  function valsDuel(s) {
    var mode = reglages.grilleMode;
    var modes = [['solo', 'Seul', 'La grille du jour, 9 essais'], ['deux', 'À deux · un téléphone', 'Chacun son tour, on se le passe'], ['reseau', 'À deux · chacun le sien', 'Avec un code, en réseau']].map(function (m) {
      var on = mode === m[0];
      return { label: m[1], sub: m[2], cls: on ? 'is-on' : '', sel: on ? 'true' : 'false', pick: function () { reglages.grilleMode = m[0]; garderReglages(); rafraichir(); } };
    });
    var out = { modes: modes, choixMode: !duel && !dnet, isSolo: mode === 'solo' && !duel && !dnet, actif: !!(duel || dnet), noms: [],
      reglageDeux: mode === 'deux' && !duel && !dnet, reglageReseau: mode === 'reseau' && !duel && !dnet,
      chronoPressed: reglages.duelChrono ? 'true' : 'false', basculerChrono: function () { reglages.duelChrono = !reglages.duelChrono; garderReglages(); rafraichir(); },
      nom1: reglages.duelNoms[0], nom2: reglages.duelNoms[1],
      onNom1: function (e) { reglages.duelNoms[0] = String(e.target.value || '').slice(0, 20); garderReglages(); },
      onNom2: function (e) { reglages.duelNoms[1] = String(e.target.value || '').slice(0, 20); garderReglages(); },
      lancer: duelLancer,
      prenom: reglages.prenom, onPrenom: function (e) { reglages.prenom = String(e.target.value || '').slice(0, 20); garderReglages(); rafraichir(); },
      creer: dCreer, code: s.jxDCode || '', onCode: function (e) { app.setState({ jxDCode: String(e.target.value || '').toUpperCase().slice(0, 4) }); },
      onToucheCode: function (e) { if (e && e.key === 'Enter') { e.preventDefault(); dRejoindre(e.target.value); } }, rejoindre: function () { dRejoindre(s.jxDCode); },
      enJeu: false, p: {}, salle: false, connexion: false, introuvable: false, erreur: false, ferme: false, quitter: function () {}, quitterLabel: '' };
    if (duel || dnet) out.noms = grilleJoueurs().map(function (j) { return { n: j.nom }; }).sort(function (a, b) { return a.n.localeCompare(b.n, 'fr'); });
    if (duel) {
      var D = duel.D;
      out.enJeu = true; out.quitter = duelQuitter; out.quitterLabel = 'Arrêter la partie à deux';
      out.p = valsPlateau(duelPublic(D), { peut: true, local: true, moi: -1, credit: duel.credit, moiFn: duelMoi,
        jouer: function (i, v) { var r = duelCoup(D, D.tour, i, v); if (r.err) { dire(r.err); return; } vibrer(r.ok); dire(r.ok ? 'Bien joué !' : 'Raté : la main passe.'); app.setState({ jxDCase: -1, jxDGr: '' }); },
        passer: function () { duelPasser(D, D.tour, false); app.setState({ jxDCase: -1, jxDGr: '' }); },
        arreter: function () { if (confirm('Terminer la partie maintenant ? Celui qui a le plus de cases gagne.')) { duelArreter(D); rafraichir(); } },
        rejouer: duelLancer, reglages: duelQuitter }, s);
      return out;
    }
    if (dnet) {
      var hote = dnet.role === 'hote', P = hote && dnet.D ? duelPublic(dnet.D) : dnet.P;
      out.code = dnet.code; out.hote = hote; out.invite = !hote; out.quitter = dQuitter; out.quitterLabel = 'Quitter la partie';
      out.erreur = dnet.statut === 'err'; out.ferme = !!dnet.ferme;
      out.introuvable = !hote && dnet.introuvable && !dnet.salle;
      out.connexion = !out.erreur && !out.ferme && !out.introuvable && (dnet.statut === 'connexion' || (!hote && !dnet.salle));
      if (out.erreur || out.ferme || out.introuvable || out.connexion) return out;
      var salle = dnet.salle || [], la = salle.some(function (j) { return j.id === MOI; });
      if (!P) {
        out.salle = true;
        out.lobby = salle.map(function (j) { return { nom: j.nom + (j.id === MOI ? ' (vous)' : ''), cls: j.id === MOI ? 'is-moi' : '' }; });
        out.nbJoueurs = salle.length + ' joueur' + (salle.length > 1 ? 's' : '') + ' sur 2';
        out.lancerLabel = salle.length > 1 ? 'Lancer la partie' : 'En attente de votre adversaire…'; out.lancerDis = salle.length > 1 ? 'false' : 'true';
        out.lancer = dLancer;
        out.attente = !la ? (salle.length >= 2 ? 'La partie est complète : 2 joueurs au maximum.' : 'Connexion à la partie…') : 'En attente du lancement par l’organisateur…';
        return out;
      }
      var k = dIdx(P, MOI);
      out.enJeu = true;
      out.spectateur = k < 0;
      out.p = valsPlateau(P, { peut: k >= 0 && P.tour === k, local: false, moi: k, credit: dnet.credit, recuLe: hote ? 0 : dnet.recuLe,
        jouer: dJouer, passer: dPasser,
        arreter: hote ? function () { if (confirm('Terminer la partie maintenant ? Celui qui a le plus de cases gagne.')) { duelArreter(dnet.D); dDiffuser(); } } : null,
        rejouer: hote ? dLancer : null, reglages: null }, s);
      if (P.fini && !hote) out.p.attenteRevanche = true;
      return out;
    }
    return out;
  }
  /* ================= 3. Mes cartes : les points des jeux débloquent les cartes des joueurs des clubs ================= */
  // Les points gagnés au quiz et à La Grille BE+ s'additionnent dans une cagnotte (sur l'appareil, par compte).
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
    if (c.solde < PRIX_CARTE) { dire('Il faut ' + PRIX_CARTE + ' points pour débloquer une carte. Jouez au quiz ou à La Grille BE+.'); return; }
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
      solde: String(c.solde), dispo: String(Math.floor(c.solde / PRIX_CARTE)), prix: String(PRIX_CARTE), max: String(MAX_JOUR), grille: String(POINTS_CASE), grilleMax: String(9 * POINTS_CASE + BONUS_GRILLE),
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
      jouer: function () { app.setState({ jxTab: 'grille' }); },
      gerer: function () { if (window.CasaAdmin && window.CasaAdmin.editSection) window.CasaAdmin.editSection('CASA_RECOMPENSES'); }
    };
  }

  /* ================= la page ================= */
  function vals(a, ctx) {
    app = a;
    var s = a.state, tab = ['grille', 'cartes', 'cadeaux'].indexOf(s.jxTab) >= 0 ? s.jxTab : 'quiz';
    var cg = cagnotte();
    if (s.loggedIn) EnLigne.vider();
    var ongl = [['quiz', 'Le quiz du bus', 'Foot, basket, hand, volley, hockey', '🚌', 'Quiz'], ['grille', 'La Grille BE+', 'Seul ou à deux', '▦', 'Grille'], ['cartes', 'Mes cartes', cg.solde + ' points', '🎴', 'Cartes'], ['cadeaux', 'Cadeaux BE+', fmtPts(PALIER) + ' points', '🎁', 'Cadeaux']];
    var dv = mem.grille[jour()];
    var Q = tab === 'quiz' ? valsQuiz(s) : {}, N = tab === 'quiz' ? valsReseau(s) : {};
    if (N.actif) { Q.reglage = false; Q.enJeu = false; Q.fini = false; }
    Q.reglageTour = !!(Q.reglage && Q.modeTour); Q.reglageReseau = !!(Q.reglage && Q.modeReseau);
    var D = tab === 'grille' ? valsDuel(s) : {};
    // Pendant une partie, la page se concentre sur le jeu : en-tête et onglets repliés, une barre « Quitter » en haut
    var F = Q.enJeu ? { titre: 'Le quiz du bus', quitter: Q.quitter } : N.actif ? { titre: 'Quiz · chacun son téléphone', quitter: N.quitter } : D.actif ? { titre: 'La Grille BE+ à deux', quitter: D.quitter } : null;
    var prochain = PRIX_CARTE - (cg.solde % PRIX_CARTE);
    return {
      focus: !!F, focusCls: F ? 'is-focus' : '', focusTitre: F ? F.titre : '', focusQuitter: F ? F.quitter : function () {},
      tabs: ongl.map(function (o) {
        var ep = EnLigne.etat.pts, badge = o[0] === 'grille' && dv && dv.fini ? '✓' : o[0] === 'cartes' && cg.solde >= PRIX_CARTE ? String(Math.floor(cg.solde / PRIX_CARTE)) : o[0] === 'cadeaux' && ep && ep.total - ep.depenses >= PALIER ? '🎁' : '';
        return { label: o[1], sub: o[2], ic: o[3], court: o[4], badge: badge, hasBadge: !!badge, cls: tab === o[0] ? 'is-on' : '', sel: tab === o[0] ? 'true' : 'false', go: function () { a.setState({ jxTab: o[0] }); } };
      }),
      isQuiz: tab === 'quiz', isGrille: tab === 'grille', isCartes: tab === 'cartes', isCadeaux: tab === 'cadeaux',
      pts: { solde: String(cg.solde), dispo: Math.floor(cg.solde / PRIX_CARTE), msg: cg.solde >= PRIX_CARTE ? Math.floor(cg.solde / PRIX_CARTE) + ' carte' + (cg.solde >= 2 * PRIX_CARTE ? 's' : '') + ' joueur à débloquer' : 'Encore ' + (PRIX_CARTE - cg.solde) + ' points pour une carte joueur', voir: voirCartes, show: tab !== 'cartes' && tab !== 'cadeaux',
        pct: Math.round((PRIX_CARTE - prochain) / PRIX_CARTE * 100) + '%', aDebloquer: cg.solde >= PRIX_CARTE },
      quiz: Q, net: N, duel: D, grille: tab === 'grille' && reglages.grilleMode === 'solo' && !duel && !dnet ? valsGrille(s) : {},
      cartes: tab === 'cartes' ? valsCartes(s, ctx) : {}, cadeaux: tab === 'cadeaux' ? valsCadeaux(s) : {}
    };
  }
  return { vals: vals, _banque: banque, _grille: tirerGrille, _selection: selection, _crediter: crediter, _cagnotte: cagnotte, _duelNouveau: duelNouveau, _duelCoup: duelCoup, _enLigne: EnLigne, PRIX_CARTE: PRIX_CARTE, PALIER: PALIER };
})();
