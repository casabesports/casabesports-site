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
  function figure(m, K, L) {
    var W = m.w * K, H = m.h * K, ax = m.nx * W; // ax : axe du crochet dans la pièce
    var cyPx, hook, bar = '', neck = '', pinces = '', barW = 0;
    var t = Math.max(2.4, W * 0.034); // épaisseur du bois
    if (m.bas) {
      // Pantalon : barre de bois au-dessus de la ceinture, deux pinces métalliques sur la ceinture
      var wy = m.wy * H, xl = m.wl * W, xr = m.wr * W, by = wy - Math.max(7, H * 0.045);
      cyPx = by - t / 2;
      bar = 'M' + r1(xl - t) + ' ' + r1(by) + 'H' + r1(xr + t);
      barW = t;
      var cw = Math.max(5, W * 0.05), ch = Math.max(9, H * 0.05), px1 = xl + (xr - xl) * 0.1, px2 = xr - (xr - xl) * 0.1;
      pinces = [px1, px2].map(function (x) {
        return 'M' + r1(x) + ' ' + r1(by) + 'V' + r1(wy - 1) + 'M' + r1(x - cw / 2) + ' ' + r1(wy - 1) + 'h' + r1(cw) + 'v' + r1(ch) + 'h' + r1(-cw) + 'Z';
      }).join('');
    } else {
      // Haut : cintre en bois derrière le vêtement ; le centre dépasse de l'encolure quand le col est bas (pk)
      cyPx = m.cy * H;
      var hw = m.hw * W, dr = Math.max(m.dr * H, hw * 0.32);
      var y0 = cyPx + t / 2;
      bar = 'M' + r1(ax - hw) + ' ' + r1(y0 + dr) + 'Q' + r1(ax - hw * 0.42) + ' ' + r1(y0 + dr * 0.12) + ' ' + r1(ax) + ' ' + r1(y0) +
        'Q' + r1(ax + hw * 0.42) + ' ' + r1(y0 + dr * 0.12) + ' ' + r1(ax + hw) + ' ' + r1(y0 + dr);
      barW = t;
      neck = 'M' + r1(ax - t * 0.9) + ' ' + r1(y0 - t * 0.9) + 'h' + r1(t * 1.8) + 'v' + r1(t * 1.7) + 'h' + r1(-t * 1.8) + 'Z';
    }
    // Crochet : tige qui monte de la tête du cintre, s'enroule sur le câble (y = cableY) et se termine en pointe
    var cableY = cyPx - L, r = Math.max(4.2, L * 0.2);
    hook = 'M' + r1(ax) + ' ' + r1(cyPx - (m.bas ? 0 : t * 0.6)) + 'V' + r1(cableY + r * 1.25) +
      'C' + r1(ax) + ' ' + r1(cableY - r * 0.55) + ' ' + r1(ax + r * 2) + ' ' + r1(cableY - r * 0.75) + ' ' + r1(ax + r * 2.05) + ' ' + r1(cableY + r * 0.15) +
      'C' + r1(ax + r * 2.1) + ' ' + r1(cableY + r * 0.8) + ' ' + r1(ax + r * 1.6) + ' ' + r1(cableY + r * 1.15) + ' ' + r1(ax + r * 1.05) + ' ' + r1(cableY + r * 1.05);
    var pad = Math.max(40, L + 20);
    return {
      W: W, H: H, ax: ax, top: L - cyPx,
      box: 'width:' + r1(W) + 'px;height:' + r1(H) + 'px;left:' + r1(-ax) + 'px;top:' + r1(L - cyPx) + 'px;transform-origin:' + r1(ax) + 'px ' + r1(cyPx) + 'px',
      vb: r1(-pad) + ' ' + r1(-pad - L) + ' ' + r1(W + 2 * pad) + ' ' + r1(H + 2 * pad + L),
      svgBox: 'left:' + r1(-pad) + 'px;top:' + r1(-pad - L) + 'px;width:' + r1(W + 2 * pad) + 'px;height:' + r1(H + 2 * pad + L) + 'px',
      hook: hook, hookW: r1(Math.max(1.3, L * 0.055)), bar: bar, barW: r1(barW), hiW: r1(Math.max(0.7, barW * 0.28)), neck: neck, hasNeck: !!neck, pinces: pinces, hasPinces: !!pinces,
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
  }

  // ---------- Ajout au panier : la pièce quitte son cintre (qui reste vide) et tombe dans un sac BE+ ----------
  var enSac = false;
  function dansLeSac(dos) {
    if (enSac || reduit()) return;
    var img = document.querySelector('.fil-det .' + (dos ? 'fil-verso' : 'fil-recto') + ' .fil-img');
    if (!img || !img.animate) return;
    var r = img.getBoundingClientRect(); if (!r.width) return;
    enSac = true;
    var vw = window.innerWidth, bw = Math.round(Math.max(96, Math.min(150, r.width * 0.5))), bh = Math.round(bw * 1.16);
    var bx = Math.round(Math.min(vw - bw - 14, Math.max(r.left + r.width * 0.5 + 6, r.right - bw * 0.55)));
    var by = Math.round(r.bottom - bh * 0.8);
    var mk = function (cls, html, css) { var el = document.createElement('div'); el.className = cls; el.setAttribute('aria-hidden', 'true'); el.innerHTML = html; el.style.cssText = css; document.body.appendChild(el); return el; };
    var anse = function (y) { return '<svg viewBox="0 0 100 40" preserveAspectRatio="none" style="position:absolute;left:24%;width:52%;bottom:' + y + ';height:' + Math.round(bh * 0.3) + 'px;overflow:visible"><path d="M4 40 C6 4 94 4 96 40" fill="none" stroke="#2a2622" stroke-width="2.2" vector-effect="non-scaling-stroke"/></svg>'; };
    var dosSac = mk('fil-sac-dos', anse('100%'), 'left:' + bx + 'px;top:' + by + 'px;width:' + bw + 'px;height:' + bh + 'px');
    var clone = img.cloneNode(true); clone.className = 'fil-sac-piece';
    clone.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
    document.body.appendChild(clone);
    var front = mk('fil-sac', anse('calc(100% - 2px)') + '<b>BE<span>+</span></b><i>Casa Besports</i>', 'left:' + bx + 'px;top:' + by + 'px;width:' + bw + 'px;height:' + bh + 'px;font-size:' + Math.round(bw * 0.24) + 'px');
    img.style.visibility = 'hidden';
    var sc = (bw * 0.74) / r.width, tx = bx + bw / 2 - (r.width * sc) / 2 - r.left;
    var apparait = [{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }];
    dosSac.animate(apparait, { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' });
    front.animate(apparait, { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' });
    var chute = clone.animate([
      { transform: 'none' },
      { transform: 'translate(0,-16px) rotate(-1.5deg)', offset: 0.2 },
      { transform: 'translate(' + r1(tx) + 'px,' + r1(by - r.height * sc * 0.55 - r.top) + 'px) scale(' + r1(sc * 100) / 100 + ') rotate(5deg)', offset: 0.72 },
      { transform: 'translate(' + r1(tx) + 'px,' + r1(by + bh * 0.2 - r.top) + 'px) scale(' + r1(sc * 100) / 100 + ') rotate(2deg)' }
    ], { duration: 980, easing: 'cubic-bezier(.45,0,.55,1)', fill: 'forwards' });
    // Arrivée à l'ouverture du sac : la pièce passe derrière la face avant
    setTimeout(function () { clone.style.zIndex = '52'; }, 700);
    chute.finished.then(function () {
      clone.remove();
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
      [dosSac, front, clone].forEach(function (el) { if (el && el.parentNode) el.parentNode.removeChild(el); });
      img.style.visibility = '';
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
    var face = s.filFace || '', hMax = 0;
    var items = list.map(function (p, i) {
      var m = D[p.id], f = figure(m.face, K * echelle(p), L), pr = o.prix(p), isFace = face === p.id;
      hMax = Math.max(hMax, f.top + f.H);
      return {
        fig: f, prix: pr, nom: p.name, num: pad2(i + 1), st: '--w:' + r1(f.W) + 'px',
        cls: 'fil-it' + (isFace ? ' is-face' : ''), pressed: isFace ? 'true' : 'false',
        aria: p.name + ', ' + pr + (plat ? ' : cliquer pour la décrocher' : isFace ? ' : toucher encore pour la voir de près' : ' : toucher pour la retourner'),
        tag: 'left:calc(50% + ' + r1(Math.min(14, f.W * 0.08)) + 'px);top:' + r1(L + Math.max(20, f.H * 0.17)) + 'px',
        pick: function (e) {
          var el = e && e.currentTarget;
          if (glisseRail.bouge) return;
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
      var Kd = Math.min(vh * 0.42, (vw - 70) / 0.82, 460), Ld = tel ? 30 : 36;
      var ff = figure(m.face, Kd, Ld), fd = aDos ? figure(m.dos, Kd, Ld) : null;
      var sizes = cur.sizes || null, taille = s.filTaille;
      det = {
        open: true, num: pad2(idx + 1) + ' / ' + pad2(total), nom: cur.name, prix: o.prix(cur), desc: String(cur.short || cur.desc || '').trim(),
        hasDesc: !!String(cur.short || cur.desc || '').trim(),
        face: ff, dos: fd, aDos: aDos, sansDos: !aDos, carteCls: 'fil-carte' + (dos ? ' is-dos' : ''),
        sceneH: r1(Ld + Math.max(ff.H, fd ? fd.H : 0) * 1.0 + 18), vue: dos ? 'Dos' : 'Face',
        dots: aDos ? [{ on: dos ? 'false' : 'true', l: 'Face' }, { on: dos ? 'true' : 'false', l: 'Dos' }] : [],
        hasSizes: !!(sizes && sizes.length),
        sizes: (sizes || []).map(function (z) { return { l: z, on: z === taille ? 'true' : 'false', pick: function () { app.setState({ filTaille: z, filErr: '' }); } }; }),
        err: s.filErr || '', hasErr: !!s.filErr,
        ajouter: function () {
          if (sizes && sizes.length && !taille) { app.setState({ filErr: 'Choisissez votre taille' }); return; }
          o.ajouter(cur, taille || null);
          dansLeSac(!!app.state.filDos);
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
      railStyle: 'height:' + hRail + 'px;--fil-L:' + L + 'px',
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
