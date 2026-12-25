/*
 * Casa Besports : générateur de statistiques BE+ pour les articles.
 *
 * À la relecture, l'administrateur ouvre « Statistiques » dans l'éditeur : BE+ lit les informations données par le
 * rédacteur (résultats, classement, buteurs, chiffres du match, calendrier, chiffres clés), fait les calculs
 * (points cumulés, victoires/nuls/défaites, buts pour et contre, domicile/extérieur, séries…) et dessine des cartes
 * data BE+ sur fond blanc (League Spartan, Mulish, Cormorant Garamond italique). Chaque carte est envoyée en PNG puis
 * insérée par « ![titre](adresse#graphique=…) » ou « #tableau=… » : sur la page de l'article elle devient interactive
 * (js/articles-interactifs.js, comme les articles importés) et va dans la
 * colonne de droite sur grand écran (dataBlocks dans js/app.js) et restent dans le fil sur téléphone.
 * Rien n'est inventé : une carte n'apparaît que si les chiffres sont écrits dans les informations du rédacteur.
 *
 * CasaStats.analyser(texte, options) → données lues ; CasaStats.cartes(donnees, options) → cartes proposées ;
 * CasaStats.dessiner(carte, options, numero) → Promise<Blob PNG> ; CasaStats.placer(corps, lignes) → corps ;
 * CasaStats.ouvrir({ texte, sport, equipe, competition, lire, ecrire, inserer, envoyer, dire })
 */
