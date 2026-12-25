/*!
 * Casa Besports — BE+ TV et MULTI-ÉCRAN (rubrique Vidéos).
 *  - BE+ TV : les chaînes officielles de sport et de documentaires (contenus/chaines.js),
 *    lues avec le lecteur officiel de l'éditeur. Onglet « Direct » (le direct du moment de la chaîne)
 *    et « Vidéos » (ses dernières vidéos, toujours disponibles), zapping entre chaînes.
 *  - Multi-écran (ouvert à tous par défaut ; l'admin peut le réserver aux abonnés : multiReserve) : 2 ou 4 écrans à la fois, sur téléphone comme sur ordinateur.
 *    Chaque écran lit un direct BE+ (droits vérifiés par la base, voir direct_source dans supabase/direct.sql)
 *    ou une chaîne BE+ TV. Un seul écran a le son à la fois (les téléphones ne savent en jouer qu'un) :
 *    toucher 🔇 sur un écran lui donne le son. ⤢ le met en grand.
 * Lecteurs : ceux du Direct BE+ (CasaDirect.adaptateurs dans js/direct.js).
 */
(function () {
  'use strict';
  var root = null, M = null, app = null, ctx = {}, tic = null, cat = '';
  var CATS = [['', 'Tout'], ['competitions', 'Compétitions en direct'], ['docs', 'Documentaires'], ['france', 'Sport français']];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function D() { return window.CasaDirect || null; }
  function conf() { var c = window.CASA_CHAINES; return c && typeof c === 'object' && !Array.isArray(c) ? c : { chaines: Array.isArray(c) ? c : [] }; }
  function chaines() { return (conf().chaines || []).filter(function (c) { return c && c.actif !== false && c.nom && (c.youtube || c.lien); }); }
  function chaine(id) { return chaines().filter(function (c) { return c.id === id; })[0] || null; }
  function initiales(n, sigle) { if (sigle) return String(sigle).slice(0, 4).toUpperCase(); var w = String(n || '?').replace(/[’'()]/g, ' ').split(/\s+/).filter(function (x) { return x && !/^(en|de|du|la|le|les|l|d)$/i.test(x); }); return (w.length === 1 ? w[0].slice(0, 3) : w.map(function (x) { return x.charAt(0); }).join('').slice(0, 3)).toUpperCase(); }
  function ytId(c) { var m = String(c.youtube || '').match(/UC[\w-]{22}/); return m ? m[0] : ''; }
  function plus() { return !!(ctx.plus && ctx.plus()); }
  function estAdmin() { return !!(ctx.isAdmin && ctx.isAdmin()); }
  // Réglages de l'admin (contenus/chaines.js) : chaîne réservée aux abonnés (reserve), multi-écran réservé (multiReserve), aperçu du Direct BE+ proposé (apercuDirect)
  function accesChaine(c) { return !c.reserve || plus() || estAdmin(); }
  function accesMulti() { return conf().multiReserve !== true || plus() || estAdmin(); }
  // Adresse du lecteur officiel : « direct » = le direct du moment de la chaîne, « videos » = ses dernières vidéos
  function urlChaine(c, mode) {
    var y = ytId(c);
    if (y) {
      var base = mode === 'direct' ? 'https://www.youtube.com/embed/live_stream?channel=' + y : 'https://www.youtube-nocookie.com/embed/videoseries?list=UU' + y.slice(2);
      return { yt: true, src: base + '&autoplay=1&mute=1&playsinline=1&rel=0&modestbranding=1&enablejsapi=1&origin=' + encodeURIComponent(location.origin || '') };
    }
    return { yt: false, src: c.lien };
  }
  function cadre(boite, src, titre) {
    var f = document.createElement('iframe');
    f.src = src; f.title = titre || 'Lecteur'; f.className = 'mx-if';
    f.setAttribute('allow', 'autoplay; fullscreen; picture-in-picture; encrypted-media; clipboard-write; web-share');
    f.setAttribute('allowfullscreen', ''); f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    boite.appendChild(f); return f;
  }
  function ytCmd(f, fn) { try { f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: fn, args: [] }), '*'); } catch (e) {} }

  // ---------------------------------------------------------------- styles
  var CSS = '' +
'.mx-root{--n:#0b1d2b;--n2:#10283a;--or:#f2b33d;--b:#e9efee;--t:rgba(233,239,238,.14);position:fixed;inset:0;z-index:9100;background:#05101a;color:var(--b);font-family:"League Spartan",Mulish,system-ui,sans-serif;display:flex;flex-direction:column;overscroll-behavior:contain}' +
'.mx-root *{box-sizing:border-box}.mx-root [hidden]{display:none!important}.mx-root button{font:inherit;color:inherit;cursor:pointer}' +
'.mx-top{display:flex;align-items:center;gap:.6rem;padding:calc(.5rem + env(safe-area-inset-top,0px)) calc(.8rem + env(safe-area-inset-right,0px)) .5rem calc(.8rem + env(safe-area-inset-left,0px));background:var(--n2);border-bottom:1px solid var(--t)}' +
'.mx-k{font-weight:800;text-transform:uppercase;letter-spacing:.02em;font-size:17px;display:flex;align-items:center;gap:.45rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mx-k img{height:18px}' +
'.mx-sp{flex:1}.mx-b{min-height:36px;padding:0 .75rem;border:1px solid var(--t);background:transparent;font-weight:800!important;font-size:12.5px!important;text-transform:uppercase;letter-spacing:.04em;white-space:nowrap}.mx-b:hover{border-color:var(--or)}' +
'.mx-b.on{background:var(--or);border-color:var(--or);color:#10283a}.mx-x{width:38px;min-height:36px;border:1px solid var(--t);background:transparent;font-size:18px!important}' +
// BE+ TV : lecteur d'une chaîne
'.mx-tv{flex:1;display:flex;flex-direction:column;overflow:auto;padding:0 0 env(safe-area-inset-bottom,0px)}' +
'.mx-ecran{position:relative;width:100%;max-width:1200px;margin:0 auto;aspect-ratio:16/9;background:#000;max-height:calc(100dvh - 200px)}.mx-ecran .mx-if{position:absolute;inset:0;width:100%;height:100%;border:0}' +
'.mx-info{max-width:1200px;width:100%;margin:0 auto;padding:.8rem 1rem .4rem}.mx-info h2{margin:0 0 .25rem;font-size:20px;font-weight:800;text-transform:uppercase}.mx-info p{margin:0;color:rgba(233,239,238,.75);font-size:14px;line-height:1.45}' +
'.mx-info .mx-note{margin-top:.45rem;font:italic 500 15px/1.35 "Cormorant Garamond",Georgia,serif;color:rgba(233,239,238,.6)}' +
'.mx-tabs{display:flex;flex-wrap:wrap;gap:.4rem;margin:.7rem 0 0}.mx-tabs a{display:inline-flex;align-items:center;min-height:36px;padding:0 .75rem;border:1px solid var(--t);color:var(--or);text-decoration:none;font-weight:800;font-size:12.5px;text-transform:uppercase;letter-spacing:.04em}' +
'.mx-zap{max-width:1200px;width:100%;margin:0 auto;padding:.6rem 1rem 1.2rem}.mx-zap h3{margin:0 0 .5rem;color:var(--or);font-size:12.5px;font-weight:800;text-transform:uppercase;letter-spacing:.07em}' +
'.mx-zl{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(132px,1fr);gap:.5rem;overflow-x:auto;scrollbar-width:thin;padding-bottom:.3rem}' +
'.mx-zc{display:flex;flex-direction:column;align-items:flex-start;gap:.35rem;padding:.6rem;border:1px solid var(--t);background:rgba(16,40,58,.6);text-align:left;min-width:0}.mx-zc.on{border-color:var(--or)}.mx-zc:hover{border-color:var(--or)}' +
'.mx-zc i{font-style:normal;min-width:34px;padding:0 4px;height:34px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12px;color:#fff;border-bottom:3px solid var(--or)}.mx-zc b{font-size:13px;font-weight:800;text-transform:uppercase;line-height:1.1}.mx-zc small{font-size:11.5px;color:rgba(233,239,238,.65);line-height:1.2}' +
// Multi-écran
'.mx-g{position:relative;flex:1;display:grid;gap:3px;background:#000;min-height:0;padding:0 env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)}' +
'.mx-g.n2{grid-template-columns:1fr;grid-template-rows:1fr 1fr}.mx-g.n4{grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr}' +
'@media (min-aspect-ratio:1/1){.mx-g.n2{grid-template-columns:1fr 1fr;grid-template-rows:1fr}}' +
'.mx-g.foc.n2{grid-template-rows:2.2fr 1fr}@media (min-aspect-ratio:1/1){.mx-g.foc.n2{grid-template-columns:2.2fr 1fr;grid-template-rows:1fr}}' +
'.mx-g.foc.n4{grid-template-columns:repeat(3,1fr);grid-template-rows:2.4fr 1fr}.mx-g.foc.n4 .mx-t.big{grid-column:1/-1}' +
'.mx-t{position:relative;min-width:0;min-height:0;background:#070f17;overflow:hidden}.mx-t.son{outline:2px solid var(--or);outline-offset:-2px;z-index:1}' +
'.mx-t .mx-if,.mx-t video{position:absolute;inset:0;width:100%;height:100%;border:0;object-fit:contain;background:#000}' +
'.mx-bar{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:.3rem;padding:.3rem;background:linear-gradient(180deg,rgba(5,16,26,.85),rgba(5,16,26,0));pointer-events:none;z-index:2}' +
'.mx-bar>*{pointer-events:auto}.mx-lab{flex:1;min-width:0;font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.03em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 3px #000}' +
'.mx-lab em{font-style:normal;background:var(--or);color:#10283a;padding:.1rem .3rem;margin:0 .25rem}.mx-lab .live{color:#ff6b6f}' +
'.mx-ic{width:32px;height:32px;border:0;background:rgba(5,16,26,.75);display:flex;align-items:center;justify-content:center;font-size:15px!important}.mx-ic:hover{background:var(--or);color:#10283a}.mx-t.son .mx-ic.s{background:var(--or);color:#10283a}' +
'.mx-vide{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.5rem;padding:1rem;text-align:center;border:1px dashed var(--t);background:none;width:100%}' +
'.mx-vide b{font-size:30px;line-height:1;color:var(--or)}.mx-vide span{font-size:13px;font-weight:800;text-transform:uppercase;letter-spacing:.05em}.mx-vide small{font-size:12.5px;color:rgba(233,239,238,.6);max-width:30ch}' +
'.mx-g.n4 .mx-bar{flex-wrap:wrap;justify-content:flex-end;gap:.2rem}.mx-g.n4 .mx-lab{order:5;flex-basis:100%;font-size:11px}.mx-g.n4 .mx-ic{width:28px;height:28px;font-size:13px!important}.mx-g.n4 .mx-t.big .mx-lab{order:0;flex-basis:auto}' +
'.mx-g.foc .mx-t:not(.big) .mx-ic[data-a="choisir"],.mx-g.foc .mx-t:not(.big) .mx-ic[data-a="vider"]{display:none}' +
'@media (max-height:500px){.mx-vide small{display:none}.mx-vide b{font-size:22px}}' +
'.mx-msg{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.6rem;padding:1rem;text-align:center;font-size:14px;color:rgba(233,239,238,.85)}' +
'.mx-pick{position:absolute;inset:0;z-index:5;padding-top:calc(3rem + env(safe-area-inset-top,0px));background:rgba(5,16,26,.6);display:flex;align-items:flex-end;justify-content:center}' +
'.mx-sheet{width:100%;max-width:560px;max-height:82%;overflow:auto;background:var(--n2);border-top:4px solid var(--or);padding:1rem 1rem calc(1rem + env(safe-area-inset-bottom,0px))}' +
'.mx-sheet h3{margin:.6rem 0 .4rem;color:var(--or);font-size:12.5px;font-weight:800;text-transform:uppercase;letter-spacing:.07em}.mx-sh+h3{margin-top:.2rem}' +
'.mx-o{display:flex;width:100%;justify-content:space-between;align-items:baseline;gap:.8rem;padding:.65rem 0;border:0;border-bottom:1px solid var(--t);background:none;text-align:left}.mx-o b{font-size:14px;font-weight:800;text-transform:uppercase}.mx-o span{flex:none;font:italic 500 15px/1 "Cormorant Garamond",Georgia,serif;color:var(--or)}.mx-o:hover b{color:var(--or)}' +
'.mx-sh{display:flex;align-items:center;justify-content:space-between;margin:-.3rem 0 .4rem}.mx-sh b{font-size:16px;font-weight:800;text-transform:uppercase}.mx-sheet p{margin:.2rem 0 .6rem;color:rgba(233,239,238,.7);font-size:13.5px;line-height:1.45}' +
'.mx-gate{flex:1;display:flex;align-items:center;justify-content:center;padding:1.5rem}.mx-gate>div{max-width:460px;text-align:center}.mx-gate h2{margin:0 0 .6rem;font-size:24px;font-weight:800;text-transform:uppercase}.mx-gate p{color:rgba(233,239,238,.78);line-height:1.5;font-size:15px}' +
'.mx-gate .mx-b{min-height:44px;margin:.3rem}.mx-gate .mx-b.on{color:#10283a}' +
'.mx-aide{padding:.35rem .8rem calc(.35rem + env(safe-area-inset-bottom,0px));background:var(--n2);font-size:12px;color:rgba(233,239,238,.65);text-align:center;border-top:1px solid var(--t)}' +
'@media (max-width:560px){.mx-top .mx-k span,.mx-hm{display:none}.mx-top{gap:.4rem}.mx-k{font-size:15px}.mx-b{padding:0 .55rem;font-size:11.5px!important}.mx-info h2{font-size:18px}}';

  function monterRoot(cls) {
    fermer();
    if (!document.getElementById('mx-css')) { var st = document.createElement('style'); st.id = 'mx-css'; st.textContent = CSS; document.head.appendChild(st); }
    root = document.createElement('div'); root.className = 'mx-root ' + cls; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
    document.body.appendChild(root); document.documentElement.style.overflow = 'hidden';
    root.addEventListener('click', clic);
    document.addEventListener('keydown', touche);
    return root;
  }
  function touche(e) { if (e.key === 'Escape' && root) { if (M && M.pick != null) { M.pick = null; rendreMulti(); } else fermer(); } }
  function fermer() {
    clearInterval(tic); tic = null;
    if (M) { (M.ecrans || []).forEach(function (e) { detruireEcran(e); }); M = null; }
    if (root) { root.remove(); root = null; document.documentElement.style.overflow = ''; document.removeEventListener('keydown', touche); }
  }

  // ---------------------------------------------------------------- BE+ TV : une chaîne
  var TV = null;
  function ouvrirChaine(id, mode) {
    var c = chaine(id); if (!c) return;
    monterRoot('mx-tvroot'); TV = { id: id, mode: mode || 'videos' };
    if (!accesChaine(c)) return rendreGate();
    rendreTv();
  }
  function rendreTv() {
    var c = chaine(TV.id); if (!c || !root) return;
    var yt = !!ytId(c), u = urlChaine(c, TV.mode);
    var zap = chaines().filter(accesChaine).map(function (x) { return '<button type="button" class="mx-zc' + (x.id === c.id ? ' on' : '') + '" data-a="zap" data-id="' + esc(x.id) + '"><i style="background:' + esc(x.couleur || '#10283a') + '">' + esc(initiales(x.nom, x.sigle)) + '</i><b>' + esc(x.nom) + '</b><small>' + esc(x.sports || '') + '</small></button>'; }).join('');
    root.innerHTML = '<div class="mx-top"><span class="mx-k"><img src="assets/logo-be.svg" alt="BE+"><span>TV ·</span> ' + esc(c.nom) + '</span><span class="mx-sp"></span>' +
      (yt ? '<button type="button" class="mx-b' + (TV.mode === 'direct' ? ' on' : '') + '" data-a="mode" data-m="direct">● Direct</button><button type="button" class="mx-b' + (TV.mode !== 'direct' ? ' on' : '') + '" data-a="mode" data-m="videos">Vidéos</button>' : '') +
      '<button type="button" class="mx-b" data-a="vers-multi" title="Ajouter au multi-écran" aria-label="Ajouter au multi-écran">⊞<span class="mx-hm"> Multi</span></button><button type="button" class="mx-x" data-a="fermer" aria-label="Fermer">✕</button></div>' +
      '<div class="mx-tv"><div class="mx-ecran"></div><div class="mx-info"><h2>' + esc(c.nom) + '</h2><p>' + esc(c.desc || c.sports || '') + '</p>' +
      (yt && TV.mode === 'direct' ? '<p class="mx-note">Si le lecteur indique « vidéo non disponible », la chaîne n’est pas en direct en ce moment : passez sur « Vidéos ».</p>' : '<p class="mx-note">Lecteur officiel de la chaîne. Une vidéo bloquée par son éditeur s’ouvre sur la chaîne officielle.</p>') +
      '<div class="mx-tabs">' + (c.site ? '<a href="' + esc(c.site) + '" target="_blank" rel="noopener">Sur la chaîne officielle ↗</a>' : '') + (yt ? '<a href="https://www.youtube.com/channel/' + esc(ytId(c)) + (TV.mode === 'direct' ? '/live' : '/videos') + '" target="_blank" rel="noopener">Ouvrir sur YouTube ↗</a>' : '') + '</div></div>' +
      '<div class="mx-zap"><h3>Zapper</h3><div class="mx-zl">' + zap + '</div></div></div>';
    cadre(root.querySelector('.mx-ecran'), u.src, c.nom);
  }

  // ---------------------------------------------------------------- Multi-écran
  function sauver() { if (M) ls('mx-config', JSON.stringify({ n: M.n, ecrans: M.ecrans.map(function (e) { return e.src ? { k: e.src.k, id: e.src.id, m: e.src.m || '' } : null; }) })); }
  function ouvrirMulti(ajout) {
    monterRoot('mx-multiroot'); TV = null;
    var cfg = {}; try { cfg = JSON.parse(ls('mx-config') || '{}') || {}; } catch (e) {}
    M = { n: cfg.n === 4 ? 4 : 2, ecrans: [], son: 0, pick: null, big: -1, liste: [] };
    for (var i = 0; i < 4; i++) M.ecrans.push({ i: i, src: (cfg.ecrans || [])[i] || null, ctrl: null, el: null });
    if (ajout) { var libre = M.ecrans.slice(0, M.n).filter(function (e) { return !e.src; })[0] || M.ecrans[M.n - 1]; libre.src = ajout; }
    if (!accesMulti()) return rendreGate();
    chargerListe().then(function () { majBarres(); });
    rendreMulti(true);
    clearInterval(tic); tic = setInterval(function () { chargerListe(true).then(majBarres); }, 20000);
  }
  function chargerListe(force) {
    var d = D(); if (!d || !d.liste) return Promise.resolve([]);
    return Promise.resolve(d.liste(force)).then(function (l) { if (M) M.liste = (l || []).filter(function (x) { return x.publie || (ctx.isAdmin && ctx.isAdmin()); }); return M ? M.liste : []; }).catch(function () { return []; });
  }
  function rendreGate() {
    var co = D() && D().connecte ? D().connecte() : false;
    root.innerHTML = '<div class="mx-top"><span class="mx-k"><img src="assets/logo-be.svg" alt="BE+"> Multi-écran</span><span class="mx-sp"></span><button type="button" class="mx-x" data-a="fermer" aria-label="Fermer">✕</button></div>' +
      '<div class="mx-gate"><div><h2>' + (TV ? 'Chaîne réservée' : '2 ou 4 matchs à la fois') + '</h2><p>' + (TV ? 'Cette chaîne est réservée aux abonnés BE+.' : 'Le multi-écran est réservé aux abonnés BE+ : suivez jusqu’à 4 directs BE+ en même temps sur votre téléphone, et choisissez d’un geste celui que vous écoutez.') + '</p>' +
      (co ? '' : '<button type="button" class="mx-b" data-a="connexion">Se connecter</button>') + '<button type="button" class="mx-b on" data-a="offres">Voir l’abonnement BE+</button></div></div>';
  }
  function nomSource(s) {
    if (!s) return '';
    if (s.k === 'chaine') { var c = chaine(s.id); return c ? c.nom + (s.m === 'direct' ? ' · direct' : '') : 'Chaîne'; }
    if (s.id === 'apercu') return 'Exemple BE+';
    var d = (M.liste || []).filter(function (x) { return x.id === s.id; })[0];
    return d ? (d.dom_court || d.dom_nom) + ' – ' + (d.ext_court || d.ext_nom) : 'Direct BE+';
  }
  function barre(e) {
    var s = e.src, lab = esc(nomSource(s));
    if (s && s.k === 'direct' && s.id !== 'apercu') {
      var d = (M.liste || []).filter(function (x) { return x.id === s.id; })[0];
      if (d) {
        var live = d.statut === 'en_direct' || d.statut === 'pause';
        lab = esc(d.dom_court || d.dom_nom) + '<em>' + (d.statut === 'a_venir' ? 'VS' : esc(d.score_dom) + '–' + esc(d.score_ext)) + '</em>' + esc(d.ext_court || d.ext_nom) +
          ' <span class="' + (live ? 'live' : '') + '">' + esc(live ? '● ' + (D().chrono ? D().chrono(d) : '') : (D().statuts || {})[d.statut] || '') + '</span>';
      }
    }
    return '<span class="mx-lab">' + lab + '</span>' +
      '<button type="button" class="mx-ic s" data-a="son" data-i="' + e.i + '" aria-label="' + (M.son === e.i ? 'Son activé sur cet écran' : 'Écouter cet écran') + '">' + (M.son === e.i ? '🔊' : '🔇') + '</button>' +
      '<button type="button" class="mx-ic" data-a="grand" data-i="' + e.i + '" aria-label="Mettre en grand">⤢</button>' +
      '<button type="button" class="mx-ic" data-a="choisir" data-i="' + e.i + '" aria-label="Changer de vidéo">⇄</button>' +
      '<button type="button" class="mx-ic" data-a="vider" data-i="' + e.i + '" aria-label="Retirer">✕</button>';
  }
  function majBarres() { if (!M || !root) return; M.ecrans.slice(0, M.n).forEach(function (e) { if (e.el && e.src) { var b = e.el.querySelector('.mx-bar'); if (b) b.innerHTML = barre(e); } }); }
  function rendreMulti(complet) {
    if (!root || !M) return;
    if (complet || !root.querySelector('.mx-g')) {
      root.innerHTML = '<div class="mx-top"><span class="mx-k"><img src="assets/logo-be.svg" alt="BE+"> Multi-écran</span><span class="mx-sp"></span>' +
        '<button type="button" class="mx-b' + (M.n === 2 ? ' on' : '') + '" data-a="n" data-n="2">2 écrans</button><button type="button" class="mx-b' + (M.n === 4 ? ' on' : '') + '" data-a="n" data-n="4">4 écrans</button>' +
        '<button type="button" class="mx-x" data-a="fermer" aria-label="Fermer">✕</button></div><div class="mx-g n' + M.n + (M.big >= 0 && M.big < M.n ? ' foc' : '') + '"></div>' +
        '<div class="mx-aide">🔇 → 🔊 : écouter cet écran (un seul son à la fois) · ⤢ : en grand · ' + (M.n === 4 ? '4 vidéos = 4 fois plus de données : Wi-Fi conseillé' : 'Tournez le téléphone pour les voir côte à côte') + '</div>';
      var g = root.querySelector('.mx-g');
      M.ecrans.forEach(function (e) { if (e.i >= M.n) { detruireEcran(e); e.el = null; return; } if (!e.el) { e.el = document.createElement('div'); e.el.className = 'mx-t'; } g.appendChild(e.el); });
      M.ecrans.slice(0, M.n).forEach(function (e) { if (!e.monte) monterEcran(e); });
    }
    M.ecrans.slice(0, M.n).forEach(function (e) { if (!e.el) return; e.el.classList.toggle('son', M.son === e.i && !!e.src); e.el.classList.toggle('big', M.big === e.i); e.el.style.order = M.big === e.i ? -1 : e.i; });
    var gg = root.querySelector('.mx-g'); if (gg) gg.classList.toggle('foc', M.big >= 0 && M.big < M.n);
    var old = root.querySelector('.mx-pick'); if (old) old.remove();
    if (M.pick != null) root.appendChild(feuille());
    appliquerSon();
  }
  function feuille() {
    var w = document.createElement('div'); w.className = 'mx-pick'; w.setAttribute('data-a', 'pick-fond');
    var l = M.liste || [], live = l.filter(function (x) { return x.statut === 'en_direct' || x.statut === 'pause'; }), bientot = l.filter(function (x) { return x.statut === 'a_venir'; }).slice(0, 6);
    var opt = function (k, id, m, b, s) { return '<button type="button" class="mx-o" data-a="prendre" data-k="' + k + '" data-id="' + esc(id) + '" data-m="' + (m || '') + '"><b>' + esc(b) + '</b><span>' + esc(s || '') + '</span></button>'; };
    var nom = function (x) { return (x.dom_court || x.dom_nom) + ' – ' + (x.ext_court || x.ext_nom); };
    var h = '<div class="mx-sh"><b>Écran ' + (M.pick + 1) + '</b><button type="button" class="mx-x" data-a="pick-annuler" aria-label="Fermer">✕</button></div><h3>Directs BE+</h3>' +
      (live.length ? live.map(function (x) { return opt('direct', x.id, '', nom(x), '● En direct'); }).join('') : '<p>Aucun match BE+ en direct pour le moment.</p>') +
      bientot.map(function (x) { return opt('direct', x.id, '', nom(x), D().chrono ? D().chrono(x) : 'Bientôt'); }).join('') +
      (conf().apercuDirect !== false || estAdmin() ? opt('direct', 'apercu', '', 'Aperçu du Direct BE+', 'Exemple') : '') +
      '<h3>BE+ TV · leur direct</h3>' + chaines().filter(function (c) { return ytId(c) && c.cat === 'competitions' && accesChaine(c); }).map(function (c) { return opt('chaine', c.id, 'direct', c.nom, c.sports); }).join('') +
      '<h3>BE+ TV · dernières vidéos</h3>' + chaines().filter(accesChaine).map(function (c) { return opt('chaine', c.id, 'videos', c.nom, c.sports); }).join('');
    w.innerHTML = '<div class="mx-sheet" role="dialog" aria-label="Choisir la vidéo de l’écran ' + (M.pick + 1) + '">' + h + '</div>';
    return w;
  }
  function detruireEcran(e) {
    if (e.ctrl) { try { e.ctrl.detruire(); } catch (x) {} e.ctrl = null; }
    if (e.frame) { try { e.frame.src = 'about:blank'; e.frame.remove(); } catch (x) {} e.frame = null; }
    e.msg = false; e.yt = false; e.monte = false; e.frame2 = null;
    if (e.el) e.el.innerHTML = '';
  }
  function message(e, html) { e.msg = true; e.el.insertAdjacentHTML('beforeend', '<div class="mx-msg">' + html + '</div>'); }
  function monterEcran(e) {
    detruireEcran(e); if (!e.el) return; e.monte = true;
    if (!e.src) { e.el.innerHTML = '<button type="button" class="mx-vide" data-a="choisir" data-i="' + e.i + '"><b>+</b><span>Écran ' + (e.i + 1) + '</span><small>Choisir un direct BE+ ou une chaîne BE+ TV</small></button>'; return; }
    e.el.innerHTML = '<div class="mx-bar">' + barre(e) + '</div>';
    var s = e.src, slot = document.createElement('div'); slot.style.cssText = 'position:absolute;inset:0'; e.el.insertBefore(slot, e.el.firstChild);
    if (s.k === 'chaine') {
      var c = chaine(s.id); if (!c) return message(e, 'Cette chaîne n’est plus proposée.');
      var u = urlChaine(c, s.m === 'direct' ? 'direct' : 'videos'); e.yt = u.yt;
      if (u.yt) { e.frame = cadre(slot, u.src, c.nom); e.frame.addEventListener('load', function () { setTimeout(appliquerSon, 600); }); return; }
      return monterLien(e, slot, u.src, '');
    }
    var d = D(); if (!d || !d.source) return message(e, 'Lecteur indisponible.');
    d.source(s.id).then(function (r) {
      if (!M || e.src !== s) return;
      if (r.acces) return message(e, r.acces === 'membres' ? 'Ce match est réservé aux membres connectés.' : 'Ce match est réservé aux abonnés BE+.');
      if (!r.url) { var x = (M.liste || []).filter(function (y) { return y.id === s.id; })[0]; if (x && x.statut === 'termine' && x.replay) return monterLien(e, slot, x.replay, ''); return message(e, x && x.statut === 'a_venir' ? 'Le direct commence ' + (d.chrono ? d.chrono(x) : 'bientôt') + '. L’image s’affichera ici.' : 'L’image du match arrive dans un instant.'); }
      monterLien(e, slot, r.url, r.type);
    }).catch(function () { message(e, 'Direct indisponible pour le moment.'); });
  }
  function monterLien(e, slot, url, type) {
    var d = D(), a = d && d.adaptateurs ? d.adaptateurs.detecter(url, type) : null;
    if (!a) return message(e, 'Source non reconnue.');
    e.yt = a.id === 'youtube';
    e.ctrl = a.monter(slot, url, { pret: function () { appliquerSon(); var v = e.ctrl && e.ctrl.video; if (v) { v.loop = url === (d.apercuVideo || ''); v.play().catch(function () {}); } }, maj: function () {}, erreur: function (m) { message(e, esc(m || 'Image coupée') + '. Nouvelle tentative…'); setTimeout(function () { if (M && e.src) monterEcran(e); }, 8000); } });
    var f = slot.querySelector('iframe'); if (f) { e.frame2 = f; if (e.yt && f.src.indexOf('enablejsapi') < 0) f.src += (f.src.indexOf('?') > 0 ? '&' : '?') + 'enablejsapi=1'; f.addEventListener('load', function () { setTimeout(appliquerSon, 600); }); }
  }
  // Un seul écran avec le son : vidéo du site (muted), lecteur YouTube (mute / unMute) ; les autres lecteurs gardent leurs propres boutons
  function appliquerSon() {
    if (!M) return;
    M.ecrans.slice(0, M.n).forEach(function (e) {
      var on = e.i === M.son, v = e.ctrl && e.ctrl.video, f = e.frame || e.frame2;
      if (v) { v.muted = !on; if (on) v.play().catch(function () { v.muted = true; v.play().catch(function () {}); }); }
      if (f && e.yt) ytCmd(f, on ? 'unMute' : 'mute');
    });
  }

  // ---------------------------------------------------------------- clics
  function clic(ev) {
    var b = ev.target.closest('[data-a]'); if (!b || !root || !root.contains(b)) return;
    var a = b.getAttribute('data-a'), i = Number(b.getAttribute('data-i'));
    if (a === 'fermer') return fermer();
    if (a === 'connexion') { fermer(); if (ctx.connect) ctx.connect(); return; }
    if (a === 'offres') { fermer(); if (ctx.offres) ctx.offres(); return; }
    if (a === 'zap') { TV.id = b.getAttribute('data-id'); return rendreTv(); }
    if (a === 'mode') { TV.mode = b.getAttribute('data-m'); return rendreTv(); }
    if (a === 'vers-multi') { var src = { k: 'chaine', id: TV.id, m: TV.mode }; TV = null; ouvrirMulti(src); sauver(); return; }
    if (!M) return;
    if (a === 'n') { M.n = Number(b.getAttribute('data-n')) === 4 ? 4 : 2; if (M.son >= M.n) M.son = 0; if (M.big >= M.n) M.big = -1; M.pick = null; sauver(); return rendreMulti(true); }
    if (a === 'choisir') { M.pick = i; return rendreMulti(); }
    if (a === 'pick-annuler') { M.pick = null; return rendreMulti(); }
    if (a === 'pick-fond') { if (ev.target === b) { M.pick = null; rendreMulti(); } return; }
    if (a === 'prendre') {
      var e = M.ecrans[M.pick]; M.pick = null;
      e.src = { k: b.getAttribute('data-k'), id: b.getAttribute('data-id'), m: b.getAttribute('data-m') || '' };
      if (!M.ecrans.slice(0, M.n).some(function (x) { return x.src && x !== e && x.i === M.son; })) M.son = e.i;
      sauver(); monterEcran(e); return rendreMulti();
    }
    if (a === 'vider') { M.ecrans[i].src = null; sauver(); monterEcran(M.ecrans[i]); return rendreMulti(); }
    if (a === 'son') { M.son = i; return rendreMulti(); }
    if (a === 'grand') { M.big = M.big === i ? -1 : i; if (M.big >= 0) M.son = i; return rendreMulti(); }
  }

  // ---------------------------------------------------------------- rubrique Vidéos
  function vals(a, o) {
    app = a; ctx = o || {};
    var tout = chaines(), C0 = conf();
    var liste = tout.filter(function (c) { return !cat || c.cat === cat; });
    return {
      titre: C0.titre || 'BE+ TV', intro: C0.intro || '', has: !!tout.length,
      chips: CATS.filter(function (x) { return !x[0] || tout.some(function (c) { return c.cat === x[0]; }); }).map(function (x) { return { label: x[1], on: cat === x[0], cls: cat === x[0] ? 'on' : '', go: function () { cat = x[0]; if (app) app.setState({ mxTick: Date.now() }); } }; }),
      items: liste.map(function (c) { return { nom: c.nom, sports: c.sports || '', ini: initiales(c.nom, c.sigle), fond: 'background:' + (c.couleur || '#10283a'), live: c.cat === 'competitions', reserve: !!c.reserve, open: function () { ouvrirChaine(c.id, 'videos'); } }; }),
      multi: function () { ouvrirMulti(); }, plus: plus(), multiReserve: C0.multiReserve === true
    };
  }

  window.CasaChaines = { vals: vals, ouvrir: ouvrirChaine, multi: ouvrirMulti, fermer: fermer, liste: chaines, contexte: function (o) { ctx = Object.assign({}, ctx, o || {}); } };
  window.addEventListener('load', function () {
    try { var q = new URLSearchParams(location.search); if (q.get('multi')) setTimeout(function () { ouvrirMulti(); }, 900); else if (q.get('tv')) setTimeout(function () { ouvrirChaine(q.get('tv'), q.get('mode') || 'videos'); }, 900); } catch (e) {}
  });
})();
