/*
 * Casa Besports : lecture d'un planning d'entraînements et de matchs pour le Vestiaire d'un club.
 * Le texte vient d'une capture d'écran (lue dans le navigateur), d'un fichier exporté (PDF, Excel, Word, .csv, agenda .ics,
 * page web enregistrée) ou d'un copier-coller : voir CasaImportRes.extraire (js/import-resultats.js).
 * Comprend :
 *  - un agenda .ics (Google Agenda, Outlook, applis de club) : chaque événement, sa répétition hebdomadaire ;
 *  - un tableau avec une ligne d'en-tête (Date, Jour, Heure, Fin, Durée, Type, Équipe, Lieu, Adversaire, Titre, Consignes) ;
 *  - un texte libre, une ligne par séance : « Sam. 12/12 10h00 U11 Plateau à Tourlaville »,
 *    « Mardi 19h-20h30 Seniors A, stade Maurice-Postaire » (créneau de chaque semaine),
 *    ou une date seule suivie des séances du jour.
 * Rien n'est inventé : une ligne sans date (ni jour de la semaine) ou sans heure est ignorée et comptée.
 *
 * CasaImportPlanning.lire(texte, { aujourdhui }) → { lignes: [{ date, heure, duree, type, equipe, titre, lieu, adversaire,
 *   domicile, note, hebdo, repeter }], ignorees, format }
 *   date 'AAAA-MM-JJ' · heure 'HH:MM' · duree en minutes ('' si inconnue) · type 'entrainement'|'match'|'autre'
 *   hebdo = true pour un créneau « chaque mardi » (date = le prochain mardi) · repeter = nombre de semaines proposé
 */
