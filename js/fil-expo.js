/*
 * Casa Besports — « Sur le fil » : les vêtements de l'Atelier exposés sur un câble, comme en boutique.
 * - Sur le fil, chaque pièce (photo détourée, contenus/fil-detoures.js) pend à un vrai cintre en bois dont le
 *   crochet métallique est posé sur le câble ; les pièces sont vues de profil, serrées, avec leur étiquette cartonnée.
 * - Un toucher fait pivoter la pièce de face ; un second toucher l'ouvre en grand : numéro, nom, prix,
 *   face / dos (on glisse pour tourner, seulement si la photo du dos existe), tailles et ajout au panier.
 * - L'achat reste le même qu'avant (panier commun) ; « Voir la fiche complète » ouvre la fiche produit.
 * Masquable dans l'admin : Boutique › Présentation, case « filMasque ».
 */
window.CasaFil = (function () {
  'use strict';
  var MAX = 24;
  var reduit = function () { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  var r1 = function (n) { return Math.round(n * 10) / 10; };
  var DET = function () { return window.CASA_FIL_DETOURES || {}; };

  // ---------- Géométrie d'une pièce suspendue ----------
  // m : entrée face/dos de contenus/fil-detoures.js ; K : pixels pour la hauteur de la photo d'origine ; L : longueur du crochet
  // Repère : (0, 0) = point où le crochet touche le câble ; la pièce pend dessous.
  function figure(m, K, L, devant, Kref) {
    var W = m.w * K, H = m.h * K, ax = m.nx * W; // ax : axe du crochet dans la pièce
    var cyPx, hook, bar = '', neck = '', pinces = [], barW = 0, neckTop = null;
    // Le même cintre pour toutes les pièces : épaisseur fixée par l'échelle (K), pas par la largeur du vêtement
    var t = Math.max(2.2, (Kref || K) * 0.021);
    if (m.bas) {
      // Pantalon : barre de bois au-dessus de la ceinture, deux pinces métalliques sur la ceinture
      // Cintre à pinces : barre de bois juste au-dessus de la ceinture, deux pinces en métal qui mordent le haut de la ceinture
      var KR = Kref || K, wy = m.wy * H, xl = m.wl * W, xr = m.wr * W, by = wy - KR * 0.036;
      cyPx = by - t / 2;
      bar = 'M' + r1(xl - t * 0.6) + ' ' + r1(by) + 'H' + r1(xr + t * 0.6);
      barW = t;
      var cw = KR * 0.03, ch = KR * 0.038, px1 = xl + (xr - xl) * 0.12, px2 = xr - (xr - xl) * 0.12;
      pinces = [px1, px2].map(function (x) {
        var y1 = wy - ch * 0.35; // la pince chevauche le bord de la ceinture
        return { tige: 'M' + r1(x) + ' ' + r1(by + t * 0.3) + 'V' + r1(y1 + 0.5),
          corps: 'M' + r1(x - cw / 2) + ' ' + r1(y1) + 'h' + r1(cw) + 'l' + r1(-cw * 0.08) + ' ' + r1(ch) + 'h' + r1(-cw * 0.84) + 'Z',
          mors: 'M' + r1(x - cw * 0.44) + ' ' + r1(y1 + ch * 0.42) + 'h' + r1(cw * 0.88),
          rivet: { x: r1(x), y: r1(y1 + ch * 0.2), r: r1(Math.max(0.6, cw * 0.09)) } };
      });
    } else {
      // Haut : cintre en bois derrière le vêtement ; le centre dépasse de l'encolure quand le col est bas (pk)
      cyPx = m.cy * H;
      var hw = m.hw * W, dr = Math.max(m.dr * H, hw * 0.32);
      var y0 = cyPx + t / 2;
      bar = 'M' + r1(ax - hw) + ' ' + r1(y0 + dr) + 'Q' + r1(ax - hw * 0.42) + ' ' + r1(y0 + dr * 0.12) + ' ' + r1(ax) + ' ' + r1(y0) +
        'Q' + r1(ax + hw * 0.42) + ' ' + r1(y0 + dr * 0.12) + ' ' + r1(ax + hw) + ' ' + r1(y0 + dr);
      barW = t;
      // Tête du cintre : bloc de bois arrondi qui s'affine vers le haut, où entre le crochet
      // Tête du cintre : bloc de bois arrondi. Il dépasse juste derrière le col (haut du col mesuré sur la photo : ty) ;
      // sous une capuche, il reste caché et seul le crochet sort.
      var capuche = !devant, nTop = capuche ? y0 - t * 1.4 : Math.min(y0 - t * 1.4, (m.ty || 0) * H - t * 1.05), nBas = Math.max(y0 + t * 0.55, nTop + t * 2.2);
      neck = 'M' + r1(ax - t * 1.05) + ' ' + r1(nBas) + 'L' + r1(ax - t * 0.66) + ' ' + r1(nTop + t * 0.45) + 'Q' + r1(ax) + ' ' + r1(nTop - t * 0.05) + ' ' + r1(ax + t * 0.66) + ' ' + r1(nTop + t * 0.45) + 'L' + r1(ax + t * 1.05) + ' ' + r1(nBas) + 'Z';
      neckTop = nTop;
    }
    // Crochet : tige qui monte de la tête du cintre, s'enroule sur le câble (y = cableY) et se termine en pointe
    // Le crochet sort toujours d'au moins L au-dessus du vêtement (sinon une capuche le cache entièrement)
    // Crochet en fil d'acier : la boucle repose SUR le câble (l'intérieur de la boucle touche le câble), pointe légèrement relevée
    var cableY = m.bas ? cyPx - L : -L, r = Math.max(3.6, L * 0.17), hk = Math.max(1.3, L * 0.055);
    var cyc = cableY - hk / 2 - 0.6 + r, x0 = ax - r; // centre de la boucle ; la tige monte à gauche du centre
    var depart = m.bas ? cyPx : neckTop + t * 0.1;
    hook = 'M' + r1(ax) + ' ' + r1(depart) + 'V' + r1(cyc + r * 1.3) + 'Q' + r1(ax) + ' ' + r1(cyc + r * 0.6) + ' ' + r1(x0) + ' ' + r1(cyc + r * 0.25) +
      'L' + r1(x0 - r * 0) + ' ' + r1(cyc) + 'A' + r1(r) + ' ' + r1(r) + ' 0 0 1 ' + r1(x0 + 2 * r) + ' ' + r1(cyc) +
      'L' + r1(x0 + 2 * r) + ' ' + r1(cyc + r * 0.55) + 'Q' + r1(x0 + 2 * r) + ' ' + r1(cyc + r * 1.05) + ' ' + r1(x0 + r * 2.35) + ' ' + r1(cyc + r * 1.0);
    // Bague métallique à la jonction crochet / bois
    var bague = m.bas ? '' : 'M' + r1(ax - hk * 1.1) + ' ' + r1(depart - t * 0.55) + 'h' + r1(hk * 2.2) + 'v' + r1(t * 0.6) + 'h' + r1(-hk * 2.2) + 'Z';
    var pad = Math.max(40, L + 20), top = -cableY, bw = W + 2 * pad, bh = H + 2 * pad + L;
    // Bois visible dans l'encolure : le centre du cintre et le départ des épaules passent devant l'intérieur du col
    var encol = '';
    if (false) {
      var nw = Math.max(t * 2.6, W * 0.11), y0b = cyPx + t / 2, dr2 = Math.max(m.dr * H, m.hw * W * 0.32);
      encol = 'clip-path:inset(' + r1(y0b - t * 1.4 + pad + L) + 'px ' + r1(bw - (ax + nw + pad)) + 'px ' + r1(bh - (y0b + dr2 * 0.2 + pad + L)) + 'px ' + r1(ax - nw + pad) + 'px)';
    }
    return {
      W: W, H: H, ax: ax, top: top,
      box: 'width:' + r1(W) + 'px;height:' + r1(H) + 'px;left:' + r1(-ax) + 'px;top:' + r1(top) + 'px;transform-origin:' + r1(ax) + 'px ' + r1(Math.max(0, cyPx)) + 'px',
      encol: encol, hasEncol: !!encol,
      vb: r1(-pad) + ' ' + r1(-pad - L) + ' ' + r1(W + 2 * pad) + ' ' + r1(H + 2 * pad + L),
      svgBox: 'left:' + r1(-pad) + 'px;top:' + r1(-pad - L) + 'px;width:' + r1(W + 2 * pad) + 'px;height:' + r1(H + 2 * pad + L) + 'px',
      hook: hook, hookW: r1(hk), bague: bague, hasBague: !!bague, ombreW: r1(t * 1.05), baseW: r1(t), midW: r1(t * 0.62), hiW2: r1(Math.max(0.6, t * 0.2)), bar: bar, barW: r1(barW), hiW: r1(Math.max(0.7, barW * 0.28)), neck: neck, hasNeck: !!neck, pinces: pinces, hasPinces: pinces.length > 0,
      src: m.src, mask: '-webkit-mask-image:url(' + m.src + ');mask-image:url(' + m.src + ')'
    };
  }

  function pieces(produits) {
    var D = DET();
    return (produits || []).filter(function (p) { return p && D[p.id] && D[p.id].face && p.disponibilite !== 'rupture'; }).slice(0, MAX);
  }

  // ---------- Ouverture en grand (View Transitions quand le navigateur sait faire) ----------
  function transition(maj, avant) {
    var vt = typeof document.startViewTransition === 'function' && !reduit();
    if (!vt) { maj(function () {}); return; }
    if (avant) avant();
    var root = document.documentElement; root.classList.add('fil-vt');
    try {
      var tr = document.startViewTransition(function () { return new Promise(function (res) { maj(res); setTimeout(res, 500); }); });
      tr.finished.then(fin, fin); if (tr.ready) tr.ready.catch(function () {}); if (tr.updateCallbackDone) tr.updateCallbackDone.catch(function () {});
    } catch (e) { fin(); maj(function () {}); }
    function fin() { root.classList.remove('fil-vt'); var n = document.querySelectorAll('[data-fil-vt]'); for (var i = 0; i < n.length; i++) { n[i].style.viewTransitionName = ''; n[i].removeAttribute('data-fil-vt'); } }
  }
  function effacer() { var n = document.querySelectorAll('[data-fil-vt]'); for (var i = 0; i < n.length; i++) { n[i].style.viewTransitionName = ''; n[i].removeAttribute('data-fil-vt'); } }
  function nommer(el) { if (el) { el.style.viewTransitionName = 'fil-piece'; el.setAttribute('data-fil-vt', '1'); } }

  // ---------- Glisser pour tourner (vue en grand) ----------
  var glisse = null;
  function poser(app) {
    if (poser.ok) return; poser.ok = true;
    document.addEventListener('pointerdown', function (e) { var z = e.target.closest && e.target.closest('.fil-det-scene'); if (z) glisse = { x: e.clientX, y: e.clientY }; }, { passive: true });
    document.addEventListener('pointerup', function (e) {
      if (!glisse) return; var dx = e.clientX - glisse.x, dy = e.clientY - glisse.y; glisse = null;
      if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.4 && poser.app) poser.app.filTourner();
    }, { passive: true });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && poser.app && poser.app.state.filOpen) poser.app.filFermer(); });
  }

  // ---------- À l'échelle : un manteau pend plus bas qu'un tee-shirt ----------
  // Les photos d'origine sont toutes cadrées à la même hauteur : on rend à chaque pièce sa longueur réelle (approximative).
  // Une entrée de contenus/fil-detoures.js peut fixer la sienne avec « ech ».
  function echelle(p) {
    var D = DET(), e = D[p.id] && D[p.id].ech; if (e) return e;
    var id = String(p.id || '') + ' ' + String(p.type || '');
    if (/manteau|parka|coat/.test(id)) return 1.24;
    if (/pantalon|legging|baggy|jogger|trouser/.test(id)) return 1.12;
    if (/anorak|surchemise|veste|jacket/.test(id)) return 1.0;
    if (/hoodie|sweat|pull|crew/.test(id)) return 0.95;
    if (/vest|gilet/.test(id)) return 0.88;
    return 0.9; // tee-shirts et hauts
  }

  // Cols ouverts (tee-shirts, hauts, sweats ras du cou) : on voit le bois du cintre dans l'encolure ; pas sous une capuche ni un col montant
  function devant(p) { return !/hoodie|anorak|vest|manteau|parka/.test(String(p.id || '')); }

  // ---------- Faire glisser le portant à la souris (ordinateur) ----------
  var glisseRail = { bouge: false };
  function poserRail() {
    if (poserRail.ok) return; poserRail.ok = true;
    var d = null;
    document.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      var pi = e.target.closest && e.target.closest('.fil-plat .fil-piste'); if (!pi) return;
      d = { pi: pi, x: e.clientX, sl: pi.scrollLeft }; glisseRail.bouge = false;
    });
    document.addEventListener('pointermove', function (e) {
      if (!d) return; var dx = e.clientX - d.x;
      if (Math.abs(dx) > 5) { glisseRail.bouge = true; d.pi.classList.add('is-glisse'); }
      if (glisseRail.bouge) d.pi.scrollLeft = d.sl - dx;
    });
    document.addEventListener('pointerup', function () { if (!d) return; d.pi.classList.remove('is-glisse'); d = null; setTimeout(function () { glisseRail.bouge = false; }, 0); });
    // Les pièces se balancent sur leur crochet quand on fait défiler le fil, puis reviennent en oscillant
    var der = null, tRet = 0;
    document.addEventListener('scroll', function (e) {
      var pi = e.target; if (!pi || !pi.classList || !pi.classList.contains('fil-piste') || reduit()) return;
      var now = performance.now(), x = pi.scrollLeft;
      if (der && der.pi === pi && now - der.t < 120) {
        var v = (x - der.x) / Math.max(8, now - der.t); // px par ms
        var rail = pi.querySelector('.fil-rail'); if (rail) rail.style.setProperty('--bal', String(Math.max(-8, Math.min(8, -v * 7)).toFixed(2)));
        clearTimeout(tRet); tRet = setTimeout(function () { if (rail) rail.style.setProperty('--bal', '0'); }, 90);
      }
      der = { pi: pi, x: x, t: now };
    }, true);
  }
  function balancer(el) {
    var pd = el && el.querySelector('.fil-pend'); if (!pd || reduit()) return;
    pd.classList.remove('is-balance'); void pd.offsetWidth; pd.classList.add('is-balance');
    setTimeout(function () { pd.classList.remove('is-balance'); }, 1300);
  }

  // ---------- Ajout au panier : la pièce quitte son cintre (qui reste vide) et tombe dans un sac BE+ ----------
  var enSac = false;
  function dansLeSac(dos, vide) {
    if (enSac || reduit()) return;
    var img = document.querySelector('.fil-det .' + (dos ? 'fil-verso' : 'fil-recto') + ' .fil-img');
    if (!img || !img.animate) return;
    var r = img.getBoundingClientRect(); if (!r.width) return;
    enSac = true;
    // Sac en papier vu de trois quarts : face avant, soufflet à droite, ourlet replié, œillets et cordelettes.
    // Repère du dessin : viewBox 0 -30 100 146 ; ouverture du sac entre y = 4 (arrière) et y = 10 (avant).
    var vw = window.innerWidth, bw = Math.round(Math.max(100, Math.min(160, r.width * 0.52))), bh = Math.round(bw * 1.46);
    var bx = Math.round(Math.min(vw - bw - 12, Math.max(r.left + r.width * 0.45, r.right - bw * 0.62)));
    var by = Math.round(r.bottom - bh * 0.92);
    var mouth = by + bh * (40 / 146);
    var mk = function (cls, svg) { var el = document.createElement('div'); el.className = cls; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<svg viewBox="0 -30 100 146" width="' + bw + '" height="' + bh + '" style="display:block;overflow:visible">' + svg + '</svg>'; el.style.cssText = 'left:' + bx + 'px;top:' + by + 'px;width:' + bw + 'px;height:' + bh + 'px'; document.body.appendChild(el); return el; };
    var corde = function (x1, x2, y, h) { var d = 'M' + x1 + ' ' + y + 'C' + (x1 - 1) + ' ' + (y - h) + ' ' + (x2 + 1) + ' ' + (y - h) + ' ' + x2 + ' ' + y; return '<path d="' + d + '" fill="none" stroke="#2b2620" stroke-width="2.3" stroke-linecap="round"/><path d="' + d + '" fill="none" stroke="#6b6155" stroke-width="2.3" stroke-dasharray="1.1 1.6" stroke-linecap="round" opacity=".6"/>'; };
    var defs = '<defs><linearGradient id="fsF" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fdfbf6"/><stop offset=".6" stop-color="#f3eee4"/><stop offset="1" stop-color="#e6dfd2"/></linearGradient>' +
      '<linearGradient id="fsG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d9d1c3"/><stop offset="1" stop-color="#c7bdac"/></linearGradient>' +
      '<linearGradient id="fsI" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfc6b6"/><stop offset="1" stop-color="#9f9585"/></linearGradient></defs>';
    var dosSac = mk('fil-sac-dos', defs +
      '<path d="M0 10 L20 4 L100 4 L80 10 Z" fill="url(#fsI)"/>' + // intérieur visible par l'ouverture
      '<path d="M20 4 L100 4 L100 6 L20 6 Z" fill="#e9e3d8"/>' + // ourlet de la face arrière
      corde(46, 74, 4, 30));
    // La pièce tombe dans un cadre coupé net au bord avant de l'ouverture : elle disparaît exactement en entrant, rien ne dépasse
    var cadre = document.createElement('div'); cadre.className = 'fil-sac-cadre'; cadre.setAttribute('aria-hidden', 'true');
    cadre.style.height = Math.round(mouth) + 'px'; document.body.appendChild(cadre);
    var clone = img.cloneNode(true); clone.className = 'fil-sac-piece';
    clone.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
    cadre.appendChild(clone);
    var front = mk('fil-sac', defs.replace(/fs([FGI])/g, 'fs$1b') +
      '<path d="M80 10 L90 18 L90 113 L80 116 Z" fill="#e2dbce"/><path d="M90 18 L100 4 L100 110 L90 113 Z" fill="url(#fsGb)"/>' + // soufflet plié en V
      '<path d="M80 10 L90 18 L100 4" fill="none" stroke="rgba(60,48,34,.18)" stroke-width=".5"/>' +
      '<rect x="0" y="10" width="80" height="106" fill="url(#fsFb)"/>' + // face avant
      '<rect x="0" y="10" width="80" height="7" fill="#fbf8f2"/><path d="M0 17 H80" stroke="rgba(60,48,34,.12)" stroke-width=".6"/>' + // ourlet replié
      '<path d="M0 104 L80 104" stroke="rgba(60,48,34,.07)" stroke-width=".6"/><path d="M80 116 L90 113" stroke="rgba(60,48,34,.15)" stroke-width=".5"/>' + // pli du fond
      '<circle cx="27" cy="13.5" r="1.7" fill="#d8cfbf" stroke="#8d8273" stroke-width=".6"/><circle cx="53" cy="13.5" r="1.7" fill="#d8cfbf" stroke="#8d8273" stroke-width=".6"/>' +
      corde(27, 53, 13.5, 34) +
      '<text x="40" y="66" text-anchor="middle" font-family="League Spartan, sans-serif" font-weight="800" font-size="19" letter-spacing="-.8" fill="#1d1a17">BE<tspan fill="#e7aa37">+</tspan></text>' +
      '<text x="40" y="77" text-anchor="middle" font-family="League Spartan, sans-serif" font-weight="500" font-size="3.6" letter-spacing="1.3" fill="#8e867a">CASA BESPORTS</text>');
    img.style.visibility = 'hidden';
    var bois = vide ? img.parentNode.querySelectorAll('.fil-cintre:not(.fil-encol) .fil-bois-b, .fil-cintre:not(.fil-encol) .fil-bois, .fil-cintre:not(.fil-encol) .fil-bois-hi') : [], avant = [];
    for (var q = 0; q < bois.length; q++) { avant.push(bois[q].getAttribute('d')); bois[q].setAttribute('d', vide); }
    var enc = img.parentNode.querySelector('.fil-encol'); if (enc) enc.style.visibility = 'hidden';
    var sc = (bw * 0.6) / r.width, tx = bx + bw * 0.4 - (r.width * sc) / 2 - r.left;
    var apparait = [{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }];
    dosSac.animate(apparait, { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' });
    front.animate(apparait, { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' });
    var chute = clone.animate([
      { transform: 'none' },
      { transform: 'translate(0,-16px) rotate(-1.5deg)', offset: 0.2 },
      { transform: 'translate(' + r1(tx) + 'px,' + r1(mouth - r.height * sc * 1.05 - r.top) + 'px) scale(' + r1(sc * 100) / 100 + ') rotate(3deg)', offset: 0.55 },
      { transform: 'translate(' + r1(tx) + 'px,' + r1(mouth + 4 - r.top) + 'px) scale(' + r1(sc * 100) / 100 + ') rotate(0deg)' }
    ], { duration: 1000, easing: 'cubic-bezier(.45,0,.55,1)', fill: 'forwards' });
    // Arrivée à l'ouverture du sac : la pièce passe derrière la face avant

    chute.finished.then(function () {
      cadre.remove();
      front.animate([{ transform: 'none' }, { transform: 'scale(1.03,.95)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
      setTimeout(function () {
        var b = document.querySelector('.fil-det-haut .fil-det-b:last-child'), br = b && b.getBoundingClientRect();
        var dx = br ? br.left + br.width / 2 - (bx + bw / 2) : 0, dy = br ? br.top + br.height / 2 - (by + bh / 2) : -200;
        var part = [{ transform: 'none', opacity: 1 }, { transform: 'translate(' + r1(dx) + 'px,' + r1(dy) + 'px) scale(.18)', opacity: 0 }];
        var o2 = { duration: 560, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' };
        dosSac.animate(part, o2); front.animate(part, o2).finished.then(fini, fini);
      }, 650);
    }, fini);
    function fini() {
      [dosSac, front, clone, cadre].forEach(function (el) { if (el && el.parentNode) el.parentNode.removeChild(el); });
      img.style.visibility = ''; for (var q2 = 0; q2 < bois.length; q2++) bois[q2].setAttribute('d', avant[q2]); if (enc) enc.style.visibility = '';
      if (img.animate) img.animate([{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
      enSac = false;
    }
  }

  // ---------- Données du gabarit ----------
  // ouvrirFiche(id) : fiche produit ; ajouter(p, taille) : panier ; prix(p) : libellé du prix
  function vm(app, produits, o) {
    poser.app = app; poser(app); poserRail();
    var s = app.state, BQ = window.CASA_BOUTIQUE || {}, D = DET();
    if (BQ.filMasque === true || !o.actif) return { show: false, open: false };
    var list = pieces(produits);
    if (list.length < 3) return { show: false, open: false };
    var total = list.length, pad2 = function (n) { return String(n).padStart(2, '0'); };
    var vw = (typeof window !== 'undefined' && window.innerWidth) || 390, vh = (typeof window !== 'undefined' && window.innerHeight) || 844;
    var tel = vw < 700;
    // Téléphone : pièces vues de profil, un toucher les retourne. Ordinateur : portant de face, un clic décroche la pièce.
    var K = tel ? 172 : 214, L = tel ? 22 : 26, plat = !tel;
    var face = s.filFace || '', hMax = 0, FLECHE = 9;
    var padR = vw * 0.12, largR = Math.max(vw, padR * 2 + list.length * 74 + 84);
    var items = list.map(function (p, i) {
      var m = D[p.id], f = figure(m.face, K * echelle(p), L, devant(p), K), pr = o.prix(p), isFace = face === p.id;
      // Câble légèrement détendu sur téléphone : chaque crochet suit la courbe
      var u = (padR + i * 74 + 37) / largR, sag = plat ? 0 : r1(FLECHE * 4 * u * (1 - u));
      hMax = Math.max(hMax, f.top + f.H + (plat ? 0 : FLECHE));
      return {
        fig: f, prix: pr, nom: p.name, num: pad2(i + 1), st: '--w:' + r1(f.W) + 'px;--sag:' + sag + 'px',
        cls: 'fil-it' + (isFace ? ' is-face' : ''), pressed: isFace ? 'true' : 'false',
        aria: p.name + ', ' + pr + (plat ? ' : cliquer pour la décrocher' : isFace ? ' : toucher encore pour la voir de près' : ' : toucher pour la retourner'),
        tag: 'left:50%;top:' + r1(sag + f.top + Math.max(30, f.H * 0.24)) + 'px',
        pick: function (e) {
          var el = e && e.currentTarget;
          if (glisseRail.bouge) return;
          balancer(el);
          if (!plat && app.state.filFace !== p.id) { app.setState({ filFace: p.id }); return; }
          if (plat && app.state.filFace !== p.id) app.setState({ filFace: p.id });
          transition(function (done) { app.setState({ filOpen: p.id, filDos: false, filTaille: null }, function () { effacer(); done(); }); try { document.documentElement.classList.add('fil-bloque'); } catch (er) {} }, function () { nommer(el && el.querySelector('.fil-fig')); });
        }
      };
    });
    var hRail = r1(hMax + 24);
    // Pièce ouverte en grand
    var det = { open: false };
    var cur = s.filOpen && list.find(function (p) { return p.id === s.filOpen; });
    if (cur) {
      var m = D[cur.id], idx = list.indexOf(cur), aDos = !!m.dos, dos = aDos && !!s.filDos;
      var Kd = Math.min(vh * 0.42, (vw - 70) / 0.82, 460), Ld = tel ? 36 : 42;
      var ff = figure(m.face, Kd, Ld, devant(cur)), fd = aDos ? figure(m.dos, Kd, Ld) : null;
      var sizes = cur.sizes || null, taille = s.filTaille;
      det = {
        open: true, num: pad2(idx + 1) + ' / ' + pad2(total), nom: cur.name, prix: o.prix(cur), desc: String(cur.short || cur.desc || '').trim(),
        hasDesc: !!String(cur.short || cur.desc || '').trim(),
        face: ff, dos: fd, aDos: aDos, sansDos: !aDos, carteCls: 'fil-carte' + (dos ? ' is-dos' : ''),
        sceneH: r1(Math.max(ff.top + ff.H, fd ? fd.top + fd.H : 0) + 30), vue: dos ? 'Dos' : 'Face',
        dots: aDos ? [{ on: dos ? 'false' : 'true', l: 'Face' }, { on: dos ? 'true' : 'false', l: 'Dos' }] : [],
        hasSizes: !!(sizes && sizes.length),
        sizes: (sizes || []).map(function (z) { return { l: z, on: z === taille ? 'true' : 'false', pick: function () { app.setState({ filTaille: z, filErr: '' }); } }; }),
        err: s.filErr || '', hasErr: !!s.filErr,
        ajouter: function () {
          if (sizes && sizes.length && !taille) { app.setState({ filErr: 'Choisissez votre taille' }); return; }
          o.ajouter(cur, taille || null);
          // Cintre vide : toujours le même modèle (épaules arrondies, largeur réelle d'un cintre), quelle que soit la pièce
          var mm = app.state.filDos && m.dos ? m.dos : m.face, vide = null;
          if (!mm.bas) { var std = {}; for (var k in mm) std[k] = mm[k]; std.hw = Math.min(0.46, (Kd * 0.23) / (mm.w * Kd)); std.dr = 0.075; std.cy = Math.max(mm.cy, (mm.ty || 0) + 0.012); vide = figure(std, Kd, Ld).bar; }
          dansLeSac(!!app.state.filDos, vide);
        },
        fiche: function () { app.filFermer(true); o.ouvrirFiche(cur.id); },
        tourner: function () { app.filTourner(); },
        prec: function () { var p = list[(idx - 1 + total) % total]; app.setState({ filOpen: p.id, filFace: p.id, filDos: false, filTaille: null, filErr: '' }); },
        suiv: function () { var p = list[(idx + 1) % total]; app.setState({ filOpen: p.id, filFace: p.id, filDos: false, filTaille: null, filErr: '' }); },
        fermer: function () { app.filFermer(); }
      };
    }
    return {
      show: true, open: det.open, det: det, items: items, total: total + ' pièces', cls: 'fil' + (plat ? ' fil-plat' : ''),
      grand: BQ.filGrand || 'Sur le fil',
      railStyle: 'height:' + hRail + 'px;--fil-L:' + L + 'px', cable: 'M0 1 Q500 ' + (plat ? 1 : 1 + 2 * FLECHE) + ' 1000 1',
      titre: BQ.filTitre || 'Nouvelle collection · Créations Casa',
      texte: BQ.filTexte || 'Dessinées dans l’Atelier Casa Besports, pensées pour durer.',
      aide: plat ? 'Cliquez sur une pièce pour la décrocher. Faites glisser le fil pour tout voir.' : 'Touchez une pièce pour la retourner, encore pour la voir de près.',
      collection: o.collection
    };
  }

  // Fermeture et retournement (appelés par js/app.js : filFermer / filTourner)
  function fermer(app, sansAnim) {
    var id = app.state.filOpen; if (!id) return;
    try { document.documentElement.classList.remove('fil-bloque'); } catch (e) {}
    if (sansAnim) { app.setState({ filOpen: null }); return; }
    transition(function (done) {
      app.setState({ filOpen: null }, function () { nommer(document.querySelector('.fil-it.is-face .fil-fig')); done(); });
    });
  }
  function tourner(app) {
    var id = app.state.filOpen, D = DET(); if (!id || !D[id] || !D[id].dos) return;
    app.setState({ filDos: !app.state.filDos });
  }

  return { vm: vm, fermer: fermer, tourner: tourner, figure: figure };
})();