(function (root) {
  'use strict';

  /* ===================== outils ===================== */
  // fond blanc (comme les graphiques interactifs des articles) ; « blanc » = encre du texte, gardé pour les dessins
  var C = { fond: '#ffffff', panneau: '#f3f6f7', trait: '#e6e9ec', vert: '#00a383', bleu: '#257de0', or: '#c08a1e', rouge: '#e5484d', violet: '#6a4ce2', blanc: '#10283a', gris: '#5b6670', sous: '#4a5b6a' };
  var BANDE = [C.vert, C.bleu, C.or, C.rouge, C.violet];
  var TITRE = '"League Spartan", "Helvetica Neue", Arial, sans-serif', TEXTE = 'Mulish, "Helvetica Neue", Arial, sans-serif', ITAL = '"Cormorant Garamond", Georgia, serif';
  var LETTRE = '[A-Za-zÀ-ÖØ-öø-ÿ]';
  var GENERIQUES = 'as fc us es sc ac sm cs aj ol rc js jsc usm asm ca cms sco stade olympique club football foot handball hand basket basketball volley volleyball rugby union sportive sportif entente association la le les de du des l d b c d2 ii iii 2 3 reserve réserve feminines féminines u17 u18 u19 u20'.split(' ');

  function sansAccent(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function norm(s) { return sansAccent(s).toLowerCase().replace(/[’']/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function cle(nom) { var m = norm(nom).split(' ').filter(function (w) { return w && GENERIQUES.indexOf(w) < 0; }); return m.join(' ') || norm(nom); }
  function court(nom) {
    var t = String(nom || '').replace(/^(AS|FC|US|ES|SC|AC|SM|CS|AJ|RC|JS|USM|ASM|Stade|Olympique)\s+/i, '').trim();
    return t || String(nom || '');
  }
  function nombre(s) { return Number(String(s).replace(/\s/g, '').replace(',', '.')); }
  function fr(n, d) { return Number(n).toLocaleString('fr-FR', { maximumFractionDigits: d == null ? 1 : d }); }
  function deuxChiffres(n) { return String(n).padStart(2, '0'); }
  function saisonParDefaut() { var d = new Date(), y = d.getFullYear(); return d.getMonth() >= 6 ? y + ' — ' + (y + 1) : (y - 1) + ' — ' + y; }

  // points d'un match selon la discipline (barèmes français les plus courants ; modifiables dans la fenêtre)
  var BAREMES = { Football: [3, 1, 0], Handball: [3, 2, 1], Basketball: [2, 0, 1], Rugby: [4, 2, 0], Volley: [3, 0, 0], Volleyball: [3, 0, 0], Hockey: [3, 1, 0] };
  function bareme(sport) { return BAREMES[sport] || [3, 1, 0]; }
  function motMarque(sport) { return /basket|rugby/i.test(sport || '') ? 'points' : /volley|tennis/i.test(sport || '') ? 'sets' : 'buts'; }

  /* ===================== lecture des informations du rédacteur ===================== */
  var RE_PREFIXE = /^(?:(J(?:ourn[ée]e)?\s*\.?\s*(\d{1,2}))|(\d{1,2}[\/.]\d{1,2}(?:[\/.]\d{2,4})?))\s*[:\-–—.,]?\s*/i;
  var SEP_EQUIPES = '\\s+(?:[-–—]|vs\\.?|contre|face\\s+à)\\s+';
  var RE_SCORE_FIN = new RegExp('^(.*?' + LETTRE + '.*?)' + SEP_EQUIPES + '(.*?' + LETTRE + '.*?)\\s*[:,]?\\s+(\\d{1,3})\\s*[-–—:\\/]\\s*(\\d{1,3})$', 'i');
  var RE_SCORE_MILIEU = new RegExp('^(.*?' + LETTRE + '.*?)\\s+(\\d{1,3})\\s*[-–—:\\/]\\s*(\\d{1,3})\\s+(.*?' + LETTRE + '.*)$', 'i');
  var RE_STAT = new RegExp('^(' + LETTRE + '[A-Za-zÀ-ÖØ-öø-ÿ’\'. ]{1,32}?)\\s*:\\s*(\\d+(?:[.,]\\d+)?)\\s*(%?)\\s*(?:[-–—\\/]|à)\\s*(\\d+(?:[.,]\\d+)?)\\s*%?\\s*$', 'i');
  var RE_CHIFFRE = new RegExp('^(' + LETTRE + '[A-Za-zÀ-ÖØ-öø-ÿ’\'. ()-]{1,44}?)\\s*:\\s*(\\d[\\d\\s]*(?:[.,]\\d+)?)\\s*(%|€|k€|' + LETTRE + '{1,16}(?:\\s' + LETTRE + '{1,12})?)?\\s*$', 'i');
  var RE_CALENDRIER = new RegExp('^(\\d{1,2}[\\/.]\\d{1,2}(?:[\\/.]\\d{2,4})?)\\s*[:\\-–—]?\\s*(?:(?:à|vs\\.?|contre|c\\.)\\s+)?(' + LETTRE + '[^\\d:]{1,44}?)\\s*(?:\\((dom|ext|domicile|extérieur|exterieur|d|e)\\.?\\))?\\s*$', 'i');
  var RE_TETE_BUTEURS = /^(?:les\s+)?(?:meilleurs?\s+)?(buteurs?|buteuses?|marqueurs?|marqueuses?|passeurs?|passeuses?|passes\s+d[ée]cisives|r[ée]alisateurs?)(?:\s+(?:de\s+|d[’']|du\s+)?([^:]{1,40}?))?\s*(?::\s*(.*))?$/i;
  var RE_TETE_CLASSEMENT = /^(?:le\s+)?classement\b[^:]*:?\s*$/i;
  var RE_TETE_CALENDRIER = /^(?:le\s+)?(?:calendrier|programme|prochains?\s+matchs?|matchs?\s+[àa]\s+venir|rendez-vous|phase\s+retour)\b[^:]*:?\s*$/i;
  var RE_TETE_RESULTATS = /^(?:les\s+)?(?:r[ée]sultats?|matchs?\s+jou[ée]s|phase\s+aller|calendrier\s+des\s+r[ée]sultats)\b[^:]*:?\s*$/i;

  function lignesDe(texte) {
    return String(texte || '').replace(/\r/g, '').split('\n').reduce(function (acc, l) {
      if (/^!\[[^\]]*\]\([^)]*\)\s*$/.test(l.trim())) { acc.push(''); return acc; }
      l = l.replace(/^#{1,6}\s+|^>\s*|^\s*[-•*·▪►]\s+(?=\S)/, '').replace(/\*\*/g, '').trim();
      // plusieurs résultats sur une ligne, séparés par « ; » ou « | »
      if (/[;|]/.test(l) && l.split(/[;|]/).filter(function (x) { return /\d\s*[-–—:\/]\s*\d/.test(x); }).length > 1) l.split(/[;|]/).forEach(function (x) { acc.push(x.trim()); });
      else acc.push(l);
      return acc;
    }, []);
  }

  function lireResultat(l) {
    if (!l || l.length > 110 || !/\d\s*[-–—:\/]\s*\d/.test(l)) return null;
    var etiquette = '', note = '', m;
    if ((m = l.match(RE_PREFIXE))) { etiquette = m[2] ? 'J' + m[2] : m[3]; l = l.slice(m[0].length); }
    l = l.replace(/^(?:score(?:\s+final)?|r[ée]sultat|match|finale?)\s*:\s*/i, '');
    var mn = l.match(/\s*[([]([^)\]]{1,40})[)\]]\s*$/); if (mn) { note = mn[1].trim(); l = l.slice(0, mn.index).trim(); }
    l = l.replace(/\s*[.,]$/, '');
    var a, b, sa, sb;
    if ((m = l.match(RE_SCORE_FIN))) { a = m[1]; b = m[2]; sa = +m[3]; sb = +m[4]; }
    else if ((m = l.match(RE_SCORE_MILIEU))) { a = m[1]; sa = +m[2]; sb = +m[3]; b = m[4]; }
    else return null;
    a = a.replace(/[:,]\s*$/, '').trim(); b = b.replace(/[:,]\s*$/, '').trim();
    // des libellés de statistiques (« Tirs : 12 - 8 ») ne sont pas des équipes
    if (!a || !b || a.length > 42 || b.length > 42 || /:/.test(a) || /:/.test(b) || sa > 250 || sb > 250) return null;
    if (a.split(/\s+/).length > 6 || b.split(/\s+/).length > 6) return null;
    return { etiquette: etiquette, dom: a, ext: b, sa: sa, sb: sb, note: note };
  }

  // « Letan (12e, 54e), Nyobé 3 et Wade » → morceaux, sans couper dans les parenthèses
  function morceaux(t) {
    var res = [], cur = '', prof = 0; t = String(t || '').replace(/\s+et\s+/g, ',');
    for (var i = 0; i < t.length; i++) { var ch = t[i]; if (ch === '(') prof++; if (ch === ')') prof = Math.max(0, prof - 1); if (!prof && /[,;•]/.test(ch)) { res.push(cur); cur = ''; } else cur += ch; }
    res.push(cur); return res.map(function (x) { return x.trim(); }).filter(Boolean);
  }
  function lireButeurs(liste) {
    var res = [];
    morceaux(liste).forEach(function (x) {
      x = x.trim().replace(/[.]$/, ''); if (!x || !new RegExp(LETTRE).test(x)) return;
      var n = 1, m;
      if ((m = x.match(/^(.+?)\s*\(([^)]*)\)\s*$/))) {
        var dedans = m[2], minutes = dedans.match(/\d+\s*(?:e|ème|'|’|min)/gi), seul = dedans.match(/^\s*(?:x\s*)?(\d{1,3})\s*(?:buts?|pts?|points?|passes?)?\s*$/i);
        x = m[1]; n = seul ? +seul[1] : minutes ? minutes.length : (dedans.match(/\d+/g) || [1]).length;
        if (/s\.?\s*p\.?|c\.?\s*s\.?\s*c|contre\s+son\s+camp/i.test(dedans) && !seul) n = Math.max(1, n);
      } else if ((m = x.match(/^(.+?)\s*(?:[:x×]\s*|\s)(\d{1,3})\s*(?:buts?|pts?|points?|passes?)?$/i))) { x = m[1]; n = +m[2]; }
      x = x.replace(/^(?:par\s+)/i, '').trim();
      if (x.length < 2 || x.length > 40 || x.split(/\s+/).length > 5) return;
      var deja = res.find(function (r) { return norm(r.nom) === norm(x); });
      if (deja) deja.n += n; else res.push({ nom: x, n: n });
    });
    return res;
  }

  function analyser(texte, o) {
    o = o || {};
    var L = lignesDe(texte), d = { matchs: [], classement: [], buteurs: [], passeurs: [], stats: [], calendrier: [], chiffres: [], equipes: [] };
    var mode = '', butMode = null;
    L.forEach(function (l) {
      if (!l) { mode = ''; butMode = null; return; }
      var m;
      if (RE_TETE_CLASSEMENT.test(l)) { mode = 'classement'; return; }
      if (RE_TETE_CALENDRIER.test(l)) { mode = 'calendrier'; return; }
      if (RE_TETE_RESULTATS.test(l)) { mode = 'resultats'; return; }
      if ((m = l.match(RE_TETE_BUTEURS)) && l.length < 160) {
        var passe = /pass/i.test(m[1]), liste = m[3] || '';
        var cible = passe ? d.passeurs : d.buteurs;
        if (liste && !/^\d/.test(liste)) lireButeurs(liste).forEach(function (b) { var x = cible.find(function (r) { return norm(r.nom) === norm(b.nom); }); if (x) x.n += b.n; else cible.push(b); });
        butMode = liste ? null : cible; mode = liste ? '' : 'buteurs';
        return;
      }
      if (mode === 'buteurs' && butMode && l.length < 50 && !/\d\s*[-–—:\/]\s*\d/.test(l)) { lireButeurs(l).forEach(function (b) { var x = butMode.find(function (r) { return norm(r.nom) === norm(b.nom); }); if (x) x.n += b.n; else butMode.push(b); }); return; }
      var r = lireResultat(l);
      if (r) { d.matchs.push(r); return; }
      // classement : « 1. Avranches B 27 pts (11 j.) » ; sans « pts » seulement sous un titre « Classement »
      m = l.match(/^(\d{1,2})\s*(?:[.)°]|er|e|ème)?\s*[-–.]?\s*(.+?)\s*[:,–-]?\s+(\d{1,3})\s*(pts?|points?)?\.?\s*(?:[,(·–-]\s*(\d{1,2})\s*(?:j|m|matchs?|journ[ée]es?)\.?\s*\)?)?\s*$/i);
      if (m && (m[4] || mode === 'classement') && new RegExp(LETTRE).test(m[2]) && m[2].length <= 40) {
        d.classement.push({ rang: +m[1], nom: m[2].replace(/[\s:,–-]+$/, ''), pts: +m[3], j: m[5] ? +m[5] : null }); return;
      }
      if ((m = l.match(RE_STAT)) && !/^(score|r[ée]sultat|date|horaire|heure|saison)$/i.test(m[1].trim())) {
        d.stats.push({ nom: m[1].trim(), a: nombre(m[2]), b: nombre(m[4]), pc: !!m[3] }); return;
      }
      if ((m = l.match(RE_CALENDRIER)) && (mode === 'calendrier' || !/\d{2,}/.test(m[2]))) {
        var lieu = m[3] ? (/^d/i.test(m[3]) ? 'dom' : 'ext') : '';
        d.calendrier.push({ date: m[1].replace(/\./g, '/'), adv: m[2].trim().replace(/[.,]$/, ''), lieu: lieu }); return;
      }
      if ((m = l.match(RE_CHIFFRE)) && !/^(date|horaire|heure|saison|t[ée]l|tel|t[ée]l[ée]phone|adresse|code)/i.test(m[1].trim())) {
        d.chiffres.push({ nom: m[1].trim(), v: m[2].replace(/\s+/g, ' ').trim(), unite: (m[3] || '').trim() });
      }
    });
    d.classement.sort(function (a, b) { return a.rang - b.rang; });
    d.buteurs.sort(function (a, b) { return b.n - a.n; }); d.passeurs.sort(function (a, b) { return b.n - a.n; });

    // équipe suivie : celle donnée, sinon celle qui revient dans le plus de matchs
    var compte = {};
    d.matchs.forEach(function (x) { [x.dom, x.ext].forEach(function (n) { var k = cle(n); if (!compte[k]) compte[k] = { k: k, nom: n, n: 0 }; compte[k].n++; }); });
    d.equipes = Object.keys(compte).map(function (k) { return compte[k]; }).sort(function (a, b) { return b.n - a.n; });
    var suivie = null;
    if (o.equipe) {
      var ko = cle(o.equipe), mots = ko.split(' ');
      suivie = d.equipes.find(function (e) { return e.k === ko; }) || d.equipes.find(function (e) { return mots.some(function (w) { return w.length > 2 && e.k.split(' ').indexOf(w) >= 0; }); });
      d.equipe = suivie ? suivie.nom : o.equipe;
    } else if (d.matchs.length >= 2 && d.equipes[0].n > d.matchs.length / 2) { suivie = d.equipes[0]; d.equipe = suivie.nom; }
    var ks = suivie ? suivie.k : (d.equipe ? cle(d.equipe) : '');
    var nous = function (n) { if (!ks) return false; var k = cle(n); return k === ks || (ks.length > 2 && (k.indexOf(ks) >= 0 || ks.indexOf(k) >= 0)); };
    var B = o.bareme || bareme(o.sport);
    d.serie = [];
    d.matchs.forEach(function (x) {
      var aDom = nous(x.dom), aExt = !aDom && nous(x.ext);
      if (!aDom && !aExt) return;
      var pour = aDom ? x.sa : x.sb, contre = aDom ? x.sb : x.sa;
      var neutre = /\bn\b|neutre/i.test(x.note || ''), lieu = /\bext|d[ée]placement/i.test(x.note || '') ? 'ext' : /\bdom/i.test(x.note || '') ? 'dom' : neutre ? '' : aDom ? 'dom' : 'ext';
      var res = pour > contre ? 'V' : pour < contre ? 'D' : 'N';
      d.serie.push({ etiquette: x.etiquette, adv: aDom ? x.ext : x.dom, pour: pour, contre: contre, lieu: lieu, res: res, pts: res === 'V' ? B[0] : res === 'N' ? B[1] : B[2], note: x.note, coupe: /coupe|troph|challenge|amical/i.test(x.note || '') });
    });
    d.championnat = d.serie.filter(function (x) { return !x.coupe; });
    d.bareme = B;
    return d;
  }

  /* ===================== cartes proposées ===================== */
  function cartes(d, o) {
    o = o || {};
    var mot = motMarque(o.sport), Mot = mot.charAt(0).toUpperCase() + mot.slice(1), L = [], S = d.championnat, T = d.serie;
    var tous = function (f) { return T.filter(f).length; };
    if (T.length >= 2) {
      var v = tous(function (x) { return x.res === 'V'; }), n = tous(function (x) { return x.res === 'N'; }), df = tous(function (x) { return x.res === 'D'; });
      var bp = T.reduce(function (s, x) { return s + x.pour; }, 0), bc = T.reduce(function (s, x) { return s + x.contre; }, 0);
      var meilleure = 0, cour = 0; T.forEach(function (x) { cour = x.res === 'V' ? cour + 1 : 0; meilleure = Math.max(meilleure, cour); });
      var sansPerdre = 0; for (var i = T.length - 1; i >= 0 && T[i].res !== 'D'; i--) sansPerdre++;
      var clean = tous(function (x) { return x.contre === 0; });
      var tuiles = [[T.length, 'matchs'], [v, 'victoires', C.vert], [n, 'nuls', C.or], [df, 'défaites', C.rouge], [bp, mot + ' marqués', C.vert], [bc, mot + ' encaissés', C.rouge],
        [(bp - bc > 0 ? '+' : '') + (bp - bc), 'différence'], [fr(bp / T.length), mot + ' marqués par match'], [meilleure, 'meilleure série de victoires', C.vert]];
      if (S.length) tuiles.splice(1, 0, [S.reduce(function (s, x) { return s + x.pts; }, 0), 'points en championnat', C.or]);
      if (mot === 'buts') tuiles.push([clean, 'matchs sans encaisser', C.bleu]);
      if (sansPerdre >= 2) tuiles.push([sansPerdre, 'matchs sans défaite en cours', C.bleu]);
      L.push({ id: 'synthese', type: 'tuiles', titre: 'Le bilan en chiffres', sous: T.length + ' matchs • ' + v + ' victoire' + (v > 1 ? 's' : '') + ', ' + n + ' nul' + (n > 1 ? 's' : '') + ', ' + df + ' défaite' + (df > 1 ? 's' : ''), data: tuiles.slice(0, 12), mots: ['bilan', 'saison', 'chiffres', 'trêve', 'mi-saison', 'phase'] });
    }
    if (S.length >= 3) {
      var cumul = 0, pts = S.map(function (x) { cumul += x.pts; return cumul; });
      L.push({ id: 'points', type: 'courbe', titre: 'La trajectoire des points', sous: S.length + ' journées • ' + cumul + ' points sur ' + S.length * d.bareme[0], data: { valeurs: pts, etiquettes: S.map(function (x, i) { return x.etiquette || 'J' + (i + 1); }) }, mots: ['points', 'classement', 'série', 'trajectoire', 'leader', 'place'] });
    }
    if (T.length >= 2) L.push({ id: 'frise', type: 'frise', titre: 'La frise des résultats', sous: 'Match par match', data: T, mots: ['résultats', 'victoire', 'défaite', 'nul', 'série', 'battus', 'succès', 'revers'] });
    if (T.length >= 3) L.push({ id: 'marques', type: 'duo', titre: Mot + ' marqués et encaissés', sous: 'Par match • ' + T.reduce(function (s, x) { return s + x.pour; }, 0) + ' pour, ' + T.reduce(function (s, x) { return s + x.contre; }, 0) + ' contre', data: T, legende: [Mot + ' marqués', Mot + ' encaissés'], mots: [mot, 'attaque', 'défense', 'encaiss', 'marqu', 'efficac'] });
    var dom = S.filter(function (x) { return x.lieu === 'dom'; }), ext = S.filter(function (x) { return x.lieu === 'ext'; });
    if (dom.length && ext.length) {
      var bloc = function (l) { var p = l.reduce(function (s, x) { return s + x.pts; }, 0), max = l.length * d.bareme[0]; return { pc: max ? Math.round(p / max * 100) : 0, pts: p, max: max, v: l.filter(function (x) { return x.res === 'V'; }).length, n: l.filter(function (x) { return x.res === 'N'; }).length, d: l.filter(function (x) { return x.res === 'D'; }).length, bp: l.reduce(function (s, x) { return s + x.pour; }, 0), bc: l.reduce(function (s, x) { return s + x.contre; }, 0) }; };
      var bd = bloc(dom), be = bloc(ext);
      L.push({ id: 'lieux', type: 'lieux', titre: 'À domicile et à l’extérieur', sous: 'Part des points pris • domicile ' + bd.pc + ' %, extérieur ' + be.pc + ' %', data: { dom: bd, ext: be }, mots: ['domicile', 'extérieur', 'déplacement', 'réception', 'stade', 'chez'] });
    }
    if (d.matchs.length === 1) {
      var mm = d.matchs[0];
      L.push({ id: 'match', type: 'match', titre: d.stats.length >= 2 ? 'Le match en chiffres' : 'La fiche du match', sous: mm.dom + ' ' + mm.sa + ' – ' + mm.sb + ' ' + mm.ext + (mm.note ? ' • ' + mm.note : ''), data: { m: mm, stats: d.stats.slice(0, 8), buteurs: d.buteurs.slice(0, 6) }, mots: [norm(court(mm.dom)), norm(court(mm.ext)), 'match', 'score', 'possession', 'tirs', 'rencontre'] });
    } else if (d.stats.length >= 2) {
      L.push({ id: 'match', type: 'match', titre: 'Le match en chiffres', sous: 'Statistiques de la rencontre', data: { m: null, stats: d.stats.slice(0, 8), buteurs: [] }, mots: ['match', 'possession', 'tirs', 'domination', 'rencontre'] });
    }
    if (d.classement.length >= 3) {
      var mx = d.classement.slice(0, 12);
      L.push({ id: 'classement', type: 'classement', titre: 'Le classement', sous: (o.competition || 'Classement') + ' • ' + mx.length + ' premiers', data: mx, equipe: d.equipe, mots: ['classement', 'place', 'leader', 'podium', 'points', 'rang', 'tête'] });
    }
    if (d.buteurs.length >= 2 || (d.buteurs.length === 1 && d.buteurs[0].n > 1 && d.matchs.length !== 1)) {
      if (!(d.matchs.length === 1 && d.buteurs.length <= 6 && d.stats.length < 2))
        L.push({ id: 'buteurs', type: 'barresH', titre: /basket|rugby/i.test(o.sport || '') ? 'Les meilleurs marqueurs' : 'Les buteurs', sous: d.buteurs.reduce(function (s, x) { return s + x.n; }, 0) + ' ' + mot + ' • ' + d.buteurs.length + ' joueur' + (d.buteurs.length > 1 ? 's' : ''), data: d.buteurs.slice(0, 10), couleur: C.vert, mots: ['buteur', 'marqu', 'but', 'doublé', 'triplé'].concat(d.buteurs.slice(0, 3).map(function (b) { return norm(b.nom).split(' ').pop(); })) });
    }
    if (d.passeurs.length >= 2) L.push({ id: 'passeurs', type: 'barresH', titre: 'Les passeurs', sous: d.passeurs.reduce(function (s, x) { return s + x.n; }, 0) + ' passes décisives', data: d.passeurs.slice(0, 10), couleur: C.bleu, mots: ['passe', 'passeur', 'offrande', 'service'].concat(d.passeurs.slice(0, 3).map(function (b) { return norm(b.nom).split(' ').pop(); })) });
    if (d.calendrier.length >= 2) L.push({ id: 'calendrier', type: 'calendrier', titre: 'Les prochains rendez-vous', sous: 'Calendrier • ' + d.calendrier.length + ' matchs', data: d.calendrier.slice(0, 16), mots: ['retour', 'calendrier', 'prochain', 'programme', 'rendez-vous', 'venir', 'reprise'] });
    if (d.chiffres.length >= 2) L.push({ id: 'chiffres', type: 'tuiles', titre: 'Les chiffres clés', sous: 'Données transmises par la rédaction', data: d.chiffres.slice(0, 9).map(function (c, i) { return [c.v + (c.unite && c.unite.length <= 3 ? ' ' + c.unite : ''), (c.unite && c.unite.length > 3 ? c.unite + ' · ' : '') + c.nom, BANDE[i % 5]]; }), mots: d.chiffres.map(function (c) { return norm(c.nom).split(' ')[0]; }) });
    return L;
  }

  /* ===================== version interactive (js/articles-interactifs.js) =====================
     Sur la page de l'article, chaque carte devient un graphique (valeurs au survol, Barres / Courbe / Chiffres) ou un
     tableau triable, comme les articles importés ; l'image PNG sert à la Gazette, au partage et aux anciens navigateurs. */
  function interactif(c) {
    var d = c.data, G = function (type, cats, series) { return { graphique: { type: type, titre: c.titre, categories: cats, series: series } }; };
    var Tb = function (lignes) { return { tableau: { titre: c.titre, lignes: lignes } }; };
    var lieu = function (l) { return l === 'dom' ? 'Domicile' : l === 'ext' ? 'Extérieur' : ''; };
    switch (c.type) {
      case 'courbe': return G('courbe', d.etiquettes, [{ nom: 'Points cumulés', valeurs: d.valeurs }]);
      case 'duo': return G('barres', d.map(function (m) { return court(m.adv) + (m.lieu ? ' (' + (m.lieu === 'dom' ? 'dom.' : 'ext.') + ')' : ''); }), [{ nom: c.legende[0], valeurs: d.map(function (m) { return m.pour; }) }, { nom: c.legende[1], valeurs: d.map(function (m) { return m.contre; }) }]);
      case 'lieux': return G('barres', ['À domicile', 'À l’extérieur'], [{ nom: 'Points pris', valeurs: [d.dom.pts, d.ext.pts] }, { nom: 'Points possibles', valeurs: [d.dom.max, d.ext.max] }]);
      case 'barresH': return G('barresH', d.map(function (b) { return b.nom; }), [{ nom: c.id === 'passeurs' ? 'Passes décisives' : 'Buts', valeurs: d.map(function (b) { return b.n; }) }]);
      case 'frise': return Tb([['Match', 'Adversaire', 'Lieu', 'Score', 'Résultat']].concat(d.map(function (m, i) { return [m.etiquette || String(i + 1), court(m.adv) + (m.coupe && m.note ? ' (' + m.note + ')' : ''), lieu(m.lieu), m.pour + ' – ' + m.contre, { V: 'Victoire', N: 'Nul', D: 'Défaite' }[m.res]]; })));
      case 'classement': var avecJ = d.some(function (r) { return r.j; }); return Tb([['Rang', 'Équipe'].concat(avecJ ? ['J.'] : []).concat(['Pts'])].concat(d.map(function (r) { return [r.rang, r.nom].concat(avecJ ? [r.j == null ? '' : r.j] : []).concat([r.pts]); })));
      case 'calendrier': return Tb([['Date', 'Adversaire', 'Lieu']].concat(d.map(function (m) { return [m.date, m.adv, lieu(m.lieu)]; })));
      case 'tuiles': return Tb([['Indicateur', 'Valeur']].concat(d.map(function (t) { return [t[1].charAt(0).toUpperCase() + t[1].slice(1), String(t[0])]; })));
      case 'match':
        if (d.stats.length) return G('barresH', d.stats.map(function (s) { return s.nom + (s.pc ? ' (%)' : ''); }), [{ nom: d.m ? d.m.dom : 'Équipe qui reçoit', valeurs: d.stats.map(function (s) { return s.a; }) }, { nom: d.m ? d.m.ext : 'Équipe qui se déplace', valeurs: d.stats.map(function (s) { return s.b; }) }]);
        var L = [['', 'Fiche du match'], ['Score', d.m.dom + ' ' + d.m.sa + ' – ' + d.m.sb + ' ' + d.m.ext]];
        if (d.m.note) L.push(['Compétition', d.m.note]);
        if (d.buteurs.length) L.push(['Buteurs', d.buteurs.map(function (b) { return b.nom + (b.n > 1 ? ' (' + b.n + ')' : ''); }).join(', ')]);
        return Tb(L);
    }
    return null;
  }
  function repere(c) {
    var I = typeof window !== 'undefined' && window.CasaInteractifs, s = I && interactif(c);
    if (!s) return '#data';
    return s.graphique ? '#graphique=' + I.coder(s.graphique) : '#tableau=' + I.coder(s.tableau);
  }

  /* ===================== dessin des cartes (PNG 1600 px de large) ===================== */
  var LARGEUR = 1000, ECHELLE = 1.6;
  function polices() {
    if (typeof document === 'undefined' || !document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all(['800 28px "League Spartan"', '700 34px "League Spartan"', '900 60px "League Spartan"', '600 14px "League Spartan"', '400 16px Mulish', '700 16px Mulish', 'italic 500 20px "Cormorant Garamond"'].map(function (f) { return document.fonts.load(f).catch(function () {}); }));
  }
  function espace(x, px) { try { x.letterSpacing = px + 'px'; } catch (e) {} }
  function coupe(x, t, max) { t = String(t); if (x.measureText(t).width <= max) return t; while (t.length > 1 && x.measureText(t + '…').width > max) t = t.slice(0, -1); return t + '…'; }
  function ecrire(x, t, X, Y, police, coul, align, max) { x.font = police; x.fillStyle = coul; x.textAlign = align || 'left'; x.fillText(max ? coupe(x, t, max) : String(t), X, Y); espace(x, 0); }
  function hauteur(c) {
    var n = c.data && c.data.length;
    switch (c.type) {
      case 'courbe': return 540;
      case 'duo': return 580;
      case 'lieux': return 520;
      case 'frise': return 262 + Math.min(n, 16) * 48;
      case 'classement': return 290 + n * 46;
      case 'barresH': return 260 + n * 50;
      case 'calendrier': return 260 + n * 48;
      case 'tuiles': return 260 + Math.ceil(n / 3) * 132;
      case 'match': var m = c.data; return 260 + (m.m ? 170 : 0) + m.stats.length * 64 + (m.buteurs.length && !m.stats.length ? 60 + Math.ceil(m.buteurs.length / 2) * 34 : 0);
      default: return 520;
    }
  }
  function dessiner(c, o, numero) {
    o = o || {};
    return polices().then(function () {
      var H = hauteur(c), cv = document.createElement('canvas');
      cv.width = LARGEUR * ECHELLE; cv.height = Math.round(H * ECHELLE);
      var x = cv.getContext('2d'); x.scale(ECHELLE, ECHELLE); x.textBaseline = 'alphabetic';
      x.fillStyle = C.fond; x.fillRect(0, 0, LARGEUR, H);
      BANDE.forEach(function (k, i) { x.fillStyle = k; x.fillRect(i * LARGEUR / 5, 0, LARGEUR / 5 + 1, 5); });
      espace(x, 0); ecrire(x, 'BE+', 46, 56, '800 28px ' + TITRE, C.blanc);
      espace(x, 2); ecrire(x, 'DATA', 113, 52, '700 12px ' + TITRE, C.vert);
      x.font = '700 12px ' + TITRE; espace(x, 2); var lw = 113 + x.measureText('DATA').width + 8; espace(x, 2); ecrire(x, '/', lw, 52, '700 12px ' + TITRE, C.gris);
      espace(x, 2); ecrire(x, String(o.sport || 'Sport').toUpperCase(), lw + 16, 52, '700 12px ' + TITRE, C.vert);
      espace(x, 1); ecrire(x, deuxChiffres(numero || 1), 953, 52, '600 13px ' + TITRE, C.gris, 'right');
      espace(x, 0); ecrire(x, c.titre, 46, 110, '700 34px ' + TITRE, C.blanc, 'left', 907);
      if (c.sous) ecrire(x, c.sous, 46, 146, 'italic 500 20px ' + ITAL, C.sous, 'left', 907);
      x.fillStyle = C.trait; x.fillRect(46, 167, 907, 1);
      var pied = [o.equipe || '', o.competition || ''].filter(Boolean).join(' / ');
      espace(x, 2); if (pied) ecrire(x, pied.toUpperCase(), 46, H - 32, '600 11.5px ' + TITRE, C.gris, 'left', 600);
      espace(x, 2); ecrire(x, o.saison || saisonParDefaut(), 953, H - 32, '600 11.5px ' + TITRE, C.gris, 'right'); espace(x, 0);
      var zone = { x: 46, y: 190, w: 907, h: H - 190 - 70 };
      (DESSINS[c.type] || function () {})(x, c, zone, o);
      return new Promise(function (ok) { cv.toBlob(function (b) { ok(b); }, 'image/png'); });
    });
  }
  function grille(x, Z, max, pas, bas, haut) {
    for (var v = 0; v <= max + 1e-9; v += pas) {
      var y = bas - (v / max) * (bas - haut);
      x.fillStyle = C.trait; x.fillRect(Z.x + 34, y, Z.w - 34, 1);
      ecrire(x, fr(v, 0), Z.x + 22, y + 4, '400 13px ' + TEXTE, C.gris, 'right');
    }
  }
  function pasJoli(max, n) { var brut = max / (n || 5), p = Math.pow(10, Math.floor(Math.log10(Math.max(brut, 1e-9)))), r = brut / p; return (r <= 1 ? 1 : r <= 2 ? 2 : r <= 5 ? 5 : 10) * p; }
  var DESSINS = {
    courbe: function (x, c, Z) {
      var V = c.data.valeurs, E = c.data.etiquettes, max = Math.max.apply(null, V) || 1, pas = Math.max(1, pasJoli(max, 4)); max = Math.ceil(max / pas) * pas;
      var bas = Z.y + Z.h - 34, haut = Z.y + 30, g = Z.x + 34, w = Z.w - 34;
      grille(x, Z, max, pas, bas, haut);
      var px = function (i) { return g + 22 + i * (w - 44) / Math.max(1, V.length - 1); }, py = function (v) { return bas - v / max * (bas - haut); };
      x.strokeStyle = C.vert; x.lineWidth = 3; x.lineJoin = 'round'; x.beginPath(); V.forEach(function (v, i) { if (i) x.lineTo(px(i), py(v)); else x.moveTo(px(i), py(v)); }); x.stroke();
      var peu = V.length <= 20;
      V.forEach(function (v, i) {
        x.fillStyle = C.vert; x.beginPath(); x.arc(px(i), py(v), 4.5, 0, 7); x.fill();
        if (peu || i === V.length - 1) ecrire(x, fr(v, 0), px(i), py(v) - 12, '700 14px ' + TITRE, C.blanc, 'center');
        if (peu || i % 2 === 0) ecrire(x, E[i], px(i), bas + 26, '400 12.5px ' + TEXTE, C.gris, 'center');
      });
    },
    duo: function (x, c, Z) {
      var T = c.data, max = Math.max.apply(null, T.map(function (m) { return Math.max(m.pour, m.contre); }).concat([1])), pas = Math.max(1, pasJoli(max, 4)); max = Math.ceil(max / pas) * pas;
      [[c.legende[0], C.vert], [c.legende[1], C.rouge]].forEach(function (l, i) { x.fillStyle = l[1]; x.fillRect(Z.x + i * 200, Z.y, 14, 14); ecrire(x, l[0], Z.x + 22 + i * 200, Z.y + 12, '700 13px ' + TEXTE, C.sous); });
      var bas = Z.y + Z.h - 46, haut = Z.y + 50, g = Z.x + 34, w = Z.w - 34, pasX = w / T.length, bw = Math.min(26, pasX * 0.32);
      grille(x, Z, max, pas, bas, haut);
      T.forEach(function (m, i) {
        var cx = g + pasX * (i + 0.5);
        [[m.pour, C.vert, -1], [m.contre, C.rouge, 1]].forEach(function (b) {
          var h = b[0] / max * (bas - haut), X = b[2] < 0 ? cx - bw - 2 : cx + 2;
          x.fillStyle = b[1]; x.fillRect(X, bas - h, bw, Math.max(h, b[0] ? 1 : 0));
          if (pasX > 34) ecrire(x, b[0], X + bw / 2, bas - h - 7, '700 12px ' + TITRE, C.blanc, 'center');
        });
        ecrire(x, coupe(x, court(m.adv), pasX - 6), cx, bas + 20, '400 11.5px ' + TEXTE, C.gris, 'center');
        ecrire(x, m.lieu === 'dom' ? 'dom.' : m.lieu === 'ext' ? 'ext.' : '', cx, bas + 36, '400 10.5px ' + TEXTE, '#5d6e7d', 'center');
      });
    },
    lieux: function (x, c, Z) {
      var w = (Z.w - 30) / 2;
      [['À DOMICILE', c.data.dom, C.vert], ['À L’EXTÉRIEUR', c.data.ext, C.bleu]].forEach(function (b, i) {
        var X = Z.x + i * (w + 30), d = b[1];
        x.fillStyle = C.panneau; x.fillRect(X, Z.y, w, Z.h);
        x.fillStyle = b[2]; x.fillRect(X, Z.y, 4, Z.h);
        espace(x, 2); ecrire(x, b[0], X + 30, Z.y + 40, '700 13px ' + TITRE, b[2]); espace(x, 0);
        ecrire(x, d.pc + ' %', X + 30, Z.y + 125, '900 72px ' + TITRE, C.blanc);
        ecrire(x, 'des points pris (' + d.pts + ' sur ' + d.max + ')', X + 30, Z.y + 158, '400 15px ' + TEXTE, C.sous);
        x.fillStyle = '#e6e9ec'; x.fillRect(X + 30, Z.y + 178, w - 60, 8); x.fillStyle = b[2]; x.fillRect(X + 30, Z.y + 178, (w - 60) * d.pc / 100, 8);
        ecrire(x, d.v + ' victoire' + (d.v > 1 ? 's' : '') + ' · ' + d.n + ' nul' + (d.n > 1 ? 's' : '') + ' · ' + d.d + ' défaite' + (d.d > 1 ? 's' : ''), X + 30, Z.y + 222, '700 16px ' + TITRE, C.blanc, 'left', w - 60);
        ecrire(x, d.bp + ' marqués, ' + d.bc + ' encaissés', X + 30, Z.y + 246, '400 14px ' + TEXTE, C.gris);
      });
    },
    frise: function (x, c, Z) {
      var T = c.data.slice(0, 16), coul = { V: C.vert, N: C.or, D: C.rouge }, mot = { V: 'Victoire', N: 'Nul', D: 'Défaite' };
      T.forEach(function (m, i) {
        var Y = Z.y + i * 48; x.fillStyle = C.panneau; x.fillRect(Z.x, Y, Z.w, 42);
        x.fillStyle = coul[m.res]; x.fillRect(Z.x, Y, 4, 42);
        ecrire(x, m.etiquette || String(i + 1), Z.x + 20, Y + 27, '700 14px ' + TITRE, C.bleu, 'left', 70);
        ecrire(x, (m.lieu === 'ext' ? 'à ' : m.lieu === 'dom' ? 'contre ' : '') + court(m.adv) + (m.coupe && m.note ? '  ·  ' + m.note : ''), Z.x + 110, Y + 27, '700 16px ' + TITRE, C.blanc, 'left', Z.w - 360);
        ecrire(x, m.pour + ' – ' + m.contre, Z.x + Z.w - 140, Y + 27, '800 17px ' + TITRE, C.blanc, 'right');
        espace(x, 1.5); ecrire(x, mot[m.res].toUpperCase(), Z.x + Z.w - 20, Y + 26, '700 11.5px ' + TITRE, coul[m.res], 'right'); espace(x, 0);
      });
    },
    classement: function (x, c, Z) {
      var k = c.equipe ? cle(c.equipe) : '';
      espace(x, 1.5); ecrire(x, 'PTS', Z.x + Z.w - 20, Z.y + 12, '700 11px ' + TITRE, C.gris, 'right'); if (c.data.some(function (r) { return r.j; })) ecrire(x, 'J.', Z.x + Z.w - 100, Z.y + 12, '700 11px ' + TITRE, C.gris, 'right'); espace(x, 0);
      c.data.forEach(function (r, i) {
        var Y = Z.y + 24 + i * 46, moi = k && (cle(r.nom) === k || cle(r.nom).indexOf(k) >= 0 || (k.indexOf(cle(r.nom)) >= 0 && cle(r.nom).length > 2));
        x.fillStyle = moi ? '#fff4d6' : C.panneau; x.fillRect(Z.x, Y, Z.w, 40);
        if (moi) { x.fillStyle = C.or; x.fillRect(Z.x, Y, 4, 40); }
        ecrire(x, r.rang, Z.x + 24, Y + 26, '800 16px ' + TITRE, moi ? C.or : C.bleu, 'left');
        ecrire(x, r.nom, Z.x + 74, Y + 26, '700 16px ' + TITRE, C.blanc, 'left', Z.w - 220);
        if (r.j) ecrire(x, r.j, Z.x + Z.w - 100, Y + 26, '400 14px ' + TEXTE, C.gris, 'right');
        ecrire(x, r.pts, Z.x + Z.w - 20, Y + 26, '800 17px ' + TITRE, moi ? C.or : C.blanc, 'right');
      });
    },
    barresH: function (x, c, Z) {
      var max = Math.max.apply(null, c.data.map(function (b) { return b.n; }).concat([1])), g = Z.x + 230, w = Z.w - 230 - 50;
      c.data.forEach(function (b, i) {
        var Y = Z.y + 8 + i * 50;
        ecrire(x, b.nom, Z.x, Y + 22, '700 16px ' + TITRE, C.blanc, 'left', 215);
        x.fillStyle = C.panneau; x.fillRect(g, Y + 4, w, 26);
        x.fillStyle = c.couleur || C.vert; x.fillRect(g, Y + 4, Math.max(3, w * b.n / max), 26);
        ecrire(x, b.n, Z.x + Z.w, Y + 24, '800 18px ' + TITRE, C.blanc, 'right');
      });
    },
    calendrier: function (x, c, Z) {
      c.data.forEach(function (m, i) {
        var Y = Z.y + i * 48; x.fillStyle = C.panneau; x.fillRect(Z.x, Y, Z.w, 42);
        ecrire(x, m.date.replace(/\/(\d{4}|\d{2})$/, function (s) { return m.date.split('/').length > 2 ? '' : s; }), Z.x + 20, Y + 27, '700 14px ' + TITRE, C.bleu);
        ecrire(x, m.adv, Z.x + 118, Y + 27, '700 16px ' + TITRE, C.blanc, 'left', Z.w - 260);
        if (m.lieu) { espace(x, 1.5); ecrire(x, m.lieu === 'dom' ? 'DOMICILE' : 'EXTÉRIEUR', Z.x + Z.w - 20, Y + 26, '700 11.5px ' + TITRE, m.lieu === 'dom' ? C.vert : C.or, 'right'); espace(x, 0); }
      });
    },
    tuiles: function (x, c, Z) {
      var w = (Z.w - 2 * 16) / 3;
      c.data.forEach(function (t, i) {
        var X = Z.x + (i % 3) * (w + 16), Y = Z.y + Math.floor(i / 3) * 132;
        x.fillStyle = C.panneau; x.fillRect(X, Y, w, 116);
        x.fillStyle = t[2] || C.blanc; x.fillRect(X, Y, w, 3);
        ecrire(x, t[0], X + 22, Y + 64, '900 44px ' + TITRE, t[2] || C.blanc, 'left', w - 40);
        ecrire(x, t[1], X + 22, Y + 94, '400 15px ' + TEXTE, C.sous, 'left', w - 40);
      });
    },
    match: function (x, c, Z) {
      var m = c.data.m, Y = Z.y, cx = Z.x + Z.w / 2;
      if (m) {
        x.fillStyle = C.panneau; x.fillRect(Z.x, Y, Z.w, 140);
        ecrire(x, m.dom, cx - 110, Y + 80, '800 24px ' + TITRE, C.blanc, 'right', Z.w / 2 - 140);
        ecrire(x, m.ext, cx + 110, Y + 80, '800 24px ' + TITRE, C.blanc, 'left', Z.w / 2 - 140);
        ecrire(x, m.sa + ' – ' + m.sb, cx, Y + 88, '900 52px ' + TITRE, C.or, 'center');
        if (m.note || m.etiquette) ecrire(x, [m.etiquette, m.note].filter(Boolean).join(' • '), cx, Y + 122, 'italic 500 17px ' + ITAL, C.sous, 'center', Z.w - 60);
        Y += 170;
      }
      if (c.data.stats.length) {
        if (!m) Y += 6;
        c.data.stats.forEach(function (s, i) {
          var yy = Y + i * 64, tot = (s.a + s.b) || 1, demi = Z.w / 2 - 6;
          ecrire(x, fr(s.a) + (s.pc ? ' %' : ''), Z.x, yy + 18, '800 18px ' + TITRE, C.vert, 'left');
          ecrire(x, fr(s.b) + (s.pc ? ' %' : ''), Z.x + Z.w, yy + 18, '800 18px ' + TITRE, C.bleu, 'right');
          ecrire(x, s.nom, cx, yy + 18, '700 14px ' + TEXTE, C.sous, 'center', Z.w - 200);
          x.fillStyle = C.panneau; x.fillRect(Z.x, yy + 30, demi, 10); x.fillRect(cx + 6, yy + 30, demi, 10);
          x.fillStyle = C.vert; x.fillRect(Z.x + demi - demi * s.a / tot, yy + 30, demi * s.a / tot, 10);
          x.fillStyle = C.bleu; x.fillRect(cx + 6, yy + 30, demi * s.b / tot, 10);
        });
      } else if (c.data.buteurs.length) {
        espace(x, 2); ecrire(x, 'BUTEURS', Z.x, Y + 14, '700 12px ' + TITRE, C.vert); espace(x, 0);
        c.data.buteurs.forEach(function (b, i) { ecrire(x, b.nom + (b.n > 1 ? ' (' + b.n + ')' : ''), Z.x + (i % 2) * (Z.w / 2), Y + 50 + Math.floor(i / 2) * 34, '700 17px ' + TITRE, C.blanc, 'left', Z.w / 2 - 20); });
      }
    }
  };

  /* ===================== placement dans le texte ===================== */
  var RE_IMG = /^!\[[^\]]*\]\([^)]*\)\s*$/;
  function estDataLigne(b) { return RE_IMG.test(b) && /#data\b|#graphique=|#tableau=|\.png[)#?]|graphique|statisti|chiffr/i.test(b); }
  // Chaque carte va dans la partie (intertitre ##) qui en parle le plus et qui n'a pas encore de chiffre, après un
  // paragraphe, jamais collée à une autre image : sur grand écran elle s'affiche à droite de ce passage.
  function placer(corps, lignes) {
    var texte = String(corps || '').replace(/\s+$/, '');
    (lignes || []).forEach(function (L) {
      var blocs = texte ? texte.split(/\n\s*\n/) : [], parties = [], cur = null;
      var avecTitres = blocs.some(function (b) { return /^##\s/.test(b.trim()); });
      blocs.forEach(function (b, i) {
        var t = b.trim();
        if (avecTitres ? (/^##\s/.test(t) || !cur) : !RE_IMG.test(t) || !cur) { cur = { debut: i, fin: i, texte: '', data: false }; parties.push(cur); }
        cur.fin = i; if (!RE_IMG.test(t)) cur.texte += ' ' + norm(t); else if (estDataLigne(t)) cur.data = true;
      });
      var meilleure = null, score = -1;
      parties.forEach(function (p, k) {
        var ok = false; for (var i = p.debut; i <= p.fin; i++) if (!RE_IMG.test(blocs[i].trim()) && !/^##\s/.test(blocs[i].trim())) ok = true;
        if (!ok) return;
        var s = (L.mots || []).reduce(function (n, m) { m = norm(m); return n + (m && m.length > 2 && p.texte.indexOf(m) >= 0 ? 2 : 0); }, 0) + (p.data ? -100 : 0) - k * 0.01;
        if (s > score) { score = s; meilleure = p; }
      });
      if (!meilleure) { texte = (texte ? texte + '\n\n' : '') + L.ligne; return; }
      var pos = -1;
      for (var i = meilleure.debut; i <= meilleure.fin; i++) {
        var t = blocs[i].trim(); if (RE_IMG.test(t) || /^##\s/.test(t)) continue;
        if (!blocs[i + 1] || !RE_IMG.test(blocs[i + 1].trim())) { pos = i; break; }
      }
      if (pos < 0) pos = meilleure.fin;
      blocs.splice(pos + 1, 0, L.ligne);
      texte = blocs.join('\n\n');
    });
    return texte;
  }

  /* ===================== fenêtre « Statistiques » ===================== */
  var CSS = '.cbs-m{position:fixed;inset:0;z-index:2147483000;background:rgba(6,12,20,.72);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:max(16px,env(safe-area-inset-top)) 12px 24px}' +
    '.cbs-b{background:#fff;color:#10283a;width:min(1060px,100%);padding:1.2rem 1.2rem 1rem;font-family:Mulish,system-ui,sans-serif;border-top:4px solid #c9a24a}' +
    '.cbs-b h2{font-family:"League Spartan",sans-serif;font-weight:800;font-size:1.5rem;margin:0 0 .2rem}.cbs-sub{font-family:"Cormorant Garamond",Georgia,serif;font-style:italic;font-size:1.1rem;color:#4a5b6a;margin:0 0 .8rem}' +
    '.cbs-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:.6rem;margin-bottom:.6rem}.cbs-l{display:flex;flex-direction:column;gap:.25rem;font-size:13px;font-weight:700}' +
    '.cbs-in{font:inherit;font-weight:400;font-size:15px;border:1px solid #c8d0d6;border-radius:0;padding:.45rem .55rem;min-height:40px;background:#fff;color:#10283a;width:100%;box-sizing:border-box}' +
    'textarea.cbs-in{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px;line-height:1.45;min-height:170px;resize:vertical}' +
    '.cbs-aide{font-size:13px;color:#4a5b6a;margin:.3rem 0 .6rem}.cbs-aide summary{cursor:pointer;font-weight:700;color:#10283a}.cbs-aide pre{white-space:pre-wrap;background:#f3f5f7;padding:.6rem;margin:.4rem 0 0;font-size:12.5px}' +
    '.cbs-trouve{background:#101923;color:#fff;padding:.6rem .8rem;font-size:14px;margin:.4rem 0 .8rem}.cbs-trouve b{color:#37d5b0}' +
    '.cbs-cartes{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:.8rem}.cbs-c{border:1px solid #d5dbe0;padding:.5rem;display:flex;flex-direction:column;gap:.4rem}.cbs-c[data-off="1"]{opacity:.45}' +
    '.cbs-c img{width:100%;height:auto;display:block;background:#fff;min-height:120px}.cbs-ap .cbi{margin:0}.cbs-ap{min-height:120px}.cbs-c label.cbs-k{display:flex;gap:.5rem;align-items:center;font-weight:800;font-size:14px;cursor:pointer}.cbs-c input[type=checkbox]{width:20px;height:20px}' +
    '.cbs-row{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;margin-top:.9rem}.cbs-btn{font:inherit;font-weight:800;font-size:14px;border:1px solid #10283a;background:#fff;color:#10283a;padding:.55rem 1rem;min-height:42px;cursor:pointer;border-radius:0}' +
    '.cbs-btn.pri{background:#10283a;color:#fff}.cbs-btn:disabled{opacity:.5;cursor:default}.cbs-radio{display:flex;gap:.4rem;align-items:center;font-size:14px;cursor:pointer}.cbs-vide{color:#4a5b6a;font-size:14px;padding:.6rem 0}';
  var EXEMPLES = 'Résultats (une ligne par match, l’équipe qui reçoit en premier) :\nJ1 Dives-Cabourg 2-1 AS Cherbourg\nJ2 AS Cherbourg - Flers 3-1\n12/10 Ifs 2-1 AS Cherbourg (Coupe de France)\n\nClassement :\n1. Avranches B 27 pts (11 j.)\n2. AS Cherbourg 24 pts\n\nButeurs : Letan (5), Nyobé 3, Kimbembé (12e, 54e)\nPasseurs : Wade 4, Natrang 2\n\nChiffres du match (équipe qui reçoit d’abord) :\nPossession : 55 % - 45 %\nTirs : 12 - 8\n\nCalendrier :\n30/01 Flers (dom)\n06/02 Grand-Quevilly (ext)\n\nChiffres clés :\nAffluence : 450 spectateurs\nLicenciés : 320';

  function E(tag, a, kids) {
    var e = document.createElement(tag); a = a || {};
    Object.keys(a).forEach(function (k) { var v = a[k]; if (v == null || v === false) return; if (k === 'text') e.textContent = v; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v); else if (k === 'value') e.value = v; else e.setAttribute(k, v === true ? '' : v); });
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function texteArticle(t) { return String(t || '').split('\n').filter(function (l) { return !RE_IMG.test(l.trim()); }).join('\n').replace(/\n{3,}/g, '\n\n').trim(); }
  var SPORTS = ['Football', 'Handball', 'Basketball', 'Volley', 'Rugby', 'Hockey', 'Futsal', 'Athlétisme', 'Autre'];

  function ouvrir(opts) {
    opts = opts || {};
    if (!document.getElementById('cbs-css')) { var s = document.createElement('style'); s.id = 'cbs-css'; s.textContent = CSS; document.head.appendChild(s); }
    var st = { texte: texteArticle(opts.texte), sport: opts.sport && SPORTS.indexOf(opts.sport) >= 0 ? opts.sport : (/foot/i.test(opts.sport || '') ? 'Football' : /hand/i.test(opts.sport || '') ? 'Handball' : /basket/i.test(opts.sport || '') ? 'Basketball' : /volley/i.test(opts.sport || '') ? 'Volley' : /rugby/i.test(opts.sport || '') ? 'Rugby' : 'Football'),
      equipe: opts.equipe || '', competition: opts.competition || '', saison: saisonParDefaut(), place: 'auto', choix: {}, titres: {}, urls: {}, blobs: {}, liste: [], d: null, envoi: false };
    var dire = opts.dire || function () {};
    var m = E('div', { class: 'cbs-m', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Statistiques BE+', onclick: function (e) { if (e.target === m) fermer(); } });
    var fermer = function () { Object.keys(st.urls).forEach(function (k) { URL.revokeObjectURL(st.urls[k]); }); m.remove(); document.removeEventListener('keydown', echap); };
    var echap = function (e) { if (e.key === 'Escape' && !st.envoi) fermer(); };
    document.addEventListener('keydown', echap);
    var trouve = E('div', { class: 'cbs-trouve', role: 'status' }), grilleCartes = E('div', { class: 'cbs-cartes' });
    var listeEquipes = E('datalist', { id: 'cbs-equipes' });
    var bouton = E('button', { type: 'button', class: 'cbs-btn pri', onclick: function () { inserer(); } }, ['Insérer']);
    var opt = function () { return { sport: st.sport, equipe: st.equipe || (st.d && st.d.equipe) || '', competition: st.competition, saison: st.saison }; };
    var t0;
    var maj = function () {
      st.d = analyser(st.texte, { equipe: st.equipe, sport: st.sport });
      var d = st.d, morceaux = [];
      if (d.matchs.length) morceaux.push('<b>' + d.matchs.length + '</b> résultat' + (d.matchs.length > 1 ? 's' : '') + (d.serie.length && d.serie.length !== d.matchs.length ? ' (dont ' + d.serie.length + ' de ' + court(d.equipe) + ')' : ''));
      if (d.classement.length) morceaux.push('classement de <b>' + d.classement.length + '</b> équipes');
      if (d.buteurs.length) morceaux.push('<b>' + d.buteurs.length + '</b> buteur' + (d.buteurs.length > 1 ? 's' : ''));
      if (d.passeurs.length) morceaux.push('<b>' + d.passeurs.length + '</b> passeur' + (d.passeurs.length > 1 ? 's' : ''));
      if (d.stats.length) morceaux.push('<b>' + d.stats.length + '</b> chiffres du match');
      if (d.calendrier.length) morceaux.push('<b>' + d.calendrier.length + '</b> dates à venir');
      if (d.chiffres.length) morceaux.push('<b>' + d.chiffres.length + '</b> chiffres clés');
      trouve.innerHTML = morceaux.length ? 'BE+ a lu : ' + morceaux.join(' · ') + (d.equipe ? ' · équipe suivie : <b>' + d.equipe.replace(/[<>&]/g, '') + '</b>' : '') : 'Aucune donnée chiffrée reconnue pour l’instant. Collez les informations du rédacteur (voir « Formats reconnus »).';
      listeEquipes.textContent = ''; d.equipes.slice(0, 20).forEach(function (q) { listeEquipes.appendChild(E('option', { value: q.nom })); });
      st.liste = cartes(d, opt());
      st.liste.forEach(function (c) { if (st.titres[c.id]) c.titre = st.titres[c.id]; if (!(c.id in st.choix)) st.choix[c.id] = true; });
      rendreCartes();
    };
    var planifier = function () { clearTimeout(t0); t0 = setTimeout(maj, 350); };
    var rendreCartes = function () {
      grilleCartes.textContent = '';
      if (!st.liste.length) grilleCartes.appendChild(E('p', { class: 'cbs-vide' }, ['Pas encore de carte : il faut au moins deux résultats, un classement de trois équipes, deux buteurs, deux chiffres du match, deux dates ou deux chiffres clés.']));
      var n = 0;
      st.liste.forEach(function (c) {
        var on = !!st.choix[c.id], num = on ? ++n : 0;
        var img = E('img', { alt: c.titre }), apercu = E('div', { class: 'cbs-ap' });
        var carte = E('div', { class: 'cbs-c', 'data-off': on ? '0' : '1' }, [
          E('label', { class: 'cbs-k' }, [E('input', { type: 'checkbox', checked: on, onchange: function (e) { st.choix[c.id] = e.target.checked; rendreCartes(); } }), c.titre]),
          apercu,
          E('input', { class: 'cbs-in', value: c.titre, 'aria-label': 'Titre de la carte', oninput: function (e) { st.titres[c.id] = e.target.value; c.titre = e.target.value; clearTimeout(carte._t); carte._t = setTimeout(function () { montrer(c, apercu, img, num); }, 400); } })]);
        grilleCartes.appendChild(carte);
        montrer(c, apercu, img, num || 1);
      });
      var k = st.liste.filter(function (c) { return st.choix[c.id]; }).length;
      bouton.textContent = k ? 'Insérer ' + k + ' statistique' + (k > 1 ? 's' : '') + ' interactive' + (k > 1 ? 's' : '') + ' dans l’article' : 'Cochez au moins une carte';
      bouton.disabled = !k || st.envoi;
    };
    var dessinerUne = function (c, img, num) {
      dessiner(c, opt(), num).then(function (b) {
        if (!b) return; if (st.urls[c.id]) URL.revokeObjectURL(st.urls[c.id]);
        st.blobs[c.id] = b; st.urls[c.id] = URL.createObjectURL(b); img.src = st.urls[c.id];
      });
    };
    // aperçu = la version interactive telle qu'elle sera sur la page de l'article (survol, Barres / Courbe / Chiffres, tri)
    var montrer = function (c, boite, img, num) {
      var I = window.CasaInteractifs, sp = I && interactif(c);
      boite.textContent = '';
      if (sp) boite.appendChild(sp.graphique ? I.graphique(sp.graphique, c.titre) : I.tableau(sp.tableau, c.titre));
      else { boite.appendChild(img); dessinerUne(c, img, num); }
    };
    var inserer = function () {
      var choisies = st.liste.filter(function (c) { return st.choix[c.id]; });
      if (!choisies.length || st.envoi) return;
      if (!opts.envoyer) { dire('Envoi des images indisponible : reconnectez-vous'); return; }
      st.envoi = true; bouton.disabled = true; bouton.textContent = 'Envoi des cartes…';
      var lignes = [], chaine = Promise.resolve();
      choisies.forEach(function (c, i) {
        chaine = chaine.then(function () { return dessiner(c, opt(), i + 1); }).then(function (b) {
          var nom = 'statistiques-' + c.id + '.png';
          return opts.envoyer(new File([b], nom, { type: 'image/png' }));
        }).then(function (u) {
          lignes.push({ ligne: '![' + c.titre.replace(/[\[\]()\n]/g, ' ').trim() + '](' + String(u).split('#')[0] + repere(c) + ')', mots: c.mots });
        });
      });
      chaine.then(function () {
        if (st.place === 'auto' && opts.lire && opts.ecrire) opts.ecrire(placer(opts.lire(), lignes));
        else if (opts.inserer) opts.inserer(lignes.map(function (l) { return l.ligne; }).join('\n\n'));
        else if (opts.lire && opts.ecrire) opts.ecrire(String(opts.lire()).replace(/\s+$/, '') + '\n\n' + lignes.map(function (l) { return l.ligne; }).join('\n\n'));
        dire(lignes.length + ' statistique' + (lignes.length > 1 ? 's' : '') + ' ajoutée' + (lignes.length > 1 ? 's' : '') + ' : à droite du texte sur grand écran');
        st.envoi = false; fermer();
      }, function (er) { st.envoi = false; rendreCartes(); dire((er && er.message) || 'Envoi impossible'); });
    };
    var champ = function (lib, el) { return E('label', { class: 'cbs-l' }, [lib, el]); };
    var b = E('div', { class: 'cbs-b' }, [
      E('h2', {}, ['Statistiques BE+']),
      E('p', { class: 'cbs-sub' }, ['Calculées à partir des informations du rédacteur. Seuls les chiffres écrits ci-dessous servent : rien n’est inventé.']),
      E('div', { class: 'cbs-g' }, [
        champ('Équipe suivie', E('input', { class: 'cbs-in', list: 'cbs-equipes', value: st.equipe, placeholder: 'Trouvée toute seule', oninput: function (e) { st.equipe = e.target.value; planifier(); } })),
        champ('Discipline', E('select', { class: 'cbs-in', onchange: function (e) { st.sport = e.target.value; maj(); } }, SPORTS.map(function (s) { return E('option', { value: s, selected: s === st.sport }, [s]); }))),
        champ('Compétition (bas de carte)', E('input', { class: 'cbs-in', value: st.competition, placeholder: 'Ex. : R1 Groupe B', oninput: function (e) { st.competition = e.target.value; planifier(); } })),
        champ('Saison', E('input', { class: 'cbs-in', value: st.saison, oninput: function (e) { st.saison = e.target.value; planifier(); } }))]),
      listeEquipes,
      champ('Informations du rédacteur (texte de l’article, notes, tableaux collés)', E('textarea', { class: 'cbs-in', value: st.texte, oninput: function (e) { st.texte = e.target.value; planifier(); } })),
      E('details', { class: 'cbs-aide' }, [E('summary', {}, ['Formats reconnus (à transmettre aux rédacteurs)']), E('pre', {}, [EXEMPLES])]),
      trouve, grilleCartes,
      E('div', { class: 'cbs-row' }, [
        E('label', { class: 'cbs-radio' }, [E('input', { type: 'radio', name: 'cbs-place', checked: true, onchange: function () { st.place = 'auto'; } }), 'Placer chaque carte dans la partie qui en parle (à droite sur grand écran)']),
        E('label', { class: 'cbs-radio' }, [E('input', { type: 'radio', name: 'cbs-place', onchange: function () { st.place = 'curseur'; } }), 'Toutes à l’endroit du curseur'])]),
      E('div', { class: 'cbs-row' }, [bouton, E('button', { type: 'button', class: 'cbs-btn', onclick: function () { if (!st.envoi) fermer(); } }, ['Annuler'])])
    ]);
    m.appendChild(b); document.body.appendChild(m); maj();
    return { fermer: fermer };
  }

  root.CasaStats = { analyser: analyser, cartes: cartes, dessiner: dessiner, placer: placer, ouvrir: ouvrir, _outils: { lireResultat: lireResultat, lireButeurs: lireButeurs, cle: cle } };
})(typeof window !== 'undefined' ? window : this);
