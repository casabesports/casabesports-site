/* Mise en forme automatique des textes saisis dans l'espace admin (gratuit, tout se passe dans le navigateur).
 *
 * Quand l'admin colle ou tape une information, ce module la remet en ordre pour une lecture cohérente :
 *  - horaires  : « Heures d'ouverture / Lun / 09:30 - 19:00 / … » (copié de Google) → « Du lundi au samedi : 9h30 – 19h » + « Dimanche : fermé »
 *  - adresse   : « 189 RUE DES MARAIS 50460 QUERQUEVILLE » → « 189 rue des Marais, 50460 Querqueville »
 *  - telephone : « 0258370030 » → « 02 58 37 00 30 » (un numéro par ligne, nom après un tiret)
 *  - email     : espaces, « mailto: » et majuscules retirés
 *  - city      : « Querqueville - Carentan-Les-Marais » → « Querqueville, Carentan-les-Marais »
 *  - site, app : « www.exemple.fr » → « https://www.exemple.fr »
 *  - textes    : espaces en trop, apostrophes, points de suspension, ponctuation française (espace avant : ; ! ?)
 *
 * Utilisé par js/admin.js (à la saisie, avec « Garder mon texte d'origine ») et par js/app.js (affichage des fiches partenaires).
 */
(function (root) {
  'use strict';

  var NBSP = '\u00A0';
  var JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
  var JOURS_ABR = [
    ['lundi', 'lun', 'lu', 'monday', 'mon', 'mo'],
    ['mardi', 'mar', 'ma', 'tuesday', 'tue', 'tu'],
    ['mercredi', 'mer', 'me', 'wednesday', 'wed', 'we'],
    ['jeudi', 'jeu', 'je', 'thursday', 'thu', 'th'],
    ['vendredi', 'ven', 've', 'friday', 'fri', 'fr'],
    ['samedi', 'sam', 'sa', 'saturday', 'sat'],
    ['dimanche', 'dim', 'di', 'sunday', 'sun', 'su']
  ];
  var JOUR_DE = {};
  JOURS_ABR.forEach(function (l, i) { l.forEach(function (n) { JOUR_DE[n] = i; }); });
  var JOUR_RE = Object.keys(JOUR_DE).sort(function (a, b) { return b.length - a.length; }).join('|');

  function sansAccent(s) { return String(s).normalize ? String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '') : String(s); }
  function maj1(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function espaces(s) { return String(s == null ? '' : s).replace(/\r\n?/g, '\n').replace(/[\t\u00A0\u202F\u2007]/g, ' ').replace(/ {2,}/g, ' '); }

  // ---------- Horaires ----------
  function heure(h, m) {
    h = Number(h); m = m == null || m === '' ? 0 : Number(m);
    if (isNaN(h) || isNaN(m) || h > 24 || m > 59) return null;
    if (h === 24 && m === 0) return 'minuit';
    if (h === 12 && m === 0) return '12h';
    return h + 'h' + (m ? (m < 10 ? '0' : '') + m : '');
  }
  var T = '(\\d{1,2})(?:\\s*(?:h|H|:|\\.)\\s*(\\d{2})?)?';
  var PLAGE = new RegExp(T + '\\s*(?:-|–|—|à|a|>|to|jusqu[’\']?à)\\s*' + T, 'g');
  function formerHeures(txt) {
    var t = espaces(txt).trim().replace(/^[:\-–—·,\s]+/, '').replace(/[\s,;.]+$/, '');
    if (!t) return '';
    var bas = sansAccent(t.toLowerCase());
    if (/ferme|clos|closed|repos|ferm\.?$/.test(bas)) return 'fermé';
    if (/24\s*h?\s*(\/|sur)\s*24|open 24|ouvert 24/.test(bas)) return 'ouvert 24h/24';
    var u = t.replace(/\bmidi\b/gi, '12h').replace(/\bminuit\b/gi, '24h');
    var plages = [], m, reste = u;
    PLAGE.lastIndex = 0;
    while ((m = PLAGE.exec(u))) {
      var a = heure(m[1], m[2]), b = heure(m[3], m[4]);
      if (!a || !b) return t;
      plages.push(a + ' – ' + b);
      reste = reste.replace(m[0], '');
    }
    if (!plages.length) return t.charAt(0).toLowerCase() + t.slice(1);
    // ce qui reste doit n'être que des séparateurs (« , », « et », « / ») ; sinon on garde le texte d'origine
    if (sansAccent(reste).replace(/\b(et|and|puis|de|from|des|du)\b/gi, '').replace(/[\s,;/&+|]/g, '') !== '') return t;
    return plages.join(', ');
  }
  // Repère les jours en début de ligne : « Lun », « Lundi : », « Du lundi au samedi », « lun-sam », « Lundi et mardi », « Tous les jours »
  var DEBUT_JOURS = new RegExp('^(?:(?:du|le|les)\\s+)?((?:' + JOUR_RE + ')\\.?)(?![a-zà-ÿ])((?:\\s*(?:-|–|—|à|au|,|et|&|/)\\s*(?:(?:le|les)\\s+)?(?:' + JOUR_RE + ')\\.?(?![a-zà-ÿ]))*)', 'i');
  function lireJours(ligne) {
    var l = ligne.trim();
    var bas = sansAccent(l.toLowerCase());
    var tous = /^(tous les jours|7\s*j?\s*\/\s*7|7 jours sur 7|everyday|every day|daily)\b\s*:?\s*/.exec(bas);
    if (tous) return { jours: [0, 1, 2, 3, 4, 5, 6], reste: l.slice(tous[0].length) };
    var m = DEBUT_JOURS.exec(bas);
    if (!m) return null;
    var tokens = (m[1] + (m[2] || '')).split(/\s*(-|–|—|\bà\b|\bau\b|,|\bet\b|&|\/)\s*/);
    var jours = [], i, prec = null, plage = false;
    for (i = 0; i < tokens.length; i++) {
      var tk = tokens[i].replace(/\./g, '').replace(/^(le|les)\s+/, '').trim();
      if (!tk) continue;
      if (/^(-|–|—|à|au)$/.test(tk)) { plage = true; continue; }
      if (/^(,|et|&|\/)$/.test(tk)) { plage = false; continue; }
      var j = JOUR_DE[tk];
      if (j == null) continue;
      if (plage && prec != null) { var k = prec; while (k !== j) { k = (k + 1) % 7; if (jours.indexOf(k) < 0) jours.push(k); } }
      else if (jours.indexOf(j) < 0) jours.push(j);
      prec = j; plage = false;
    }
    if (!jours.length) return null;
    // les abréviations (« Mer », « Di », « Mon »…) ne comptent que si la suite ressemble à des heures
    var reste = l.slice(m[0].length);
    if (JOURS.indexOf(m[1].replace(/\./, '')) < 0 && !/day$/.test(m[1]) && !m[2] && reste.trim() && !/^[\s:\-–]*(\d|ferm|clos|ouvert)/i.test(reste)) return null;
    return { jours: jours, reste: reste };
  }
  function nomJours(js) {
    if (js.length === 7) return 'Tous les jours';
    if (js.length === 1) return maj1(JOURS[js[0]]);
    if (js.length === 2) return maj1(JOURS[js[0]]) + ' et ' + JOURS[js[1]];
    return 'Du ' + JOURS[js[0]] + ' au ' + JOURS[js[js.length - 1]];
  }
  function horaires(texte) {
    var src = espaces(texte).trim();
    if (!src) return '';
    var lignes = src.split('\n').map(function (l) { return l.trim(); }).filter(Boolean)
      .map(function (l) { return l.replace(/\((?:[^)]*f[ée]ri[ée][^)]*|[^)]*holiday[^)]*)\)/gi, '').trim(); })
      .filter(function (l) {
        var b = sansAccent(l.toLowerCase());
        if (/^(heures?|horaires?)( d['’]ouverture)?( de la boutique| du magasin)?\s*:?$/.test(b)) return false;
        if (/peuvent (etre|varier)|suggerer (de nouveaux|des) horaires|modifier les horaires|signaler|hours might differ|suggest new hours/.test(b)) return false;
        return true;
      });
    var parJour = {}, notes = [], ordre = [], attente = null, trouve = false;
    function poser(js, h) { js.forEach(function (j) { if (parJour[j] == null) ordre.push(j); parJour[j] = parJour[j] ? parJour[j] + ', ' + h : h; }); }
    lignes.forEach(function (l) {
      var r = lireJours(l);
      if (r) {
        trouve = true;
        var h = formerHeures(r.reste);
        if (h) { poser(r.jours, h); attente = null; } else attente = r.jours;
        return;
      }
      if (attente) { var h2 = formerHeures(l); if (h2) poser(attente, h2); return; }
      notes.push(textePropre(l));
    });
    if (!trouve) return lignes.join('\n');
    // regroupe les jours qui se suivent avec les mêmes horaires
    var out = [], i = 0, js = ordre.slice().sort(function (a, b) { return a - b; });
    while (i < js.length) {
      var grp = [js[i]];
      while (i + 1 < js.length && js[i + 1] === js[i] + 1 && parJour[js[i + 1]] === parJour[js[i]]) { i++; grp.push(js[i]); }
      out.push(nomJours(grp) + ' : ' + parJour[grp[0]]);
      i++;
    }
    return out.concat(notes).join('\n');
  }
  // Lignes prêtes à afficher : [{ j: 'Du lundi au samedi', h: '9h30 – 19h' }]
  function horairesLignes(texte) {
    return horaires(texte).split('\n').map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) {
      var i = l.indexOf(' : ');
      if (i < 0) { var m = /^([^:]*?[^\d\s]):(?!\d)\s*(.*)$/.exec(l); if (m) return { j: m[1].trim(), h: m[2].trim() }; return { j: l, h: '' }; }
      return { j: l.slice(0, i).trim(), h: l.slice(i + 3).trim() };
    });
  }

  // ---------- Noms de communes, adresses ----------
  var PARTICULES = ['de', 'des', 'du', 'la', 'le', 'les', 'en', 'sur', 'sous', 'aux', 'au', 'et', 'lès', 'les', 'à', 'd', 'l'];
  var SIGLES = ['za', 'zi', 'zac', 'zae', 'zone', 'bp', 'cs', 'cedex', 'rn', 'rd', 'sncf', 'chu', 'ehpad', 'imm', 'bat'];
  var SIGLES_MAJ = ['za', 'zi', 'zac', 'zae', 'bp', 'cs', 'cedex', 'rn', 'rd', 'sncf', 'chu', 'ehpad'];
  var VOIES = ['rue', 'avenue', 'av', 'bd', 'boulevard', 'place', 'pl', 'chemin', 'ch', 'impasse', 'imp', 'allée', 'allee', 'route', 'rte', 'quai', 'cours', 'square', 'passage', 'rond-point', 'lieu-dit', 'hameau', 'résidence', 'residence', 'parc', 'zone', 'centre', 'galerie', 'esplanade', 'promenade', 'sentier', 'voie', 'cité', 'cite', 'lotissement', 'lot', 'domaine', 'rocade', 'village', 'carrefour', 'faubourg', 'fg', 'ruelle', 'venelle', 'sente', 'mail', 'parvis', 'port', 'commercial', 'commerciale', 'artisanale', 'industrielle', 'activités', 'activites', 'bis', 'ter', 'quater', 'bâtiment', 'batiment', 'bât', 'étage', 'etage', 'appartement', 'appt'];
  // Communes de la Manche et d'ailleurs dont les accents disparaissent quand elles sont écrites en capitales
  var ACCENTS = {
    'saint-lo': 'Saint-Lô', 'equeurdreville-hainneville': 'Équeurdreville-Hainneville', 'equeurdreville': 'Équeurdreville', 'bricquebec-en-cotentin': 'Bricquebec-en-Cotentin',
    'gonneville-le theil': 'Gonneville-le Theil', 'pont-hebert': 'Pont-Hébert', 'saint-pair-sur-mer': 'Saint-Pair-sur-Mer', 'sainte-mere-eglise': 'Sainte-Mère-Église',
    'condé-sur-vire': 'Condé-sur-Vire', 'conde-sur-vire': 'Condé-sur-Vire', 'tessy-bocage': 'Tessy-Bocage', 'percy-en-normandie': 'Percy-en-Normandie',
    'la haye': 'La Haye', 'periers': 'Périers', 'brehal': 'Bréhal', 'gavray-sur-sienne': 'Gavray-sur-Sienne', 'cerences': 'Cérences', 'ducey-les cheris': 'Ducey-Les Chéris',
    'pontorson': 'Pontorson', 'saint-hilaire-du-harcouet': 'Saint-Hilaire-du-Harcouët', 'mortain-bocage': 'Mortain-Bocage', 'villedieu-les-poeles-rouffigny': 'Villedieu-les-Poêles-Rouffigny',
    'villedieu-les-poeles': 'Villedieu-les-Poêles', 'saint-sauveur-le-vicomte': 'Saint-Sauveur-le-Vicomte', 'saint-vaast-la-hougue': 'Saint-Vaast-la-Hougue',
    'barfleur': 'Barfleur', 'quettehou': 'Quettehou', 'tollevast': 'Tollevast', 'martinvast': 'Martinvast', 'flamanville': 'Flamanville', 'siouville-hague': 'Siouville-Hague',
    'les pieux': 'Les Pieux', 'la hague': 'La Hague', 'la glacerie': 'La Glacerie', 'beaumont-hague': 'Beaumont-Hague', 'carentan-les-marais': 'Carentan-les-Marais',
    'cherbourg-en-cotentin': 'Cherbourg-en-Cotentin', 'cherbourg-octeville': 'Cherbourg-Octeville', 'barneville-carteret': 'Barneville-Carteret',
    'agneaux': 'Agneaux', 'coutances': 'Coutances', 'granville': 'Granville', 'avranches': 'Avranches', 'valognes': 'Valognes', 'caen': 'Caen', 'herouville-saint-clair': 'Hérouville-Saint-Clair',
    'evreux': 'Évreux', 'le havre': 'Le Havre', 'rouen': 'Rouen', 'saint-etienne': 'Saint-Étienne', 'orleans': 'Orléans', 'besancon': 'Besançon', 'nimes': 'Nîmes', 'beziers': 'Béziers'
  };
  function motCasse(w, premier) {
    if (!w) return w;
    var bas = w.toLowerCase(), net = sansAccent(bas).replace(/\./g, '');
    var el = /^([ld])['’](.+)$/.exec(bas);
    if (el) return (premier ? el[1].toUpperCase() : el[1]) + '’' + motCasse(el[2], true);
    if (SIGLES_MAJ.indexOf(net) >= 0) return w.toUpperCase();
    if (/^[rnd]\d+$/i.test(w)) return w.toUpperCase();
    if (/^\d+[a-z]?$/i.test(w)) return bas;
    if (!premier && PARTICULES.indexOf(bas) >= 0) return bas;
    return maj1(bas);
  }
  // « CARENTAN-LES-MARAIS » → « Carentan-les-Marais », « SAINT LO » reste tel quel sauf s'il est connu
  function commune(nom) {
    var t = espaces(nom).trim();
    if (!t) return t;
    var cle = sansAccent(t.toLowerCase()).replace(/\s*-\s*/g, '-').replace(/\bst-/g, 'saint-').replace(/\bste-/g, 'sainte-');
    if (ACCENTS[cle]) return ACCENTS[cle];
    var res = t.replace(/\s*-\s*/g, '-').split(/(\s+|-)/).map(function (p, i) { return /^(\s+|-)$/.test(p) ? p : motCasse(p, i === 0); }).join('');
    return res.replace(/\bSt-/g, 'Saint-').replace(/\bSte-/g, 'Sainte-');
  }
  function crie(s) { var l = String(s).replace(/[^A-Za-zÀ-ÿ]/g, ''); if (l.length < 4) return false; var u = l.replace(/[^A-ZÀ-Þ]/g, '').length; return u / l.length > 0.6; }
  function adresse(texte) {
    var t = espaces(texte).split('\n').map(function (l) { return l.trim().replace(/[,;]+$/, ''); }).filter(Boolean).join(', ');
    if (!t) return '';
    t = t.replace(/\s+,/g, ',').replace(/,(?=\S)/g, ', ').replace(/,\s*,/g, ',').replace(/\s*France$/i, '');
    var m = /^(.*?)(?:,\s*|\s+)(\d{5}|\d{2}\s\d{3})\s+(.+)$/.exec(t);
    var rue = m ? m[1] : t, cp = m ? m[2].replace(/\s/g, '') : '', ville = m ? m[3] : '';
    if (crie(rue)) {
      var mots = rue.split(/(\s+)/), vu = false;
      rue = mots.map(function (w) {
        if (/^\s+$/.test(w) || !w) return w;
        var net = sansAccent(w.toLowerCase()).replace(/[.,]/g, '');
        var r;
        if (/^\d/.test(w)) r = w.toLowerCase();
        else if (VOIES.indexOf(net) >= 0 && SIGLES_MAJ.indexOf(net) < 0) r = vu ? w.toLowerCase() : maj1(w.toLowerCase());
        else r = w.split('-').map(function (p, i) { return motCasse(p, i === 0 && (!vu || (PARTICULES.indexOf(p.toLowerCase()) < 0 && !/^[ld]['’]/i.test(p)))); }).join('-');
        if (!/^\d/.test(w)) vu = true;
        return r;
      }).join('');
      // « 189 Rue » → « 189 rue » : après un numéro, le type de voie s'écrit en minuscule
      rue = rue.replace(/^(\d+\s*(?:bis|ter|quater)?,?\s+)([A-ZÉ])([a-zé]+)/, function (all, a, b, c) { return VOIES.indexOf(sansAccent((b + c).toLowerCase())) >= 0 ? a + b.toLowerCase() + c : all; });
    }
    if (ville && (crie(ville) || /-(Les|La|Le|En|Sur|Sous|De|Des|Du)-/.test(ville))) {
      ville = ville.replace(/^(.*?)(\s+cedex(?:\s*\d+)?)?$/i, function (all, v, cx) { return commune(v) + (cx ? cx.toUpperCase() : ''); });
    }
    return m ? rue + ', ' + cp + NBSP + ville : rue;
  }
  // Champ « Ville » : une ou plusieurs communes
  function villes(texte) {
    var t = espaces(texte).trim();
    if (!t) return '';
    var parts = t.split(/\s+[-–—/·|]\s+|\s*[,;·|/]\s*|\s+et\s+/).map(function (p) { return p.trim(); }).filter(Boolean);
    return parts.map(function (p) { return (crie(p) || /-(Les|La|Le|En|Sur|Sous|De|Des|Du)(-|$)/.test(p) || p === p.toLowerCase()) ? commune(p) : p; }).join(', ');
  }

  // ---------- Téléphone ----------
  function numero(brut) {
    var s = String(brut).trim(), plus = /^\+|^00/.test(s);
    var d = s.replace(/\(0\)/g, '').replace(/\D/g, '');
    if (/^00/.test(s)) d = d.slice(2);
    if (plus && /^33\d{9}$/.test(d)) return '+33 ' + d.charAt(2) + ' ' + d.slice(3).replace(/(\d{2})(?=\d)/g, '$1 ');
    if (!plus && /^0\d{9}$/.test(d)) return d.replace(/(\d{2})(?=\d)/g, '$1 ');
    if (!plus && /^[1-9]\d{8}$/.test(d)) return ('0' + d).replace(/(\d{2})(?=\d)/g, '$1 ');
    return s.replace(/\s{2,}/g, ' ');
  }
  var NUM = /(?:\+|00)?\d[\d .\-()]{6,}\d/g;
  function telephone(texte) {
    var out = [];
    espaces(texte).split('\n').map(function (l) { return l.trim(); }).filter(Boolean).forEach(function (l) {
      var nums = l.match(NUM);
      if (!nums) { out.push(l); return; }
      // plusieurs numéros sur une ligne sans nom (« 02 33 … / 06 … ») : un par ligne
      var reste = l; nums.forEach(function (n) { reste = reste.replace(n, ''); });
      var nom = reste.replace(/^[\s\-–—:·,/]+|[\s\-–—:·,/]+$/g, '').replace(/^(tél|tel|téléphone|telephone|portable|fixe|mobile)\.?\s*:?\s*/i, '').replace(/^(ou|et)$/i, '').trim();
      if (nums.length > 1 && !nom) { nums.forEach(function (n) { out.push(numero(n)); }); return; }
      if (nom && crie(nom)) nom = nom.split(/(\s+|-)/).map(function (p) { return /^(\s+|-)$/.test(p) ? p : maj1(p.toLowerCase()); }).join('');
      out.push(nums.map(numero).join(' / ') + (nom ? ' - ' + nom : ''));
    });
    return out.join('\n');
  }

  // ---------- E-mail, liens ----------
  function email(texte) {
    var t = espaces(texte).replace(/mailto:/gi, '').trim();
    if (!t) return '';
    var trouves = t.match(/[^\s,;<>()"]+@[^\s,;<>()"]+\.[a-z]{2,}/gi);
    if (!trouves) return t.replace(/\s+/g, '');
    return trouves.map(function (e) { return e.toLowerCase().replace(/[.,;]+$/, ''); }).filter(function (e, i, a) { return a.indexOf(e) === i; }).join('\n');
  }
  function lien(texte) {
    var t = espaces(texte).trim();
    if (!t || /\s/.test(t)) return t;
    if (/^(https?:|mailto:|tel:|#|\/|assets\/)/i.test(t)) return t;
    if (/^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(t)) return 'https://' + t;
    return t;
  }

  // ---------- Textes ----------
  function textePropre(texte) {
    var t = espaces(texte);
    if (!t.trim()) return '';
    // on met de côté ce qu'il ne faut pas toucher : liens, e-mails, heures (09:30), balises
    var gardes = [];
    t = t.replace(/(https?:\/\/\S+|www\.\S+|[^\s@]+@[^\s@]+\.[a-z]{2,}|\d{1,2}:\d{2}|<[^>]+>|\[[^\]]*\]\([^)]*\))/gi, function (x) { gardes.push(x); return '\u0001' + (gardes.length - 1) + '\u0002'; });
    t = t.split('\n').map(function (l) {
      l = l.trim();
      if (crie(l) && l.replace(/[^A-Za-zÀ-ÿ]/g, '').length > 30) l = maj1(l.toLowerCase());
      return l
        .replace(/\.{3,}/g, '…')
        .replace(/([A-Za-zÀ-ÿ])'(?=[A-Za-zÀ-ÿ])/g, '$1’')
        .replace(/\s+([,.…)])/g, '$1')
        .replace(/([(])\s+/g, '$1')
        .replace(/([,;!?])(?=[A-Za-zÀ-ÿ])/g, '$1 ')
        .replace(/([a-zà-ÿ]{2})\.(?=[A-ZÀ-Þ][a-zà-ÿ])/g, '$1. ')
        .replace(/\s*([:;!?»])(?=\s|$|[.,])/g, function (all, p, off, str) { return (off === 0 ? '' : NBSP) + p; })
        .replace(/«\s*/g, '«' + NBSP)
        .replace(/ {2,}/g, ' ');
    }).join('\n').replace(/\n{3,}/g, '\n\n').trim();
    t = t.replace(/\u0001(\d+)\u0002/g, function (a, i) { return gardes[Number(i)]; });
    return maj1(t);
  }

  // ---------- Aiguillage par nom de champ ----------
  var TEXTES = /^(desc|description|perk|texte|text|resume|note|accroche|message|kicker|dek|lead|pourquoi|citation|moment|why|hook|motif|intro|chapo|legende|caption|bio|presentation|handiInfos|infos|avantage|sousTitre|soustitre|subtitle)$/;
  function genre(cle) {
    var k = String(cle || '');
    if (/En$/.test(k) && k !== 'En') return '';
    if (/^horaires?$|^heures$/.test(k)) return 'horaires';
    if (/^adresse$|^address$/.test(k)) return 'adresse';
    if (/^(telephone|tel|tél|phone|portable)$/.test(k)) return 'telephone';
    if (/^(email|e-mail|mail|courriel)$/.test(k)) return 'email';
    if (/^(city|ville|villes|commune)$/.test(k)) return 'ville';
    if (/^(site|app|siteWeb|website)$/.test(k)) return 'lien';
    if (TEXTES.test(k)) return 'texte';
    return '';
  }
  var PAR_GENRE = { horaires: horaires, adresse: adresse, telephone: telephone, email: email, ville: villes, lien: lien, texte: textePropre };
  function champ(cle, valeur) {
    if (typeof valeur !== 'string') return valeur;
    var g = genre(cle);
    if (!g || !valeur.trim()) return valeur;
    try { return PAR_GENRE[g](valeur); } catch (e) { return valeur; }
  }
  // vrai si seule l'espèce d'espace change (espace insécable), pour ne pas afficher de message inutile
  function memeTexte(a, b) { var n = function (s) { return String(s).replace(/[\u00A0\u202F]/g, ' ').replace(/ +/g, ' ').trim(); }; return n(a) === n(b); }
  // Fiche prête à afficher sur le site (sans toucher aux données enregistrées)
  function fiche(p) {
    if (!p || typeof p !== 'object') return p;
    var o = Object.assign({}, p);
    ['adresse', 'telephone', 'horaires', 'email', 'city'].forEach(function (k) { if (typeof o[k] === 'string' && o[k].trim()) o[k] = champ(k, o[k]); });
    return o;
  }

  var API = { champ: champ, genre: genre, concerne: function (k) { return !!genre(k); }, special: function (k) { var g = genre(k); return !!g && g !== 'texte'; },
    memeTexte: memeTexte, fiche: fiche, horaires: horaires, horairesLignes: horairesLignes, adresse: adresse, telephone: telephone, email: email, villes: villes, commune: commune, lien: lien, texte: textePropre, numero: numero };
  root.CasaMiseEnForme = API;

  // Fiche partenaire (carte de visite) : chaque information tient sur une ligne. Si une adresse ou un e-mail est trop long
  // pour l'écran, la taille du texte diminue juste assez (jusqu'à 12 px) ; en dernier recours seulement, il passe à la ligne.
  if (typeof document !== 'undefined' && typeof MutationObserver !== 'undefined') {
    var prevu = false;
    var ajuster = function () {
      prevu = false;
      var els = document.querySelectorAll('.pt-carte .pt-v:not(.pt-h), .pb-dl dd');
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        el.style.fontSize = ''; el.style.whiteSpace = '';
        if (el.scrollWidth <= el.clientWidth + 1) continue;
        var t = parseFloat(getComputedStyle(el).fontSize) || 16;
        while (t > 12 && el.scrollWidth > el.clientWidth + 1) { t -= 0.5; el.style.fontSize = t + 'px'; }
        if (el.scrollWidth > el.clientWidth + 1) el.style.whiteSpace = 'normal';
      }
    };
    var demander = function () { if (!prevu) { prevu = true; (root.requestAnimationFrame || setTimeout)(ajuster); } };
    var lancer = function () {
      new MutationObserver(function (ms) { for (var i = 0; i < ms.length; i++) { if (ms[i].addedNodes.length) { demander(); return; } } }).observe(document.body, { childList: true, subtree: true });
      root.addEventListener('resize', demander);
    };
    if (document.body) lancer(); else document.addEventListener('DOMContentLoaded', lancer);
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);

// Notes élégantes (2026-12-14) : typographie française dans les notes d'information.
// Espace insécable avant : ; ! ? » et après « , pour qu'aucun signe ne tombe seul en début de ligne.
(function (g) {
  if (!g.document || !g.MutationObserver) return;
  var SEL = '.tf-fond, .esp-hint, .mn-tips, .vs-info, .dc-info, .dc-alerte, .tr-note, .cl-locked, .pod-alerte, .bib-alerte, .cba-note, .cbp-note, .cz-info';
  function fixe(t) { return t.replace(/ ([?!:;»])/g, ' $1').replace(/« /g, '« '); }
  function traite(el) {
    var w = g.document.createTreeWalker(el, 4), n;
    while ((n = w.nextNode())) { var v = n.nodeValue; if (v && /[ «]/.test(v)) { var f = fixe(v); if (f !== v) n.nodeValue = f; } }
  }
  function balaye(root) {
    if (!root || root.nodeType !== 1) { if (root && root.nodeType === 3 && root.parentElement && root.parentElement.closest(SEL)) traite(root.parentElement.closest(SEL)); return; }
    if (root.matches(SEL)) traite(root); else if (root.closest && root.closest(SEL)) traite(root.closest(SEL));
    var l = root.querySelectorAll(SEL); for (var i = 0; i < l.length; i++) traite(l[i]);
  }
  var obs = new g.MutationObserver(function (ms) {
    obs.disconnect();
    for (var i = 0; i < ms.length; i++) { var m = ms[i]; if (m.type === 'characterData') balaye(m.target); else for (var j = 0; j < m.addedNodes.length; j++) balaye(m.addedNodes[j]); }
    obs.observe(g.document.body, { childList: true, subtree: true, characterData: true });
  });
  function lance() { balaye(g.document.body); obs.observe(g.document.body, { childList: true, subtree: true, characterData: true }); }
  if (g.document.body) lance(); else g.document.addEventListener('DOMContentLoaded', lance);
})(typeof window !== 'undefined' ? window : this);
