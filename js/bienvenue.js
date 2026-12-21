/*
 * Casa Besports — l'accueil de bienvenue : 5 écrans qui présentent l'application à la première visite.
 * Contenu : contenus/bienvenue.js (CASA_BIENVENUE, modifiable dans l'admin). Thème BE+ : bleu nuit et or, League Spartan, angles droits.
 * Trois présentations (CASA_BIENVENUE.style) :
 *   « plein »   : la photo en plein écran, grand titre, barres de progression comme une story ;
 *   « vitrine » : un téléphone qui montre la vraie rubrique, entouré d'étiquettes qui flottent ;
 *   « clair »   : la photo en haut, une fiche claire en dessous.
 * - S'ouvre une seule fois par appareil, sur l'accueil, après l'écran d'ouverture et quand aucune autre fenêtre n'est ouverte.
 * - Se rouvre avec ?bienvenue dans l'adresse (?bienvenue=vitrine pour essayer un style), le lien en bas de page, ou CasaBienvenue.ouvrir().
 * - Glisser du doigt, flèches du clavier, points de navigation ; « Passer » ou Échap ferme et ne remontre plus.
 */
(function () {
  'use strict';
  var CLE = 'cb-bienvenue';
  var STYLES = ['plein', 'vitrine', 'clair'];
  var root = null, idx = 0, auto = null, debut = Date.now(), styleForce = '';

  var EN = [
    { surtitre: 'The Pitch', titre: 'All local sport, from the first whistle', points: ['Results and tables: football, basketball, handball, volleyball… updated morning and evening.', 'Season calendar: your teams’ next games, at every level.', 'Live weather: four Cotentin towns, to know if the game is on.', 'Around me: clubs, grounds and events near you.'], ou: 'Bottom bar › Pitch', page: 'live', bouton: 'Open The Pitch' },
    { surtitre: 'News and Videos', titre: 'Local news to read, watch and hear', points: ['Articles: stories, interviews and behind the scenes from the newsroom.', 'La Gazette du Cotentin: the monthly magazine, 31 pages.', 'Videos and BE+ Live: highlights and games streamed live.', 'The podcast: players and coaches, wherever you are.'], ou: 'Bottom bar › News and Videos', page: 'news', bouton: 'Read the news' },
    { surtitre: 'Clubs', titre: 'Follow your clubs closely', points: ['Every club’s page: level, ground, players, results.', 'Follow a club: its news comes first for you.', 'Albums and player cards: collect your clubs’ squads.', 'Disability sport: the clubs that welcome everyone.'], ou: 'Bottom bar › Clubs', page: 'clubs', bouton: 'See the clubs' },
    { surtitre: 'Locker room and Club House', titre: 'Team life, all in one place', points: ['The Locker room: schedule, attendance and parents’ car sharing.', 'Team talks: the coach’s line-up, subs and tactics before the game.', 'Chats: your groups with friends, open, closed or private.', 'Search: find a teammate or a correspondent by name.'], ou: 'Bottom bar › Locker room', page: 'vestiaire', bouton: 'Enter the Locker room' },
    { surtitre: 'My space and BE+', titre: 'Your app, your way', points: ['My space: profile, daily tools, your season and notifications.', 'The More menu: AR line-ups, games and rewards, the podcast.', 'BE+ membership: members-only content, member card and partner perks.', 'The app: free, no store needed, on phone and computer.'], ou: 'Account badge › My space · ☰ More menu', page: 'app', bouton: 'Install the app' }
  ];


  function langue() {
    try { return (localStorage.getItem('cb-lang') || document.documentElement.lang || 'fr').slice(0, 2); } catch (e) { return 'fr'; }
  }
  function donnees() {
    var d = window.CASA_BIENVENUE || {};
    var s = Array.isArray(d.slides) && d.slides.length ? d.slides : [];
    if (langue() === 'en') s = EN.map(function (e, i) { var fr = s[i] || {}; e.photo = fr.photo; e.ecran = fr.ecran; return e; });
    var st = styleForce || d.style; if (STYLES.indexOf(st) < 0) st = 'plein';
    return { actif: d.actif !== false, version: Number(d.version) || 1, style: st, slides: s.slice(0, 5) };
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
  // Étiquette courte (style vitrine) : le début avant « : »
  function court(t) { t = String(t || ''); var i = t.indexOf(' : '); return i > 0 ? t.slice(0, i) : t.split(' ').slice(0, 3).join(' '); }
  // Titre : la fin (après la première virgule, sinon le dernier mot) en or
  function titre(t) {
    t = sansEtoiles(t); var i = t.indexOf(', ');
    if (i > 0) return esc(t.slice(0, i + 1)) + ' <em>' + esc(t.slice(i + 2)) + '</em>';
    var j = t.lastIndexOf(' '); if (j < 0) return '<em>' + esc(t) + '</em>';
    return esc(t.slice(0, j)) + ' <em>' + esc(t.slice(j + 1)) + '</em>';
  }
  // Titre façon « Become the *Strongest* » : les mots entre astérisques en gras ; sans astérisque, la fin après la virgule
  function titreB(t) {
    t = String(t || '');
    if (t.indexOf('*') >= 0) return esc(t).replace(/\*([^*]+)\*/g, '<b>$1</b>').replace(/\*/g, '');
    var i = t.indexOf(', '); if (i > 0) return esc(t.slice(0, i + 1)) + ' <b>' + esc(t.slice(i + 2)) + '</b>';
    return esc(t);
  }
  function sansEtoiles(t) { return String(t || '').replace(/\*/g, ''); }
  function texteDe(s) {
    if (s.texte) return s.texte;
    var l = (s.points || []).filter(Boolean).map(court); if (!l.length) return '';
    var t = l.length > 1 ? l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1] : l[0];
    return t.charAt(0).toUpperCase() + t.slice(1).toLowerCase() + '.';
  }
  function txt(en) {
    return en ? { passer: 'Skip', suivant: 'Continue', fin: 'Let’s go', ou: 'Where: ', prec: 'Previous', ecran: 'Screen ', bv: 'Welcome to BE+, screen ' }
      : { passer: 'Passer', suivant: 'Continuer', fin: 'C’est parti', ou: 'Où : ', prec: 'Précédent', ecran: 'Écran ', bv: 'Bienvenue sur BE+, écran ' };
  }

  var F = '"League Spartan","Arial Black",sans-serif';
  var CSS = '' +
    '#cb-bv{position:fixed;inset:0;z-index:80;display:flex;align-items:center;justify-content:center;background:rgba(6,16,26,.8);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);opacity:0;transition:opacity .3s ease;font-family:Mulish,system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased}' +
    '#cb-bv.on{opacity:1}' +
    '#cb-bv *{box-sizing:border-box}' +
    '#cb-bv .bv-c{position:relative;overflow:hidden;overflow:clip;transform:translateY(14px);transition:transform .35s ease}#cb-bv.on .bv-c{transform:none}#cb-bv .bv-c:focus{outline:none}' +
    '#cb-bv button{font:inherit;cursor:pointer;border-radius:0}' +
    '#cb-bv :focus-visible{outline:2px solid #f2b33d;outline-offset:2px}' +
    '#cb-bv .bv-anim{transition:opacity .25s ease,transform .25s ease}#cb-bv .bv-anim.sort{opacity:0;transform:translateX(var(--dx,-16px))}' +
    '#cb-bv h2{margin:0;font-family:' + F + ';font-weight:800;text-transform:uppercase;letter-spacing:-.025em;line-height:1;text-wrap:balance}#cb-bv h2 em{font-style:normal;color:#f2b33d}' +
    '#cb-bv ul{list-style:none;margin:0;padding:0}' +
    '#cb-bv .bv-k{font-family:' + F + ';font-weight:700;font-size:12px;letter-spacing:.18em;text-transform:uppercase}' +
    '#cb-bv .bv-skip{background:none;border:0;font-size:14px;font-weight:700;min-height:44px;padding:0 4px;text-decoration:underline;text-underline-offset:3px}' +
    '#cb-bv .bv-btn{white-space:nowrap;min-height:52px;padding:0 1.4rem;border:0;font-family:' + F + ';font-weight:800;font-size:14.5px;letter-spacing:.08em;text-transform:uppercase;display:inline-flex;align-items:center;justify-content:center;gap:.6rem}' +
    '#cb-bv .bv-go{background:transparent;font-family:' + F + ';font-weight:700;font-size:13px;letter-spacing:.08em;text-transform:uppercase;min-height:44px;padding:0 .2rem;border:0;text-decoration:underline;text-underline-offset:4px}' +
    '#cb-bv .bv-pts{display:flex;gap:6px}#cb-bv .bv-pt{width:24px;height:24px;border:0;padding:0;background:none;display:flex;align-items:center;justify-content:center}#cb-bv .bv-pt span{display:block;width:8px;height:8px;transition:width .25s ease,background .25s ease}#cb-bv .bv-pt[aria-current="step"] span{width:22px}' +
    '#cb-bv .bv-flt{display:none}' +

    /* ===== A · PLEIN CADRE : la photo en plein écran, texte court, grand bouton ===== */
    '#cb-bv.st-plein .bv-c{width:min(1180px,calc(100% - 48px));height:min(760px,calc(100% - 48px));background:#0e2333;color:#fff}' +
    '#cb-bv.st-plein .bv-phs{position:absolute;inset:0;overflow:hidden}' +
    '#cb-bv.st-plein .bv-phs img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transform:scale(1.07);filter:saturate(.78);transition:opacity .9s ease,transform 8s cubic-bezier(.2,.6,.2,1)}' +
    '#cb-bv.st-plein .bv-phs img.in{opacity:1;transform:scale(1)}' +
    '#cb-bv.st-plein .bv-voile{position:absolute;inset:0;background:linear-gradient(180deg,rgba(14,35,51,.62) 0,rgba(14,35,51,.12) 20%,rgba(14,35,51,.18) 40%,rgba(14,35,51,.78) 66%,#0e2333 94%),linear-gradient(90deg,rgba(14,35,51,.55) 0,rgba(14,35,51,0) 60%)}' +
    '#cb-bv.st-plein .bv-haut{position:absolute;left:0;right:0;top:0;z-index:3;padding:14px 40px 0}' +
    '#cb-bv.st-plein .bv-bars{display:flex;gap:6px}' +
    '#cb-bv.st-plein .bv-bar{flex:1;height:18px;padding:7px 0;border:0;background:none}#cb-bv.st-plein .bv-bar span{display:block;height:3px;background:rgba(255,255,255,.26);position:relative;overflow:hidden}' +
    '#cb-bv.st-plein .bv-bar.ok span{background:rgba(255,255,255,.9)}#cb-bv.st-plein .bv-bar.cur span::after{content:"";position:absolute;inset:0;background:#f2b33d;transform-origin:left;animation:bvBar .9s cubic-bezier(.2,.7,.2,1) both}' +
    '@keyframes bvBar{from{transform:scaleX(0)}to{transform:scaleX(1)}}' +
    '#cb-bv.st-plein .bv-ligne{display:flex;justify-content:space-between;align-items:center;margin-top:16px}' +
    '#cb-bv.st-plein .bv-logo{font-family:' + F + ';font-weight:800;font-size:34px;letter-spacing:-.03em;line-height:1;color:#fff}#cb-bv.st-plein .bv-logo i{font-style:normal;color:#f2b33d}' +
    '#cb-bv.st-plein .bv-skip{color:rgba(255,255,255,.88);text-decoration:none;font-size:15px;font-weight:600}' +
    '#cb-bv.st-plein .bv-ui{position:absolute;left:0;bottom:132px;z-index:2;width:100%;max-width:760px;padding:0 56px;transition:opacity .2s ease,transform .2s ease}' +
    '#cb-bv.st-plein .bv-ui.sort{opacity:0;transform:translateY(-10px)}' +
    '#cb-bv.st-plein .bv-ui>*{animation:bvUp .75s cubic-bezier(.2,.7,.2,1) both}#cb-bv.st-plein .bv-ui>*:nth-child(2){animation-delay:.08s}#cb-bv.st-plein .bv-ui>*:nth-child(3){animation-delay:.16s}' +
    '@keyframes bvUp{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:none}}' +
    '#cb-bv.st-plein h2{font-size:clamp(38px,5.2vw,66px);font-weight:400;text-transform:none;letter-spacing:-.035em;line-height:1.02;color:#fff}#cb-bv.st-plein h2 b{font-weight:800;color:#fff}' +
    '#cb-bv.st-plein .bv-p{margin:1.1rem 0 0;max-width:540px;font-size:16.5px;line-height:1.55;color:rgba(255,255,255,.82)}' +
    '#cb-bv.st-plein .bv-go{margin-top:1.7rem;display:inline-flex;align-items:center;gap:.75rem;min-height:48px;padding:0 1.3rem;background:rgba(255,255,255,.1);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,.5);color:#fff;text-decoration:none;font-weight:600;font-size:13px;letter-spacing:.12em}#cb-bv.st-plein .bv-go::after{content:"";width:0;height:0;border-left:8px solid currentColor;border-top:5px solid transparent;border-bottom:5px solid transparent}' +
    '#cb-bv.st-plein .bv-pied{position:absolute;left:0;right:0;bottom:0;z-index:2;padding:0 56px 44px}' +
    '#cb-bv.st-plein .bv-next{width:min(440px,100%);min-height:60px;background:#eef2f5;color:#10283a;font-weight:600;font-size:17px;letter-spacing:0;text-transform:none;transition:background .2s ease}' +

    /* ===== B · VITRINE : le téléphone et les étiquettes ===== */
    '#cb-bv.st-vitrine .bv-c{width:min(1180px,calc(100% - 48px));height:min(740px,calc(100% - 48px));background:#0a1a26;color:#fff;display:flex}' +
    '#cb-bv.st-vitrine .bv-ph{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:grayscale(.35) brightness(.38) blur(2px);transform:scale(1.06)}' +
    '#cb-bv.st-vitrine .bv-voile{position:absolute;inset:0;background:radial-gradient(60% 70% at 72% 52%,rgba(242,179,61,.34),rgba(242,179,61,0) 70%),linear-gradient(90deg,rgba(10,26,38,.92) 0,rgba(10,26,38,.55) 48%,rgba(10,26,38,.25) 100%)}' +
    '#cb-bv.st-vitrine .bv-txt{position:relative;z-index:2;flex:0 0 46%;display:flex;flex-direction:column;justify-content:center;padding:48px 20px 48px 60px}' +
    '#cb-bv.st-vitrine .bv-k{color:#f2b33d}' +
    '#cb-bv.st-vitrine h2{font-size:clamp(34px,4.6vw,60px);margin:.9rem 0 1.1rem;color:#fff}#cb-bv.st-vitrine h2 em{display:block;color:#fff;font-weight:400;opacity:.92}#cb-bv.st-vitrine h2{color:#f2b33d}' +
    '#cb-bv.st-vitrine .bv-lead{margin:0;font-size:15.5px;line-height:1.5;color:#c8d4dd;max-width:440px}' +
    '#cb-bv.st-vitrine .bv-ou{margin:.9rem 0 0;font-size:13px;color:#93a6b5}#cb-bv.st-vitrine .bv-ou b{color:#fff}' +
    '#cb-bv.st-vitrine .bv-act{display:flex;align-items:center;gap:1rem;margin-top:1.6rem;flex-wrap:wrap}' +
    '#cb-bv.st-vitrine .bv-next{background:#f2b33d;color:#10283a;min-width:200px}' +
    '#cb-bv.st-vitrine .bv-prev{background:transparent;color:#fff;border:1px solid rgba(255,255,255,.35);min-width:52px;padding:0}' +
    '#cb-bv.st-vitrine .bv-go{color:#fff}' +
    '#cb-bv.st-vitrine .bv-pts{margin-top:1.4rem}#cb-bv.st-vitrine .bv-pt span{background:rgba(255,255,255,.28)}#cb-bv.st-vitrine .bv-pt[aria-current="step"] span{background:#f2b33d}' +
    '#cb-bv.st-vitrine .bv-skip{position:absolute;top:14px;right:22px;z-index:3;color:#fff}' +
    '#cb-bv.st-vitrine .bv-scene{position:relative;z-index:1;flex:1;display:flex;align-items:center;justify-content:center}' +
    '#cb-bv.st-vitrine .bv-tel{position:relative;height:min(600px,84%);aspect-ratio:390/790;border:9px solid #05090d;border-radius:44px;background:#05090d;box-shadow:0 0 0 1.5px #3a4954,0 50px 90px -30px rgba(0,0,0,.9),0 0 120px -20px rgba(242,179,61,.35);overflow:hidden;transform:rotate(-4deg)}' +
    '#cb-bv.st-vitrine .bv-tel::before{content:"";position:absolute;top:9px;left:50%;width:31%;height:22px;margin-left:-15.5%;background:#05090d;border-radius:20px;z-index:2}' +
    '#cb-bv.st-vitrine .bv-tel img{display:block;width:100%;height:100%;object-fit:cover;object-position:top;border-radius:35px}' +
    '#cb-bv.st-vitrine .bv-flt{display:flex;position:absolute;z-index:2;align-items:center;max-width:210px;padding:.85rem 1.05rem;background:rgba(16,40,58,.86);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border:1px solid rgba(242,179,61,.45);box-shadow:0 18px 40px -18px rgba(0,0,0,.8);font-family:' + F + ';font-weight:700;font-size:17px;line-height:1.08;color:#fff;animation:bvFlot 5s ease-in-out infinite}' +
    '#cb-bv.st-vitrine .bv-flt::after{content:"✓";position:absolute;top:-11px;right:-11px;width:24px;height:24px;background:#f2b33d;color:#10283a;font-size:14px;font-weight:800;display:flex;align-items:center;justify-content:center}' +
    '#cb-bv.st-vitrine .bv-flt.f1{left:4%;top:20%}#cb-bv.st-vitrine .bv-flt.f2{right:5%;top:12%;animation-delay:-1.2s}#cb-bv.st-vitrine .bv-flt.f3{left:7%;bottom:18%;animation-delay:-2.4s}#cb-bv.st-vitrine .bv-flt.f4{right:3%;bottom:28%;animation-delay:-3.6s}' +
    '@keyframes bvFlot{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}' +

    /* ===== C · CLAIR : la photo en haut, une fiche claire ===== */
    '#cb-bv.st-clair .bv-c{width:min(1000px,calc(100% - 48px));height:min(640px,calc(100% - 48px));display:flex;background:#f3f5f7;color:#10283a}' +
    '#cb-bv.st-clair .bv-img{position:relative;flex:0 0 46%;overflow:hidden;background:#10283a}' +
    '#cb-bv.st-clair .bv-ph{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}' +
    '#cb-bv.st-clair .bv-voile{position:absolute;inset:0;background:linear-gradient(180deg,rgba(16,40,58,.35) 0,rgba(16,40,58,0) 30%,rgba(16,40,58,0) 60%,rgba(16,40,58,.55) 100%)}' +
    '#cb-bv.st-clair .bv-marque{position:absolute;left:24px;bottom:20px;font-family:' + F + ';font-weight:800;font-size:26px;color:#fff;letter-spacing:-.02em}#cb-bv.st-clair .bv-marque i{font-style:normal;color:#f2b33d}' +
    '#cb-bv.st-clair .bv-num{position:absolute;right:20px;bottom:14px;font-family:' + F + ';font-weight:800;font-size:64px;line-height:1;color:transparent;-webkit-text-stroke:1.2px rgba(255,255,255,.75)}' +
    '#cb-bv.st-clair .bv-txt{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column;padding:34px 40px 28px}' +
    '#cb-bv.st-clair .bv-top{display:flex;justify-content:space-between;align-items:center;min-height:40px}' +
    '#cb-bv.st-clair .bv-k{color:#9a6c12}' +
    '#cb-bv.st-clair .bv-skip{color:#4a6072}' +
    '#cb-bv.st-clair .bv-corps{flex:1;min-height:0;overflow-y:auto;padding-top:4px}' +
    '#cb-bv.st-clair h2{font-size:clamp(26px,3vw,36px);margin:.4rem 0 1.15rem;color:#10283a}#cb-bv.st-clair h2 em{color:#b8861f}' +
    '#cb-bv.st-clair ul{display:flex;flex-direction:column;gap:0;border-top:1px solid #d9e0e6}#cb-bv.st-clair li{position:relative;padding:.7rem 0 .7rem 22px;border-bottom:1px solid #d9e0e6;font-size:15px;line-height:1.42;color:#3d5262}#cb-bv.st-clair li::before{content:"";position:absolute;left:0;top:1.12rem;width:8px;height:8px;background:#f2b33d}#cb-bv.st-clair li b{color:#10283a}' +
    '#cb-bv.st-clair .bv-ou{margin:.9rem 0 0;font-size:13px;color:#6b7f8e}#cb-bv.st-clair .bv-ou b{color:#10283a}' +
    '#cb-bv.st-clair .bv-go{color:#10283a;margin-top:.3rem}' +
    '#cb-bv.st-clair .bv-bas{display:flex;align-items:center;justify-content:space-between;gap:1rem;padding-top:16px}' +
    '#cb-bv.st-clair .bv-pt span{background:#c4ced6}#cb-bv.st-clair .bv-pt[aria-current="step"] span{background:#10283a}' +
    '#cb-bv.st-clair .bv-nav{display:flex;gap:.5rem}' +
    '#cb-bv.st-clair .bv-next{background:#10283a;color:#fff;min-width:160px}' +
    '#cb-bv.st-clair .bv-prev{background:transparent;color:#10283a;border:1px solid #c4ced6;min-width:52px;padding:0}' +

    /* ===== Téléphone ===== */
    '@media (max-width:760px){' +
      '#cb-bv{align-items:stretch}' +
      '#cb-bv .bv-c{width:100% !important;height:100% !important}' +
      // A
      '#cb-bv.st-plein .bv-haut{padding:calc(6px + env(safe-area-inset-top,0px)) 18px 0}' +
      '#cb-bv.st-plein .bv-logo{font-size:28px}' +
      '#cb-bv.st-plein .bv-ui{bottom:calc(98px + env(safe-area-inset-bottom,0px));padding:0 22px}' +
      '#cb-bv.st-plein h2{font-size:clamp(34px,10.4vw,46px)}' +
      '#cb-bv.st-plein .bv-p{font-size:15.5px;margin-top:.9rem}' +
      '#cb-bv.st-plein .bv-go{margin-top:1.3rem}' +
      '#cb-bv.st-plein .bv-voile{background:linear-gradient(180deg,rgba(14,35,51,.6) 0,rgba(14,35,51,.08) 18%,rgba(14,35,51,.2) 36%,rgba(14,35,51,.86) 60%,#0e2333 86%)}' +
      '#cb-bv.st-plein .bv-pied{padding:0 18px calc(18px + env(safe-area-inset-bottom,0px))}#cb-bv.st-plein .bv-next{width:100%}' +
      // B
      '#cb-bv.st-vitrine .bv-c{flex-direction:column}' +
      '#cb-bv.st-vitrine .bv-txt{flex:0 0 auto;padding:calc(18px + env(safe-area-inset-top,0px)) 22px 0;justify-content:flex-start}' +
      '#cb-bv.st-vitrine h2{font-size:clamp(28px,8.6vw,38px);margin:.5rem 0 0}' +
      '#cb-bv.st-vitrine .bv-lead,#cb-bv.st-vitrine .bv-txt .bv-ou,#cb-bv.st-vitrine .bv-txt .bv-act,#cb-bv.st-vitrine .bv-txt .bv-pts{display:none}' +
      '#cb-bv.st-vitrine .bv-skip{top:calc(6px + env(safe-area-inset-top,0px));right:12px}' +
      '#cb-bv.st-vitrine .bv-scene{min-height:0}' +
      '#cb-bv.st-vitrine .bv-tel{height:86%;max-height:470px;border-width:7px;border-radius:34px}#cb-bv.st-vitrine .bv-tel img{border-radius:27px}' +
      '#cb-bv.st-vitrine .bv-flt{font-size:14px;max-width:44%;padding:.6rem .75rem}#cb-bv.st-vitrine .bv-flt::after{width:20px;height:20px;top:-9px;right:-9px;font-size:12px}' +
      '#cb-bv.st-vitrine .bv-flt.f1{left:3%;top:14%}#cb-bv.st-vitrine .bv-flt.f2{right:3%;top:30%}#cb-bv.st-vitrine .bv-flt.f3{left:4%;bottom:26%}#cb-bv.st-vitrine .bv-flt.f4{right:4%;bottom:8%}' +
      '#cb-bv.st-vitrine .bv-pied{position:relative;z-index:2;padding:10px 22px calc(16px + env(safe-area-inset-bottom,0px))}#cb-bv.st-vitrine .bv-pl{display:flex;align-items:center;gap:.8rem}#cb-bv.st-vitrine .bv-pl .bv-pts{flex:none;margin:0}#cb-bv.st-vitrine .bv-pb{flex:1;min-width:0;display:flex;gap:.5rem}#cb-bv.st-vitrine .bv-pb .bv-next{flex:1;min-width:0}' +
      // C
      '#cb-bv.st-clair .bv-c{flex-direction:column}' +
      '#cb-bv.st-clair .bv-img{flex:0 0 auto;height:min(36vh,300px)}' +
      '#cb-bv.st-clair .bv-num{font-size:48px}#cb-bv.st-clair .bv-marque{font-size:22px}' +
      '#cb-bv.st-clair .bv-txt{padding:16px 22px calc(14px + env(safe-area-inset-bottom,0px))}' +
      '#cb-bv.st-clair .bv-top{min-height:0}' +
      '#cb-bv.st-clair .bv-skip{position:absolute;top:calc(8px + env(safe-area-inset-top,0px));right:12px;color:#fff;z-index:3}' +
      '#cb-bv.st-clair h2{font-size:clamp(24px,7vw,30px);margin:.35rem 0 .8rem}' +
      '#cb-bv.st-clair li{font-size:14.5px;padding:.55rem 0 .55rem 22px}#cb-bv.st-clair li::before{top:.95rem}' +
      '#cb-bv.st-clair .bv-ou{margin-top:.6rem}' +
      '#cb-bv.st-clair .bv-next{min-width:0}' +
    '}' +
    '@media (min-width:761px){#cb-bv.st-vitrine .bv-pied{display:none}}' +
    '@media (hover:hover){#cb-bv.st-plein .bv-next:hover{background:#fff}#cb-bv.st-plein .bv-go:hover{background:rgba(255,255,255,.2)}#cb-bv.st-vitrine .bv-next:hover{background:#ffc75a}#cb-bv.st-clair .bv-next:hover{background:#1d3d55}}' +
    '@media (max-width:760px) and (max-height:600px){#cb-bv.st-clair .bv-img{height:150px}#cb-bv.st-plein h2{font-size:31px}#cb-bv.st-plein .bv-p{font-size:14.5px}}' +
    '@media (prefers-reduced-motion:reduce){#cb-bv,#cb-bv .bv-c,#cb-bv .bv-anim,#cb-bv .bv-pt span{transition:none}#cb-bv .bv-ph,#cb-bv .bv-flt,#cb-bv .bv-bar span::after,#cb-bv .bv-ui>*{animation:none !important}#cb-bv .bv-phs img{transition:opacity .3s ease}}';

  function styles() {
    var st = document.getElementById('cb-bv-css');
    if (!st) { st = document.createElement('style'); st.id = 'cb-bv-css'; document.head.appendChild(st); }
    if (st.textContent !== CSS) st.textContent = CSS;
  }

  // Le contenu d'un écran, selon le style
  function rendu(d, s, i) {
    var n = d.slides.length, en = langue() === 'en', T = txt(en), dernier = i === n - 1;
    var pts = (s.points || []).filter(Boolean);
    var li = pts.map(function (p) { return '<li>' + point(p) + '</li>'; }).join('');
    var ou = s.ou ? '<p class="bv-ou">' + T.ou + '<b>' + esc(s.ou) + '</b></p>' : '';
    var go = s.bouton && s.page ? '<button type="button" class="bv-go">' + esc(s.bouton) + ' →</button>' : '';
    var suiv = '<button type="button" class="bv-btn bv-next">' + (dernier ? T.fin : T.suivant) + '</button>';
    var prec = i > 0 ? '<button type="button" class="bv-btn bv-prev" aria-label="' + T.prec + '">‹</button>' : '';
    var dots = '<div class="bv-pts">' + d.slides.map(function (x, k) { return '<button type="button" class="bv-pt" aria-label="' + T.ecran + (k + 1) + '" aria-current="' + (k === i ? 'step' : 'false') + '"><span></span></button>'; }).join('') + '</div>';
    var ph = s.photo ? '<img class="bv-ph" src="' + esc(s.photo) + '" alt="" decoding="async">' : '';
    var num = String(i + 1).padStart(2, '0');
    var skip = '<button type="button" class="bv-skip">' + T.passer + '</button>';
    var k = '<span class="bv-k">' + num + ' · ' + esc(s.surtitre || '') + '</span>';
    if (d.style === 'vitrine') {
      var flt = pts.slice(0, 4).map(function (p, j) { return '<span class="bv-flt f' + (j + 1) + '">' + esc(court(p)) + '</span>'; }).join('');
      var lead = pts.map(court).join(' · ');
      return ph + '<div class="bv-voile"></div>' + skip +
        '<div class="bv-txt bv-anim">' + k + '<h2>' + titre(s.titre).replace(/^(.*?) <em>/, '$1 <em>') + '</h2>' +
          '<p class="bv-lead">' + esc(lead) + '.</p>' + ou + '<div class="bv-act">' + prec + suiv + go + '</div>' + dots + '</div>' +
        '<div class="bv-scene bv-anim" aria-hidden="true"><div class="bv-tel">' + (s.ecran ? '<img src="' + esc(s.ecran) + '" alt="">' : '') + '</div>' + flt + '</div>' +
        '<div class="bv-pied"><div class="bv-pl">' + dots + '<div class="bv-pb">' + prec + suiv + '</div></div></div>';
    }
    if (d.style === 'clair') {
      return '<div class="bv-img bv-anim" aria-hidden="true">' + ph + '<div class="bv-voile"></div><span class="bv-marque">BE<i>+</i></span><span class="bv-num">' + num + '</span></div>' +
        '<div class="bv-txt"><div class="bv-top">' + k + skip + '</div>' +
          '<div class="bv-corps bv-anim"><h2>' + titre(s.titre) + '</h2><ul>' + li + '</ul>' + ou + go + '</div>' +
          '<div class="bv-bas">' + dots + '<div class="bv-nav">' + prec + suiv + '</div></div></div>';
    }
    return '';
  }

  function brancher() {
    var q = function (sel) { return [].slice.call(root.querySelectorAll(sel)); };
    q('.bv-skip').forEach(function (b) { b.onclick = function () { fermer(); }; });
    q('.bv-prev').forEach(function (b) { b.onclick = function () { aller(idx - 1); }; });
    q('.bv-next').forEach(function (b) { b.onclick = function () { if (idx >= donnees().slides.length - 1) fermer(); else aller(idx + 1); }; });
    q('.bv-go').forEach(function (b) { b.onclick = function () { var s = donnees().slides[idx] || {}; fermer(s.page); }; });
    q('.bv-pts').forEach(function (p) { [].forEach.call(p.querySelectorAll('.bv-pt'), function (b, i) { b.onclick = function () { aller(i); }; }); });
  }

  // Style plein cadre : la photo passe en fondu enchaîné, le texte monte en douceur, rien ne clignote
  function dessinerPlein(d, s, c, en) {
    var T = txt(en), n = d.slides.length, dernier = idx === n - 1;
    root.className = (root.classList.contains('on') ? 'on ' : '') + 'st-plein';
    if (!c.querySelector('.bv-phs')) {
      c.innerHTML = '<div class="bv-phs" aria-hidden="true"></div><div class="bv-voile"></div>' +
        '<div class="bv-haut"><div class="bv-bars">' + d.slides.map(function (x, j) { return '<button type="button" class="bv-bar" aria-label="' + T.ecran + (j + 1) + '"><span></span></button>'; }).join('') + '</div>' +
        '<div class="bv-ligne"><span class="bv-logo" aria-hidden="true">BE<i>+</i></span><button type="button" class="bv-skip">' + T.passer + '</button></div></div>' +
        '<div class="bv-ui" aria-live="polite"></div><div class="bv-pied"><button type="button" class="bv-btn bv-next"></button></div>';
      c.querySelector('.bv-skip').onclick = function () { fermer(); };
      c.querySelector('.bv-next').onclick = function () { if (idx >= donnees().slides.length - 1) fermer(); else aller(idx + 1); };
      [].forEach.call(c.querySelectorAll('.bv-bar'), function (b, j) { b.onclick = function () { aller(j); }; });
    }
    // photo : la nouvelle apparaît par-dessus, l'ancienne s'efface ensuite
    var phs = c.querySelector('.bv-phs'), olds = [].slice.call(phs.querySelectorAll('img'));
    if (s.photo) {
      var im = new Image(); im.alt = ''; im.decoding = 'async'; im.src = s.photo; phs.appendChild(im);
      var go = function () { requestAnimationFrame(function () { im.classList.add('in'); }); setTimeout(function () { olds.forEach(function (o) { if (o.parentNode) o.parentNode.removeChild(o); }); }, 1000); };
      if (im.complete) go(); else { im.onload = go; im.onerror = go; }
    }
    [].forEach.call(c.querySelectorAll('.bv-bar'), function (b, j) { b.className = 'bv-bar' + (j < idx ? ' ok' : j === idx ? ' cur' : ''); b.setAttribute('aria-current', j === idx ? 'step' : 'false'); });
    c.querySelector('.bv-next').textContent = dernier ? T.fin : T.suivant;
    var ui = c.querySelector('.bv-ui');
    var html = '<h2>' + titreB(s.titre) + '</h2>' + (texteDe(s) ? '<p class="bv-p">' + esc(texteDe(s)) + '</p>' : '') +
      (s.bouton && s.page ? '<button type="button" class="bv-go">' + esc(s.bouton) + '</button>' : '');
    function poser() {
      ui.innerHTML = html; ui.classList.remove('sort');
      var g = ui.querySelector('.bv-go'); if (g) g.onclick = function () { fermer(s.page); };
    }
    if (ui.innerHTML) { ui.classList.add('sort'); setTimeout(function () { if (root) poser(); }, 190); } else poser();
    c.setAttribute('aria-label', T.bv + (idx + 1) + ' / ' + n);
    var nx = d.slides[idx + 1]; if (nx && nx.photo) { var p = new Image(); p.src = nx.photo; }
  }

  function dessiner(sens) {
    if (!root) return;
    var d = donnees(), s = d.slides[idx] || {}, c = root.querySelector('.bv-c'), en = langue() === 'en';
    if (d.style === 'plein') { dessinerPlein(d, s, c, en); return; }
    function remplir() {
      root.className = (root.classList.contains('on') ? 'on ' : '') + 'st-' + d.style;
      c.innerHTML = rendu(d, s, idx);
      c.setAttribute('aria-label', txt(en).bv + (idx + 1) + ' / ' + d.slides.length);
      brancher();
      // préchargement de la photo suivante
      var nx = d.slides[idx + 1]; if (nx) [nx.photo, nx.ecran].forEach(function (u) { if (u) { var im = new Image(); im.src = u; } });
    }
    if (!sens) { remplir(); return; }
    [].forEach.call(c.querySelectorAll('.bv-anim'), function (e) { e.style.setProperty('--dx', (sens > 0 ? -16 : 16) + 'px'); e.classList.add('sort'); });
    setTimeout(function () {
      if (!root) return;
      remplir();
      var an = [].slice.call(c.querySelectorAll('.bv-anim'));
      an.forEach(function (e) { e.style.setProperty('--dx', (sens > 0 ? 16 : -16) + 'px'); e.classList.add('sort'); });
      requestAnimationFrame(function () { requestAnimationFrame(function () { an.forEach(function (e) { e.classList.remove('sort'); }); }); });
    }, 200);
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
      var f = [].filter.call(root.querySelectorAll('button'), function (b) { return b.offsetParent !== null; });
      if (!f.length) return; var a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
  }

  function ouvrir(depart, style) {
    if (style && STYLES.indexOf(style) >= 0) styleForce = style;
    var d = donnees(); if (root || !d.slides.length) return;
    styles();
    idx = Math.max(0, Math.min(d.slides.length - 1, depart || 0));
    root = document.createElement('div'); root.id = 'cb-bv';
    root.innerHTML = '<div class="bv-c" role="dialog" aria-modal="true" tabindex="-1"></div>';
    root._avant = document.activeElement;
    root._ovf = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.appendChild(root);
    dessiner(0);
    root.addEventListener('click', function (e) { if (e.target === root) fermer(); });

    // Glisser du doigt vers la gauche / la droite
    var c = root.querySelector('.bv-c'), x0 = null, y0 = 0;
    c.addEventListener('touchstart', function (e) { var t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; }, { passive: true });
    c.addEventListener('touchend', function (e) {
      if (x0 == null) return; var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) aller(idx + (dx < 0 ? 1 : -1));
    }, { passive: true });

    document.addEventListener('keydown', clavier, true);
    requestAnimationFrame(function () { requestAnimationFrame(function () { if (root) { root.classList.add('on'); c.focus({ preventScroll: true }); } }); });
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
    if (force !== true) {
      force = false;
      try { var q = new URLSearchParams(location.search); force = q.has('bienvenue'); if (STYLES.indexOf(q.get('bienvenue')) >= 0) styleForce = q.get('bienvenue'); } catch (e) {}
    }
    if (force) {
      try { var u = new URL(location.href); u.searchParams.delete('bienvenue'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch (e) {}
    } else {
      var d = donnees();
      if (!d.actif || vu() >= d.version) return;
      // Arrivée par un lien direct (QR code d'une affiche partenaire, offre annoncée) : la personne vient pour ça, pas pour découvrir l'appli
      try { var q2 = new URLSearchParams(location.search); if (q2.has('contact') || q2.has('offre')) return; } catch (e) {}
      if (window.CB_LIEN_DIRECT) return;
    }
    auto = setInterval(function () {
      if (Date.now() - debut > 10 * 60 * 1000) { clearInterval(auto); return; }   // au bout de 10 min sans occasion, on laisse tomber pour cette fois
      if (!force && window.CB_LIEN_DIRECT) { clearInterval(auto); return; }   // arrivée par le QR code d'un partenaire (adresse déjà nettoyée)
      if (!force) { var d = donnees(); if (!d.actif || vu() >= d.version) { clearInterval(auto); return; } }
      if (voieLibre()) { clearInterval(auto); setTimeout(function () { if (voieLibre()) ouvrir(0); else surveiller(force); }, 600); }
    }, 800);
  }

  window.CasaBienvenue = { ouvrir: ouvrir, fermer: fermer, estOuvert: function () { return !!root; }, styles: STYLES.slice() };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { surveiller(); }); else surveiller();
})();
