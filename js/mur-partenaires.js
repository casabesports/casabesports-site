/*
 * Casa Besports — le mur des partenaires (page Partenaires), façon mur de presse d'une signature de contrat.
 * Fond bleu nuit, logos en blanc répétés en quinconce sur toute la surface, signature BE+ (BE blanc, + or).
 *
 * window.CasaMur.blanc(src, quandPret) : le logo passé en blanc (data URL PNG), ou null tant qu'il n'est pas prêt.
 *   Le fond du logo est retiré tout seul (blanc, noir ou coloré), le reste devient blanc, puis l'image est recadrée.
 *   Un logo déjà blanc sur fond transparent (champ « murImage » de l'admin) est gardé tel quel.
 * window.CasaMur.canvasBlanc(image) : la même chose sur une image déjà chargée (pour l'export en affiche, js/sponsors.js).
 * window.CasaMur.motif(liste, colonnes, rangs) : la place de chaque logo dans le motif en quinconce.
 * Un logo venant d'un autre site qui interdit la lecture de ses pixels est relu par le site (/api/logo, functions/api/logo.js).
 * Chaque partenaire ajouté dans l'admin (Contenus du site › Partenaires) entre donc tout seul dans le motif.
 */
(function () {
  'use strict';

  var cache = {}, attente = {};

  function lum(r, g, b) { return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; }

  // Image → canvas blanc sur transparent, recadré au plus près du logo
  function canvasBlanc(im, garder) {
    var iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    if (!iw || !ih) return null;
    var k = Math.min(1, 900 / Math.max(iw, ih)), w = Math.max(1, Math.round(iw * k)), h = Math.max(1, Math.round(ih * k));
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(im, 0, 0, w, h);
    var d;
    try { d = x.getImageData(0, 0, w, h); } catch (e) { return null; } // image d'un autre site sans autorisation
    var p = d.data, i;
    if (garder) {
      // « logo déjà blanc » fourni dans l'admin : gardé tel quel seulement s'il est vraiment clair sur fond transparent ;
      // sinon (logo en couleur ou sur fond plein) il est passé en blanc comme les autres, pour rester visible sur le bleu nuit.
      var nc = 0, sc = 0, opaques = 0;
      for (i = 0; i < p.length; i += 16) { if (p[i + 3] > 128) { nc++; sc += lum(p[i], p[i + 1], p[i + 2]); } }
      for (i = 0; i < p.length; i += 4) if (p[i + 3] > 200) opaques++;
      if (!nc || sc / nc < 0.62 || opaques / (p.length / 4) > 0.92) garder = false;
    }
    if (!garder) {
      // 1. le fond : les pixels du bord. Opaques → fond plein (on prend sa couleur) ; transparents → fond deviné
      var bord = 0, plein = 0, sr = 0, sg = 0, sb = 0;
      var lit = function (xx, yy) { var j = (yy * w + xx) * 4; bord++; if (p[j + 3] > 200) { plein++; sr += p[j]; sg += p[j + 1]; sb += p[j + 2]; } };
      for (var xx = 0; xx < w; xx += 2) { lit(xx, 0); lit(xx, h - 1); }
      for (var yy = 0; yy < h; yy += 2) { lit(0, yy); lit(w - 1, yy); }
      var fondLum;
      if (plein / bord > 0.6) fondLum = lum(sr / plein, sg / plein, sb / plein);
      else {
        // fond transparent : un logo surtout clair est fait pour un fond sombre, sinon pour un fond clair
        var n = 0, s = 0;
        for (i = 0; i < p.length; i += 16) if (p[i + 3] > 128) { n++; s += lum(p[i], p[i + 1], p[i + 2]); }
        fondLum = n && s / n > 0.62 ? 0 : 1;
      }
      // 2. chaque pixel devient blanc, plus ou moins couvrant selon son écart avec le fond
      for (i = 0; i < p.length; i += 4) {
        var ecart = Math.abs(lum(p[i], p[i + 1], p[i + 2]) - fondLum);
        var a = (p[i + 3] / 255) * Math.max(0, Math.min(1, (ecart - 0.16) / 0.3));
        p[i] = p[i + 1] = p[i + 2] = 255; p[i + 3] = Math.round(a * 255);
      }
    }
    // 3. recadrage sur le logo
    var x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (var yy2 = 0; yy2 < h; yy2++) for (var xx2 = 0; xx2 < w; xx2++) if (p[(yy2 * w + xx2) * 4 + 3] > 24) { if (xx2 < x0) x0 = xx2; if (xx2 > x1) x1 = xx2; if (yy2 < y0) y0 = yy2; if (yy2 > y1) y1 = yy2; }
    if (x1 < 0) return null;
    x.putImageData(d, 0, 0);
    var cw = x1 - x0 + 1, ch = y1 - y0 + 1, out = document.createElement('canvas');
    out.width = cw; out.height = ch;
    out.getContext('2d').drawImage(c, x0, y0, cw, ch, 0, 0, cw, ch);
    return out;
  }

  function charge(src) {
    return new Promise(function (ok) {
      var im = new Image();
      if (/^https?:/i.test(src) && src.indexOf(location.origin) !== 0) im.crossOrigin = 'anonymous';
      im.onload = function () { ok(im); };
      im.onerror = function () { ok(null); };
      im.src = src;
    });
  }
  // Logo d'un autre site : la plupart (Wix, Google, sites de commerçants…) interdisent de lire leurs pixels depuis notre adresse,
  // ce qui empêche de passer le logo en blanc. On le relit alors depuis le site lui-même (fonction functions/api/logo.js).
  function externe(src) { return /^https?:/i.test(src) && src.indexOf(location.origin) !== 0; }
  function viaSite(src) { return '/api/logo?u=' + encodeURIComponent(src); }
  // Charge l'image de façon à pouvoir lire ses pixels : directement, sinon par le site. lisible(im) dit si c'est bon.
  function chargeLisible(src, lisible) {
    return charge(src).then(function (im) {
      if (im && (!lisible || lisible(im))) return im;
      if (!externe(src)) return im;
      return charge(viaSite(src)).then(function (im2) { return im2 || im; });
    });
  }
  function pixelsLisibles(im) {
    try { var c = document.createElement('canvas'); c.width = c.height = 1; var x = c.getContext('2d'); x.drawImage(im, 0, 0, 1, 1); x.getImageData(0, 0, 1, 1); return true; } catch (e) { return false; }
  }

  // src → data URL du logo en blanc. quandPret() est appelé une fois la conversion faite (pour redessiner la page).
  function blanc(src, quandPret, garder) {
    if (!src) return null;
    var cle = (garder ? '=' : '') + src;
    if (cle in cache) return cache[cle];
    if (!attente[cle]) {
      attente[cle] = [];
      chargeLisible(src, pixelsLisibles).then(function (im) {
        var c = im ? canvasBlanc(im, garder) : null, url = null;
        try { url = c ? c.toDataURL('image/png') : null; } catch (e) { url = null; }
        cache[cle] = url || false; // false : pas de version blanche possible → le nom s'affiche en lettres blanches
        var fs = attente[cle]; delete attente[cle];
        fs.forEach(function (f) { try { f(); } catch (e) {} });
      });
    }
    if (quandPret && attente[cle].indexOf(quandPret) < 0) attente[cle].push(quandPret);
    return null;
  }

  // Le motif en quinconce : rangs pairs = « colonnes » logos, rangs impairs = un logo de moins, décalés d'une demi-case.
  // L'ordre tourne d'un rang à l'autre, pour que deux logos voisins (même en diagonale) ne soient jamais identiques.
  function motif(liste, colonnes, rangs) {
    var n = liste.length, out = [];
    if (!n) return out;
    // Chaque partenaire passe une fois avant la première répétition, même sur mobile.
    while (rangs * colonnes - Math.floor(rangs / 2) < n) rangs++;
    var cw = 100 / colonnes, rh = 100 / rangs, k = 0;
    for (var r = 0; r < rangs; r++) {
      var impair = r % 2 === 1, nb = impair ? colonnes - 1 : colonnes;
      for (var c = 0; c < nb; c++) {
        // Les petites listes gardent le motif en triangle.
        var idx = n > colonnes ? k % n : (((2 * c + (impair ? 1 : 0) + 3 * r) / 2) % n + n) % n;
        out.push({ item: liste[idx], x: (c + (impair ? 0.5 : 0)) * cw, y: r * rh, w: cw, h: rh, n: k++ });
      }
    }
    return out;
  }

  window.CasaMur = { blanc: blanc, canvasBlanc: canvasBlanc, motif: motif, chargeLisible: chargeLisible, pixelsLisibles: pixelsLisibles };
})();
