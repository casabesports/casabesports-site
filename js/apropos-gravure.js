/* ================================================================
   PAGE « À PROPOS » : PRÉSENTATION « LA CHRONIQUE » (autour de la gravure de la cité face à la mer)
   - ouverture : la gravure s'approche du port au défilement (--p) ; une loupe la grossit sous la souris (ordinateur) ;
   - les blocs apparaissent en douceur (.is-vu) ; chaque planche passe de la gravure sépia à la couleur (--d) ;
   - le rempart se dore au fil de la lecture (--r) ; les trois tours se lèvent l'une après l'autre ;
   - la conviction : la gravure de nuit, éclairée par une lanterne qui suit la souris ou le doigt.
   Le texte vient de contenus/apropos.js, l'image de contenus/visites.js ; ce fichier ne gère que le mouvement.
   ================================================================ */
(function () {
  var root = null, frame = 0, timer = 0, calme = false;
  try { calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  function ordi() { return window.innerWidth >= 900; }
  function borne(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function vh() { return window.innerHeight || document.documentElement.clientHeight || 800; }
  function tous(sel) { return root ? Array.prototype.slice.call(root.querySelectorAll(sel)) : []; }

  function maj() {
    if (!root || !root.isConnected) return;
    var h = vh();
    // Ouverture : avancée dans la section épinglée
    var ouv = root.querySelector('.abg-ouv');
    if (ouv) {
      var r = ouv.getBoundingClientRect(), course = r.height - h;
      ouv.style.setProperty('--p', (calme || !ordi() || course <= 0) ? '0' : borne(-r.top / course).toFixed(4));
    }
    // Apparitions
    tous('.abg-apparait, .abg-pl, .abg-tr').forEach(function (el) {
      if (calme || el.getBoundingClientRect().top < h * 0.86) el.classList.add('is-vu');
    });
    // Planches : la couleur revient quand la photo approche du milieu de l'écran
    tous('.abg-pl').forEach(function (pl) {
      var b = pl.getBoundingClientRect(), mil = b.top + b.height / 2;
      var d = calme ? 1 : borne(1 - (mil - h * 0.45) / (h * 0.45));
      pl.style.setProperty('--d', d.toFixed(3));
    });
    // Rempart doré jusqu'au milieu de l'écran
    var rem = root.querySelector('.abg-rempart');
    if (rem) {
      var rb = rem.getBoundingClientRect();
      rem.style.setProperty('--r', borne((h * 0.5 - rb.top) / (rb.height || 1)).toFixed(4));
    }
  }
  function tick() { if (frame) return; frame = requestAnimationFrame(function () { frame = 0; try { maj(); } catch (e) { if (window.console) console.warn('apropos-gravure', e); } }); }

  function vers(id) {
    var el = document.getElementById(id); if (!el) return;
    var y = el.getBoundingClientRect().top + window.pageYOffset - 70;
    try { window.scrollTo({ top: y, behavior: calme ? 'auto' : 'smooth' }); } catch (e) { window.scrollTo(0, y); }
  }

  function loupe() {
    var cadre = root.querySelector('.abg-gravure .abg-cadre'), lp = root.querySelector('.abg-loupe'), img = cadre && cadre.querySelector('img');
    if (!cadre || !lp || !img) return;
    var G = 2.4, R = 95;
    lp.style.backgroundImage = 'url("' + img.currentSrc + '")';
    function bouge(e) {
      if (!ordi() || e.pointerType === 'touch') return;
      var b = cadre.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
      // l'image est agrandie par le zoom de défilement : on lit sa vraie position à l'écran
      var ib = img.getBoundingClientRect(), ix = e.clientX - ib.left, iy = e.clientY - ib.top;
      lp.style.backgroundImage = 'url("' + (img.currentSrc || img.src) + '")';
      lp.style.backgroundSize = (ib.width * G) + 'px ' + (ib.height * G) + 'px';
      lp.style.backgroundPosition = (R - ix * G) + 'px ' + (R - iy * G) + 'px';
      lp.style.transform = 'translate(' + (x - R) + 'px,' + (y - R) + 'px)';
      lp.classList.add('is-on');
    }
    cadre.addEventListener('pointermove', bouge);
    cadre.addEventListener('pointerenter', bouge);
    cadre.addEventListener('pointerleave', function () { lp.classList.remove('is-on'); });
  }

  function lanterne() {
    var con = root.querySelector('.abg-con'), nuit = con && con.querySelector('.abg-nuit');
    if (!con || !nuit) return;
    var t0 = 0, souris = false;
    function pose(x, y) {
      var b = nuit.getBoundingClientRect();
      nuit.style.setProperty('--mx', ((x - b.left) / b.width * 100).toFixed(1) + '%');
      nuit.style.setProperty('--my', ((y - b.top) / b.height * 100).toFixed(1) + '%');
    }
    con.addEventListener('pointermove', function (e) { souris = true; pose(e.clientX, e.clientY); });
    con.addEventListener('pointerdown', function (e) { souris = true; pose(e.clientX, e.clientY); });
    con.addEventListener('pointerleave', function () { souris = false; });
    // sans souris : la lanterne balaie doucement le port, comme une ronde de nuit
    if (calme) return;
    (function ronde(t) {
      if (!root || !root.isConnected) return;
      if (!souris) {
        var a = (t || 0) / 4200;
        nuit.style.setProperty('--mx', (55 + Math.sin(a) * 25).toFixed(1) + '%');
        nuit.style.setProperty('--my', (58 + Math.sin(a * 1.7) * 10).toFixed(1) + '%');
      }
      requestAnimationFrame(ronde);
    })(t0);
  }

  function brancher() {
    var r = document.querySelector('.abg');
    if (r === root) { tick(); return; }
    root = r;
    if (!root) return;
    if (!root._abg) {
      root._abg = true;
      root.classList.add('abg-js');
      root.addEventListener('click', function (e) {
        var a = e.target.closest ? e.target.closest('.abg-defiler') : null;
        if (!a) return;
        e.preventDefault(); vers(a.getAttribute('data-vers'));
      });
      loupe(); lanterne();
    }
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
