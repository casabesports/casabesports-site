/*
 * Casa Besports — le tableau des partenaires en affiche (page Partenaires › « Exporter le tableau »).
 * Dessine tous les logos des partenaires sur un grand fond blanc, rangés par niveau (Platinum, Or, Club),
 * puis l'enregistre en PNG, JPEG, PDF ou SVG, ou l'ouvre pour l'imprimer.
 * Aucune bibliothèque : le PDF est écrit à la main (une image JPEG par page), comme pour les causeries.
 * Chargé à la demande (window.CASA_LIBS.sponsors) : window.CasaSponsors.exporter(partenaires, { format, type, say }).
 */
(function () {
  'use strict';

  var NAVY = '#10283a', GOLD = '#e8a830', INK = '#10283a', MUTED = '#5e6b78', LINE = '#e3e6ea';
  var TITRE = 'Ils font briller le sport du Cotentin';
  var SPARTAN = "'League Spartan', 'Arial Black', Arial, sans-serif";
  var BARLOW = "'Barlow Condensed', 'Arial Narrow', Arial, sans-serif";

  // Formats d'affiche : taille de l'image (pixels) et de la page PDF (points, 72 par pouce)
  var FORMATS = {
    a3: { nom: 'Affiche A3 (portrait)', w: 2480, h: 3508, pw: 841.89, ph: 1190.55 },
    a3p: { nom: 'Affiche A3 (paysage)', w: 3508, h: 2480, pw: 1190.55, ph: 841.89 },
    ecran: { nom: 'Écran 16:9', w: 3840, h: 2160, pw: 1190.55, ph: 669.68 },
    carre: { nom: 'Carré réseaux', w: 2160, h: 2160, pw: 841.89, ph: 841.89 }
  };
  var NIVEAUX = [['Platinum', 'Partenaire Platinum', 'Partenaires Platinum', 1], ['Or', 'Partenaire Or', 'Partenaires Or', 0.72], ['Club', 'Partenaire Club', 'Partenaires Club', 0.52]];

  function niveauDe(p) { return NIVEAUX.some(function (n) { return n[0] === p.tier; }) ? p.tier : 'Club'; }

  // ------------------------------------------------------------ images
  function chargeImage(src) {
    return new Promise(function (ok) {
      if (!src) return ok(null);
      var im = new Image();
      if (/^https?:/i.test(src) && src.indexOf(location.origin) !== 0) im.crossOrigin = 'anonymous';
      im.onload = function () { ok(im); };
      im.onerror = function () { ok(null); };
      im.src = src;
    });
  }
  function enDataUrl(im) {
    if (!im) return null;
    try { var c = document.createElement('canvas'); c.width = im.naturalWidth || im.width; c.height = im.naturalHeight || im.height; c.getContext('2d').drawImage(im, 0, 0); return c.toDataURL('image/png'); } catch (e) { return null; }
  }
  function polices() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all(['900 80px "League Spartan"', '700 40px "League Spartan"', '700 40px "Barlow Condensed"'].map(function (f) { return document.fonts.load(f).catch(function () {}); })).then(function () {}, function () {});
  }

  // ------------------------------------------------------------ mise en page (commune au dessin et au SVG)
  // Retourne une liste d'opérations : rect, text, img, line
  function mise(parts, F, logos, mesure) {
    var W = F.w, H = F.h, U = Math.min(W, H) / 100, M = 6 * U, CW = W - 2 * M, ops = [];
    ops.push({ t: 'rect', x: 0, y: 0, w: W, h: H, fill: '#ffffff' });
    // bandeau du haut
    var bandeH = 3.2 * U;
    ops.push({ t: 'rect', x: 0, y: 0, w: W, h: bandeH * 0.35, fill: NAVY });
    var y = M + 1.5 * U;
    var ebF = '700 ' + Math.round(2.3 * U) + 'px ' + BARLOW;
    ops.push({ t: 'rect', x: M, y: y - 1.0 * U, w: 4 * U, h: 0.35 * U, fill: GOLD });
    ops.push({ t: 'text', x: M + 5.2 * U, y: y, s: 'NOS PARTENAIRES', font: ebF, size: 2.3 * U, weight: 700, fam: BARLOW, fill: GOLD, ls: 0.3 * U });
    // logo BE+ en haut à droite
    var beH = 6.5 * U, beW = beH * 300 / 179;
    if (logos.be) ops.push({ t: 'img', im: logos.be, x: W - M - beW, y: M - 1.2 * U, w: beW, h: beH });
    // titre en capitales, sur une ou deux lignes
    var tSize = (W > H ? 6.6 : 7.4) * U, tF = '900 ' + Math.round(tSize) + 'px ' + SPARTAN;
    var lignes = coupe(TITRE.toUpperCase(), tF, CW - beW - 2 * U, mesure);
    y += 2.5 * U + tSize * 0.85;
    lignes.forEach(function (l, i) { ops.push({ t: 'text', x: M, y: y + i * tSize * 0.98, s: l, font: tF, size: tSize, weight: 900, fam: SPARTAN, fill: INK, ls: -0.02 * tSize }); });
    y += (lignes.length - 1) * tSize * 0.98 + 2.6 * U;
    var sousF = '500 ' + Math.round(2.4 * U) + 'px ' + SPARTAN;
    ops.push({ t: 'text', x: M, y: y + 1.6 * U, s: 'Les entreprises qui soutiennent Casa Besports et le sport du Cotentin', font: sousF, size: 2.4 * U, weight: 500, fam: SPARTAN, fill: MUTED });
    y += 5.5 * U;

    // pied de page
    var piedH = 7 * U, bas = H - M - piedH;
    // zone des logos : de y à bas
    var groupes = NIVEAUX.map(function (n) { return { n: n, items: parts.filter(function (p) { return niveauDe(p) === n[0]; }) }; }).filter(function (g) { return g.items.length; });
    var GAP = 2.2 * U, LAB = 4.2 * U, ratio = 0.62;
    function hauteur(k) {
      var h = 0;
      groupes.forEach(function (g) {
        var bw = Math.min(CW, CW * (W > H ? 0.3 : 0.44) * g.n[3] * k), par = Math.max(1, Math.floor((CW + GAP) / (bw + GAP))), rangs = Math.ceil(g.items.length / par);
        g.bw = bw; g.par = par; g.rangs = rangs;
        h += LAB + rangs * bw * ratio + (rangs - 1) * GAP + 3.2 * U;
      });
      return h;
    }
    var dispo = bas - y, k = 1.6;
    while (k > 0.2 && hauteur(k) > dispo) k -= 0.02;
    var total = hauteur(k);
    y += Math.max(0, (dispo - total) / 2);
    groupes.forEach(function (g) {
      var labF = '700 ' + Math.round(2.1 * U) + 'px ' + BARLOW, lab = (g.items.length > 1 ? g.n[2] : g.n[1]).toUpperCase();
      var lw = mesure(lab, labF) + 0.25 * U * lab.length, lx = (W - lw) / 2;
      ops.push({ t: 'rect', x: lx - 6 * U, y: y + 1.3 * U, w: 4.4 * U, h: 0.25 * U, fill: g.n[0] === 'Platinum' ? GOLD : '#c2c8cf' });
      ops.push({ t: 'rect', x: lx + lw + 1.6 * U, y: y + 1.3 * U, w: 4.4 * U, h: 0.25 * U, fill: g.n[0] === 'Platinum' ? GOLD : '#c2c8cf' });
      ops.push({ t: 'text', x: lx, y: y + 2.1 * U, s: lab, font: labF, size: 2.1 * U, weight: 700, fam: BARLOW, fill: MUTED, ls: 0.25 * U });
      y += LAB;
      var bw = g.bw, bh = bw * ratio;
      for (var r = 0; r < g.rangs; r++) {
        var ligne = g.items.slice(r * g.par, (r + 1) * g.par), lwid = ligne.length * bw + (ligne.length - 1) * GAP, x0 = (W - lwid) / 2;
        ligne.forEach(function (p, i) { tuile(ops, p, logos[p.id], x0 + i * (bw + GAP), y, bw, bh, U, mesure); });
        y += bh + (r < g.rangs - 1 ? GAP : 0);
      }
      y += 3.2 * U;
    });

    // pied : liseré or + signature
    ops.push({ t: 'rect', x: M, y: H - M - 3.4 * U, w: CW, h: 0.2 * U, fill: LINE });
    var pF = '700 ' + Math.round(2 * U) + 'px ' + BARLOW;
    ops.push({ t: 'text', x: M, y: H - M, s: 'CASA BESPORTS · LE SPORT DU COTENTIN', font: pF, size: 2 * U, weight: 700, fam: BARLOW, fill: INK, ls: 0.22 * U });
    var droite = 'PARTENAIRES ' + new Date().getFullYear();
    ops.push({ t: 'text', x: W - M, y: H - M, s: droite, font: pF, size: 2 * U, weight: 700, fam: BARLOW, fill: GOLD, ls: 0.22 * U, align: 'right' });
    ops.push({ t: 'rect', x: 0, y: H - bandeH * 0.35, w: W, h: bandeH * 0.35, fill: NAVY });
    return ops;
  }

  function tuile(ops, p, im, x, y, w, h, U, mesure) {
    var fond = p.logoFond || '#ffffff';
    ops.push({ t: 'rect', x: x, y: y, w: w, h: h, fill: fond, stroke: '#dfe3e8', sw: Math.max(2, 0.18 * U) });
    if (im) {
      var pad = (fond.toLowerCase() === '#ffffff' ? 0.1 : 0.04), iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
      var bw = w * (1 - 2 * pad), bh = h * (1 - 2 * pad), s = Math.min(bw / iw, bh / ih), dw = iw * s, dh = ih * s;
      ops.push({ t: 'img', im: im, x: x + (w - dw) / 2, y: y + (h - dh) / 2, w: dw, h: dh });
    } else {
      // pas de logo : la lettre et le nom
      var c = Math.min(w, h) * 0.42;
      ops.push({ t: 'rect', x: x + (w - c) / 2, y: y + h * 0.14, w: c, h: c, fill: p.color || NAVY });
      ops.push({ t: 'text', x: x + w / 2, y: y + h * 0.14 + c * 0.72, s: (p.mono || (p.name || '?')[0]).toUpperCase(), font: '900 ' + Math.round(c * 0.6) + 'px ' + SPARTAN, size: c * 0.6, weight: 900, fam: SPARTAN, fill: '#ffffff', align: 'center' });
      var nF = '800 ' + Math.round(h * 0.13) + 'px ' + SPARTAN;
      ops.push({ t: 'text', x: x + w / 2, y: y + h * 0.86, s: ajuste(p.name || '', nF, w * 0.9, mesure), font: nF, size: h * 0.13, weight: 800, fam: SPARTAN, fill: INK, align: 'center' });
    }
  }

  function coupe(txt, font, max, mesure) {
    var mots = txt.split(' '), out = [], cur = '';
    mots.forEach(function (m) { var t = cur ? cur + ' ' + m : m; if (cur && mesure(t, font) > max) { out.push(cur); cur = m; } else cur = t; });
    if (cur) out.push(cur);
    return out;
  }
  function ajuste(txt, font, max, mesure) { var t = txt; while (t.length > 3 && mesure(t, font) > max) t = t.slice(0, -2) + '…'; return t; }

  // ------------------------------------------------------------ rendus
  function dessine(ops, F) {
    var c = document.createElement('canvas'); c.width = F.w; c.height = F.h;
    var x = c.getContext('2d'); x.textBaseline = 'alphabetic'; x.imageSmoothingQuality = 'high';
    ops.forEach(function (o) {
      if (o.t === 'rect') { x.fillStyle = o.fill; x.fillRect(o.x, o.y, o.w, o.h); if (o.stroke) { x.strokeStyle = o.stroke; x.lineWidth = o.sw; x.strokeRect(o.x + o.sw / 2, o.y + o.sw / 2, o.w - o.sw, o.h - o.sw); } }
      else if (o.t === 'img') { try { x.drawImage(o.im, o.x, o.y, o.w, o.h); } catch (e) {} }
      else if (o.t === 'text') {
        x.font = o.font; x.fillStyle = o.fill; x.textAlign = o.align || 'left';
        if ('letterSpacing' in x) x.letterSpacing = (o.ls || 0) + 'px';
        x.fillText(o.s, o.x, o.y);
        if ('letterSpacing' in x) x.letterSpacing = '0px';
      }
    });
    return c;
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function svgDe(ops, F) {
    var r = function (n) { return Math.round(n * 10) / 10; };
    var out = ['<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="' + F.w + '" height="' + F.h + '" viewBox="0 0 ' + F.w + ' ' + F.h + '">\n<title>Partenaires Casa Besports</title>'];
    var cache = new Map();
    ops.forEach(function (o) {
      if (o.t === 'rect') out.push('<rect x="' + r(o.x) + '" y="' + r(o.y) + '" width="' + r(o.w) + '" height="' + r(o.h) + '" fill="' + o.fill + '"' + (o.stroke ? ' stroke="' + o.stroke + '" stroke-width="' + r(o.sw) + '"' : '') + '/>');
      else if (o.t === 'img') { if (!cache.has(o.im)) cache.set(o.im, enDataUrl(o.im)); var d = cache.get(o.im); if (d) out.push('<image x="' + r(o.x) + '" y="' + r(o.y) + '" width="' + r(o.w) + '" height="' + r(o.h) + '" preserveAspectRatio="xMidYMid meet" href="' + d + '" xlink:href="' + d + '"/>'); }
      else if (o.t === 'text') out.push('<text x="' + r(o.x) + '" y="' + r(o.y) + '" font-family="' + esc(o.fam) + '" font-size="' + r(o.size) + '" font-weight="' + o.weight + '" fill="' + o.fill + '"' + (o.ls ? ' letter-spacing="' + r(o.ls) + '"' : '') + (o.align === 'center' ? ' text-anchor="middle"' : o.align === 'right' ? ' text-anchor="end"' : '') + '>' + esc(o.s) + '</text>');
    });
    out.push('</svg>\n');
    return new Blob([out.join('\n')], { type: 'image/svg+xml' });
  }
  // PDF d'une page : l'affiche en JPEG haute qualité, à la taille réelle du format
  function pdfDe(jpg, w, h, pw, ph) {
    var enc = function (t) { var a = new Uint8Array(t.length); for (var i = 0; i < t.length; i++) a[i] = t.charCodeAt(i) & 255; return a; };
    var parts = [], off = 0, xref = [];
    function put(x) { var a = typeof x === 'string' ? enc(x) : x; parts.push(a); off += a.length; }
    function obj(k, body) { xref[k] = off; put(k + ' 0 obj\n'); body.forEach(put); put('\nendobj\n'); }
    var cs = 'q ' + pw + ' 0 0 ' + ph + ' 0 0 cm /Im0 Do Q';
    put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    obj(1, ['<< /Type /Catalog /Pages 2 0 R >>']);
    obj(2, ['<< /Type /Pages /Kids [3 0 R] /Count 1 >>']);
    obj(3, ['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pw + ' ' + ph + '] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>']);
    obj(4, ['<< /Type /XObject /Subtype /Image /Width ' + w + ' /Height ' + h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpg.length + ' >>\nstream\n', jpg, '\nendstream']);
    obj(5, ['<< /Length ' + cs.length + ' >>\nstream\n' + cs + '\nendstream']);
    obj(6, ['<< /Title (Partenaires Casa Besports) /Producer (Casa Besports) >>']);
    var xo = off; put('xref\n0 7\n0000000000 65535 f \n'); for (var k = 1; k <= 6; k++) put(('0000000000' + xref[k]).slice(-10) + ' 00000 n \n');
    put('trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n' + xo + '\n%%EOF');
    return new Blob(parts, { type: 'application/pdf' });
  }
  function versBlob(c, type, q) { return new Promise(function (ok, ko) { c.toBlob(function (b) { b ? ok(b) : ko(new Error('Image vide')); }, type, q); }); }

  function telecharger(blob, nom) {
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = nom; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }
  function imprimer(c, F) {
    var url = c.toDataURL('image/jpeg', 0.92), fr = document.createElement('iframe');
    fr.setAttribute('aria-hidden', 'true'); fr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.appendChild(fr);
    var d = fr.contentWindow.document, paysage = F.w > F.h;
    d.open(); d.write('<!doctype html><html><head><title>Partenaires Casa Besports</title><style>@page{size:' + (F.pw === F.ph ? 'auto' : 'A3 ' + (paysage ? 'landscape' : 'portrait')) + ';margin:0}html,body{margin:0;height:100%}img{display:block;width:100%;height:100vh;object-fit:contain}</style></head><body><img src="' + url + '"></body></html>'); d.close();
    var im = d.querySelector('img');
    var go = function () { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) {} setTimeout(function () { fr.remove(); }, 60000); };
    if (im.complete) setTimeout(go, 50); else im.onload = go;
  }

  // ------------------------------------------------------------ point d'entrée
  function exporter(partenaires, o) {
    o = o || {};
    var say = o.say || function () {};
    var F = FORMATS[o.format] || FORMATS.a3, type = o.type || 'png';
    var parts = (partenaires || []).filter(function (p) { return p && p.name; });
    if (!parts.length) { say('Aucun partenaire à afficher.'); return Promise.resolve(); }
    var mc = document.createElement('canvas').getContext('2d');
    var mesure = function (t, f) { mc.font = f; return mc.measureText(t).width; };
    var logos = {};
    return polices().then(function () {
      return Promise.all([chargeImage('assets/logo-be.svg').then(function (im) { logos.be = im; })].concat(parts.map(function (p) { return chargeImage(p.logo).then(function (im) { logos[p.id] = im; }); })));
    }).then(function () {
      var ops = mise(parts, F, logos, mesure), nom = 'partenaires-casa-besports-' + o.format;
      if (type === 'svg') { telecharger(svgDe(ops, F), nom + '.svg'); return; }
      var c = dessine(ops, F);
      if (type === 'print') { imprimer(c, F); return; }
      if (type === 'png') return versBlob(c, 'image/png').then(function (b) { telecharger(b, nom + '.png'); });
      if (type === 'jpg') return versBlob(c, 'image/jpeg', 0.94).then(function (b) { telecharger(b, nom + '.jpg'); });
      if (type === 'pdf') return versBlob(c, 'image/jpeg', 0.95).then(function (b) { return b.arrayBuffer(); }).then(function (buf) { telecharger(pdfDe(new Uint8Array(buf), F.w, F.h, F.pw, F.ph), nom + '.pdf'); });
    }).then(function () { say(type === 'print' ? 'Affiche prête à imprimer.' : 'Affiche enregistrée.'); }, function (e) { say('Export impossible : ' + ((e && e.message) || e)); });
  }

  window.CasaSponsors = { exporter: exporter, formats: FORMATS, _mise: mise };
})();
