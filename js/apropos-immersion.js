/* ================================================================
   PAGE « À PROPOS » : PRÉSENTATION « IMMERSION BE+ »
   Chapitres plein écran (bleu nuit, or, blanc) qui avancent au défilement :
   - chaque chapitre (.abi-sc) reçoit --p, son avancée de 0 à 1 (lue par le style dans index.html) ;
   - le manifeste s'allume paragraphe par paragraphe (--q) ;
   - le parcours glisse à l'horizontale sur ordinateur (il reste vertical sur téléphone) ;
   - la raison d'être allume ses trois piliers l'un après l'autre ;
   - la conviction suit la souris ou le doigt avec un projecteur or ;
   - le rail des chapitres (à droite) montre où l'on est et permet d'y sauter.
   Le texte vient de contenus/apropos.js ; ce fichier ne gère que le mouvement.
   ================================================================ */
(function () {
  var root = null, frame = 0, timer = 0, calme = false;
  try { calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  function ordi() { return window.innerWidth >= 900; }
  function borne(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function tous(sel) { return root ? Array.prototype.slice.call(root.querySelectorAll(sel)) : []; }
  function vh() { return window.innerHeight || document.documentElement.clientHeight || 800; }

  // Hauteur du chapitre « parcours » : autant de défilement que la frise est large (ordinateur)
  function dimensionner() {
    var par = root.querySelector('.abi-par'), piste = root.querySelector('.abi-piste');
    if (!par || !piste) return;
    if (!ordi() || calme) { par.style.height = ''; piste.style.removeProperty('--tx'); return; }
    var surplus = Math.max(0, piste.scrollWidth - window.innerWidth);
    par.style.height = Math.round(surplus + vh() * 1.15) + 'px';
    par.setAttribute('data-surplus', String(surplus));
  }

  function avancee(sc) {
    var r = sc.getBoundingClientRect(), course = r.height - vh();
    if (course <= 0) return borne((vh() - r.top) / (vh() + r.height));
    return borne(-r.top / course);
  }

  function maj() {
    if (!root || !root.isConnected) return;
    var h = vh();
    tous('.abi-sc').forEach(function (sc) {
      var p = calme ? 1 : avancee(sc);
      sc.style.setProperty('--p', p.toFixed(4));
      var sorte = sc.getAttribute('data-scene');
      if (sorte === 'manifeste') {
        var ps = sc.querySelectorAll('.abi-lecture'), n = ps.length || 1;
        // un peu d'avance au début et de marge à la fin pour lire tranquillement
        var t = borne((p - 0.04) / 0.82) * n;
        for (var i = 0; i < ps.length; i++) ps[i].style.setProperty('--q', borne(t - i).toFixed(4));
      } else if (sorte === 'parcours' && ordi() && !calme) {
        var surplus = Number(sc.getAttribute('data-surplus') || 0), piste = sc.querySelector('.abi-piste');
        // chaque étape marque un temps d'arrêt plein écran avant de glisser vers la suivante
        var nb = sc.querySelectorAll('.abi-et').length, pos = p;
        if (nb > 1) { var u = p * (nb - 1), f = Math.min(nb - 2, Math.floor(u)), fr = borne((u - f - 0.3) / 0.4); pos = (f + fr * fr * (3 - 2 * fr)) / (nb - 1); }
        if (piste) piste.style.setProperty('--tx', (-surplus * pos).toFixed(1) + 'px');
        var ims = sc.querySelectorAll('.abi-et-img img');
        for (var j = 0; j < ims.length; j++) {
          var b = ims[j].parentNode.getBoundingClientRect();
          var d = (b.left + b.width / 2 - window.innerWidth / 2) / window.innerWidth;
          ims[j].style.setProperty('--ix', (d * -40).toFixed(1) + 'px');
        }
      } else if (sorte === 'raison') {
        var pil = sc.querySelectorAll('.abi-pil'), k = Math.min(pil.length - 1, Math.floor(p * pil.length * 0.999));
        for (var m = 0; m < pil.length; m++) pil[m].classList.toggle('is-on', calme || m <= k);
      } else if (sorte === 'conviction' && !sc._souris) {
        sc.style.setProperty('--mx', (30 + p * 40).toFixed(1) + '%');
        sc.style.setProperty('--my', '45%');
      }
    });
    // rail : chapitre au milieu de l'écran
    var rail = root.querySelector('.abi-rail'), r0 = root.getBoundingClientRect();
    if (rail) {
      rail.classList.toggle('is-on', r0.top < h * 0.4 && r0.bottom > h * 0.6);
      var liens = rail.querySelectorAll('a'), actif = null;
      for (var a = 0; a < liens.length; a++) {
        var c = document.getElementById(liens[a].getAttribute('data-cible'));
        if (c) { var rc = c.getBoundingClientRect(); if (rc.top <= h * 0.5) actif = liens[a]; }
      }
      for (var z = 0; z < liens.length; z++) {
        if (liens[z] === actif) liens[z].setAttribute('aria-current', 'true'); else liens[z].removeAttribute('aria-current');
      }
    }
  }

  function tick() { if (frame) return; frame = requestAnimationFrame(function () { frame = 0; try { maj(); } catch (e) { if (window.console) console.warn('apropos-immersion', e); } }); }

  function vers(id) {
    var el = document.getElementById(id); if (!el) return;
    var y = el.getBoundingClientRect().top + window.pageYOffset;
    try { window.scrollTo({ top: y, behavior: calme ? 'auto' : 'smooth' }); } catch (e) { window.scrollTo(0, y); }
  }

  function brancher() {
    var r = document.querySelector('.abi');
    if (r === root) { if (root) dimensionner(); tick(); return; }
    root = r;
    if (!root) return;
    dimensionner();
    if (!root._abi) {
      root._abi = true;
      root.addEventListener('click', function (e) {
        var a = e.target.closest ? e.target.closest('.abi-rail a, .abi-defiler') : null;
        if (!a) return;
        e.preventDefault();
        vers(a.getAttribute('data-cible') || a.getAttribute('data-vers'));
      });
      var con = root.querySelector('.abi-con');
      if (con) {
        var suivre = function (x, y) {
          var b = con.getBoundingClientRect();
          con._souris = true;
          // fond fixe sur ordinateur : coordonnées de l'écran ; sur téléphone : celles du bloc
          var bx = ordi() ? x / window.innerWidth : (x - b.left) / b.width, by = ordi() ? y / vh() : (y - b.top) / b.height;
          con.style.setProperty('--mx', (bx * 100).toFixed(1) + '%');
          con.style.setProperty('--my', (by * 100).toFixed(1) + '%');
        };
        con.addEventListener('pointermove', function (e) { suivre(e.clientX, e.clientY); });
        con.addEventListener('pointerleave', function () { con._souris = false; tick(); });
      }
      var imgs = root.querySelectorAll('img');
      for (var i = 0; i < imgs.length; i++) imgs[i].addEventListener('load', function () { dimensionner(); tick(); });
    }
    tick();
  }

  window.addEventListener('scroll', tick, { passive: true });
  window.addEventListener('resize', function () { if (root) { dimensionner(); tick(); } });
  try {
    new MutationObserver(function () { clearTimeout(timer); timer = setTimeout(brancher, 40); })
      .observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) {}
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', brancher); else brancher();
})();
