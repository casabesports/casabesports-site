/*
 * Casa Besports — l'accueil de bienvenue : 5 écrans qui présentent l'application à la première visite.
 * Contenu : contenus/bienvenue.js (CASA_BIENVENUE, modifiable dans l'admin). Thème BE+ : bleu nuit et or, League Spartan.
 * - S'ouvre une seule fois par appareil, sur l'accueil, après l'écran d'ouverture et quand aucune autre fenêtre n'est ouverte.
 * - Se rouvre avec ?bienvenue dans l'adresse, le lien « Bienvenue en 5 écrans » en bas de page, ou CasaBienvenue.ouvrir().
 * - Glisser du doigt, flèches du clavier, points de navigation ; « Passer » ou Échap ferme et ne remontre plus.
 */
(function () {
  'use strict';
  var CLE = 'cb-bienvenue';
  var root = null, idx = 0, auto = null, debut = Date.now();

  var EN = [
    { surtitre: 'The Pitch', titre: 'All local sport, from the first whistle', points: ['Results and tables: football, basketball, handball, volleyball… updated morning and evening.', 'Season calendar: your teams’ next games, at every level.', 'Live weather: four Cotentin towns, to know if the game is on.', 'Around me: clubs, grounds and events near you.'], ou: 'Bottom bar › Pitch', page: 'live', bouton: 'Open The Pitch' },
    { surtitre: 'News and Videos', titre: 'Local news to read, watch and hear', points: ['Articles: stories, interviews and behind the scenes from the newsroom.', 'La Gazette du Cotentin: the monthly magazine, 31 pages.', 'Videos and BE+ Live: highlights and games streamed live.', 'The podcast: players and coaches, wherever you are.'], ou: 'Bottom bar › News and Videos', page: 'news', bouton: 'Read the news' },
    { surtitre: 'Clubs', titre: 'Follow your clubs closely', points: ['Every club’s page: level, ground, players, results.', 'Follow a club: its news comes first for you.', 'Albums and player cards: collect your clubs’ squads.', 'Disability sport: the clubs that welcome everyone.'], ou: 'Bottom bar › Clubs', page: 'clubs', bouton: 'See the clubs' },
    { surtitre: 'Locker room and Club House', titre: 'Team life, all in one place', points: ['The Locker room: schedule, attendance and parents’ car sharing.', 'Team talks: the coach’s line-up, subs and tactics before the game.', 'Chats: your groups with friends, open, closed or private.', 'Search: find a teammate or a correspondent by name.'], ou: 'Bottom bar › Locker room', page: 'vestiaire', bouton: 'Enter the Locker room' },
    { surtitre: 'My space and BE+', titre: 'Your app, your way', points: ['My space: profile, daily tools, your season and notifications.', 'The More menu: AR line-ups, games and rewards, the podcast.', 'BE+ membership: members-only content, member card and partner perks.', 'The app: free, no store needed, on phone and computer.'], ou: 'Account badge › My space · ☰ More menu', page: 'app', bouton: 'Install the app' }
  ];

  // Dessins au trait (or sur bleu nuit), un par écran, dans l'ordre
  var DESSINS = [
    // Le Terrain : un terrain vu d'en haut et un tableau de score
    '<rect x="18" y="30" width="124" height="84" rx="2"/><line x1="80" y1="30" x2="80" y2="114"/><circle cx="80" cy="72" r="14"/><rect x="18" y="52" width="18" height="40"/><rect x="124" y="52" width="18" height="40"/>' +
    '<rect x="52" y="6" width="56" height="18" rx="2" class="pl"/><text x="80" y="19.5" class="tx">2 – 1</text>',
    // Actus et Vidéos : un journal et un bouton lecture
    '<rect x="16" y="22" width="78" height="96" rx="2"/><line x1="26" y1="36" x2="84" y2="36" class="ep"/><line x1="26" y1="50" x2="84" y2="50"/><line x1="26" y1="60" x2="84" y2="60"/><line x1="26" y1="70" x2="70" y2="70"/><rect x="26" y="80" width="58" height="26"/>' +
    '<circle cx="118" cy="70" r="28" class="pl"/><path d="M110 56 L132 70 L110 84 Z" class="bl"/>',
    // Clubs : un écusson et une carte joueur
    '<path d="M60 20 L100 30 L100 70 C100 94 82 108 60 118 C38 108 20 94 20 70 L20 30 Z"/><path d="M60 42 L66 56 L80 57 L69 66 L73 80 L60 72 L47 80 L51 66 L40 57 L54 56 Z" class="pl"/>' +
    '<rect x="104" y="46" width="42" height="58" rx="3"/><circle cx="125" cy="66" r="8"/><line x1="112" y1="86" x2="138" y2="86"/><line x1="116" y1="94" x2="134" y2="94"/>',
    // Vestiaire et Club House : un maillot et une bulle de discussion
    '<path d="M30 30 L50 20 C54 28 66 28 70 20 L90 30 L100 50 L86 56 L86 112 L34 112 L34 56 L20 50 Z"/><text x="60" y="80" class="tx">10</text>' +
    '<path d="M100 14 H148 V48 H122 L110 60 V48 H100 Z" class="pl"/><circle cx="114" cy="31" r="2.5" class="bl"/><circle cx="124" cy="31" r="2.5" class="bl"/><circle cx="134" cy="31" r="2.5" class="bl"/>',
    // Mon espace et BE+ : un téléphone avec le « + »
    '<rect x="50" y="10" width="60" height="112" rx="8"/><line x1="72" y1="20" x2="88" y2="20"/><rect x="60" y="34" width="40" height="40" class="pl"/><path d="M80 42 V66 M68 54 H92" class="bl2"/>' +
    '<line x1="60" y1="86" x2="100" y2="86"/><line x1="60" y1="96" x2="92" y2="96"/><circle cx="80" cy="110" r="4"/>'
  ];

  function langue() {
    try { return (localStorage.getItem('cb-lang') || document.documentElement.lang || 'fr').slice(0, 2); } catch (e) { return 'fr'; }
  }
  function donnees() {
    var d = window.CASA_BIENVENUE || {};
    var s = Array.isArray(d.slides) && d.slides.length ? d.slides : [];
    if (langue() === 'en') s = EN;
    return { actif: d.actif !== false, version: Number(d.version) || 1, slides: s.slice(0, 5) };
  }
  function vu() { try { return Number(localStorage.getItem(CLE) || 0); } catch (e) { return 0; } }
  function marquer() { try { localStorage.setItem(CLE, String(donnees().version)); } catch (e) {} }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // « Début : suite » → début en gras
  function point(t) {
    t = String(t || ''); var i = t.indexOf(' : ');
    if (i > 0 && i < 48) return '<b>' + esc(t.slice(0, i)) + ' :</b> ' + esc(t.slice(i + 3));
    return esc(t);
  }

  var CSS = '' +
    '#cb-bv{position:fixed;inset:0;z-index:80;display:flex;align-items:center;justify-content:center;background:rgba(6,16,26,.78);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);opacity:0;transition:opacity .3s ease;font-family:Mulish,system-ui,-apple-system,"Segoe UI",sans-serif}' +
    '#cb-bv.on{opacity:1}' +
    '#cb-bv .bv-c{position:relative;width:min(940px,calc(100% - 48px));height:min(580px,calc(100% - 48px));display:flex;background:#10283a;color:#fff;box-shadow:0 40px 100px -30px rgba(0,0,0,.8);border-top:3px solid #f2b33d;overflow:hidden;transform:translateY(14px);transition:transform .35s ease}' +
    '#cb-bv.on .bv-c{transform:none}' +
    '#cb-bv .bv-vis{flex:0 0 40%;position:relative;display:flex;align-items:center;justify-content:center;background:#0b1e2c;border-right:1px solid #2c4a60;overflow:hidden}' +
    '#cb-bv .bv-num{position:absolute;left:28px;top:18px;font-family:"League Spartan","Arial Black",sans-serif;font-weight:800;font-size:120px;line-height:1;color:transparent;-webkit-text-stroke:1px #2c4a60;letter-spacing:-.04em}' +
    '#cb-bv .bv-logo{position:absolute;left:28px;bottom:24px;font-family:"League Spartan","Arial Black",sans-serif;font-weight:800;font-size:22px;letter-spacing:-.02em}#cb-bv .bv-logo i{font-style:normal;color:#f2b33d}' +
    '#cb-bv svg.bv-d{width:min(76%,300px);height:auto;fill:none;stroke:#f2b33d;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;overflow:visible}' +
    '#cb-bv svg.bv-d .pl{fill:#f2b33d;stroke:#f2b33d}#cb-bv svg.bv-d .bl{fill:#10283a;stroke:none}#cb-bv svg.bv-d .bl2{stroke:#10283a;stroke-width:5}#cb-bv svg.bv-d .ep{stroke-width:5}' +
    '#cb-bv svg.bv-d .tx{fill:#f2b33d;stroke:none;font-family:"League Spartan","Arial Black",sans-serif;font-weight:800;font-size:13px;text-anchor:middle}#cb-bv svg.bv-d .pl+.tx{fill:#10283a}' +
    '#cb-bv .bv-txt{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column;padding:34px 40px 26px}' +
    '#cb-bv .bv-top{display:flex;justify-content:space-between;align-items:center;gap:1rem;min-height:40px}' +
    '#cb-bv .bv-k{font-family:"League Spartan","Arial Black",sans-serif;font-weight:700;font-size:12.5px;letter-spacing:.16em;text-transform:uppercase;color:#f2b33d}' +
    '#cb-bv .bv-skip{background:none;border:0;color:#b9c7d2;font:inherit;font-size:14px;font-weight:700;cursor:pointer;min-height:44px;padding:0 4px;text-decoration:underline;text-underline-offset:3px}' +
    '#cb-bv .bv-skip:hover{color:#fff}' +
    '#cb-bv .bv-corps{flex:1;min-height:0;overflow-y:auto;padding-top:6px}' +
    '#cb-bv h2{margin:.35rem 0 1.15rem;font-family:"League Spartan","Arial Black",sans-serif;font-weight:800;font-size:clamp(26px,3.1vw,36px);line-height:1.04;letter-spacing:-.025em;text-transform:uppercase;text-wrap:balance;color:#fff}' +
    '#cb-bv ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:.8rem}' +
    '#cb-bv li{position:relative;padding-left:24px;font-size:15.5px;line-height:1.45;color:#d6e0e8}' +
    '#cb-bv li::before{content:"";position:absolute;left:2px;top:.5em;width:9px;height:9px;background:#f2b33d}' +
    '#cb-bv li b{color:#fff;font-weight:800}' +
    '#cb-bv .bv-ou{margin:1.1rem 0 0;font-size:13px;color:#93a6b5}#cb-bv .bv-ou b{color:#d6e0e8;font-weight:700}' +
    '#cb-bv .bv-go{margin-top:.9rem;display:inline-flex;align-items:center;min-height:44px;padding:0 1rem;background:transparent;color:#fff;border:1px solid #5d7a90;font-family:"League Spartan","Arial Black",sans-serif;font-weight:700;font-size:13.5px;letter-spacing:.06em;text-transform:uppercase;cursor:pointer}' +
    '#cb-bv .bv-go:hover{border-color:#f2b33d;color:#f2b33d}' +
    '#cb-bv .bv-bas{display:flex;align-items:center;justify-content:space-between;gap:1rem;padding-top:18px;margin-top:14px;border-top:1px solid #2c4a60}' +
    '#cb-bv .bv-pts{display:flex;gap:8px}' +
    '#cb-bv .bv-pt{width:26px;height:26px;border:0;padding:0;background:none;cursor:pointer;display:flex;align-items:center;justify-content:center}' +
    '#cb-bv .bv-pt span{display:block;width:8px;height:8px;background:#3b5b72;transition:width .25s ease,background .25s ease}' +
    '#cb-bv .bv-pt[aria-current="step"] span{width:22px;background:#f2b33d}' +
    '#cb-bv .bv-nav{display:flex;gap:.5rem}' +
    '#cb-bv .bv-prev,#cb-bv .bv-next{min-height:48px;padding:0 1.2rem;border:0;cursor:pointer;font-family:"League Spartan","Arial Black",sans-serif;font-weight:800;font-size:14px;letter-spacing:.08em;text-transform:uppercase}' +
    '#cb-bv .bv-prev{background:transparent;color:#b9c7d2;border:1px solid #2c4a60}#cb-bv .bv-prev[hidden]{display:none}' +
    '#cb-bv .bv-next{background:#f2b33d;color:#10283a;min-width:148px}#cb-bv .bv-next:hover{background:#ffc75a}' +
    '#cb-bv .bv-piste{transition:opacity .22s ease,transform .22s ease}#cb-bv .bv-piste.sort{opacity:0;transform:translateX(var(--dx,-18px))}' +
    '#cb-bv .bv-c:focus{outline:none}#cb-bv :focus-visible{outline:2px solid #f2b33d;outline-offset:2px}' +
    /* Téléphone : plein écran, dessin en haut, boutons en bas avec les marges de l'iPhone */
    '@media (max-width:760px){' +
      '#cb-bv{align-items:stretch}' +
      '#cb-bv .bv-c{width:100%;height:100%;flex-direction:column;border-top:0}' +
      '#cb-bv .bv-vis{flex:0 0 auto;height:min(24vh,200px);border-right:0;border-bottom:1px solid #2c4a60;padding-top:env(safe-area-inset-top,0px)}' +
      '#cb-bv .bv-num{font-size:84px;left:18px;top:calc(10px + env(safe-area-inset-top,0px))}' +
      '#cb-bv .bv-logo{display:none}' +
      '#cb-bv svg.bv-d{width:min(46%,180px)}' +
      '#cb-bv .bv-skip{position:absolute;top:calc(8px + env(safe-area-inset-top,0px));right:12px;color:#fff}' +
      '#cb-bv .bv-txt{padding:18px 22px calc(14px + env(safe-area-inset-bottom,0px))}' +
      '#cb-bv .bv-top{min-height:0}' +
      '#cb-bv h2{font-size:clamp(23px,6.6vw,30px);margin:.3rem 0 .9rem}' +
      '#cb-bv ul{gap:.62rem}#cb-bv li{font-size:15px}' +
      '#cb-bv .bv-ou{margin-top:.8rem}' +
      '#cb-bv .bv-bas{padding-top:12px;margin-top:10px}' +
      '#cb-bv .bv-next{min-width:0;padding:0 1rem}#cb-bv .bv-prev{padding:0 .85rem}' +
    '}' +
    '@media (max-width:760px) and (max-height:640px){#cb-bv .bv-vis{height:120px}#cb-bv .bv-num{font-size:60px}#cb-bv svg.bv-d{width:120px}#cb-bv li{font-size:14px}}' +
    '@media (prefers-reduced-motion:reduce){#cb-bv,#cb-bv .bv-c,#cb-bv .bv-piste,#cb-bv .bv-pt span{transition:none}}';

  function styles() {
    if (document.getElementById('cb-bv-css')) return;
    var st = document.createElement('style'); st.id = 'cb-bv-css'; st.textContent = CSS; document.head.appendChild(st);
  }

  function dessiner(sens) {
    if (!root) return;
    var d = donnees(), s = d.slides[idx] || {}, n = d.slides.length, en = langue() === 'en', dernier = idx === n - 1;
    var piste = root.querySelector('.bv-piste'), vis = root.querySelector('.bv-vis');
    function remplir() {
      root.querySelector('.bv-num').textContent = String(idx + 1).padStart(2, '0');
      root.querySelector('.bv-d').innerHTML = DESSINS[idx] || DESSINS[0];
      root.querySelector('.bv-k').textContent = (idx + 1) + ' / ' + n + ' · ' + (s.surtitre || '');
      root.querySelector('h2').textContent = s.titre || '';
      root.querySelector('ul').innerHTML = (s.points || []).filter(Boolean).map(function (p) { return '<li>' + point(p) + '</li>'; }).join('');
      var ou = root.querySelector('.bv-ou');
      ou.innerHTML = s.ou ? (en ? 'Where: ' : 'Où : ') + '<b>' + esc(s.ou) + '</b>' : ''; ou.hidden = !s.ou;
      var go = root.querySelector('.bv-go'); go.textContent = s.bouton || ''; go.hidden = !(s.bouton && s.page);
      var pr = root.querySelector('.bv-prev'); pr.hidden = idx === 0;
      root.querySelector('.bv-next').textContent = dernier ? (en ? 'Let’s go' : 'C’est parti') : (en ? 'Next' : 'Suivant');
      [].forEach.call(root.querySelectorAll('.bv-pt'), function (b, i) { b.setAttribute('aria-current', i === idx ? 'step' : 'false'); });
      root.querySelector('.bv-c').setAttribute('aria-label', (en ? 'Welcome to BE+, screen ' : 'Bienvenue sur BE+, écran ') + (idx + 1) + ' / ' + n);
      root.querySelector('.bv-corps').scrollTop = 0;
    }
    if (!sens) { remplir(); return; }
    [piste, vis].forEach(function (e) { e.style.setProperty('--dx', (sens > 0 ? -18 : 18) + 'px'); e.classList.add('bv-piste', 'sort'); });
    setTimeout(function () {
      remplir();
      [piste, vis].forEach(function (e) { e.style.setProperty('--dx', (sens > 0 ? 18 : -18) + 'px'); });
      requestAnimationFrame(function () { requestAnimationFrame(function () { [piste, vis].forEach(function (e) { e.classList.remove('sort'); }); }); });
    }, 180);
  }

  function aller(i) {
    var n = donnees().slides.length; if (i < 0 || i >= n || i === idx) return;
    var sens = i > idx ? 1 : -1; idx = i; dessiner(sens);
  }

  function fermer(page) {
    if (!root) return;
    marquer();
    var r = root; root = null;
    document.removeEventListener('keydown', clavier, true);
    r.classList.remove('on');
    setTimeout(function () { if (r.parentNode) r.parentNode.removeChild(r); }, 320);
    try { document.documentElement.style.overflow = r._ovf || ''; } catch (e) {}
    if (r._avant && r._avant.focus) { try { r._avant.focus(); } catch (e) {} }
    if (page && window.CasaSite && window.CasaSite.go) { try { window.CasaSite.go(page); } catch (e) {} }
  }

  function clavier(e) {
    if (!root) return;
    if (e.key === 'Escape') { e.preventDefault(); fermer(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); aller(idx + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); aller(idx - 1); }
    else if (e.key === 'Tab') { // la touche Tab reste dans la fenêtre
      var f = [].filter.call(root.querySelectorAll('button'), function (b) { return !b.hidden && b.offsetParent !== null; });
      if (!f.length) return; var a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
  }

  function ouvrir(depart) {
    var d = donnees(); if (root || !d.slides.length) return;
    styles();
    var en = langue() === 'en';
    idx = Math.max(0, Math.min(d.slides.length - 1, depart || 0));
    root = document.createElement('div'); root.id = 'cb-bv';
    root.innerHTML =
      '<div class="bv-c" role="dialog" aria-modal="true" tabindex="-1">' +
        '<div class="bv-vis" aria-hidden="true"><span class="bv-num"></span><svg class="bv-d" viewBox="0 0 160 128"></svg><span class="bv-logo">BE<i>+</i></span></div>' +
        '<div class="bv-txt">' +
          '<div class="bv-top"><span class="bv-k"></span><button type="button" class="bv-skip">' + (en ? 'Skip' : 'Passer') + '</button></div>' +
          '<div class="bv-corps"><div class="bv-piste" aria-live="polite"><h2></h2><ul></ul><p class="bv-ou"></p><button type="button" class="bv-go"></button></div></div>' +
          '<div class="bv-bas"><div class="bv-pts">' + d.slides.map(function (s, i) { return '<button type="button" class="bv-pt" aria-label="' + (en ? 'Screen ' : 'Écran ') + (i + 1) + '"><span></span></button>'; }).join('') + '</div>' +
          '<div class="bv-nav"><button type="button" class="bv-prev" aria-label="' + (en ? 'Previous' : 'Précédent') + '">‹</button><button type="button" class="bv-next"></button></div></div>' +
        '</div>' +
      '</div>';
    root._avant = document.activeElement;
    root._ovf = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.appendChild(root);
    dessiner(0);

    root.querySelector('.bv-skip').onclick = function () { fermer(); };
    root.querySelector('.bv-prev').onclick = function () { aller(idx - 1); };
    root.querySelector('.bv-next').onclick = function () { if (idx >= donnees().slides.length - 1) fermer(); else aller(idx + 1); };
    root.querySelector('.bv-go').onclick = function () { var s = donnees().slides[idx] || {}; fermer(s.page); };
    [].forEach.call(root.querySelectorAll('.bv-pt'), function (b, i) { b.onclick = function () { aller(i); }; });
    root.addEventListener('click', function (e) { if (e.target === root) fermer(); });

    // Glisser du doigt (ou de la souris) vers la gauche / la droite
    var c = root.querySelector('.bv-c'), x0 = null, y0 = 0;
    c.addEventListener('touchstart', function (e) { var t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; }, { passive: true });
    c.addEventListener('touchend', function (e) {
      if (x0 == null) return; var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) aller(idx + (dx < 0 ? 1 : -1));
    }, { passive: true });

    document.addEventListener('keydown', clavier, true);
    requestAnimationFrame(function () { requestAnimationFrame(function () { if (root) { root.classList.add('on'); root.querySelector('.bv-c').focus({ preventScroll: true }); } }); });
  }

  // Ouverture automatique : première visite, sur l'accueil, quand la voie est libre
  function voieLibre() {
    if (root || document.hidden || document.getElementById('cb-boot')) return false;
    var S = window.CasaSite, st = S && S.state; if (!st || st.view !== 'home') return false;
    if (st.loginOpen || st.readerOpen || st.partnerId || st.menuOpen || st.moreOpen || st.searchOpen || st.cartOpen || st.customizeOpen || st.aiOpen || st.workOpen) return false;
    if (window.CasaAdmin && window.CasaAdmin.isOpen && window.CasaAdmin.isOpen()) return false;
    if (document.querySelector('[role="dialog"][aria-modal="true"], .cbp-dem-fond, #cbp')) return false;
    return true;
  }
  function surveiller(force) {
    if (force !== true) { force = false; try { force = new URLSearchParams(location.search).has('bienvenue'); } catch (e) {} }
    if (force) {
      try { var u = new URL(location.href); u.searchParams.delete('bienvenue'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch (e) {}
    } else {
      var d = donnees();
      if (!d.actif || vu() >= d.version) return;
    }
    auto = setInterval(function () {
      if (Date.now() - debut > 10 * 60 * 1000) { clearInterval(auto); return; }   // au bout de 10 min sans occasion, on laisse tomber pour cette fois
      if (!force) { var d = donnees(); if (!d.actif || vu() >= d.version) { clearInterval(auto); return; } }
      if (voieLibre()) { clearInterval(auto); setTimeout(function () { if (voieLibre()) ouvrir(0); else surveiller(force); }, 600); }
    }, 800);
  }

  window.CasaBienvenue = { ouvrir: ouvrir, fermer: fermer, estOuvert: function () { return !!root; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { surveiller(); }); else surveiller();
})();