(function (root) {
  var MOIS = { janvier: 1, janv: 1, jan: 1, fevrier: 2, fevr: 2, fev: 2, mars: 3, avril: 4, avr: 4, mai: 5, juin: 6, juillet: 7, juil: 7,
    aout: 8, septembre: 9, sept: 9, sep: 9, octobre: 10, oct: 10, novembre: 11, nov: 11, decembre: 12, dec: 12 };
  var JOURS = { dimanche: 0, dim: 0, lundi: 1, lun: 1, mardi: 2, mar: 2, mercredi: 3, mer: 3, jeudi: 4, jeu: 4, vendredi: 5, ven: 5, samedi: 6, sam: 6 };

  function sansAccent(t) { return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function deux(n) { n = String(n); return n.length < 2 ? '0' + n : n; }
  function isoDe(d) { return d.getFullYear() + '-' + deux(d.getMonth() + 1) + '-' + deux(d.getDate()); }
  function propre(t) { return String(t || '').replace(/\(\s*\)|\[\s*\]/g, ' ').replace(/\s+/g, ' ').replace(/^[\s,;:·|\-–—•*]+|[\s,;:·|\-–—•*]+$/g, '').trim(); }
  // Année d'une date sans année : la plus proche d'aujourd'hui (un planning parle du présent et des mois qui viennent)
  function annee(j, m, an, auj) {
    if (an) { an = parseInt(an, 10); return an < 100 ? 2000 + an : an; }
    var y = auj.getFullYear(), d = new Date(y, m - 1, j);
    if (d - auj < -120 * 86400000) return y + 1; // déjà passé depuis plus de 4 mois : c'est l'an prochain
    if (d - auj > 240 * 86400000) return y - 1;
    return y;
  }
  function dateOk(j, m, a) { j = +j; m = +m; if (!(j >= 1 && j <= 31 && m >= 1 && m <= 12)) return null; var d = new Date(a, m - 1, j); return d.getMonth() === m - 1 ? isoDe(d) : null; }

  // Date dans une ligne : 12/12/2026, 12-12-26, 12.12, « samedi 12 décembre 2026 », « sam. 12 déc. », 2026-12-12
  function trouverDate(l, auj) {
    var m = l.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (m) { var d0 = dateOk(m[3], m[2], +m[1]); if (d0) return { date: d0, reste: l.replace(m[0], ' ') }; }
    m = l.match(/(^|[^\d:h])(\d{1,2})[\/.](\d{1,2})(?:[\/.](\d{2,4}))?(?![\d\/.:h])/) || l.match(/(^|[^\d:h])(\d{1,2})-(\d{1,2})-(\d{2,4})(?!\d)/);
    if (m) { var d = dateOk(m[2], m[3], annee(+m[2], +m[3], m[4], auj)); if (d) return { date: d, reste: l.replace(m[0], m[1] + ' ') }; }
    var s = sansAccent(l).toLowerCase();
    var r = /(?:^|[^a-z0-9])(1er|\d{1,2})\s+([a-z]{3,9})\.?(?:\s+(\d{4}))?(?![a-z])/g, x;
    while ((x = r.exec(s))) {
      var mo = MOIS[x[2]];
      if (mo) { var j = x[1] === '1er' ? 1 : +x[1], d2 = dateOk(j, mo, annee(j, mo, x[3], auj)); if (d2) return { date: d2, reste: l.slice(0, x.index) + ' ' + l.slice(x.index + x[0].length) }; }
    }
    return null;
  }
  // Jour de la semaine seul (créneau hebdomadaire) : « Mardi », « mar. », « Tous les mardis »
  function trouverJour(l) {
    var s = sansAccent(l).toLowerCase(), m = s.match(/(?:^|[^a-z])(?:tous les |chaque )?(dimanche|lundi|mardi|mercredi|jeudi|vendredi|samedi|dim|lun|mar|mer|jeu|ven|sam)s?\.?(?![a-z])/);
    if (!m) return null;
    return { jour: JOURS[m[1]], reste: l.slice(0, m.index) + ' ' + l.slice(m.index + m[0].length) };
  }
  function enleverJour(l) { return l.replace(/(^|[^A-Za-zÀ-ÿ])(?:dimanche|lundi|mardi|mercredi|jeudi|vendredi|samedi|dim|lun|mar|mer|jeu|ven|sam)\.?(?![A-Za-zÀ-ÿ])/i, '$1 '); }
  function prochain(jour, auj) { var d = new Date(auj.getFullYear(), auj.getMonth(), auj.getDate()); var k = (jour - d.getDay() + 7) % 7; d.setDate(d.getDate() + k); return isoDe(d); }

  // Heure : 19h, 19h30, 19:30, 19 h 30 ; plage 19h-20h30 / 19h à 20h30 / de 19:00 à 20:30
  var H = '([01]?\\d|2[0-3])\\s?(?:h|:|H)\\s?([0-5]\\d)?';
  function trouverHeure(l) {
    var m = l.match(new RegExp('(?:^|[^\\d])(?:de\\s+)?' + H + '\\s*(?:-|–|—|à|a|>|jusqu.?à)\\s*' + H + '(?![\\d])', 'i'));
    if (m) {
      var h1 = +m[1], n1 = +(m[2] || 0), h2 = +m[3], n2 = +(m[4] || 0), dur = (h2 * 60 + n2) - (h1 * 60 + n1); if (dur <= 0) dur += 24 * 60;
      return { heure: deux(h1) + ':' + deux(n1), duree: dur > 0 && dur <= 720 ? dur : '', reste: l.replace(m[0], ' ') };
    }
    m = l.match(new RegExp('(?:^|[^\\d])' + H + '(?![\\d])', 'i'));
    if (m && (m[2] || /h|H/.test(m[0]) || /:/.test(m[0]))) return { heure: deux(+m[1]) + ':' + deux(+(m[2] || 0)), duree: '', reste: l.replace(m[0], ' ') };
    return null;
  }
  function trouverDuree(l) { var m = sansAccent(l).toLowerCase().match(/(\d{2,3})\s?(?:min|mn|minutes)\b|(\d)\s?h\s?(\d{2})?\s?(?:de\s)?(?:seance|entrainement)/); return m ? (m[1] ? +m[1] : +m[2] * 60 + +(m[3] || 0)) : ''; }

  var RX_MATCH = /\b(match|rencontre|vs\.?|contre|coupe|championnat|journee|j\d{1,2}|amical|derby|tournoi|plateau|finale|demi-finale)\b/;
  var RX_ENT = /\b(entrainement|entrainements|entr\.|ent\.|seance|training|reprise|stage|footing|musculation|muscu|physique|technique|gardiens?)\b/;
  var RX_AUTRE = /\b(reunion|assemblee|ag|repas|soiree|photo|convocation|rendez-vous|rdv|ceremonie|remise|loto|galette)\b/;
  function trouverType(l) {
    var s = sansAccent(l).toLowerCase();
    if (RX_MATCH.test(s)) return 'match';
    if (RX_AUTRE.test(s) && !RX_ENT.test(s)) return 'autre';
    return 'entrainement';
  }
  var RX_EQUIPE = /\b(U\s?\d{1,2}(?:\s?[FfMm](?![a-z]))?|-\s?\d{1,2}\s?ans|seniors?(?:\s?[A-DÀ1-4](?![a-z]))?|v[ée]t[ée]rans|loisirs?|f[ée]minines?|r[ée]serve|[ée]quipe\s?[A-D1-4](?![a-z])|baby|[ée]cole de (?:foot|basket|hand|rugby|volley)|cadets?|cadettes?|juniors?|minimes|benjamin(?:e)?s?|poussin(?:e)?s?|mini-?poussins?)\b/i;
  function trouverEquipe(l) { var m = l.match(RX_EQUIPE); return m ? { equipe: propre(m[0]).replace(/^u\s?/i, 'U').replace(/\sÀ$/, ' A').replace(/^(.)/, function (c) { return c.toUpperCase(); }).slice(0, 30), reste: l.replace(m[0], ' ') } : null; }
  // Lieu : « à Tourlaville », « @ Gymnase X », « Lieu : … », « stade … », « gymnase … », « salle … »
  function trouverLieu(l) {
    var m = l.match(/(?:lieu|adresse|o[uù])\s*:\s*(.+)$/i) || l.match(/@\s*(.+)$/) || l.match(/\b((?:stade|gymnase|salle|complexe|terrain|halle|piscine|dojo|parc|city|plateau sportif|espace)\b.+)$/i);
    if (m) return { lieu: propre(m[1]).slice(0, 120), reste: l.replace(m[0], ' ') };
    m = l.match(/(?:^|\s)(?:à|a|au|aux)\s+([A-ZÀ-Ý][\wÀ-ÿ'’\-]+(?:[ \-](?:sur|en|la|le|les|de|du|des|[A-ZÀ-Ý][\wÀ-ÿ'’\-]+))*)/);
    if (m) return { lieu: propre(m[1]).slice(0, 120), reste: l.replace(m[0], ' ') };
    return null;
  }
  function trouverAdversaire(l) {
    var m = l.match(/(?:\bvs\.?|\bcontre|\bface [àa]|\bc\/|\bx)\s+(.+)$/i);
    if (m) return { adversaire: propre(m[1].split(/\s(?:à|au|@|lieu)\s/i)[0]).slice(0, 80), reste: l.replace(m[0], ' ') };
    return null;
  }
  function domicileDe(l) { var s = sansAccent(l).toLowerCase(); if (/\b(exterieur|ext\.|deplacement|en deplacement)\b/.test(s)) return 'ext'; if (/\b(domicile|dom\.|reception|a la maison)\b/.test(s)) return 'dom'; return ''; }

  function ligneTexte(brut, ctx, auj) {
    var l = ' ' + String(brut).replace(/\t+/g, '  ') + ' ';
    var dt = trouverDate(l, auj), hebdo = false;
    if (dt) l = enleverJour(dt.reste);
    var jr = null;
    if (!dt) { jr = trouverJour(l); if (jr) l = jr.reste; }
    var hr = trouverHeure(l);
    if (!hr) {
      // date (ou jour) seule sur sa ligne : elle vaut pour les séances qui suivent
      if (dt && propre(l).length < 40) { ctx.date = dt.date; ctx.jour = null; return null; }
      if (jr && propre(l).length < 30) { ctx.jour = jr.jour; ctx.date = null; return null; }
      return 'ignoree';
    }
    l = hr.reste;
    var date = dt ? dt.date : null;
    if (!date && jr) { date = prochain(jr.jour, auj); hebdo = true; }
    if (!date && ctx.date) date = ctx.date;
    if (!date && ctx.jour != null) { date = prochain(ctx.jour, auj); hebdo = true; }
    if (!date) return 'ignoree';
    var type = trouverType(l), dom = domicileDe(l);
    l = l.replace(/\b(?:[àa] )?domicile\b|\b(?:[àa] l['’])?ext[ée]rieur\b|\b(?:en )?d[ée]placement\b|\bdom\.|\bext\./gi, ' ');
    var duree = hr.duree || trouverDuree(l);
    var eq = trouverEquipe(l); if (eq) l = eq.reste;
    var adv = type === 'match' ? trouverAdversaire(l) : null; if (adv) l = adv.reste;
    var li = trouverLieu(l); if (li) l = li.reste;
    var titre = propre(l.replace(/\b(\d{2,3})\s?(?:min|mn|minutes)\b/gi, ' ').replace(/\b(entra[iî]nement|match)\b/i, function (w) { return w; }));
    titre = titre.replace(/^(?:entra[iî]nement|match|s[ée]ance|rencontre)\b\s*/i, '');
    if (titre.length < 3) titre = '';
    titre = titre.charAt(0).toUpperCase() + titre.slice(1);
    return { date: date, heure: hr.heure, duree: duree, type: type, equipe: eq ? eq.equipe : '', titre: titre.slice(0, 80), lieu: li ? li.lieu : '', adversaire: adv ? adv.adversaire : '', domicile: dom || 'dom', note: '', hebdo: hebdo, repeter: hebdo ? 12 : 1 };
  }

  // ---------- Agenda .ics ----------
  function lireIcs(txt, auj) {
    var t = String(txt).replace(/\r?\n[ \t]/g, ''); // lignes repliées
    var out = [], ign = 0;
    t.split(/BEGIN:VEVENT/).slice(1).forEach(function (bloc) {
      bloc = bloc.split(/END:VEVENT/)[0];
      var champ = function (k) { var m = bloc.match(new RegExp('(?:^|\\n)' + k + '(?:;[^:\\n]*)?:([^\\n]*)')); return m ? m[1].trim().replace(/\\n/g, ' ').replace(/\\([,;\\])/g, '$1') : ''; };
      var quand = function (k) {
        var m = bloc.match(new RegExp('(?:^|\\n)' + k + '(;[^:\\n]*)?:(\\d{8})(?:T(\\d{2})(\\d{2})(\\d{2})?(Z)?)?'));
        if (!m) return null;
        var y = +m[2].slice(0, 4), mo = +m[2].slice(4, 6) - 1, j = +m[2].slice(6, 8);
        if (!m[3]) return { d: new Date(y, mo, j), jour: true };
        return { d: m[6] ? new Date(Date.UTC(y, mo, j, +m[3], +m[4])) : new Date(y, mo, j, +m[3], +m[4]), jour: false };
      };
      var a = quand('DTSTART'); if (!a || a.jour) { ign++; return; }
      var b = quand('DTEND'), resume = champ('SUMMARY'), lieu = champ('LOCATION'), desc = champ('DESCRIPTION'), rr = champ('RRULE');
      var duree = b && !b.jour ? Math.round((b.d - a.d) / 60000) : '';
      var n = 1, m = rr.match(/FREQ=WEEKLY/i) ? rr.match(/COUNT=(\d+)/i) : null;
      if (rr && /FREQ=WEEKLY/i.test(rr)) n = m ? Math.min(20, +m[1]) : 12;
      var type = trouverType(resume + ' ' + desc), eq = trouverEquipe(resume), adv = type === 'match' ? trouverAdversaire(resume) : null;
      var titre = propre((adv ? adv.reste : resume).replace(eq ? eq.equipe : '\u0000', ' '));
      if (/^(entra[iî]nement|match|s[ée]ance|rencontre)$/i.test(titre)) titre = '';
      out.push({ date: isoDe(a.d), heure: deux(a.d.getHours()) + ':' + deux(a.d.getMinutes()), duree: duree > 0 && duree <= 720 ? duree : '', type: type, equipe: eq ? eq.equipe : '', titre: titre.slice(0, 80),
        lieu: lieu.slice(0, 120), adversaire: adv ? adv.adversaire : '', domicile: domicileDe(resume + ' ' + desc) || 'dom', note: desc.slice(0, 300), hebdo: n > 1, repeter: n });
    });
    return { lignes: out, ignorees: ign, format: 'Agenda .ics' };
  }

  // ---------- Tableau avec en-tête (tableur, .csv, tableau copié) ----------
  var COLS = [['date', /^date|^le$/], ['jour', /^jour/], ['heure', /^(heure|horaire|debut|h\.? ?debut|rdv|rendez)/], ['fin', /^(fin|h\.? ?fin|jusqu)/], ['duree', /^duree/],
    ['type', /^(type|nature|categorie d.?evenement)/], ['equipe', /^(equipe|categorie|groupe|section|niveau)/], ['lieu', /^(lieu|stade|gymnase|salle|terrain|adresse|ou)/],
    ['adversaire', /^(adversaire|contre|vs|opposant|visiteur)/], ['titre', /^(titre|intitule|activite|evenement|seance|objet|libelle|programme)/], ['note', /^(consigne|note|remarque|commentaire|info)/]];
  function lireTableau(lignes, sep, auj) {
    var tete = lignes[0].split(sep).map(function (c) { return sansAccent(c).toLowerCase().trim(); });
    var idx = {}; tete.forEach(function (c, i) { COLS.some(function (k) { if (idx[k[0]] == null && k[1].test(c)) { idx[k[0]] = i; return true; } return false; }); });
    if (idx.heure == null || (idx.date == null && idx.jour == null)) return null;
    var out = [], ign = 0;
    lignes.slice(1).forEach(function (l) {
      var c = l.split(sep).map(function (x) { return x.replace(/^"|"$/g, '').trim(); }); var g = function (k) { return idx[k] != null ? (c[idx[k]] || '') : ''; };
      if (!c.join('').trim()) return;
      var dt = g('date') ? trouverDate(' ' + g('date') + ' ', auj) : null, jr = !dt && g('jour') ? trouverJour(g('jour')) : null;
      if (!dt && g('jour')) dt = trouverDate(' ' + g('jour') + ' ', auj);
      var hr = trouverHeure(' ' + g('heure') + (g('fin') ? ' - ' + g('fin') : '') + ' ');
      if ((!dt && !jr) || !hr) { ign++; return; }
      var tout = [g('type'), g('titre'), g('note')].join(' ');
      var type = g('type') ? trouverType(g('type')) : trouverType(tout + (g('adversaire') ? ' match' : ''));
      var dur = hr.duree || (g('duree') ? (trouverDuree(g('duree') + ' min') || '') : '');
      var hebdo = !dt;
      out.push({ date: dt ? dt.date : prochain(jr.jour, auj), heure: hr.heure, duree: dur, type: type, equipe: propre(g('equipe')).slice(0, 30), titre: propre(g('titre')).slice(0, 80), lieu: propre(g('lieu')).slice(0, 120),
        adversaire: propre(g('adversaire')).slice(0, 80), domicile: domicileDe(tout + ' ' + g('lieu')) || 'dom', note: propre(g('note')).slice(0, 300), hebdo: hebdo, repeter: hebdo ? 12 : 1 });
    });
    return { lignes: out, ignorees: ign, format: 'Tableau' };
  }

  function lire(txt, o) {
    o = o || {};
    var auj = o.aujourdhui ? new Date(o.aujourdhui) : new Date();
    txt = String(txt || '').replace(/\u00a0/g, ' ');
    if (/BEGIN:VEVENT/.test(txt)) return lireIcs(txt, auj);
    var lignes = txt.split(/\r?\n/).map(function (l) { return l.replace(/\s+$/, ''); }).filter(function (l) { return l.trim(); });
    if (!lignes.length) return { lignes: [], ignorees: 0, format: '' };
    var sep = /\t/.test(lignes[0]) ? '\t' : /;/.test(lignes[0]) && lignes[0].split(';').length > 2 ? ';' : /,/.test(lignes[0]) && lignes[0].split(',').length > 3 ? ',' : null;
    if (sep) { var t = lireTableau(lignes, sep, auj); if (t && t.lignes.length) return t; }
    var ctx = { date: null, jour: null }, out = [], ign = 0;
    lignes.forEach(function (l) { var r = ligneTexte(l, ctx, auj); if (r === 'ignoree') ign++; else if (r) out.push(r); });
    // doublons exacts (une capture lue deux fois)
    var vus = {}; out = out.filter(function (x) { var k = [x.date, x.heure, x.equipe, x.titre, x.lieu].join('|'); if (vus[k]) return false; vus[k] = 1; return true; });
    return { lignes: out, ignorees: ign, format: 'Texte' };
  }

  root.CasaImportPlanning = { lire: lire };
})(typeof window !== 'undefined' ? window : this);
