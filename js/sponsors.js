/*
 * Casa Besports — le tableau des partenaires en affiche (page Partenaires › « Exporter le tableau »).
 * Dessine le mur de presse des partenaires : fond bleu nuit, logos passés en blanc et répétés en quinconce avec BE+
 * (même motif que sur la page, js/mur-partenaires.js), puis l'enregistre en PNG, JPEG, PDF ou SVG, ou l'ouvre pour l'imprimer.
 * Aucune bibliothèque : le PDF est écrit à la main (une image JPEG par page), comme pour les causeries.
 * Chargé à la demande (window.CASA_LIBS.sponsors) : window.CasaSponsors.exporter(partenaires, { format, type, say }).
 */
(function () {
  'use strict';

  var NAVY = '#10283a';
  var SPARTAN = "'League Spartan', 'Arial Black', Arial, sans-serif";
  var BARLOW = "'Barlow Condensed', 'Arial Narrow', Arial, sans-serif";

  // Formats d'affiche : taille de l'image (pixels) et de la page PDF (points, 72 par pouce)
  var FORMATS = {
    a3: { nom: 'Affiche A3 (portrait)', w: 2480, h: 3508, pw: 841.89, ph: 1190.55 },
    a3p: { nom: 'Affiche A3 (paysage)', w: 3508, h: 2480, pw: 1190.55, ph: 841.89 },
    ecran: { nom: 'Écran 16:9', w: 3840, h: 2160, pw: 1190.55, ph: 669.68 },
    carre: { nom: 'Carré réseaux', w: 2160, h: 2160, pw: 841.89, ph: 841.89 },
    // le vrai mur de presse à faire imprimer (3 m × 2 m, taille réelle dans le PDF)
    mur: { nom: 'Mur de presse 3 × 2 m', w: 4800, h: 3200, pw: 8503.94, ph: 5669.29, cols: 9, rangs: 9 }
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
  // Le mur de presse : fond bleu nuit, logos en blanc répétés en quinconce avec BE+ (même motif que sur la page, js/mur-partenaires.js).
  // Retourne une liste d'opérations : rect, text, img
  function mise(parts, F, logos, mesure) {
    var W = F.w, H = F.h, ops = [];
    ops.push({ t: 'rect', x: 0, y: 0, w: W, h: H, fill: NAVY });
    var liste = [{ be: true, id: '_be' }].concat(parts.slice().sort(function (a, b) { return NIVEAUX.findIndex(function (n) { return n[0] === niveauDe(a); }) - NIVEAUX.findIndex(function (n) { return n[0] === niveauDe(b); }); }));
    // taille des cases : environ 1/6 de la largeur, proche du rendu de la page
    var cols = F.cols || Math.max(3, Math.round(W / (Math.min(W, H) / (W > H ? 4.2 : 3.4)))), mx = W * 0.02, my = H * 0.025;
    var zw = W - 2 * mx, zh = H - 2 * my, cw = zw / cols, rangs = F.rangs || Math.max(3, Math.round(zh / (cw * 0.62)));
    var cases = window.CasaMur ? window.CasaMur.motif(liste, cols, rangs) : [];
    cases.forEach(function (c) {
      var x = mx + c.x / 100 * zw, y = my + c.y / 100 * zh, w = c.w / 100 * zw, h = c.h / 100 * zh, p = c.item;
      var im = p.be ? logos.be : logos[p.id];
      if (im) {
        var iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, mw = w * (p.be ? 0.44 : 0.66), mh = h * (p.be ? 0.4 : 0.5), k = Math.min(mw / iw, mh / ih);
        ops.push({ t: 'img', im: im, x: x + (w - iw * k) / 2, y: y + (h - ih * k) / 2, w: iw * k, h: ih * k });
      } else if (!p.be) {
        var size = h * 0.2, f = '800 ' + Math.round(size) + 'px ' + SPARTAN;
        ops.push({ t: 'text', x: x + w / 2, y: y + h / 2 + size * 0.35, s: ajuste(String(p.name || '').toUpperCase(), f, w * 0.86, mesure), font: f, size: size, weight: 800, fam: SPARTAN, fill: '#ffffff', align: 'center', ls: size * 0.04 });
      }
    });
    return ops;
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
    d.open(); d.write('<!doctype html><html><head><title>Partenaires Casa Besports</title><style>@page{size:' + (F.pw === F.ph || F.nom.indexOf('A3') < 0 ? 'auto' : 'A3 ' + (paysage ? 'landscape' : 'portrait')) + ';margin:0}html,body{margin:0;height:100%}img{display:block;width:100%;height:100vh;object-fit:contain}</style></head><body><img src="' + url + '"></body></html>'); d.close();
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
      var CM = window.CasaMur, blanc = function (im, garder) { return im && CM ? CM.canvasBlanc(im, garder) : null; };
    return Promise.all([chargeImage('assets/logo-be-transparent.svg').then(function (im) { logos.be = blanc(im, true); })].concat(parts.map(function (p) { return (CM && CM.chargeLisible ? CM.chargeLisible(p.murImage || p.logo, CM.pixelsLisibles) : chargeImage(p.murImage || p.logo)).then(function (im) { logos[p.id] = blanc(im, !!p.murImage); }); })));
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
