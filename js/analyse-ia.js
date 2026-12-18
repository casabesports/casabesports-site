/* Casa Besports · Analyse vidéo Pro · IA sur l'appareil et BE+ Player Tracker (étape 2 du plan du 2026-12-17).
   Tout est calculé DANS LE NAVIGATEUR : la vidéo n'est envoyée nulle part, aucun service payant.
   Modèles (Google MediaPipe, licence Apache 2.0, hébergés sur le site dans js/vendor/mediapipe-0.10.21/) :
     - efficientdet_lite2.tflite (ordinateur, plus précis) / efficientdet_lite0.tflite (téléphone, plus rapide) : personnes et ballon
     - pose_landmarker_lite.task : posture d'un joueur (33 points du corps)
   Ce que fait ce module :
     1. « Analyser ce passage » : détecte joueurs et ballon image par image (5 à 10 images/s) sur un passage de 3 min maximum.
     2. Suivi multi-joueurs (association image à image par recouvrement + couleur du maillot), identifiant persistant.
     3. Équipes séparées par la couleur des maillots (regroupement en 3 groupes : 2 équipes + autres).
     4. Calibration du terrain en touchant 4 coins d'un rectangle connu → positions en mètres (homographie).
     5. BE+ Player Tracker : on touche un joueur, il est suivi (reprise après une disparition courte), avec cercle lumineux,
        traceur, trajectoire, nom flottant, projecteur, caméra virtuelle, comparaison de 2 joueurs, correction manuelle.
     6. Mesures ESTIMÉES (seulement si le terrain est calibré et la caméra fixe) : distance, vitesses, sprints, heatmap.
     7. Posture sur l'image affichée (angles), sans aucun diagnostic médical.
   Règle : aucune donnée inventée. Ce qui n'est pas mesurable est affiché « indisponible », ce qui est estimé est écrit « estimé ».
   Utilisé par js/analyse-video.js : window.CasaIA.create(ctx). */
