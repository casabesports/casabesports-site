/*
 * Casa Besports : importer résultats, calendriers, classements et stats depuis une capture d'écran,
 * un texte copié-collé ou un fichier (Espace admin › Résultats, pour les disciplines sans remontée automatique).
 *
 * Tout se passe dans le navigateur, gratuitement :
 *  - captures d'écran / photos (PNG, JPG, WEBP…) : lecture du texte par Tesseract.js (js/vendor/tesseract-7.0.0, français) ;
 *  - PDF : texte du PDF (pdf.js), ou lecture de l'image de la page si le PDF est un scan ;
 *  - Excel / LibreOffice (.xlsx, .xls, .ods) : SheetJS (js/vendor/xlsx-0.18.5) ;
 *  - Word / LibreOffice (.docx, .odt), page web enregistrée (.html), .csv, .tsv, .txt, agenda .ics.
 * Rien n'est inventé : le texte lu est montré, modifiable, et chaque ligne passe par un aperçu avant d'être ajoutée.
 *
 * CasaImportRes.extraire(fichier, { progres(texte) }) → Promise<{ texte, format }>
 * CasaImportRes.classement(texte)  → { lignes: [{ rang, team, nums: [] }], colonnes: ['pts','j',…], entete: bool, ignorees }
 * CasaImportRes.appliquer(ligne, colonnes) → { team, j, g, n, p, diff, pts }
 * CasaImportRes.stats(texte)       → { groupes: { 'Général': [{ label, h, a }] }, ignorees }
 * CasaImportRes.genre(texte)       → 'classement' | 'matchs' | 'stats' (devinette, l'admin peut changer)
 * CasaImportRes.rapprocher(nom, noms) → nom connu le plus proche (fautes de lecture) ou null
 */
