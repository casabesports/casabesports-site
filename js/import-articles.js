/*
 * Casa Besports : importer des articles complets dans Actualités (Espace admin › Articles › « ⇪ Importer »).
 *
 * Un fichier, un lien ou un texte collé devient un article prêt à relire : titre, chapeau, discipline, date,
 * photo de une, texte avec intertitres, citations et listes, photos à leur place, graphiques et tableaux.
 * Tout se passe dans le navigateur, gratuitement :
 *  - Word (.docx) : texte, styles (titre, intertitres, citations, listes), photos, graphiques Word (redessinés), tableaux ;
 *  - PDF (pdf.js, js/vendor/pdfjs-3.11.174) : texte avec intertitres (taille des lettres), photos du PDF à leur place,
 *    en-têtes et pieds de page répétés retirés ; une zone de page (graphique dessiné, tableau) peut être capturée en image ;
 *  - page web (.html enregistrée, lien, ou collage) : contenu de l'article, photos, tableaux, graphiques en SVG ;
 *  - Markdown / texte (.md, .txt) ;
 *  - tableur (.xlsx, .xls, .ods, .csv) : graphique + tableau (SheetJS, js/vendor/xlsx-0.18.5) ;
 *  - photos (JPEG, PNG…) : ajoutées à l'article ;
 *  - export d'articles (.json, ou contenus/articles.js) : plusieurs articles d'un coup, mis à jour par identifiant.
 * Rien n'est inventé ni publié tout seul : l'administrateur relit dans l'aperçu, puis choisit brouillon ou publication.
 *
 * CasaImportArticles.lire(fichiers, { progres, jeton }) → Promise<[brouillon]>   (fichiers : File[] ; ou { url } ou { html } ou { texte })
 *   brouillon = { article: {...}, images: [{ blob | src, alt }], source, notes: [], pdf? }   (dans le texte : ![légende](import:N))
 * CasaImportArticles.finaliser(brouillon, envoyer(File) → Promise<url>, progres) → Promise<article> (photos envoyées dans le stockage du site)
 * CasaImportArticles.graphique(spec) → Promise<Blob PNG>   spec = { type: 'barres'|'barresH'|'courbe'|'anneau', titre, categories, series: [{ nom, valeurs }] }
 * CasaImportArticles.tableau(lignes, titre) → Promise<Blob PNG>
 * CasaImportArticles.lireDonnees(texte) → spec (tableau collé depuis Excel : 1re colonne = catégories, 1re ligne = séries)
 * CasaImportArticles.pageEnImage(brouillon, n) → Promise<Blob> (PDF : page n en image, à rogner)
 */
