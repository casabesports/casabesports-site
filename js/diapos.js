/*!
 * Casa Besports — les diapos BE+ (format publication Instagram 4:5, 1080 × 1350, thème Marée, polices BE+).
 *
 *  - Lecteur plein écran : glisser, flèches, lecture automatique animée (comme une vidéo), sommaire avec recherche,
 *    téléchargement de la diapo (PNG), de toutes (ZIP de PNG), en PDF ou en vidéo, partage.
 *    window.CasaDiapos.open({ deck: 'presentation' | 'faq' | objet, n, stats, site, say })
 *  - Éditeur de l'espace administrateur (onglet « Diapos ») : présentation de l'application et FAQ (publiques,
 *    contenus/diapos.js) et présentations adaptables privées (chiffres, rendez-vous, public visé ; supabase/diapos.sql).
 *    window.CasaDiapos.admin(element, ctx)
 * Les diapos sont dessinées sur un canevas : ce qui s'affiche est exactement ce qui est téléchargé.
 * Aucune bibliothèque : PDF et ZIP sont écrits à la main ; la vidéo vient de l'enregistreur du navigateur.
 * Chargé à la demande (window.CASA_LIBS.diapos).
 */
(function () {
  'use strict';
  var W = 1080, H = 1350, M = 72;
  var C = { rade: '#10283A', nuit: '#0C1D2A', brume: '#E9EFEE', soleil: '#F2B33D', herbe: '#2F6B4F', blanc: '#FFFFFF' };
  var FONDS = {
    rade: { bg: C.rade, fg: '#FFFFFF', mu: '#B7C5D1', ac: C.soleil, li: 'rgba(255,255,255,.16)', ch: 'rgba(255,255,255,.07)', dark: true },
    nuit: { bg: C.nuit, fg: '#FFFFFF', mu: '#A9B7C3', ac: C.soleil, li: 'rgba(255,255,255,.16)', ch: 'rgba(255,255,255,.06)', dark: true },
    herbe: { bg: C.herbe, fg: '#FFFFFF', mu: '#D3E4D9', ac: C.soleil, li: 'rgba(255,255,255,.2)', ch: 'rgba(255,255,255,.08)', dark: true },
    brume: { bg: C.brume, fg: C.rade, mu: '#4B5E6C', ac: C.herbe, li: 'rgba(16,40,58,.16)', ch: 'rgba(16,40,58,.05)', dark: false }
  };
  var LS = "'League Spartan', 'Arial Black', Arial, sans-serif", BC = "'Barlow Condensed', 'Arial Narrow', Arial, sans-serif", MU = "Mulish, Arial, sans-serif";
  var TYPES = [['couverture', 'Couverture'], ['chapitre', 'Chapitre'], ['etape', 'Étape (avec numéro)'], ['points', 'Liste de points'], ['chiffres', 'Chiffres'], ['rdv', 'Rendez-vous'], ['question', 'Question (FAQ)'], ['fin', 'Fin (contact et QR code)']];
  var PUBLICS = [['clubs', 'Clubs'], ['associations', 'Associations'], ['entreprises', 'Entreprises et commerces'], ['collectivites', 'Collectivités et organisateurs'], ['athletes', 'Athlètes locaux'], ['autre', 'Autre public']];
  var IMAGES = [['', 'Aucune'], ['assets/diapos/accueil.jpg', 'Accueil'], ['assets/diapos/application.jpg', 'Page Application'], ['assets/diapos/connexion.jpg', 'Créer un compte'], ['assets/diapos/code-email.jpg', 'Code reçu par e-mail (exemple)'], ['assets/diapos/mon-espace.jpg', 'Mon espace (exemple)'], ['assets/diapos/terrain.jpg', 'Le Terrain'], ['assets/diapos/actualites.jpg', 'Actualités'], ['assets/diapos/podcast.jpg', 'Le podcast'], ['assets/diapos/direct.jpg', 'Le Direct BE+ (exemple)'], ['assets/diapos/clubs.jpg', 'Clubs'], ['assets/diapos/vestiaire.jpg', 'Vestiaire (exemple)'], ['assets/diapos/discussions.jpg', 'Discussions (exemple)'], ['assets/diapos/line-up.jpg', 'Casa Line Up'], ['assets/diapos/jeux.jpg', 'Jeux'], ['assets/diapos/quiz.jpg', 'Quiz du bus'], ['assets/diapos/analyse-video.jpg', 'Analyse vidéo'], ['assets/diapos/partenaires.jpg', 'Partenaires'], ['assets/diapos/abonnements.jpg', 'Abonnements'], ['assets/diapos/casa-pro.jpg', 'Casa PRO']];

  // ------------------------------------------------------------ outils
  function clone(o) { return JSON.parse(JSON.stringify(o == null ? null : o)); }
  function nf(n) { return Number(n || 0).toLocaleString('fr-FR'); }
  function ease(t) { return t < 0 ? 0 : t > 1 ? 1 : 1 - Math.pow(1 - t, 3); }
  function seg(t, a, b) { return ease((t - a) / (b - a)); }
  function siteDe(o) {
    if (o && o.site) return o.site;
    try { var h = location.host; if (h && !/^(localhost|127\.|0\.0\.0\.0)/.test(h)) return h.replace(/^www\./, ''); } catch (e) {}
    return 'casabesports.fr';
  }
  function remplace(t, o) { return String(t || '').replace(/\{site\}/g, siteDe(o)); }
  var polices = null;
  function chargePolices() {
    if (polices) return polices;
    var l = ['900 60px "League Spartan"', '800 60px "League Spartan"', '700 60px "League Spartan"', '700 30px "Barlow Condensed"', '600 30px "Barlow Condensed"', '400 30px Mulish', '600 30px Mulish', '700 30px Mulish'];
    polices = (document.fonts && document.fonts.load ? Promise.all(l.map(function (f) { return document.fonts.load(f).catch(function () {}); })) : Promise.resolve()).then(function () {}, function () {});
    return polices;
  }
  var imgs = {};
  function image(src) {
    if (!src) return Promise.resolve(null);
    if (imgs[src]) return imgs[src];
    imgs[src] = new Promise(function (ok) {
      var im = new Image(); im.crossOrigin = 'anonymous'; im.decoding = 'async';
      im.onload = function () { im._ok = true; ok(im); }; im.onerror = function () { ok(null); }; im.src = src;
    });
    return imgs[src];
  }
  var pret = {}; // images chargées, utilisables tout de suite par le dessin
  function prepare(deck) {
    var l = [];
    (deck.slides || []).forEach(function (s) { if (s.image) l.push(s.image); if (s.image2) l.push(s.image2); });
    return chargePolices().then(function () { return Promise.all(l.map(function (src) { return image(src).then(function (im) { if (im) pret[src] = im; }); })); });
  }

  // ------------------------------------------------------------ texte
  function espace(ctx, txt, x, y, sp, align) {
    txt = String(txt || '');
    var w = 0, i; for (i = 0; i < txt.length; i++) w += ctx.measureText(txt[i]).width + (i < txt.length - 1 ? sp : 0);
    var cx = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
    var a0 = ctx.textAlign; ctx.textAlign = 'left';
    for (i = 0; i < txt.length; i++) { ctx.fillText(txt[i], cx, y); cx += ctx.measureText(txt[i]).width + sp; }
    ctx.textAlign = a0; return w;
  }
  function mots(texte, accent) {
    var acc = String(accent || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
    texte = String(texte || '').replace(/ ([?!:;»€%])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\d) (\d{3})/g, '$1\u00a0$2');
    return texte.split(/[ \t\n]+/).filter(Boolean).map(function (m) {
      var n = m.toLowerCase().replace(/[.,;:!?«»"’'\u00a0]/g, ''); return { t: m, a: acc.length > 0 && acc.some(function (x) { return x.replace(/[.,;:!?«»"’']/g, '') === n; }) };
    });
  }
  function lignes(ctx, ws, maxW) {
    var out = [], cur = [], cw = 0, sp = ctx.measureText(' ').width;
    ws.forEach(function (w) {
      var mw = ctx.measureText(w.t).width;
      if (cur.length && cw + sp + mw > maxW) { out.push(cur); cur = []; cw = 0; }
      cur.push(w); cw += (cur.length > 1 ? sp : 0) + mw;
    });
    if (cur.length) out.push(cur);
    return out;
  }
  // Texte en plusieurs lignes, mots accentués en couleur ; la taille baisse jusqu'à tenir dans maxLignes et maxH.
  function bloc(ctx, o) {
    var txt = o.upper ? String(o.texte || '').toUpperCase() : String(o.texte || '');
    var ws = mots(txt, o.upper ? String(o.accent || '').toUpperCase() : o.accent), size = o.max, ls;
    for (; size >= o.min; size -= 2) {
      ctx.font = (o.poids || 400) + ' ' + size + 'px ' + o.police;
      ls = lignes(ctx, ws, o.w);
      var tooWide = ls.some(function (l) { return l.length === 1 && ctx.measureText(l[0].t).width > o.w; });
      if (ls.length <= (o.maxLignes || 99) && ls.length * size * o.lh <= (o.maxH || 1e9) && !tooWide) break;
    }
    if (size < o.min) { size = o.min; ctx.font = (o.poids || 400) + ' ' + size + 'px ' + o.police; ls = lignes(ctx, ws, o.w); }
    var h = ls.length * size * o.lh;
    if (o.mesure) return { h: h, size: size, n: ls.length };
    var sp = ctx.measureText(' ').width, y = o.y;
    ctx.textBaseline = 'alphabetic';
    ls.forEach(function (l, i) {
      var lw = l.reduce(function (a, w, j) { return a + ctx.measureText(w.t).width + (j ? sp : 0); }, 0);
      var x = o.align === 'center' ? o.x - lw / 2 : o.x, by = y + size * (i + 0.82) * o.lh + (o.lh > 1 ? 0 : 0);
      l.forEach(function (w, j) {
        if (o.surligne && w.a) { ctx.fillStyle = o.ac; ctx.fillRect(x - 6, by - size * 0.78, ctx.measureText(w.t).width + 12, size * 0.96); ctx.fillStyle = o.surligne; }
        else ctx.fillStyle = w.a ? o.ac : o.fg;
        ctx.fillText(w.t, x, by); x += ctx.measureText(w.t).width + sp;
      });
    });
    return { h: h, size: size, n: ls.length };
  }
  function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  // ------------------------------------------------------------ éléments communs
  function telephone(ctx, src, x, y, w, exemple, F) {
    var h = w / 0.462, im = pret[src];
    ctx.save();
    ctx.shadowColor = 'rgba(5,12,20,.45)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 24;
    ctx.fillStyle = '#05090F'; rrect(ctx, x, y, w, h, w * 0.13); ctx.fill();
    ctx.restore();
    var p = w * 0.035;
    ctx.save(); rrect(ctx, x + p, y + p, w - 2 * p, h - 2 * p, w * 0.1); ctx.clip();
    if (im) { var r = Math.max((w - 2 * p) / im.width, (h - 2 * p) / im.height); ctx.drawImage(im, x + p, y + p, im.width * r, im.height * r); }
    else { ctx.fillStyle = '#1b3346'; ctx.fillRect(x, y, w, h); }
    ctx.restore();
    ctx.fillStyle = '#05090F'; rrect(ctx, x + w / 2 - w * 0.14, y + p + 8, w * 0.28, w * 0.065, w * 0.03); ctx.fill();
    if (exemple) {
      ctx.font = '700 22px ' + BC; var tw = espace({ measureText: ctx.measureText.bind(ctx), fillText: function () {} }, 'EXEMPLE', 0, 0, 3) + 28;
      ctx.fillStyle = C.soleil; ctx.fillRect(x + w - tw - 10, y + h - 64, tw, 38);
      ctx.fillStyle = C.rade; espace(ctx, 'EXEMPLE', x + w - tw + 4, y + h - 37, 3);
    }
    return h;
  }
  function logo(ctx, F, x, y) {
    ctx.font = '900 46px ' + LS; ctx.fillStyle = F.fg; ctx.textBaseline = 'alphabetic'; ctx.fillText('BE', x, y);
    var w = ctx.measureText('BE').width; ctx.fillStyle = F.dark ? C.soleil : C.soleil; ctx.fillText('+', x + w + 2, y);
  }
  function cadre(ctx, deck, s, i, n, F, o, t) {
    ctx.fillStyle = F.bg; ctx.fillRect(0, 0, W, H);
    if (F.dark) { var g = ctx.createRadialGradient(W * 0.85, H * 0.1, 40, W * 0.85, H * 0.1, W * 1.1); g.addColorStop(0, 'rgba(255,255,255,.07)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
    logo(ctx, F, M, 104);
    var rub = (s.type === 'question' ? 'FAQ' + (s.theme ? ' · ' + s.theme : '') : (s.rubrique || deck.rubrique || '')).toUpperCase();
    ctx.font = '700 26px ' + BC; ctx.fillStyle = F.fg; ctx.globalAlpha = 0.85; espace(ctx, rub, W - M, 98, 5, 'right'); ctx.globalAlpha = 1;
    // bas de page
    ctx.fillStyle = F.li; ctx.fillRect(M, H - 104, W - 2 * M, 2);
    ctx.font = '700 26px ' + BC; ctx.fillStyle = F.fg;
    espace(ctx, (i + 1 < 10 && n >= 10 ? '0' : '') + (i + 1) + ' / ' + (n < 10 ? '' : '') + n, M, H - 58, 4);
    espace(ctx, String(deck.pied || 'CASABESPORTS.FR').toUpperCase(), W - M, H - 58, 4, 'right');
    if (i === 0 && n > 1) { ctx.fillStyle = F.ac; espace(ctx, 'GLISSEZ →', W / 2, H - 58, 4, 'center'); }
    if (s.citation && !(s.type === 'couverture' && s.image)) {
      ctx.font = 'italic 400 25px ' + MU; ctx.fillStyle = F.mu;
      var c = s.citation + (s.auteur ? ' — ' + s.auteur : ''), sz = 25;
      while (ctx.measureText(c).width > W - 2 * M && sz > 16) { sz -= 1; ctx.font = 'italic 400 ' + sz + 'px ' + MU; }
      ctx.globalAlpha = seg(t, 0.5, 0.9); ctx.fillText(c, M, H - 136); ctx.globalAlpha = 1;
    }
  }
  function apparait(ctx, t, a, b, fn) { var k = seg(t, a, b); if (k <= 0) return; ctx.save(); ctx.globalAlpha = k; ctx.translate(0, (1 - k) * 36); fn(); ctx.restore(); }
  function surtitre(ctx, txt, x, y, F, align) { if (!txt) return 0; ctx.font = '700 30px ' + BC; ctx.fillStyle = F.ac; espace(ctx, String(txt).toUpperCase(), x, y, 5, align); return 46; }
  function puces(ctx, pts, x, y, w, F, size, maxH, numerote) {
    pts = (pts || []).filter(function (p) { return p && (p.t || '').trim(); });
    var s = size, tot;
    for (; s >= 20; s -= 1) {
      tot = 0; pts.forEach(function (p) { tot += bloc(ctx, { texte: p.t, x: x + 44, y: 0, w: w - 44, max: s, min: s, police: MU, poids: 600, lh: 1.3, mesure: true }).h + s * 0.75; });
      if (tot <= maxH) break;
    }
    var yy = y;
    pts.forEach(function (p, k) {
      if (numerote) { ctx.font = '700 ' + Math.round(s * 0.95) + 'px ' + BC; ctx.fillStyle = F.ac; ctx.fillText((k < 9 ? '0' : '') + (k + 1), x, yy + s * 1.02); }
      else { ctx.fillStyle = F.ac; ctx.fillRect(x + 2, yy + s * 0.42, 16, 16); }
      var r = bloc(ctx, { texte: p.t, x: x + 44, y: yy, w: w - 44, max: s, min: s, police: MU, poids: 600, lh: 1.3, fg: F.fg, ac: F.ac });
      yy += r.h + s * 0.75;
    });
    return yy - y;
  }
  function chiffresDe(s, stats) {
    return (s.chiffres || []).map(function (c) {
      if (c && c.auto && stats && stats[c.auto]) return { v: String(stats[c.auto].v), l: c.l || stats[c.auto].l };
      return { v: String((c && c.v) || ''), l: (c && c.l) || '' };
    }).filter(function (c) { return c.v && c.v !== '0'; });
  }
  function compte(v, k) {
    var m = /^([^\d]*)([\d\s  .,]+)(.*)$/.exec(v); if (!m || k >= 1) return v;
    var n = Number(m[2].replace(/[\s  .]/g, '').replace(',', '.')); if (!isFinite(n)) return v;
    var cur = n * k, dec = /,/.test(m[2]) ? 1 : 0;
    return m[1] + cur.toLocaleString('fr-FR', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + m[3];
  }
  function qr(ctx, txt, x, y, size, fg, bg) {
    if (!window.qrcode) return false;
    try {
      var q = window.qrcode(0, 'M'); q.addData(txt); q.make(); var n = q.getModuleCount(), pad = size * 0.08, cs = (size - 2 * pad) / n;
      ctx.fillStyle = bg; ctx.fillRect(x, y, size, size); ctx.fillStyle = fg;
      for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) ctx.fillRect(Math.floor(x + pad + c * cs), Math.floor(y + pad + r * cs), Math.ceil(cs), Math.ceil(cs));
      return true;
    } catch (e) { return false; }
  }
  function moisDe(d) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || ''); if (!m) return null;
    var dt = new Date(+m[1], +m[2] - 1, +m[3]);
    return { j: String(+m[3]), m: ['JANV.', 'FÉVR.', 'MARS', 'AVRIL', 'MAI', 'JUIN', 'JUIL.', 'AOÛT', 'SEPT.', 'OCT.', 'NOV.', 'DÉC.'][dt.getMonth()], js: ['DIM.', 'LUN.', 'MAR.', 'MER.', 'JEU.', 'VEN.', 'SAM.'][dt.getDay()] };
  }

  // ------------------------------------------------------------ dessin d'une diapo
  function fondDe(s, i) {
    if (s.fond && FONDS[s.fond]) return s.fond;
    if (s.type === 'couverture' || s.type === 'fin') return 'rade';
    if (s.type === 'chapitre') return 'herbe';
    return i % 2 ? 'brume' : 'rade';
  }
  function dessine(ctx, deck, i, o) {
    o = o || {}; var t = o.t == null ? 1 : o.t;
    var sl = deck.slides || [], s = sl[i] || {}, n = sl.length, F = FONDS[fondDe(s, i)];
    ctx.save(); ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    cadre(ctx, deck, s, i, n, F, o, t);
    var titre = remplace(s.titre, o), texte = remplace(s.texte, o), bas = s.citation ? H - 190 : H - 140, top = 170, cw = W - 2 * M;
    var type = s.type || 'points';
    if (type === 'couverture') {
      var y = 250, hasImg = !!s.image;
      apparait(ctx, t, 0, 0.3, function () { surtitre(ctx, s.surtitre, M, y, F); });
      y += 30;
      var mt = bloc(ctx, { texte: titre, accent: s.accent, upper: true, x: M, y: y, w: cw, max: hasImg ? 118 : 150, min: 64, maxLignes: hasImg ? 3 : 5, police: LS, poids: 900, lh: 0.95, mesure: true });
      apparait(ctx, t, 0.08, 0.42, function () { bloc(ctx, { texte: titre, accent: s.accent, upper: true, x: M, y: y, w: cw, max: mt.size, min: mt.size, police: LS, poids: 900, lh: 0.95, fg: F.fg, ac: F.ac }); });
      y += mt.h + 28;
      var mx = bloc(ctx, { texte: texte, x: M, y: y, w: hasImg ? 860 : 820, max: 38, min: 26, maxLignes: 3, police: MU, poids: 400, lh: 1.38, mesure: true });
      apparait(ctx, t, 0.2, 0.55, function () { bloc(ctx, { texte: texte, x: M, y: y, w: hasImg ? 860 : 820, max: mx.size, min: mx.size, police: MU, poids: 400, lh: 1.38, fg: F.mu, ac: F.ac }); });
      y += mx.h + 50;
      if (hasImg) {
        var y0 = Math.max(y - 10, 560), pw = s.image2 ? 380 : 420;
        apparait(ctx, t, 0.3, 0.75, function () {
          ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H - 106); ctx.clip();
          if (s.image2) {
            ctx.save(); ctx.translate(W / 2 - 190, y0 + 60); ctx.rotate(-0.06); telephone(ctx, s.image2, -pw / 2, 0, pw * 0.94, s.exemple, F); ctx.restore();
            ctx.save(); ctx.translate(W / 2 + 200, y0); ctx.rotate(0.05); telephone(ctx, s.image, -pw / 2, 0, pw, s.exemple, F); ctx.restore();
          } else { ctx.save(); ctx.translate(W - M - pw / 2, y0); ctx.rotate(0.04); telephone(ctx, s.image, -pw / 2, 0, pw, s.exemple, F); ctx.restore(); }
          ctx.restore();
        });
      } else {
        ctx.save(); ctx.globalAlpha = 0.09 * seg(t, 0.2, 0.8); ctx.font = '900 760px ' + LS; ctx.fillStyle = F.ac; ctx.fillText('+', W - 520, H - 120); ctx.restore();
      }
    } else if (type === 'chapitre') {
      ctx.save(); ctx.globalAlpha = 0.12 * seg(t, 0, 0.6); ctx.font = '900 900px ' + LS; ctx.fillStyle = '#FFFFFF'; ctx.fillText('+', W - 560, 900); ctx.restore();
      var mc = bloc(ctx, { texte: titre, accent: s.accent, upper: true, x: M, y: 0, w: cw, max: 150, min: 70, maxLignes: 4, police: LS, poids: 900, lh: 0.95, mesure: true });
      var yc = Math.max(300, (H - mc.h) / 2 - 80);
      apparait(ctx, t, 0, 0.3, function () { surtitre(ctx, s.surtitre, M, yc - 30, F); });
      apparait(ctx, t, 0.08, 0.45, function () { bloc(ctx, { texte: titre, accent: s.accent, upper: true, x: M, y: yc, w: cw, max: mc.size, min: mc.size, police: LS, poids: 900, lh: 0.95, fg: F.fg, ac: F.ac }); });
      apparait(ctx, t, 0.25, 0.6, function () { ctx.fillStyle = F.ac; ctx.fillRect(M, yc + mc.h + 34, 140, 8); bloc(ctx, { texte: texte, x: M, y: yc + mc.h + 70, w: 820, max: 40, min: 28, maxLignes: 4, police: MU, poids: 400, lh: 1.38, fg: F.fg, ac: F.ac }); });
    } else if (type === 'etape' || type === 'points') {
      var img = !!s.image, lw = img ? 520 : cw, yy = 200;
      var hauteurDispo = bas - yy;
      // mise à l'échelle : on réduit l'ensemble tant que le contenu dépasse
      var k = 1, h0;
      for (; k >= 0.6; k -= 0.05) {
        h0 = 0;
        if (type === 'etape' && s.numero) h0 += 200 * k + 10;
        if (s.surtitre && type !== 'etape') h0 += 46;
        h0 += bloc(ctx, { texte: titre, accent: s.accent, upper: true, x: 0, y: 0, w: lw, max: Math.round((img ? 74 : 96) * k), min: Math.round((img ? 74 : 96) * k), police: LS, poids: 900, lh: 0.98, mesure: true }).h + 26;
        if (texte) h0 += bloc(ctx, { texte: texte, x: 0, y: 0, w: lw, max: Math.round(32 * k), min: Math.round(32 * k), police: MU, poids: 400, lh: 1.4, mesure: true }).h + 34;
        var ptsH = 0, ps = Math.round(29 * k);
        (s.points || []).forEach(function (p) { if (p && p.t) ptsH += bloc(ctx, { texte: p.t, x: 0, y: 0, w: lw - 44, max: ps, min: ps, police: MU, poids: 600, lh: 1.3, mesure: true }).h + ps * 0.75; });
        if (h0 + ptsH <= hauteurDispo) break;
      }
      k = Math.max(k, 0.6);
      if (type === 'etape' && s.numero) {
        apparait(ctx, t, 0, 0.35, function () {
          ctx.font = '700 28px ' + BC; ctx.fillStyle = F.mu; espace(ctx, String(s.surtitre || 'Étape').toUpperCase(), M, yy + 26, 5);
          ctx.font = '900 ' + Math.round(200 * k) + 'px ' + LS; ctx.fillStyle = F.ac; ctx.fillText(String(s.numero), M - 6, yy + 34 + 170 * k);
        });
        yy += 210 * k + 20;
      } else if (s.surtitre) { apparait(ctx, t, 0, 0.3, function () { surtitre(ctx, s.surtitre, M, yy + 30, F); }); yy += 56; }
      var ts = Math.round((img ? 74 : 96) * k);
      var rt = bloc(ctx, { texte: titre, accent: s.accent, upper: true, x: M, y: yy, w: lw, max: ts, min: ts, police: LS, poids: 900, lh: 0.98, mesure: true });
      var y1 = yy; apparait(ctx, t, 0.08, 0.42, function () { bloc(ctx, { texte: titre, accent: s.accent, upper: true, x: M, y: y1, w: lw, max: ts, min: ts, police: LS, poids: 900, lh: 0.98, fg: F.fg, ac: F.ac }); });
      yy += rt.h + 26;
      if (texte) {
        var xs = Math.round(32 * k), y2 = yy;
        var rx = bloc(ctx, { texte: texte, x: M, y: yy, w: lw, max: xs, min: xs, police: MU, poids: 400, lh: 1.4, mesure: true });
        apparait(ctx, t, 0.18, 0.52, function () { bloc(ctx, { texte: texte, x: M, y: y2, w: lw, max: xs, min: xs, police: MU, poids: 400, lh: 1.4, fg: F.mu, ac: F.ac }); });
        yy += rx.h + 34;
      }
      var y3 = yy; apparait(ctx, t, 0.28, 0.65, function () { puces(ctx, s.points, M, y3, lw, F, Math.round(29 * k), bas - y3, type === 'points' && !img); });
      if (img) { var pw2 = 392; apparait(ctx, t, 0.3, 0.75, function () { telephone(ctx, s.image, W - M - pw2, 196, pw2, s.exemple, F); }); }
    } else if (type === 'chiffres') {
      var yh = 210;
      if (s.surtitre) { apparait(ctx, t, 0, 0.3, function () { surtitre(ctx, s.surtitre, M, yh + 30, F); }); yh += 56; }
      var r1 = bloc(ctx, { texte: titre, accent: s.accent, upper: true, x: M, y: yh, w: cw, max: 92, min: 54, maxLignes: 2, police: LS, poids: 900, lh: 0.98, mesure: true }), yq = yh;
      apparait(ctx, t, 0.05, 0.4, function () { bloc(ctx, { texte: titre, accent: s.accent, upper: true, x: M, y: yq, w: cw, max: r1.size, min: r1.size, police: LS, poids: 900, lh: 0.98, fg: F.fg, ac: F.ac }); });
      yh += r1.h + 50;
      var ch = chiffresDe(s, o.stats), kc = seg(t, 0.25, 0.95);
      if (s.graphique && ch.length) {
        var vals = ch.map(function (c) { return Number(String(c.v).replace(/[^\d,]/g, '').replace(',', '.')) || 0; }), mx2 = Math.max.apply(null, vals.concat([1]));
        var rowH = Math.min(150, (bas - yh - 70) / ch.length);
        ch.forEach(function (c, j) {
          var yb = yh + j * rowH;
          ctx.font = '600 30px ' + MU; ctx.fillStyle = F.fg; ctx.fillText(c.l, M, yb + 34);
          ctx.fillStyle = F.ch; ctx.fillRect(M, yb + 52, cw, 46);
          ctx.fillStyle = j === 0 ? F.ac : (F.dark ? 'rgba(242,179,61,.6)' : 'rgba(47,107,79,.6)'); ctx.fillRect(M, yb + 52, Math.max(8, cw * 0.82 * vals[j] / mx2 * kc), 46);
          ctx.font = '900 40px ' + LS; ctx.fillStyle = F.fg; ctx.fillText(compte(c.v, kc), M + Math.max(8, cw * 0.82 * vals[j] / mx2 * kc) + 16, yb + 90);
        });
      } else {
        var cols = ch.length <= 1 ? 1 : 2, rows = Math.ceil(ch.length / cols) || 1, cwid = cw / cols, chH = Math.min(300, (bas - yh - 60) / rows);
        ch.forEach(function (c, j) {
          var cx = M + (j % cols) * cwid, cy = yh + Math.floor(j / cols) * chH;
          apparait(ctx, t, 0.2 + j * 0.06, 0.55 + j * 0.06, function () {
            ctx.fillStyle = F.li; ctx.fillRect(cx, cy, cwid - 30, 2);
            var vs = 150; ctx.font = '900 ' + vs + 'px ' + LS; while (ctx.measureText(c.v).width > cwid - 40 && vs > 60) { vs -= 6; ctx.font = '900 ' + vs + 'px ' + LS; }
            ctx.fillStyle = F.ac; ctx.fillText(compte(c.v, kc), cx, cy + 30 + vs * 0.86);
            bloc(ctx, { texte: c.l, x: cx, y: cy + 46 + vs * 0.86, w: cwid - 40, max: 30, min: 22, maxLignes: 2, police: MU, poids: 600, lh: 1.25, fg: F.fg, ac: F.ac });
          });
        });
        if (!ch.length) { ctx.font = '600 32px ' + MU; ctx.fillStyle = F.mu; ctx.fillText('Ajoutez vos chiffres dans l’espace admin.', M, yh + 40); }
      }
      if (texte) apparait(ctx, t, 0.5, 0.9, function () { bloc(ctx, { texte: texte, x: M, y: bas - 60, w: cw, max: 24, min: 18, maxLignes: 2, police: MU, poids: 400, lh: 1.3, fg: F.mu, ac: F.ac }); });
    } else if (type === 'rdv') {
      var yr = 210;
      if (s.surtitre) { apparait(ctx, t, 0, 0.3, function () { surtitre(ctx, s.surtitre, M, yr + 30, F); }); yr += 56; }
      var rr = bloc(ctx, { texte: titre, accent: s.accent, upper: true, x: M, y: yr, w: cw, max: 92, min: 54, maxLignes: 2, police: LS, poids: 900, lh: 0.98, mesure: true }), yq2 = yr;
      apparait(ctx, t, 0.05, 0.4, function () { bloc(ctx, { texte: titre, accent: s.accent, upper: true, x: M, y: yq2, w: cw, max: rr.size, min: rr.size, police: LS, poids: 900, lh: 0.98, fg: F.fg, ac: F.ac }); });
      yr += rr.h + 40;
      var L = (s.rdv || []).filter(function (r) { return r && (r.objet || r.date || r.lieu); }).slice(0, 6), rh = Math.min(170, (bas - yr - (texte ? 70 : 0)) / Math.max(1, L.length));
      L.forEach(function (r, j) {
        var ry = yr + j * rh;
        apparait(ctx, t, 0.2 + j * 0.07, 0.55 + j * 0.07, function () {
          ctx.fillStyle = F.li; ctx.fillRect(M, ry, cw, 2);
          var d = moisDe(r.date);
          ctx.fillStyle = F.ac; ctx.font = '900 ' + Math.round(rh * 0.46) + 'px ' + LS; ctx.textAlign = 'center';
          ctx.fillText(d ? d.j : '—', M + 80, ry + rh * 0.56);
          ctx.font = '700 ' + Math.round(rh * 0.17) + 'px ' + BC; ctx.fillStyle = F.fg; espace(ctx, d ? d.js + ' ' + d.m : String(r.date || ''), M + 80, ry + rh * 0.8, 2, 'center'); ctx.textAlign = 'left';
          bloc(ctx, { texte: r.objet || '', x: M + 200, y: ry + rh * 0.14, w: cw - 200, max: Math.round(rh * 0.24), min: 22, maxLignes: 2, police: LS, poids: 800, lh: 1.05, fg: F.fg, ac: F.ac });
          ctx.font = '400 ' + Math.round(rh * 0.17) + 'px ' + MU; ctx.fillStyle = F.mu;
          var sous = [r.heure, r.lieu].filter(Boolean).join(' · '); while (ctx.measureText(sous).width > cw - 200 && sous.length > 4) sous = sous.slice(0, -2);
          ctx.fillText(sous, M + 200, ry + rh * 0.8);
        });
      });
      if (!L.length) { ctx.font = '600 32px ' + MU; ctx.fillStyle = F.mu; ctx.fillText('Ajoutez vos rendez-vous dans l’espace admin.', M, yr + 40); }
      if (texte) bloc(ctx, { texte: texte, x: M, y: bas - 60, w: cw, max: 26, min: 18, maxLignes: 2, police: MU, poids: 400, lh: 1.3, fg: F.mu, ac: F.ac });
    } else if (type === 'question') {
      var q = remplace(s.question, o), rep = remplace(s.reponse, o), ouH = s.ou ? 100 : 0;
      var rq = bloc(ctx, { texte: q, upper: true, x: M, y: 0, w: cw, max: 98, min: 46, maxLignes: 4, maxH: 400, police: LS, poids: 900, lh: 0.98, mesure: true });
      var dispo = bas - 200 - 160 - rq.h - 88 - ouH;
      var mr = bloc(ctx, { texte: rep, x: M, y: 0, w: cw - 20, max: 44, min: 24, maxH: dispo, police: MU, poids: 400, lh: 1.45, mesure: true });
      var total = 160 + rq.h + 88 + mr.h + ouH, yQ = 200 + Math.max(0, (bas - 200 - total) * 0.42);
      var yq0 = yQ; apparait(ctx, t, 0, 0.3, function () { ctx.font = '900 150px ' + LS; ctx.fillStyle = F.ac; ctx.fillText('Q.', M - 6, yq0 + 120); });
      yQ += 160;
      var yq3 = yQ; apparait(ctx, t, 0.06, 0.4, function () { bloc(ctx, { texte: q, upper: true, x: M, y: yq3, w: cw, max: rq.size, min: rq.size, police: LS, poids: 900, lh: 0.98, fg: F.fg, ac: F.ac }); });
      yQ += rq.h + 36;
      apparait(ctx, t, 0.15, 0.45, function () { ctx.fillStyle = F.ac; ctx.fillRect(M, yq3 + rq.h + 36, 120, 8); });
      yQ += 52;
      var yq4 = yQ; apparait(ctx, t, 0.22, 0.6, function () { bloc(ctx, { texte: rep, x: M, y: yq4, w: cw - 20, max: mr.size, min: mr.size, police: MU, poids: 400, lh: 1.45, fg: F.fg, ac: F.ac }); });
      if (s.ou) apparait(ctx, t, 0.4, 0.8, function () {
        var lab = 'OÙ ? ' + String(s.ou).toUpperCase(); ctx.font = '700 30px ' + BC;
        var tw = espace({ measureText: ctx.measureText.bind(ctx), fillText: function () {} }, lab, 0, 0, 3), by = Math.min(yq4 + mr.h + 40, bas - 64);
        ctx.strokeStyle = F.ac; ctx.lineWidth = 3; ctx.strokeRect(M, by, tw + 44, 62); ctx.fillStyle = F.fg; espace(ctx, lab, M + 22, by + 42, 3);
      });
    } else if (type === 'fin') {
      var yf = 250;
      apparait(ctx, t, 0, 0.3, function () { surtitre(ctx, s.surtitre, M, yf, F); });
      yf += 30;
      var rf = bloc(ctx, { texte: titre, accent: s.accent, upper: true, x: M, y: yf, w: cw, max: 140, min: 64, maxLignes: 3, police: LS, poids: 900, lh: 0.95, mesure: true }), yf1 = yf;
      apparait(ctx, t, 0.08, 0.42, function () { bloc(ctx, { texte: titre, accent: s.accent, upper: true, x: M, y: yf1, w: cw, max: rf.size, min: rf.size, police: LS, poids: 900, lh: 0.95, fg: F.fg, ac: F.ac }); });
      yf += rf.h + 30;
      var rx2 = bloc(ctx, { texte: texte, x: M, y: yf, w: 880, max: 36, min: 24, maxLignes: 4, police: MU, poids: 400, lh: 1.4, mesure: true }), yf2 = yf;
      apparait(ctx, t, 0.2, 0.55, function () { bloc(ctx, { texte: texte, x: M, y: yf2, w: 880, max: rx2.size, min: rx2.size, police: MU, poids: 400, lh: 1.4, fg: F.mu, ac: F.ac }); });
      yf += rx2.h + 50;
      var lignesC = String(remplace(s.contact, o) || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
      var qs = Math.min(330, bas - yf - 20);
      apparait(ctx, t, 0.3, 0.75, function () {
        var okq = s.qr !== false && qs > 150 && qr(ctx, 'https://' + siteDe(o).replace(/^https?:\/\//, ''), M, yf, qs, C.rade, '#FFFFFF');
        var x0 = okq ? M + qs + 50 : M, wl = W - M - x0;
        ctx.font = '700 28px ' + BC; ctx.fillStyle = F.ac; espace(ctx, okq ? 'SCANNEZ-MOI' : 'CONTACT', x0, yf + 30, 4);
        ctx.font = '900 46px ' + LS; ctx.fillStyle = F.fg; var su = siteDe(o).toUpperCase(), fs = 46; while (ctx.measureText(su).width > wl && fs > 22) { fs -= 2; ctx.font = '900 ' + fs + 'px ' + LS; } ctx.fillText(su, x0, yf + 90);
        var ly = yf + 140; lignesC.slice(0, 5).forEach(function (l) { ctx.font = '600 28px ' + MU; ctx.fillStyle = F.fg; var fz = 28; while (ctx.measureText(l).width > wl && fz > 16) { fz -= 1; ctx.font = '600 ' + fz + 'px ' + MU; } ctx.fillText(l, x0, ly); ly += 44; });
      });
    }
    ctx.restore();
  }

  // ------------------------------------------------------------ exports
  function rendu(deck, i, o, type, q) {
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    dessine(c.getContext('2d'), deck, i, Object.assign({}, o, { t: 1 }));
    return new Promise(function (ok, ko) { c.toBlob(function (b) { b ? ok(b) : ko(new Error('Image vide')); }, type || 'image/png', q); });
  }
  function telecharger(blob, nom) {
    var a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = nom; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
  }
  function slug(t) { return String(t || 'diapos').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'diapos'; }
  function nomFichier(deck, i) { return slug(deck.titre) + (i == null ? '' : '-' + (i < 9 ? '0' : '') + (i + 1)); }
  // PDF : une image JPEG par page, page au format 4:5
  function pdf(jpegs) {
    var enc = new TextEncoder(), parts = [], off = 0, xref = [], pw = 540, ph = 675;
    function put(x) { var b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); off += b.length; }
    function obj(n, body, stream) { xref[n] = off; put(n + ' 0 obj\n' + body + '\n'); if (stream) { put('stream\n'); put(stream); put('\nendstream\n'); } put('endobj\n'); }
    var n = jpegs.length, kids = [];
    for (var k = 0; k < n; k++) kids.push((3 + k * 3) + ' 0 R');
    put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + n + ' >>');
    jpegs.forEach(function (j, k) {
      var p = 3 + k * 3, cs = 'q ' + pw + ' 0 0 ' + ph + ' 0 0 cm /Im0 Do Q';
      obj(p, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pw + ' ' + ph + '] /Resources << /XObject << /Im0 ' + (p + 2) + ' 0 R >> >> /Contents ' + (p + 1) + ' 0 R >>');
      obj(p + 1, '<< /Length ' + cs.length + ' >>', enc.encode(cs));
      obj(p + 2, '<< /Type /XObject /Subtype /Image /Width ' + W + ' /Height ' + H + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + j.length + ' >>', j);
    });
    var xo = off, tot = 3 + n * 3, x = 'xref\n0 ' + tot + '\n0000000000 65535 f \n';
    for (var q = 1; q < tot; q++) x += String(xref[q]).padStart(10, '0') + ' 00000 n \n';
    put(x + 'trailer\n<< /Size ' + tot + ' /Root 1 0 R >>\nstartxref\n' + xo + '\n%%EOF');
    return new Blob(parts, { type: 'application/pdf' });
  }
  // ZIP sans compression (les PNG le sont déjà)
  var CRC = (function () { var t = [], c, n, k; for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) {
    var enc = new TextEncoder(), parts = [], central = [], off = 0;
    function u16(v) { return [v & 255, (v >>> 8) & 255]; } function u32(v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; }
    files.forEach(function (f) {
      var nm = enc.encode(f.nom), c = crc32(f.data), sz = f.data.length;
      var h = new Uint8Array([].concat([0x50, 0x4b, 3, 4], u16(20), u16(0), u16(0), u16(0), u16(0x21), u32(c), u32(sz), u32(sz), u16(nm.length), u16(0)));
      parts.push(h, nm, f.data);
      central.push(new Uint8Array([].concat([0x50, 0x4b, 1, 2], u16(20), u16(20), u16(0), u16(0), u16(0), u16(0x21), u32(c), u32(sz), u32(sz), u16(nm.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off))), nm);
      off += h.length + nm.length + sz;
    });
    var cs = central.reduce(function (a, b) { return a + b.length; }, 0);
    var end = new Uint8Array([].concat([0x50, 0x4b, 5, 6], u16(0), u16(0), u16(files.length), u16(files.length), u32(cs), u32(off), u16(0)));
    return new Blob(parts.concat(central, [end]), { type: 'application/zip' });
  }
  function exporter(deck, quoi, o, progres) {
    o = o || {}; progres = progres || function () {};
    return prepare(deck).then(function () {
      var n = (deck.slides || []).length;
      if (quoi === 'png') return rendu(deck, o.n || 0, o).then(function (b) { telecharger(b, nomFichier(deck, o.n || 0) + '.png'); });
      if (quoi === 'zip' || quoi === 'pdf') {
        var out = [], i = 0;
        var suite = function () {
          if (i >= n) return Promise.resolve();
          progres(i + 1, n);
          return rendu(deck, i, o, quoi === 'pdf' ? 'image/jpeg' : 'image/png', 0.93).then(function (b) { return b.arrayBuffer(); }).then(function (buf) { out.push({ nom: nomFichier(deck, i) + '.png', data: new Uint8Array(buf) }); i++; return suite(); });
        };
        return suite().then(function () { if (quoi === 'pdf') telecharger(pdf(out.map(function (f) { return f.data; })), nomFichier(deck) + '.pdf'); else telecharger(zip(out), nomFichier(deck) + '.zip'); });
      }
      if (quoi === 'video') return video(deck, o, progres);
    });
  }
  function dureeDe(s) { return s.type === 'question' ? 6500 : s.type === 'chapitre' || s.type === 'couverture' ? 3800 : 5200; }
  function video(deck, o, progres) {
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    if (!c.captureStream || typeof MediaRecorder === 'undefined') return Promise.reject(new Error('Ce navigateur ne sait pas enregistrer de vidéo. Essayez Chrome, Edge ou Safari récent.'));
    var mime = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].filter(function (m) { try { return MediaRecorder.isTypeSupported(m); } catch (e) { return false; } })[0] || '';
    var ctx = c.getContext('2d'), st = c.captureStream(30), rec = new MediaRecorder(st, mime ? { mimeType: mime, videoBitsPerSecond: 6000000 } : {}), morceaux = [];
    rec.ondataavailable = function (e) { if (e.data && e.data.size) morceaux.push(e.data); };
    var sl = deck.slides || [];
    return new Promise(function (ok, ko) {
      rec.onstop = function () { var type = (mime || 'video/webm').split(';')[0]; telecharger(new Blob(morceaux, { type: type }), nomFichier(deck) + (/mp4/.test(type) ? '.mp4' : '.webm')); ok(); };
      rec.onerror = function (e) { ko(e.error || new Error('Enregistrement impossible')); };
      rec.start(500);
      var i = 0, t0 = performance.now();
      (function tour() {
        var now = performance.now(), d = dureeDe(sl[i] || {}), el = now - t0;
        if (el >= d) { i++; t0 = now; el = 0; if (i >= sl.length) { setTimeout(function () { rec.stop(); }, 200); return; } progres(i + 1, sl.length); }
        dessine(ctx, deck, i, Object.assign({}, o, { t: Math.min(1, el / 1100) }));
        requestAnimationFrame(tour);
      })();
      progres(1, sl.length);
    });
  }

  // ------------------------------------------------------------ styles
  var CSS = '' +
    '.cdp-ov{position:fixed;inset:0;z-index:2147483003;background:#0C1D2A;color:#fff;display:flex;flex-direction:column;font-family:Mulish,Arial,sans-serif;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}' +
    '.cdp-top{display:flex;align-items:center;gap:.8rem;padding:.7rem 1rem .4rem}' +
    '.cdp-t{flex:1;min-width:0;font-family:"League Spartan",Arial,sans-serif;font-weight:900;text-transform:uppercase;font-size:18px;letter-spacing:.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.cdp-t small{display:block;font-family:"Barlow Condensed",Arial,sans-serif;font-weight:700;font-size:12px;letter-spacing:.18em;color:#F2B33D}' +
    '.cdp-b{appearance:none;border:1.5px solid rgba(255,255,255,.35);background:transparent;color:#fff;font:700 14px Mulish,Arial,sans-serif;min-height:42px;padding:.45rem .85rem;cursor:pointer;border-radius:0;display:inline-flex;align-items:center;gap:.4rem;white-space:nowrap}' +
    '.cdp-b:hover,.cdp-b:focus-visible{border-color:#F2B33D;outline:none}.cdp-b.pri{background:#F2B33D;color:#10283A;border-color:#F2B33D}' +
    '.cdp-x{font-size:20px;width:44px;justify-content:center;padding:0}' +
    '.cdp-prog{display:flex;gap:4px;padding:0 1rem .5rem}.cdp-prog i{flex:1;height:3px;background:rgba(255,255,255,.22);position:relative;overflow:hidden}.cdp-prog i b{position:absolute;inset:0;background:#F2B33D;transform-origin:left;transform:scaleX(0)}.cdp-prog i.f b{transform:scaleX(1)}' +
    '.cdp-st{flex:1;min-height:0;position:relative;display:flex;align-items:center;justify-content:center;padding:0 .5rem;touch-action:pan-y}' +
    '.cdp-st canvas{max-width:100%;max-height:100%;aspect-ratio:4/5;height:auto;width:auto;display:block;box-shadow:0 30px 80px -30px rgba(0,0,0,.8);background:#10283A}' +
    '.cdp-nav{position:absolute;top:50%;transform:translateY(-50%);width:52px;height:52px;border-radius:50%;border:0;background:rgba(255,255,255,.12);color:#fff;font-size:24px;cursor:pointer}.cdp-nav:hover{background:#F2B33D;color:#10283A}.cdp-nav.p{left:12px}.cdp-nav.n{right:12px}' +
    '@media (max-width:700px){.cdp-nav{display:none}}' +
    '.cdp-bar{display:flex;flex-wrap:wrap;gap:.45rem;justify-content:center;padding:.6rem .8rem .8rem}' +
    '.cdp-menu{position:absolute;bottom:64px;left:50%;transform:translateX(-50%);background:#10283A;border:1.5px solid #F2B33D;min-width:260px;z-index:3;display:flex;flex-direction:column}.cdp-menu button{appearance:none;background:none;border:0;border-bottom:1px solid rgba(255,255,255,.12);color:#fff;text-align:left;font:600 15px Mulish,Arial,sans-serif;padding:.8rem 1rem;cursor:pointer}.cdp-menu button:hover{background:rgba(242,179,61,.15)}.cdp-menu small{display:block;color:#A9B7C3;font-size:12px;font-weight:400}' +
    '.cdp-som{position:absolute;inset:0 0 0 auto;width:min(420px,100%);background:#10283A;z-index:4;display:flex;flex-direction:column;box-shadow:-20px 0 60px rgba(0,0,0,.5)}' +
    '.cdp-som-h{display:flex;gap:.5rem;padding:1rem;border-bottom:1px solid rgba(255,255,255,.12)}.cdp-som-h input{flex:1;min-height:42px;border:1.5px solid rgba(255,255,255,.35);background:#0C1D2A;color:#fff;padding:0 .8rem;font:500 15px Mulish,Arial,sans-serif;border-radius:0}' +
    '.cdp-som-l{overflow:auto;flex:1}.cdp-som-l button{display:flex;gap:.8rem;width:100%;text-align:left;appearance:none;background:none;border:0;border-bottom:1px solid rgba(255,255,255,.08);color:#fff;padding:.75rem 1rem;cursor:pointer;font:600 15px Mulish,Arial,sans-serif}.cdp-som-l button:hover,.cdp-som-l button[aria-current=true]{background:rgba(242,179,61,.14)}.cdp-som-l b{font-family:"Barlow Condensed",Arial,sans-serif;color:#F2B33D;min-width:2.2em}.cdp-som-l small{display:block;color:#A9B7C3;font-weight:400;font-size:12.5px}' +
    '.cdp-msg{position:absolute;left:50%;bottom:76px;transform:translateX(-50%);background:#F2B33D;color:#10283A;font-weight:800;padding:.6rem 1rem;z-index:5;max-width:90%;text-align:center}' +
    // éditeur de l'admin
    '.cdpa{font-family:Mulish,Arial,sans-serif}.cdpa h3{font-family:"League Spartan",Arial,sans-serif;font-weight:900;text-transform:uppercase;margin:.2rem 0 .4rem;font-size:20px}' +
    '.cdpa-top{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;margin-bottom:1rem}.cdpa-top select{min-height:42px;font:700 15px Mulish,Arial,sans-serif;padding:0 .6rem;border:1.5px solid var(--ink,#10283A);background:var(--surface,#fff);color:var(--ink,#10283A);max-width:100%}' +
    '.cdpa-grid{display:grid;grid-template-columns:180px minmax(0,1fr) minmax(0,420px);gap:1rem;align-items:start}@media (max-width:1100px){.cdpa-grid{grid-template-columns:140px minmax(0,1fr)}.cdpa-prev{grid-column:1/-1;order:-1}}@media (max-width:640px){.cdpa-grid{grid-template-columns:1fr}.cdpa-list{display:flex!important;overflow-x:auto;gap:.5rem}.cdpa-list .cdpa-th{flex:0 0 96px}}' +
    '.cdpa-list{display:flex;flex-direction:column;gap:.5rem;max-height:75vh;overflow:auto;padding-right:4px}' +
    '.cdpa-th{appearance:none;border:2px solid transparent;background:none;padding:0;cursor:pointer;text-align:left;color:inherit;font:600 12px Mulish,Arial,sans-serif}.cdpa-th canvas{width:100%;aspect-ratio:4/5;display:block;background:#10283A}.cdpa-th[aria-current=true]{border-color:#F2B33D}.cdpa-th span{display:block;padding:.2rem .1rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.cdpa-form{display:grid;gap:.6rem}.cdpa-form label{display:grid;gap:.25rem;font-weight:800;font-size:13px}.cdpa-form input,.cdpa-form textarea,.cdpa-form select{font:500 15px Mulish,Arial,sans-serif;padding:.5rem .6rem;border:1.5px solid var(--line,#cdd5dc);background:var(--surface,#fff);color:var(--ink,#10283A);border-radius:0;min-height:40px;width:100%;box-sizing:border-box}.cdpa-form textarea{min-height:90px;resize:vertical}' +
    '.cdpa-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:.5rem}.cdpa-sub{border:1px solid var(--line,#cdd5dc);padding:.6rem;display:grid;gap:.5rem}.cdpa-sub-h{display:flex;justify-content:space-between;align-items:center;font-weight:900;font-size:13px;text-transform:uppercase}' +
    '.cdpa-prev canvas{width:100%;aspect-ratio:4/5;display:block;box-shadow:0 10px 30px -10px rgba(0,0,0,.4)}.cdpa-acts{display:flex;flex-wrap:wrap;gap:.4rem;margin-top:.6rem}' +
    '.cdpa-note{background:rgba(242,179,61,.16);border-left:4px solid #F2B33D;padding:.7rem .9rem;margin-bottom:1rem;font-size:14px;line-height:1.5}.cdpa-help{font-size:12.5px;color:var(--muted,#5e6b78);font-weight:500}';
  function css() { if (!document.getElementById('cdp-css')) { var s = document.createElement('style'); s.id = 'cdp-css'; s.textContent = CSS; document.head.appendChild(s); } }
  function E(tag, p) {
    var e = document.createElement(tag); p = p || {};
    Object.keys(p).forEach(function (k) {
      var v = p[k]; if (v == null || v === false) return;
      if (k === 'text') e.textContent = v; else if (k === 'class') e.className = v; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v); else if (k === 'value') e.value = v; else if (k === 'checked') e.checked = !!v; else e.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) ajoute(e, arguments[i]);
    return e;
  }
  function ajoute(e, c) { if (c == null || c === false) return; if (Array.isArray(c)) { c.forEach(function (x) { ajoute(e, x); }); return; } e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c))); }

  // ------------------------------------------------------------ lecteur
  function deckDe(d) {
    if (d && typeof d === 'object') return d;
    var all = window.CASA_DIAPOS || {}; return all[d] || all.presentation || { titre: 'Diapos', slides: [] };
  }
  function libelle(s, i) { return s.type === 'question' ? s.question : (s.titre || ('Diapo ' + (i + 1))); }
  var V = null;
  function open(opt) {
    opt = opt || {}; css();
    if (V) fermer();
    var deck = deckDe(opt.deck), n = (deck.slides || []).length; if (!n) { if (opt.say) opt.say('Aucune diapo pour l’instant.'); return; }
    var o = { stats: opt.stats || null, site: opt.site || '' };
    var cv = E('canvas', { width: W, height: H, role: 'img', 'aria-live': 'polite' }), ctx = cv.getContext('2d');
    var prog = E('div', { class: 'cdp-prog', 'aria-hidden': 'true' }, deck.slides.map(function () { return E('i', {}, E('b')); }));
    var lab = E('small'), titre = E('div', { class: 'cdp-t' }, lab, deck.titre || 'Diapos');
    var st = E('div', { class: 'cdp-st' }, cv), msgEl = null;
    var playB = E('button', { type: 'button', class: 'cdp-b pri', onclick: function () { lecture(!V.play); } }, '▶ Lecture');
    var ov = E('div', { class: 'cdp-ov', role: 'dialog', 'aria-modal': 'true', 'aria-label': deck.titre || 'Diapos' },
      E('div', { class: 'cdp-top' }, titre, E('button', { type: 'button', class: 'cdp-b cdp-x', 'aria-label': 'Fermer', onclick: fermer }, '✕')),
      prog, st,
      E('div', { class: 'cdp-bar' }, playB,
        E('button', { type: 'button', class: 'cdp-b', onclick: function () { sommaire(); } }, '☰ ' + (deck.slides.some(function (s) { return s.type === 'question'; }) ? 'Toutes les questions' : 'Sommaire')),
        E('button', { type: 'button', class: 'cdp-b', onclick: function (e) { menu(e); } }, '⇩ Télécharger'),
        E('button', { type: 'button', class: 'cdp-b', onclick: partager }, '↗ Partager')));
    st.appendChild(E('button', { type: 'button', class: 'cdp-nav p', 'aria-label': 'Diapo précédente', onclick: function () { aller(V.i - 1); } }, '‹'));
    st.appendChild(E('button', { type: 'button', class: 'cdp-nav n', 'aria-label': 'Diapo suivante', onclick: function () { aller(V.i + 1); } }, '›'));
    document.body.appendChild(ov);
    V = { ov: ov, deck: deck, i: Math.max(0, Math.min(n - 1, (opt.n || 1) - 1)), t0: 0, play: false, raf: 0, hold: 0, o: o, say: opt.say };
    var x0 = null, y0 = null;
    cv.addEventListener('pointerdown', function (e) { x0 = e.clientX; y0 = e.clientY; });
    cv.addEventListener('pointerup', function (e) {
      if (x0 == null) return; var dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { aller(V.i + (dx < 0 ? 1 : -1)); return; }
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) { var r = cv.getBoundingClientRect(); aller(V.i + (e.clientX - r.left < r.width * 0.33 ? -1 : 1)); }
    });
    V.key = function (e) { if (e.key === 'Escape') fermer(); else if (e.key === 'ArrowRight' || e.key === 'PageDown') aller(V.i + 1); else if (e.key === 'ArrowLeft' || e.key === 'PageUp') aller(V.i - 1); else if (e.key === ' ' && e.target === document.body) { e.preventDefault(); lecture(!V.play); } };
    document.addEventListener('keydown', V.key);
    try { document.documentElement.style.overflow = 'hidden'; } catch (e) {}
    function majProg() { Array.prototype.forEach.call(prog.children, function (el, k) { el.className = k < V.i ? 'f' : ''; el.firstChild.style.transform = k < V.i ? 'scaleX(1)' : 'scaleX(0)'; }); lab.textContent = (V.i + 1) + ' / ' + n; cv.setAttribute('aria-label', 'Diapo ' + (V.i + 1) + ' sur ' + n + ' : ' + libelle(deck.slides[V.i], V.i)); }
    function boucle() {
      if (!V) return;
      var el = performance.now() - V.t0, d = dureeDe(deck.slides[V.i]);
      dessine(ctx, deck, V.i, Object.assign({}, o, { t: Math.min(1, el / 1100) }));
      var cur = prog.children[V.i]; if (cur) cur.firstChild.style.transform = 'scaleX(' + (V.play ? Math.min(1, el / d) : 0) + ')';
      if (V.play && el >= d) { if (V.i < n - 1) { aller(V.i + 1); return; } lecture(false); }
      if (el < 1150 || V.play) V.raf = requestAnimationFrame(boucle);
    }
    function aller(k) { if (!V) return; k = Math.max(0, Math.min(n - 1, k)); V.i = k; V.t0 = performance.now(); cancelAnimationFrame(V.raf); majProg(); boucle(); }
    function lecture(on) { V.play = !!on; playB.textContent = on ? '❚❚ Pause' : '▶ Lecture'; if (on && V.i >= n - 1) V.i = 0; aller(V.i); }
    function dire(t, ms) { if (msgEl) msgEl.remove(); msgEl = E('div', { class: 'cdp-msg', role: 'status' }, t); ov.appendChild(msgEl); var m = msgEl; if (ms !== 0) setTimeout(function () { if (m === msgEl) { m.remove(); msgEl = null; } }, ms || 3200); }
    function menu(e) {
      e.stopPropagation(); var old = ov.querySelector('.cdp-menu'); if (old) { old.remove(); return; }
      var lancer = function (quoi, txt) { return function () { m.remove(); dire(txt, 0); exporter(deck, quoi, Object.assign({}, o, { n: V.i }), function (a, b) { dire(txt + ' ' + a + ' / ' + b, 0); }).then(function () { dire('C’est prêt : regardez vos téléchargements.'); }, function (er) { dire((er && er.message) || 'Téléchargement impossible'); }); }; };
      var m = E('div', { class: 'cdp-menu', role: 'menu' },
        E('button', { type: 'button', role: 'menuitem', onclick: lancer('png', 'Préparation de l’image…') }, 'Cette diapo (PNG)', E('small', {}, '1080 × 1350, prête pour Instagram')),
        E('button', { type: 'button', role: 'menuitem', onclick: lancer('zip', 'Diapo') }, 'Toutes les diapos (ZIP de PNG)', E('small', {}, 'Le carrousel complet, une image par diapo')),
        E('button', { type: 'button', role: 'menuitem', onclick: lancer('pdf', 'Page') }, 'Tout en PDF', E('small', {}, 'Pour imprimer ou envoyer par e-mail')),
        E('button', { type: 'button', role: 'menuitem', onclick: lancer('video', 'Enregistrement de la vidéo, diapo') }, 'En vidéo animée', E('small', {}, 'Format 4:5, pour un Reel ou une story (en temps réel)')));
      ov.appendChild(m);
      setTimeout(function () { document.addEventListener('click', function f() { m.remove(); document.removeEventListener('click', f); }); }, 0);
    }
    function partager() {
      var url = location.origin + location.pathname + '?diapos=' + (typeof opt.deck === 'string' ? opt.deck : 'presentation') + '&n=' + (V.i + 1);
      rendu(deck, V.i, o).then(function (b) {
        var f = null; try { f = new File([b], nomFichier(deck, V.i) + '.png', { type: 'image/png' }); } catch (e) {}
        if (f && navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f], title: deck.titre, text: deck.titre + ' · ' + url }).catch(function () {});
        if (navigator.share) return navigator.share({ title: deck.titre, url: url }).catch(function () {});
        try { navigator.clipboard.writeText(url); dire('Lien copié'); } catch (e) { dire(url, 6000); }
      });
    }
    function sommaire() {
      var old = ov.querySelector('.cdp-som'); if (old) { old.remove(); return; }
      var liste = E('div', { class: 'cdp-som-l' }), q = E('input', { type: 'search', placeholder: 'Chercher (compte, prix, club…)', 'aria-label': 'Chercher dans les diapos' });
      var norm = function (x) { return String(x || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); };
      var remplir = function () {
        liste.textContent = ''; var f = norm(q.value).trim(), nb = 0;
        deck.slides.forEach(function (s, k) {
          var hay = norm([s.titre, s.question, s.reponse, s.texte, s.theme, s.rubrique].concat((s.points || []).map(function (p) { return p.t; })).join(' '));
          if (f && hay.indexOf(f) < 0) return; nb++;
          liste.appendChild(E('button', { type: 'button', 'aria-current': String(k === V.i), onclick: function () { pan.remove(); lecture(false); aller(k); } }, E('b', {}, (k < 9 ? '0' : '') + (k + 1)), E('span', {}, remplace(libelle(s, k), o), E('small', {}, s.type === 'question' ? (s.theme || 'FAQ') : (s.rubrique || '')))));
        });
        if (!nb) liste.appendChild(E('p', { style: 'padding:1rem;color:#A9B7C3' }, 'Rien trouvé. Posez votre question à Casa IA ou écrivez-nous depuis Contact.'));
      };
      q.addEventListener('input', remplir);
      var pan = E('div', { class: 'cdp-som', role: 'dialog', 'aria-label': 'Sommaire' }, E('div', { class: 'cdp-som-h' }, q, E('button', { type: 'button', class: 'cdp-b cdp-x', 'aria-label': 'Fermer le sommaire', onclick: function () { pan.remove(); } }, '✕')), liste);
      ov.appendChild(pan); remplir(); setTimeout(function () { try { q.focus(); } catch (e) {} }, 50);
    }
    dessine(ctx, deck, V.i, Object.assign({}, o, { t: 1 })); majProg();
    prepare(deck).then(function () { if (V && V.deck === deck) { aller(V.i); if (opt.lecture) lecture(true); } });
  }
  function fermer() {
    if (!V) return; cancelAnimationFrame(V.raf); document.removeEventListener('keydown', V.key);
    V.ov.remove(); V = null; try { document.documentElement.style.overflow = ''; } catch (e) {}
  }

  // ------------------------------------------------------------ présentations adaptables (modèles par public)
  function modele(pub, stats, pour) {
    var nomPub = (PUBLICS.filter(function (p) { return p[0] === pub; })[0] || ['', 'Votre public'])[1];
    var titre = pour ? 'BE+ × ' + pour : 'BE+ pour les ' + nomPub.toLowerCase();
    var apport = {
      clubs: ['Fiche du club : logo, niveau, stade, staff et bureau, partenaires qui le soutiennent', 'Vestiaire gratuit : planning, présences, fil seniors et jeunes, covoiturage', 'Causeries, Casa Line Up et Banc Tactique pour les coachs', 'Résultats et classements repris des sources officielles', 'Analyse vidéo Pro : IA sur l’appareil, suivi d’un joueur, statistiques de match'],
      associations: ['Un seul endroit pour les horaires, les présences et le covoiturage', 'Les jeunes protégés : prénom et initiale, présences visibles du club et des parents', 'Vos bénévoles deviennent correspondants, avec le badge BE+', 'Vos événements annoncés sur Le Terrain et racontés par la rédaction'],
      entreprises: ['Votre fiche partenaire : adresse, horaires, téléphone, liens suivis', 'Votre espace partenaire : produits, offres, cartes cadeaux, événements, boutons Commander ou Réserver', 'Le mode caisse : la carte BE+ scannée, l’avantage abonné appliqué', 'Votre nom associé aux résultats d’un sport (« Présenté par »)', 'Votre logo sur le mur des partenaires et la page des clubs soutenus'],
      collectivites: ['Couverture de vos événements et captation vidéo', 'Agenda et résultats sur Le Terrain', 'Interviews et contenus pour vos propres canaux', 'Les Échappées : parcours sport, nature et patrimoine, carnet de bord et billetterie des lieux'],
      athletes: ['Un CV sportif dans la charte BE+, certifiable par l’équipe', 'Ma trajectoire : vos matchs, vos chronos, votre forme', 'Des entraînements guidés au poids du corps', 'BE+ Cloud : vos vidéos, photos et documents rangés au même endroit', 'Votre carte joueur dans l’album de votre club'],
      autre: ['Les résultats et l’actualité du sport local', 'Un espace pour chaque club', 'Des outils pour jouer, créer et progresser', 'Gratuit pour commencer, sans store']
    }[pub] || [];
    var offres = {
      clubs: ['Vestiaire, causeries et Casa Line Up : gratuits', 'Club PRO : 12,90 € par mois ou 129 € par an', 'Analyse vidéo Pro : 19,90 € par mois', 'Club PRO + Analyse vidéo : 27,90 € par mois'],
      associations: ['Vestiaire, Club House et discussions : gratuits', 'Club PRO : 12,90 € par mois (message à tout le club, export des présences)', 'Couverture d’un événement : sur devis'],
      entreprises: ['Partenaire Club : 39 € HT par mois', 'Partenaire Or : 99 € HT par mois', 'Partenaire Platinum : 249 € HT par mois', 'Tarif fondateur : −30 % la première année pour les 10 premiers'],
      collectivites: ['Couverture d’événements, captation, interviews : sur devis', 'Partenariat d’une saison : à construire ensemble'],
      athletes: ['Compte, CV et Mon quotidien : gratuits', 'BE+ Jeunes : 2,49 € par mois (moins de 26 ans)', 'BE+ : 4,99 € par mois'],
      autre: ['Le site et l’application : gratuits', 'BE+ : 4,99 € par mois']
    }[pub] || [];
    var nouveautes = {
      clubs: ['Le staff, le bureau et les partenaires sur la fiche du club', 'L’Analyse vidéo Pro avec IA, directement sur l’appareil', 'Le Banc Tactique : vos schémas animés, exportés en vidéo', 'Les partenaires du club annoncés à ses abonnés'],
      associations: ['Les bénévoles, le bureau et le staff présentés sur la fiche', 'Les entreprises qui vous soutiennent, sur votre page', 'Les discussions entre membres : groupes ouverts ou à huis clos', 'Le site en français, en anglais et en italien'],
      entreprises: ['L’espace partenaire : vos fiches publiées après relecture', 'Des boutons d’action : Commander, Réserver, Appeler, Devis', 'Le mode caisse et la carte BE+ à QR vivant', 'Un bilan chaque mois, et les demandes reçues au même endroit'],
      collectivites: ['Les Échappées : parcours, carnet de bord et lieux à visiter', 'Le Direct BE+ pour vos événements', 'La Bibliothèque BE+ : livres numériques', 'Le site en français, en anglais et en italien'],
      athletes: ['Des entraînements guidés et des programmes inclus dans BE+', 'BE+ Cloud : vos vidéos et documents dans Ma trajectoire', 'L’Analyse vidéo Pro avec IA, sur l’appareil', 'Vos points de jeux en cartes joueurs et en cadeaux'],
      autre: ['Ma carte BE+ et les avantages chez les partenaires', 'Les Échappées et la Bibliothèque', 'L’Analyse vidéo Pro avec IA', 'Le site en italien et le bouton Partager']
    }[pub] || [];
    var auj = new Date(), iso = auj.getFullYear() + '-' + String(auj.getMonth() + 1).padStart(2, '0') + '-' + String(auj.getDate()).padStart(2, '0');
    return {
      id: 'p-' + Date.now().toString(36), titre: titre, public: pub, pour: pour || '', date: iso, pied: 'CASABESPORTS.FR',
      slides: [
        { type: 'couverture', fond: 'rade', rubrique: nomPub, surtitre: 'Présentation · ' + nomPub, titre: titre, accent: pour ? pour : nomPub.split(' ')[0], texte: 'Le média du sport du Cotentin et son application, au service de votre projet.', image: 'assets/diapos/accueil.jpg', image2: 'assets/diapos/terrain.jpg' },
        { type: 'points', fond: 'brume', rubrique: 'Qui sommes-nous', surtitre: 'Casa Besports', titre: 'Le sport passe. Les histoires restent.', accent: 'histoires', texte: 'Média sportif indépendant né à Cherbourg en 2024. BE+ est notre signature : le site, l’application et l’abonnement.', points: [{ t: 'Résultats, classements et actualité des clubs de la Manche' }, { t: 'Un espace pour chaque club : le Vestiaire' }, { t: 'La Gazette du Cotentin, 31 pages chaque mois' }] },
        { type: 'points', fond: 'rade', rubrique: nomPub, surtitre: 'Ce que BE+ vous apporte', titre: 'Ce que vous y gagnez', accent: 'gagnez', points: apport.map(function (t) { return { t: t }; }), image: pub === 'entreprises' ? 'assets/diapos/partenaires.jpg' : pub === 'athletes' ? 'assets/diapos/mon-espace.jpg' : 'assets/diapos/clubs.jpg', exemple: pub === 'athletes' },
        { type: 'points', fond: 'herbe', rubrique: nomPub, surtitre: 'Les nouveautés', titre: 'Nouveau sur BE+', accent: 'Nouveau', points: nouveautes.map(function (t) { return { t: t }; }) },
        { type: 'chiffres', fond: 'brume', rubrique: 'En chiffres', surtitre: 'Aujourd’hui sur BE+', titre: 'BE+ en chiffres', accent: 'chiffres', texte: 'Chiffres calculés à partir des données publiées sur le site.', chiffres: [{ auto: 'clubs' }, { auto: 'competitions' }, { auto: 'disciplines' }, { auto: 'partenaires' }] },
        { type: 'rdv', fond: 'rade', rubrique: 'Rendez-vous', surtitre: 'Agenda', titre: 'Nos prochains rendez-vous', accent: 'rendez-vous', rdv: [{ date: iso, heure: '', lieu: '', objet: 'Premier échange' }] },
        { type: 'points', fond: 'brume', rubrique: 'Nos offres', surtitre: 'Tarifs', titre: 'Ce que nous proposons', accent: 'proposons', points: offres.map(function (t) { return { t: t }; }), texte: 'Grille en vigueur, modifiable dans l’espace admin.' },
        { type: 'fin', fond: 'rade', rubrique: 'Contact', surtitre: 'Et maintenant ?', titre: 'Prenons rendez-vous', accent: 'rendez-vous', texte: 'Une question, un projet ? Écrivez-nous ou passez par la page Contact du site.', contact: 'Kader Allou, fondateur\nkader.allou.pro@outlook.fr' }
      ]
    };
  }

  // ------------------------------------------------------------ éditeur (espace administrateur, onglet « Diapos »)
  var PERSO = 'cb-diapos-perso';
  var A = { cur: 'presentation', i: 0, perso: [], loaded: false, sql: false, dirty: false, work: {}, ctx: null, busy: false };
  function persoLocal() { try { var v = JSON.parse(localStorage.getItem(PERSO) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function persoLocalSet(l) { try { localStorage.setItem(PERSO, JSON.stringify(l)); } catch (e) {} }
  function manque(e) { return /diapos_admin|does not exist|schema cache|PGRST20[25]|42P01/i.test(String((e && (e.message || e.code)) || e || '')); }
  function chargerPerso(ctx) {
    if (!ctx.db) { A.sql = true; A.perso = persoLocal(); A.loaded = true; return Promise.resolve(); }
    return ctx.db(function (c) { return c.from('diapos_admin').select('*').order('modifie_le', { ascending: false }); }).then(function (rows) {
      A.sql = false; A.perso = (rows || []).map(function (r) { var d = r.donnees || {}; d.id = r.id; return d; });
      var loc = persoLocal(); if (loc.length) { loc.forEach(function (d) { if (!A.perso.some(function (p) { return p.id === d.id; })) A.perso.push(d); }); }
      A.loaded = true;
    }, function (e) { A.sql = manque(e) || true; A.perso = persoLocal(); A.loaded = true; });
  }
  function deckCourant() {
    if (A.work[A.cur]) return A.work[A.cur];
    var d = A.cur === 'presentation' || A.cur === 'faq' ? clone((window.CASA_DIAPOS || {})[A.cur]) : clone(A.perso.filter(function (p) { return p.id === A.cur; })[0]);
    if (d) { d.slides = d.slides || []; A.work[A.cur] = d; }
    return d;
  }
  function admin(root, ctx) {
    css(); A.ctx = ctx = ctx || {}; root.textContent = '';
    var box = E('div', { class: 'cdpa' }); root.appendChild(box);
    if (!A.loaded) { box.appendChild(E('p', {}, 'Chargement des présentations…')); chargePolices(); chargerPerso(ctx).then(function () { if (root.isConnected) admin(root, ctx); }); return; }
    var toast = ctx.toast || function () {}, stats = ctx.stats ? ctx.stats() : null, o = { stats: stats, site: ctx.site || '' };
    var deck = deckCourant();
    if (!deck) { A.cur = 'presentation'; deck = deckCourant(); }
    var estPublic = A.cur === 'presentation' || A.cur === 'faq';
    A.i = Math.max(0, Math.min((deck.slides.length || 1) - 1, A.i));
    var redraw = function () { admin(root, ctx); };
    // ----- barre du haut
    var sel = E('select', { 'aria-label': 'Présentation à modifier', onchange: function () { if (A.dirty && !confirm('Des modifications ne sont pas enregistrées. Changer quand même ?')) { sel.value = A.cur; return; } A.dirty = false; A.work = {}; A.cur = sel.value; A.i = 0; redraw(); } },
      E('optgroup', { label: 'Publiques (site et application)' }, E('option', { value: 'presentation' }, 'Présentation de l’application'), E('option', { value: 'faq' }, 'FAQ BE+')),
      A.perso.length ? E('optgroup', { label: 'Mes présentations adaptables (privées)' }, A.perso.map(function (p) { return E('option', { value: p.id }, (p.titre || 'Sans titre') + (p.date ? ' · ' + p.date : '')); })) : null);
    sel.value = A.cur;
    var enregistrer = function () {
      if (A.busy) return; A.busy = true;
      var fin = function (msg) { A.busy = false; A.dirty = false; toast(msg); redraw(); }, echec = function (e) { A.busy = false; toast((e && e.message) || 'Enregistrement impossible', true); redraw(); };
      if (estPublic) {
        var all = clone(window.CASA_DIAPOS || {}); all[A.cur] = deck;
        if (!ctx.saveContent) { echec(new Error('Base non configurée')); return; }
        ctx.saveContent('CASA_DIAPOS', all).then(function () { A.work = {}; fin('Publié : visible sur le site et dans l’application'); }, echec);
      } else {
        deck.modifie = new Date().toISOString();
        var l = A.perso.filter(function (p) { return p.id !== deck.id; }); l.unshift(clone(deck)); A.perso = l;
        if (A.sql || !ctx.db) { persoLocalSet(l); fin('Enregistré sur cet appareil'); return; }
        ctx.db(function (c) { return c.from('diapos_admin').upsert({ id: deck.id, titre: deck.titre || '', donnees: deck, modifie_le: deck.modifie }, { onConflict: 'id' }); }).then(function () {
          persoLocalSet(persoLocal().filter(function (p) { return p.id !== deck.id; })); fin('Enregistré dans votre espace (privé)');
        }, function (e) { if (manque(e)) { A.sql = true; persoLocalSet(l); fin('Enregistré sur cet appareil (base pas encore installée)'); } else echec(e); });
      }
    };
    var nouvelle = function () {
      var form = E('div', { class: 'cdpa-sub', style: 'margin-bottom:1rem' });
      var pubSel = E('select', {}, PUBLICS.map(function (p) { return E('option', { value: p[0] }, p[1]); }));
      var pour = E('input', { type: 'text', placeholder: 'Ex. : AS Cherbourg Football, Mairie de…, Boulangerie…' });
      ajoute(form, [E('div', { class: 'cdpa-sub-h' }, 'Nouvelle présentation adaptable'),
        E('div', { class: 'cdpa-form' }, E('label', {}, 'Public visé', pubSel), E('label', {}, 'Pour qui ? (facultatif)', pour)),
        E('p', { class: 'cdpa-help' }, 'Le modèle se remplit avec les vrais chiffres du site, les avantages et les tarifs qui correspondent à ce public. Vous changez ensuite chaque texte, vos chiffres et vos rendez-vous.'),
        E('div', { class: 'cdpa-acts' }, E('button', { type: 'button', class: 'cba-btn pri', onclick: function () {
          var d = modele(pubSel.value, stats, pour.value.trim()); A.perso.unshift(d); A.work = {}; A.work[d.id] = d; A.cur = d.id; A.i = 0; A.dirty = true; redraw(); toast('Présentation créée : pensez à l’enregistrer');
        } }, 'Créer la présentation'), E('button', { type: 'button', class: 'cba-btn', onclick: function () { form.remove(); } }, 'Annuler'))]);
      box.insertBefore(form, box.children[1] || null);
    };
    var supprimer = function () {
      if (!confirm('Supprimer définitivement « ' + (deck.titre || 'cette présentation') + ' » ?')) return;
      var id = deck.id; A.perso = A.perso.filter(function (p) { return p.id !== id; }); persoLocalSet(persoLocal().filter(function (p) { return p.id !== id; }));
      var done = function () { A.cur = 'presentation'; A.work = {}; A.i = 0; A.dirty = false; redraw(); toast('Présentation supprimée'); };
      if (!A.sql && ctx.db) ctx.db(function (c) { return c.from('diapos_admin').delete().eq('id', id); }).then(done, function () { done(); }); else done();
    };
    var dupliquerDeck = function () { var d = clone(deck); d.id = 'p-' + Date.now().toString(36); d.titre = (d.titre || 'Présentation') + ' (copie)'; delete d.sousTitre; A.perso.unshift(d); A.work = {}; A.work[d.id] = d; A.cur = d.id; A.i = 0; A.dirty = true; redraw(); toast('Copie créée dans vos présentations privées : adaptez-la puis enregistrez'); };
    var exp = function (quoi) { toast('Préparation…'); exporter(deck, quoi, Object.assign({}, o, { n: A.i }), function (a, b) { toast('Diapo ' + a + ' / ' + b + '…'); }).then(function () { toast('C’est prêt : regardez vos téléchargements'); }, function (e) { toast((e && e.message) || 'Export impossible', true); }); };
    ajoute(box, E('div', { class: 'cdpa-top' }, sel,
      E('button', { type: 'button', class: 'cba-btn', onclick: nouvelle }, '＋ Nouvelle présentation'),
      E('button', { type: 'button', class: 'cba-btn pri', onclick: enregistrer, disabled: A.busy || null }, A.busy ? 'Enregistrement…' : estPublic ? 'Publier' : 'Enregistrer'),
      E('button', { type: 'button', class: 'cba-btn', onclick: function () { open({ deck: deck, n: A.i + 1, stats: stats, site: ctx.site }); } }, '▶ Présenter'),
      E('button', { type: 'button', class: 'cba-btn', onclick: function () { exp('png'); } }, 'PNG de la diapo'),
      E('button', { type: 'button', class: 'cba-btn', onclick: function () { exp('zip'); } }, 'Toutes (ZIP)'),
      E('button', { type: 'button', class: 'cba-btn', onclick: function () { exp('pdf'); } }, 'PDF'),
      E('button', { type: 'button', class: 'cba-btn', onclick: function () { exp('video'); } }, 'Vidéo'),
      E('button', { type: 'button', class: 'cba-btn', onclick: dupliquerDeck }, 'Dupliquer'),
      estPublic && ctx.resetContent ? E('button', { type: 'button', class: 'cba-btn dan', onclick: function () { if (!confirm('Revenir aux diapos d’origine (fichier contenus/diapos.js) pour la présentation ET la FAQ ?')) return; ctx.resetContent('CASA_DIAPOS').then(function () { A.work = {}; A.dirty = false; redraw(); toast('Diapos d’origine rétablies'); }, function (e) { toast((e && e.message) || 'Erreur', true); }); } }, 'Version d’origine') : null,
      !estPublic ? E('button', { type: 'button', class: 'cba-btn dan', onclick: supprimer }, 'Supprimer') : null));
    if (A.dirty) box.appendChild(E('div', { class: 'cdpa-note' }, 'Modifications non enregistrées : touchez « ' + (estPublic ? 'Publier' : 'Enregistrer') + ' ».'));
    if (!estPublic && A.sql) box.appendChild(E('div', { class: 'cdpa-note' }, E('strong', {}, 'À faire une fois : '), 'pour retrouver vos présentations privées sur tous vos appareils, ouvrez Supabase › SQL Editor › New query, collez le fichier supabase/diapos.sql du dépôt et lancez « Run ». En attendant, elles restent sur cet appareil.'));
    box.appendChild(E('p', { class: 'cdpa-help', style: 'margin:0 0 1rem' }, estPublic ? 'Diapos publiques : visibles sur la page Application, la page Contact et dans le menu Plus. « Publier » met à jour le site et l’application pour tout le monde.' : 'Présentation privée : vous seul la voyez. Adaptez les chiffres, les rendez-vous et les textes au public, puis « Présenter » en rendez-vous ou téléchargez-la.'));
    // ----- champs de la présentation
    var champ = function (obj, k, label, opts) {
      opts = opts || {};
      var inp = opts.area ? E('textarea', { rows: opts.rows || 3 }) : opts.choix ? E('select', {}, opts.choix.map(function (c) { return E('option', { value: c[0] }, c[1]); })) : E('input', { type: opts.type || 'text', placeholder: opts.ph || '' });
      if (opts.type === 'checkbox') inp.checked = obj[k] === true || (opts.defaut === true && obj[k] !== false); else inp.value = obj[k] == null ? (opts.defaut || '') : obj[k];
      var maj = function () { obj[k] = opts.type === 'checkbox' ? inp.checked : inp.value; A.dirty = true; apercu(); };
      inp.addEventListener(opts.type === 'checkbox' || opts.choix ? 'change' : 'input', maj);
      if (opts.choix && opts.refait) inp.addEventListener('change', function () { redraw(); });
      return opts.type === 'checkbox' ? E('label', { style: 'display:flex;gap:.5rem;align-items:center' }, inp, label) : E('label', {}, label, inp, opts.aide ? E('span', { class: 'cdpa-help' }, opts.aide) : null);
    };
    var deckForm = E('div', { class: 'cdpa-row', style: 'margin-bottom:1rem' }, champ(deck, 'titre', 'Titre de la présentation'),
      !estPublic ? champ(deck, 'pour', 'Pour qui') : champ(deck, 'sousTitre', 'Sous-titre'),
      !estPublic ? champ(deck, 'public', 'Public visé', { choix: PUBLICS }) : null,
      !estPublic ? champ(deck, 'date', 'Date', { type: 'date' }) : null,
      champ(deck, 'pied', 'Bas de page', { ph: 'CASABESPORTS.FR' }));
    box.appendChild(deckForm);
    // ----- grille : vignettes, formulaire, aperçu
    var grid = E('div', { class: 'cdpa-grid' }), liste = E('div', { class: 'cdpa-list' }), form = E('div', { class: 'cdpa-form' });
    var pv = E('canvas', { width: W, height: H }), prev = E('div', { class: 'cdpa-prev' }, pv);
    var vignettes = [];
    deck.slides.forEach(function (s, k) {
      var c = E('canvas', { width: 216, height: 270 }); vignettes.push(c);
      var label = (k + 1) + '. ' + remplace(libelle(s, k), o);
      var choix = E('button', { type: 'button', class: 'cdpa-th', 'aria-current': String(k === A.i), onclick: function () { A.i = k; redraw(); } }, c, E('span', {}, label));
      liste.appendChild(ctx.pickButton ? ctx.pickButton(choix, 'diapo', s, label) : choix);
    });
    liste.appendChild(E('button', { type: 'button', class: 'cba-btn', onclick: function () { var s = { type: 'points', titre: 'Nouvelle diapo', points: [{ t: '' }] }; deck.slides.splice(A.i + 1, 0, s); A.i++; A.dirty = true; redraw(); } }, '＋ Diapo'));
    var dessV = function () { vignettes.forEach(function (c, k) { var x = c.getContext('2d'); x.save(); x.scale(216 / W, 270 / H); dessine(x, deck, k, Object.assign({}, o, { t: 1 })); x.restore(); }); };
    var tA = 0;
    function apercu() { clearTimeout(tA); tA = setTimeout(function () { dessine(pv.getContext('2d'), deck, A.i, Object.assign({}, o, { t: 1 })); var c = vignettes[A.i]; if (c) { var x = c.getContext('2d'); x.save(); x.scale(216 / W, 270 / H); dessine(x, deck, A.i, Object.assign({}, o, { t: 1 })); x.restore(); } if (!A.dirtyShown && A.dirty) { A.dirtyShown = true; } }, 120); }
    var s = deck.slides[A.i];
    if (s) {
      var bouge = function (d) { var j = A.i + d; if (j < 0 || j >= deck.slides.length) return; var x = deck.slides.splice(A.i, 1)[0]; deck.slides.splice(j, 0, x); A.i = j; A.dirty = true; redraw(); };
      ajoute(form, [
        E('div', { class: 'cdpa-acts', style: 'margin:0' }, E('strong', { style: 'flex:1;align-self:center' }, 'Diapo ' + (A.i + 1) + ' / ' + deck.slides.length),
          E('button', { type: 'button', class: 'cba-btn', 'aria-label': 'Monter', onclick: function () { bouge(-1); } }, '↑'), E('button', { type: 'button', class: 'cba-btn', 'aria-label': 'Descendre', onclick: function () { bouge(1); } }, '↓'),
          E('button', { type: 'button', class: 'cba-btn', onclick: function () { deck.slides.splice(A.i + 1, 0, clone(s)); A.i++; A.dirty = true; redraw(); } }, 'Dupliquer'),
          E('button', { type: 'button', class: 'cba-btn dan', onclick: function () { if (deck.slides.length < 2 || !confirm('Supprimer cette diapo ?')) return; deck.slides.splice(A.i, 1); A.i = Math.max(0, A.i - 1); A.dirty = true; redraw(); } }, 'Supprimer')),
        E('div', { class: 'cdpa-row' }, champ(s, 'type', 'Modèle', { choix: TYPES, refait: true }), champ(s, 'fond', 'Fond', { choix: [['', 'Automatique'], ['rade', 'Bleu de rade'], ['nuit', 'Nuit'], ['brume', 'Brume (clair)'], ['herbe', 'Vert herbe']] }))
      ]);
      var t = s.type || 'points';
      if (t === 'question') ajoute(form, [champ(s, 'theme', 'Thème (en haut à droite)', { ph: 'Mon compte, Abonnement…' }), champ(s, 'question', 'Question'), champ(s, 'reponse', 'Réponse', { area: true, rows: 5 }), champ(s, 'ou', 'Où le trouver (facultatif)', { ph: 'Mon espace › Abonnement' })]);
      else {
        ajoute(form, [E('div', { class: 'cdpa-row' }, champ(s, 'rubrique', 'Rubrique (en haut à droite)'), t === 'etape' ? champ(s, 'numero', 'Numéro', { ph: '01' }) : null, champ(s, 'surtitre', t === 'etape' ? 'Petit mot au-dessus du numéro' : 'Surtitre')),
          champ(s, 'titre', 'Titre'), champ(s, 'accent', 'Mots du titre en couleur', { aide: 'Recopiez un ou deux mots du titre.' }),
          champ(s, 'texte', t === 'chiffres' ? 'Source des chiffres (en bas)' : 'Texte', { area: true, aide: 'Écrivez {site} pour l’adresse du site.' })]);
      }
      if (t === 'etape' || t === 'points' || t === 'couverture') {
        var imgChamp = function (k, label) {
          var se = E('select', {}, IMAGES.map(function (x) { return E('option', { value: x[0] }, x[1]); }).concat(s[k] && !IMAGES.some(function (x) { return x[0] === s[k]; }) ? [E('option', { value: s[k] }, 'Image envoyée')] : []));
          se.value = s[k] || ''; se.addEventListener('change', function () { s[k] = se.value; A.dirty = true; prepare(deck).then(apercu); });
          var up = E('input', { type: 'file', accept: 'image/*', style: 'display:none', onchange: function () {
            var f = up.files && up.files[0]; if (!f || !ctx.uploadFile) return; toast('Envoi de l’image…');
            ctx.uploadFile(f).then(function (u) { s[k] = u; A.dirty = true; prepare(deck).then(redraw); toast('Image envoyée'); }, function (e) { toast((e && e.message) || 'Envoi impossible', true); });
          } });
          return E('label', {}, label, E('div', { style: 'display:flex;gap:.4rem' }, se, ctx.uploadFile ? E('button', { type: 'button', class: 'cba-btn', onclick: function () { up.click(); } }, 'Envoyer…') : null, up), E('span', { class: 'cdpa-help' }, 'Capture d’écran de téléphone (format portrait) : elle s’affiche dans un téléphone.'));
        };
        ajoute(form, [imgChamp('image', 'Image'), t === 'couverture' ? imgChamp('image2', 'Deuxième image') : null, champ(s, 'exemple', 'Étiquette « Exemple » (capture avec des noms fictifs)', { type: 'checkbox' })]);
      }
      if (t === 'etape' || t === 'points') {
        s.points = s.points || [];
        var sub = E('div', { class: 'cdpa-sub' }, E('div', { class: 'cdpa-sub-h' }, 'Points', E('button', { type: 'button', class: 'cba-btn', onclick: function () { s.points.push({ t: '' }); A.dirty = true; redraw(); } }, '＋')));
        s.points.forEach(function (p, k) { sub.appendChild(E('div', { style: 'display:flex;gap:.4rem' }, champ(p, 't', 'Point ' + (k + 1)), E('button', { type: 'button', class: 'cba-btn dan', 'aria-label': 'Retirer', style: 'align-self:end', onclick: function () { s.points.splice(k, 1); A.dirty = true; redraw(); } }, '✕'))); });
        form.appendChild(sub);
      }
      if (t === 'chiffres') {
        s.chiffres = s.chiffres || [];
        var AUTO = [['', 'Mon chiffre (je l’écris)']].concat(Object.keys(stats || {}).map(function (k) { return [k, 'Auto : ' + stats[k].l + ' (' + stats[k].v + ')']; }));
        var sub2 = E('div', { class: 'cdpa-sub' }, E('div', { class: 'cdpa-sub-h' }, 'Chiffres (4 au plus)', E('button', { type: 'button', class: 'cba-btn', onclick: function () { s.chiffres.push({ v: '', l: '' }); A.dirty = true; redraw(); } }, '＋')),
          E('p', { class: 'cdpa-help', style: 'margin:0' }, 'Les chiffres « Auto » sont calculés en direct à partir du site. Pour les vôtres (abonnés, vues, licenciés…), écrivez seulement des chiffres vérifiés et indiquez leur source dans le texte.'));
        s.chiffres.forEach(function (c, k) { sub2.appendChild(E('div', { class: 'cdpa-row' }, champ(c, 'auto', 'Source', { choix: AUTO, refait: true }), !c.auto ? champ(c, 'v', 'Valeur', { ph: '1 200' }) : null, champ(c, 'l', 'Légende', { ph: c.auto && stats && stats[c.auto] ? stats[c.auto].l : 'abonnés' }), E('button', { type: 'button', class: 'cba-btn dan', style: 'align-self:end', onclick: function () { s.chiffres.splice(k, 1); A.dirty = true; redraw(); } }, 'Retirer'))); });
        sub2.appendChild(champ(s, 'graphique', 'Afficher en barres (graphique)', { type: 'checkbox' }));
        form.appendChild(sub2);
      }
      if (t === 'rdv') {
        s.rdv = s.rdv || [];
        var sub3 = E('div', { class: 'cdpa-sub' }, E('div', { class: 'cdpa-sub-h' }, 'Rendez-vous (6 au plus)', E('button', { type: 'button', class: 'cba-btn', onclick: function () { s.rdv.push({ date: '', heure: '', lieu: '', objet: '' }); A.dirty = true; redraw(); } }, '＋')));
        s.rdv.forEach(function (r, k) { sub3.appendChild(E('div', { class: 'cdpa-row' }, champ(r, 'date', 'Date', { type: 'date' }), champ(r, 'heure', 'Heure', { ph: '18 h 30' }), champ(r, 'objet', 'Objet'), champ(r, 'lieu', 'Lieu'), E('button', { type: 'button', class: 'cba-btn dan', style: 'align-self:end', onclick: function () { s.rdv.splice(k, 1); A.dirty = true; redraw(); } }, 'Retirer'))); });
        form.appendChild(sub3);
      }
      if (t === 'fin') ajoute(form, [champ(s, 'contact', 'Contact (une ligne par information)', { area: true, ph: 'Prénom Nom\nadresse e-mail\ntéléphone' }), champ(s, 'qr', 'QR code vers le site', { type: 'checkbox', defaut: true })]);
      ajoute(form, E('div', { class: 'cdpa-row' }, champ(s, 'citation', 'Citation (facultatif, vérifiée)'), champ(s, 'auteur', 'Auteur de la citation')));
    }
    ajoute(grid, [liste, form, prev]); box.appendChild(grid);
    prepare(deck).then(function () { dessV(); dessine(pv.getContext('2d'), deck, A.i, Object.assign({}, o, { t: 1 })); });
    dessV(); dessine(pv.getContext('2d'), deck, A.i, Object.assign({}, o, { t: 1 }));
  }

  window.CasaDiapos = { open: open, fermer: fermer, admin: admin, dessine: dessine, prepare: prepare, exporter: exporter, modele: modele, W: W, H: H };
})();
