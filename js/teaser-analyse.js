/* Teaser « Analyse vidéo Pro » (bloc #analyse-video de la rubrique Vidéos).
   Un appui sur le bouton play de l'illustration ouvre une mini-vidéo de 10 s
   qui montre une analyse finalisée : zone du bloc, lignes entre joueurs, noms,
   flèches de pressing, demi-espace, passe clé.
   Tout est dessiné en direct sur un canvas : match FICTIF (équipes et joueurs
   inventés, aucune image de diffusion réelle, aucun logo). Aucun fichier vidéo
   à télécharger, fonctionne hors ligne et dans l'appli installée.
   Utilisation : CasaTeaserAnalyse.open({ ouvrir: () => ... }) */
(function () {
  if (typeof window === 'undefined' || window.CasaTeaserAnalyse) return;

  const DUREE = 10;          // secondes
  const W = 960, H = 540;    // taille logique du canvas (16:9)
  const OR = '#f2b33d', NUIT = '#10283a', BLANC = '#f4f6f8', ROUGE = '#ff5a4a';

  // ---- Perspective « caméra TV » : terrain 105 x 68 m, y = 0 au fond, y = 68 près de la caméra
  const Z0 = 100, K = 86960, H0 = -377.6, S = 857;
  function P(x, y) { const z = 68 - y + Z0; return { x: W / 2 + (x - 52.5) * S / z, y: H0 + K / z, k: Z0 / z }; }

  // ---- Joueurs fictifs : positions clés à t = 0 ; 3,3 ; 6,6 ; 10 s
  const T = [0, 3.3, 6.6, 10];
  const BL = { // équipe analysée (maillots blancs), défend le but de gauche puis attaque à droite
    1: { n: 'Hamel', k: [[5, 34], [5, 34], [8, 34], [14, 34]] },
    2: { n: 'Lebas', k: [[36, 57], [29, 55], [34, 57], [48, 60]] },
    5: { n: 'Guérin', k: [[34, 41], [27, 40], [31, 40], [42, 40]] },
    4: { n: 'Marie', k: [[34, 27], [27, 28], [31, 28], [42, 28]] },
    3: { n: 'Duval', k: [[36, 11], [29, 13], [33, 12], [47, 10]] },
    7: { n: 'Lecoq', k: [[46, 58], [38, 56], [47, 55], [66, 60]] },
    6: { n: 'Roussel', k: [[46, 42], [38, 41], [50, 45], [60, 45]] },
    8: { n: 'Gosselin', k: [[46, 27], [38, 28], [52, 34], [79, 48]] },
    11: { n: 'Tessier', k: [[46, 11], [38, 14], [44, 16], [70, 16]] },
    9: { n: 'Picot', k: [[57, 40], [49, 40], [54, 46], [84, 36]] },
    10: { n: 'Lemonnier', k: [[57, 27], [49, 28], [51, 41], [76, 28]] }
  };
  const BX = { // adversaire fictif (maillots bleu nuit), attaque vers la gauche
    1: [[100, 34], [100, 34], [99, 34], [99, 34]],
    2: [[76, 10], [70, 12], [68, 14], [80, 14]],
    5: [[78, 26], [72, 27], [70, 28], [84, 30]],
    4: [[78, 42], [72, 41], [70, 40], [86, 41]],
    3: [[76, 58], [70, 56], [67, 55], [82, 52]],
    6: [[64, 34], [59, 36], [57, 38], [72, 40]],
    8: [[62, 20], [56, 22], [55, 24], [70, 24]],
    7: [[60, 50], [55, 53], [56, 54], [70, 56]],
    10: [[52, 24], [46, 25], [48, 28], [62, 26]],
    9: [[48, 50], [50, 47], [52, 47], [64, 50]],
    11: [[52, 8], [46, 10], [47, 12], [60, 12]]
  };
  const ease = (u) => u < 0 ? 0 : u > 1 ? 1 : u * u * (3 - 2 * u);
  function pos(k, t) {
    let i = 0; while (i < T.length - 2 && t > T[i + 1]) i++;
    const u = ease((t - T[i]) / (T[i + 1] - T[i]));
    const a = k[i], b = k[i + 1];
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  }
  const bl = (n, t) => pos(BL[n].k, t), bx = (n, t) => pos(BX[n], t);

  // ---- Ballon : porteur puis passes (cible = position du receveur à l'arrivée)
  const BALLE = [
    { a: 0, b: 1.5, p: (t) => bx(6, t) },
    { a: 1.5, b: 2.3, de: (t) => bx(6, 1.5), vers: () => bx(9, 2.3) },
    { a: 2.3, b: 5.3, p: (t) => bx(9, t) },
    { a: 5.3, b: 7.6, p: (t) => bl(6, t) },
    { a: 7.6, b: 8.6, de: () => bl(6, 7.6), vers: () => bl(8, 8.6) },
    { a: 8.6, b: 99, p: (t) => bl(8, t) }
  ];
  function balle(t) {
    for (const s of BALLE) if (t <= s.b) {
      if (s.p) { const q = s.p(t); return [q[0] + 0.9, q[1] + 0.6]; }
      const u = ease((t - s.a) / (s.b - s.a)), a = s.de(), b = s.vers();
      return [a[0] + (b[0] - a[0]) * u + 0.9, a[1] + (b[1] - a[1]) * u + 0.6];
    }
    return bl(8, t);
  }

  // ---- Fondu d'un calque entre a et b
  const fade = (t, a, b, f) => Math.max(0, Math.min(1, (t - a) / (f || 0.35), (b - t) / (f || 0.35)));

  // ---- Dessin
  let ctx = null, F = 1; // F : texte agrandi sur petit écran
  function poly(pts, fill, stroke, lw) {
    ctx.beginPath(); pts.forEach((p, i) => { const q = P(p[0], p[1]); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }); ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); }
  }
  function ligne(pts, color, lw, dash) {
    ctx.save(); ctx.beginPath(); pts.forEach((p, i) => { const q = P(p[0], p[1]); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); });
    ctx.strokeStyle = color; ctx.lineWidth = lw || 2; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; if (dash) ctx.setLineDash(dash); ctx.stroke(); ctx.restore();
  }
  function fleche(a, b, color, lw, dash, cut) {
    const A = P(a[0], a[1]), B0 = P(b[0], b[1]);
    const dx = B0.x - A.x, dy = B0.y - A.y, L = Math.hypot(dx, dy) || 1, c = cut || 0;
    const B = { x: B0.x - dx / L * c, y: B0.y - dy / L * c };
    ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = lw || 3; ctx.lineCap = 'round';
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x - dx / L * 10, B.y - dy / L * 10); ctx.stroke(); ctx.setLineDash([]);
    const an = Math.atan2(dy, dx); ctx.beginPath(); ctx.moveTo(B.x, B.y);
    ctx.lineTo(B.x - 16 * Math.cos(an - 0.45), B.y - 16 * Math.sin(an - 0.45)); ctx.lineTo(B.x - 16 * Math.cos(an + 0.45), B.y - 16 * Math.sin(an + 0.45)); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function courbe(pts, color, lw, dash) { // flèche courbe (course)
    ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = lw || 3; ctx.lineCap = 'round'; if (dash) ctx.setLineDash(dash);
    const q = pts.map((p) => P(p[0], p[1]));
    ctx.beginPath(); ctx.moveTo(q[0].x, q[0].y);
    for (let i = 1; i < q.length - 1; i++) ctx.quadraticCurveTo(q[i].x, q[i].y, (q[i].x + q[i + 1].x) / 2, (q[i].y + q[i + 1].y) / 2);
    const z = q[q.length - 1], y = q[q.length - 2]; ctx.lineTo(z.x, z.y); ctx.stroke(); ctx.setLineDash([]);
    const an = Math.atan2(z.y - y.y, z.x - y.x); ctx.beginPath(); ctx.moveTo(z.x + 4 * Math.cos(an), z.y + 4 * Math.sin(an));
    ctx.lineTo(z.x - 15 * Math.cos(an - 0.45), z.y - 15 * Math.sin(an - 0.45)); ctx.lineTo(z.x - 15 * Math.cos(an + 0.45), z.y - 15 * Math.sin(an + 0.45)); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function etiquette(x, y, txt, opt) {
    const o = opt || {}, tl = (o.taille || 17) * F; ctx.save(); ctx.font = (o.poids || 700) + ' ' + tl + "px 'League Spartan', 'Arial', sans-serif";
    ctx.textBaseline = 'middle'; const w = ctx.measureText(txt).width;
    if (o.fond) { ctx.fillStyle = o.fond; ctx.fillRect(x - 6, y - tl * 0.75, w + 12, tl * 1.5); }
    ctx.fillStyle = o.couleur || '#fff'; if (!o.fond) { ctx.shadowColor = 'rgba(0,0,0,.75)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 1; }
    ctx.fillText(txt, x, y); ctx.restore(); return w;
  }

  function decor() {
    // tribunes fictives (aucune publicité, aucun logo)
    const g = ctx.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#07131d'); g.addColorStop(1, '#122b3e');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 128);
    ctx.fillStyle = 'rgba(233,239,238,.07)';
    for (let i = 0; i < 260; i++) { const x = (i * 97.13) % W, y = 8 + ((i * 53.7) % 100); ctx.fillRect(x, y, 3, 3); }
    ctx.fillStyle = '#0d2233'; ctx.fillRect(0, 112, W, 14);
    ctx.fillStyle = 'rgba(242,179,61,.55)'; ctx.fillRect(0, 124, W, 2);
    // pelouse
    ctx.fillStyle = '#2c7a45'; ctx.fillRect(0, 126, W, H - 126);
    poly([[-25, -4], [130, -4], [130, 80], [-25, 80]], '#2f8049');
    for (let i = 0; i < 14; i++) { const x = -15 + i * 10; if (i % 2) poly([[x, -4], [x + 10, -4], [x + 10, 80], [x, 80]], 'rgba(255,255,255,.045)'); }
    // lignes du terrain
    const L = 'rgba(255,255,255,.78)';
    poly([[0, 0], [105, 0], [105, 68], [0, 68]], null, L, 2);
    ligne([[52.5, 0], [52.5, 68]], L, 2);
    const cc = []; for (let a = 0; a <= 64; a++) cc.push([52.5 + 9.15 * Math.cos(a / 64 * Math.PI * 2), 34 + 9.15 * Math.sin(a / 64 * Math.PI * 2)]); ligne(cc, L, 2);
    poly([[0, 13.84], [16.5, 13.84], [16.5, 54.16], [0, 54.16]], null, L, 2);
    poly([[105, 13.84], [88.5, 13.84], [88.5, 54.16], [105, 54.16]], null, L, 2);
    poly([[0, 24.84], [5.5, 24.84], [5.5, 43.16], [0, 43.16]], null, L, 2);
    poly([[105, 24.84], [99.5, 24.84], [99.5, 43.16], [105, 43.16]], null, L, 2);
    // vignettage léger
    const v = ctx.createRadialGradient(W / 2, H * 0.62, H * 0.3, W / 2, H * 0.62, W * 0.75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.38)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }

  function joueur(p, maillot, short, num, t) {
    const q = P(p[0], p[1]), k = q.k, h = 30 * k, w = 10 * k;
    const pas = Math.sin(t * 9 + p[0]) * 2.2 * k;
    ctx.fillStyle = 'rgba(0,0,0,.32)'; ctx.beginPath(); ctx.ellipse(q.x, q.y, 9 * k, 3.2 * k, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1b1b1b'; ctx.fillRect(q.x - w * 0.42 + pas * 0.3, q.y - h * 0.36, w * 0.32, h * 0.36); ctx.fillRect(q.x + w * 0.1 - pas * 0.3, q.y - h * 0.36, w * 0.32, h * 0.36);
    ctx.fillStyle = short; ctx.fillRect(q.x - w / 2, q.y - h * 0.5, w, h * 0.17);
    ctx.fillStyle = maillot; ctx.fillRect(q.x - w / 2, q.y - h * 0.86, w, h * 0.38);
    ctx.fillStyle = '#c99a78'; ctx.beginPath(); ctx.arc(q.x, q.y - h * 0.95, w * 0.34, 0, Math.PI * 2); ctx.fill();
    return q;
  }

  // ---- Titres façon « diapo d'analyse »
  function cartouche(t, a, b, titre, puces, seq) {
    const al = fade(t, a, b, 0.3); if (!al) return;
    ctx.save(); ctx.globalAlpha = al;
    const x = 28, y = 24, w = 470;
    ctx.fillStyle = 'rgba(11,29,43,.86)'; ctx.fillRect(x, y, w, 40 + puces.length * 26 + 14);
    ctx.fillStyle = OR; ctx.fillRect(x, y, 5, 40 + puces.length * 26 + 14);
    ctx.font = "800 13px 'League Spartan', 'Arial', sans-serif"; ctx.fillStyle = OR; ctx.textBaseline = 'alphabetic';
    ctx.fillText(('Séquence ' + seq + '/3').toUpperCase(), x + 20, y + 21);
    ctx.font = "800 24px 'League Spartan', 'Arial Black', sans-serif"; ctx.fillStyle = '#fff';
    ctx.fillText(titre.toUpperCase(), x + 20, y + 47);
    ctx.font = "500 16px 'League Spartan', 'Arial', sans-serif"; ctx.fillStyle = 'rgba(233,239,238,.92)';
    puces.forEach((p, i) => { ctx.fillStyle = OR; ctx.fillRect(x + 21, y + 63 + i * 26, 6, 6); ctx.fillStyle = 'rgba(233,239,238,.92)'; ctx.fillText(p, x + 36, y + 70 + i * 26); });
    ctx.restore();
  }
  // Panneau de statistiques (haut à droite) : barres nous / adversaire, mini-graphique d'intensité
  function stats(t, a, b, titre, lignes) {
    const al = fade(t, a, b, 0.3); if (!al) return;
    const x = W - 300, y = 96, w = 272, h = 34 + lignes.length * 40;
    ctx.save(); ctx.globalAlpha = al;
    ctx.fillStyle = 'rgba(11,29,43,.88)'; ctx.fillRect(x, y, w, h); ctx.fillStyle = OR; ctx.fillRect(x, y, w, 3);
    ctx.textBaseline = 'alphabetic'; ctx.font = "800 12px 'League Spartan', 'Arial', sans-serif"; ctx.fillStyle = OR;
    ctx.fillText(titre.toUpperCase(), x + 14, y + 22);
    lignes.forEach((l, i) => {
      const yy = y + 34 + i * 40, u = Math.min(1, Math.max(0, (t - a - 0.25) / 0.8)); // les barres se remplissent
      ctx.font = "600 13px 'League Spartan', 'Arial', sans-serif"; ctx.fillStyle = 'rgba(233,239,238,.85)'; ctx.fillText(l[0], x + 14, yy + 10);
      if (l[3] === 'graph') { // intensité : barres par tranche de 5 min, pic en or
        const v = l[1], bw = (w - 28) / v.length, mx = Math.max.apply(null, v);
        v.forEach((n, j) => { const hh = n / mx * 18 * u; ctx.fillStyle = n === mx ? OR : 'rgba(233,239,238,.55)'; ctx.fillRect(x + 14 + j * bw + 1, yy + 34 - hh, bw - 3, hh); });
        ctx.font = "800 13px 'League Spartan', 'Arial', sans-serif"; ctx.fillStyle = '#fff'; const tx = l[2]; ctx.fillText(tx, x + w - 14 - ctx.measureText(tx).width, yy + 10);
        return;
      }
      const nN = l[1], nA = l[2], tot = (l[4] || (nN + nA)) || 1, fx = l[3] || ((v) => String(v));
      ctx.font = "800 15px 'League Spartan', 'Arial', sans-serif"; ctx.fillStyle = OR; const sN = fx(nN); 
      const sA = fx(nA); ctx.fillStyle = '#fff'; ctx.fillText(sA, x + w - 14 - ctx.measureText(sA).width, yy + 10);
      ctx.fillStyle = OR; ctx.fillText(sN, x + w - 22 - ctx.measureText(sA).width - ctx.measureText(sN).width - 12, yy + 10);
      const bx0 = x + 14, bwid = w - 28, pn = nN / tot;
      ctx.fillStyle = 'rgba(233,239,238,.18)'; ctx.fillRect(bx0, yy + 20, bwid, 7);
      ctx.fillStyle = OR; ctx.fillRect(bx0, yy + 20, bwid * pn * u, 7);
      ctx.fillStyle = ROUGE; ctx.fillRect(bx0 + bwid - bwid * (1 - pn) * u, yy + 20, bwid * (1 - pn) * u, 7);
    });
    ctx.restore();
  }
  function bandeau(t) {
    ctx.save(); ctx.font = "800 12px 'League Spartan', 'Arial', sans-serif"; ctx.textBaseline = 'middle';
    const txt = 'EXEMPLE FICTIF · ANALYSE VIDÉO PRO', w = ctx.measureText(txt).width;
    ctx.fillStyle = 'rgba(11,29,43,.86)'; ctx.fillRect(W - w - 52, 24, w + 24, 28);
    ctx.fillStyle = OR; ctx.fillText(txt, W - w - 40, 38.5);
    // chrono de la séquence
    const s = Math.floor(t), c = Math.floor((t - s) * 10);
    const ch = '23:' + String(14 + s).padStart(2, '0') + '.' + c;
    ctx.font = "800 16px 'League Spartan', 'Arial', sans-serif"; const w2 = ctx.measureText(ch).width;
    ctx.fillStyle = 'rgba(11,29,43,.86)'; ctx.fillRect(W - w2 - 52, 58, w2 + 24, 28); ctx.fillStyle = '#fff'; ctx.fillText(ch, W - w2 - 40, 72.5);
    ctx.restore();
  }
  function frise(t) { // barre de lecture avec les 3 actions marquées
    const x = 40, y = H - 24, w = W - 80;
    ctx.fillStyle = 'rgba(11,29,43,.78)'; ctx.fillRect(x - 12, y - 14, w + 24, 28);
    ctx.fillStyle = 'rgba(233,239,238,.25)'; ctx.fillRect(x, y - 3, w, 6);
    ctx.fillStyle = OR; ctx.fillRect(x, y - 3, w * Math.min(1, t / DUREE), 6);
    [1.2, 5.3, 8.6].forEach((m) => { ctx.fillStyle = t >= m ? '#fff' : 'rgba(255,255,255,.55)'; ctx.fillRect(x + w * m / DUREE - 1.5, y - 9, 3, 18); });
  }

  function image(t) {
    ctx.clearRect(0, 0, W, H);
    decor();
    const ids = Object.keys(BL).map(Number);

    // 1) Bloc défensif : zone + lignes + noms
    const a1 = fade(t, 0.5, 3.45, 0.35);
    if (a1) {
      ctx.save(); ctx.globalAlpha = a1;
      const def = [3, 4, 5, 2].map((n) => bl(n, t)), mil = [11, 8, 6, 7].map((n) => bl(n, t));
      poly(def.concat(mil.slice().reverse()), 'rgba(255,255,255,.17)', 'rgba(255,255,255,.35)', 1.5);
      ligne(def, ROUGE, 3); ligne(mil, ROUGE, 3);
      const ecart = (mil.reduce((s, p) => s + p[0], 0) - def.reduce((s, p) => s + p[0], 0)) / 4;
      const m = P(def[2][0] + ecart / 2, 63); etiquette(m.x - 60, m.y + 6, 'Écart entre les lignes : ' + Math.round(ecart) + ' m', { fond: OR, couleur: NUIT, taille: 15, poids: 800 });
      ctx.restore();
    }
    // 2) Pressing : projecteur sur le porteur + flèches
    const a2 = fade(t, 3.55, 6.6, 0.3);
    if (a2) {
      ctx.save(); ctx.globalAlpha = a2;
      const c = bx(9, Math.min(t, 5.3)), q = P(c[0], c[1]);
      const g = ctx.createRadialGradient(q.x, q.y - 14 * q.k, 2, q.x, q.y - 14 * q.k, 70 * q.k); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(q.x, q.y - 14 * q.k, 70 * q.k, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = ROUGE; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(q.x, q.y, 20 * q.k, 7 * q.k, 0, 0, Math.PI * 2); ctx.stroke();
      if (t < 5.4) [9, 10, 6, 7].forEach((n) => fleche(bl(n, t), c, OR, 3.2, null, 22 * q.k));
      ctx.restore();
    }
    // 3) Demi-espace droit + course + passe
    const a3 = fade(t, 6.75, 10.5, 0.35);
    if (a3) {
      ctx.save(); ctx.globalAlpha = a3;
      poly([[66, 41], [88.5, 41], [88.5, 54.16], [66, 54.16]], 'rgba(242,179,61,.22)', OR, 2);
      const z = P(77, 54.16); etiquette(z.x - 52, z.y + 14, 'DEMI-ESPACE DROIT', { fond: OR, couleur: NUIT, taille: 14, poids: 800 });
      if (t < 8.9) courbe([bl(8, 6.6), [66, 34], [73, 44], bl(8, 9.4)], '#fff', 3, [10, 8]);
      if (t >= 7.2 && t < 8.7) ligne([bl(6, 7.6), bl(8, 8.6)], 'rgba(255,255,255,.9)', 2.5, [3, 7]);
      if (t >= 8.4) fleche(bl(9, t), [93, 30], OR, 3, [9, 7], 0);
      ctx.restore();
    }

    // joueurs (du fond vers l'avant)
    const tous = [];
    ids.forEach((n) => tous.push({ p: bl(n, t), m: n === 1 ? '#e8d23a' : BLANC, s: n === 1 ? '#222' : NUIT, n, e: 'bl' }));
    Object.keys(BX).forEach((n) => tous.push({ p: bx(+n, t), m: +n === 1 ? '#3fae6a' : '#1d3b5a', s: '#0b1d2b', n: +n, e: 'bx' }));
    tous.sort((a, b) => a.p[1] - b.p[1]);
    const quand = {};
    tous.forEach((j) => { quand[j.e + j.n] = joueur(j.p, j.m, j.s, j.n, t); });
    // ballon
    const b = balle(t), qb = P(b[0], b[1]);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(qb.x, qb.y, 4.5 * qb.k, 1.8 * qb.k, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(qb.x, qb.y - 4 * qb.k, 4.2 * qb.k, 0, Math.PI * 2); ctx.fill();

    // noms des joueurs (par-dessus)
    const noms = (liste, al) => { if (!al) return; ctx.save(); ctx.globalAlpha = al; liste.forEach((n) => { const q = quand['bl' + n]; etiquette(q.x + 9 * q.k, q.y - 34 * q.k, n + ' ' + BL[n].n, { taille: 15 }); }); ctx.restore(); };
    noms([3, 4, 5, 2, 11, 8, 6, 7], a1);
    noms([9, 10, 7], a2);
    noms([6, 8, 9], a3);

    // moments clés
    const pop = (tt, txt, p) => { const al = fade(t, tt, tt + 1.25, 0.15); if (!al) return; const q = P(p[0], p[1]); ctx.save(); ctx.globalAlpha = al; etiquette(q.x - 40, q.y - 62 * q.k, txt, { fond: '#fff', couleur: NUIT, taille: 14, poids: 800 }); ctx.restore(); };
    pop(5.3, 'RÉCUPÉRATION ✓', bl(6, 5.3));
    pop(8.6, 'PASSE CLÉ', bl(8, 8.6));

    // titres
    cartouche(t, 0.15, 3.5, 'Bloc défensif 4-4-2', ['Deux lignes de 4, compactes', 'Les attaquants ferment l’axe'], 1);
    cartouche(t, 3.5, 6.65, 'Pressing à la perte', ['4 joueurs sur le porteur', 'Ballon récupéré en 2 s'], 2);
    cartouche(t, 6.65, 10.6, 'Attaquer le demi-espace', ['Course de 8 Gosselin dans le dos', 'Passe entre les lignes'], 3);
    const mn = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    stats(t, 0.4, 3.45, 'Stats du match · nous / eux', [['Possession (%)', 46, 54], ['Temps avec le ballon', 1518, 1782, mn]]);
    stats(t, 3.6, 6.6, 'Intensité · nous', [['Actions par tranche de 5 min', [3, 4, 6, 5, 9, 12, 7, 6, 8, 11, 5, 4], 'pic 25:00', 'graph'], ['Récupérations', 11, 7], ['Efforts intenses', 24, 17]]);
    stats(t, 6.75, 10.6, 'Attaque · nous / eux', [['Passes réussies', 324, 301], ['Frappes', 13, 8], ['Buts', 2, 1]]);
    bandeau(t);
    frise(t);
  }

  // ---- Fenêtre
  const CSS = `
.ctz { position: fixed; inset: 0; z-index: 2147483000; background: rgba(4,12,19,.97); display: flex; align-items: center; justify-content: center; padding: max(14px, env(safe-area-inset-top)) 14px max(14px, env(safe-area-inset-bottom)); }
.ctz-box { position: relative; width: min(100%, 1080px, calc((100vh - 120px) * 16 / 9)); }
.ctz-box canvas { display: block; width: 100%; height: auto; aspect-ratio: 16 / 9; background: #0b1d2b; cursor: pointer; }
.ctz-top { display: flex; align-items: center; justify-content: space-between; gap: .8rem; margin-bottom: .55rem; color: #e9efee; font: 800 13px/1.2 'League Spartan', sans-serif; text-transform: uppercase; letter-spacing: .06em; }
.ctz-top span { color: #f2b33d; }
.ctz-x { flex: none; width: 44px; height: 44px; border: 1.5px solid rgba(233,239,238,.6); background: transparent; color: #fff; font: 700 20px/1 sans-serif; cursor: pointer; }
.ctz-x:hover { border-color: #f2b33d; color: #f2b33d; }
.ctz-fin { position: absolute; left: 0; right: 0; bottom: 0; top: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: .7rem; padding: 1rem; text-align: center; background: rgba(11,29,43,.82); color: #fff; }
.ctz-fin[hidden] { display: none; }
.ctz-fin b { font: 800 clamp(1.1rem, 3.4vw, 2rem)/1.05 'League Spartan', 'Arial Black', sans-serif; text-transform: uppercase; }
.ctz-fin p { margin: 0; max-width: 34em; color: rgba(233,239,238,.88); font: 500 clamp(13px, 1.8vw, 16px)/1.45 'League Spartan', sans-serif; }
.ctz-st { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1px; background: rgba(242,179,61,.5); border: 1px solid rgba(242,179,61,.5); width: min(100%, 560px); }
.ctz-st li { background: #0b1d2b; padding: .45rem .3rem; font: 600 clamp(10px, 1.5vw, 13px)/1.2 'League Spartan', sans-serif; color: rgba(233,239,238,.8); text-transform: uppercase; letter-spacing: .03em; }
.ctz-st li b { display: block; font: 900 clamp(1rem, 3vw, 1.6rem)/1.05 'League Spartan', 'Arial Black', sans-serif; color: #f2b33d; text-transform: none; }
.ctz-fin div { display: flex; flex-wrap: wrap; justify-content: center; gap: .55rem; margin-top: .3rem; }
.ctz-b { min-height: 44px; padding: 0 1.05rem; border: 1.5px solid #f2b33d; background: #f2b33d; color: #10283a; font: 800 13.5px/1 'League Spartan', 'Arial Black', sans-serif; text-transform: uppercase; letter-spacing: .04em; cursor: pointer; }
.ctz-b.ghost { background: transparent; color: #fff; border-color: rgba(233,239,238,.75); }
.ctz-pause { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 64px; height: 64px; border-radius: 50%; background: #f2b33d; color: #10283a; display: flex; align-items: center; justify-content: center; pointer-events: none; }
.ctz-pause[hidden] { display: none; }
.ctz-note { margin: .55rem 0 0; color: rgba(233,239,238,.65); font: 500 12.5px/1.4 'League Spartan', sans-serif; }
@media (max-width: 640px) { .ctz-fin { gap: .35rem; padding: .4rem; } .ctz-fin > b { font-size: .95rem; } .ctz-fin p { display: none; } .ctz-st li { padding: .25rem .2rem; } .ctz-b { min-height: 40px; font-size: 12.5px; padding: 0 .8rem; } }
`;

  let el = null, raf = 0, t0 = 0, tps = 0, enPause = false, opts = {}, avant = null;
  function boucle(now) {
    if (!el) return;
    if (!enPause) { tps = Math.min(DUREE, (now - t0) / 1000); image(tps); }
    if (tps >= DUREE) { fin(true); return; }
    raf = requestAnimationFrame(boucle);
  }
  function lancer() {
    enPause = false; tps = 0; el.querySelector('.ctz-fin').hidden = true; el.querySelector('.ctz-pause').hidden = true;
    cancelAnimationFrame(raf); t0 = performance.now(); raf = requestAnimationFrame(boucle);
  }
  function fin(montre) { cancelAnimationFrame(raf); if (montre && el) { image(DUREE); const f = el.querySelector('.ctz-fin'); f.hidden = false; const b = f.querySelector('[data-a="ouvrir"]'); if (b) b.focus(); } }
  function pause() {
    if (!el || tps >= DUREE) return;
    enPause = !enPause; el.querySelector('.ctz-pause').hidden = !enPause;
    if (!enPause) t0 = performance.now() - tps * 1000;
  }
  function fermer() {
    cancelAnimationFrame(raf); if (!el) return; el.remove(); el = null; document.removeEventListener('keydown', clavier, true);
    document.documentElement.style.overflow = '';
    try { if (avant && avant.focus) avant.focus(); } catch (e) {}
  }
  function clavier(e) {
    if (!el) return;
    if (e.key === 'Escape') { e.preventDefault(); fermer(); }
    else if (e.key === ' ' && e.target && e.target.tagName !== 'BUTTON') { e.preventDefault(); pause(); }
  }

  function open(o) {
    opts = o || {};
    if (el) fermer();
    if (!document.getElementById('ctz-css')) { const st = document.createElement('style'); st.id = 'ctz-css'; st.textContent = CSS; document.head.appendChild(st); }
    avant = document.activeElement;
    el = document.createElement('div'); el.className = 'ctz'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Exemple d’analyse vidéo, 10 secondes');
    el.innerHTML = '<div class="ctz-box">'
      + '<div class="ctz-top"><div>Analyse vidéo <span>Pro</span> · exemple en 10 s</div><button type="button" class="ctz-x" data-a="fermer" aria-label="Fermer">✕</button></div>'
      + '<div style="position:relative"><canvas width="' + W * 2 + '" height="' + H * 2 + '" aria-label="Animation : bloc défensif, pressing, demi-espace, sur un match fictif"></canvas>'
      + '<span class="ctz-pause" hidden aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"></path></svg></span>'
      + '<div class="ctz-fin" hidden><b>Votre match, analysé comme ça</b>'
      + '<ul class="ctz-st"><li><b>46 %</b>Possession</li><li><b>25:18</b>Avec le ballon</li><li><b>29:42</b>Sans le ballon</li><li><b>13</b>Frappes · 2 buts</li><li><b>84 %</b>Passes réussies</li><li><b>3,8</b>Actions par min</li></ul>'
      + '<p>Zones, lignes, noms, flèches, possession, passes, frappes, intensité : tout se calcule à partir de votre propre vidéo, puis part en rapport pour la causerie.</p>'
      + '<div><button type="button" class="ctz-b" data-a="ouvrir">Ouvrir l’analyse vidéo</button><button type="button" class="ctz-b ghost" data-a="rejouer">Revoir l’exemple</button></div></div></div>'
      + '<p class="ctz-note">Match et joueurs fictifs, créés pour l’exemple. Touchez l’image pour mettre en pause.</p></div>';
    document.body.appendChild(el);
    document.documentElement.style.overflow = 'hidden';
    const cv = el.querySelector('canvas'); F = cv.getBoundingClientRect().width < 640 ? 1.4 : 1; ctx = cv.getContext('2d'); ctx.setTransform(2, 0, 0, 2, 0, 0);
    el.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('[data-a]');
      if (a) { const k = a.getAttribute('data-a'); if (k === 'fermer') fermer(); else if (k === 'rejouer') lancer(); else if (k === 'ouvrir') { fermer(); if (typeof opts.ouvrir === 'function') opts.ouvrir(); } return; }
      if (e.target === cv) pause(); else if (e.target === el) fermer();
    });
    document.addEventListener('keydown', clavier, true);
    el.querySelector('.ctz-x').focus();
    const go = () => { if (el) lancer(); };
    // Attendre la police League Spartan si elle n'est pas encore chargée (1 s maximum)
    if (document.fonts && document.fonts.load) Promise.race([document.fonts.load("800 24px 'League Spartan'"), new Promise((r) => setTimeout(r, 1000))]).then(go, go); else go();
  }

  // Pour les captures et les tests : dessiner une image précise
  function apercu(t) { if (el && ctx) { cancelAnimationFrame(raf); tps = t; image(t); } }

  window.CasaTeaserAnalyse = { open, close: fermer, apercu, duree: DUREE };
})();