(function (root) {
  'use strict';
  var V = 'js/vendor/', PDFJS = V + 'pdfjs-3.11.174/pdf.min.js', PDFJS_W = V + 'pdfjs-3.11.174/pdf.worker.min.js', XLSX_JS = V + 'xlsx-0.18.5/xlsx.core.min.js';
  var MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  var SPORTS = [
    ['Football', /\b(football|foot|footballeu\w*|ballon rond|r[ée]gional [123]|national [123])\b/gi],
    ['Basketball', /\b(basket\w*|panier\w*)\b/gi], ['Rugby', /\brugby\w*\b/gi], ['Handball', /\b(handball\w*|hand)\b/gi],
    ['Volley-ball', /\b(volley\w*)\b/gi], ['Water-polo', /\bwater-?polo\b/gi], ['Natation', /\b(natation|nageu\w*|piscine)\b/gi],
    ['Athlétisme', /\b(athl[ée]\w*|marche nordique|run ?2k|sprint\w*|lancer du|saut en)\b/gi], ['Trail', /\btrail\w*\b/gi],
    ['Tennis', /\btennis\w*\b/gi], ['Judo', /\bjud\w*\b/gi], ['Boxe', /\b(boxe\w*|boxeu\w*)\b/gi], ['Pétanque', /\bp[ée]tanque\b/gi],
    ['Cyclisme', /\b(cyclis\w*|v[ée]lo|peloton)\b/gi], ['Ping-pong', /\b(ping-?pong|tennis de table)\b/gi], ['Golf', /\bgolf\w*\b/gi],
    ['Hockey', /\bhockey\b/gi], ['Équitation', /\b([ée]quitation|cavali\w*|hippique)\b/gi], ['Kitesurf', /\bkite\w*\b/gi], ['Karting', /\bkart\w*\b/gi]
  ];
  // Couleurs des graphiques : palette catégorielle validée (outil dataviz), ordre fixe, sur fond blanc
  var COUL = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'];
  var ENCRE = '#10283a', ENCRE2 = '#5b6670', GRILLE = '#e6e9ec', POLICE = '"League Spartan", "Helvetica Neue", Arial, sans-serif';

  function charge(src) {
    if (root.CasaCharge) return root.CasaCharge([src]);
    return new Promise(function (ok, ko) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { ko(new Error('Chargement impossible : ' + src)); }; document.head.appendChild(s); });
  }
  function ext(f) { return String((f && f.name) || '').toLowerCase().split('.').pop(); }
  function octets(f) { return f.arrayBuffer ? f.arrayBuffer() : new Promise(function (ok, ko) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = function () { ko(r.error); }; r.readAsArrayBuffer(f); }); }
  function texteDe(f) { return octets(f).then(function (b) { var u = new Uint8Array(b); try { return new TextDecoder('utf-8', { fatal: true }).decode(u); } catch (e) { return new TextDecoder('windows-1252').decode(u); } }); }
  function propre(t) { return String(t == null ? '' : t).replace(/[\u00a0\u202f\t ]+/g, ' ').replace(/\s+([,.])/g, '$1').trim(); }
  function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function sansCrochets(t) { return propre(t).replace(/[\[\]()]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function nombre(v) {
    if (typeof v === 'number') return isFinite(v) ? v : null;
    var s = String(v == null ? '' : v).replace(/[\u00a0\u202f\s]/g, '').replace(/[€%$£]/g, '').replace(/^\+/, '');
    if (!s || !/^-?[\d.,]+$/.test(s)) return null;
    if (/,\d{1,2}$/.test(s) || (/,/.test(s) && !/\./.test(s))) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(/,/g, '');
    var n = parseFloat(s); return isFinite(n) ? n : null;
  }
  function fr(n) { return Number(n).toLocaleString('fr-FR', { maximumFractionDigits: 2 }); }
  function estVideo(u) { return /^https?:\/\/(?:www\.|m\.|player\.)?(?:youtube(?:-nocookie)?\.com\/(?:watch|embed|shorts|live)|youtu\.be\/|vimeo\.com\/(?:video\/)?\d|dailymotion\.com\/(?:embed\/)?video\/|dai\.ly\/)/i.test(String(u || '').trim()); }
  function imageVideo(u) {
    u = String(u || '').trim().replace('youtube-nocookie.com', 'youtube.com');
    if (root.CasaInteractifs && root.CasaInteractifs.imageVideo) return root.CasaInteractifs.imageVideo(u);
    return '';
  }
  function dateLabel(d) { return d.getDate() + ' ' + MOIS[d.getMonth()]; }
  function dateDe(v) {
    if (!v) return null;
    var d = new Date(v); if (!isNaN(d)) return d;
    var m = String(v).match(/(\d{1,2})[\/.\- ](\d{1,2})[\/.\- ](\d{2,4})/); if (m) { d = new Date(+(m[3].length === 2 ? '20' + m[3] : m[3]), +m[2] - 1, +m[1]); if (!isNaN(d)) return d; }
    return null;
  }

  /* ================= ZIP (Word, tableur) : lecture des fichiers internes ================= */
  function zip(buf) {
    var u8 = new Uint8Array(buf), dv = new DataView(buf), dec = new TextDecoder(), p = -1;
    for (var i = u8.length - 22; i >= Math.max(0, u8.length - 70000); i--) if (dv.getUint32(i, true) === 0x06054b50) { p = i; break; }
    if (p < 0) throw new Error('Fichier abîmé ou pas au format attendu');
    var n = dv.getUint16(p + 10, true), q = dv.getUint32(p + 16, true), E = {};
    for (var k = 0; k < n && q + 46 <= u8.length; k++) {
      var nl = dv.getUint16(q + 28, true), el = dv.getUint16(q + 30, true), cl = dv.getUint16(q + 32, true);
      E[dec.decode(u8.subarray(q + 46, q + 46 + nl))] = { meth: dv.getUint16(q + 10, true), taille: dv.getUint32(q + 20, true), off: dv.getUint32(q + 42, true) };
      q += 46 + nl + el + cl;
    }
    function lire(nom) {
      var e = E[nom]; if (!e) return Promise.resolve(null);
      var deb = e.off + 30 + dv.getUint16(e.off + 26, true) + dv.getUint16(e.off + 28, true), data = u8.slice(deb, deb + e.taille);
      if (e.meth === 0) return Promise.resolve(data);
      if (typeof DecompressionStream === 'undefined') return Promise.reject(new Error('Navigateur trop ancien pour ce fichier : mettez-le à jour ou copiez-collez le texte'));
      return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer().then(function (b) { return new Uint8Array(b); });
    }
    return { noms: Object.keys(E), lire: lire, texte: function (nom) { return lire(nom).then(function (b) { return b ? dec.decode(b) : null; }); } };
  }
  function xml(t) { return new DOMParser().parseFromString(t || '<x/>', 'application/xml'); }
  function tous(n, tag) { return n ? Array.prototype.slice.call(n.getElementsByTagName(tag)) : []; }
  function un(n, tag) { return tous(n, tag)[0] || null; }
  function attr(n, a) { return n ? n.getAttribute(a) : null; }
  function cheminRel(base, cible) {
    if (/^\//.test(cible)) return cible.slice(1);
    var p = base.split('/'); p.pop();
    cible.split('/').forEach(function (s) { if (s === '..') p.pop(); else if (s !== '.') p.push(s); });
    return p.join('/');
  }
  function mimeDe(nom) { var e = String(nom).toLowerCase().split('.').pop(); return e === 'png' ? 'image/png' : e === 'gif' ? 'image/gif' : e === 'webp' ? 'image/webp' : e === 'svg' ? 'image/svg+xml' : /^(emf|wmf|tif|tiff)$/.test(e) ? '' : 'image/jpeg'; }

  /* ================= Word (.docx) ================= */
  function lireDocx(f, progres) {
    if (progres) progres('Lecture du document Word');
    return octets(f).then(function (buf) {
      var z = zip(buf);
      return Promise.all([z.texte('word/document.xml'), z.texte('word/_rels/document.xml.rels'), z.texte('word/styles.xml'), z.texte('docProps/core.xml')]).then(function (r) {
        if (!r[0]) throw new Error('Ce fichier Word ne contient pas de texte lisible');
        var doc = xml(r[0]), rels = {}, styles = {}, nonLues = 0;
        var relsExt = {};
        tous(xml(r[1]), 'Relationship').forEach(function (x) { rels[attr(x, 'Id')] = cheminRel('word/document.xml', attr(x, 'Target') || ''); if (attr(x, 'TargetMode') === 'External') relsExt[attr(x, 'Id')] = attr(x, 'Target'); });
        tous(xml(r[2]), 'w:style').forEach(function (s) { var nm = un(s, 'w:name'); styles[attr(s, 'w:styleId')] = String(attr(nm, 'w:val') || attr(s, 'w:styleId') || '').toLowerCase(); });
        var core = xml(r[3]), meta = { titre: propre((un(core, 'dc:title') || {}).textContent || '') }; // date et auteur du fichier : peu fiables (modèle, ordinateur), on ne les reprend pas
        var blocs = [], taches = [];
        var image = function (rid, alt) {
          var cible = rels[rid]; if (!cible) return;
          var b = { k: 'img', alt: alt || '' }; blocs.push(b);
          var mime = mimeDe(cible);
          if (!mime) { b.k = 'rien'; nonLues++; return; }
          taches.push(z.lire(cible).then(function (u) { if (u) b.blob = new Blob([u], { type: mime }); else b.k = 'rien'; }));
        };
        var graphique = function (rid) {
          var cible = rels[rid]; if (!cible) return;
          var b = { k: 'graph' }; blocs.push(b);
          taches.push(z.texte(cible).then(function (t) { var s = t && specDeGraphiqueWord(xml(t)); if (s) b.spec = s; else { b.k = 'rien'; nonLues++; } }));
        };
        var texteRuns = function (p) {
          var s = '', gras = 0, total = 0;
          tous(p, 'w:r').forEach(function (r) {
            var t = '';
            Array.prototype.forEach.call(r.childNodes, function (c) { if (c.nodeName === 'w:t') t += c.textContent; else if (c.nodeName === 'w:tab' || c.nodeName === 'w:br' || c.nodeName === 'w:cr') t += ' '; else if (c.nodeName === 'w:noBreakHyphen') t += '-'; });
            var rp = un(r, 'w:rPr'), b = rp && un(rp, 'w:b'); var estGras = b && attr(b, 'w:val') !== '0' && attr(b, 'w:val') !== 'false';
            var lettres = t.replace(/\s/g, '').length; total += lettres; if (estGras) gras += lettres;
            s += t;
          });
          return { t: propre(s), toutGras: total > 0 && gras / total > 0.9 };
        };
        var paragraphe = function (p) {
          var pp = un(p, 'w:pPr'), st = styles[attr(un(pp, 'w:pStyle'), 'w:val')] || '', liste = !!(pp && un(pp, 'w:numPr'));
          var r = texteRuns(p), t = r.t;
          // lien vers une vidéo (YouTube, Vimeo, Dailymotion) seul dans son paragraphe : lecteur intégré
          tous(p, 'w:hyperlink').forEach(function (h) { var cible = relsExt[attr(h, 'r:id')]; if (cible && estVideo(cible) && propre(h.textContent).length >= t.length - 2) { blocs.push({ k: 'video', url: cible, alt: estVideo(t) ? '' : t }); t = ''; } });
          if (t && estVideo(t) && !/\s/.test(t)) { blocs.push({ k: 'video', url: t, alt: '' }); t = ''; }
          if (t) {
            if (/^(title|titre)$/.test(st)) blocs.push({ k: 'titre', t: t });
            else if (/^(subtitle|sous-titre)$/.test(st)) blocs.push({ k: 'chapeau', t: t });
            else if (/^(heading|titre) ?[1-6]$/.test(st) || /^heading/.test(st)) blocs.push({ k: /[1]$/.test(st) && !blocs.some(function (x) { return x.k === 'titre'; }) && !blocs.some(function (x) { return x.k === 'p'; }) ? 'titre' : 'h', t: t });
            else if (/quote|citation/.test(st)) blocs.push({ k: 'q', t: t.replace(/^[«"“]\s*([^«»"“”]*?)\s*[»"”]$/, '$1') });
            else if (liste || /list|liste/.test(st) || /^[•▪◦·●■–-]\s/.test(t)) blocs.push({ k: 'li', t: t.replace(/^[•▪◦·●■–-]\s*/, '') });
            else if (r.toutGras && t.length < 110 && !/[.,;:]$/.test(t)) blocs.push({ k: 'h', t: t });
            else blocs.push({ k: 'p', t: t });
          }
          // photos et graphiques du paragraphe, à leur place
          tous(p, 'w:drawing').concat(tous(p, 'w:pict'), tous(p, 'w:object')).forEach(function (d) {
            var desc = un(d, 'wp:docPr'), alt = propre(attr(desc, 'descr') || attr(desc, 'title') || '');
            var ch = un(d, 'c:chart'); if (ch) { graphique(attr(ch, 'r:id')); return; }
            var bl = un(d, 'a:blip'); if (bl) { image(attr(bl, 'r:embed') || attr(bl, 'r:link'), alt); return; }
            var vi = un(d, 'v:imagedata'); if (vi) image(attr(vi, 'r:id'), alt);
          });
        };
        var tableau = function (tb) {
          var lignes = tous(tb, 'w:tr').map(function (tr) { return tous(tr, 'w:tc').map(function (tc) { return propre(tous(tc, 'w:p').map(function (p) { return texteRuns(p).t; }).join(' ')); }); }).filter(function (l) { return l.some(Boolean); });
          if (!lignes.length) return;
          // tableau d'une seule case (encadré) : on garde le texte
          if (lignes.length === 1 && lignes[0].length === 1) { blocs.push({ k: 'p', t: lignes[0][0] }); return; }
          blocs.push({ k: 'table', lignes: lignes });
          tous(tb, 'w:drawing').forEach(function (d) { var bl = un(d, 'a:blip'); if (bl) image(attr(bl, 'r:embed'), ''); });
        };
        var parcourir = function (n) {
          Array.prototype.forEach.call(n.childNodes, function (c) {
            if (c.nodeName === 'w:p') paragraphe(c);
            else if (c.nodeName === 'w:tbl') tableau(c);
            else if (c.nodeName === 'w:sdt') parcourir(un(c, 'w:sdtContent') || c);
            else if (c.nodeName === 'w:customXml' || c.nodeName === 'w:ins' || c.nodeName === 'w:smartTag') parcourir(c);
          });
        };
        parcourir(un(doc, 'w:body') || doc);
        return Promise.all(taches).then(function () {
          var notes = nonLues ? [nonLues + ' image' + (nonLues > 1 ? 's' : '') + ' de Word dans un format non lisible par un navigateur (EMF/WMF) : ajoutez-la à la main'] : [];
          return { blocs: blocs, meta: meta, notes: notes };
        });
      });
    });
  }
  // Graphique Word (DrawingML) → description simple, redessinée ensuite aux couleurs du site
  function specDeGraphiqueWord(d) {
    var pa = un(d, 'c:plotArea'); if (!pa) return null;
    var type = null, groupe = null;
    [['c:barChart', 'barres'], ['c:bar3DChart', 'barres'], ['c:lineChart', 'courbe'], ['c:line3DChart', 'courbe'], ['c:areaChart', 'courbe'], ['c:area3DChart', 'courbe'], ['c:pieChart', 'anneau'], ['c:pie3DChart', 'anneau'], ['c:doughnutChart', 'anneau'], ['c:radarChart', 'courbe'], ['c:scatterChart', 'courbe']].some(function (x) { var g = un(pa, x[0]); if (g) { type = x[1]; groupe = g; return true; } return false; });
    if (!groupe) return null;
    if (type === 'barres' && attr(un(groupe, 'c:barDir'), 'val') === 'bar') type = 'barresH';
    var pts = function (n) { var o = []; tous(n, 'c:pt').forEach(function (p) { o[+attr(p, 'idx')] = (un(p, 'c:v') || {}).textContent; }); return o; };
    var categories = [];
    var series = tous(groupe, 'c:ser').map(function (s, i) {
      var cat = un(s, 'c:cat') || un(s, 'c:xVal'), val = un(s, 'c:val') || un(s, 'c:yVal');
      if (cat && !categories.length) categories = pts(cat).map(function (x) { return propre(x); });
      var tx = un(s, 'c:tx');
      return { nom: tx ? propre(tous(tx, 'c:v').concat(tous(tx, 'a:t')).map(function (x) { return x.textContent; }).join(' ')) : 'Série ' + (i + 1), valeurs: val ? pts(val).map(nombre) : [] };
    }).filter(function (s) { return s.valeurs.some(function (v) { return v != null; }); });
    if (!series.length) return null;
    var titreN = un(d, 'c:title'), titre = titreN ? propre(tous(titreN, 'a:t').map(function (x) { return x.textContent; }).join('')) : '';
    if (!titre && attr(un(d, 'c:autoTitleDeleted'), 'val') !== '1' && series.length === 1) titre = series[0].nom;
    var nb = Math.max.apply(null, series.map(function (s) { return s.valeurs.length; }));
    for (var i = 0; i < nb; i++) if (!categories[i]) categories[i] = String(i + 1);
    return { type: type, titre: titre, categories: categories.slice(0, nb), series: series };
  }

  /* ================= PDF ================= */
  function pdfjs() { return root.pdfjsLib ? Promise.resolve(root.pdfjsLib) : charge(PDFJS).then(function () { root.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_W; return root.pdfjsLib; }); }
  function lirePdf(f, progres) {
    return Promise.all([pdfjs(), octets(f)]).then(function (r) { return r[0].getDocument({ data: new Uint8Array(r[1]) }).promise.then(function (doc) { return [r[0], doc]; }); }).then(function (r) {
      var lib = r[0], doc = r[1], n = Math.min(doc.numPages, 40), pages = [], chaine = Promise.resolve(), OPS = lib.OPS;
      for (var i = 1; i <= n; i++) (function (i) {
        chaine = chaine.then(function () { if (progres) progres('Lecture du PDF · page ' + i + ' / ' + n); return doc.getPage(i); }).then(function (page) {
          return Promise.all([page.getTextContent(), page.getOperatorList()]).then(function (x) {
            var vp = page.getViewport({ scale: 1 });
            var lignes = lignesPdf(x[0].items || []), imgs = imagesPdf(page, x[1], OPS);
            return Promise.all(imgs.map(function (im) { return im.lire; })).then(function (blobs) {
              imgs.forEach(function (im, k) { im.blob = blobs[k]; });
              pages.push({ n: i, h: vp.height, lignes: lignes, imgs: imgs.filter(function (im) { return im.blob; }) });
            });
          });
        });
      })(i);
      return chaine.then(function () {
        var t = pdfEnBlocs(pages);
        return { blocs: t.blocs, meta: t.meta, notes: t.notes, pdf: { doc: doc, n: doc.numPages } };
      });
    });
  }
  // lignes de texte (même hauteur), avec la taille des lettres et la marge gauche
  function lignesPdf(items) {
    var L = [];
    items.forEach(function (it) {
      if (!it.str || !it.str.trim()) return;
      var tr = it.transform, x = tr[4], y = tr[5], h = Math.hypot(tr[2], tr[3]) || Math.abs(tr[3]) || 10;
      var l = null; for (var k = L.length - 1; k >= 0 && k >= L.length - 6; k--) if (Math.abs(L[k].y - y) <= Math.max(2, h * 0.4)) { l = L[k]; break; }
      if (!l) { l = { y: y, items: [] }; L.push(l); }
      l.items.push({ x: x, w: it.width || 0, s: it.str, h: h });
    });
    return L.map(function (l) {
      l.items.sort(function (a, b) { return a.x - b.x; });
      var out = '', fin = null, h = 0, lettres = 0;
      l.items.forEach(function (it) {
        if (fin != null) { var e = it.x - fin; out += e > it.h * 0.15 && !/\s$/.test(out) && !/^\s/.test(it.s) ? ' ' : ''; }
        out += it.s; fin = it.x + it.w; var c = it.s.replace(/\s/g, '').length; h += it.h * c; lettres += c;
      });
      out = out.replace(/\s{2,}/g, ' ').trim();
      // lettres espacées (« L E S P O R T ») : surtitre décoratif, les espaces entre les mots sont perdus
      var espace = /^(\S{1,2} ){3,}\S{1,2}$/.test(out);
      return { y: l.y, x: l.items[0].x, fin: fin, t: espace ? out.replace(/ /g, '') : out, h: lettres ? h / lettres : l.items[0].h, espace: espace };
    }).filter(function (l) { return l.t; });
  }
  // photos d'une page : position (matrice courante) et contenu, petites images (logos, icônes) écartées
  function imagesPdf(page, ol, OPS) {
    var pile = [], m = [1, 0, 0, 1, 0, 0], out = [];
    var mul = function (a, b) { return [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]]; };
    for (var i = 0; i < ol.fnArray.length; i++) {
      var fn = ol.fnArray[i], a = ol.argsArray[i];
      if (fn === OPS.save) pile.push(m.slice());
      else if (fn === OPS.restore) m = pile.pop() || [1, 0, 0, 1, 0, 0];
      else if (fn === OPS.transform) m = mul(m, a);
      else if (fn === OPS.paintFormXObjectBegin) { pile.push(m.slice()); if (a && a[0]) m = mul(m, a[0]); }
      else if (fn === OPS.paintFormXObjectEnd) m = pile.pop() || [1, 0, 0, 1, 0, 0];
      else if (fn === OPS.paintImageXObject || fn === OPS.paintInlineImageXObject || fn === OPS.paintImageXObjectRepeat) {
        var hautP = Math.hypot(m[2], m[3]), largP = Math.hypot(m[0], m[1]);
        if (largP < 60 || hautP < 45) continue;
        var haut = Math.max(m[5], m[5] + m[3]);
        out.push({ y: haut, bas: Math.min(m[5], m[5] + m[3]), lire: objetImage(page, fn === OPS.paintInlineImageXObject ? a[0] : a[0]) });
      }
    }
    return out;
  }
  function objetImage(page, ref) {
    return new Promise(function (ok) {
      var fini = function (o) {
        if (!o || typeof o !== 'object') { ok(null); return; }
        var w = o.width, h = o.height; if (!w || !h || w < 160 || h < 120) { ok(null); return; }
        var c = document.createElement('canvas'), k = Math.min(1, 1800 / Math.max(w, h)); c.width = Math.round(w * k); c.height = Math.round(h * k);
        var x = c.getContext('2d');
        try {
          if (o.bitmap) x.drawImage(o.bitmap, 0, 0, c.width, c.height);
          else if (o.data) {
            var t = document.createElement('canvas'); t.width = w; t.height = h; var tx = t.getContext('2d'), id = tx.createImageData(w, h), d = id.data, s = o.data, n = w * h;
            if (o.kind === 3 || s.length === n * 4) d.set(s.subarray ? s.subarray(0, n * 4) : s.slice(0, n * 4));
            else if (o.kind === 2 || s.length === n * 3) for (var i = 0, j = 0; i < n; i++, j += 3) { d[i * 4] = s[j]; d[i * 4 + 1] = s[j + 1]; d[i * 4 + 2] = s[j + 2]; d[i * 4 + 3] = 255; }
            else { var rang = Math.ceil(w / 8); for (var yy = 0; yy < h; yy++) for (var xx = 0; xx < w; xx++) { var bit = (s[yy * rang + (xx >> 3)] >> (7 - (xx & 7))) & 1, v = bit ? 255 : 0, q = (yy * w + xx) * 4; d[q] = d[q + 1] = d[q + 2] = v; d[q + 3] = 255; } }
            tx.putImageData(id, 0, 0); x.drawImage(t, 0, 0, c.width, c.height);
          } else { ok(null); return; }
        } catch (e) { ok(null); return; }
        var em = empreinte(c);
        if (em.uni) { ok(null); return; } // aplat de couleur (fond, cadre) : pas une photo
        c.toBlob(function (b) { if (b) b.empreinte = em.h; ok(b); }, 'image/jpeg', 0.88);
      };
      try {
        var objs = /^g_/.test(ref) ? page.commonObjs : page.objs;
        if (objs.has && objs.has(ref)) fini(objs.get(ref)); else objs.get(ref, fini);
      } catch (e) { ok(null); }
      setTimeout(function () { ok(null); }, 8000);
    });
  }
  // empreinte 8×8 en gris (photos en double) et détection des aplats
  function empreinte(c) {
    var t = document.createElement('canvas'); t.width = 8; t.height = 8; var x = t.getContext('2d'); x.drawImage(c, 0, 0, 8, 8);
    var d = x.getImageData(0, 0, 8, 8).data, g = [], moy = 0, mini = 255, maxi = 0;
    for (var i = 0; i < 64; i++) { var v = (d[i * 4] * 3 + d[i * 4 + 1] * 6 + d[i * 4 + 2]) / 10; g.push(v); moy += v / 64; mini = Math.min(mini, v); maxi = Math.max(maxi, v); }
    return { h: g.map(function (v) { return v > moy ? '1' : '0'; }).join(''), uni: maxi - mini < 6 };
  }
  function proches(a, b) { if (!a || !b) return false; var d = 0; for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) d++; return d <= 6; }
  var BRUIT = /^(retour aux actualit[ée]s|retour|partager|imprimer|lire aussi|publicit[ée]|\||·|•|menu|rechercher|se connecter|connexion|s'abonner|abonnez-vous|t[ée]l[ée]charger l'application)$/i;
  var FIN = /^(\d+\s+)?commentaires?$|^ajouter un commentaire|^laisser un commentaire|^aucun commentaire|^articles? similaires$|^[àa] lire aussi$|^vous aimerez aussi|^newsletter$/i;
  function pdfEnBlocs(pages) {
    var meta = {}, notes = [];
    // en-têtes et pieds de page : lignes répétées sur plusieurs pages, adresses, numéros de page, date d'impression
    var vu = {}; pages.forEach(function (p) { var dej = {}; p.lignes.forEach(function (l) { var k = norm(l.t); if (k && !dej[k]) { dej[k] = 1; vu[k] = (vu[k] || 0) + 1; } }); });
    var repete = function (l) { var k = norm(l.t); return pages.length >= 2 && vu[k] >= Math.max(2, pages.length * 0.4) && l.t.length < 80; };
    var tout = [];
    pages.forEach(function (p) {
      var el = p.lignes.filter(function (l) { return !repete(l) && !/^https?:\/\/\S+$/.test(l.t) && !/^(page )?\d+\s*(\/|sur)\s*\d+$/i.test(l.t) && !/^\d{1,2}\/\d{1,2}\/\d{2,4},? \d{1,2}:\d{2}/.test(l.t); })
        .map(function (l) { return { k: 'l', y: l.y + l.h, base: l.y, x: l.x, fin: l.fin, t: l.t, h: l.h, page: p.n, espace: l.espace }; })
        .concat(p.imgs.map(function (im) { return { k: 'img', y: im.y, bas: im.bas, blob: im.blob, page: p.n }; }));
      el.sort(function (a, b) { return b.y - a.y; });
      tout = tout.concat(el);
    });
    // coupe : commentaires, articles liés, pied du site
    for (var c = 0; c < tout.length; c++) if (tout[c].k === 'l' && FIN.test(tout[c].t)) { tout = tout.slice(0, c); break; }
    // photos en double (même photo coupée par un saut de page)
    var emp = []; tout = tout.filter(function (e) { if (e.k !== 'img') return true; var h = e.blob.empreinte; if (emp.some(function (x) { return proches(x, h); })) return false; emp.push(h); return true; });
    var L = tout.filter(function (e) { return e.k === 'l'; });
    if (!L.length) return { blocs: tout.filter(function (e) { return e.k === 'img'; }).map(function (e) { return { k: 'img', blob: e.blob, alt: '' }; }), meta: meta, notes: ['Ce PDF ne contient pas de texte (document scanné) : copiez le texte à la main ou importez le document Word d’origine'] };
    // taille du texte courant (la plus fréquente, pondérée par le nombre de lettres) et marge gauche
    var tailles = {}; L.forEach(function (l) { var k = Math.round(l.h * 2) / 2; tailles[k] = (tailles[k] || 0) + l.t.length; });
    var corps = +Object.keys(tailles).sort(function (a, b) { return tailles[b] - tailles[a]; })[0];
    var marges = {}; L.forEach(function (l) { if (Math.abs(l.h - corps) < corps * 0.12) { var k = Math.round(l.x); marges[k] = (marges[k] || 0) + 1; } });
    var gauche = +Object.keys(marges).sort(function (a, b) { return marges[b] - marges[a]; })[0];
    var largeurs = L.filter(function (l) { return Math.abs(l.h - corps) < corps * 0.12; }).map(function (l) { return l.fin - l.x; }).sort(function (a, b) { return a - b; });
    var pleine = largeurs[Math.floor(largeurs.length * 0.8)] || 400;
    // interligne habituel du texte courant (pour reconnaître les sauts de paragraphe)
    var ecarts = []; for (var g = 1; g < L.length; g++) { var a0 = L[g - 1], a1 = L[g]; if (a0.page === a1.page && Math.abs(a0.h - corps) < corps * 0.12 && Math.abs(a1.h - corps) < corps * 0.12) { var dg = a0.base - a1.base; if (dg > corps * 0.9 && dg < corps * 3.2) ecarts.push(dg); } }
    ecarts.sort(function (a, b) { return a - b; });
    var interligne = ecarts.length ? ecarts[Math.floor(ecarts.length * 0.4)] : corps * 1.3;
    // titre : la plus grande taille de la première page (texte assez long)
    var p1 = L.filter(function (l) { return l.page === L[0].page && l.t.length > 3; });
    var grand = p1.reduce(function (m, l) { return l.h > m ? l.h : m; }, 0);
    var iTitre = grand > corps * 1.3 ? tout.indexOf(p1.find(function (l) { return l.h >= grand * 0.97; })) : -1;
    // infos de l'en-tête (avant le titre et juste après) : discipline, accès, date, temps de lecture
    var lireMeta = function (t) {
      var s = t.trim();
      if (/^(gratuit|libre|offert)$/i.test(s)) { meta.premium = false; return true; }
      if (/^(premium|abonn[ée]s?|r[ée]serv[ée] aux abonn[ée]s|be\+)$/i.test(s)) { meta.premium = true; return true; }
      if (/^\d+\s*min(utes?)?( de lecture)?$/i.test(s)) return true;
      var dm = s.match(/^(\d{1,2})\s+(janv?|f[ée]vr?|mars|avr|mai|juin|juil|ao[uû]t?|sept?|oct|nov|d[ée]c)[a-zé.]*\.?(\s+\d{4})?$/i);
      if (dm) { meta.dateTexte = (+dm[1]) + ' ' + MOIS[['jan', 'fev', 'mar', 'avr', 'mai', 'juin', 'juil', 'aou', 'sep', 'oct', 'nov', 'dec'].findIndex(function (m) { return norm(dm[2]).indexOf(m) === 0; })]; return true; }
      if (s.length < 30 && s === s.toUpperCase() && /[A-ZÉ]/.test(s)) { var sp = SPORTS.find(function (x) { return norm(x[0]) === norm(s) || norm(s).indexOf(norm(x[0]).slice(0, 5)) === 0; }); if (sp && !meta.sport) { meta.sport = sp[0]; return true; } if (!meta.tag && s.length < 22) { meta.tag = s.charAt(0) + s.slice(1).toLowerCase(); return true; } }
      return BRUIT.test(s);
    };
    // une ligne d'infos peut en réunir plusieurs : « ATHLÉTISME GRATUIT », « 07 OCT | 2 MIN »
    var metaLigne = function (t) {
      var parts = t.split(/\s*[|·•]\s*/).filter(Boolean);
      if (parts.every(function (x) { return lireMeta(x); })) return true;
      if (t.length < 40 && t === t.toUpperCase()) { var mots = t.split(/\s+/), sv = JSON.stringify(meta); if (mots.length <= 4 && mots.every(function (w) { return lireMeta(w); })) return true; meta = JSON.parse(sv); }
      return false;
    };
    var blocs = [], cur = null, prec = null;
    var fermer = function () { if (cur) { cur.t = propre(cur.t); if (cur.t) blocs.push(cur); } cur = null; };
    tout.forEach(function (e, i) {
      if (e.k === 'img') { fermer(); blocs.push({ k: 'img', blob: e.blob, alt: '' }); prec = null; return; }
      var proche = iTitre >= 0 ? i < iTitre || (i > iTitre && i <= iTitre + 8 && e.t.length < 32) : i < 6 && e.t.length < 32;
      if (e.espace) return; // surtitre en lettres espacées : illisible une fois copié
      if (proche && metaLigne(e.t)) return;
      if (BRUIT.test(e.t.trim())) return;
      if (i === iTitre) { fermer(); cur = { k: 'titre', t: e.t, h: e.h }; prec = e; return; }
      var estTitre = e.h >= corps * 1.18 && e.t.length < 160;
      var puce = /^[•▪◦·●■–-]\s+/.test(e.t);
      var retrait = e.x > gauche + corps * 0.9 && Math.abs(e.h - corps) < corps * 0.12;
      var ecart = prec ? (prec.page === e.page ? prec.base - e.base : 0) : 0;
      var memeTaille = cur && cur.h && Math.abs(cur.h - e.h) < Math.max(0.6, corps * 0.08);
      var nouveau = !cur || !memeTaille || ecart > Math.max(e.h * 1.75, interligne * 1.32) * (e.h / corps > 1.1 ? 1 : 1) || puce || (cur.k === 'li' && (retrait || puce)) ||
        (prec && /[.!?…:»"”]$/.test(prec.t) && (prec.fin - prec.x) < pleine * 0.8 && cur.k === 'p');
      if (cur && (cur.k === 'titre' || cur.k === 'h') && memeTaille && ecart < e.h * 1.9) nouveau = false;
      if (nouveau) {
        fermer();
        var listeOk = puce || (retrait && blocs.length && (/[:;]$/.test(blocs[blocs.length - 1].t) || blocs[blocs.length - 1].k === 'li') && e.t.length < 140);
        cur = { k: estTitre ? 'h' : listeOk ? 'li' : 'p', t: e.t.replace(/^[•▪◦·●■–-]\s+/, ''), h: e.h };
      } else cur.t += (/-$/.test(cur.t) && /^[a-zà-ÿ]/.test(e.t) ? '' : ' ') + e.t;
      prec = e;
    });
    fermer();
    // légende : texte court juste sous une photo (souvent en capitales ou en petit)
    blocs.forEach(function (b, i) {
      var pr = blocs[i - 1];
      if (b.k === 'p' && pr && pr.k === 'img' && !pr.alt && b.t.length < 130 && (b.t === b.t.toUpperCase() || b.h < corps * 0.92)) {
        pr.alt = b.t === b.t.toUpperCase() ? b.t.charAt(0) + b.t.slice(1).toLowerCase() : b.t; b.k = 'rien';
      }
    });
    blocs = blocs.filter(function (b) { return b.k !== 'rien'; });
    // deux intertitres qui se suivent (surtitre + intertitre) : réunis
    var out = [];
    blocs.forEach(function (b) {
      var l = out[out.length - 1];
      if (b.k === 'h' && l && l.k === 'h' && l.t.length < 40) { l.t = b.t; l.sur = l.sur || l.t; return; }
      out.push(b);
    });
    return { blocs: out, meta: meta, notes: notes };
  }
  function pageEnImage(br, n) {
    if (!br || !br.pdf) return Promise.reject(new Error('Pas de PDF'));
    return br.pdf.doc.getPage(n).then(function (page) {
      var v1 = page.getViewport({ scale: 1 }), k = Math.min(3, 2000 / v1.width), vp = page.getViewport({ scale: k });
      var c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
      return page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise.then(function () { return new Promise(function (ok) { c.toBlob(function (b) { ok(new File([b], 'page-' + n + '.png', { type: 'image/png' })); }, 'image/png'); }); });
    });
  }

  /* ================= Page web (fichier .html, lien, collage) ================= */
  function lireHtml(html, base) {
    var doc = new DOMParser().parseFromString(String(html || ''), 'text/html');
    var mt = function (sel) { var n = doc.querySelector(sel); return n ? propre(n.getAttribute('content') || '') : ''; };
    base = base || mt('meta[property="og:url"]') || (doc.querySelector('base') || {}).href || (doc.querySelector('link[rel="canonical"]') || { getAttribute: function () { return ''; } }).getAttribute('href') || '';
    var abs = function (u) { u = String(u || '').trim(); if (!u || /^(data:|blob:)/.test(u)) return u; try { return new URL(u, base || undefined).href; } catch (e) { return /^https?:/.test(u) ? u : ''; } };
    var meta = { titre: mt('meta[property="og:title"]') || mt('meta[name="twitter:title"]'), dek: mt('meta[property="og:description"]') || mt('meta[name="description"]'),
      img: abs(mt('meta[property="og:image"]') || mt('meta[name="twitter:image"]')), date: mt('meta[property="article:published_time"]') || mt('meta[itemprop="datePublished"]') || ((doc.querySelector('time[datetime]') || { getAttribute: function () { return ''; } }).getAttribute('datetime')),
      auteur: mt('meta[name="author"]'), tag: mt('meta[property="article:section"]'), source: base };
    // données structurées (NewsArticle)
    doc.querySelectorAll('script[type="application/ld+json"]').forEach(function (s) {
      try { [].concat(JSON.parse(s.textContent)).forEach(function voir(o) { if (!o || typeof o !== 'object') return; if (o['@graph']) [].concat(o['@graph']).forEach(voir); if (/Article|BlogPosting/.test([].concat(o['@type'] || []).join(' '))) { meta.titre = meta.titre || propre(o.headline || ''); meta.date = meta.date || o.datePublished || ''; meta.dek = meta.dek || propre(o.description || ''); var au = [].concat(o.author || [])[0]; if (au && !meta.auteur) meta.auteur = propre(au.name || au); var im = [].concat(o.image || [])[0]; if (im && !meta.img) meta.img = abs(im.url || im); } }); } catch (e) { /* bloc illisible */ }
    });
    var titreDoc = propre((doc.querySelector('title') || {}).textContent || '');
    doc.querySelectorAll('iframe').forEach(function (f) { if (!estVideo(f.getAttribute('src') || f.getAttribute('data-src'))) f.remove(); });
    doc.querySelectorAll('script,style,noscript,template,form,button,input,select,nav,footer,aside,[role="navigation"],[aria-hidden="true"]').forEach(function (n) { n.remove(); });
    doc.querySelectorAll('[class],[id]').forEach(function (n) { var c = ((n.className && n.className.baseVal != null ? n.className.baseVal : n.className) || '') + ' ' + (n.id || ''); if (/(^|[\s_-])(comments?|commentaires?|share|partage|social|related|similaires|newsletter|cookie|breadcrumb|fil-ariane|sidebar|menu|pub|advert|banner-ad)([\s_-]|$)/i.test(c) && !n.querySelector('article')) n.remove(); });
    // le conteneur de l'article : <article> le plus long, sinon <main>, sinon la page
    var cands = Array.prototype.slice.call(doc.querySelectorAll('article,[itemprop="articleBody"],.entry-content,.post-content,.article-content,.article-body,main'));
    var cont = cands.sort(function (a, b) { return b.textContent.length - a.textContent.length; })[0] || doc.body;
    var h1 = cont.querySelector('h1') || doc.querySelector('h1');
    var titre = propre(h1 ? h1.textContent : '') || meta.titre || titreDoc.replace(/\s+[-|–·]\s+[^-|–·]{2,40}$/, '');
    var blocs = [{ k: 'titre', t: titre }];
    var vus = {};
    var photo = function (im, legende) {
      var src = im.getAttribute('data-src') || im.getAttribute('data-lazy-src') || im.getAttribute('src') || '';
      var set = im.getAttribute('srcset') || im.getAttribute('data-srcset'); if (set) { var best = set.split(',').map(function (s) { var p = s.trim().split(/\s+/); return { u: p[0], w: parseInt(p[1], 10) || 0 }; }).sort(function (a, b) { return b.w - a.w; })[0]; if (best && best.u) src = best.u; }
      src = abs(src); if (!src || vus[src]) return; vus[src] = 1;
      var w = parseInt(im.getAttribute('width'), 10), h = parseInt(im.getAttribute('height'), 10);
      if ((w && w < 120) || (h && h < 90) || /(logo|icon|avatar|emoji|pixel|spacer|gravatar)/i.test(src)) return;
      blocs.push({ k: 'img', src: src, alt: sansCrochets(legende || im.getAttribute('alt') || im.getAttribute('title') || '') });
    };
    var svgImage = function (svg) {
      var w = parseFloat(svg.getAttribute('width')) || (svg.viewBox && svg.viewBox.baseVal && svg.viewBox.baseVal.width) || 0;
      if (w && w < 200) return;
      if (!svg.getAttribute('xmlns')) svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      blocs.push({ k: 'svg', svg: new XMLSerializer().serializeToString(svg), alt: sansCrochets(svg.getAttribute('aria-label') || (svg.querySelector('title') || {}).textContent || 'Graphique') });
    };
    var texte = function (n) { return propre(n.textContent); };
    var marcher = function (node) {
      Array.prototype.forEach.call(node.childNodes, function (n) {
        if (n.nodeType === 3) { var t = propre(n.nodeValue); if (t.length > 1) blocs.push({ k: 'p', t: t }); return; }
        if (n.nodeType !== 1) return;
        var tg = n.tagName.toLowerCase();
        if (n === h1) return;
        if (tg === 'img') { photo(n); return; }
        if (tg === 'svg') { svgImage(n); return; }
        if (tg === 'iframe' || tg === 'video' || (tg === 'a' && estVideo(n.getAttribute('href')) && !propre(n.textContent).replace(estVideo(n.getAttribute('href')) ? n.getAttribute('href') : '', ''))) { var vs = n.getAttribute('src') || n.getAttribute('data-src') || n.getAttribute('href') || ''; if (estVideo(vs)) blocs.push({ k: 'video', url: vs, alt: propre(n.getAttribute('title') || '') }); return; }
        if (tg === 'picture') { var pi = n.querySelector('img'); if (pi) photo(pi); return; }
        if (tg === 'figure') {
          var cap = n.querySelector('figcaption'), legende = cap ? texte(cap) : '';
          var tb0 = n.querySelector('table'); if (tb0) { tableauHtml(tb0, legende); return; }
          var sv = n.querySelector('svg'); if (sv && !n.querySelector('img')) { svgImage(sv); return; }
          n.querySelectorAll('img').forEach(function (im) { photo(im, legende); }); return;
        }
        if (tg === 'table') { tableauHtml(n); return; }
        if (/^h[1-6]$/.test(tg)) { var t1 = texte(n); if (t1 && norm(t1) !== norm(titre)) blocs.push({ k: 'h', t: t1 }); n.querySelectorAll('img').forEach(function (im) { photo(im); }); return; }
        if (tg === 'blockquote') { var t2 = texte(n); if (t2) blocs.push({ k: 'q', t: t2.replace(/^[«"“]\s*([^«»"“”]*?)\s*[»"”]$/, '$1') }); return; }
        if (tg === 'ul' || tg === 'ol') { n.querySelectorAll('li').forEach(function (li) { var t3 = texte(li); if (t3) blocs.push({ k: 'li', t: t3 }); }); return; }
        if (tg === 'br' || tg === 'hr') return;
        var blocsDedans = n.querySelector('p,div,h1,h2,h3,h4,h5,h6,ul,ol,blockquote,table,figure,section,article,img,svg,picture,iframe');
        if (!blocsDedans || tg === 'p') { var t4 = texte(n); if (t4) blocs.push({ k: 'p', t: t4 }); if (tg === 'p') n.querySelectorAll('img').forEach(function (im) { photo(im); }); return; }
        marcher(n);
      });
    };
    var tableauHtml = function (tb, legende) {
      var lignes = Array.prototype.map.call(tb.querySelectorAll('tr'), function (tr) { return Array.prototype.map.call(tr.children, function (c) { return propre(c.textContent); }); }).filter(function (l) { return l.some(Boolean); });
      if (lignes.length && !(lignes.length === 1 && lignes[0].length === 1)) blocs.push({ k: 'table', lignes: lignes, titre: legende || propre((tb.querySelector('caption') || {}).textContent || '') });
      else if (lignes.length) blocs.push({ k: 'p', t: lignes[0][0] });
    };
    marcher(cont);
    // coupe : commentaires et suite de la page
    for (var i = 0; i < blocs.length; i++) if ((blocs[i].k === 'p' || blocs[i].k === 'h') && FIN.test(blocs[i].t)) { blocs = blocs.slice(0, i); break; }
    blocs = blocs.filter(function (b) { return !(b.k === 'p' && BRUIT.test(b.t)); });
    return { blocs: blocs, meta: meta, notes: [] };
  }

  /* ================= Markdown / texte ================= */
  function lireTexte(t) {
    var R = root.CasaRedac; t = String(t || '').replace(/\r\n?/g, '\n');
    if (R && R.nettoyerTexte) t = R.nettoyerTexte(t);
    var blocs = [];
    t.split(/\n\s*\n/).forEach(function (para, k) {
      var lignes = para.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
      var acc = [];
      var vider = function () { if (acc.length) blocs.push({ k: 'p', t: propre(acc.join(' ')) }); acc = []; };
      lignes.forEach(function (l) {
        var im = l.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
        if (im) { vider(); blocs.push({ k: 'img', src: im[2], alt: im[1] }); }
        else if (estVideo(l) && !/\s/.test(l)) { vider(); blocs.push({ k: 'video', url: l, alt: '' }); }
        else if (/^#\s+/.test(l)) { vider(); blocs.push({ k: 'titre', t: l.replace(/^#\s+/, '') }); }
        else if (/^#{2,6}\s+/.test(l)) { vider(); blocs.push({ k: 'h', t: l.replace(/^#+\s+/, '') }); }
        else if (/^>\s*/.test(l)) { vider(); blocs.push({ k: 'q', t: l.replace(/^>\s*/, '').replace(/^[«"“]\s*([^«»"“”]*?)\s*[»"”]$/, '$1') }); }
        else if (/^([-*•]|\d+[.)])\s+/.test(l)) { vider(); blocs.push({ k: 'li', t: l.replace(/^([-*•]|\d+[.)])\s+/, '') }); }
        else acc.push(l.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/(^|\W)\*([^*]+)\*(?=\W|$)/g, '$1$2'));
      });
      vider();
      if (k === 0 && blocs.length === 1 && blocs[0].k === 'p' && blocs[0].t.length < 140 && !/[.!?…]$/.test(blocs[0].t)) blocs[0].k = 'titre';
    });
    return { blocs: blocs, meta: {}, notes: [] };
  }

  /* ================= Tableur et données collées ================= */
  function xlsx() { return root.XLSX ? Promise.resolve(root.XLSX) : charge(XLSX_JS).then(function () { return root.XLSX; }); }
  function lireTableur(f) {
    var e = ext(f);
    var lire = e === 'csv' || e === 'tsv' ? texteDe(f).then(function (t) { return lignesDeTexte(t); })
      : Promise.all([xlsx(), octets(f)]).then(function (r) {
        var wb = r[0].read(new Uint8Array(r[1]), { type: 'array', cellDates: true });
        var ws = wb.Sheets[wb.SheetNames[0]];
        return r[0].utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' });
      });
    return lire.then(function (lignes) {
      lignes = (lignes || []).map(function (l) { return l.map(propre); }).filter(function (l) { return l.some(Boolean); });
      if (!lignes.length) throw new Error('Le tableur est vide');
      var nom = String(f.name || 'Tableau').replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
      var spec = specDeLignes(lignes, nom), blocs = [];
      if (spec) blocs.push({ k: 'graph', spec: spec });
      blocs.push({ k: 'table', lignes: lignes.slice(0, 60), titre: nom });
      return { blocs: blocs, meta: { titre: nom }, notes: lignes.length > 60 ? ['Tableau de ' + lignes.length + ' lignes : seules les 60 premières sont reprises'] : [], seulementDonnees: true };
    });
  }
  function lignesDeTexte(t) {
    var L = String(t || '').replace(/\r\n?/g, '\n').split('\n').filter(function (l) { return l.trim(); });
    var sep = /\t/.test(L[0] || '') ? '\t' : (L[0] || '').split(';').length > (L[0] || '').split(',').length ? ';' : ',';
    return L.map(function (l) { return l.split(sep).map(function (c) { return propre(c.replace(/^"|"$/g, '')); }); });
  }
  // 1re colonne = catégories, colonnes de nombres = séries (1re ligne = noms si ce ne sont pas des nombres)
  function specDeLignes(lignes, titre, type) {
    if (lignes.length < 2 && (lignes[0] || []).length < 2) return null;
    var entete = lignes[0].slice(1).some(function (c) { return c && nombre(c) == null; }) || nombre(lignes[0][1]) == null;
    var corps = entete ? lignes.slice(1) : lignes, noms = entete ? lignes[0] : [];
    var nc = Math.max.apply(null, lignes.map(function (l) { return l.length; }));
    var series = [];
    for (var j = 1; j < nc; j++) {
      var v = corps.map(function (l) { return nombre(l[j]); });
      if (v.filter(function (x) { return x != null; }).length >= Math.max(1, corps.length * 0.6)) series.push({ nom: propre(noms[j]) || 'Série ' + (series.length + 1), valeurs: v });
    }
    if (!series.length || !corps.length || corps.length > 40) return null;
    var cats = corps.map(function (l) { return l[0] || ''; });
    var temps = cats.filter(function (c) { return /^(\d{4}|\d{1,2}[\/.-]\d{1,2}([\/.-]\d{2,4})?|janv|f[ée]v|mars|avr|mai|juin|juil|ao[uû]|sept|oct|nov|d[ée]c|j\d+|journ[ée]e)/i.test(c); }).length > cats.length * 0.6;
    var longs = cats.some(function (c) { return c.length > 14; });
    return { type: type || (temps && corps.length > 3 ? 'courbe' : longs || corps.length > 8 ? 'barresH' : 'barres'), titre: titre || '', categories: cats, series: series.slice(0, 8) };
  }
  // graphique écrit à la main dans un JSON : { type, titre, categories|etiquettes, series|valeurs } ou { donnees: [[...]] }
  function normaliserSpec(d) {
    if (!d || typeof d !== 'object') return null;
    var TYPES = { barres: 'barres', colonnes: 'barres', bar: 'barres', column: 'barres', barresh: 'barresH', horizontal: 'barresH', courbe: 'courbe', ligne: 'courbe', line: 'courbe', anneau: 'anneau', camembert: 'anneau', donut: 'anneau', pie: 'anneau' };
    var type = TYPES[String(d.type || '').toLowerCase()] || null;
    if (Array.isArray(d.donnees) || Array.isArray(d.lignes)) { var sp = specDeLignes((d.donnees || d.lignes).map(function (r) { return (Array.isArray(r) ? r : [r]).map(function (c) { return c == null ? '' : String(c); }); }), d.titre || '', type); return sp; }
    var cats = (d.categories || d.etiquettes || d.labels || []).map(function (c) { return String(c); });
    var series = Array.isArray(d.series) ? d.series.map(function (s, i) { return Array.isArray(s) ? { nom: 'Série ' + (i + 1), valeurs: s.map(nombre) } : { nom: String(s.nom || s.name || 'Série ' + (i + 1)), valeurs: (s.valeurs || s.values || s.data || []).map(nombre) }; }) : Array.isArray(d.valeurs) ? [{ nom: String(d.nom || d.titre || 'Valeurs'), valeurs: d.valeurs.map(nombre) }] : [];
    series = series.filter(function (s) { return s.valeurs.some(function (v) { return v != null; }); }).slice(0, 8);
    if (!series.length) return null;
    var n = Math.max.apply(null, series.map(function (s) { return s.valeurs.length; }));
    for (var i = 0; i < n; i++) if (cats[i] == null) cats[i] = String(i + 1);
    return { type: type || (n > 6 && cats.some(function (c) { return c.length > 14; }) ? 'barresH' : 'barres'), titre: String(d.titre || d.title || ''), categories: cats.slice(0, n), series: series };
  }
  function lireDonnees(t, titre, type) { return specDeLignes(lignesDeTexte(t), titre, type); }

  /* ================= Dessin des graphiques et tableaux (PNG, fond blanc, polices du site) ================= */
  function joliMax(m) { if (m <= 0) return 1; var p = Math.pow(10, Math.floor(Math.log10(m))), r = m / p; return (r <= 1 ? 1 : r <= 2 ? 2 : r <= 2.5 ? 2.5 : r <= 5 ? 5 : 10) * p; }
  function arrondi(x, X, Y, w, h, r) { r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2)); x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
  function coupe(x, t, max) { t = String(t); if (x.measureText(t).width <= max) return t; while (t.length > 1 && x.measureText(t + '…').width > max) t = t.slice(0, -1); return t + '…'; }
  function enBlob(c) { return new Promise(function (ok) { c.toBlob(function (b) { ok(b); }, 'image/png'); }); }
  function polices() { return document.fonts && document.fonts.load ? Promise.all([document.fonts.load('700 30px "League Spartan"'), document.fonts.load('400 26px "League Spartan"')]).catch(function () {}) : Promise.resolve(); }
  function graphique(spec) {
    return polices().then(function () {
      var W = 1600, H = spec.type === 'barresH' ? Math.max(700, 260 + spec.categories.length * 70) : 900;
      var c = document.createElement('canvas'); c.width = W; c.height = H;
      var x = c.getContext('2d'), M = 64, haut = M;
      x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.textBaseline = 'alphabetic';
      if (spec.titre) { x.fillStyle = ENCRE; x.font = '700 46px ' + POLICE; x.fillText(coupe(x, spec.titre, W - 2 * M), M, haut + 40); haut += 72; }
      var S = spec.series.slice(0, 8);
      // légende (au moins deux séries) : pastille + nom en encre du texte
      if (S.length > 1 && spec.type !== 'anneau') {
        x.font = '400 28px ' + POLICE; var lx = M;
        S.forEach(function (s, i) { var w = x.measureText(s.nom).width + 60; if (lx + w > W - M) { lx = M; haut += 44; } x.fillStyle = COUL[i]; arrondi(x, lx, haut + 6, 24, 24, 5); x.fill(); x.fillStyle = ENCRE; x.fillText(s.nom, lx + 34, haut + 28); lx += w; });
        haut += 64;
      }
      if (spec.type === 'anneau') { anneau(x, spec, W, H, M, haut); return enBlob(c); }
      var valeurs = []; S.forEach(function (s) { s.valeurs.forEach(function (v) { if (v != null) valeurs.push(v); }); });
      // graduations rondes (pas de 1, 2, 2,5 ou 5 × 10ⁿ) : 0, 1, 2, 3, 4 plutôt que 0, 1,25, 2,5…
      var vmax = Math.max.apply(null, valeurs.concat([0])), vmin = Math.min.apply(null, valeurs.concat([0]));
      var pasG = joliMax((vmax - vmin) / 4 || 1); if (valeurs.every(function (v) { return v === Math.round(v); })) pasG = Math.max(1, pasG);
      var maxi = Math.ceil(vmax / pasG) * pasG || pasG, mini = Math.floor(vmin / pasG) * pasG, nG = Math.round((maxi - mini) / pasG);
      var cats = spec.categories, n = cats.length;
      x.font = '400 26px ' + POLICE;
      if (spec.type === 'barresH') {
        var lg = Math.min(420, Math.max.apply(null, cats.map(function (t) { return x.measureText(t).width; })) + 20);
        var X0 = M + lg, X1 = W - M - 90, Y0 = haut + 10, Y1 = H - M - 40, bande = (Y1 - Y0) / n;
        var echX = function (v) { return X0 + (v - mini) / (maxi - mini) * (X1 - X0); };
        for (var g = 0; g <= nG; g++) { var gv = mini + pasG * g, gx = echX(gv); x.strokeStyle = GRILLE; x.lineWidth = 2; x.beginPath(); x.moveTo(gx, Y0); x.lineTo(gx, Y1); x.stroke(); x.fillStyle = ENCRE2; x.textAlign = 'center'; x.fillText(fr(gv), gx, Y1 + 36); }
        var eb = Math.min(46, (bande * 0.72) / S.length);
        cats.forEach(function (t, i) {
          var yc = Y0 + bande * i + bande / 2; x.fillStyle = ENCRE; x.textAlign = 'right'; x.fillText(coupe(x, t, lg - 20), X0 - 16, yc + 9);
          S.forEach(function (s, k) {
            var v = s.valeurs[i]; if (v == null) return;
            var yb = yc - (eb * S.length) / 2 + k * eb, xa = echX(Math.min(0, v)), xb = echX(Math.max(0, v));
            x.fillStyle = COUL[k]; arrondi(x, xa, yb + 1, Math.max(2, xb - xa), eb - 2, 4); x.fill();
            if (n * S.length <= 24) { x.fillStyle = ENCRE; x.textAlign = 'left'; x.font = '700 24px ' + POLICE; x.fillText(fr(v), xb + 10, yb + eb / 2 + 8); x.font = '400 26px ' + POLICE; }
          });
        });
        x.strokeStyle = ENCRE2; x.lineWidth = 2; x.beginPath(); x.moveTo(echX(0), Y0); x.lineTo(echX(0), Y1); x.stroke();
        return enBlob(c);
      }
      // barres verticales ou courbe
      var Y0v = haut + 20, Y1v = H - M - 60, X0v = M + 70, X1v = W - M - (spec.type === 'courbe' && S.length <= 4 ? 180 : 10);
      var echY = function (v) { return Y1v - (v - mini) / (maxi - mini) * (Y1v - Y0v); };
      for (var gg = 0; gg <= nG; gg++) { var vv = mini + pasG * gg, yy = echY(vv); x.strokeStyle = GRILLE; x.lineWidth = 2; x.beginPath(); x.moveTo(X0v, yy); x.lineTo(X1v, yy); x.stroke(); x.fillStyle = ENCRE2; x.textAlign = 'right'; x.fillText(fr(vv), X0v - 14, yy + 9); }
      var pas = (X1v - X0v) / n, chaque = Math.ceil(n / Math.floor((X1v - X0v) / 110));
      cats.forEach(function (t, i) { if (i % chaque) return; x.fillStyle = ENCRE; x.textAlign = 'center'; x.fillText(coupe(x, t, pas * chaque - 10), X0v + pas * i + pas / 2, Y1v + 40); });
      if (spec.type === 'courbe') {
        S.forEach(function (s, k) {
          x.strokeStyle = COUL[k]; x.lineWidth = 5; x.lineJoin = 'round'; x.beginPath(); var deb = false;
          s.valeurs.forEach(function (v, i) { if (v == null) { deb = false; return; } var px = X0v + pas * i + pas / 2, py = echY(v); if (!deb) { x.moveTo(px, py); deb = true; } else x.lineTo(px, py); });
          x.stroke();
          s.valeurs.forEach(function (v, i) { if (v == null || n > 24) return; var px = X0v + pas * i + pas / 2, py = echY(v); x.beginPath(); x.arc(px, py, 9, 0, Math.PI * 2); x.fillStyle = '#fff'; x.fill(); x.beginPath(); x.arc(px, py, 7, 0, Math.PI * 2); x.fillStyle = COUL[k]; x.fill(); });
          // étiquette directe en bout de courbe (4 séries au plus) : dernière valeur
          var dern = -1; s.valeurs.forEach(function (v, i) { if (v != null) dern = i; });
          if (dern >= 0 && S.length <= 4) { x.fillStyle = ENCRE; x.textAlign = 'left'; x.font = '700 26px ' + POLICE; x.fillText(fr(s.valeurs[dern]), X0v + pas * dern + pas / 2 + 18, echY(s.valeurs[dern]) + 9); x.font = '400 26px ' + POLICE; }
        });
      } else {
        var lb = Math.min(90, (pas * 0.74) / S.length);
        cats.forEach(function (t, i) {
          S.forEach(function (s, k) {
            var v = s.valeurs[i]; if (v == null) return;
            var xb = X0v + pas * i + pas / 2 - (lb * S.length) / 2 + k * lb, ya = echY(Math.max(0, v)), yb = echY(Math.min(0, v));
            x.fillStyle = COUL[k]; arrondi(x, xb + 1, ya, lb - 2, Math.max(2, yb - ya), 4); x.fill();
            if (n * S.length <= 16) { x.fillStyle = ENCRE; x.textAlign = 'center'; x.font = '700 24px ' + POLICE; x.fillText(fr(v), xb + lb / 2, v >= 0 ? ya - 12 : yb + 30); x.font = '400 26px ' + POLICE; }
          });
        });
      }
      x.strokeStyle = ENCRE2; x.lineWidth = 2; x.beginPath(); x.moveTo(X0v, echY(0)); x.lineTo(X1v, echY(0)); x.stroke();
      return enBlob(c);
    });
  }
  function anneau(x, spec, W, H, M, haut) {
    var s = spec.series[0], parts = spec.categories.map(function (t, i) { return { t: t, v: Math.max(0, s.valeurs[i] || 0) }; }).filter(function (p) { return p.v > 0; });
    if (parts.length > 8) { var reste = parts.slice(7).reduce(function (a, p) { return a + p.v; }, 0); parts = parts.slice(0, 7).concat([{ t: 'Autres', v: reste }]); }
    var tot = parts.reduce(function (a, p) { return a + p.v; }, 0) || 1, R = Math.min((H - haut - M) / 2, 300), cx = M + R + 20, cy = haut + (H - haut - M) / 2, a = -Math.PI / 2;
    parts.forEach(function (p, i) {
      var b = a + p.v / tot * Math.PI * 2; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, R, a, b); x.closePath(); x.fillStyle = COUL[i]; x.fill();
      x.strokeStyle = '#fff'; x.lineWidth = 4; x.stroke(); a = b;
    });
    x.beginPath(); x.arc(cx, cy, R * 0.58, 0, Math.PI * 2); x.fillStyle = '#fff'; x.fill();
    x.fillStyle = ENCRE; x.textAlign = 'center'; x.font = '700 52px ' + POLICE; x.fillText(fr(tot), cx, cy + 12); x.font = '400 26px ' + POLICE; x.fillStyle = ENCRE2; x.fillText(s.nom && s.nom !== 'Série 1' ? coupe(x, s.nom, R) : 'au total', cx, cy + 52);
    var lx = cx + R + 80, ly = cy - (parts.length * 64) / 2 + 30;
    parts.forEach(function (p, i) {
      x.fillStyle = COUL[i]; arrondi(x, lx, ly + i * 64 - 24, 30, 30, 6); x.fill();
      x.fillStyle = ENCRE; x.textAlign = 'left'; x.font = '400 30px ' + POLICE; x.fillText(coupe(x, p.t, W - lx - M - 170), lx + 46, ly + i * 64);
      x.font = '700 30px ' + POLICE; x.textAlign = 'right'; x.fillText(Math.round(p.v / tot * 100) + ' %', W - M, ly + i * 64);
    });
    return true;
  }
  function tableau(lignes, titre) {
    return polices().then(function () {
      lignes = lignes.slice(0, 60); var nc = Math.max.apply(null, lignes.map(function (l) { return l.length; }));
      var c = document.createElement('canvas'), x = c.getContext('2d'), F = 28, P = 22, M = 40;
      x.font = '400 ' + F + 'px ' + POLICE;
      var lg = []; for (var j = 0; j < nc; j++) lg[j] = Math.min(520, Math.max.apply(null, lignes.map(function (l, i) { x.font = (i === 0 ? '700 ' : '400 ') + F + 'px ' + POLICE; return x.measureText(l[j] || '').width; })) + P * 2);
      var total = lg.reduce(function (a, b) { return a + b; }, 0), W = Math.max(900, Math.min(2000, total + M * 2));
      if (total !== W - M * 2) { var k = (W - M * 2) / total; lg = lg.map(function (w) { return w * k; }); }
      var hl = F + P * 1.3, ht = titre ? 80 : 0, H = M * 2 + ht + hl * lignes.length;
      c.width = W; c.height = H; x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
      if (titre) { x.fillStyle = ENCRE; x.font = '700 40px ' + POLICE; x.fillText(coupe(x, titre, W - M * 2), M, M + 40); }
      var num = function (j) { return lignes.slice(1).filter(function (l) { return nombre(l[j]) != null; }).length > (lignes.length - 1) * 0.6; };
      lignes.forEach(function (l, i) {
        var y = M + ht + i * hl, xx = M;
        if (i === 0) { x.fillStyle = ENCRE; x.fillRect(M, y, W - M * 2, hl); } else if (i % 2 === 0) { x.fillStyle = '#f3f6f7'; x.fillRect(M, y, W - M * 2, hl); }
        for (var j = 0; j < nc; j++) {
          x.font = (i === 0 ? '700 ' : '400 ') + F + 'px ' + POLICE; x.fillStyle = i === 0 ? '#fff' : ENCRE;
          var droite = j > 0 && num(j); x.textAlign = droite ? 'right' : 'left';
          x.fillText(coupe(x, l[j] || '', lg[j] - P * 2), droite ? xx + lg[j] - P : xx + P, y + hl / 2 + F * 0.35);
          xx += lg[j];
        }
      });
      x.strokeStyle = '#d5dade'; x.lineWidth = 2; x.strokeRect(M, M + ht, W - M * 2, hl * lignes.length);
      return enBlob(c);
    });
  }
  function texteTableau(lignes) { return lignes.slice(0, 12).map(function (l) { return l.join(' : '); }).join(' ; ').slice(0, 400); }
  // légende courte (affichée sous l'image) : les chiffres restent lisibles dans « Chiffres » du graphique interactif
  function texteGraphique(s) { return s.titre ? s.titre : 'Graphique'; }
  function texteGraphiqueLong(s) { return (s.titre ? s.titre + '. ' : 'Graphique. ') + s.series.slice(0, 3).map(function (se) { return (s.series.length > 1 ? se.nom + ' : ' : '') + s.categories.slice(0, 10).map(function (c, i) { return c + ' ' + (se.valeurs[i] == null ? '-' : fr(se.valeurs[i])); }).join(', '); }).join(' ; ').slice(0, 380); }
  function svgEnPng(svg) {
    return new Promise(function (ok) {
      var im = new Image(), u = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
      im.onload = function () { var w = im.naturalWidth || 800, h = im.naturalHeight || 500, k = Math.max(1, Math.min(3, 1600 / w)); var c = document.createElement('canvas'); c.width = w * k; c.height = h * k; var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(ok, 'image/png'); };
      im.onerror = function () { URL.revokeObjectURL(u); ok(null); };
      im.src = u;
    });
  }

  /* ================= Assemblage : blocs → article ================= */
  function devinerSport(texte) {
    var best = null, n = 0;
    SPORTS.forEach(function (s) { var m = String(texte).match(s[1]); var k = m ? m.length : 0; if (k > n) { n = k; best = s[0]; } });
    return n >= 2 ? best : '';
  }
  function assembler(res, nomSource) {
    var blocs = res.blocs.filter(function (b) { return b.k !== 'rien'; }), meta = res.meta || {}, images = [], notes = (res.notes || []).slice();
    var ref = function (o) { images.push(o); return 'import:' + (images.length - 1); };
    // titre
    var iT = blocs.findIndex(function (b) { return b.k === 'titre' && b.t; }), titre = '';
    if (iT >= 0) { titre = blocs[iT].t; blocs.splice(iT, 1); }
    else if (meta.titre) titre = meta.titre;
    else { var iH = blocs.findIndex(function (b) { return (b.k === 'h' || b.k === 'p') && b.t.length < 140; }); if (iH >= 0 && iH < 3) { titre = blocs[iH].t; blocs.splice(iH, 1); } }
    blocs.filter(function (b) { return b.k === 'titre'; }).forEach(function (b) { b.k = 'h'; });
    // chapeau : sous-titre du document, sinon description de la page, sinon premier paragraphe court
    var dek = '', iC = blocs.findIndex(function (b) { return b.k === 'chapeau'; });
    if (iC >= 0) { dek = blocs[iC].t; blocs.splice(iC, 1); }
    var p1 = blocs.find(function (b) { return b.k === 'p'; });
    if (!dek && meta.dek && (!p1 || norm(p1.t).indexOf(norm(meta.dek).slice(0, 60)) !== 0)) dek = meta.dek;
    if (!dek && p1) { var suite = blocs[blocs.indexOf(p1) + 1]; if (p1.t.length <= 320 && !/[:;]$/.test(p1.t) && !(suite && suite.k === 'li') && blocs.filter(function (b) { return b.k === 'p'; }).length > 2) { dek = p1.t; blocs.splice(blocs.indexOf(p1), 1); } else { var ph = (p1.t.match(/^.{40,240}?[.!?…](\s|$)/) || [p1.t.slice(0, 200)])[0].trim(); dek = ph; } }
    // photo de une : celle de la page, sinon la première photo placée avant le texte
    var img = '', alt = '';
    if (meta.img) { img = ref({ src: meta.img, alt: titre }); alt = titre; blocs = blocs.filter(function (b) { return !(b.k === 'img' && b.src === meta.img); }); }
    else {
      var iI = blocs.findIndex(function (b) { return b.k === 'img'; });
      if (iI >= 0) { var b0 = blocs[iI]; img = ref({ blob: b0.blob, src: b0.src, alt: b0.alt || titre }); alt = b0.alt || titre; blocs.splice(iI, 1); }
    }
    // texte du site
    var L = [], taches = [];
    blocs.forEach(function (b) {
      if (b.k === 'p') L.push(b.t);
      else if (b.k === 'h') L.push('## ' + b.t.replace(/\s*[:.]$/, ''));
      else if (b.k === 'q') L.push('> ' + (/^[«"“]/.test(b.t) || /[»"”]/.test(b.t) ? b.t : '« ' + b.t + ' »'));
      else if (b.k === 'li') { var l = L[L.length - 1]; if (l && /^- /.test(l.split('\n').pop())) L[L.length - 1] = l + '\n- ' + b.t; else L.push('- ' + b.t); }
      else if (b.k === 'img') L.push('![' + sansCrochets(b.alt) + '](' + ref({ blob: b.blob, src: b.src, alt: b.alt }) + ')');
      else if (b.k === 'imgref') L.push('![' + sansCrochets(b.alt) + '](' + b.r + ')');
      else if (b.k === 'graph' && b.spec) { var o = { alt: texteGraphique(b.spec), graph: b.spec }; L.push('![' + sansCrochets(o.alt) + '](' + ref(o) + ')'); taches.push(graphique(b.spec).then(function (bl) { o.blob = bl; })); }
      else if (b.k === 'table') { var o2 = { alt: b.titre || 'Tableau', table: b.lignes, titreTable: b.titre || '' }; L.push('![' + sansCrochets(o2.alt) + '](' + ref(o2) + ')'); taches.push(tableau(b.lignes, b.titre).then(function (bl) { o2.blob = bl; })); }
      else if (b.k === 'video') { var iv = imageVideo(b.url); if (iv) L.push('![' + sansCrochets(b.alt || 'Vidéo') + '](' + iv + ')'); else L.push(b.url); }
      else if (b.k === 'svg') { var o3 = { alt: b.alt }; L.push('![' + sansCrochets(b.alt) + '](' + ref(o3) + ')'); taches.push(svgEnPng(b.svg).then(function (bl) { o3.blob = bl; })); }
    });
    var body = L.join('\n\n').replace(/\n{3,}/g, '\n\n').trim();
    var tout = titre + ' ' + dek + ' ' + body;
    var d = dateDe(meta.date);
    var mots = (dek + ' ' + body).replace(/!\[[^\]]*\]\([^)]*\)/g, '').split(/\s+/).filter(Boolean).length;
    var article = {
      title: titre, dek: dek, body: body, img: img, alt: alt,
      sport: meta.sport || devinerSport(tout) || 'Multisport', tag: meta.tag || '',
      date: meta.dateTexte || (d ? dateLabel(d) : dateLabel(new Date())), read: Math.max(1, Math.round(mots / 220)) + ' min',
      premium: !!meta.premium, author: meta.auteur && !/^(admin|administrat|user|utilisateur)/i.test(meta.auteur) ? meta.auteur : 'La rédaction',
      points: [], clubs: [], format: 'article', brouillon: true
    };
    if (d && !isNaN(d) && d < new Date()) article.creeLe = d.toISOString();
    if (meta.source && /^https?:/.test(meta.source)) article.sourceImport = meta.source;
    if (!titre) notes.push('Titre non trouvé : écrivez-le');
    return Promise.all(taches).then(function () {
      images.forEach(function (im) { if (!im.blob && !im.src) im.vide = true; });
      return { article: article, images: images, source: nomSource, notes: notes, pdf: res.pdf || null, seulementDonnees: !!res.seulementDonnees };
    });
  }

  /* ================= Articles d'un autre format JSON (blocs, HTML, images intégrées en base64) ================= */
  function dataEnBlob(u) {
    var m = String(u || '').match(/^data:([^;,]+)?(;base64)?,(.*)$/); if (!m) return null;
    try {
      var t = m[1] || 'application/octet-stream', bin = m[2] ? atob(m[3]) : decodeURIComponent(m[3]), u8 = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      return /^image\//.test(t) ? new Blob([u8], { type: t }) : null;
    } catch (e) { return null; }
  }
  function champ(o, noms) { for (var i = 0; i < noms.length; i++) { var v = o && o[noms[i]]; if (v != null && v !== '') return v; } return null; }
  function texteDe2(v) { if (v == null) return ''; if (Array.isArray(v)) return v.map(texteDe2).join(' '); if (typeof v === 'object') return texteDe2(champ(v, ['text', 'texte', 'content', 'contenu', 'value', 'html'])); return String(v).replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;|&rsquo;/g, '’').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim(); }
  function estPortable(a) {
    if (typeof a.body === 'string' || typeof a.texte === 'string' || Array.isArray(a.body)) return false;
    return ['blocks', 'blocs', 'content', 'contenu', 'contentHtml', 'html', 'corps', 'sections', 'markdown', 'text'].some(function (k) { return a[k] != null; });
  }
  // tableau sans ligne d'en-tête : en-têtes déduits du contenu des colonnes (date, score, points…)
  function enteteTableau(lignes, titre) {
    if (lignes.length < 2) return null;
    var nc = Math.max.apply(null, lignes.map(function (l) { return l.length; })), T = norm(titre || '');
    var typeDe = function (c) { c = String(c == null ? '' : c).trim(); if (/^\d{1,2}[\/.]\d{1,2}([\/.]\d{2,4})?$/.test(c)) return 'date'; if (/^\d+\s*[-–]\s*\d+$/.test(c)) return 'score'; if (/^\d+\s*(pts?|points)$/i.test(c)) return 'pts'; if (nombre(c) != null) return 'num'; return 'txt'; };
    var cols = []; for (var j = 0; j < nc; j++) { var ty = lignes.map(function (l) { return typeDe(l[j]); }); cols.push(ty); }
    // la première ligne ressemble-t-elle déjà à un en-tête ? (texte là où les autres lignes ont des chiffres ou des dates)
    var dejaTete = cols.some(function (ty) { var r = ty.slice(1); return ty[0] === 'txt' && r.filter(function (x) { return x !== 'txt'; }).length >= r.length * 0.8; });
    if (dejaTete) return null;
    var nums = [], tete = cols.map(function (ty, j) {
      var maj = {}; ty.forEach(function (x) { maj[x] = (maj[x] || 0) + 1; }); var t = Object.keys(maj).sort(function (a, b) { return maj[b] - maj[a]; })[0];
      if (t === 'date') return 'Date'; if (t === 'score') return 'Score'; if (t === 'pts') return 'Points';
      if (t === 'num') { nums.push(j); return ''; }
      if (/v,? *\d* *n|^\d+ *v/i.test(String(lignes[0][j]))) return 'Bilan';
      var avant = cols.slice(0, j).some(function (c) { return c[0] === 'txt'; });
      if (avant) return /effectif|staff|joueurs/.test(T) ? 'Noms' : '';
      if (/classement/.test(T)) return 'Équipe'; if (/resultat|calendrier|match|journee/.test(T)) return 'Adversaire'; if (/effectif|staff/.test(T)) return 'Poste';
      return '';
    });
    if (/classement/.test(T) && nums.length === 2) { tete[nums[0]] = 'Matchs'; tete[nums[1]] = 'Points'; }
    else if (/classement/.test(T) && nums.length === 1) tete[nums[0]] = 'Points';
    return tete.some(Boolean) ? tete : null;
  }
  function lignesTableau(b) {
    var rows = champ(b, ['rows', 'lignes', 'data', 'donnees', 'cells', 'body']) || [], head = champ(b, ['headers', 'header', 'columns', 'colonnes', 'entetes', 'head']);
    if (!Array.isArray(rows)) return null;
    var L = rows.map(function (r) { if (Array.isArray(r)) return r; if (r && typeof r === 'object') { if (!head) head = Object.keys(r); return head.map(function (k) { return r[k]; }); } return [r]; })
      .map(function (r) { return r.map(function (c) { return c == null ? '' : texteDe2(c); }); });
    var ajout = false;
    if (Array.isArray(head)) L.unshift(head.map(function (h) { return texteDe2(h && typeof h === 'object' ? champ(h, ['label', 'titre', 'title', 'name', 'nom']) : h); }));
    else { var t = enteteTableau(L, champ(b, ['title', 'titre', 'caption', 'legende']) || ''); if (t) { L.unshift(t); ajout = true; } }
    return L.length ? { lignes: L, ajout: ajout } : null;
  }
  function depuisPortable(a, nom) {
    var media = {}, notes = [], blocs = [], enteteAjoute = 0;
    (Array.isArray(a.media) ? a.media : Array.isArray(a.medias) ? a.medias : Array.isArray(a.images) ? a.images : []).forEach(function (m) { if (m && m.id != null) media[m.id] = m; });
    var image = function (src, alt) { var bl = /^data:/.test(src || '') ? dataEnBlob(src) : null; if (/^data:/.test(src || '') && !bl) return null; return bl ? { k: 'img', blob: bl, alt: alt || '', cle: String(src).length + ':' + String(src).slice(-40) } : src ? { k: 'img', src: src, alt: alt || '' } : null; };
    var unBloc = function (b) {
      if (b == null) return;
      if (typeof b === 'string') { blocs.push({ k: 'p', t: texteDe2(b) }); return; }
      var ty = String(champ(b, ['type', 'kind', 'k', 'bloc']) || '').toLowerCase(), t = texteDe2(champ(b, ['text', 'texte', 'content', 'contenu', 'value']));
      if (/^(h[1-6]|heading|titre|title|intertitre|subheading|subtitle|sous-titre)$/.test(ty)) { if (t) blocs.push({ k: 'h', t: t }); }
      else if (/^(p|paragraph|paragraphe|texte|text|para)$/.test(ty)) { if (t) blocs.push({ k: 'p', t: t }); }
      else if (/^(chapeau|lead|intro|standfirst|excerpt)$/.test(ty)) { if (t) blocs.push({ k: 'chapeau', t: t }); }
      else if (/quote|citation/.test(ty)) { var au = texteDe2(champ(b, ['author', 'auteur', 'source', 'cite'])); if (t) blocs.push({ k: 'q', t: au ? t + ' (' + au + ')' : t }); }
      else if (/^(list|liste|ul|ol|bullets|puces)$/.test(ty)) { (champ(b, ['items', 'elements', 'lignes', 'list']) || []).forEach(function (it) { var x = texteDe2(it); if (x) blocs.push({ k: 'li', t: x }); }); }
      else if (/^(image|photo|img|figure|picture|graphique|chart|graph|infographie)$/.test(ty)) {
        var spec = /graph|chart/.test(ty) ? normaliserSpec(champ(b, ['spec', 'data', 'donnees', 'chart']) || b) : null;
        if (spec) { if (!spec.titre) spec.titre = texteDe2(champ(b, ['title', 'titre', 'caption', 'legende'])); blocs.push({ k: 'graph', spec: spec }); return; }
        var m = media[champ(b, ['mediaId', 'media', 'imageId', 'ref'])] || {};
        var src = champ(b, ['src', 'url', 'image', 'href']) || champ(m, ['src', 'url', 'data']);
        var alt = texteDe2(champ(b, ['caption', 'legende', 'alt', 'title', 'titre']) || champ(m, ['caption', 'alt', 'legende']));
        var im = image(src, alt); if (im) blocs.push(im); else notes.push('Une image du bloc « ' + (alt || ty) + ' » est illisible');
      }
      else if (/^(table|tableau)$/.test(ty)) { var tb = lignesTableau(b); if (tb) { if (tb.ajout) enteteAjoute++; blocs.push({ k: 'table', lignes: tb.lignes, titre: texteDe2(champ(b, ['title', 'titre', 'caption', 'legende'])) }); } }
      else if (/video|embed|youtube|vimeo/.test(ty)) { var u = champ(b, ['url', 'src', 'href']); if (u) blocs.push({ k: 'video', url: String(u), alt: texteDe2(champ(b, ['caption', 'title', 'titre'])) }); }
      else if (ty === 'html') { blocs = blocs.concat(lireHtml(String(champ(b, ['html', 'content', 'value']) || '')).blocs); }
      else if (/^(separator|separateur|divider|hr|spacer)$/.test(ty)) { /* rien */ }
      else if (Array.isArray(b.blocks || b.blocs)) { if (t || b.title || b.titre) blocs.push({ k: 'h', t: t || texteDe2(b.title || b.titre) }); (b.blocks || b.blocs).forEach(unBloc); }
      else if (t) blocs.push({ k: 'p', t: t });
    };
    var B = a.blocks || a.blocs || a.sections;
    if (Array.isArray(B) && B.length) B.forEach(unBloc);
    else {
      var c = champ(a, ['content', 'contenu', 'contentHtml', 'html', 'corps', 'markdown', 'text']), f = String(a.contentFormat || a.format || '').toLowerCase();
      if (Array.isArray(c)) c.forEach(unBloc);
      else if (c) blocs = (f === 'html' || f === '' && /<\/?(p|h[1-6]|figure|img|table|div|ul)\b/i.test(c) ? lireHtml(String(c)) : lireTexte(String(c))).blocs;
      blocs.forEach(function (b) { if (b.k === 'img' && /^data:/.test(b.src || '')) { var bl = dataEnBlob(b.src); b.cle = b.src.length + ':' + b.src.slice(-40); b.blob = bl; delete b.src; } });
    }
    // photo de une : en tête, et retirée du texte si elle y figure aussi
    var hero = champ(a, ['heroImage', 'hero', 'img', 'image', 'cover', 'coverImage', 'featuredImage', 'imageUne', 'une']);
    if (hero && typeof hero === 'object') hero = champ(hero, ['src', 'url', 'data']);
    var heroAlt = texteDe2(champ(a, ['heroAlt', 'alt', 'imageAlt', 'coverAlt', 'heroCaption']));
    if (hero) {
      var h = image(String(hero), heroAlt);
      if (h) { blocs = blocs.filter(function (b) { return !(b.k === 'img' && ((h.cle && b.cle === h.cle) || (h.src && b.src === h.src))); }); blocs.unshift(h); }
    }
    var titre = texteDe2(champ(a, ['title', 'titre', 'headline']));
    blocs.unshift({ k: 'titre', t: titre });
    var dek = texteDe2(champ(a, ['excerpt', 'dek', 'chapeau', 'summary', 'resume', 'subtitle', 'sousTitre', 'standfirst', 'description', 'lead']));
    if (dek) blocs.splice(1, 0, { k: 'chapeau', t: dek });
    var sport = texteDe2(champ(a, ['sport', 'discipline', 'category', 'categorie']));
    var meta = { sport: sport, tag: texteDe2(champ(a, ['tag', 'rubrique', 'badge', 'competition', 'section'])), premium: !!champ(a, ['premium', 'abonnes', 'paywall']), auteur: texteDe2(champ(a, ['author', 'auteur', 'signature', 'byline'])), date: champ(a, ['publishedAt', 'datePublication', 'date', 'createdAt', 'creeLe']) };
    var dd = dateDe(meta.date); if (meta.date && !dd) meta.dateTexte = String(meta.date);
    var ed = champ(a, ['editorialNotes', 'notes', 'notesRedaction']);
    if (Array.isArray(ed)) ed.forEach(function (n) { var x = texteDe2(n); if (x) notes.push('Note du fichier : ' + x); }); else if (ed) notes.push('Note du fichier : ' + texteDe2(ed));
    var src = champ(a, ['sources', 'source']);
    if (src) notes.push('Sources indiquées : ' + (Array.isArray(src) ? src.map(texteDe2).join(' · ') : texteDe2(src)));
    if (enteteAjoute) notes.push(enteteAjoute + ' tableau' + (enteteAjoute > 1 ? 'x' : '') + ' sans en-tête : en-têtes ajoutés (Date, Score, Points…), vérifiez-les dans l’aperçu');
    return assembler({ blocs: blocs, meta: meta, notes: notes }, nom).then(function (br) {
      var x = br.article;
      if (dek) x.dek = dek;
      var slugv = champ(a, ['slug', 'id']); if (slugv) x.id = String(slugv).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
      var rt = champ(a, ['readingTime', 'tempsLecture', 'read']); if (rt != null) x.read = /min/.test(String(rt)) ? String(rt) : String(rt) + ' min';
      if (!meta.sport) x.sport = devinerSport(titre + ' ' + x.body) || 'Multisport';
      var pts = champ(a, ['points', 'keyPoints', 'aRetenir', 'highlights']); if (Array.isArray(pts)) x.points = pts.map(texteDe2).filter(Boolean).slice(0, 3);
      var cl = champ(a, ['clubs', 'club']), CL = root.CASA_CLUBS || [];
      (Array.isArray(cl) ? cl : cl ? [cl] : []).forEach(function (n) { n = texteDe2(n); var k = norm(n), c = CL.find(function (c) { return c && (c.id === n || norm(c.name || '') === k || norm(c.short || '') === k); }) || CL.find(function (c) { return c && c.name && (norm(c.name).indexOf(k) >= 0 || k.indexOf(norm(c.name)) >= 0); }); if (c && x.clubs.indexOf(c.id) < 0) x.clubs.push(c.id); else if (!c) br.notes.push('Club « ' + n + ' » non trouvé dans la liste des clubs : liez-le dans l’éditeur'); });
      if (meta.dateTexte) x.date = meta.dateTexte;
      return br;
    });
  }

  /* ================= Articles déjà au format du site (.json, contenus/articles.js) ================= */
  function lireExport(t, nom) {
    var s = String(t || '').trim(), data;
    var deb = s.indexOf('['), deb2 = s.indexOf('{');
    try { data = JSON.parse(s); } catch (e) {
      try { data = JSON.parse(s.slice(deb, s.lastIndexOf(']') + 1)); } catch (e2) { try { data = JSON.parse(s.slice(deb2, s.lastIndexOf('}') + 1)); } catch (e3) { throw new Error('« ' + nom + ' » n’est pas un export d’articles lisible'); } }
    }
    if (data && !Array.isArray(data)) data = data.articles || data.CASA_ARTICLES || (data.title ? [data] : null);
    if (!Array.isArray(data)) throw new Error('« ' + nom + ' » ne contient pas de liste d’articles');
    var ok = data.filter(function (a) { return a && typeof a === 'object' && (a.title || a.titre); });
    if (!ok.length) throw new Error('« ' + nom + ' » ne contient aucun article avec un titre');
    return Promise.all(ok.map(function (a) {
      if (estPortable(a)) return depuisPortable(a, nom);
      var x = Object.assign({}, a); if (!x.title && x.titre) x.title = x.titre; delete x.titre;
      if (!x.body && x.texte) x.body = x.texte; delete x.texte;
      if (Array.isArray(x.body)) x.body = x.body.join('\n\n');
      if (x.brouillon == null) x.brouillon = true;
      // supports interactifs décrits dans le JSON : « graphiques » et « tableaux », appelés dans le texte par ![légende](graphique:1) ou ![légende](tableau:1)
      var G = Array.isArray(x.graphiques) ? x.graphiques : [], T = Array.isArray(x.tableaux) ? x.tableaux : [], images = [], taches = [], notes = [];
      delete x.graphiques; delete x.tableaux;
      // notes de rédaction et sources : montrées sur la carte de relecture, jamais publiées
      [['editorialNotes', 'Note du fichier : '], ['notes', 'Note du fichier : '], ['sources', 'Sources indiquées : ']].forEach(function (c) {
        var v = x[c[0]]; if (v == null || c[0] === 'notes' && typeof v !== 'string' && !Array.isArray(v)) return;
        if (c[0] === 'sources') notes.push(c[1] + (Array.isArray(v) ? v.map(texteDe2).join(' · ') : texteDe2(v)));
        else (Array.isArray(v) ? v : [v]).forEach(function (n) { var t = texteDe2(n); if (t) notes.push(c[1] + t); });
        delete x[c[0]];
      });
      var lignes = String(x.body || '').split('\n').map(function (l) {
        var t = l.trim(), m = t.match(/^!\[([^\]]*)\]\((graphique|tableau):(\d+)\)$/);
        if (m) {
          var k = +m[3] - 1, d = m[2] === 'graphique' ? G[k] : T[k];
          if (!d) { notes.push('« ' + t + ' » : ' + m[2] + ' n°' + m[3] + ' absent du fichier'); return null; }
          if (m[2] === 'graphique') { var spec = normaliserSpec(d); if (!spec) { notes.push('Graphique n°' + m[3] + ' illisible'); return null; } var o = { alt: m[1] || texteGraphique(spec), graph: spec }; images.push(o); taches.push(graphique(spec).then(function (b) { o.blob = b; })); return '![' + sansCrochets(o.alt) + '](import:' + (images.length - 1) + ')'; }
          var tl = Array.isArray(d) ? d : d.lignes, tt = Array.isArray(d) ? '' : d.titre || '';
          if (!Array.isArray(tl)) { notes.push('Tableau n°' + m[3] + ' illisible'); return null; }
          tl = tl.map(function (r) { return (Array.isArray(r) ? r : [r]).map(function (c) { return c == null ? '' : String(c); }); });
          var o2 = { alt: m[1] || tt || 'Tableau', table: tl, titreTable: tt }; images.push(o2); taches.push(tableau(tl, tt).then(function (b) { o2.blob = b; })); return '![' + sansCrochets(o2.alt) + '](import:' + (images.length - 1) + ')';
        }
        if (estVideo(t) && !/\s/.test(t)) { var iv = imageVideo(t); return iv ? '![Vidéo](' + iv + ')' : l; }
        var mv = t.match(/^!\[([^\]]*)\]\((https?:[^)\s]+)\)$/); if (mv && estVideo(mv[2])) { var iv2 = imageVideo(mv[2]); return iv2 ? '![' + mv[1] + '](' + iv2 + ')' : l; }
        return l;
      }).filter(function (l) { return l !== null; });
      x.body = lignes.join('\n');
      // photos intégrées dans le fichier (data:…base64) : envoyées dans le stockage du site au lieu d'alourdir l'article
      var integree = function (u, alt) { var bl = dataEnBlob(u); if (!bl) return ''; images.push({ blob: bl, alt: alt || '' }); return 'import:' + (images.length - 1); };
      if (/^data:/.test(x.img || '')) x.img = integree(x.img, x.alt);
      x.body = x.body.replace(/!\[([^\]]*)\]\((data:[^)\s]+)\)/g, function (m, alt, u) { var r = integree(u, alt); return r ? '![' + alt + '](' + r + ')' : ''; });
      if (!x.read && x.body) x.read = Math.max(1, Math.round(x.body.split(/\s+/).length / 220)) + ' min';
      return Promise.all(taches).then(function () { return { article: x, images: images, source: nom, notes: notes, dejaAuFormat: true }; });
    }));
  }

  /* ================= Entrée ================= */
  function lireFichier(f, o) {
    var e = ext(f), type = String(f.type || '');
    if (/^image\//.test(type) || /^(jpe?g|png|webp|gif|heic|heif|avif)$/.test(e)) return Promise.resolve({ photo: f });
    if (e === 'json' || (e === 'js' && /articles/i.test(f.name))) return texteDe(f).then(function (t) { return lireExport(t, f.name); }).then(function (l) { return { exports: l }; });
    if (e === 'docx') return lireDocx(f, o.progres);
    if (e === 'pdf' || type === 'application/pdf') return lirePdf(f, o.progres);
    if (/^html?$/.test(e) || type === 'text/html') return texteDe(f).then(function (t) { return lireHtml(t); });
    if (/^(xlsx|xlsm|xls|ods|csv|tsv)$/.test(e)) return lireTableur(f);
    if (/^(md|markdown|txt|text)$/.test(e) || /^text\//.test(type)) return texteDe(f).then(lireTexte);
    if (e === 'doc') return Promise.reject(new Error('« ' + f.name + ' » est un ancien format Word (.doc) : ouvrez-le et enregistrez-le en .docx'));
    if (e === 'odt' || e === 'pages') return Promise.reject(new Error('« ' + f.name + ' » : enregistrez-le en Word (.docx) ou en PDF, puis importez-le'));
    return Promise.reject(new Error('« ' + f.name + ' » : format non pris en charge'));
  }
  function lireLien(url, o) {
    var u; try { u = new URL(String(url || '').trim()); } catch (e) { return Promise.reject(new Error('Adresse invalide : collez l’adresse complète, qui commence par https://')); }
    if (!o.jeton) return Promise.reject(new Error('Connectez-vous avec le compte administrateur pour lire un lien.'));
    if (o.progres) o.progres('Lecture de la page ' + u.hostname);
    return fetch('/api/lire-page', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + o.jeton }, body: JSON.stringify({ url: u.href }) })
      .then(function (r) { return r.json().catch(function () { throw new Error('La lecture des liens fonctionne sur le site en ligne. Ici : enregistrez la page (Ctrl+S) ou copiez-collez son contenu.'); }); }, function () { throw new Error('Connexion impossible : vérifiez internet et réessayez.'); })
      .then(function (d) {
        if (!d || !d.ok) throw new Error(((d && d.message) || 'La page n’a pas pu être lue.') + ' Vous pouvez enregistrer la page (Ctrl+S) ou en faire un PDF, puis l’importer.');
        if (d.base64 && /^image\//.test(d.type || '')) { var b2 = atob(d.base64), u2 = new Uint8Array(b2.length); for (var j = 0; j < b2.length; j++) u2[j] = b2.charCodeAt(j); return { blocs: [{ k: 'img', blob: new Blob([u2], { type: d.type }), alt: '' }], meta: {}, notes: ['Ce lien est une photo : écrivez le titre et le texte'] }; }
        if (d.base64) { var bin = atob(d.base64), u8 = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return lirePdf(new File([u8], 'page.pdf', { type: 'application/pdf' }), o.progres); }
        var r = lireHtml(d.texte, d.url || u.href);
        if (r.blocs.filter(function (b) { return b.k === 'p'; }).length < 2) throw new Error('Cette page affiche son contenu avec JavaScript : il ne peut pas être lu par le lien. Ouvrez-la, imprimez-la en PDF (Ctrl+P › Enregistrer en PDF) et importez le PDF.');
        return r;
      });
  }
  function lire(entree, o) {
    o = o || {};
    if (entree && entree.url) return lireLien(entree.url, o).then(function (r) { return assembler(r, entree.url).then(function (b) { return [b]; }); });
    if (entree && entree.html) { var r0 = lireHtml(entree.html, entree.base); if (entree.texte && r0.blocs.filter(function (b) { return b.k === 'p'; }).length < 1) r0 = lireTexte(entree.texte); return assembler(r0, 'Texte collé').then(function (b) { return [b]; }); }
    if (entree && entree.texte != null) return assembler(lireTexte(entree.texte), 'Texte collé').then(function (b) { return [b]; });
    var fichiers = Array.prototype.slice.call(entree || []), photos = [], docs = [], exports = [], donnees = [], erreurs = [];
    var chaine = Promise.resolve();
    fichiers.forEach(function (f) {
      chaine = chaine.then(function () {
        return lireFichier(f, o).then(function (r) {
          if (r.photo) photos.push(r.photo);
          else if (r.exports) exports = exports.concat(r.exports);
          else if (r.seulementDonnees) donnees.push({ r: r, nom: f.name });
          else docs.push({ r: r, nom: f.name });
        }, function (e) { erreurs.push((e && e.message) || ('« ' + f.name + ' » illisible')); });
      });
    });
    return chaine.then(function () {
      // photos et tableurs vont avec le document s'il n'y en a qu'un ; sans document, ils forment un article à part
      var extras = [];
      donnees.forEach(function (d) { extras = extras.concat(d.r.blocs); });
      photos.forEach(function (p) { extras.push({ k: 'img', blob: p, alt: '' }); });
      if (extras.length) {
        if (docs.length) docs[0].r.blocs = docs[0].r.blocs.concat(extras);
        else docs.push({ r: { blocs: [{ k: 'titre', t: donnees.length ? donnees[0].r.meta.titre : '' }].concat(extras), meta: {}, notes: donnees.length ? [] : ['Seulement des photos : écrivez le titre et le texte'] }, nom: photos.length + donnees.length > 1 ? (photos.length + donnees.length) + ' fichiers' : (fichiers[0] || {}).name });
        if (docs.length > 1) docs[0].r.notes = (docs[0].r.notes || []).concat(['Les photos et tableurs choisis avec plusieurs documents sont ajoutés au premier : déplacez-les si besoin']);
      }
      var out = Promise.resolve([]);
      docs.forEach(function (d) { out = out.then(function (acc) { if (o.progres) o.progres('Mise en page de « ' + d.nom + ' »'); return assembler(d.r, d.nom).then(function (b) { return acc.concat([b]); }); }); });
      return out.then(function (acc) {
        acc = acc.concat(exports);
        if (!acc.length) throw new Error(erreurs.join(' · ') || 'Aucun article trouvé dans ces fichiers');
        if (erreurs.length) acc[0].notes = acc[0].notes.concat(erreurs);
        return acc;
      });
    });
  }
  // Photos envoyées dans le stockage du site, puis repères import:N remplacés par leur adresse
  function finaliser(br, envoyer, progres) {
    var a = Object.assign({}, br.article), adr = {}, chaine = Promise.resolve(), n = 0, total = br.images.filter(function (im) { return !im.vide; }).length, gardees = 0;
    br.images.forEach(function (im, k) {
      chaine = chaine.then(function () {
        if (im.vide) return;
        n++; if (progres) progres('Envoi de l’image ' + n + ' sur ' + total);
        var source = im.blob ? Promise.resolve(im.blob) : lireImageDistante(im.src, br.jeton);
        return source.then(function (b) {
          if (!b) { if (im.src) { adr[k] = im.src; gardees++; } return; }
          var t = b.type || 'image/jpeg', nom = (im.graph ? 'graphique' : im.table ? 'tableau' : 'photo-import') + '.' + (t.split('/')[1] || 'jpg').replace('jpeg', 'jpg').replace('svg+xml', 'svg');
          return envoyer(new File([b], nom, { type: t })).then(function (u) { adr[k] = u + fragment(im, br.options); });
        });
      });
    });
    return chaine.then(function () {
      var rep = function (s) { return String(s || '').replace(/import:(\d+)/g, function (m, k) { return adr[k] || ''; }); };
      a.img = rep(a.img); a.body = rep(a.body).split('\n').filter(function (l) { return !/^!\[[^\]]*\]\(\)\s*$/.test(l.trim()); }).join('\n').replace(/\n{3,}/g, '\n\n');
      if (gardees) a._imagesDistantes = gardees;
      return a;
    });
  }
  // données des graphiques et tableaux, gardées dans l'adresse de l'image : la page de l'article les rend interactifs
  function fragment(im, options) {
    var I = root.CasaInteractifs; if (!I || (options && options.interactif === false)) return '';
    if (im.graph) return '#graphique=' + I.coder(im.graph);
    if (im.table) return '#tableau=' + I.coder({ titre: im.titreTable || '', lignes: im.table });
    return '';
  }
  // photo d'une autre page : lue directement si le site l'autorise, sinon par /api/lire-page (site en ligne)
  function lireImageDistante(src, jeton) {
    if (!src) return Promise.resolve(null);
    var ok = function (b) { return b && /^image\//.test(b.type) && b.size > 0 ? b : null; };
    return fetch(src, { mode: 'cors' }).then(function (r) { return r.ok ? r.blob() : null; }).then(ok).catch(function () { return null; }).then(function (b) {
      if (b || !jeton || !/^https?:/.test(src)) return b;
      return fetch('/api/lire-page', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + jeton }, body: JSON.stringify({ url: src, image: true }) })
        .then(function (r) { return r.json(); }).then(function (d) {
          if (!d || !d.ok || !d.base64 || !/^image\//.test(d.type || '')) return null;
          var bin = atob(d.base64), u8 = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
          return new Blob([u8], { type: d.type });
        }).catch(function () { return null; });
    });
  }
  // aperçu avant envoi : adresses provisoires des images
  function apercu(br) {
    var urls = br.images.map(function (im) { if (!im._url) im._url = im.blob ? URL.createObjectURL(im.blob) : (im.src || ''); return im._url + (im.blob ? fragment(im, br.options) : ''); });
    var rep = function (s) { return String(s || '').replace(/import:(\d+)/g, function (m, k) { return urls[k] || ''; }); };
    return Object.assign({}, br.article, { img: rep(br.article.img), body: rep(br.article.body) });
  }

  root.CasaImportArticles = { normaliserSpec: normaliserSpec, estVideo: estVideo, imageVideo: imageVideo, lire: lire, finaliser: finaliser, apercu: apercu, graphique: graphique, tableau: tableau, lireDonnees: lireDonnees, pageEnImage: pageEnImage, devinerSport: devinerSport, _blocs: { docx: lireDocx, pdf: lirePdf, html: lireHtml, texte: lireTexte } };
})(typeof window !== 'undefined' ? window : this);
