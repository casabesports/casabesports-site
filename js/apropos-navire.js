/* ================================================================
   PAGES SUR UN PLAN : « À PROPOS » (le navire) ET « CULTURE » (le théâtre à l'italienne)
   Au défilement, la vue se pose sur une pièce du navire (assets/apropos/plan-navire.jpg),
   l'entoure d'un cercle, affiche son nom et épingle la photo de l'étape sur le plan.
   Le texte vient de contenus/apropos.js ; ce fichier ne gère que le mouvement.
   Pour déplacer un point de zoom : changer x, y (en pixels de l'image 1536 × 1024) et k (le zoom),
   ici pour le navire, ou dans les attributs data-x, data-y, data-k des étapes (page Culture, index.html).
   ================================================================ */
(function () {
  var POS = {
    intro: { x: 768, y: 470, k: 1 },
    couples: { x: 1060, y: 560, k: 2.2 },
    quille: { x: 640, y: 672, k: 2.4 },
    cale: { x: 640, y: 610, k: 2.4 },
    entrepont: { x: 700, y: 545, k: 2.4 },
    pont: { x: 700, y: 485, k: 2.2 },
    voiles: { x: 870, y: 200, k: 2 },
    beaupre: { x: 190, y: 370, k: 2.3 },
    poupe: { x: 1320, y: 410, k: 2.6 },
    plan: { x: 270, y: 845, k: 2 }
  };
  var root = null, cur = -1, curKey = '', frame = 0, timer = 0;

  function mobile() { return window.innerWidth < 900; }
  function q(sel) { return root ? root.querySelector(sel) : null; }
  function steps() { return root ? Array.prototype.slice.call(root.querySelectorAll('.abn-step')) : []; }

  function jauge(list) {
    var nav = q('.abn-jauge'); if (!nav) return;
    var sig = list.map(function (s) { return s.getAttribute('data-n') || ''; }).join('|');
    if (nav.getAttribute('data-sig') === sig) return;
    nav.setAttribute('data-sig', sig); nav.removeAttribute('aria-hidden');
    nav.innerHTML = '';
    list.forEach(function (s, i) {
      var b = document.createElement('button'); b.type = 'button';
      var t = document.createElement('i'); b.appendChild(t);
      b.appendChild(document.createTextNode(s.getAttribute('data-n') || ''));
      b.addEventListener('click', function () { try { s.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { s.scrollIntoView(); } });
      nav.appendChild(b);
    });
  }

  function place(el, x, y) { if (el) { el.style.left = x + 'px'; el.style.top = y + 'px'; } }

  function camera(list, i) {
    var stage = q('.abn-stage'), cam = q('.abn-cam'), calque = q('.abn-calque'); if (!stage || !cam || !calque) return;
    var s = list[i], m = mobile(), W = stage.clientWidth, H = stage.clientHeight;
    var p = s.hasAttribute('data-x') ? { x: +s.getAttribute('data-x'), y: +s.getAttribute('data-y'), k: +s.getAttribute('data-k') || 1 } : (POS[s.getAttribute('data-pos')] || POS.intro);
    var img = s.getAttribute('data-img') || '', zoom = s.hasAttribute('data-pos') ? s.getAttribute('data-pos') !== 'intro' : p.k > 1;
    var zw = m ? W : W * 0.58, zh = m ? H * 0.5 : H;
    var fit = Math.min(zw / 1536, zh / 1024);
    var k = fit * p.k * (zoom ? 1 : (m ? 1.25 : 1.02));
    var cx = m ? (img ? W * 0.3 : W * 0.5) : (zoom ? zw * (img ? 0.3 : 0.42) : zw * 0.52);
    var cy = m ? H * (zoom ? 0.26 : 0.3) : H * (zoom ? 0.42 : 0.5);
    cam.style.transform = 'translate(' + (cx - p.x * k) + 'px,' + (cy - p.y * k) + 'px) scale(' + k + ')';
    var r = m ? 39 : 55;
    place(q('.abn-cible'), cx, cy);
    var et = q('.abn-etiq'); if (et) { et.textContent = zoom ? (s.getAttribute('data-n') || '') : ''; place(et, cx - r, cy - r - 34); }
    var ep = q('.abn-epingle'), l = q('.abn-lien');
    if (img && ep) {
      var pi = ep.querySelector('img'), pt = ep.querySelector('span');
      if (pi.getAttribute('src') !== img) pi.setAttribute('src', img);
      pi.setAttribute('alt', s.getAttribute('data-alt') || ''); pt.textContent = s.getAttribute('data-alt') || '';
      // Photo aussi grande que la place le permet (sans déborder sur le texte ni sous la jauge)
      var ex = m ? cx + r + 14 : cx + r + 34, ey = m ? cy - 70 : cy + r + 6;
      var ew = m ? Math.min(W - ex - 10, (H * 0.5 - ey - 36) / 0.75 + 14) : Math.min(zw - ex - 20, (H - ey - 96) / 0.75 + 14, 560);
      ew = Math.max(m ? 150 : 290, Math.round(ew));
      if (m && ex + ew > W - 8) ex = Math.max(8, W - 8 - ew);
      ep.style.width = ew + 'px';
      place(ep, ex, ey);
      if (l) { l.setAttribute('x1', cx + r * 0.7); l.setAttribute('y1', cy + r * 0.7 * (m ? -0.2 : 1)); l.setAttribute('x2', ex); l.setAttribute('y2', ey + (m ? 30 : 20)); }
    }
    calque.classList.toggle('on-zoom', zoom);
    calque.classList.toggle('on-photo', !!img);
  }

  function maj(force) {
    var el = document.querySelector('.abn');
    if (el !== root) { root = el; cur = -1; curKey = ''; }
    if (!root) return;
    if (!root.classList.contains('abn-js')) root.classList.add('abn-js');
    var list = steps(); if (!list.length) return;
    jauge(list);
    var vh = window.innerHeight, thr = mobile() ? 0.2 : 0.5, a = 0;
    list.forEach(function (s, i) { if (s.getBoundingClientRect().top < vh * thr) a = i; });
    list.forEach(function (s, i) { if (s.classList.contains('on') !== (i === a)) s.classList.toggle('on', i === a); });
    var btns = root.querySelectorAll('.abn-jauge button');
    Array.prototype.forEach.call(btns, function (b, i) { var v = String(i === a); if (b.getAttribute('aria-current') !== v) b.setAttribute('aria-current', v); });
    var stage = q('.abn-stage');
    var key = a + ':' + (stage ? stage.clientWidth + 'x' + stage.clientHeight : '');
    var cam = q('.abn-cam');
    if (force || key !== curKey || (cam && !cam.style.transform)) {
      var changed = a !== cur; cur = a; curKey = key;
      var calque = q('.abn-calque');
      if (changed && calque) calque.classList.remove('on-zoom', 'on-photo');
      requestAnimationFrame(function () { requestAnimationFrame(function () { if (root) camera(steps(), Math.min(cur, steps().length - 1)); }); });
    }
  }

  function tick() { if (frame) return; frame = requestAnimationFrame(function () { frame = 0; try { maj(false); } catch (e) { if (window.console) console.warn('apropos-navire', e); } }); }
  window.addEventListener('scroll', tick, { passive: true });
  window.addEventListener('resize', function () { curKey = ''; tick(); });
  window.addEventListener('hashchange', function () { setTimeout(tick, 60); });
  // La page est redessinée par l'application : on revérifie quand le contenu change
  try { new MutationObserver(function () { clearTimeout(timer); timer = setTimeout(tick, 40); }).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}
  document.addEventListener('DOMContentLoaded', tick);
  window.addEventListener('load', tick);
  tick();
})();
