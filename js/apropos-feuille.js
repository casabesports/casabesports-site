/* ================================================================
   PAGE « À PROPOS » : PRÉSENTATION « LA FEUILLE DE MATCH »
   - les cases, les lignes de la composition et le parcours apparaissent au fil de la lecture (.is-vu) ;
   - les observations de l'arbitre s'écrivent à la main, le paraphe de Casa Besports se trace, le tampon BE+ tombe ;
   - trois copies comme une vraie feuille carbone (Original, Copie club, Copie joueur) ;
   - le visiteur signe la feuille avec le doigt ou la souris (rien n'est envoyé ni enregistré).
   Le texte vient de contenus/apropos-feuille.js ; ce fichier ne gère que le mouvement.
   ================================================================ */
(function () {
  var root = null, frame = 0, timer = 0, calme = false;
  try { calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  function vh() { return window.innerHeight || document.documentElement.clientHeight || 800; }
  function tous(sel) { return root ? Array.prototype.slice.call(root.querySelectorAll(sel)) : []; }

  function maj() {
    if (!root || !root.isConnected) return;
    var h = vh();
    tous('.abf-case, .abf-ligne, .abf-parcours li, .abf-main, .abf-casa, .abf-tampon').forEach(function (el, i) {
      if (el.classList.contains('is-vu')) return;
      if (calme || el.getBoundingClientRect().top < h * 0.88) {
        // petit décalage entre voisins pour un effet « on remplit la feuille »
        var d = el.classList.contains('abf-case') ? (Array.prototype.indexOf.call(el.parentNode.children, el) * 120) : 0;
        if (el.classList.contains('abf-main')) d = Array.prototype.indexOf.call(el.parentNode.children, el) * 700;
        setTimeout(function () { el.classList.add('is-vu'); }, calme ? 0 : d);
      }
    });
  }
  function tick() { if (frame) return; frame = requestAnimationFrame(function () { frame = 0; try { maj(); } catch (e) { if (window.console) console.warn('apropos-feuille', e); } }); }

  function signature(boite) {
    var toile = boite.querySelector('.abf-toile'), eff = boite.querySelector('.abf-effacer');
    if (!toile || toile._pret) return; toile._pret = true;
    var ctx = toile.getContext('2d'), trace = false, px = 0, py = 0;
    function taille() {
      var r = toile.getBoundingClientRect(), k = window.devicePixelRatio || 1;
      if (!r.width) return;
      toile.width = Math.round(r.width * k); toile.height = Math.round(r.height * k);
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      boite.classList.remove('a-signe');
    }
    function pos(e) { var r = toile.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    toile.addEventListener('pointerdown', function (e) {
      trace = true; var p = pos(e); px = p[0]; py = p[1];
      try { toile.setPointerCapture(e.pointerId); } catch (x) {}
      boite.classList.add('a-signe'); e.preventDefault();
    });
    toile.addEventListener('pointermove', function (e) {
      if (!trace) return; var p = pos(e), dx = p[0] - px, dy = p[1] - py, v = Math.sqrt(dx * dx + dy * dy);
      ctx.strokeStyle = getComputedStyle(root).getPropertyValue('--abf-stylo') || '#1d3b8c';
      ctx.lineWidth = Math.max(1.4, 3.2 - v * 0.06); // plus fin quand la main va vite, comme un stylo
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(p[0], p[1]); ctx.stroke(); px = p[0]; py = p[1];
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { toile.addEventListener(n, function () { trace = false; }); });
    if (eff) eff.addEventListener('click', function () { ctx.clearRect(0, 0, toile.width, toile.height); boite.classList.remove('a-signe'); });
    taille();
    window.addEventListener('resize', function () { if (!boite.classList.contains('a-signe')) taille(); });
  }

  function brancher() {
    var r = document.querySelector('.abf');
    if (r === root) { tick(); return; }
    root = r; if (!root) return;
    setTimeout(function () { if (root) root.classList.add('is-pret'); }, calme ? 0 : 150);
    tous('.abf-copies button').forEach(function (b) {
      b.addEventListener('click', function () {
        root.setAttribute('data-copie', b.getAttribute('data-copie'));
        tous('.abf-copies button').forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
      });
    });
    var boite = root.querySelector('.abf-vous'); if (boite) signature(boite);
    tick();
  }

  window.addEventListener('scroll', tick, { passive: true });
  window.addEventListener('resize', tick);
  try {
    new MutationObserver(function () { clearTimeout(timer); timer = setTimeout(brancher, 40); })
      .observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) {}
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', brancher); else brancher();
})();
