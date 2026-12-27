/*!
 * Casa Besports — Compteurs d'audience anonymes (supabase/audience.sql), lus dans Admin › Statistiques (js/audience-admin.js).
 * Aucune donnée personnelle : on envoie seulement « +1 » sur un compteur (jour, heure, type d'appareil,
 * profil visiteur / membre / abonné, provenance). Un même appareil n'est compté qu'une fois par jour et par élément.
 * Les consultations de l'administrateur ne sont pas comptées.
 * Branché dans js/app.js : CasaAudience.etat(state) à chaque changement d'écran, et CasaAudience.compter(...) pour
 * le panier, la commande, le paiement, le partage et les réactions.
 */
var CasaAudience = (function () {
  'use strict';
  var PRE = 'cbau:';
  var deja = {};
  var dernier = '', lectureT = null, lecteurOuvert = false, videoLue = '';

  function jour() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function id(v) { return String(v == null ? '' : v).replace(/[^A-Za-z0-9:_.-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80); }
  function site() { return window.CasaSite || null; }
  function estAdmin() { try { var s = site(); return !!(s && s.state && s.state.role === 'admin'); } catch (e) { return false; } }

  function appareil() {
    try {
      if ((window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone) return 'appli';
      var ua = navigator.userAgent || '';
      if (/iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) return 'tablette';
      if (/Mobi|iPhone|Android/i.test(ua) || Math.min(screen.width || 9999, window.innerWidth || 9999) < 700) return 'mobile';
    } catch (e) {}
    return 'ordinateur';
  }
  function profil() {
    try { var s = site() && site().state; if (s && s.loggedIn) return (s.subs && s.subs.casab) || s.paidSubs ? 'abonne' : 'membre'; } catch (e) {}
    return 'visiteur';
  }
  // Provenance de la visite, retenue pour toute la session (première page ouverte)
  function source() {
    try { var m = sessionStorage.getItem(PRE + 'src'); if (m) return m; } catch (e) {}
    var s = 'direct';
    try {
      var q = new URLSearchParams(location.search), utm = (q.get('utm_source') || q.get('utm_medium') || '').toLowerCase(), ref = '';
      try { ref = document.referrer ? new URL(document.referrer).hostname.toLowerCase() : ''; } catch (e) {}
      if (q.get('amb')) s = 'ambassadeur';
      else if (/partage|share|whatsapp|sms|mail/.test(utm)) s = 'partage';
      else if (/insta|facebook|fb|tiktok|twitter|x\.com|linkedin|snap|youtube|threads/.test(utm + ' ' + ref)) s = 'reseaux';
      else if (/google|bing|qwant|duckduckgo|ecosia|yahoo/.test(utm + ' ' + ref)) s = 'google';
      else if (ref && ref === location.hostname) s = 'interne';
      else if (ref) s = 'autre';
      else if (utm) s = 'autre';
    } catch (e) {}
    try { sessionStorage.setItem(PRE + 'src', s); } catch (e) {}
    return s;
  }

  function envoyer(type, cible, quoi) {
    var A = window.CasaAuth; if (!A || !A.db) return;
    var args = { p_type: type, p_cible: cible, p_quoi: quoi, p_appareil: appareil(), p_profil: profil(), p_source: source() };
    A.db(function (c) { return c.rpc('audience_compter', args); }).catch(function () {});
  }
  // +1, une seule fois par jour et par appareil pour un même élément
  function compter(type, cible, quoi) {
    if (estAdmin()) return;
    cible = id(cible); if (!type || !cible || !quoi) return;
    var k = PRE + jour() + ':' + type + ':' + cible + ':' + quoi;
    if (deja[k]) return; deja[k] = 1;
    try { if (localStorage.getItem(k)) return; localStorage.setItem(k, '1'); } catch (e) {}
    envoyer(type, cible, quoi);
  }

  // Nettoyage des repères des jours précédents (une fois par chargement)
  try { var auj = jour(); Object.keys(localStorage).forEach(function (k) { if (k.indexOf(PRE) === 0 && k.slice(PRE.length, PRE.length + 10) !== auj && k !== PRE + 'vu') localStorage.removeItem(k); }); } catch (e) {}

  // Première page ouverte (avant tout changement d'écran)
  setTimeout(function () { try { var S = site(); if (S && S.state && !dernier) etat(S.state); } catch (e) {} }, 1500);
  // La visite du jour : nouveau visiteur ou visiteur qui revient (attendue 4 s : le temps de savoir si la personne est connectée)
  setTimeout(function () {
    var nouveau = true;
    try { nouveau = !localStorage.getItem(PRE + 'vu'); localStorage.setItem(PRE + 'vu', '1'); } catch (e) {}
    compter('site', 'visite', nouveau ? 'nouveau' : 'retour');
  }, 4000);

  // Lecture d'un article : 30 secondes passées dessus, ou bas de l'article atteint
  function surveillerLecture(aid) {
    clearTimeout(lectureT);
    if (!aid) return;
    lectureT = setTimeout(function () { var s = site() && site().state; if (s && s.view === 'article' && id(s.articleId) === id(aid) && !document.hidden) compter('article', aid, 'lecture'); }, 30000);
  }
  window.addEventListener('scroll', function () {
    var s = site() && site().state; if (!s || s.view !== 'article' || !s.articleId) return;
    var h = document.documentElement, bas = (window.scrollY || h.scrollTop) + window.innerHeight;
    if (h.scrollHeight > window.innerHeight * 1.3 && bas >= h.scrollHeight * 0.85) compter('article', s.articleId, 'lecture');
  }, { passive: true });

  var TYPES = { article: ['article', 'articleId'], product: ['produit', 'productId'], video: ['video', 'videoId'], club: ['club', 'clubId'], player: ['joueur', 'playerId'], discipline: ['discipline', 'discId'] };
  // Appelé par js/app.js à chaque changement d'état : on ne compte que les changements d'écran
  function etat(s) {
    if (!s) return;
    var t = TYPES[s.view], cle = s.view + ':' + (t ? s[t[1]] : '');
    if (cle !== dernier) {
      dernier = cle;
      compter('page', s.view || 'home', 'vue');
      if (t && s[t[1]] != null && s[t[1]] !== '') compter(t[0], s[t[1]], 'vue');
      surveillerLecture(s.view === 'article' ? s.articleId : null);
    }
    // La Gazette ouverte dans la liseuse
    if (!!s.readerOpen !== lecteurOuvert) { lecteurOuvert = !!s.readerOpen; if (lecteurOuvert) compter('gazette', 'liseuse', 'lecture'); }
    // Une vidéo lancée
    if (s.view === 'video' && s.playing && s.videoId != null && videoLue !== String(s.videoId)) { videoLue = String(s.videoId); compter('video', s.videoId, 'lecture'); }
    if (!s.playing) videoLue = '';
  }

  return { etat: etat, compter: compter, id: id, _appareil: appareil, _source: source };
})();
window.CasaAudience = CasaAudience;
