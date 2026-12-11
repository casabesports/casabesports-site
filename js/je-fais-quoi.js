/* Casa Besports · « Je fais quoi ? » (Ma compo AR).
   L'utilisateur place ses joueurs, l'adversaire et le ballon comme dans une situation de match, choisit un joueur
   et demande où se placer et quoi faire. Calcul fait sur l'appareil, à partir de règles de jeu simples et explicables
   (phase de jeu, porteur, zone du ballon, hors-jeu, marquage côté but, espaces libres, rôle du poste).
   Repère : x de 0 (gauche) à 100 (droite), y de 0 (but adverse, en haut) à 100 (notre but, en bas), en % du terrain.
   API : CasaJFQ.advise(ctx) → { phase, title, lines[], target:[x,y]|null, kind:'course'|'passe'|'frappe'|null, to:index|null, fiche }
         CasaJFQ.examples(sport) → liste d'exemples ; CasaJFQ.build(ex, base, oppBase) → { pos, opp, ball, who } */
(function () {
  'use strict';
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function hyp(a, b) { return Math.sqrt(a * a + b * b); }
  var FOOT_LIKE = { football: 1, hand: 1, waterpolo: 1, roller: 1, rugby: 1, basket: 1 };
  var NO_SHOT = { rugby: 1 };

  function advise(c) {
    var L = c.len || 100, W = c.wid || 60, P = c.P, O = c.O || [], b = c.ball, i = c.who, me = P[i];
    if (!me || !b) return null;
    var M = function (p, q) { return hyp((p[0] - q[0]) * W / 100, (p[1] - q[1]) * L / 100); };
    var px = function (m) { return m / W * 100; }, py = function (m) { return m / L * 100; };
    var nm = function (k) { return (c.names && c.names[k]) || ('Joueur ' + (k + 1)); };
    var lab = function (k) { return (c.postes && c.postes[k]) || ''; };
    var pnom = function (k) { var f = window.CasaPostes && window.CasaPostes.find(c.sport, lab(k)); return f ? f.nom.replace(/\s*\(.*\)/, '').toLowerCase() : lab(k); };
    var fiche = window.CasaPostes ? window.CasaPostes.find(c.sport, lab(i)) : null, fam = fiche ? fiche.id : '';
    var isG = i === c.gk || /gardien/i.test(lab(i)) || fam === 'G' || fam === 'g';
    var anchor = c.sport === 'football' && c.base && c.base[i] ? c.base[i] : me; // en salle, les systèmes de Ma compo sont défensifs : on part de la place choisie
    var foot = c.sport === 'football';

    // 1. Qui a le ballon ?
    var near = Math.max(1.6, Math.min(3, L * 0.03)), own = -1, opp = -1, dO = 1e9, dA = 1e9;
    P.forEach(function (p, k) { var d = M(p, b); if (d < dO) { dO = d; own = k; } });
    O.forEach(function (p, k) { var d = M(p, b); if (d < dA) { dA = d; opp = k; } });
    var phase = dO <= near && dO <= dA ? 'attaque' : dA <= near ? 'defense' : 'libre';
    var zone = b[1] > 66 ? 'dans notre tiers défensif' : b[1] < 33 ? 'dans le tiers offensif' : 'au milieu du terrain';
    var cote = b[0] < 33 ? ', côté gauche' : b[0] > 67 ? ', côté droit' : ', dans l’axe';
    var lines = [], target = null, kind = 'course', to = null, title = '';
    var sit = phase === 'attaque' ? 'Nous avons le ballon (' + (own === i ? 'c’est vous' : nm(own)) + ')' : phase === 'defense' ? 'L’adversaire a le ballon' : 'Le ballon est libre';
    lines.push(sit + ' ' + zone + cote + '.');

    // espace libre autour d'un point (plus loin des adversaires = mieux)
    function space(p) { var m = 99; O.forEach(function (o) { m = Math.min(m, M(o, p)); }); return m; }
    function laneOpen(a, z) { // aucun adversaire près de la ligne de passe
      var dx = z[0] - a[0], dy = z[1] - a[1], ok = true;
      O.forEach(function (o) { var t = clamp(((o[0] - a[0]) * dx * W * W + (o[1] - a[1]) * dy * L * L) / (dx * dx * W * W + dy * dy * L * L || 1), 0, 1); if (M(o, [a[0] + dx * t, a[1] + dy * t]) < 2.2 && t > 0.05) ok = false; });
      return ok;
    }
    function freeSpot(center, rMin, rMax, fwd) {
      var best = null, bs = -1e9;
      for (var r = rMin; r <= rMax; r += 2) for (var a = 0; a < 16; a++) {
        var an = a / 16 * Math.PI * 2, q = [center[0] + px(Math.cos(an) * r), center[1] + py(Math.sin(an) * r)];
        if (q[0] < 3 || q[0] > 97 || q[1] < 3 || q[1] > 97) continue;
        var s = Math.min(space(q), 12) - M(q, anchor) * 0.18 + (fwd ? (center[1] - q[1]) * L / 100 * 0.12 : 0);
        if (s > bs) { bs = s; best = q; }
      }
      return best;
    }
    // ligne du hors-jeu (football) : avant-dernier adversaire
    var offY = null; if (foot && O.length > 1) { var ys = O.map(function (o) { return o[1]; }).sort(function (a, z) { return a - z; }); offY = Math.min(ys[1], b[1], 50); }

    if (phase === 'attaque' && own === i) {
      // C'est moi le porteur
      var goal = [50, 0], dg = M(me, goal);
      if (!NO_SHOT[c.sport] && c.sport !== 'volley' && c.sport !== 'tennis' && dg < (c.sport === 'basket' ? 7 : c.sport === 'football' ? 20 : 10) && Math.abs(me[0] - 50) < 30) {
        title = c.sport === 'basket' ? 'Tirez' : 'Frappez au but'; kind = 'frappe'; target = goal;
        lines.push('Vous êtes à ' + Math.round(dg) + ' m du but, dans une bonne zone : ne cherchez pas la passe de trop, cadrez et visez loin du gardien.');
      } else {
        var bestJ = -1, bestS = -1e9;
        P.forEach(function (p, j) {
          if (j === i || j === c.gk) return;
          var gain = (me[1] - p[1]) * L / 100; if (c.sport === 'rugby' && gain > 0.5) return; // au rugby, la passe va vers l'arrière
          var fr = space(p), d = M(me, p); if (d < 4 || d > (c.sport === 'basket' ? 12 : 40) || !laneOpen(me, p) || fr < 3) return;
          var s = Math.min(fr, 10) + (c.sport === 'rugby' ? -Math.abs(gain) * 0.2 : gain * 0.25) - d * 0.05;
          if (s > bestS) { bestS = s; bestJ = j; }
        });
        if (bestJ >= 0 && (bestS > 6 || space(me) < 4)) {
          title = 'Passez à ' + nm(bestJ) + (lab(bestJ) ? ' (' + pnom(bestJ) + ')' : ''); kind = 'passe'; to = bestJ; target = P[bestJ];
          lines.push(nm(bestJ) + ' est libre (premier adversaire à ' + Math.round(space(P[bestJ])) + ' m) et la ligne de passe est ouverte.');
          if (space(me) < 4) lines.push('Un adversaire arrive sur vous : jouez vite, en une ou deux touches.');
        } else {
          var sp = freeSpot(me, 6, 10, true) || me; title = c.sport === 'rugby' ? 'Avancez au contact, soutien à vos côtés' : 'Conduisez le ballon vers l’espace libre'; target = sp;
          lines.push('Aucune passe sûre pour l’instant : avancez dans l’espace, la tête levée, pour attirer un adversaire et libérer un partenaire.');
        }
      }
    } else if (phase === 'libre') {
      var closest = -1, cd = 1e9; P.forEach(function (p, k) { if (k === c.gk) return; var d = M(p, b); if (d < cd) { cd = d; closest = k; } });
      if (closest === i) { title = 'Allez chercher le ballon'; target = b; lines.push('Vous êtes le plus proche de vos partenaires (' + Math.round(cd) + ' m) : attaquez le ballon avant l’adversaire.'); }
      else { title = 'Reprenez votre place, prêt à réagir'; target = shift(anchor, b, 0.35); lines.push(nm(closest) + ' va au ballon : vous, replacez-vous dans votre zone pour offrir une solution s’il le gagne, ou couvrir s’il le perd.'); }
    } else if (phase === 'defense') {
      var car = O[opp], mates = P.map(function (p, k) { return { k: k, d: M(p, car) }; }).filter(function (o) { return o.k !== c.gk; }).sort(function (a, z) { return a.d - z.d; });
      var goalC = [50, 100];
      if (isG) {
        var dB = M(car, goalC), off = foot ? (dB > 35 ? 12 : dB > 22 ? 5 : 2) : Math.min(3, dB * 0.15), ux = (car[0] - 50) * W / 100, uy = (car[1] - 100) * L / 100, ul = hyp(ux, uy) || 1;
        target = [50 + px(ux / ul * off), 100 + py(uy / ul * off)];
        title = dB > 35 && foot ? 'Avancez hors de votre but, en libéro' : 'Placez-vous sur la ligne ballon – centre du but';
        lines.push(dB > 35 && foot ? 'Le ballon est loin : avancez pour couper les ballons en profondeur dans le dos de votre défense.' : 'Fermez l’angle de frappe : vous êtes sur la ligne qui relie le ballon au milieu de votre but.');
      } else if (mates[0] && mates[0].k === i) {
        var ux2 = 50 - car[0], uy2 = 100 - car[1], ul2 = hyp(ux2 * W / 100, uy2 * L / 100) || 1;
        target = [car[0] + px(ux2 * W / 100 / ul2 * 1.5), car[1] + py(uy2 * L / 100 / ul2 * 1.5)];
        title = 'Pressez le porteur'; lines.push('Vous êtes le plus proche (' + Math.round(mates[0].d) + ' m) : sortez sur lui en restant entre lui et votre but, et poussez-le vers la ligne de touche.');
        if (mates[1]) lines.push(nm(mates[1].k) + ' vous couvre derrière : vous pouvez être agressif.');
      } else {
        var deep = /^(DC|DL|PL|MDC|def|pilier|talon|2l|3l|n8)$/i.test(fam) || anchor[1] > 68;
        var wide = Math.abs(anchor[0] - 50) > 25, ballOther = (b[0] - 50) * (anchor[0] - 50) < 0 && Math.abs(b[0] - 50) > 15;
        var mark = -1, md = 14; O.forEach(function (o, k) { if (k === opp || (c.oppGk != null && k === c.oppGk) || o[1] < 8) return; var d = M(o, shift(anchor, b, 0.35)); if (d < md) { md = d; mark = k; } });
        if (deep && wide && ballOther) {
          target = [50 + (anchor[0] - 50) * 0.45, clamp(shift(anchor, b, 0.35)[1], 5, 95)];
          title = 'Resserrez vers l’axe'; lines.push('Le ballon est de l’autre côté : rapprochez-vous de vos défenseurs centraux pour fermer l’axe. Personne ne vous attaque dans votre couloir pour l’instant.');
        } else if (deep && mark >= 0) {
          var o = O[mark]; target = [o[0] + (50 - o[0]) * 0.08 + (b[0] - o[0]) * 0.05, o[1] + py(1.8)];
          title = 'Marquez l’adversaire n° ' + (mark + 1) + ', côté but'; lines.push('Il est dans votre zone, à ' + Math.round(M(o, me)) + ' m : restez entre lui et votre but, en voyant à la fois le ballon et lui.');
        } else {
          var rec = -1, rd = 1e9; O.forEach(function (o, k) { if (k === opp || o[1] < 8) return; var d = M(o, me); if (d < rd && M(o, car) > 5) { rd = d; rec = k; } });
          if (rec >= 0) { var r = O[rec]; target = [car[0] + (r[0] - car[0]) * 0.55, car[1] + (r[1] - car[1]) * 0.55]; title = 'Fermez la passe vers l’adversaire n° ' + (rec + 1); lines.push('Placez-vous sur la ligne entre le porteur et lui : vous coupez sa solution la plus proche et forcez une passe plus difficile.'); }
          else { target = shift(anchor, b, 0.4); title = 'Rentrez dans le bloc'; lines.push('Replacez-vous derrière le ballon, à distance de vos partenaires, pour que l’équipe reste compacte.'); }
        }
      }
      kind = 'course';
    } else {
      // Nous avons le ballon, je ne l'ai pas
      var carP = P[own], wide2 = Math.abs(anchor[0] - 50) > 25, side = anchor[0] < 50 ? -1 : 1, dC = M(me, carP);
      if (c.sport === 'basket') {
        var hoop = [50, py(1.6)], bs = b[0] < 50 ? -1 : 1;
        if (fam === '5' || fam === '4') { target = [50 + bs * px(fam === '5' ? 2.2 : -2.6) * (fam === '4' ? -1 : 1), py(fam === '5' ? 3 : 5)]; title = fam === '5' ? 'Postez-vous au poste bas, côté ballon' : 'Placez-vous au poste haut, côté opposé'; lines.push(fam === '5' ? 'Dos au panier, à 2 m du cercle, bras levé : demandez le ballon et gardez votre défenseur dans votre dos.' : 'Vous ouvrez l’espace pour le pivot et restez prêt à couper vers le panier ou à poser un écran.'); }
        else { var bt = null, bsc = -1e9; for (var a3 = -80; a3 <= 80; a3 += 10) { var an3 = a3 * Math.PI / 180, q3 = [hoop[0] + px(Math.sin(an3) * 7.2), hoop[1] + py(Math.cos(an3) * 7.2)]; var s3 = Math.min(space(q3), 6) + Math.min(M(q3, P[own]), 8) * 0.6 - M(q3, me) * 0.1; if (s3 > bsc) { bsc = s3; bt = q3; } } target = bt; title = 'Écartez-vous derrière la ligne à 3 points'; lines.push('Loin du porteur et de votre défenseur, vous êtes une menace à 3 points et vous ouvrez la raquette pour la pénétration.'); }
      }
      else if (isG) { target = [50, clamp(Math.max(85, b[1] + 30), 85, 96)]; title = 'Restez disponible en soutien'; lines.push('Offrez une passe en retrait sûre à vos défenseurs, et restez prêt à couper un ballon long si on perd le ballon.'); }
      else if (/^(DC|MDC|pilier|talon|2l)$/i.test(fam) || (!foot && c.sport !== 'basket' && anchor[1] > 75 && !wide2)) {
        target = [clamp(anchor[0] + (b[0] - 50) * 0.3, 25, 75), clamp(Math.max(b[1] + py(14), anchor[1] - 8), 30, 92)];
        title = 'Restez en couverture derrière le ballon'; lines.push('Si on perd le ballon, vous êtes le premier rempart : gardez une distance de sécurité et surveillez l’attaquant le plus proche.');
        if (dC < 15 && laneOpen(me, carP)) lines.push('Vous êtes aussi une solution de passe en retrait pour ' + nm(own) + '.');
      } else if (foot && fam === 'BU' && b[1] < 32 && Math.abs(b[0] - 50) > 18) {
        target = [50 + (b[0] < 50 ? -1 : 1) * px(3), py(6)]; title = 'Attaquez le premier poteau'; lines.push('Le centre va arriver : partez au dernier moment vers le premier poteau, un autre partenaire doit attaquer le point de penalty.');
      } else if (foot && (fam === 'BU' || fam === 'AL') && offY != null && (fam === 'BU' || !wide2 || (b[0] - 50) * side < 15)) {
        var tx = fam === 'BU' ? clamp(b[0] + (50 - b[0]) * 0.5, 30, 70) : (side < 0 ? 22 : 78), ty = clamp(offY - py(6), 4, 60);
        target = [tx, ty]; title = 'Appel en profondeur dans le dos de la défense'; lines.push('Restez au niveau de l’avant-dernier défenseur (hors-jeu sinon), puis démarrez au moment où ' + nm(own) + ' lève la tête : la cible, c’est l’espace derrière la ligne.');
      } else if (wide2 && (/^(DL|PL|ML|AL|ailier)$/i.test(fam) || !foot)) {
        var same = (b[0] - 50) * side > 10 && dC < 25;
        target = same ? [side < 0 ? 7 : 93, clamp(b[1] - py(8), 5, 90)] : [side < 0 ? 6 : 94, clamp(shift(anchor, b, 0.45)[1], 5, 90)];
        var relance = same && b[1] > 60;
        if (relance) target = [side < 0 ? 8 : 92, clamp(b[1] - py(10), 5, 90)];
        title = relance ? 'Ouvrez-vous large pour la relance' : same ? 'Débordez à l’extérieur' : 'Écartez-vous : prenez toute la largeur';
        lines.push(relance ? 'Écartez-vous près de la ligne de touche, un peu plus haut que le ballon : vous recevez face au jeu, loin du pressing de l’attaquant.' : same ? 'Le ballon est de votre côté : passez à l’extérieur de ' + nm(own) + ' pour offrir une passe vers l’avant et créer un 2 contre 1.' : 'Collé à la ligne de touche, vous étirez la défense adverse : les espaces s’ouvrent dans l’axe pour vos partenaires.');
      } else {
        var sp2 = freeSpot([carP[0] + (anchor[0] - carP[0]) * 0.4, carP[1] - py(6)], 6, 14, true) || shift(anchor, b, 0.4);
        if (c.sport === 'rugby') sp2 = [sp2[0], Math.max(sp2[1], carP[1] + py(3))];
        target = sp2; title = c.sport === 'rugby' ? 'Venez en soutien, en retrait du porteur' : 'Proposez-vous dans l’intervalle';
        lines.push(c.sport === 'rugby' ? 'Placez-vous un peu derrière et à côté du porteur pour recevoir une passe lancée, sans être en avant.' : 'Trouvez l’espace entre deux adversaires, à ' + Math.round(M(sp2, carP)) + ' m de ' + nm(own) + ', ouvert vers l’avant : vous devenez la passe facile.');
      }
    }
    if (target) target = [Math.round(clamp(target[0], 2, 98) * 10) / 10, Math.round(clamp(target[1], 2, 98) * 10) / 10];
    if (target && kind === 'course') { var dm = M(me, target); if (dm < 1.5) { lines.push('Vous êtes déjà bien placé : gardez cette position.'); } else lines.push('Déplacement conseillé : ' + Math.round(dm) + ' m (flèche sur le terrain).'); }
    if (fiche) { var rap = phase === 'attaque' ? fiche.avec : fiche.sans; if (rap && rap.length) lines.push('Rappel du poste « ' + fiche.nom + ' » : ' + rap[0].charAt(0).toLowerCase() + rap[0].slice(1) + '.'); }
    return { phase: phase, title: title, lines: lines, target: target, kind: target ? kind : null, to: to, fiche: fiche };
  }
  function shift(a, b, k) { return [clamp(a[0] + (b[0] - 50) * k * 0.6, 3, 97), clamp(a[1] + (b[1] - 50) * k, 3, 97)]; }

  /* ---------- Exemples (positions générées depuis le système, puis ajustées) ---------- */
  // own / opp : décalages ou positions forcées { index: [x, y] } ; att : l'équipe qui attaque ('nous' | 'eux').
  var EX = {
    football: [
      { id: 'relance', t: 'Relance sous pression', q: 'Je suis le latéral gauche, notre défenseur central a le ballon', form: '4-3-3', oppForm: '4-4-2', att: 'nous', ball: [38, 80], who: 1,
        own: { 2: [38, 81], 1: [16, 76] }, opp: { 9: [40, 72], 10: [60, 70], 5: [18, 60] } },
      { id: 'centre', t: 'Centre venu de la droite', q: 'Je suis l’avant-centre, notre ailier droit va centrer', form: '4-3-3', oppForm: '4-4-2', att: 'nous', ball: [90, 18], who: 9,
        own: { 10: [90, 17], 9: [52, 24], 8: [30, 26], 7: [68, 32] }, opp: { 4: [84, 15], 3: [60, 12], 2: [44, 13], 1: [28, 14], 0: [50, 3] } },
      { id: 'contre', t: 'Perte de balle, contre adverse', q: 'Je suis le milieu défensif, l’adversaire part en contre', form: '4-3-3', oppForm: '4-4-2', att: 'eux', ball: [44, 50], who: 6,
        own: { 6: [52, 46], 5: [30, 36], 7: [70, 38], 1: [14, 58], 4: [86, 58] }, opp: { 6: [44, 50], 9: [40, 66], 10: [62, 64], 5: [18, 52] } },
      { id: 'cote', t: 'Attaque adverse de l’autre côté', q: 'Je suis le latéral droit, l’adversaire attaque sur notre gauche', form: '4-3-3', oppForm: '4-4-2', att: 'eux', ball: [16, 70], who: 4,
        own: { 1: [14, 72], 4: [84, 70], 5: [26, 62] }, opp: { 5: [16, 70], 9: [42, 80], 10: [60, 78], 6: [34, 64] } },
      { id: 'porteur', t: 'J’ai le ballon au milieu', q: 'Je suis le milieu relayeur droit, je viens de recevoir', form: '4-3-3', oppForm: '4-4-2', att: 'nous', ball: [66, 46], who: 7,
        own: { 7: [66, 46], 9: [52, 22], 10: [86, 26], 8: [16, 28] }, opp: { 6: [56, 40], 7: [74, 38] } }
    ],
    basket: [
      { id: 'pivot', t: 'Le meneur fixe en tête de raquette', q: 'Je suis le pivot, le meneur a le ballon', att: 'nous', ball: [50, 32], who: 4,
        own: { 0: [50, 32], 1: [18, 20], 2: [82, 20], 3: [34, 14], 4: [62, 22] }, opp: { 0: [50, 26], 1: [24, 18], 2: [76, 18], 3: [38, 10], 4: [56, 14] } }
    ],
    hand: [
      { id: 'ailier', t: 'Attaque placée côté gauche', q: 'Je suis l’ailier droit, notre arrière gauche a le ballon', att: 'nous', ball: [30, 36], who: 6,
        own: { 2: [30, 36], 1: [8, 22], 3: [50, 34], 4: [50, 22], 5: [70, 34], 6: [90, 30] }, opp: { 0: [50, 3], 1: [14, 12], 2: [30, 18], 3: [44, 16], 4: [56, 16], 5: [70, 18], 6: [86, 12] } }
    ]
  };
  function examples(sport) { return EX[sport] || []; }
  function build(ex, base, oppBaseMirror) {
    var att = ex.att === 'nous', b = ex.ball;
    var pos = base.map(function (p, k) { if (k === 0 && base.length > 6 && p[1] > 88) return [50, att ? 90 : 94]; return [clamp(p[0] + (b[0] - 50) * 0.2, 4, 96), clamp(p[1] + (b[1] - 50) * (att ? 0.45 : 0.35) - (att ? 6 : -4), 6, 94)]; });
    var opp = oppBaseMirror ? oppBaseMirror.map(function (p, k) { if (k === 0 && p[1] < 12) return [50, 6]; return [clamp(p[0] + (b[0] - 50) * 0.2, 4, 96), clamp(p[1] + (b[1] - 50) * (att ? 0.35 : 0.45) + (att ? -4 : 6), 6, 94)]; }) : null;
    Object.keys(ex.own || {}).forEach(function (k) { if (pos[k]) pos[k] = ex.own[k].slice(); });
    if (opp) Object.keys(ex.opp || {}).forEach(function (k) { if (opp[k]) opp[k] = ex.opp[k].slice(); });
    return { pos: pos, opp: opp, ball: b.slice(), who: ex.who };
  }
  window.CasaJFQ = { advise: advise, examples: examples, build: build };
})();
