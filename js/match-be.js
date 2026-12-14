/* Casa Besports · « Le match BE+ » (depuis Ma compo AR) : regarder un match de football simulé, 3 minutes au maximum.
   1. Le coach donne ses consignes (pressing, bloc, couloirs, style de jeu, mentalité) et choisit le profil de l'adversaire.
   2. Le match se joue en 3D (90 minutes compressées en 1, 2 ou 3 minutes) : 22 joueurs animés (course, passe, frappe, tacle,
      tête, plongeon du gardien), réalisation TV à plusieurs caméras, ralentis, commentaire en sous-titres (voix en option).
   3. À la fin : analyse des choix tactiques, chiffres à l'appui (récupérations, hauteur du bloc, couloirs, occasions…).
   Tout est calculé dans le navigateur (three.js r128), sans serveur, sans modèle ni animation d'un jeu existant :
   les joueurs et leurs mouvements sont dessinés et animés ici, à la main.
   Le moteur de match (Engine) ne dépend pas de three.js : il peut tourner seul (tests, réglages). */
(function () {
  'use strict';
  var HL = 52.5, HW = 34, GW = 3.66, GH = 2.44, BR = 0.11, G = 9.81;
  var GS = 1.3; // le jeu tourne 1,3 fois plus vite que le réel : plus d'actions en 3 minutes, comme dans un jeu vidéo
  var NAVY = '#10283a', GOLD = '#f2b33d', IVORY = '#f6f0e1';
  var SP = '"League Spartan","Arial Black",sans-serif';
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function hyp(x, z) { return Math.sqrt(x * x + z * z); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var LS = { get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };

  /* ---------- Systèmes de jeu (mêmes repères que Ma compo AR : x % de la largeur, y % de la profondeur, 92 = gardien) ---------- */
  var FORMATIONS = {
    '4-4-2': [[50, 92], [15, 72], [38, 75], [62, 75], [85, 72], [15, 48], [38, 52], [62, 52], [85, 48], [38, 24], [62, 24]],
    '4-3-3': [[50, 92], [15, 72], [38, 75], [62, 75], [85, 72], [30, 52], [50, 56], [70, 52], [18, 26], [50, 20], [82, 26]],
    '3-5-2': [[50, 92], [28, 75], [50, 77], [72, 75], [10, 50], [32, 54], [50, 58], [68, 54], [90, 50], [38, 24], [62, 24]],
    '4-2-3-1': [[50, 92], [15, 72], [38, 75], [62, 75], [85, 72], [38, 58], [62, 58], [18, 38], [50, 40], [82, 38], [50, 18]]
  };
  var ROLES = { '4-4-2': 'GDDDDMMMMAA', '4-3-3': 'GDDDDMMMAAA', '3-5-2': 'GDDDMMMMMAA', '4-2-3-1': 'GDDDDMMMMMA' };
  // Postes (mêmes libellés que Ma compo AR et la bibliothèque des postes).
  var POSTES = { '4-4-2': ['G', 'DG', 'DC', 'DC', 'DD', 'MG', 'MC', 'MC', 'MD', 'BU', 'BU'], '4-3-3': ['G', 'DG', 'DC', 'DC', 'DD', 'MC', 'MDC', 'MC', 'AG', 'BU', 'AD'], '3-5-2': ['G', 'DC', 'DC', 'DC', 'PG', 'MC', 'MDC', 'MC', 'PD', 'BU', 'BU'], '4-2-3-1': ['G', 'DG', 'DC', 'DC', 'DD', 'MDC', 'MDC', 'AG', 'MOC', 'AD', 'BU'] };
  var POSTE_NOM = { G: 'Gardien', DG: 'Latéral gauche', DD: 'Latéral droit', DC: 'Défenseur central', PG: 'Piston gauche', PD: 'Piston droit', MDC: 'Milieu défensif', MC: 'Milieu relayeur', MG: 'Milieu gauche', MD: 'Milieu droit', MOC: 'Meneur de jeu', AG: 'Ailier gauche', AD: 'Ailier droit', BU: 'Avant-centre' };

  /* ---------- Consignes individuelles (par joueur) ---------- */
  var INS = [
    ['auto', 'Selon le système', 'Le rôle normal de son poste dans votre système'],
    ['reste', 'Tient sa zone', 'Reste à son poste, ne se projette pas'],
    ['appels', 'Appels en profondeur', 'Attaque l’espace dans le dos de la défense'],
    ['monte', 'Monte', 'Se projette vers l’avant, surtout dans son couloir'],
    ['decroche', 'Décroche', 'Vient chercher le ballon entre les lignes'],
    ['presse', 'Presse le porteur', 'Sort sur le porteur dès qu’il est à portée'],
    ['marque', 'Marque son adversaire', 'Suit l’adversaire le plus proche, côté but'],
    ['couvre', 'Couvre', 'Reste derrière le ballon pour protéger la défense']
  ];
  var INS_BY = {}; INS.forEach(function (c) { INS_BY[c[0]] = c; });
  // Ce que fait un joueur « selon le système » : dépend de son poste et des consignes d'équipe.
  function autoIns(form, i, c) {
    var P = (POSTES[form] || [])[i], couloirs = c && (c.larg === 'couloirs' || c.ment === 'offensive');
    if (P === 'G' || P === 'DC' || P === 'MC') return 'reste';
    if (P === 'DG' || P === 'DD') return couloirs ? 'monte' : 'reste';
    if (P === 'PG' || P === 'PD') return 'monte';
    if (P === 'MDC') return 'couvre';
    if (P === 'MOC') return 'decroche';
    if (P === 'MG' || P === 'MD' || P === 'AG' || P === 'AD') return 'appels';
    if (P === 'BU') { var F = POSTES[form], first = F.indexOf('BU'); return F.lastIndexOf('BU') !== first && i !== first ? 'decroche' : 'appels'; }
    return 'reste';
  }
  var RUN = { appels: 1.2, monte: 0.45 };

  /* ---------- Les consignes ---------- */
  var CONS = [
    ['press', 'Pressing', [['bas', 'Bas', 'On attend l’adversaire dans notre moitié'], ['median', 'Médian', 'On presse au milieu du terrain'], ['haut', 'Haut', 'On harcèle dès la relance adverse']], 'median'],
    ['bloc', 'Hauteur du bloc', [['bas', 'Bas', 'Ligne défensive près de notre surface'], ['median', 'Médian', 'Ligne au milieu de notre moitié'], ['haut', 'Haut', 'Ligne haute, terrain réduit']], 'median'],
    ['larg', 'Animation offensive', [['axe', 'Par l’axe', 'Jeu resserré au cœur du jeu'], ['equilibre', 'Équilibrée', 'Axe et couloirs'], ['couloirs', 'Par les couloirs', 'Largeur, débordements et centres']], 'equilibre'],
    ['style', 'Style de jeu', [['possession', 'Possession', 'Passes courtes, on garde le ballon'], ['equilibre', 'Équilibré', 'On s’adapte'], ['direct', 'Jeu direct', 'Ballons longs vers l’avant'], ['contre', 'Contre-attaque', 'On récupère et on part vite']], 'equilibre'],
    ['ment', 'Mentalité', [['prudente', 'Prudente', 'On ferme d’abord'], ['equilibree', 'Équilibrée', 'Ni trop haut, ni trop bas'], ['offensive', 'Offensive', 'Latéraux et milieux montent']], 'equilibree']
  ];
  var CONS_BY = {}; CONS.forEach(function (c) { CONS_BY[c[0]] = c; });
  function consLabel(k, v) { var c = CONS_BY[k]; if (!c) return v; for (var i = 0; i < c[2].length; i++) if (c[2][i][0] === v) return c[2][i][1]; return v; }
  var PROFILES = {
    equilibre: ['Équilibré', { press: 'median', bloc: 'median', larg: 'equilibre', style: 'equilibre', ment: 'equilibree' }],
    pressing: ['Pressing haut', { press: 'haut', bloc: 'haut', larg: 'equilibre', style: 'possession', ment: 'offensive' }],
    bas: ['Bloc bas et contres', { press: 'bas', bloc: 'bas', larg: 'axe', style: 'contre', ment: 'prudente' }],
    direct: ['Jeu direct', { press: 'median', bloc: 'median', larg: 'couloirs', style: 'direct', ment: 'equilibree' }]
  };
  function defaultCons() { var o = {}; CONS.forEach(function (c) { o[c[0]] = c[3]; }); return o; }

  /* =====================================================================
     LE MOTEUR DE MATCH (sans 3D)
     Repère : x dans la longueur (-52,5 à 52,5), z dans la largeur (-34 à 34), en mètres.
     Chaque équipe a un sens (dir = +1 attaque vers x positif). Dans son repère : f = x·dir (vers l'avant), l = z·dir.
     ===================================================================== */
  function Engine(cfg) {
    var E = { t: 0, dur: cfg.dur || 180, half: 1, state: 'kickoff', stT: 0, hold: false, score: [0, 0], out: [], log: [], teams: [], all: [], poss: null, minute: 0 };
    var ball = E.ball = { x: 0, y: BR, z: 0, vx: 0, vy: 0, vz: 0, owner: null, last: null, flight: null, shot: null, spin: 0 };
    function mkTeam(id, o) {
      var T = { id: id, dir: id === 0 ? 1 : -1, name: o.name, code: o.code, form: FORMATIONS[o.form] ? o.form : '4-3-3', cons: Object.assign(defaultCons(), o.cons || {}), players: [], counterUntil: -1, lostAt: -9,
        st: { possT: 0, passA: 0, passC: 0, passFwd: 0, longA: 0, longC: 0, shots: 0, onT: 0, goals: 0, xg: 0, rec: [], ent: [0, 0, 0], cross: 0, crossShots: 0, lineSum: 0, lineN: 0, heat: new Float32Array(96), shotList: [], fouls: 0, offs: 0, yel: 0, pens: 0, counterShots: 0, behind: 0, behindShots: 0, highRecShots: 0, seqLen: [], tack: 0, tackW: 0 } };
      var F = FORMATIONS[T.form], R = ROLES[T.form], ys = F.slice(1).map(function (p) { return p[1]; }), ymin = Math.min.apply(null, ys), ymax = Math.max.apply(null, ys);
      F.forEach(function (p, i) {
        var role = R[i], P = { T: T, i: i, num: i + 1, name: (o.names && o.names[i]) || (i === 0 ? 'Gardien' : 'Joueur ' + (i + 1)), role: role, cap: o.cap === i,
          w: (p[0] - 50) / 40, dd: role === 'G' ? 0 : (ymax - p[1]) / Math.max(1, ymax - ymin), wide: Math.abs(p[0] - 50) > 28,
          x: 0, z: 0, vx: 0, vz: 0, yaw: 0, spd: 0, phase: Math.random() * 6.28, act: null, actT: 0, actDur: 0, actSide: 1, pend: null,
          tx: 0, tz: 0, urg: 4, dec: 0, runT: 0, noTouch: 0, cool: 0, hold: 0, drib: null, tried: null, recvAt: -9, look: 0,
          pace: role === 'G' ? 6.6 : role === 'D' ? rnd(7.3, 8.0) : role === 'M' ? rnd(7.4, 8.1) : rnd(7.9, 8.7), h: rnd(1.74, 1.92), skin: Math.floor(Math.random() * 5), hair: Math.floor(Math.random() * 4), hcol: Math.floor(Math.random() * 4) };
        if (role === 'G') P.h = rnd(1.86, 1.95);
        P.poste = (POSTES[T.form] || [])[i] || role; P.insSel = o.ins && INS_BY[o.ins[i]] ? o.ins[i] : 'auto'; P.ins = P.insSel === 'auto' ? autoIns(T.form, i, T.cons) : P.insSel;
        P.s = { tou: 0, hi: 0, pa: 0, pc: 0, rec: 0, tk: 0, sh: 0, shB: 0, g: 0, run: 0, fl: 0, off: 0 };
        T.players.push(P); E.all.push(P);
      });
      return T;
    }
    E.teams = [mkTeam(0, cfg.home), mkTeam(1, cfg.away)];
    var H = E.teams[0], A = E.teams[1];
    // arbitre (suit le jeu, ne touche pas le ballon)
    var REF = E.ref = { ref: true, x: 0, z: -10, vx: 0, vz: 0, yaw: 0, spd: 0, phase: 0, act: null, actT: 0, actDur: 0, actSide: 1, h: 1.8, skin: 1, hair: 3, hcol: 0 };
    // segments de consignes (pour comparer avant / après un changement)
    E.segs = [{ from: 0, cons: Object.assign({}, H.cons), possT: [0, 0], shots: [0, 0], xg: [0, 0], goals: [0, 0], highRec: 0 }];
    function seg() { return E.segs[E.segs.length - 1]; }
    E.minuteOf = function (t) { return Math.min(90, Math.floor((t == null ? E.t : t) / E.dur * 90) + 1); };
    function emit(type, o) { o = o || {}; o.type = type; o.t = E.t; o.min = E.minuteOf(); E.out.push(o); return o; }
    function fr(T, x) { return x * T.dir; }
    function opp(T) { return E.teams[1 - T.id]; }
    function inPitch(x, z) { return { x: clamp(x, -HL + 0.6, HL - 0.6), z: clamp(z, -HW + 0.6, HW - 0.6) }; }

    /* ----- valeur d'une position (danger) et probabilité de marquer ----- */
    function threat(f, l) { return 0.01 + 0.36 * Math.exp((f - HL) / 19) * (1 - 0.55 * clamp(Math.abs(l) / 34, 0, 1)) + (f > 36 && Math.abs(l) < 20 ? 0.03 : 0); }
    function xG(f, l) {
      var dx = HL - f, d = hyp(dx, l); if (dx <= 0.3) return 0.02;
      var a = Math.abs(Math.atan2(GW - l, dx) - Math.atan2(-GW - l, dx));
      return clamp(2.1 * clamp(a / 0.55, 0, 1) * Math.exp(-d / 10.5), 0.012, 0.85);
    }
    E.xG = xG;
    function nearestOpp(P, T) { var b = null, bd = 1e9; opp(T || P.T).players.forEach(function (o) { var d = hyp(o.x - P.x, o.z - P.z); if (d < bd) { bd = d; b = o; } }); return { p: b, d: bd }; }
    // ligne du hors-jeu vue par l'équipe T : avant-dernier adversaire (le plus reculé des joueurs de champ)
    // hors-jeu (loi 11) : plus près de la ligne de but adverse que le ballon ET que l'avant-dernier adversaire, dans la moitié adverse
    function secondLast(T) { var a = opp(T).players.map(function (o) { return fr(T, o.x); }).sort(function (x, y) { return y - x; }); return a.length > 1 ? a[1] : 0; }
    function isOff(T, R) { var f = fr(T, R.x); return f > 0 && f > fr(T, ball.x) + 0.2 && f > secondLast(T) + 0.35; }
    E.isOff = isOff;
    function offLine(T) { var m = 0; opp(T).players.forEach(function (o) { if (o.role !== 'G') m = Math.max(m, fr(T, o.x)); }); return Math.max(m, fr(T, ball.x), 0); }

    /* ----- placements ----- */
    function kickoffPlace(teleport) {
      E.teams.forEach(function (T) {
        T.players.forEach(function (P) {
          var f, l;
          if (P.role === 'G') { f = -50; l = 0; } else { f = -34 + P.dd * 28; l = P.w * 26; f = Math.min(f, -1.2); }
          var x = f * T.dir, z = l * T.dir;
          P.tx = x; P.tz = z; if (teleport) { P.x = x; P.z = z; P.vx = P.vz = 0; P.yaw = T.dir > 0 ? Math.PI / 2 : -Math.PI / 2; }
          P.act = null; P.pend = null; P.runT = 0; P.hold = 0;
        });
      });
      var K = E.kickTeam, taker = K.players.filter(function (p) { return p.role === 'A'; })[0] || K.players[10];
      taker.tx = -0.4 * K.dir; taker.tz = 0.3; if (teleport) { taker.x = taker.tx; taker.z = taker.tz; }
      var mate = K.players.filter(function (p) { return p.role === 'M'; }).sort(function (a, b) { return Math.abs(a.w) - Math.abs(b.w); })[0];
      mate.tx = -9 * K.dir; mate.tz = -4; if (teleport) { mate.x = mate.tx; mate.z = mate.tz; }
      E.kickTaker = taker; E.kickMate = mate;
      ball.x = 0; ball.z = 0; ball.y = BR; ball.vx = ball.vy = ball.vz = 0; ball.owner = null; ball.flight = null; ball.shot = null;
      if (teleport) { REF.x = -6; REF.z = -12; }
    }
    E.kickTeam = H; kickoffPlace(true);

    function computeTargets(dt) {
      var owner = ball.owner;
      E.teams.forEach(function (T) {
        var c = T.cons, att = E.poss === T, bf = fr(T, ball.x), bl = ball.z * T.dir, ment = c.ment === 'offensive' ? 1 : c.ment === 'prudente' ? -1 : 0, back, len, width, shift;
        if (att) {
          back = clamp(bf - 30 + ment * 4, -38, 12 + ment * 3); len = 44 + ment * 5; width = { axe: 44, equilibre: 54, couloirs: 64 }[c.larg]; shift = 0.2;
          if (c.style === 'possession') { len -= 4; }
        } else {
          var rg = { bas: [-40, -29], median: [-33, -15], haut: [-25, -3] }[c.bloc]; back = clamp(bf - 22, rg[0], rg[1]); len = { bas: 24, median: 28, haut: 31 }[c.bloc]; width = 40; shift = 0.38;
          if (ment < 0) back -= 2;
        }
        var ol = offLine(T);
        T.players.forEach(function (P) {
          var f, l;
          P.ins = P.insSel === 'auto' ? autoIns(T.form, P.i, c) : P.insSel;
          if (P.role === 'G') { f = -50.6 + clamp((bf + HL) * 0.06, 0, att ? 13 : 5); l = clamp(bl * 0.12, -2.5, 2.5); P.urg = 4; }
          else {
            var dd = P.dd, ins = P.ins;
            if (att && ins === 'monte') dd += P.wide ? 0.32 : 0.15;
            if (att && ins === 'couvre') dd -= 0.12;
            if (att && ins === 'decroche' && P.role === 'A') dd -= 0.2;
            if (!att && ins === 'couvre') dd -= 0.08;
            if (att && P.role === 'M' && ment > 0) dd += 0.06;
            f = back + dd * len; l = P.w * width / 2 + bl * shift;
            if (att && (P.role !== 'D' || ins === 'monte' || ins === 'appels')) {
              if (P.runT > 0) { f = ol + 9; l = l * 0.7; P.urg = P.pace; }
              else { if (Math.random() < dt * 0.25) P.lineErr = Math.random() < 0.35 ? rnd(0.9, 2.2) : 0; f = Math.min(f, ol - (ins === 'decroche' ? 7 : 0.8) + (P.lineErr || 0)); } // parfois l'attaquant oublie de se replacer : il reste hors-jeu
            }
            if (!att) f = Math.max(f, -47);
            if (!att && ins === 'marque') {
              // il suit l'adversaire le plus proche de sa zone, en se plaçant côté but
              var gx = f * T.dir, gz = l * T.dir, mo = null, md = 15;
              opp(T).players.forEach(function (q) { if (q.role === 'G') return; var d = hyp(q.x - gx, q.z - gz); if (d < md) { md = d; mo = q; } });
              if (mo) { f = Math.max(fr(T, mo.x) - 1.6, -48); l = mo.z * T.dir * 0.95; }
            }
            P.urg = P.runT > 0 ? P.pace : Math.min(6.4, 2.2 + hyp(f * T.dir - P.x, l * T.dir - P.z) * 0.45);
          }
          f = clamp(f, -51, 49); l = clamp(l, -HW + 1.5, HW - 1.5);
          P.tx = f * T.dir; P.tz = l * T.dir;
        });
        if (att && owner && owner.T === T) {
          // deux partenaires proches viennent offrir une solution
          var mates = T.players.filter(function (p) { return p !== owner && p.role !== 'G' && p.runT <= 0; }).sort(function (a, b) { return hyp(a.x - owner.x, a.z - owner.z) - hyp(b.x - owner.x, b.z - owner.z); }).slice(0, 2);
          mates.forEach(function (m, k) {
            var side = (m.z - owner.z) * T.dir >= 0 ? 1 : -1, of = fr(T, owner.x), sf = of + (k === 0 ? 7 : -3), sl = owner.z * T.dir + side * (k === 0 ? 11 : 14);
            var sx = clamp(sf, -48, 48) * T.dir, sz = clamp(sl, -HW + 2, HW - 2) * T.dir;
            m.tx = m.tx * 0.4 + sx * 0.6; m.tz = m.tz * 0.4 + sz * 0.6; m.urg = Math.max(m.urg, 5.5);
          });
          owner.urg = owner.pace * 0.84;
        }
        if (!att && owner && owner.T !== T) {
          // le pressing
          var of2 = fr(T, owner.x), n = 0;
          if (c.press === 'haut') n = of2 > -60 ? 2 : 1; else if (c.press === 'median') n = of2 < 18 ? 1 : 0; else n = of2 < -12 ? 1 : 0;
          if (of2 < -30) n = Math.max(n, 1);
          if (E.t - T.lostAt < 3 && (c.press === 'haut' || c.ment === 'offensive')) n = Math.max(n, 2);
          var cands = T.players.filter(function (p) { return p.role !== 'G' && p.cool <= 0; }).sort(function (a, b) { return hyp(a.x - owner.x, a.z - owner.z) - hyp(b.x - owner.x, b.z - owner.z); });
          for (var k = 0; k < n && k < cands.length; k++) {
            var pr = cands[k], gs = k === 0 ? 0.9 : 4.5;
            pr.tx = owner.x - T.dir * gs; pr.tz = owner.z + (k === 0 ? 0 : (owner.z > 0 ? -3 : 3)); pr.urg = k === 0 ? pr.pace * (c.press === 'bas' ? 0.75 : 0.95) : pr.pace * 0.8; pr.pressing = true;
          }
          // consigne individuelle « Presse le porteur »
          T.players.forEach(function (p) {
            if (p.ins !== 'presse' || p.pressing || p.role === 'G' || p.cool > 0 || hyp(p.x - owner.x, p.z - owner.z) > 20) return;
            p.tx = owner.x - T.dir * 1.4; p.tz = owner.z + (p.z > owner.z ? 1.2 : -1.2); p.urg = p.pace * 0.95; p.pressing = true;
          });
        }
      });
      // ballon libre ou passe en route : le receveur va au ballon, l'adversaire le plus proche tente l'interception
      if (!owner && E.state === 'play') {
        var fl = ball.flight, pt = predictBall(0.6);
        if (fl && fl.to) { var near = hyp(ball.x - fl.to.x, ball.z - fl.to.z) < 9, q = near ? predictBall(0.3) : fl.P; fl.to.tx = q.x; fl.to.tz = q.z; fl.to.urg = fl.to.pace; }
        E.teams.forEach(function (T) {
          if (fl && fl.T === T && fl.to) return;
          var best = null, bt = 1e9;
          T.players.forEach(function (p) { if (p.role === 'G' && fr(T, ball.x) > -36) return; var d = hyp(p.x - pt.x, p.z - pt.z); if (d < bt) { bt = d; best = p; } });
          if (best) { best.tx = pt.x; best.tz = pt.z; best.urg = best.pace; }
        });
      }
    }
    function predictBall(t) { var s = hyp(ball.vx, ball.vz), k = s > 0.1 ? Math.max(0, s * t - 1.0 * t * t) / s : 0; return inPitch(ball.x + ball.vx * k, ball.z + ball.vz * k); }

    /* ----- décisions du porteur ----- */
    function decide(P) {
      var T = P.T, O = opp(T), c = T.cons, bf = fr(T, P.x), bl = P.z * T.dir, pres = nearestOpp(P).d, opts = [];
      var counter = E.t < T.counterUntil, gk = P.role === 'G';
      var maxLen = c.style === 'possession' ? 32 : c.style === 'equilibre' ? 42 : 56; if (gk) maxLen = c.style === 'possession' ? 36 : 62; if (counter) maxLen = 56;
      var loss = 0.02 + 0.1 * clamp((10 - bf) / 60, 0, 1);
      // frapper
      var xg = xG(bf, bl) * (0.45 + 0.55 * clamp(pres / 4, 0, 1));
      if (bf > 12 && !gk && xg > 0.035) opts.push({ k: 'shot', v: xg * 3 + (c.ment === 'offensive' ? 0.012 : 0) - (bf < 30 ? 0.01 : 0), xg: xg });
      // passer
      T.players.forEach(function (R) {
        if (R === P) return;
        var lead = R.runT > 0 ? 0.9 : 0.5, Px = R.x + R.vx * lead, Pz = R.z + R.vz * lead, through = false;
        if (R.runT > 0) { Px = R.x + T.dir * 7; Pz = R.z * 0.95; through = true; }
        var pp = inPitch(Px, Pz); Px = pp.x; Pz = pp.z;
        var dx = Px - P.x, dz = Pz - P.z, len = hyp(dx, dz); if (len < 5 || len > maxLen) return;
        var lofted = len > 30 || through && len > 22, Pf = fr(T, Px), Pl = Pz * T.dir;
        var risk = 0;
        O.players.forEach(function (o) {
          var ox = o.x - P.x, oz = o.z - P.z, tt = clamp((ox * dx + oz * dz) / (len * len), 0, 1), px = P.x + dx * tt, pz = P.z + dz * tt, dp = hyp(o.x - px, o.z - pz);
          if (lofted) { if (tt > 0.8) risk += clamp((4.5 - dp) / 4.5, 0, 1) * 0.5; return; }
          var tb = len * tt / 16 + 0.15, to = Math.max(0, dp - 1.1) / 7 + 0.3;
          if (to < tb) risk += 0.55 * clamp(1 - to / tb, 0.15, 1);
        });
        var dn = 1e9; O.players.forEach(function (o) { dn = Math.min(dn, hyp(o.x - Px, o.z - Pz)); });
        risk += clamp((2.6 - dn) / 2.6, 0, 1) * 0.32; if (lofted) risk += 0.12 + len / 400;
        if (through && Pf > 44) risk += 0.2;
        var p = clamp(1 - risk, 0.04, 0.97), th = threat(Pf, Pl), v;
        if (c.style === 'possession' && !counter) { v = p * p * th - (1 - p) * loss * 1.7; if (len > 25) v *= 0.8; v += 0.006 * p; }
        else v = p * th - (1 - p) * loss;
        var gain = clamp((Pf - bf) / 25, -0.5, 1.6);
        v += p * 0.03 * gain;
        if (c.style === 'direct' || counter) v += p * (counter ? 0.05 : 0.03) * gain;
        if (c.style === 'contre' && !counter && len > 28) v -= 0.01;
        if (Pf > -15) { if (c.larg === 'couloirs' && Math.abs(Pl) > 16) v *= 1.4; if (c.larg === 'axe' && Math.abs(Pl) < 14 && Pf > 0) v *= 1.22; }
        if (R.role === 'G') v *= pres < 3 && bf < -25 ? 0.9 : 0.35;
        if (through) v *= 1.3;
        if (!/throw|goalkick|corner/.test(P.fromRestart || '') && isOff(T, R) && Math.random() < 0.6) v = Math.min(v, 0) - 0.02; // le porteur voit le hors-jeu… pas toujours
        opts.push({ k: 'pass', v: v, R: R, P: { x: Px, z: Pz }, lofted: lofted, through: through, len: len, p: p });
      });
      // centrer
      if (bf > 22 && Math.abs(bl) > 13) {
        var inBox = T.players.filter(function (r) { return r !== P && fr(T, r.x) > 29 && Math.abs(r.z) < 17; });
        if (inBox.length) {
          var tgt = pick(inBox), pc = clamp(0.3 + 0.1 * inBox.length, 0.3, 0.7), vc = pc * 0.16 * (c.larg === 'couloirs' ? 1.3 : 1);
          opts.push({ k: 'pass', v: vc, R: tgt, P: { x: (HL - rnd(7, 12)) * T.dir, z: rnd(-5, 5) }, lofted: true, cross: true, len: 25, p: pc });
        }
      }
      // conduire le ballon
      var gdir = Math.atan2(-P.z * 0.6, T.dir * 30), bestD = null;
      [-0.7, -0.35, 0, 0.35, 0.7].forEach(function (a) {
        var an = gdir + a, ex = P.x + Math.cos(an) * 6, ez = P.z + Math.sin(an) * 6;
        if (Math.abs(ez) > HW - 1.5 || Math.abs(ex) > HL - 1) return;
        var sp = 1e9; O.players.forEach(function (o) { sp = Math.min(sp, hyp(o.x - ex, o.z - ez)); });
        var v = threat(fr(T, ex), ez * T.dir) * clamp(sp / 6, 0.12, 1) * 1.0 + 0.008 * clamp(sp / 6, 0, 1) * clamp(Math.cos(a) , 0, 1);
        if (pres < 1.6) v *= 0.6; if (c.style === 'possession') v *= 0.9; if (gk) v *= 0.1; if (bf > 20 && sp > 2.5) v *= 1.35;
        if (!bestD || v > bestD.v) bestD = { k: 'drib', v: v, a: an };
      });
      if (bestD) opts.push(bestD);
      // dégager sous pression près de son but
      if (bf < -30 && pres < 3) opts.push({ k: 'clear', v: 0.03 });
      if (!opts.length) return;
      var temp = 0.012, mx = -1e9; opts.forEach(function (o) { mx = Math.max(mx, o.v); });
      var sum = 0; opts.forEach(function (o) { o.w = Math.exp((o.v - mx) / temp); sum += o.w; });
      var r = Math.random() * sum, ch = opts[0]; for (var i = 0; i < opts.length; i++) { r -= opts[i].w; if (r <= 0) { ch = opts[i]; break; } }
      if (ch.k === 'drib') { P.fromRestart = null; P.drib = ch.a; P.dec = rnd(0.3, 0.6); return; }
      if (ch.k === 'shot') { startKick(P, { type: 'shot', xg: ch.xg }); return; }
      if (ch.k === 'clear') { startKick(P, { type: 'pass', R: null, P: { x: P.x + T.dir * rnd(35, 50), z: P.z * 0.5 + rnd(-12, 12) }, lofted: true, clear: true }); return; }
      startKick(P, { type: 'pass', R: ch.R, P: ch.P, lofted: ch.lofted, through: ch.through, cross: ch.cross });
    }
    function startKick(P, k) {
      var big = k.type === 'shot' || k.lofted;
      P.act = P.role === 'G' && k.type === 'pass' && P.hold > 0 ? 'throw' : big ? 'kick' : 'pass'; P.actT = 0; P.actDur = big ? 0.5 : 0.36; P.pend = k;
      if (P.act === 'throw') { P.act = 'kick'; }
      var aim = k.type === 'shot' ? { x: HL * P.T.dir, z: 0 } : k.P; P.yawTo = Math.atan2(aim.x - P.x, aim.z - P.z);
    }
    function release(P) {
      var k = P.pend, T = P.T; P.pend = null; if (ball.owner !== P) return;
      if (k.type === 'shot') P.fromRestart = null;
      ball.owner = null; ball.last = P; P.noTouch = 0.35; P.hold = 0;
      var bf = fr(T, P.x), bl = P.z * T.dir, pres = nearestOpp(P).d;
      if (k.type === 'shot') {
        var xg = k.xg, r = Math.random(), out = r < xg ? 'goal' : r < xg + (1 - xg) * 0.42 ? 'save' : 'miss';
        var gx = HL * T.dir, tz, ty;
        if (out === 'goal') { tz = (Math.random() < 0.5 ? -1 : 1) * rnd(1.6, 3.3); ty = rnd(0.25, 2.1); }
        else if (out === 'save') { var gk = opp(T).players[0]; tz = clamp(gk.z + rnd(-2.6, 2.6), -3.2, 3.2); ty = rnd(0.3, 1.9); }
        else { if (Math.random() < 0.45) { tz = rnd(-3, 3); ty = rnd(2.7, 4.2); } else { tz = (Math.random() < 0.5 ? -1 : 1) * rnd(4.0, 7.5); ty = rnd(0.2, 1.8); } }
        tz *= 1; var dx = gx - ball.x, dz = tz - ball.z, d = hyp(dx, dz), v = clamp(21 + (d < 14 ? 4 : 0) + rnd(-2, 3), 18, 29), tt = d / v;
        ball.vx = dx / tt; ball.vz = dz / tt; ball.vy = (ty - BR + 0.5 * G * tt * tt) / tt; ball.y = BR + 0.05;
        ball.shot = { T: T, by: P, out: out, xg: xg, tz: tz, ty: ty, arrive: E.t + tt, f: bf, l: bl, min: E.minuteOf(), keeperDone: false };
        ball.flight = null;
        var s = T.st; s.shots++; s.xg += xg; if (out !== 'miss') s.onT++; P.s.sh++; if (P.fromBehind) P.s.shB++;
        var sg = seg(); sg.shots[T.id]++; sg.xg[T.id] += xg;
        var sh = { f: bf, l: bl, xg: xg, out: out, min: E.minuteOf(), by: P.name, num: P.num, counter: E.t - (T.recAt || -99) < 10 && (T.recF || 0) < 0, high: E.t - (T.recAt || -99) < 10 && (T.recF || -1) > 0, cross: !!P.fromCross, behind: !!P.fromBehind };
        s.shotList.push(sh); if (sh.counter) s.counterShots++; if (sh.high) s.highRecShots++; if (sh.cross) s.crossShots++; if (sh.behind) s.behindShots++;
        // le gardien adverse plonge (ou se couche) au bon moment
        var G0 = opp(T).players[0], side = (tz - G0.z) * (G0.T.dir > 0 ? -1 : 1) >= 0 ? 1 : -1;
        G0.diveAt = E.t + Math.max(0.05, tt - 0.42); G0.diveZ = out === 'goal' ? G0.z + (tz - G0.z) * 0.55 : tz; G0.diveY = ty; G0.diveSide = side; G0.diveOut = out;
        emit('shot', { team: T.id, by: P, xg: xg, out: out });
        P.fromCross = P.fromBehind = false;
        return;
      }
      var Px = k.P.x, Pz = k.P.z, dx = Px - ball.x, dz = Pz - ball.z, len = hyp(dx, dz) || 1;
      var err = (0.025 + clamp((3 - pres) / 3, 0, 1) * 0.05 + len / 900) * (k.clear ? 2.5 : 1), a = Math.atan2(dz, dx) + (Math.random() - 0.5) * 2 * err, lenE = len * (1 + (Math.random() - 0.5) * err * 1.2);
      if (k.lofted) {
        var tt2 = clamp(lenE / 19, 1.0, 2.7); ball.vx = Math.cos(a) * lenE / tt2; ball.vz = Math.sin(a) * lenE / tt2; ball.vy = G * tt2 / 2 * (k.cross ? 0.92 : 1); ball.y = BR + 0.05;
      } else {
        var vEnd = 11 + lenE * 0.15, v0 = Math.min(27, Math.sqrt(vEnd * vEnd + 2 * 2.2 * lenE)); ball.vx = Math.cos(a) * v0; ball.vz = Math.sin(a) * v0; ball.vy = 0;
      }
      var exempt = P.fromRestart === 'throw' || P.fromRestart === 'goalkick' || P.fromRestart === 'corner'; P.fromRestart = null; // pas de hors-jeu sur touche, six mètres ou corner
      var offAt = !exempt && k.R && !k.clear && isOff(T, k.R) ? { x: k.R.x, z: k.R.z } : null;
      ball.flight = { off: offAt, T: T, from: P, to: k.R, clear: !!k.clear, P: { x: Px, z: Pz }, t0: E.t, through: k.through, cross: k.cross, lofted: k.lofted, fwd: fr(T, Px) - fr(T, P.x) > 8 };
      E.teams.forEach(function (TT) { TT.players.forEach(function (p) { p.tried = null; }); });
      var s = T.st; s.passA++; if (!k.clear) P.s.pa++; if (k.lofted && !k.cross) s.longA++; if (k.cross) s.cross++;
      T.seq = (T.seq || 0) + 1;
      emit(k.cross ? 'cross' : k.clear ? 'clear' : k.through ? 'through' : k.lofted ? 'long' : 'pass', { team: T.id, by: P, to: k.R });
      if (k.through) { var Ot = opp(T); Ot.lastBehindAt = E.t; }
    }
    function gainBall(P, how) {
      var T = P.T, prev = ball.last, prevT = prev && prev.T, fl = ball.flight;
      ball.owner = P; ball.vx = ball.vy = ball.vz = 0; ball.y = BR; ball.shot = null;
      P.dec = rnd(0.12, 0.38) * (T.cons.style === 'possession' ? 0.85 : 1); P.recvAt = E.t; P.drib = null; P.runT = 0;
      if (how !== 'restart') { P.s.tou++; if (fr(T, P.x) > 17.5) P.s.hi++; }
      if (fl && fl.T === T && fl.from && fl.from.s && fl.from !== P && !fl.clear) fl.from.s.pc++;
      if (fl && fl.T === T && fl.to) { T.st.passC++; if (fl.lofted && !fl.cross) T.st.longC++; if (fl.fwd) T.st.passFwd++; if (fl.cross) P.fromCross = true; if (fl.through) { P.fromBehind = true; T.st.behind++; } }
      else if (fl && fl.T === T) { T.st.passC++; }
      if (prevT && prevT !== T && how !== 'restart') {
        // récupération
        var f = fr(T, P.x); T.st.rec.push({ f: f, l: P.z * T.dir, t: E.t, how: how, min: E.minuteOf() });
        T.recAt = E.t; T.recF = f; prevT.lostAt = E.t; P.s.rec++; if (how === 'tackle') P.s.tk++;
        if (T.cons.style === 'contre' || T.cons.style === 'direct') { if (f < 10) T.counterUntil = E.t + 7; }
        if (T.id === 0 && f > 0) seg().highRec++;
        if (prevT.seq) prevT.st.seqLen.push(prevT.seq); prevT.seq = 0;
        emit('rec', { team: T.id, by: P, how: how, f: f });
      }
      var cx = clamp(Math.floor((fr(T, P.x) + HL) / 105 * 12), 0, 11), cz = clamp(Math.floor((P.z * T.dir + HW) / 68 * 8), 0, 7); T.st.heat[cz * 12 + cx] += 1;
      ball.flight = null; ball.last = P; E.poss = T;
    }

    /* ----- coups de pied arrêtés ----- */
    function setRestart(type, T, x, z, o) {
      E.state = 'restart'; E.stT = 0; ball.owner = null; ball.flight = null; ball.shot = null; ball.vx = ball.vy = ball.vz = 0;
      var p = { x: clamp(x, -HL, HL), z: clamp(z, -HW, HW) };
      if (type === 'goalkick') { p.x = -(HL - 5.5) * T.dir; p.z = z > 0 ? 4 : -4; }
      if (type === 'corner') { p.x = Math.sign(x) * (HL - 0.3); p.z = Math.sign(z || 1) * (HW - 0.3); }
      if (type === 'throw') { p.z = Math.sign(z) * (HW - 0.2); }
      if (type === 'penalty') { p.x = (HL - 11) * T.dir; p.z = 0; }
      if (type === 'freekick') { p.x = clamp(x, -HL + 1, HL - 1); p.z = clamp(z, -HW + 1, HW - 1); }
      ball.x = p.x; ball.z = p.z; ball.y = BR; E.poss = T;
      E.teams.forEach(function (TT) { TT.players.forEach(function (q) { q.runT = 0; q.pend = null; q.fromRestart = null; }); });
      var taker = type === 'goalkick' ? T.players[0] : type === 'penalty' ? (T.players.filter(function (q) { return q.role === 'A'; })[0] || T.players[10]) : T.players.filter(function (q) { return q.role !== 'G'; }).sort(function (a, b) { return hyp(a.x - p.x, a.z - p.z) - hyp(b.x - p.x, b.z - p.z); })[0];
      E.restart = { type: type, T: T, taker: taker, x: p.x, z: p.z, ind: !!(o && o.ind) };
      if (type === 'corner') T.st.corners = (T.st.corners || 0) + 1;
      emit(type, { team: T.id });
    }
    function restartTargets() {
      var R = E.restart; if (!R) return;
      R.taker.tx = R.x - (R.type === 'throw' ? 0 : R.T.dir * 0.6); R.taker.tz = R.z + (R.type === 'throw' ? Math.sign(R.z) * 0.4 : 0); R.taker.urg = 6;
      if (R.type === 'freekick' || R.type === 'corner') { // adversaires à 9,15 m ; mur sur un coup franc proche du but
        var O9 = opp(R.T), gx = HL * R.T.dir, ux = gx - R.x, uz = -R.z, ul = hyp(ux, uz) || 1, wall = R.type === 'freekick' && fr(R.T, R.x) > HL - 34 && Math.abs(R.z) < 24 ? 4 : 0, wi = 0;
        O9.players.forEach(function (p) {
          if (p.role === 'G') return;
          if (wi < wall) { var off = (wi - (wall - 1) / 2) * 0.62; p.tx = R.x + ux / ul * 9.4 - uz / ul * off; p.tz = R.z + uz / ul * 9.4 + ux / ul * off; p.urg = 5; wi++; return; }
          var dd = hyp(p.tx - R.x, p.tz - R.z); if (dd < 9.4) { var vx = (p.tx - R.x) || ux, vz = (p.tz - R.z) || uz, vl = hyp(vx, vz) || 1; p.tx = R.x + vx / vl * 9.6; p.tz = R.z + vz / vl * 9.6; var cl = inPitch(p.tx, p.tz); p.tx = cl.x; p.tz = cl.z; }
        });
      }
      if (R.type === 'penalty') { // tous hors de la surface, derrière le point ; le gardien sur sa ligne
        var sg = R.T.dir; E.all.forEach(function (p, i) { if (p === R.taker) return; if (p.role === 'G' && p.T !== R.T) { p.tx = sg * (HL - 0.2); p.tz = 0; p.urg = 3; return; } if (p.role === 'G') return; p.tx = sg * (HL - rnd(18.5, 24)); p.tz = ((i % 11) - 5) * 3.2; p.urg = 5; });
      }
      if (R.type === 'corner') {
        var sgn = Math.sign(R.x), atk = R.T.players.filter(function (p) { return p !== R.taker && p.role !== 'G'; }).sort(function (a, b) { return b.dd - a.dd; });
        var spots = [[6, -2], [8, 2.5], [11, 0], [5.5, 4], [13, -5], [10, -6]];
        atk.slice(0, 6).forEach(function (p, i) { p.tx = sgn * (HL - spots[i][0]); p.tz = spots[i][1]; p.urg = 5; });
        var D = opp(R.T).players.filter(function (p) { return p.role !== 'G'; });
        D.forEach(function (p, i) { if (i < 7) { var s = spots[i % 6]; p.tx = sgn * (HL - s[0] + 0.8); p.tz = s[1] + 0.6; p.urg = 5; } });
      }
    }

    /* ----- boucle ----- */
    function moveAll(dt) {
      var list = E.all.concat([REF]);
      for (var i = 0; i < list.length; i++) {
        var P = list[i], dx = P.tx - P.x, dz = P.tz - P.z, d = hyp(dx, dz), vmax = P.urg || 4;
        if (P.act === 'kick' || P.act === 'pass' || P.act === 'tackle' || P.act === 'head') vmax = Math.min(vmax, P.act === 'tackle' ? 4 : 1.6);
        if (P.act === 'dive') vmax = 0;
        var want = d < 0.25 ? 0 : Math.min(vmax, Math.sqrt(2 * 5 * d) * 0.95), wx = d > 0.01 ? dx / d * want : 0, wz = d > 0.01 ? dz / d * want : 0;
        var ax = wx - P.vx, az = wz - P.vz, am = hyp(ax, az), lim = (want > P.spd ? 6.5 : 10) * dt;
        if (am > lim) { ax *= lim / am; az *= lim / am; }
        P.vx += ax; P.vz += az;
        // éviter de se marcher dessus
        for (var j = 0; j < list.length; j++) { var Q = list[j]; if (Q === P) continue; var ex = P.x - Q.x, ez = P.z - Q.z, ed = ex * ex + ez * ez; if (ed < 1.1 && ed > 1e-4) { var k = (1.05 - Math.sqrt(ed)) * 2.2 * dt; P.x += ex * k; P.z += ez * k; } }
        P.x += P.vx * dt; P.z += P.vz * dt; P.spd = hyp(P.vx, P.vz);
        if (!P.ref) { P.x = clamp(P.x, -HL - 3, HL + 3); P.z = clamp(P.z, -HW - 3, HW + 3); }
        // orientation : dans le sens de la course quand on court, vers le ballon sinon
        var face = P.yawTo != null && (P.act === 'kick' || P.act === 'pass') ? P.yawTo : P.spd > 1.6 ? Math.atan2(P.vx, P.vz) : Math.atan2(ball.x - P.x, ball.z - P.z);
        var dy = Math.atan2(Math.sin(face - P.yaw), Math.cos(face - P.yaw)); P.yaw += clamp(dy, -9 * dt, 9 * dt);
        // foulée : environ 1,3 cycle/s au trot, 1,9 au sprint
        P.phase = (P.phase + dt * (P.spd > 0.3 ? 0.9 + P.spd * 0.125 : 0.25) * Math.PI * 2) % (Math.PI * 2);
        if (P.act) { P.actT += dt; if (P.actT >= P.actDur) { P.act = null; P.yawTo = null; } }
        if (P.noTouch > 0) P.noTouch -= dt; if (P.cool > 0) P.cool -= dt; if (P.runT > 0) P.runT -= dt;
        P.pressing = false;
      }
    }
    function refTarget() { var sx = ball.x > 0 ? -1 : 1; REF.tx = clamp(ball.x + sx * 9, -40, 40); REF.tz = clamp(ball.z * 0.5 - 9, -HW + 4, HW - 6); REF.urg = 5.5; }
    function ballPhysics(dt) {
      var o = ball.owner;
      if (o) {
        // ballon au pied : poussé un peu devant à chaque foulée
        var fx = Math.sin(o.yaw), fz = Math.cos(o.yaw), reach = 0.42 + (o.spd > 2 ? 0.35 + 0.3 * Math.max(0, Math.sin(o.phase)) : 0);
        if (o.hold > 0) { ball.x = o.x + fx * 0.3; ball.z = o.z + fz * 0.3; ball.y = 1.0; }
        else { ball.x = o.x + fx * reach; ball.z = o.z + fz * reach; ball.y = BR; }
        ball.spin += o.spd * dt / BR; return;
      }
      if (ball.y > BR + 0.001 || ball.vy > 0) {
        ball.vy -= G * dt; ball.x += ball.vx * dt; ball.y += ball.vy * dt; ball.z += ball.vz * dt;
        ball.vx *= 1 - 0.05 * dt; ball.vz *= 1 - 0.05 * dt;
        if (ball.y <= BR) { ball.y = BR; if (ball.vy < -1.8) { ball.vy = -ball.vy * 0.45; ball.vx *= 0.72; ball.vz *= 0.72; } else ball.vy = 0; }
      } else {
        var s = hyp(ball.vx, ball.vz); if (s > 0.01) { var ns = Math.max(0, s - (2.2 + 0.03 * s) * dt); ball.vx *= ns / s; ball.vz *= ns / s; }
        ball.x += ball.vx * dt; ball.z += ball.vz * dt;
      }
      ball.spin += hyp(ball.vx, ball.vz) * dt / BR;
    }
    function tryControl(dt) {
      if (ball.owner || E.state !== 'play') return;
      var bs = hyp(ball.vx, ball.vz), fl = ball.flight, best = null, bd = 1e9;
      // un tir en route : seul le gardien (ou personne) le touche
      if (ball.shot) return keeperVsShot();
      if (fl && (E.t - fl.t0 > 4.5 || (bs < 2.5 && ball.y < 0.4))) { ball.flight = fl = null; }
      for (var i = 0; i < E.all.length; i++) {
        var P = E.all[i]; if (P.noTouch > 0 || P.act === 'dive' || (fl && P.tried === fl)) continue;
        var gkHands = P.role === 'G' && fr(P.T, ball.x) < -36 && Math.abs(ball.z) < 20, reach = gkHands ? 1.6 : 1.0, maxY = gkHands ? 2.5 : 1.95;
        var d = hyp(P.x - ball.x, P.z - ball.z); if (d > reach || ball.y > maxY) continue;
        if (d < bd) { bd = d; best = P; }
      }
      if (!best) return;
      if (fl && fl.off && fl.to === best && fl.T === best.T) { offside(fl, best); return; }
      var mine = fl && fl.T === best.T, intended = fl && fl.to === best;
      var pc = !fl ? 0.95 : intended ? 0.97 : mine ? 0.85 : clamp(1.15 - bs / 20, 0.3, 0.9) * (ball.y > 1.2 ? 0.7 : 1);
      if (best.role === 'G' && fr(best.T, ball.x) < -36) pc = Math.max(pc, 0.92);
      if (Math.random() < pc) {
        if (ball.y > 1.15 && best.role !== 'G') {
          // jeu de tête : reprise immédiate dans la surface, sinon déviation
          best.act = 'head'; best.actT = 0; best.actDur = 0.55;
          if (fr(best.T, best.x) > 38 && Math.abs(best.z) < 12 && best.T === (fl && fl.T)) { gainBall(best, 'head'); var xg = E.xG(fr(best.T, best.x), best.z * best.T.dir) * 0.55; ball.owner = best; best.pend = { type: 'shot', xg: xg }; best.fromCross = !!(fl && fl.cross); release(best); best.act = 'head'; return; }
          gainBall(best, 'head'); ball.owner = null; var a = best.yaw + rnd(-0.5, 0.5); ball.vx = Math.sin(a) * 9; ball.vz = Math.cos(a) * 9; ball.vy = 2.5; ball.last = best; best.noTouch = 0.4;
          ball.flight = null; E.poss = best.T; return;
        }
        gainBall(best, fl && fl.T !== best.T ? 'intercept' : 'loose');
        if (best.role === 'G' && fr(best.T, best.x) < -36) { best.hold = 1.4; best.act = 'catch'; best.actT = 0; best.actDur = 0.5; }
      } else best.tried = fl;
    }
    function keeperVsShot() {
      var S = ball.shot, G0 = opp(S.T).players[0];
      if (!S.keeperDone && E.t >= G0.diveAt && G0.act !== 'dive') {
        var dz = Math.abs(S.tz - G0.z);
        if (S.out === 'miss' && Math.abs(S.tz) > GW + 0.5) { S.keeperDone = true; }
        else if (dz < 0.7 && S.ty < 1.9) { G0.act = 'catch'; G0.actT = 0; G0.actDur = 0.7; S.keeperDone = true; }
        else { G0.act = 'dive'; G0.actT = 0; G0.actDur = 1.25; G0.actSide = G0.diveSide; G0.diveFrom = G0.z; G0.diveHigh = S.ty > 1.4; S.keeperDone = true; }
      }
      if (S.out === 'save' && Math.abs(ball.x) > HL - 1.4 && Math.sign(ball.x) === S.T.dir) {
        ball.shot = null; ball.last = G0; G0.T.st.saves = (G0.T.st.saves || 0) + 1;
        if (Math.random() < 0.45 && S.ty < 1.7) { gainBall(G0, 'save'); G0.hold = 1.6; emit('save', { team: G0.T.id, by: G0, catch: true, shooter: S.by }); }
        else { ball.vx = -ball.vx * 0.25 + rnd(-2, 2); ball.vz = (Math.random() < 0.5 ? -1 : 1) * rnd(5, 9); ball.vy = rnd(1, 4); ball.x = Math.sign(ball.x) * (HL - 1.5); E.poss = G0.T; emit('save', { team: G0.T.id, by: G0, shooter: S.by }); }
      }
    }
    function tackles(dt) {
      var o = ball.owner; if (!o || E.state !== 'play' || o.hold > 0) return;
      var D = opp(o.T);
      D.players.forEach(function (P) {
        if (E.state !== 'play' || ball.owner !== o) return;
        if (P.cool > 0 || P.role === 'G' && fr(D, o.x) > -38) return;
        var d = hyp(P.x - o.x, P.z - o.z); if (d > 1.35) return;
        var c = D.cons, rate = 1.6 * (c.press === 'haut' ? 1.2 : c.press === 'bas' ? 0.85 : 1) * (P.pressing ? 1 : 0.7) * (E.t - o.recvAt < 0.35 ? 1.5 : 1);
        if (Math.random() < 1 - Math.exp(-rate * dt)) {
          P.act = 'tackle'; P.actT = 0; P.actDur = 0.55; D.st.tack++;
          // faute ? plus probable par derrière, sur un pressing haut, moins quand on est déjà averti
          var behind = (Math.sin(o.yaw) * (P.x - o.x) + Math.cos(o.yaw) * (P.z - o.z)) / Math.max(0.1, d) < -0.35;
          var pf = (behind ? 0.45 : 0.2) * (c.press === 'haut' ? 1.25 : 1) * (P.yellow ? 0.45 : 1);
          if (Math.random() < pf) { foul(P, o, behind); return; }
          if (Math.random() < 0.6) { D.st.tackW++; gainBall(P, 'tackle'); o.noTouch = 0.6; }
          else { ball.owner = null; ball.last = P; var a = Math.atan2(P.vx || (o.x - P.x), P.vz || (o.z - P.z)) + rnd(-1, 1); ball.vx = Math.sin(a) * 6; ball.vz = Math.cos(a) * 6; o.noTouch = 0.5; P.noTouch = 0.2; E.poss = null; }
        }
        if (P.act !== 'tackle' && d < 1.0 && Math.random() < dt * 2) { P.cool = 1.0; }
      });
    }
    function whistle(type, T, x, z, o) { setRestart(type, T, x, z, o); }
    function offside(fl, R) {
      var T = R.T; T.st.offs++; R.s.off++; ball.flight = null; ball.vx = ball.vy = ball.vz = 0;
      E.log.push({ min: E.minuteOf(), type: 'off', team: T.id, by: R.name });
      emit('offside', { team: T.id, by: R, from: fl.from });
      whistle('freekick', opp(T), fl.off.x, fl.off.z, { ind: true }); // coup franc indirect à l'endroit du hors-jeu
    }
    function foul(P, o, behind) {
      var D = P.T, T = o.T; D.st.fouls++; P.s.fl++; o.noTouch = 0; P.cool = 1.2;
      var f = fr(T, o.x), inBox = f > HL - 16.5 && Math.abs(o.z) < 20.16, chance = f > 20 && Math.abs(o.z) < 22 && E.t < T.counterUntil;
      var card = !P.yellow && Math.random() < (behind ? 0.35 : chance ? 0.4 : 0.07);
      emit('foul', { team: T.id, by: P, on: o, box: inBox });
      if (card) { P.yellow = true; D.st.yel++; E.log.push({ min: E.minuteOf(), type: 'card', team: D.id, by: P.name }); emit('card', { team: D.id, by: P }); }
      if (inBox) { T.st.pens++; E.log.push({ min: E.minuteOf(), type: 'pen', team: T.id, by: o.name }); whistle('penalty', T, o.x, o.z); }
      else whistle('freekick', T, o.x, o.z, { ind: false });
    }
    function checkOut() {
      if (ball.owner) return;
      if (Math.abs(ball.x) > HL + BR) {
        var sgn = Math.sign(ball.x), atkT = E.teams.filter(function (T) { return T.dir === sgn; })[0], defT = opp(atkT);
        if (Math.abs(ball.z) < GW - BR && ball.y < GH - BR) return goal(atkT);
        if (ball.shot) { ball.shot = null; }
        var lt = ball.last ? ball.last.T : atkT;
        if (lt === atkT) setRestart('goalkick', defT, ball.x, ball.z); else setRestart('corner', atkT, ball.x, ball.z);
        return;
      }
      if (Math.abs(ball.z) > HW + BR) { var lt2 = ball.last ? ball.last.T : H; setRestart('throw', opp(lt2), ball.x, ball.z); }
    }
    function goal(T) {
      E.score[T.id]++; T.st.goals++; seg().goals[T.id]++;
      var S = ball.shot, scorer = S ? S.by : ball.last && ball.last.T === T ? ball.last : T.players[10];
      if (scorer.s) scorer.s.g++;
      E.state = 'goal'; E.stT = 0; E.scorer = scorer; E.kickTeam = opp(T); ball.shot = null; ball.flight = null;
      E.log.push({ min: E.minuteOf(), type: 'goal', team: T.id, by: scorer.name, num: scorer.num, xg: S ? S.xg : 0 });
      var g = emit('goal', { team: T.id, by: scorer, score: E.score.slice() });
      // célébration : le buteur file vers le poteau de corner, les partenaires le rejoignent
      scorer.celebrate = true;
      return g;
    }
    function play(dt) {
      var o = ball.owner;
      // le porteur : passe ou frappe en cours, sinon décision
      if (o) {
        if (o.pend) { if (o.actT >= o.actDur * 0.5) release(o); }
        else if (o.hold > 0) { o.hold -= dt; o.tx = o.x; o.tz = o.z; if (o.hold <= 0 && !E.hold) { o.dec = 0; decide(o); } else if (o.hold <= 0) o.hold = 0.1; }
        else {
          o.dec -= dt;
          if (o.dec <= 0) decide(o);
          if (o.drib != null && ball.owner === o && !o.pend) { o.tx = o.x + Math.cos(o.drib) * 5; o.tz = o.z + Math.sin(o.drib) * 5; var cl = inPitch(o.tx, o.tz); o.tx = cl.x; o.tz = cl.z; o.urg = o.pace * 0.82; }
          else if (!o.pend) { o.tx = o.x; o.tz = o.z; }
        }
        // appels en profondeur
        var T = o.T, rate = { possession: 0.25, equilibre: 0.5, direct: 0.85, contre: 0.75 }[T.cons.style] * (E.t < T.counterUntil ? 2 : 1);
        if (fr(T, o.x) > -28) T.players.forEach(function (r) { if (r === o || r.runT > 0 || r.role === 'G') return; var m = RUN[r.ins] || 0; if (m && Math.random() < rate * m * dt * 0.5) { r.runT = 2.6; r.s.run++; } });
      }
    }
    function sample(dt) {
      if (E.state !== 'play' && E.state !== 'restart') return;
      if (E.poss) { E.poss.st.possT += dt; seg().possT[E.poss.id] += dt; }
      E.teams.forEach(function (T) {
        if (E.poss === T) return; var Ds = T.players.filter(function (p) { return p.role === 'D'; }), m = 0; Ds.forEach(function (p) { m += fr(T, p.x); }); T.st.lineSum += (m / Ds.length + HL) * dt; T.st.lineN += dt;
      });
      // entrée dans le dernier tiers
      var o = ball.owner; if (o) { var f = fr(o.T, o.x); if (f > 17.5 && (o.T.lastF == null || o.T.lastF <= 17.5)) { var l = o.z * o.T.dir; o.T.st.ent[l < -11 ? 0 : l > 11 ? 2 : 1]++; } o.T.lastF = f; }
    }
    E.step = function (dt) {
      if (E.state === 'half' || E.state === 'end') return;
      E.t += dt; E.stT += dt;
      if (E.state === 'kickoff') {
        computeKickoffTargets(); moveAll(dt); ballPhysics(dt);
        if (E.stT > 1.2 && !E.hold) { E.state = 'play'; E.stT = 0; var tk = E.kickTaker; gainBall(tk, 'restart'); tk.pend = { type: 'pass', R: E.kickMate, P: { x: E.kickMate.x, z: E.kickMate.z } }; tk.act = 'pass'; tk.actT = 0; tk.actDur = 0.36; tk.yawTo = Math.atan2(E.kickMate.x - tk.x, E.kickMate.z - tk.z); emit('kickoff', { team: tk.T.id }); }
      } else if (E.state === 'restart') {
        computeTargets(dt); restartTargets(); refTarget(); moveAll(dt);
        var R = E.restart, tk2 = R.taker;
        if (E.stT > 1.0 && !E.hold && hyp(tk2.x - R.x, tk2.z - R.z) < 1.3) {
          E.state = 'play'; E.stT = 0; tk2.x = R.x - (R.type === 'throw' ? 0 : R.T.dir * 0.5); tk2.z = R.z; gainBall(tk2, 'restart'); E.restart = null;
          if (R.type === 'corner') { tk2.fromRestart = 'corner'; var box = R.T.players.filter(function (p) { return p !== tk2 && fr(R.T, p.x) > 38; }); var tg = box.length ? pick(box) : R.T.players[10]; startKick(tk2, { type: 'pass', R: tg, P: { x: tg.tx, z: tg.tz }, lofted: true, cross: true }); }
          else if (R.type === 'goalkick') { tk2.fromRestart = 'goalkick'; tk2.hold = 0; tk2.dec = 0; decide(tk2); }
          else if (R.type === 'penalty') { startKick(tk2, { type: 'shot', xg: 0.76, pen: true }); }
          else if (R.type === 'freekick' && !R.ind && fr(R.T, R.x) > HL - 32 && Math.abs(R.z) < 20 && Math.random() < 0.7) { var dg = hyp(HL - fr(R.T, R.x), R.z); startKick(tk2, { type: 'shot', xg: clamp(0.13 - dg / 300, 0.04, 0.11), fk: true }); }
          else { tk2.fromRestart = R.type; tk2.dec = 0.15; }
        }
      } else if (E.state === 'goal') {
        var sc = E.scorer, sgn = sc.T.dir;
        sc.tx = sgn * (HL - 2); sc.tz = (sc.z >= 0 ? 1 : -1) * (HW - 3); sc.urg = 6.5; if (!sc.act || sc.act === 'celebrate') { sc.act = 'celebrate'; sc.actT = Math.min(sc.actT, 0.5); sc.actDur = 9; }
        sc.T.players.forEach(function (p) { if (p !== sc && p.role !== 'G') { p.tx = sc.x - sgn * 2.5 + (p.i % 3 - 1) * 1.6; p.tz = sc.z - Math.sign(sc.tz) * (1 + p.i % 4); p.urg = hyp(p.x - sc.x, p.z - sc.z) < 25 ? 5 : 2; } else if (p.role === 'G') { p.urg = 2; } });
        opp(sc.T).players.forEach(function (p) { p.urg = 1.6; p.tx = p.x; p.tz = p.z; });
        ballPhysics(dt); if (Math.abs(ball.x) > HL + 1.6) { ball.x = Math.sign(ball.x) * (HL + 1.6); ball.vx = 0; } if (Math.abs(ball.x) > HL) { ball.vz *= 0.9; }
        moveAll(dt);
        if (E.stT > 3.2) { E.state = 'reset'; E.stT = 0; sc.act = null; sc.celebrate = false; }
      } else if (E.state === 'reset') {
        computeKickoffTargets(); E.all.forEach(function (p) { p.urg = 4.5; }); moveAll(dt);
        if (E.stT > 2.2 && !E.hold) { kickoffPlace(true); E.state = 'kickoff'; E.stT = 0; }
      } else {
        computeTargets(dt); refTarget(); play(dt); moveAll(dt); ballPhysics(dt); tackles(dt); tryControl(dt); checkOut();
        if (ball.owner == null && !ball.flight && !ball.shot && hyp(ball.vx, ball.vz) < 0.3) E.poss = E.poss; // inchangé
      }
      sample(dt);
      // fin de mi-temps / de match (on laisse finir une frappe en cours)
      var ht = E.dur / 2;
      if (E.half === 1 && E.t >= ht && !ball.shot && E.state !== 'goal') { E.state = 'half'; emit('half', {}); }
      else if (E.half === 2 && E.t >= E.dur && !ball.shot && E.state !== 'goal') { E.state = 'end'; emit('end', {}); }
    };
    function computeKickoffTargets() {
      // pendant le retour au rond central : chacun revient à sa place de coup d'envoi
      var saveT = E.t; E.teams.forEach(function (T) { T.players.forEach(function (P) { var f = P.role === 'G' ? -50 : Math.min(-34 + P.dd * 28, -1.2), l = P.role === 'G' ? 0 : P.w * 26; P.tx = f * T.dir; P.tz = l * T.dir; P.urg = 4; }); });
      var K = E.kickTeam; if (E.kickTaker && E.kickTaker.T === K) { E.kickTaker.tx = -0.4 * K.dir; E.kickTaker.tz = 0.3; E.kickMate.tx = -9 * K.dir; E.kickMate.tz = -4; }
      refTarget(); REF.tx = -6; REF.tz = -12;
    }
    E.secondHalf = function () {
      E.half = 2; E.teams.forEach(function (T) { T.dir = -T.dir; T.lastF = null; }); E.kickTeam = A; kickoffPlace(true); E.state = 'kickoff'; E.stT = 0; E.t = Math.max(E.t, E.dur / 2);
    };
    E.setIns = function (i, key) {
      var P = H.players[i]; if (!P || !INS_BY[key] || P.insSel === key) return;
      P.insSel = key; E.log.push({ min: E.minuteOf(), type: 'ins', team: 0, i: i, key: key });
    };
    E.setCons = function (cons) {
      var sg = seg(); sg.to = E.t; H.cons = Object.assign({}, H.cons, cons);
      E.segs.push({ from: E.t, cons: Object.assign({}, H.cons), possT: [0, 0], shots: [0, 0], xg: [0, 0], goals: [0, 0], highRec: 0 });
      E.log.push({ min: E.minuteOf(), type: 'cons', team: 0, cons: Object.assign({}, cons) });
      emit('cons', { cons: cons });
    };
    return E;
  }

  /* =====================================================================
     L'ANALYSE DES CHOIX (après le coup de sifflet final)
     ===================================================================== */
  function analyse(E) {
    var H = E.teams[0], A = E.teams[1], h = H.st, a = A.st, tot = h.possT + a.possT || 1, c = E.segs[0].cons;
    var poss = Math.round(h.possT / tot * 100), line = h.lineN ? h.lineSum / h.lineN : 30, lineA = a.lineN ? a.lineSum / a.lineN : 30;
    var high = h.rec.filter(function (r) { return r.f > 0; }).length, mid = h.rec.filter(function (r) { return r.f > -17.5 && r.f <= 0; }).length, low = h.rec.length - high - mid;
    var pct = function (x, y) { return y ? Math.round(x / y * 100) : 0; };
    var aBehind = a.behindShots, aLong = a.shotList.filter(function (s) { return HL - s.f > 18; }).length, aBox = a.shots - aLong;
    var ent = h.ent, entT = ent[0] + ent[1] + ent[2] || 1, wings = ent[0] + ent[2];
    var cards = [], P = function (verdict, title, txt, tip) { cards.push({ v: verdict, title: title, txt: txt, tip: tip }); };
    var lastCons = E.segs[E.segs.length - 1].cons, cons = E.segs.length > 1 ? null : c;
    function chosen(k) { var vals = E.segs.map(function (s) { return consLabel(k, s.cons[k]); }); return vals.filter(function (v, i) { return vals.indexOf(v) === i; }).join(' puis '); }
    // 1. Pressing
    var pr = lastCons.press;
    if (pr === 'haut') {
      if (high >= 4) P(aBehind >= 3 ? 'mid' : 'ok', 'Pressing · ' + chosen('press'), '<b>' + high + '</b> ballons récupérés dans le camp adverse' + (h.highRecShots ? ', dont <b>' + h.highRecShots + '</b> ont amené une frappe dans les 10 secondes' : '') + '.', aBehind >= 2 ? 'Le revers : ' + aBehind + ' occasions concédées dans votre dos. Avec un pressing haut, montez aussi le bloc pour réduire l’espace.' : 'Le pressing a étouffé la relance adverse : à garder contre ce type d’adversaire.');
      else P('mid', 'Pressing · ' + chosen('press'), 'Seulement <b>' + high + '</b> récupération' + (high > 1 ? 's' : '') + ' haute' + (high > 1 ? 's' : '') + ' : l’adversaire a souvent ressorti le ballon (' + (100 - poss) + ' % de possession pour lui).', 'Contre une équipe qui joue long, un pressing médian fatigue moins et laisse moins d’espace derrière.');
    } else if (pr === 'bas') {
      P(a.shots <= h.shots ? 'ok' : 'mid', 'Pressing · ' + chosen('press'), 'Vous avez laissé le ballon à l’adversaire (' + (100 - poss) + ' % de possession). Il a frappé <b>' + a.shots + '</b> fois, dont <b>' + aLong + '</b> de loin (moins dangereux).', a.shots > h.shots + 3 ? 'Trop subi : un pressing médian aiderait à récupérer le ballon plus haut.' : 'Attendre a limité les espaces : les récupérations ont surtout eu lieu dans votre moitié (' + (mid + low) + ').');
    } else {
      P(mid + high >= 5 ? 'ok' : 'mid', 'Pressing · ' + chosen('press'), '<b>' + (mid + high) + '</b> récupérations au milieu de terrain ou plus haut, <b>' + low + '</b> près de votre but.', high >= 3 ? 'Plusieurs ballons gagnés très haut : vous pouvez essayer le pressing haut.' : 'Un bon compromis : peu de risque dans votre dos (' + aBehind + ' occasion' + (aBehind > 1 ? 's' : '') + ').');
    }
    // 2. Bloc
    var bl = lastCons.bloc, lm = Math.round(line);
    P(aBehind >= 2 && bl === 'haut' ? 'ko' : a.xg > h.xg + 0.8 ? 'mid' : 'ok', 'Bloc · ' + chosen('bloc'), 'Votre ligne défensive s’est tenue en moyenne à <b>' + lm + ' m</b> de votre but. L’adversaire a obtenu <b>' + aBox + '</b> frappe' + (aBox > 1 ? 's' : '') + ' de près et <b>' + aBehind + '</b> occasion' + (aBehind > 1 ? 's' : '') + ' en passant dans votre dos.',
      bl === 'haut' ? (aBehind >= 2 ? 'Bloc haut = espace derrière : baissez d’un cran ou mettez plus de pression sur le passeur.' : 'Le bloc haut a gardé l’équipe compacte et proche du but adverse.') : bl === 'bas' ? (aLong >= 4 ? 'L’adversaire a beaucoup tenté de loin : un bloc bas l’y pousse, c’est voulu.' : 'Bloc bas solide, mais vos attaquants partent de loin pour contrer.') : 'Hauteur équilibrée entre protection de la profondeur et soutien du pressing.');
    // 3. Animation offensive
    var lg = lastCons.larg;
    P(lg === 'couloirs' ? (h.crossShots >= 2 ? 'ok' : 'mid') : lg === 'axe' ? (pct(ent[1], entT) >= 45 && h.shots >= a.shots ? 'ok' : 'mid') : 'ok', 'Attaque · ' + chosen('larg'),
      'Entrées dans le dernier tiers : <b>' + pct(ent[0], entT) + ' %</b> à gauche, <b>' + pct(ent[1], entT) + ' %</b> dans l’axe, <b>' + pct(ent[2], entT) + ' %</b> à droite. <b>' + h.cross + '</b> centre' + (h.cross > 1 ? 's' : '') + ', <b>' + h.crossShots + '</b> frappe' + (h.crossShots > 1 ? 's' : '') + ' après centre.',
      lg === 'couloirs' ? (h.crossShots < 2 ? 'Les centres ont peu trouvé preneur : passez en mentalité offensive pour avoir plus de joueurs dans la surface, ou variez par l’axe.' : 'Les couloirs ont été la bonne arme : continuez à faire monter les latéraux.') : lg === 'axe' ? 'Jouer dans l’axe rapproche du but mais l’adversaire y est nombreux : ' + (pct(wings, entT) < 30 ? 'pensez à écarter de temps en temps pour l’étirer.' : 'les sorties par les côtés ont aidé à respirer.') : 'Animation variée, difficile à lire pour l’adversaire.');
    // 4. Style de jeu
    var sty = lastCons.style, pc = pct(h.passC, h.passA), seq = h.seqLen.length ? (h.seqLen.reduce(function (x, y) { return x + y; }, 0) / h.seqLen.length) : 0;
    var styTxt = 'Possession <b>' + poss + ' %</b>, passes réussies <b>' + pc + ' %</b> (' + h.passC + '/' + h.passA + '), ' + h.longA + ' ballon' + (h.longA > 1 ? 's' : '') + ' long' + (h.longA > 1 ? 's' : '') + ', ' + h.counterShots + ' frappe' + (h.counterShots > 1 ? 's' : '') + ' en contre.';
    if (sty === 'possession') P(poss >= 52 && pc >= 78 ? 'ok' : 'mid', 'Style · ' + chosen('style'), styTxt, poss >= 52 ? (h.shots < 6 ? 'Le ballon était à vous, mais peu de frappes : ajoutez des appels en profondeur (jeu équilibré) pour transformer la possession en occasions.' : 'Possession utile : elle a mené à ' + h.shots + ' frappes.') : 'Le pressing adverse a gêné votre jeu court : une relance plus directe peut le contourner.');
    else if (sty === 'direct') P(h.xg >= a.xg ? 'ok' : 'mid', 'Style · ' + chosen('style'), styTxt, pct(h.longC, h.longA) < 40 ? 'Beaucoup de ballons longs perdus (' + pct(h.longC, h.longA) + ' % réussis) : visez la course d’un attaquant plutôt que sa tête.' : 'Le jeu direct a fait reculer l’adversaire.');
    else if (sty === 'contre') P(h.counterShots >= 2 ? 'ok' : 'mid', 'Style · ' + chosen('style'), styTxt, h.counterShots >= 2 ? 'Les contres ont fonctionné : récupération, verticalité, frappe.' : 'Peu de contres conclus : contre-attaquer demande de récupérer le ballon plus haut (pressing médian).');
    else P(h.xg >= a.xg ? 'ok' : 'mid', 'Style · ' + chosen('style'), styTxt, 'Un style équilibré s’adapte à tout : regardez les autres cartes pour savoir quoi accentuer.');
    // 5. Mentalité
    var mt = lastCons.ment, dxg = h.xg - a.xg;
    P(dxg > 0.3 ? 'ok' : dxg < -0.5 ? 'ko' : 'mid', 'Mentalité · ' + chosen('ment'), 'Occasions créées : <b>' + h.xg.toFixed(2).replace('.', ',') + '</b> buts attendus (xG) pour vous, <b>' + a.xg.toFixed(2).replace('.', ',') + '</b> pour l’adversaire. ' + h.shots + ' frappes contre ' + a.shots + '.',
      mt === 'offensive' ? (a.xg > 1.2 ? 'Beaucoup de monde devant, mais l’adversaire a trouvé des espaces : gardez un milieu en couverture (mentalité équilibrée).' : 'L’équipe a attaqué en nombre sans trop s’exposer.') : mt === 'prudente' ? (h.xg < 0.8 ? 'Prudence = peu d’occasions : en fin de match, osez la mentalité offensive.' : 'Prudente mais efficace.') : 'Mentalité équilibrée.');
    var res = E.score[0] > E.score[1] ? 'Victoire' : E.score[0] < E.score[1] ? 'Défaite' : 'Match nul';
    var note = clamp(Math.round((5.5 + dxg * 1.6 + (E.score[0] - E.score[1]) * 0.7 + cards.filter(function (x) { return x.v === 'ok'; }).length * 0.35 - cards.filter(function (x) { return x.v === 'ko'; }).length * 0.5) * 2) / 2, 2, 10);
    var m = res === 'Match nul';
    var verdict = res + (dxg > 0.5 && E.score[0] <= E.score[1] ? (m ? ' frustrant' : ' frustrante') + ' : vous avez créé plus que l’adversaire.' : dxg < -0.5 && E.score[0] >= E.score[1] ? (m ? ' heureux' : ' heureuse') + ' : l’adversaire a eu plus d’occasions.' : dxg > 0.3 ? (m ? ' : vous méritiez mieux au vu de vos occasions.' : ' méritée par vos occasions.') : dxg < -0.3 ? ' logique au vu des occasions.' : ' dans un match serré.');
    // avant / après chaque changement de consignes
    var segTxt = [];
    for (var i = 1; i < E.segs.length; i++) {
      var s0 = E.segs[i - 1], s1 = E.segs[i], ch = [];
      Object.keys(s1.cons).forEach(function (k) { if (s1.cons[k] !== s0.cons[k]) ch.push(CONS_BY[k][1].toLowerCase() + ' ' + consLabel(k, s1.cons[k]).toLowerCase()); });
      var p0 = s0.possT[0] + s0.possT[1] || 1, p1 = s1.possT[0] + s1.possT[1] || 1;
      segTxt.push({ min: E.minuteOf(s1.from), ch: ch.join(', '), before: { poss: Math.round(s0.possT[0] / p0 * 100), xg: s0.xg[0], xga: s0.xg[1], rec: s0.highRec, g: s0.goals }, after: { poss: Math.round(s1.possT[0] / p1 * 100), xg: s1.xg[0], xga: s1.xg[1], rec: s1.highRec, g: s1.goals } });
    }
    return { poss: poss, line: lm, lineA: Math.round(lineA), high: high, mid: mid, low: low, cards: cards, res: res, note: note, verdict: verdict, segs: segTxt,
      rows: [['Possession', poss + ' %', (100 - poss) + ' %'], ['Frappes', h.shots, a.shots], ['Cadrées', h.onT, a.onT], ['Buts attendus (xG)', h.xg.toFixed(2).replace('.', ','), a.xg.toFixed(2).replace('.', ',')], ['Passes réussies', pct(h.passC, h.passA) + ' %', pct(a.passC, a.passA) + ' %'], ['Récupérations', h.rec.length, a.rec.length], ['… dans le camp adverse', high, a.rec.filter(function (r) { return r.f > 0; }).length], ['Ligne défensive moyenne', lm + ' m', Math.round(lineA) + ' m'], ['Corners', h.corners || 0, a.corners || 0], ['Fautes', h.fouls, a.fouls], ['Hors-jeu', h.offs, a.offs], ['Cartons jaunes', h.yel, a.yel], ['Arrêts du gardien', h.saves || 0, a.saves || 0]] };
  }

  /* =====================================================================
     LA 3D : joueurs articulés faits maison, stade, caméras TV
     ===================================================================== */
  var SKINS = ['#f1c9a5', '#e2b088', '#c68d62', '#8e5b3c', '#5e3b26'], HAIRS = ['#1d1611', '#4a3021', '#a87b48', '#2b2b2b'];
  function shade(hex, k) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255; function f(c) { return clamp(Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k), 0, 255); } return '#' + ((1 << 24) + (f(r) << 16) + (f(g) << 8) + f(b)).toString(16).slice(1); }

  function Visuals(THREE) {
    var V = {};
    function col(h) { return new THREE.Color(h).convertSRGBToLinear(); }
    function M(h, r, extra) { return new THREE.MeshStandardMaterial(Object.assign({ color: col(h), roughness: r == null ? 0.75 : r, metalness: 0 }, extra || {})); }
    function tex(c, rep) { var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
    V.col = col; V.M = M; V.tex = tex;
    // géométries partagées (un seul exemplaire pour les 23 bonshommes)
    function lathe(prof, seg) { return new THREE.LatheGeometry(prof.map(function (q) { return new THREE.Vector2(q[0], q[1]); }), seg || 16); }
    var GEO = V.GEO = {
      torso: (function () { var g = lathe([[0.001, 0], [0.155, 0.005], [0.15, 0.1], [0.162, 0.2], [0.188, 0.3], [0.192, 0.38], [0.178, 0.44], [0.12, 0.48], [0.06, 0.5], [0.001, 0.505]], 18); g.scale(1, 1, 0.62); return g; })(),
      pelvis: (function () { var g = lathe([[0.001, -0.14], [0.13, -0.135], [0.168, -0.07], [0.165, 0.02], [0.155, 0.08], [0.001, 0.085]], 16); g.scale(1, 1, 0.72); return g; })(),
      shortLeg: (function () { var g = new THREE.CylinderGeometry(0.092, 0.1, 0.24, 12); g.translate(0, -0.1, 0); return g; })(),
      thigh: (function () { var g = lathe([[0.001, -0.45], [0.058, -0.44], [0.064, -0.36], [0.078, -0.22], [0.086, -0.08], [0.08, 0], [0.001, 0.01]], 12); return g; })(),
      shin: (function () { var g = lathe([[0.001, -0.44], [0.034, -0.43], [0.038, -0.36], [0.052, -0.2], [0.058, -0.12], [0.05, -0.03], [0.045, 0], [0.001, 0.01]], 12); return g; })(),
      sockTop: (function () { var g = new THREE.CylinderGeometry(0.053, 0.055, 0.035, 12); g.translate(0, -0.08, 0); return g; })(),
      boot: (function () { var g = new THREE.SphereGeometry(0.06, 12, 8); g.scale(0.85, 0.62, 2.1); g.translate(0, -0.02, 0.06); return g; })(),
      upperArm: (function () { var g = lathe([[0.001, -0.29], [0.04, -0.285], [0.046, -0.2], [0.05, -0.08], [0.052, 0], [0.001, 0.02]], 10); return g; })(),
      sleeve: (function () { var g = new THREE.CylinderGeometry(0.066, 0.06, 0.16, 12); g.translate(0, -0.06, 0); return g; })(),
      forearm: (function () { var g = lathe([[0.001, -0.26], [0.03, -0.255], [0.036, -0.15], [0.042, -0.05], [0.04, 0], [0.001, 0.01]], 10); return g; })(),
      hand: (function () { var g = new THREE.SphereGeometry(0.045, 10, 8); g.scale(0.75, 1.25, 0.5); g.translate(0, -0.05, 0); return g; })(),
      glove: (function () { var g = new THREE.SphereGeometry(0.06, 10, 8); g.scale(0.8, 1.25, 0.55); g.translate(0, -0.06, 0); return g; })(),
      neck: (function () { var g = new THREE.CylinderGeometry(0.052, 0.058, 0.1, 10); g.translate(0, 0.04, 0); return g; })(),
      head: (function () { var g = new THREE.SphereGeometry(0.105, 18, 14); g.scale(0.9, 1.1, 1.0); g.translate(0, 0.11, 0.005); return g; })(),
      jaw: (function () { var g = new THREE.SphereGeometry(0.07, 12, 8); g.scale(1, 0.8, 1); g.translate(0, 0.055, 0.025); return g; })(),
      nose: (function () { var g = new THREE.ConeGeometry(0.016, 0.04, 4); g.rotateX(Math.PI / 2 + 0.45); g.translate(0, 0.1, 0.105); return g; })(),
      ear: (function () { var g = new THREE.SphereGeometry(0.022, 8, 6); g.scale(0.45, 1, 0.8); return g; })(),
      eye: new THREE.SphereGeometry(0.011, 6, 5),
      hair: [0.5, 0.56, 0.47, 0.62].map(function (k, i) { var g = new THREE.SphereGeometry(0.112, 16, 10, 0, Math.PI * 2, 0, Math.PI * k); g.scale(0.92, i === 1 ? 1.2 : 1.08, i === 1 ? 1.12 : 1.05); g.rotateX(-0.22); g.translate(0, 0.125, -0.012); return g; }),
      pony: (function () { var g = new THREE.SphereGeometry(0.05, 10, 8); g.scale(0.8, 1.9, 0.8); return g; })(),
      band: (function () { var g = new THREE.CylinderGeometry(0.058, 0.058, 0.04, 12, 1, true); g.translate(0, -0.1, 0); return g; })(),
      num: new THREE.PlaneGeometry(0.26, 0.26),
      shadow: (function () { var g = new THREE.PlaneGeometry(1.25, 1.25); g.rotateX(-Math.PI / 2); return g; })(),
      ring: (function () { var g = new THREE.RingGeometry(0.5, 0.75, 24); g.rotateX(-Math.PI / 2); g.translate(0, 0.01, 0); return g; })()
    };
    var skinM = SKINS.map(function (s) { return M(s, 0.6); }), hairM = HAIRS.map(function (s) { return M(s, 0.95); }), eyeM = M('#16100c', 0.3), bootM = [M('#121212', 0.35), M('#f3f3f3', 0.35), M(GOLD, 0.35)];
    var shC = document.createElement('canvas'); shC.width = shC.height = 64; var sg = shC.getContext('2d'), gr = sg.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); sg.fillStyle = gr; sg.fillRect(0, 0, 64, 64);
    var shadowM = new THREE.MeshBasicMaterial({ map: tex(shC), transparent: true, depthWrite: false });
    function numTex(n, name, fg) {
      var c = document.createElement('canvas'); c.width = c.height = 256; var g = c.getContext('2d');
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 34px ' + SP; g.fillText(String(name || '').toUpperCase().slice(0, 12), 128, 34, 236);
      g.font = '900 170px ' + SP; g.fillText(String(n), 128, 150); return tex(c);
    }
    // kit : { shirt, shorts, socks, trim } ; o : { num, name, skin, hair, hcol, h, keeper, cap, boot }
    V.player = function (kit, o) {
      var root = new THREE.Group(); root.rotation.order = 'YXZ'; var R0 = {};
      var shirtM = kit._shirt || (kit._shirt = M(kit.shirt, 0.72)), shortM = kit._shorts || (kit._shorts = M(kit.shorts, 0.7)), sockM = kit._socks || (kit._socks = M(kit.socks, 0.85)), trimM = kit._trim || (kit._trim = M(kit.trim, 0.6));
      var skin = skinM[o.skin % 5], hair = hairM[o.hcol % 4], boot = bootM[o.boot % 3];
      function mesh(geo, mat, parent) { var m = new THREE.Mesh(geo, mat); parent.add(m); return m; }
      var hips = new THREE.Group(); hips.position.y = 0.97; root.add(hips);
      mesh(GEO.pelvis, shortM, hips);
      var legs = [-1, 1].map(function (s) {
        var hip = new THREE.Group(); hip.position.set(s * 0.092, -0.06, 0); hips.add(hip);
        mesh(GEO.shortLeg, shortM, hip); mesh(GEO.thigh, skin, hip);
        var knee = new THREE.Group(); knee.position.y = -0.44; hip.add(knee);
        mesh(GEO.shin, sockM, knee); mesh(GEO.sockTop, trimM, knee);
        var ank = new THREE.Group(); ank.position.y = -0.43; knee.add(ank); mesh(GEO.boot, boot, ank);
        return { hip: hip, knee: knee, ank: ank };
      });
      var spine = new THREE.Group(); spine.position.y = 0.05; hips.add(spine);
      mesh(GEO.torso, shirtM, spine);
      if (o.num != null) { var nm = new THREE.Mesh(GEO.num, new THREE.MeshStandardMaterial({ map: numTex(o.num, o.name, kit.trim), transparent: true, roughness: 0.7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); nm.position.set(0, 0.28, -0.124); nm.rotation.y = Math.PI; spine.add(nm); }
      var neck = new THREE.Group(); neck.position.y = 0.47; spine.add(neck); mesh(GEO.neck, skin, neck);
      var head = new THREE.Group(); head.position.y = 0.06; neck.add(head);
      mesh(GEO.head, skin, head); mesh(GEO.jaw, skin, head); mesh(GEO.nose, skin, head);
      [-1, 1].forEach(function (s) { var e = mesh(GEO.ear, skin, head); e.position.set(s * 0.095, 0.1, 0); var y = mesh(GEO.eye, eyeM, head); y.position.set(s * 0.036, 0.125, 0.095); });
      mesh(GEO.hair[o.hair % 4], hair, head);
      if (o.pony) { var pt = mesh(GEO.pony, hair, head); pt.position.set(0, 0.1, -0.13); pt.rotation.x = -0.5; }
      var arms = [-1, 1].map(function (s) {
        var sh = new THREE.Group(); sh.position.set(s * 0.2, 0.42, 0); spine.add(sh);
        mesh(GEO.upperArm, skin, sh); mesh(o.keeper ? GEO.sleeve : GEO.sleeve, shirtM, sh);
        if (o.cap && s < 0) { var b = mesh(GEO.band, M(GOLD, 0.5), sh); b.position.y = -0.03; }
        var el = new THREE.Group(); el.position.y = -0.29; sh.add(el);
        mesh(o.keeper ? GEO.forearm : GEO.forearm, o.keeper ? shirtM : skin, el);
        var wr = new THREE.Group(); wr.position.y = -0.26; el.add(wr); mesh(o.keeper ? GEO.glove : GEO.hand, o.keeper ? trimM : skin, wr);
        return { sh: sh, el: el, wr: wr };
      });
      // équipement selon la discipline : crosse (roller hockey), raquette (tennis), patins à roulettes, bonnet de bain (water-polo), témoin (relais)
      var gear = o.gear, wr = arms[1].wr, wl = arms[0].wr, gearM = function (h, r, x) { return M(h, r == null ? 0.5 : r, x); };
      if (gear === 'stick') { var st = new THREE.Group(); wr.add(st); st.position.y = -0.06; st.rotation.x = 0.5;
        var shaft = mesh(new THREE.CylinderGeometry(0.013, 0.015, 1.3, 6), gearM('#1c1c1c', 0.4), st); shaft.position.y = -0.55;
        var blade = mesh(new THREE.BoxGeometry(0.025, 0.07, 0.3), gearM(GOLD, 0.5), st); blade.position.set(0, -1.2, 0.12); }
      if (gear === 'racket') { var rk = new THREE.Group(); wr.add(rk); rk.position.y = -0.07; rk.rotation.x = -0.2;
        mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.28, 8), gearM('#1c1c1c', 0.6), rk).position.y = -0.1;
        var hd = mesh(new THREE.TorusGeometry(0.13, 0.012, 6, 20), gearM(NAVY, 0.4), rk); hd.scale.set(1, 1.25, 1); hd.rotation.y = Math.PI / 2; hd.position.y = -0.4;
        var str = mesh(new THREE.CircleGeometry(0.125, 18), new THREE.MeshBasicMaterial({ color: col('#f3efe3'), transparent: true, opacity: 0.35, side: THREE.DoubleSide }), rk); str.scale.set(1, 1.25, 1); str.rotation.y = Math.PI / 2; str.position.y = -0.4; }
      if (gear === 'baton') { var bt = mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.3, 8), gearM(GOLD, 0.35, { metalness: 0.6 }), wr); bt.position.set(0, -0.08, 0.05); bt.rotation.x = 1.2; R0.baton = bt; }
      if (gear === 'skates') legs.forEach(function (L2) { var w = mesh(new THREE.BoxGeometry(0.05, 0.05, 0.3), gearM('#20262c', 0.4, { metalness: 0.5 }), L2.ank); w.position.set(0, -0.07, 0.05);
        for (var q = 0; q < 4; q++) { var wh = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.022, 10), gearM(GOLD, 0.6), L2.ank); wh.rotation.z = Math.PI / 2; wh.position.set(0, -0.1, -0.06 + q * 0.075); } });
      if (o.swimCap) { var cp = mesh(GEO.hair[0], M(o.swimCap, 0.55), head); cp.scale.setScalar(1.06); [-1, 1].forEach(function (s2) { var eg = mesh(new THREE.SphereGeometry(0.035, 8, 6), M(o.swimCap, 0.6), head); eg.position.set(s2 * 0.1, 0.1, 0); }); }
      var shadow = new THREE.Mesh(GEO.shadow, shadowM); shadow.position.y = 0.02;
      var ring = new THREE.Mesh(GEO.ring, kit._ring || (kit._ring = new THREE.MeshBasicMaterial({ color: col(kit.ring || kit.shirt), transparent: true, opacity: 0.9, depthWrite: false }))); ring.visible = false; shadow.add(ring);
      root.scale.setScalar(o.h / 1.8);
      if (o.swimCap) { [].forEach.call(head.children, function (c) { if (c.geometry && GEO.hair.indexOf(c.geometry) >= 0 && c.material !== hair) return; if (c.material === hair) c.visible = false; }); }
      return { root: root, hips: hips, spine: spine, neck: neck, head: head, legs: legs, arms: arms, shadow: shadow, ring: ring, baton: R0.baton || null };
    };
    // la pose : course (foulée), gestes (passe, frappe, tacle, tête, plongeon, arrêt, célébration)
    V.pose = function (R, s, look) {
      var A = clamp(s.spd / 8, 0, 1), ph = s.phase, act = s.act, u = s.actDur ? clamp(s.actT / s.actDur, 0, 1) : 0;
      var sw = 0.1 + 0.78 * A, swL = Math.sin(ph) * sw, swR = -swL;
      var kn = function (p) { return 0.08 + 0.12 * A + (0.15 + 1.35 * A) * Math.max(0, Math.cos(p)) * (A > 0.05 ? 1 : 0); };
      var knL = kn(ph), knR = kn(ph + Math.PI);
      var lean = 0.03 + 0.24 * A, twist = Math.sin(ph) * 0.14 * A, bob = Math.abs(Math.cos(ph)) * 0.05 * A - 0.025 * A;
      var shL = -swL * 0.95, shR = -swR * 0.95, elb = 0.3 + 1.05 * A, abd = 0.1 + 0.05 * A, rootY = 0, roll = 0, pitch = 0, hipsY = 0;
      var abL = abd, abR = abd, elL = elb, elR = elb, legYawR = 0;
      if (A < 0.06) { var br = Math.sin(performance.now() / 700 + s.seed) * 0.02; lean = 0.05 + br; shL = 0.05; shR = 0.05; elL = elR = 0.35; abL = abR = 0.12; knL = knR = 0.06; }
      if (s.ready) { knL = knR = 0.55; swL = swR = 0.3; lean = 0.32; abL = abR = 0.55; elL = elR = 0.9; shL = shR = 0.45; hipsY = -0.08; }
      if (act === 'kick' || act === 'pass') {
        var big = act === 'kick', back = big ? -0.85 : -0.45, fwd = big ? 1.3 : 0.75, legR, kR;
        if (u < 0.45) { var k = u / 0.45; legR = back * k; kR = 0.25 + (big ? 1.35 : 0.8) * k; }
        else if (u < 0.68) { var k2 = (u - 0.45) / 0.23; legR = back + (fwd - back) * k2; kR = (big ? 1.6 : 1.05) * (1 - k2) + 0.05; }
        else { var k3 = (u - 0.68) / 0.32; legR = fwd * (1 - k3 * 0.8); kR = 0.05 + 0.4 * k3; }
        swR = legR; knR = kR; swL = -0.15; knL = 0.35; lean = big ? 0.05 - 0.12 * Math.sin(u * Math.PI) : 0.12; abL = big ? 0.95 : 0.5; abR = big ? 0.55 : 0.3; shL = -0.4; shR = 0.25; elL = elR = 0.5; twist = (u - 0.5) * (big ? -0.5 : -0.3);
        if (!big) legYawR = -0.55 * Math.sin(u * Math.PI); hipsY = -0.03;
      } else if (act === 'tackle') {
        var e = Math.sin(u * Math.PI); swR = 1.0 * e; knR = 0.2; swL = -0.3 * e; knL = 1.0 * e; lean = 0.3 + 0.1 * e; hipsY = -0.22 * e; abL = abR = 0.5; elL = elR = 0.6;
      } else if (act === 'head') {
        var e2 = Math.sin(u * Math.PI); rootY = 0.42 * e2; knL = knR = 0.6 * e2 + 0.1; swL = swR = 0.25 * e2; abL = abR = 1.1 * e2 + 0.2; shL = shR = -0.3; elL = elR = 1.0; lean = -0.15 + 0.4 * u;
      } else if (act === 'dive') {
        var e3 = u < 0.35 ? u / 0.35 : 1, up = Math.sin(clamp(u / 0.75, 0, 1) * Math.PI);
        roll = s.actSide * (Math.PI / 2) * 0.92 * (u < 0.35 ? e3 * e3 * (3 - 2 * e3) : 1) * (u > 0.85 ? 1 - (u - 0.85) / 0.15 * 0.15 : 1);
        rootY = (s.diveHigh ? 0.85 : 0.45) * up + 0.12 * e3; shL = shR = -2.85 * e3; elL = elR = 0.15; abL = abR = 0.15; knL = 0.4; knR = 0.2; swL = 0.2; swR = -0.1; lean = 0;
      } else if (act === 'catch') {
        var e4 = Math.sin(Math.min(1, u * 1.6) * Math.PI * 0.5); shL = shR = -1.15 * e4; elL = elR = 0.6; abL = abR = 0.2; lean = 0.25; knL = knR = 0.35 * e4; hipsY = -0.05;
      } else if (act === 'throw') {
        // passe à la main (basket, hand, rugby, volley) : bras armé puis relâché vers l'avant
        var e5 = u < 0.4 ? u / 0.4 : 1 - (u - 0.4) / 0.6;
        shR = u < 0.4 ? -2.5 * e5 : -2.5 + 1.9 * (1 - e5); elR = u < 0.4 ? 1.3 : 0.25 + 1.05 * e5; shL = -0.9 * (u < 0.4 ? e5 : 1); elL = 0.6; abL = abR = 0.25; lean = 0.08 + 0.15 * (u > 0.4 ? 1 - e5 : 0); twist = (u < 0.4 ? -0.35 * e5 : -0.35 + 0.7 * (1 - e5));
      } else if (act === 'celebrate') {
        abL = abR = 2.5; elL = elR = 0.25; shL = shR = -0.2; lean = -0.12 + 0.15 * A;
      }
      // déplacements propres à chaque discipline : patinage (roller hockey), nage (water-polo)
      var legAbL = 0.03, legAbR = -0.03, swim = s.style === 'swim';
      if (s.style === 'skate') {
        var pushL = Math.max(0, Math.sin(ph)) * 0.42 * A, pushR = Math.max(0, -Math.sin(ph)) * 0.42 * A;
        swL = 0.18 * Math.sin(ph) * A; swR = -swL; knL = 0.5 + 0.25 * A - pushL * 0.6; knR = 0.5 + 0.25 * A - pushR * 0.6; legAbL = 0.03 + pushL; legAbR = -0.03 - pushR;
        lean = 0.3 + 0.2 * A; hipsY = -0.07 - 0.05 * A; bob = 0; twist = 0.08 * Math.sin(ph) * A;
        if (s.stick) { shL = -0.75; shR = -0.6; elL = 0.35; elR = 0.5; abL = 0.08; abR = 0.25; }
      }
      if (s.stick && !s.style && !act) { shL = -0.55; shR = -0.45; elL = 0.4; elR = 0.55; abL = 0.08; abR = 0.22; }
      if (swim) {
        var sw2 = act ? 0 : clamp(s.spd / 1.6, 0, 1);
        if (sw2 > 0.15) { pitch = 0.2 + 1.15 * sw2; shL = -ph; shR = -ph - Math.PI; elL = elR = 0.35; abL = abR = 0.12; swL = 0.22 * Math.sin(ph * 3); swR = -swL; knL = knR = 0.2; lean = 0; twist = 0.25 * Math.sin(ph); }
        else { var sc2 = Math.sin(performance.now() / 260 + s.seed); knL = 1.1 + 0.25 * sc2; knR = 1.1 - 0.25 * sc2; swL = 0.55; swR = 0.55; legAbL = 0.5; legAbR = -0.5; if (!act) { abL = abR = 0.95; shL = shR = -0.35 + 0.15 * sc2; elL = elR = 0.5; } lean = 0.05; }
        rootY += -1.36 * (1 - sw2) - 0.46 * sw2 + (act === 'throw' || act === 'catch' || act === 'dive' ? 0.3 : 0);
      }
      if (act === 'shoot') { // tir en suspension (basket)
        var j1 = Math.sin(u * Math.PI); rootY = 0.42 * j1; knL = knR = 0.55 * (1 - j1) + 0.12; swL = swR = 0.12; shR = -2.75; elR = u < 0.55 ? 1.5 : 1.5 - 1.4 * (u - 0.55) / 0.45; shL = -2.45; elL = u < 0.55 ? 1.3 : 0.9; abL = 0.15; abR = 0.1; lean = -0.05; twist = 0;
      } else if (act === 'jumpthrow') { // tir en suspension (handball)
        var j2 = Math.sin(u * Math.PI), k5 = clamp((u - 0.5) / 0.5, 0, 1); rootY = 0.55 * j2; knL = 0.9 * j2 + 0.1; knR = 0.3; swL = 0.6 * j2; swR = -0.2;
        shR = -2.7 + 2.0 * k5; elR = 1.4 - 1.2 * k5; shL = -0.7; elL = 0.6; abR = 0.35; twist = -0.45 + 0.9 * k5; lean = 0.05 + 0.2 * k5;
      } else if (act === 'spike') { // attaque smashée (volley)
        var j3 = Math.sin(u * Math.PI), k6 = clamp((u - 0.55) / 0.45, 0, 1); rootY = 0.78 * j3; knL = knR = 0.5 * j3 + 0.1; swL = swR = 0.35 * j3;
        shL = -2.4 * Math.min(1, u * 2.5) + 1.6 * k6; elL = 0.3; shR = -3.0 + 2.6 * k6; elR = u < 0.55 ? 1.2 : 0.2; abR = 0.2; twist = u < 0.55 ? -0.4 : 0.3; lean = u < 0.55 ? -0.2 : 0.25;
      } else if (act === 'block') { // contre (volley)
        var j4 = Math.sin(u * Math.PI); rootY = 0.62 * j4; knL = knR = 0.6 * (1 - j4) + 0.1; swL = swR = 0.1; shL = shR = -3.0 * Math.min(1, u * 3); elL = elR = 0.08; abL = abR = 0.12; lean = -0.05; twist = 0;
      } else if (act === 'set') { // passe haute à dix doigts (volley)
        var e6 = Math.sin(u * Math.PI); shL = shR = -2.65; elL = elR = 1.5 - 0.9 * e6; abL = abR = 0.35; knL = knR = 0.35 - 0.2 * e6; lean = -0.08; rootY = 0.05 * e6; twist = 0;
      } else if (act === 'dig') { // manchette (volley)
        knL = knR = 0.95; hipsY = -0.22; shL = shR = -0.95 + 0.25 * Math.sin(u * Math.PI); elL = elR = 0.05; abL = abR = -0.18; lean = 0.38; swL = swR = 0.45; twist = 0;
      } else if (act === 'serve') { // service : lancer de balle puis frappe au-dessus de la tête (tennis, volley)
        shL = u < 0.45 ? -2.9 * (u / 0.45) : -2.9 + 2.2 * (u - 0.45) / 0.55; elL = 0.1; abL = 0.15;
        shR = u < 0.45 ? -1.2 - 1.6 * (u / 0.45) : u < 0.7 ? -2.8 - 0.3 * ((u - 0.45) / 0.25) : -3.1 + 2.6 * (u - 0.7) / 0.3; elR = u < 0.45 ? 1.6 : u < 0.7 ? 1.6 - 1.5 * (u - 0.45) / 0.25 : 0.1; abR = 0.2;
        rootY = (s.jumpServe ? 0.5 : 0.08) * Math.max(0, Math.sin(clamp((u - 0.35) / 0.65, 0, 1) * Math.PI)); knL = knR = u < 0.45 ? 0.5 * u / 0.45 : 0.15; swL = swR = 0.05; lean = u < 0.5 ? -0.15 : 0.2; twist = u < 0.5 ? -0.35 : 0.3;
      } else if (act === 'swing') { // coup droit (actSide 1) ou revers (-1) au tennis
        var sd = s.actSide || 1, e7 = u < 0.4 ? u / 0.4 : 1 - (u - 0.4) / 0.6;
        twist = sd * (u < 0.4 ? -0.9 * e7 : -0.9 + 1.7 * (1 - e7)); abR = 1.15; shR = -0.4; elR = 0.35; shL = -0.6; abL = sd < 0 ? 0.9 : 0.3; elL = 0.6; knL = knR = 0.4; hipsY = -0.06; lean = 0.18;
      } else if (act === 'slap') { // tir à la crosse (roller hockey)
        var e8 = u < 0.45 ? u / 0.45 : 1 - (u - 0.45) / 0.55; twist = u < 0.45 ? -0.7 * e8 : -0.7 + 1.2 * (1 - e8); shL = shR = -0.6 - 0.45 * e8; elL = elR = 0.3; lean = 0.35; knL = knR = 0.5;
      } else if (act === 'fall' || act === 'try') { // plaqué au sol ou plongeon dans l'en-but (rugby)
        var e9 = Math.min(1, u * 3), sm = e9 * e9 * (3 - 2 * e9); pitch = 1.42 * sm; knL = knR = 0.3; swL = swR = 0.1; shL = shR = act === 'try' ? -2.6 * sm : -1.4 * sm; elL = elR = 0.3; lean = 0; twist = 0; rootY = 0;
      }
      if (s.dribble && !act) { var db = Math.sin(ph * 2 + 0.6); shR = -0.45 + 0.12 * db; elR = 0.95 - 0.2 * db; abR = 0.22; }
      if (s.hold) { shL = shR = -1.0; elL = elR = 1.1; abL = abR = 0.25; }
      var by = s.by || 0;
      R.root.position.set(s.x, by + rootY, s.z); R.root.rotation.set(pitch, s.yaw, -roll);
      R.hips.position.y = 0.97 + bob + hipsY; R.hips.rotation.y = -twist * 0.5;
      R.spine.rotation.set(lean, twist, 0);
      R.legs[0].hip.rotation.set(-swL, 0, legAbL); R.legs[1].hip.rotation.set(-swR, legYawR, legAbR);
      R.legs[0].knee.rotation.x = knL; R.legs[1].knee.rotation.x = knR;
      R.legs[0].ank.rotation.x = -0.25 * knL + 0.15 * A; R.legs[1].ank.rotation.x = -0.25 * knR + 0.15 * A;
      R.arms[0].sh.rotation.set(shL, 0, -abL); R.arms[1].sh.rotation.set(shR, 0, abR);
      R.arms[0].el.rotation.x = -elL; R.arms[1].el.rotation.x = -elR;
      // la tête suit le ballon
      if (look != null) { var d = Math.atan2(Math.sin(look - s.yaw), Math.cos(look - s.yaw)); R.head.rotation.y = clamp(d, -1.1, 1.1) * 0.8; R.neck.rotation.y = clamp(d, -1.1, 1.1) * 0.15; }
      R.shadow.visible = !swim; R.shadow.position.set(s.x, by + 0.02, s.z); var sc = 1 - clamp(Math.max(0, rootY) / 2, 0, 0.4); R.shadow.scale.set(sc * (act === 'dive' || pitch > 0.6 ? 1.6 : 1), 1, sc);
    };

    /* ----- le ballon ----- */
    V.ball = function () {
      var geo = new THREE.IcosahedronGeometry(1, 2), pos = geo.attributes.position, phi = (1 + Math.sqrt(5)) / 2, P = [];
      [[-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0], [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi], [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]].forEach(function (v) { P.push(new THREE.Vector3().fromArray(v).normalize()); });
      var colors = new Float32Array(pos.count * 3), t = new THREE.Vector3(), w = col('#f6f6f2'), b = col(NAVY), gd = col(GOLD);
      for (var i = 0; i < pos.count; i += 3) { var c = false; for (var k = 0; k < 3 && !c; k++) { t.fromBufferAttribute(pos, i + k); for (var q = 0; q < 12; q++) if (t.distanceTo(P[q]) < 0.01) { c = q % 3 === 0 ? 2 : 1; break; } } for (k = 0; k < 3; k++) { var cc = c === 2 ? gd : c ? b : w; colors.set([cc.r, cc.g, cc.b], (i + k) * 3); } }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3)); geo.setAttribute('normal', pos.clone()); geo.scale(BR, BR, BR);
      var m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }));
      var sh = new THREE.Mesh(GEO.shadow, shadowM); sh.scale.setScalar(0.35);
      return { mesh: m, shadow: sh };
    };

    /* ----- le stade (BE+ : soirée, marée bleu nuit, liserés or) ----- */
    V.stadium = function (scene) {
      var g = new THREE.Group(); scene.add(g);
      // pelouse tondue en bandes
      var gc = document.createElement('canvas'); gc.width = 2048; gc.height = 1024; var gg = gc.getContext('2d');
      var ext = { x: 66, z: 46 };
      for (var i = 0; i < 22; i++) { gg.fillStyle = i % 2 ? '#2f7d36' : '#3a8c3f'; gg.fillRect(i * 2048 / 22, 0, 2048 / 22 + 1, 1024); }
      var img = gg.getImageData(0, 0, 2048, 1024), d = img.data; for (var p = 0; p < d.length; p += 4) { var n = (Math.random() - 0.5) * 18; d[p] += n; d[p + 1] += n * 1.2; d[p + 2] += n * 0.6; } gg.putImageData(img, 0, 0);
      // hors du terrain : herbe plus sombre
      gg.fillStyle = 'rgba(10,40,20,.35)'; var mx = (ext.x - HL) / (2 * ext.x) * 2048, mz = (ext.z - HW) / (2 * ext.z) * 1024; gg.fillRect(0, 0, mx, 1024); gg.fillRect(2048 - mx, 0, mx, 1024); gg.fillRect(mx, 0, 2048 - 2 * mx, mz); gg.fillRect(mx, 1024 - mz, 2048 - 2 * mx, mz);
      var grass = new THREE.Mesh(new THREE.PlaneGeometry(ext.x * 2, ext.z * 2), new THREE.MeshStandardMaterial({ map: tex(gc), roughness: 0.92 })); grass.rotation.x = -Math.PI / 2; g.add(grass);
      // lignes (une seule géométrie)
      var pos = [], W = 0.12;
      function seg(x0, z0, x1, z1) { var dx = x1 - x0, dz = z1 - z0, l = hyp(dx, dz) || 1, nx = -dz / l * W / 2, nz = dx / l * W / 2; pos.push(x0 + nx, 0, z0 + nz, x1 + nx, 0, z1 + nz, x1 - nx, 0, z1 - nz, x0 + nx, 0, z0 + nz, x1 - nx, 0, z1 - nz, x0 - nx, 0, z0 - nz); }
      function arc(cx, cz, r, a0, a1) { var n = Math.max(6, Math.ceil(Math.abs(a1 - a0) * r * 1.5)); for (var k = 0; k < n; k++) { var b0 = a0 + (a1 - a0) * k / n, b1 = a0 + (a1 - a0) * (k + 1) / n; seg(cx + Math.cos(b0) * r, cz + Math.sin(b0) * r, cx + Math.cos(b1) * r, cz + Math.sin(b1) * r); } }
      function rect(x0, z0, x1, z1) { seg(x0, z0, x1, z0); seg(x1, z0, x1, z1); seg(x1, z1, x0, z1); seg(x0, z1, x0, z0); }
      rect(-HL, -HW, HL, HW); seg(0, -HW, 0, HW); arc(0, 0, 9.15, 0, Math.PI * 2); arc(0, 0, 0.2, 0, Math.PI * 2);
      [-1, 1].forEach(function (s) {
        rect(s * HL, -20.16, s * (HL - 16.5), 20.16); rect(s * HL, -9.16, s * (HL - 5.5), 9.16); arc(s * (HL - 11), 0, 0.2, 0, Math.PI * 2);
        var a = Math.acos(5.5 / 9.15); if (s > 0) arc(HL - 11, 0, 9.15, Math.PI - a, Math.PI + a); else arc(-HL + 11, 0, 9.15, -a, a);
        arc(s * HL, -HW, 1, s > 0 ? Math.PI / 2 : 0, s > 0 ? Math.PI : Math.PI / 2); arc(s * HL, HW, 1, s > 0 ? Math.PI : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : 0);
      });
      var lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); lg.computeVertexNormals();
      var lines = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ color: col('#f4f6f2'), transparent: true, opacity: 0.88, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 })); lines.position.y = 0.012; g.add(lines);
      // buts et filets
      var post = M('#ffffff', 0.3), netM = new THREE.LineBasicMaterial({ color: col('#e9edf2'), transparent: true, opacity: 0.45 });
      [-1, 1].forEach(function (s) {
        var gx = s * HL;
        [-GW, GW].forEach(function (z) { var m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, GH, 10), post); m.position.set(gx + s * 0.06, GH / 2, z); g.add(m); });
        var cb = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, GW * 2 + 0.12, 10), post); cb.rotation.x = Math.PI / 2; cb.position.set(gx + s * 0.06, GH, 0); g.add(cb);
        var np = [], depth = 2.1, back = gx + s * depth;
        for (var z = -GW; z <= GW + 0.01; z += 0.3) { np.push(gx, GH, z, back, GH * 0.9, z, back, GH * 0.9, z, back, 0, z); }
        for (var y = 0; y <= GH * 0.9 + 0.01; y += 0.3) { np.push(back, y, -GW, back, y, GW); }
        for (var x = 0; x <= depth + 0.01; x += 0.3) { var xx = gx + s * x, yt = GH - (GH * 0.1) * (x / depth); np.push(xx, yt, -GW, xx, yt, GW); [-GW, GW].forEach(function (zz) { np.push(xx, 0, zz, xx, yt, zz); }); }
        for (var y2 = 0; y2 <= GH; y2 += 0.3) [-GW, GW].forEach(function (zz) { np.push(gx, Math.min(y2, GH), zz, back, Math.min(y2, GH * 0.9), zz); });
        var ng = new THREE.BufferGeometry(); ng.setAttribute('position', new THREE.Float32BufferAttribute(np, 3)); g.add(new THREE.LineSegments(ng, netM));
        // drapeaux de corner
        [-HW, HW].forEach(function (z) { var f = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.5, 6), M('#f2f2f2')); f.position.set(gx, 0.75, z); g.add(f); var fl = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.28), new THREE.MeshBasicMaterial({ color: col(GOLD), side: THREE.DoubleSide })); fl.position.set(gx - s * 0.2, 1.36, z); g.add(fl); });
      });
      // panneaux publicitaires lumineux BE+
      var ac = document.createElement('canvas'); ac.width = 1024; ac.height = 64; var ag = ac.getContext('2d'); ag.fillStyle = NAVY; ag.fillRect(0, 0, 1024, 64);
      ['BE+', 'CASA BESPORTS', 'LE MATCH BE+', 'BE+', 'BANC TACTIQUE'].forEach(function (t, k) { ag.fillStyle = k % 2 ? IVORY : GOLD; ag.font = '900 40px ' + SP; ag.textBaseline = 'middle'; ag.fillText(t, 20 + k * 205, 34, 190); });
      var adM = new THREE.MeshBasicMaterial({ map: tex(ac, [6, 1]) }), adMz = new THREE.MeshBasicMaterial({ map: tex(ac, [4, 1]) });
      [[0, HW + 4, 2 * HL + 10, 0], [0, -HW - 4, 2 * HL + 10, Math.PI], [HL + 5, 0, 2 * HW + 6, -Math.PI / 2], [-HL - 5, 0, 2 * HW + 6, Math.PI / 2]].forEach(function (b, k) {
        var m = new THREE.Mesh(new THREE.PlaneGeometry(b[2], 0.9), k < 2 ? adM : adMz); m.position.set(b[0], 0.45, b[1]); m.rotation.y = b[3] + Math.PI; g.add(m);
      });
      // tribunes avec public (texture de points colorés)
      var cc = document.createElement('canvas'); cc.width = 512; cc.height = 256; var cg = cc.getContext('2d'); cg.fillStyle = '#0d1c2a'; cg.fillRect(0, 0, 512, 256);
      var crowdCols = ['#f6f0e1', '#f2b33d', '#1f5f3a', '#b0202e', '#1f4fa0', '#d9d9d9', '#2b2b2b', '#e8c22a', '#3a6488'];
      for (var r = 0; r < 16; r++) { cg.fillStyle = '#132a3c'; cg.fillRect(0, r * 16 + 12, 512, 4); for (var cx = 0; cx < 64; cx++) { if (Math.random() < 0.12) continue; cg.fillStyle = pick(crowdCols); var x0 = cx * 8 + rnd(0, 2); cg.fillRect(x0, r * 16 + 3, 6, 8); cg.fillStyle = pick(SKINS); cg.fillRect(x0 + 1, r * 16, 4, 4); } }
      var crowdT = tex(cc, [8, 1]), crowdTz = tex(cc, [5, 1]);
      var standM = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, map: crowdT, roughness: 1, emissive: col('#22384c'), emissiveIntensity: 0.25 }), standMz = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, map: crowdTz, roughness: 1, emissive: col('#22384c'), emissiveIntensity: 0.25 });
      var roofM = M('#0b1824', 0.8), rimM = new THREE.MeshBasicMaterial({ color: col(GOLD) }), stands = [];
      function stand(cx, cz, len, ry, m) {
        var s = new THREE.Group(); s.position.set(cx, 0, cz); s.rotation.y = ry; g.add(s);
        var slope = new THREE.Mesh(new THREE.PlaneGeometry(len, 30), m); slope.rotation.x = 1.047; slope.position.set(0, 8.2, 13); s.add(slope);
        var back = new THREE.Mesh(new THREE.BoxGeometry(len, 18, 1), roofM); back.position.set(0, 9, 26.5); s.add(back);
        var roof = new THREE.Mesh(new THREE.BoxGeometry(len, 0.6, 16), roofM); roof.position.set(0, 19, 19); roof.rotation.x = 0.12; s.add(roof);
        var rim = new THREE.Mesh(new THREE.BoxGeometry(len, 0.35, 0.35), rimM); rim.position.set(0, 18, 11); s.add(rim);
        var low = new THREE.Mesh(new THREE.BoxGeometry(len, 1.4, 0.6), roofM); low.position.set(0, 0.7, -0.2); s.add(low);
        stands.push(slope); return s;
      }
      stand(0, -HW - 8, 2 * HL + 14, Math.PI, standM); stand(HL + 9, 0, 2 * HW + 10, Math.PI / 2, standMz); stand(-HL - 9, 0, 2 * HW + 10, -Math.PI / 2, standMz);
      V.stands = stands;
      return g;
    };
    /* ----- le lac autour du stade (comme un stade au bord d'un lac italien) : quai sous le terrain et les tribunes, eau dans les coins, montagnes au loin ----- */
    V.lake = function (scene) {
      var g = new THREE.Group(); scene.add(g);
      // eau : texture de vaguelettes qui glisse lentement
      var wc = document.createElement('canvas'); wc.width = wc.height = 256; var wg = wc.getContext('2d');
      var wgr = wg.createLinearGradient(0, 0, 256, 256); wgr.addColorStop(0, '#1d5a70'); wgr.addColorStop(1, '#22667a'); wg.fillStyle = wgr; wg.fillRect(0, 0, 256, 256);
      for (var k = 0; k < 420; k++) { var x = Math.random() * 256, y = Math.random() * 256, l = 4 + Math.random() * 14; wg.strokeStyle = Math.random() < 0.55 ? 'rgba(190,225,235,' + (0.08 + Math.random() * 0.22) + ')' : 'rgba(8,40,55,' + (0.15 + Math.random() * 0.2) + ')'; wg.lineWidth = 1 + Math.random(); wg.beginPath(); wg.moveTo(x, y); wg.quadraticCurveTo(x + l / 2, y - 1.5, x + l, y); wg.stroke(); }
      var wt = tex(wc, [90, 90]);
      var water = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.MeshStandardMaterial({ map: wt, color: col('#ffffff'), roughness: 0.32, metalness: 0.15 }));
      water.rotation.x = -Math.PI / 2; water.position.y = -1.1; g.add(water);
      // quai en pierre : sous le terrain et sous chaque tribune (les coins restent ouverts sur l'eau)
      var quayM = M('#9a958a', 0.95), edgeM = M('#d8d2c4', 0.8);
      function quay(cx, cz, w, d) {
        var q = new THREE.Mesh(new THREE.BoxGeometry(w, 2.2, d), quayM); q.position.set(cx, -1.12, cz); g.add(q);
        var e = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.25, d + 0.6), edgeM); e.position.set(cx, -0.13, cz); g.add(e);
      }
      quay(0, 0, 132, 92);
      quay(0, -HW - 8 - 14, 2 * HL + 16, 30); quay(HL + 9 + 14, 0, 30, 2 * HW + 12); quay(-HL - 9 - 14, 0, 30, 2 * HW + 12);
      // montagnes : deux crêtes en anneau (une seule géométrie chacune), voilées par la brume
      function ridge(R, depth, hMin, hMax, colr, seed) {
        var N = 160, pos = [], idx = [], h0 = [];
        for (var i = 0; i <= N; i++) { var a = i / N * Math.PI * 2, n = Math.sin(a * 3 + seed) * 0.5 + Math.sin(a * 7.3 + seed * 2) * 0.3 + Math.sin(a * 17.1 + seed * 3) * 0.2; h0.push(hMin + (hMax - hMin) * (0.5 + 0.5 * n));
          var ca = Math.cos(a), sa = Math.sin(a); pos.push(ca * R, -1, sa * R, ca * (R + depth * 0.45), h0[i], sa * (R + depth * 0.45), ca * (R + depth), -1, sa * (R + depth)); }
        for (var j = 0; j < N; j++) { var o = j * 3; idx.push(o, o + 3, o + 1, o + 1, o + 3, o + 4, o + 1, o + 4, o + 2, o + 2, o + 4, o + 5); }
        var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
        var m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: col(colr), roughness: 1, flatShading: true, side: THREE.DoubleSide })); g.add(m); return m;
      }
      ridge(330, 140, 30, 95, '#3d5a4a', 1.3); ridge(470, 160, 70, 170, '#5b7484', 4.1);
      // quelques voiliers au loin
      var hullM = M('#f4f1ea', 0.6), sailM = new THREE.MeshStandardMaterial({ color: col('#fbf8f0'), roughness: 0.7, side: THREE.DoubleSide });
      [[150, -120, 0.4], [-170, 140, 2.1], [210, 90, 1.2], [-120, -190, 3.0], [60, 210, 0.9]].forEach(function (b) {
        var bt = new THREE.Group(); bt.position.set(b[0], -1.05, b[1]); bt.rotation.y = b[2];
        var hull = new THREE.Mesh(new THREE.BoxGeometry(6, 1, 2), hullM); hull.position.y = 0.4; bt.add(hull);
        var sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 0, 0, 9, 0, 2.6, 1, 0], 3)); sg.computeVertexNormals();
        bt.add(new THREE.Mesh(sg, sailM)); g.add(bt);
      });
      return { tick: function (t) { wt.offset.x = (t / 90000) % 1; wt.offset.y = (t / 140000) % 1; } };
    };
    return V;
  }

  /* =====================================================================
     L'INTERFACE : consignes → match → analyse
     ===================================================================== */
  var CSS = '#cbm{position:fixed;inset:0;z-index:10050;background:#0c2131;color:' + IVORY + ';font-family:Mulish,system-ui,sans-serif;display:flex;flex-direction:column;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px);-webkit-user-select:none;user-select:none}' +
    '#cbm *{box-sizing:border-box;border-radius:0!important}' +
    '#cbm button{font-family:' + SP + ';cursor:pointer}' +
    '#cbm .m-top{display:flex;align-items:center;gap:.6rem;padding:.55rem .8rem;background:' + NAVY + ';border-bottom:2px solid ' + GOLD + '}' +
    '#cbm .m-top h2{margin:0;font:900 16px/1 ' + SP + ';letter-spacing:.06em;text-transform:uppercase;flex:1}' +
    '#cbm .m-top h2 small{display:block;font:600 11px/1.3 Mulish,sans-serif;letter-spacing:0;text-transform:none;color:#9fb3c8;margin-top:.2rem}' +
    '#cbm .m-x{width:42px;height:42px;border:1px solid rgba(242,179,61,.5);background:none;color:' + IVORY + ';font-size:20px}' +
    '#cbm .m-scroll{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:1rem;max-width:980px;width:100%;margin:0 auto}' +
    '#cbm .m-lbl{font:700 11px/1 ' + SP + ';letter-spacing:.18em;text-transform:uppercase;color:' + GOLD + ';margin:1.1rem 0 .55rem;display:flex;align-items:center;gap:.6rem}' +
    '#cbm .m-lbl:after{content:"";flex:1;height:1px;background:rgba(242,179,61,.3)}' +
    '#cbm .m-intro{color:#c9d6e3;line-height:1.5;margin:.2rem 0 .4rem;font-size:14.5px}' +
    '#cbm .m-vs{display:flex;align-items:stretch;gap:0;border:1px solid rgba(242,179,61,.4);margin:.4rem 0}' +
    '#cbm .m-vs>div{flex:1;padding:.7rem .8rem;background:rgba(255,255,255,.03)}#cbm .m-vs>b{display:flex;align-items:center;padding:0 .8rem;background:' + GOLD + ';color:' + NAVY + ';font:900 14px ' + SP + '}' +
    '#cbm .m-vs i{display:block;font:700 10.5px ' + SP + ';letter-spacing:.16em;text-transform:uppercase;color:#9fb3c8;font-style:normal}#cbm .m-vs strong{display:block;font:900 18px/1.2 ' + SP + ';margin-top:.2rem}#cbm .m-vs span{font-size:12.5px;color:#c9d6e3}' +
    '#cbm .m-kit{display:inline-block;width:12px;height:12px;border:1px solid rgba(255,255,255,.6);vertical-align:-1px;margin-right:.35rem}' +
    '#cbm .m-q{margin:.15rem 0 .9rem}#cbm .m-q h4{margin:0 0 .45rem;font:800 13.5px ' + SP + ';text-transform:uppercase;letter-spacing:.05em}' +
    '#cbm .m-opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:.4rem}' +
    '#cbm .m-ins{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:6px;margin:.4rem 0 .5rem}' +
    '#cbm .m-in{display:grid;grid-template-columns:28px 1fr minmax(150px,48%);align-items:center;gap:8px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.14);padding:6px 8px}' +
    '#cbm .m-in.on{border-color:' + GOLD + ';box-shadow:inset 3px 0 0 ' + GOLD + '}' +
    '#cbm .m-in .n{font:800 15px ' + SP + ';color:' + GOLD + ';text-align:center}' +
    '#cbm .m-in .who{min-width:0}#cbm .m-in .who b{display:block;font:700 13.5px/1.2 Mulish,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '#cbm .m-in .who button,#cbm .m-pf{display:block;background:none;border:0;padding:0;margin-top:2px;color:#9fb3c8;font:600 11.5px Mulish,sans-serif;text-align:left;cursor:pointer;text-decoration:underline dotted}' +
    '#cbm .m-in select{width:100%;min-width:0;background:#0c2131;color:' + IVORY + ';border:1px solid rgba(255,255,255,.3);border-radius:0;padding:8px 6px;font:600 13px Mulish,sans-serif;-webkit-appearance:none;appearance:none}' +
    '#cbm .m-note{font-size:12px;color:#9fb3c8;margin:.2rem 0 1rem;line-height:1.45}' +
    '#cbm table.m-ptab td,#cbm table.m-ptab td:first-child,#cbm table.m-ptab td:last-child,#cbm table.m-ptab td:nth-child(2){font:500 13px/1.3 Mulish,sans-serif;text-align:center;text-transform:none;letter-spacing:0;color:' + IVORY + '}#cbm table.m-ptab td:first-child,#cbm table.m-ptab td:nth-child(2){text-align:left}#cbm table.m-ptab tr:first-child td{color:#9fb3c8;font:800 10.5px ' + SP + ';text-transform:uppercase;letter-spacing:.06em}#cbm table.m-ptab b{font-weight:800}' +
    '#cbm .m-pt{overflow-x:auto}#cbm table.m-ptab td{vertical-align:top}#cbm table.m-ptab td:nth-child(2){min-width:170px}#cbm table.m-ptab small{display:block;color:#9fb3c8;font-size:11.5px;line-height:1.35;margin-top:2px}#cbm table.m-ptab i{color:#9fb3c8;font-style:normal;font-size:11px}' +
    '#cbm .m-opt{min-height:56px;text-align:left;padding:.5rem .65rem;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.18);color:' + IVORY + '}' +
    '#cbm .m-opt b{display:block;font:800 14px ' + SP + '}#cbm .m-opt span{display:block;font:500 11.5px/1.3 Mulish,sans-serif;color:#9fb3c8;margin-top:.2rem}' +
    '#cbm .m-opt[aria-pressed=true]{background:rgba(242,179,61,.14);border-color:' + GOLD + ';box-shadow:inset 0 3px 0 ' + GOLD + '}#cbm .m-opt[aria-pressed=true] span{color:#e9dcc0}' +
    '#cbm .m-btn{min-height:46px;padding:0 1.1rem;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.04);color:' + IVORY + ';font:700 14px ' + SP + ';text-transform:uppercase;letter-spacing:.05em}' +
    '#cbm .m-btn.m-go{background:' + GOLD + ';border-color:' + GOLD + ';color:' + NAVY + ';font-weight:900}' +
    '#cbm .m-row{display:flex;gap:.5rem;flex-wrap:wrap;margin:.8rem 0}' +
    '#cbm .m-foot{padding:1.2rem 0 .3rem}#cbm .m-foot.m-stick{position:sticky;bottom:-1rem;margin-bottom:-1rem;padding-bottom:1rem !important;background:linear-gradient(transparent,#0c2131 30%)}' +
    '#cbm .m-stage{position:relative;flex:1;min-height:0;background:#06121c;overflow:hidden}#cbm .m-stage canvas.m-gl{display:block;width:100%;height:100%;touch-action:none}' +
    '#cbm .m-score{position:absolute;left:12px;top:12px;display:flex;align-items:stretch;font:800 15px/1 ' + SP + ';box-shadow:0 4px 18px rgba(0,0,0,.35);pointer-events:none}' +
    '#cbm .m-score>*{display:flex;align-items:center;padding:.45rem .6rem}#cbm .m-score .m-be{background:' + GOLD + ';color:' + NAVY + ';font-weight:900}#cbm .m-score .m-tm{background:' + NAVY + ';color:' + IVORY + ';gap:.4rem;letter-spacing:.04em}' +
    '#cbm .m-score .m-sc{background:' + IVORY + ';color:' + NAVY + ';font-weight:900;min-width:58px;justify-content:center}#cbm .m-score .m-clk{background:#0b1824;color:' + GOLD + ';min-width:50px;justify-content:center}' +
    '#cbm .m-score .m-k{width:5px;align-self:stretch;padding:0}' +
    '#cbm .m-cam{position:absolute;right:12px;top:12px;font:700 10.5px ' + SP + ';letter-spacing:.14em;text-transform:uppercase;background:rgba(11,24,36,.82);border-left:3px solid ' + GOLD + ';padding:.4rem .6rem;pointer-events:none}' +
    '#cbm .m-replay{position:absolute;right:12px;top:44px;font:900 13px ' + SP + ';letter-spacing:.2em;background:' + GOLD + ';color:' + NAVY + ';padding:.35rem .6rem;display:none;pointer-events:none}' +
    '#cbm .m-sub{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);max-width:min(92%,760px);background:rgba(11,24,36,.86);border-left:3px solid ' + GOLD + ';padding:.5rem .8rem;font:600 14.5px/1.35 Mulish,sans-serif;text-align:center;pointer-events:none;transition:opacity .3s}' +
    '#cbm .m-third{position:absolute;left:12px;bottom:64px;display:none;align-items:stretch;pointer-events:none;animation:mIn .35s ease-out}#cbm .m-third b{background:' + GOLD + ';color:' + NAVY + ';font:900 22px/1 ' + SP + ';padding:.55rem .8rem;letter-spacing:.06em}#cbm .m-third span{background:' + NAVY + ';font:700 15px/1.2 ' + SP + ';padding:.55rem .8rem;display:flex;align-items:center}' +
    '@keyframes mIn{from{transform:translateX(-30px);opacity:0}to{transform:none;opacity:1}}' +
    '#cbm .m-radar{position:absolute;right:12px;bottom:14px;width:156px;height:101px;border:1px solid rgba(242,179,61,.5);background:rgba(11,24,36,.6);pointer-events:none}' +
    '#cbm .m-bar{display:flex;gap:.3rem;padding:.4rem;background:' + NAVY + ';border-top:1px solid rgba(242,179,61,.35);overflow-x:auto;scrollbar-width:none}#cbm .m-bar::-webkit-scrollbar{display:none}' +
    '#cbm .m-chip{flex:none;min-height:42px;padding:0 .7rem;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.03);color:#c9d6e3;font:700 11.5px ' + SP + ';letter-spacing:.08em;text-transform:uppercase}' +
    '#cbm .m-chip[aria-pressed=true]{border-color:' + GOLD + ';color:' + NAVY + ';background:' + GOLD + '}#cbm .m-sep{flex:none;width:1px;background:rgba(242,179,61,.35);margin:0 .2rem}' +
    '#cbm .m-card{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(6,18,28,.72);padding:1rem;z-index:5}' +
    '#cbm .m-card>div{background:#0c2131;border:1px solid rgba(242,179,61,.5);border-top:4px solid ' + GOLD + ';padding:1.1rem 1.2rem;max-width:560px;width:100%;max-height:100%;overflow-y:auto}' +
    '#cbm .m-card h3{margin:0 0 .5rem;font:900 22px/1.1 ' + SP + ';text-transform:uppercase}' +
    '#cbm .m-big{font:900 clamp(40px,9vw,72px)/1 ' + SP + ';display:flex;align-items:center;gap:1rem;justify-content:center;margin:.4rem 0 .2rem}#cbm .m-big small{font:700 13px ' + SP + ';letter-spacing:.12em;color:#9fb3c8;text-transform:uppercase}' +
    '#cbm table.m-tab{width:100%;border-collapse:collapse;font-size:14px;margin:.4rem 0}#cbm .m-tab td{padding:.42rem .3rem;border-bottom:1px solid rgba(255,255,255,.08)}#cbm .m-tab td:first-child,#cbm .m-tab td:last-child{font:800 15px ' + SP + ';width:22%}#cbm .m-tab td:last-child{text-align:right}#cbm .m-tab td:nth-child(2){text-align:center;color:#9fb3c8;font-size:12.5px;text-transform:uppercase;letter-spacing:.05em}' +
    '#cbm .m-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:.6rem}' +
    '#cbm .m-c{border:1px solid rgba(255,255,255,.14);border-top:4px solid #8aa1b6;padding:.8rem .9rem;background:rgba(255,255,255,.03)}#cbm .m-c.ok{border-top-color:#4fbf72}#cbm .m-c.mid{border-top-color:' + GOLD + '}#cbm .m-c.ko{border-top-color:#e2574c}' +
    '#cbm .m-c h4{margin:0 0 .4rem;font:800 14px ' + SP + ';text-transform:uppercase;display:flex;justify-content:space-between;gap:.5rem}#cbm .m-c h4 em{font-style:normal;font-size:11px;letter-spacing:.1em;padding:.15rem .4rem;background:rgba(255,255,255,.08)}' +
    '#cbm .m-c p{margin:.2rem 0;font-size:13.5px;line-height:1.45;color:#dfe7ee}#cbm .m-c p.tip{color:#e9dcc0;border-left:2px solid ' + GOLD + ';padding-left:.55rem;margin-top:.5rem}' +
    '#cbm .m-key{list-style:none;padding:0;margin:0}#cbm .m-key li{display:flex;gap:.7rem;padding:.4rem 0;border-bottom:1px solid rgba(255,255,255,.07);font-size:14px}#cbm .m-key b{font:900 14px ' + SP + ';color:' + GOLD + ';min-width:2.6rem}' +
    '#cbm .m-maps{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:.6rem}#cbm .m-maps figure{margin:0}#cbm .m-maps canvas{width:100%;height:auto;display:block;border:1px solid rgba(255,255,255,.15)}#cbm .m-maps figcaption{font-size:12px;color:#9fb3c8;margin-top:.3rem}' +
    '#cbm .m-rot{display:none}@media (orientation:portrait) and (max-width:700px){#cbm .m-cam{top:50px;left:12px;right:auto;font-size:9.5px}#cbm .m-replay{top:50px}#cbm .m-rot{display:block;position:absolute;left:50%;bottom:120px;transform:translateX(-50%);font:700 11px ' + SP + ';letter-spacing:.1em;text-transform:uppercase;background:rgba(11,24,36,.8);padding:.35rem .6rem;pointer-events:none;white-space:nowrap}#cbm .m-radar{width:110px;height:71px;top:84px;bottom:auto}#cbm .m-score{font-size:12.5px}#cbm .m-sub{font-size:13px;bottom:10px}#cbm .m-third{bottom:76px}#cbm .m-third b{font-size:17px}}' +
    '#cbm.m-full .m-top{display:none}#cbm .m-chip.m-fs{border-color:rgba(242,179,61,.55)}' +
    // toutes les commandes visibles d'un coup, sans défilement sur le côté (grille sur téléphone)
    '#cbm .m-bar{flex-wrap:wrap;overflow:visible}#cbm .m-bar .m-grp{display:contents}#cbm .m-bar .m-chip{flex:1 1 auto}' +
    '@media (max-width:700px){#cbm .m-bar{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;padding:5px}#cbm .m-bar .m-sep{display:none}#cbm .m-bar .m-chip{min-height:36px;padding:2px 3px;font-size:10px;letter-spacing:.02em;line-height:1.1;white-space:normal;word-break:break-word}}' +
    '@media (max-height:500px) and (orientation:landscape){#cbm .m-bar{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px;padding:3px}#cbm .m-bar .m-sep{display:none}#cbm .m-bar .m-chip{min-height:30px;padding:1px 3px;font-size:9.5px;line-height:1.05;white-space:normal}}' +
    '#cbm .m-board{position:absolute;right:12px;top:44px;min-width:210px;background:rgba(11,24,36,.9);border-top:3px solid ' + GOLD + ';padding:.4rem .5rem;font:600 12.5px Mulish,sans-serif;pointer-events:none;display:none}#cbm .m-board>b{display:block;font:800 10.5px ' + SP + ';letter-spacing:.16em;text-transform:uppercase;color:' + GOLD + ';margin-bottom:.25rem}#cbm .m-board div{display:flex;gap:.5rem;padding:.12rem 0}#cbm .m-board i{font-style:normal;color:' + GOLD + ';font-weight:800;width:1.2rem}#cbm .m-board span{flex:1}#cbm .m-board em{font-style:normal;font-weight:800}#cbm .m-board .me span{color:' + GOLD + '}' +
    '#cbm tr.me td{color:' + GOLD + '!important}#cbm table.m-res td:first-child{width:14%}#cbm table.m-res td:nth-child(2){text-align:left;text-transform:none;letter-spacing:0;font:600 14px Mulish,sans-serif;color:' + IVORY + '}' +
    '@media (orientation:portrait) and (max-width:700px){#cbm .m-board{top:84px;right:auto;left:12px;min-width:170px;font-size:11.5px}}' +
    '@media (max-height:500px){#cbm .m-top{padding:.3rem .6rem}#cbm .m-top h2 small{display:none}#cbm .m-chip{min-height:36px}#cbm .m-foot{padding:.5rem 0 .2rem}#cbm .m-foot.m-stick{background:linear-gradient(transparent,#0c2131 18%)}#cbm .m-foot .m-btn{min-height:38px}#cbm .m-foot .m-row{flex-wrap:nowrap}}';

  var ANG = [['auto', 'Réal. auto'], ['tv', 'Caméra TV'], ['large', 'Plan large'], ['proche', 'Plan serré'], ['but', 'Derrière le but'], ['spider', 'Spidercam'], ['tactique', 'Vue tactique'], ['joueur', 'Caméra joueur']];
  var CAM_NAME = { tv: 'CAM 1 · Caméra principale', large: 'CAM 2 · Plan large', proche: 'CAM 3 · Plan serré', but: 'CAM 4 · Derrière le but', spider: 'CAM 5 · Spidercam', tactique: 'CAM 6 · Vue tactique', joueur: 'CAM 7 · Caméra joueur' };

  var cur = null;
  function el(tag, attrs, html) { var e = document.createElement(tag); if (attrs) for (var k in attrs) { if (k === 'style') e.style.cssText = attrs[k]; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]); else e.setAttribute(k, attrs[k]); } if (html != null) e.innerHTML = html; return e; }
  function codeOf(name) { var w = String(name || 'BE+').toUpperCase().replace(/[^A-Z0-9 \-]/g, ' ').split(/[\s\-]+/).filter(Boolean); if (w.length >= 3) return (w[0][0] + w[1][0] + w[2][0]); if (w.length === 2) return (w[0].slice(0, w[0].length <= 3 ? 2 : 1) + w[1][0] + (w[1][1] || '')).slice(0, 3); return (w[0] || 'BEP').slice(0, 3); }

  function open(o) {
    if (cur) close();
    if (!window.THREE) { alert('La 3D n’est pas disponible sur cet appareil.'); return; }
    o = o || {};
    if (!document.getElementById('cbm-css')) { var s = document.createElement('style'); s.id = 'cbm-css'; s.textContent = CSS; document.head.appendChild(s); }
    var saved = LS.get('cb-match-be', {});
    var S = cur = {
      o: o, root: el('div', { id: 'cbm', role: 'dialog', 'aria-label': 'Le match BE+' }),
      cons: Object.assign(defaultCons(), saved.cons || {}), profile: saved.profile || 'equilibre', dur: [60, 120, 180].indexOf(saved.dur) >= 0 ? saved.dur : 180,
      voice: saved.voice || 'sub', replays: saved.replays !== false, form: FORMATIONS[o.form] ? o.form : '4-3-3', oppForm: FORMATIONS[o.oppForm] ? o.oppForm : '4-4-2',
      insBy: saved.insBy && typeof saved.insBy === 'object' ? saved.insBy : {}, speed: SPEEDS.indexOf(saved.speed) >= 0 ? saved.speed : 1
    };
    fsHost().appendChild(S.root);
    S.onFs = function () { var S2 = cur; if (S2 && S2.fsBtn) setFullUi(S2); }; document.addEventListener('fullscreenchange', S.onFs); document.addEventListener('webkitfullscreenchange', S.onFs);
    S.prevOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden';
    showSetup();
  }
  function close() {
    var S = cur; if (!S) return; cur = null;
    if (S.raf) cancelAnimationFrame(S.raf);
    try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
    if (S.renderer) { try { S.renderer.dispose(); S.renderer.forceContextLoss && S.renderer.forceContextLoss(); } catch (e) {} }
    window.removeEventListener('resize', S.onResize);
    document.removeEventListener('fullscreenchange', S.onFs); document.removeEventListener('webkitfullscreenchange', S.onFs);
    if (S.ownFs && fsEl() === S.root) exitFs();
    S.root.remove(); document.body.style.overflow = S.prevOverflow || '';
    if (S.o.onClose) try { S.o.onClose(); } catch (e) {}
  }
  function saveSettings() { var S = cur; LS.set('cb-match-be', { cons: S.cons, profile: S.profile, dur: S.dur, voice: S.voice, replays: S.replays, insBy: S.insBy, speed: S.speed }); }
  /* ----- plein écran et vitesse du jeu ----- */
  var SPEEDS = [0.5, 1, 1.5, 2];
  function spTxt(v) { return '×' + String(v).replace('.', ','); }
  function fsEl() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
  function fsHost() { var f = fsEl(); return f && !/^(VIDEO|CANVAS|IMG|IFRAME)$/.test(f.tagName) ? f : document.body; }
  function exitFs() { try { var ex = document.exitFullscreen || document.webkitExitFullscreen; if (ex) { var r = ex.call(document); if (r && r.catch) r.catch(function () {}); } } catch (e) {} }
  // vrai plein écran quand le navigateur le permet ; sinon (iPhone) on masque le bandeau du haut pour donner toute la place au match
  function isFull(S) { return !!fsEl() || !!S.pseudo; }
  function setFullUi(S) { if (!fsEl()) S.ownFs = false; var on = isFull(S); S.root.classList.toggle('m-full', on); S.fsBtn.textContent = on ? '✕ Quitter le plein écran' : '⛶ Plein écran'; S.fsBtn.setAttribute('aria-pressed', String(on)); if (S.onResize) { S.onResize(); setTimeout(function () { if (cur === S) S.onResize(); }, 300); } }
  function toggleFull(S) {
    if (isFull(S)) { S.pseudo = false; if (fsEl()) exitFs(); setFullUi(S); return; }
    var rq = S.root.requestFullscreen || S.root.webkitRequestFullscreen, done = false;
    function fallback() { if (done) return; done = true; S.pseudo = true; setFullUi(S); } // iPhone : pas de vrai plein écran, on masque le bandeau
    if (rq) { try { var r = rq.call(S.root); S.ownFs = true; if (r && r.then) r.then(function () { done = true; }, function () { S.ownFs = false; fallback(); }); else done = true; } catch (e) { fallback(); } }
    else fallback();
  }
  function setSpeed(S, v) { S.speed = v; saveSettings(); if (S.spdBtn) S.spdBtn.textContent = '⏩ Vitesse ' + spTxt(v); }
  function insOf(S, form) { var a = (S.insBy[form] || []).slice(0, 11); while (a.length < 11) a.push('auto'); return a.map(function (k) { return INS_BY[k] ? k : 'auto'; }); }
  function posteNom(code) { return POSTE_NOM[code] || code; }
  function openFiche(code) { if (window.CasaPostes) window.CasaPostes.open({ sport: 'football', poste: code, direct: true }); }
  // Liste « un joueur = une consigne » ; get(i) / set(i, clé) ; cons = consignes d'équipe pour afficher le choix « selon le système ».
  function insForm(box, form, names, get, set, cons) {
    box.innerHTML = '';
    var list = el('div', { class: 'm-ins' }), F = POSTES[form] || [];
    F.forEach(function (code, i) {
      var row = el('div', { class: 'm-in' }), au = INS_BY[autoIns(form, i, cons)][1];
      row.appendChild(el('span', { class: 'n' }, String(i + 1)));
      var who = el('div', { class: 'who' }, '<b>' + esc((names && names[i]) || (i === 0 ? 'Gardien' : 'Joueur ' + (i + 1))) + '</b>');
      var fb = el('button', { type: 'button', title: 'Voir la fiche du poste' }, esc(posteNom(code)) + ' ›'); fb.onclick = function () { openFiche(code); }; who.appendChild(fb); row.appendChild(who);
      var sl = el('select', { 'aria-label': 'Consigne de ' + posteNom(code) });
      INS.forEach(function (c) { if (code === 'G' && c[0] !== 'auto' && c[0] !== 'reste') return; var op = el('option', { value: c[0] }, c[0] === 'auto' ? 'Auto · ' + au : c[1]); if (get(i) === c[0]) op.selected = true; sl.appendChild(op); });
      sl.onchange = function () { set(i, sl.value); row.classList.toggle('on', sl.value !== 'auto'); };
      row.classList.toggle('on', get(i) !== 'auto');
      row.appendChild(sl); list.appendChild(row);
    });
    box.appendChild(list);
    box.appendChild(el('p', { class: 'm-note' }, 'Auto = le rôle normal du poste dans votre système, il s’adapte à vos consignes d’équipe. Touchez un poste pour lire sa fiche.'));
  }
  function topBar(title, sub, onX) { var t = el('div', { class: 'm-top' }); t.appendChild(el('h2', null, esc(title) + (sub ? '<small>' + esc(sub) + '</small>' : ''))); t.appendChild(el('button', { type: 'button', class: 'm-x', 'aria-label': 'Fermer', onclick: onX || close }, '✕')); return t; }
  function optGroup(title, list, val, onPick) {
    var q = el('div', { class: 'm-q' }); q.appendChild(el('h4', null, esc(title))); var g = el('div', { class: 'm-opts', role: 'group', 'aria-label': title });
    list.forEach(function (op) { var b = el('button', { type: 'button', class: 'm-opt', 'aria-pressed': String(op[0] === val) }, '<b>' + esc(op[1]) + '</b>' + (op[2] ? '<span>' + esc(op[2]) + '</span>' : '')); b.onclick = function () { [].forEach.call(g.children, function (c) { c.setAttribute('aria-pressed', 'false'); }); b.setAttribute('aria-pressed', 'true'); onPick(op[0]); }; g.appendChild(b); });
    q.appendChild(g); return q;
  }
  function consForm(box, cons) { CONS.forEach(function (c) { box.appendChild(optGroup(c[1], c[2], cons[c[0]], function (v) { cons[c[0]] = v; })); }); }

  /* ----- écran 1 : les consignes ----- */
  function showSetup() {
    var S = cur, o = S.o; S.root.innerHTML = '';
    S.root.appendChild(topBar('Le match BE+', 'Football · 90 minutes jouées en ' + (S.dur / 60) + ' min, réalisation TV et analyse'));
    var sc = el('div', { class: 'm-scroll' }); S.root.appendChild(sc);
    sc.appendChild(el('p', { class: 'm-intro' }, 'Donnez vos consignes, lancez le coup d’envoi et regardez votre équipe les appliquer. Vous pouvez les changer en cours de match. À la fin, l’analyse vous dit quels choix ont marché, et pourquoi.'));
    var kit = o.kit || ['Vert', '#1f5f3a', '#f6f0e1'], ok = o.oppKit || ['Bleu', '#1f4fa0', '#ffffff'];
    var vs = el('div', { class: 'm-vs' });
    vs.innerHTML = '<div><i>Votre équipe</i><strong><span class="m-kit" style="background:' + esc(kit[1]) + '"></span>' + esc(o.team || 'Mon équipe') + '</strong><span>Système ' + esc(S.form) + '</span></div><b>VS</b><div><i>Adversaire</i><strong><span class="m-kit" style="background:' + esc(ok[1]) + '"></span>' + esc(o.oppName || 'Adversaire') + '</strong><span>Système ' + esc(S.oppForm) + '</span></div>';
    sc.appendChild(vs);
    sc.appendChild(el('div', { class: 'm-lbl' }, 'Vos consignes'));
    var insBox = el('div');
    function drawIns() { var a = insOf(S, S.form); insForm(insBox, S.form, o.names, function (i) { return a[i]; }, function (i, k) { a[i] = k; S.insBy[S.form] = a; }, S.cons); }
    CONS.forEach(function (c) { sc.appendChild(optGroup(c[1], c[2], S.cons[c[0]], function (v) { S.cons[c[0]] = v; drawIns(); })); });
    sc.appendChild(el('div', { class: 'm-lbl' }, 'Consignes individuelles'));
    sc.appendChild(insBox);
    sc.appendChild(el('div', { class: 'm-lbl' }, 'L’adversaire et le match'));
    sc.appendChild(optGroup('Votre système', Object.keys(FORMATIONS).map(function (f) { return [f, f]; }), S.form, function (v) { S.form = v; drawIns(); }));
    sc.appendChild(optGroup('Profil de l’adversaire', Object.keys(PROFILES).map(function (k) { return [k, PROFILES[k][0]]; }).concat([['hasard', 'Surprise', 'Tiré au sort']]), S.profile, function (v) { S.profile = v; }));
    sc.appendChild(optGroup('Système adverse', Object.keys(FORMATIONS).map(function (f) { return [f, f]; }), S.oppForm, function (v) { S.oppForm = v; }));
    sc.appendChild(optGroup('Durée réelle', [[60, '1 minute'], [120, '2 minutes'], [180, '3 minutes']], S.dur, function (v) { S.dur = +v; }));
    sc.appendChild(optGroup('Vitesse du jeu', [[0.5, '×0,5', 'Au ralenti, pour bien voir'], [1, '×1', 'Normale'], [1.5, '×1,5', 'Rapide'], [2, '×2', 'Très rapide']], S.speed, function (v) { S.speed = +v; }));
    sc.appendChild(el('p', { class: 'm-note' }, 'La vitesse se change aussi pendant le match (bouton « Vitesse »). À ×2, un match de 3 minutes dure 1 min 30.'));
    sc.appendChild(optGroup('Commentaire', [['sub', 'Sous-titres'], ['voix', 'Voix + sous-titres', 'Voix du téléphone'], ['off', 'Sans']], S.voice, function (v) { S.voice = v; }));
    sc.appendChild(optGroup('Ralentis', [['1', 'Avec', 'Buts et grosses occasions'], ['0', 'Sans']], S.replays ? '1' : '0', function (v) { S.replays = v === '1'; }));
    var f = el('div', { class: 'm-foot m-stick' }), r = el('div', { class: 'm-row', style: 'margin:0' });
    r.appendChild(el('button', { type: 'button', class: 'm-btn m-go', onclick: function () { saveSettings(); startMatch(); } }, '▶ Coup d’envoi'));
    r.appendChild(el('button', { type: 'button', class: 'm-btn', onclick: close }, 'Retour au Banc Tactique'));
    f.appendChild(r); sc.appendChild(f);
    drawIns();
  }

  /* ----- écran 2 : le match ----- */
  function startMatch() {
    var S = cur, o = S.o, THREE = window.THREE;
    S.root.innerHTML = '';
    var prof = S.profile === 'hasard' ? pick(Object.keys(PROFILES)) : S.profile; S.oppProfile = prof;
    var kit = o.kit || ['Vert', '#1f5f3a', '#f6f0e1'], ok = o.oppKit || ['Bleu', '#1f4fa0', '#ffffff'];
    var homeName = o.team || 'Mon équipe', awayName = o.oppName || 'Adversaire';
    var E = S.E = Engine({ dur: S.dur * GS, home: { name: homeName, code: codeOf(homeName), form: S.form, names: o.names, cap: o.cap, cons: S.cons, ins: insOf(S, S.form) }, away: { name: awayName, code: o.oppName ? codeOf(awayName) : 'ADV', form: S.oppForm, cons: PROFILES[prof][1] } });
    S.kits = [
      { shirt: kit[1], shorts: shade(kit[1], -0.35), socks: kit[1], trim: kit[2] || '#ffffff' },
      { shirt: ok[1], shorts: shade(ok[1], -0.35), socks: ok[1], trim: ok[2] || '#ffffff' }
    ];
    S.gkKits = [{ shirt: '#b5e61d', shorts: '#1a1a1a', socks: '#b5e61d', trim: '#1a1a1a' }, { shirt: '#7b2cbf', shorts: '#1a1a1a', socks: '#7b2cbf', trim: '#f6f0e1' }];
    var refKit = { shirt: '#161616', shorts: '#161616', socks: '#161616', trim: GOLD };
    S.root.appendChild(topBar('Le match BE+', homeName + ' – ' + awayName + ' · consignes : ' + consSummary(S.cons), function () { if (window.confirm('Quitter le match ?')) close(); }));
    var stage = S.stage = el('div', { class: 'm-stage' }); S.root.appendChild(stage);
    // rendu
    var renderer = S.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    var mobile = /iPhone|iPad|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.6 : 2)); renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
    renderer.domElement.className = 'm-gl'; stage.appendChild(renderer.domElement);
    var scene = S.scene = new THREE.Scene(), V = S.V = Visuals(THREE);
    var sky = document.createElement('canvas'); sky.width = 4; sky.height = 256; var sg = sky.getContext('2d'), grd = sg.createLinearGradient(0, 0, 0, 256); grd.addColorStop(0, '#1b4468'); grd.addColorStop(0.5, '#4f86ab'); grd.addColorStop(0.85, '#a9c9d8'); grd.addColorStop(1, '#d6e4e6'); sg.fillStyle = grd; sg.fillRect(0, 0, 4, 256);
    scene.background = V.tex(sky); scene.fog = new THREE.Fog(V.col('#b4cdd8'), 220, 760);
    scene.add(new THREE.HemisphereLight(V.col('#dfe9ff'), V.col('#20402a'), 0.75));
    var sun = new THREE.DirectionalLight(V.col('#fff4e0'), 0.95); sun.position.set(-30, 70, 40); scene.add(sun);
    var fill = new THREE.DirectionalLight(V.col('#bcd6ff'), 0.35); fill.position.set(40, 50, -50); scene.add(fill);
    V.stadium(scene); S.lake = V.lake(scene);
    var cam = S.cam = new THREE.PerspectiveCamera(30, 1, 0.3, 1100); cam.position.set(0, 25, 70);
    // joueurs
    S.rigs = [];
    E.all.forEach(function (p, k) {
      var kt = p.role === 'G' ? S.gkKits[p.T.id] : S.kits[p.T.id];
      var R = V.player(kt, { num: p.num, name: p.name, skin: p.skin, hair: p.hair, hcol: p.hcol, h: p.h, keeper: p.role === 'G', cap: p.cap, boot: k % 3 });
      scene.add(R.root); scene.add(R.shadow); R.p = p; p.seed = k * 1.7; S.rigs.push(R);
    });
    var RR = V.player(refKit, { skin: 1, hair: 3, hcol: 0, h: 1.8, boot: 0 }); scene.add(RR.root); scene.add(RR.shadow); RR.p = E.ref; E.ref.seed = 3; S.rigs.push(RR);
    var B = S.ballV = V.ball(); scene.add(B.mesh); scene.add(B.shadow);
    // habillage TV
    var hk = S.kits[0].shirt, ak = S.kits[1].shirt;
    S.hud = {
      score: el('div', { class: 'm-score', 'aria-live': 'off' }), cam: el('div', { class: 'm-cam' }), replay: el('div', { class: 'm-replay' }, 'RALENTI'), sub: el('div', { class: 'm-sub', 'aria-live': 'polite' }), third: el('div', { class: 'm-third' }),
      radar: el('canvas', { class: 'm-radar', width: 312, height: 202 }), rot: el('div', { class: 'm-rot' }, '↻ Tournez le téléphone pour le grand écran')
    };
    S.hud.score.innerHTML = '<span class="m-be">BE+</span><span class="m-k" style="background:' + hk + '"></span><span class="m-tm">' + esc(E.teams[0].code) + '</span><span class="m-sc">0 – 0</span><span class="m-tm">' + esc(E.teams[1].code) + '</span><span class="m-k" style="background:' + ak + '"></span><span class="m-clk">0\'</span>';
    Object.keys(S.hud).forEach(function (k) { stage.appendChild(S.hud[k]); });
    S.hud.sub.style.opacity = 0; setTimeout(function () { if (S.hud) S.hud.rot.style.display = 'none'; }, 7000);
    // barre de réalisation
    var bar = el('div', { class: 'm-bar', role: 'toolbar', 'aria-label': 'Réalisation' }); S.root.appendChild(bar);
    S.angle = 'auto'; S.angBtns = {};
    ANG.forEach(function (a) { var b = el('button', { type: 'button', class: 'm-chip', 'aria-pressed': String(a[0] === 'auto') }, a[1]); b.onclick = function () { S.angle = a[0]; Object.keys(S.angBtns).forEach(function (k) { S.angBtns[k].setAttribute('aria-pressed', String(k === a[0])); }); S.cut = true; }; S.angBtns[a[0]] = b; bar.appendChild(b); });
    bar.appendChild(el('span', { class: 'm-sep' }));
    bar.appendChild(el('button', { type: 'button', class: 'm-chip m-cons', onclick: function () { showConsignes(); } }, '⚙ Consignes'));
    var pz = el('button', { type: 'button', class: 'm-chip', onclick: function () { S.paused = !S.paused; pz.textContent = S.paused ? '▶ Reprendre' : '⏸ Pause'; if (!S.paused) S.last = performance.now(); } }, '⏸ Pause'); bar.appendChild(pz); S.pauseBtn = pz;
    var sb = S.spdBtn = el('button', { type: 'button', class: 'm-chip', title: 'Vitesse du jeu : ×0,5, ×1, ×1,5 ou ×2', onclick: function () { setSpeed(S, SPEEDS[(SPEEDS.indexOf(S.speed) + 1) % SPEEDS.length]); } }, ''); bar.insertBefore(sb, pz); setSpeed(S, S.speed);
    var rd = el('button', { type: 'button', class: 'm-chip', 'aria-pressed': 'true', onclick: function () { var on = S.hud.radar.style.display === 'none'; S.hud.radar.style.display = on ? '' : 'none'; rd.setAttribute('aria-pressed', String(on)); } }, 'Radar'); bar.appendChild(rd);
    S.fsBtn = el('button', { type: 'button', class: 'm-chip m-fs', onclick: function () { toggleFull(S); } }, ''); bar.appendChild(S.fsBtn); setFullUi(S);
    // sur téléphone, les commandes utiles d'abord (Pause, Vitesse, Plein écran), les caméras ensuite
    var first = bar.firstChild, sep = bar.querySelector('.m-sep');
    [pz, sb, S.fsBtn, bar.querySelector('.m-chip.m-cons'), rd].forEach(function (b) { if (b) bar.insertBefore(b, first); });
    if (sep) bar.insertBefore(sep, first);
    S.onResize = function () { var w = stage.clientWidth || 1, h = stage.clientHeight || 1; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
    window.addEventListener('resize', S.onResize); S.onResize(); setTimeout(S.onResize, 250);
    // enregistrement des images pour les ralentis (30 images/s, 8 s)
    S.buf = []; S.bufN = 240; S.clips = []; S.replay = null; S.focus = new THREE.Vector3(0, 0, 0); S.camPos = cam.position.clone(); S.camLook = new THREE.Vector3(); S.shot = 'large'; S.shotT = 0; S.recAcc = 0; S.subQ = []; S.lastSay = -9; S.replaysDone = 0;
    S.paused = false; S.last = performance.now(); S.acc = 0;
    say('Coup d’envoi ! ' + E.teams[0].name + ' face à ' + E.teams[1].name + '. Consignes du coach : ' + consSummary(S.cons).toLowerCase() + '.', true);
    loop();
  }
  function consSummary(c) { return 'pressing ' + consLabel('press', c.press).toLowerCase() + ', bloc ' + consLabel('bloc', c.bloc).toLowerCase() + ', ' + consLabel('larg', c.larg).toLowerCase() + ', ' + consLabel('style', c.style).toLowerCase(); }

  /* ----- commentaire ----- */
  function say(txt, force) {
    var S = cur; if (!S || S.voice === 'off') return; var now = performance.now();
    if (!force && now - S.lastSay < 2200) return; S.lastSay = now;
    S.hud.sub.textContent = txt; S.hud.sub.style.opacity = 1; clearTimeout(S.subT); S.subT = setTimeout(function () { if (cur === S) S.hud.sub.style.opacity = 0; }, 3600);
    if (S.voice === 'voix' && window.speechSynthesis && window.SpeechSynthesisUtterance) {
      try { var u = new SpeechSynthesisUtterance(txt); u.lang = 'fr-FR'; u.rate = 1.08; var vs = speechSynthesis.getVoices().filter(function (v) { return /^fr/i.test(v.lang); }); if (vs[0]) u.voice = vs[0]; if (force) speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {}
    }
  }
  function nm(p) { return p && p.name ? p.name : ''; }
  function onEvent(ev) {
    var S = cur, E = S.E, T = ev.team != null ? E.teams[ev.team] : null;
    switch (ev.type) {
      case 'goal':
        lowerThird('BUT !', ev.min + '\' · ' + nm(ev.by) + ' · ' + T.code + ' ' + E.score[0] + ' – ' + E.score[1] + ' ' + E.teams[1].code);
        say(pick(['BUUUT ! ', 'Et c’est au fond ! ', 'BUT ! ']) + nm(ev.by) + ' ' + pick(['fait trembler les filets', 'ne tremble pas', 'conclut l’action']) + ' pour ' + T.name + ' ! ' + E.score[0] + ' à ' + E.score[1] + '.', true);
        S.director = { mode: 'celeb', t0: performance.now(), scorer: ev.by };
        S.pendingReplay = { t: E.t, goal: true, title: 'But de ' + nm(ev.by) + ' (' + ev.min + '\')' };
        if (S.replays) E.hold = true;
        break;
      case 'shot':
        if (ev.out !== 'goal') say(pick(['Frappe de ', 'Tentative de ', 'Ça tire ! ']) + nm(ev.by) + (ev.xg > 0.25 ? ', grosse occasion !' : ev.xg < 0.06 ? ', de loin…' : '…'));
        if (ev.xg > 0.16 && ev.out !== 'goal' && S.replays && S.replaysDone < 4) S.pendingReplay = { t: E.t, goal: false, title: 'Occasion de ' + nm(ev.by) + ' (' + ev.min + '\')', after: 1.6 };
        S.shotCam = { t: performance.now(), team: ev.team };
        break;
      case 'save': say(ev.catch ? 'Le gardien s’interpose et capte le ballon.' : 'Parade du gardien ! Il repousse.', true); break;
      case 'goalkick': say(pick(['Six mètres.', 'Sortie de but.', 'Le ballon file à côté. Six mètres.'])); break;
      case 'corner': say('Corner pour ' + T.name + '.'); break;
      case 'throw': break;
      case 'offside': say(pick(['Hors-jeu ! ', 'Le drapeau se lève : hors-jeu. ', 'Coup de sifflet, hors-jeu ! ']) + nm(ev.by) + ' était parti trop tôt. Coup franc indirect pour ' + E.teams[1 - ev.team].name + '.', true); lowerThird('HORS-JEU', ev.min + '\' · ' + nm(ev.by) + ' · ' + T.code); break;
      case 'foul': say('Faute de ' + nm(ev.by) + ' sur ' + nm(ev.on) + (ev.box ? ' dans la surface… PENALTY pour ' + T.name + ' !' : '. Coup franc pour ' + T.name + '.'), true); if (ev.box) lowerThird('PENALTY', ev.min + '\' · faute sur ' + nm(ev.on) + ' · ' + T.code); break;
      case 'card': lowerThird('CARTON JAUNE', ev.min + '\' · ' + nm(ev.by) + ' · ' + T.code); setTimeout(function () { if (cur === S) say('Carton jaune pour ' + nm(ev.by) + '.', true); }, 2300); break;
      case 'freekick': break;
      case 'penalty': break;
      case 'rec': if (ev.f > 0 && ev.team === 0) say('Récupération haute de ' + nm(ev.by) + ' ! Le pressing paie.'); else if (ev.f > 10) say('Ballon récupéré très haut par ' + nm(ev.by) + '.'); break;
      case 'through': say('Ballon en profondeur de ' + nm(ev.by) + '…'); break;
      case 'cross': say('Centre de ' + nm(ev.by) + '…'); break;
      case 'long': if (Math.random() < 0.3) say('Long ballon de ' + nm(ev.by) + '.'); break;
      case 'half': halfTime(); break;
      case 'end': fullTime(); break;
      case 'cons': say('Le coach a changé ses consignes : ' + consSummary(E.teams[0].cons).toLowerCase() + '.', true); break;
    }
  }
  function lowerThird(a, b) { var S = cur, t = S.hud.third; t.innerHTML = '<b>' + esc(a) + '</b><span>' + esc(b) + '</span>'; t.style.display = 'flex'; clearTimeout(S.ltT); S.ltT = setTimeout(function () { if (cur === S) t.style.display = 'none'; }, 5200); }

  /* ----- réalisation : caméras ----- */
  function snapFrame(S) {
    var E = S.E, f = new Float32Array(S.rigs.length * 9 + 4), k = 0;
    S.rigs.forEach(function (R) { var p = R.p; f[k++] = p.x; f[k++] = p.z; f[k++] = p.yaw; f[k++] = p.spd; f[k++] = p.phase; f[k++] = ACT.indexOf(p.act); f[k++] = p.actT; f[k++] = p.actDur; f[k++] = (p.actSide || 1) + (p.diveHigh ? 10 : 0) + (p.hold > 0 ? 100 : 0); });
    f[k++] = E.ball.x; f[k++] = E.ball.y; f[k++] = E.ball.z; f[k++] = E.ball.spin; f.t = E.t; return f;
  }
  var ACT = [null, 'kick', 'pass', 'tackle', 'head', 'dive', 'catch', 'celebrate'];
  function frameState(f, i) { var k = i * 9; var aux = f[k + 8]; return { x: f[k], z: f[k + 1], yaw: f[k + 2], spd: f[k + 3], phase: f[k + 4], act: ACT[f[k + 5]] || null, actT: f[k + 6], actDur: f[k + 7], actSide: (aux % 10) > 0.5 ? 1 : -1, diveHigh: (aux % 100) >= 10, hold: aux >= 100 }; }
  function shotParams(S, shot, F, attDir, carrier) {
    var w = S.stage.clientWidth || 1, h = S.stage.clientHeight || 1, asp = w / h, port = asp < 1;
    var o = { pos: new THREE.Vector3(), look: new THREE.Vector3(), hfov: 40 };
    switch (shot) {
      case 'tv': o.pos.set(F.x * 0.8, 22, HW + 36); o.look.set(F.x, 0, F.z * 0.55 + 2); o.hfov = Math.abs(F.x) > 30 ? 34 : 40; break;
      case 'large': o.pos.set(F.x * 0.45, 36, HW + 52); o.look.set(F.x * 0.6, 0, 0); o.hfov = 66; break;
      case 'proche': o.pos.set(F.x * 0.96, 7.5, HW + 15); o.look.set(F.x, 1, F.z); o.hfov = 21; break;
      case 'but': o.pos.set(attDir * (HL + 7.5), 7.5, F.z * 0.25 + (F.z > 0 ? -5 : 5)); o.look.set(F.x, 1, F.z * 0.9); o.hfov = 50; break;
      case 'spider': o.pos.set(F.x - attDir * 15, 14, F.z * 0.8 + 7); o.look.set(F.x + attDir * 7, 0, F.z); o.hfov = 58; break;
      case 'tactique': o.pos.set(0, 98, 26); o.look.set(0, 0, 0); o.hfov = port ? 70 : 74; break;
      case 'joueur': var c = carrier || { x: F.x, z: F.z, yaw: 0 }, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw); o.pos.set(c.x - fx * 5.5, 2.8, c.z - fz * 5.5); o.look.set(c.x + fx * 10, 1, c.z + fz * 10); o.hfov = 64; break;
    }
    if (port && shot === 'tactique') { o.pos.set(0.01, 110, 0); o.look.set(0, 0, 0); }
    // téléphone en vertical : caméra plus haute et plus plongeante, le terrain remplit l'écran au lieu des tribunes
    if (port && shot === 'tv') { o.pos.y *= 1.6; o.pos.z -= 6; o.look.z -= 3; }
    var vf = 2 * Math.atan(Math.tan(o.hfov * Math.PI / 360) / Math.max(asp, port ? (shot === 'tactique' ? 0.42 : 0.85) : 0.5)) * 180 / Math.PI; o.vfov = clamp(vf, 8, 85);
    return o;
  }
  function autoShot(S, now) {
    var E = S.E, d = S.director;
    if (d && d.mode === 'celeb') { if (now - d.t0 < 2600) return 'proche'; S.director = null; }
    if (E.state === 'kickoff' || E.state === 'reset') return 'large';
    if (E.state === 'restart' && E.restart && (E.restart.type === 'corner' || E.restart.type === 'penalty' || E.restart.type === 'freekick' && !E.restart.ind && E.ball.x * E.restart.T.dir > HL - 32)) return 'but';
    var o = E.ball.owner, poss = E.poss, att = poss ? E.ball.x * poss.dir : 0;
    if (S.shotCam && now - S.shotCam.t < 1800) return S.shot === 'proche' ? 'proche' : 'tv';
    if (now - S.shotT < 4000) return S.shot;
    if (att > 30 && o && Math.random() < 0.4) return 'proche';
    if (att < 10 && Math.random() < 0.12) return 'spider';
    if (Math.random() < 0.06) return 'large';
    return 'tv';
  }
  function updateCamera(S, dt, now, F, attDir, carrier, replay) {
    var want = replay ? replay.cam : S.angle === 'auto' ? autoShot(S, now) : S.angle;
    var cut = want !== S.shot || S.cut; if (cut) { S.shot = want; S.shotT = now; S.cut = false; }
    var P = shotParams(S, want, F, attDir, carrier), k = cut ? 1 : 1 - Math.exp(-dt * (want === 'joueur' ? 5 : want === 'proche' ? 6 : 3.2));
    S.camPos.lerp(P.pos, k); S.camLook.lerp(P.look, k);
    S.cam.position.copy(S.camPos); S.cam.lookAt(S.camLook);
    if (Math.abs(S.cam.fov - P.vfov) > 0.05) { S.cam.fov = cut ? P.vfov : S.cam.fov + (P.vfov - S.cam.fov) * k; S.cam.updateProjectionMatrix(); }
    S.hud.cam.textContent = (S.angle === 'auto' && !replay ? 'Réal. auto · ' : '') + CAM_NAME[want];
  }

  /* ----- la boucle ----- */
  function loop() {
    var S = cur; if (!S) return;
    S.raf = requestAnimationFrame(loop);
    var now = performance.now(), rdt = Math.min(0.1, (now - S.last) / 1000); S.last = now;
    var E = S.E; if (!E) return;
    if (S.lake) S.lake.tick(now);
    if (!S.paused && !S.card) {
      if (S.replay) stepReplay(S, rdt, now);
      else {
        S.acc += rdt * GS * (S.speed || 1); var h = 1 / 60, n = 0;
        while (S.acc >= h && n < 14) { E.step(h); S.acc -= h; n++; while (E.out.length) onEvent(E.out.shift()); if (S.card) break; }
        if (n >= 14) S.acc = 0;
        S.recAcc += rdt; if (S.recAcc >= 1 / 30) { S.recAcc = 0; S.buf.push(snapFrame(S)); if (S.buf.length > S.bufN) S.buf.shift(); }
        if (S.pendingReplay && (S.pendingReplay.goal ? (performance.now() - (S.director ? S.director.t0 : 0) > 2700 || !S.director) : E.t - S.pendingReplay.t > (S.pendingReplay.after || 1.5))) startReplay(S);
      }
    }
    if (!S.replay) {
      // dessin du direct
      var ballP = new THREE.Vector3(E.ball.x, E.ball.y, E.ball.z), dk = 1 - Math.exp(-rdt * 3.5);
      var fx = E.ball.x + (E.ball.owner ? Math.sin(E.ball.owner.yaw) * 4 : E.ball.vx * 0.25), fz = E.ball.z + (E.ball.owner ? Math.cos(E.ball.owner.yaw) * 2 : E.ball.vz * 0.25);
      if (S.director && S.director.mode === 'celeb' && S.director.scorer) { fx = S.director.scorer.x; fz = S.director.scorer.z; }
      S.focus.x += (fx - S.focus.x) * dk; S.focus.z += (fz - S.focus.z) * dk;
      var attDir = E.poss ? E.poss.dir : 1; if (E.state === 'restart' && E.restart) attDir = E.restart.T.dir;
      if (S.shot === 'but' && S.lockDir) attDir = S.lockDir; else S.lockDir = attDir;
      S.rigs.forEach(function (R) { var p = R.p; R.p.ready = p.role === 'G' && E.state === 'play' && E.ball.x * p.T.dir < -15 && !p.act; V_pose(S, R, p, Math.atan2(E.ball.x - p.x, E.ball.z - p.z)); });
      drawBall(S, E.ball.x, E.ball.y, E.ball.z, E.ball.spin);
      rings(S);
      updateCamera(S, rdt, now, S.focus, attDir, E.ball.owner || nearestTo(E, E.ball), null);
      hudScore(S); drawRadar(S, null);
    }
    S.renderer.render(S.scene, S.cam);
  }
  function V_pose(S, R, s, look) { S.V.pose(R, s, look); }
  // repères de couleur au sol : visibles en vue tactique et en plan large (comme dans un jeu vidéo)
  function rings(S) { var on = S.shot === 'tactique' || S.shot === 'large', k = S.shot === 'tactique' ? 2.6 : 1.4; S.rigs.forEach(function (R) { R.ring.visible = on && !R.p.ref; if (on) R.ring.scale.setScalar(k); }); }
  function nearestTo(E, b) { var best = null, bd = 1e9; E.all.forEach(function (p) { var d = hyp(p.x - b.x, p.z - b.z); if (d < bd) { bd = d; best = p; } }); return best; }
  function drawBall(S, x, y, z, spin) { var B = S.ballV; B.mesh.position.set(x, y, z); B.mesh.rotation.set(spin, spin * 0.3, 0); B.shadow.position.set(x, 0.021, z); var k = clamp(1 - y / 8, 0.3, 1); B.shadow.scale.set(0.35 * k, 1, 0.35 * k); }
  function hudScore(S) { var E = S.E, sc = S.hud.score; sc.querySelector('.m-sc').textContent = E.score[0] + ' – ' + E.score[1]; sc.querySelector('.m-clk').textContent = (E.state === 'end' ? 90 : Math.min(90, Math.floor(E.t / E.dur * 90))) + '\''; }
  function drawRadar(S, fr) {
    var c = S.hud.radar; if (c.style.display === 'none') return; var g = c.getContext('2d'), W = c.width, Hh = c.height, E = S.E;
    g.clearRect(0, 0, W, Hh); g.strokeStyle = 'rgba(246,240,225,.5)'; g.lineWidth = 2; g.strokeRect(6, 6, W - 12, Hh - 12); g.beginPath(); g.moveTo(W / 2, 6); g.lineTo(W / 2, Hh - 6); g.stroke(); g.beginPath(); g.arc(W / 2, Hh / 2, 16, 0, Math.PI * 2); g.stroke();
    var px = function (x) { return 6 + (x + HL) / (2 * HL) * (W - 12); }, pz = function (z) { return 6 + (z + HW) / (2 * HW) * (Hh - 12); };
    var cols = [S.kits[0].shirt, S.kits[1].shirt];
    S.rigs.forEach(function (R, i) { var st = fr ? frameState(fr, i) : R.p; if (R.p.ref) return; g.fillStyle = R.p.role === 'G' ? S.gkKits[R.p.T.id].shirt : cols[R.p.T.id]; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.arc(px(st.x), pz(st.z), 5, 0, Math.PI * 2); g.fill(); g.stroke(); });
    var b = fr ? { x: fr[S.rigs.length * 9], z: fr[S.rigs.length * 9 + 2] } : E.ball; g.fillStyle = GOLD; g.beginPath(); g.arc(px(b.x), pz(b.z), 4, 0, Math.PI * 2); g.fill();
  }

  /* ----- ralentis ----- */
  function startReplay(S) {
    var pr = S.pendingReplay; S.pendingReplay = null; if (!S.replays || S.buf.length < 30) { S.E.hold = false; return; }
    var E = S.E, last = S.buf.length - 1, endT = S.buf[last].t, startT = pr.t - (pr.goal ? 4.2 : 3.4), from = 0;
    for (var i = 0; i < S.buf.length; i++) if (S.buf[i].t >= startT) { from = i; break; }
    var frames = S.buf.slice(from); if (frames.length < 20) { E.hold = false; return; }
    if (pr.goal) S.clips.push({ frames: frames, title: pr.title });
    var bx = frames[frames.length - 1][S.rigs.length * 9];
    var cams = pr.goal ? [pick(['but', 'spider']), 'proche'] : ['but'];
    S.replay = { frames: frames, i: 0, t: 0, cams: cams, k: 0, cam: cams[0], dir: bx >= 0 ? 1 : -1, speed: 0.55, title: pr.title, goal: pr.goal };
    if (!pr.goal) S.replaysDone++;
    S.hud.replay.style.display = 'block'; S.hud.replay.textContent = 'RALENTI'; S.cut = true;
  }
  function stepReplay(S, dt, now) {
    var R = S.replay, n = R.frames.length;
    R.t += dt * 30 * R.speed; var i = Math.floor(R.t);
    if (i >= n - 1) {
      R.k++; if (R.k < R.cams.length && !R.single) { R.cam = R.cams[R.k]; R.t = Math.max(0, n - 75); S.cut = true; return; }
      endReplay(S); return;
    }
    var a = R.frames[i], b = R.frames[i + 1], u = R.t - i;
    S.rigs.forEach(function (Rg, j) {
      var sa = frameState(a, j), sb = frameState(b, j), s = { x: sa.x + (sb.x - sa.x) * u, z: sa.z + (sb.z - sa.z) * u, yaw: sa.yaw + Math.atan2(Math.sin(sb.yaw - sa.yaw), Math.cos(sb.yaw - sa.yaw)) * u, spd: sa.spd, phase: sa.phase + (((sb.phase - sa.phase) % 6.2832 + 6.2832) % 6.2832) * u, act: sa.act, actT: sa.actT + (sa.act === sb.act ? (sb.actT - sa.actT) * u : 0), actDur: sa.actDur, actSide: sa.actSide, diveHigh: sa.diveHigh, hold: sa.hold, seed: Rg.p.seed, ready: false };
      S.V.pose(Rg, s, null);
    });
    var N = S.rigs.length * 9, bx = a[N] + (b[N] - a[N]) * u, by = a[N + 1] + (b[N + 1] - a[N + 1]) * u, bz = a[N + 2] + (b[N + 2] - a[N + 2]) * u;
    drawBall(S, bx, by, bz, a[N + 3]);
    var F = new THREE.Vector3(bx, 0, bz);
    if (!R.f) R.f = F.clone(); R.f.lerp(F, 1 - Math.exp(-dt * 4)); if (S.cut) R.f.copy(F);
    var carrier = null; var bd = 1e9; S.rigs.forEach(function (Rg, j) { if (Rg.p.ref) return; var st = frameState(a, j), d = hyp(st.x - bx, st.z - bz); if (d < bd) { bd = d; carrier = st; } });
    rings(S);
    updateCamera(S, dt, now, R.f, R.dir, carrier, R);
    drawRadar(S, a);
  }
  function endReplay(S) {
    var R = S.replay; S.replay = null; S.hud.replay.style.display = 'none'; S.E.hold = false; S.cut = true;
    if (R && R.onEnd) R.onEnd();
  }

  /* ----- consignes en cours de match, mi-temps, fin ----- */
  function card(html, buttons) {
    var S = cur, c = el('div', { class: 'm-card' }), d = el('div'); d.innerHTML = html; c.appendChild(d);
    var r = el('div', { class: 'm-row' }); buttons.forEach(function (b) { r.appendChild(el('button', { type: 'button', class: 'm-btn' + (b[2] ? ' m-go' : ''), onclick: function () { b[1](c); } }, b[0])); }); d.appendChild(r);
    S.stage.appendChild(c); S.card = c; return { c: c, d: d };
  }
  function closeCard() { var S = cur; if (S.card) { S.card.remove(); S.card = null; } S.last = performance.now(); }
  function showConsignes(after) {
    var S = cur, E = S.E, cons = Object.assign({}, E.teams[0].cons);
    var k = card('<h3>Consignes en cours de match</h3><p class="m-intro">' + E.minuteOf() + 'e minute · ' + E.score[0] + ' – ' + E.score[1] + '. Changez ce que vous voulez : l’équipe applique tout de suite, et l’analyse comparera l’avant et l’après.</p>', [
      ['Appliquer', function () { var ch = {}; Object.keys(cons).forEach(function (x) { if (cons[x] !== E.teams[0].cons[x]) ch[x] = cons[x]; }); if (Object.keys(ch).length) { E.setCons(ch); while (E.out.length) onEvent(E.out.shift()); S.cons = Object.assign({}, E.teams[0].cons); saveSettings(); } closeCard(); if (after) after(); }, true],
      ['Annuler', function () { closeCard(); if (after) after(); }]
    ]);
    var box = el('div'); consForm(box, cons);
    var H = E.teams[0], pend = H.players.map(function (p) { return p.insSel; }), ib = el('div');
    box.appendChild(el('div', { class: 'm-lbl' }, 'Consignes individuelles'));
    insForm(ib, H.form, H.players.map(function (p) { return p.name; }), function (i) { return pend[i]; }, function (i, v) { pend[i] = v; }, cons);
    box.appendChild(ib);
    k.d.insertBefore(box, k.d.lastChild);
    // le bouton Appliquer prend aussi les consignes individuelles
    var ap = k.d.querySelector('.m-go'), old = ap.onclick;
    ap.addEventListener('click', function () { var ch = false; pend.forEach(function (v, i) { if (H.players[i].insSel !== v) { E.setIns(i, v); ch = true; } }); if (ch) { S.insBy[H.form] = pend.slice(); saveSettings(); } }, true);
    void old;
  }
  function halfTime() {
    var S = cur, E = S.E, A = analyse(E);
    say('C’est la mi-temps. ' + E.teams[0].name + ' ' + E.score[0] + ', ' + E.teams[1].name + ' ' + E.score[1] + '.', true);
    var html = '<h3>Mi-temps</h3><div class="m-big">' + E.score[0] + ' <small>' + esc(E.teams[0].code) + ' · ' + esc(E.teams[1].code) + '</small> ' + E.score[1] + '</div>' +
      '<table class="m-tab">' + A.rows.slice(0, 7).map(function (r) { return '<tr><td>' + r[1] + '</td><td>' + r[0] + '</td><td>' + r[2] + '</td></tr>'; }).join('') + '</table>' +
      '<p class="m-intro" style="font-size:13px">Premier bilan : ' + esc(A.cards[0].title) + ' — ' + A.cards[0].tip + '</p>';
    var cnt = 12, k = card(html, [['▶ 2e mi-temps', function () { go(); }, true], ['⚙ Changer les consignes', function () { clearInterval(tm); closeCard(); showConsignes(function () { go(); }); }]]);
    var lab = k.d.querySelector('.m-go'); var tm = setInterval(function () { if (cur !== S) return clearInterval(tm); if (S.card !== k.c) return clearInterval(tm); cnt--; lab.textContent = '▶ 2e mi-temps (' + cnt + ')'; if (cnt <= 0) { clearInterval(tm); go(); } }, 1000);
    function go() { clearInterval(tm); if (S.card) closeCard(); E.secondHalf(); S.cut = true; say('C’est reparti pour la seconde période !', true); }
  }
  function fullTime() {
    var S = cur, E = S.E; say('Coup de sifflet final ! ' + E.teams[0].name + ' ' + E.score[0] + ', ' + E.teams[1].name + ' ' + E.score[1] + '.', true);
    setTimeout(function () { if (cur === S) showAnalysis(); }, 1800);
  }

  /* ----- écran 3 : l'analyse ----- */
  function showAnalysis() {
    var S = cur, E = S.E, A = analyse(E), H = E.teams[0], O = E.teams[1];
    if (S.raf) cancelAnimationFrame(S.raf); S.raf = null;
    var keep = S.renderer.domElement; S.root.innerHTML = '';
    S.root.appendChild(topBar('Analyse du match', H.name + ' ' + E.score[0] + ' – ' + E.score[1] + ' ' + O.name));
    var sc = el('div', { class: 'm-scroll' }); S.root.appendChild(sc);
    var h = '<div class="m-big">' + E.score[0] + ' <small>' + esc(H.code) + ' · ' + esc(O.code) + '</small> ' + E.score[1] + '</div>' +
      '<p class="m-intro" style="text-align:center"><b style="color:' + GOLD + '">' + esc(A.verdict) + '</b><br>Note de vos choix : <b>' + String(A.note).replace('.', ',') + '/10</b> · Adversaire : ' + esc(PROFILES[S.oppProfile][0].toLowerCase()) + '</p>';
    sc.appendChild(el('div', null, h));
    sc.appendChild(el('div', { class: 'm-lbl' }, 'Vos choix tactiques'));
    var cards = el('div', { class: 'm-cards' }); var VL = { ok: 'Payant', mid: 'Mitigé', ko: 'À revoir' };
    A.cards.forEach(function (c) { cards.appendChild(el('div', { class: 'm-c ' + c.v }, '<h4>' + esc(c.title) + '<em>' + VL[c.v] + '</em></h4><p>' + c.txt + '</p><p class="tip">' + c.tip + '</p>')); });
    sc.appendChild(cards);
    if (A.segs.length) {
      sc.appendChild(el('div', { class: 'm-lbl' }, 'Vos changements en cours de match'));
      A.segs.forEach(function (s) {
        var f2 = function (x) { return x.toFixed(2).replace('.', ','); };
        sc.appendChild(el('div', { class: 'm-c' + (s.after.xg - s.after.xga > s.before.xg - s.before.xga ? ' ok' : ' mid') }, '<h4>' + s.min + 'e minute<em>' + esc(s.ch) + '</em></h4><p>Avant : possession ' + s.before.poss + ' %, xG ' + f2(s.before.xg) + ' pour / ' + f2(s.before.xga) + ' contre, ' + s.before.rec + ' récupération(s) haute(s), score ' + s.before.g[0] + '-' + s.before.g[1] + '.</p><p>Après : possession ' + s.after.poss + ' %, xG ' + f2(s.after.xg) + ' pour / ' + f2(s.after.xga) + ' contre, ' + s.after.rec + ' récupération(s) haute(s), score ' + s.after.g[0] + '-' + s.after.g[1] + '.</p>'));
      });
    }
    sc.appendChild(el('div', { class: 'm-lbl' }, 'Joueur par joueur'));
    sc.appendChild(playerTable(E));
    sc.appendChild(el('div', { class: 'm-lbl' }, 'Les chiffres'));
    sc.appendChild(el('table', { class: 'm-tab' }, '<tr><td>' + esc(H.code) + '</td><td></td><td>' + esc(O.code) + '</td></tr>' + A.rows.map(function (r) { return '<tr><td>' + r[1] + '</td><td>' + r[0] + '</td><td>' + r[2] + '</td></tr>'; }).join('')));
    sc.appendChild(el('div', { class: 'm-lbl' }, 'Sur le terrain'));
    var maps = el('div', { class: 'm-maps' });
    maps.appendChild(mapFig(E, 'heat', 'Où votre équipe a touché le ballon (vous attaquez vers la droite)'));
    maps.appendChild(mapFig(E, 'rec', 'Vos récupérations (or) et vos frappes (cercle plein = but)'));
    sc.appendChild(maps);
    sc.appendChild(el('div', { class: 'm-lbl' }, 'Moments clés'));
    var ul = el('ul', { class: 'm-key' }), items = [];
    E.log.forEach(function (l) { if (l.type === 'goal') items.push([l.min, '⚽ But de ' + esc(l.by) + ' (' + esc(E.teams[l.team].code) + ')' + (l.xg ? ' · occasion à ' + Math.round(l.xg * 100) + ' %' : '')]); if (l.type === 'off') items.push([l.min, '🚩 Hors-jeu de ' + esc(l.by) + ' (' + esc(E.teams[l.team].code) + ')']); if (l.type === 'card') items.push([l.min, '🟨 Carton jaune pour ' + esc(l.by) + ' (' + esc(E.teams[l.team].code) + ')']); if (l.type === 'pen') items.push([l.min, '⚑ Penalty pour ' + esc(E.teams[l.team].code) + ' (faute sur ' + esc(l.by) + ')']); if (l.type === 'ins') items.push([l.min, '⚙ ' + esc(E.teams[0].players[l.i].name) + ' (' + esc(posteNom(E.teams[0].players[l.i].poste)) + ') : ' + esc(INS_BY[l.key][1].toLowerCase())]); if (l.type === 'cons') items.push([l.min, '⚙ Changement de consignes : ' + esc(Object.keys(l.cons).map(function (k) { return CONS_BY[k][1].toLowerCase() + ' ' + consLabel(k, l.cons[k]).toLowerCase(); }).join(', '))]); });
    E.teams.forEach(function (T) { T.st.shotList.forEach(function (s) { if (s.out !== 'goal' && s.xg > 0.2) items.push([s.min, (s.out === 'save' ? '🧤 Arrêt sur la frappe de ' : '✕ Occasion manquée par ') + esc(s.by) + ' (' + esc(T.code) + ', ' + Math.round(s.xg * 100) + ' %)']); }); });
    items.push([45, 'Mi-temps']); items.sort(function (a, b) { return a[0] - b[0]; });
    items.forEach(function (it) { ul.appendChild(el('li', null, '<b>' + it[0] + '\'</b><span>' + it[1] + '</span>')); });
    sc.appendChild(ul);
    sc.appendChild(el('p', { class: 'm-intro', style: 'font-size:12.5px;margin-top:1rem' }, 'Buts attendus (xG) : la probabilité qu’une frappe finisse au fond, selon la distance et l’angle. Les joueurs suivent vos consignes, mais le hasard d’un match reste : rejouez pour comparer.'));
    var f = el('div', { class: 'm-foot' }), r = el('div', { class: 'm-row', style: 'margin:0' });
    if (S.clips.length) r.appendChild(el('button', { type: 'button', class: 'm-btn m-go', onclick: function () { watchClips(keep); } }, '▶ Revoir les buts (' + S.clips.length + ')'));
    r.appendChild(el('button', { type: 'button', class: 'm-btn' + (S.clips.length ? '' : ' m-go'), onclick: function () { S.cons = Object.assign({}, E.segs[0].cons); disposeScene(S); startMatch(); } }, '↻ Rejouer'));
    r.appendChild(el('button', { type: 'button', class: 'm-btn', onclick: function () { disposeScene(S); showSetup(); } }, '⚙ Changer les consignes'));
    r.appendChild(el('button', { type: 'button', class: 'm-btn', onclick: close }, 'Retour au Banc Tactique'));
    f.appendChild(r); sc.appendChild(f);
  }
  // Bilan de chaque joueur selon sa consigne (calculé sur ce qu'il a vraiment fait pendant le match).
  function playerVerdict(p) {
    var s = p.s, k = p.ins, n = function (x, a, b) { return x + ' ' + (x > 1 ? b : a); };
    if (p.role === 'G') return n(s.tou, 'ballon joué', 'ballons joués') + (p.T.st.saves ? ' · ' + n(p.T.st.saves, 'arrêt', 'arrêts') : '');
    if (k === 'appels') return s.run ? n(s.run, 'appel', 'appels') + ' en profondeur · ' + (s.shB ? n(s.shB, 'frappe', 'frappes') + ' au bout' : 'jamais servi : jouez plus direct pour le trouver') : 'peu d’appels : le ballon n’est pas arrivé assez haut';
    if (k === 'monte') return n(s.hi, 'ballon touché', 'ballons touchés') + ' dans le dernier tiers' + (s.run ? ' · ' + n(s.run, 'montée', 'montées') : '');
    if (k === 'decroche') return n(s.tou, 'ballon touché', 'ballons touchés') + ' · ' + s.pc + '/' + s.pa + ' passes réussies';
    if (k === 'presse' || k === 'marque' || k === 'couvre') return n(s.rec, 'ballon récupéré', 'ballons récupérés') + (s.tk ? ' dont ' + n(s.tk, 'tacle', 'tacles') : '');
    return n(s.tou, 'ballon touché', 'ballons touchés') + ' · ' + n(s.rec, 'récupération', 'récupérations');
  }
  function playerTable(E) {
    var H = E.teams[0], w = el('div', { class: 'm-pt' }), h = '<table class="m-tab m-ptab"><tr><td>Joueur</td><td>Consigne</td><td title="Ballons touchés">Bal.</td><td title="Passes réussies / tentées">Passes</td><td title="Ballons récupérés">Récup.</td><td title="Frappes / buts">Frap.</td></tr>';
    H.players.forEach(function (p) {
      var s = p.s;
      h += '<tr><td><b>' + p.num + '. ' + esc(p.name) + '</b><button type="button" class="m-pf" data-c="' + esc(p.poste) + '">' + esc(posteNom(p.poste)) + ' ›</button></td><td>' + esc(INS_BY[p.ins][1]) + (p.insSel === 'auto' ? ' <i>(auto)</i>' : '') + '<small>' + esc(playerVerdict(p)) + '</small></td><td>' + s.tou + '</td><td>' + s.pc + '/' + s.pa + '</td><td>' + s.rec + '</td><td>' + s.sh + (s.g ? ' · ' + s.g + ' ⚽' : '') + '</td></tr>';
    });
    w.innerHTML = h + '</table>';
    [].forEach.call(w.querySelectorAll('.m-pf'), function (b) { b.onclick = function () { openFiche(b.getAttribute('data-c')); }; });
    return w;
  }
  function disposeScene(S) { if (S.renderer) { try { S.renderer.dispose(); S.renderer.forceContextLoss && S.renderer.forceContextLoss(); } catch (e) {} S.renderer = null; } S.E = null; }
  function mapFig(E, kind, cap) {
    var c = el('canvas', { width: 630, height: 410 }), g = c.getContext('2d'), W = 630, Hh = 410, m = 15;
    g.fillStyle = '#1f5a34'; g.fillRect(0, 0, W, Hh); for (var i = 0; i < 12; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.03)'; g.fillRect(m + i * (W - 2 * m) / 12, m, (W - 2 * m) / 12, Hh - 2 * m); }
    var X = function (f) { return m + (f + HL) / (2 * HL) * (W - 2 * m); }, Z = function (l) { return m + (l + HW) / (2 * HW) * (Hh - 2 * m); };
    var Ht = E.teams[0].st;
    if (kind === 'heat') {
      var mx = 0; for (i = 0; i < 96; i++) mx = Math.max(mx, Ht.heat[i]);
      for (var cz = 0; cz < 8; cz++) for (var cx = 0; cx < 12; cx++) { var v = Ht.heat[cz * 12 + cx] / (mx || 1); if (!v) continue; g.fillStyle = 'rgba(242,179,61,' + (0.12 + v * 0.7).toFixed(2) + ')'; g.fillRect(X(-HL + cx * 105 / 12) + 1, Z(-HW + cz * 68 / 8) + 1, (W - 2 * m) / 12 - 2, (Hh - 2 * m) / 8 - 2); }
    }
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; g.strokeRect(m, m, W - 2 * m, Hh - 2 * m); g.beginPath(); g.moveTo(W / 2, m); g.lineTo(W / 2, Hh - m); g.stroke(); g.beginPath(); g.arc(W / 2, Hh / 2, 9.15 / 105 * (W - 2 * m), 0, 7); g.stroke();
    [-1, 1].forEach(function (s) { g.strokeRect(s > 0 ? X(HL - 16.5) : X(-HL), Z(-20.16), 16.5 / 105 * (W - 2 * m), 40.32 / 68 * (Hh - 2 * m)); });
    if (kind === 'rec') {
      Ht.rec.forEach(function (r) { g.fillStyle = GOLD; g.beginPath(); g.arc(X(r.f), Z(r.l), 5, 0, 7); g.fill(); });
      Ht.shotList.forEach(function (s) { var rr = 5 + s.xg * 22; g.strokeStyle = '#ffffff'; g.lineWidth = 2.5; g.beginPath(); g.arc(X(s.f), Z(s.l), rr, 0, 7); if (s.out === 'goal') { g.fillStyle = 'rgba(255,255,255,.9)'; g.fill(); } g.stroke(); });
    }
    g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '700 16px ' + SP; g.fillText('→ SENS DE VOTRE ATTAQUE', W - 250, Hh - 22);
    var fig = el('figure'); fig.appendChild(c); fig.appendChild(el('figcaption', null, esc(cap))); return fig;
  }
  function watchClips() {
    // revoir les buts : on reconstruit la scène 3D et on rejoue les ralentis enregistrés
    var S = cur, E = S.E, clips = S.clips.slice(), idx = 0;
    S.root.innerHTML = ''; S.root.appendChild(topBar('Les buts du match', 'Ralentis', function () { cancelAnimationFrame(S.raf); showAnalysis(); }));
    var stage = el('div', { class: 'm-stage' }); S.root.appendChild(stage); S.stage = stage; stage.appendChild(S.renderer.domElement);
    Object.keys(S.hud).forEach(function (k) { stage.appendChild(S.hud[k]); }); S.hud.sub.style.opacity = 0; S.hud.third.style.display = 'none';
    S.onResize();
    function next() {
      if (idx >= clips.length) { cancelAnimationFrame(S.raf); showAnalysis(); return; }
      var c = clips[idx++], bx = c.frames[c.frames.length - 1][S.rigs.length * 9];
      lowerThird('BUT', c.title);
      S.replay = { frames: c.frames, i: 0, t: 0, cams: ['tv', pick(['but', 'spider']), 'proche'], k: 0, cam: 'tv', dir: bx >= 0 ? 1 : -1, speed: 0.6, title: c.title, goal: true, onEnd: next };
      S.hud.replay.style.display = 'block'; S.cut = true;
    }
    S.paused = false; S.card = null; S.last = performance.now();
    (function lp() { if (cur !== S) return; S.raf = requestAnimationFrame(lp); var now = performance.now(), dt = Math.min(0.1, (now - S.last) / 1000); S.last = now; if (S.replay) stepReplay(S, dt, now); S.renderer.render(S.scene, S.cam); })();
    next();
  }

  function css() { if (!document.getElementById('cbm-css')) { var s = document.createElement('style'); s.id = 'cbm-css'; s.textContent = CSS; document.head.appendChild(s); } }
  window.CasaMatch = { open: open, close: close, Visuals: Visuals, css: css, _cur: function () { return cur; }, _ff: function (sec, stop) { var S = cur; for (var i = 0; i < sec * 60; i++) { S.E.hold = false; S.pendingReplay = null; S.E.step(1 / 60); while (S.E.out.length) onEvent(S.E.out.shift()); S.recAcc = 1; S.buf.push(snapFrame(S)); if (S.buf.length > S.bufN) S.buf.shift(); if (S.card || (stop && stop(S.E))) break; } }, _Engine: Engine, _analyse: analyse, CONS: CONS, PROFILES: PROFILES };
})();
