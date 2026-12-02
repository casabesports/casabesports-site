/* ================================================================
   PAGES SUR UN PLAN : « À PROPOS » (le navire) ET « CULTURE » (le théâtre à l'italienne)
   Au défilement, la caméra « vole » d'une pièce à l'autre du plan (assets/apropos/plan-navire.png,
   assets/culture/plan-theatre.png, images détourées), puis avance dans la pièce au fil du défilement :
   zoom progressif, perspective qui se redresse, poussières en profondeur, halo autour de la pièce,
   et la photo de l'étape accrochée dans la pièce (tableau, photo épinglée, affiche) vers laquelle on avance.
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
  var ENTREE = 0.55;   // pièce sans photo : de combien on « entre » en la traversant (0.55 = 55 % de zoom en plus)
  var PROFOND = 2.4;   // pièce avec photo : on avance jusqu'à la photo accrochée (zoom × 2,4)
  // Décor par défaut de la photo dans la pièce (sinon attribut data-decor="tableau|epingle|affiche" sur l'étape)
  var DECORS = ['epingle', 'tableau', 'affiche'];
  var root = null, cur = -1, curKey = '', frame = 0, timer = 0;
  var cam = null, vise = null, vol = null, prog = 0, progVu = 0, boucle = 0, parts = [], dernier = 0;
  var calme = false;
  try { calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  function mobile() { return window.innerWidth < 900; }
  function q(sel) { return root ? root.querySelector(sel) : null; }
  function steps() { return root ? Array.prototype.slice.call(root.querySelectorAll('.abn-step')) : []; }
  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }
  function doux(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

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

  /* ---------- Vol de la caméra : trajectoire « zoom arrière puis plongée » (van Wijk) ---------- */
  function trajet(a, b) {
    // a, b : { x, y, w } (w = largeur visible en pixels de l'image)
    var rho = 1.414, r2 = rho * rho, r4 = r2 * r2;
    var dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy, d1 = Math.sqrt(d2);
    if (d2 < 1e-6) {
      var S0 = Math.log(b.w / a.w) / rho;
      return { S: Math.abs(S0), f: function (t) { return { x: a.x + t * dx, y: a.y + t * dy, w: a.w * Math.exp(rho * t * S0) }; } };
    }
    var b0 = (b.w * b.w - a.w * a.w + r4 * d2) / (2 * a.w * r2 * d1), b1 = (b.w * b.w - a.w * a.w - r4 * d2) / (2 * b.w * r2 * d1);
    var r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0), r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1), S = (r1 - r0) / rho;
    function ch(x) { return ((x = Math.exp(x)) + 1 / x) / 2; }
    function sh(x) { return ((x = Math.exp(x)) - 1 / x) / 2; }
    function th(x) { return ((x = Math.exp(2 * x)) - 1) / (x + 1); }
    return { S: S, f: function (t) {
      var s = t * S, c0 = ch(r0), u = a.w / (r2 * d1) * (c0 * th(rho * s + r0) - sh(r0));
      return { x: a.x + u * dx, y: a.y + u * dy, w: a.w * c0 / ch(rho * s + r0) };
    } };
  }

  function entree(v, pr) {
    var e = doux(borne(pr / 0.7, 0, 1));
    if (v.img) return 1 + (PROFOND - 1) * e;
    return v.zoom ? 1 + ENTREE * doux(borne(pr, 0, 1)) : 1 + 0.08 * pr;
  }

  function appliquer(now) {
    if (!cam || !vise) return;
    var W = vise.W, v = vise, sx, sy, ux, uy, k, rx, ry, enVol = false;
    progVu += (prog - progVu) * (calme ? 1 : 0.12);
    if (vol && !calme) {
      var t = borne((now - vol.t0) / vol.d, 0, 1), e = doux(t), pt = vol.tr.f(e);
      ux = pt.x; uy = pt.y; k = W / pt.w;
      sx = vol.a.cx + (v.cx - vol.a.cx) * e; sy = vol.a.cy + (v.cy - vol.a.cy) * e;
      var bosse = Math.sin(Math.PI * t);
      ry = vol.sensX * 9 * bosse; rx = -vol.sensY * 7 * bosse + 4 * (1 - bosse) * (1 - e);
      enVol = t < 1;
      if (!enVol) { vol = null; arrivee(); }
    }
    if (!enVol) {
      var ent = entree(v, progVu);
      ux = v.x; uy = v.y; k = v.k * ent; sx = v.cx; sy = v.cy;
      // en entrant, la perspective se redresse : légère plongée au début, face à la pièce à la fin
      var redresse = 1 - borne(progVu * 1.4, 0, 1);
      rx = calme ? 0 : 6 * redresse; ry = calme ? 0 : (v.cx < W / 2 ? -5 : 5) * redresse;
    }
    cam.style.transform = 'translate(' + sx + 'px,' + sy + 'px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) translate(' + (-ux * k) + 'px,' + (-uy * k) + 'px) scale(' + k + ')';
    var stage = q('.abn-stage');
    if (stage) stage.style.perspectiveOrigin = sx + 'px ' + sy + 'px';
    var fond = q('.abn-fond');
    if (fond) { var px = (-ux * k * 0.3) + 'px ' + (-uy * k * 0.3) + 'px'; fond.style.backgroundPosition = '0 0,' + px + ',' + px + ',' + px + ',' + px; }
    var spot = q('.abn-spot'), dW = v.img ? v.dw * k : 0;
    if (v.img && !enVol) { var et = q('.abn-etiq'); if (et) place(et, sx - dW / 2, sy - dW * 0.48 - 44); }
    if (spot) {
      spot.style.setProperty('--sx', sx + 'px'); spot.style.setProperty('--sy', sy + 'px');
      spot.style.setProperty('--sr', (v.img ? dW * 0.62 : v.r * (1.6 + 1.4 * progVu)) + 'px');
      spot.style.setProperty('--so', (0.35 + 0.5 * borne(progVu, 0, 1)).toFixed(2));
    }
    poussiere(ux * k, uy * k, k, enVol, now);
  }

  /* ---------- Poussières en profondeur (parallaxe : plus elles sont proches, plus elles bougent) ---------- */
  function poussiere(camX, camY, k, enVol, now) {
    var cv = q('.abn-poussiere'); if (!cv || calme) return;
    var w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (!w || !h) return;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    var n = mobile() ? 28 : 54;
    if (parts.length !== n) { parts = []; for (var i = 0; i < n; i++) parts.push({ x: Math.random(), y: Math.random(), z: 0.25 + Math.random() * 0.95, o: Math.random() * 6.28, or: Math.random() < 0.18 }); }
    var c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
    var tt = now / 1000;
    for (var j = 0; j < parts.length; j++) {
      var p = parts[j], f = p.z * p.z * 1.6;
      var X = ((p.x * w - camX * f * 0.5 + Math.sin(tt * 0.3 + p.o) * 12) % w + w) % w;
      var Y = ((p.y * h - camY * f * 0.5 + tt * 6 * p.z) % h + h) % h;
      var R = (0.6 + p.z * 1.8) * Math.min(1.8, 0.8 + k * 0.25);
      var a = 0.12 + p.z * 0.35;
      c.fillStyle = p.or ? 'rgba(242,179,61,' + a + ')' : 'rgba(220,235,255,' + a + ')';
      c.beginPath(); c.arc(X, Y, R, 0, 6.283); c.fill();
      if (enVol && p.z > 0.7) { // traînées pendant le vol : impression de vitesse
        c.strokeStyle = 'rgba(220,235,255,' + (a * 0.6) + ')'; c.lineWidth = R * 0.8;
        c.beginPath(); c.moveTo(X, Y); c.lineTo(X + (X - w / 2) * 0.08, Y + (Y - h / 2) * 0.08); c.stroke();
      }
    }
  }

  function visible() {
    if (!root) return false;
    var r = root.getBoundingClientRect();
    return r.bottom > 0 && r.top < window.innerHeight && !document.hidden;
  }

  function anime(now) {
    boucle = 0;
    try { appliquer(now); } catch (e) { if (window.console) console.warn('apropos-navire', e); }
    if (visible() && !calme) boucle = requestAnimationFrame(anime);
  }
  function lancer() { if (!boucle) boucle = requestAnimationFrame(anime); }

  function arrivee() {
    var calque = q('.abn-calque'); if (!calque || !vise) return;
    calque.classList.toggle('on-zoom', vise.zoom);
    calque.classList.toggle('on-photo', false);
    calque.classList.toggle('on-decor', !!vise.img);
    var spot = q('.abn-spot'); if (spot) spot.classList.toggle('on', vise.zoom);
    var dc = q('.abn-decor'); if (dc) dc.classList.toggle('on', !!vise.img);
  }

  function camera(list, i) {
    var stage = q('.abn-stage'); cam = q('.abn-cam'); var calque = q('.abn-calque'); if (!stage || !cam || !calque) return;
    var s = list[i], m = mobile(), W = stage.clientWidth, H = stage.clientHeight;
    var p = s.hasAttribute('data-x') ? { x: +s.getAttribute('data-x'), y: +s.getAttribute('data-y'), k: +s.getAttribute('data-k') || 1 } : (POS[s.getAttribute('data-pos')] || POS.intro);
    var img = s.getAttribute('data-img') || '', zoom = s.hasAttribute('data-pos') ? s.getAttribute('data-pos') !== 'intro' : p.k > 1;
    var zw = m ? W : W * 0.58, zh = m ? H * 0.5 : H;
    var fit = Math.min(zw / 1536, zh / 1024);
    var k = fit * p.k * (zoom ? 1 : (m ? 1.25 : 1.02));
    var cx = m ? W * 0.5 : (zoom ? zw * (img ? 0.5 : 0.42) : zw * 0.52);
    var cy = m ? H * (zoom ? (img ? 0.235 : 0.26) : 0.3) : H * (zoom ? (img ? 0.47 : 0.42) : 0.5);
    var r = m ? 39 : 55;
    // taille de la photo accrochée : à l'arrivée elle est petite dans la pièce, au fond de la pièce elle occupe la scène
    var SW = m ? Math.min(W * 0.7, H * 0.3 / 0.95) : Math.min(zw * 0.66, H * 0.72 / 0.95, 640);
    var dw = img ? SW / (k * PROFOND) : 0;
    var nv = { x: p.x, y: p.y, k: k, cx: cx, cy: cy, W: W, H: H, zoom: zoom, img: img, r: r, dw: dw };
    // départ du vol : la vue actuelle (ou la vue d'ensemble au premier affichage)
    if (vise && !calme && (vise.x !== nv.x || vise.y !== nv.y || Math.abs(vise.k - nv.k) > 1e-6)) {
      var kA = vise.k * entree(vise, progVu);
      var a = { x: vise.x, y: vise.y, w: W / kA }, b = { x: nv.x, y: nv.y, w: W / nv.k };
      var tr = trajet(a, b);
      vol = { t0: performance.now(), d: borne(Math.abs(tr.S) * 650, 900, 1900), tr: tr, a: { cx: vise.cx, cy: vise.cy }, sensX: borne((b.x - a.x) / 600, -1, 1), sensY: borne((b.y - a.y) / 400, -1, 1) };
      progVu = 0;
    }
    vise = nv;
    place(q('.abn-cible'), cx, cy);
    var et = q('.abn-etiq'); if (et) { et.textContent = zoom ? (s.getAttribute('data-n') || '') : ''; place(et, cx - r, cy - r - 34); }
    var dc = q('.abn-decor');
    if (img && dc) {
      var di = dc.querySelector('img'), dt = dc.querySelector('figcaption');
      if (di.getAttribute('src') !== img) di.setAttribute('src', img);
      di.setAttribute('alt', s.getAttribute('data-alt') || ''); dt.textContent = s.getAttribute('data-alt') || '';
      var genre = s.getAttribute('data-decor') || DECORS[i % DECORS.length];
      dc.className = 'abn-decor d-' + genre;
      dc.style.left = p.x + 'px'; dc.style.top = p.y + 'px';
      dc.style.width = dw.toFixed(2) + 'px'; dc.style.fontSize = (dw / 32).toFixed(3) + 'px';
    }
    if (!vol) arrivee();
    if (calme) appliquer(performance.now());
    lancer();
  }

  function maj(force) {
    var el = document.querySelector('.abn');
    if (el !== root) { root = el; cur = -1; curKey = ''; vise = null; vol = null; cam = null; prog = progVu = 0; }
    if (!root) return;
    if (!root.classList.contains('abn-js')) root.classList.add('abn-js');
    var list = steps(); if (!list.length) return;
    jauge(list);
    var vh = window.innerHeight, thr = mobile() ? 0.2 : 0.5, a = 0;
    list.forEach(function (s, i) { if (s.getBoundingClientRect().top < vh * thr) a = i; });
    list.forEach(function (s, i) { if (s.classList.contains('on') !== (i === a)) s.classList.toggle('on', i === a); });
    // avancée dans la pièce : 0 quand l'étape arrive, 1 quand on la quitte
    var rc = list[a].getBoundingClientRect();
    prog = borne((vh * thr - rc.top) / Math.max(rc.height * 0.85, 1), 0, 1);
    var btns = root.querySelectorAll('.abn-jauge button');
    Array.prototype.forEach.call(btns, function (b, i) { var v = String(i === a); if (b.getAttribute('aria-current') !== v) b.setAttribute('aria-current', v); });
    var stage = q('.abn-stage');
    var key = a + ':' + (stage ? stage.clientWidth + 'x' + stage.clientHeight : '');
    var camEl = q('.abn-cam');
    if (force || key !== curKey || (camEl && !camEl.style.transform)) {
      var changed = a !== cur; cur = a; curKey = key;
      var calque = q('.abn-calque');
      if (changed && calque) { calque.classList.remove('on-zoom', 'on-photo', 'on-decor'); var sp = q('.abn-spot'); if (sp) sp.classList.remove('on'); var dcx = q('.abn-decor'); if (dcx) dcx.classList.remove('on'); }
      requestAnimationFrame(function () { requestAnimationFrame(function () { if (root) camera(steps(), Math.min(cur, steps().length - 1)); }); });
    } else {
      if (calme) appliquer(performance.now());
      lancer();
    }
  }

  function tick() { if (frame) return; frame = requestAnimationFrame(function () { frame = 0; try { maj(false); } catch (e) { if (window.console) console.warn('apropos-navire', e); } }); }
  window.addEventListener('scroll', tick, { passive: true });
  window.addEventListener('resize', function () { curKey = ''; vol = null; tick(); });
  window.addEventListener('hashchange', function () { setTimeout(tick, 60); });
  document.addEventListener('visibilitychange', tick);
  // La page est redessinée par l'application : on revérifie quand le contenu change
  try { new MutationObserver(function () { clearTimeout(timer); timer = setTimeout(tick, 40); }).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}
  document.addEventListener('DOMContentLoaded', tick);
  window.addEventListener('load', tick);
  tick();
})();
