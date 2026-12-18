/*!
 * Casa Besports — BE+ Entraînements : séances au poids du corps, en intérieur ou en extérieur, dans « Ma trajectoire ».
 *  - Bibliothèque d'exercices dessinés et animés (silhouettes BE+), avec consignes, version plus facile et plus dure.
 *  - Séances gratuites (contenus/entrainements.js) et programmes de 6 à 8 semaines inclus dans l'abonnement BE+.
 *  - Séance guidée : échauffement, minuteur, repos, bips, écran gardé allumé ; à la fin, l'effort ressenti
 *    alimente « Forme et charge » de Ma trajectoire (durée × intensité) et le programme s'ajuste.
 *  - Questionnaire santé avant la première séance (les réponses ne sont pas enregistrées, seulement la date).
 * Données : dans le suivi de Ma trajectoire (st.d.entr), donc sur l'appareil et copiées dans le compte si l'athlète est connecté.
 * Chargé avec js/trajectoire.js (CASA_LIBS.trajectoire).
 */
var CasaEntrainements = (function () {
  'use strict';

  // ---------------------------------------------------------------- silhouettes
  // Une pose = 11 points [x, y] dans une boîte 120 × 100 (sol à y = 91) :
  // tête, épaules, bassin, genou et pied (côté proche), genou et pied (côté éloigné), coude et main (proche), coude et main (éloigné)
  function P(a) { var o = []; for (var i = 0; i < 22; i += 2) o.push([a[i], a[i + 1]]); return o; }
  var POSE = {
    debout: P([60, 16, 60, 27, 60, 52, 61, 71, 62, 91, 58, 71, 57, 91, 62, 40, 62, 52, 58, 40, 58, 52]),
    brasAvant: P([60, 16, 60, 27, 60, 52, 61, 71, 62, 91, 58, 71, 57, 91, 72, 28, 84, 28, 70, 29, 82, 29]),
    squatBas: P([71, 44, 64, 52, 48, 70, 67, 72, 62, 91, 65, 73, 59, 91, 77, 52, 89, 52, 75, 53, 87, 53]),
    saut: P([60, 9, 60, 20, 60, 45, 61, 64, 62, 83, 58, 64, 57, 83, 63, 8, 65, -4, 57, 8, 55, -4]),
    pompeHaut: P([90, 62, 80, 66, 53, 77, 35, 84, 18, 91, 33, 85, 16, 91, 81, 78, 80, 91, 78, 78, 77, 91]),
    pompeBas: P([89, 81, 78, 83, 52, 86, 35, 89, 18, 91, 33, 89, 16, 91, 70, 77, 80, 91, 68, 78, 77, 91]),
    pgHaut: P([90, 62, 80, 66, 59, 78, 38, 91, 24, 82, 36, 91, 22, 83, 81, 78, 80, 91, 78, 78, 77, 91]),
    pgBas: P([89, 81, 78, 83, 58, 87, 38, 91, 24, 82, 36, 91, 22, 83, 70, 77, 80, 91, 68, 78, 77, 91]),
    piHaut: P([88, 43, 79, 49, 51, 68, 34, 79, 16, 91, 32, 80, 14, 91, 81, 60, 82, 72, 79, 60, 80, 72]),
    piBas: P([86, 55, 76, 60, 50, 74, 33, 82, 16, 91, 31, 83, 14, 91, 68, 57, 82, 72, 66, 58, 80, 72]),
    planche: P([91, 77, 80, 79, 53, 84, 35, 88, 18, 91, 33, 88, 16, 91, 80, 91, 92, 91, 78, 91, 90, 91]),
    supA: P([95, 86, 84, 88, 58, 89, 40, 89, 22, 89, 40, 89, 22, 89, 96, 89, 108, 89, 96, 90, 108, 90]),
    supB: P([95, 79, 84, 84, 58, 89, 40, 88, 23, 82, 40, 88, 23, 83, 96, 79, 108, 74, 96, 80, 108, 75]),
    creux: P([94, 79, 84, 85, 60, 89, 42, 86, 24, 81, 42, 86, 24, 82, 95, 76, 106, 70, 94, 77, 105, 71]),
    chaise: P([42, 34, 42, 45, 42, 70, 61, 70, 61, 91, 59, 71, 59, 91, 50, 56, 58, 66, 48, 57, 56, 67]),
    pontA: P([98, 86, 87, 88, 60, 89, 44, 74, 34, 91, 46, 75, 36, 91, 75, 90, 64, 91, 74, 90, 63, 91]),
    pontB: P([98, 86, 87, 87, 61, 76, 43, 70, 34, 91, 45, 71, 36, 91, 75, 90, 64, 91, 74, 90, 63, 91]),
    p1A: P([98, 86, 87, 88, 60, 89, 44, 74, 34, 91, 44, 78, 26, 72, 75, 90, 64, 91, 74, 90, 63, 91]),
    p1B: P([98, 86, 87, 87, 61, 76, 43, 70, 34, 91, 43, 71, 24, 66, 75, 90, 64, 91, 74, 90, 63, 91]),
    molB: P([60, 12, 60, 23, 60, 48, 61, 67, 62, 87, 58, 67, 57, 87, 62, 36, 62, 48, 58, 36, 58, 48]),
    fenteA: P([56, 18, 56, 29, 56, 54, 64, 72, 72, 91, 46, 72, 36, 91, 62, 42, 59, 54, 50, 42, 53, 54]),
    fenteB: P([54, 32, 54, 43, 54, 68, 72, 71, 72, 91, 50, 87, 34, 90, 60, 56, 57, 68, 48, 56, 51, 68]),
    flA: P([60, 18, 60, 29, 60, 54, 70, 72, 80, 91, 50, 72, 40, 91, 66, 42, 60, 48, 54, 42, 60, 48]),
    flB: P([53, 31, 52, 42, 48, 66, 64, 78, 80, 91, 36, 76, 40, 91, 58, 54, 52, 60, 46, 54, 52, 60]),
    jacksA: P([60, 16, 60, 27, 60, 52, 63, 71, 65, 91, 57, 71, 55, 91, 66, 38, 68, 50, 54, 38, 52, 50]),
    jacksB: P([60, 14, 60, 25, 60, 50, 68, 69, 76, 89, 52, 69, 44, 89, 70, 16, 78, 6, 50, 16, 42, 6]),
    genA: P([60, 16, 60, 27, 60, 52, 78, 55, 76, 74, 58, 71, 57, 91, 54, 38, 52, 49, 66, 36, 73, 28]),
    genB: P([60, 16, 60, 27, 60, 52, 61, 71, 62, 91, 78, 55, 76, 74, 66, 36, 73, 28, 54, 38, 52, 49]),
    sprA: P([66, 18, 63, 28, 57, 52, 75, 57, 72, 76, 50, 70, 38, 82, 56, 38, 52, 49, 72, 34, 80, 28]),
    sprB: P([66, 18, 63, 28, 57, 52, 52, 70, 40, 82, 75, 57, 72, 76, 72, 34, 80, 28, 56, 38, 52, 49]),
    grimpB: P([90, 62, 80, 66, 53, 77, 70, 82, 56, 89, 33, 85, 16, 91, 81, 78, 80, 91, 78, 78, 77, 91]),
    oursA: P([94, 64, 84, 67, 56, 66, 60, 83, 42, 91, 58, 84, 40, 91, 84, 79, 84, 91, 82, 79, 82, 91]),
    oursB: P([96, 64, 86, 67, 58, 66, 62, 83, 44, 91, 64, 84, 48, 91, 90, 79, 92, 91, 84, 79, 84, 91]),
    sqMains: P([79, 56, 70, 60, 50, 72, 66, 70, 60, 91, 64, 71, 58, 91, 74, 75, 76, 91, 72, 75, 74, 91]),
    marA: P([52, 16, 52, 27, 52, 52, 66, 62, 68, 76, 51, 71, 50, 91, 56, 40, 58, 52, 48, 40, 46, 51]),
    marB: P([70, 1, 70, 12, 70, 37, 71, 56, 72, 76, 68, 56, 67, 76, 72, 25, 72, 37, 68, 25, 68, 37]),
    trA: P([60, 19, 60, 30, 60, 55, 63, 72, 63, 88, 57, 72, 57, 88, 50, 19, 48, 6, 70, 19, 72, 6]),
    trB: P([60, 2, 60, 13, 60, 38, 63, 55, 63, 72, 57, 55, 57, 72, 42, 16, 48, 6, 78, 16, 72, 6])
  };

  // ---------------------------------------------------------------- exercices
  // zone : jambes, haut, gainage, cardio · lieu : partout ou dehors · materiel : ce qu'il faut
  function X(id, nom, zone, niveau, poses, consignes, facile, dur, o) { return Object.assign({ id: id, nom: nom, zone: zone, niveau: niveau, poses: poses, consignes: consignes, facile: facile, dur: dur, lieu: 'partout', materiel: '' }, o || {}); }
  var EX = {};
  [
    X('jacks', 'Jumping jacks', 'cardio', 1, ['jacksA', 'jacksB'], ['Sautez en écartant les jambes et en montant les bras au-dessus de la tête.', 'Revenez pieds joints, bras le long du corps.', 'Restez sur l’avant du pied, sans claquer les talons.'], 'Sans saut : un pas sur le côté à la fois, bras qui montent.', 'Plus vite, ou un squat à chaque retour pieds joints.'),
    X('genoux', 'Montées de genoux', 'cardio', 1, ['genA', 'genB'], ['Courez sur place en montant les genoux à hauteur des hanches.', 'Restez sur l’avant du pied, buste droit.', 'Les bras accompagnent, coudes à 90°.'], 'En marchant sur place, un genou après l’autre.', 'Plus haut et plus vite : 10 secondes à fond, 10 secondes souples.'),
    X('squat', 'Squat', 'jambes', 1, ['brasAvant', 'squatBas'], ['Pieds largeur d’épaules, pointes légèrement ouvertes.', 'Poussez les fesses en arrière et descendez jusqu’à avoir les cuisses parallèles au sol.', 'Dos droit, genoux dans l’axe des pieds, talons au sol.', 'Remontez en poussant dans les talons.'], 'Descendez moins bas, ou asseyez-vous sur une chaise et relevez-vous.', '3 secondes pour descendre, ou passez au squat sauté.'),
    X('squat-saute', 'Squat sauté', 'jambes', 2, ['squatBas', 'saut'], ['Descendez en squat, dos droit.', 'Poussez fort et sautez le plus haut possible, bras vers le ciel.', 'Réception souple sur l’avant du pied, genoux fléchis et dans l’axe.'], 'Squat qui finit sur la pointe des pieds, sans quitter le sol.', 'Tenez la réception 2 secondes, immobile, avant le saut suivant.'),
    X('fente', 'Fentes alternées', 'jambes', 1, ['fenteA', 'fenteB'], ['Grand pas en avant, buste droit, mains sur les hanches.', 'Descendez jusqu’à ce que le genou arrière frôle le sol.', 'Le genou avant reste au-dessus de la cheville.', 'Repoussez et changez de jambe : comptez les deux jambes.'], 'Tenez-vous à un mur ou à une chaise et descendez moins bas.', 'Fentes sautées : changez de jambe en l’air.'),
    X('fente-laterale', 'Fentes latérales', 'jambes', 2, ['flA', 'flB'], ['Pieds bien écartés, pointes vers l’avant.', 'Fléchissez une jambe en poussant la hanche en arrière, l’autre reste tendue, pied à plat.', 'Revenez au centre et changez de côté.'], 'Réduisez l’écart et la descente.', 'Pause de 2 secondes en bas, ou petit saut d’un côté à l’autre.', { vue: 'face' }),
    X('chaise', 'La chaise', 'jambes', 1, ['chaise'], ['Dos plaqué contre un mur, pieds écartés largeur de hanches.', 'Descendez jusqu’à avoir les genoux à angle droit, au-dessus des chevilles.', 'Respirez calmement et tenez.'], 'Restez plus haut, genoux moins pliés.', 'Sur une jambe, en changeant à mi-temps.', { support: 'mur', materiel: 'Un mur' }),
    X('pont', 'Pont fessier', 'gainage', 1, ['pontA', 'pontB'], ['Allongé sur le dos, pieds à plat près des fesses.', 'Montez le bassin en serrant les fessiers jusqu’à aligner épaules, hanches et genoux.', 'Redescendez lentement sans poser complètement.'], 'Amplitude réduite, en tenant 1 seconde en haut.', 'Pont sur une jambe.'),
    X('pont-1j', 'Pont sur une jambe', 'gainage', 2, ['p1A', 'p1B'], ['Comme le pont fessier, une jambe tendue en l’air.', 'Le bassin reste bien horizontal, il ne bascule pas.', 'Changez de jambe à mi-série.'], 'Pont fessier sur les deux jambes.', 'Le pied d’appui posé sur une marche ou un banc.'),
    X('mollets', 'Montées sur pointes', 'jambes', 1, ['debout', 'molB'], ['Debout, pieds largeur de hanches.', 'Montez sur la pointe des pieds le plus haut possible, tenez 1 seconde.', 'Redescendez lentement.'], 'En vous tenant à un mur.', 'Sur une jambe, l’avant du pied au bord d’une marche.'),
    X('marche', 'Montées sur marche', 'jambes', 1, ['marA', 'marB'], ['Posez tout le pied sur une marche ou un banc stable.', 'Poussez sur cette jambe pour monter, sans vous aider de l’autre.', 'Redescendez en contrôle et alternez : comptez les deux jambes.'], 'Une marche plus basse, une main sur la rampe.', 'Un banc plus haut, ou genou levé une fois en haut.', { support: 'marche', materiel: 'Une marche, un escalier ou un banc stable' }),
    X('pompe', 'Pompes', 'haut', 2, ['pompeHaut', 'pompeBas'], ['Mains un peu plus larges que les épaules.', 'Corps gainé et droit de la tête aux talons.', 'Descendez la poitrine près du sol, coudes à 45° du corps.', 'Poussez pour remonter sans creuser le dos.'], 'Pompes sur les genoux, ou mains sur une chaise calée contre un mur.', 'Pieds surélevés, ou 3 secondes à la descente.'),
    X('pompe-genoux', 'Pompes sur les genoux', 'haut', 1, ['pgHaut', 'pgBas'], ['Genoux au sol, corps droit des genoux à la tête.', 'Mains un peu plus larges que les épaules.', 'Descendez la poitrine près du sol puis poussez.'], 'Pompes debout, mains contre un mur.', 'Pompes classiques, sur les pieds.'),
    X('pompe-inclinee', 'Pompes inclinées', 'haut', 1, ['piHaut', 'piBas'], ['Mains sur un banc, une table solide ou une chaise calée contre un mur.', 'Corps gainé, droit de la tête aux talons.', 'Amenez la poitrine vers le bord puis poussez.'], 'Un support plus haut, jusqu’au mur.', 'Un support plus bas, puis les pompes au sol.', { support: 'banc', materiel: 'Un banc, une table solide ou une chaise calée' }),
    X('traction', 'Tractions', 'haut', 3, ['trA', 'trB'], ['Suspendu à une barre solide, mains largeur d’épaules.', 'Tirez jusqu’à passer le menton au-dessus de la barre.', 'Redescendez lentement jusqu’aux bras tendus.'], 'Tractions australiennes : barre basse, pieds au sol, corps incliné. Ou seulement la descente, lente.', 'Pause de 2 secondes en haut, ou mains plus serrées.', { vue: 'face', support: 'barre', lieu: 'dehors', materiel: 'Une barre fixe (parcours sportif, aire de street workout)' }),
    X('planche', 'Planche', 'gainage', 1, ['planche'], ['Avant-bras au sol, coudes sous les épaules.', 'Corps aligné, fessiers et abdos serrés.', 'Ne creusez pas le dos, regardez le sol.'], 'Sur les genoux.', 'Levez un bras ou une jambe, en alternant.'),
    X('superman', 'Superman', 'gainage', 1, ['supA', 'supB'], ['À plat ventre, bras tendus devant.', 'Levez bras, poitrine et jambes de quelques centimètres, tenez 2 secondes.', 'Redescendez, regard vers le sol.'], 'Levez seulement les bras, puis seulement les jambes.', 'Tenez 5 secondes en haut.'),
    X('creux', 'Corps creux', 'gainage', 2, ['creux'], ['Sur le dos, plaquez le bas du dos au sol.', 'Décollez les épaules et les jambes tendues, bras le long des oreilles.', 'Le bas du dos ne doit jamais se décoller : sinon, remontez les jambes.'], 'Genoux pliés, bras le long du corps.', 'Balancez doucement d’avant en arrière, en gardant la forme.'),
    X('grimpeur', 'Grimpeur', 'cardio', 2, ['pompeHaut', 'grimpB'], ['En position de pompe, mains sous les épaules.', 'Ramenez un genou vers la poitrine puis l’autre, rapidement.', 'Hanches basses, dos plat.'], 'Lentement, en posant le pied à chaque fois.', 'Plus vite, ou le genou vers le coude opposé.'),
    X('ours', 'Marche de l’ours', 'gainage', 2, ['oursA', 'oursB'], ['À quatre pattes, genoux décollés de 2 cm, dos plat.', 'Avancez main droite et pied gauche ensemble, puis l’inverse.', 'Petits pas, le dos ne bouge pas.'], 'Sur place : décollez seulement les genoux et tenez.', 'Avancez puis reculez, plus vite.'),
    X('burpee', 'Burpees', 'cardio', 3, ['debout', 'sqMains', 'pompeHaut', 'sqMains', 'saut'], ['Debout, accroupissez-vous et posez les mains au sol.', 'Lancez les jambes en arrière en position de pompe.', 'Ramenez les pieds près des mains et sautez, bras en l’air.'], 'Sans saut, en reculant puis en ramenant les jambes une par une.', 'Ajoutez une pompe au sol.'),
    X('sprint', 'Sprints courts', 'cardio', 2, ['sprA', 'sprB'], ['Seulement après l’échauffement.', 'Accélérez à fond sur 15 à 20 mètres, puis revenez en marchant.', 'Sur herbe ou sur piste, avec des chaussures adaptées.'], 'Course rapide à 70 % de votre vitesse.', 'Départ allongé, ou sprint en côte.', { lieu: 'dehors', materiel: 'Un terrain, une plage ou une allée plate' })
  ].forEach(function (x) { EX[x.id] = x; });
  var ZONES = [['tout', 'Tous'], ['jambes', 'Jambes'], ['haut', 'Haut du corps'], ['gainage', 'Gainage'], ['cardio', 'Cardio']];
  var ECHAUFFEMENT = [{ ex: 'jacks', sec: 45, doux: 1 }, { ex: 'genoux', sec: 30, doux: 1 }, { ex: 'squat', reps: 10, doux: 1 }, { ex: 'fente-laterale', reps: 8, doux: 1 }];

  // ---------------------------------------------------------------- outils
  function el(tag, attrs) {
    var e = document.createElement(tag); attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) { var v = attrs[k]; if (v == null || v === false) return;
      if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k === 'html') e.innerHTML = v; else if (k === 'style') e.style.cssText = v;
      else if (k === 'value') e.value = v; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2).toLowerCase(), v); else e.setAttribute(k, v === true ? '' : v); });
    for (var i = 2; i < arguments.length; i++) add(e, arguments[i]);
    return e;
  }
  function add(e, c) { if (arguments.length > 2) { for (var i = 1; i < arguments.length; i++) add(e, arguments[i]); return; } if (c == null || c === false) return; if (Array.isArray(c)) { c.forEach(function (x) { add(e, x); }); return; } e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c))); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function auj() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function nid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function mmss(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + pad(s % 60); }
  var MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  function dateCourte(s) { var d = new Date(s + 'T12:00:00'); return isNaN(d) ? '' : d.getDate() + ' ' + MOIS[d.getMonth()]; }
  function reduit() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

  // ---------------------------------------------------------------- contenus
  function C() { var c = window.CASA_ENTRAINEMENTS || {}; return { seances: (Array.isArray(c.seances) ? c.seances : []).filter(function (s) { return s && s.id && !s.masque && Array.isArray(s.exos) && s.exos.length; }), programmes: (Array.isArray(c.programmes) ? c.programmes : []).filter(function (p) { return p && p.id && !p.masque; }) }; }
  function seance(id) { return C().seances.find(function (s) { return s.id === id; }) || null; }
  function programme(id) { return C().programmes.find(function (p) { return p.id === id; }) || null; }
  function exo(id) { return EX[id] || null; }
  function progression(p) { var a = String(p.progression || '').split(/[,;\s]+/).map(Number).filter(function (n) { return n > 0; }); while (a.length < (p.semaines || 1)) a.push(a.length ? a[a.length - 1] : 100); return a; }
  function ajuste(e, f) { var o = Object.assign({}, e); if (o.reps) o.reps = Math.max(1, Math.round(o.reps * f)); if (o.sec) o.sec = Math.max(5, Math.round(o.sec * f / 5) * 5); return o; }
  function tempsExo(e) { return e.sec ? +e.sec : (+e.reps || 0) * 3.2; }
  function dureeMin(s, f) { var t = 0; ECHAUFFEMENT.forEach(function (e) { t += tempsExo(e) + 5; }); var tour = 0; s.exos.forEach(function (e) { tour += tempsExo(ajuste(e, f || 1)) + (+s.repos || 0); }); t += tour * (+s.tours || 1) + (+s.repos || 0) * ((+s.tours || 1) - 1); return Math.max(5, Math.round(t / 60)); }
  function lieuTxt(l) { return l === 'exterieur' ? 'Extérieur' : 'Intérieur'; }
  function niveauTxt(n) { return ['', 'Débutant', 'Confirmé', 'Avancé'][+n] || 'Débutant'; }
  function qte(e) { return e.sec ? e.sec + ' s' : '× ' + e.reps; }

  // ---------------------------------------------------------------- silhouette SVG animée
  var NS = 'http://www.w3.org/2000/svg', anims = [], raf = 0;
  function svgEl(t, a) { var e = document.createElementNS(NS, t); Object.keys(a || {}).forEach(function (k) { e.setAttribute(k, a[k]); }); return e; }
  function figure(exId, opts) {
    opts = opts || {}; var x = exo(exId) || exo('squat');
    var s = svgEl('svg', { viewBox: '0 -10 120 104', class: 'en-fig' + (opts.grand ? ' is-g' : ''), role: 'img', 'aria-label': x.nom });
    s.appendChild(svgEl('line', { x1: 4, x2: 116, y1: 92.5, y2: 92.5, class: 'en-sol' }));
    if (x.support === 'mur') s.appendChild(svgEl('rect', { x: 30, y: 4, width: 5, height: 88, class: 'en-sup' }));
    if (x.support === 'banc') { s.appendChild(svgEl('rect', { x: 70, y: 72, width: 36, height: 4, class: 'en-sup' })); s.appendChild(svgEl('rect', { x: 74, y: 76, width: 3, height: 16, class: 'en-sup' })); s.appendChild(svgEl('rect', { x: 99, y: 76, width: 3, height: 16, class: 'en-sup' })); }
    if (x.support === 'marche') s.appendChild(svgEl('rect', { x: 60, y: 76.5, width: 40, height: 15.5, class: 'en-sup' }));
    if (x.support === 'barre') { s.appendChild(svgEl('line', { x1: 26, x2: 94, y1: 5, y2: 5, class: 'en-barre' })); }
    var loin = svgEl('path', { class: 'en-os is-loin' }), pres = svgEl('path', { class: 'en-os' }), tete = svgEl('circle', { r: 6.6, class: 'en-tete' });
    s.appendChild(loin); s.appendChild(pres); s.appendChild(tete);
    var poses = x.poses.map(function (k) { return POSE[k]; }).filter(Boolean);
    function poser(p) {
      function L(a, b, c) { return 'M' + p[a][0].toFixed(1) + ' ' + p[a][1].toFixed(1) + 'L' + p[b][0].toFixed(1) + ' ' + p[b][1].toFixed(1) + (c != null ? 'L' + p[c][0].toFixed(1) + ' ' + p[c][1].toFixed(1) : ''); }
      loin.setAttribute('d', L(2, 5, 6) + L(1, 9, 10));
      pres.setAttribute('d', L(1, 2) + L(2, 3, 4) + L(1, 7, 8));
      tete.setAttribute('cx', p[0][0].toFixed(1)); tete.setAttribute('cy', p[0][1].toFixed(1));
    }
    var fixe = poses.length < 2 || opts.fixe || reduit();
    poser(fixe ? poses[poses.length - 1] : poses[0]);
    if (!fixe) { anims.push({ svg: s, poses: poses, poser: poser, t0: performance.now() + Math.random() * 400, vit: x.id === 'genoux' || x.id === 'sprint' || x.id === 'grimpeur' || x.id === 'jacks' ? 0.55 : 1.15 }); if (!raf) raf = requestAnimationFrame(boucle); }
    return s;
  }
  function boucle(now) {
    anims = anims.filter(function (a) { return a.svg.isConnected; });
    if (!anims.length) { raf = 0; return; }
    anims.forEach(function (a) {
      var n = a.poses.length, per = a.vit * 1000, t = Math.max(0, now - a.t0) / per, i = Math.floor(t) % n, j = (i + 1) % n, f = t % 1;
      f = f < 0.18 ? 0 : f > 0.82 ? 1 : (f - 0.18) / 0.64; f = f * f * (3 - 2 * f);
      var A = a.poses[i], B = a.poses[j]; a.poser(A.map(function (p, k) { return [p[0] + (B[k][0] - p[0]) * f, p[1] + (B[k][1] - p[1]) * f]; }));
    });
    raf = requestAnimationFrame(boucle);
  }

  // ---------------------------------------------------------------- état (dans le suivi de Ma trajectoire)
  var api = null;
  function E() { var d = api.d; if (!d.entr || typeof d.entr !== 'object') d.entr = {}; var e = d.entr; if (!Array.isArray(e.hist)) e.hist = []; return e; }
  function sauver() { api.sauver(); }
  function redessiner() { if (api && api.redraw) api.redraw(); }

  // ---------------------------------------------------------------- la vue « Entraînements »
  function vue(a) {
    api = a; css(); var e = E(), out = el('div', { class: 'en' });
    var pref = e.pref;
    add(out, hero(pref));
    if (!pref) { add(out, blocReglages()); return out; }
    add(out, blocDuJour());
    add(out, blocSemaine());
    var pg = e.prog && programme(e.prog.id); if (pg && api.be) add(out, blocProgramme(pg));
    add(out, blocSeances());
    add(out, blocProgrammes());
    add(out, blocExercices());
    add(out, blocRecup());
    add(out, blocCoach());
    add(out, blocHistorique());
    add(out, el('p', { class: 'en-note' }, 'Ces séances s’adressent à des personnes en bonne santé. Elles ne remplacent ni l’avis d’un médecin ni l’encadrement d’un éducateur sportif diplômé. Moins de 18 ans : avec l’accord d’un parent. Une douleur pendant l’effort : arrêtez-vous.'));
    return out;
  }

  // En-tête : « Un jour est un rêve, le jour un est une décision », fil or et anneau autour de la silhouette
  function anneau(exId) {
    var w = el('div', { class: 'en-anneau' });
    var s = svgEl('svg', { viewBox: '0 0 200 200', class: 'en-anneau-svg', 'aria-hidden': 'true' });
    s.appendChild(svgEl('circle', { cx: 100, cy: 100, r: 92, class: 'en-ring-d' }));
    s.appendChild(svgEl('path', { d: 'M 34.9 165.1 A 92 92 0 1 1 165.1 165.1', class: 'en-ring' }));
    for (var a = -135; a <= 135; a += 15) { var t = (a - 90) * Math.PI / 180, r1 = 96, r2 = a % 45 === 0 ? 103 : 99; s.appendChild(svgEl('line', { x1: 100 + r1 * Math.cos(t), y1: 100 + r1 * Math.sin(t), x2: 100 + r2 * Math.cos(t), y2: 100 + r2 * Math.sin(t), class: 'en-ring-t' })); }
    s.appendChild(svgEl('circle', { cx: 100, cy: 8, r: 3, class: 'en-ring-p' }));
    add(w, s, el('div', { class: 'en-anneau-f' }, figure(exId)));
    return w;
  }
  function hero(pref) {
    var e = E(), n = e.hist.length;
    return el('section', { class: 'en-hero' },
      el('div', { class: 'en-hero-t' },
        el('span', { class: 'en-k' }, 'BE+ · Poids du corps'),
        el('h1', { class: 'en-h1' }, 'Entraînements'),
        el('div', { class: 'en-devise' },
          el('p', null, el('b', null, 'Un jour'), el('span', null, 'c’est un rêve')), el('i', { class: 'en-fil', 'aria-hidden': 'true' }),
          el('p', null, el('b', null, 'Jour un'), el('span', null, n ? 'c’était une décision · ' + n + ' séance' + (n > 1 ? 's' : '') + ' depuis' : 'c’est une décision'))),
        el('p', { class: 'en-lead' }, 'Les meilleures séances sans matériel, au salon ou dehors. Chaque séance guidée remplit votre courbe de forme et de charge.'),
        pref ? el('div', { class: 'en-tags' }, el('span', null, pref.lieu === 'tous' ? 'Intérieur et extérieur' : lieuTxt(pref.lieu)), el('span', null, niveauTxt(pref.niveau)), el('span', null, (pref.duree || 20) + ' min environ'),
          el('button', { type: 'button', class: 'en-lnk-w', onclick: reglages }, 'Modifier mes réglages')) : null),
      anneau(pref && pref.objectif === 'cardio' ? 'jacks' : 'squat'));
  }

  // Ma semaine : séances, minutes, charge et barres par jour (lundi → dimanche)
  function blocSemaine() {
    var d = api.d, now = new Date(), lundi = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7)), jours = [], max = 1, nb = 0, min = 0, charge = 0;
    for (var i = 0; i < 7; i++) { var j = new Date(lundi.getFullYear(), lundi.getMonth(), lundi.getDate() + i); jours.push({ iso: j.getFullYear() + '-' + pad(j.getMonth() + 1) + '-' + pad(j.getDate()), l: ['L', 'M', 'M', 'J', 'V', 'S', 'D'][i], c: 0, bdc: 0 }); }
    (d.seances || []).forEach(function (x) { var k = jours.find(function (j) { return j.iso === x.date; }); if (!k) return; var c = (+x.duree || 0) * (+x.rpe || 0); k.c += c; charge += c; min += +x.duree || 0; if (x.type === 'Poids du corps') { k.bdc++; nb++; } });
    jours.forEach(function (j) { if (j.c > max) max = j.c; });
    var forme = api.forme ? api.forme() : null, today = auj();
    var barres = el('div', { class: 'en-barres', role: 'img', 'aria-label': 'Charge d’entraînement de chaque jour de la semaine' }, jours.map(function (j) {
      return el('div', { class: 'en-barre' + (j.iso === today ? ' is-auj' : '') + (j.c ? '' : ' is-vide') }, el('i', { style: 'height:' + (j.c ? Math.max(8, Math.round(j.c / max * 100)) : 4) + '%' }), el('span', null, j.l), j.bdc ? el('em', { 'aria-hidden': 'true' }) : null);
    }));
    return el('section', { class: 'en-dash' },
      el('div', { class: 'en-dash-h' }, el('span', { class: 'en-k' }, 'Ma semaine'), el('span', { class: 'en-dash-s' }, 'Lundi ' + dateCourte(jours[0].iso) + ' → dimanche ' + dateCourte(jours[6].iso))),
      el('div', { class: 'en-dash-g' },
        el('div', { class: 'en-tuile' }, el('b', null, String(nb)), el('span', null, 'séance' + (nb > 1 ? 's' : '') + ' au poids du corps')),
        el('div', { class: 'en-tuile' }, el('b', null, String(min)), el('span', null, 'minutes d’entraînement')),
        el('div', { class: 'en-tuile' }, el('b', null, String(charge)), el('span', null, 'charge (durée × effort)')),
        forme && forme.n ? el('div', { class: 'en-tuile' }, el('b', null, String(forme.v)), el('span', null, 'indice de forme sur 100')) : el('div', { class: 'en-tuile' }, el('b', null, '—'), el('span', null, 'forme : faites votre bilan du jour'))),
      barres,
      el('p', { class: 'en-dash-n' }, el('em', { 'aria-hidden': 'true' }), ' séance au poids du corps · hauteur = charge du jour, matchs et entraînements compris'));
  }

  // Le parcours de récupération : ce qui se passe après la séance (5 étapes sur un fil or)
  var RECUP = [
    ['01', 'La séance', 'Pendant', 'L’effort sollicite les muscles : c’est le signal pour qu’ils se renforcent.'],
    ['02', 'Boire et manger', 'Dans les 2 heures', 'De l’eau, puis un repas avec des protéines et des glucides pour recharger.'],
    ['03', 'Retour au calme', 'Juste après', 'Marcher 2 minutes, respirer, étirer doucement : le corps redescend.'],
    ['04', 'Le sommeil', 'La nuit', 'C’est pendant le sommeil que le corps répare le plus. Visez 8 heures.'],
    ['05', 'Plus fort', '24 à 48 heures', 'Les muscles se reconstruisent. Laissez un jour entre deux séances dures.']
  ];
  function blocRecup() {
    return el('section', { class: 'en-recup' },
      el('span', { class: 'en-k' }, 'Après la séance'),
      el('h2', { class: 'en-recup-h' }, 'Le parcours de récupération'),
      el('p', { class: 'en-recup-l' }, 'La progression ne se construit pas seulement pendant la séance : elle se construit après.'),
      el('ol', { class: 'en-recup-g' }, RECUP.map(function (r) { return el('li', null, el('b', { class: 'en-recup-n' }, r[0]), el('i', { class: 'en-recup-p', 'aria-hidden': 'true' }), el('strong', null, r[1]), el('span', { class: 'en-recup-q' }, r[2]), el('p', null, r[3])); })),
      el('p', { class: 'en-recup-d' }, 'S’entraîner fort · récupérer malin · progresser longtemps'));
  }

  // Réglages : 4 questions
  function blocReglages(dansFenetre) {
    var e = E(), f = Object.assign({ lieu: 'tous', niveau: 1, duree: 20, objectif: 'forme' }, e.pref || {});
    function choix(k, opts) {
      var w = el('div', { class: 'en-seg', role: 'group' });
      opts.forEach(function (o) { add(w, el('button', { type: 'button', class: 'en-segb' + (String(f[k]) === String(o[0]) ? ' is-on' : ''), 'aria-pressed': String(String(f[k]) === String(o[0])), onclick: function (ev) { f[k] = o[0]; Array.prototype.forEach.call(w.children, function (b) { b.classList.remove('is-on'); b.setAttribute('aria-pressed', 'false'); }); ev.currentTarget.classList.add('is-on'); ev.currentTarget.setAttribute('aria-pressed', 'true'); } }, o[1])); });
      return w;
    }
    var box = el('section', { class: 'en-box' },
      el('h2', { class: 'en-h2' }, dansFenetre ? 'Mes réglages' : '4 questions pour commencer'),
      el('p', { class: 'en-muted' }, 'Pour vous proposer la bonne séance chaque jour. Modifiable à tout moment.'),
      el('span', { class: 'en-lbl' }, 'Votre objectif'), choix('objectif', [['forme', 'Être en forme'], ['sport', 'Préparer mon sport'], ['force', 'Prendre de la force'], ['cardio', 'Le souffle'], ['reprise', 'Reprendre en douceur']]),
      el('span', { class: 'en-lbl' }, 'Où vous entraînez-vous ?'), choix('lieu', [['interieur', 'Intérieur'], ['exterieur', 'Extérieur'], ['tous', 'Les deux']]),
      el('span', { class: 'en-lbl' }, 'Votre niveau'), choix('niveau', [[1, 'Débutant'], [2, 'Confirmé'], [3, 'Avancé']]),
      el('span', { class: 'en-lbl' }, 'Le temps que vous avez'), choix('duree', [[15, '15 min'], [20, '20 min'], [30, '30 min'], [40, '40 min']]),
      el('div', { class: 'en-row en-foot' }, el('button', { type: 'button', class: 'tj-btn', onclick: function () { f.niveau = +f.niveau; f.duree = +f.duree; e.pref = f; sauver(); if (dansFenetre) fermerFen(); api.say('Réglages enregistrés'); redessiner(); } }, dansFenetre ? 'Enregistrer' : 'Voir ma séance')));
    return box;
  }
  function reglages() { fenetre('Mes réglages', blocReglages(true)); }

  // Choix de la séance du jour
  function duJour() {
    var e = E(), p = e.pref, liste = C().seances.filter(function (s) { return (!s.be || api.be) && (p.lieu === 'tous' || s.lieu === p.lieu) && (+s.niveau || 1) <= (+p.niveau || 1); });
    if (!liste.length) liste = C().seances.filter(function (s) { return !s.be; });
    var recent = e.hist.slice(-3).map(function (h) { return h.id; });
    var pref = { forme: ['salon', 'reveil', 'parc'], sport: ['explosivite', 'prevention', 'sprints', 'salon'], force: ['force-haut', 'force-maison', 'banc-barre'], cardio: ['intervalles', 'cardio', 'sprints'], reprise: ['reveil', 'gainage', 'parc'] }[p.objectif] || [];
    liste.sort(function (a, b) {
      function sc(s) { return Math.abs(dureeMin(s) - (+p.duree || 20)) + (recent.indexOf(s.id) >= 0 ? 30 : 0) - (pref.indexOf(s.id) >= 0 ? 8 : 0) - (+s.niveau === +p.niveau ? 4 : 0); }
      return sc(a) - sc(b);
    });
    return liste[0] || null;
  }
  function blocDuJour() {
    var e = E(), pg = e.prog && programme(e.prog.id), s, f = 1, sous = 'Choisie selon vos réglages et vos dernières séances.';
    if (pg && api.be) { var nx = prochaine(pg); if (nx) { s = nx.s; f = nx.f; sous = pg.nom + ' · semaine ' + nx.sem + ' sur ' + pg.semaines; } }
    if (!s) s = duJour();
    if (!s) return null;
    var dejaFait = e.hist.some(function (h) { return h.date === auj(); });
    return el('section', { class: 'en-jour' },
      el('div', { class: 'en-jour-t' },
        el('span', { class: 'en-k' }, dejaFait ? 'Déjà une séance aujourd’hui · en voici une autre' : 'Votre séance du jour'),
        el('h2', { class: 'en-jour-h' }, s.nom),
        el('p', null, s.objectif || ''),
        el('div', { class: 'en-tags is-dark' }, el('span', null, lieuTxt(s.lieu)), el('span', null, niveauTxt(s.niveau)), el('span', null, '≈ ' + dureeMin(s, f) + ' min'), el('span', null, s.tours + ' tours')),
        el('p', { class: 'en-jour-s' }, sous),
        el('div', { class: 'en-row' }, el('button', { type: 'button', class: 'tj-btn', onclick: function () { lancer(s, f, pg && api.be ? pg.id : null); } }, 'Commencer'), el('button', { type: 'button', class: 'tj-btn tj-ghost-w', onclick: function () { detailSeance(s, f, pg && api.be ? pg.id : null); } }, 'Voir le détail'))),
      el('div', { class: 'en-jour-f' }, figure(s.exos[0].ex, { grand: true })));
  }

  // Programme en cours
  function semaineDe(pg) { var e = E(); return Math.min(+pg.semaines || 1, Math.max(1, +e.prog.semaine || 1)); }
  function prochaine(pg) {
    var e = E(), sem = semaineDe(pg), faits = (e.prog.faits || []).length, ids = (pg.seances || []).filter(seance), par = +pg.parSemaine || ids.length || 1;
    if (!ids.length || e.prog.fini) return null;
    var s = seance(ids[faits % ids.length]); return s ? { s: s, f: progression(pg)[sem - 1] / 100, sem: sem, n: faits + 1, par: par } : null;
  }
  function blocProgramme(pg) {
    var e = E(), sem = semaineDe(pg), par = +pg.parSemaine || 3, faits = (e.prog.faits || []).length, total = (+pg.semaines || 1) * par, fait = Math.min(total, (sem - 1) * par + faits), prog = progression(pg)[sem - 1];
    var cases = el('div', { class: 'en-cases' });
    for (var i = 0; i < par; i++) { var sid = (pg.seances || [])[i % (pg.seances || []).length], s = seance(sid); add(cases, el('div', { class: 'en-case' + (i < faits ? ' is-ok' : i === faits ? ' is-next' : '') }, el('b', null, i < faits ? '✓' : String(i + 1)), el('span', null, s ? s.nom : sid))); }
    return el('section', { class: 'en-box en-prog' },
      el('div', { class: 'en-box-h' }, el('div', null, el('span', { class: 'en-k en-k-ink' }, 'Mon programme BE+'), el('h2', { class: 'en-h2' }, pg.nom)), el('button', { type: 'button', class: 'tj-lnk', onclick: arreterProgramme }, 'Arrêter le programme')),
      e.prog.fini ? el('p', { class: 'en-info' }, 'Programme terminé, bravo ! Choisissez-en un autre ou recommencez-le avec un niveau au-dessus.') : null,
      el('div', { class: 'en-bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(total), 'aria-valuenow': String(fait) }, el('i', { style: 'width:' + Math.round(fait / total * 100) + '%' })),
      el('p', { class: 'en-muted' }, 'Semaine ' + sem + ' sur ' + pg.semaines + ' · ' + fait + ' séance' + (fait > 1 ? 's' : '') + ' sur ' + total + ' · volume ' + prog + ' %' + (prog < 95 ? ' (semaine allégée pour récupérer)' : '')),
      cases,
      e.prog.note ? el('p', { class: 'en-info is-warn' }, e.prog.note) : null);
  }
  function commencerProgramme(pg) {
    var e = E();
    if (e.prog && e.prog.id !== pg.id && !e.prog.fini && !window.confirm('Remplacer le programme en cours par « ' + pg.nom + ' » ?')) return;
    e.prog = { id: pg.id, debut: auj(), semaine: 1, faits: [], ressentis: [] }; sauver(); fermerFen(); api.say('Programme lancé : votre première séance est prête'); redessiner();
    var m = document.querySelector('#tj .tj-main'); if (m) m.scrollTop = 0;
  }
  function arreterProgramme() { if (!window.confirm('Arrêter ce programme ? Vos séances déjà faites restent dans votre historique.')) return; delete E().prog; sauver(); redessiner(); }

  // Liste des séances
  function carteSeance(s, verrou) {
    return el('button', { type: 'button', class: 'en-carte' + (verrou ? ' is-lock' : ''), onclick: function () { if (verrou) { decouvrirBE(); return; } detailSeance(s, 1, null); } },
      el('div', { class: 'en-carte-f' }, figure(s.exos[0].ex)),
      el('div', { class: 'en-carte-t' },
        el('span', { class: 'en-k en-k-ink' }, lieuTxt(s.lieu) + ' · ' + niveauTxt(s.niveau) + (s.be ? ' · BE+' : '')),
        el('b', null, s.nom), el('span', null, '≈ ' + dureeMin(s) + ' min · ' + s.exos.length + ' exercices · ' + s.tours + ' tours')));
  }
  var filtreLieu = 'tous', filtreZone = 'tout';
  function blocSeances() {
    var box = el('section', { class: 'en-box' }), liste = el('div', { class: 'en-grille' });
    function remplir() { liste.innerHTML = ''; C().seances.filter(function (s) { return !s.be && (filtreLieu === 'tous' || s.lieu === filtreLieu); }).forEach(function (s) { add(liste, carteSeance(s)); }); }
    var seg = el('div', { class: 'en-seg en-seg-s' }, [['tous', 'Toutes'], ['interieur', 'Intérieur'], ['exterieur', 'Extérieur']].map(function (o) {
      return el('button', { type: 'button', class: 'en-segb' + (filtreLieu === o[0] ? ' is-on' : ''), 'aria-pressed': String(filtreLieu === o[0]), onclick: function (ev) { filtreLieu = o[0]; Array.prototype.forEach.call(seg.children, function (b) { b.classList.remove('is-on'); b.setAttribute('aria-pressed', 'false'); }); ev.currentTarget.classList.add('is-on'); ev.currentTarget.setAttribute('aria-pressed', 'true'); remplir(); } }, o[1]);
    }));
    add(box, el('div', { class: 'en-box-h' }, el('div', null, el('span', { class: 'en-k en-k-ink' }, 'Gratuites'), el('h2', { class: 'en-h2' }, 'Les séances')), seg), liste);
    remplir(); return box;
  }

  // Programmes BE+
  function decouvrirBE() {
    fenetre('Inclus dans BE+', el('div', null,
      el('p', { class: 'en-lead-ink' }, 'Les programmes de 6 à 8 semaines et leurs séances sont inclus dans l’abonnement BE+, sans supplément.'),
      el('ul', { class: 'en-ul' }, el('li', null, 'Une séance prête chaque jour, qui suit votre programme.'), el('li', null, 'Le volume monte chaque semaine, avec une semaine allégée pour récupérer.'), el('li', null, 'Le programme s’ajuste à votre ressenti après chaque séance.')),
      el('div', { class: 'en-row en-foot' }, el('button', { type: 'button', class: 'tj-btn', onclick: function () { fermerFen(); if (api.offres) api.offres(); } }, 'Découvrir BE+'))));
  }
  function blocProgrammes() {
    var be = !!api.be, box = el('section', { class: 'en-box' }), g = el('div', { class: 'en-progs' });
    add(box, el('div', { class: 'en-box-h' }, el('div', null, el('span', { class: 'en-k en-k-ink' }, be ? 'Inclus dans votre abonnement BE+' : 'Inclus dans l’abonnement BE+'), el('h2', { class: 'en-h2' }, 'Les programmes')),
      be ? null : el('button', { type: 'button', class: 'tj-btn tj-btn-s', onclick: decouvrirBE }, 'Découvrir BE+')));
    C().programmes.forEach(function (pg) {
      var en = E().prog && E().prog.id === pg.id;
      add(g, el('article', { class: 'en-pg' + (be ? '' : ' is-lock') },
        el('div', { class: 'en-pg-h' }, el('span', { class: 'en-pg-n' }, pg.semaines + ' sem.'), el('span', { class: 'en-pg-n' }, pg.parSemaine + ' / sem.'), be ? null : el('span', { class: 'en-lock' }, 'BE+')),
        el('b', { class: 'en-pg-t' }, pg.nom), el('span', { class: 'en-muted' }, pg.pour || ''),
        el('ul', { class: 'en-ul' }, (pg.perks || []).filter(Boolean).map(function (x) { return el('li', null, x); })),
        el('button', { type: 'button', class: 'tj-btn tj-btn-s' + (en ? ' tj-ghost' : ''), disabled: en ? true : null, onclick: function () { if (!be) { decouvrirBE(); return; } detailProgramme(pg); } }, en ? 'En cours' : be ? 'Voir le programme' : 'Réservé aux abonnés')));
    });
    add(box, g);
    if (be) { var sb = C().seances.filter(function (s) { return s.be; }); if (sb.length) { var l = el('div', { class: 'en-grille' }); sb.forEach(function (s) { add(l, carteSeance(s)); }); add(box, el('h3', { class: 'en-h3' }, 'Séances BE+'), l); } }
    return box;
  }
  function detailProgramme(pg) {
    var prog = progression(pg);
    fenetre(pg.nom, el('div', null,
      el('p', { class: 'en-muted' }, (pg.pour || '') + ' · ' + pg.semaines + ' semaines · ' + pg.parSemaine + ' séances par semaine'),
      el('ol', { class: 'en-ol' }, (pg.seances || []).map(seance).filter(Boolean).map(function (s) { return el('li', null, el('b', null, s.nom), ' · ', lieuTxt(s.lieu), ' · ≈ ', String(dureeMin(s)), ' min'); })),
      el('div', { class: 'en-sem' }, prog.slice(0, pg.semaines).map(function (v, i) { return el('div', { class: 'en-sem-i' + (v < 95 ? ' is-light' : '') }, el('i', { style: 'height:' + Math.min(100, Math.round(v / 1.5)) + '%' }), el('span', null, pad(i + 1))); })),
      el('p', { class: 'en-note' }, 'Le volume (répétitions et durées) suit la courbe ci-dessus. Les semaines plus claires sont allégées pour récupérer. Si une semaine vous paraît trop dure, elle est refaite avant de passer à la suivante.'),
      el('div', { class: 'en-row en-foot' }, el('button', { type: 'button', class: 'tj-btn', onclick: function () { commencerProgramme(pg); } }, 'Commencer ce programme'))));
  }

  // Bibliothèque d'exercices
  function blocExercices() {
    var box = el('section', { class: 'en-box' }), g = el('div', { class: 'en-exos' });
    function remplir() { g.innerHTML = ''; Object.keys(EX).map(function (k) { return EX[k]; }).filter(function (x) { return filtreZone === 'tout' || x.zone === filtreZone; }).forEach(function (x) {
      add(g, el('button', { type: 'button', class: 'en-exo', onclick: function () { ficheExo(x.id); } }, figure(x.id), el('b', null, x.nom), el('span', null, niveauTxt(x.niveau) + (x.lieu === 'dehors' ? ' · dehors' : ''))));
    }); }
    var seg = el('div', { class: 'en-chips' }, ZONES.map(function (z) { return el('button', { type: 'button', class: 'en-chip' + (filtreZone === z[0] ? ' is-on' : ''), 'aria-pressed': String(filtreZone === z[0]), onclick: function (ev) { filtreZone = z[0]; Array.prototype.forEach.call(seg.children, function (b) { b.classList.remove('is-on'); b.setAttribute('aria-pressed', 'false'); }); ev.currentTarget.classList.add('is-on'); ev.currentTarget.setAttribute('aria-pressed', 'true'); remplir(); } }, z[1]); }));
    add(box, el('div', { class: 'en-box-h' }, el('div', null, el('span', { class: 'en-k en-k-ink' }, Object.keys(EX).length + ' mouvements'), el('h2', { class: 'en-h2' }, 'Les exercices'))), seg, g);
    remplir(); return box;
  }
  function ficheExo(id) {
    var x = exo(id); if (!x) return;
    fenetre(x.nom, el('div', { class: 'en-fiche' },
      el('div', { class: 'en-fiche-f' }, figure(x.id, { grand: true })),
      el('div', null,
        el('p', { class: 'en-muted' }, niveauTxt(x.niveau) + ' · ' + ({ jambes: 'Jambes', haut: 'Haut du corps', gainage: 'Gainage', cardio: 'Cardio' }[x.zone]) + (x.materiel ? ' · ' + x.materiel : ' · Sans matériel')),
        el('ol', { class: 'en-ol' }, x.consignes.map(function (c) { return el('li', null, c); })),
        el('p', { class: 'en-var' }, el('b', null, 'Plus facile : '), x.facile),
        el('p', { class: 'en-var' }, el('b', null, 'Plus dur : '), x.dur))));
  }

  // Coach (étape suivante)
  function blocCoach() {
    return el('section', { class: 'en-box en-coach' },
      el('div', null, el('span', { class: 'en-k en-k-ink' }, 'En préparation'), el('h2', { class: 'en-h2' }, 'Le suivi par un coach'),
        el('p', { class: 'en-muted' }, 'Bientôt, un éducateur sportif diplômé pourra suivre vos séances et votre forme, ajuster votre programme et répondre à vos questions. Vous choisirez ce que vous partagez, et vous pourrez arrêter à tout moment.')));
  }

  // Historique
  function blocHistorique() {
    var h = E().hist.slice(-6).reverse();
    var box = el('section', { class: 'en-box' }, el('div', { class: 'en-box-h' }, el('div', null, el('span', { class: 'en-k en-k-ink' }, E().hist.length + ' séance' + (E().hist.length > 1 ? 's' : '') + ' au total'), el('h2', { class: 'en-h2' }, 'Mes dernières séances')),
      api.allerForme ? el('button', { type: 'button', class: 'tj-lnk', onclick: api.allerForme }, 'Voir Forme et charge') : null));
    if (!h.length) { add(box, el('p', { class: 'en-muted' }, 'Vos séances terminées apparaîtront ici, et dans « Forme et charge » avec leur effort ressenti.')); return box; }
    add(box, el('ul', { class: 'en-hist' }, h.map(function (x) { return el('li', null, el('span', { class: 'en-hist-d' }, dateCourte(x.date)), el('b', null, x.nom), el('span', null, x.duree + ' min · effort ' + x.rpe + '/10' + (x.ressenti ? ' · ' + ({ facile: 'trop facile', bien: 'bien', dur: 'trop dur' }[x.ressenti] || '') : ''))); })));
    return box;
  }

  // Détail d'une séance
  function detailSeance(s, f, progId) {
    f = f || 1;
    fenetre(s.nom, el('div', null,
      el('p', { class: 'en-muted' }, lieuTxt(s.lieu) + ' · ' + niveauTxt(s.niveau) + ' · ≈ ' + dureeMin(s, f) + ' min · ' + s.tours + ' tours, ' + s.repos + ' s de repos entre les exercices'),
      s.objectif ? el('p', null, s.objectif) : null,
      el('h3', { class: 'en-h3' }, 'Échauffement · 3 min'),
      el('p', { class: 'en-muted' }, ECHAUFFEMENT.map(function (x) { return exo(x.ex).nom + ' ' + qte(x); }).join(' · ')),
      el('h3', { class: 'en-h3' }, 'Le circuit, à faire ' + s.tours + ' fois'),
      el('ul', { class: 'en-circuit' }, s.exos.map(function (x0) { var x = ajuste(x0, f), X0 = exo(x.ex); if (!X0) return null; return el('li', null, el('button', { type: 'button', class: 'en-circ', onclick: function () { ficheExo(x.ex); } }, figure(x.ex, { fixe: true }), el('span', null, el('b', null, X0.nom), el('small', null, X0.materiel || 'Sans matériel')), el('em', null, qte(x)))); })),
      el('div', { class: 'en-row en-foot' }, el('button', { type: 'button', class: 'tj-btn', onclick: function () { fermerFen(); lancer(s, f, progId); } }, 'Commencer la séance'))));
  }

  // ---------------------------------------------------------------- fenêtres
  function fenetre(titre, corps) {
    fermerFen();
    var m = el('div', { class: 'en-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': titre },
      el('div', { class: 'en-modal-in' }, el('div', { class: 'en-box-h' }, el('h2', { class: 'en-h2' }, titre), el('button', { type: 'button', class: 'tj-lnk', onclick: fermerFen }, 'Fermer')), corps));
    m.addEventListener('click', function (ev) { if (ev.target === m) fermerFen(); });
    m.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') { ev.stopPropagation(); fermerFen(); } });
    (document.getElementById('tj') || document.body).appendChild(m);
    var b = m.querySelector('button'); if (b) b.focus();
  }
  function fermerFen() { var m = document.querySelector('.en-modal'); if (m) m.remove(); }

  // ---------------------------------------------------------------- questionnaire santé
  var QUESTIONS = [
    'Un médecin vous a-t-il déjà dit de ne faire de l’activité physique que sous surveillance médicale ?',
    'Avez-vous déjà ressenti une douleur dans la poitrine, un malaise ou un essoufflement anormal pendant un effort ?',
    'Avez-vous une blessure, une douleur au dos ou aux articulations qui pourrait s’aggraver à l’effort ?',
    'Prenez-vous un traitement pour le cœur ou la tension ?',
    'Êtes-vous enceinte, ou avez-vous accouché il y a moins de 6 mois ?'
  ];
  function sante(suite) {
    var e = E(); if (e.sante) { suite(); return; }
    var rep = QUESTIONS.map(function () { return null; }), alerte = el('p', { class: 'en-info is-warn', hidden: true }, 'Avant de commencer ces séances, demandez l’avis de votre médecin. Vous pourrez continuer une fois son accord obtenu.');
    var go = el('button', { type: 'button', class: 'tj-btn', disabled: true, onclick: function () { e.sante = auj(); sauver(); fermerFen(); suite(); } }, 'Commencer');
    function maj() { var tout = rep.every(function (r) { return r != null; }), oui = rep.some(function (r) { return r === true; }); alerte.hidden = !oui; go.disabled = !tout; go.textContent = oui ? 'J’ai l’accord de mon médecin, commencer' : 'Commencer'; }
    fenetre('Avant votre première séance', el('div', null,
      el('p', { class: 'en-muted' }, '5 questions, une seule fois. Vos réponses ne sont pas enregistrées.'),
      el('ol', { class: 'en-q' }, QUESTIONS.map(function (q, i) {
        var w = el('div', { class: 'en-seg en-seg-s', role: 'group', 'aria-label': q });
        [[true, 'Oui'], [false, 'Non']].forEach(function (o) { add(w, el('button', { type: 'button', class: 'en-segb', 'aria-pressed': 'false', onclick: function (ev) { rep[i] = o[0]; Array.prototype.forEach.call(w.children, function (b) { b.classList.remove('is-on'); b.setAttribute('aria-pressed', 'false'); }); ev.currentTarget.classList.add('is-on'); ev.currentTarget.setAttribute('aria-pressed', 'true'); maj(); } }, o[1])); });
        return el('li', null, el('p', null, q), w);
      })),
      alerte, el('div', { class: 'en-row en-foot' }, go)));
  }

  // ---------------------------------------------------------------- séance guidée
  var J = null;
  function etapes(s, f) {
    var L = [];
    ECHAUFFEMENT.forEach(function (x) { L.push({ t: 'exo', x: x, phase: 'Échauffement' }); L.push({ t: 'repos', sec: 5, phase: 'Échauffement' }); });
    L.pop(); L.push({ t: 'repos', sec: 20, phase: 'Prêt ?', titre: 'Le circuit commence' });
    var n = +s.tours || 1;
    for (var t = 1; t <= n; t++) s.exos.forEach(function (x0, i) {
      L.push({ t: 'exo', x: ajuste(x0, f), phase: 'Tour ' + t + ' sur ' + n });
      var der = i === s.exos.length - 1;
      if (!(der && t === n)) L.push({ t: 'repos', sec: der ? Math.max(30, (+s.repos || 20) * 2) : (+s.repos || 20), phase: der ? 'Pause entre deux tours' : 'Repos' });
    });
    return L.filter(function (e) { return e.t !== 'exo' || exo(e.x.ex); });
  }
  function lancer(s, f, progId) { sante(function () { jouer(s, f || 1, progId); }); }
  function jouer(s, f, progId) {
    fermerFen(); fermerJeu(true);
    J = { s: s, f: f, prog: progId, L: etapes(s, f), i: 0, pause: false, debut: Date.now(), actif: 0, dernier: Date.now(), son: E().son !== false, fin: 0 };
    J.root = el('div', { class: 'en-jeu', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Séance guidée : ' + s.nom });
    J.onKey = function (ev) { if (document.querySelector('.en-modal')) return; if (ev.key === 'Escape') { ev.stopPropagation(); quitter(); } else if (ev.key === ' ' && ev.target === document.body) { ev.preventDefault(); basculer(); } };
    document.addEventListener('keydown', J.onKey, true);
    (document.getElementById('tj') || document.body).appendChild(J.root);
    try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (w) { if (J) J.lock = w; else w.release(); }, function () {}); } catch (e) { /* écran : pas de verrou */ }
    etape(0);
    J.tic = setInterval(tic, 200);
  }
  function bip(haut) {
    if (!J || !J.son) return;
    try { var A = J.ac || (J.ac = new (window.AudioContext || window.webkitAudioContext)()), o = A.createOscillator(), g = A.createGain(); o.frequency.value = haut ? 1175 : 880; g.gain.setValueAtTime(0.0001, A.currentTime); g.gain.exponentialRampToValueAtTime(0.25, A.currentTime + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, A.currentTime + (haut ? 0.35 : 0.14)); o.connect(g); g.connect(A.destination); o.start(); o.stop(A.currentTime + 0.4); } catch (e) { /* pas de son */ }
    if (haut && navigator.vibrate) try { navigator.vibrate(120); } catch (e) { /* rien */ }
  }
  function etape(i) {
    if (!J) return;
    if (i >= J.L.length) { terminer(); return; }
    J.i = Math.max(0, i); var e = J.L[J.i], d = e.t === 'repos' ? e.sec : e.x.sec;
    J.reste = d ? d : null; J.t0 = Date.now(); J.dernierBip = null;
    if (e.t === 'exo') bip(true);
    dessinerJeu();
  }
  function prochainExo(i) { for (var k = i + 1; k < J.L.length; k++) if (J.L[k].t === 'exo') return J.L[k]; return null; }
  function dessinerJeu() {
    var e = J.L[J.i], r = J.root; r.innerHTML = '';
    var total = J.L.length, pct = Math.round(J.i / total * 100), suivant = prochainExo(J.i), X0 = e.t === 'exo' ? exo(e.x.ex) : null;
    add(r, el('div', { class: 'en-jeu-top' },
      el('div', null, el('span', { class: 'en-k' }, J.s.nom), el('b', null, e.phase)),
      el('button', { type: 'button', class: 'en-jeu-son', 'aria-pressed': String(J.son), onclick: function () { J.son = !J.son; E().son = J.son; sauver(); dessinerJeu(); } }, J.son ? 'Son activé' : 'Son coupé'),
      el('button', { type: 'button', class: 'tj-x', onclick: quitter }, 'Quitter')));
    add(r, el('div', { class: 'en-jeu-bar' }, el('i', { style: 'width:' + pct + '%' })));
    var centre = el('div', { class: 'en-jeu-c' + (e.t === 'repos' ? ' is-repos' : '') });
    if (e.t === 'exo') {
      add(centre, el('div', { class: 'en-jeu-f' }, figure(e.x.ex, { grand: true })),
        el('h2', { class: 'en-jeu-h' }, X0.nom),
        J.reste != null ? el('div', { class: 'en-jeu-n', 'aria-live': 'off' }, String(Math.ceil(J.reste))) : el('div', { class: 'en-jeu-n' }, '× ' + e.x.reps),
        el('p', { class: 'en-jeu-c1' }, X0.consignes[0] + (X0.consignes[1] ? ' ' + X0.consignes[1] : '')),
        el('p', { class: 'en-jeu-v' }, el('b', null, 'Trop dur ? '), X0.facile));
    } else {
      add(centre, el('span', { class: 'en-k' }, e.titre || e.phase),
        el('div', { class: 'en-jeu-n' }, String(Math.ceil(J.reste || 0))),
        suivant ? el('div', { class: 'en-jeu-next' }, el('span', null, 'Ensuite'), el('b', null, exo(suivant.x.ex).nom + ' ' + qte(suivant.x)), figure(suivant.x.ex)) : null);
    }
    add(r, centre);
    add(r, el('div', { class: 'en-jeu-a' },
      el('button', { type: 'button', class: 'tj-btn tj-ghost-w', disabled: J.i === 0 ? true : null, onclick: function () { etape(J.i - 1); } }, 'Précédent'),
      e.t === 'exo' && J.reste == null ? el('button', { type: 'button', class: 'tj-btn en-gros', onclick: function () { etape(J.i + 1); } }, 'C’est fait') : el('button', { type: 'button', class: 'tj-btn en-gros', onclick: basculer }, J.pause ? 'Reprendre' : 'Pause'),
      el('button', { type: 'button', class: 'tj-btn tj-ghost-w', onclick: function () { etape(J.i + 1); } }, e.t === 'repos' ? 'Passer le repos' : 'Suivant')));
    var b = r.querySelector('.en-gros'); if (b) b.focus();
  }
  function basculer() { if (!J) return; J.pause = !J.pause; J.t0 = Date.now(); dessinerJeu(); }
  function tic() {
    if (!J || J.fin) return;
    var now = Date.now();
    if (!J.pause) J.actif += now - J.dernier; J.dernier = now;
    if (J.pause || J.reste == null) return;
    J.reste -= (now - J.t0) / 1000; J.t0 = now;
    var n = Math.ceil(J.reste), box = J.root.querySelector('.en-jeu-n');
    if (box) box.textContent = String(Math.max(0, n));
    if (n <= 3 && n >= 1 && J.dernierBip !== n) { J.dernierBip = n; bip(false); }
    if (J.reste <= 0) etape(J.i + 1);
  }
  function quitter() {
    if (!J) return;
    var min = Math.round(J.actif / 60000);
    if (min >= 5 && window.confirm('Arrêter ici ? Vous avez fait ' + min + ' minutes : on les enregistre dans votre suivi.')) { terminer(true); return; }
    if (min < 5 && !window.confirm('Quitter la séance ?')) return;
    if (min >= 5) return;
    fermerJeu();
  }
  function fermerJeu(silence) {
    if (!J) return; clearInterval(J.tic); document.removeEventListener('keydown', J.onKey, true);
    try { if (J.lock) J.lock.release(); } catch (e) { /* rien */ } try { if (J.ac) J.ac.close(); } catch (e) { /* rien */ }
    if (J.root) J.root.remove(); J = null; if (!silence) redessiner();
  }
  function terminer(partiel) {
    if (!J) return; J.fin = Date.now(); clearInterval(J.tic); bip(true);
    var min = Math.max(1, Math.round(J.actif / 60000)), o = { rpe: '6', ressenti: '' }, r = J.root; r.innerHTML = '';
    var out = el('b', { class: 'en-rpe-v' }, '6 /10');
    var res = el('div', { class: 'en-seg', role: 'group', 'aria-label': 'Votre ressenti' }, [['facile', 'Trop facile'], ['bien', 'Bien'], ['dur', 'Trop dur']].map(function (x) {
      return el('button', { type: 'button', class: 'en-segb', 'aria-pressed': 'false', onclick: function (ev) { o.ressenti = x[0]; Array.prototype.forEach.call(res.children, function (b) { b.classList.remove('is-on'); b.setAttribute('aria-pressed', 'false'); }); ev.currentTarget.classList.add('is-on'); ev.currentTarget.setAttribute('aria-pressed', 'true'); } }, x[1]);
    }));
    add(r, el('div', { class: 'en-jeu-fin' },
      el('span', { class: 'en-k' }, partiel ? 'Séance arrêtée' : 'Séance terminée'),
      el('h2', { class: 'en-jeu-h' }, partiel ? 'C’est déjà ça !' : 'Bravo !'),
      el('p', null, J.s.nom + ' · ' + min + ' min d’effort'),
      el('p', { class: 'en-muted-w' }, 'Retour au calme : marchez 2 minutes et respirez lentement.'),
      el('label', { class: 'en-rpe' }, el('span', null, 'Effort ressenti (1 très facile, 10 maximal) ', out), el('input', { type: 'range', min: '1', max: '10', step: '1', value: '6', oninput: function (ev) { o.rpe = ev.target.value; out.textContent = ev.target.value + ' /10'; } })),
      el('span', { class: 'en-lbl-w' }, 'Et cette séance, c’était…'), res,
      el('div', { class: 'en-row en-foot' },
        el('button', { type: 'button', class: 'tj-btn', onclick: function () { enregistrer(min, o, partiel); } }, 'Enregistrer'),
        el('button', { type: 'button', class: 'tj-btn tj-ghost-w', onclick: function () { if (window.confirm('Ne pas enregistrer cette séance ?')) fermerJeu(); } }, 'Ne pas enregistrer'))));
  }
  function enregistrer(min, o, partiel) {
    var e = E(), d = api.d, s = J.s, rpe = Math.max(1, Math.min(10, +o.rpe || 6));
    if (!Array.isArray(d.seances)) d.seances = [];
    d.seances.push({ id: nid(), date: auj(), type: 'Poids du corps', duree: String(min), rpe: String(rpe), nom: s.nom });
    e.hist.push({ date: auj(), id: s.id, nom: s.nom, duree: min, rpe: rpe, ressenti: o.ressenti || '', prog: J.prog || '' });
    if (e.hist.length > 300) e.hist = e.hist.slice(-300);
    var msg = 'Séance enregistrée dans Forme et charge';
    if (J.prog && e.prog && e.prog.id === J.prog && !partiel) msg = avancer(o.ressenti) || msg;
    else msg = conseilNiveau(o.ressenti) || msg;
    sauver(); fermerJeu(true); api.say(msg); redessiner();
  }
  // Le programme avance d'une séance ; en fin de semaine, il passe à la suivante (ou refait la semaine si elle a été trop dure)
  function avancer(ressenti) {
    var e = E(), pg = programme(e.prog.id); if (!pg) return '';
    e.prog.faits = (e.prog.faits || []).concat([auj()]); e.prog.ressentis = (e.prog.ressentis || []).concat([ressenti || 'bien']); e.prog.note = '';
    var par = +pg.parSemaine || 3;
    if (e.prog.faits.length < par) return 'Séance enregistrée : plus que ' + (par - e.prog.faits.length) + ' cette semaine';
    var durs = e.prog.ressentis.filter(function (r) { return r === 'dur'; }).length, faciles = e.prog.ressentis.filter(function (r) { return r === 'facile'; }).length;
    e.prog.faits = []; e.prog.ressentis = [];
    if (durs * 2 > par) { e.prog.note = 'La semaine a été dure : on la refait avant de passer à la suite. C’est normal, le corps s’adapte.'; return 'Semaine refaite pour bien l’assimiler'; }
    if (+e.prog.semaine >= +pg.semaines) { e.prog.fini = true; return 'Programme terminé, bravo !'; }
    e.prog.semaine = (+e.prog.semaine || 1) + 1;
    if (faciles * 2 > par) e.prog.note = 'Tout vous a paru facile : utilisez la version « plus dur » de chaque exercice cette semaine.';
    return 'Semaine ' + e.prog.semaine + ' débloquée';
  }
  function conseilNiveau(ressenti) {
    var e = E(), p = e.pref || {}, der = e.hist.slice(-2);
    if (der.length === 2 && der.every(function (h) { return h.ressenti === 'facile'; }) && (+p.niveau || 1) < 3) { p.niveau = (+p.niveau || 1) + 1; e.pref = p; return 'Deux séances faciles de suite : vous passez au niveau ' + niveauTxt(p.niveau).toLowerCase(); }
    if (der.length === 2 && der.every(function (h) { return h.ressenti === 'dur'; }) && (+p.niveau || 1) > 1) { p.niveau = (+p.niveau || 1) - 1; e.pref = p; return 'Deux séances dures de suite : on revient au niveau ' + niveauTxt(p.niveau).toLowerCase(); }
    return ressenti === 'dur' ? 'Séance enregistrée. Prenez le temps de récupérer.' : '';
  }

  // ---------------------------------------------------------------- styles (thème BE+, angles droits)
  function css() {
    if (document.getElementById('en-css')) return;
    var s = document.createElement('style'); s.id = 'en-css';
    s.textContent = [
      '.en{display:flex;flex-direction:column;gap:1.1rem}',
      '.en-k{display:block;font:700 11.5px/1.2 "Barlow Condensed",sans-serif;text-transform:uppercase;letter-spacing:.12em;color:var(--tj-sun,#f2b33d)}.en-k-ink{color:var(--muted,#587080)}',
      '.en-hero{position:relative;overflow:hidden;display:grid;grid-template-columns:1fr minmax(200px,300px);gap:1rem;align-items:center;background:radial-gradient(80% 120% at 75% 30%,#1d4561 0%,#10283a 50%,#081621 100%);color:#fff;padding:1.4rem 1.3rem 1.3rem;border-bottom:3px solid var(--tj-sun,#f2b33d)}',
      '.en-hero:before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(255,255,255,.04),transparent 40%),repeating-linear-gradient(90deg,rgba(255,255,255,.025) 0 1px,transparent 1px 32px);pointer-events:none}.en-hero>*{position:relative}',
      '@media(max-width:700px){.en-hero{grid-template-columns:1fr}.en-anneau{order:-1;max-width:210px;margin:0 auto}}',
      '.en-devise{display:flex;flex-direction:column;align-items:flex-start;gap:.15rem;margin:.6rem 0 .9rem}.en-devise p{margin:0;display:flex;flex-direction:column}',
      '.en-devise b{font:700 clamp(15px,2.4vw,18px)/1.1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.32em;color:var(--tj-sun,#f2b33d)}.en-devise span{font:600 11.5px/1.4 Inter,sans-serif;text-transform:uppercase;letter-spacing:.2em;color:#c9d6dc}',
      '.en-fil{display:block;width:1px;height:26px;background:var(--tj-sun,#f2b33d);margin:.35rem 0 .35rem 2.4rem;position:relative}.en-fil:after{content:"";position:absolute;left:-2.5px;bottom:-3px;width:6px;height:6px;border-radius:50%;background:var(--tj-sun,#f2b33d)}',
      '.en-anneau{position:relative;width:100%;aspect-ratio:1}.en-anneau-svg{position:absolute;inset:0;width:100%;height:100%}.en-anneau-f{position:absolute;inset:20% 16% 14%}',
      '.en-ring{fill:none;stroke:var(--tj-sun,#f2b33d);stroke-width:1.6;filter:drop-shadow(0 0 6px rgba(242,179,61,.55))}.en-ring-d{fill:none;stroke:rgba(242,179,61,.25);stroke-width:1;stroke-dasharray:1 5}.en-ring-t{stroke:rgba(242,179,61,.6);stroke-width:1}.en-ring-p{fill:var(--tj-sun,#f2b33d)}',
      '.en-anneau .en-os{stroke:#fff}.en-anneau .en-tete{fill:#fff}.en-anneau .is-loin{stroke:rgba(255,255,255,.45)}.en-anneau .en-sol{stroke:rgba(242,179,61,.5)}',
      // Ma semaine (tableau de bord sombre)
      '.en-dash{background:#0d2131;color:#fff;padding:1rem 1.1rem 1.1rem;border:1px solid rgba(242,179,61,.25)}',
      '.en-dash-h{display:flex;flex-wrap:wrap;justify-content:space-between;gap:.4rem;align-items:baseline;margin-bottom:.7rem}.en-dash-s{font-size:12.5px;color:#a9bcc6}',
      '.en-dash-g{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.1)}@media(max-width:600px){.en-dash-g{grid-template-columns:repeat(2,minmax(0,1fr))}}',
      '.en-tuile{background:#0d2131;padding:.75rem .8rem;display:flex;flex-direction:column;gap:.2rem}.en-tuile b{font:300 clamp(26px,5vw,36px)/1 "League Spartan",sans-serif;color:#fff;font-variant-numeric:tabular-nums}.en-tuile span{font-size:12px;color:#a9bcc6}',
      '.en-barres{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;height:120px;margin-top:1rem;align-items:end}',
      '.en-barre{position:relative;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center}.en-barre i{display:block;width:100%;background:linear-gradient(180deg,#f2b33d 0 3px,rgba(242,179,61,.45) 3px,rgba(242,179,61,.08))}.en-barre.is-vide i{background:rgba(255,255,255,.12)}',
      '.en-barre.is-auj i{background:linear-gradient(180deg,#fff 0 3px,rgba(255,255,255,.55) 3px,rgba(255,255,255,.12))}.en-barre span{font:700 11.5px "Barlow Condensed",sans-serif;color:#a9bcc6;margin-top:.3rem}.en-barre.is-auj span{color:#fff}',
      '.en-barre em,.en-dash-n em{display:inline-block;width:6px;height:6px;border-radius:50%;background:#6fcf97}.en-barre em{position:absolute;top:-2px}.en-dash-n{font-size:12px;color:#a9bcc6;margin:.6rem 0 0}',
      // Parcours de récupération (fil or numéroté)
      '.en-recup{background:radial-gradient(90% 120% at 50% 0%,#14324a 0%,#0b1c29 70%);color:#fff;padding:1.3rem 1.2rem 1.2rem;text-align:center;border:1px solid rgba(242,179,61,.25)}',
      '.en-recup-h{font:500 clamp(1.3rem,3.6vw,1.9rem)/1.1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.16em;color:var(--tj-sun,#f2b33d);margin:.3rem 0 .3rem}.en-recup-l{color:#c9d6dc;font-size:14px;margin:0 auto 1.1rem;max-width:56ch}',
      '.en-recup-g{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:.6rem;position:relative}',
      '.en-recup-g:before{content:"";position:absolute;left:4%;right:4%;top:2.15rem;height:1px;background:linear-gradient(90deg,transparent,var(--tj-sun,#f2b33d) 8%,var(--tj-sun,#f2b33d) 92%,transparent)}',
      '.en-recup-g li{display:flex;flex-direction:column;align-items:center;gap:.25rem;position:relative}.en-recup-n{font:300 22px/1 "League Spartan",sans-serif;color:var(--tj-sun,#f2b33d)}',
      '.en-recup-p{display:block;width:11px;height:11px;border-radius:50%;background:#0b1c29;border:2px solid var(--tj-sun,#f2b33d);box-shadow:0 0 8px rgba(242,179,61,.7);margin:.25rem 0 .35rem}',
      '.en-recup-g strong{font:800 13.5px/1.15 "League Spartan",sans-serif;text-transform:uppercase}.en-recup-q{font:700 11px "Barlow Condensed",sans-serif;text-transform:uppercase;letter-spacing:.08em;color:var(--tj-sun,#f2b33d)}.en-recup-g p{margin:.1rem 0 0;font-size:12.5px;color:#a9bcc6;line-height:1.4}',
      '@media(max-width:700px){.en-recup{text-align:left}.en-recup-g{grid-template-columns:1fr;gap:0}.en-recup-g:before{left:2.55rem;right:auto;top:.6rem;bottom:.6rem;width:1px;height:auto;background:linear-gradient(180deg,transparent,var(--tj-sun,#f2b33d) 6%,var(--tj-sun,#f2b33d) 94%,transparent)}',
      '.en-recup-g li{display:grid;grid-template-columns:2rem 1.2rem 1fr;grid-template-rows:auto auto auto;column-gap:.6rem;align-items:start;padding:.4rem 0}.en-recup-n{grid-row:1/4;font-size:18px;padding-top:.1rem}.en-recup-p{grid-row:1/4;margin:.3rem 0 0}.en-recup-g strong,.en-recup-q,.en-recup-g p{grid-column:3}}',
      '.en-recup-d{margin:1.1rem 0 0;font:600 11.5px "Barlow Condensed",sans-serif;text-transform:uppercase;letter-spacing:.28em;color:var(--tj-sun,#f2b33d)}',
      '.en-h1{font:800 clamp(1.8rem,5vw,2.7rem)/1 "League Spartan",sans-serif;text-transform:uppercase;margin:.3rem 0 .4rem}',
      '.en-lead{margin:0;max-width:62ch;color:#c9d6dc;font-size:15px}.en-lead-ink{font-size:15px;margin:.2rem 0 .6rem}',
      '.en-tags{display:flex;flex-wrap:wrap;gap:.4rem;margin-top:.8rem;align-items:center}.en-tags span{font:700 12px/1 "Barlow Condensed",sans-serif;text-transform:uppercase;letter-spacing:.06em;padding:.4rem .55rem;border:1px solid rgba(255,255,255,.35);color:#fff}',
      '.en-lnk-w{background:none;border:0;color:var(--tj-sun,#f2b33d);font:700 13px Inter,sans-serif;text-decoration:underline;text-underline-offset:3px;cursor:pointer;min-height:36px;padding:0 .3rem}',
      '.en-box{background:var(--surface,#fff);border:1px solid var(--line,#d3dedc);padding:1rem 1.1rem 1.1rem;min-width:0}',
      '.en-box-h{display:flex;flex-wrap:wrap;gap:.6rem;align-items:flex-end;justify-content:space-between;margin:0 0 .8rem}',
      '.en-h2{font:800 clamp(1.15rem,2.6vw,1.45rem)/1.1 "League Spartan",sans-serif;text-transform:uppercase;margin:.1rem 0 0;color:var(--ink,#10283a)}',
      '.en-h3{font:800 14px/1.2 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.03em;margin:1rem 0 .5rem;color:var(--ink,#10283a)}',
      '.en-muted{color:var(--muted,#587080);font-size:13.5px;margin:0 0 .6rem}',
      '.en-lbl{display:block;font:700 12.5px/1.2 "Barlow Condensed",sans-serif;text-transform:uppercase;letter-spacing:.06em;color:var(--muted,#587080);margin:.9rem 0 .4rem}',
      '.en-row{display:flex;flex-wrap:wrap;gap:.5rem .7rem;align-items:center}.en-foot{margin-top:1rem}',
      '.en-seg{display:flex;flex-wrap:wrap;gap:0;border:1.5px solid var(--ink,#10283a);width:max-content;max-width:100%}.en-segb{min-height:42px;padding:.4rem .9rem;border:0;background:var(--surface,#fff);color:var(--ink,#10283a);font:800 12.5px "League Spartan",sans-serif;text-transform:uppercase;cursor:pointer}',
      '.en-segb+.en-segb{border-left:1.5px solid var(--ink,#10283a)}.en-segb.is-on{background:var(--tj-rade,#10283a);color:#fff}[data-cb-theme="dark"] .en-segb.is-on{background:var(--tj-sun,#f2b33d);color:#10283a}',
      '@media(max-width:560px){.en-seg{width:100%}.en-segb{flex:1 1 auto;padding:.4rem .5rem}}.en-seg-s .en-segb{min-height:38px}',
      '.en-chips{display:flex;flex-wrap:wrap;gap:.4rem;margin:0 0 .8rem}.en-chip{min-height:38px;padding:.35rem .75rem;border:1.5px solid var(--line-2,#b4c6c4);background:var(--surface,#fff);color:var(--text,#142b3b);font:700 13px Inter,sans-serif;cursor:pointer}.en-chip.is-on{background:var(--tj-rade,#10283a);border-color:var(--tj-rade,#10283a);color:#fff}',
      '[data-cb-theme="dark"] .en-chip.is-on{background:var(--tj-sun,#f2b33d);color:#10283a;border-color:var(--tj-sun,#f2b33d)}',
      // séance du jour
      '.en-jour{display:grid;grid-template-columns:1fr minmax(160px,260px);gap:1rem;align-items:center;background:var(--tj-rade,#10283a);color:#fff;padding:1.1rem 1.2rem;border-left:4px solid var(--tj-sun,#f2b33d)}',
      '@media(max-width:640px){.en-jour{grid-template-columns:1fr}.en-jour-f{order:-1;max-width:220px;margin:0 auto}}',
      '.en-jour-h{font:800 clamp(1.5rem,4vw,2.1rem)/1.05 "League Spartan",sans-serif;text-transform:uppercase;margin:.25rem 0 .4rem}.en-jour p{margin:0 0 .3rem;color:#dfe8ec}.en-jour-s{font-size:12.5px;color:#a9bcc6 !important;margin:.6rem 0 .8rem !important}',
      '.en-jour-f{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12)}.en-jour .en-fig .en-os,.en-jeu .en-fig .en-os{stroke:#fff}.en-jour .en-fig .en-tete,.en-jeu .en-fig .en-tete{fill:#fff}.en-jour .en-fig .en-sol,.en-jeu .en-fig .en-sol{stroke:rgba(255,255,255,.35)}.en-jour .en-fig .is-loin,.en-jeu .en-fig .is-loin{stroke:rgba(255,255,255,.45)}',
      '.en-jour .en-fig .en-sup,.en-jeu .en-fig .en-sup{fill:rgba(242,179,61,.55)}.en-jour .en-fig .en-barre,.en-jeu .en-fig .en-barre{stroke:var(--tj-sun,#f2b33d)}',
      // silhouettes
      '.en-fig{width:100%;height:auto;display:block}.en-os{fill:none;stroke:var(--ink,#10283a);stroke-width:5.2;stroke-linecap:round;stroke-linejoin:round}.en-os.is-loin{stroke:#8fa6b2;stroke-width:4.4}',
      '.en-tete{fill:var(--ink,#10283a)}.en-sol{stroke:var(--line-2,#b4c6c4);stroke-width:1.5}.en-sup{fill:#c9a35a}.en-barre{stroke:#8a6a2a;stroke-width:3;stroke-linecap:round}',
      '[data-cb-theme="dark"] .en-os{stroke:#fff}[data-cb-theme="dark"] .en-tete{fill:#fff}',
      // cartes
      '.en-grille{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:.7rem}',
      '.en-carte{display:grid;grid-template-columns:84px 1fr;gap:.7rem;align-items:center;text-align:left;padding:.6rem;border:1px solid var(--line,#d3dedc);background:var(--surface-3,#f6f9f8);color:var(--text,#142b3b);cursor:pointer;font:inherit;min-height:96px}',
      '.en-carte:hover,.en-carte:focus-visible{border-color:var(--ink,#10283a)}.en-carte-f{background:var(--surface,#fff);border:1px solid var(--line,#d3dedc)}.en-carte-t{display:flex;flex-direction:column;gap:.15rem;min-width:0}',
      '.en-carte-t b{font:800 15.5px/1.15 "League Spartan",sans-serif;text-transform:uppercase;color:var(--ink,#10283a)}.en-carte-t>span:last-child{font-size:12.5px;color:var(--muted,#587080)}',
      '.en-progs{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:.7rem}',
      '.en-pg{display:flex;flex-direction:column;gap:.35rem;padding:.9rem;border:1px solid var(--line,#d3dedc);border-top:3px solid var(--tj-sun,#f2b33d);background:var(--surface-3,#f6f9f8)}.en-pg .tj-btn{margin-top:auto;align-self:flex-start}',
      '.en-pg-h{display:flex;gap:.35rem;flex-wrap:wrap}.en-pg-n{font:700 11.5px/1 "Barlow Condensed",sans-serif;text-transform:uppercase;letter-spacing:.06em;padding:.3rem .45rem;background:var(--tj-rade,#10283a);color:#fff}',
      '.en-lock{font:800 11.5px/1 "League Spartan",sans-serif;padding:.3rem .45rem;background:var(--tj-sun,#f2b33d);color:#10283a;margin-left:auto}',
      '.en-pg-t{font:800 17px/1.15 "League Spartan",sans-serif;text-transform:uppercase;color:var(--ink,#10283a)}',
      '.en-ul{margin:.2rem 0 .6rem;padding-left:1.1rem;font-size:13.5px}.en-ul li{margin:.15rem 0}.en-ol{margin:.4rem 0 .8rem;padding-left:1.3rem;font-size:14.5px}.en-ol li{margin:.3rem 0}',
      '.en-exos{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:.6rem}',
      '.en-exo{display:flex;flex-direction:column;gap:.2rem;align-items:flex-start;text-align:left;padding:.5rem;border:1px solid var(--line,#d3dedc);background:var(--surface-3,#f6f9f8);color:var(--text,#142b3b);cursor:pointer;font:inherit}',
      '.en-exo:hover,.en-exo:focus-visible{border-color:var(--ink,#10283a)}.en-exo b{font:800 13.5px/1.15 "League Spartan",sans-serif;text-transform:uppercase;color:var(--ink,#10283a)}.en-exo span{font-size:12px;color:var(--muted,#587080)}',
      // programme en cours
      '.en-bar{height:12px;background:var(--line,#d3dedc);position:relative;margin:.2rem 0 .5rem}.en-bar i{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,var(--tj-rade,#10283a),#2c6a8f)}[data-cb-theme="dark"] .en-bar i{background:var(--tj-sun,#f2b33d)}',
      '.en-cases{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:1px;background:var(--line,#d3dedc);border:1px solid var(--line,#d3dedc)}',
      '.en-case{background:var(--surface,#fff);padding:.6rem .7rem;display:flex;gap:.6rem;align-items:center;font-size:13.5px}.en-case b{flex:none;width:28px;height:28px;display:flex;align-items:center;justify-content:center;border:1.5px solid var(--line-2,#b4c6c4);font:800 13px "League Spartan",sans-serif}',
      '.en-case.is-ok b{background:var(--tj-herbe,#2f6b4f);border-color:var(--tj-herbe,#2f6b4f);color:#fff}.en-case.is-next b{border-color:var(--tj-sun,#f2b33d);background:var(--tj-sun,#f2b33d);color:#10283a}',
      '.en-info{margin:.4rem 0 .6rem;padding:.7rem .9rem;background:var(--note-bg,#f1f5f4);border-left:3px solid var(--tj-herbe,#2f6b4f);font-size:14px}.en-info.is-warn{border-left-color:var(--tj-sun,#f2b33d)}',
      '.en-sem{display:flex;gap:4px;align-items:flex-end;height:96px;margin:.6rem 0 .2rem;padding:.5rem;background:#0d2131}.en-sem-i i{background:linear-gradient(180deg,#f2b33d 0 3px,rgba(242,179,61,.5) 3px,rgba(242,179,61,.12)) !important}.en-sem-i.is-light i{background:rgba(255,255,255,.25) !important}.en-sem-i span{color:#c9d6dc !important}.en-sem-i{flex:1;display:flex;flex-direction:column;justify-content:flex-end;height:100%;text-align:center}.en-sem-i i{display:block;background:var(--tj-rade,#10283a)}.en-sem-i.is-light i{background:#a9bcc6}.en-sem-i span{font:700 11px "Barlow Condensed",sans-serif;color:var(--muted,#587080);margin-top:.2rem}',
      '[data-cb-theme="dark"] .en-sem-i i{background:var(--tj-sun,#f2b33d)}',
      '.en-coach{border-left:3px solid var(--tj-sun,#f2b33d)}.en-coach p{margin:.4rem 0 0;max-width:70ch}',
      '.en-hist{list-style:none;margin:0;padding:0;border-top:1px solid var(--line,#d3dedc)}.en-hist li{display:grid;grid-template-columns:4.2rem 1fr auto;gap:.7rem;align-items:center;padding:.6rem 0;border-bottom:1px solid var(--line,#d3dedc);font-size:13.5px}',
      '.en-hist-d{background:var(--tj-rade,#10283a);color:#fff;text-align:center;font:800 12.5px/1 "League Spartan",sans-serif;text-transform:uppercase;padding:.4rem .2rem}.en-hist b{color:var(--ink,#10283a)}.en-hist li>span:last-child{color:var(--muted,#587080)}',
      '@media(max-width:560px){.en-hist li{grid-template-columns:4.2rem 1fr}.en-hist li>span:last-child{grid-column:2}}',
      '.en-note{font:italic 15px/1.5 "Cormorant Garamond",Georgia,serif;color:var(--muted,#587080);margin:.4rem 0 0;padding-top:.6rem;border-top:1px solid var(--tj-sun,#f2b33d);max-width:80ch}',
      // fenêtres
      '.en-modal{position:fixed;inset:0;z-index:9150;background:var(--overlay,rgba(16,40,58,.55));display:flex;align-items:flex-end;justify-content:center}@media(min-width:640px){.en-modal{align-items:center;padding:1rem}}',
      '.en-modal-in{background:var(--surface,#fff);color:var(--text,#142b3b);width:100%;max-width:720px;max-height:92vh;overflow:auto;padding:1.1rem max(16px,env(safe-area-inset-right,0px)) calc(1.1rem + env(safe-area-inset-bottom,0px));border-top:4px solid var(--tj-sun,#f2b33d)}',
      '.en-fiche{display:grid;grid-template-columns:minmax(180px,280px) 1fr;gap:1rem;align-items:start}@media(max-width:600px){.en-fiche{grid-template-columns:1fr}.en-fiche-f{max-width:260px;margin:0 auto;width:100%}}',
      '.en-fiche-f{border:1px solid var(--line,#d3dedc);background:var(--surface-3,#f6f9f8)}.en-var{font-size:14px;margin:.4rem 0}',
      '.en-circuit{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:.4rem}.en-circ{width:100%;display:grid;grid-template-columns:64px 1fr auto;gap:.7rem;align-items:center;padding:.35rem .6rem .35rem .35rem;border:1px solid var(--line,#d3dedc);background:var(--surface-3,#f6f9f8);color:var(--text,#142b3b);cursor:pointer;font:inherit;text-align:left}',
      '.en-circ .en-fig{background:var(--surface,#fff)}.en-circ span{display:flex;flex-direction:column}.en-circ b{font:800 14px "League Spartan",sans-serif;text-transform:uppercase;color:var(--ink,#10283a)}.en-circ small{color:var(--muted,#587080);font-size:12px}.en-circ em{font:800 18px "League Spartan",sans-serif;font-style:normal;color:var(--ink,#10283a)}',
      '.en-q{padding-left:1.2rem;margin:.4rem 0}.en-q li{margin:.2rem 0 .8rem}.en-q p{margin:0 0 .4rem;font-size:14.5px}',
      // séance guidée (plein écran)
      '.en-jeu{position:fixed;inset:0;z-index:9200;background:radial-gradient(120% 80% at 50% 0%,#1d4561 0%,#10283a 55%,#0b1c29 100%);color:#fff;display:flex;flex-direction:column;font-family:Inter,system-ui,sans-serif}',
      '.en-jeu-top{display:flex;align-items:center;gap:.7rem;padding:calc(.6rem + env(safe-area-inset-top,0px)) max(16px,env(safe-area-inset-right,0px)) .6rem max(16px,env(safe-area-inset-left,0px))}.en-jeu-top>div{flex:1;min-width:0}.en-jeu-top b{font:800 18px/1.1 "League Spartan",sans-serif;text-transform:uppercase}',
      '.en-jeu-son{background:none;border:1px solid rgba(255,255,255,.4);color:#fff;min-height:40px;padding:.3rem .7rem;font:700 12px Inter,sans-serif;cursor:pointer}',
      '.en-jeu-bar{height:4px;background:rgba(255,255,255,.12)}.en-jeu-bar i{display:block;height:100%;background:var(--tj-sun,#f2b33d)}',
      '.en-jeu-c{flex:1;overflow:auto;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:1rem max(16px,env(safe-area-inset-right,0px));gap:.3rem}',
      '.en-jeu-f{width:min(68vw,360px);max-height:38vh;display:flex}.en-jeu-f .en-fig{max-height:38vh}',
      '.en-jeu-h{font:800 clamp(1.6rem,6vw,2.6rem)/1 "League Spartan",sans-serif;text-transform:uppercase;margin:.3rem 0 .1rem}',
      '.en-jeu-n{font:800 clamp(4rem,18vw,7.5rem)/1 "League Spartan",sans-serif;color:var(--tj-sun,#f2b33d);font-variant-numeric:tabular-nums}',
      '.en-jeu-c1{max-width:46ch;margin:.2rem 0;color:#dfe8ec;font-size:15px}.en-jeu-v{max-width:46ch;margin:.2rem 0 0;color:#a9bcc6;font-size:13.5px}',
      '.en-jeu-next{display:grid;grid-template-columns:1fr 110px;gap:.2rem .8rem;align-items:center;text-align:left;border:1px solid rgba(255,255,255,.18);padding:.6rem .8rem;margin-top:.8rem}.en-jeu-next span{font:700 11.5px "Barlow Condensed",sans-serif;text-transform:uppercase;letter-spacing:.1em;color:var(--tj-sun,#f2b33d)}.en-jeu-next b{font:800 17px "League Spartan",sans-serif;text-transform:uppercase}.en-jeu-next .en-fig{grid-row:1/3;grid-column:2}',
      '.en-jeu-a{display:flex;gap:.6rem;justify-content:center;flex-wrap:wrap;padding:.8rem max(16px,env(safe-area-inset-right,0px)) calc(1rem + env(safe-area-inset-bottom,0px))}.en-gros{min-width:160px;min-height:56px;font-size:16px}@media(max-width:560px){.en-jeu-a{flex-wrap:nowrap;gap:.4rem}.en-jeu-a .tj-btn{flex:1 1 0;min-width:0;padding-left:.4rem;padding-right:.4rem;font-size:12px}.en-jeu-a .en-gros{flex:1.4 1 0;font-size:15px}}',
      '.en-jeu-fin{flex:1;overflow:auto;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:1.2rem max(16px,env(safe-area-inset-right,0px)) calc(1.2rem + env(safe-area-inset-bottom,0px));gap:.3rem}',
      '.en-jeu-fin .en-seg{border-color:#fff}.en-jeu-fin .en-segb{background:transparent;color:#fff}.en-jeu-fin .en-segb+.en-segb{border-left-color:#fff}.en-jeu-fin .en-segb.is-on{background:var(--tj-sun,#f2b33d);color:#10283a}',
      '.en-muted-w{color:#a9bcc6;font-size:13.5px;margin:.2rem 0 .8rem}.en-lbl-w{display:block;font:700 12.5px "Barlow Condensed",sans-serif;text-transform:uppercase;letter-spacing:.08em;color:#c9d6dc;margin:.9rem 0 .4rem}',
      '.en-rpe{display:flex;flex-direction:column;gap:.4rem;width:min(420px,100%);font-size:14px;color:#dfe8ec}.en-rpe input{width:100%;accent-color:var(--tj-sun,#f2b33d);min-height:32px}.en-rpe-v{color:var(--tj-sun,#f2b33d);font:800 16px "League Spartan",sans-serif}'
    ].join('\n');
    document.head.appendChild(s);
  }

  return { vue: vue, EX: EX, POSE: POSE, figure: figure, dureeMin: dureeMin, _avancer: avancer, _etapes: etapes, _J: function () { return J; } };
})();
if (typeof window !== 'undefined') window.CasaEntrainements = CasaEntrainements;
