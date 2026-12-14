/* Casa Besports · « Le match BE+ » pour les autres disciplines de Ma compo AR (le football garde js/match-be.js).
   Handball, basket, water-polo, roller hockey, rugby à XV (sports de ballon « en mouvement »), volley-ball et tennis
   (échanges de part et d'autre du filet), athlétisme (100 m, 200 m, 400 m, relais 4 × 100 m).
   Mêmes facilités que le match de football : consignes du coach avant et pendant le match, réalisation TV à plusieurs
   caméras + réalisation automatique, ralentis, commentaire en sous-titres (voix en option), radar, vitesse ×0,5 à ×2,
   plein écran, analyse chiffrée à la fin. Les joueurs sont ceux de « Le match BE+ » (CasaMatch.Visuals), animés à la main
   pour chaque discipline (nage, patinage, tir en suspension, smash, contre, coup droit, plaquage…), et le terrain est
   celui de Ma compo (CasaAR.venue), en mètres. Tout est calculé dans le navigateur, sans serveur. */
(function () {
  'use strict';
  var NAVY = '#10283a', GOLD = '#f2b33d', IVORY = '#f6f0e1', SP = '"League Spartan","Arial Black",sans-serif', G = 9.81;
  var GS = 1.15; // le jeu tourne un peu plus vite que le réel, comme dans un jeu vidéo
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function hyp(x, z) { return Math.sqrt(x * x + z * z); }
  function sgn(v) { return v < 0 ? -1 : 1; }
  function angN(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pct(a, b) { return b ? Math.round(a / b * 100) : 0; }
  var LS = { get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  function el(tag, attrs, html) { var e = document.createElement(tag); if (attrs) for (var k in attrs) { if (k === 'style') e.style.cssText = attrs[k]; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]); else e.setAttribute(k, attrs[k]); } if (html != null) e.innerHTML = html; return e; }
  function codeOf(name) { var w = String(name || 'BE+').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Z0-9 \-]/g, ' ').split(/[\s\-]+/).filter(Boolean); if (w.length >= 3) return w[0][0] + w[1][0] + w[2][0]; if (w.length === 2) return (w[0].slice(0, w[0].length <= 3 ? 2 : 1) + w[1][0] + (w[1][1] || '')).slice(0, 3); return (w[0] || 'BEP').slice(0, 3); }

  /* =====================================================================
     LES DISCIPLINES
     Repère : x dans la longueur, z dans la largeur, en mètres. Chaque équipe a un sens (dir = +1 attaque vers x positif) ;
     dans son repère : f = x·dir (vers l'avant), l = z·dir. Formes d'attaque : [distance à la ligne de but attaquée, l] ;
     formes de défense : [distance à sa propre ligne de but, l].
     ===================================================================== */
  var DEF = {
    hand: { fam: 'inv', label: 'Handball', HL: 20, HW: 10, n: 7, gk: 0, goal: { w: 3, h: 2 }, area: 6, pace: [6.3, 7.5], acc: 6.5, passV: 16, shotV: 21, ball: 'hand', br: 0.095,
      periods: 2, perName: 'mi-temps', unit: 'but', steal: 0.07, shotAct: 'jumpthrow', passAct: 'throw', carry: 'hand', restart: 'centre', ref: 1,
      postes: ['Gardien', 'Ailier gauche', 'Arrière gauche', 'Demi-centre', 'Pivot', 'Arrière droit', 'Ailier droit'],
      att: [null, [1.2, -8.8], [8.6, -5.2], [9.0, 0], [6.4, 1.2], [8.6, 5.2], [1.2, 8.8]],
      defs: { '6-0': [null, [3.6, -8.3], [6.4, -5.2], [6.9, -1.7], [6.9, 1.7], [6.4, 5.2], [3.6, 8.3]], '5-1': [null, [3.6, -8.3], [6.4, -4.6], [9.6, 0], [6.6, 0], [6.4, 4.6], [3.6, 8.3]], '3-2-1': [null, [3.8, -8], [8.2, -5], [10.5, 0], [6.4, 0], [8.2, 5], [3.8, 8]] } },
    basket: { fam: 'inv', label: 'Basketball', HL: 14, HW: 7.5, n: 5, gk: -1, hoop: { g: 1.575, y: 3.05 }, three: 6.75, pace: [6.2, 7.4], acc: 6.5, passV: 12, shotV: 9, ball: 'basket', br: 0.12,
      periods: 4, perName: 'quart-temps', unit: 'point', steal: 0.09, shotAct: 'shoot', passAct: 'throw', carry: 'dribble', restart: 'remise', ref: 1, clock24: true,
      postes: ['Meneur', 'Arrière', 'Ailier', 'Ailier fort', 'Pivot'],
      att: [[8.3, 0.4], [5.6, -5.4], [0.9, 6.6], [5.6, 2.4], [2.6, -1.9]],
      defs: { 'Zone 2-3': [[6.6, -2.6], [6.6, 2.6], [2.0, 4.6], [2.0, -4.6], [1.6, 0]] } },
    waterpolo: { fam: 'inv', label: 'Water-polo', HL: 15, HW: 10, n: 7, gk: 0, goal: { w: 3, h: 0.9 }, pace: [1.55, 1.95], acc: 1.4, passV: 10, shotV: 15, ball: 'wp', br: 0.11, swim: true,
      periods: 4, perName: 'période', unit: 'but', steal: 0.06, shotAct: 'throw', passAct: 'throw', carry: 'swim', restart: 'centre', ref: 0,
      postes: ['Gardien', 'Ailier gauche', 'Arrière', 'Pointe', 'Arrière', 'Ailier droit', 'Défenseur'],
      att: [null, [2.0, -6.5], [6.0, -4.5], [2.2, 0], [6.0, 4.5], [2.0, 6.5], [7.0, 0]],
      defs: { 'Zone': [null, [3.6, -4.5], [6.2, -4.8], [2.6, 0], [6.2, 4.8], [3.6, 4.5], [5.4, 0]] } },
    roller: { fam: 'inv', label: 'Roller hockey', HL: 20, HW: 10, goalLine: 4, n: 5, gk: 0, goal: { w: 1.83, h: 1.22 }, pace: [7.4, 8.8], acc: 5, passV: 15, shotV: 26, ball: 'palet', br: 0.038, skate: true,
      periods: 2, perName: 'mi-temps', unit: 'but', steal: 0.22, shotAct: 'slap', passAct: 'slap', carry: 'stick', restart: 'centre', ref: 1, boards: true,
      postes: { 'Carré': ['Gardien', 'Défenseur gauche', 'Défenseur droit', 'Attaquant gauche', 'Attaquant droit'], 'Losange': ['Gardien', 'Défenseur', 'Ailier gauche', 'Ailier droit', 'Pointe'] },
      att: { 'Carré': [null, [11.5, -4.6], [11.5, 4.6], [5.5, -5.8], [1.6, 4.4]], 'Losange': [null, [12.5, 0], [7, -6], [7, 6], [2.8, 0.6]] },
      defs: { 'Carré': [null, [4.6, -3.4], [4.6, 3.4], [9.5, -5], [9.5, 5]], 'Losange': [null, [4.2, 0], [7.5, -5], [7.5, 5], [10.5, 0]] } },
    rugby: { fam: 'inv', label: 'Rugby à XV', HL: 50, HW: 35, inGoal: 10, n: 15, gk: -1, pace: [6.6, 8.6], acc: 5.5, passV: 12, ball: 'rugby', br: 0.095, rugby: true,
      periods: 2, perName: 'mi-temps', unit: 'point', passAct: 'throw', carry: 'hold', restart: 'renvoi', ref: 1,
      postes: ['Pilier gauche', 'Talonneur', 'Pilier droit', '2e ligne', '2e ligne', '3e ligne aile', '3e ligne aile', 'N° 8', 'Demi de mêlée', 'Ouvreur', 'Ailier gauche', 'Premier centre', 'Second centre', 'Ailier droit', 'Arrière'] },
    volley: { fam: 'net', label: 'Volley-ball', HL: 9, HW: 4.5, n: 6, ball: 'volley', br: 0.105, net: 2.43, ref: 1,
      postes: ['Passeur', 'Pointu', 'Central', 'Réceptionneur-attaquant', 'Réceptionneur-attaquant', 'Libéro'] },
    tennis: { fam: 'net', label: 'Tennis', HL: 11.885, HW: 4.115, n: 1, ball: 'tennis', br: 0.0335, net: 0.914, ref: 1, postes: ['Joueur'] },
    athle: { fam: 'race', label: 'Athlétisme', ball: null, ref: 0 }
  };

  /* ---------- les consignes de chaque discipline : [clé, titre, [[valeur, libellé, explication]…], défaut] ---------- */
  var CONS = {
    hand: [['def', 'Défense', [['6-0', '6-0', 'Six défenseurs alignés sur les 6 m'], ['5-1', '5-1', 'Un avancé harcèle la base arrière'], ['3-2-1', '3-2-1', 'Défense étagée, très agressive']], '6-0'],
      ['rythme', 'Rythme d’attaque', [['placee', 'Attaque placée', 'On fait tourner, on attend la faille'], ['rapide', 'Jeu rapide', 'Montée de balle et contre-attaques']], 'placee'],
      ['tir', 'Zone de tir', [['pres', 'Près du but', 'Ailiers et pivot, tirs à 6 m'], ['equilibre', 'Équilibrée', 'Selon l’ouverture'], ['loin', 'De loin', 'Les arrières tirent à 9 m']], 'equilibre']],
    basket: [['def', 'Défense', [['homme', 'Individuelle', 'Chacun son adversaire'], ['zone', 'Zone 2-3', 'On protège la raquette'], ['press', 'Press tout-terrain', 'On harcèle dès la remise en jeu']], 'homme'],
      ['att', 'Attaque', [['pnr', 'Pick and roll', 'Écran pour le meneur, roulé vers le cercle'], ['interieur', 'Jeu intérieur', 'Ballons au pivot dos au panier'], ['trois', 'Tirs à 3 points', 'Écartement et tirs de loin']], 'pnr'],
      ['rythme', 'Rythme', [['pose', 'Posé', 'On joue toute la possession'], ['transition', 'Transition rapide', 'On court dès la récupération']], 'pose']],
    waterpolo: [['def', 'Défense', [['press', 'Pressing individuel', 'Chacun colle son attaquant'], ['zone', 'Zone', 'On ferme devant le but et sur la pointe']], 'press'],
      ['att', 'Attaque', [['pointe', 'Jeu sur la pointe', 'Ballons au centre-avant, à 2 m'], ['exterieur', 'Tirs extérieurs', 'Les arrières frappent de loin']], 'pointe'],
      ['contre', 'Contre-attaque', [['oui', 'À la nage', 'On sprinte dès la récupération'], ['prudence', 'Prudence', 'On se replace avant d’attaquer']], 'oui']],
    roller: [['press', 'Pressing', [['haut', 'Haut', 'On chasse le palet dans leur zone'], ['repli', 'Repli', 'On attend dans notre zone']], 'repli'],
      ['tir', 'Tirs', [['rapide', 'Tirer vite', 'On tire dès que la crosse est libre'], ['construire', 'Construire', 'On cherche la passe dans le slot']], 'construire'],
      ['jeu', 'Jeu derrière le but', [['oui', 'Oui', 'On tourne derrière la cage'], ['non', 'Non', 'On reste devant']], 'oui']],
    rugby: [['jeu', 'Animation offensive', [['avants', 'Près des rucks', 'Les avants portent, on avance mètre par mètre'], ['large', 'Au large', 'Les trois-quarts écartent vers les ailes'], ['pied', 'Jeu au pied', 'L’ouvreur occupe le terrain']], 'large'],
      ['def', 'Défense', [['montee', 'Montée rapide', 'La ligne monte fort, risque de trou'], ['glissee', 'Glissée', 'La ligne coulisse vers l’extérieur']], 'glissee'],
      ['ruck', 'Rucks', [['contester', 'Contester', 'On gratte les ballons, risque de pénalité'], ['securiser', 'Sécuriser', 'On protège nos ballons']], 'securiser']],
    volley: [['serv', 'Service', [['sur', 'Sûr', 'Peu de fautes'], ['flottant', 'Flottant', 'Trajectoire qui flotte'], ['puissant', 'Smashé', 'Service sauté, plus de points et de fautes']], 'flottant'],
      ['att', 'Attaque', [['ailes', 'Par les ailes', 'Balles hautes aux postes 4 et 2'], ['centre', 'Centre rapide', 'Balles courtes au central'], ['varier', 'Varier', 'Le passeur lit le bloc']], 'varier'],
      ['bloc', 'Contre', [['deux', 'À deux', 'On double le contre sur les ailes'], ['lire', 'Lire et suivre', 'Le central suit la passe']], 'lire']],
    tennis: [['style', 'Style de jeu', [['fond', 'Fond de court', 'Longs échanges, peu de fautes'], ['attaque', 'Attaquant', 'Coups forts et montées au filet'], ['sv', 'Service-volée', 'On suit son service au filet']], 'fond'],
      ['serv', 'Service', [['puissant', 'Puissant', 'Des aces, mais des fautes'], ['place', 'Placé', 'Dans les coins, à bonne vitesse'], ['securite', 'Sécurité', 'Première balle presque toujours dedans']], 'place'],
      ['dir', 'Direction', [['croise', 'Croisé', 'Le plus de marge au-dessus du filet'], ['ligne', 'Long de ligne', 'Plus risqué, plus payant'], ['varier', 'Varier', 'On déplace l’adversaire']], 'varier']],
    athle: [['dep', 'Départ', [['prudent', 'Prudent', 'Pas de faux départ, réaction plus lente'], ['explosif', 'Explosif', 'Meilleure réaction, risque de faux départ']], 'prudent'],
      ['allure', 'Gestion de course', [['fond', 'À fond dès le départ', 'Vitesse maximale vite atteinte, fin plus dure'], ['regulier', 'Régulière', 'Effort réparti'], ['finir', 'Finir fort', 'Départ mesuré, fin rapide']], 'regulier'],
      ['relais', 'Passages de témoin (relais)', [['tot', 'Élan tôt', 'Le receveur part tôt : passage rapide mais risque de sortir de la zone'], ['normal', 'Élan normal', 'Repère habituel'], ['tard', 'Élan tard', 'Passage sûr mais lent']], 'normal']]
  };
  var PROFILES = {
    hand: [['Défense 6-0, attaque placée', { def: '6-0', rythme: 'placee', tir: 'equilibre' }], ['Jeu rapide', { def: '5-1', rythme: 'rapide', tir: 'pres' }], ['Défense agressive', { def: '3-2-1', rythme: 'rapide', tir: 'loin' }]],
    basket: [['Individuelle, pick and roll', { def: 'homme', att: 'pnr', rythme: 'pose' }], ['Zone et jeu intérieur', { def: 'zone', att: 'interieur', rythme: 'pose' }], ['Press et tirs à 3', { def: 'press', att: 'trois', rythme: 'transition' }]],
    waterpolo: [['Pressing, jeu sur la pointe', { def: 'press', att: 'pointe', contre: 'oui' }], ['Zone et tirs de loin', { def: 'zone', att: 'exterieur', contre: 'prudence' }]],
    roller: [['Repli et construction', { press: 'repli', tir: 'construire', jeu: 'oui' }], ['Pressing haut', { press: 'haut', tir: 'rapide', jeu: 'non' }]],
    rugby: [['Jeu d’avants', { jeu: 'avants', def: 'montee', ruck: 'contester' }], ['Jeu au large', { jeu: 'large', def: 'glissee', ruck: 'securiser' }], ['Jeu au pied', { jeu: 'pied', def: 'glissee', ruck: 'securiser' }]],
    volley: [['Service sûr, attaque variée', { serv: 'sur', att: 'varier', bloc: 'lire' }], ['Service smashé, ailes', { serv: 'puissant', att: 'ailes', bloc: 'deux' }]],
    tennis: [['Défenseur de fond de court', { style: 'fond', serv: 'securite', dir: 'croise' }], ['Gros serveur attaquant', { style: 'attaque', serv: 'puissant', dir: 'ligne' }], ['Serveur-volleyeur', { style: 'sv', serv: 'place', dir: 'varier' }]],
    athle: [['Club invité', { dep: 'prudent', allure: 'regulier', relais: 'normal' }]]
  };
  function consDefault(id) { var o = {}; (CONS[id] || []).forEach(function (c) { o[c[0]] = c[3]; }); return o; }
  function consLabel(id, k, v) { var c = (CONS[id] || []).filter(function (x) { return x[0] === k; })[0]; if (!c) return v; var o = c[2].filter(function (x) { return x[0] === v; })[0]; return o ? o[1] : v; }
  function consSummary(id, c) { return (CONS[id] || []).filter(function (x) { return !(id === 'athle' && x[0] === 'relais'); }).map(function (x) { return x[1].toLowerCase() + ' : ' + consLabel(id, x[0], c[x[0]]).toLowerCase(); }).join(', '); }

  /* ---------- déplacement d'un joueur : accélération, freinage et virages limités (fluide et réaliste) ---------- */
  function moveP(P, dt, look) {
    var dx = P.tx - P.x, dz = P.tz - P.z, d = hyp(dx, dz), top = Math.min(P.urg, P.pace) * (P.slow > 0 ? 0.45 : 1);
    var want = d < 0.12 ? 0 : top * clamp(d / (P.brake || 1.6), 0, 1), wx = d > 1e-6 ? dx / d * want : 0, wz = d > 1e-6 ? dz / d * want : 0;
    var ax = wx - P.vx, az = wz - P.vz, a = hyp(ax, az), lim = P.acc * dt; if (a > lim) { ax *= lim / a; az *= lim / a; }
    P.vx += ax; P.vz += az; P.x += P.vx * dt; P.z += P.vz * dt; P.spd = hyp(P.vx, P.vz);
    var face = P.spd > 0.6 && !P.backpedal ? Math.atan2(P.vx, P.vz) : (look != null ? look : P.yaw), dy = angN(face - P.yaw), tr = (P.turn || 8) * dt;
    P.yaw += clamp(dy, -tr, tr);
    var f = P.style === 'swim' ? 0.55 + P.spd * 0.35 : P.style === 'skate' ? 0.55 + P.spd * 0.05 : P.spd > 0.3 ? 0.9 + P.spd * 0.125 : 0.25;
    P.phase = (P.phase + dt * f * Math.PI * 2) % (Math.PI * 2);
    if (P.act) { P.actT += dt; if (P.actT >= P.actDur && !P.actHold) { P.act = null; P.actT = 0; } }
    if (P.slow > 0) P.slow -= dt;
  }
  function mkP(T, i, o) {
    return Object.assign({ T: T, i: i, num: i + 1, x: 0, z: 0, vx: 0, vz: 0, yaw: T ? (T.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : 0, spd: 0, phase: Math.random() * 6.28, act: null, actT: 0, actDur: 0, actSide: 1,
      tx: 0, tz: 0, urg: 4, pace: 7, acc: 6, dec: 0, h: rnd(1.74, 1.92), skin: Math.floor(Math.random() * 5), hair: Math.floor(Math.random() * 4), hcol: Math.floor(Math.random() * 4), s: { pts: 0, sh: 0, shOk: 0, pa: 0, pc: 0, lost: 0, rec: 0, tk: 0, ast: 0, saves: 0 } }, o || {});
  }

  /* =====================================================================
     MOTEUR « SPORTS DE BALLON EN MOUVEMENT » : handball, basket, water-polo, roller hockey, rugby
     ===================================================================== */
  function Inv(cfg) {
    var id = cfg.sport, D = DEF[id], HL = D.HL, HW = D.HW, gl = D.goalLine || 0, GX = HL - gl; // GX : abscisse de la ligne de but (le roller a des buts à 4 m de la bande)
    var E = { fam: 'inv', id: id, D: D, t: 0, dur: cfg.dur, per: 1, nPer: D.periods, state: 'reset', stT: 0, score: [0, 0], out: [], teams: [], all: [], poss: null, hold: false, posStart: 0, log: [] };
    var ball = E.ball = { x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, owner: null, fl: null, last: null, spin: 0 };
    function form(o, kind) { var f = o.form, A = D.att, Dd = D.defs, P = D.postes; if (id === 'roller') { var k = A[f] ? f : 'Carré'; return { att: A[k], def: Dd[k], postes: P[k] }; } return { att: A, def: Dd, postes: P }; }
    function mkTeam(tid, o) {
      var T = { id: tid, dir: tid === 0 ? 1 : -1, name: o.name, code: o.code, cons: Object.assign(consDefault(id), o.cons || {}), players: [], fx: form(o),
        st: { possT: 0, shots: 0, onT: 0, goals: 0, pts: 0, passA: 0, passC: 0, lost: 0, rec: 0, fast: 0, fastG: 0, near: [0, 0], mid: [0, 0], far: [0, 0], three: [0, 0], two: [0, 0], ft: [0, 0], saves: 0, oppNear: 0, poss: 0, posLen: [], steals: 0, tries: 0, pens: [0, 0], conv: [0, 0], kicks: 0, rucks: 0, ruckLost: 0, tackles: [0, 0], metres: 0, pnr: [0, 0], post: [0, 0], wings: [0, 0], seven: [0, 0], behind: 0, fouls: 0, tf: {} } };
      for (var i = 0; i < D.n; i++) {
        var gk = i === D.gk, P = mkP(T, i, { name: (o.names && o.names[i]) || (gk ? 'Gardien' : 'Joueur ' + (i + 1)), poste: T.fx.postes[i] || '', gk: gk, cap: o.cap === i,
          pace: gk ? D.pace[0] * 0.85 : rnd(D.pace[0], D.pace[1]), acc: D.acc * (gk ? 1.2 : rnd(0.92, 1.08)), style: D.swim ? 'swim' : D.skate ? 'skate' : null, stick: !!D.skate, turn: D.swim ? 3 : D.skate ? 5 : 8 });
        if (id === 'rugby') { P.pace = i < 8 ? rnd(6.4, 7.4) : rnd(7.6, 8.8); P.h = i < 8 ? rnd(1.84, 1.98) : rnd(1.74, 1.88); P.fwd = i < 8; }
        if (id === 'basket') P.h = rnd(1.86, 2.06);
        if (gk) P.h = rnd(1.86, 1.95);
        T.players.push(P); E.all.push(P);
      }
      return T;
    }
    E.teams = [mkTeam(0, cfg.home), mkTeam(1, cfg.away)];
    var REF = E.ref = D.ref ? mkP(null, 0, { ref: true, name: 'Arbitre', pace: 6, acc: 5, h: 1.8 }) : null;
    if (D.swim && REF) REF.style = null;
    function emit(type, o) { o = o || {}; o.type = type; o.t = E.t; E.out.push(o); return o; }
    function opp(T) { return E.teams[1 - T.id]; }
    function fr(T, x) { return x * T.dir; }
    function inside(x, z, m) { m = m || 0.4; var lx = id === 'rugby' ? HL + D.inGoal - 0.5 : HL - m; return { x: clamp(x, -lx, lx), z: clamp(z, -HW + m, HW - m) }; }
    E.perDur = E.dur / E.nPer;
    E.clock = function () { var tp = E.t - (E.per - 1) * E.perDur, k = clamp(tp / E.perDur, 0, 1), real = { hand: 30, basket: 10, waterpolo: 8, roller: 20, rugby: 40 }[id] * 60, rem = id === 'basket' || id === 'waterpolo', s = Math.round(rem ? real * (1 - k) : real * k + (E.per - 1) * real);
      return (E.nPer === 4 ? 'Q' + E.per + ' ' : E.per === 2 && !rem ? '' : '') + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
    E.clockLong = function () { return E.per + (E.per === 1 ? 're' : 'e') + ' ' + D.perName; };

    /* ----- valeur d'une position et probabilité de marquer ----- */
    function goalDist(T, x, z) { var g = GX - fr(T, x), l = z * T.dir; if (id === 'basket') return hyp(g - D.hoop.g, l); return hyp(Math.max(0, g), Math.max(0, Math.abs(l) - (D.goal ? D.goal.w / 2 : 0))); }
    function areaD(x, z, sideX) { // distance à la zone des 6 m (handball : demi-cercles autour des poteaux)
      var g = HL - Math.abs(x), l = Math.abs(z); return l <= 1.5 ? g : hyp(g, l - 1.5); }
    function pScore(P, x, z) {
      var T = P.T, d = goalDist(T, x, z), l = Math.abs(z), pres = nearestOpp(P, x, z).d, pf = clamp((pres - 0.3) / 2.2, 0.5, 1), p, c = T.cons;
      if (id === 'hand') { var g = HL - fr(T, x); p = d < 7 ? 0.66 : d < 9.5 ? 0.5 : d < 12 ? 0.36 : 0.16; if (l > 6 && g < 4) p *= 0.82; if (P.poste === 'Pivot' && d < 7.5) p *= 1.08; }
      else if (id === 'basket') { pf = clamp((pres - 0.2) / 1.8, 0.7, 1); p = d < 1.4 ? 0.78 : d < 3 ? 0.62 : d < D.three ? 0.52 : d < 8.5 ? 0.45 : 0.15; if (c.att === 'interieur' && P.poste === 'Pivot' && d < 3) p *= 1.08; if (c.att === 'trois' && d >= D.three) p *= 1.05; }
      else if (id === 'waterpolo') { p = d < 2.8 ? 0.55 : d < 5 ? 0.42 : d < 7 ? 0.3 : 0.16; if (P.poste === 'Pointe' && d < 3) p *= 1.06; }
      else if (id === 'roller') { var g2 = GX - fr(T, x); p = g2 < 0 ? 0.03 : d < 4 ? 0.2 : d < 7 ? 0.13 : d < 11 ? 0.08 : 0.04; if (l > 6) p *= 0.7; }
      else p = 0;
      return clamp(p * pf, 0.01, 0.8);
    }
    function threat(T, x, z) { // danger d'une position pour l'équipe T (0 à 1)
      if (id === 'rugby') return clamp((fr(T, x) + HL) / (2 * HL), 0, 1);
      var d = goalDist(T, x, z); return clamp(Math.exp(-d / (id === 'basket' ? 5 : 6.5)) * (id === 'roller' && GX - fr(T, x) < 0 ? 0.5 : 1), 0, 1);
    }
    function nearestOpp(P, x, z) { var b = null, bd = 1e9; opp(P.T).players.forEach(function (o) { if (o.down) return; var d = hyp(o.x - (x == null ? P.x : x), o.z - (z == null ? P.z : z)); if (d < bd) { bd = d; b = o; } }); return { p: b, d: bd }; }

    /* ----- placements ----- */
    function slotAtt(T, P, bx, bz) { // place d'attaque (repère de l'équipe)
      var A = T.fx.att[P.i]; if (!A) return null; var c = T.cons, g = A[0], l = A[1], bl = bz * T.dir;
      if (id === 'basket') { if (c.att === 'trois' && P.poste !== 'Pivot') { var r = hyp(g - D.hoop.g, l); if (r < D.three + 0.6) { var k = (D.three + 0.7) / Math.max(r, 0.1); g = D.hoop.g + (g - D.hoop.g) * k; l *= k; } } if (c.att === 'interieur' && P.poste === 'Ailier fort') { g = 3.2; l = 2.4; } }
      if (id === 'hand' && c.tir === 'pres' && (P.poste === 'Ailier gauche' || P.poste === 'Ailier droit')) g = 0.8;
      if (id === 'waterpolo' && c.att === 'exterieur' && P.poste !== 'Pointe') g += 1.2;
      if (id === 'roller' && c.jeu === 'non' && g < 3) g = 3.5;
      l += clamp(bl * 0.18, -1.5, 1.5);
      return { f: GX - g, l: l };
    }
    function slotDef(T, P, bx, bz) {
      var c = T.cons, k = id === 'hand' ? c.def : id === 'roller' ? T.fx : 'x', S = id === 'hand' ? D.defs[c.def] : id === 'roller' ? T.fx.def : D.defs && D.defs[Object.keys(D.defs)[0]];
      var bl = bz * T.dir, bf = fr(T, bx);
      if (id === 'basket' && c.def !== 'zone' || id === 'waterpolo' && c.def === 'press') { // individuelle : entre son adversaire et le but
        var m = opp(T).players[P.i]; if (!m) return { f: -GX + 2, l: 0 };
        var gx = -GX + (id === 'basket' ? D.hoop.g : 0), mf = fr(T, m.x), ml = m.z * T.dir, dd = hyp(mf - gx, ml), tight = id === 'basket' ? (dd < 5 ? 0.9 : 1.3) : 0.9;
        if (id === 'basket' && c.def === 'press' && mf > 0) tight = 0.8;
        if (id === 'basket' && c.def !== 'press' && mf > 1 && E.poss === opp(T)) { mf = Math.min(mf, 2); }
        return { f: mf - (mf - gx) / Math.max(dd, 0.1) * tight, l: ml - ml / Math.max(dd, 0.1) * tight * 0.6 };
      }
      var A = S && S[P.i]; if (!A) return { f: -GX + 2, l: 0 };
      var sh = id === 'hand' ? 0.32 : 0.28, h = A[0], l = A[1] + clamp(bl * sh, -2.5, 2.5);
      if (id === 'roller' && c.press === 'haut' && E.poss && E.poss !== T && bf > -4 && P.i >= 3) { h += 9; }
      return { f: -GX + h, l: l };
    }
    function rugbyShape(T, att) {
      var bf = fr(T, ball.x), bl = ball.z * T.dir, side = bl > 0 ? -1 : 1, c = T.cons, out = [];
      var O = att ? [[-3, -6], [-2, -3.5], [-3, -1.5], [-4.5, 4], [-3.5, 6.5], [-6, -10], [-6, 10], [-6.5, 1], [-1, 0], [-6, 7], [-12, 26], [-8.5, 13], [-10, 19], [-13, -22], [-15, 5]]
        : [[-2, -2], [-2, 0], [-2, 2], [-2.2, -4.5], [-2.2, 4.5], [-2.3, -7], [-2.3, 7], [-4, 0], [-3, 0], [-2.4, 10], [-9, -24], [-2.5, 14], [-2.6, 19], [-9, 24], [-18, 0]];
      O.forEach(function (o, i) {
        var f = bf + o[0], l = bl + (att ? o[1] * (i === 8 || i === 14 ? 1 : side) : o[1]);
        if (att && c.jeu === 'avants' && i < 8) f = bf + o[0] * 0.6;
        if (att && c.jeu === 'large' && i >= 9) l = bl + o[1] * side * 1.15;
        if (!att && c.def === 'montee' && i >= 9 && i !== 14 && i !== 10 && i !== 13) f += 1.2;
        if (!att && (i === 10 || i === 13)) l = o[1];
        out.push({ f: clamp(f, -HL - D.inGoal + 1, HL + D.inGoal - 1), l: clamp(l, -HW + 1.2, HW - 1.2) });
      });
      return out;
    }
    function keepOutOfArea(T, P, pos) { // handball : interdit d'entrer dans la zone (sauf le gardien)
      if (id !== 'hand' || P.gk) return pos;
      [1, -1].forEach(function (s) { var gx = s * HL, ax = pos.x, az = pos.z, dl = Math.abs(az) <= 1.5 ? 0 : Math.abs(az) - 1.5, dg = Math.abs(gx - ax), d = hyp(dg, dl);
        if (d < D.area + 0.15 && Math.sign(ax) === s) { if (dl === 0) pos.x = gx - s * (D.area + 0.15); else { var k = (D.area + 0.15) / d; pos.x = gx - s * dg * k; pos.z = sgn(az) * (1.5 + dl * k); } } });
      return pos;
    }
    function keeperTarget(T, P) {
      var gx = -GX * T.dir, bl = clamp(ball.z, -D.goal.w * 0.4, D.goal.w * 0.4), out = id === 'roller' ? 0.7 : id === 'waterpolo' ? 0.6 : 1.0;
      var att = E.poss && E.poss !== T, fb = fr(T, ball.x);
      if (!att && E.poss === T && id === 'hand' && fb > -8) out = 3;
      P.tx = gx + T.dir * out; P.tz = bl * (att ? 0.85 : 0.5); P.urg = P.pace;
    }
    function computeTargets(dt) {
      var owner = ball.owner;
      E.teams.forEach(function (T) {
        var att = E.poss === T, rugbyS = id === 'rugby' ? rugbyShape(T, att) : null;
        T.players.forEach(function (P) {
          if (P.down) { P.tx = P.x; P.tz = P.z; return; }
          if (P.gk) { keeperTarget(T, P); return; }
          if (P === owner) return;
          var s;
          if (rugbyS) s = rugbyS[P.i];
          else if (att) { s = slotAtt(T, P, ball.x, ball.z); var fb = fr(T, ball.x); if (s && T.trans && fb < GX - 12) s.f = Math.min(s.f, fb + (P.att0 || 6)); }
          else s = slotDef(T, P, ball.x, ball.z);
          if (!s) return;
          var x = s.f * T.dir, z = s.l * T.dir, pos = keepOutOfArea(T, P, inside(x, z, 0.6));
          P.tx = pos.x; P.tz = pos.z; P.urg = Math.min(P.pace, 2.4 + hyp(P.tx - P.x, P.tz - P.z) * 0.55); P.backpedal = !att && id !== 'rugby' && hyp(P.tx - P.x, P.tz - P.z) < 4;
        });
        // contre-attaque : les ailiers et les plus rapides foncent
        if (att && T.trans && E.t - T.transAt < 4) T.players.forEach(function (P) { if (P === owner || P.gk || P.down) return; var fast = id === 'hand' ? /Ailier/.test(P.poste) : id === 'waterpolo' ? P.i === 1 || P.i === 5 || P.i === 3 : id === 'basket' ? P.i === 1 || P.i === 2 : false; if (fast) { var s = slotAtt(T, P); P.tx = s.f * T.dir; P.tz = s.l * T.dir; P.urg = P.pace; } });
        if (!att && owner && owner.T !== T && id !== 'rugby') {
          // le défenseur le plus proche sort sur le porteur
          var of = fr(T, owner.x), cand = T.players.filter(function (p) { return !p.gk && !p.down; }).sort(function (a, b) { return hyp(a.x - owner.x, a.z - owner.z) - hyp(b.x - owner.x, b.z - owner.z); })[0];
          var reach = id === 'hand' ? (T.cons.def === '3-2-1' ? 13 : T.cons.def === '5-1' ? 12 : 10.5) : id === 'basket' ? (T.cons.def === 'press' ? 99 : T.cons.def === 'zone' ? 7.5 : 99) : id === 'roller' ? (T.cons.press === 'haut' ? 99 : 14) : 9;
          var dg = GX + of; // distance du porteur à notre but
          if (cand && dg < reach + (id === 'basket' ? 0 : 0)) { var gx = -GX * T.dir, k = 1.0 / Math.max(hyp(gx - owner.x, owner.z), 0.1), pos = keepOutOfArea(T, cand, inside(owner.x + (gx - owner.x) * k * 1.05, owner.z - owner.z * k * 1.05)); cand.tx = pos.x; cand.tz = pos.z; cand.urg = cand.pace; cand.backpedal = true; cand.marking = owner; }
        }
        if (!att && id === 'rugby' && owner && owner.T !== T && E.state === 'play') { // plaquage : les deux plus proches visent le porteur
          T.players.filter(function (p) { return !p.down; }).sort(function (a, b) { return hyp(a.x - owner.x, a.z - owner.z) - hyp(b.x - owner.x, b.z - owner.z); }).slice(0, 2).forEach(function (p, k) { var lead = 0.35; p.tx = owner.x + owner.vx * lead - T.dir * (k ? 2 : 0.3); p.tz = owner.z + owner.vz * lead; p.urg = p.pace; p.backpedal = false; });
        }
      });
      // ballon libre : les plus proches de chaque équipe y vont
      if (!owner && ball.fl && ball.fl.kind === 'loose' || !owner && !ball.fl && E.state === 'play') {
        var pt = ball.fl ? { x: ball.fl.x1, z: ball.fl.z1 } : { x: ball.x, z: ball.z };
        E.teams.forEach(function (T) { var b = null, bd = 1e9; T.players.forEach(function (p) { if (p.gk || p.down) return; var d = hyp(p.x - pt.x, p.z - pt.z); if (d < bd) { bd = d; b = p; } }); if (b) { var pos = keepOutOfArea(T, b, inside(pt.x, pt.z)); b.tx = pos.x; b.tz = pos.z; b.urg = b.pace; b.backpedal = false; } });
      }
      // passe en route : le receveur va au ballon
      if (ball.fl && ball.fl.kind === 'pass' && ball.fl.R) { var R = ball.fl.R; R.tx = ball.fl.x1; R.tz = ball.fl.z1; R.urg = R.pace; }
      if (REF) { var sx = ball.x > 0 ? -1 : 1; REF.tx = clamp(ball.x + sx * (id === 'rugby' ? 8 : 3), -HL + 2, HL - 2); REF.tz = clamp(ball.z * 0.4 - (id === 'rugby' ? 8 : HW * 0.55) * (id === 'basket' || id === 'hand' || id === 'roller' ? 0 : 1) + (id === 'basket' || id === 'hand' || id === 'roller' ? -HW - 1.2 : 0), -HW - 1.5, HW - 2); REF.urg = 5; if (id === 'waterpolo') { REF.tx = clamp(ball.x * 0.7, -HL + 2, HL - 2); REF.tz = -HW - 1.6; } }
    }

    /* ----- le porteur ----- */
    function decide(P) {
      var T = P.T, O = opp(T), c = T.cons, opts = [], bf = fr(T, P.x), held = E.t - (T.possAt || 0), posT = E.t - E.posStart;
      if (id === 'rugby') return rugbyDecide(P);
      var ps = pScore(P, P.x, P.z), d = goalDist(T, P.x, P.z), pts = id === 'basket' ? (d >= D.three ? 3 : 2) : 1;
      // tirer
      var maxD = { hand: c.tir === 'loin' ? 13 : c.tir === 'pres' ? 9 : 11.5, basket: c.att === 'trois' ? 8.2 : 7.6, waterpolo: c.att === 'exterieur' ? 8 : 6.5, roller: c.tir === 'rapide' ? 13 : 10 }[id];
      if (!P.gk && d < maxD) {
        var v = ps * pts; if (id === 'hand' && c.tir === 'loin' && d > 8.5) v *= 1.25; if (id === 'hand' && c.tir === 'pres' && d < 7.5) v *= 1.2; if (id === 'roller' && c.tir === 'rapide') v *= 1.35; if (id === 'waterpolo' && c.att === 'exterieur' && d > 5) v *= 1.25;
        if (id === 'basket' && c.att === 'trois' && pts === 3) v *= 1.18;
        if (T.trans && E.t - T.transAt < 5) v *= 1.15;
        var hurry = id === 'basket' ? clamp((posT - 14) / 8, 0, 1) : clamp((posT - (c.rythme === 'rapide' || c.contre === 'oui' ? 18 : 26)) / 14, 0, 1);
        v *= 1 + hurry * 1.4; if (c.rythme === 'placee' && posT < 10 && !T.trans) v *= 0.75; if (id === 'basket' && c.rythme === 'pose' && posT < 9 && !T.trans) v *= 0.8;
        opts.push({ k: 'shot', v: v, p: ps, pts: pts });
      }
      // passer
      T.players.forEach(function (R) {
        if (R === P || R.down) return; if (R.gk && !(P.gk) && Math.random() < 0.9) return;
        var lead = 0.35, Px = R.x + R.vx * lead, Pz = R.z + R.vz * lead, pp = inside(Px, Pz, 0.8); Px = pp.x; Pz = pp.z;
        var dx = Px - P.x, dz = Pz - P.z, len = hyp(dx, dz); if (len < 2 || len > (P.gk ? 30 : id === 'basket' ? 16 : 18)) return;
        var risk = 0; O.players.forEach(function (o) {
          var ox = o.x - P.x, oz = o.z - P.z, tt = clamp((ox * dx + oz * dz) / (len * len), 0, 1), px = P.x + dx * tt, pz = P.z + dz * tt, dp = hyp(o.x - px, o.z - pz);
          var tb = len * tt / D.passV + 0.12, to = Math.max(0, dp - 0.9) / (o.pace * 0.75) + 0.25; if (to < tb) risk += 0.5 * clamp(1 - to / tb, 0.1, 1);
        });
        var dn = 1e9; O.players.forEach(function (o) { dn = Math.min(dn, hyp(o.x - Px, o.z - Pz)); }); risk += clamp((1.8 - dn) / 1.8, 0, 1) * 0.3;
        var p = clamp(1 - risk, 0.05, 0.97), rv = pScore(R, Px, Pz) * (id === 'basket' && goalDist(T, Px, Pz) >= D.three ? 1.4 : 1), th = threat(T, Px, Pz);
        var v2 = p * (rv * 0.85 + th * 0.06) - (1 - p) * 0.12 + 0.01;
        if (id === 'basket' && c.att === 'interieur' && R.poste === 'Pivot' && goalDist(T, Px, Pz) < 3.5) v2 *= 1.35;
        if (id === 'basket' && c.att === 'pnr' && R.rolling) v2 *= 1.4;
        if (id === 'waterpolo' && c.att === 'pointe' && R.poste === 'Pointe') v2 *= 1.35;
        if (id === 'hand' && c.tir === 'pres' && (R.poste === 'Pivot' || /Ailier/.test(R.poste))) v2 *= 1.25;
        if (id === 'roller' && c.tir === 'construire' && goalDist(T, Px, Pz) < 6) v2 *= 1.3;
        if (R.gk) v2 *= 0.2;
        opts.push({ k: 'pass', v: v2, R: R, x: Px, z: Pz, p: p, len: len });
      });
      // avancer balle en main / au pied / à la crosse
      if (!P.gk) {
        var gx = GX * T.dir, best = null;
        [-0.8, -0.4, 0, 0.4, 0.8].forEach(function (a) {
          var an = Math.atan2(-P.z * 0.4, gx - P.x) + a, step = id === 'waterpolo' ? 3 : 4, ex = P.x + Math.cos(an) * step, ez = P.z + Math.sin(an) * step;
          if (Math.abs(ez) > HW - 0.8 || Math.abs(ex) > HL - 0.5) return; if (id === 'hand' && areaD(ex, ez) < 6.3 && Math.sign(ex) === T.dir) return;
          var sp = 1e9; O.players.forEach(function (o) { sp = Math.min(sp, hyp(o.x - ex, o.z - ez)); });
          var v3 = (pScore(P, ex, ez) * 0.75 + threat(T, ex, ez) * 0.05) * clamp(sp / 3, 0.1, 1) + (T.trans ? 0.03 : 0);
          if (id === 'basket' && c.att === 'pnr' && P.i === 0 && P.screened) v3 *= 1.4;
          if (!best || v3 > best.v) best = { k: 'drive', v: v3, a: an };
        });
        if (best) opts.push(best);
      }
      if (!opts.length) return;
      var temp = 0.018, mx = -1e9; opts.forEach(function (o) { mx = Math.max(mx, o.v); });
      var sum = 0; opts.forEach(function (o) { o.w = Math.exp((o.v - mx) / temp); sum += o.w; });
      var r = Math.random() * sum, ch = opts[0]; for (var i = 0; i < opts.length; i++) { r -= opts[i].w; if (r <= 0) { ch = opts[i]; break; } }
      if (ch.k === 'drive') { P.drive = ch.a; P.dec = rnd(0.35, 0.7); return; }
      if (ch.k === 'shot') { startAct(P, { type: 'shot', p: ch.p, pts: ch.pts }); return; }
      startAct(P, { type: 'pass', R: ch.R, x: ch.x, z: ch.z, p: ch.p });
    }
    function startAct(P, k) {
      var act = k.type === 'shot' ? D.shotAct : D.passAct; if (D.carry === 'stick') act = 'slap';
      if (k.type === 'pass' && id === 'hand') act = 'throw'; if (k.type === 'shot' && id === 'hand' && goalDist(P.T, P.x, P.z) < 7.5 && /Ailier|Pivot/.test(P.poste)) act = 'jumpthrow';
      P.act = act; P.actT = 0; P.actDur = act === 'shoot' ? 0.75 : act === 'jumpthrow' ? 0.7 : act === 'slap' ? (k.type === 'shot' ? 0.5 : 0.32) : 0.5; P.pend = k; P.relAt = P.actDur * (act === 'shoot' ? 0.6 : act === 'jumpthrow' ? 0.55 : 0.45);
      var aim = k.type === 'shot' ? { x: GX * P.T.dir, z: 0 } : k; P.yawTo = Math.atan2(aim.x - P.x, aim.z - P.z);
    }
    function launch(x1, y1, z1, tt, arc, kind, extra) {
      ball.fl = Object.assign({ kind: kind, x0: ball.x, y0: ball.y, z0: ball.z, x1: x1, y1: y1, z1: z1, t0: E.t, tt: Math.max(0.12, tt), arc: arc }, extra || {});
      ball.owner = null;
    }
    function handPos(P) { var fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); if (D.carry === 'stick') return { x: P.x + fx * 0.75 + fz * 0.25, y: 0.02, z: P.z + fz * 0.75 - fx * 0.25 }; if (D.carry === 'swim') return { x: P.x + fx * (P.spd > 0.4 ? 0.9 : 0.4), y: (P.by || 0) + (P.act ? 0.9 : 0.06), z: P.z + fz * (P.spd > 0.4 ? 0.9 : 0.4) }; if (D.carry === 'dribble' && !P.act) return { x: P.x + fx * 0.3 + fz * 0.25, y: 0.12 + Math.abs(Math.sin(P.phase * 2)) * 0.75, z: P.z + fz * 0.3 - fx * 0.25 }; return { x: P.x + fx * 0.32, y: (P.act === 'shoot' || P.act === 'jumpthrow') ? 2.3 : 1.12, z: P.z + fz * 0.32 }; }
    function release(P) {
      var k = P.pend, T = P.T; P.pend = null; if (ball.owner !== P) return;
      var hp = handPos(P); ball.x = hp.x; ball.y = hp.y; ball.z = hp.z; ball.last = P; P.noTouch = 0.3; ball.owner = null;
      if (k.type === 'shot') {
        var r = Math.random(), out = r < k.p ? 'goal' : r < k.p + (1 - k.p) * (id === 'basket' ? 1 : 0.58) ? 'save' : 'miss';
        var dg = goalDist(T, P.x, P.z), zone = dg < 7 ? 'near' : dg < 9.5 ? 'mid' : 'far', s = T.st; s.shots++; P.s.sh++;
        if (id === 'basket') { if (k.pts === 3) s.three[0]++; else s.two[0]++; }
        else { s[zone][0]++; if (out !== 'miss') s.onT++; }
        var gx = GX * T.dir, tt, x1, y1, z1, arc;
        if (id === 'basket') { x1 = (GX - D.hoop.g) * T.dir; y1 = D.hoop.y + 0.12; z1 = 0; tt = clamp(dg / D.shotV + 0.45, 0.5, 1.4); arc = 1.4 + dg * 0.16; if (out !== 'goal') { x1 += rnd(-0.18, 0.18); z1 += rnd(-0.18, 0.18); } }
        else {
          var w = D.goal.w / 2, h = D.goal.h, gy0 = id === 'waterpolo' ? 0 : 0;
          if (out === 'goal') { z1 = sgn(Math.random() - 0.5) * rnd(w * 0.35, w * 0.9); y1 = gy0 + rnd(0.15, h * 0.92); }
          else if (out === 'save') { var GK = opp(T).players[D.gk]; z1 = clamp(GK.z + rnd(-0.9, 0.9), -w * 0.9, w * 0.9); y1 = gy0 + rnd(0.2, h * 0.85); }
          else { if (Math.random() < 0.4) { z1 = rnd(-w, w); y1 = gy0 + h + rnd(0.15, 0.7); } else { z1 = sgn(Math.random() - 0.5) * rnd(w + 0.2, w + 1.1); y1 = gy0 + rnd(0.1, h); } }
          x1 = gx; tt = Math.max(0.18, hyp(x1 - ball.x, z1 - ball.z) / (D.shotV * rnd(0.9, 1.1))); arc = id === 'roller' ? 0.1 : 0.25;
          if (id === 'roller') y1 = Math.min(y1, rnd(0.02, 0.9));
          var GK2 = opp(T).players[D.gk]; GK2.diveAt = E.t + Math.max(0.05, tt - 0.32); GK2.diveZ = out === 'goal' ? GK2.z + (z1 - GK2.z) * 0.45 : z1; GK2.diveY = y1; GK2.diveOut = out;
        }
        launch(x1, y1, z1, tt, arc, 'shot', { T: T, by: P, out: out, pts: k.pts || 1, zone: zone, fast: T.trans && E.t - T.transAt < 6, pnr: P.screened || (ball.prev && ball.prev.rolling), assist: ball.prev && ball.prev.T === T && E.t - (ball.prevT || 0) < 3 ? ball.prev : null });
        emit('shot', { team: T.id, by: P, p: k.p, pts: k.pts, d: dg });
        return;
      }
      // passe : réussie ou interceptée (tirée au sort selon le risque calculé)
      T.st.passA++; P.s.pa++;
      var R = k.R, x1b = k.x, z1b = k.z, icpt = null;
      if (Math.random() > 1 - (1 - k.p) * 0.4) { var bd = 1e9; opp(T).players.forEach(function (o) { if (o.gk && id !== 'basket') return; var dx = x1b - P.x, dz = z1b - P.z, L2 = dx * dx + dz * dz, tt2 = clamp(((o.x - P.x) * dx + (o.z - P.z) * dz) / L2, 0.2, 0.95), px = P.x + dx * tt2, pz = P.z + dz * tt2, d = hyp(o.x - px, o.z - pz); if (d < bd) { bd = d; icpt = { o: o, x: px, z: pz }; } }); }
      var tx = icpt ? icpt.x : x1b, tz = icpt ? icpt.z : z1b, dist = hyp(tx - ball.x, tz - ball.z), lob = id === 'waterpolo' || P.gk ? 0.9 : id === 'basket' ? 0.25 : 0.15;
      if (id === 'basket' && T.cons.att === 'interieur' && R && R.poste === 'Pivot') lob = 0.6;
      launch(tx, id === 'roller' ? 0.02 : (id === 'waterpolo' ? (R ? R.by || 0 : 0) + 0.9 : 1.15), tz, dist / D.passV, id === 'roller' ? 0 : lob + dist * 0.02, 'pass', { T: T, by: P, R: icpt ? null : R, icpt: icpt ? icpt.o : null });
      ball.prev = P; ball.prevT = E.t;
    }
    function gain(P, how) {
      var T = P.T, prev = E.poss; ball.owner = P; ball.fl = null; P.dec = rnd(0.25, 0.55); P.drive = null; P.hold = 0;
      if (prev !== T) {
        if (prev) { prev.st.lost += how === 'steal' || how === 'icpt' ? 1 : 0; prev.st.posLen.push(E.t - E.posStart); }
        E.poss = T; E.posStart = E.t; T.possAt = E.t; T.st.poss++;
        var fast = (T.cons.rythme === 'rapide' || T.cons.rythme === 'transition' || T.cons.contre === 'oui' || (id === 'roller' && T.cons.press === 'haut')) && (how === 'steal' || how === 'icpt' || how === 'save' || how === 'reb');
        T.trans = fast; T.transAt = E.t; if (fast) T.st.fast++;
        if (how === 'steal' || how === 'icpt') { T.st.rec++; P.s.rec++; emit(how, { team: T.id, by: P }); }
        T.players.forEach(function (p) { p.att0 = rnd(2, 9); });
        if (id === 'rugby') ruckReset();
      }
    }
    function rugbyDecide(P) {
      var T = P.T, c = T.cons, bf = fr(T, P.x), O = opp(T), near = nearestOpp(P), opts = [];
      // courir
      var runV = near.d > 6 ? 0.06 : near.d > 3 ? 0.03 : 0.012; if (c.jeu === 'avants' && P.fwd) runV *= 1.6; opts.push({ k: 'run', v: runV });
      // passer : seulement vers l'arrière ou à plat
      T.players.forEach(function (R) {
        if (R === P || R.down) return; var rf = fr(T, R.x); if (rf > bf - 0.5) return; var len = hyp(R.x - P.x, R.z - P.z); if (len < 3 || len > 16) return;
        var sp = 1e9; O.players.forEach(function (o) { if (!o.down) sp = Math.min(sp, hyp(o.x - R.x, o.z - R.z)); });
        var v = 0.018 + clamp(sp / 10, 0, 1) * 0.05 * (near.d < 3.5 ? 1.6 : 0.6); if (c.jeu === 'large' && !R.fwd) v *= 1.5; if (c.jeu === 'avants' && R.fwd) v *= 1.5; if (c.jeu === 'avants' && !R.fwd && R.i !== 9) v *= 0.6;
        opts.push({ k: 'pass', v: v, R: R, len: len });
      });
      // jeu au pied (l'ouvreur, l'arrière ou le demi de mêlée dans son camp)
      if ((P.i === 9 || P.i === 14 || P.i === 8) && bf < 10) opts.push({ k: 'kick', v: c.jeu === 'pied' ? 0.07 : 0.012 });
      var mx = -1e9, sum = 0; opts.forEach(function (o) { mx = Math.max(mx, o.v); }); opts.forEach(function (o) { o.w = Math.exp((o.v - mx) / 0.012); sum += o.w; });
      var r = Math.random() * sum, ch = opts[0]; for (var i = 0; i < opts.length; i++) { r -= opts[i].w; if (r <= 0) { ch = opts[i]; break; } }
      if (ch.k === 'run') { // il cherche l'intervalle
        var bestA = 0, bestS = -1; [-0.7, -0.35, 0, 0.35, 0.7].forEach(function (a) { var an = Math.atan2(-P.z * 0.1, T.dir) + a, ex = P.x + Math.cos(an) * 6, ez = P.z + Math.sin(an) * 6; if (Math.abs(ez) > HW - 2) return; var sp = 1e9; O.players.forEach(function (o) { if (!o.down) sp = Math.min(sp, hyp(o.x - ex, o.z - ez)); }); sp += Math.cos(a) * 1.5; if (sp > bestS) { bestS = sp; bestA = an; } });
        P.drive = bestA; P.dec = near.d < 4 ? rnd(0.15, 0.3) : rnd(0.35, 0.6); return; }
      if (ch.k === 'pass') { P.act = 'throw'; P.actT = 0; P.actDur = 0.45; P.relAt = 0.2; var lead = 0.4; P.pend = { type: 'pass', R: ch.R, x: ch.R.x + ch.R.vx * lead, z: ch.R.z + ch.R.vz * lead, p: 0.95 }; return; }
      P.act = 'kick'; P.actT = 0; P.actDur = 0.5; P.relAt = 0.3; P.pend = { type: 'kick' };
    }
    function rugbyRelease(P) {
      var k = P.pend, T = P.T; P.pend = null; if (ball.owner !== P) return; var hp = handPos(P); ball.x = hp.x; ball.y = hp.y; ball.z = hp.z; ball.owner = null; ball.last = P; P.noTouch = 0.4;
      if (k.type === 'kick') {
        T.st.kicks++; var L = rnd(32, 48), tx = clamp(P.x + T.dir * L, -HL + 3, HL - 3), tz = clamp(P.z * 0.6 + rnd(-12, 12), -HW + 4, HW - 4);
        launch(tx, 0.6, tz, L / 19, 9 + L * 0.12, 'kick', { T: T, by: P }); emit('kick', { team: T.id, by: P }); return;
      }
      T.st.passA++; P.s.pa++; var dist = hyp(k.x - ball.x, k.z - ball.z), pk = inside(k.x, k.z, 1);
      var drop = Math.random() < 0.04; launch(pk.x, 1.1, pk.z, dist / D.passV, 0.35 + dist * 0.02, 'pass', { T: T, by: P, R: drop ? null : k.R, knock: drop });
      ball.prev = P; ball.prevT = E.t;
    }
    // rugby : rucks, plaquages, essais, transformations, pénalités
    function ruckReset() { E.teams.forEach(function (T) { T.players.forEach(function (p) { p.down = false; if (p.act === 'fall' || p.act === 'try') { p.act = null; p.actHold = false; } }); }); }
    function tackle(car, tk) {
      var T = car.T, D2 = tk.T, c = D2.cons, okP = c.def === 'montee' ? 0.78 : 0.72; D2.st.tackles[0]++; tk.s.tk++;
      tk.act = 'tackle'; tk.actT = 0; tk.actDur = 0.6; tk.slow = 0.6;
      if (Math.random() > okP) { car.slow = 0.25; tk.slow = 1.4; emit('broken', { team: T.id, by: car, tk: tk }); return false; }
      D2.st.tackles[1]++;
      car.act = 'fall'; car.actT = 0; car.actDur = 0.8; car.actHold = true; car.down = true; car.vx *= 0.2; car.vz *= 0.2;
      E.state = 'ruck'; E.stT = E.t; E.ruck = { x: car.x, z: car.z, T: T, car: car }; T.st.rucks++;
      emit('tackle', { team: D2.id, by: tk, car: car });
      return true;
    }
    function ruckEnd() {
      var R = E.ruck, T = R.T, O = opp(T), cont = O.cons.ruck === 'contester', sec = T.cons.ruck === 'securiser', r = Math.random();
      var lostP = (cont ? 0.13 : 0.06) * (sec ? 0.6 : 1), penP = 0.045 + (cont ? 0.04 : 0);
      ruckReset(); E.state = 'play'; E.ruckEndT = E.t;
      if (r < penP) { var pt = cont ? T : (Math.random() < 0.5 ? T : O); return penalty(pt, R.x, R.z); }
      if (r < penP + lostP) { T.st.ruckLost++; var w = O.players.filter(function (p) { return !p.down; }).sort(function (a, b) { return hyp(a.x - R.x, a.z - R.z) - hyp(b.x - R.x, b.z - R.z); })[0]; ball.x = R.x; ball.z = R.z; gain(w, 'steal'); emit('jackal', { team: O.id, by: w }); return; }
      var sh = T.players[8]; if (hyp(sh.x - R.x, sh.z - R.z) > 6) sh = T.players.filter(function (p) { return !p.down; }).sort(function (a, b) { return hyp(a.x - R.x, a.z - R.z) - hyp(b.x - R.x, b.z - R.z); })[0];
      sh.x = R.x - T.dir * 0.6; sh.z = R.z; ball.x = R.x; ball.z = R.z; ball.y = 0.2; gain(sh, 'ruck'); sh.dec = 0.15;
    }
    function penalty(T, x, z) {
      var f = fr(T, x), dist = hyp(HL - f, z), O = opp(T); T.st.pens[0]++;
      if (f > 8 && dist < 42) { // tentative au but
        var kicker = T.players[9]; E.state = 'goalkick'; E.stT = E.t; E.kick = { T: T, by: kicker, x: x, z: clamp(z, -HW + 5, HW - 5), pts: 3, kind: 'pen' };
        emit('penalty', { team: T.id, kick: true }); return;
      }
      // pénalité jouée à la main : on avance de 10 m
      var p = T.players[8]; ball.x = clamp(x + T.dir * 10, -HL + 5, HL - 5); ball.z = z; p.x = ball.x; p.z = ball.z; gain(p, 'pen'); E.poss = T; emit('penalty', { team: T.id, kick: false });
    }
    function tryScored(P) {
      var T = P.T; T.st.tries++; T.st.pts += 5; E.score[T.id] += 5; P.s.pts += 5; P.act = 'try'; P.actT = 0; P.actDur = 1.2; P.actHold = true; P.down = true;
      emit('goal', { team: T.id, by: P, pts: 5, label: 'ESSAI' }); E.state = 'celeb'; E.stT = E.t;
      E.kick = { T: T, by: T.players[9], x: (HL - 22) * T.dir, z: clamp(P.z, -HW + 5, HW - 5), pts: 2, kind: 'conv' };
    }
    function goalKickStart() { // transformation ou pénalité : le buteur se place, les autres reculent
      var k = E.kick; ruckReset(); k.by.x = k.x - k.T.dir * 1.5; k.by.z = k.z; k.by.tx = k.by.x; k.by.tz = k.by.z; ball.x = k.x; ball.z = k.z; ball.y = 0.12; ball.owner = null; ball.fl = null;
      E.state = 'kicking'; E.stT = E.t;
    }
    function goalKickShoot() {
      var k = E.kick, T = k.T, f = fr(T, k.x), d = hyp(HL - f, k.z), ang = Math.atan2(Math.abs(k.z), HL - f), p = clamp(0.95 - d * 0.009 - ang * 0.35, 0.25, 0.92); k.ok = Math.random() < p;
      k.by.act = 'kick'; k.by.actT = 0; k.by.actDur = 0.5;
      if (k.kind === 'conv') T.st.conv[0]++; else T.st.pens[0]++;
      launch(HL * T.dir, k.ok ? rnd(4, 8) : rnd(2.5, 7), k.ok ? rnd(-2.2, 2.2) : sgn(k.z || 1) * rnd(3.4, 5.5), d / 22 + 0.4, 6 + d * 0.12, 'goalkick', { T: T, by: k.by });
      emit('goalkick', { team: T.id, kind: k.kind });
    }
    function kickoff(T) { // coup d'envoi (rugby : renvoi au pied ; autres : remise au centre)
      E.state = 'reset'; E.stT = E.t; E.kickT = T; E.poss = null; ball.owner = null; ball.fl = null; ruckReset();
      E.teams.forEach(function (U) { U.trans = false; });
    }
    function placeReset(teleport) {
      var K = E.kickT;
      E.teams.forEach(function (T) {
        T.players.forEach(function (P) {
          var f, l;
          if (P.gk) { f = -GX + 0.8; l = 0; }
          else if (id === 'rugby') { var s = rugbyShape(T, T === K)[P.i]; f = Math.min(-1 - (P.fwd ? 1 : 6) , s.f - (T === K ? 0 : 10)); l = s.l * 0.9; if (T !== K) f = Math.min(f, -10 - (P.fwd ? 0 : 8)); }
          else if (id === 'basket') { var a = (T === K ? slotAtt(T, P) : slotDef(T, P, 0, 0)) || { f: -6, l: 0 }; f = T === K ? -HL + 3 + (P.i === 4 ? -2.4 : P.i * 1.6) : -a.f * 0 - 6 + P.i; l = T === K ? (P.i - 2) * 2.6 : (P.i - 2) * 2.4; f = T === K ? -HL + 1.5 + (P.i ? 6 + P.i * 1.2 : 0) : -HL + 4 + P.i * 1.2; if (T === K) { l = P.i ? (P.i - 2.5) * 2.6 : 0; } }
          else { var d0 = (T.fx.def[P.i] || [6, 0]); f = Math.min(-1.2, -GX + d0[0] * 1.6 + 2); l = d0[1]; if (id === 'waterpolo') { f = -GX + 1; l = (P.i - 3) * 2.4; } }
          var x = f * T.dir, z = l * T.dir; P.tx = x; P.tz = z; P.urg = P.pace * 0.6;
          if (teleport) { P.x = x; P.z = z; P.vx = P.vz = 0; P.yaw = T.dir > 0 ? Math.PI / 2 : -Math.PI / 2; }
          P.act = null; P.actHold = false; P.down = false; P.pend = null;
        });
      });
      var tk = null;
      if (id === 'basket') { tk = K.players[4]; tk.tx = -HL * K.dir - K.dir * 0.4; tk.tz = 1.5; ball.x = tk.tx; ball.z = tk.tz; }
      else if (id === 'rugby') { tk = K.players[9]; tk.tx = -K.dir * 0.8; tk.tz = 0; ball.x = 0; ball.z = 0; }
      else { tk = K.players[id === 'waterpolo' ? 3 : id === 'roller' ? 3 : 3]; tk.tx = -K.dir * 0.4; tk.tz = 0; ball.x = 0; ball.z = 0; }
      if (teleport) { tk.x = tk.tx; tk.z = tk.tz; }
      E.taker = tk; ball.y = id === 'roller' ? 0.02 : id === 'waterpolo' ? 0.06 : 1.0; ball.vx = ball.vy = ball.vz = 0;
      if (REF && teleport) { REF.x = 0; REF.z = -HW - 1; }
    }
    E.kickT = E.teams[0]; placeReset(true);

    /* ----- la boucle ----- */
    function ballFlight(dt) {
      var f = ball.fl; if (!f) return;
      var k = clamp((E.t - f.t0) / f.tt, 0, 1);
      ball.x = f.x0 + (f.x1 - f.x0) * k; ball.z = f.z0 + (f.z1 - f.z0) * k; ball.y = f.y0 + (f.y1 - f.y0) * k + f.arc * 4 * k * (1 - k); ball.spin += dt * 9;
      if (f.kind === 'pass' && f.R && k > 0.55 && hyp(f.R.x - ball.x, f.R.z - ball.z) < 1.2 && k >= 0.92) { var R = f.R; f.T.st.passC++; f.by.s.pc++; ball.x = f.x1; ball.z = f.z1; gain(R, 'pass'); if (id === 'basket' && R.rolling) R.dec = 0.05; return; }
      if (k < 1) return;
      ball.fl = null;
      if (f.kind === 'pass') {
        if (f.icpt) { gain(f.icpt, 'icpt'); return; }
        if (f.R && hyp(f.R.x - ball.x, f.R.z - ball.z) < 2.2 && !f.knock) { f.T.st.passC++; f.by.s.pc++; gain(f.R, 'pass'); return; }
        if (f.knock) emit('knock', { team: f.T.id, by: f.by });
        loose(ball.x + rnd(-1.5, 1.5), ball.z + rnd(-1.5, 1.5)); return;
      }
      if (f.kind === 'kick') { var c2 = opp(f.T).players.filter(function (p) { return !p.down; }).sort(function (a, b) { return hyp(a.x - ball.x, a.z - ball.z) - hyp(b.x - ball.x, b.z - ball.z); })[0]; if (hyp(c2.x - ball.x, c2.z - ball.z) < 4) { c2.act = 'catch'; c2.actT = 0; c2.actDur = 0.5; gain(c2, 'kick'); } else loose(ball.x + rnd(-4, 4), ball.z + rnd(-4, 4)); return; }
      if (f.kind === 'goalkick') { var KK = E.kick; if (KK.ok) { KK.T.st.pts += KK.pts; E.score[KK.T.id] += KK.pts; KK.by.s.pts += KK.pts; if (KK.kind === 'conv') KK.T.st.conv[1]++; else KK.T.st.pens[1]++; }
        emit('goalkickres', { team: KK.T.id, ok: KK.ok, kind: KK.kind, by: KK.by, pts: KK.pts }); E.state = 'after'; E.stT = E.t; E.afterT = opp(KK.T); return; }
      if (f.kind === 'loose') { ball.y = id === 'roller' ? 0.02 : id === 'waterpolo' ? 0.05 : D.br; return; }
      if (f.kind === 'shot') shotEnd(f);
    }
    function loose(x, z) { var p = inside(x, z, 0.6); launch(p.x, id === 'roller' ? 0.02 : id === 'waterpolo' ? 0.05 : D.br, p.z, 0.7, id === 'roller' ? 0 : 0.6, 'loose', {}); }
    function shotEnd(f) {
      var T = f.T, O = opp(T), s = T.st;
      if (f.out === 'goal') {
        var pts = f.pts || 1; E.score[T.id] += pts; s.pts += pts; s.goals++; f.by.s.pts += pts; f.by.s.shOk++; if (f.assist) f.assist.s.ast++;
        if (id === 'basket') { if (pts === 3) s.three[1]++; else s.two[1]++; } else s[f.zone][1]++;
        if (f.fast) s.fastG++; if (f.pnr) s.pnr[1]++;
        if (f.by.poste === 'Pivot' || f.by.poste === 'Pointe') s.post[1]++; if (/Ailier/.test(f.by.poste)) s.wings[1]++;
        emit('goal', { team: T.id, by: f.by, pts: pts, assist: f.assist });
        E.state = 'celeb'; E.stT = E.t; E.afterT = O; ball.y = id === 'basket' ? 2.4 : ball.y; return;
      }
      if (f.pnr) s.pnr[0]++;
      if (id === 'basket') { // rebond
        var rd = rnd(1.2, 3.6), ra = rnd(-1.3, 1.3), hx = (GX - D.hoop.g) * T.dir; launch(hx - T.dir * Math.cos(ra) * rd, 0.9, Math.sin(ra) * rd, 0.75, 1.2, 'reb', { T: T });
        emit('miss', { team: T.id, by: f.by }); return;
      }
      if (f.out === 'save') { var GK = O.players[D.gk]; O.st.saves++; GK.s.saves++; GK.act = Math.abs(GK.z - ball.z) > 0.6 || ball.y < 0.4 ? 'dive' : 'catch'; GK.actT = 0; GK.actDur = GK.act === 'dive' ? 1.0 : 0.5; GK.actSide = sgn((ball.z - GK.z) * -O.dir);
        if (Math.random() < 0.7) { gain(GK, 'save'); emit('save', { team: O.id, by: GK, catch: true }); } else { emit('save', { team: O.id, by: GK }); loose(ball.x - T.dir * rnd(2, 5), ball.z + rnd(-3, 3)); }
        return; }
      emit('wide', { team: T.id, by: f.by });
      var GK3 = O.players[D.gk]; ball.x = GK3.x; ball.z = GK3.z; gain(GK3, 'goalthrow');
    }
    function tryControl() {
      if (ball.owner || E.state !== 'play') return;
      var f = ball.fl; if (f && f.kind !== 'loose' && f.kind !== 'reb') return;
      if (f && f.kind === 'reb' && E.t - f.t0 < f.tt * 0.7) return;
      var best = null, bd = 1e9; E.all.forEach(function (p) { if (p.down || (p.noTouch > 0 && p === ball.last)) return; var d = hyp(p.x - ball.x, p.z - ball.z) - (id === 'basket' && f && f.kind === 'reb' && (p.poste === 'Pivot' || p.poste === 'Ailier fort') ? 0.35 : 0) - (f && f.kind === 'reb' && f.T && p.T !== f.T ? 0.3 : 0); if (d < bd) { bd = d; best = p; } });
      if (best && bd < (D.swim ? 0.9 : 0.8) && ball.y < 2.6) { if (f && f.kind === 'reb') { best.act = 'block'; best.actT = 0; best.actDur = 0.5; emit('reb', { team: best.T.id, by: best, off: f.T === best.T }); } gain(best, f && f.kind === 'reb' ? 'reb' : 'loose'); }
    }
    function duels(dt) {
      var o = ball.owner; if (!o || E.state !== 'play' || o.gk) return;
      opp(o.T).players.forEach(function (d) {
        if (d.down || d.gk || ball.owner !== o) return; var dist = hyp(d.x - o.x, d.z - o.z); if (dist > (id === 'rugby' ? 1.1 : 1.0)) return;
        if (id === 'rugby') { if (E.t - (E.ruckEndT || -9) < 1.3 && o.i === 8) return; if (!d.act && !(d.tkCd > E.t) && Math.random() < 0.35) { d.tkCd = E.t + 1.0; tackle(o, d); } return; }
        var p = D.steal * (id === 'basket' && d.T.cons.def === 'press' ? 1.5 : 1) * (id === 'hand' && d.T.cons.def === '3-2-1' ? 1.4 : 1) * (id === 'roller' && d.T.cons.press === 'haut' ? 1.3 : 1) * dt;
        if (Math.random() < p) { d.s.rec++; d.T.st.steals++; gain(d, 'steal'); }
        // fautes : jet de 7 m (handball), lancers francs (basket), penalty à 5 m (water-polo)
        else if ((id === 'hand' || id === 'basket' || id === 'waterpolo') && Math.random() < dt * (id === 'basket' ? 0.06 : 0.03) && goalDist(o.T, o.x, o.z) < (id === 'basket' ? 3.5 : 8.5)) { d.T.st.fouls++; foulShot(o); }
        // fautes ordinaires : l'arbitre siffle, l'équipe qui a subi la faute garde le ballon (jet franc, coup franc, remise en jeu)
        else if (FOUL_R[id] && Math.random() < dt * FOUL_R[id] * (d.T.cons.def === 'press' || d.T.cons.def === '3-2-1' || d.T.cons.press === 'haut' ? 1.5 : 1)) ordFoul(o, d);
      });
    }
    var FOUL_R = { hand: 0.3, basket: 0.22, waterpolo: 0.08, roller: 0.3 };
    function ordFoul(o, d) {
      var T = o.T, O = d.T; O.st.fouls++; d.s.fouls = (d.s.fouls || 0) + 1;
      if (id === 'basket') { O.st.tf[E.per] = (O.st.tf[E.per] || 0) + 1; if (O.st.tf[E.per] >= 5) { foulShot(o, { on: d, bonus: true }); return; } }
      if (id === 'basket' && E.t - E.posStart > 10) E.posStart = E.t - 10; // horloge des tirs remise à 14 s
      d.act = null; E.state = 'stop'; E.stT = E.t; E.stopBy = o; o.tx = o.x; o.tz = o.z; o.vx = o.vz = 0;
      // les défenseurs reculent à la distance réglementaire (3 m au hand, 2 m au water-polo)
      var back = id === 'hand' ? 3 : id === 'waterpolo' ? 2 : id === 'roller' ? 3 : 1.5;
      O.players.forEach(function (p) { if (p.gk) return; var dd = hyp(p.x - o.x, p.z - o.z); if (dd < back) { p.tx = o.x + T.dir * back; p.tz = p.z + (p.z >= o.z ? 0.8 : -0.8); p.urg = 3; } else { p.tx = p.x; p.tz = p.z; } });
      emit('foulx', { team: T.id, by: o, on: d, tf: id === 'basket' ? O.st.tf[E.per] : 0 });
    }
    function foulShot(P, xtra) {
      var T = P.T; E.state = 'ft'; E.stT = E.t; E.ft = { T: T, by: P, n: id === 'basket' ? 2 : 1, i: 0 };
      var gx = GX * T.dir, dist = id === 'basket' ? 5.8 : id === 'hand' ? 7 : 5;
      P.x = gx - T.dir * (id === 'basket' ? D.hoop.g + 4.6 : dist); P.z = 0; P.vx = P.vz = 0; P.tx = P.x; P.tz = 0; ball.owner = P; ball.fl = null;
      E.teams.forEach(function (U) { U.players.forEach(function (p) { if (p === P || p.gk) return; var a = rnd(-1, 1), r = id === 'basket' ? 0 : 9.5; p.tx = gx - T.dir * (id === 'basket' ? rnd(1.5, 5) : r + rnd(0, 2)); p.tz = id === 'basket' ? sgn(a) * 2.2 : a * 7; p.urg = 3; }); });
      if (id === 'basket') { T.st.ft[0] += 0; } else T.st.seven[0]++;
      emit('foul', { team: T.id, by: P, kind: id === 'basket' ? 'lf' : id === 'hand' ? '7m' : '5m', bonus: !!(xtra && xtra.bonus), on: xtra && xtra.on });
    }
    function ftStep() {
      var F = E.ft, P = F.by; if (E.t - E.stT < 2.2) return;
      if (!F.shooting) { F.shooting = true; P.act = id === 'basket' ? 'shoot' : 'throw'; P.actT = 0; P.actDur = 0.7; F.at = E.t + 0.42; return; }
      if (E.t < F.at) return; F.shooting = false; E.stT = E.t;
      var T = F.T, p = id === 'basket' ? 0.72 : id === 'hand' ? 0.76 : 0.72, ok = Math.random() < p, gx = GX * T.dir;
      ball.owner = null; var hp = handPos(P); ball.x = hp.x; ball.y = 2.1; ball.z = hp.z;
      if (id === 'basket') { T.st.ft[0]++; launch((GX - D.hoop.g) * T.dir, D.hoop.y + 0.1, 0, 0.9, 1.6, 'ftball', {}); }
      else { T.st.shots++; T.st.onT += ok ? 1 : 0.6 > Math.random() ? 1 : 0; launch(gx, rnd(0.3, D.goal.h * 0.85), (ok ? sgn(Math.random() - 0.5) * rnd(0.6, 1.3) : rnd(-0.7, 0.7)), 0.38, 0.15, 'ftball', {}); var GK = opp(T).players[D.gk]; GK.act = 'dive'; GK.actT = 0; GK.actDur = 0.9; GK.actSide = sgn(Math.random() - 0.5); }
      F.res = F.res || []; F.res.push(ok); F.i++;
      if (ok) { E.score[T.id] += 1; T.st.pts += 1; P.s.pts += 1; if (id === 'basket') T.st.ft[1]++; else { T.st.seven[1]++; T.st.goals++; } }
      emit('ftres', { team: T.id, by: P, ok: ok, last: F.i >= F.n, kind: id === 'basket' ? 'lf' : 'pen' });
      if (F.i >= F.n) { F.done = E.t; }
    }
    function moveAll(dt) {
      var o = ball.owner;
      if (o && E.state === 'play') {
        if (o.drive != null && !o.act) { var step = 4; o.tx = o.x + Math.cos(o.drive) * step; o.tz = o.z + Math.sin(o.drive) * step; var pos = keepOutOfArea(o.T, o, inside(o.tx, o.tz, 0.8)); o.tx = pos.x; o.tz = pos.z; o.urg = o.pace * (id === 'rugby' ? 1 : 0.82); }
        else if (o.act) { o.tx = o.x; o.tz = o.z; }
        else if (o.gk) { o.tx = o.x; o.tz = o.z; }
      }
      E.all.forEach(function (P) { if (P.gk && P.diveAt && E.t >= P.diveAt && P.diveAt > 0) { P.diveAt = 0; if (P.diveOut !== 'miss') { P.act = Math.abs(P.diveZ - P.z) > 0.55 || P.diveY < 0.35 ? 'dive' : 'catch'; P.actT = 0; P.actDur = P.act === 'dive' ? 1.0 : 0.5; P.actSide = sgn((P.diveZ - P.z) * -P.T.dir); P.diveHigh = P.diveY > 1.2; } P.tz = P.diveZ; P.urg = P.pace * 1.6; }
        var look = Math.atan2(ball.x - P.x, ball.z - P.z); if (P === o && P.yawTo != null && P.act) look = P.yawTo;
        moveP(P, dt, (P.spd < 0.6 || P.backpedal || P.act) ? look : null);
        if (P.noTouch > 0) P.noTouch -= dt;
        if (!P.ref) { var c = inside(P.x, P.z, 0.25); if (!P.gk && id !== 'rugby') c = keepOutOfArea(P.T, P, c); P.x = c.x; P.z = c.z; }
        P.dribble = id === 'basket' && P === o && !P.act; P.hold = (id === 'rugby' && P === o && !P.act) || (P.gk && P === o && id !== 'roller');
        if (D.swim) P.by = 0;
      });
      if (REF) moveP(REF, dt, Math.atan2(ball.x - REF.x, ball.z - REF.z));
      if (o && !ball.fl) { var hp = handPos(o); ball.x = hp.x; ball.y = hp.y; ball.z = hp.z; }
    }
    function pnr(dt) { // basket : écran du pivot / de l'ailier fort pour le meneur, puis roulé vers le cercle
      if (id !== 'basket') return; E.teams.forEach(function (T) { var o = ball.owner, c = T.cons; T.players.forEach(function (p) { p.rolling = false; p.screened = false; });
        if (c.att !== 'pnr' || !o || o.T !== T || o.i !== 0 || E.state !== 'play') { T.pnrT = 0; return; }
        var scr = T.players[3], O = opp(T), od = O.players.slice().sort(function (a, b) { return hyp(a.x - o.x, a.z - o.z) - hyp(b.x - o.x, b.z - o.z); })[0];
        T.pnrT = (T.pnrT || 0) + dt;
        if (T.pnrT < 1.8) { scr.tx = od.x + (o.z > 0 ? -0.6 : 0.6) * T.dir * 0; scr.tz = od.z + (o.z >= 0 ? -0.7 : 0.7); scr.urg = scr.pace; if (hyp(scr.x - od.x, scr.z - od.z) < 1.1) { od.slow = 0.6; o.screened = true; } }
        else { scr.rolling = true; scr.tx = (GX - D.hoop.g - 1.2) * T.dir; scr.tz = sgn(scr.z) * 0.8; scr.urg = scr.pace; if (T.pnrT > 4.2) T.pnrT = 0; }
      }); }
    function play(dt) {
      var o = ball.owner;
      computeTargets(dt); pnr(dt);
      if (o && !o.act && !o.pend) { o.dec -= dt; if (o.dec <= 0) decide(o); }
      if (o && o.act && o.pend && o.actT >= o.relAt) { if (id === 'rugby') rugbyRelease(o); else release(o); }
      moveAll(dt); ballFlight(dt); tryControl(); duels(dt);
      if (id === 'rugby' && ball.owner && E.state === 'play') { var B = ball.owner; if (fr(B.T, B.x) > HL + 0.5) tryScored(B); }
      if (id === 'basket' && E.poss && E.t - E.posStart > 24 && ball.owner && ball.owner.T === E.poss && !ball.owner.act) { var L = E.poss; emit('clock24', { team: L.id }); turnover(L); }
      if (E.poss) E.poss.st.possT += dt;
    }
    function turnover(T) { var O = opp(T), p = O.players.filter(function (q) { return !q.gk; }).sort(function (a, b) { return hyp(a.x - ball.x, a.z - ball.z) - hyp(b.x - ball.x, b.z - ball.z); })[0]; ball.owner = null; ball.fl = null; gain(p, 'turn'); }
    E.step = function (dt) {
      if (E.hold || E.state === 'end') return;
      E.t += dt;
      switch (E.state) {
        case 'reset': computeTargets(dt); E.all.forEach(function (P) { moveP(P, dt, Math.atan2(ball.x - P.x, ball.z - P.z)); if (D.swim) P.by = 0; }); if (REF) moveP(REF, dt);
          if (E.t - E.stT > 2.2) { var tk = E.taker; tk.x = tk.tx; tk.z = tk.tz; E.state = 'play'; gain(tk, 'kickoff'); E.poss = tk.T; E.posStart = E.t; tk.dec = 0.3;
            if (id === 'rugby') { // renvoi au pied
              tk.act = 'kick'; tk.actT = 0; tk.actDur = 0.5; ball.owner = null; launch(tk.T.dir * rnd(14, 22), 0.8, rnd(-12, 12), 2.2, 12, 'kick', { T: tk.T, by: tk }); }
            emit('kickoff', { team: tk.T.id }); }
          break;
        case 'play': play(dt); break;
        case 'stop': // coup de sifflet : tout le monde s'arrête, puis le jeu reprend à l'endroit de la faute
          E.all.forEach(function (P) { if (P !== E.stopBy && hyp(P.tx - P.x, P.tz - P.z) < 0.3) { P.tx = P.x; P.tz = P.z; } });
          if (E.stopBy) { E.stopBy.tx = E.stopBy.x; E.stopBy.tz = E.stopBy.z; }
          moveAll(dt); if (E.t - E.stT > 1.4) { var sb = E.stopBy; E.state = 'play'; E.stopBy = null; if (sb && ball.owner !== sb) { ball.fl = null; ball.owner = sb; } if (sb) sb.dec = 0.25; }
          break;
        case 'ruck': computeTargets(dt);
          var R = E.ruck; [R.T, opp(R.T)].forEach(function (T) { T.players.filter(function (p) { return p.fwd && !p.down; }).sort(function (a, b) { return hyp(a.x - R.x, a.z - R.z) - hyp(b.x - R.x, b.z - R.z); }).slice(0, 2).forEach(function (p, k) { p.tx = R.x - T.dir * (0.7 + k * 0.4); p.tz = R.z + (k ? 0.5 : -0.5); p.urg = p.pace; p.act = hyp(p.x - R.x, p.z - R.z) < 1.4 ? 'tackle' : p.act; if (p.act === 'tackle') { p.actT = 0.3; p.actDur = 0.6; } }); });
          moveAll(dt); ball.x = R.x; ball.z = R.z; ball.y = 0.12; if (E.t - E.stT > rnd(1.4, 2.0)) ruckEnd(); break;
        case 'celeb': E.all.forEach(function (P) { P.tx = P.x; P.tz = P.z; if (P.T === E.teams[E.out.length && false ? 0 : 0] && false) return; }); moveAll(dt); ballFlight(dt);
          if (E.t - E.stT > 2.4) { if (id === 'rugby' && E.kick) { E.state = 'goalkick'; E.stT = E.t; } else kickoff(E.afterT || E.teams[0]); placeReset(false); }
          break;
        case 'goalkick': computeTargets(dt); moveAll(dt); goalKickStart(); break;
        case 'kicking': E.all.forEach(function (P) { if (P === E.kick.by) return; P.tx = P.x; P.tz = P.z; }); moveAll(dt); ballFlight(dt); if (E.t - E.stT > 1.6 && !ball.fl && E.state === 'kicking') goalKickShoot(); if (ball.fl) { E.state = 'kickfly'; } break;
        case 'kickfly': moveAll(dt); ballFlight(dt); break;
        case 'after': moveAll(dt); if (E.t - E.stT > 1.6) { var A = E.afterT; E.kick = null; kickoff(A); placeReset(false); } break;
        case 'ft': moveAll(dt); ballFlight(dt); ftStep(); if (E.ft && E.ft.done && E.t - E.ft.done > 1.0) { var F = E.ft, last = F.res[F.res.length - 1]; E.ft = null; E.state = 'play'; if (last) { kickoff(opp(F.T)); placeReset(false); } else { var g = opp(F.T).players[D.gk >= 0 ? D.gk : 4]; ball.x = g.x; ball.z = g.z; gain(g, 'reb'); } } break;
      }
      // fin de période
      if (E.state !== 'end' && E.t >= E.per * E.perDur && (E.state === 'play' || E.state === 'reset')) {
        if (E.per >= E.nPer) { E.state = 'end'; if (E.poss) E.poss.st.posLen.push(E.t - E.posStart); emit('end'); }
        else { E.per++; E.hold = true; emit('period', { per: E.per }); kickoff(E.teams[(E.per + 1) % 2]); placeReset(true); }
      }
    };
    E.setCons = function (c) { Object.assign(E.teams[0].cons, c); emit('cons'); };
    E.minuteOf = function () { return E.clock(); };
    E.scoreTxt = function () { return E.score[0] + ' – ' + E.score[1]; };
    return E;
  }

  /* =====================================================================
     MOTEUR « DE PART ET D'AUTRE DU FILET » : volley-ball et tennis
     ===================================================================== */
  function Net(cfg) {
    var id = cfg.sport, D = DEF[id], HL = D.HL, HW = cfg.double ? 5.485 : D.HW, vol = id === 'volley', NETH = vol ? (cfg.gender === 'f' ? 2.24 : 2.43) : D.net;
    var E = { fam: 'net', id: id, D: D, t: 0, state: 'pre', stT: 0, out: [], teams: [], all: [], hold: false, ball: { x: 0, y: 1, z: 0, fl: null, spin: 0, owner: null }, rally: [], NETH: NETH, HW: HW };
    var ball = E.ball, fmt = cfg.format;
    function mkTeam(tid, o) {
      var T = { id: tid, dir: tid === 0 ? 1 : -1, name: o.name, code: o.code, cons: Object.assign(consDefault(id), o.cons || {}), players: [], rot: 0,
        st: { pts: 0, aces: 0, servErr: 0, serves: 0, att: 0, kills: 0, attErr: 0, blocks: 0, recs: 0, recPerf: 0, digs: 0, first: [0, 0], df: 0, winners: 0, ue: 0, net: [0, 0], wPts: [0, 0] } };
      var n = vol ? 6 : (cfg.double ? 2 : 1);
      for (var i = 0; i < n; i++) { var P = mkP(T, i, { name: (o.names && o.names[i]) || 'Joueur ' + (i + 1), poste: vol ? D.postes[i] : (cfg.double ? (i ? 'Au filet' : 'Fond de court') : 'Joueur'), pace: vol ? rnd(5.2, 6.2) : rnd(6.2, 7.2), acc: vol ? 8 : 9, turn: 10, brake: 1.2, gear: vol ? null : 'racket' }); if (vol) P.h = rnd(1.84, 2.02); if (cfg.gender === 'f') P.h -= 0.1; T.players.push(P); E.all.push(P); }
      return T;
    }
    E.teams = [mkTeam(0, cfg.home), mkTeam(1, cfg.away)];
    var REF = E.ref = mkP(null, 0, { ref: true, name: 'Arbitre', h: 1.8 });
    REF.x = 0; REF.z = -HW - (vol ? 1.4 : 1.3); REF.by = vol ? 1.55 : 1.9; REF.yaw = 0; REF.tx = REF.x; REF.tz = REF.z;
    function emit(type, o) { o = o || {}; o.type = type; o.t = E.t; E.out.push(o); return o; }
    function opp(T) { return E.teams[1 - T.id]; }
    // score
    E.sc = { pts: [0, 0], sets: [0, 0], games: [0, 0], tb: !vol && fmt === 'tb', server: 0, setsDone: [] };
    E.serverT = E.teams[0];
    function tPts(a, b) { var L = ['0', '15', '30', '40']; if (E.sc.tb) return a + '–' + b; if (a >= 3 && b >= 3) { if (a === b) return '40–40'; return a > b ? 'AV–40' : '40–AV'; } return L[Math.min(a, 3)] + '–' + L[Math.min(b, 3)]; }
    E.scoreTxt = function () { var s = E.sc; if (vol) return s.pts[0] + ' – ' + s.pts[1]; return tPts(s.pts[0], s.pts[1]).replace('–', ' – '); };
    E.clock = function () { var s = E.sc; if (vol) return 'Sets ' + s.sets[0] + '-' + s.sets[1]; return s.tb ? 'Jeu décisif' : 'Jeux ' + s.games[0] + '-' + s.games[1]; };
    E.clockLong = function () { return E.clock(); };
    // positions de base (volley : rotation ; repère de l'équipe : f < 0 = son camp, l de -4,5 à 4,5)
    var ROT = [[-7.4, 3], [-1.6, 3], [-1.6, 0], [-1.6, -3], [-7.4, -3], [-7.4, 0]]; // postes 1 à 6
    function rotSlot(T, P) { return (P.i - T.rot + 6 * 10) % 6; } // indice du poste (0 = poste 1 au service)
    function front(T, P) { var s = rotSlot(T, P); return s >= 1 && s <= 3; }
    function home(T, P, receiving) {
      if (!vol) { var serveSide = E.ptSide, f = -HL - 0.8, l = 0; return { f: f, l: l }; }
      var s = ROT[rotSlot(T, P)], f = s[0], l = s[1];
      if (receiving && !front(T, P)) f = -6.5;
      if (receiving && front(T, P) && P.poste !== 'Passeur') f = -4.2;
      if (P.poste === 'Passeur' && E.state !== 'serve') { f = -0.9; l = 1.1; }
      return { f: f, l: l };
    }
    function W(T, f, l) { return { x: f * T.dir, z: l * T.dir }; }
    function arcTo(x1, y1, z1, tt, apex, kind, extra) { ball.fl = Object.assign({ kind: kind, x0: ball.x, y0: ball.y, z0: ball.z, x1: x1, y1: y1, z1: z1, t0: E.t, tt: tt, arc: Math.max(0, apex - Math.max(ball.y, y1)) }, extra || {}); }
    function setAct(P, a, dur, side) { P.act = a; P.actT = 0; P.actDur = dur; if (side) P.actSide = side; }
    function landing(T, depth) { // point de chute dans le camp adverse (repère de T : f > 0)
      return { f: clamp(depth, 0.6, HL - 0.4), l: rnd(-HW + 0.5, HW - 0.5) };
    }
    function point(T, how, by) {
      var s = E.sc, O = opp(T); s.pts[T.id]++; T.st.pts++; if (by) by.s.pts++;
      var sideOut = E.serverT !== T; if (sideOut && vol) T.rot = (T.rot + 1) % 6; if (vol) E.serverT = T;
      emit('point', { team: T.id, how: how, by: by });
      E.state = 'dead'; E.stT = E.t; ball.fl && (ball.fl.dead = true);
      // fin de set / jeu
      var a = s.pts[0], b = s.pts[1], target = vol ? (fmt === 'tb' ? 15 : 25) : s.tb ? 7 : 4, win = -1;
      if (Math.max(a, b) >= target && Math.abs(a - b) >= 2) win = a > b ? 0 : 1;
      if (win >= 0) {
        if (vol) { s.sets[win]++; s.setsDone.push([a, b]); s.pts = [0, 0]; emit('set', { team: win }); if (s.sets[win] >= 1) { E.state = 'endwait'; } }
        else if (s.tb) { s.games[win]++; s.setsDone.push([a, b]); s.pts = [0, 0]; emit('game', { team: win, tb: true }); E.state = 'endwait'; }
        else { s.games[win]++; s.pts = [0, 0]; emit('game', { team: win }); E.serverT = opp(E.serverT); var ga = s.games[0], gb = s.games[1], gt = fmt === 'court' ? 4 : 6;
          if ((Math.max(ga, gb) >= gt && Math.abs(ga - gb) >= 2) || (Math.max(ga, gb) > gt)) E.state = 'endwait'; else if (ga === gt && gb === gt) { s.tb = true; emit('tb'); } }
      } else if (!vol && s.tb && (a + b) % 2 === 1) E.serverT = opp(E.serverT);
    }
    E.point = point;
    // ----- le service -----
    function server() { var T = E.serverT; if (vol) return T.players.filter(function (p) { return rotSlot(T, p) === 0; })[0]; return T.players[0]; }
    function prepServe() {
      var T = E.serverT, O = opp(T), S = server(); E.state = 'serve'; E.stT = E.t; E.touches = 0; E.lastT = null; E.rally = [];
      var tot = E.sc.pts[0] + E.sc.pts[1]; E.ptSide = tot % 2 ? -1 : 1;
      E.teams.forEach(function (U) { U.players.forEach(function (P) { var h = home(U, P, U !== T); var w = W(U, h.f, h.l); P.tx = w.x; P.tz = w.z; P.urg = 4; P.act = null; }); });
      if (vol) { var w = W(T, -HL - 1.2, ROT[0][1] - 0.5); S.tx = w.x; S.tz = w.z; }
      else { var side = E.ptSide; var ws = W(T, -HL - 0.3, side * 0.8); S.tx = ws.x; S.tz = ws.z; var R = O.players[0], wr = W(O, -HL + 0.4, -side * 2.4); R.tx = wr.x; R.tz = wr.z; }
      ball.fl = null; ball.owner = S; S.second = false;
    }
    function serveHit() {
      var T = E.serverT, S = server(), O = opp(T), c = T.cons; T.st.serves++;
      var type = c.serv, err = vol ? { sur: 0.04, flottant: 0.09, puissant: 0.17 }[type] : (S.second ? { puissant: 0.11, place: 0.07, securite: 0.04 }[type] : { puissant: 0.42, place: 0.33, securite: 0.15 }[type]);
      var ace = vol ? { sur: 0.03, flottant: 0.07, puissant: 0.13 }[type] : (S.second ? 0.03 : { puissant: 0.17, place: 0.1, securite: 0.04 }[type]);
      var r = Math.random(), res = r < err ? 'fault' : r < err + ace ? 'ace' : 'in';
      if (!vol && !S.second) T.st.first[0]++, res !== 'fault' && T.st.first[1]++;
      setAct(S, 'serve', 0.9); S.jumpServe = vol && type === 'puissant';
      var hp = { x: S.x + T.dir * 0.3, y: vol ? (S.jumpServe ? 3.1 : 2.6) : 2.7, z: S.z }; ball.x = hp.x; ball.y = hp.y; ball.z = hp.z; ball.owner = null;
      var land;
      if (vol) { land = res === 'fault' ? (Math.random() < 0.5 ? { f: rnd(-0.5, -0.1), l: rnd(-3, 3), net: true } : { f: HL + rnd(0.4, 2), l: rnd(-4, 4) }) : landing(T, rnd(3, 8.3)); }
      else { var sd = E.ptSide, box = { f: rnd(3.2, 6.2), l: -sd * rnd(0.6, HW - 0.4) }; land = res === 'fault' ? (Math.random() < 0.45 ? { f: -0.2, l: box.l, net: true } : { f: rnd(6.6, 7.4), l: box.l }) : box; if (type === 'puissant' || res === 'ace') land.l = -sd * (Math.random() < 0.5 ? HW - 0.5 : 0.9); }
      var w = W(T, land.f, land.l), sp = vol ? { sur: 15, flottant: 16, puissant: 22 }[type] : (S.second ? 32 : { puissant: 50, place: 44, securite: 38 }[type]), dd = hyp(w.x - ball.x, w.z - ball.z), tt = dd / sp * (vol ? 1 : 1.4);
      arcTo(w.x, land.net ? NETH - 0.2 : 0, w.z, tt, vol ? (type === 'flottant' ? 3.4 : 3.8) : 2.9, 'serve', { T: T, res: res, land: land });
      emit('serve', { team: T.id, by: S, kind: type, second: !!S.second });
      E.state = 'rally'; E.stT = E.t; E.lastT = T; E.touches = 0; E.lastHitter = S;
    }
    // ----- les échanges -----
    function nearestTo(T, x, z, filt) { var b = null, bd = 1e9; T.players.forEach(function (p) { if (filt && !filt(p)) return; var d = hyp(p.x - x, p.z - z); if (d < bd) { bd = d; b = p; } }); return b; }
    function contact(T, P, kind) { // le ballon arrive sur P : il le touche (manchette, passe, attaque, coup de tennis)
      E.touches = E.lastT === T ? E.touches + 1 : 1; E.lastT = T; E.lastHitter = P; E.rally.push(T.id);
      if (!vol) return tennisHit(T, P);
      var O = opp(T), c = T.cons;
      if (E.touches === 1) { // réception / défense
        var q = ball.fl && ball.fl.kind === 'serve' ? (E.lastServeType === 'puissant' ? rnd(0.15, 1) : rnd(0.35, 1)) : rnd(0.2, 1);
        T.st.recs++; if (q > 0.72) T.st.recPerf++; setAct(P, 'dig', 0.5); E.recQ = q;
        var setter = T.players.filter(function (p) { return p.poste === 'Passeur'; })[0] || T.players[0]; if (setter === P) setter = nearestTo(T, ball.x, ball.z, function (p) { return p !== P; });
        var tf = -0.9 - (1 - q) * 3.2, tl = 1.1 + rnd(-1, 1) * (1 - q) * 2.5, w = W(T, tf, tl);
        ball.fl = null; arcTo(w.x, 2.4, w.z, 1.25 + (1 - q) * 0.3, 5.2, 'dig', { T: T, to: setter }); setter.tx = w.x; setter.tz = w.z; setter.urg = setter.pace;
        emit('dig', { team: T.id, by: P, q: q });
        return;
      }
      if (E.touches === 2) { // passe : choix de l'attaquant
        var q2 = E.recQ, att = T.players.filter(function (p) { return p !== P && p.poste !== 'Libéro' && front(T, p); });
        if (!att.length) att = T.players.filter(function (p) { return p !== P && p.poste !== 'Libéro'; });
        var mid = att.filter(function (p) { return p.poste === 'Central'; })[0], wing = att.filter(function (p) { return p.poste !== 'Central'; });
        var who = c.att === 'centre' && mid && q2 > 0.5 ? mid : c.att === 'ailes' ? (pick(wing.length ? wing : att)) : (q2 > 0.6 && mid && Math.random() < 0.35 ? mid : pick(att));
        var quick = who === mid && q2 > 0.5, tl = who === mid ? 0 : (who.z * T.dir > 0 ? 3.6 : -3.6), w = W(T, -0.6, tl);
        setAct(P, 'set', 0.55); arcTo(w.x, quick ? 3.0 : 3.1, w.z, quick ? 0.55 : 1.25, quick ? 3.6 : 5.6, 'set', { T: T, to: who, quick: quick });
        var a0 = W(T, -3.6, tl * 0.85); who.tx = a0.x; who.tz = a0.z; who.urg = who.pace; who.approach = E.t + (quick ? 0.05 : 0.55);
        E.attacker = who; T.st.att++;
        // le contre adverse se place
        var blk = O.players.filter(function (p) { return front(O, p); }), nb = O.cons.bloc === 'deux' ? 2 : quick ? 1 : (Math.random() < 0.55 ? 2 : 1);
        blk.sort(function (a, b) { return hyp(a.z - w.z, 0) - hyp(b.z - w.z, 0); }).slice(0, nb).forEach(function (b, k) { b.tx = -0.45 * O.dir * -1 * -1 + O.dir * -0.45; b.tz = w.z + (k ? 0.75 : 0) * sgn(Math.random() - 0.5); b.urg = b.pace; b.blockAt = E.t + (quick ? 0.4 : 1.05); });
        E.nBlock = nb; emit('set', { team: T.id, by: P, to: who, quick: quick });
        return;
      }
      // attaque
      var nb2 = E.nBlock || 1, q3 = E.recQ, kill = 0.42 + q3 * 0.1 - nb2 * 0.06 + (E.quick ? 0.05 : 0), blockP = nb2 * 0.08 + (O.cons.bloc === 'deux' ? 0.03 : 0), errP = 0.1;
      var r = Math.random(), res = r < errP ? 'err' : r < errP + blockP ? 'blocked' : r < errP + blockP + kill ? 'kill' : 'dug';
      setAct(P, 'spike', 0.6); var hp = { x: ball.x, y: ball.y, z: ball.z };
      var land = res === 'err' ? (Math.random() < 0.5 ? { f: HL + rnd(0.4, 1.8), l: rnd(-4.6, 4.6) } : { f: rnd(-0.6, -0.15), l: P.z * T.dir, net: true }) : res === 'blocked' ? { f: -rnd(0.4, 2.5), l: P.z * T.dir + rnd(-1, 1) } : { f: rnd(2.5, 8.6), l: rnd(-HW + 0.3, HW - 0.3) };
      var w2 = W(T, land.f, land.l), dd = hyp(w2.x - hp.x, w2.z - hp.z), tt = Math.max(0.25, dd / (res === 'blocked' ? 9 : 22));
      arcTo(w2.x, 0, w2.z, tt, res === 'blocked' ? 3.6 : 0, 'attack', { T: T, by: P, res: res, land: land });
      if (res === 'kill') T.st.kills++; if (res === 'err') T.st.attErr++; if (res === 'blocked') { O.st.blocks++; }
      emit('attack', { team: T.id, by: P, res: res });
    }
    function tennisHit(T, P) {
      var O = opp(T), c = T.cons, oc = O.cons, rallyN = E.rally.length, atNet = Math.abs(P.x) < 5;
      var aggr = c.style === 'attaque' ? 1.35 : c.style === 'sv' ? 1.2 : 0.85, dirRisk = c.dir === 'ligne' ? 1.35 : c.dir === 'varier' ? 1.12 : 1;
      var oppNet = Math.abs(O.players[0].x) < 5;
      var err = clamp(0.06 * aggr * dirRisk + rallyN * 0.005 + (atNet ? 0.05 : 0) + (E.pressure || 0) * 0.08, 0.02, 0.4);
      var win = clamp(0.035 * aggr * (c.dir === 'ligne' ? 1.4 : c.dir === 'varier' ? 1.15 : 1) + (atNet ? 0.3 : 0) + (oppNet ? 0.12 : 0) + (E.pressure || 0) * 0.25, 0.02, 0.6);
      var r = Math.random(), res = r < err ? 'err' : r < err + win ? 'winner' : 'in';
      var side = sgn(((ball.z - P.z) * Math.cos(P.yaw) - (ball.x - P.x) * Math.sin(P.yaw)) || 1); // coup droit ou revers
      setAct(P, atNet ? 'swing' : 'swing', atNet ? 0.35 : 0.55, -side);
      var dir = c.dir === 'varier' ? pick(['croise', 'ligne', 'croise']) : c.dir, l0 = P.z * T.dir, tl = dir === 'croise' ? -sgn(l0 || 1) * rnd(2, HW - 0.4) : sgn(l0 || 1) * rnd(2.2, HW - 0.3);
      var depth = atNet ? rnd(3, 8) : rnd(7.5, HL - 0.6), land = res === 'err' ? (Math.random() < 0.4 ? { f: -0.1, l: tl, net: true } : Math.random() < 0.5 ? { f: HL + rnd(0.3, 1.5), l: tl } : { f: depth, l: sgn(tl) * (HW + rnd(0.2, 1)) }) : { f: depth, l: tl };
      var w = W(T, land.f, land.l), sp = (atNet ? 18 : 24) * (c.style === 'attaque' ? 1.15 : 1) * (res === 'winner' ? 1.15 : 1), dd = hyp(w.x - ball.x, w.z - ball.z);
      arcTo(w.x, land.net ? D.net - 0.15 : 0, w.z, dd / sp * 1.25, atNet ? 1.6 : 2.6 + rnd(0, 0.8), 'shot', { T: T, by: P, res: res, land: land });
      if (res === 'winner') T.st.winners++; if (res === 'err') T.st.ue++; if (atNet) T.st.net[0]++;
      E.pressure = res === 'in' ? (c.style === 'attaque' ? 0.25 : 0.1) * Math.random() : 0;
      // montée au filet
      if (c.style === 'sv' || (c.style === 'attaque' && Math.random() < 0.3 && !atNet)) P.goNet = true;
      emit('hit', { team: T.id, by: P, res: res, net: atNet });
    }
    function bounceOrHit() { // le ballon arrive au point visé
      var f = ball.fl, T = f.T || E.lastT, O = opp(T || E.teams[0]);
      if (f.kind === 'dig' || f.kind === 'set') { var to = f.to; ball.fl = null; ball.x = f.x1; ball.y = f.y1; ball.z = f.z1;
        if (f.kind === 'set') { E.quick = f.quick; } contact(T, to, 'x'); return; }
      if (f.kind === 'serve' || f.kind === 'attack' || f.kind === 'shot') {
        var land = f.land, res = f.res;
        if (land.net) { emit('net', { team: T.id }); return point(O, f.kind === 'serve' ? 'servnet' : 'net', null); }
        var inC = land.f > 0 && land.f <= HL && Math.abs(land.l) <= HW;
        if (!inC) { if (f.kind === 'serve') { T.st.servErr++; } emit('out', { team: T.id }); return point(O, f.kind === 'serve' ? 'servout' : 'out', null); }
        if (vol) {
          if (f.kind === 'serve' && f.res === 'ace') { T.st.aces++; return point(T, 'ace', server()); }
          if (f.kind === 'attack' && res === 'kill') return point(T, 'kill', f.by);
          if (f.kind === 'attack' && res === 'blocked') return point(O, 'block', null);
          // défendu : l'adversaire relance
          var dfd = nearestTo(O, ball.x, ball.z); if (f.kind === 'attack') O.st.digs++; return contact(O, dfd, 'dig');
        }
        // tennis : rebond puis frappe adverse
        if (f.kind === 'serve' && f.res === 'ace') { T.st.aces++; if (!server().second) T.st.wPts[0]++; return point(T, 'ace', server()); }
        if (f.kind === 'shot' && res === 'winner') return point(T, 'winner', f.by);
        var R = O.players[0], fw = W(O, -clamp(land.f + rnd(1.0, 2.4), 0.6, HL + 3), -land.l * 1.05);
        if (R.goNet) { fw = W(O, -rnd(2, 3.5), -land.l * 0.6); }
        arcTo(fw.x, rnd(0.7, 1.1), fw.z, rnd(0.45, 0.65), 1.2, 'bounce', { T: T, to: R });
        R.tx = fw.x; R.tz = fw.z; R.urg = R.pace; return;
      }
      if (f.kind === 'bounce') { ball.fl = null; var tP = f.to; if (hyp(tP.x - ball.x, tP.z - ball.z) > 2.6) { emit('late', { team: tP.T.id }); if (f.T) f.T.st.winners++; return point(f.T, 'passing', f.by); } contact(tP.T, tP, 'hit'); return; }
    }
    function serveFault() { var T = E.serverT, S = server(); if (!vol && !S.second) { S.second = true; T.st.servErr++; emit('fault', { team: T.id, first: true }); E.state = 'serve'; E.stT = E.t - 0.6; ball.owner = S; ball.fl = null; return true; } if (!vol) T.st.df++; return false; }
    E.step = function (dt) {
      if (E.hold || E.state === 'end') return;
      E.t += dt;
      // déplacements
      E.all.forEach(function (P) {
        if (vol && P.approach && E.t >= P.approach && E.attacker === P) { var T = P.T, w = W(T, -0.9, P.z * T.dir); P.tx = w.x; P.tz = w.z; P.urg = P.pace; P.approach = 0; }
        if (P.blockAt && E.t >= P.blockAt) { P.blockAt = 0; setAct(P, 'block', 0.7); }
        if (!vol && P.goNet && E.state === 'rally' && (!ball.fl || ball.fl.to !== P)) { var w2 = W(P.T, -2.4, clamp(ball.z * P.T.dir, -2.5, 2.5)); P.tx = w2.x; P.tz = w2.z; P.urg = P.pace; }
        moveP(P, dt, Math.atan2(ball.x - P.x, ball.z - P.z));
      });
      if (E.state === 'pre') { if (E.t > 0.6) prepServe(); return; }
      if (E.state === 'serve') {
        var S = server(); ball.x = S.x + S.T.dir * 0.25; ball.z = S.z; ball.y = 1.1;
        if (E.t - E.stT > 2.4) { E.lastServeType = E.serverT.cons.serv; var r0 = E.serverT.cons.serv; serveHit(); if (ball.fl && ball.fl.res === 'fault' && !vol && !server().second) { var fl = ball.fl; fl.firstFault = true; } }
        return;
      }
      if (E.state === 'rally') {
        var f = ball.fl; if (!f) return;
        var k = clamp((E.t - f.t0) / f.tt, 0, 1); ball.x = f.x0 + (f.x1 - f.x0) * k; ball.z = f.z0 + (f.z1 - f.z0) * k; ball.y = f.y0 + (f.y1 - f.y0) * k + f.arc * 4 * k * (1 - k); ball.spin += dt * 14;
        // les défenseurs vont vers le point de chute
        if (f.kind === 'serve' || f.kind === 'attack' || f.kind === 'shot') { var O = opp(f.T), lt = W(f.T, f.land.f, f.land.l), rc = vol ? nearestTo(O, lt.x, lt.z, function (p) { return f.kind === 'serve' ? !(front(O, p) && p.poste === 'Passeur') : true; }) : O.players[0]; if (rc) { rc.tx = lt.x - O.dir * (vol ? 0.3 : 0.9); rc.tz = lt.z; rc.urg = rc.pace; } }
        if (f.kind === 'serve' && f.res === 'fault' && k >= 1) { if (serveFault()) return; }
        if (k >= 1) bounceOrHit();
        return;
      }
      if (E.state === 'dead') { if (ball.y > 0.1) ball.y = Math.max(0.1, ball.y - dt * 4); if (E.t - E.stT > 2.6) prepServe(); return; }
      if (E.state === 'endwait') { if (E.t - E.stT > 2.6) { E.state = 'end'; emit('end'); } return; }
    };
    E.setCons = function (c) { Object.assign(E.teams[0].cons, c); emit('cons'); };
    return E;
  }

  /* =====================================================================
     MOTEUR « COURSE » : athlétisme (100 m, 200 m, 400 m, relais 4 × 100 m)
     ===================================================================== */
  var EVENTS = { '100': { label: '100 m', d: 100 }, '200': { label: '200 m', d: 200 }, '400': { label: '400 m', d: 400 }, '4x100': { label: 'Relais 4 × 100 m', d: 400, relay: true } };
  function Race(cfg) {
    var CA = window.CasaAR, TR = CA.TRACK, ev = EVENTS[cfg.event] || EVENTS['100'], fem = cfg.gender === 'f';
    var E = { fam: 'race', id: 'athle', ev: ev, t: 0, state: 'marks', stT: 0, out: [], teams: [], all: [], hold: false, ball: { x: 0, y: 0, z: 0, owner: null }, lanes: [], results: [], fs: false };
    function emit(type, o) { o = o || {}; o.type = type; o.t = E.t; E.out.push(o); return o; }
    function laneLen(lane) { var r = TR.R + TR.LW * (lane - 0.5); return 2 * TR.S + 2 * Math.PI * r; }
    function posOf(lane, s) { // s = distance déjà parcourue dans la course (0 au départ)
      if (ev.d === 100) { var vx = TR.R + TR.LW * (lane - 0.5), vz = -TR.S / 2 + 100 - s; return { x: vz, z: -vx, yaw: -Math.PI / 2 * 1 + Math.PI }; }
      var L = laneLen(lane), sp = L - ev.d + s, a = CA.trackXZ(lane, sp), b = CA.trackXZ(lane, sp + 0.5);
      return { x: a[1], z: -a[0], yaw: Math.atan2(b[1] - a[1], -b[0] + a[0]) };
    }
    E.posOf = posOf;
    var club = ['AC Cotentin', 'Stade Saint-Lô', 'CA Granville', 'US Avranches', 'AL Coutances', 'CO Valognes', 'EA Bayeux', 'SA Caen'];
    var our = cfg.home, ourLanes = ev.relay ? [4] : [3, 4, 5, 6], k0 = 0;
    for (var lane = 1; lane <= 8; lane++) {
      var mine = ourLanes.indexOf(lane) >= 0, T = { id: mine ? 0 : 1, lane: lane, mine: mine, name: mine ? our.name : club[lane - 1], code: mine ? our.code : codeOf(club[lane - 1]), cons: mine ? Object.assign(consDefault('athle'), our.cons) : { dep: Math.random() < 0.3 ? 'explosif' : 'prudent', allure: pick(['fond', 'regulier', 'finir']), relais: pick(['tot', 'normal', 'normal', 'tard']) }, runners: [] };
      var n = ev.relay ? 4 : 1;
      for (var j = 0; j < n; j++) {
        var nm = mine ? ((our.names && our.names[ev.relay ? j : k0]) || 'Athlète ' + (k0 + 1)) : (ev.relay ? T.code + ' ' + (j + 1) : 'Couloir ' + lane);
        var lvl = mine ? 1 : rnd(0.97, 1.02), vmax = (fem ? 8.6 : 9.7) * lvl * rnd(0.98, 1.03);
        var P = mkP(T, j, { name: nm, lane: lane, leg: j, vmax: vmax, tau: rnd(1.25, 1.45), s: 0, dist: 0, v: 0, react: 0, started: false, done: false, pace: 12, acc: 12, style: null, gender: fem ? 'f' : 'h', h: fem ? rnd(1.62, 1.76) : rnd(1.74, 1.9), gear: ev.relay ? 'baton' : null, st2: { top: 0, t50: 0 } });
        if (!mine && fem) P.pony = true;
        T.runners.push(P); E.all.push(P); if (mine) k0++;
      }
      E.teams.push(T); E.lanes.push(T);
    }
    E.teams.sort(function (a, b) { return a.lane - b.lane; });
    function legStart(P) { return ev.relay ? P.leg * 100 : 0; }
    function place(P) { var s0 = legStart(P), p = posOf(P.lane, s0 + P.dist); P.x = p.x; P.z = p.z; P.tx = P.x; P.tz = P.z; P.yaw = p.yaw; }
    E.all.forEach(function (P) { place(P); if (ev.relay && P.leg > 0) { P.dist = 0; } });
    E.starter = mkP(null, 0, { ref: true, name: 'Starter' }); var sp0 = posOf(1, -3); E.starter.x = sp0.x; E.starter.z = sp0.z + 4; E.starter.yaw = 0;
    E.ref = E.starter;
    E.clock = function () { var t = E.state === 'run' || E.state === 'finish' ? E.t - E.goT : 0; return t.toFixed(2).replace('.', ','); };
    E.clockLong = function () { return ev.label; };
    E.scoreTxt = function () { return ev.label; };
    E.score = [0, 0];
    function active(T) { return T.runners.filter(function (P) { return !P.done; })[0]; }
    E.active = active;
    function reactT(T) { return T.cons.dep === 'explosif' ? rnd(0.12, 0.16) : rnd(0.16, 0.2); }
    function speedAt(P, T, t, dist, legD) { // vitesse cible selon la gestion de course
      var al = T.cons.allure, tau = P.tau * (al === 'fond' ? 0.88 : al === 'finir' ? 1.12 : 1), vm = P.vmax * (al === 'finir' ? 0.985 : 1);
      var v = vm * (1 - Math.exp(-Math.max(0, t) / tau));
      var keep = ev.d === 400 && !ev.relay ? 0.58 : ev.d === 200 ? 0.72 : 0.84, start = ev.d === 400 && !ev.relay ? 180 : ev.d === 200 ? 110 : 60, total = ev.relay ? 100 : ev.d;
      var fat = al === 'fond' ? 1.25 : al === 'finir' ? 0.72 : 1;
      if (dist > start) v *= 1 - (1 - keep) * fat * Math.pow((dist - start) / Math.max(1, total - start), 1.25) * (ev.d === 400 && !ev.relay ? 1 : 0.55);
      if (ev.d === 400 && !ev.relay) v *= 0.84; else if (ev.d === 200) v *= 0.96;
      if (ev.d === 200 || ev.d === 400) { var s = posOf(P.lane, dist); }
      return v;
    }
    E.step = function (dt) {
      if (E.hold || E.state === 'end') return;
      E.t += dt;
      if (E.state === 'marks') { if (E.t - E.stT > 1.6) { E.state = 'set'; E.stT = E.t; emit('set'); } return; }
      if (E.state === 'set') { if (E.t - E.stT > 1.4) {
          // faux départ ?
          var fs = E.lanes.filter(function (T) { return T.cons.dep === 'explosif' && !E.fs && Math.random() < 0.035; })[0];
          if (fs) { E.fs = true; E.state = 'falsestart'; E.stT = E.t; fs.dq = true; emit('falsestart', { lane: fs.lane, mine: fs.mine, name: fs.name }); return; }
          E.state = 'run'; E.goT = E.t; emit('go'); E.lanes.forEach(function (T) { var P = T.runners[0]; P.react = reactT(T); P.started = true; P.t0 = E.goT + P.react; });
        } return; }
      if (E.state === 'falsestart') { if (E.t - E.stT > 2.2) { E.state = 'set'; E.stT = E.t; emit('set', { again: true }); } return; }
      if (E.state === 'run' || E.state === 'finish') {
        E.lanes.forEach(function (T) {
          if (T.dq && !T.dqRun) { T.dqRun = true; T.runners.forEach(function (P) { P.done = true; }); }
          T.runners.forEach(function (P) {
            var legD = ev.relay ? 100 : ev.d;
            if (P.started && !P.done) {
              var t = E.t - P.t0, v = t > 0 ? speedAt(P, T, t + (P.flying || 0), P.dist, legD) : 0;
              if (P.waitFor) { var inc = P.waitFor; var gap = (inc.dist + 100 * inc.leg) - (P.dist + 100 * P.leg); if (gap < -1.2) v = Math.min(v, inc.v * 0.92); }
              P.v = P.v + clamp(v - P.v, -6 * dt, 14 * dt); P.dist += P.v * dt; P.st2.top = Math.max(P.st2.top, P.v); if (!P.st2.t50 && P.dist >= 50 && !ev.relay) P.st2.t50 = E.t - E.goT;
              var p = posOf(P.lane, legStart(P) + P.dist); P.x = p.x; P.z = p.z; P.yaw = p.yaw; P.spd = P.v; P.phase = (P.phase + dt * (0.9 + P.v * 0.125) * Math.PI * 2) % (Math.PI * 2);
              // relais : élan du receveur et passage du témoin
              if (ev.relay && P.leg < 3) {
                var nx = T.runners[P.leg + 1], mark = T.cons.relais === 'tot' ? 9.5 : T.cons.relais === 'tard' ? 6 : 7.8, zoneStart = 100 - 20; // zone de 30 m : 10 m d'élan + 20 m de transmission
                if (!nx.started && P.dist >= 100 - 10 - mark) { nx.started = true; nx.t0 = E.t; nx.dist = -10; nx.flying = 0; nx.waitFor = P; emit('elan', { lane: T.lane, mine: T.mine, leg: P.leg + 1 }); }
                if (nx.started && !nx.done) { var g2 = (P.dist) - (100 + nx.dist); if (g2 > -1.1 || P.dist > 110) {
                    var at = 100 + nx.dist; if (at < zoneStart - 0.01 || at > 100 + 10) { T.dq = true; emit('dq', { lane: T.lane, mine: T.mine, why: at > 110 ? 'hors zone (trop tard)' : 'hors zone (trop tôt)' }); }
                    P.done = true; P.passAt = at; nx.waitFor = null; T.st = T.st || []; T.st.push({ leg: P.leg, at: Math.round((at - 80) * 10) / 10, t: E.t - E.goT, gap: g2 });
                    emit('pass', { lane: T.lane, mine: T.mine, leg: P.leg + 1, from: P, to: nx, at: at });
                  } }
                if (P.done) return;
              }
              if (P.dist >= legD && (!ev.relay || P.leg === 3)) { P.done = true; P.fin = E.t - E.goT; T.time = P.fin + ((P.dist - legD) / Math.max(P.v, 1)) * 0 ; T.time = P.fin - (P.dist - legD) / Math.max(P.v, 1); E.results.push(T); emit('finish', { lane: T.lane, mine: T.mine, name: T.name, time: T.time, rank: E.results.length }); if (E.state === 'run') { E.state = 'finish'; } }
            } else if (P.done && P.fin != null) { // après l'arrivée : on ralentit
              P.v = Math.max(0, P.v - 4 * dt); P.dist += P.v * dt; var p2 = posOf(P.lane, legStart(P) + P.dist); P.x = p2.x; P.z = p2.z; P.spd = P.v; P.phase = (P.phase + dt * (P.v > 0.3 ? 0.9 + P.v * 0.125 : 0.25) * Math.PI * 2) % (Math.PI * 2);
            } else if (P.done && P.passAt != null) { P.v = Math.max(0, P.v - 5 * dt); P.dist += P.v * dt; var p3 = posOf(P.lane, legStart(P) + P.dist); P.x = p3.x; P.z = p3.z; P.spd = P.v; P.phase = (P.phase + dt * (P.v > 0.3 ? 0.9 + P.v * 0.125 : 0.25) * Math.PI * 2) % (Math.PI * 2); }
            else { P.spd = 0; P.act = null; }
          });
        });
        var running = E.lanes.filter(function (T) { return !T.dq && T.time == null; }).length;
        if (!running && E.state !== 'end') { E.state = 'endwait'; E.stT = E.t; }
        return;
      }
      if (E.state === 'endwait' && E.t - E.stT > 2.4) { E.state = 'end'; emit('end'); }
    };
    E.setCons = function (c) { E.lanes.forEach(function (T) { if (T.mine) Object.assign(T.cons, c); }); emit('cons'); };
    return E;
  }

  /* =====================================================================
     L'AFFICHAGE (réutilise le style et les joueurs de « Le match BE+ »)
     ===================================================================== */
  var cur = null;
  var SPEEDS = [0.5, 1, 1.5, 2];
  function spTxt(v) { return '×' + String(v).replace('.', ','); }
  function fsEl() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
  function fsHost() { var f = fsEl(); return f && !/^(VIDEO|CANVAS|IMG|IFRAME)$/.test(f.tagName) ? f : document.body; }
  function exitFs() { try { var ex = document.exitFullscreen || document.webkitExitFullscreen; if (ex) { var r = ex.call(document); if (r && r.catch) r.catch(function () {}); } } catch (e) {} }
  function isFull(S) { return !!fsEl() || !!S.pseudo; }
  function setFullUi(S) { if (!fsEl()) S.ownFs = false; var on = isFull(S); S.root.classList.toggle('m-full', on); if (S.fsBtn) { S.fsBtn.textContent = on ? '✕ Plein écran' : '⛶ Plein écran'; S.fsBtn.setAttribute('aria-pressed', String(on)); } if (S.onResize) { S.onResize(); setTimeout(function () { if (cur === S && S.onResize) S.onResize(); }, 300); } }
  function toggleFull(S) {
    if (isFull(S)) { S.pseudo = false; if (fsEl()) exitFs(); setFullUi(S); return; }
    var rq = S.root.requestFullscreen || S.root.webkitRequestFullscreen, done = false;
    function fallback() { if (done) return; done = true; S.pseudo = true; setFullUi(S); }
    if (rq) { try { var r = rq.call(S.root); S.ownFs = true; if (r && r.then) r.then(function () { done = true; }, function () { S.ownFs = false; fallback(); }); else done = true; } catch (e) { fallback(); } } else fallback();
  }
  function topBar(title, sub, onX) { var t = el('div', { class: 'm-top' }); t.appendChild(el('h2', null, esc(title) + (sub ? '<small>' + esc(sub) + '</small>' : ''))); t.appendChild(el('button', { type: 'button', class: 'm-x', 'aria-label': 'Fermer', onclick: onX || close }, '✕')); return t; }
  function optGroup(title, list, val, onPick) {
    var q = el('div', { class: 'm-q' }); q.appendChild(el('h4', null, esc(title))); var g = el('div', { class: 'm-opts', role: 'group', 'aria-label': title });
    list.forEach(function (op) { var b = el('button', { type: 'button', class: 'm-opt', 'aria-pressed': String(String(op[0]) === String(val)) }, '<b>' + esc(op[1]) + '</b>' + (op[2] ? '<span>' + esc(op[2]) + '</span>' : '')); b.onclick = function () { [].forEach.call(g.children, function (c) { c.setAttribute('aria-pressed', 'false'); }); b.setAttribute('aria-pressed', 'true'); onPick(op[0]); }; g.appendChild(b); });
    q.appendChild(g); return q;
  }
  function consGroups(id, cons, box, onCh) { (CONS[id] || []).forEach(function (c) { if (id === 'athle' && c[0] === 'relais' && cur && cur.event !== '4x100') return; box.appendChild(optGroup(c[1], c[2], cons[c[0]], function (v) { cons[c[0]] = v; if (onCh) onCh(); })); }); }
  function saveSettings() { var S = cur; var all = LS.get('cb-match-sports', {}); all[S.id] = { cons: S.cons, profile: S.profile, dur: S.dur, voice: S.voice, replays: S.replays, speed: S.speed, format: S.format, event: S.event }; LS.set('cb-match-sports', all); }

  function open(o) {
    if (cur) close();
    if (!window.THREE || !window.CasaMatch || !window.CasaMatch.Visuals || !window.CasaAR || !window.CasaAR.venue) { alert('La 3D n’est pas disponible sur cet appareil.'); return; }
    o = o || {}; var id = DEF[o.sport] ? o.sport : 'hand';
    if (window.CasaMatch.css) window.CasaMatch.css();
    var saved = (LS.get('cb-match-sports', {}))[id] || {};
    var S = cur = { o: o, id: id, D: DEF[id], root: el('div', { id: 'cbm', class: 'cbm-' + id, role: 'dialog', 'aria-label': 'Le match BE+ · ' + DEF[id].label }),
      cons: Object.assign(consDefault(id), saved.cons || {}), profile: saved.profile != null ? saved.profile : 0, dur: [60, 120, 180].indexOf(saved.dur) >= 0 ? saved.dur : 180,
      voice: saved.voice || 'sub', replays: saved.replays !== false, speed: SPEEDS.indexOf(saved.speed) >= 0 ? saved.speed : 1,
      format: saved.format || (id === 'tennis' ? 'tb' : id === 'volley' ? 'tb' : null), event: EVENTS[saved.event] ? saved.event : (o.form === 'Relais 4×100' ? '4x100' : '100') };
    fsHost().appendChild(S.root);
    S.onFs = function () { if (cur) setFullUi(cur); }; document.addEventListener('fullscreenchange', S.onFs); document.addEventListener('webkitfullscreenchange', S.onFs);
    S.prevOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden';
    showSetup();
  }
  function close() {
    var S = cur; if (!S) return; cur = null;
    if (S.raf) cancelAnimationFrame(S.raf);
    try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
    disposeScene(S);
    window.removeEventListener('resize', S.onResize);
    document.removeEventListener('fullscreenchange', S.onFs); document.removeEventListener('webkitfullscreenchange', S.onFs);
    if (S.ownFs && fsEl() === S.root) exitFs();
    S.root.remove(); document.body.style.overflow = S.prevOverflow || '';
    if (S.o.onClose) try { S.o.onClose(); } catch (e) {}
  }
  function disposeScene(S) { if (S.renderer) { try { S.renderer.dispose(); S.renderer.forceContextLoss && S.renderer.forceContextLoss(); } catch (e) {} S.renderer = null; } if (S.venue && window.CasaAR.dispose) try { window.CasaAR.dispose(S.venue.group); } catch (e) {} S.E = null; }

  var INTRO = {
    hand: '60 minutes de handball condensées : vos consignes de défense, de rythme et de tir, appliquées par vos sept joueurs. Jets de 7 m, parades, contre-attaques, tout est joué.',
    basket: 'Quatre quart-temps condensés : défense individuelle, zone ou press, pick and roll, jeu intérieur ou tirs à 3 points. Horloge des 24 secondes, rebonds et lancers francs compris.',
    waterpolo: 'Quatre périodes condensées dans le bassin : vos joueurs nagent, se replacent en défense et cherchent la pointe ou le tir extérieur selon vos consignes.',
    roller: 'Deux mi-temps condensées sur la piste : patinage, passes à la crosse, tirs et arrêts du gardien. Pressing haut ou repli, jeu derrière la cage, à vous de choisir.',
    rugby: '80 minutes condensées : rucks, plaquages, passes vers l’arrière, jeu au pied, essais, transformations et pénalités, selon votre animation et votre défense.',
    volley: 'Un set joué point par point : service, réception, passe, attaque et contre. Les rotations suivent le règlement à chaque changement de service.',
    tennis: 'Un jeu décisif ou un set court joué point par point : services, échanges du fond, montées au filet, comptage officiel du tennis.',
    athle: 'Une course réelle, chrono en main : départ, mise en action, vitesse maximale, fin de course et, au relais, les passages de témoin dans la zone des 30 m.'
  };
  /* ----- écran 1 : les consignes ----- */
  function showSetup() {
    var S = cur, o = S.o, id = S.id, D = S.D; S.root.innerHTML = '';
    var sub = D.label + (D.fam === 'inv' ? ' · match condensé en ' + (S.dur / 60) + ' min' : D.fam === 'net' ? ' · point par point' : ' · course chronométrée') + ', réalisation TV et analyse';
    S.root.appendChild(topBar('Le match BE+', sub));
    var sc = el('div', { class: 'm-scroll' }); S.root.appendChild(sc);
    sc.appendChild(el('p', { class: 'm-intro' }, esc(INTRO[id])));
    var kit = o.kit || ['Vert', '#1f5f3a', '#f6f0e1'], ok = o.oppKit || ['Bleu', '#1f4fa0', '#ffffff'], vs = el('div', { class: 'm-vs' });
    if (D.fam === 'race') vs.innerHTML = '<div><i>Vos athlètes</i><strong><span class="m-kit" style="background:' + esc(kit[1]) + '"></span>' + esc(o.team || 'Mon équipe') + '</strong><span>' + (S.event === '4x100' ? 'Couloir 4' : 'Couloirs 3 à 6') + '</span></div><b>VS</b><div><i>Adversaires</i><strong>Clubs normands</strong><span>Les autres couloirs</span></div>';
    else vs.innerHTML = '<div><i>Votre équipe</i><strong><span class="m-kit" style="background:' + esc(kit[1]) + '"></span>' + esc(o.team || 'Mon équipe') + '</strong><span>' + esc(o.form || '') + '</span></div><b>VS</b><div><i>Adversaire</i><strong><span class="m-kit" style="background:' + esc(ok[1]) + '"></span>' + esc(o.oppName || 'Adversaire') + '</strong><span>' + esc(D.label) + '</span></div>';
    sc.appendChild(vs);
    if (id === 'athle') sc.appendChild(optGroup('Épreuve', Object.keys(EVENTS).map(function (k) { return [k, EVENTS[k].label]; }), S.event, function (v) { S.event = v; showSetup(); }));
    sc.appendChild(el('div', { class: 'm-lbl' }, 'Vos consignes'));
    consGroups(id, S.cons, sc);
    sc.appendChild(el('div', { class: 'm-lbl' }, D.fam === 'race' ? 'La course' : 'L’adversaire et le match'));
    if (D.fam !== 'race') sc.appendChild(optGroup('Profil de l’adversaire', PROFILES[id].map(function (p, i) { return [i, p[0]]; }).concat([[-1, 'Surprise', 'Tiré au sort']]), S.profile, function (v) { S.profile = +v; }));
    if (D.fam === 'inv') sc.appendChild(optGroup('Durée réelle', [[60, '1 minute'], [120, '2 minutes'], [180, '3 minutes']], S.dur, function (v) { S.dur = +v; }));
    if (id === 'volley') sc.appendChild(optGroup('Format', [['tb', 'Set de 15 points', 'Environ 3 minutes'], ['set', 'Set de 25 points', 'Environ 5 minutes']], S.format, function (v) { S.format = v; }));
    if (id === 'tennis') sc.appendChild(optGroup('Format', [['tb', 'Jeu décisif en 7 points', 'Environ 2 minutes'], ['court', 'Set court en 4 jeux', 'Environ 8 minutes, vitesse ×2 conseillée']], S.format, function (v) { S.format = v; }));
    sc.appendChild(optGroup('Vitesse du jeu', [[0.5, '×0,5', 'Au ralenti, pour bien voir'], [1, '×1', 'Normale'], [1.5, '×1,5', 'Rapide'], [2, '×2', 'Très rapide']], S.speed, function (v) { S.speed = +v; }));
    sc.appendChild(optGroup('Commentaire', [['sub', 'Sous-titres'], ['voix', 'Voix + sous-titres', 'Voix du téléphone'], ['off', 'Sans']], S.voice, function (v) { S.voice = v; }));
    sc.appendChild(optGroup('Ralentis', [['1', 'Avec', D.fam === 'race' ? 'L’arrivée au ralenti' : 'Les plus belles actions'], ['0', 'Sans']], S.replays ? '1' : '0', function (v) { S.replays = v === '1'; }));
    var f = el('div', { class: 'm-foot m-stick' }), r = el('div', { class: 'm-row', style: 'margin:0' });
    r.appendChild(el('button', { type: 'button', class: 'm-btn m-go', onclick: function () { saveSettings(); startMatch(); } }, D.fam === 'race' ? '▶ À vos marques' : D.fam === 'net' ? '▶ Premier service' : '▶ Coup d’envoi'));
    r.appendChild(el('button', { type: 'button', class: 'm-btn', onclick: close }, 'Retour au Banc Tactique'));
    f.appendChild(r); sc.appendChild(f);
  }

  /* ----- écran 2 : le match ----- */
  var ANG = {
    inv: [['auto', 'Réal. auto'], ['tv', 'Caméra TV'], ['large', 'Plan large'], ['proche', 'Plan serré'], ['but', 'Derrière le but'], ['spider', 'Spidercam'], ['tactique', 'Vue tactique'], ['joueur', 'Caméra joueur']],
    net: [['auto', 'Réal. auto'], ['tv', 'Caméra TV'], ['large', 'Plan large'], ['proche', 'Plan serré'], ['but', 'Fond de court'], ['filet', 'Au filet'], ['tactique', 'Vue du dessus'], ['joueur', 'Caméra joueur']],
    race: [['auto', 'Réal. auto'], ['rail', 'Travelling'], ['face', 'Face aux coureurs'], ['arrivee', 'Ligne d’arrivée'], ['large', 'Plan large'], ['tactique', 'Vue du ciel']]
  };
  var CAM_NAME = { tv: 'CAM 1 · Caméra principale', large: 'CAM 2 · Plan large', proche: 'CAM 3 · Plan serré', but: 'CAM 4 · Derrière le but', spider: 'CAM 5 · Spidercam', tactique: 'CAM 6 · Vue tactique', joueur: 'CAM 7 · Caméra joueur', filet: 'CAM 5 · Au filet', rail: 'CAM 1 · Travelling', face: 'CAM 2 · Face aux coureurs', arrivee: 'CAM 3 · Ligne d’arrivée' };
  function kitFor(S, team, gk) { var k = team === 0 ? S.kit : S.okit; if (gk) return team === 0 ? { shirt: '#b5e61d', shorts: '#1a1a1a', socks: '#b5e61d', trim: '#1a1a1a' } : { shirt: '#7b2cbf', shorts: '#1a1a1a', socks: '#7b2cbf', trim: IVORY }; return k; }
  function shade(hex, k) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255; function f(c) { return clamp(Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k), 0, 255); } return '#' + ((1 << 24) + (f(r) << 16) + (f(g) << 8) + f(b)).toString(16).slice(1); }
  function startMatch() {
    var S = cur, o = S.o, id = S.id, D = S.D, THREE = window.THREE, CA = window.CasaAR;
    S.root.innerHTML = '';
    var prof = S.profile < 0 ? Math.floor(Math.random() * PROFILES[id].length) : Math.min(S.profile, PROFILES[id].length - 1); S.oppProfile = prof;
    var kit = o.kit || ['Vert', '#1f5f3a', '#f6f0e1'], ok = o.oppKit || ['Bleu', '#1f4fa0', '#ffffff'];
    if (ok[1] === kit[1]) ok = ['Rouge', '#b0202e', '#ffffff'];
    var homeName = o.team || 'Mon équipe', awayName = o.oppName || 'Adversaire', home = { name: homeName, code: codeOf(homeName), names: o.names, cap: o.cap, cons: S.cons, form: o.form }, away = { name: awayName, code: o.oppName ? codeOf(awayName) : 'ADV', cons: PROFILES[id][prof][1], form: o.oppForm || o.form };
    var E = S.E = D.fam === 'inv' ? Inv({ sport: id, dur: S.dur * GS, home: home, away: away }) : D.fam === 'net' ? Net({ sport: id, format: S.format, gender: o.gender, home: home, away: away }) : Race({ event: S.event, gender: o.gender, home: home });
    var swim = !!D.swim, skin0 = '#c98f68';
    S.kit = { shirt: kit[1], shorts: id === 'basket' ? kit[1] : shade(kit[1], -0.35), socks: id === 'athle' ? '#f3f3f3' : kit[1], trim: kit[2] || '#ffffff' };
    S.okit = { shirt: ok[1], shorts: id === 'basket' ? ok[1] : shade(ok[1], -0.35), socks: id === 'athle' ? '#f3f3f3' : ok[1], trim: ok[2] || '#ffffff' };
    if (swim) { S.kit = { shirt: '#c98f68', shorts: kit[1], socks: '#c98f68', trim: kit[2] || '#fff' }; S.okit = { shirt: '#c98f68', shorts: ok[1], socks: '#c98f68', trim: ok[2] || '#fff' }; }
    var title = D.fam === 'race' ? E.ev.label + ' · ' + homeName : homeName + ' – ' + awayName;
    S.root.appendChild(topBar('Le match BE+ · ' + D.label, title + ' · ' + consSummary(id, S.cons), function () { if (window.confirm(D.fam === 'race' ? 'Quitter la course ?' : 'Quitter le match ?')) close(); }));
    var stage = S.stage = el('div', { class: 'm-stage' }); S.root.appendChild(stage);
    var renderer = S.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    var mobile = /iPhone|iPad|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.6 : 2)); renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = !mobile; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.className = 'm-gl'; stage.appendChild(renderer.domElement);
    var scene = S.scene = new THREE.Scene(), V = S.V = window.CasaMatch.Visuals(THREE);
    // le terrain de Ma compo (même décor), tourné pour que la longueur soit sur x
    var ven = S.venue = CA.venue(THREE, id, { decor: o.decor, surface: o.surface, kit: kit, title: (homeName || 'CASA BESPORTS').toUpperCase() });
    ven.group.rotation.y = Math.PI / 2; scene.add(ven.group); S.y0 = ven.y0 || 0;
    // décor qui pourrait se placer devant la caméra (arbres, maisons, rochers…) : masqué quand il cache le jeu
    ven.group.updateMatrixWorld(true); S.occ = []; var dd0 = D.fam === "race" ? { HL: 60, HW: 40 } : { HL: D.HL || 20, HW: D.HW || 10 };
    ven.group.traverse(function (m) { if (!m.isMesh || !m.geometry) return; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); var bs = m.geometry.boundingSphere; if (!bs) return;
      var c = bs.center.clone().applyMatrix4(m.matrixWorld), sc = new THREE.Vector3().setFromMatrixScale(m.matrixWorld), r = bs.radius * Math.max(sc.x, sc.y, sc.z);
      if (r > 30 || r < 0.3) return; if (Math.abs(c.x) < dd0.HL + 1.5 && Math.abs(c.z) < dd0.HW + 0.8 && c.y < (S.y0 || 0) + 4) return; S.occ.push({ m: m, c: c, r: r }); });
    var indoor = !!ven.indoor, sky = document.createElement('canvas'); sky.width = 4; sky.height = 256; var sg = sky.getContext('2d'), grd = sg.createLinearGradient(0, 0, 0, 256);
    if (indoor) { grd.addColorStop(0, '#0b1824'); grd.addColorStop(1, '#1d3346'); } else { grd.addColorStop(0, '#1b4468'); grd.addColorStop(0.5, '#4f86ab'); grd.addColorStop(0.85, '#a9c9d8'); grd.addColorStop(1, '#d6e4e6'); }
    sg.fillStyle = grd; sg.fillRect(0, 0, 4, 256); scene.background = V.tex(sky); scene.fog = new THREE.Fog(V.col(indoor ? '#1d3346' : '#b4cdd8'), 160, 900);
    if (ven.backdrop) { scene.background = new THREE.Color(ven.backdrop); }
    scene.add(new THREE.HemisphereLight(V.col('#dfe9ff'), V.col('#3a3a30'), indoor ? 0.85 : 0.75));
    var sun = new THREE.DirectionalLight(V.col('#fff4e0'), indoor ? 0.6 : 1.0); var ext = Math.max(40, (ven.extent || 60)); sun.position.set(-ext * 0.5, ext * 1.2, ext * 0.7); sun.castShadow = !mobile;
    if (sun.castShadow) { sun.shadow.mapSize.set(2048, 2048); var sc2 = sun.shadow.camera, half = D.fam === 'race' ? 100 : Math.max(D.HL || 20, 20) + 6; sc2.left = -half; sc2.right = half; sc2.top = half; sc2.bottom = -half; sc2.near = 1; sc2.far = ext * 4; sun.shadow.bias = -0.0005; }
    scene.add(sun); scene.add(sun.target);
    var fill = new THREE.DirectionalLight(V.col('#bcd6ff'), 0.35); fill.position.set(40, 50, -50); scene.add(fill);
    if (indoor) { var top = new THREE.DirectionalLight(V.col('#ffffff'), 0.55); top.position.set(0, 30, 0.1); scene.add(top); }
    var cam = S.cam = new THREE.PerspectiveCamera(32, 1, 0.2, 1600);
    // les joueurs
    S.rigs = [];
    var fem = o.gender === 'f', mixte = o.gender === 'mixte';
    E.all.forEach(function (p, k) {
      var team = p.T ? (D.fam === 'race' ? (p.T.mine ? 0 : 1) : p.T.id) : 0, kt = kitFor(S, team, p.gk);
      if (D.fam === 'race' && !p.T.mine) { var cols = ['#b0202e', '#1f4fa0', '#e8c22a', '#6b2c91', '#d26a1e', '#2e8b57', '#444b55', '#c2185b']; var c0 = cols[(p.T.lane - 1) % cols.length]; kt = p.T.kit || (p.T.kit = { shirt: c0, shorts: '#1a1a1a', socks: '#f3f3f3', trim: '#ffffff' }); }
      if (swim && p.gk) kt = { shirt: '#c98f68', shorts: '#c0281e', socks: '#c98f68', trim: '#fff' };
      var pf = p.gender ? p.gender === 'f' : (mixte ? (p.i % 2 === 1) : fem);
      var R = V.player(kt, { num: D.fam === 'race' ? null : p.num, name: D.fam === 'race' ? '' : p.name, skin: p.skin, hair: p.hair, hcol: p.hcol, h: pf ? Math.min(p.h, 1.8) - 0.06 : p.h, keeper: !!p.gk && !swim, cap: p.cap, boot: k % 3, pony: pf || p.pony,
        gear: D.skate ? 'skates' : p.gear || null, swimCap: swim ? (p.gk ? '#c0281e' : team === 0 ? kit[1] : ok[1]) : null });
      if (D.skate) { // crosse en plus des patins
        var st = new THREE.Group(); R.arms[1].wr.add(st); st.position.y = -0.06; st.rotation.x = 0.5; var mt = new THREE.MeshStandardMaterial({ color: V.col('#1c1c1c'), roughness: 0.4 });
        var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 1.3, 6), mt); shaft.position.y = -0.55; st.add(shaft); var bl = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.07, 0.3), V.M(p.gk ? '#f3f3f3' : GOLD, 0.5)); bl.position.set(0, -1.2, 0.12); st.add(bl);
        if (p.gk) { st.scale.set(1, 0.75, 1); }
      }
      R.root.traverse(function (m) { if (m.isMesh) { m.castShadow = true; } });
      scene.add(R.root); scene.add(R.shadow); R.p = p; p.seed = k * 1.7; S.rigs.push(R);
    });
    var refs = [E.ref].filter(Boolean);
    refs.forEach(function (rf) { var RR = V.player({ shirt: '#161616', shorts: '#161616', socks: '#161616', trim: GOLD }, { skin: 1, hair: 3, hcol: 0, h: 1.8, boot: 0 }); scene.add(RR.root); scene.add(RR.shadow); RR.p = rf; rf.seed = 3; S.rigs.push(RR); });
    // le ballon
    if (D.ball) { S.ballV = CA.ball(THREE, D.ball); S.ballR = S.ballV.userData.r || 0.1; scene.add(S.ballV); var bsh = new THREE.Mesh(V.GEO.shadow, new THREE.MeshBasicMaterial({ map: (function () { var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return V.tex(c); })(), transparent: true, depthWrite: false })); bsh.scale.setScalar(0.3); scene.add(bsh); S.ballSh = bsh; }
    // ligne d'arrivée et chronos (athlétisme)
    // habillage TV
    var hk = S.kit.shirt === '#c98f68' ? kit[1] : S.kit.shirt, ak = S.okit.shirt === '#c98f68' ? ok[1] : S.okit.shirt;
    S.hud = { score: el('div', { class: 'm-score' }), cam: el('div', { class: 'm-cam' }), replay: el('div', { class: 'm-replay' }, 'RALENTI'), sub: el('div', { class: 'm-sub', 'aria-live': 'polite' }), third: el('div', { class: 'm-third' }), radar: el('canvas', { class: 'm-radar', width: 312, height: 202 }), rot: el('div', { class: 'm-rot' }, '↻ Tournez le téléphone pour le grand écran') };
    if (D.fam === 'race') S.hud.score.innerHTML = '<span class="m-be">BE+</span><span class="m-tm">' + esc(E.ev.label.toUpperCase()) + '</span><span class="m-sc m-chrono">0,00</span>';
    else S.hud.score.innerHTML = '<span class="m-be">BE+</span><span class="m-k" style="background:' + hk + '"></span><span class="m-tm">' + esc(E.teams[0].code) + '</span><span class="m-sc">' + E.scoreTxt() + '</span><span class="m-tm">' + esc(E.teams[1].code) + '</span><span class="m-k" style="background:' + ak + '"></span><span class="m-clk"></span>';
    if (D.fam === 'race') { S.hud.board = el('div', { class: 'm-board' }); stage.appendChild(S.hud.board); }
    Object.keys(S.hud).forEach(function (k) { if (k !== 'board') stage.appendChild(S.hud[k]); });
    S.hud.sub.style.opacity = 0; setTimeout(function () { if (S.hud) S.hud.rot.style.display = 'none'; }, 7000);
    // la barre de réalisation : tout est visible, sans défilement (grille sur téléphone)
    var bar = el('div', { class: 'm-bar m-grid', role: 'toolbar', 'aria-label': 'Réalisation' }); S.root.appendChild(bar);
    var ctl = el('div', { class: 'm-grp m-ctl' }), cams = el('div', { class: 'm-grp m-cams', role: 'group', 'aria-label': 'Caméras' }); bar.appendChild(ctl); bar.appendChild(cams);
    var pz = el('button', { type: 'button', class: 'm-chip', onclick: function () { S.paused = !S.paused; pz.textContent = S.paused ? '▶ Reprendre' : '⏸ Pause'; if (!S.paused) S.last = performance.now(); } }, '⏸ Pause'); ctl.appendChild(pz);
    var sb = S.spdBtn = el('button', { type: 'button', class: 'm-chip', title: 'Vitesse du jeu', onclick: function () { S.speed = SPEEDS[(SPEEDS.indexOf(S.speed) + 1) % SPEEDS.length]; saveSettings(); sb.textContent = '⏩ ' + spTxt(S.speed); } }, '⏩ ' + spTxt(S.speed)); ctl.appendChild(sb);
    S.fsBtn = el('button', { type: 'button', class: 'm-chip m-fs', onclick: function () { toggleFull(S); } }, '⛶ Plein écran'); ctl.appendChild(S.fsBtn);
    ctl.appendChild(el('button', { type: 'button', class: 'm-chip m-cons', onclick: function () { showConsignes(); } }, '⚙ Consignes'));
    var rd = el('button', { type: 'button', class: 'm-chip', 'aria-pressed': 'true', onclick: function () { var on = S.hud.radar.style.display === 'none'; S.hud.radar.style.display = on ? '' : 'none'; rd.setAttribute('aria-pressed', String(on)); } }, 'Radar'); ctl.appendChild(rd);
    S.angle = 'auto'; S.angBtns = {};
    ANG[D.fam].forEach(function (a) { var b = el('button', { type: 'button', class: 'm-chip', 'aria-pressed': String(a[0] === 'auto') }, a[1]); b.onclick = function () { S.angle = a[0]; Object.keys(S.angBtns).forEach(function (k) { S.angBtns[k].setAttribute('aria-pressed', String(k === a[0])); }); S.cut = true; }; S.angBtns[a[0]] = b; cams.appendChild(b); });
    setFullUi(S);
    S.onResize = function () { var w = stage.clientWidth || 1, h = stage.clientHeight || 1; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
    window.addEventListener('resize', S.onResize); S.onResize(); setTimeout(S.onResize, 250);
    S.buf = []; S.bufN = 240; S.replay = null; S.focus = new THREE.Vector3(); S.camPos = new THREE.Vector3(0, 30, 60); S.camLook = new THREE.Vector3(); S.shot = 'large'; S.shotT = 0; S.recAcc = 0; S.lastSay = -9; S.replaysDone = 0;
    S.paused = false; S.last = performance.now(); S.acc = 0; S.highlights = [];
    var intro = D.fam === 'race' ? E.ev.label + ' : les athlètes se présentent. Consignes : ' + consSummary('athle', S.cons) + '.' : (D.fam === 'net' ? 'Bienvenue pour ce match de ' + D.label.toLowerCase() + ' ! ' : 'Coup d’envoi ! ') + E.teams[0].name + ' face à ' + E.teams[1].name + '. Consignes du coach : ' + consSummary(id, S.cons) + '.';
    say(intro, true);
    loop();
  }

  /* ----- commentaire ----- */
  function say(txt, force) {
    var S = cur; if (!S || S.voice === 'off') return; var now = performance.now();
    if (!force && now - S.lastSay < 2000) return; S.lastSay = now;
    S.hud.sub.textContent = txt; S.hud.sub.style.opacity = 1; clearTimeout(S.subT); S.subT = setTimeout(function () { if (cur === S) S.hud.sub.style.opacity = 0; }, 3600);
    if (S.voice === 'voix' && window.speechSynthesis && window.SpeechSynthesisUtterance) { try { var u = new SpeechSynthesisUtterance(txt); u.lang = 'fr-FR'; u.rate = 1.08; var vs = speechSynthesis.getVoices().filter(function (v) { return /^fr/i.test(v.lang); }); if (vs[0]) u.voice = vs[0]; if (force) speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {} }
  }
  function nm(p) { return p && p.name ? p.name : ''; }
  function lowerThird(a, b) { var S = cur, t = S.hud.third; t.innerHTML = '<b>' + esc(a) + '</b><span>' + esc(b) + '</span>'; t.style.display = 'flex'; clearTimeout(S.ltT); S.ltT = setTimeout(function () { if (cur === S) t.style.display = 'none'; }, 5200); }
  function highlight(title, big, cam) { var S = cur; if (!S.replays || S.replaysDone > 6) return; S.pendingReplay = { t: S.E.t, title: title, big: big, cam: cam, at: performance.now() + (big ? 2600 : 1500) }; if (big) S.E.hold = false; }
  function onEvent(ev) {
    var S = cur, E = S.E, id = S.id, T = ev.team != null && E.teams ? E.teams[ev.team] : null, sc = E.scoreTxt ? E.scoreTxt() : '';
    if (S.D.fam === 'race') return onRace(ev);
    switch (ev.type) {
      case 'goal':
        var lab = ev.label || ({ basket: ev.pts === 3 ? 'PANIER À 3 POINTS' : 'PANIER', hand: 'BUT', waterpolo: 'BUT', roller: 'BUT' }[id] || 'BUT');
        lowerThird(lab + ' !', nm(ev.by) + ' · ' + T.code + ' ' + E.score[0] + ' – ' + E.score[1] + ' ' + E.teams[1].code);
        if (id === 'basket') say((ev.pts === 3 ? pick(['Primé ! ', 'À trois points… dedans ! ']) : pick(['Panier ! ', 'Dedans ! '])) + nm(ev.by) + (ev.assist ? ', sur une passe de ' + nm(ev.assist) : '') + '. ' + E.score[0] + ' à ' + E.score[1] + '.', true);
        else if (id === 'rugby') say('ESSAI ! ' + nm(ev.by) + ' aplatit pour ' + T.name + ' ! ' + E.score[0] + ' à ' + E.score[1] + '. Place à la transformation.', true);
        else say(pick(['BUT ! ', 'Et c’est au fond ! ']) + nm(ev.by) + (ev.assist ? ' sur un service de ' + nm(ev.assist) : '') + ' pour ' + T.name + ' ! ' + E.score[0] + ' à ' + E.score[1] + '.', true);
        S.director = { mode: 'celeb', t0: performance.now(), who: ev.by };
        highlight((id === 'rugby' ? 'Essai de ' : id === 'basket' ? 'Panier de ' : 'But de ') + nm(ev.by), id !== 'basket' || ev.pts === 3);
        break;
      case 'shot': S.shotCam = performance.now(); if (id === 'basket') { if (ev.pts === 3 && Math.random() < 0.6) say('Tentative à trois points de ' + nm(ev.by) + '…'); } else if (ev.d > 9 && Math.random() < 0.5) say('Tir de loin de ' + nm(ev.by) + '…'); break;
      case 'save': say(pick(['Parade du gardien ! ', 'Quel arrêt ! ', 'Le gardien s’interpose. ']) + nm(ev.by) + (ev.catch ? ' capte le ballon.' : ' repousse.'), true); if (Math.random() < 0.5) highlight('Arrêt de ' + nm(ev.by), false); break;
      case 'wide': if (Math.random() < 0.5) say(pick(['À côté.', 'Le tir n’est pas cadré.', 'Hors cadre.'])); break;
      case 'miss': if (Math.random() < 0.35) say('Ça ne rentre pas, rebond !'); break;
      case 'reb': if (ev.off && Math.random() < 0.6) say('Rebond offensif de ' + nm(ev.by) + ' !'); break;
      case 'steal': case 'icpt': if (Math.random() < 0.55) say((ev.type === 'icpt' ? 'Interception de ' : 'Ballon volé par ') + nm(ev.by) + (T && T.trans ? ', contre-attaque !' : '.')); break;
      case 'foulx': say(pick(['Coup de sifflet. ', 'L’arbitre siffle. ', 'Faute ! ']) + (ev.on ? nm(ev.on) + ' accroche ' + nm(ev.by) : 'Faute sur ' + nm(ev.by)) + (id === 'hand' ? ' : jet franc pour ' : id === 'basket' ? ' : remise en jeu pour ' : ' : coup franc pour ') + T.name + (id === 'basket' && ev.tf ? ' (' + ev.tf + 'e faute d’équipe).' : '.'), true); break;
      case 'foul': say(ev.bonus ? 'Cinquième faute d’équipe du quart-temps : deux lancers francs pour ' + nm(ev.by) + '.' : ev.kind === 'lf' ? 'Faute sur ' + nm(ev.by) + ' : deux lancers francs.' : ev.kind === '7m' ? 'Faute ! Jet de 7 mètres pour ' + T.name + '.' : 'Penalty à 5 mètres pour ' + T.name + ' !', true); break;
      case 'ftres': if (ev.kind === 'lf') say(ev.ok ? 'Lancer réussi.' : 'Lancer manqué.', true); else { say(ev.ok ? 'Transformé ! ' + nm(ev.by) + ' ne tremble pas. ' + sc + '.' : 'Arrêté par le gardien !', true); if (ev.ok) lowerThird('BUT !', nm(ev.by) + ' · ' + sc); } break;
      case 'clock24': say('Violation des 24 secondes : ballon perdu.', true); break;
      case 'tackle': if (Math.random() < 0.3) say(pick(['Plaquage de ', 'Bien stoppé par ', 'Gros impact de ']) + nm(ev.by) + '.'); break;
      case 'broken': say(nm(ev.by) + ' casse le plaquage !'); break;
      case 'jackal': say('Ballon gratté par ' + nm(ev.by) + ' au sol ! Turnover.', true); break;
      case 'knock': say('En-avant ! Le ballon tombe.'); break;
      case 'kick': say('Jeu au pied de ' + nm(ev.by) + '.'); break;
      case 'penalty': say('Pénalité pour ' + T.name + (ev.kick ? ' : on tente les poteaux.' : ', jouée rapidement à la main.'), true); break;
      case 'goalkickres': say(ev.kind === 'conv' ? (ev.ok ? 'Transformation réussie ! ' : 'Transformation manquée. ') + sc + '.' : (ev.ok ? 'Pénalité réussie, 3 points ! ' : 'La pénalité passe à côté. ') + sc + '.', true); if (ev.ok) lowerThird(ev.kind === 'conv' ? 'TRANSFORMATION' : 'PÉNALITÉ', nm(ev.by) + ' · ' + sc); break;
      case 'kickoff': if (id === 'rugby' && E.t > 1) say('Coup de renvoi.'); break;
      case 'period': periodBreak(); break;
      case 'end': fullTime(); break;
      case 'cons': say('Le coach a changé ses consignes : ' + consSummary(id, E.teams[0].cons) + '.', true); break;
      // filet
      case 'serve': if (ev.second) say('Seconde balle.'); else if (Math.random() < 0.25) say('Service de ' + nm(ev.by) + '.'); break;
      case 'fault': say('Faute au service.', true); break;
      case 'dig': if (ev.q > 0.85 && Math.random() < 0.3) say('Réception parfaite de ' + nm(ev.by) + '.'); break;
      case 'set': if (ev.quick && Math.random() < 0.5) say('Balle courte pour ' + nm(ev.to) + '…'); break;
      case 'attack': if (ev.res === 'kill') say(pick(['Smash de ', 'Attaque gagnante de ', 'Frappe de ']) + nm(ev.by) + ' !'); else if (ev.res === 'blocked') say('Contré ! Le mur ne laisse rien passer.', true); break;
      case 'hit': if (ev.res === 'winner') say(pick(['Coup gagnant de ', 'Imparable, ', 'Superbe frappe de ']) + nm(ev.by) + (ev.net ? ' à la volée' : '') + ' !'); break;
      case 'point':
        var how = { ace: 'Ace de ' + nm(ev.by) + ' !', kill: 'Point gagné en attaque.', block: 'Point au contre !', servout: 'Service dehors.', servnet: 'Service dans le filet.', net: 'Dans le filet.', out: 'Dehors !', winner: 'Coup gagnant !', passing: 'L’échange est perdu.' }[ev.how] || 'Point.';
        say(how + ' ' + (id === 'tennis' ? sc.replace(' – ', ' – ') : sc) + '.', true);
        if (ev.how === 'ace' || ev.how === 'kill' || ev.how === 'block' || ev.how === 'winner') { if (Math.random() < (id === 'tennis' ? 0.5 : 0.35)) highlight({ ace: 'Ace de ', kill: 'Attaque de ', block: 'Contre de ', winner: 'Coup gagnant de ' }[ev.how] + (nm(ev.by) || E.teams[ev.team].name), false); }
        break;
      case 'game': say(ev.tb ? 'Jeu décisif remporté par ' + E.teams[ev.team].name + ' !' : 'Jeu ' + E.teams[ev.team].name + '. ' + E.clock() + '.', true); lowerThird(ev.tb ? 'JEU DÉCISIF' : 'JEU', E.teams[ev.team].name + ' · ' + E.clock()); break;
      case 'tb': say('Six jeux partout : jeu décisif !', true); break;
      case 'set': break;
    }
    if (ev.type === 'set' && ev.team != null && id === 'volley' && ev.to == null) { lowerThird('SET', E.teams[ev.team].name + ' · ' + E.sc.setsDone.map(function (s) { return s[0] + '-' + s[1]; }).join(' ')); say('Set pour ' + E.teams[ev.team].name + ' !', true); }
  }
  function onRace(ev) {
    var S = cur, E = S.E;
    switch (ev.type) {
      case 'set': say(ev.again ? 'Nouveau départ… À vos marques… Prêts…' : 'À vos marques… Prêts…', true); break;
      case 'go': say('PAN ! C’est parti !', true); break;
      case 'falsestart': say('Faux départ ! Couloir ' + ev.lane + (ev.mine ? ', c’est l’un de vos athlètes : disqualifié.' : ' : disqualifié.'), true); lowerThird('FAUX DÉPART', 'Couloir ' + ev.lane + ' · ' + ev.name); break;
      case 'elan': if (ev.mine) say('Le ' + (ev.leg + 1) + 'e relayeur prend son élan…'); break;
      case 'pass': if (ev.mine) say('Passage du témoin à ' + nm(ev.to) + ' !'); break;
      case 'dq': say('Disqualification au couloir ' + ev.lane + ' : passage ' + ev.why + '.', true); break;
      case 'finish': if (ev.rank === 1) { say('Victoire au couloir ' + ev.lane + ', ' + ev.name + ', en ' + ev.time.toFixed(2).replace('.', ',') + ' !', true); lowerThird('1er · ' + ev.time.toFixed(2).replace('.', ','), ev.name); if (S.replays) S.pendingReplay = { t: E.t, title: 'L’arrivée', big: true, cam: 'arrivee', at: performance.now() + 1800 }; }
        else if (ev.mine && ev.rank <= 3) say(ev.name + ' termine ' + ev.rank + 'e en ' + ev.time.toFixed(2).replace('.', ',') + '.'); break;
      case 'end': fullTime(); break;
      case 'cons': break;
    }
  }

  /* ----- réalisation : caméras ----- */
  function snapFrame(S) {
    var E = S.E, n = S.rigs.length, f = new Float32Array(n * 10 + 4), k = 0;
    S.rigs.forEach(function (R) { var p = R.p; f[k++] = p.x; f[k++] = p.z; f[k++] = p.yaw; f[k++] = p.spd; f[k++] = p.phase; f[k++] = ACT.indexOf(p.act); f[k++] = p.actT; f[k++] = p.actDur; f[k++] = (p.actSide || 1) > 0 ? 1 : 0; f[k++] = (p.by || 0) + (p.hold ? 100 : 0) + (p.dribble ? 200 : 0) + (p.diveHigh ? 400 : 0); });
    f[k++] = E.ball.x; f[k++] = E.ball.y; f[k++] = E.ball.z; f[k++] = E.ball.spin || 0; return f;
  }
  var ACT = [null, 'kick', 'pass', 'tackle', 'head', 'dive', 'catch', 'celebrate', 'throw', 'shoot', 'jumpthrow', 'spike', 'block', 'set', 'dig', 'serve', 'swing', 'slap', 'fall', 'try'];
  function frameState(f, i, R) { var k = i * 10, aux = f[k + 9], by = aux % 100; return { x: f[k], z: f[k + 1], yaw: f[k + 2], spd: f[k + 3], phase: f[k + 4], act: ACT[f[k + 5]] || null, actT: f[k + 6], actDur: f[k + 7], actSide: f[k + 8] > 0.5 ? 1 : -1, by: by > 50 ? by - 100 : by, hold: Math.floor(aux / 100) % 2 === 1, dribble: Math.floor(aux / 200) % 2 === 1, diveHigh: aux >= 400, style: R.p.style, stick: R.p.stick, seed: R.p.seed, jumpServe: R.p.jumpServe }; }
  function dims(S) { var D = S.D; if (D.fam === 'race') return { HL: 60, HW: 40 }; return { HL: D.HL, HW: S.E.HW || D.HW }; }
  function shotParams(S, shot, F, attDir, carrier) {
    var w = S.stage.clientWidth || 1, h = S.stage.clientHeight || 1, asp = w / h, port = asp < 1, d = dims(S), HL = d.HL, HW = d.HW, y0 = S.y0, D = S.D;
    var o = { pos: new THREE.Vector3(), look: new THREE.Vector3(), hfov: 40 }, k = clamp(HL / 52.5, 0.2, 1), big = id2(S) === 'rugby';
    var hs = big ? 1 : clamp(0.42 + HL / 50, 0.5, 1.2); // échelle des plans selon la taille du terrain
    switch (shot) {
      case 'tv': o.pos.set(F.x * 0.75, y0 + 9 * hs + 4 * k, HW + 10 * hs + 22 * k); o.look.set(F.x, y0, F.z * 0.5 + HW * 0.05); o.hfov = big ? 38 : 46; break;
      case 'large': o.pos.set(F.x * 0.35, y0 + 16 * hs + 14 * k, HW + 18 * hs + 30 * k); o.look.set(F.x * 0.5, y0, 0); o.hfov = 64; break;
      case 'proche': o.pos.set(F.x * 0.95, y0 + 3.6 + 3 * k, F.z + 7 + 9 * k); o.look.set(F.x, y0 + 1, F.z); o.hfov = 26; break;
      case 'but': o.pos.set(attDir * (HL + 5 + 3 * k), y0 + 4.5 + 3 * k, F.z * 0.3); o.look.set(F.x, y0 + 1, F.z * 0.9); o.hfov = 54; break;
      case 'spider': o.pos.set(F.x - attDir * 8 * hs, y0 + 8 * hs, F.z * 0.8 + 4 * hs); o.look.set(F.x + attDir * 4, y0, F.z); o.hfov = 60; break;
      case 'filet': o.pos.set(0.01, y0 + 4.2 + HL * 0.15, -HW - 2.5); o.look.set(0, y0 + 1, 0); o.hfov = 78; break;
      case 'tactique': o.pos.set(0, y0 + HL * 2.1 + 12, HW * 0.3 + 4); o.look.set(0, y0, 0); o.hfov = port ? 70 : 72; break;
      case 'joueur': var c = carrier || { x: F.x, z: F.z, yaw: 0 }, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw); o.pos.set(c.x - fx * 4.2, y0 + 2.4, c.z - fz * 4.2); o.look.set(c.x + fx * 8, y0 + 1, c.z + fz * 8); o.hfov = 64; break;
      // athlétisme
      case 'rail': var L = S.leader || { x: F.x, z: F.z, yaw: 0 }, nx = Math.cos(L.yaw), nz = -Math.sin(L.yaw); o.pos.set(L.x + nx * 14 + Math.sin(L.yaw) * 2, y0 + 3.2, L.z + nz * 14 + Math.cos(L.yaw) * 2); o.look.set(L.x + Math.sin(L.yaw) * 2, y0 + 1, L.z + Math.cos(L.yaw) * 2); o.hfov = 46; if (o.pos.distanceTo(new THREE.Vector3(0, 0, 0)) < 20) { o.pos.set(L.x - nx * 14, y0 + 3.2, L.z - nz * 14); } break;
      case 'face': var L2 = S.leader || { x: F.x, z: F.z, yaw: 0 }; o.pos.set(L2.x + Math.sin(L2.yaw) * 16, y0 + 1.8, L2.z + Math.cos(L2.yaw) * 16 + 0.01); o.look.set(L2.x, y0 + 1.1, L2.z); o.hfov = 40; break;
      case 'arrivee': var fin = S.finish; o.pos.set(fin.x, y0 + 4, fin.z + 22); o.look.set(fin.x, y0 + 0.9, fin.z + 4); o.hfov = 38; break;
    }
    if (S.D.fam === 'net' && shot === 'tv') { o.pos.set(F.x * 0.35, y0 + 7 + HL * 0.35, HW + 12 + HL * 0.9); o.look.set(F.x * 0.4, y0 + 0.5, 0); o.hfov = 50; }
    if (S.D.fam === 'race' && shot === 'large') { var L3 = S.leader || F; o.pos.set(L3.x * 0.6, y0 + 38, L3.z * 0.6 + 70); o.look.set(L3.x * 0.8, y0, L3.z * 0.8); o.hfov = 56; }
    if (S.D.fam === 'race' && shot === 'tactique') { o.pos.set(0.01, y0 + 170, 0); o.look.set(0, y0, 0); o.hfov = port ? 80 : 70; }
    if (port && shot === 'tactique' && S.D.fam !== 'race') { o.pos.set(0.01, y0 + HL * 2.6 + 14, 0); o.look.set(0, y0, 0); }
    if (port && shot === 'tv') { o.pos.y *= 1.5; o.pos.z -= HW * 0.2; }
    var vf = 2 * Math.atan(Math.tan(o.hfov * Math.PI / 360) / Math.max(asp, port ? (shot === 'tactique' ? 0.42 : 0.85) : 0.5)) * 180 / Math.PI; o.vfov = clamp(vf, 8, 85);
    return o;
  }
  function id2(S) { return S.id; }
  function autoShot(S, now) {
    var E = S.E, d = S.director, D = S.D;
    if (D.fam === 'race') { if (E.state === 'marks' || E.state === 'set' || E.state === 'falsestart') return E.ev.d === 100 ? 'face' : 'rail'; var lead = S.leaderDist || 0, tot = E.ev.d; if (tot - lead < 22) return 'arrivee'; if (E.ev.d === 100) return lead < 45 ? 'face' : 'rail'; return now - S.shotT < 5000 ? S.shot : (Math.random() < 0.25 ? 'large' : 'rail'); }
    if (d && d.mode === 'celeb') { if (now - d.t0 < 2400) return 'proche'; S.director = null; }
    if (D.fam === 'net') { if (E.state === 'serve') return S.id === 'tennis' ? 'but' : 'tv'; if (now - S.shotT < 5000) return S.shot; return Math.random() < 0.2 ? 'large' : 'tv'; }
    if (E.state === 'reset' || E.state === 'kickoff') return 'large';
    if (E.state === 'ft' || E.state === 'kicking' || E.state === 'kickfly') return 'but';
    if (E.state === 'ruck') return 'proche';
    var o = E.ball.owner, poss = E.poss, att = poss ? E.ball.x * poss.dir : 0, HL = D.HL;
    if (S.shotCam && now - S.shotCam < 1600) return 'tv';
    if (now - S.shotT < 4200) return S.shot;
    if (att > HL * 0.55 && o && Math.random() < 0.35) return 'proche';
    if (att < 0 && Math.random() < 0.15) return 'spider';
    if (Math.random() < 0.08) return 'large';
    return 'tv';
  }
  function updateCamera(S, dt, now, F, attDir, carrier, replay) {
    var want = replay ? replay.cam : S.angle === 'auto' ? autoShot(S, now) : S.angle;
    var cut = want !== S.shot || S.cut; if (cut) { S.shot = want; S.shotT = now; S.cut = false; }
    var P = shotParams(S, want, F, attDir, carrier), k = cut ? 1 : 1 - Math.exp(-dt * (want === 'joueur' ? 5 : want === 'proche' || want === 'rail' || want === 'face' ? 6 : 3.2));
    S.camPos.lerp(P.pos, k); S.camLook.lerp(P.look, k);
    S.cam.position.copy(S.camPos); S.cam.lookAt(S.camLook);
    if (S.occ && S.occ.length) { var A = S.camPos, Bq = S.camLook, ab = new THREE.Vector3().subVectors(Bq, A), l2 = ab.lengthSq() || 1, lab = Math.sqrt(l2), tmp = new THREE.Vector3();
      for (var oi = 0; oi < S.occ.length; oi++) { var oc = S.occ[oi], t = clamp(tmp.subVectors(oc.c, A).dot(ab) / l2, 0, 1), dd = tmp.copy(A).addScaledVector(ab, t).distanceTo(oc.c); oc.m.visible = !((dd < oc.r * 1.05 + 0.6 && t < 0.92) || (t > 0 && t < 0.75 && dd < oc.r + t * lab * 0.75)); } }
    if (Math.abs(S.cam.fov - P.vfov) > 0.05) { S.cam.fov = cut ? P.vfov : S.cam.fov + (P.vfov - S.cam.fov) * k; S.cam.updateProjectionMatrix(); }
    S.hud.cam.textContent = (S.angle === 'auto' && !replay ? 'Réal. auto · ' : '') + (CAM_NAME[want] || want);
  }

  /* ----- la boucle ----- */
  function loop() {
    var S = cur; if (!S) return;
    S.raf = requestAnimationFrame(loop);
    var now = performance.now(), rdt = Math.min(0.1, (now - S.last) / 1000); S.last = now;
    var E = S.E; if (!E) return;
    if (S.venue && S.venue.ticks) S.venue.ticks.forEach(function (f) { try { f(now); } catch (e) {} });
    if (!S.paused && !S.card) {
      if (S.replay) stepReplay(S, rdt, now);
      else {
        S.acc += rdt * GS * (S.speed || 1); var h = 1 / 60, n = 0;
        while (S.acc >= h && n < 14) { E.step(h); S.acc -= h; n++; while (E.out.length) onEvent(E.out.shift()); if (S.card) break; }
        if (n >= 14) S.acc = 0;
        S.recAcc += rdt; if (S.recAcc >= 1 / 30) { S.recAcc = 0; S.buf.push(snapFrame(S)); if (S.buf.length > S.bufN) S.buf.shift(); }
        if (S.pendingReplay && now >= S.pendingReplay.at && !S.card) startReplay(S);
      }
    }
    if (!S.replay) drawLive(S, rdt, now);
    S.renderer.render(S.scene, S.cam);
  }
  function drawLive(S, rdt, now) {
    var E = S.E, D = S.D, b = E.ball, dk = 1 - Math.exp(-rdt * 3.5), fx, fz, attDir = 1, carrier = null;
    if (D.fam === 'race') {
      var lead = null, ld = -1; E.all.forEach(function (p) { var dd = (p.leg || 0) * 100 + p.dist; if (p.started && !p.dq && dd > ld && !(p.done && p.passAt != null)) { ld = dd; lead = p; } });
      if (!lead) lead = E.all[0]; S.leader = lead; S.leaderDist = ld < 0 ? 0 : ld; fx = lead.x; fz = lead.z;
      if (!S.finish) { var fp = E.posOf(4, E.ev.d); S.finish = { x: fp.x, z: fp.z }; }
      hudRace(S);
    } else {
      carrier = b.owner || null; fx = b.x + (carrier ? Math.sin(carrier.yaw) * 2 : 0); fz = b.z;
      if (S.director && S.director.mode === 'celeb' && S.director.who) { fx = S.director.who.x; fz = S.director.who.z; }
      if (D.fam === 'net') { fx = b.x * 0.55; fz = b.z * 0.5; }
      attDir = E.poss ? E.poss.dir : (b.x >= 0 ? 1 : -1); if (S.shot === 'but' && S.lockDir) attDir = S.lockDir; else S.lockDir = attDir;
      if (!carrier) carrier = nearestP(E, b);
      hudScore(S);
    }
    S.focus.x += (fx - S.focus.x) * dk; S.focus.z += (fz - S.focus.z) * dk;
    var y0 = S.y0;
    S.rigs.forEach(function (R) { var p = R.p, st = p; if (D.swim && !p.ref) p.by = y0; else if (!p.byFixed) { p.byFixed = p.ref && p.by ? p.by + y0 : y0; } if (!D.swim || p.ref) p.by = p.ref && p.byFixed ? p.byFixed : y0; S.V.pose(R, p, Math.atan2(b.x - p.x, b.z - p.z)); R.ring.visible = false; });
    drawBall(S, b.x, b.y, b.z, b.spin || 0);
    updateCamera(S, rdt, now, S.focus, attDir, carrier, null);
    drawRadar(S, null);
  }
  function nearestP(E, b) { var best = null, bd = 1e9; E.all.forEach(function (p) { var d = hyp(p.x - b.x, p.z - b.z); if (d < bd) { bd = d; best = p; } }); return best; }
  function drawBall(S, x, y, z, spin) {
    if (!S.ballV) return; var y0 = S.y0, r = S.ballR, swimY = S.D.swim ? y0 : y0; S.ballV.position.set(x, swimY + Math.max(0, y) - r, z); S.ballV.rotation.set(spin, spin * 0.3, 0);
    S.ballSh.position.set(x, y0 + 0.02, z); var k = clamp(1 - y / 8, 0.3, 1); S.ballSh.scale.setScalar(0.3 * (S.D.ball === 'palet' ? 0.5 : 1) * k); S.ballSh.material.opacity = k; S.ballSh.visible = !S.D.swim;
  }
  function hudScore(S) { var E = S.E, sc = S.hud.score; sc.querySelector('.m-sc').textContent = E.scoreTxt(); var c = sc.querySelector('.m-clk'); if (c) c.textContent = E.clock(); }
  function hudRace(S) {
    var E = S.E, c = S.hud.score.querySelector('.m-chrono'); if (c) c.textContent = E.clock();
    var b = S.hud.board; if (!b) return; var key = E.results.length + '|' + E.state; if (S.boardKey === key) return; S.boardKey = key;
    if (!E.results.length) { b.style.display = 'none'; return; }
    b.style.display = ''; b.innerHTML = '<b>Arrivée</b>' + E.results.slice(0, 8).map(function (T, i) { return '<div class="' + (T.mine ? 'me' : '') + '"><i>' + (i + 1) + '</i><span>' + esc(T.mine && !E.ev.relay ? T.runners[0].name : T.name) + '</span><em>' + T.time.toFixed(2).replace('.', ',') + '</em></div>'; }).join('');
  }
  function drawRadar(S, fr) {
    var c = S.hud.radar, g = c.getContext('2d'), E = S.E, W = c.width, H = c.height, d = dims(S), HL = d.HL, HW = d.HW;
    g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(16,40,58,.85)'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(246,240,225,.5)'; g.lineWidth = 2;
    var pad = 10, sx = (W - 2 * pad) / (2 * HL), sz = (H - 2 * pad) / (2 * HW), s = Math.min(sx, sz), ox = W / 2, oz = H / 2;
    if (S.D.fam === 'race') { s = Math.min((W - 2 * pad) / 180, (H - 2 * pad) / 100); g.beginPath(); g.ellipse(ox, oz, 88 * s, 46 * s, 0, 0, 6.3); g.stroke(); }
    else { g.strokeRect(ox - HL * s, oz - HW * s, 2 * HL * s, 2 * HW * s); g.beginPath(); g.moveTo(ox, oz - HW * s); g.lineTo(ox, oz + HW * s); g.stroke(); }
    S.rigs.forEach(function (R, i) { var p = fr ? frameState(fr, i, R) : R.p; if (R.p.ref) return; var team = R.p.T ? (S.D.fam === 'race' ? (R.p.T.mine ? 0 : 1) : R.p.T.id) : 0; g.fillStyle = team === 0 ? GOLD : '#9fc7ff'; g.beginPath(); g.arc(ox + p.x * s, oz + p.z * s, S.D.fam === 'race' ? 3 : 4.5, 0, 6.3); g.fill(); });
    if (S.D.ball) { var bx = fr ? fr[fr.length - 4] : E.ball.x, bz = fr ? fr[fr.length - 2] : E.ball.z; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(ox + bx * s, oz + bz * s, 3.5, 0, 6.3); g.fill(); }
  }
  /* ----- ralentis ----- */
  function startReplay(S) {
    var P = S.pendingReplay; S.pendingReplay = null; if (!S.buf.length) return;
    var frames = S.buf.slice(-Math.min(S.buf.length, S.D.fam === 'race' ? 150 : 165)); S.replaysDone++;
    var cams = S.D.fam === 'race' ? ['arrivee', 'face'] : S.D.fam === 'net' ? ['proche', 'but'] : ['but', 'proche', 'spider'];
    S.replay = { frames: frames, i: 0, acc: 0, cam: P.cam || pick(cams), title: P.title }; S.hud.replay.style.display = 'block'; S.hud.replay.textContent = 'RALENTI · ' + (P.title || '').toUpperCase(); S.cut = true; S.E.hold = true;
  }
  function stepReplay(S, dt, now) {
    var R = S.replay; R.acc += dt * 30 * 0.45; var i = Math.floor(R.acc); if (i >= R.frames.length - 1) { endReplay(S); return; }
    var f = R.frames[i];
    S.rigs.forEach(function (Rg, k) { var s = frameState(f, k, Rg); if (S.D.swim && !Rg.p.ref) s.by = S.y0; else if (!Rg.p.ref) s.by = S.y0; else s.by = Rg.p.by; S.V.pose(Rg, s, null); });
    var n = f.length; drawBall(S, f[n - 4], f[n - 3], f[n - 2], f[n - 1]);
    var F = new THREE.Vector3(f[n - 4], 0, f[n - 2]);
    if (S.D.fam === 'race') { var best = null, bx = -1e9; S.rigs.forEach(function (Rg, k) { if (Rg.p.ref) return; var s = frameState(f, k, Rg); if (s.spd > 1 && (best == null || s.x * 0 + (Rg.p.leg || 0) * 100 + Rg.p.dist > bx)) { bx = (Rg.p.leg || 0) * 100 + Rg.p.dist; best = s; } }); if (best) { S.leader = best; F.set(best.x, 0, best.z); } }
    updateCamera(S, dt, now, F, S.lockDir || 1, null, R); drawRadar(S, f);
  }
  function endReplay(S) { S.replay = null; S.hud.replay.style.display = 'none'; S.cut = true; if (S.E) S.E.hold = false; S.last = performance.now(); }

  /* ----- cartes : pause, consignes, fin ----- */
  function card(html, buttons) {
    var S = cur, c = el('div', { class: 'm-card' }), d = el('div'); d.innerHTML = html; c.appendChild(d);
    if (buttons) { var r = el('div', { class: 'm-row' }); buttons.forEach(function (b) { r.appendChild(el('button', { type: 'button', class: 'm-btn' + (b[2] ? ' m-go' : ''), onclick: b[1] }, b[0])); }); d.appendChild(r); }
    S.stage.appendChild(c); S.card = c; return { c: c, d: d };
  }
  function closeCard() { var S = cur; if (S.card) { S.card.remove(); S.card = null; } S.last = performance.now(); }
  function showConsignes(after) {
    var S = cur; if (S.card) return; var tmp = Object.assign({}, S.E.fam === 'race' ? S.cons : S.E.teams[0].cons), wasP = S.paused; S.paused = true;
    var C = card('<h3>Consignes du coach</h3><p class="m-note">Elles s’appliquent tout de suite' + (S.D.fam === 'race' ? ' (à la prochaine course si celle-ci est partie)' : '') + '.</p>');
    var box = el('div'); consGroups(S.id, tmp, box); C.d.appendChild(box);
    var r = el('div', { class: 'm-row' }); r.appendChild(el('button', { type: 'button', class: 'm-btn m-go', onclick: function () { S.cons = tmp; saveSettings(); S.E.setCons(tmp); closeCard(); S.paused = wasP && !after ? true : false; if (after) after(); } }, 'Valider')); r.appendChild(el('button', { type: 'button', class: 'm-btn', onclick: function () { closeCard(); S.paused = wasP && !after; if (after) after(); } }, 'Annuler')); C.d.appendChild(r);
  }
  function periodBreak() {
    var S = cur, E = S.E, D = S.D, per = E.per - 1, lbl = D.perName, txt = per + (per === 1 ? 're' : 'e') + ' ' + lbl;
    var C = card('<h3>Fin de la ' + esc(txt) + '</h3><div class="m-big">' + esc(E.teams[0].code) + ' <span>' + E.score[0] + ' – ' + E.score[1] + '</span> ' + esc(E.teams[1].code) + '</div>' + statTable(S) + '<p class="m-note">Changez vos consignes ou repartez directement. Reprise automatique dans 12 s.</p>', [
      ['▶ Reprendre', function () { go(); }, true], ['⚙ Consignes', function () { clearInterval(tm); closeCard(); showConsignes(function () { go(); }); }]]);
    var n = 12, tm = setInterval(function () { if (--n <= 0) go(); }, 1000);
    function go() { clearInterval(tm); if (S.card) closeCard(); E.hold = false; S.cut = true; say('C’est reparti pour la ' + E.per + (E.per === 1 ? 're' : 'e') + ' ' + lbl + ' !', true); }
  }
  function fullTime() {
    var S = cur, E = S.E, D = S.D;
    if (D.fam === 'race') { setTimeout(function () { if (cur === S) showAnalysis(); }, 900); return; }
    var w = D.fam === 'net' ? (S.id === 'volley' ? (E.sc.sets[0] > E.sc.sets[1] ? 0 : 1) : (E.sc.games[0] > E.sc.games[1] ? 0 : 1)) : (E.score[0] > E.score[1] ? 0 : E.score[0] < E.score[1] ? 1 : -1);
    say(w < 0 ? 'C’est terminé : match nul, ' + E.scoreTxt() + '.' : 'C’est terminé ! Victoire de ' + E.teams[w].name + '.', true);
    setTimeout(function () { if (cur === S) showAnalysis(); }, 1600);
  }
  function statTable(S) {
    var E = S.E, id = S.id, a = E.teams[0].st, b = E.teams[1].st, rows;
    function row(l, x, y) { return '<tr><td>' + x + '</td><td>' + esc(l) + '</td><td>' + y + '</td></tr>'; }
    if (S.D.fam === 'inv') {
      var pt = a.possT + b.possT || 1;
      rows = row('Possession', pct(a.possT, pt) + ' %', pct(b.possT, pt) + ' %');
      if (id === 'basket') rows += row('Tirs à 2 pts', a.two[1] + '/' + a.two[0], b.two[1] + '/' + b.two[0]) + row('Tirs à 3 pts', a.three[1] + '/' + a.three[0], b.three[1] + '/' + b.three[0]) + row('Lancers francs', a.ft[1] + '/' + a.ft[0], b.ft[1] + '/' + b.ft[0]);
      else if (id === 'rugby') rows += row('Essais', a.tries, b.tries) + row('Transformations', a.conv[1] + '/' + a.conv[0], b.conv[1] + '/' + b.conv[0]) + row('Pénalités réussies', a.pens[1] + '/' + a.pens[0], b.pens[1] + '/' + b.pens[0]) + row('Plaquages réussis', a.tackles[1] + '/' + a.tackles[0], b.tackles[1] + '/' + b.tackles[0]) + row('Rucks gagnés', (a.rucks - a.ruckLost) + '/' + a.rucks, (b.rucks - b.ruckLost) + '/' + b.rucks);
      else rows += row('Tirs (cadrés)', a.shots + ' (' + a.onT + ')', b.shots + ' (' + b.onT + ')') + row('Réussite au tir', pct(a.goals, a.shots) + ' %', pct(b.goals, b.shots) + ' %') + row('Arrêts du gardien', a.saves, b.saves);
      rows += row('Passes réussies', a.passC + '/' + a.passA, b.passC + '/' + b.passA) + row('Ballons récupérés', a.rec, b.rec);
      if (id !== 'rugby') rows += row('Fautes commises', a.fouls, b.fouls);
    } else if (id === 'volley') rows = row('Aces', a.aces, b.aces) + row('Fautes de service', a.servErr, b.servErr) + row('Attaques gagnantes', a.kills + '/' + a.att, b.kills + '/' + b.att) + row('Points au contre', a.blocks, b.blocks) + row('Réceptions parfaites', pct(a.recPerf, a.recs) + ' %', pct(b.recPerf, b.recs) + ' %');
    else rows = row('Aces', a.aces, b.aces) + row('Doubles fautes', a.df, b.df) + row('1res balles', pct(a.first[1], a.first[0]) + ' %', pct(b.first[1], b.first[0]) + ' %') + row('Coups gagnants', a.winners, b.winners) + row('Fautes directes', a.ue, b.ue) + row('Coups au filet', a.net[0], b.net[0]);
    return '<table class="m-tab">' + rows + '</table>';
  }

  /* ----- l'analyse : chaque consigne passée au crible des chiffres ----- */
  function verdicts(S) {
    var E = S.E, id = S.id, T = E.teams[0], O = E.teams[1], a = T.st, b = O.st, c = T.cons, out = [];
    function V(t, ch, cls, txt, tip) { out.push({ t: t, ch: ch, cls: cls, txt: txt, tip: tip }); }
    var avgPos = function (s) { return s.posLen.length ? (s.posLen.reduce(function (x, y) { return x + y; }, 0) / s.posLen.length) : 0; };
    if (id === 'hand') {
      var oppNear = b.near[0], oppFar = b.far[0] + b.mid[0], so = b.shots;
      V('Défense', consLabel(id, 'def', c.def), b.goals <= a.goals ? 'ok' : so && pct(b.goals, so) > 60 ? 'ko' : 'mid', 'L’adversaire a tiré ' + so + ' fois, dont ' + oppNear + ' à moins de 7 m et ' + oppFar + ' de plus loin. Réussite adverse : ' + pct(b.goals, so) + ' %. Ballons récupérés : ' + a.rec + '.', c.def === '6-0' ? (oppFar > oppNear ? 'Le 6-0 a bien fermé la zone ; si les arrières adverses frappent trop de loin, essayez le 5-1.' : 'Ils trouvent le pivot et les ailes : resserrez sur les postes ou passez en 5-1.') : c.def === '3-2-1' ? 'Défense agressive : ' + a.rec + ' récupérations. Elle laisse de l’espace aux ailes, surveillez les tirs à 6 m.' : 'L’avancé gêne la base arrière ; si le pivot marque, revenez en 6-0.');
      V('Rythme d’attaque', consLabel(id, 'rythme', c.rythme), a.fastG >= 2 || (c.rythme === 'placee' && a.lost <= b.lost) ? 'ok' : 'mid', 'Durée moyenne d’une attaque : ' + avgPos(a).toFixed(1).replace('.', ',') + ' s. Contre-attaques : ' + a.fast + ' (' + a.fastG + ' buts). Ballons perdus : ' + a.lost + '.', c.rythme === 'rapide' ? 'Le jeu rapide paie quand la défense récupère : gardez-le si vos pertes restent basses.' : 'L’attaque placée limite les pertes ; si la défense adverse est bien en place, accélérez la circulation.');
      V('Zone de tir', consLabel(id, 'tir', c.tir), pct(a.goals, a.shots) >= 55 ? 'ok' : pct(a.goals, a.shots) >= 42 ? 'mid' : 'ko', 'Tirs à moins de 7 m : ' + a.near[1] + '/' + a.near[0] + ' · entre 7 et 9,5 m : ' + a.mid[1] + '/' + a.mid[0] + ' · de loin : ' + a.far[1] + '/' + a.far[0] + '. Jets de 7 m : ' + a.seven[1] + '/' + a.seven[0] + '.', a.near[0] && pct(a.near[1], a.near[0]) > pct(a.far[1], a.far[0]) + 10 ? 'Les tirs près du but sont bien plus efficaces : cherchez le pivot et les ailes.' : 'Vos arrières sont efficaces de loin : gardez des tirs extérieurs pour écarter la défense.');
    } else if (id === 'basket') {
      var p2 = pct(a.two[1], a.two[0]), p3 = pct(a.three[1], a.three[0]), pts2 = a.two[1] * 2, pts3 = a.three[1] * 3, sh2 = (b.two[0] + b.three[0]);
      V('Défense', consLabel(id, 'def', c.def), b.pts <= a.pts ? 'ok' : 'mid', 'L’adversaire : ' + b.two[1] + '/' + b.two[0] + ' à 2 points, ' + b.three[1] + '/' + b.three[0] + ' à 3 points. Interceptions et ballons volés : ' + a.rec + '.', c.def === 'zone' ? 'La zone protège la raquette ; si l’adversaire réussit plus de 35 % à 3 points, repassez en individuelle.' : c.def === 'press' ? 'Le press force les pertes (' + b.lost + ' ballons perdus adverses) mais laisse des paniers faciles derrière.' : 'L’individuelle tient si chacun suit son joueur : regardez les paniers concédés près du cercle.');
      V('Attaque', consLabel(id, 'att', c.att), pct(a.pts, a.two[0] * 2 + a.three[0] * 3 || 1) > 45 ? 'ok' : 'mid', 'À 2 points : ' + a.two[1] + '/' + a.two[0] + ' (' + p2 + ' %). À 3 points : ' + a.three[1] + '/' + a.three[0] + ' (' + p3 + ' %).' + (c.att === 'pnr' ? ' Paniers sur pick and roll : ' + a.pnr[1] + '.' : ''), p3 * 1.5 > p2 ? 'Le tir à 3 points rapporte plus que le jeu à 2 : gardez l’écartement.' : 'Le jeu près du cercle est plus rentable : insistez à l’intérieur.');
      V('Rythme', consLabel(id, 'rythme', c.rythme), a.fastG >= 2 ? 'ok' : 'mid', 'Durée moyenne d’une possession : ' + avgPos(a).toFixed(1).replace('.', ',') + ' s. Transitions : ' + a.fast + ' (' + a.fastG + ' paniers). Lancers francs : ' + a.ft[1] + '/' + a.ft[0] + '.', c.rythme === 'transition' ? 'La transition rapporte des paniers faciles après les récupérations.' : 'Le jeu posé use la défense ; attention à l’horloge des 24 s.');
    } else if (id === 'waterpolo' || id === 'roller') {
      var k1 = id === 'roller' ? 'press' : 'def';
      V(id === 'roller' ? 'Pressing' : 'Défense', consLabel(id, k1, c[k1]), b.goals <= a.goals ? 'ok' : 'mid', 'L’adversaire a tiré ' + b.shots + ' fois (' + b.onT + ' cadrés), réussite ' + pct(b.goals, b.shots) + ' %. Votre gardien : ' + a.saves + ' arrêts. Ballons récupérés : ' + a.rec + '.', id === 'roller' ? (c.press === 'haut' ? 'Le pressing haut récupère vite mais expose aux contres.' : 'Le repli limite les tirs proches ; relancez vite après l’arrêt.') : (c.def === 'zone' ? 'La zone protège la pointe ; si les tirs extérieurs passent, sortez sur les arrières.' : 'Le pressing gêne les passes ; gare aux nages en contre.'));
      var k2 = id === 'roller' ? 'tir' : 'att';
      V(id === 'roller' ? 'Tirs' : 'Attaque', consLabel(id, k2, c[k2]), pct(a.goals, a.shots) >= (id === 'roller' ? 12 : 35) ? 'ok' : 'mid', 'Tirs : ' + a.shots + ' (' + a.onT + ' cadrés), ' + a.goals + ' buts, réussite ' + pct(a.goals, a.shots) + ' %. Passes réussies : ' + pct(a.passC, a.passA) + ' %.' + (id === 'waterpolo' ? ' Buts à la pointe : ' + a.post[1] + '.' : ''), id === 'roller' ? 'Au roller, un tir sur dix finit au fond : multipliez les tirs cadrés depuis le slot.' : 'La pointe à 2 m est la zone la plus efficace ; les tirs de loin écartent la défense.');
      var k3 = id === 'roller' ? 'jeu' : 'contre';
      V(id === 'roller' ? 'Jeu derrière la cage' : 'Contre-attaque', consLabel(id, k3, c[k3]), a.fastG >= 1 ? 'ok' : 'mid', 'Contre-attaques : ' + a.fast + ' (' + a.fastG + ' buts). Ballons perdus : ' + a.lost + '.', 'Les buts en contre viennent des récupérations : défense agressive et relance rapide vont ensemble.');
    } else if (id === 'rugby') {
      V('Animation offensive', consLabel(id, 'jeu', c.jeu), a.pts >= b.pts ? 'ok' : 'mid', 'Essais : ' + a.tries + '. Rucks : ' + a.rucks + ' (' + a.ruckLost + ' perdus). Jeux au pied : ' + a.kicks + '. Passes réussies : ' + pct(a.passC, a.passA) + ' %.', c.jeu === 'large' ? 'Le jeu au large crée des surnombres si les rucks sont rapides.' : c.jeu === 'pied' ? 'Le jeu au pied fait reculer l’adversaire mais rend le ballon.' : 'Le jeu d’avants use la défense ; écartez quand elle se resserre.');
      V('Défense', consLabel(id, 'def', c.def), a.tackles[0] && pct(a.tackles[1], a.tackles[0]) >= 75 ? 'ok' : 'mid', 'Plaquages réussis : ' + a.tackles[1] + '/' + a.tackles[0] + ' (' + pct(a.tackles[1], a.tackles[0]) + ' %). Essais concédés : ' + b.tries + '.', c.def === 'montee' ? 'La montée rapide plaque plus haut mais laisse des trous si elle n’est pas coordonnée.' : 'La glissée tient la largeur ; plaquez bas sur les ailes.');
      V('Rucks', consLabel(id, 'ruck', c.ruck), b.ruckLost >= a.ruckLost ? 'ok' : 'mid', 'Ballons grattés à l’adversaire : ' + b.ruckLost + '. Ballons perdus dans nos rucks : ' + a.ruckLost + '. Pénalités obtenues/concédées : ' + a.pens[0] + '/' + b.pens[0] + '.', c.ruck === 'contester' ? 'Contester rapporte des ballons mais aussi des pénalités : choisissez les rucks lents.' : 'Sécuriser garde le ballon ; contestez quand le porteur est isolé.');
    } else if (id === 'volley') {
      V('Service', consLabel(id, 'serv', c.serv), a.aces >= a.servErr ? 'ok' : 'mid', 'Services : ' + a.serves + ', aces : ' + a.aces + ', fautes : ' + a.servErr + '. Réception adverse parfaite : ' + pct(b.recPerf, b.recs) + ' %.', c.serv === 'puissant' ? 'Le service smashé rapporte quand les fautes restent sous les aces.' : 'Un service sûr évite de donner des points ; ciblez le réceptionneur le plus faible.');
      V('Attaque', consLabel(id, 'att', c.att), pct(a.kills, a.att) >= 45 ? 'ok' : 'mid', 'Attaques : ' + a.att + ', gagnantes : ' + a.kills + ' (' + pct(a.kills, a.att) + ' %), fautes : ' + a.attErr + '. Contrées par l’adversaire : ' + b.blocks + '.', c.att === 'centre' ? 'Le centre rapide prend le contre de vitesse, à condition de bien recevoir.' : 'Varier fixe le contre ; si les ailes sont doublées, jouez le central.');
      V('Contre', consLabel(id, 'bloc', c.bloc), a.blocks >= b.blocks ? 'ok' : 'mid', 'Points au contre : ' + a.blocks + '. Défenses en jeu : ' + a.digs + '.', c.bloc === 'deux' ? 'Le contre à deux ferme les ailes ; la balle courte au centre est le risque.' : 'Lire et suivre convient contre une équipe qui joue vite au centre.');
    } else if (id === 'tennis') {
      V('Style de jeu', consLabel(id, 'style', c.style), a.winners >= a.ue ? 'ok' : 'mid', 'Coups gagnants : ' + a.winners + ', fautes directes : ' + a.ue + '. Coups joués au filet : ' + a.net[0] + '.', c.style === 'fond' ? 'Le fond de court limite les fautes ; prenez l’initiative sur les balles courtes.' : 'Le jeu offensif paie si les coups gagnants dépassent les fautes directes.');
      V('Service', consLabel(id, 'serv', c.serv), a.aces > a.df ? 'ok' : 'mid', '1res balles : ' + pct(a.first[1], a.first[0]) + ' %, aces : ' + a.aces + ', doubles fautes : ' + a.df + '.', c.serv === 'puissant' ? 'Un service puissant rapporte des points gratuits ; visez 60 % de premières balles.' : 'Le service placé ouvre le court pour le coup suivant.');
      V('Direction', consLabel(id, 'dir', c.dir), a.ue <= b.ue ? 'ok' : 'mid', 'Fautes directes : ' + a.ue + ' (adversaire : ' + b.ue + ').', c.dir === 'ligne' ? 'Le long de ligne est payant mais passe moins haut au-dessus du filet : choisissez la bonne balle.' : 'Le croisé offre le plus de marge ; changez de direction pour déborder.');
    }
    return out;
  }
  function raceVerdicts(S) {
    var E = S.E, c = S.cons, out = [], mine = E.lanes.filter(function (T) { return T.mine; });
    function V(t, ch, cls, txt, tip) { out.push({ t: t, ch: ch, cls: cls, txt: txt, tip: tip }); }
    var rt = mine.map(function (T) { return T.runners[0].react; }).filter(function (x) { return x > 0; }), avg = rt.length ? rt.reduce(function (a, b) { return a + b; }, 0) / rt.length : 0;
    var fsMine = mine.filter(function (T) { return T.dq && !T.st; }).length;
    V('Départ', consLabel('athle', 'dep', c.dep), fsMine ? 'ko' : avg < 0.165 ? 'ok' : 'mid', 'Temps de réaction moyen de vos athlètes : ' + avg.toFixed(3).replace('.', ',') + ' s.' + (fsMine ? ' Faux départ : disqualification.' : ''), c.dep === 'explosif' ? 'Le départ explosif fait gagner quelques centièmes, au prix d’un risque de faux départ (éliminatoire).' : 'Le départ prudent ne prend aucun risque ; travaillez la réaction aux blocs à l’entraînement.');
    var tops = mine.map(function (T) { return T.runners.reduce(function (m, p) { return Math.max(m, p.st2.top); }, 0); });
    V('Gestion de course', consLabel('athle', 'allure', c.allure), 'mid', 'Vitesse maximale atteinte : ' + (tops.length ? (Math.max.apply(null, tops) * 3.6).toFixed(1).replace('.', ',') : '–') + ' km/h.', c.allure === 'fond' ? 'Partir à fond fait mener tôt, mais la fin de course coûte plus cher sur 200 et 400 m.' : c.allure === 'finir' ? 'Finir fort permet de remonter dans les derniers mètres si le départ reste correct.' : 'Une course régulière est la plus sûre ; ajustez selon la distance.');
    if (E.ev.relay) { var T = mine[0], st = T.st || []; V('Passages de témoin', consLabel('athle', 'relais', c.relais), T.dq ? 'ko' : 'ok', st.length ? st.map(function (x, i) { return (i + 1) + 'er-' + (i + 2) + 'e : passage à ' + x.at.toFixed(1).replace('.', ',') + ' m dans la zone'; }).join(' · ').replace(/1er-2e/, '1er-2e').replace(/2er/g, '2e').replace(/3er/g, '3e') + '.' : 'Aucun passage réalisé.', T.dq ? 'Passage hors zone : reculez ou avancez le repère d’élan du receveur.' : 'Un passage idéal se fait entre 15 et 25 m dans la zone de 30 m.'); }
    return out;
  }
  function showAnalysis() {
    var S = cur, E = S.E, D = S.D, id = S.id; if (S.card) closeCard(); S.paused = true;
    var html = '<h3>' + (D.fam === 'race' ? 'Résultats · ' + esc(E.ev.label) : 'Analyse du match') + '</h3>';
    if (D.fam === 'race') {
      html += '<table class="m-tab m-res"><tr><td>Rang</td><td>Couloir · athlète</td><td>Temps</td></tr>' + E.results.map(function (T, i) { return '<tr class="' + (T.mine ? 'me' : '') + '"><td>' + (i + 1) + '</td><td>' + T.lane + ' · ' + esc(T.mine && !E.ev.relay ? T.runners[0].name : T.name) + '</td><td>' + T.time.toFixed(2).replace('.', ',') + '</td></tr>'; }).join('') + E.lanes.filter(function (T) { return T.dq; }).map(function (T) { return '<tr><td>DQ</td><td>' + T.lane + ' · ' + esc(T.name) + '</td><td>–</td></tr>'; }).join('') + '</table>';
      html += '<div class="m-cards">' + raceVerdicts(S).map(card2).join('') + '</div>';
    } else {
      var sc = D.fam === 'net' ? (id === 'volley' ? E.sc.setsDone.map(function (s) { return s[0] + '-' + s[1]; }).join(', ') : (E.sc.tb && E.sc.setsDone.length ? 'Jeu décisif ' + E.sc.setsDone[E.sc.setsDone.length - 1].join('-') + ' · ' : '') + 'Jeux ' + E.sc.games.join('-')) : E.score[0] + ' – ' + E.score[1];
      html += '<div class="m-big">' + esc(E.teams[0].code) + ' <span>' + esc(sc) + '</span> ' + esc(E.teams[1].code) + '</div>' + statTable(S);
      html += '<div class="m-lbl">Vos consignes, au crible</div><div class="m-cards">' + verdicts(S).map(card2).join('') + '</div>';
      html += playerTable(S);
    }
    html += '<p class="m-note">Simulation : les chiffres viennent de ce match joué dans votre navigateur, ils montrent des tendances, pas une vérité absolue.</p>';
    card(html, [[D.fam === 'race' ? '↻ Nouvelle course' : '↻ Rejouer', function () { closeCard(); disposeScene(S); S.paused = false; showSetup(); }, true], ['Retour au Banc Tactique', close]]);
  }
  function card2(v) { return '<div class="m-c ' + v.cls + '"><h4>' + esc(v.t) + '<em>' + esc(v.ch) + '</em></h4><p>' + esc(v.txt) + '</p><p class="tip">' + esc(v.tip) + '</p></div>'; }
  function playerTable(S) {
    var E = S.E, id = S.id, T = E.teams[0], ps = T.players.slice(), pts = id === 'volley' || id === 'tennis' ? 'Points' : id === 'basket' || id === 'rugby' ? 'Points' : 'Buts';
    ps.sort(function (a, b) { return b.s.pts - a.s.pts || b.s.pc - a.s.pc; });
    return '<div class="m-lbl">Joueur par joueur</div><div class="m-pt"><table class="m-tab m-ptab"><tr><td>N°</td><td>Joueur</td><td>' + pts + '</td><td>Passes</td><td>' + (S.D.fam === 'net' ? '' : 'Récup.') + '</td></tr>' + ps.map(function (p) {
      return '<tr><td>' + p.num + '</td><td><b>' + esc(p.name) + '</b><small>' + esc(p.poste || '') + '</small></td><td>' + p.s.pts + '</td><td>' + (p.s.pa ? p.s.pc + '/' + p.s.pa : '–') + '</td><td>' + (S.D.fam === 'net' ? '' : (p.s.rec + (p.s.saves ? ' · ' + p.s.saves + ' arrêts' : '') + (p.s.tk ? ' · ' + p.s.tk + ' plaq.' : ''))) + '</td></tr>'; }).join('') + '</table></div>';
  }

  window.CasaMatchSports = { open: open, close: close, supports: function (id) { return !!DEF[id]; }, DEF: DEF, CONS: CONS, _cur: function () { return cur; },
    _engine: function (o) { var D = DEF[o.sport]; return D.fam === 'inv' ? Inv(o) : D.fam === 'net' ? Net(o) : Race(o); },
    _ff: function (sec) { var S = cur; if (!S || !S.E) return; for (var i = 0; i < sec * 60; i++) { S.E.hold = false; S.E.step(1 / 60); while (S.E.out.length) { var ev = S.E.out.shift(); if (ev.type !== 'period' && ev.type !== 'end') onEvent(ev); } if (S.E.state === 'end') break; } } };
})();