(function (root) {
  var V = 'js/vendor/';
  var TESS = V + 'tesseract-7.0.0/', PDFJS = V + 'pdfjs-3.11.174/pdf.min.js', PDFJS_W = V + 'pdfjs-3.11.174/pdf.worker.min.js', XLSX_JS = V + 'xlsx-0.18.5/xlsx.core.min.js';

  function charge(src) {
    if (root.CasaCharge) return root.CasaCharge([src]);
    return new Promise(function (ok, ko) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { ko(new Error('Chargement impossible : ' + src)); }; document.head.appendChild(s); });
  }
  function ext(f) { return String((f && f.name) || '').toLowerCase().split('.').pop(); }
  function lireTexteFichier(f) { return new Promise(function (ok, ko) { var r = new FileReader(); r.onload = function () { ok(String(r.result || '')); }; r.onerror = function () { ko(r.error); }; r.readAsText(f); }); }
  function lireOctets(f) { return f.arrayBuffer ? f.arrayBuffer() : new Promise(function (ok, ko) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = function () { ko(r.error); }; r.readAsArrayBuffer(f); }); }

  // ---------- Lecture des captures (OCR) ----------
  var worker = null;
  function ocrWorker(progres) {
    if (worker) return worker;
    worker = charge(TESS + 'tesseract.min.js').then(function () {
      var base = new URL(TESS, location.href).href;
      return root.Tesseract.createWorker('fra', 1, {
        workerPath: base + 'worker.min.js', corePath: base + 'core', langPath: base + 'lang', gzip: false, cacheMethod: 'none',
        logger: function (m) { if (worker._progres && m && m.status) worker._progres(m); }
      });
    }).then(function (w) {
      // tableau ou liste : un seul bloc de texte, espaces gardés (colonnes)
      return w.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' }).then(function () { return w; });
    });
    worker.catch(function () { worker = null; });
    return worker;
  }
  var ETAPES = { 'loading tesseract core': 'Préparation du lecteur', 'initializing tesseract': 'Préparation du lecteur', 'loading language traineddata': 'Chargement du français', 'initializing api': 'Préparation du lecteur', 'recognizing text': 'Lecture du texte' };

  // Agrandit les petites captures, passe en niveaux de gris et remet le texte clair sur fond sombre en noir sur blanc
  function preparerImage(src) {
    var w = src.naturalWidth || src.width, h = src.naturalHeight || src.height;
    var k = Math.min(3, Math.max(1, 1800 / Math.max(1, w)));
    if (w * k * h * k > 16e6) k = Math.sqrt(16e6 / (w * h));
    var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
    var x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height);
    try {
      var d = x.getImageData(0, 0, c.width, c.height), p = d.data, somme = 0, i;
      for (i = 0; i < p.length; i += 4) { var g = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2]; p[i] = p[i + 1] = p[i + 2] = g; somme += g; }
      if (somme / (p.length / 4) < 115) for (i = 0; i < p.length; i += 4) { p[i] = p[i + 1] = p[i + 2] = 255 - p[i]; }
      x.putImageData(d, 0, 0);
    } catch (e) { /* image d'une autre origine : on la lit telle quelle */ }
    return c;
  }
  function imageDe(f) {
    return new Promise(function (ok, ko) {
      var u = URL.createObjectURL(f), im = new Image();
      im.onload = function () { ok(im); setTimeout(function () { URL.revokeObjectURL(u); }, 1000); };
      im.onerror = function () { URL.revokeObjectURL(u); ko(new Error('Image illisible (format non pris en charge par ce navigateur : enregistrez-la en PNG ou JPG)')); };
      im.src = u;
    });
  }
  function ocr(canvas, progres, prefixe) {
    return ocrWorker(progres).then(function (w) {
      worker._progres = function (m) { if (progres) progres((prefixe || '') + (ETAPES[m.status] || 'Lecture') + (m.progress ? ' · ' + Math.round(m.progress * 100) + ' %' : '')); };
      return w.recognize(canvas);
    }).then(function (r) { return nettoyerOcr((r && r.data && r.data.text) || ''); });
  }
  // fautes de lecture courantes dans les nombres : O → 0, l / I / | → 1, S → 5 entre chiffres
  function nettoyerOcr(t) {
    return String(t).split('\n').map(function (l) {
      return l.replace(/[“”«»]/g, '"').replace(/[‘’]/g, '\'')
        .replace(/(^|\s)[O](?=\d|\s|$)/g, '$10').replace(/(\d)[Oo](?=\d|\s|$)/g, '$10')
        .replace(/(^|\s)[lI|](?=\d)/g, '$11').replace(/(\d)[lI|](?=\d|\s|$)/g, '$11')
        .replace(/\s+$/, '');
    }).join('\n');
  }

  // ---------- PDF ----------
  function pdfjs() { return root.pdfjsLib ? Promise.resolve(root.pdfjsLib) : charge(PDFJS).then(function () { root.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_W; return root.pdfjsLib; }); }
  function lirePdf(f, progres) {
    return Promise.all([pdfjs(), lireOctets(f)]).then(function (r) { return r[0].getDocument({ data: new Uint8Array(r[1]) }).promise; }).then(function (doc) {
      var n = Math.min(doc.numPages, 20), textes = [], scan = false, chaine = Promise.resolve();
      for (var i = 1; i <= n; i++) (function (i) {
        chaine = chaine.then(function () { if (progres) progres('Lecture du PDF · page ' + i + ' / ' + n); return doc.getPage(i); }).then(function (page) {
          return page.getTextContent().then(function (tc) {
            var t = lignesPdf(tc.items || []);
            if (t.replace(/\s/g, '').length > 20) { textes.push(t); return; }
            // page sans texte : c'est un scan, on lit l'image de la page
            scan = true;
            var vp = page.getViewport({ scale: 1 }), k = Math.min(3, 2000 / vp.width), v2 = page.getViewport({ scale: k });
            var c = document.createElement('canvas'); c.width = Math.round(v2.width); c.height = Math.round(v2.height);
            return page.render({ canvasContext: c.getContext('2d'), viewport: v2 }).promise.then(function () { return ocr(preparerImage(c), progres, 'Page ' + i + ' / ' + n + ' · '); }).then(function (t2) { textes.push(t2); });
          });
        });
      })(i);
      return chaine.then(function () { return { texte: textes.join('\n'), format: scan ? 'PDF scanné (lu comme une image)' : 'PDF' }; });
    });
  }
  // remet les morceaux du PDF en lignes (même hauteur), avec une tabulation quand l'écart ressemble à une colonne
  function lignesPdf(items) {
    var L = [];
    items.forEach(function (it) {
      if (!it.str || !it.str.trim()) return;
      var x = it.transform[4], y = it.transform[5], h = Math.abs(it.transform[3]) || 10;
      var l = L.find(function (z) { return Math.abs(z.y - y) <= Math.max(2, h * 0.4); });
      if (!l) { l = { y: y, items: [] }; L.push(l); }
      l.items.push({ x: x, w: it.width || 0, s: it.str, h: h });
    });
    L.sort(function (a, b) { return b.y - a.y; });
    return L.map(function (l) {
      l.items.sort(function (a, b) { return a.x - b.x; });
      var out = '', fin = null;
      l.items.forEach(function (it) {
        if (fin != null) { var ecart = it.x - fin; out += ecart > it.h * 1.2 ? '\t' : (ecart > it.h * 0.15 ? ' ' : ''); }
        out += it.s; fin = it.x + it.w;
      });
      return out.replace(/ {2,}/g, ' ');
    }).join('\n');
  }

  // ---------- Tableurs ----------
  function lireTableur(f) {
    return Promise.all([charge(XLSX_JS), lireOctets(f)]).then(function (r) {
      var wb = root.XLSX.read(new Uint8Array(r[1]), { type: 'array', cellDates: true, dateNF: 'dd/mm/yyyy' });
      var t = wb.SheetNames.map(function (n) {
        var csv = root.XLSX.utils.sheet_to_csv(wb.Sheets[n], { FS: '\t', blankrows: false, rawNumbers: true, dateNF: 'dd/mm/yyyy' });
        return csv.split('\n').map(function (l) { return l.replace(/\t+$/, ''); }).filter(function (l) { return l.trim(); }).join('\n');
      }).filter(Boolean);
      return { texte: t.join('\n\n'), format: 'Tableur (' + ext(f) + ')' };
    });
  }

  // ---------- Word / LibreOffice : petit lecteur de fichier zip (sans bibliothèque) ----------
  function dezipper(buf, nom) {
    var dv = new DataView(buf), u8 = new Uint8Array(buf), i = buf.byteLength - 22;
    while (i >= 0 && dv.getUint32(i, true) !== 0x06054b50) i--;
    if (i < 0) return Promise.reject(new Error('Fichier abîmé'));
    var n = dv.getUint16(i + 10, true), p = dv.getUint32(i + 16, true), dec = new TextDecoder();
    for (var k = 0; k < n; k++) {
      var meth = dv.getUint16(p + 10, true), taille = dv.getUint32(p + 20, true), ln = dv.getUint16(p + 28, true), le = dv.getUint16(p + 30, true), lc = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
      var nm = dec.decode(u8.subarray(p + 46, p + 46 + ln));
      if (nm === nom) {
        var deb = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true), data = u8.subarray(deb, deb + taille);
        if (meth === 0) return Promise.resolve(dec.decode(data));
        if (typeof DecompressionStream === 'undefined') return Promise.reject(new Error('Navigateur trop ancien pour ce fichier : copiez-collez son texte'));
        return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
      }
      p += 46 + ln + le + lc;
    }
    return Promise.reject(new Error('Contenu introuvable dans le fichier'));
  }
  function lireBureautique(f) {
    var e = ext(f), nom = e === 'docx' ? 'word/document.xml' : 'content.xml';
    return lireOctets(f).then(function (b) { return dezipper(b, nom); }).then(function (xml) {
      var t = e === 'docx'
        ? xml.replace(/<\/w:tr>/g, '\n').replace(/<\/w:tc>/g, '\t').replace(/<\/w:p>/g, '\n').replace(/<w:tab\/>/g, '\t').replace(/<w:br\/>/g, '\n')
        : xml.replace(/<\/table:table-row>/g, '\n').replace(/<\/table:table-cell>/g, '\t').replace(/<\/text:p>|<\/text:h>/g, '\n').replace(/<text:tab\/>/g, '\t').replace(/<text:line-break\/>/g, '\n');
      t = t.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, '\'').replace(/&amp;/g, '&');
      // une cellule de tableau finit par « \n\t » : on remet la ligne du tableau sur une seule ligne
      t = t.replace(/\n\t/g, '\t').replace(/\t+\n/g, '\n').replace(/\n{3,}/g, '\n\n');
      return { texte: t, format: e === 'docx' ? 'Word' : 'LibreOffice' };
    });
  }
  // Données structurées des pages (schema.org SportsEvent / Event en JSON-LD) : une ligne « date heure Domicile - Extérieur » par match
  function evenementsJsonLd(doc) {
    var out = [];
    function nom(x) { return x && (typeof x === 'string' ? x : x.name) || ''; }
    function voir(o) {
      if (!o || typeof o !== 'object') return;
      if (Array.isArray(o)) { o.forEach(voir); return; }
      var t = [].concat(o['@type'] || []).join(' ');
      if (/Event/.test(t) && o.startDate) {
        var d = String(o.startDate).match(/(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/), dom = nom(o.homeTeam), ext = nom(o.awayTeam);
        if (!dom && Array.isArray(o.competitor) && o.competitor.length === 2) { dom = nom(o.competitor[0]); ext = nom(o.competitor[1]); }
        if (!dom && o.name && / [-–] | vs\.? /i.test(o.name)) { var p = o.name.split(/ [-–] | vs\.? /i); dom = p[0]; ext = p[1]; }
        if (d && dom && ext) { out.push(d[3] + '/' + d[2] + '/' + d[1] + (d[4] ? ' ' + d[4] + 'h' + d[5] : '') + '\n' + dom.trim() + ' - ' + ext.trim()); return; }
      }
      Object.keys(o).forEach(function (k) { if (o[k] && typeof o[k] === 'object') voir(o[k]); });
    }
    doc.querySelectorAll('script[type="application/ld+json"]').forEach(function (s) { try { voir(JSON.parse(s.textContent)); } catch (e) { /* bloc illisible */ } });
    return out;
  }
  function lireHtml(f) {
    return lireTexteFichier(f).then(function (h) {
      var doc = new DOMParser().parseFromString(h, 'text/html');
      var ld = evenementsJsonLd(doc), scripts = doc.querySelectorAll('script').length;
      doc.querySelectorAll('script,style,noscript,template,svg,nav,footer').forEach(function (n) { n.remove(); });
      doc.querySelectorAll('tr').forEach(function (tr) { tr.textContent = Array.prototype.map.call(tr.children, function (c) { return c.textContent.replace(/\s+/g, ' ').trim(); }).join('\t') + '\n'; });
      doc.querySelectorAll('br').forEach(function (b) { b.replaceWith('\n'); });
      doc.querySelectorAll('p,div,li,h1,h2,h3,h4,h5,h6,section,article').forEach(function (n) { n.append('\n'); });
      var texte = (doc.body ? doc.body.textContent : h).replace(/[ \u00a0]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
      if (ld.length) texte = ld.join('\n') + '\n\n' + texte;
      // page presque vide alors qu'elle contient beaucoup de scripts : elle s'affiche par JavaScript (données chargées après coup)
      var vide = !ld.length && texte.replace(/\s/g, '').length < 300 && scripts > 3;
      return { texte: texte, format: 'Page web', vide: vide };
    });
  }

  function extraire(f, o) {
    o = o || {};
    var e = ext(f), type = String(f.type || '');
    if (/^image\//.test(type) || /^(png|jpe?g|webp|gif|bmp|heic|heif|avif)$/.test(e)) {
      if (o.progres) o.progres('Ouverture de l’image');
      return imageDe(f).then(function (im) { return ocr(preparerImage(im), o.progres); }).then(function (t) { return { texte: t, format: 'Capture d’écran (lue automatiquement)' }; });
    }
    if (e === 'pdf' || type === 'application/pdf') return lirePdf(f, o.progres);
    if (/^(xlsx|xlsm|xls|ods)$/.test(e)) { if (o.progres) o.progres('Lecture du tableur'); return lireTableur(f); }
    if (/^(docx|odt)$/.test(e)) return lireBureautique(f);
    if (/^html?$/.test(e) || type === 'text/html') return lireHtml(f);
    if (e === 'doc') return Promise.reject(new Error('Ancien format Word (.doc) : enregistrez-le en .docx ou copiez-collez le texte'));
    return lireTexteFichier(f).then(function (t) { return { texte: t, format: e === 'ics' ? 'Agenda .ics' : (e ? e.toUpperCase() : 'Texte') }; });
  }

  // ---------- Lien d'une page : lu par la fonction /api/lire-page (functions/api/lire-page.js), puis traité comme un fichier ----------
  var DEJA_AUTO = [[/(^|\.)ffhandball\.fr$/, 'Le handball'], [/(^|\.)ffvbbeach\.org$/, 'Le volley']];
  var REFUS_CONNUS = [[/(^|\.)fff\.fr$/, 'La Fédération française de football (fff.fr)'], [/(^|\.)ffbb\.com$/, 'La Fédération française de basket (ffbb.com)'], [/(^|\.)ffr\.fr$/, 'La Fédération française de rugby (ffr.fr)']];
  var COPIER = 'Ouvrez la page dans votre navigateur, puis copiez-collez son texte ici (Ctrl+A, Ctrl+C, Ctrl+V ; sur téléphone : appui long › Tout sélectionner › Copier) ou faites une capture d’écran.';
  function erreur(message, extra) { return Object.assign(new Error(message), extra || {}); }
  function lireLien(adresse, jeton, progres) {
    var u; try { u = new URL(String(adresse || '').trim()); } catch (e) { return Promise.reject(erreur('Adresse de page invalide : collez l’adresse complète, qui commence par https://')); }
    var auto = DEJA_AUTO.find(function (d) { return d[0].test(u.hostname); });
    if (auto) return Promise.reject(erreur(auto[1] + ' se met déjà à jour tout seul chaque jour sur Le Terrain : inutile de l’importer.', { deja: true }));
    if (!jeton) return Promise.reject(erreur('Connectez-vous avec le compte administrateur pour lire un lien.'));
    var connu = REFUS_CONNUS.find(function (d) { return d[0].test(u.hostname); });
    if (progres) progres('Lecture de la page ' + u.hostname);
    return fetch('/api/lire-page', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + jeton }, body: JSON.stringify({ url: u.href }) })
      .then(function (r) { return r.json().catch(function () { throw erreur('La lecture des liens n’est pas disponible sur cette version du site (elle fonctionne sur le site en ligne). ' + COPIER, { pasDispo: true }); }); },
        function () { throw erreur('Connexion impossible : vérifiez internet et réessayez.'); })
      .then(function (d) {
        if (!d || !d.ok) {
          var refus = d && (d.raison === 'refus' || d.raison === 'robots');
          throw erreur((connu && refus ? connu[1] + ' n’autorise pas la lecture automatique de ses pages. ' : ((d && d.message) || 'La page n’a pas pu être lue.') + ' ') +
            (refus || (d && d.raison === 'injoignable') ? COPIER : ''), { refus: refus });
        }
        var nom = (u.pathname.split('/').filter(Boolean).pop() || u.hostname).slice(0, 80), f;
        if (d.base64) { var bin = atob(d.base64), u8 = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); f = new File([u8], nom.replace(/\.pdf$/i, '') + '.pdf', { type: 'application/pdf' }); }
        else {
          var t = d.type || 'text/html', e = /calendar/.test(t) ? '.ics' : /csv/.test(t) ? '.csv' : /html|xml/.test(t) ? '.html' : '.txt';
          f = /json/.test(t) ? new File([jsonEnTexte(d.texte)], nom + '.txt', { type: 'text/plain' }) : new File([d.texte], nom.replace(/\.[a-z0-9]+$/i, '') + e, { type: t });
        }
        return extraire(f, { progres: progres }).then(function (r) {
          if (r.vide || !String(r.texte || '').trim()) throw erreur((connu ? connu[1] + ' affiche ses résultats avec JavaScript : ' : 'Cette page affiche ses informations avec JavaScript : ') + 'son contenu ne peut pas être lu par le lien. ' + COPIER, { vide: true });
          return { texte: r.texte, format: 'page ' + u.hostname, url: d.url || u.href };
        });
      });
  }
  // une réponse JSON : chaque objet devient une ligne « valeur valeur… » (le lecteur de matchs ou de classement s'en sert ensuite)
  function jsonEnTexte(t) {
    var lignes = [];
    function voir(o) {
      if (Array.isArray(o)) { o.forEach(voir); return; }
      if (!o || typeof o !== 'object') return;
      var simples = Object.keys(o).filter(function (k) { return o[k] != null && typeof o[k] !== 'object'; }).map(function (k) { return String(o[k]); });
      if (simples.length >= 2) lignes.push(simples.join('\t'));
      Object.keys(o).forEach(function (k) { if (o[k] && typeof o[k] === 'object') voir(o[k]); });
    }
    try { voir(JSON.parse(t)); } catch (e) { return t; }
    return lignes.join('\n');
  }

  // ---------- Clubs : nom du club à partir du nom d'équipe (« AS Cherbourg 2 », « US Granville U17 » → club) ----------
  function nomClub(equipe) {
    var n = String(equipe || '').replace(/\s+/g, ' ').trim().replace(/\s*[([][^)\]]*[)\]]\s*$/, ''), avant;
    do { avant = n; n = n.replace(/\s+(\d{1,2}|I{1,3}|IV|[A-F]|U\s?\d{1,2}|-\s?\d{1,2}\s?ans|r[ée]serves?|f[ée]minines?|f[ée]m\.?|seniors?|v[ée]t[ée]rans?|jeunes)$/i, '').trim(); } while (n !== avant && n.length > 2);
    return n || String(equipe || '').trim();
  }

  // ---------- Classement ----------
  var COLS = ['pts', 'j', 'g', 'n', 'p', 'bp', 'bc', 'diff'];
  var ENTETES = [[/^(pts|points?|pt)$/, 'pts'], [/^(j|mj|jou[ée]s?|mat(ch)?s?|m|pj|gp)$/, 'j'], [/^(g|v|vic(t(oires?)?)?|gagn[ée]s?|w)$/, 'g'], [/^(n|nuls?|e|d?raw)$/, 'n'],
    [/^(p|d|d[ée]f(aites?)?|perdus?|l)$/, 'p'], [/^(bp|p\+|pour|marqu[ée]s?|\+|pp|ptsp|bm)$/, 'bp'], [/^(bc|c|contre|encaiss[ée]s?|-|pc|be)$/, 'bc'], [/^(diff?|dif|\+\/-|ga|goal-?average|[ée]cart|db)$/, 'diff']];
  function sansAccent(t) { return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function estNombre(t) { return /^[+\-−–]?\d{1,4}$/.test(String(t).trim()); }
  function nombre(t) { return parseInt(String(t).trim().replace(/[−–]/g, '-').replace(/^\+/, ''), 10); }
  // découpe en mots (tabulations comprises) : le nom de l'équipe est recollé ensuite
  function morceaux(l) { return String(l).trim().split(/\s+/).filter(Boolean); }
  function lireLigne(l) {
    // « 8.10 » : deux nombres collés par la lecture de la capture
    var m = morceaux(l).reduce(function (a, t) { return a.concat(/^\d{1,3}\.\d{1,3}$/.test(t) ? t.split('.') : [t]); }, []), illisible = 0;
    // bouts illisibles en fin de ligne (« =. », « — ») : une case mal lue, gardée vide
    while (m.length && /^[^A-Za-zÀ-ÿ0-9]{1,3}$/.test(m[m.length - 1])) { m.pop(); illisible++; }
    if (m.length < 4) return null;
    var fin = m.length; while (fin > 0 && estNombre(m[fin - 1])) fin--;
    // forme en lettres à la fin (« V V N D V » ou « VVNDV ») : retirée de la ligne
    var nums = m.slice(fin).map(nombre), tete = m.slice(0, fin), forme = '';
    if (nums.length < 3) {
      var f2 = tete.length; while (f2 > 0 && /^[VNDGP]{1,5}$/i.test(tete[f2 - 1])) f2--;
      if (f2 < tete.length) { forme = tete.slice(f2).join('').toUpperCase(); tete = tete.slice(0, f2); var f3 = tete.length; while (f3 > 0 && estNombre(tete[f3 - 1])) f3--; nums = tete.slice(f3).map(nombre); tete = tete.slice(0, f3); }
    }
    if (nums.length < 3) return null;
    var rang = null;
    if (tete.length && /^\d{1,2}(er|e|è|ème|\.|\))?$/i.test(tete[0])) { rang = parseInt(tete[0], 10); tete = tete.slice(1); }
    // débris de la capture avant le nom (logo, flèche de progression « ®1 », « (a) », « | », « 422 »…)
    while (tete.length > 1 && bout(tete[0])) tete = tete.slice(1);
    var team = tete.join(' ').replace(/^[\s.\-–—|·:,;)*]+|[\s.\-–—|·:,;(*]+$/g, '').replace(/\s+/g, ' ').trim();
    if (!/[A-Za-zÀ-ÿ]{2,}/.test(team) || team.length > 70) return null;
    return { rang: rang, team: team, nums: nums, illisible: illisible, forme: forme.replace(/P/g, 'D').replace(/G/g, 'V').slice(-5) };
  }
  function bout(t) { return /[®©@&|\[\]{}();\/\\#*°§«»<>=_~^%$£€+!?]/.test(t) || /^\d+$/.test(t) || t.length === 1 || /^\d+\W*$/.test(t) || /^\W+$/.test(t) || /^[a-z]\W$/.test(t); }
  function lireEntete(l) {
    var m = morceaux(sansAccent(l).toLowerCase()), out = [], vus = 0;
    m.forEach(function (t) {
      t = t.replace(/[.:]$/, '');
      var c = null; ENTETES.some(function (e) { if (e[0].test(t)) { c = e[1]; return true; } return false; });
      if (c) vus++;
      out.push(c || (/^(equipe|club|clubs|team|nom|rang|pos|#|cl|classement)$/.test(t) ? '#' : '?'));
    });
    if (vus < 3) return null;
    // on ne garde que les colonnes qui suivent le nom de l'équipe
    var i = out.length; while (i > 0 && out[i - 1] !== '#') i--;
    return out.slice(i).map(function (c) { return c === '?' ? '' : c; });
  }
  function classement(txt) {
    var lignes = String(txt || '').replace(/ /g, ' ').split(/\r?\n/), rows = [], entete = null, ign = 0;
    lignes.forEach(function (l) {
      if (!l.trim()) return;
      var r = lireLigne(l);
      if (r) { rows.push(r); return; }
      if (!entete) { var e = lireEntete(l); if (e) { entete = e; return; } }
      if (/\d/.test(l) && /[A-Za-z]{3}/.test(l)) ign++;
    });
    if (!rows.length) return { lignes: [], colonnes: [], entete: false, ignorees: ign };
    // nombre de colonnes chiffrées le plus courant : une équipe « AS Cherbourg 2 » garde son « 2 »
    var compte = {}; rows.forEach(function (r) { compte[r.nums.length] = (compte[r.nums.length] || 0) + 1; });
    var N = entete && entete.length >= 3 && compte[entete.length] ? entete.length : +Object.keys(compte).sort(function (a, b) { return compte[b] - compte[a] || a - b; })[0];
    rows = rows.filter(function (r) {
      if (r.nums.length === N + 1 && r.nums[0] >= 0) { r.team = (r.team + ' ' + r.nums[0]).trim(); r.nums = r.nums.slice(1); }
      if (r.nums.length < N && r.illisible && r.nums.length + r.illisible >= N) { while (r.nums.length < N) r.nums.push(NaN); r.trou = true; }
      if (r.nums.length !== N) { ign++; return false; }
      return true;
    });
    var cols = entete && entete.length >= N ? entete.slice(entete.length - N) : deviner(rows, N);
    return { lignes: rows, colonnes: cols, entete: !!(entete && entete.length >= N), parDefaut: !!cols.parDefaut, ignorees: ign };
  }
  // Sans en-tête : on cherche les colonnes qui « tiennent » (J = G + N + P, Diff = BP − BC, Pts = 3G + N…)
  function deviner(rows, N) {
    var col = function (c) { return rows.map(function (r) { return r.nums[c]; }); };
    var part = function (f) { var ok = 0; rows.forEach(function (r) { if (f(r.nums)) ok++; }); return ok / rows.length; };
    var cols = []; for (var z = 0; z < N; z++) cols.push('');
    var libre = function (c) { return !cols[c]; };
    var a, b, c, d, best = null;
    var ecart = function (c) { var v = col(c); return Math.max.apply(null, v) - Math.min.apply(null, v); };
    // j = g + n + p (avec nuls), sinon j = g + p ; les équipes ont joué à peu près le même nombre de matchs
    for (a = 0; a < N; a++) for (b = 0; b < N; b++) for (c = 0; c < N; c++) for (d = -1; d < N; d++) {
      var t = [a, b, c, d].filter(function (x) { return x >= 0; });
      if (new Set(t).size !== t.length || b > c || (d >= 0 && (b > d || d > c))) continue;
      if (col(a).some(function (x) { return x < 0; }) || !col(a).some(function (x) { return x > 0; }) || (rows.length > 2 && ecart(a) > 4)) continue;
      var s2 = part(function (v) { return v[a] === v[b] + v[c] + (d >= 0 ? v[d] : 0); });
      var sc = s2 + (d >= 0 ? 0.01 : 0) - (a > b ? 0.005 : 0);
      if (s2 >= 0.7 && (!best || sc > best.sc)) best = { a: a, b: b, c: c, d: d, sc: sc };
    }
    if (best) { cols[best.a] = 'j'; cols[best.b] = 'g'; cols[best.c] = 'p'; if (best.d >= 0) cols[best.d] = 'n'; }
    // diff = bp - bc, parmi les colonnes restantes
    best = null;
    for (a = 0; a < N; a++) for (b = 0; b < N; b++) for (c = 0; c < N; c++) {
      if (a === b || a === c || b === c || !libre(a) || !libre(b) || !libre(c)) continue;
      var s = part(function (v) { return v[c] === v[a] - v[b]; });
      var ok = col(c).some(function (x) { return x !== 0; });
      var sc2 = s + (col(c).some(function (x) { return x < 0; }) ? 0.05 : 0) + (a < b && b < c ? 0.02 : 0);
      if (ok && s >= 0.7 && (!best || sc2 > best.s)) best = { a: a, b: b, c: c, s: sc2 };
    }
    if (best) { cols[best.a] = 'bp'; cols[best.b] = 'bc'; cols[best.c] = 'diff'; }
    // rien trouvé (chiffres mal lus) : ordre le plus courant sur les sites des fédérations, à vérifier dans l'aperçu
    if (cols.indexOf('j') < 0) {
      var ORDRES = { 3: ['pts', 'j', 'diff'], 4: ['pts', 'j', 'g', 'p'], 5: ['pts', 'j', 'g', 'n', 'p'], 6: ['pts', 'j', 'g', 'n', 'p', 'diff'], 7: ['pts', 'j', 'g', 'n', 'p', 'bp', 'bc'],
        8: ['pts', 'j', 'g', 'n', 'p', 'bp', 'bc', 'diff'], 9: ['pts', 'j', 'g', 'n', 'p', '', 'bp', 'bc', 'diff'], 10: ['pts', 'j', 'g', 'n', 'p', '', 'bp', 'bc', '', 'diff'] };
      var o = ORDRES[N]; if (o) { cols = o.slice(); cols.parDefaut = true; return cols; }
    }
    var gi = cols.indexOf('g'), ni = cols.indexOf('n'), pi = cols.indexOf('p');
    // points : une colonne libre qui suit un barème connu, sinon la première ou la dernière libre
    if (gi >= 0) {
      var baremes = [[3, 1, 0], [2, 1, 0], [2, 0, 1], [4, 2, 0], [3, 2, 1], [2, 1, 1], [1, 0, 0]], trouve = -1;
      for (a = 0; a < N && trouve < 0; a++) if (libre(a)) baremes.some(function (k) {
        if (part(function (v) { return v[a] === k[0] * v[gi] + k[1] * (ni >= 0 ? v[ni] : 0) + k[2] * (pi >= 0 ? v[pi] : 0); }) >= 0.8) { trouve = a; return true; } return false;
      });
      if (trouve < 0) { if (libre(0)) trouve = 0; else if (libre(N - 1)) trouve = N - 1; }
      if (trouve >= 0) cols[trouve] = 'pts';
    } else if (N >= 1) { cols[0] = 'pts'; }
    return cols;
  }
  function appliquer(r, cols) {
    var o = { team: r.team, j: 0, g: 0, n: 0, p: 0, diff: 0, pts: 0, form: r.forme || '' }, bp = null, bc = null, aDiff = false;
    cols.forEach(function (c, i) {
      var v = r.nums[i]; if (v == null || isNaN(v)) return;
      if (c === 'bp') bp = v; else if (c === 'bc') bc = v; else if (c === 'diff') { o.diff = v; aDiff = true; } else if (c && o[c] != null) o[c] = v;
    });
    if (!aDiff && bp != null && bc != null) o.diff = bp - bc;
    if (r.trou) o._trou = true;
    return o;
  }

  // ---------- Statistiques d'un match ----------
  var GROUPES = /^(g[ée]n[ée]ral|attaque|d[ée]fense|milieu|discipline|distribution|passes|tirs|possession|physique|gardien|services?|r[ée]ception|bloc|rebonds?|m[ée]l[ée]es?|touches?|jeu au pied)$/i;
  function valeurStat(t) { var m = String(t).replace(',', '.').match(/^(\d+(?:\.\d+)?)\s*(%)?$/); return m ? parseFloat(m[1]) : null; }
  function stats(txt) {
    var groupes = {}, cur = 'Général', ign = 0;
    String(txt || '').split(/\r?\n/).forEach(function (l) {
      l = l.replace(/ /g, ' ').trim(); if (!l) return;
      var m = morceaux(l), h = null, a = null, label = '';
      if (m.length >= 3 && valeurStat(m[0]) != null && valeurStat(m[m.length - 1]) != null) { h = valeurStat(m[0]); a = valeurStat(m[m.length - 1]); label = m.slice(1, -1).join(' '); }
      else if (m.length >= 3 && valeurStat(m[m.length - 2]) != null && valeurStat(m[m.length - 1]) != null) { h = valeurStat(m[m.length - 2]); a = valeurStat(m[m.length - 1]); label = m.slice(0, -2).join(' '); }
      label = label.replace(/^[\s\-–—|·:]+|[\s\-–—|·:]+$/g, '');
      if (h != null && /[A-Za-zÀ-ÿ]{2,}/.test(label)) {
        if (/%/.test(l) && !/%/.test(label)) label += ' (%)';
        (groupes[cur] = groupes[cur] || []).push({ label: label, h: h, a: a });
        return;
      }
      if (GROUPES.test(sansAccent(l).replace(/[:\s]+$/, '')) || GROUPES.test(l.replace(/[:\s]+$/, ''))) { cur = l.replace(/[:\s]+$/, '').replace(/^./, function (c) { return c.toUpperCase(); }); return; }
      if (/\d/.test(l)) ign++;
    });
    return { groupes: groupes, ignorees: ign };
  }

  // ---------- Devinette du genre de données ----------
  function genre(txt) {
    var c = classement(txt), s = stats(txt), nm = 0;
    try { nm = root.CasaImportCal ? root.CasaImportCal.lire(txt).matches.length : 0; } catch (e) { nm = 0; }
    var ns = Object.keys(s.groupes).reduce(function (n, k) { return n + s.groupes[k].length; }, 0);
    var nc = c.lignes.filter(function (r) { return r.nums.length >= 4; }).length;
    if (nc >= 3 && nc >= nm) return 'classement';
    if (nm >= 1) return 'matchs';
    if (ns >= 3 && /possession|tirs|passes|corners?|fautes|rebonds|essais|aces|interceptions/i.test(txt)) return 'stats';
    if (nc >= 2) return 'classement';
    return 'matchs';
  }

  // ---------- Noms d'équipes lus de travers : rapprochement avec les équipes connues ----------
  function cle(t) { return sansAccent(t).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  function distance(a, b) {
    var m = a.length, n = b.length, p = [], i, j; for (j = 0; j <= n; j++) p[j] = j;
    for (i = 1; i <= m; i++) { var prec = p[0]; p[0] = i; for (j = 1; j <= n; j++) { var t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, prec + (a[i - 1] === b[j - 1] ? 0 : 1)); prec = t; } }
    return p[n];
  }
  function chiffres(k) { return (k.match(/\d+/g) || []).join(' '); }
  function rapprocher(nom, noms) {
    var k = cle(nom); if (!k) return null;
    var best = null, bs = 0;
    (noms || []).forEach(function (n) {
      var k2 = cle(n); if (!k2) return;
      if (k2 === k) { best = n; bs = 2; return; }
      if (bs >= 2 || chiffres(k) !== chiffres(k2)) return;
      var s = 1 - distance(k, k2) / Math.max(k.length, k2.length);
      if (s > bs) { bs = s; best = n; }
    });
    return bs >= 0.8 ? best : null;
  }

  var api = { extraire: extraire, lireLien: lireLien, nomClub: nomClub, jsonEnTexte: jsonEnTexte, classement: classement, appliquer: appliquer, stats: stats, genre: genre, rapprocher: rapprocher, nettoyerOcr: nettoyerOcr, lignesPdf: lignesPdf, COLS: COLS };
  root.CasaImportRes = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : this);
