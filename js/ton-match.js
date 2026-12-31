/*!
 * Casa Besports — « Ton match » (#/ton-match/<id du match>)
 *
 * La page de chaque match, qui vit toute la semaine. « Ton match compte. »
 *   Avant   : compo probable (le coach la fait évoluer jusqu'au coup d'envoi, versions datées, puis officielle et figée),
 *             mot du coach, « Qui sera là ? » (joueurs et supporters), covoiturage.
 *   Pendant : score et fil du match (un bouton par action), chat du match en direct, photos des supporters (validées avant
 *             d'apparaître), « M'alerter » (compo, buts, fin).
 *   Après   : vote pour le joueur du match (48 h, un vote par compte), résumé, visuel 4:5 à partager, offre du commerçant parrain.
 * Qui tient la page : l'administrateur, l'équipe BE+ (rédacteurs, collaborateurs, correspondants) et les personnes ajoutées
 * pour un match (le coach par exemple). Tout est vérifié par la base (RLS).
 * Base : supabase/ton-match.sql · alertes : fonction « ton-match » · guide : docs/TON-MATCH.md. Ce fichier ne contient aucune clé.
 */
var CasaTonMatch = (typeof window !== 'undefined' && window.CasaTonMatch) || (function () {
  'use strict';

  // ---------------------------------------------------------------- outils sans page (testables)
  // Lignes de joueurs : « 10 Sacha (C) » → { n: '10', nom: 'Sacha', cap: true }
  function lireJoueurs(txt) {
    return String(txt || '').split(/\n|;/).map(function (l) { return l.trim(); }).filter(Boolean).slice(0, 30).map(function (l) {
      var cap = /\((c|cap|capitaine)\)|\bcapitaine\b/i.test(l);
      l = l.replace(/\((c|cap|capitaine)\)|\bcapitaine\b/ig, '').trim();
      var m = l.match(/^#?(\d{1,3})[\s.\-–:]+(.+)$/);
      return { n: m ? m[1] : '', nom: (m ? m[2] : l).trim().slice(0, 40), cap: cap };
    }).filter(function (j) { return j.nom; });
  }
  function ecrireJoueurs(liste) { return (liste || []).map(function (j) { return (j.n ? j.n + ' ' : '') + j.nom + (j.cap ? ' (C)' : ''); }).join('\n'); }
  // Système « 4-3-3 » → lignes de joueurs (gardien d'abord) ; sans système valable : null
  function lignesSysteme(systeme, nb) {
    var p = String(systeme || '').split(/[-–.\s]+/).map(function (x) { return parseInt(x, 10); }).filter(function (x) { return x > 0 && x < 8; });
    var tot = p.reduce(function (a, b) { return a + b; }, 0);
    if (!p.length || tot + 1 !== nb) return null;
    return [1].concat(p);
  }
  function nomCourt(nom) {
    var p = String(nom || '').trim().split(/\s+/).filter(Boolean);
    return p.length ? (p[0] + (p[1] ? ' ' + p[1].charAt(0).toUpperCase() + '.' : '')).slice(0, 40) : '';
  }
  function pourcent(n, tot) { return tot > 0 ? Math.round(n / tot * 100) : 0; }
  function voteOuvert(d, now) { return !!(d && d.statut === 'fini' && d.fin_le && (now || Date.now()) - new Date(d.fin_le).getTime() < 48 * 3600 * 1000); }

  if (typeof document === 'undefined') return { lireJoueurs: lireJoueurs, ecrireJoueurs: ecrireJoueurs, lignesSysteme: lignesSysteme, nomCourt: nomCourt, pourcent: pourcent, voteOuvert: voteOuvert };

  // ---------------------------------------------------------------- outils DOM et données
  function el(tag, attrs) {
    var e = document.createElement(tag); attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) {
      var v = attrs[k]; if (v == null || v === false) return;
      if (k.slice(0, 2) === 'on' && typeof v === 'function') e.addEventListener(k.slice(2), v);
      else if (k === 'class') e.className = v; else if (k === 'value') e.value = v; else if (k === 'checked') e.checked = !!v; else if (k === 'style') e.setAttribute('style', v);
      else e.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) add(e, arguments[i]);
    return e;
  }
  function add(e, c) { if (arguments.length > 2) { for (var i = 1; i < arguments.length; i++) add(e, arguments[i]); return; } if (c == null || c === false) return; if (Array.isArray(c)) { c.forEach(function (x) { add(e, x); }); return; } e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c))); }
  function A() { return window.CasaAuth && window.CasaAuth.on ? window.CasaAuth : null; }
  function moi() { var a = A(); return a && a.user ? a.user.id : null; }
  function db(fn) { var a = A(); return a ? a.db(fn) : Promise.reject(new Error('Les comptes du site ne sont pas configurés.')); }
  function site() { return window.CasaSite || null; }
  function estSql(e) { return /tm_[a-z_]+|does not exist|PGRST20[25]|42P01|42883|schema cache/i.test(String((e && (e.message || e.code)) || e || '')); }
  function msg(e) { return String((e && e.message) || e || 'Une erreur est survenue.'); }
  function cfg() { return window.CASA_SUPABASE || {}; }
  function urlPhoto(chemin) { var u = (cfg().url || '') + '/storage/v1/object/public/ton-match/' + String(chemin).split('/').map(encodeURIComponent).join('/'); return window.CasaMedia ? window.CasaMedia(u) : u; }
  function heureDe(s) { var d = new Date(s); return isNaN(d) ? '' : d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); }
  function quandDe(s) { var d = new Date(s); return isNaN(d) ? '' : d.toLocaleString('fr-FR', { weekday: 'long', hour: '2-digit', minute: '2-digit' }).replace(':', ' h ').replace(/^./, function (c) { return c.toUpperCase(); }); }
  function dateMatch(iso) { if (!iso) return ''; var d = new Date(String(iso).slice(0, 10) + 'T12:00:00'); return isNaN(d) ? '' : d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, function (c) { return c.toUpperCase(); }); }
  function hFr(h) { var m = String(h || '').match(/^(\d{1,2})[:h ]+(\d{2})?/); return m ? parseInt(m[1], 10) + ' h' + (m[2] && m[2] !== '00' ? ' ' + m[2] : '') : String(h || ''); }
  function equipeNom(t) { return typeof window.cbNomEquipe === 'function' ? window.cbNomEquipe(t) : String(t || ''); }
  function sigle(t) { var p = String(t || '').replace(/[^A-Za-zÀ-ÿ0-9 ]/g, ' ').trim().split(/\s+/).filter(Boolean); return (p.length > 1 ? p.slice(0, 3).map(function (w) { return w.charAt(0); }).join('') : (p[0] || '?').slice(0, 3)).toUpperCase(); }

  // Le match vu par le site (Le Terrain) : données du calendrier et des résultats
  function matchSite(id) {
    try { var S = site(); var X = S && S.more ? S.more() : null; return ((X && X.matches) || []).find(function (m) { return m.id === id; }) || null; } catch (e) { return null; }
  }
  function compLabel(m) {
    try { var S = site(); var X = S.more(); var sp = (X.comps && X.comps[m.sport]) || []; var c = sp.find ? sp.find(function (x) { return x && x.id === m.comp; }) : null; return (c && c.label) || ''; } catch (e) { return ''; }
  }

  // ---------------------------------------------------------------- état
  var st = null;
  var TYPES = [['but', 'But', '⚽'], ['jaune', 'Carton jaune', ''], ['rouge', 'Carton rouge', ''], ['changement', 'Changement', '⇄'], ['arret', 'Arrêt décisif', '✋'], ['note', 'Autre', '•']];

  function ouvrir(id) {
    id = String(id || '').slice(0, 160);
    if (!id) return;
    if (st) { if (st.mid === id) return; fermer(true); }
    injecterStyles();
    var root = el('div', { id: 'tm', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Ton match' });
    st = { root: root, mid: id, m: matchSite(id), d: null, charge: true, sql: false, err: '', chiffres: {}, chat: [], trajets: [], photos: [], mesPlaces: [], pres: null, vote: null, suivi: false,
      editeur: false, onglet: null, edit: null, f: {}, back: document.activeElement, ovf: document.body.style.overflow, envoi: false };
    st.onKey = function (e) { if (e.key === 'Escape') { if (st.edit) { st.edit = null; draw(); } else fermer(); } };
    document.addEventListener('keydown', st.onKey); document.body.style.overflow = 'hidden';
    document.body.appendChild(root);
    try { if (!/^#\/ton-match\//.test(location.hash)) history.pushState(null, '', '#/ton-match/' + encodeURIComponent(id)); } catch (e) {}
    window.addEventListener('popstate', surRetour);
    draw(); charger();
    st.timer = setInterval(function () { if (!st || document.hidden) return; st.tick = (st.tick || 0) + 1; var direct = st.d && (st.d.statut === 'direct' || st.d.statut === 'mitemps');
      if (st.onglet === 'pendant' || direct) chargerChat(); if (st.tick % (direct ? 2 : 6) === 0) charger(true); }, 5000);
  }
  function fermer(sansHash) {
    if (!st) return; clearInterval(st.timer); document.removeEventListener('keydown', st.onKey); document.body.style.overflow = st.ovf || ''; st.root.remove();
    var b = st.back; st = null; if (b && b.focus) try { b.focus(); } catch (e) {}
    window.removeEventListener('popstate', surRetour);
    if (!sansHash && /^#\/ton-match\//.test(location.hash)) try { var S = site(); history.replaceState(null, '', location.pathname + location.search + (S && typeof window.cbRouteOf === 'function' && S.state.view !== 'home' ? window.cbRouteOf(S.state) : '#/')); } catch (e) {}
  }
  function surRetour() { if (st && !/^#\/ton-match\//.test(location.hash)) fermer(true); }
  function say(x) { if (site() && site().say) site().say(x); }
  function connexion() { fermer(); var S = site(); if (S) S.setState({ loginOpen: true, linkSent: false }); }

  function charger(silencieux) {
    if (!st) return; var mid = st.mid, root = st.root;
    if (!A()) { st.charge = false; draw(); return; }
    var p = [
      db(function (c) { return c.from('tm_matchs').select('*').eq('match_id', mid).maybeSingle(); }),
      db(function (c) { return c.rpc('tm_chiffres', { mid: mid }); }),
      db(function (c) { return c.from('tm_trajets').select('*').eq('match_id', mid).order('cree_le'); }),
      db(function (c) { return c.from('tm_photos').select('*').eq('match_id', mid).neq('statut', 'refuse').order('cree_le', { ascending: false }).limit(60); }),
      moi() ? db(function (c) { return c.rpc('tm_editeur', { mid: mid }); }) : Promise.resolve(false)
    ];
    if (moi() && !silencieux) {
      p.push(db(function (c) { return c.from('tm_presences').select('*').eq('match_id', mid).eq('user_id', moi()).maybeSingle(); }));
      p.push(db(function (c) { return c.from('tm_votes').select('joueur').eq('match_id', mid).eq('user_id', moi()).maybeSingle(); }));
      p.push(db(function (c) { return c.from('tm_suivis').select('match_id').eq('match_id', mid).eq('user_id', moi()).maybeSingle(); }));
      p.push(db(function (c) { return c.from('tm_places').select('trajet_id'); }));
    }
    Promise.all(p).then(function (r) {
      if (!st || st.root !== root) return;
      st.d = r[0] || null; st.chiffres = r[1] || {}; st.trajets = r[2] || []; st.photos = r[3] || []; st.editeur = r[4] === true;
      if (r.length > 5) { st.pres = r[5] || null; st.vote = r[6] ? r[6].joueur : null; st.suivi = !!r[7]; st.mesPlaces = (r[8] || []).map(function (x) { return x.trajet_id; }); }
      st.charge = false; st.sql = false;
      if (!st.onglet) st.onglet = !st.d || st.d.statut === 'avant' ? (st.m && st.m.status === 'done' ? 'apres' : 'avant') : st.d.statut === 'fini' ? 'apres' : 'pendant';
      if (!silencieux) chargerChat();
      redraw();
    }, function (e) { if (!st || st.root !== root) return; st.charge = false; st.sql = estSql(e); st.err = msg(e); if (!st.onglet) st.onglet = 'avant'; draw(); });
  }
  function chargerChat() {
    if (!st || !A()) return; var mid = st.mid, root = st.root;
    db(function (c) { return c.from('tm_chat').select('id,user_id,nom,texte,cree_le,masque').eq('match_id', mid).order('id', { ascending: false }).limit(60); }).then(function (r) {
      if (!st || st.root !== root) return; var avant = st.chat.length ? st.chat[0].id : 0; st.chat = r || [];
      if ((st.chat[0] ? st.chat[0].id : 0) !== avant) redraw();
    }, function () {});
  }

  // Ligne de la page du match : créée au premier enregistrement, avec la photo du match tel que le site le connaît
  function base() {
    var m = st.m || {};
    return { match_id: st.mid, sport: m.sport || null, competition: compLabel(m) || m.comp || null, dom: m.home || null, ext: m.away || null, date_match: m.date || null, heure: m.time || null, lieu: m.venue || null };
  }
  function enregistrer(champs, ok) {
    if (!st || st.envoi) return Promise.resolve(); st.envoi = true; draw();
    // Le match et la page sont fixés au moment du clic : si un autre match est ouvert pendant l'envoi,
    // la réponse est ignorée et aucune alerte ne part (sinon elle irait aux supporters de l'autre match).
    var ligne = Object.assign(st.d ? {} : base(), champs), mid = st.mid, root = st.root;
    var req = st.d ? db(function (c) { return c.from('tm_matchs').update(ligne).eq('match_id', mid).select().single(); })
      : db(function (c) { return c.from('tm_matchs').insert(ligne).select().single(); });
    var autre = function () { var e = new Error('Un autre match a été ouvert pendant l’enregistrement.'); e.autreMatch = true; return e; };
    return req.then(function (d) { if (!st || st.root !== root || !d || d.match_id !== mid) throw autre(); st.envoi = false; st.d = d; if (ok) say(ok); redraw(); return d; },
      function (e) { if (!st || st.root !== root) throw autre(); st.envoi = false; say(msg(e)); draw(); throw e; });
  }
  // mid : le match qui vient d'être enregistré (jamais « le match affiché maintenant »)
  function alerter(mid, genre, titre, texte) {
    var a = A(); if (!a || !mid || !st || st.mid !== mid) return;
    a.db(function (c) { return c.functions.invoke('ton-match', { body: { match_id: mid, genre: genre, titre: titre, texte: texte || '' } }); }).then(function (r) {
      if (r && r.envoyees) say('Alerte envoyée à ' + r.envoyees + ' appareil' + (r.envoyees > 1 ? 's' : '') + '.');
    }, function () {});
  }

  // ---------------------------------------------------------------- valeurs affichées
  function v() {
    var m = st.m || {}, d = st.d || {};
    var dom = equipeNom(d.dom || m.home), ext = equipeNom(d.ext || m.away);
    var statut = st.d ? d.statut : (m.status === 'done' ? 'fini' : m.status === 'live' ? 'direct' : 'avant');
    var hs = d.score_dom != null ? d.score_dom : (m.hs != null ? m.hs : null), as = d.score_ext != null ? d.score_ext : (m.as != null ? m.as : null);
    return { dom: dom, ext: ext, statut: statut, hs: hs, as: as, comp: d.competition || compLabel(m), sport: d.sport || m.sport || '', date: d.date_match || m.date, heure: d.heure || m.time || '', lieu: d.lieu || m.venue || '' };
  }
  function nomChat() { var S = site(), s = S && S.state || {}; var n = ''; try { n = localStorage.getItem('cb-tm-nom') || ''; } catch (e) {} return n || nomCourt(s.name) || 'Supporter'; }

  // ---------------------------------------------------------------- dessin
  function redraw() {
    if (!st) return;
    var a = document.activeElement, id = a && a.id && st.root.contains(a) ? a.id : null, s0 = null, s1 = null;
    try { if (id) { s0 = a.selectionStart; s1 = a.selectionEnd; } } catch (e) {}
    var y = st.root.scrollTop; draw(); st.root.scrollTop = y;
    if (id) { var n = document.getElementById(id); if (n) { n.focus(); try { if (s0 != null) n.setSelectionRange(s0, s1); } catch (e) {} } }
  }
  function draw() {
    if (!st) return; var r = st.root; r.innerHTML = '';
    if (!st.m && !st.d && !st.charge) {
      add(r, el('div', { class: 'tm-vide' }, el('button', { type: 'button', class: 'tm-x', 'aria-label': 'Fermer', onclick: function () { fermer(); } }, '×'),
        el('h2', {}, 'Ce match est introuvable'), el('p', {}, 'Il a peut-être été retiré du calendrier. Retrouvez tous les matchs sur Le Terrain.'),
        el('button', { type: 'button', class: 'tm-btn', onclick: function () { fermer(); if (site()) site().go('live'); } }, 'Ouvrir Le Terrain')));
      return;
    }
    var V = v();
    add(r, entete(V), parrain(), el('main', { class: 'tm-main' }, el('div', { class: 'tm-wrap' },
      st.sql ? el('p', { class: 'tm-note' }, 'Cette page se met en place : réessayez dans quelques minutes.') : null,
      st.onglet === 'avant' ? avant(V) : st.onglet === 'pendant' ? pendant(V) : apres(V))));
  }
  function entete(V) {
    var live = V.statut === 'direct' || V.statut === 'mitemps';
    var stTxt = V.statut === 'direct' ? 'En direct' + (st.d && st.d.minute ? ' · ' + st.d.minute + '′' : '') : V.statut === 'mitemps' ? 'Mi-temps' : V.statut === 'fini' ? 'Terminé' : (V.heure ? 'Coup d’envoi ' + hFr(V.heure) : 'À venir');
    var score = V.hs != null && V.as != null && V.statut !== 'avant' ? el('div', { class: 'tm-chiffres' }, String(V.hs), el('i', {}, '–'), String(V.as)) : el('div', { class: 'tm-chiffres tm-vs' }, 'VS');
    var nb = st.chiffres.suivis || 0;
    return el('section', { class: 'tm-tete' }, el('div', { class: 'tm-wrap' },
      el('div', { class: 'tm-haut' }, el('span', { class: 'tm-ariane' }, el('b', {}, 'Ton match'), [V.sport, V.comp].filter(Boolean).map(function (x) { return ' · ' + x; }).join('')),
        el('button', { type: 'button', class: 'tm-x', 'aria-label': 'Fermer', onclick: function () { fermer(); } }, '×')),
      el('div', { class: 'tm-affiche' },
        el('div', { class: 'tm-club tm-dom' }, el('div', {}, el('h2', {}, V.dom), el('small', {}, 'Domicile')), el('div', { class: 'tm-ecu' }, sigle(V.dom))),
        el('div', { class: 'tm-marque' }, score, el('div', { class: 'tm-statut' + (live ? ' is-live' : V.statut === 'fini' ? ' is-fini' : '') }, live ? el('span', { class: 'tm-pt' }) : null, stTxt)),
        el('div', { class: 'tm-club' }, el('div', { class: 'tm-ecu' }, sigle(V.ext)), el('div', {}, el('h2', {}, V.ext), el('small', {}, 'Extérieur')))),
      el('div', { class: 'tm-infos' }, V.date ? el('span', {}, dateMatch(V.date)) : null, V.lieu ? el('span', {}, V.lieu) : null,
        nb ? el('span', {}, el('b', {}, String(nb)), ' supporter' + (nb > 1 ? 's suivent' : ' suit') + ' ce match') : null),
      el('nav', { class: 'tm-onglets', 'aria-label': 'Les temps du match' }, [['avant', 'Avant', 'compo, présences, trajets'], ['pendant', 'Pendant', 'score, chat, photos'], ['apres', 'Après', 'vote, résumé, visuel']].map(function (o) {
        return el('button', { type: 'button', class: st.onglet === o[0] ? 'is-on' : '', 'aria-pressed': st.onglet === o[0] ? 'true' : 'false', onclick: function () { st.onglet = o[0]; st.edit = null; draw(); st.root.scrollTop = 0; if (o[0] === 'pendant') chargerChat(); } }, o[1], el('small', {}, o[2]));
      }))));
  }
  function ouvrirPartenaire() { var d = st.d || {}; var id = d.parrain_lien; fermer(); var S = site(); if (S) { if (id && /^[a-z0-9-]{1,60}$/.test(id)) S.go('partners', { partnerId: id }); else S.go('partners'); } }
  function parrain() {
    var d = st.d || {};
    if (d.parrain_nom) return el('div', { class: 'tm-parrain' }, el('div', { class: 'tm-wrap' },
      d.parrain_logo ? el('img', { class: 'tm-plogo', src: d.parrain_logo, alt: d.parrain_nom }) : el('div', { class: 'tm-plogo tm-plogo-v' }, sigle(d.parrain_nom)),
      el('p', {}, 'Ce match vous est offert par ', el('em', {}, d.parrain_nom)),
      el('button', { type: 'button', class: 'tm-btn tm-ligne', onclick: ouvrirPartenaire }, d.offre ? 'Voir son offre' : 'Découvrir')));
    return el('div', { class: 'tm-parrain' }, el('div', { class: 'tm-wrap' },
      el('p', {}, 'Commerçant du coin ? ', el('em', {}, 'Parrainez les matchs d’un club'), ' et retrouvez votre offre sur chaque page de match.'),
      el('button', { type: 'button', class: 'tm-btn tm-ligne', onclick: ouvrirPartenaire }, 'Devenir parrain')));
  }
  function bloc(titre, sous, corps, actions) {
    return el('section', { class: 'tm-bloc' }, el('h3', {}, el('span', { class: 'tm-bt' }, titre), sous ? el('span', { class: 'tm-bs' }, sous) : null, actions || null), el('div', { class: 'tm-corps' }, corps));
  }
  function secTitre(a, b) { return el('div', { class: 'tm-sec' }, el('b', {}, a), ' ' + b); }
  function btnEdit(nom, label) { return st.editeur ? el('button', { type: 'button', class: 'tm-mini', onclick: function () { st.edit = st.edit === nom ? null : nom; prepForm(nom); draw(); } }, st.edit === nom ? 'Fermer' : label) : null; }
  function champ(id, label, attrs, type) {
    attrs = Object.assign({ id: 'tm-f-' + id, value: st.f[id] != null ? st.f[id] : '', oninput: function (e) { st.f[id] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; } }, attrs || {});
    var input = type === 'area' ? el('textarea', attrs) : el('input', attrs);
    if (type === 'area') input.value = attrs.value;
    return el('label', { class: 'tm-champ' }, el('span', {}, label), input);
  }
  // parDefaut : coché si rien n'a encore été choisi (vrai sauf indication contraire)
  function caseACocher(id, label, parDefaut) {
    var coche = st.f[id] == null ? parDefaut !== false : st.f[id] === true;
    return el('label', { class: 'tm-case' }, el('input', { type: 'checkbox', id: 'tm-f-' + id, checked: coche, onchange: function (e) { st.f[id] = e.target.checked; } }), label);
  }

  // ---------------------------------------------------------------- AVANT
  function prepForm(nom) {
    var d = st.d || {}, c = d.compo || {};
    if (nom === 'compo') st.f = { equipe: c.equipe || 'dom', systeme: c.systeme || '', tit: ecrireJoueurs(c.titulaires), rem: ecrireJoueurs(c.remplacants), note: '', alerte: true };
    if (nom === 'infos') st.f = { mot: d.mot_coach || '', pid: d.parrain_lien || '', offre: d.offre || '', editeur: '' };
    if (nom === 'trajet') st.f = { depart: '', heure: '', places: '3', conducteur: nomChat() };
    if (nom === 'resume') st.f = { resume: d.resume || '', alerteResume: false };
  }
  function avant(V) {
    var d = st.d || {}, c = d.compo;
    var compoCorps = [];
    if (st.edit === 'compo') compoCorps.push(formCompo(V));
    if (c && c.titulaires && c.titulaires.length) {
      var vers = d.compo_versions || [];
      compoCorps.push(el('div', { class: 'tm-version' }, el('span', { class: 'tm-etq tm-or' }, 'Version ' + (vers.length || 1)),
        vers.length ? el('span', {}, 'Mise à jour ' + quandDe(vers[vers.length - 1].quand).toLowerCase()) : null,
        el('span', { class: 'tm-etq tm-clair tm-droite' }, d.compo_officielle ? 'Officielle' : (V.heure ? 'Officielle à ' + hFr(V.heure) : 'Officielle au coup d’envoi'))));
      compoCorps.push(el('p', { class: 'tm-qui' }, 'Compo de ', el('b', {}, c.equipe === 'ext' ? V.ext : V.dom), c.systeme ? ' · ' + c.systeme : ''));
      compoCorps.push(terrain(c, V.sport));
      if (c.remplacants && c.remplacants.length) compoCorps.push(el('p', { class: 'tm-note' }, 'Remplaçants : ' + c.remplacants.map(function (j) { return j.nom; }).join(', ')));
      if (vers.length) compoCorps.push(el('ul', { class: 'tm-evol' }, vers.slice().reverse().slice(0, 8).map(function (x) { return el('li', {}, el('b', {}, quandDe(x.quand)), x.note || 'Nouvelle version'); })));
      compoCorps.push(el('p', { class: 'tm-note' }, d.compo_officielle ? 'Compo officielle : elle ne change plus.' : 'Le coach la fait évoluer jusqu’au coup d’envoi. Chaque changement prévient les supporters qui suivent le match.'));
      if (st.editeur && !d.compo_officielle) compoCorps.push(el('button', { type: 'button', class: 'tm-btn tm-ligne', disabled: st.envoi, onclick: function () {
        if (!confirm('Rendre la compo officielle ? Elle ne pourra plus changer.')) return; enregistrer({ compo_officielle: true }, 'Compo officielle').then(function (r) { alerter(r.match_id, 'compo', 'Compo officielle · ' + V.dom + ' – ' + V.ext, 'Le onze est connu.'); }, function () {}); } }, 'Rendre officielle'));
    } else if (st.edit !== 'compo') compoCorps.push(el('p', { class: 'tm-vide-t' }, st.editeur ? 'Aucune compo pour l’instant. Publiez la première compo probable : elle évoluera jusqu’au coup d’envoi.' : 'La compo probable arrive dans la semaine, après les entraînements.'));
    if (d.mot_coach) compoCorps.push(el('div', { class: 'tm-mot' }, el('q', {}, d.mot_coach), el('small', {}, 'Le mot du coach')));

    var ch = st.chiffres || {}, p = st.pres;
    var presence = function (qualite, statut) { return function () { if (!moi()) { connexion(); return; }
      var req = statut === 'non' ? db(function (c2) { return c2.from('tm_presences').delete().eq('match_id', st.mid).eq('user_id', moi()); })
        : db(function (c2) { return c2.from('tm_presences').upsert({ match_id: st.mid, user_id: moi(), qualite: qualite, statut: statut, maj_le: new Date().toISOString() }); });
      req.then(function () { st.pres = statut === 'non' ? null : { qualite: qualite, statut: statut }; say(statut === 'non' ? 'C’est noté.' : 'À dimanche !'); charger(true); draw(); }, function (e) { say(msg(e)); }); }; };
    var estP = function (q, s) { return p && p.qualite === q && p.statut === s ? ' is-on' : ''; };
    var presCorps = [el('div', { class: 'tm-pres' }, el('div', {}, el('strong', {}, String(ch.joueurs || 0)), el('span', {}, 'joueurs')),
      el('div', {}, el('strong', {}, String(ch.incertains || 0)), el('span', {}, 'incertains')), el('div', {}, el('strong', {}, String(ch.supporters || 0)), el('span', {}, 'supporters'))),
      el('div', { class: 'tm-rang' },
        el('button', { type: 'button', class: 'tm-btn' + estP('supporter', 'oui'), onclick: presence('supporter', 'oui') }, 'Je viens supporter'),
        el('button', { type: 'button', class: 'tm-btn tm-ligne' + estP('joueur', 'oui'), onclick: presence('joueur', 'oui') }, 'Je joue'),
        el('button', { type: 'button', class: 'tm-btn tm-ligne' + (p && p.statut === 'peutetre' ? ' is-on' : ''), onclick: presence(p ? p.qualite : 'supporter', 'peutetre') }, 'Peut-être'),
        p ? el('button', { type: 'button', class: 'tm-lien', onclick: presence('', 'non') }, 'Je ne viens plus') : null)];

    var places = ch.places || {};
    var trajCorps = st.trajets.length ? st.trajets.map(function (t) {
      var pris = places[t.id] || 0, reste = Math.max(0, t.places - pris), mien = t.user_id === moi(), resa = st.mesPlaces.indexOf(t.id) >= 0;
      return el('div', { class: 'tm-trajet' }, el('div', {}, t.depart, el('small', {}, (t.heure ? 'Départ ' + t.heure + ' · ' : '') + 'conduit par ' + t.conducteur)),
        mien ? el('button', { type: 'button', class: 'tm-lien', onclick: function () { db(function (c2) { return c2.from('tm_trajets').delete().eq('id', t.id); }).then(function () { say('Trajet retiré'); charger(); }, function (e) { say(msg(e)); }); } }, 'Retirer')
          : resa ? el('button', { type: 'button', class: 'tm-lien', onclick: function () { db(function (c2) { return c2.from('tm_places').delete().eq('trajet_id', t.id).eq('user_id', moi()); }).then(function () { say('Place annulée'); charger(); }, function (e) { say(msg(e)); }); } }, 'Annuler ma place')
          : reste ? el('button', { type: 'button', class: 'tm-places', onclick: function () { if (!moi()) { connexion(); return; } db(function (c2) { return c2.rpc('tm_reserver', { t: t.id }); }).then(function () { say('Place réservée : rendez-vous au départ.'); charger(); }, function (e) { say(msg(e)); }); } }, reste + ' place' + (reste > 1 ? 's' : '') + ' · Réserver')
            : el('span', { class: 'tm-complet' }, 'Complet'));
    }) : [el('p', { class: 'tm-vide-t' }, 'Aucun trajet proposé pour l’instant.')];
    if (st.edit === 'trajet') trajCorps.push(formTrajet());
    else trajCorps.push(el('button', { type: 'button', class: 'tm-btn tm-ligne tm-haut-m', onclick: function () { if (!moi()) { connexion(); return; } st.edit = 'trajet'; prepForm('trajet'); draw(); } }, 'Proposer un trajet'));

    return [secTitre('Avant', 'le coup d’envoi'), el('div', { class: 'tm-grille' },
      el('div', {}, bloc('La compo probable', 'mise à jour jusqu’au coup d’envoi', compoCorps, el('span', { class: 'tm-acts' }, (!d.compo_officielle || (site() && site().state.role === 'admin')) ? btnEdit('compo', c ? 'Modifier' : 'Publier') : null, btnEdit('infos', 'Réglages')))),
      el('div', {}, st.edit === 'infos' ? bloc('Réglages du match', 'équipe du match', formInfos()) : null,
        bloc('Qui sera là ?', 'joueurs et supporters', presCorps), bloc('Covoiturage', 'départs vers le stade', trajCorps)))];
  }
  function terrain(c, sport) {
    var t = c.titulaires || [], lignes = /foot/i.test(sport || 'Football') ? lignesSysteme(c.systeme, t.length) : null;
    if (!lignes) return el('ol', { class: 'tm-liste' }, t.map(function (j) { return el('li', { class: j.cap ? 'is-cap' : '' }, el('b', {}, j.n || '·'), j.nom + (j.cap ? ' (C)' : '')); }));
    var k = 0, pions = [];
    lignes.forEach(function (n, li) {
      var x = lignes.length > 1 ? 7 + li * (41 / (lignes.length - 1)) : 25;
      for (var i = 0; i < n; i++) { var j = t[k++]; if (!j) continue; var y = (i + 1) * 100 / (n + 1);
        pions.push(el('div', { class: 'tm-j' + (j.cap ? ' is-cap' : ''), style: 'left:' + x.toFixed(1) + '%;top:' + y.toFixed(1) + '%' }, el('b', {}, j.n || '·'), j.nom + (j.cap ? ' (C)' : ''))); }
    });
    return el('div', { class: 'tm-terrain' }, el('div', { class: 'tm-surf tm-g' }), el('div', { class: 'tm-surf tm-d' }), el('div', { class: 'tm-rond' }), pions);
  }
  function formCompo(V) {
    var d = st.d || {};
    return el('form', { class: 'tm-form', onsubmit: function (e) { e.preventDefault();
      var tit = lireJoueurs(st.f.tit), rem = lireJoueurs(st.f.rem);
      if (!tit.length) { say('Ajoutez au moins un titulaire (une ligne par joueur).'); return; }
      var vers = (d.compo_versions || []).slice(-59).concat([{ v: (d.compo_versions || []).length + 1, quand: new Date().toISOString(), note: String(st.f.note || '').trim().slice(0, 160) || ((d.compo_versions || []).length ? 'Nouvelle version' : 'Première compo probable') }]);
      var compo = { equipe: st.f.equipe === 'ext' ? 'ext' : 'dom', systeme: String(st.f.systeme || '').trim().slice(0, 12), titulaires: tit, remplacants: rem };
      var alerte = st.f.alerte !== false, note = vers[vers.length - 1].note;
      enregistrer({ compo: compo, compo_versions: vers }, 'Compo publiée (version ' + vers.length + ')').then(function (r) { st.edit = null; draw();
        if (alerte) alerter(r.match_id, 'compo', 'Compo probable · ' + V.dom + ' – ' + V.ext, note); }, function () {}); } },
      el('label', { class: 'tm-champ' }, el('span', {}, 'Équipe'), el('select', { id: 'tm-f-equipe', onchange: function (e) { st.f.equipe = e.target.value; } },
        el('option', { value: 'dom', selected: st.f.equipe !== 'ext' ? 'selected' : null }, V.dom), el('option', { value: 'ext', selected: st.f.equipe === 'ext' ? 'selected' : null }, V.ext))),
      champ('systeme', 'Système (facultatif, ex. 4-3-3)', { placeholder: '4-3-3', maxlength: 12 }),
      champ('tit', 'Titulaires : une ligne par joueur, gardien d’abord (« 10 Sacha », « (C) » pour le capitaine)', { rows: 8, placeholder: '1 Hugo\n2 Maël\n6 Malik (C)' }, 'area'),
      champ('rem', 'Remplaçants (facultatif)', { rows: 3, placeholder: '12 Jules\n14 Adam' }, 'area'),
      champ('note', 'Ce qui change (affiché aux supporters)', { maxlength: 160, placeholder: 'Jordan titulaire en pointe' }),
      caseACocher('alerte', 'Prévenir les supporters qui suivent le match'),
      el('div', { class: 'tm-rang' }, el('button', { type: 'submit', class: 'tm-btn tm-or', disabled: st.envoi }, st.envoi ? 'Envoi…' : 'Publier la version ' + ((d.compo_versions || []).length + 1)),
        el('button', { type: 'button', class: 'tm-lien', onclick: function () { st.edit = null; draw(); } }, 'Annuler')));
  }
  function formInfos() {
    var parts = (window.CASA_PARTENAIRES || []).filter(function (p) { return p && p.id && p.name; });
    var admin = site() && site().state.role === 'admin';
    return el('form', { class: 'tm-form', onsubmit: function (e) { e.preventDefault();
      var p = parts.find(function (x) { return x.id === st.f.pid; });
      enregistrer({ mot_coach: String(st.f.mot || '').trim().slice(0, 400) || null, parrain_lien: p ? p.id : null, parrain_nom: p ? p.name : null, parrain_logo: p && p.logo ? p.logo : null, offre: String(st.f.offre || '').trim().slice(0, 300) || null }, 'Réglages enregistrés').then(function () { st.edit = null; draw(); }, function () {}); } },
      champ('mot', 'Le mot du coach', { rows: 3, maxlength: 400, placeholder: 'On joue simple, on joue ensemble.' }, 'area'),
      el('label', { class: 'tm-champ' }, el('span', {}, 'Commerçant parrain du match'), el('select', { id: 'tm-f-pid', onchange: function (e) { st.f.pid = e.target.value; } },
        el('option', { value: '' }, 'Aucun'), parts.map(function (p) { return el('option', { value: p.id, selected: st.f.pid === p.id ? 'selected' : null }, p.name); }))),
      champ('offre', 'Offre d’après-match (facultatif)', { maxlength: 300, placeholder: 'Une boisson offerte sur présentation de la page, 48 h' }),
      el('div', { class: 'tm-rang' }, el('button', { type: 'submit', class: 'tm-btn', disabled: st.envoi }, 'Enregistrer')),
      admin ? el('div', { class: 'tm-sep' }, champ('editeur', 'Donner la main sur ce match à (adresse e-mail du coach ou du correspondant)', { type: 'email', placeholder: 'coach@exemple.fr' }),
        el('button', { type: 'button', class: 'tm-btn tm-ligne', onclick: function () { var m = String(st.f.editeur || '').trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m)) { say('Adresse e-mail invalide'); return; }
          db(function (c) { return c.from('tm_editeurs').upsert({ match_id: st.mid, email: m }); }).then(function () { st.f.editeur = ''; say('Cette personne peut maintenant tenir la page du match.'); draw(); }, function (e2) { say(msg(e2)); }); } }, 'Donner la main')) : null);
  }
  function formTrajet() {
    return el('form', { class: 'tm-form', onsubmit: function (e) { e.preventDefault();
      var dep = String(st.f.depart || '').trim(), pl = parseInt(st.f.places, 10);
      if (!dep) { say('Indiquez le lieu de départ'); return; } if (!(pl >= 1 && pl <= 8)) { say('Entre 1 et 8 places'); return; }
      db(function (c) { return c.from('tm_trajets').insert({ match_id: st.mid, user_id: moi(), depart: dep.slice(0, 80), heure: String(st.f.heure || '').trim().slice(0, 20) || null, places: pl, conducteur: String(st.f.conducteur || '').trim().slice(0, 40) || nomChat() }); })
        .then(function () { st.edit = null; say('Trajet proposé'); charger(); }, function (e2) { say(msg(e2)); }); } },
      champ('depart', 'Lieu de départ', { maxlength: 80, placeholder: 'Place de la Gare' }), champ('heure', 'Heure de départ', { maxlength: 20, placeholder: '14 h 15' }),
      champ('places', 'Places libres', { type: 'number', min: 1, max: 8 }), champ('conducteur', 'Nom affiché', { maxlength: 40 }),
      el('div', { class: 'tm-rang' }, el('button', { type: 'submit', class: 'tm-btn' }, 'Proposer'), el('button', { type: 'button', class: 'tm-lien', onclick: function () { st.edit = null; draw(); } }, 'Annuler')));
  }

  // ---------------------------------------------------------------- PENDANT
  function pendant(V) {
    var d = st.d || {}, ev = (d.evenements || []).slice().reverse();
    var filCorps = [];
    if (st.editeur) filCorps.push(regie(V));
    filCorps.push(ev.length ? el('ul', { class: 'tm-fil' }, ev.map(function (x) {
      var t = TYPES.find(function (y) { return y[0] === x.type; }) || TYPES[5];
      return el('li', {}, el('span', { class: 'tm-mn' }, x.min ? x.min + '′' : (x.type === 'mt' ? 'MT' : '·')), el('span', { class: 'tm-ic tm-ic-' + x.type }, t[2]),
        el('p', {}, x.type === 'but' ? el('b', {}, 'But ' + (x.equipe === 'ext' ? V.ext : V.dom) + ' ! ') : null, x.texte || t[1]),
        st.editeur ? el('button', { type: 'button', class: 'tm-lien tm-suppr', 'aria-label': 'Retirer', onclick: function () { if (!confirm('Retirer cette action du fil ?')) return; enregistrer({ evenements: (d.evenements || []).filter(function (y) { return y.id !== x.id; }) }, 'Action retirée').catch(function () {}); } }, '×') : null);
    })) : el('p', { class: 'tm-vide-t' }, V.statut === 'avant' ? 'Le fil s’ouvre au coup d’envoi.' : 'Pas encore d’action saisie.'));

    var ok = st.photos.filter(function (p) { return p.statut === 'ok'; }), attente = st.photos.filter(function (p) { return p.statut === 'attente' && (st.editeur || p.user_id === moi()); });
    var photosCorps = [el('div', { class: 'tm-photos' }, ok.slice(0, 11).map(function (p) { return el('a', { class: 'tm-ph', href: urlPhoto(p.chemin), target: '_blank', rel: 'noopener' }, el('img', { src: urlPhoto(p.chemin), alt: 'Photo de supporter', loading: 'lazy' })); }),
      el('label', { class: 'tm-ph tm-ph-plus' }, el('input', { type: 'file', accept: 'image/*', class: 'tm-cache', onchange: envoyerPhoto }), el('span', {}, el('b', {}, '+'), 'Ajouter ma photo')))];
    if (attente.length) photosCorps.push(el('div', { class: 'tm-attente' }, el('p', { class: 'tm-note' }, st.editeur ? 'À valider avant d’apparaître :' : 'Votre photo attend la validation :'),
      el('div', { class: 'tm-photos' }, attente.map(function (p) { return el('div', { class: 'tm-ph' }, el('img', { src: urlPhoto(p.chemin), alt: 'Photo en attente', loading: 'lazy' }),
        st.editeur ? el('div', { class: 'tm-valid' }, el('button', { type: 'button', onclick: function () { majPhoto(p, 'ok'); } }, 'Valider'), el('button', { type: 'button', onclick: function () { majPhoto(p, 'refuse'); } }, 'Refuser')) : null); }))));
    if (moi()) photosCorps.push(el('label', { class: 'tm-case tm-accord' }, el('input', { type: 'checkbox', id: 'tm-accord-gz', checked: st.accordGz === true, onchange: function (e) { st.accordGz = e.target.checked; } }),
      el('span', {}, 'BE+ peut aussi reprendre ma photo dans La Gazette du Cotentin, avec mon nom (« ' + nomChat() + ' »).')));
    photosCorps.push(el('p', { class: 'tm-note' }, 'Les photos passent par la validation avant d’apparaître sur cette page. Sans la case cochée, une photo n’est jamais reprise dans la Gazette.'));
    var miennes = st.photos.filter(function (p) { return p.user_id === moi() && p.statut !== 'refuse'; });
    if (miennes.length) photosCorps.push(el('p', { class: 'tm-note' }, 'Mes photos : ' + miennes.length + ' · ' + miennes.filter(function (p) { return p.accord_gazette; }).length + ' avec accord pour la Gazette · ',
      el('button', { type: 'button', class: 'tm-lien', onclick: function () { accordMiennes(miennes); } }, miennes.some(function (p) { return p.accord_gazette; }) ? 'Retirer mon accord' : 'Donner mon accord')));

    return [secTitre('Pendant', 'le match'), el('div', { class: 'tm-grille' },
      el('div', {}, bloc('Le fil du match', st.editeur ? 'vous tenez le direct' : 'mis à jour par l’équipe du match', filCorps)),
      el('div', {}, bloc('Le chat du match', 'en direct' + (st.chiffres.chat ? ' · ' + st.chiffres.chat + ' connecté' + (st.chiffres.chat > 1 ? 's' : '') : ''), chat()),
        bloc('Les tribunes', 'photos des supporters', photosCorps), bloc('Suivre ce match', '', suivre(V))))];
  }
  function regie(V) {
    var d = st.d || {}, f = st.f;
    if (f.type == null) { f.type = 'but'; f.eq = 'dom'; f.min = d.minute || ''; f.txt = ''; f.alerte = true; }
    var statut = function (s, txt, genre) { return el('button', { type: 'button', class: 'tm-mini' + (d.statut === s ? ' is-on' : ''), disabled: st.envoi, onclick: function () {
      var ch = { statut: s }; if (s === 'direct' && d.score_dom == null) { ch.score_dom = 0; ch.score_ext = 0; }
      if (s === 'mitemps') ch.evenements = (d.evenements || []).concat([{ id: Date.now().toString(36), type: 'mt', texte: 'Mi-temps : ' + (d.score_dom || 0) + '-' + (d.score_ext || 0) + '.' }]);
      if (s === 'fini') ch.evenements = (d.evenements || []).concat([{ id: Date.now().toString(36), type: 'fin', texte: 'Fin du match : ' + (d.score_dom || 0) + '-' + (d.score_ext || 0) + '.' }]);
      enregistrer(ch, txt).then(function (r) { if (genre) alerter(r.match_id, genre, (s === 'fini' ? 'Terminé · ' : s === 'mitemps' ? 'Mi-temps · ' : 'C’est parti · ') + V.dom + ' ' + (r.score_dom || 0) + '-' + (r.score_ext || 0) + ' ' + V.ext, s === 'fini' ? 'Votez pour le joueur du match.' : ''); }, function () {}); } }, txt); };
    var plus = function (cote, n) { return el('button', { type: 'button', class: 'tm-mini', disabled: st.envoi, onclick: function () { var k = cote === 'dom' ? 'score_dom' : 'score_ext', ch = {}; ch[k] = Math.max(0, (d[k] || 0) + n); enregistrer(ch, 'Score : ' + (cote === 'dom' ? ch[k] : d.score_dom || 0) + '-' + (cote === 'ext' ? ch[k] : d.score_ext || 0)).catch(function () {}); } }, n > 0 ? '+1' : '−1'); };
    return el('div', { class: 'tm-regie' },
      el('div', { class: 'tm-rang' }, statut('avant', 'Avant-match'), statut('direct', d.statut === 'mitemps' ? 'Reprise' : 'Coup d’envoi', d.statut === 'avant' || !st.d ? 'debut' : null), statut('mitemps', 'Mi-temps', 'mitemps'), statut('fini', 'Fin du match', 'fin')),
      el('div', { class: 'tm-score-r' }, el('span', {}, V.dom), plus('dom', -1), el('b', {}, String(d.score_dom || 0)), plus('dom', 1), el('i', {}, '–'), plus('ext', -1), el('b', {}, String(d.score_ext || 0)), plus('ext', 1), el('span', {}, V.ext)),
      el('form', { class: 'tm-form tm-ajout', onsubmit: function (e) { e.preventDefault();
        var min = parseInt(f.min, 10); min = min >= 0 && min <= 200 ? min : null;
        var x = { id: Date.now().toString(36), type: f.type, equipe: f.eq === 'ext' ? 'ext' : 'dom', min: min, texte: String(f.txt || '').trim().slice(0, 200) };
        var ch = { evenements: (d.evenements || []).concat([x]) }; if (min != null) ch.minute = min;
        if (f.type === 'but') { var k = x.equipe === 'ext' ? 'score_ext' : 'score_dom'; ch[k] = (d[k] || 0) + 1; }
        var alerte = f.alerte !== false && f.type === 'but';
        enregistrer(ch, 'Ajouté au fil').then(function (r) { f.txt = ''; f.min = ''; draw(); if (alerte) alerter(r.match_id, 'but', 'But ' + (x.equipe === 'ext' ? V.ext : V.dom) + ' ! ' + V.dom + ' ' + r.score_dom + '-' + r.score_ext + ' ' + V.ext, x.texte); }, function () {}); } },
        el('div', { class: 'tm-rang' }, TYPES.map(function (t) { return el('button', { type: 'button', class: 'tm-mini' + (f.type === t[0] ? ' is-on' : ''), onclick: function () { f.type = t[0]; draw(); } }, t[1]); })),
        el('div', { class: 'tm-ligne-f' }, el('select', { id: 'tm-f-eq', 'aria-label': 'Équipe', onchange: function (e) { f.eq = e.target.value; } }, el('option', { value: 'dom', selected: f.eq !== 'ext' ? 'selected' : null }, V.dom), el('option', { value: 'ext', selected: f.eq === 'ext' ? 'selected' : null }, V.ext)),
          el('input', { id: 'tm-f-min', type: 'number', min: 0, max: 200, placeholder: 'Minute', value: f.min, 'aria-label': 'Minute', oninput: function (e) { f.min = e.target.value; } })),
        el('input', { id: 'tm-f-txt', maxlength: 200, placeholder: f.type === 'but' ? 'Buteur, passeur, comment…' : 'Détail (facultatif)', value: f.txt, 'aria-label': 'Détail', oninput: function (e) { f.txt = e.target.value; } }),
        f.type === 'but' ? caseACocher('alerte', 'Prévenir les supporters qui suivent le match') : null,
        el('button', { type: 'submit', class: 'tm-btn tm-or', disabled: st.envoi }, f.type === 'but' ? 'Ajouter le but' : 'Ajouter au fil')));
  }
  function chat() {
    var liste = st.chat.slice(0, 40).reverse();
    var corps = [el('div', { class: 'tm-chat' }, liste.length ? liste.map(function (x) {
      var mien = x.user_id === moi();
      return el('div', { class: 'tm-msg' + (x.masque ? ' is-masque' : '') }, el('b', {}, x.nom), el('span', {}, x.masque ? 'Message masqué' : x.texte), el('small', {}, heureDe(x.cree_le)),
        moi() ? el('span', { class: 'tm-msg-a' },
          mien ? el('button', { type: 'button', 'aria-label': 'Supprimer mon message', title: 'Supprimer', onclick: function () { db(function (c) { return c.from('tm_chat').delete().eq('id', x.id); }).then(chargerChat, function (e) { say(msg(e)); }); } }, '×')
            : st.editeur ? el('button', { type: 'button', title: x.masque ? 'Remettre' : 'Masquer', onclick: function () { db(function (c) { return c.rpc('tm_masquer', { msg: x.id, oui: !x.masque }); }).then(chargerChat, function (e) { say(msg(e)); }); } }, x.masque ? '↺' : '⊘')
              : el('button', { type: 'button', 'aria-label': 'Signaler ce message', title: 'Signaler', onclick: function () { db(function (c) { return c.rpc('tm_signaler', { msg: x.id }); }).then(function () { say('Merci, le message est signalé.'); chargerChat(); }, function (e) { say(msg(e)); }); } }, '⚑')) : null);
    }) : el('p', { class: 'tm-vide-t' }, 'Soyez le premier à écrire.'))];
    if (moi()) corps.push(el('form', { class: 'tm-ecrire', onsubmit: function (e) { e.preventDefault();
      var t = String(st.f.chat || '').trim(); if (!t) return;
      db(function (c) { return c.from('tm_chat').insert({ match_id: st.mid, user_id: moi(), nom: nomChat(), texte: t.slice(0, 280) }); }).then(function () { st.f.chat = ''; var i = document.getElementById('tm-f-chat'); if (i) i.value = ''; chargerChat(); }, function (e2) { say(msg(e2)); }); } },
      el('input', { id: 'tm-f-chat', maxlength: 280, placeholder: 'Écrire un message…', value: st.f.chat || '', autocomplete: 'off', 'aria-label': 'Votre message', oninput: function (e) { st.f.chat = e.target.value; } }),
      el('button', { type: 'submit', class: 'tm-btn' }, 'Envoyer')));
    else corps.push(el('button', { type: 'button', class: 'tm-btn tm-haut-m', onclick: connexion }, 'Se connecter pour écrire'));
    corps.push(el('p', { class: 'tm-note' }, moi() ? el('span', {}, 'Vous écrivez sous le nom « ' + nomChat() + ' » · ', el('button', { type: 'button', class: 'tm-lien', onclick: function () { var n = prompt('Votre nom dans le chat', nomChat()); if (n == null) return; n = n.trim().slice(0, 40); try { localStorage.setItem('cb-tm-nom', n); } catch (e) {} draw(); } }, 'changer')) : null,
      el('span', {}, ' Charte du Club House : respect, pas d’insulte. Un message signalé trois fois est masqué.')));
    return corps;
  }
  function suivre(V) {
    return [el('p', { class: 'tm-p' }, 'Une alerte quand la compo change, à chaque but et au coup de sifflet final.'),
      el('button', { type: 'button', class: 'tm-btn ' + (st.suivi ? 'tm-ligne' : 'tm-or'), onclick: function () {
        if (!moi()) { connexion(); return; }
        if (st.suivi) { db(function (c) { return c.from('tm_suivis').delete().eq('match_id', st.mid).eq('user_id', moi()); }).then(function () { st.suivi = false; say('Alertes coupées pour ce match'); charger(true); draw(); }, function (e) { say(msg(e)); }); return; }
        var N = window.CasaNotif, act = N && N.supporte() ? N.activer().catch(function (e) { say(msg(e)); }) : Promise.resolve();
        db(function (c) { return c.from('tm_suivis').upsert({ match_id: st.mid, user_id: moi() }); }).then(function () { st.suivi = true; draw(); charger(true); return act; }).then(function () { say('Vous suivez ' + V.dom + ' – ' + V.ext + '.'); }, function (e) { say(msg(e)); });
      } }, st.suivi ? '✓ Vous suivez ce match' : '🔔 M’alerter')];
  }
  function envoyerPhoto(e) {
    var f = e.target.files && e.target.files[0]; e.target.value = '';
    if (!f) return; if (!moi()) { connexion(); return; }
    if (!/^image\//.test(f.type || '')) { say('Choisissez une photo.'); return; }
    say('Envoi de la photo…');
    reduire(f, 1280).then(function (blob) {
      var chemin = moi() + '/' + st.mid.slice(0, 100).replace(/[^a-z0-9-]/gi, '-') + '/' + Date.now().toString(36) + '.jpg';
      return db(function (c) { return c.storage.from('ton-match').upload(chemin, blob, { contentType: 'image/jpeg', upsert: false }).then(function (r) { if (r.error) return r; return c.from('tm_photos').insert({ match_id: st.mid, user_id: moi(), chemin: chemin, accord_gazette: st.accordGz === true, credit: st.accordGz === true ? nomChat().slice(0, 60) : null }); }); });
    }).then(function () { say('Merci ! Votre photo apparaîtra après validation.'); charger(true); }, function (e2) { say(msg(e2)); });
  }
  // Le supporter change d'avis sur la Gazette pour toutes ses photos de ce match
  function accordMiennes(miennes) {
    var oui = !miennes.some(function (p) { return p.accord_gazette; });
    if (!confirm(oui ? 'Autoriser BE+ à reprendre vos photos de ce match dans La Gazette du Cotentin, avec le nom « ' + nomChat() + ' » ?' : 'Retirer votre accord ? Vos photos ne seront plus proposées pour la Gazette (une page déjà imprimée ne peut plus changer).')) return;
    db(function (c) { return c.from('tm_photos').update({ accord_gazette: oui, credit: oui ? nomChat().slice(0, 60) : null }).eq('match_id', st.mid).eq('user_id', moi()); })
      .then(function () { say(oui ? 'Merci, accord donné.' : 'Accord retiré.'); charger(true); }, function (e) { say(msg(e)); });
  }
  function majPhoto(p, s) { db(function (c) { return c.from('tm_photos').update({ statut: s }).eq('id', p.id); }).then(function () { say(s === 'ok' ? 'Photo validée' : 'Photo refusée'); charger(true); }, function (e) { say(msg(e)); }); }
  function reduire(fichier, max) {
    return new Promise(function (ok, ko) {
      var url = URL.createObjectURL(fichier), img = new Image();
      img.onload = function () { try { var k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), cv = document.createElement('canvas');
        cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
        cv.toBlob(function (b) { if (b) ok(b); else ko(new Error('Photo illisible')); }, 'image/jpeg', 0.82); } catch (e) { ko(e); } };
      img.onerror = function () { URL.revokeObjectURL(url); ko(new Error('Cette image ne s’ouvre pas. Essayez une autre photo.')); };
      img.src = url;
    });
  }

  // ---------------------------------------------------------------- APRÈS
  function apres(V) {
    var d = st.d || {}, c = d.compo || {}, ouvert = voteOuvert(d), votes = (st.chiffres.votes || []), tot = votes.reduce(function (a, x) { return a + x.n; }, 0);
    var candidats = (c.titulaires || []).concat(c.remplacants || []);
    var voteCorps = [];
    if (!candidats.length) voteCorps.push(el('p', { class: 'tm-vide-t' }, 'Le vote s’appuie sur la compo du match : il s’ouvre au coup de sifflet final.'));
    else if (ouvert && !st.vote) voteCorps.push(el('p', { class: 'tm-p' }, 'Un vote par compte, pendant 48 heures.'), el('div', { class: 'tm-choix' }, candidats.map(function (j) {
      return el('button', { type: 'button', class: 'tm-mini', onclick: function () { if (!moi()) { connexion(); return; } if (!confirm('Voter pour ' + j.nom + ' ?')) return;
        db(function (c2) { return c2.from('tm_votes').insert({ match_id: st.mid, user_id: moi(), joueur: j.nom }); }).then(function () { st.vote = j.nom; say('Merci pour votre vote !'); charger(true); }, function (e) { say(msg(e)); }); } }, (j.n ? j.n + ' · ' : '') + j.nom);
    })));
    else if (!ouvert && d.statut !== 'fini') voteCorps.push(el('p', { class: 'tm-vide-t' }, 'Le vote s’ouvre au coup de sifflet final, pour 48 heures.'));
    if (tot && (st.vote || !ouvert || st.editeur)) voteCorps.push(el('ul', { class: 'tm-vote' }, votes.slice(0, 6).map(function (x, i) { var pc = pourcent(x.n, tot);
      return el('li', { class: i === 0 ? 'is-1' : '' }, el('span', { class: 'tm-nm' }, x.joueur, st.vote === x.joueur ? el('small', {}, ' votre vote') : null), el('span', { class: 'tm-pc' }, pc + ' %'), el('span', { class: 'tm-barre' }, el('i', { style: 'width:' + pc + '%' }))); })),
      el('p', { class: 'tm-note' }, tot + ' vote' + (tot > 1 ? 's' : '') + (ouvert ? ' · vote ouvert' : ' · vote clos')));
    else if (st.vote) voteCorps.push(el('p', { class: 'tm-note' }, 'Votre vote : ' + st.vote));

    var resumeCorps = st.edit === 'resume' ? el('form', { class: 'tm-form', onsubmit: function (e) { e.preventDefault(); var alerte = st.f.alerteResume === true; enregistrer({ resume: String(st.f.resume || '').trim().slice(0, 4000) || null }, 'Résumé enregistré').then(function (r) { st.edit = null; draw(); if (alerte && r.resume) alerter(r.match_id, 'resume', 'Le résumé · ' + V.dom + ' – ' + V.ext, r.resume.slice(0, 120)); }, function () {}); } },
      champ('resume', 'Le résumé du match', { rows: 8, maxlength: 4000 }, 'area'), caseACocher('alerteResume', 'Prévenir les supporters qui suivent le match', false), el('div', { class: 'tm-rang' }, el('button', { type: 'submit', class: 'tm-btn' }, 'Publier le résumé'), el('button', { type: 'button', class: 'tm-lien', onclick: function () { st.edit = null; draw(); } }, 'Annuler')))
      : d.resume ? el('div', { class: 'tm-resume' }, d.resume.split(/\n{2,}|\n/).filter(Boolean).map(function (p) { return el('p', {}, p); })) : el('p', { class: 'tm-vide-t' }, 'Le résumé arrive après le match.');

    var gagnant = tot && !ouvert ? votes[0].joueur : '';
    return [secTitre('Après', 'le coup de sifflet'),
      d.offre && d.parrain_nom ? el('div', { class: 'tm-offre' }, d.parrain_logo ? el('img', { class: 'tm-plogo', src: d.parrain_logo, alt: d.parrain_nom }) : null,
        el('div', {}, el('h4', {}, 'L’après-match chez ' + d.parrain_nom), el('p', {}, d.offre)), el('button', { type: 'button', class: 'tm-btn', onclick: ouvrirPartenaire }, 'Voir l’offre')) : null,
      el('div', { class: 'tm-grille' },
        el('div', {}, bloc('Le joueur du match', ouvert ? 'vote ouvert 48 h' : 'un vote par compte BE+', voteCorps), bloc('Le résumé', 'l’essentiel du match', resumeCorps, btnEdit('resume', d.resume ? 'Modifier' : 'Écrire'))),
        el('div', {}, bloc('Le visuel à partager', '', visuel(V, gagnant)), pourGazette() ? bloc('Pour la Gazette', 'La Gazette du Cotentin', gazette(V, gagnant, tot)) : null)) ];
  }
  // ---------------------------------------------------------------- POUR LA GAZETTE (administrateur)
  // Une page « Article » de la Gazette, préparée avec ce que la page du match contient déjà.
  // Elle part en brouillon dans le chemin de fer : l'administrateur relit, puis publie.
  function pourGazette() { var S = site(); return !!(S && S.state && S.state.role === 'admin' && window.CasaAdmin && window.CasaAdmin.ajouterPageGazette); }
  var GZ_EL = [['score', 'Le score'], ['compo', 'La compo'], ['joueur', 'Le joueur du match'], ['resume', 'Le résumé'], ['coach', 'Le mot du coach']];
  var GZ_MAX = 4;
  function gazette(V, gagnant, tot) {
    var d = st.d || {}, g = st.gz || (st.gz = { el: {}, photos: [] });
    var ok = st.photos.filter(function (p) { return p.statut === 'ok'; }), avecAccord = ok.filter(function (p) { return p.accord_gazette; });
    g.photos = g.photos.filter(function (id) { return avecAccord.some(function (p) { return p.id === id; }); });
    var dispo = { score: V.hs != null && V.as != null && V.statut !== 'avant', compo: !!(d.compo && (d.compo.titulaires || []).length), joueur: !!gagnant, resume: !!d.resume, coach: !!d.mot_coach };
    var corps = [el('p', { class: 'tm-p' }, 'Choisissez ce qui part dans une page de la Gazette. La page arrive en brouillon dans le chemin de fer : vous la relisez, la placez, puis vous publiez.'),
      el('div', { class: 'tm-gz-el' }, GZ_EL.map(function (x) {
        var k = x[0], coche = dispo[k] && g.el[k] !== false;
        return el('label', { class: 'tm-case' + (dispo[k] ? '' : ' is-off') }, el('input', { type: 'checkbox', id: 'tm-gz-' + k, checked: coche, disabled: !dispo[k], onchange: function (e) { g.el[k] = e.target.checked; } }),
          x[1] + (dispo[k] ? '' : k === 'joueur' && tot ? ' (vote encore ouvert)' : ' (pas encore)'));
      }))];
    corps.push(el('p', { class: 'tm-note tm-gz-h' }, 'Photos des supporters · ' + g.photos.length + ' / ' + GZ_MAX + ' choisie' + (g.photos.length > 1 ? 's' : '') + (g.photos.length ? ' · la première est la grande photo' : '')));
    if (!ok.length) corps.push(el('p', { class: 'tm-vide-t' }, 'Aucune photo validée pour ce match.'));
    else corps.push(el('div', { class: 'tm-photos tm-gz-ph' }, ok.map(function (p) {
      var i = g.photos.indexOf(p.id), libre = p.accord_gazette;
      return el('button', { type: 'button', class: 'tm-ph' + (i >= 0 ? ' is-on' : '') + (libre ? '' : ' is-off'), disabled: !libre, 'aria-pressed': i >= 0 ? 'true' : 'false',
        title: libre ? 'Photo de ' + (p.credit || 'un supporter') : 'Son auteur n’a pas donné son accord pour la Gazette',
        onclick: function () { if (i >= 0) g.photos.splice(i, 1); else if (g.photos.length >= GZ_MAX) { say(GZ_MAX + ' photos au plus sur une page.'); return; } else g.photos.push(p.id); draw(); } },
        el('img', { src: urlPhoto(p.chemin), alt: 'Photo de supporter', loading: 'lazy' }), i >= 0 ? el('span', { class: 'tm-gz-n' }, String(i + 1)) : null, libre ? null : el('span', { class: 'tm-gz-x' }, 'sans accord'));
    })));
    if (ok.length && !avecAccord.length) corps.push(el('p', { class: 'tm-note' }, 'Aucune de ces photos n’a l’accord de son auteur pour la Gazette.'));
    corps.push(el('button', { type: 'button', class: 'tm-btn tm-or', onclick: function () { versGazette(V, gagnant); } }, 'Créer la page dans la Gazette'));
    return corps;
  }
  function pageGazette(V, gagnant) {
    var d = st.d || {}, g = st.gz || { el: {}, photos: [] }, c = d.compo || {};
    var veut = function (k) { return g.el[k] !== false; };
    var photos = g.photos.map(function (id) { return st.photos.find(function (p) { return p.id === id && p.statut === 'ok' && p.accord_gazette; }); }).filter(Boolean);
    var cap = function (p) { return 'Photo : ' + (p.credit || 'un supporter') + ', supporter'; };
    var quand = [V.date ? dateMatch(V.date) : '', V.heure ? hFr(V.heure) : ''].filter(Boolean).join(' · ');
    var aScore = V.hs != null && V.as != null && V.statut !== 'avant' && veut('score');
    var paras = veut('resume') && d.resume ? String(d.resume).split(/\n{2,}|\n/).map(function (t) { return t.trim(); }).filter(Boolean).map(function (t) { return { t: t }; }) : [];
    var page = { sec: 'Le terrain', kind: 'article', brouillon: true, rubric: 'Ton match', title: V.dom + ' – ' + V.ext, script: [V.comp || V.sport, quand].filter(Boolean).join(' · '),
      kicker: '', paras: paras.length ? paras : [{ t: '' }], img: '', imgCap: '', imgFormat: 'auto', mise: 'auto', colonnes: 'auto', quote: '', quoteBy: '',
      tonMatch: st.mid };
    if (aScore) page.score = { home: V.dom, away: V.ext, hs: String(V.hs), as: String(V.as), cap: [V.comp, V.lieu].filter(Boolean).join(' · ') };
    if (photos[0]) { page.img = urlPhoto(photos[0].chemin); page.imgCap = cap(photos[0]); }
    if (photos.length > 1) page.strip = photos.slice(1).map(function (p) { return { src: urlPhoto(p.chemin), cap: cap(p) }; });
    if (veut('coach') && d.mot_coach) { page.quote = String(d.mot_coach).trim(); page.quoteBy = 'Le mot du coach'; }
    if (veut('joueur') && gagnant) page.aside = { h: 'Le joueur du match', t: gagnant + ', élu par les supporters sur BE+.' };
    if (veut('compo') && (c.titulaires || []).length) {
      var noms = function (l) { return (l || []).map(function (j) { return (j.n ? j.n + ' ' : '') + j.nom; }).join(', '); };
      page.cols3 = [{ h: 'La compo · ' + (c.equipe === 'ext' ? V.ext : V.dom) + (c.systeme ? ' (' + c.systeme + ')' : ''), t: noms(c.titulaires) }];
      if ((c.remplacants || []).length) page.cols3.push({ h: 'Sur le banc', t: noms(c.remplacants) });
    }
    return page;
  }
  function versGazette(V, gagnant) {
    var page = pageGazette(V, gagnant), A2 = window.CasaAdmin;
    if (!A2 || !A2.ajouterPageGazette) { say('Ouvrez l’espace administrateur pour ajouter la page.'); return; }
    fermer();
    setTimeout(function () { A2.ajouterPageGazette(page); }, 0);
  }
  function visuel(V, gagnant) {
    var aScore = V.hs != null && V.as != null && V.statut !== 'avant';
    return [el('div', { class: 'tm-visuel' }, el('div', { class: 'tm-vh' }, el('span', {}, V.comp || V.sport), el('img', { src: 'assets/logo-be.svg', alt: 'BE+' })),
      el('div', {}, el('div', { class: 'tm-veq' }, V.dom), el('div', { class: 'tm-vsc' }, aScore ? V.hs + ' – ' + V.as : 'VS'), el('div', { class: 'tm-veq' }, V.ext),
        gagnant ? el('div', { class: 'tm-vhm' }, 'Joueur du match : ' + gagnant) : V.statut === 'avant' && V.heure ? el('div', { class: 'tm-vhm' }, dateMatch(V.date) + ' · ' + hFr(V.heure)) : null),
      el('div', { class: 'tm-vsl' }, 'Ton match compte.')),
      el('div', { class: 'tm-rang tm-haut-m' }, el('button', { type: 'button', class: 'tm-btn', onclick: function () { partager(V, gagnant, true); } }, 'Partager'), el('button', { type: 'button', class: 'tm-btn tm-ligne', onclick: function () { partager(V, gagnant, false); } }, 'Télécharger'))];
  }
  // Visuel 1080 × 1350 (4:5) dessiné sur l'appareil
  function partager(V, gagnant, partage) {
    var W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H; var x = cv.getContext('2d');
    var police = function (p, t, f) { x.font = p + ' ' + t + 'px ' + (f || '"League Spartan", "Arial Black", sans-serif'); };
    x.fillStyle = '#10283a'; x.fillRect(0, 0, W, H);
    x.strokeStyle = 'rgba(242,179,61,.14)'; x.lineWidth = 120; x.beginPath(); x.arc(W - 40, H - 40, 300, 0, Math.PI * 2); x.stroke();
    x.fillStyle = '#f2b33d'; police('700', 34); x.fillText(String(V.comp || V.sport || '').toUpperCase().slice(0, 40), 80, 120);
    police('900', 64); x.fillStyle = '#ffffff'; x.textAlign = 'right'; x.fillStyle = '#f2b33d'; x.fillText('+', W - 80, 124); var lp = x.measureText('+').width; x.fillStyle = '#ffffff'; x.fillText('BE', W - 80 - lp - 2, 124); x.textAlign = 'left';
    var ligne = function (t, y, taille) { police('800', taille); x.fillStyle = '#ffffff'; var s = String(t).toUpperCase(); while (x.measureText(s).width > W - 160 && taille > 30) { taille -= 4; police('800', taille); } x.fillText(s, 80, y); };
    var aScore = V.hs != null && V.as != null && V.statut !== 'avant';
    ligne(V.dom, 640, 64); police('900', 230); x.fillStyle = '#ffffff'; x.fillText(aScore ? V.hs + ' – ' + V.as : 'VS', 70, 860); ligne(V.ext, 960, 64);
    var sous = gagnant ? 'Joueur du match : ' + gagnant : (V.statut === 'avant' ? dateMatch(V.date) + (V.heure ? ' · ' + hFr(V.heure) : '') : '');
    if (sous) { x.fillStyle = '#f2b33d'; x.font = 'italic 600 54px "Cormorant Garamond", Georgia, serif'; x.fillText(sous, 80, 1060); }
    x.fillStyle = 'rgba(255,255,255,.3)'; x.fillRect(80, 1180, W - 160, 2);
    x.fillStyle = '#ffffff'; police('800', 40); x.fillText('TON MATCH COMPTE.', 80, 1250);
    cv.toBlob(function (b) {
      if (!b) return; var nom = 'ton-match-' + st.mid.slice(0, 60) + '.png', f = null;
      try { f = new File([b], nom, { type: 'image/png' }); } catch (e) {}
      if (partage && f && navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f], title: V.dom + ' – ' + V.ext, text: 'Ton match compte. ' + location.origin + '/#/ton-match/' + encodeURIComponent(st.mid) }).catch(function () {}); return; }
      var u = URL.createObjectURL(b), a = el('a', { href: u, download: nom }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
      if (partage) say('Visuel téléchargé : publiez-le en story.');
    }, 'image/png');
  }

  // ---------------------------------------------------------------- styles (BE+ : bleu nuit, or, angles droits)
  function injecterStyles() {
    if (document.getElementById('tm-css')) return;
    var css = [
      '#tm{position:fixed;inset:0;z-index:70;overflow-y:auto;background:#f6f3ec;color:#121c24;font:400 16px/1.45 "League Spartan","Arial Black",sans-serif;-webkit-overflow-scrolling:touch}',
      '#tm *{box-sizing:border-box;border-radius:0}#tm button{font-family:inherit;cursor:pointer}#tm button:disabled{opacity:.55;cursor:default}',
      '.tm-wrap{max-width:1180px;margin:0 auto;padding:0 28px}',
      '.tm-tete{background:#10283a;color:#fff;padding-top:env(safe-area-inset-top)}',
      '.tm-haut{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-top:16px}',
      '.tm-ariane{font:500 13px/1.3 "League Spartan",sans-serif;color:#9fb3c3;letter-spacing:.04em}.tm-ariane b{color:#f2b33d;font-weight:700}',
      '.tm-x{width:40px;height:40px;border:1px solid rgba(255,255,255,.35);background:transparent;color:#fff;font-size:24px;line-height:1;flex:none}',
      '.tm-affiche{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:24px;padding:22px 0 18px}',
      '.tm-club{display:flex;align-items:center;gap:16px}.tm-dom{justify-content:flex-end;text-align:right}',
      '.tm-ecu{width:64px;height:64px;border:2px solid rgba(255,255,255,.5);display:grid;place-items:center;font:800 20px "League Spartan",sans-serif;flex:none}',
      '.tm-club h2{margin:0;font:800 28px/1.05 "League Spartan",sans-serif;text-transform:uppercase;color:#fff}.tm-club small{display:block;font:500 13px "League Spartan",sans-serif;color:#9fb3c3;margin-top:6px}',
      '.tm-marque{text-align:center}.tm-chiffres{font:900 60px/1 "League Spartan",sans-serif;letter-spacing:.04em}.tm-chiffres i{font-style:normal;color:#f2b33d;padding:0 10px}.tm-vs{font-size:40px;letter-spacing:.12em;color:#f2b33d}',
      '.tm-statut{display:inline-flex;align-items:center;gap:8px;margin-top:8px;font:700 13px "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.12em;color:#f2b33d}.tm-statut.is-live{color:#fff}.tm-statut.is-fini{color:#9fb3c3}',
      '.tm-pt{width:9px;height:9px;background:#e03040;animation:tmcl 1.2s infinite}@keyframes tmcl{50%{opacity:.25}}',
      '.tm-infos{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 24px;padding-bottom:16px;font:500 14px "League Spartan",sans-serif;color:#cfdbe4}.tm-infos b{color:#fff}',
      '.tm-onglets{display:flex;border-top:1px solid rgba(255,255,255,.14)}.tm-onglets button{flex:1;padding:14px 6px;background:none;border:0;border-bottom:3px solid transparent;color:#9fb3c3;font:700 14px "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.12em}',
      '.tm-onglets button.is-on{color:#fff;border-bottom-color:#f2b33d}.tm-onglets small{display:block;font:500 11px "League Spartan",sans-serif;letter-spacing:.04em;text-transform:none;color:#7f97aa;margin-top:3px}',
      '.tm-parrain{background:#fff;border-bottom:1px solid #d9d3c4}.tm-parrain .tm-wrap{display:flex;align-items:center;gap:16px;padding-top:12px;padding-bottom:12px}',
      '.tm-parrain p{margin:0;flex:1;font:500 14px "League Spartan",sans-serif;color:#5b6670}.tm-parrain em,.tm-offre em{font:600 italic 18px "Cormorant Garamond",Georgia,serif;color:#10283a}',
      '.tm-plogo{width:96px;height:44px;object-fit:contain;flex:none;background:#fff}.tm-plogo-v{display:grid;place-items:center;border:1px solid #d9d3c4;font:800 14px "League Spartan",sans-serif;color:#10283a}',
      '.tm-main{padding:26px 0 70px}.tm-grille{display:grid;grid-template-columns:1.35fr 1fr;gap:24px;align-items:start}',
      '.tm-sec{font:800 13px "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.18em;color:#5b6670;margin:4px 0 14px;display:flex;align-items:center;gap:10px}.tm-sec:after{content:"";flex:1;height:1px;background:#d9d3c4}.tm-sec b{color:#10283a}',
      '.tm-bloc{background:#fff;border:1px solid #d9d3c4;margin-bottom:24px}',
      '.tm-bloc>h3{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0;padding:14px 18px;border-bottom:2px solid #10283a}',
      '.tm-bt{font:800 15px "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.1em;color:#10283a}.tm-bs{font:600 italic 16px "Cormorant Garamond",Georgia,serif;color:#5b6670;margin-left:auto}',
      '.tm-acts{display:flex;gap:6px}.tm-corps{padding:16px 18px}',
      '.tm-etq{display:inline-block;font:700 11px "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.1em;padding:4px 7px;background:#10283a;color:#fff}.tm-or.tm-etq{background:#f2b33d;color:#10283a}.tm-clair{background:#eef1f3;color:#10283a}.tm-droite{margin-left:auto}',
      '.tm-btn{display:inline-block;font:700 13px "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.1em;padding:11px 16px;background:#10283a;color:#fff;border:1.5px solid #10283a;white-space:nowrap}',
      '.tm-btn.tm-or{background:#f2b33d;border-color:#f2b33d;color:#10283a}.tm-btn.tm-ligne{background:#fff;color:#10283a}.tm-btn.is-on{background:#f2b33d;border-color:#f2b33d;color:#10283a}',
      '.tm-mini{font:700 12px "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.06em;padding:7px 10px;background:#fff;color:#10283a;border:1.5px solid #10283a}.tm-mini.is-on{background:#10283a;color:#fff}',
      '.tm-lien{background:none;border:0;padding:4px 2px;color:#10283a;text-decoration:underline;font:600 13px "League Spartan",sans-serif}',
      '.tm-rang{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.tm-haut-m{margin-top:12px}',
      '.tm-note{font:500 12px/1.45 "League Spartan",sans-serif;color:#5b6670;margin:10px 0 0}.tm-p{font:400 14px "League Spartan",sans-serif;color:#5b6670;margin:0 0 12px}.tm-vide-t{margin:0;font:600 italic 18px "Cormorant Garamond",Georgia,serif;color:#5b6670}',
      '.tm-version{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px;font:500 13px "League Spartan",sans-serif;color:#5b6670}.tm-qui{margin:0 0 10px;font:500 14px "League Spartan",sans-serif}',
      '.tm-terrain{position:relative;aspect-ratio:1.55;background:#1e5b3a;border:2px solid #fff;outline:1px solid #d9d3c4;overflow:hidden}',
      '.tm-terrain:before{content:"";position:absolute;left:50%;top:0;bottom:0;border-left:2px solid rgba(255,255,255,.6)}',
      '.tm-rond{position:absolute;left:50%;top:50%;width:70px;height:70px;margin:-35px;border:2px solid rgba(255,255,255,.6);border-radius:50%!important}',
      '.tm-surf{position:absolute;top:28%;bottom:28%;width:14%;border:2px solid rgba(255,255,255,.6)}.tm-g{left:-2px}.tm-d{right:-2px}',
      '.tm-j{position:absolute;transform:translate(-50%,-50%);text-align:center;font:700 11px "League Spartan",sans-serif;color:#fff;z-index:2;white-space:nowrap;text-shadow:0 1px 2px rgba(0,0,0,.5)}',
      '.tm-j b{display:grid;place-items:center;width:26px;height:26px;margin:0 auto 2px;background:#fff;color:#10283a;font:800 11px "League Spartan",sans-serif;text-shadow:none}.tm-j.is-cap b{background:#f2b33d}',
      '.tm-liste{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px}.tm-liste li{display:flex;gap:8px;align-items:center;padding:8px;border:1px solid #eee9de;font:500 14px "League Spartan",sans-serif}',
      '.tm-liste b{display:grid;place-items:center;min-width:26px;height:26px;background:#10283a;color:#fff;font-size:11px}.tm-liste li.is-cap b{background:#f2b33d;color:#10283a}',
      '.tm-evol{list-style:none;margin:12px 0 0;padding:0;border-top:1px solid #eee9de}.tm-evol li{padding:8px 0;border-bottom:1px solid #eee9de;font:500 14px/1.4 "League Spartan",sans-serif}.tm-evol b{display:inline-block;min-width:170px;color:#10283a}.tm-evol li:first-child b{color:#b07a10}',
      '.tm-mot{margin-top:14px;padding:12px 14px;border-left:3px solid #f2b33d;background:#faf8f3}.tm-mot q{font:600 italic 19px/1.3 "Cormorant Garamond",Georgia,serif;color:#10283a}.tm-mot small{display:block;font:500 12px "League Spartan",sans-serif;color:#5b6670;margin-top:6px}',
      '.tm-pres{display:grid;grid-template-columns:repeat(3,1fr);border:1px solid #d9d3c4;margin-bottom:14px}.tm-pres div{padding:12px;text-align:center;border-right:1px solid #d9d3c4}.tm-pres div:last-child{border:0}',
      '.tm-pres strong{display:block;font:800 28px/1 "League Spartan",sans-serif;color:#10283a}.tm-pres span{font:600 11px "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.08em;color:#5b6670}',
      '.tm-trajet{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 0;border-bottom:1px solid #eee9de;font:500 14px "League Spartan",sans-serif}.tm-trajet small{display:block;color:#5b6670;font-size:12px}',
      '.tm-places{background:none;border:0;font:700 12px "League Spartan",sans-serif;color:#0d7a3e;text-transform:uppercase;letter-spacing:.06em}.tm-complet{font:700 12px "League Spartan",sans-serif;color:#5b6670;text-transform:uppercase}',
      '.tm-form{display:grid;gap:10px;padding:12px;margin-bottom:14px;background:#faf8f3;border:1px dashed #b9b19f}.tm-champ{display:grid;gap:4px;font:600 12px "League Spartan",sans-serif;color:#5b6670}',
      '#tm input,#tm textarea,#tm select{font:400 15px "League Spartan",sans-serif;padding:9px 10px;border:1.5px solid #d9d3c4;background:#fff;color:#121c24;width:100%}#tm textarea{resize:vertical}',
      '.tm-case{display:flex;gap:8px;align-items:center;font:500 13px "League Spartan",sans-serif}.tm-case.is-off{opacity:.5}.tm-accord{align-items:flex-start;margin:10px 0 2px}#tm .tm-accord input{margin-top:2px}.tm-gz-el{display:grid;gap:6px;margin:8px 0 12px}.tm-gz-h{margin:6px 0}#tm .tm-gz-ph button.tm-ph{padding:0;border:2px solid transparent;cursor:pointer;position:relative;background:none}#tm .tm-gz-ph button.is-on{border-color:#f2b33d}#tm .tm-gz-ph button.is-off{opacity:.45;cursor:not-allowed}.tm-gz-n{position:absolute;top:4px;left:4px;background:#f2b33d;color:#10283a;font:700 12px "League Spartan",sans-serif;padding:1px 6px}.tm-gz-x{position:absolute;left:0;right:0;bottom:0;background:rgba(16,40,58,.85);color:#fff;font:500 10px "League Spartan",sans-serif;padding:2px 4px}'+
      '#tm .tm-case input{width:auto}.tm-sep{margin-top:6px;padding-top:12px;border-top:1px solid #d9d3c4;display:grid;gap:8px}',
      '.tm-regie{margin-bottom:14px;display:grid;gap:10px;padding:12px;background:#10283a;color:#fff}.tm-regie .tm-mini{background:transparent;color:#fff;border-color:rgba(255,255,255,.5)}.tm-regie .tm-mini.is-on{background:#f2b33d;color:#10283a;border-color:#f2b33d}',
      '.tm-score-r{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font:600 13px "League Spartan",sans-serif}.tm-score-r b{font:900 26px "League Spartan",sans-serif;min-width:28px;text-align:center}.tm-score-r i{color:#f2b33d;font-style:normal}',
      '.tm-ajout{background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.25);margin:0}.tm-ligne-f{display:grid;grid-template-columns:1fr 110px;gap:8px}.tm-regie .tm-case{color:#fff}',
      '.tm-fil{list-style:none;margin:0;padding:0}.tm-fil li{display:grid;grid-template-columns:48px 28px 1fr auto;gap:10px;align-items:start;padding:11px 0;border-bottom:1px solid #eee9de}',
      '.tm-fil p{margin:0;font:500 15px/1.4 "League Spartan",sans-serif}.tm-mn{font:800 18px "League Spartan",sans-serif;color:#10283a}.tm-ic{width:24px;height:24px;display:grid;place-items:center;font:800 12px "League Spartan",sans-serif;background:#eef1f3;color:#10283a}',
      '.tm-ic-but{background:#f2b33d}.tm-ic-jaune{background:#f5d90a}.tm-ic-rouge{background:#e03040}.tm-suppr{text-decoration:none;font-size:18px;color:#5b6670}',
      '.tm-chat{max-height:340px;overflow-y:auto}.tm-msg{display:grid;grid-template-columns:auto 1fr auto auto;gap:10px;align-items:baseline;padding:8px 0;border-bottom:1px solid #eee9de;font:400 15px "League Spartan",sans-serif}',
      '.tm-msg b{font-weight:700;color:#10283a}.tm-msg span{word-break:break-word}.tm-msg small{color:#5b6670;font-size:12px}.tm-msg.is-masque span{color:#9aa5ad;font-style:italic}',
      '.tm-msg-a button{background:none;border:0;color:#9aa5ad;font-size:15px;padding:0 2px}.tm-ecrire{display:flex;gap:8px;margin-top:12px}#tm .tm-ecrire input{flex:1}',
      '.tm-photos{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.tm-ph{position:relative;aspect-ratio:1;background:#eee9de;display:block;overflow:hidden}.tm-ph img{width:100%;height:100%;object-fit:cover;display:block}',
      '.tm-ph-plus{display:grid;place-items:center;text-align:center;background:#10283a;color:#fff;font:600 12px "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.08em;cursor:pointer}.tm-ph-plus b{display:block;font-size:30px;color:#f2b33d;line-height:1}',
      '.tm-cache{position:absolute;width:1px;height:1px;opacity:0}.tm-attente{margin-top:12px}.tm-valid{position:absolute;left:0;right:0;bottom:0;display:flex}.tm-valid button{flex:1;border:0;padding:6px 2px;font:700 11px "League Spartan",sans-serif;background:#10283a;color:#fff}.tm-valid button+button{background:#e03040}',
      '.tm-choix{display:flex;flex-wrap:wrap;gap:6px}.tm-vote{list-style:none;margin:12px 0 0;padding:0}.tm-vote li{display:grid;grid-template-columns:1fr 52px;gap:4px 10px;align-items:center;padding:7px 0}',
      '.tm-nm{font:600 15px "League Spartan",sans-serif}.tm-nm small{color:#b07a10;font-weight:600}.tm-pc{font:800 16px "League Spartan",sans-serif;text-align:right;color:#10283a}.tm-barre{grid-column:1/-1;height:8px;background:#eef1f3}.tm-barre i{display:block;height:100%;background:#10283a}.tm-vote li.is-1 .tm-barre i{background:#f2b33d}',
      '.tm-resume p{margin:0 0 10px;font:400 18px/1.55 "Cormorant Garamond",Georgia,serif;color:#24313b}',
      '.tm-visuel{position:relative;overflow:hidden;aspect-ratio:4/5;background:#10283a;color:#fff;padding:22px;display:flex;flex-direction:column;justify-content:space-between}',
      '.tm-visuel:after{content:"";position:absolute;right:-40px;bottom:-40px;width:200px;height:200px;border:28px solid rgba(242,179,61,.14);border-radius:50%!important}',
      '.tm-vh{display:flex;justify-content:space-between;align-items:center;font:700 11px "League Spartan",sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#f2b33d}.tm-vh img{height:20px}',
      '.tm-vsc{font:900 54px/1 "League Spartan",sans-serif}.tm-veq{font:800 16px/1.25 "League Spartan",sans-serif;text-transform:uppercase}.tm-vhm{margin-top:12px;font:600 italic 20px "Cormorant Garamond",Georgia,serif;color:#f2b33d}',
      '.tm-vsl{position:relative;z-index:1;font:800 13px "League Spartan",sans-serif;letter-spacing:.14em;text-transform:uppercase;border-top:1px solid rgba(255,255,255,.25);padding-top:10px}',
      '.tm-offre{display:flex;gap:16px;align-items:center;background:#f2b33d;color:#10283a;padding:18px;margin-bottom:24px}.tm-offre h4{margin:0;font:800 18px/1.15 "League Spartan",sans-serif;text-transform:uppercase}.tm-offre p{margin:4px 0 0;font:500 14px "League Spartan",sans-serif}.tm-offre .tm-btn{margin-left:auto}',
      '.tm-vide{max-width:560px;margin:15vh auto;padding:28px;background:#fff;border:1px solid #d9d3c4;position:relative}.tm-vide .tm-x{position:absolute;top:10px;right:10px;color:#10283a;border-color:#d9d3c4}.tm-vide h2{font:800 22px "League Spartan",sans-serif;color:#10283a}',
      '@media (max-width:760px){.tm-wrap{padding:0 16px}.tm-affiche{gap:10px;padding:16px 0 12px}.tm-club,.tm-dom{flex-direction:column;gap:8px;text-align:center}.tm-dom{flex-direction:column-reverse;justify-content:center}',
      '.tm-ecu{width:46px;height:46px;font-size:15px}.tm-club h2{font-size:15px}.tm-club small{font-size:11px}.tm-chiffres{font-size:42px}.tm-chiffres i{padding:0 4px}.tm-vs{font-size:28px}.tm-statut{font-size:11px}',
      '.tm-infos{font-size:12px;gap:4px 14px}.tm-onglets button{font-size:12px;padding:12px 4px}.tm-onglets small{font-size:10px}.tm-parrain .tm-wrap{flex-wrap:wrap;gap:10px}.tm-parrain .tm-btn{width:100%;text-align:center}',
      '.tm-grille{grid-template-columns:1fr;gap:0}.tm-main{padding:18px 0 50px}.tm-bloc{margin-bottom:16px}.tm-bs{margin-left:0;width:100%}.tm-acts{margin-left:auto}.tm-evol b{display:block}.tm-offre{flex-wrap:wrap}.tm-offre .tm-btn{margin-left:0;width:100%;text-align:center}',
      '.tm-j{font-size:9px}.tm-j b{width:22px;height:22px;font-size:10px}.tm-ecrire .tm-btn{padding:11px 12px}}'
    ].join('\n');
    document.head.appendChild(el('style', { id: 'tm-css' }, css));
  }

  return { ouvrir: ouvrir, fermer: fermer, lireJoueurs: lireJoueurs, ecrireJoueurs: ecrireJoueurs, lignesSysteme: lignesSysteme, nomCourt: nomCourt, voteOuvert: voteOuvert };
})();
if (typeof window !== 'undefined') window.CasaTonMatch = CasaTonMatch;
if (typeof module !== 'undefined' && module.exports) module.exports = CasaTonMatch;