(function () {
  'use strict';
  var BASE = '/js/vendor/mediapipe-0.10.21/';
  var NOSIMD = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm/';
  var IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var PHONE = IOS || /Android|Mobi/i.test(navigator.userAgent);
  var GOLD = '#f2b33d', CYAN = '#5fd4ff', RED = '#e8505b', GREEN = '#4fbf86';
  var PCOLS = [GOLD, CYAN, '#c98bff', '#4fbf86'];
  var MAXPASS = 180; // secondes analysables d'un coup

  // ---------- Chargement des modèles (une seule fois) ----------
  var mpP = null, detP = {}, poseP = null;
  function dynImport(u) { return (new Function('u', 'return import(u)'))(u); }
  function vision() {
    if (mpP) return mpP;
    mpP = dynImport(BASE + 'vision_bundle.mjs').then(function (m) {
      return m.FilesetResolver.isSimdSupported().then(function (simd) {
        return { m: m, files: simd ? { wasmLoaderPath: BASE + 'vision_wasm_internal.js', wasmBinaryPath: BASE + 'vision_wasm_internal.wasm' }
          : { wasmLoaderPath: NOSIMD + 'vision_wasm_nosimd_internal.js', wasmBinaryPath: NOSIMD + 'vision_wasm_nosimd_internal.wasm' } };
      });
    });
    mpP.catch(function () { mpP = null; });
    return mpP;
  }
  function withDelegate(fn) { var first = IOS ? 'CPU' : 'GPU'; return fn(first).catch(function () { return fn('CPU'); }); }
  function detector(model) {
    if (detP[model]) return detP[model];
    detP[model] = vision().then(function (V) {
      return withDelegate(function (dg) {
        return V.m.ObjectDetector.createFromOptions(V.files, { baseOptions: { modelAssetPath: BASE + 'efficientdet_' + model + '.tflite', delegate: dg },
          runningMode: 'IMAGE', scoreThreshold: 0.25, maxResults: 60, categoryAllowlist: ['person', 'sports ball'] });
      });
    });
    detP[model].catch(function () { detP[model] = null; });
    return detP[model];
  }
  function poser() {
    if (poseP) return poseP;
    poseP = vision().then(function (V) {
      return withDelegate(function (dg) {
        return V.m.PoseLandmarker.createFromOptions(V.files, { baseOptions: { modelAssetPath: BASE + 'pose_landmarker_lite.task', delegate: dg }, runningMode: 'IMAGE', numPoses: 1 });
      });
    });
    poseP.catch(function () { poseP = null; });
    return poseP;
  }

  // ---------- Petits outils ----------
  function el(tag, attrs, html) { var e = document.createElement(tag); if (attrs) for (var k in attrs) { if (k === 'style') e.style.cssText = attrs[k]; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]); else e.setAttribute(k, attrs[k]); } if (html != null) e.innerHTML = html; return e; }
  function btn(label, fn, primary, title) { var b = el('button', { type: 'button', class: 'av-btn' + (primary ? ' av-primary' : ''), onclick: fn }, label); if (title) b.title = title; return b; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmt(t) { t = Math.max(0, Math.floor(t || 0)); var m = Math.floor(t / 60), s = t % 60; return m + ':' + (s < 10 ? '0' : '') + s; }
  function nf(v, d) { return v == null || !isFinite(v) ? '—' : v.toFixed(d == null ? 1 : d).replace('.', ','); }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function hex(c) { return '#' + c.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  function cdist(a, b) { var dr = a[0] - b[0], dg = a[1] - b[1], db = a[2] - b[2]; return Math.sqrt(2 * dr * dr + 4 * dg * dg + 3 * db * db) / 3; }
  function iou(a, b) {
    var x1 = Math.max(a.x, b.x), y1 = Math.max(a.y, b.y), x2 = Math.min(a.x + a.w, b.x + b.w), y2 = Math.min(a.y + a.h, b.y + b.h);
    var i = Math.max(0, x2 - x1) * Math.max(0, y2 - y1); return i / (a.w * a.h + b.w * b.h - i || 1);
  }
  function waitSeek(v, t) {
    return new Promise(function (ok, ko) {
      var done = false, to = setTimeout(function () { if (!done) { done = true; ok(); } }, 4000);
      v.addEventListener('seeked', function f() { v.removeEventListener('seeked', f); if (!done) { done = true; clearTimeout(to); ok(); } });
      try { v.currentTime = t; } catch (e) { clearTimeout(to); ko(e); }
    });
  }

  // ---------- Homographie (4 points image → 4 points terrain, en mètres) ----------
  function solve(A, b) {
    var n = b.length, M = A.map(function (r, i) { return r.concat([b[i]]); });
    for (var c = 0; c < n; c++) {
      var p = c; for (var r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      if (Math.abs(M[p][c]) < 1e-12) return null;
      var tmp = M[c]; M[c] = M[p]; M[p] = tmp;
      for (r = 0; r < n; r++) if (r !== c) { var f = M[r][c] / M[c][c]; for (var k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
    }
    return M.map(function (r, i) { return r[n] / r[i]; });
  }
  function homography(src, dst) {
    var A = [], b = [];
    for (var i = 0; i < 4; i++) {
      var x = src[i][0], y = src[i][1], u = dst[i][0], v = dst[i][1];
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
      A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
    }
    var h = solve(A, b); return h ? h.concat([1]) : null;
  }
  function applyH(H, x, y) { var w = H[6] * x + H[7] * y + H[8]; if (Math.abs(w) < 1e-9) return null; return [(H[0] * x + H[1] * y + H[2]) / w, (H[3] * x + H[4] * y + H[5]) / w]; }
  function invH(H) {
    var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7], i = H[8];
    var A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C; if (Math.abs(det) < 1e-12) return null;
    return [A / det, -(b * i - c * h) / det, (b * f - c * e) / det, B / det, (a * i - c * g) / det, -(a * f - c * d) / det, C / det, -(a * h - b * g) / det, (a * e - b * d) / det];
  }

  /* Rectangles connus par discipline : [nom, x0, y0, largeur, hauteur] en mètres dans le repère du terrain (0,0 = coin haut gauche).
     On touche leurs 4 coins sur la vidéo, dans l'ordre : haut-gauche, haut-droite, bas-droite, bas-gauche (tels qu'on les voit). */
  var RECTS = {
    football: [['Surface de réparation de gauche (16,5 × 40,3 m)', 0, 13.84, 16.5, 40.32], ['Surface de réparation de droite', 88.5, 13.84, 16.5, 40.32], ['Moitié de terrain gauche (52,5 × 68 m)', 0, 0, 52.5, 68], ['Moitié de terrain droite', 52.5, 0, 52.5, 68], ['Terrain entier (105 × 68 m)', 0, 0, 105, 68]],
    basket: [['Raquette de gauche (5,8 × 4,9 m)', 0, 5.05, 5.8, 4.9], ['Raquette de droite', 22.2, 5.05, 5.8, 4.9], ['Demi-terrain gauche (14 × 15 m)', 0, 0, 14, 15], ['Demi-terrain droit', 14, 0, 14, 15], ['Terrain entier (28 × 15 m)', 0, 0, 28, 15]],
    hand: [['Moitié de terrain gauche (20 × 20 m)', 0, 0, 20, 20], ['Moitié de terrain droite', 20, 0, 20, 20], ['Terrain entier (40 × 20 m)', 0, 0, 40, 20]],
    rugby: [['Entre la ligne d’en-but et les 22 m de gauche', 10, 0, 22, 70], ['Moitié de terrain gauche', 10, 0, 50, 70], ['Terrain entier (100 × 70 m, hors en-buts)', 10, 0, 100, 70]],
    volley: [['Demi-terrain gauche (9 × 9 m)', 0, 0, 9, 9], ['Terrain entier (18 × 9 m)', 0, 0, 18, 9]],
    _: [['Terrain entier', 0, 0, 1, 1]]
  };
  // Seuils de vitesse (km/h) : « haute intensité » et « sprint », adaptés à la discipline (repères usuels, ajustables plus tard)
  var SEUILS = { football: [19.8, 25.2], rugby: [18, 24], hand: [18, 24], basket: [14.4, 18], volley: [12, 16], _: [18, 24] };

  /* ---------- Suivi multi-joueurs (en ligne, image par image) ----------
     Association gloutonne : recouvrement (IoU) avec la boîte prédite, sinon proximité des centres et couleur proche.
     Un suivi s'arrête après 1,5 s sans détection. */
  function Tracker() { this.tracks = []; this.next = 1; }
  Tracker.prototype.step = function (t, dets) {
    var live = this.tracks.filter(function (k) { return t - k.last.t <= 1.5 && !k.closed; });
    var pairs = [];
    live.forEach(function (k) {
      var L = k.last, P = k.pts.length > 1 ? k.pts[k.pts.length - 2] : null, dt = t - L.t, vx = 0, vy = 0;
      if (P && L.t - P.t > 0) { vx = (L.x - P.x) / (L.t - P.t); vy = (L.y - P.y) / (L.t - P.t); }
      var pred = { x: L.x + vx * dt, y: L.y + vy * dt, w: L.w, h: L.h };
      dets.forEach(function (d, j) {
        if (d.c !== 0) return;
        var o = iou(pred, d), cx = Math.abs((pred.x + pred.w / 2) - (d.x + d.w / 2)), cy = Math.abs((pred.y + pred.h / 2) - (d.y + d.h / 2));
        var near = Math.hypot(cx, cy) / Math.max(0.02, L.h), col = cdist(k.col, d.col) / 255;
        if (o < 0.12 && near > 0.9 + dt * 1.2) return;
        if (col > 0.42) return;
        pairs.push({ k: k, j: j, s: o * 2 - near * 0.4 - col - dt * 0.2 });
      });
    });
    pairs.sort(function (a, b) { return b.s - a.s; });
    var usedK = {}, usedJ = {}, self = this;
    pairs.forEach(function (p) { if (usedK[p.k.id] || usedJ[p.j]) return; usedK[p.k.id] = usedJ[p.j] = 1; self.push(p.k, t, dets[p.j]); });
    dets.forEach(function (d, j) { if (d.c !== 0 || usedJ[j]) return; var k = { id: self.next++, pts: [], col: d.col.slice(), n: 0 }; self.tracks.push(k); self.push(k, t, d); });
    this.tracks.forEach(function (k) { if (!k.closed && t - k.last.t > 1.5) k.closed = true; });
  };
  Tracker.prototype.push = function (k, t, d) {
    var p = { t: t, x: d.x, y: d.y, w: d.w, h: d.h, s: d.s };
    k.pts.push(p); k.last = p; k.n++;
    var a = Math.min(0.2, 1 / k.n); k.col = k.col.map(function (v, i) { return v * (1 - a) + d.col[i] * a; });
    k.sc = (k.sc || 0) + d.s;
  };

  // regroupement des couleurs de maillot : 2 équipes + « autres » (arbitres, gardiens, public)
  function kmeans(items, K) {
    if (items.length < K) return null;
    var cs = [items[0].col.slice()];
    while (cs.length < K) { var best = null, bd = -1; items.forEach(function (it) { var d = Math.min.apply(null, cs.map(function (c) { return cdist(c, it.col); })); if (d * it.w > bd) { bd = d * it.w; best = it; } }); cs.push(best.col.slice()); }
    var asg = [];
    for (var it = 0; it < 25; it++) {
      asg = items.map(function (x) { var bi = 0, bv = Infinity; cs.forEach(function (c, i) { var d = cdist(c, x.col); if (d < bv) { bv = d; bi = i; } }); return bi; });
      cs = cs.map(function (c, i) { var s = [0, 0, 0], w = 0; items.forEach(function (x, j) { if (asg[j] === i) { s[0] += x.col[0] * x.w; s[1] += x.col[1] * x.w; s[2] += x.col[2] * x.w; w += x.w; } }); return w ? s.map(function (v) { return v / w; }) : c; });
    }
    return { cs: cs, asg: asg };
  }

  // ---------- Une instance par vidéo ouverte ----------
  function create(ctx) {
    var DD = function () { return ctx.disc(); };
    var st = { frames: [], range: null, model: PHONE ? 'lite0' : 'lite2', fps: PHONE ? 5 : 8, busy: false, stop: false, prog: 0, err: '',
      tracks: [], teams: null, swap: false, players: [], sel: 0, pick: false, calib: null, cpts: null, crect: 0, poses: [],
      opt: { ids: true, anneau: true, trace: true, nom: true, projo: false, camera: false, balle: true, grille: false, masque: false } };
    var host = null;

    // ----- données sauvegardées (format compact) -----
    function dump() {
      return { v: 1, range: st.range, model: st.model, fps: st.fps, swap: st.swap, opt: st.opt, calib: st.calib, poses: st.poses.slice(-20),
        players: st.players.map(function (p) { return { nom: p.nom, num: p.num, chain: p.chain, cuts: p.cuts, auto: p.auto }; }),
        frames: st.frames.map(function (f) { return [r3(f.t), f.d.map(function (d) { return [d.c, r3(d.x), r3(d.y), r3(d.w), r3(d.h), Math.round(d.s * 100), Math.round(d.col[0]), Math.round(d.col[1]), Math.round(d.col[2])]; })]; }) };
    }
    function restore(o) {
      if (!o || !o.frames) return;
      st.range = o.range; st.model = o.model || st.model; st.fps = o.fps || st.fps; st.swap = !!o.swap; st.calib = o.calib || null; st.poses = o.poses || [];
      if (o.opt) for (var k in o.opt) st.opt[k] = o.opt[k];
      st.frames = o.frames.map(function (f) { return { t: f[0], d: f[1].map(function (d) { return { c: d[0], x: d[1], y: d[2], w: d[3], h: d[4], s: d[5] / 100, col: [d[6], d[7], d[8]] }; }) }; });
      retrack();
      st.players = (o.players || []).map(function (p, i) { return { nom: p.nom || '', num: p.num || '', chain: p.chain || [], cuts: p.cuts || [], auto: p.auto || [], color: PCOLS[i % PCOLS.length] }; });
      st.players.forEach(function (p) { p.chain = p.chain.filter(function (id) { return trackById(id); }); });
    }
    function persist() { if (ctx.persist) ctx.persist(dump()); }

    function retrack() {
      var T = new Tracker(); st.frames.forEach(function (f) { T.step(f.t, f.d); });
      st.tracks = T.tracks.filter(function (k) { return k.pts.length >= 3; });
      st.byId = {}; st.tracks.forEach(function (k) { st.byId[k.id] = k; });
      teams();
    }
    function trackById(id) { return st.byId && st.byId[id]; }
    function teams() {
      var items = st.tracks.filter(function (k) { return k.pts.length >= 6; }).map(function (k) { return { k: k, col: k.col, w: k.pts.length }; });
      var km = kmeans(items, 3);
      st.teams = null; st.tracks.forEach(function (k) { k.team = null; k.tconf = 0; });
      if (!km) return;
      var size = km.cs.map(function (c, i) { var s = 0; items.forEach(function (x, j) { if (km.asg[j] === i) s += x.w; }); return s; });
      var order = [0, 1, 2].sort(function (a, b) { return size[b] - size[a]; });
      st.teams = { cols: order.map(function (i) { return km.cs[i]; }), size: order.map(function (i) { return size[i]; }) };
      st.tracks.forEach(function (k) {
        var ds = st.teams.cols.map(function (c) { return cdist(c, k.col); }), bi = ds.indexOf(Math.min.apply(null, ds));
        var sorted = ds.slice().sort(function (a, b) { return a - b; });
        k.team = bi; k.tconf = Math.max(0, Math.min(1, 1 - sorted[0] / (sorted[1] || 1)));
      });
    }
    function teamName(i) { if (i == null) return 'Équipe ?'; if (i === 2) return 'Autres (arbitres, gardiens…)'; var a = st.swap ? 1 - i : i; return a === 0 ? 'Nous' : 'Adversaire'; }
    function teamSide(i) { if (i == null || i === 2) return ''; var a = st.swap ? 1 - i : i; return a === 0 ? 'nous' : 'adv'; }
    function teamCol(i) { return st.teams && i != null ? hex(st.teams.cols[i]) : '#9aa6b4'; }

    // position interpolée d'un suivi au temps t (null si hors de sa période ou trou > 0,6 s)
    function at(k, t) {
      var P = k.pts; if (!P.length || t < P[0].t - 0.06 || t > P[P.length - 1].t + 0.06) return null;
      var lo = 0, hi = P.length - 1; while (hi - lo > 1) { var m = (lo + hi) >> 1; if (P[m].t <= t) lo = m; else hi = m; }
      var a = P[lo], b = P[hi]; if (t <= a.t || a === b) return a; if (t >= b.t) return b; if (b.t - a.t > 0.6) return null;
      var f = (t - a.t) / (b.t - a.t); return { t: t, x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, w: a.w + (b.w - a.w) * f, h: a.h + (b.h - a.h) * f, s: Math.min(a.s, b.s) };
    }
    // segments d'un joueur : pour chaque suivi de sa chaîne, la partie retenue (coupures manuelles comprises)
    function segs(p) {
      return p.chain.map(function (id) { var k = trackById(id); if (!k) return null; var c = (p.cuts || []).filter(function (x) { return x.id === id; })[0]; return { k: k, a: c && c.a != null ? c.a : k.pts[0].t, b: c && c.b != null ? c.b : k.pts[k.pts.length - 1].t }; }).filter(Boolean).sort(function (x, y) { return x.a - y.a; });
    }
    function playerAt(p, t) { var s = segs(p); for (var i = 0; i < s.length; i++) if (t >= s[i].a - 0.06 && t <= s[i].b + 0.06) { var q = at(s[i].k, t); if (q) return { q: q, k: s[i].k, auto: (p.auto || []).indexOf(s[i].k.id) >= 0 }; } return null; }
    function playerPts(p) { var o = []; segs(p).forEach(function (s) { s.k.pts.forEach(function (q) { if (q.t >= s.a - 0.01 && q.t <= s.b + 0.01) o.push(q); }); }); return o; }

    // Reprise automatique après une disparition : on cherche un suivi qui commence peu après, au bon endroit, de la même couleur
    function autoLink(p) {
      p.auto = p.auto || [];
      for (var guard = 0; guard < 30; guard++) {
        var s = segs(p); if (!s.length) return; var last = s[s.length - 1], L = at(last.k, last.b) || last.k.last, best = null, bs = Infinity;
        st.tracks.forEach(function (k) {
          if (p.chain.indexOf(k.id) >= 0 || used(k.id, p)) return;
          var t0 = k.pts[0].t, dt = t0 - last.b; if (dt <= 0 || dt > 3) return;
          var f = k.pts[0], dist = Math.hypot((f.x + f.w / 2) - (L.x + L.w / 2), (f.y + f.h) - (L.y + L.h)) / Math.max(0.02, L.h);
          var col = cdist(k.col, last.k.col) / 255; if (dist > 1.5 + dt * 2 || col > 0.3) return;
          var sc = dist + col * 3 + dt * 0.5; if (sc < bs) { bs = sc; best = k; }
        });
        if (!best) return;
        p.chain.push(best.id); p.auto.push(best.id);
      }
    }
    function used(id, except) { return st.players.some(function (q) { return q !== except && q.chain.indexOf(id) >= 0; }); }

    // ----- Analyse d'un passage -----
    var hv = null, oc = null;
    function hidden() {
      if (hv && hv.src === ctx.url()) return hv;
      if (hv) hv.remove();
      hv = el('video', { muted: '', playsinline: '', 'webkit-playsinline': '', preload: 'auto', 'aria-hidden': 'true', style: 'position:fixed;left:-2px;top:-2px;width:2px;height:2px;opacity:0;pointer-events:none' });
      hv.muted = true; hv.src = ctx.url(); document.body.appendChild(hv); return hv;
    }
    function sample(c, x, y, w, h, W, H) {
      // couleur du maillot : milieu du torse (30 % à 55 % de la hauteur), pixels trop sombres/clairs écartés
      var x0 = Math.round((x + w * 0.3) * W), y0 = Math.round((y + h * 0.22) * H), ww = Math.max(1, Math.round(w * 0.4 * W)), hh = Math.max(1, Math.round(h * 0.3 * H));
      try {
        var px = c.getImageData(x0, y0, ww, hh).data, s = [0, 0, 0], n = 0;
        for (var i = 0; i < px.length; i += 4) { var r = px[i], g = px[i + 1], b = px[i + 2], g2 = g > r + 18 && g > b + 18; if (g2) continue; s[0] += r; s[1] += g; s[2] += b; n++; }
        if (!n) for (i = 0; i < px.length; i += 4) { s[0] += px[i]; s[1] += px[i + 1]; s[2] += px[i + 2]; n++; }
        return n ? [s[0] / n, s[1] / n, s[2] / n] : [128, 128, 128];
      } catch (e) { return [128, 128, 128]; }
    }
    function analyse(from, to) {
      if (st.busy) return;
      var lim = ctx.limit(), d = ctx.duration();
      to = Math.min(to, d || to, lim); from = Math.max(0, Math.min(from, to - 1));
      if (to - from < 1) { ctx.toast('Passage trop court'); return; }
      st.busy = true; st.stop = false; st.err = ''; st.prog = 0; st.frames = []; st.tracks = []; st.byId = {}; st.players = []; st.range = [from, to]; st.poses = [];
      render(); ctx.redraw();
      var v = hidden(), T = new Tracker(), step = 1 / st.fps, t = from, t0 = Date.now();
      detector(st.model).then(function (det) {
        oc = oc || document.createElement('canvas');
        function frame() {
          if (st.stop || t > to + 1e-6) return fin();
          return waitSeek(v, t).then(function () {
            var vw = v.videoWidth || 1280, vh = v.videoHeight || 720, sc = Math.min(1, 960 / vw);
            oc.width = Math.round(vw * sc); oc.height = Math.round(vh * sc);
            var c = oc.getContext('2d', { willReadFrequently: true }); c.drawImage(v, 0, 0, oc.width, oc.height);
            var res = det.detect(oc), W = oc.width, H = oc.height, out = [];
            (res.detections || []).forEach(function (dd) {
              var cat = dd.categories && dd.categories[0]; if (!cat) return; var bb = dd.boundingBox;
              var o = { c: cat.categoryName === 'sports ball' ? 1 : 0, x: bb.originX / W, y: bb.originY / H, w: bb.width / W, h: bb.height / H, s: cat.score };
              if (o.c === 0 && (o.h < 0.02 || o.h > 0.9)) return;
              if (o.c === 0 && o.y + o.h > 0.97 && o.h > 0.35) return; // spectateur ou tête au premier plan (coupé par le bas de l'image) : ce n'est pas un joueur
              o.col = o.c === 0 ? sample(c, o.x, o.y, o.w, o.h, W, H) : [255, 255, 255];
              out.push(o);
            });
            var f = { t: t, d: out }; st.frames.push(f); T.step(t, out);
            st.prog = (t - from) / (to - from); st.eta = st.prog > 0.03 ? (Date.now() - t0) / st.prog * (1 - st.prog) / 1000 : null;
            st.tracks = T.tracks; st.byId = {}; T.tracks.forEach(function (k) { st.byId[k.id] = k; });
            if (st.frames.length % 3 === 0) { progress(); ctx.redraw(); }
            t += step; return frame();
          });
        }
        function fin() {
          st.busy = false; retrack(); persist(); render(); ctx.redraw(); ctx.changed();
          ctx.toast(st.stop ? 'Analyse arrêtée : résultats partiels gardés' : 'Passage analysé : touchez un joueur pour le suivre');
        }
        return frame();
      }).catch(function (e) { st.busy = false; st.range = null; st.frames = []; st.err = 'L’IA n’a pas pu démarrer sur cet appareil (' + esc(e && e.message || e) + '). Essayez sur un ordinateur récent avec Chrome, Edge ou Safari à jour.'; render(); });
    }

    // ----- Sélection d'un joueur (clic sur la vidéo) -----
    function nearest(x, y, t) {
      var best = null, bd = Infinity;
      st.tracks.forEach(function (k) { var q = at(k, t); if (!q) return; var inside = x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h; var d = Math.hypot(x - (q.x + q.w / 2), y - (q.y + q.h / 2)) - (inside ? 1 : 0); if (d < bd) { bd = d; best = k; } });
      return bd < 0.08 || bd < 0 ? best : null;
    }
    function click(x, y) {
      if (st.cpts) { st.cpts.push([x, y]); if (st.cpts.length === 4) finishCalib(); else ctx.toast('Coin ' + (st.cpts.length + 1) + ' / 4'); ctx.redraw(); render(); return true; }
      if (!st.pick) return false;
      var t = ctx.time(), k = nearest(x, y, t);
      if (!st.range || t < st.range[0] - 0.2 || t > st.range[1] + 0.2) { ctx.toast('Ce moment n’est pas analysé : placez la vidéo entre ' + fmt(st.range ? st.range[0] : 0) + ' et ' + fmt(st.range ? st.range[1] : 0)); return true; }
      if (!k) { ctx.toast('Aucun joueur ici : touchez un joueur encadré'); return true; }
      var mode = st.pick; st.pick = false;
      if (mode === 'nouveau') {
        if (st.players.length >= 4) st.players.shift();
        var p = { nom: '', num: '', chain: [k.id], cuts: [], auto: [], color: PCOLS[st.players.length % PCOLS.length] };
        st.players.forEach(function (q) { q.chain = q.chain.filter(function (id) { return id !== k.id; }); });
        st.players.push(p); st.sel = st.players.length - 1;
        // on remonte aussi le temps : suivis précédents qui se raccordent (même logique, à rebours)
        backLink(p); autoLink(p);
        ctx.toast('Joueur suivi · identifiant BE+ ' + (st.sel + 1));
      } else if (mode === 'cestlui') {
        var P0 = st.players[st.sel]; if (!P0) return true;
        // on retire les morceaux de sa chaîne qui chevauchent le nouveau suivi, puis on l'ajoute
        var a = k.pts[0].t, b = k.pts[k.pts.length - 1].t;
        P0.chain = P0.chain.filter(function (id) { var s = segs({ chain: [id], cuts: P0.cuts })[0]; return !s || s.b < a || s.a > b; });
        st.players.forEach(function (q) { if (q !== P0) q.chain = q.chain.filter(function (id) { return id !== k.id; }); });
        P0.chain.push(k.id); P0.auto = (P0.auto || []).filter(function (id) { return id !== k.id; });
        autoLink(P0); ctx.toast('Correction enregistrée');
      }
      persist(); render(); ctx.redraw(); ctx.changed(); return true;
    }
    function backLink(p) {
      for (var guard = 0; guard < 30; guard++) {
        var s = segs(p); if (!s.length) return; var first = s[0], F = first.k.pts[0], best = null, bs = Infinity;
        st.tracks.forEach(function (k) {
          if (p.chain.indexOf(k.id) >= 0 || used(k.id, p)) return;
          var L = k.pts[k.pts.length - 1], dt = first.a - L.t; if (dt <= 0 || dt > 3) return;
          var dist = Math.hypot((F.x + F.w / 2) - (L.x + L.w / 2), (F.y + F.h) - (L.y + L.h)) / Math.max(0.02, F.h), col = cdist(k.col, first.k.col) / 255;
          if (dist > 1.5 + dt * 2 || col > 0.3) return; var sc = dist + col * 3 + dt * 0.5; if (sc < bs) { bs = sc; best = k; }
        });
        if (!best) return; p.chain.unshift(best.id); p.auto.push(best.id);
      }
    }
    // « Ce n'est pas lui à partir d'ici » : on coupe la chaîne au moment affiché
    function cutHere() {
      var p = st.players[st.sel]; if (!p) return; var t = ctx.time(), keep = [];
      segs(p).forEach(function (s) {
        if (s.b < t) keep.push(s.k.id);
        else if (s.a < t) { keep.push(s.k.id); p.cuts = (p.cuts || []).filter(function (c) { return c.id !== s.k.id; }); p.cuts.push({ id: s.k.id, a: s.a, b: t - 0.01 }); }
      });
      p.chain = keep; persist(); render(); ctx.redraw(); ctx.changed(); ctx.toast('Suivi arrêté à ' + fmt(t) + ' : touchez « C’est lui » sur le bon joueur si besoin');
    }

    // ----- Calibration -----
    function rects() { return RECTS[ctx.sportKey()] || null; }
    function showVideo() { try { ctx.video().parentNode.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {} }
    function startCalib(i) { st.crect = i; st.cpts = []; st.opt.grille = true; ctx.pause(); showVideo(); ctx.toast('Touchez le coin HAUT-GAUCHE du rectangle'); render(); ctx.redraw(); }
    function finishCalib() {
      var R = rects()[st.crect], dst = [[R[1], R[2]], [R[1] + R[3], R[2]], [R[1] + R[3], R[2] + R[4]], [R[1], R[2] + R[4]]];
      var H = homography(st.cpts, dst);
      st.cpts = null;
      if (!H || !invH(H)) { ctx.toast('Calibration impossible : recommencez en touchant 4 coins bien distincts'); return; }
      st.calib = { H: H, rect: st.crect, nom: R[0], t: ctx.time() };
      persist(); ctx.changed(); ctx.toast('Terrain calibré : vérifiez que les lignes tombent sur le vrai terrain');
    }
    function toField(q) { if (!st.calib || !q) return null; return applyH(st.calib.H, q.x + q.w / 2, q.y + q.h); }

    // ----- Mesures estimées d'un joueur -----
    function mesures(p, upto) {
      var D = DD(), L = D.len, Wd = D.wid, out = { cov: 0, n: 0, dist: null, vmoy: null, vmax: null, hi: null, sprints: [], pos: [], incertain: 0, raison: '' };
      if (!st.range) return out;
      var pts = playerPts(p).filter(function (q) { return upto == null || q.t <= upto; });
      var span = Math.max(0.1, (upto == null ? st.range[1] : Math.min(upto, st.range[1])) - st.range[0]);
      out.n = pts.length; out.cov = Math.min(1, pts.length / st.fps / span);
      if (!st.calib) { out.raison = 'terrain non calibré'; return out; }
      var raw = pts.map(function (q) { var f = toField(q); return f ? { t: q.t, x: f[0], y: f[1] } : null; }).filter(function (f) { return f && f.x > -6 && f.x < L + 6 && f.y > -6 && f.y < Wd + 6; });
      if (raw.length < 4 || raw.length < pts.length * 0.5) { out.raison = pts.length < 4 ? 'pas assez de positions' : 'positions hors du terrain calibré, recalibrez'; return out; }
      // lissage sur 1 s (moyenne glissante centrée, sans franchir les trous)
      var sm = raw.map(function (a, i) { var sx = 0, sy = 0, n = 0; for (var j = i; j >= 0 && a.t - raw[j].t <= 0.5; j--) { sx += raw[j].x; sy += raw[j].y; n++; } for (j = i + 1; j < raw.length && raw[j].t - a.t <= 0.5; j++) { sx += raw[j].x; sy += raw[j].y; n++; } return { t: a.t, x: sx / n, y: sy / n }; });
      out.pos = sm;
      var dist = 0, dt = 0, vmax = 0, hi = 0, S = SEUILS[ctx.sportKey()] || SEUILS._, run = null;
      for (var i = 1; i < sm.length; i++) {
        var a = sm[i - 1], b = sm[i], g = b.t - a.t; if (g <= 0 || g > 0.6) { run = null; continue; }
        var d = Math.hypot(b.x - a.x, b.y - a.y), v = d / g * 3.6;
        if (v > 40) { out.incertain++; run = null; continue; } // saut impossible : erreur de suivi, écarté
        dist += d; dt += g;
        if (v >= S[0]) hi += d;
        if (v >= S[1]) { if (!run) { run = { a: a.t, b: b.t, v: v }; out.sprints.push(run); } else { run.b = b.t; run.v = Math.max(run.v, v); } } else run = null;
      }
      // vitesse max : sur des fenêtres d'1 s (moins sensible aux à-coups)
      for (i = 0; i < sm.length; i++) { for (var j = i + 1; j < sm.length && sm[j].t - sm[i].t <= 1.05; j++) {} j--; if (j > i && sm[j].t - sm[i].t >= 0.8) { var dd = 0, ok = true; for (var k = i + 1; k <= j; k++) { var gg = sm[k].t - sm[k - 1].t; if (gg > 0.6) { ok = false; break; } dd += Math.hypot(sm[k].x - sm[k - 1].x, sm[k].y - sm[k - 1].y); } if (ok) { var vv = dd / (sm[j].t - sm[i].t) * 3.6; if (vv <= 40 && vv > vmax) vmax = vv; } } }
      out.sprints = out.sprints.filter(function (r) { return r.b - r.a >= 0.9; });
      out.dist = dist; out.vmoy = dt ? dist / dt * 3.6 : null; out.vmax = vmax || null; out.hi = hi; out.temps = dt;
      return out;
    }
    function heatSvg(p) {
      var m = mesures(p); if (!m.pos.length) return null;
      var D = DD(), svg = window.CasaAnalyse.terrain(ctx.sportKey(), [], { arrow: false, label: 'Heatmap estimée' }), c = Math.max(1, D.len / 26), cols = Math.ceil(D.len / c), rows = Math.ceil(D.wid / c), g = [], mx = 0;
      m.pos.forEach(function (q) { var i = Math.floor(q.x / c), j = Math.floor(q.y / c); if (i < 0 || j < 0 || i >= cols || j >= rows) return; var k = j * cols + i; g[k] = (g[k] || 0) + 1; if (g[k] > mx) mx = g[k]; });
      var s = '';
      g.forEach(function (v, k) { if (!v) return; var a = v / mx, i = k % cols, j = Math.floor(k / cols); var col = a > 0.66 ? RED : a > 0.33 ? '#f28c4e' : GOLD; s += '<rect x="' + (i * c).toFixed(2) + '" y="' + (j * c).toFixed(2) + '" width="' + c.toFixed(2) + '" height="' + c.toFixed(2) + '" fill="' + col + '" opacity="' + (0.25 + a * 0.6).toFixed(2) + '"/>'; });
      var tr = 'M' + m.pos.map(function (q) { return q.x.toFixed(2) + ' ' + q.y.toFixed(2); }).join('L');
      var gEl = document.createElementNS('http://www.w3.org/2000/svg', 'g'); gEl.innerHTML = s + '<path d="' + tr + '" fill="none" stroke="#fff" stroke-width="' + (D.len / 300).toFixed(2) + '" opacity=".55"/>';
      svg.appendChild(gEl); return svg;
    }

    // ----- Posture (image affichée) -----
    function posture() {
      var p = st.players[st.sel], v = ctx.video(), t = ctx.time(), hit = p && playerAt(p, t);
      if (!hit) { ctx.toast('Le joueur suivi n’est pas visible à cet instant'); return; }
      ctx.pause(); ctx.toast('Analyse de la posture…');
      poser().then(function (pl) {
        // cadre carré autour du joueur (le modèle attend une personne centrée avec un peu de contexte), agrandi à 384 px
        var q = hit.q, vw = v.videoWidth, vh = v.videoHeight, side = q.h * vh * 1.5, cx = (q.x + q.w / 2) * vw, cy = (q.y + q.h / 2) * vh;
        var x0 = Math.max(0, (cx - side / 2) / vw), y0 = Math.max(0, (cy - side / 2) / vh), x1 = Math.min(1, (cx + side / 2) / vw), y1 = Math.min(1, (cy + side / 2) / vh);
        var cw = (x1 - x0) * vw, ch = (y1 - y0) * vh, sc = Math.max(1, 384 / Math.max(cw, ch)), c = document.createElement('canvas');
        c.width = Math.round(cw * sc); c.height = Math.round(ch * sc); c.getContext('2d').drawImage(v, x0 * vw, y0 * vh, cw, ch, 0, 0, c.width, c.height);
        var res = pl.detect(c), L = res.landmarks && res.landmarks[0];
        if (!L) { ctx.toast(q.h * vh < 120 ? 'Posture indisponible : joueur trop petit à l’image (filmez plus près)' : 'Posture indisponible : corps pas assez visible'); return; }
        var pts = L.map(function (a) { return [x0 + a.x * (x1 - x0), y0 + a.y * (y1 - y0), a.visibility == null ? 1 : a.visibility]; });
        st.poses = st.poses.filter(function (o) { return Math.abs(o.t - t) > 0.05; }); st.poses.push({ t: t, pts: pts.map(function (a) { return [r3(a[0]), r3(a[1]), Math.round(a[2] * 100) / 100]; }) });
        persist(); render(); ctx.redraw();
      }).catch(function () { ctx.toast('La posture n’a pas pu être calculée sur cet appareil'); });
    }
    function angle(P, a, b, c) {
      var A = P[a], B = P[b], C = P[c]; if (!A || !B || !C || Math.min(A[2], B[2], C[2]) < 0.5) return null;
      var v = ctx.video(), r = (v.videoWidth || 16) / (v.videoHeight || 9);
      var u = [(A[0] - B[0]) * r, A[1] - B[1]], w = [(C[0] - B[0]) * r, C[1] - B[1]];
      var cos = (u[0] * w[0] + u[1] * w[1]) / (Math.hypot(u[0], u[1]) * Math.hypot(w[0], w[1]) || 1); return Math.acos(Math.max(-1, Math.min(1, cos))) * 180 / Math.PI;
    }
    var BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32]];

    // ----- Dessin sur la vidéo -----
    function draw(g, W, H, t) {
      var lw = Math.max(2, W / 400);
      if (st.cpts || (st.opt.grille && st.calib)) drawGrid(g, W, H, lw);
      if (!st.range || t < st.range[0] - 0.2 || t > st.range[1] + 0.2 || !st.tracks.length) return;
      var mine = {}; st.players.forEach(function (p, i) { var h = playerAt(p, t); if (h) mine[h.k.id] = { p: p, i: i, q: h.q, auto: h.auto }; });
      var anyMine = Object.keys(mine).length;
      if (st.opt.projo && anyMine) {
        g.save(); g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.rect(0, 0, W, H);
        Object.keys(mine).forEach(function (id) { var q = mine[id].q; g.ellipse((q.x + q.w / 2) * W, (q.y + q.h / 2) * H, q.w * W * 1.4, q.h * H * 0.75, 0, 0, Math.PI * 2); });
        g.fill('evenodd'); g.restore();
      }
      var showIds = st.opt.ids || !!st.pick;
      if (showIds || st.opt.masque) st.tracks.forEach(function (k) {
        if (mine[k.id] && st.pick !== 'nouveau') return; var q = at(k, t); if (!q) return;
        var x = q.x * W, y = q.y * H, w = q.w * W, h = q.h * H;
        if (st.opt.masque && anyMine && !st.pick) { g.save(); g.fillStyle = 'rgba(11,29,43,.82)'; g.fillRect(x - 2, y - 2, w + 4, h + 4); g.restore(); return; }
        if (!showIds) return;
        if (st.pick) { g.save(); g.fillStyle = 'rgba(242,179,61,.16)'; g.fillRect(x, y, w, h); g.strokeStyle = '#f2b33d'; g.lineWidth = lw * 1.4; g.strokeRect(x, y, w, h); g.restore(); return; }
        var c = teamCol(k.team); g.save(); g.strokeStyle = c; g.lineWidth = lw * 1.2; g.globalAlpha = 0.95;
        var L = Math.min(w, h) * 0.28; [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]].forEach(function (o) { g.beginPath(); g.moveTo(o[0], o[1] + L * o[3]); g.lineTo(o[0], o[1]); g.lineTo(o[0] + L * o[2], o[1]); g.stroke(); });
        g.fillStyle = c; g.font = '700 ' + Math.max(10, W / 95) + 'px "League Spartan",sans-serif'; g.fillText('#' + k.id, x, y - lw); g.restore();
      });
      if (st.opt.balle) st.frames.length && (function () {
        var f = frameAt(t); if (!f) return; f.d.forEach(function (d) { if (d.c !== 1) return; var cx = (d.x + d.w / 2) * W, cy = (d.y + d.h / 2) * H, r = Math.max(d.w * W, d.h * H) * 0.8 + lw * 2; g.save(); g.strokeStyle = '#fff'; g.lineWidth = lw; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke(); g.fillStyle = '#fff'; g.font = '700 ' + Math.max(10, W / 100) + 'px "League Spartan",sans-serif'; g.fillText('Ballon ' + Math.round(d.s * 100) + ' %', cx + r + 3, cy); g.restore(); });
      })();
      Object.keys(mine).forEach(function (id) {
        var o = mine[id], q = o.q, c = o.p.color, cx = (q.x + q.w / 2) * W, fy = (q.y + q.h) * H;
        if (st.opt.trace) {
          var tr = playerPts(o.p).filter(function (z) { return z.t <= t && z.t >= t - 4; });
          if (tr.length > 1) { g.save(); g.lineCap = 'round'; for (var i = 1; i < tr.length; i++) { if (tr[i].t - tr[i - 1].t > 0.6) continue; g.globalAlpha = 0.15 + 0.85 * (1 - (t - tr[i].t) / 4); g.strokeStyle = c; g.lineWidth = lw * 1.6; g.beginPath(); g.moveTo((tr[i - 1].x + tr[i - 1].w / 2) * W, (tr[i - 1].y + tr[i - 1].h) * H); g.lineTo((tr[i].x + tr[i].w / 2) * W, (tr[i].y + tr[i].h) * H); g.stroke(); } g.restore(); }
        }
        if (st.opt.anneau) {
          var rx = Math.max(q.w * W * 0.75, lw * 6), ry = rx * 0.32; g.save();
          var grd = g.createRadialGradient(cx, fy, 0, cx, fy, rx); grd.addColorStop(0, c + 'aa'); grd.addColorStop(1, c + '00');
          g.fillStyle = grd; g.beginPath(); g.ellipse(cx, fy, rx * 1.3, ry * 1.3, 0, 0, Math.PI * 2); g.fill();
          g.strokeStyle = c; g.lineWidth = lw * 1.4; g.shadowColor = c; g.shadowBlur = lw * 6; g.beginPath(); g.ellipse(cx, fy, rx, ry, 0, 0, Math.PI * 2); g.stroke(); g.restore();
        }
        if (st.opt.nom) {
          var nm = (o.p.num ? o.p.num + ' · ' : '') + (o.p.nom || ('Joueur BE+ ' + (o.i + 1)));
          g.save(); g.font = '800 ' + Math.max(11, W / 80) + 'px "League Spartan",sans-serif'; var tw = g.measureText(nm).width + 12, th = Math.max(16, W / 60), tx = cx - tw / 2, ty = q.y * H - th - lw * 4;
          g.fillStyle = 'rgba(11,29,43,.88)'; g.fillRect(tx, ty, tw, th); g.fillStyle = c; g.fillRect(tx, ty + th - 2, tw, 2); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(nm, tx + 6, ty + th / 2);
          g.beginPath(); g.moveTo(cx, ty + th); g.lineTo(cx, q.y * H - lw); g.strokeStyle = c; g.lineWidth = lw * 0.7; g.stroke();
          if (o.auto) { g.font = '600 ' + Math.max(9, W / 120) + 'px "League Spartan",sans-serif'; g.fillStyle = '#ffd37a'; g.fillText('reprise auto · à vérifier', tx, ty - th * 0.45); }
          g.restore();
        }
      });
      var ps = st.poses.filter(function (o) { return Math.abs(o.t - t) < 0.08; })[0];
      if (ps) { g.save(); g.strokeStyle = CYAN; g.fillStyle = '#fff'; g.lineWidth = lw; BONES.forEach(function (b) { var A = ps.pts[b[0]], B = ps.pts[b[1]]; if (!A || !B || A[2] < 0.5 || B[2] < 0.5) return; g.beginPath(); g.moveTo(A[0] * W, A[1] * H); g.lineTo(B[0] * W, B[1] * H); g.stroke(); }); ps.pts.forEach(function (A, i) { if (i < 11 || A[2] < 0.5) return; g.beginPath(); g.arc(A[0] * W, A[1] * H, lw * 1.2, 0, Math.PI * 2); g.fill(); }); g.restore(); }
    }
    function frameAt(t) { var F = st.frames, best = null, bd = 1 / st.fps * 0.75; for (var i = 0; i < F.length; i++) { var d = Math.abs(F[i].t - t); if (d < bd) { bd = d; best = F[i]; } } return best; }
    function drawGrid(g, W, H, lw) {
      g.save();
      if (st.cpts) { g.fillStyle = GOLD; g.strokeStyle = GOLD; g.lineWidth = lw; st.cpts.forEach(function (p, i) { g.beginPath(); g.arc(p[0] * W, p[1] * H, lw * 3, 0, Math.PI * 2); g.fill(); g.font = '800 ' + Math.max(12, W / 70) + 'px "League Spartan",sans-serif'; g.fillText(String(i + 1), p[0] * W + lw * 4, p[1] * H - lw * 3); }); if (st.cpts.length > 1) { g.beginPath(); st.cpts.forEach(function (p, i) { if (i) g.lineTo(p[0] * W, p[1] * H); else g.moveTo(p[0] * W, p[1] * H); }); g.stroke(); } g.restore(); return; }
      var Hi = invH(st.calib.H), D = DD(); if (!Hi) { g.restore(); return; }
      var line = function (a, b, n) { g.beginPath(); for (var i = 0; i <= (n || 24); i++) { var f = i / (n || 24), p = applyH(Hi, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f); if (!p) continue; if (i) g.lineTo(p[0] * W, p[1] * H); else g.moveTo(p[0] * W, p[1] * H); } g.stroke(); };
      g.strokeStyle = 'rgba(95,212,255,.85)'; g.lineWidth = lw; g.setLineDash([lw * 3, lw * 2]);
      line([0, 0], [D.len, 0]); line([D.len, 0], [D.len, D.wid]); line([D.len, D.wid], [0, D.wid]); line([0, D.wid], [0, 0]); line([D.len / 2, 0], [D.len / 2, D.wid]);
      g.setLineDash([]); g.strokeStyle = 'rgba(242,179,61,.9)'; var R = (rects() || [])[st.calib.rect]; if (R) { line([R[1], R[2]], [R[1] + R[3], R[2]]); line([R[1] + R[3], R[2]], [R[1] + R[3], R[2] + R[4]]); line([R[1] + R[3], R[2] + R[4]], [R[1], R[2] + R[4]]); line([R[1], R[2] + R[4]], [R[1], R[2]]); }
      g.restore();
    }
    // caméra virtuelle : agrandissement centré sur le joueur suivi
    function camera(t) {
      if (!st.opt.camera || st.pick || st.cpts) return null; var p = st.players[st.sel], h = p && playerAt(p, t); if (!h) return null;
      var q = h.q, s = Math.max(1.6, Math.min(3.2, 0.45 / Math.max(0.05, q.h))); return { s: s, x: q.x + q.w / 2, y: q.y + q.h / 2 };
    }

    // ----- Statistiques en direct (au moment affiché) -----
    function liveTiles(t) {
      var p = st.players[st.sel]; if (!p || !st.range) return [];
      var m = mesures(p, t), nm = p.nom || ('Joueur BE+ ' + (st.sel + 1));
      var tiles = [[nm + ' · visible', Math.round(m.cov * 100) + ' %']];
      if (m.dist != null) tiles.push([nm + ' · distance (estimée)', nf(m.dist, 0) + ' m'], [nm + ' · vitesse max (estimée)', nf(m.vmax) + ' km/h']);
      else tiles.push([nm + ' · distance', 'indisponible']);
      return tiles;
    }

    // ----- Propositions d'événements (à valider par le coach) -----
    function proposer() {
      var p = st.players[st.sel]; if (!p) return;
      var m = mesures(p); if (!m.sprints.length) { ctx.toast(m.dist == null ? 'Calibrez d’abord le terrain' : 'Aucun sprint estimé pour ce joueur sur ce passage'); return; }
      var k0 = segs(p)[0], side = k0 ? teamSide(k0.k.team) : '';
      var list = m.sprints.map(function (r) { return { t: r.a, type: 'sprint', team: side, n: p.num ? Number(p.num) || undefined : undefined, note: 'Sprint estimé ' + nf(r.v, 0) + ' km/h · ' + nf(r.b - r.a, 1) + ' s', src: 'ia', conf: Math.round(Math.min(0.9, 0.45 + m.cov * 0.4) * 100) / 100, st: 'propose' }; });
      ctx.propose(list);
    }

    // ----- Interface (onglet IA) -----
    function progress() { var b = host && host.querySelector('.ai-prog i'), l = host && host.querySelector('.ai-prog-l'); if (b) b.style.width = Math.round(st.prog * 100) + '%'; if (l) l.textContent = Math.round(st.prog * 100) + ' %' + (st.eta != null ? ' · reste environ ' + fmt(st.eta) : '') + ' · ' + st.tracks.length + ' joueurs suivis'; }
    function render(h) {
      if (h) host = h; if (!host) return; host.innerHTML = '';
      var D = DD();
      host.appendChild(el('p', { class: 'av-small' }, '<b style="color:#fff">L’IA regarde la vidéo sur votre appareil</b> : elle repère les joueurs et le ballon, sépare les équipes par la couleur des maillots et suit le joueur que vous touchez. Rien n’est envoyé sur internet. Les chiffres de distance et de vitesse sont des <b style="color:#fff">estimations BE+</b>, seulement si le terrain est calibré et la caméra fixe.'));
      if (st.err) host.appendChild(el('p', { class: 'av-small', style: 'color:#ffb4b4' }, st.err));
      // 1. passage
      var sec1 = el('div', { class: 'av-card ai-step' }); sec1.appendChild(el('h4', {}, '1 · Analyser un passage'));
      if (st.busy) {
        sec1.appendChild(el('div', { class: 'ai-prog' }, '<i></i>')); sec1.appendChild(el('p', { class: 'av-small ai-prog-l' }, '…'));
        sec1.appendChild(btn('■ Arrêter (garder ce qui est fait)', function () { st.stop = true; }));
        host.appendChild(sec1); progress(); return;
      }
      var lim = Math.min(ctx.limit(), ctx.duration() || Infinity);
      sec1.appendChild(el('p', { class: 'av-small', style: 'margin:0' }, st.range ? 'Passage analysé : <b style="color:#fff">' + fmt(st.range[0]) + ' → ' + fmt(st.range[1]) + '</b> · ' + st.frames.length + ' images · ' + st.tracks.length + ' joueurs suivis' + (st.teams ? '' : ' · équipes non séparées (trop peu de joueurs)') : 'Placez la vidéo au début du passage voulu (une action, une séquence de jeu). Jusqu’à 3 minutes d’un coup.'));
      var r1 = el('div', { class: 'av-row' });
      [[20, '20 s'], [60, '1 min'], [MAXPASS, '3 min']].forEach(function (x) { r1.appendChild(btn('▶ ' + x[1] + ' à partir d’ici', function () { analyse(ctx.time(), Math.min(ctx.time() + x[0], lim)); }, x[0] === 60)); });
      if (ctx.loopAB()) r1.appendChild(btn('▶ La boucle A-B', function () { var ab = ctx.loopAB(); analyse(ab[0], Math.min(ab[1], ab[0] + MAXPASS)); }));
      sec1.appendChild(r1);
      var r1b = el('div', { class: 'av-row' }), ms = el('select', { 'aria-label': 'Précision de l’IA' }, '<option value="lite2"' + (st.model === 'lite2' ? ' selected' : '') + '>Précis (ordinateur)</option><option value="lite0"' + (st.model === 'lite0' ? ' selected' : '') + '>Rapide (téléphone)</option>');
      ms.addEventListener('change', function () { st.model = ms.value; }); r1b.appendChild(el('span', { class: 'av-lbl' }, 'IA')); r1b.appendChild(ms);
      var fs = el('select', { 'aria-label': 'Images par seconde' }, [5, 8, 10].map(function (v) { return '<option value="' + v + '"' + (st.fps === v ? ' selected' : '') + '>' + v + ' images/s</option>'; }).join(''));
      fs.addEventListener('change', function () { st.fps = Number(fs.value); }); r1b.appendChild(fs); sec1.appendChild(r1b);
      host.appendChild(sec1);
      if (!st.range) { host.appendChild(limites()); return; }

      // 2. équipes
      if (st.teams) {
        var sec2 = el('div', { class: 'av-card ai-step' }); sec2.appendChild(el('h4', {}, '2 · Équipes (couleur des maillots)'));
        sec2.appendChild(el('div', { class: 'ai-teams' }, [0, 1, 2].map(function (i) { return '<span><i style="background:' + teamCol(i) + '"></i>' + esc(teamName(i)) + ' · ' + st.tracks.filter(function (k) { return k.team === i; }).length + '</span>'; }).join('')));
        sec2.appendChild(btn('⇄ Inverser Nous / Adversaire', function () { st.swap = !st.swap; persist(); render(); ctx.redraw(); }));
        host.appendChild(sec2);
      }

      // 3. calibration
      var sec3 = el('div', { class: 'av-card ai-step' }); sec3.appendChild(el('h4', {}, '3 · Calibrer le terrain (pour les mètres)'));
      var R = rects();
      if (!R || !D.len || D.solo) sec3.appendChild(el('p', { class: 'av-small', style: 'margin:0' }, 'Calibration pas encore disponible pour cette discipline : distances et vitesses indisponibles.'));
      else if (st.cpts) {
        sec3.appendChild(el('p', { class: 'av-small', style: 'margin:0' }, 'Touchez sur la vidéo les 4 coins de « ' + esc(R[st.crect][0]) + ' » dans cet ordre : <b style="color:#fff">1 haut-gauche, 2 haut-droite, 3 bas-droite, 4 bas-gauche</b> (tels que vous les voyez). Coin ' + (st.cpts.length + 1) + ' / 4.'));
        sec3.appendChild(btn('Annuler', function () { st.cpts = null; render(); ctx.redraw(); }));
      } else {
        sec3.appendChild(el('p', { class: 'av-small', style: 'margin:0' }, st.calib ? '<b style="color:#4fbf86">Terrain calibré</b> avec « ' + esc(st.calib.nom) + ' ». Les lignes bleues doivent tomber sur le vrai terrain ; sinon recommencez. Valable seulement si la caméra ne bouge pas pendant le passage.' : 'Choisissez un rectangle bien visible sur l’image, puis touchez ses 4 coins. Sans calibration : distances, vitesses et heatmap restent indisponibles.'));
        var cs = el('select', { 'aria-label': 'Rectangle de référence' }, R.map(function (x, i) { return '<option value="' + i + '"' + (i === st.crect ? ' selected' : '') + '>' + esc(x[0]) + '</option>'; }).join(''));
        var r3b = el('div', { class: 'av-row' }); r3b.appendChild(cs); r3b.appendChild(btn(st.calib ? 'Recalibrer' : 'Calibrer', function () { startCalib(Number(cs.value)); }, !st.calib));
        if (st.calib) { var gb = btn('Lignes', function () { st.opt.grille = !st.opt.grille; persist(); render(); ctx.redraw(); }); gb.setAttribute('aria-pressed', String(!!st.opt.grille)); r3b.appendChild(gb); r3b.appendChild(btn('✕', function () { st.calib = null; persist(); render(); ctx.redraw(); ctx.changed(); }, false, 'Retirer la calibration')); }
        sec3.appendChild(r3b);
      }
      host.appendChild(sec3);

      // 4. Player Tracker
      var sec4 = el('div', { class: 'av-card ai-step' }); sec4.appendChild(el('h4', {}, '4 · BE+ Player Tracker'));
      var r4 = el('div', { class: 'av-row' });
      var pk = btn(st.pick === 'nouveau' ? 'Touchez le joueur sur la vidéo…' : '＋ Suivre un joueur', function () { st.pick = st.pick === 'nouveau' ? false : 'nouveau'; ctx.pause(); if (st.pick) showVideo(); if (st.pick) ctx.toast('Touchez un joueur encadré sur la vidéo'); render(); ctx.redraw(); }, !st.players.length);
      pk.setAttribute('aria-pressed', String(st.pick === 'nouveau')); r4.appendChild(pk); sec4.appendChild(r4);
      if (st.players.length) {
        var tabs = el('div', { class: 'av-row' });
        st.players.forEach(function (p, i) { var b = btn('<i style="display:inline-block;width:10px;height:10px;background:' + p.color + '"></i>' + esc(p.nom || ('Joueur ' + (i + 1))), function () { st.sel = i; render(); ctx.redraw(); }); b.setAttribute('aria-pressed', String(st.sel === i)); tabs.appendChild(b); });
        sec4.appendChild(tabs);
        var p = st.players[st.sel] || st.players[0]; st.sel = st.players.indexOf(p);
        var idr = el('div', { class: 'av-row' }), nm = el('input', { type: 'text', maxlength: '40', placeholder: 'Nom', 'aria-label': 'Nom du joueur', style: 'flex:1;min-width:120px' }), nu = el('input', { type: 'text', maxlength: '3', inputmode: 'numeric', placeholder: 'N°', 'aria-label': 'Numéro', style: 'width:64px' });
        nm.value = p.nom; nu.value = p.num; nm.addEventListener('change', function () { p.nom = nm.value.trim(); persist(); var tb = tabs.children[st.sel]; if (tb) tb.lastChild.textContent = p.nom || ('Joueur ' + (st.sel + 1)); ctx.redraw(); ctx.changed(); }); nu.addEventListener('change', function () { p.num = nu.value.replace(/\D/g, ''); persist(); ctx.redraw(); ctx.changed(); });
        idr.appendChild(nm); idr.appendChild(nu); sec4.appendChild(idr);
        var cr = el('div', { class: 'av-row' });
        var cl = btn(st.pick === 'cestlui' ? 'Touchez le bon joueur…' : '✓ C’est lui (corriger)', function () { st.pick = st.pick === 'cestlui' ? false : 'cestlui'; ctx.pause(); if (st.pick) { showVideo(); ctx.toast('Touchez le bon joueur sur la vidéo'); } render(); ctx.redraw(); }, false, 'Si l’IA a perdu ou confondu le joueur : placez la vidéo, puis touchez le bon joueur');
        cl.setAttribute('aria-pressed', String(st.pick === 'cestlui')); cr.appendChild(cl);
        cr.appendChild(btn('✂ Ce n’est plus lui à partir d’ici', cutHere));
        cr.appendChild(btn('✕ Ne plus suivre', function () { st.players.splice(st.sel, 1); st.sel = 0; persist(); render(); ctx.redraw(); ctx.changed(); }));
        sec4.appendChild(cr);
        var m = mesures(p), sk = segs(p), team = sk[0] ? sk[0].k.team : null, autoN = (p.auto || []).filter(function (id) { return p.chain.indexOf(id) >= 0; }).length;
        var tiles = [['Visible sur le passage', Math.round(m.cov * 100) + ' %'], ['Équipe', teamName(team) + (sk[0] && team != null && team < 2 ? ' · ' + Math.round(sk[0].k.tconf * 100) + ' %' : '')]];
        if (m.dist != null) tiles.push(['Distance (estimée)', nf(m.dist, 0) + ' m'], ['Vitesse moyenne (estimée)', nf(m.vmoy) + ' km/h'], ['Vitesse max (estimée)', nf(m.vmax) + ' km/h'], ['Haute intensité (estimée)', nf(m.hi, 0) + ' m'], ['Sprints (estimés)', String(m.sprints.length)]);
        else tiles.push(['Distance, vitesses', 'indisponibles · ' + m.raison]);
        sec4.appendChild(el('div', { class: 'av-stat' }, tiles.map(function (x) { return '<div><b>' + esc(x[1]) + '</b><span>' + esc(x[0]) + '</span></div>'; }).join('')));
        sec4.appendChild(el('p', { class: 'av-small', style: 'margin:0' }, 'Suivi : ' + sk.length + ' morceau' + (sk.length > 1 ? 'x' : '') + (autoN ? ', dont ' + autoN + ' raccordé' + (autoN > 1 ? 's' : '') + ' automatiquement après une disparition (« à vérifier » s’affiche alors sur la vidéo)' : '') + '.' + (m.incertain ? ' ' + m.incertain + ' saut' + (m.incertain > 1 ? 's' : '') + ' de position impossible écarté' + (m.incertain > 1 ? 's' : '') + ' (erreur de suivi probable).' : '') + (m.dist != null ? ' Seuils : haute intensité ≥ ' + nf((SEUILS[ctx.sportKey()] || SEUILS._)[0]) + ' km/h, sprint ≥ ' + nf((SEUILS[ctx.sportKey()] || SEUILS._)[1]) + ' km/h pendant au moins 1 s.' : '')));
        var hs = heatSvg(p); if (hs) { var hc = el('div', { class: 'av-card' }); hc.appendChild(el('h4', {}, 'Heatmap et trajectoire (estimées)')); hc.appendChild(hs); sec4.appendChild(hc); }
        var r5 = el('div', { class: 'av-row' });
        r5.appendChild(ctx.proOnly('▶ Sa compilation', function () { var list = []; segs(p).forEach(function (s) { var a = Math.max(s.a, st.range[0]), b = s.b; if (b - a >= 1) list.push([a, b, (p.nom || 'Joueur ' + (st.sel + 1)) + ' · ' + fmt(a)]); }); if (!list.length) { ctx.toast('Rien à montrer'); return; } var mg = [list[0]]; list.slice(1).forEach(function (c) { var l = mg[mg.length - 1]; if (c[0] - l[1] < 1.5) l[1] = c[1]; else mg.push(c); }); ctx.montage(mg); }));
        if (m.sprints.length) r5.appendChild(ctx.proOnly('▶ Ses sprints', function () { ctx.montage(m.sprints.map(function (r) { return [Math.max(0, r.a - 2), r.b + 1.5, 'Sprint estimé ' + nf(r.v, 0) + ' km/h']; })); }));
        if (m.sprints.length && ctx.hasType('sprint')) r5.appendChild(btn('Proposer ses sprints comme actions', proposer, false, 'Ils apparaissent dans Actions avec le statut « proposé », à valider'));
        r5.appendChild(btn('🦴 Posture (image affichée)', posture));
        sec4.appendChild(r5);
        var ps = st.poses.filter(function (o) { return Math.abs(o.t - ctx.time()) < 0.08; })[0];
        if (ps) {
          var A = [['Genou gauche', 23, 25, 27], ['Genou droit', 24, 26, 28], ['Hanche gauche', 11, 23, 25], ['Hanche droite', 12, 24, 26], ['Coude gauche', 11, 13, 15], ['Coude droit', 12, 14, 16]];
          sec4.appendChild(el('div', { class: 'av-stat' }, A.map(function (a) { var v = angle(ps.pts, a[1], a[2], a[3]); return '<div><b>' + (v == null ? 'indisp.' : Math.round(v) + '°') + '</b><span>' + a[0] + ' (estimé)</span></div>'; }).join('')));
          sec4.appendChild(el('p', { class: 'av-small', style: 'margin:0' }, 'Angles estimés sur une image 2D : ils dépendent de l’angle de la caméra. Repère pédagogique uniquement, aucun diagnostic médical.'));
        }
      } else sec4.appendChild(el('p', { class: 'av-small', style: 'margin:0' }, 'Touchez « Suivre un joueur », puis le joueur sur la vidéo (à un moment du passage analysé). Jusqu’à 4 joueurs à la fois, pour les comparer.'));
      host.appendChild(sec4);
      if (st.players.length > 1) host.appendChild(compare());

      // 5. affichage
      var sec5 = el('div', { class: 'av-card ai-step' }); sec5.appendChild(el('h4', {}, '5 · Affichage sur la vidéo'));
      var r6 = el('div', { class: 'av-row' });
      [['ids', 'Tous les joueurs'], ['anneau', 'Cercle lumineux'], ['trace', 'Traceur'], ['nom', 'Nom flottant'], ['projo', 'Projecteur'], ['masque', 'Masquer les autres'], ['camera', 'Caméra virtuelle'], ['balle', 'Ballon']].forEach(function (x) { var b = btn(x[1], function () { st.opt[x[0]] = !st.opt[x[0]]; persist(); render(); ctx.redraw(); }); b.setAttribute('aria-pressed', String(!!st.opt[x[0]])); r6.appendChild(b); });
      sec5.appendChild(r6); host.appendChild(sec5);
      host.appendChild(limites());
    }
    function compare() {
      var c = el('div', { class: 'av-card ai-step' }); c.appendChild(el('h4', {}, 'Comparaison (même passage)'));
      var ms = st.players.map(function (p) { return mesures(p); });
      var rows = [['Visible', function (m) { return Math.round(m.cov * 100) + ' %'; }], ['Distance (estimée)', function (m) { return m.dist == null ? 'indisp.' : nf(m.dist, 0) + ' m'; }], ['Vitesse max (estimée)', function (m) { return m.vmax == null ? 'indisp.' : nf(m.vmax) + ' km/h'; }], ['Haute intensité (estimée)', function (m) { return m.hi == null ? 'indisp.' : nf(m.hi, 0) + ' m'; }], ['Sprints (estimés)', function (m) { return m.dist == null ? 'indisp.' : String(m.sprints.length); }]];
      c.appendChild(el('div', { style: 'overflow-x:auto' }, '<table class="av-tbl"><thead><tr><th></th>' + st.players.map(function (p, i) { return '<th style="color:' + p.color + '">' + esc(p.nom || 'Joueur ' + (i + 1)) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr><td>' + r[0] + '</td>' + ms.map(function (m) { return '<td>' + r[1](m) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>'));
      return c;
    }
    function limites() {
      var d = el('details', {}); d.appendChild(el('summary', {}, 'Ce que l’IA sait faire, et ses limites ▾'));
      d.appendChild(el('div', { class: 'av-small', style: 'margin-top:.5rem' }, '<p>✓ Fiable : joueurs bien visibles sur un plan large et net, couleurs de maillots différentes, caméra fixe.</p><p>~ Moins fiable : joueurs lointains ou qui se chevauchent, ballon (petit et rapide), contre-jour, nuit, caméra qui bouge (retransmission TV). L’IA peut alors confondre deux joueurs : corrigez avec « C’est lui ».</p><p>✗ Pas encore : reconnaissance automatique des passes, tirs ou systèmes de jeu, lecture des numéros, analyse d’un match entier d’un coup. Ces fonctions demandent un serveur de calcul (étape 3 du plan) ; en attendant, marquez-les dans « Actions ».</p><p>Méthode : détection EfficientDet (Google MediaPipe, Apache 2.0) sur ' + st.fps + ' images/s, suivi par recouvrement et couleur, distances calculées après projection des pieds du joueur sur le terrain (homographie à 4 points), lissées sur 1 s ; sauts supérieurs à 40 km/h écartés.</p>'));
      return d;
    }

    function hasData() { return !!st.range; }
    function summary() {
      return { range: st.range, calibre: !!st.calib, joueurs: st.players.map(function (p, i) { var m = mesures(p); return { nom: p.nom || 'Joueur ' + (i + 1), num: p.num, visible: Math.round(m.cov * 100), distance_m_estimee: m.dist == null ? null : Math.round(m.dist), vitesse_max_kmh_estimee: m.vmax == null ? null : Math.round(m.vmax * 10) / 10, sprints_estimes: m.dist == null ? null : m.sprints.length }; }) };
    }
    function close() { if (hv) { hv.removeAttribute('src'); hv.remove(); hv = null; } st.stop = true; }
    return { follow: function (x, y) { st.pick = 'nouveau'; return click(x, y); }, render: render, draw: draw, click: click, picking: function () { return !!st.pick || !!st.cpts; }, camera: camera, dump: dump, restore: restore, liveTiles: liveTiles, hasData: hasData, summary: summary, close: close, csvRows: function () {
      var rows = []; st.players.forEach(function (p, i) { var m = mesures(p), nm = p.nom || 'Joueur ' + (i + 1); rows.push(['IA · ' + nm + ' · visible (%)', Math.round(m.cov * 100)]); if (m.dist != null) rows.push(['IA · ' + nm + ' · distance estimée (m)', Math.round(m.dist)], ['IA · ' + nm + ' · vitesse max estimée (km/h)', nf(m.vmax)], ['IA · ' + nm + ' · sprints estimés', m.sprints.length]); }); return rows; } };
  }

  window.CasaIA = { create: create, homography: homography, applyH: applyH, Tracker: Tracker };
})();
