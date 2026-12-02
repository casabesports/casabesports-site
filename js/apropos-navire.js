/* ================================================================
   PAGES SUR UN PLAN : « À PROPOS » (le phare) ET « CULTURE » (la gare maritime)
   Au défilement, la caméra « vole » d'un lieu à l'autre du plan (assets/apropos/plan-phare.png, détouré,
   assets/culture/plan-gare.png, en bleu nuit et ivoire BE+), puis avance dans le lieu au fil du défilement :
   zoom progressif, seuil en profondeur, regard libre, poussières, halo, faisceau du phare,
   et la photo de l'étape accrochée dans le lieu (tableau, cadre suspendu, affiche) vers laquelle on avance.
   Le texte vient de contenus/apropos.js ; ce fichier ne gère que le mouvement.
   Taille de l'image : attribut data-plan="largeurxhauteur" de l'article (.abn), 941 × 1672 pour les deux plans.
   Pour déplacer un point de zoom : changer x, y (en pixels de l'image) et k (le zoom),
   ici pour le phare, ou dans les attributs data-x, data-y, data-k des étapes (page Culture, index.html).
   ================================================================ */
(function () {
  // Le phare : à gauche la tour vue de face, à droite la coupe avec l'escalier, en bas les petits plans
  var POS = {
    intro: { x: 470, y: 836, k: 1 },
    tour: { x: 250, y: 650, k: 3 },          // la tour en granite (le manifeste)
    porte: { x: 686, y: 1010, k: 3.4 },      // les étapes du parcours montent l'escalier, niveau par niveau
    palier: { x: 690, y: 860, k: 3.4 },
    escalier: { x: 690, y: 690, k: 3.4 },
    palier2: { x: 690, y: 520, k: 3.4 },
    veille: { x: 690, y: 300, k: 3.2 },      // la chambre de veille
    lanterne: { x: 240, y: 200, k: 3.4 },    // la lanterne (le cap)
    feu: { x: 740, y: 1330, k: 2.8 },        // détail de la lanterne (la lumière)
    plans: { x: 300, y: 1390, k: 2.4 }       // élévation et coupe horizontale
  };
  var FEU = { x: 240, y: 205 };              // la lentille du phare (départ du faisceau)
  var ENTREE = 0.55;   // pièce sans photo : de combien on « entre » en la traversant (0.55 = 55 % de zoom en plus)
  var PROFOND = 2.4;   // pièce avec photo : on avance jusqu'à la photo accrochée (zoom × 2,4)
  // Décor par défaut de la photo dans la pièce (sinon attribut data-decor="tableau|epingle|affiche" sur l'étape)
  var DECORS = ['suspendue', 'tableau', 'affiche'];
  var PW = 1536, PH = 1024;                  // taille de l'image du plan (lue dans data-plan)
  var root = null, cur = -1, curKey = '', frame = 0, timer = 0;
  var cam = null, vise = null, vol = null, prog = 0, progVu = 0, boucle = 0, parts = [], dernier = 0;
  var regard = { x: 0, y: 0 }, regardVu = { x: 0, y: 0 }, inclin0 = null;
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
    if (Math.abs(prog - progVu) < 0.0015) progVu = prog;   // se pose net : la caméra s'arrête et l'image redevient parfaitement nette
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
      // posée, la caméra reste à plat (sans rotation 3D) : c'est ce qui garde le plan et la photo parfaitement nets
      rx = 0; ry = 0;
    }
    // regarder autour (souris / inclinaison du téléphone) et roulis du navire
    var rz = 0;
    if (!calme) {
      regardVu.x += (regard.x - regardVu.x) * 0.06; regardVu.y += (regard.y - regardVu.y) * 0.06;
      if (Math.abs(regard.x - regardVu.x) < 0.003 && Math.abs(regard.y - regardVu.y) < 0.003) { regardVu.x = regard.x; regardVu.y = regard.y; }
      sx -= regardVu.x * 18; sy -= regardVu.y * 12;
    }
    // le roulis (animation CSS de l'enveloppe, rotation seule) tourne autour de la pièce visée ; la caméra reste immobile une fois posée, donc nette
    var hl = q('.abn-houle');
    if (hl) { var og = Math.round(sx) + 'px ' + Math.round(sy) + 'px'; if (hl.style.transformOrigin !== og) { hl.style.transformOrigin = og; hl.style.perspectiveOrigin = og; } }
    var rot = (Math.abs(rx) > 0.05 || Math.abs(ry) > 0.05) ? ' rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg)' : '';
    var tf = 'translate(' + sx.toFixed(2) + 'px,' + sy.toFixed(2) + 'px)' + rot + ' translate(' + (-ux * k).toFixed(2) + 'px,' + (-uy * k).toFixed(2) + 'px) scale(' + k.toFixed(5) + ')';
    if (cam.style.transform !== tf) cam.style.transform = tf;
    // seuil de la pièce : une copie du plan, plus proche de la caméra, qui s'ouvre autour de la pièce et passe de part et d'autre en entrant
    var seuil = q('.abn-seuil');
    if (seuil) {
      var e2 = (!enVol && v.zoom && !calme) ? doux(borne(progVu / 0.8, 0, 1)) : -1;
      if (e2 >= 0 && e2 < 0.99) {
        var kS = k * (1 + 2.2 * e2), oX = sx - regardVu.x * 40, oY = sy - regardVu.y * 28;
        var R0 = v.img ? v.dw * 0.78 : (v.r * 1.5) / v.k;
        seuil.style.transform = 'translate(' + oX + 'px,' + oY + 'px) rotateZ(' + (rz * 0.6).toFixed(3) + 'deg) translate(' + (-ux * kS) + 'px,' + (-uy * kS) + 'px) scale(' + kS + ')';
        var mk = 'radial-gradient(circle at ' + ux + 'px ' + uy + 'px, transparent ' + R0 + 'px, #000 ' + (R0 * 1.45) + 'px)';
        seuil.style.webkitMaskImage = mk; seuil.style.maskImage = mk;
        seuil.style.opacity = (0.92 * (1 - Math.pow(e2, 2.2))).toFixed(3);
      } else if (seuil.style.opacity !== '0') seuil.style.opacity = '0';
    }
    // cadre suspendu : il se balance au bout de son cordage (au rythme du navire)
    var ray = q('.abn-rayons'); if (ray) ray.style.opacity = (!enVol && v.zoom ? 0.25 + 0.75 * borne(progVu, 0, 1) : 0.15).toFixed(2);
    var fond = q('.abn-fond');
    if (fond) { var px = (-ux * k * 0.3) + 'px ' + (-uy * k * 0.3) + 'px'; fond.style.backgroundPosition = '0 0,' + px + ',' + px + ',' + px + ',' + px; }
    var spot = q('.abn-spot'), dW = v.img ? v.dw * k : 0;
    if (v.img && !enVol) { var et = q('.abn-etiq'); if (et) place(et, sx - dW / 2, sy - dW * 0.48 - 44); }
    if (spot) {
      spot.style.setProperty('--sx', sx + 'px'); spot.style.setProperty('--sy', sy + 'px');
      spot.style.setProperty('--sr', (v.img ? dW * 0.62 : v.r * (1.6 + 1.4 * progVu)) + 'px');
      spot.style.setProperty('--so', (0.35 + 0.5 * borne(progVu, 0, 1)).toFixed(2));
    }
    // faisceau du phare : il part de la lentille, où qu'elle soit à l'écran
    var fx = q('.abn-faisceau');
    if (fx) {
      var lx = Math.round(sx + (FEU.x - ux) * k), ly = Math.round(sy + (FEU.y - uy) * k);
      if (fx.style.left !== lx + 'px') fx.style.left = lx + 'px';
      if (fx.style.top !== ly + 'px') fx.style.top = ly + 'px';
      var fs = Math.max(0.4, Math.min(k, 4)).toFixed(2);
      if (fx.style.getPropertyValue('--fk') !== fs) fx.style.setProperty('--fk', fs);
    }
    poussiere(ux * k + regardVu.x * 60, uy * k + regardVu.y * 40, k, enVol, now);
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
    if (root) root.classList.toggle('abn-pose', !!vise.img);
  }

  function camera(list, i) {
    var stage = q('.abn-stage'); cam = q('.abn-cam'); var calque = q('.abn-calque'); if (!stage || !cam || !calque) return;
    var s = list[i], m = mobile(), W = stage.clientWidth, H = stage.clientHeight;
    var p = s.hasAttribute('data-x') ? { x: +s.getAttribute('data-x'), y: +s.getAttribute('data-y'), k: +s.getAttribute('data-k') || 1 } : (POS[s.getAttribute('data-pos')] || POS.intro);
    var img = s.getAttribute('data-img') || '', zoom = s.hasAttribute('data-pos') ? s.getAttribute('data-pos') !== 'intro' : p.k > 1;
    var port = PH > PW;   // plan en hauteur (phare, gare) : il occupe plus de place sur téléphone
    var zw = m ? W : W * 0.58, zh = m ? H * (port ? 0.62 : 0.5) : H;
    var fit = Math.min(zw / PW, zh / PH);
    var k = fit * p.k * (zoom ? 1 : (m ? 1.25 : 1.02));
    var cx = m ? W * 0.5 : (zoom ? zw * (img ? 0.5 : 0.42) : zw * 0.52);
    var cy = m ? H * (zoom ? (img ? 0.235 : 0.26) : (port ? 0.32 : 0.3)) : H * (zoom ? (img ? 0.47 : 0.42) : 0.5);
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
      if (son.on) son.souffle(vol.d / 1000);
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
    if (el !== root) { if (son.on) { son.on = false; son.arreterNoeuds(); } root = el; cur = -1; curKey = ''; vise = null; vol = null; cam = null; prog = progVu = 0; }
    if (!root) return;
    if (!root.classList.contains('abn-js')) {
      root.classList.add('abn-js');
      var dim = (root.getAttribute('data-plan') || '').split('x');
      PW = +dim[0] || 1536; PH = +dim[1] || 1024;
      Array.prototype.forEach.call(root.querySelectorAll('.abn-cam, .abn-seuil'), function (c) { c.style.width = PW + 'px'; c.style.height = PH + 'px'; });
      if (root.classList.contains('abn-phare') && !root.querySelector('.abn-faisceau')) {
        var st = root.querySelector('.abn-stage'), hl = root.querySelector('.abn-houle');
        var f = document.createElement('div'); f.className = 'abn-faisceau'; f.setAttribute('aria-hidden', 'true');
        f.innerHTML = '<i></i><b></b>';
        if (st && hl) st.insertBefore(f, hl.nextSibling);
      }
    }
    bouton();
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
      if (changed && calque) { calque.classList.remove('on-zoom', 'on-photo', 'on-decor'); var sp = q('.abn-spot'); if (sp) sp.classList.remove('on'); var dcx = q('.abn-decor'); if (dcx) dcx.classList.remove('on'); root.classList.remove('abn-pose'); }
      requestAnimationFrame(function () { requestAnimationFrame(function () { if (root) camera(steps(), Math.min(cur, steps().length - 1)); }); });
    } else {
      if (calme) appliquer(performance.now());
      lancer();
    }
  }

  /* ---------- Regarder autour ---------- */
  window.addEventListener('mousemove', function (ev) {
    if (mobile()) return;
    regard.x = borne((ev.clientX / window.innerWidth - 0.5) * 2, -1, 1); regard.y = borne((ev.clientY / window.innerHeight - 0.5) * 2, -1, 1);
  }, { passive: true });
  function inclinaison(ev) {
    if (ev.gamma == null || ev.beta == null) return;
    if (!inclin0) inclin0 = { b: ev.beta, g: ev.gamma };
    regard.x = borne((ev.gamma - inclin0.g) / 20, -1, 1); regard.y = borne((ev.beta - inclin0.b) / 20, -1, 1);
  }
  function activerInclinaison() {
    try {
      if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') {
        DeviceOrientationEvent.requestPermission().then(function (r) { if (r === 'granted') window.addEventListener('deviceorientation', inclinaison); }).catch(function () {});
      } else if (window.DeviceOrientationEvent) window.addEventListener('deviceorientation', inclinaison);
    } catch (e) {}
  }
  // Android : l'inclinaison marche sans autorisation ; iPhone : elle est demandée au premier appui sur « Ambiance »
  try { if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission !== 'function') window.addEventListener('deviceorientation', inclinaison); } catch (e) {}

  /* ---------- Ambiance sonore (fabriquée dans le navigateur, aucun fichier) : la mer et le vent au phare, le hall de la gare maritime ---------- */
  var son = { on: false, ctx: null, maitre: null, bruit: null, minuteur: 0, genre: '' };
  function bruitBlanc(ctx) {
    var b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  function source(ctx) { var s = ctx.createBufferSource(); s.buffer = son.bruit; s.loop = true; return s; }
  function nappe(ctx, m, type, freq, Q, vol, vit, ampl) {
    var s = source(ctx), f = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    f.type = type; f.frequency.value = freq; f.Q.value = Q; g.gain.value = vol; lfo.frequency.value = vit; lg.gain.value = ampl;
    lfo.connect(lg); lg.connect(g.gain); s.connect(f); f.connect(g); g.connect(m); s.start(); lfo.start();
    son.noeuds.push(s, lfo);
  }
  function note(ctx, m, t, freq, duree, vol, type) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0004, t + duree);
    o.connect(g); g.connect(m); o.start(t); o.stop(t + duree + 0.05);
  }
  son.demarrer = function (genre) {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    if (!son.ctx) { son.ctx = new AC(); son.bruit = bruitBlanc(son.ctx); }
    var ctx = son.ctx; if (ctx.state === 'suspended') ctx.resume();
    son.arreterNoeuds();
    son.genre = genre;
    var m = ctx.createGain(); m.gain.value = 0; m.connect(ctx.destination); son.maitre = m; son.noeuds = [];
    m.gain.linearRampToValueAtTime(0.9, ctx.currentTime + 2);
    var gare = genre === 'gare';
    if (gare) {
      nappe(ctx, m, 'bandpass', 380, 0.7, 0.05, 0.07, 0.02);   // le murmure du hall, sous la verrière
      nappe(ctx, m, 'lowpass', 140, 0.5, 0.06, 0.05, 0.03);    // la locomotive qui gronde à quai
    } else {
      nappe(ctx, m, 'lowpass', 480, 0.4, 0.11, 0.11, 0.08);    // la mer au pied du phare
      nappe(ctx, m, 'bandpass', 900, 1.4, 0.025, 0.17, 0.02);  // le vent autour de la lanterne
    }
    // petits événements : la corne de brume au loin (phare), le carillon d'annonce ou le sifflet du train (gare)
    function evenement() {
      if (!son.on) return;
      var t = ctx.currentTime;
      if (!gare) {
        note(ctx, m, t, 98, 3.2, 0.05, 'sawtooth'); note(ctx, m, t, 196, 3.2, 0.02);
      } else if (Math.random() < 0.6) {
        note(ctx, m, t, 659.25, 1.6, 0.03); note(ctx, m, t + 0.45, 523.25, 1.6, 0.03); note(ctx, m, t + 0.9, 783.99, 2.2, 0.03);
      } else {
        var o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = 740; o2.frequency.value = 932;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.012, t + 0.1); g.gain.linearRampToValueAtTime(0.012, t + 1.1); g.gain.linearRampToValueAtTime(0, t + 1.6);
        o.connect(g); o2.connect(g); g.connect(m); o.start(t); o2.start(t); o.stop(t + 1.7); o2.stop(t + 1.7);
      }
      son.minuteur = setTimeout(evenement, (gare ? 11000 : 12000) + Math.random() * 8000);
    }
    clearTimeout(son.minuteur); son.minuteur = setTimeout(evenement, 2500);
    return true;
  };
  son.arreterNoeuds = function () {
    clearTimeout(son.minuteur);
    if (son.maitre && son.ctx) { var m = son.maitre, t = son.ctx.currentTime; m.gain.cancelScheduledValues(t); m.gain.setValueAtTime(m.gain.value, t); m.gain.linearRampToValueAtTime(0, t + 0.6); }
    var n = son.noeuds || []; son.noeuds = [];
    setTimeout(function () { n.forEach(function (x) { try { x.stop(); } catch (e) {} }); }, 700);
  };
  // souffle pendant le vol de la caméra d'une pièce à l'autre
  son.souffle = function (duree) {
    if (!son.ctx || !son.maitre) return;
    var ctx = son.ctx, t = ctx.currentTime, s = source(ctx), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(1600, t + duree * 0.5); f.frequency.exponentialRampToValueAtTime(350, t + duree);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + duree * 0.45); g.gain.linearRampToValueAtTime(0, t + duree);
    s.connect(f); f.connect(g); g.connect(son.maitre); s.start(t); s.stop(t + duree + 0.1);
  };

  function bouton() {
    var stage = q('.abn-stage'); if (!stage || stage.querySelector('.abn-son')) return;
    // la scène reste décorative pour les lecteurs d'écran, sauf le bouton et la jauge
    stage.removeAttribute('aria-hidden');
    Array.prototype.forEach.call(stage.children, function (c) { if (!c.classList.contains('abn-jauge')) c.setAttribute('aria-hidden', 'true'); });
    var b = document.createElement('button'); b.type = 'button'; b.className = 'abn-son'; b.setAttribute('aria-pressed', 'false');
    var en = (document.documentElement.lang || '').indexOf('en') === 0;
    b.innerHTML = '<i aria-hidden="true"><b></b><b></b><b></b></i><span></span>';
    b.querySelector('span').textContent = en ? 'Ambience' : 'Ambiance';
    b.setAttribute('aria-label', en ? 'Turn on the ambient sound' : 'Activer l’ambiance sonore');
    b.addEventListener('click', function () {
      activerInclinaison();
      if (!son.on) { son.on = son.demarrer(root && root.classList.contains('abn-gare') ? 'gare' : 'phare'); }
      else { son.on = false; son.arreterNoeuds(); }
      b.setAttribute('aria-pressed', String(!!son.on));
      b.setAttribute('aria-label', son.on ? (en ? 'Turn off the ambient sound' : 'Couper l’ambiance sonore') : (en ? 'Turn on the ambient sound' : 'Activer l’ambiance sonore'));
    });
    stage.appendChild(b);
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
