/*!
 * Casa Besports — Ma compo AR : le Banc tactique.
 *  - Tableau blanc (ou terrain) pour les 9 disciplines de Ma compo : football, rugby, basket, handball, volley,
 *    water-polo, tennis, roller hockey, athlétisme.
 *  - Outils : nos joueurs, adversaires, ballon, plot, course, passe, conduite, tir, pressing (tracés à main levée), zone, texte, gomme.
 *  - Étapes avec consigne : l'animation fait glisser joueurs et ballon d'une étape à l'autre, en suivant les courses
 *    et les passes tracées (trajectoires en courbe, traces derrière les joueurs).
 *  - Exports : vidéo (MP4 si le navigateur sait le faire, sinon WebM) et image, en paysage, vertical ou carré.
 *  - Schémas types par discipline, « Notre compo » reprise de Ma compo, schémas enregistrés sur l'appareil.
 * Terrains dessinés par js/causeries-tableau.js (CasaTableau), tennis et athlétisme ajoutés ici. Aucune bibliothèque externe.
 */
(function () {
  'use strict';
  var NAVY = '#10283a', GOLD = '#f2b33d', IVORY = '#f6f0e1', ADV = '#c0281e', PRESS = '#ff8a7a';
  var SP = '"League Spartan","Arial Black",sans-serif';
  var KEY = 'casa-banc-v1';
  var MAP = { football: 'football', rugby: 'rugby', basket: 'basket', hand: 'handball', volley: 'volley', waterpolo: 'waterpolo', roller: 'roller', tennis: 'tennis', athle: 'athle' };
  var ORDER = ['football', 'rugby', 'basket', 'hand', 'volley', 'waterpolo', 'tennis', 'roller', 'athle'];
  var LABEL = { football: 'Football', rugby: 'Rugby', basket: 'Basket', hand: 'Handball', volley: 'Volley', waterpolo: 'Water-polo', tennis: 'Tennis', roller: 'Roller hockey', athle: 'Athlétisme' };

  /* ---------------------------------------------------------------- terrains en plus (tennis, piste d'athlétisme) */
  var TR = { S: 84.39, R: 36.5, LW: 1.22, N: 8 }, ATH_L = TR.S + 2 * (TR.R + TR.N * TR.LW), ATH_W = 2 * (TR.R + TR.N * TR.LW);
  function T() { return window.CasaTableau; }
  function extra() {
    var CT = T(); if (!CT || CT.SPORTS.tennis) return; var K = CT.K;
    function ln(x1, y1, x2, y2, w, c) { return '<line x1="' + x1 * K + '" y1="' + y1 * K + '" x2="' + x2 * K + '" y2="' + y2 * K + '" stroke="' + (c || '#fff') + '" stroke-width="' + (w || 2) + '"/>'; }
    CT.SPORTS.tennis = { nom: 'Tennis', L: 36.57, W: 18.29, m: 0, R: 0.5, fond: '#2f6b8f',
      vues: { entier: ['Court entier', 0, 0, 36.57, 18.29], demi: ['Notre côté', 0, 0, 19.5, 18.29] },
      dessin: function () {
        var s = '<rect x="' + 6.4 * K + '" y="' + 3.66 * K + '" width="' + 23.77 * K + '" height="' + 10.97 * K + '" fill="#3a7ab5" stroke="#fff" stroke-width="2"/>';
        s += ln(6.4, 5.03, 30.17, 5.03) + ln(6.4, 13.26, 30.17, 13.26) + ln(11.885, 5.03, 11.885, 13.26) + ln(24.685, 5.03, 24.685, 13.26) + ln(11.885, 9.145, 24.685, 9.145);
        s += ln(6.4, 9.145, 6.75, 9.145) + ln(29.82, 9.145, 30.17, 9.145) + ln(18.285, 2.75, 18.285, 15.54, 5, '#e9e4d6');
        return s; },
      situations: ['Service', 'Retour', 'Échange', 'Montée au filet', 'Double'], cpa: ['Service'], systemes: { 'Simple': [[5.6, 8.4, '1']], 'Double': [[5.6, 7, '1'], [15.6, 11.5, '2']] } };
    var cx1 = ATH_L / 2 - TR.S / 2, cx2 = ATH_L / 2 + TR.S / 2, cy = ATH_W / 2;
    function ring(r) { return 'M' + cx1 * K + ' ' + (cy - r) * K + ' L' + cx2 * K + ' ' + (cy - r) * K + ' A' + r * K + ' ' + r * K + ' 0 0 1 ' + cx2 * K + ' ' + (cy + r) * K + ' L' + cx1 * K + ' ' + (cy + r) * K + ' A' + r * K + ' ' + r * K + ' 0 0 1 ' + cx1 * K + ' ' + (cy - r) * K + ' Z'; }
    CT.SPORTS.athle = { nom: 'Athlétisme', L: ATH_L, W: ATH_W, m: 3, R: 1.1, fond: '#2f6b4f',
      vues: { entier: ['Piste entière', 0, 0, ATH_L, ATH_W], droite: ['Ligne droite', cx1 - 6, cy + TR.R - 2, TR.S + 12, TR.N * TR.LW + 4], relais: ['Zone de relais', cx1 + 6, cy + TR.R - 3.5, 80, TR.N * TR.LW + 7] },
      dessin: function () {
        var s = '<path d="' + ring(TR.R + TR.N * TR.LW) + '" fill="#b5523b" stroke="#fff" stroke-width="2"/><path d="' + ring(TR.R) + '" fill="#2f6b4f" stroke="#fff" stroke-width="2"/>';
        for (var k = 1; k < TR.N; k++) s += '<path d="' + ring(TR.R + k * TR.LW) + '" fill="none" stroke="#fff" stroke-width="1.2" stroke-opacity=".85"/>';
        s += ln(cx2, cy + TR.R, cx2, cy + TR.R + TR.N * TR.LW, 4);
        return s; },
      situations: ['Départ', 'Relais 4 × 100 m', 'Course', 'Arrivée'], cpa: [], systemes: {} };
  }
  function def(id) { extra(); return T().SPORTS[MAP[id] || 'football']; }

  /* ---------------------------------------------------------------- utilitaires */
  function el(tag, attrs) {
    var e = document.createElement(tag); attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) { var v = attrs[k]; if (v == null || v === false) return;
      if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k === 'html') e.innerHTML = v; else if (k === 'value') e.value = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2).toLowerCase(), v); else e.setAttribute(k, v === true ? '' : v); });
    for (var i = 2; i < arguments.length; i++) (function ad(c) { if (c == null || c === false) return; if (Array.isArray(c)) c.forEach(ad); else e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c))); })(arguments[i]);
    return e;
  }
  function uid() { return Math.random().toString(36).slice(2, 9); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function store(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  function hexLum(h) { var n = parseInt(String(h || '#000').slice(1), 16); return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; }
  function redish(h) { var n = parseInt(String(h || '#000').slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; return r > 140 && g < 90 && b < 90; }

  /* ---------------------------------------------------------------- schémas types par discipline */
  function J(id, camp, n, x, y, g) { return { id: id, t: 'j', camp: camp, n: n, x: x, y: y, g: !!g }; }
  function B(x, y) { return { id: 'ball', t: 'b', x: x, y: y }; }
  function F(kind, pts) { return { id: uid(), t: 'f', kind: kind, p: pts }; }
  function Z(x, y, w, h) { return { id: uid(), t: 'z', x: x, y: y, w: w, h: h }; }
  function C(id, x, y) { return { id: id, t: 'c', x: x, y: y }; }
  function TX(id, s, x, y) { return { id: id, t: 'tx', s: s, x: x, y: y }; }
  function step(txt, objs) { return { txt: txt, objets: objs }; }
  var LANE4 = ATH_W / 2 + TR.R + TR.LW * 3.5;
  var MODELES = {
    football: [{ titre: 'Contre-attaque en 3 passes', vue: 'entier', etapes: [
      step('Récupération au milieu : le 6 joue tout de suite vers l’avant, le 10 décroche dans le couloir.', [J('n6', 'nous', '6', 45, 34), J('n10', 'nous', '10', 50, 20), J('n9', 'nous', '9', 56, 40), J('n7', 'nous', '7', 52, 58), J('a4', 'adv', '4', 72, 29), J('a5', 'adv', '5', 72, 41), J('a2', 'adv', '2', 66, 14), J('a3', 'adv', '3', 66, 56), J('ag', 'adv', '1', 101, 34, true), B(46.5, 34), F('passe', [[46.5, 33], [63, 22]]), F('course', [[50, 20], [56, 21], [63, 22]]), F('course', [[56, 40], [64, 39], [72, 38]]), F('course', [[52, 58], [60, 58], [68, 57]])]),
      step('Le 10 conduit puis renverse sur le 7 lancé côté opposé.', [J('n6', 'nous', '6', 52, 34), J('n10', 'nous', '10', 63, 22), J('n9', 'nous', '9', 72, 38), J('n7', 'nous', '7', 68, 57), J('a4', 'adv', '4', 76, 30), J('a5', 'adv', '5', 77, 40), J('a2', 'adv', '2', 70, 18), J('a3', 'adv', '3', 74, 52), J('ag', 'adv', '1', 101, 34, true), B(64, 23), F('passe', [[64, 24], [74, 40], [81, 53]]), F('course', [[68, 57], [75, 55], [81, 53]]), F('course', [[72, 38], [82, 37], [92, 36]])]),
      step('Centre en retrait du 7, le 9 attaque le premier poteau et frappe.', [J('n6', 'nous', '6', 58, 34), J('n10', 'nous', '10', 72, 24), J('n9', 'nous', '9', 92, 36), J('n7', 'nous', '7', 81, 53), J('a4', 'adv', '4', 88, 32), J('a5', 'adv', '5', 86, 44), J('a2', 'adv', '2', 78, 22), J('a3', 'adv', '3', 80, 50), J('ag', 'adv', '1', 101, 35, true), B(82, 52), F('passe', [[82, 51], [88, 44], [93, 37]]), F('tir', [[93, 36], [104.5, 32.5]])]),
      step('But ! Le 6 et le 10 restent devant la surface pour le second ballon.', [J('n6', 'nous', '6', 66, 34), J('n10', 'nous', '10', 84, 26), J('n9', 'nous', '9', 95, 35), J('n7', 'nous', '7', 86, 50), J('a4', 'adv', '4', 94, 32), J('a5', 'adv', '5', 92, 42), J('a2', 'adv', '2', 82, 24), J('a3', 'adv', '3', 84, 48), J('ag', 'adv', '1', 102, 37, true), B(104.5, 32.5)])] },
      { titre: 'Pressing sur la relance', vue: 'demi', etapes: [
      step('Leur gardien relance court : notre 9 ferme l’axe, les ailiers surveillent les latéraux.', [J('ag', 'adv', '1', 101, 34, true), J('a4', 'adv', '4', 94, 22), J('a5', 'adv', '5', 94, 46), J('a2', 'adv', '2', 86, 6), J('a3', 'adv', '3', 86, 62), J('n9', 'nous', '9', 84, 34), J('n7', 'nous', '7', 80, 14), J('n11', 'nous', '11', 80, 54), J('n8', 'nous', '8', 72, 34), B(100, 35), F('passe', [[100, 34], [95, 23]]), F('pressing', [[84, 34], [90, 27], [93, 24]]), F('course', [[80, 14], [84, 9]])]),
      step('Passe au défenseur : le 9 presse côté ballon, le 7 coupe la ligne vers le latéral.', [J('ag', 'adv', '1', 101, 34, true), J('a4', 'adv', '4', 95, 23), J('a5', 'adv', '5', 94, 44), J('a2', 'adv', '2', 87, 8), J('a3', 'adv', '3', 86, 60), J('n9', 'nous', '9', 93, 25), J('n7', 'nous', '7', 85, 10), J('n11', 'nous', '11', 86, 46), J('n8', 'nous', '8', 80, 28), B(95.5, 24.5), F('pressing', [[93, 25], [95, 24]]), Z(86, 14, 14, 18)]),
      step('Ballon récupéré dans la zone : frappe immédiate.', [J('ag', 'adv', '1', 101, 34, true), J('a4', 'adv', '4', 95, 26), J('a5', 'adv', '5', 96, 40), J('a2', 'adv', '2', 88, 10), J('a3', 'adv', '3', 88, 58), J('n9', 'nous', '9', 95, 30), J('n7', 'nous', '7', 90, 16), J('n11', 'nous', '11', 92, 42), J('n8', 'nous', '8', 86, 28), B(96, 31), F('tir', [[96, 31], [104.5, 36]])])] }],
    hand: [{ titre: 'Croisé arrière – demi-centre', vue: 'demi', etapes: [
      step('Le demi-centre fixe son défenseur puis lâche pour l’arrière gauche qui rentre.', [J('h1', 'nous', '9', 28, 4.5), J('h2', 'nous', '5', 26.5, 10), J('h3', 'nous', '13', 28, 15.5), J('h4', 'nous', '7', 34.6, 10.6), J('h5', 'nous', '3', 37.5, 1.5), J('h6', 'nous', '11', 37.5, 18.5), J('d1', 'adv', '1', 33.8, 3), J('d2', 'adv', '2', 32.6, 6.5), J('d3', 'adv', '3', 32.2, 10), J('d4', 'adv', '4', 32.6, 13.5), J('d5', 'adv', '5', 33.8, 17), J('dg', 'adv', '12', 39.4, 10, true), B(27.2, 10.6), F('course', [[26.5, 10], [28.5, 8.5], [29.5, 6.5]]), F('course', [[28, 4.5], [28.8, 7], [29.8, 9.2]]), F('passe', [[27.2, 10.5], [29.6, 9]])]),
      step('Croisé : l’arrière gauche reçoit lancé dans l’intervalle 2-3, le pivot bloque le 3.', [J('h1', 'nous', '9', 29.8, 9.2), J('h2', 'nous', '5', 29.5, 6.5), J('h3', 'nous', '13', 28.5, 15), J('h4', 'nous', '7', 33.6, 9.6), J('h5', 'nous', '3', 37.5, 1.8), J('h6', 'nous', '11', 37.5, 18.2), J('d1', 'adv', '1', 33.8, 3.5), J('d2', 'adv', '2', 32, 7), J('d3', 'adv', '3', 32.8, 9.8), J('d4', 'adv', '4', 32.6, 13), J('d5', 'adv', '5', 33.8, 16.8), J('dg', 'adv', '12', 39.3, 9.8, true), B(30.2, 9.6), F('conduite', [[30, 9.4], [31, 9.6], [31.6, 10]]), F('tir', [[31.8, 10], [39.6, 11.2]])]),
      step('Tir en suspension au-dessus du bloc : but.', [J('h1', 'nous', '9', 31.6, 10), J('h2', 'nous', '5', 29.5, 6.2), J('h3', 'nous', '13', 28.5, 14.6), J('h4', 'nous', '7', 33.4, 9.2), J('h5', 'nous', '3', 37.3, 2), J('h6', 'nous', '11', 37.3, 18), J('d1', 'adv', '1', 33.8, 3.8), J('d2', 'adv', '2', 32.4, 8), J('d3', 'adv', '3', 32.6, 10.6), J('d4', 'adv', '4', 32.8, 13), J('d5', 'adv', '5', 33.8, 16.6), J('dg', 'adv', '12', 39.2, 9.4, true), B(39.6, 11.2)])] }],
    basket: [{ titre: 'Pick and roll axial', vue: 'demi', etapes: [
      step('Le meneur appelle l’écran : le pivot monte se placer sur son défenseur.', [J('m', 'nous', '1', 19, 7.5), J('p', 'nous', '5', 24, 9.5), J('a2', 'nous', '2', 23.5, 1.4), J('a3', 'nous', '3', 23.5, 13.6), J('a4', 'nous', '4', 21.5, 12), J('x1', 'adv', '1', 20.2, 7.4), J('x5', 'adv', '5', 24.6, 8.4), J('x2', 'adv', '2', 24, 2.6), J('x3', 'adv', '3', 24, 12.4), J('x4', 'adv', '4', 22.6, 11), B(18.6, 7.1), F('course', [[24, 9.5], [22, 9.2], [20.8, 8.5]])]),
      step('Écran posé : le meneur attaque main gauche, le pivot roule vers le cercle.', [J('m', 'nous', '1', 19, 7.4), J('p', 'nous', '5', 20.8, 8.5), J('a2', 'nous', '2', 23.5, 1.4), J('a3', 'nous', '3', 23.5, 13.6), J('a4', 'nous', '4', 21.5, 12), J('x1', 'adv', '1', 20.1, 7.9), J('x5', 'adv', '5', 22.5, 8.6), J('x2', 'adv', '2', 24, 2.6), J('x3', 'adv', '3', 24, 12.4), J('x4', 'adv', '4', 22.6, 11), B(18.7, 7), F('conduite', [[18.8, 7], [20.5, 5.6], [22.4, 5.4]]), F('course', [[20.8, 8.5], [23.2, 8.6], [25.2, 8.3]])]),
      step('Le grand sort sur le meneur : passe à terre pour le pivot seul sous le cercle.', [J('m', 'nous', '1', 22.4, 5.6), J('p', 'nous', '5', 25.2, 8.3), J('a2', 'nous', '2', 23.5, 1.4), J('a3', 'nous', '3', 23.5, 13.6), J('a4', 'nous', '4', 21.5, 12), J('x1', 'adv', '1', 21.2, 7), J('x5', 'adv', '5', 23.4, 5.6), J('x2', 'adv', '2', 24.2, 2.8), J('x3', 'adv', '3', 24, 12), J('x4', 'adv', '4', 22.8, 10.4), B(22.5, 5.3), F('passe', [[22.5, 5.6], [25, 8]]), F('tir', [[25.3, 8.2], [26.43, 7.5]])]),
      step('Double-pas du pivot : 2 points.', [J('m', 'nous', '1', 22.6, 5.8), J('p', 'nous', '5', 25.8, 7.9), J('a2', 'nous', '2', 23.5, 1.6), J('a3', 'nous', '3', 23.5, 13.4), J('a4', 'nous', '4', 22, 11.4), J('x1', 'adv', '1', 21.6, 7), J('x5', 'adv', '5', 24.2, 6.2), J('x2', 'adv', '2', 24.3, 3), J('x3', 'adv', '3', 24.2, 11.6), J('x4', 'adv', '4', 23.6, 9.8), B(26.43, 7.5)])] }],
    volley: [{ titre: 'Réception, passe, attaque en 4', vue: 'entier', etapes: [
      step('Service adverse : le réceptionneur 5 se place derrière le ballon.', [J('v1', 'nous', '1', 16.4, 7.2), J('v2', 'nous', '2', 10.4, 7.4), J('v3', 'nous', '3', 10.4, 4.5), J('v4', 'nous', '4', 13.5, 1.6), J('v5', 'nous', '5', 15.6, 2.8), J('v6', 'nous', '6', 15.6, 5.2), J('s', 'adv', '7', 1, 6.5), J('o2', 'adv', '2', 7.6, 2), J('o3', 'adv', '3', 7.6, 4.5), J('o4', 'adv', '4', 7.6, 7), B(1.4, 6.4), F('passe', [[1.5, 6.4], [9, 4.5], [15.2, 2.9]]), F('course', [[10.4, 7.4], [10.2, 6.6], [10.1, 5.8]])]),
      step('Réception haute vers le passeur, l’attaquant 4 prend son élan.', [J('v1', 'nous', '1', 16.4, 7.2), J('v2', 'nous', '2', 10.1, 5.8), J('v3', 'nous', '3', 10.6, 4.5), J('v4', 'nous', '4', 13.5, 1.6), J('v5', 'nous', '5', 15.4, 2.9), J('v6', 'nous', '6', 15.6, 5.2), J('s', 'adv', '7', 3, 4.5), J('o2', 'adv', '2', 8.2, 2), J('o3', 'adv', '3', 8.3, 4.5), J('o4', 'adv', '4', 8.2, 7), B(15.2, 2.9), F('passe', [[15.1, 3.1], [12.2, 4.8], [10.3, 5.6]]), F('course', [[13.5, 1.6], [12, 1.4], [10.6, 1.3]])]),
      step('Passe haute en 4 : attaque ligne au-dessus du bloc.', [J('v1', 'nous', '1', 16.4, 7.2), J('v2', 'nous', '2', 10.1, 5.8), J('v3', 'nous', '3', 10.6, 4.2), J('v4', 'nous', '4', 10.6, 1.3), J('v5', 'nous', '5', 15.4, 3.2), J('v6', 'nous', '6', 15.6, 5.2), J('s', 'adv', '7', 3.5, 4.5), J('o2', 'adv', '2', 8.6, 1.6), J('o3', 'adv', '3', 8.6, 2.6), J('o4', 'adv', '4', 8.4, 7), B(10.2, 5.6), F('passe', [[10.2, 5.5], [10.6, 3], [10.7, 1.5]]), F('tir', [[10.6, 1.4], [2.5, 0.8]])]),
      step('Point !', [J('v1', 'nous', '1', 16.2, 7), J('v2', 'nous', '2', 10.4, 5.6), J('v3', 'nous', '3', 10.6, 4.2), J('v4', 'nous', '4', 10.4, 1.6), J('v5', 'nous', '5', 15.2, 3.4), J('v6', 'nous', '6', 15.4, 5.2), J('s', 'adv', '7', 3.6, 3.4), J('o2', 'adv', '2', 8.6, 1.4), J('o3', 'adv', '3', 8.6, 2.4), J('o4', 'adv', '4', 8.2, 6.8), B(2.5, 0.8)])] }],
    rugby: [{ titre: 'Lancement au centre après mêlée', vue: 'entier', etapes: [
      step('Mêlée à droite : le 9 sert le 10 à plat, le 12 fixe, le 13 et l’arrière arrivent lancés.', [J('r9', 'nous', '9', 66, 24), J('r10', 'nous', '10', 60, 30), J('r12', 'nous', '12', 58, 37), J('r13', 'nous', '13', 54, 44), J('r15', 'nous', '15', 47, 40), J('r11', 'nous', '11', 52, 58), J('m', 'nous', '8', 68, 20), J('d10', 'adv', '10', 72, 30), J('d12', 'adv', '12', 73, 38), J('d13', 'adv', '13', 74, 46), J('d11', 'adv', '11', 76, 60), J('d15', 'adv', '15', 92, 40), B(66.5, 23.2), F('passe', [[66.5, 23.5], [61, 29.5]]), F('course', [[58, 37], [63, 37], [68, 37]]), F('course', [[47, 40], [55, 41], [63, 43]])]),
      step('Le 10 croise avec le 12 et sert l’arrière qui perce dans l’intervalle 12-13.', [J('r9', 'nous', '9', 66, 25), J('r10', 'nous', '10', 62, 31), J('r12', 'nous', '12', 68, 37), J('r13', 'nous', '13', 62, 46), J('r15', 'nous', '15', 63, 43), J('r11', 'nous', '11', 60, 58), J('m', 'nous', '8', 69, 21), J('d10', 'adv', '10', 70, 31), J('d12', 'adv', '12', 70, 37), J('d13', 'adv', '13', 71, 48), J('d11', 'adv', '11', 74, 60), J('d15', 'adv', '15', 90, 42), B(62.2, 32), F('passe', [[62.4, 32.5], [64, 42]]), F('conduite', [[64, 43], [74, 42], [86, 44]]), F('course', [[60, 58], [72, 58], [84, 56]])]),
      step('L’arrière fixe le dernier défenseur et décale l’ailier : essai.', [J('r9', 'nous', '9', 68, 27), J('r10', 'nous', '10', 66, 33), J('r12', 'nous', '12', 71, 37), J('r13', 'nous', '13', 74, 48), J('r15', 'nous', '15', 86, 44), J('r11', 'nous', '11', 84, 56), J('m', 'nous', '8', 72, 24), J('d10', 'adv', '10', 72, 33), J('d12', 'adv', '12', 75, 40), J('d13', 'adv', '13', 78, 47), J('d11', 'adv', '11', 82, 58), J('d15', 'adv', '15', 89, 46), B(86.5, 45), F('passe', [[86.5, 45.5], [85, 55]]), F('conduite', [[85, 56], [100, 57], [112, 56]])]),
      step('Essai aplati derrière la ligne.', [J('r9', 'nous', '9', 74, 30), J('r10', 'nous', '10', 72, 36), J('r12', 'nous', '12', 80, 40), J('r13', 'nous', '13', 84, 50), J('r15', 'nous', '15', 92, 47), J('r11', 'nous', '11', 112, 56), J('m', 'nous', '8', 78, 28), J('d10', 'adv', '10', 78, 36), J('d12', 'adv', '12', 82, 42), J('d13', 'adv', '13', 88, 49), J('d11', 'adv', '11', 98, 56), J('d15', 'adv', '15', 104, 52), B(112.5, 56.5)])] }],
    waterpolo: [{ titre: 'Jeu au pivot', vue: 'demi', etapes: [
      step('Le pivot prend position à 2 m, l’arrière le cherche à la main.', [J('w1', 'nous', '2', 22, 3.5), J('w2', 'nous', '3', 21, 10), J('w3', 'nous', '4', 22, 16.5), J('w4', 'nous', '5', 25.5, 4.5), J('w5', 'nous', '6', 25.5, 15.5), J('w6', 'nous', '7', 26.5, 10.8), J('x6', 'adv', '6', 27.1, 10.2), J('x2', 'adv', '2', 23, 4.5), J('x3', 'adv', '3', 22.4, 9.6), J('x4', 'adv', '4', 23, 15.6), J('xg', 'adv', '1', 29.3, 10, true), B(21.4, 10.6), F('passe', [[21.6, 10.6], [24.2, 11.6], [26.4, 11.4]]), F('course', [[26.5, 10.8], [26.9, 11.3]])]),
      step('Le pivot pivote sur son défenseur et tire en revers.', [J('w1', 'nous', '2', 22.4, 4), J('w2', 'nous', '3', 21.6, 9.6), J('w3', 'nous', '4', 22.4, 16), J('w4', 'nous', '5', 25.4, 5), J('w5', 'nous', '6', 25.4, 15), J('w6', 'nous', '7', 26.9, 11.3), J('x6', 'adv', '6', 27.4, 10.6), J('x2', 'adv', '2', 23.4, 5), J('x3', 'adv', '3', 23.4, 10.6), J('x4', 'adv', '4', 23.4, 15), J('xg', 'adv', '1', 29.3, 10.6, true), B(26.5, 11.5), F('tir', [[27, 11.5], [30, 9.3]])]),
      step('But. Repli immédiat : on ne laisse pas partir leur contre.', [J('w1', 'nous', '2', 20, 4), J('w2', 'nous', '3', 19.6, 10), J('w3', 'nous', '4', 20, 16), J('w4', 'nous', '5', 23, 5), J('w5', 'nous', '6', 23, 15), J('w6', 'nous', '7', 26, 11), J('x6', 'adv', '6', 25, 9), J('x2', 'adv', '2', 21, 5), J('x3', 'adv', '3', 21, 11), J('x4', 'adv', '4', 21, 15), J('xg', 'adv', '1', 29.4, 9.4, true), B(30, 9.3)])] }],
    roller: [{ titre: 'Sortie de zone et tir dans l’enclave', vue: 'entier', etapes: [
      step('Le défenseur sort la balle en bande pour l’ailier qui démarre.', [J('g', 'nous', '1', 4.4, 10, true), J('d', 'nous', '4', 8, 11), J('l', 'nous', '7', 13, 16.5), J('c', 'nous', '9', 15, 9), J('r', 'nous', '11', 13, 4), J('x1', 'adv', '8', 16, 13), J('x2', 'adv', '6', 22, 8), J('x3', 'adv', '5', 27, 14), J('x4', 'adv', '3', 30, 6), J('xg', 'adv', '1', 35.6, 10, true), B(8.6, 11.4), F('passe', [[8.7, 11.6], [12.8, 16.3]]), F('course', [[15, 9], [21, 9.5], [27, 10.5]])]),
      step('L’ailier conduit jusqu’au cercle et donne dans l’axe.', [J('g', 'nous', '1', 4.4, 10, true), J('d', 'nous', '4', 12, 11), J('l', 'nous', '7', 13, 16.3), J('c', 'nous', '9', 27, 10.5), J('r', 'nous', '11', 20, 4), J('x1', 'adv', '8', 18, 14), J('x2', 'adv', '6', 26, 8), J('x3', 'adv', '5', 28, 13.5), J('x4', 'adv', '3', 31, 7), J('xg', 'adv', '1', 35.6, 10, true), B(13.3, 16.6), F('conduite', [[13.3, 16.6], [20, 16.4], [27, 15]]), F('course', [[27, 10.5], [30, 10.2], [31.5, 10]])]),
      step('Passe dans l’enclave : tir sur réception.', [J('g', 'nous', '1', 4.4, 10, true), J('d', 'nous', '4', 18, 11), J('l', 'nous', '7', 27, 15), J('c', 'nous', '9', 31.5, 10), J('r', 'nous', '11', 27, 4.5), J('x1', 'adv', '8', 25, 15.6), J('x2', 'adv', '6', 30, 8), J('x3', 'adv', '5', 31, 13), J('x4', 'adv', '3', 33, 6.5), J('xg', 'adv', '1', 35.4, 10.6, true), B(27.4, 14.6), F('passe', [[27.4, 14.4], [31.2, 10.6]]), F('tir', [[31.6, 10.2], [37, 9.4]])]),
      step('But !', [J('g', 'nous', '1', 4.4, 10, true), J('d', 'nous', '4', 20, 11), J('l', 'nous', '7', 28, 14.5), J('c', 'nous', '9', 32.4, 10), J('r', 'nous', '11', 28, 5), J('x1', 'adv', '8', 27, 15), J('x2', 'adv', '6', 31, 8.4), J('x3', 'adv', '5', 32, 12.6), J('x4', 'adv', '3', 34, 7), J('xg', 'adv', '1', 35.6, 11, true), B(37, 9.4)])] }],
    tennis: [{ titre: 'Service-volée', vue: 'entier', etapes: [
      step('Service slicé extérieur pour sortir l’adversaire du court.', [J('me', 'nous', '1', 6, 9.9), J('op', 'adv', '2', 30.8, 5.2), B(6.4, 9.6), F('passe', [[6.6, 9.6], [16, 7], [23.4, 5.6]]), F('course', [[6, 9.9], [10, 9.6], [14.2, 9.2]])]),
      step('Je monte au filet pendant que l’adversaire retourne en bout de course.', [J('me', 'nous', '1', 14.2, 9.2), J('op', 'adv', '2', 29.6, 3.8), B(23.4, 5.6), F('passe', [[29.4, 4.2], [22, 7], [15.6, 8.6]]), F('course', [[14.2, 9.2], [15.4, 8.6], [16.2, 8.2]])]),
      step('Volée d’amorti croisée dans le court ouvert : point gagné.', [J('me', 'nous', '1', 16.2, 8.2), J('op', 'adv', '2', 29.2, 5), B(15.6, 8.6), F('tir', [[16, 8.5], [21, 11.4], [22.6, 12.4]]), F('course', [[29.2, 5], [27.6, 8.4], [26.4, 10.6]])]),
      step('Point !', [J('me', 'nous', '1', 16.4, 8.6), J('op', 'adv', '2', 26.4, 10.6), B(22.6, 12.4)])] }],
    athle: [{ titre: 'Passage de témoin 4 × 100 m', vue: 'relais', etapes: [
      step('Le receveur attend dans la zone de transmission, regard sur sa marque d’élan.', [J('a1', 'nous', '1', 58, LANE4), J('a2', 'nous', '2', 74, LANE4), C('mk', 66, LANE4 + 0.45), TX('tz', 'Zone de transmission (30 m)', 85, LANE4 - 3.1), Z(70, LANE4 - 0.61, 30, 1.22), B(58.8, LANE4 + 0.35), F('course', [[58, LANE4], [70, LANE4], [82, LANE4]]), F('course', [[74, LANE4], [80, LANE4], [86, LANE4]])]),
      step('Le donneur passe la marque : le receveur part à fond, sans se retourner.', [J('a1', 'nous', '1', 82, LANE4), J('a2', 'nous', '2', 86, LANE4), C('mk', 66, LANE4 + 0.45), TX('tz', 'Zone de transmission (30 m)', 85, LANE4 - 3.1), Z(70, LANE4 - 0.61, 30, 1.22), B(82.8, LANE4 + 0.35), F('course', [[82, LANE4], [88, LANE4], [93, LANE4]]), F('course', [[86, LANE4], [90, LANE4], [94.4, LANE4]]), F('passe', [[82.8, LANE4 + 0.35], [88, LANE4 + 0.35], [94.6, LANE4 + 0.35]])]),
      step('« Hop ! » : main tendue, transmission bas-haut dans la zone, à pleine vitesse.', [J('a1', 'nous', '1', 93, LANE4), J('a2', 'nous', '2', 94.4, LANE4), C('mk', 66, LANE4 + 0.45), Z(70, LANE4 - 0.61, 30, 1.22), B(94.6, LANE4 + 0.35), F('conduite', [[94.6, LANE4 + 0.35], [110, LANE4 + 0.35], [126, LANE4 + 0.35]]), F('course', [[94.4, LANE4], [110, LANE4], [125.4, LANE4]]), F('course', [[93, LANE4], [97, LANE4], [100, LANE4]])]),
      step('Le donneur reste dans son couloir jusqu’au passage des autres équipes.', [J('a1', 'nous', '1', 100, LANE4), J('a2', 'nous', '2', 125.4, LANE4), C('mk', 66, LANE4 + 0.45), Z(70, LANE4 - 0.61, 30, 1.22), B(126, LANE4 + 0.35)])] }]
  };

  /* ---------------------------------------------------------------- état */
  var st = null;
  function opts() { return st.o; }
  function sdef() { return def(st.sport); }
  function cadreOf(sch) { var S = def(sch.sport), v = S.vues[sch.vue] || S.vues.entier; return [v[1] - S.m, v[2] - S.m, v[3] + 2 * S.m, v[4] + 2 * S.m]; }
  function blank(sport) { var S = def(sport); return { id: uid(), sport: sport, titre: '', vue: Object.keys(S.vues)[0], etapes: [step('', [])] }; }
  function fromModel(sport, m) { var s = clone({ id: uid(), sport: sport, titre: m.titre, vue: m.vue, etapes: m.etapes }); return s; }
  function compoSchema(sport) {
    var o = st.o, S = def(sport), sch = blank(sport); sch.titre = 'Notre compo';
    if (o.sport !== sport || !o.pos) { if (S.systemes && Object.keys(S.systemes).length) { var p = S.systemes[Object.keys(S.systemes)[0]]; p.forEach(function (q, i) { sch.etapes[0].objets.push(J('n' + i, 'nous', q[2] && q[2] !== 'G' && q[2] !== 'M' ? q[2] : String(i + 1), q[0], q[1], q[2] === 'G')); }); } return sch; }
    var flip = sport === 'volley' || sport === 'athle';
    o.pos.forEach(function (q, i) {
      var x = flip ? q[1] / 100 * S.L : (1 - q[1] / 100) * S.L, y = q[0] / 100 * S.W;
      var j = J('n' + i, 'nous', String(i + 1), Math.round(x * 10) / 10, Math.round(y * 10) / 10, i === o.gk); var nm = o.names && o.names[i];
      if (nm && !/^(Joueur|Athlète) \d+$/.test(nm) && nm !== 'Gardien') j.nom = nm.split(' ').slice(-1)[0].slice(0, 12);
      if (i === o.cap) j.cap = true; sch.etapes[0].objets.push(j);
    });
    return sch;
  }
  function cur() { return st.sch; }
  function et() { return st.sch.etapes[st.etape]; }
  function snap() { st.hist.push(JSON.stringify(st.sch)); if (st.hist.length > 80) st.hist.shift(); }
  function saveCur() { var d = load(); d.cur = d.cur || {}; d.cur[st.sport] = st.sch; d.fond = st.fond; d.fmt = st.fmt; store(d); }

  /* ---------------------------------------------------------------- rendu (toile 2D) */
  var bgCache = {};
  function boardSvg(sch, fond) {
    var CT = T(), S = def(sch.sport), c = cadreOf(sch), K = CT.K;
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + c.map(function (v) { return v * K; }).join(' ') + '" width="' + Math.round(c[2] * K) + '" height="' + Math.round(c[3] * K) + '"><rect x="' + c[0] * K + '" y="' + c[1] * K + '" width="' + c[2] * K + '" height="' + c[3] * K + '" fill="' + S.fond + '"/>' + S.dessin() + '</svg>';
    if (fond === 'blanc') {
      s = s.replace(/fill="#fff"/g, 'fill="#1b1b1b"').replace(/fill="#[0-9a-fA-F]{6}"/g, 'fill="#ffffff"').replace(/fill="rgba\([^)]*\)"/g, 'fill="rgba(16,40,58,.07)"')
        .replace(/stroke="#fff"/g, 'stroke="#1b1b1b"').replace(/stroke="#e9e4d6"/g, 'stroke="#1b1b1b"').replace(/stroke="#f2b33d"/g, 'stroke="#b8801c"').replace(/fill-opacity="\.55"/g, 'fill-opacity="0"');
    }
    return s;
  }
  function bgImage(sch, fond, cb) {
    var key = sch.sport + '|' + sch.vue + '|' + fond; var c = bgCache[key];
    if (c) { if (c.ok) return c.img; c.cbs.push(cb); return null; }
    var img = new Image(); c = bgCache[key] = { img: img, ok: false, cbs: [cb] };
    img.onload = function () { c.ok = true; c.cbs.forEach(function (f) { try { f(); } catch (e) {} }); c.cbs = []; };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(boardSvg(sch, fond));
    return null;
  }
  // mise en page : le terrain tient dans le rectangle (x, y, w, h), tourné d'un quart de tour si le cadre est vertical
  function layout(sch, x, y, w, h, allowRot) {
    var c = cadreOf(sch), rot = allowRot && h > w * 1.08 && c[2] > c[3] * 1.15, cw = rot ? c[3] : c[2], ch = rot ? c[2] : c[3];
    var sc = Math.min(w / cw, h / ch), sg = sch.sport === 'volley' ? -1 : 1;
    return { c: c, sc: sc, rot: rot, sg: sg, cx: x + w / 2, cy: y + h / 2, R: def(sch.sport).R };
  }
  function toPx(Lo, p) { var u = (p[0] - Lo.c[0] - Lo.c[2] / 2) * Lo.sc, v = (p[1] - Lo.c[1] - Lo.c[3] / 2) * Lo.sc; return Lo.rot ? [Lo.cx + Lo.sg * v, Lo.cy - Lo.sg * u] : [Lo.cx + u, Lo.cy + v]; }
  function toM(Lo, px, py) { var u, v; if (Lo.rot) { v = Lo.sg * (px - Lo.cx); u = -Lo.sg * (py - Lo.cy); } else { u = px - Lo.cx; v = py - Lo.cy; } return [u / Lo.sc + Lo.c[0] + Lo.c[2] / 2, v / Lo.sc + Lo.c[1] + Lo.c[3] / 2]; }
  function rPx(Lo) { return clamp(Lo.R * Lo.sc, 7, 30); }
  function palette(fond) { var w = fond === 'blanc'; return { ink: w ? '#1b1b1b' : '#ffffff', gold: w ? '#c98a12' : GOLD, press: w ? '#d23b2a' : PRESS, halo: w ? '#ffffff' : NAVY }; }
  function teamCols() { var k = st.o.kit || ['', NAVY, GOLD], shirt = k[1] || NAVY, trim = k[2] || GOLD; if (st.fond === 'blanc' && hexLum(shirt) > 0.85) shirt = NAVY; var adv = redish(shirt) ? '#1f4fa0' : ADV; return { shirt: shirt, trim: trim, adv: adv }; }

  function drawBoard(g, Lo, sch, fond, cb) {
    var img = bgImage(sch, fond, cb); if (!img) return;
    var c = Lo.c; g.save(); g.translate(Lo.cx, Lo.cy); if (Lo.rot) g.rotate(-Lo.sg * Math.PI / 2);
    g.drawImage(img, -c[2] * Lo.sc / 2, -c[3] * Lo.sc / 2, c[2] * Lo.sc, c[3] * Lo.sc); g.restore();
  }
  function smoothPath(g, P) {
    g.beginPath(); g.moveTo(P[0][0], P[0][1]);
    if (P.length < 3) { for (var i = 1; i < P.length; i++) g.lineTo(P[i][0], P[i][1]); return; }
    for (var k = 1; k < P.length - 1; k++) { var mx = (P[k][0] + P[k + 1][0]) / 2, my = (P[k][1] + P[k + 1][1]) / 2; g.quadraticCurveTo(P[k][0], P[k][1], mx, my); }
    g.lineTo(P[P.length - 1][0], P[P.length - 1][1]);
  }
  function densify(P, step) { // points réguliers le long d'un tracé (pour le zigzag de la conduite)
    var out = [P[0]]; for (var i = 1; i < P.length; i++) { var a = P[i - 1], b = P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / step)); for (var k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return out;
  }
  function drawArrow(g, Lo, o, pal, sel, alpha) {
    var P = o.p.map(function (q) { return toPx(Lo, q); }), r = rPx(Lo); if (P.length < 2) return;
    var kind = o.kind, col = { passe: pal.gold, tir: pal.gold, pressing: pal.press }[kind] || pal.ink, lw = r * ({ tir: 0.42, pressing: 0.34 }[kind] || 0.2);
    g.save(); g.globalAlpha = alpha == null ? 1 : alpha; g.strokeStyle = col; g.fillStyle = col; g.lineWidth = Math.max(2, lw); g.lineCap = 'round'; g.lineJoin = 'round';
    var end = P[P.length - 1], pre = P[P.length - 2], ang = Math.atan2(end[1] - pre[1], end[0] - pre[0]), hl = Math.max(9, r * 0.85);
    var cut = [end[0] - Math.cos(ang) * hl * 0.6, end[1] - Math.sin(ang) * hl * 0.6], body = P.slice(0, -1).concat([cut]);
    if (kind === 'passe') g.setLineDash([lw * 2.6, lw * 2.1]);
    if (kind === 'conduite') {
      var D = densify(body, Math.max(6, r * 0.55)), Z2 = [D[0]];
      for (var i = 1; i < D.length - 1; i++) { var a = D[i - 1], b = D[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, amp = r * 0.32 * (i % 2 ? 1 : -1); Z2.push([D[i][0] - dy / l * amp, D[i][1] + dx / l * amp]); }
      Z2.push(D[D.length - 1]); g.beginPath(); g.moveTo(Z2[0][0], Z2[0][1]); for (var k = 1; k < Z2.length; k++) g.lineTo(Z2[k][0], Z2[k][1]);
    } else smoothPath(g, body);
    g.stroke(); g.setLineDash([]);
    g.beginPath(); g.moveTo(end[0], end[1]); g.lineTo(end[0] - Math.cos(ang - 0.45) * hl, end[1] - Math.sin(ang - 0.45) * hl); g.lineTo(end[0] - Math.cos(ang + 0.45) * hl, end[1] - Math.sin(ang + 0.45) * hl); g.closePath(); g.fill();
    if (sel) { g.strokeStyle = GOLD; g.lineWidth = 2; g.setLineDash([4, 4]); smoothPath(g, P); g.globalAlpha = 0.5; g.stroke(); g.setLineDash([]); }
    g.restore();
  }
  function drawZone(g, Lo, o, pal, sel, alpha) {
    var pts = [[o.x, o.y], [o.x + o.w, o.y], [o.x + o.w, o.y + o.h], [o.x, o.y + o.h]].map(function (q) { return toPx(Lo, q); });
    g.save(); g.globalAlpha = alpha == null ? 1 : alpha; g.beginPath(); pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.closePath();
    g.fillStyle = 'rgba(242,179,61,.22)'; g.fill(); g.setLineDash([8, 6]); g.strokeStyle = sel ? '#ffffff' : pal.gold; g.lineWidth = 2; g.stroke(); g.restore();
  }
  function drawText(g, Lo, o, pal, sel, alpha) {
    var p = toPx(Lo, [o.x, o.y]), r = rPx(Lo); g.save(); g.globalAlpha = alpha == null ? 1 : alpha;
    g.font = '800 ' + Math.max(12, Math.round(r * 1.05)) + 'px ' + SP; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = Math.max(3, r * 0.3); g.strokeStyle = pal.halo; g.strokeText(o.s || 'Texte', p[0], p[1]); g.fillStyle = pal.ink; g.fillText(o.s || 'Texte', p[0], p[1]);
    if (sel) { var w = g.measureText(o.s || 'Texte').width; g.fillStyle = GOLD; g.fillRect(p[0] - w / 2, p[1] + r * 0.7, w, 2); }
    g.restore();
  }
  function drawToken(g, Lo, o, pal, sel, alpha, cols) {
    var p = toPx(Lo, [o.x, o.y]), r = rPx(Lo); g.save(); g.globalAlpha = alpha == null ? 1 : alpha;
    if (o.t === 'j') {
      var adv = o.camp === 'adv', fill = adv ? cols.adv : (o.g ? GOLD : cols.shirt), txt = adv ? '#ffffff' : (o.g ? NAVY : (hexLum(cols.shirt) > 0.6 ? NAVY : cols.trim));
      g.beginPath(); g.arc(p[0], p[1] + r * 0.12, r, 0, Math.PI * 2); g.fillStyle = 'rgba(0,0,0,.22)'; g.fill();
      g.beginPath(); g.arc(p[0], p[1], r, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); g.lineWidth = Math.max(1.5, r * 0.16); g.strokeStyle = adv ? '#ffffff' : (o.g ? NAVY : cols.trim); g.stroke();
      if (sel) { g.beginPath(); g.arc(p[0], p[1], r * 1.4, 0, Math.PI * 2); g.strokeStyle = GOLD; g.lineWidth = Math.max(2, r * 0.22); g.stroke(); }
      if (o.n) { g.fillStyle = txt; g.font = '800 ' + Math.round(r * (String(o.n).length > 2 ? 0.8 : 1.05)) + 'px ' + SP; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(o.n), p[0], p[1] + r * 0.08); }
      if (o.cap && !adv) { var cx = p[0] + r * 0.8, cy = p[1] - r * 0.8; g.fillStyle = GOLD; g.fillRect(cx - r * 0.42, cy - r * 0.42, r * 0.84, r * 0.84); g.fillStyle = NAVY; g.font = '900 ' + Math.round(r * 0.62) + 'px ' + SP; g.fillText('C', cx, cy + r * 0.04); }
      if (o.nom) { g.font = '700 ' + Math.max(10, Math.round(r * 0.78)) + 'px ' + SP; g.textAlign = 'center'; g.textBaseline = 'top'; g.lineJoin = 'round'; g.lineWidth = Math.max(3, r * 0.3); g.strokeStyle = pal.halo; g.strokeText(o.nom, p[0], p[1] + r * 1.15); g.fillStyle = pal.ink; g.fillText(o.nom, p[0], p[1] + r * 1.15); }
    } else if (o.t === 'b') {
      var br = Math.max(4.5, r * 0.48); g.beginPath(); g.arc(p[0], p[1], br, 0, Math.PI * 2); g.fillStyle = '#ffffff'; g.fill(); g.lineWidth = Math.max(1.5, br * 0.3); g.strokeStyle = '#111111'; g.stroke();
      if (sel) { g.beginPath(); g.arc(p[0], p[1], br * 2, 0, Math.PI * 2); g.strokeStyle = GOLD; g.lineWidth = 2; g.stroke(); }
    } else if (o.t === 'c') {
      g.beginPath(); g.moveTo(p[0], p[1] - r * 0.75); g.lineTo(p[0] + r * 0.62, p[1] + r * 0.5); g.lineTo(p[0] - r * 0.62, p[1] + r * 0.5); g.closePath(); g.fillStyle = '#ff8c1a'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#ffffff'; g.stroke();
      if (sel) { g.beginPath(); g.arc(p[0], p[1], r, 0, Math.PI * 2); g.strokeStyle = GOLD; g.lineWidth = 2; g.stroke(); }
    }
    g.restore();
  }
  // dessine une image du schéma : objets « fixes » (étape) ou image animée (frame)
  function paint(g, Lo, sch, fr, fond, sel, cb) {
    var pal = palette(fond), cols = teamCols();
    drawBoard(g, Lo, sch, fond, cb);
    fr.zones.forEach(function (z) { drawZone(g, Lo, z.o, pal, sel === z.o.id, z.a); });
    fr.trails.forEach(function (t) { if (t.p.length < 2) return; g.save(); g.globalAlpha = 0.38; g.strokeStyle = t.adv ? cols.adv : (fond === 'blanc' ? cols.shirt : '#ffffff'); g.lineWidth = Math.max(2, rPx(Lo) * 0.28); g.lineCap = 'round'; g.lineJoin = 'round'; smoothPath(g, t.p.map(function (q) { return toPx(Lo, q); })); g.stroke(); g.restore(); });
    fr.arrows.forEach(function (a) { drawArrow(g, Lo, a.o, pal, sel === a.o.id, a.a); });
    fr.cones.forEach(function (c) { drawToken(g, Lo, c.o, pal, sel === c.o.id, c.a, cols); });
    fr.players.forEach(function (p) { drawToken(g, Lo, p.o, pal, sel === p.o.id, p.a, cols); });
    fr.texts.forEach(function (t) { drawText(g, Lo, t.o, pal, sel === t.o.id, t.a); });
    fr.balls.forEach(function (b) { drawToken(g, Lo, b.o, pal, sel === b.o.id, b.a, cols); });
  }
  function staticFrame(e) {
    var fr = { zones: [], arrows: [], cones: [], players: [], texts: [], balls: [], trails: [] };
    e.objets.forEach(function (o) { var it = { o: o, a: 1 }; if (o.t === 'z') fr.zones.push(it); else if (o.t === 'f') fr.arrows.push(it); else if (o.t === 'c') fr.cones.push(it); else if (o.t === 'j') fr.players.push(it); else if (o.t === 'tx') fr.texts.push(it); else if (o.t === 'b') fr.balls.push(it); });
    return fr;
  }

  /* ---------------------------------------------------------------- animation : chemins fluides entre les étapes */
  function arcLen(P) { var L = [0]; for (var i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return L; }
  function along(P, Ls, t) { var tot = Ls[Ls.length - 1]; if (tot < 1e-6) return P[0].slice(); var d = t * tot; for (var i = 1; i < P.length; i++) if (Ls[i] >= d) { var k = (d - Ls[i - 1]) / ((Ls[i] - Ls[i - 1]) || 1); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k]; } return P[P.length - 1].slice(); }
  function catmull(P) { // courbe passant par les points (pour les tracés à main levée et les enchaînements)
    if (P.length < 3) return P; var out = [];
    for (var i = 0; i < P.length - 1; i++) { var p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2;
      for (var s = 0; s < 8; s++) { var t = s / 8, t2 = t * t, t3 = t2 * t; out.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3), 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]); } }
    out.push(P[P.length - 1].slice()); return out;
  }
  function findIn(e, o) { for (var i = 0; i < e.objets.length; i++) { var x = e.objets[i]; if (x.id === o.id && x.t === o.t) return x; } return null; }
  // pour chaque transition i → i+1 : le chemin de chaque joueur / ballon (tracé de l'étape s'il y en a un, sinon courbe douce)
  function plan(sch) {
    var R = def(sch.sport).R, E = sch.etapes, out = [];
    for (var i = 0; i < E.length - 1; i++) {
      var A = E[i], Bn = E[i + 1], paths = {}, used = {};
      Bn.objets.forEach(function (ob) {
        if (ob.x == null || ob.t === 'z' || ob.t === 'tx') return; var oa = findIn(A, ob); if (!oa) return;
        var a = [oa.x, oa.y], b = [ob.x, ob.y], dist = Math.hypot(b[0] - a[0], b[1] - a[1]); if (dist < 1e-3) { paths[ob.id + ob.t] = { P: [a, b], Ls: [0, 0] }; return; }
        var kinds = ob.t === 'b' ? ['passe', 'tir', 'conduite', 'course'] : ['course', 'conduite', 'pressing'], best = null, bs = 1e9;
        A.objets.forEach(function (f) { if (f.t !== 'f' || kinds.indexOf(f.kind) < 0 || used[f.id] && ob.t !== 'b') return; var s0 = f.p[0], s1 = f.p[f.p.length - 1], d0 = Math.hypot(s0[0] - a[0], s0[1] - a[1]), d1 = Math.hypot(s1[0] - b[0], s1[1] - b[1]); if (d0 < R * 2.2 + 0.6 && d1 < Math.max(R * 3.5, dist * 0.35) + 0.6 && d0 + d1 < bs) { bs = d0 + d1; best = f; } });
        var P;
        if (best) { if (ob.t !== 'b') used[best.id] = 1; P = [a].concat(best.p.slice(1, -1)).concat([b]); P = catmull(P); }
        else { var pr = E[i - 1] && findIn(E[i - 1], ob), nx = E[i + 2] && findIn(E[i + 2], ob), p0 = pr ? [pr.x, pr.y] : a, p3 = nx ? [nx.x, nx.y] : b; P = [];
          for (var s = 0; s <= 16; s++) { var t = s / 16, t2 = t * t, t3 = t2 * t; P.push([0, 1].map(function (k) { return 0.5 * (2 * a[k] + (-p0[k] + b[k]) * t + (2 * p0[k] - 5 * a[k] + 4 * b[k] - p3[k]) * t2 + (-p0[k] + 3 * a[k] - 3 * b[k] + p3[k]) * t3); })); } }
        paths[ob.id + ob.t] = { P: P, Ls: arcLen(P) };
      });
      out.push(paths);
    }
    return out;
  }
  function timeline(sch, spd) { var n = sch.etapes.length, HOLD = 1.4 / spd, MOVE = 2.1 / spd; return { n: n, HOLD: HOLD, MOVE: MOVE, total: n < 2 ? HOLD * 2 : HOLD + (n - 1) * (MOVE + HOLD) + 0.8 / spd }; }
  function ease(k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }
  function ease2(k) { return 0.35 * k + 0.65 * ease(k); }
  // image de l'animation au temps t (secondes)
  function frameAt(sch, PL, TL, t) {
    var E = sch.etapes, n = TL.n; if (n < 2) return { fr: staticFrame(E[0]), i: 0, k: 1 };
    var tt = t - TL.HOLD; if (tt < 0) return { fr: staticFrame(E[0]), i: 0, k: 0 };
    var cyc = TL.MOVE + TL.HOLD, i = Math.floor(tt / cyc); if (i >= n - 1) return { fr: staticFrame(E[n - 1]), i: n - 1, k: 1 };
    var w = tt - i * cyc; if (w >= TL.MOVE) return { fr: staticFrame(E[i + 1]), i: i + 1, k: 1 };
    var k = w / TL.MOVE, e = ease2(k), A = E[i], Bn = E[i + 1], paths = PL[i];
    var fr = { zones: [], arrows: [], cones: [], players: [], texts: [], balls: [], trails: [] };
    var fadeOut = clamp(1 - k * 1.6, 0, 1), fadeIn = clamp((k - 0.75) * 4, 0, 1);
    A.objets.forEach(function (o) { if (o.t === 'f') fr.arrows.push({ o: o, a: fadeOut }); });
    A.objets.forEach(function (o) { if (o.t === 'z' && !findIn(Bn, o)) fr.zones.push({ o: o, a: fadeOut }); if (o.t === 'tx' && !findIn(Bn, o)) fr.texts.push({ o: o, a: fadeOut }); if ((o.t === 'j' || o.t === 'b' || o.t === 'c') && !findIn(Bn, o)) (o.t === 'j' ? fr.players : o.t === 'b' ? fr.balls : fr.cones).push({ o: o, a: fadeOut }); });
    Bn.objets.forEach(function (o) {
      if (o.t === 'f') return;
      if (o.t === 'z') { fr.zones.push({ o: o, a: findIn(A, o) ? 1 : fadeIn }); return; }
      if (o.t === 'tx') { var ta = findIn(A, o); fr.texts.push({ o: ta ? Object.assign({}, o, { x: ta.x + (o.x - ta.x) * e, y: ta.y + (o.y - ta.y) * e }) : o, a: ta ? 1 : fadeIn }); return; }
      var pth = paths[o.id + o.t], list = o.t === 'j' ? fr.players : o.t === 'b' ? fr.balls : fr.cones;
      if (!pth) { list.push({ o: o, a: fadeIn }); return; }
      var ee = o.t === 'b' ? (k < 0.08 ? 0 : ease2(clamp((k - 0.08) / 0.84, 0, 1))) : e, p = along(pth.P, pth.Ls, ee);
      list.push({ o: Object.assign({}, o, { x: p[0], y: p[1] }), a: 1 });
      if (o.t === 'j' && pth.Ls[pth.Ls.length - 1] > def(sch.sport).R * 1.5) { var tr = [], m = 14; for (var s = 0; s <= m; s++) tr.push(along(pth.P, pth.Ls, ee * s / m)); fr.trails.push({ p: tr, adv: o.camp === 'adv' }); }
    });
    return { fr: fr, i: i, k: k };
  }

  /* ---------------------------------------------------------------- l'écran */
  function css() {
    if (document.getElementById('cbanc-css')) return;
    var s = el('style', { id: 'cbanc-css' });
    s.textContent = [
      '#cbanc{position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;background:' + NAVY + ';color:' + IVORY + ';font:500 14px/1.35 ' + SP + ';-webkit-tap-highlight-color:transparent}',
      '#cbanc *{box-sizing:border-box;border-radius:0}',
      '#cbanc .cb-top{display:flex;align-items:center;gap:.6rem;padding:calc(.5rem + env(safe-area-inset-top,0px)) max(12px,env(safe-area-inset-right,0px)) .5rem max(12px,env(safe-area-inset-left,0px));border-bottom:1px solid rgba(242,179,61,.4);background:#0b1d2b}',
      '#cbanc .cb-brand{flex:1;min-width:0}#cbanc .cb-k{display:block;font:800 11px/1 ' + SP + ';letter-spacing:.14em;text-transform:uppercase;color:' + GOLD + '}#cbanc .cb-brand b{display:block;font:900 20px/1.05 ' + SP + ';text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '#cbanc select,#cbanc input,#cbanc textarea{font:600 14px/1.2 ' + SP + ';color:' + NAVY + ';background:' + IVORY + ';border:1px solid ' + GOLD + ';padding:.45rem .5rem;min-height:38px;max-width:100%}',
      '#cbanc .cb-x{min-height:38px;padding:.4rem .8rem;border:1px solid rgba(246,240,225,.6);background:transparent;color:' + IVORY + ';font:800 12px/1 ' + SP + ';text-transform:uppercase;letter-spacing:.06em;cursor:pointer}',
      '#cbanc .cb-body{flex:1;min-height:0;display:flex;flex-direction:column}',
      '#cbanc .cb-stage{position:relative;flex:1 1 auto;min-height:220px;background:#07141f}#cbanc canvas.cb-cv{position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block}',
      '#cbanc .cb-cap{position:absolute;left:8px;right:8px;bottom:8px;pointer-events:none;display:flex;gap:.5rem;align-items:flex-start;background:rgba(7,20,31,.82);border-left:3px solid ' + GOLD + ';padding:.4rem .6rem;font:600 13.5px/1.3 ' + SP + '}#cbanc .cb-cap b{color:' + GOLD + ';white-space:nowrap;font-weight:900;text-transform:uppercase;font-size:12px;padding-top:.1rem}#cbanc .cb-cap:empty{display:none}',
      '#cbanc .cb-side{flex:0 0 auto;max-height:46vh;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;padding:.55rem max(10px,env(safe-area-inset-right,0px)) calc(.7rem + env(safe-area-inset-bottom,0px)) max(10px,env(safe-area-inset-left,0px));border-top:1px solid rgba(242,179,61,.4);background:#0d2232}',
      '#cbanc .cb-h{margin:.55rem 0 .3rem;font:900 11px/1 ' + SP + ';letter-spacing:.14em;text-transform:uppercase;color:' + GOLD + '}#cbanc .cb-h:first-child{margin-top:0}',
      '#cbanc .cb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:4px}',
      '#cbanc .cb-t{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:48px;padding:.25rem .15rem;border:1px solid rgba(246,240,225,.18);background:rgba(246,240,225,.04);color:' + IVORY + ';font:700 10.5px/1.05 ' + SP + ';text-align:center;cursor:pointer}',
      '#cbanc .cb-t i{font-style:normal;line-height:0;display:block}#cbanc .cb-t[aria-pressed=true]{background:' + GOLD + ';color:' + NAVY + ';border-color:' + GOLD + '}#cbanc .cb-t[disabled]{opacity:.4;cursor:default}',
      '#cbanc .cb-t.cb-main{background:' + GOLD + ';color:' + NAVY + ';border-color:' + GOLD + '}#cbanc .cb-t.cb-rec{background:#c8282e;border-color:#c8282e;color:#fff}',
      '#cbanc .cb-steps{display:flex;flex-wrap:wrap;gap:4px}#cbanc .cb-steps button{min-height:36px;min-width:44px;padding:.3rem .55rem;border:1px solid rgba(246,240,225,.25);background:transparent;color:' + IVORY + ';font:800 12px/1 ' + SP + ';cursor:pointer}#cbanc .cb-steps button[aria-pressed=true]{background:' + IVORY + ';color:' + NAVY + '}',
      '#cbanc .cb-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}#cbanc .cb-row>*{flex:1 1 140px}',
      '#cbanc textarea{width:100%;resize:vertical;min-height:44px}',
      '#cbanc .cb-sel{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:.4rem;padding:.4rem;border:1px dashed rgba(242,179,61,.5)}#cbanc .cb-sel input{flex:1 1 90px;min-width:0}#cbanc .cb-sel button{min-height:36px;padding:.3rem .6rem;border:1px solid rgba(246,240,225,.4);background:transparent;color:' + IVORY + ';font:800 11.5px/1 ' + SP + ';text-transform:uppercase;cursor:pointer}#cbanc .cb-sel button[aria-pressed=true]{background:' + GOLD + ';color:' + NAVY + ';border-color:' + GOLD + '}',
      '#cbanc .cb-note{margin:.25rem 0 0;font:500 12px/1.4 ' + SP + ';color:rgba(246,240,225,.72)}',
      '#cbanc .cb-sheet{position:absolute;inset:0;z-index:5;background:rgba(5,12,20,.72);display:flex;align-items:flex-end;justify-content:center}#cbanc .cb-card{width:min(560px,100%);max-height:86vh;overflow:auto;background:' + NAVY + ';border-top:3px solid ' + GOLD + ';padding:1rem 1rem calc(1rem + env(safe-area-inset-bottom,0px))}',
      '#cbanc .cb-card h3{margin:0 0 .2rem;font:900 18px/1.1 ' + SP + ';text-transform:uppercase}#cbanc .cb-li{display:flex;gap:.5rem;align-items:center;padding:.55rem 0;border-bottom:1px solid rgba(246,240,225,.14)}#cbanc .cb-li>span{flex:1;min-width:0}#cbanc .cb-li small{display:block;color:rgba(246,240,225,.65);font-weight:500}',
      '#cbanc .cb-btn{min-height:40px;padding:.45rem .8rem;border:0;background:' + GOLD + ';color:' + NAVY + ';font:900 12px/1 ' + SP + ';text-transform:uppercase;letter-spacing:.05em;cursor:pointer}#cbanc .cb-btn.cb-ghost{background:transparent;color:' + IVORY + ';border:1px solid rgba(246,240,225,.45)}',
      '#cbanc .cb-toast{position:absolute;left:50%;top:12px;transform:translateX(-50%);z-index:6;background:' + GOLD + ';color:' + NAVY + ';font:800 13px/1.2 ' + SP + ';padding:.5rem .8rem;max-width:90%;text-align:center;pointer-events:none}',
      '@media (min-width:900px){#cbanc .cb-body{flex-direction:row}#cbanc .cb-side{flex:0 0 340px;max-height:none;border-top:0;border-left:1px solid rgba(242,179,61,.4)}#cbanc .cb-grid{grid-template-columns:repeat(4,1fr)}}',
      '@media (max-height:520px) and (orientation:landscape){#cbanc .cb-body{flex-direction:row}#cbanc .cb-side{flex:0 0 300px;max-height:none;border-top:0;border-left:1px solid rgba(242,179,61,.4)}#cbanc .cb-top{padding-top:.3rem;padding-bottom:.3rem}#cbanc .cb-brand b{font-size:16px}#cbanc .cb-grid{grid-template-columns:repeat(4,1fr)}#cbanc .cb-t{min-height:40px}}',
      '@media (max-width:420px){#cbanc .cb-top select{max-width:118px}#cbanc .cb-brand b{font-size:17px}}'
    ].join('');
    document.head.appendChild(s);
  }

  // icônes au trait, comme la barre de Ma compo
  var ICP = { main: 'M5 3l13 8-6 1.6L9.5 19z', nous: 'C', adv: 'CA', b: 'M12 5a7 7 0 1 0 0 14a7 7 0 1 0 0-14z M12 5v4 M8.5 14l3.5-2 3.5 2', c: 'M6 19h12L12 5z', course: 'M4 19L18 6 M18 6h-6 M18 6v6', passe: 'M4 19l3-3 M9.5 13.5l3-3 M15 8l3-2 M18 6h-5 M18 6v5', conduite: 'M3 15l3-4 3 4 3-4 3 4 3-4 M19 7h2v3',
    tir: 'M3 20L20 4 M20 4h-6 M20 4v6 M7 20L20 7', pressing: 'M4 12h13 M13 7l5 5-5 5 M4 7v10', z: 'M4 6h16v12H4z', tx: 'M5 6h14 M12 6v13', gomme: 'M4 16l8-8 6 6-5 5H8z M10 10l6 6', undo: 'M9 7L4 12l5 5 M4 12h11a5 5 0 0 1 0 10h-2', clear: 'M5 5l14 14 M19 5L5 19',
    play: 'P', stop: 'S', spd: 'M4 6l7 6-7 6z M12 6l7 6-7 6z', rec: 'R', img: 'M3 5h18v14H3z M3 16l5-5 4 4 3-3 6 6 M15.5 9.5a1.5 1.5 0 1 0 0.01 0', fmt: 'M3 7h11v10H3z M17 4h4v16h-4z', models: 'M5 3h14v18H5z M8 8h8 M8 12h8 M8 16h5', compo: 'M8 11a3 3 0 1 0 0-6a3 3 0 1 0 0 6z M2.5 20c.5-4 3-6 5.5-6s5 2 5.5 6 M16 10a2.5 2.5 0 1 0 0-5 M16 13.5c2.5 0 4.6 1.8 5 5.5',
    save: 'M4 4h13l3 3v13H4z M8 4v5h8V4 M7 14h10v6H7z', mine: 'M3 6h7l2 2h9v11H3z', neu: 'M12 5v14 M5 12h14' };
  function ico(k) {
    var d = ICP[k] || '', a = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter">';
    if (d === 'C') return a + '<circle cx="12" cy="12" r="7" fill="currentColor"/></svg>'; if (d === 'CA') return a + '<circle cx="12" cy="12" r="7" fill="' + ADV + '" stroke="currentColor"/></svg>';
    if (d === 'P') return a + '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg>'; if (d === 'S') return a + '<rect x="6" y="6" width="12" height="12" fill="currentColor"/></svg>';
    if (d === 'R') return a + '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5" fill="currentColor"/></svg>';
    return a + '<path d="' + d + '"/></svg>';
  }
  var TOOLS = [['main', 'main', 'Déplacer'], ['nous', 'nous', 'Nous'], ['adv', 'adv', 'Adversaire'], ['b', 'b', 'Ballon'], ['c', 'c', 'Plot'], ['course', 'course', 'Course'], ['passe', 'passe', 'Passe'], ['conduite', 'conduite', 'Conduite'], ['tir', 'tir', 'Tir'], ['pressing', 'pressing', 'Pressing'], ['z', 'z', 'Zone'], ['tx', 'tx', 'Texte'], ['gomme', 'gomme', 'Gomme']];
  var SPDS = [0.5, 1, 1.5, 2], FMTS = { paysage: ['Paysage 16:9', 1280, 720], vertical: ['Vertical 9:16', 720, 1280], carre: ['Carré 1:1', 1080, 1080] };

  function open(o) {
    o = o || {}; if (!T()) { alert('Le tableau tactique n’est pas encore chargé.'); return; }
    if (st) close();
    css(); extra();
    var d = load();
    st = { o: o, sport: MAP[o.sport] ? o.sport : 'football', etape: 0, tool: 'main', sel: null, hist: [], drag: null, play: null, rec: null, spd: 1, fond: d.fond || 'blanc', fmt: d.fmt || 'paysage' };
    st.sch = (d.cur && d.cur[st.sport]) || (o.pos ? compoSchema(st.sport) : fromModel(st.sport, MODELES[st.sport][0]));
    if (!st.sch.etapes || !st.sch.etapes.length) st.sch = blank(st.sport);
    build();
    st.onKey = function (e) { if (e.key === 'Escape') { if (st.root.querySelector('.cb-sheet')) st.root.querySelector('.cb-sheet').remove(); else close(); } };
    document.addEventListener('keydown', st.onKey);
    st.onResize = function () { fit(); }; window.addEventListener('resize', st.onResize);
    if (window.history && history.pushState) { try { history.pushState({ cbanc: 1 }, ''); st.onPop = function () { if (st) close(true); }; window.addEventListener('popstate', st.onPop); } catch (e) {} }
  }
  function close(fromPop) {
    if (!st) return; var s = st; stopPlay(); if (s.rec) stopRec(true);
    saveCur(); document.removeEventListener('keydown', s.onKey); window.removeEventListener('resize', s.onResize); if (s.onPop) window.removeEventListener('popstate', s.onPop);
    s.root.remove(); st = null; if (s.o.onClose) try { s.o.onClose(); } catch (e) {}
    if (!fromPop && s.onPop) try { if (history.state && history.state.cbanc) history.back(); } catch (e) {}
  }
  function toast(t) { if (!st) return; var x = st.root.querySelector('.cb-toast'); if (x) x.remove(); x = el('div', { class: 'cb-toast', role: 'status' }, t); st.root.appendChild(x); setTimeout(function () { x.remove(); }, 2600); }

  function build() {
    var root = el('div', { id: 'cbanc', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Banc Tactique, le tableau blanc' });
    var sel = el('select', { 'aria-label': 'Discipline', onchange: function () { switchSport(sel.value); } });
    ORDER.forEach(function (k) { sel.appendChild(el('option', { value: k, selected: k === st.sport ? true : null }, LABEL[k])); });
    var top = el('div', { class: 'cb-top' }, el('div', { class: 'cb-brand' }, el('span', { class: 'cb-k' }, 'BE+ · Banc Tactique'), el('b', {}, 'Le tableau blanc')), sel, el('button', { type: 'button', class: 'cb-x', onclick: function () { close(); } }, 'Fermer'));
    var cv = el('canvas', { class: 'cb-cv', 'aria-label': 'Tableau tactique : touchez pour placer, glissez pour tracer' });
    var cap = el('div', { class: 'cb-cap', 'aria-live': 'polite' });
    var stage = el('div', { class: 'cb-stage' }, cv, cap);
    var side = el('div', { class: 'cb-side' });
    root.appendChild(top); root.appendChild(el('div', { class: 'cb-body' }, stage, side));
    document.body.appendChild(root);
    st.root = root; st.cv = cv; st.cap = cap; st.stage = stage; st.side = side; st.sportSel = sel;
    bindPointer(cv);
    panel(); fit();
  }
  function switchSport(id) {
    stopPlay(); saveCur(); st.sport = id; var d = load(); st.hist = []; st.sel = null; st.etape = 0;
    st.sch = (d.cur && d.cur[id]) || (st.o.sport === id && st.o.pos ? compoSchema(id) : fromModel(id, MODELES[id][0]));
    panel(); fit();
  }
  function fit() {
    if (!st) return; var r = st.stage.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    st.cv.width = Math.max(2, Math.round(r.width * dpr)); st.cv.height = Math.max(2, Math.round(r.height * dpr)); st.dpr = dpr; draw();
  }
  function stageLayout() { var w = st.cv.width / st.dpr, h = st.cv.height / st.dpr, pad = 10, capH = Math.max(46, st.cap.offsetHeight + 8); return layout(st.sch, pad, pad, w - 2 * pad, h - 2 * pad - capH, true); }
  function draw(frame) {
    if (!st) return; var g = st.cv.getContext('2d'); g.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
    g.fillStyle = st.fond === 'blanc' ? '#dfe3e6' : '#07141f'; g.fillRect(0, 0, st.cv.width, st.cv.height);
    var Lo = st.Lo = stageLayout();
    paint(g, Lo, st.sch, frame || staticFrame(et()), st.fond, frame ? null : st.sel, function () { draw(); });
    if (st.tmp) { var pal = palette(st.fond); if (st.tmp.t === 'f') drawArrow(g, Lo, st.tmp, pal, false, 0.9); else drawZone(g, Lo, st.tmp, pal, false, 0.9); }
  }
  function setCap(i) {
    var e = st.sch.etapes[i], n = st.sch.etapes.length, t = (e && e.txt) || '';
    var html = (n > 1 ? '<b>Étape ' + (i + 1) + '/' + n + '</b>' : '') + (t ? '<span>' + t.replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }) + '</span>' : '');
    if (st.capHtml !== html) { var before = Math.max(38, st.cap.offsetHeight); st.cap.innerHTML = html; st.capHtml = html; if (Math.max(38, st.cap.offsetHeight) !== before && !st.play) draw(); }
  }

  /* ----- panneau : étapes, outils, animation, exports ----- */
  function tbtn(ic, label, on, pressed, cls, title) { return el('button', { type: 'button', class: 'cb-t' + (cls ? ' ' + cls : ''), 'aria-pressed': pressed == null ? null : pressed ? 'true' : 'false', title: title || label, onclick: on }, el('i', { 'aria-hidden': 'true', html: ico(ic) }), el('span', {}, label)); }
  function panel() {
    var s = st.side; s.innerHTML = ''; var S = sdef(), n = st.sch.etapes.length;
    // titre + vue + fond
    var ti = el('input', { value: st.sch.titre || '', maxlength: '60', placeholder: 'Nom du schéma', 'aria-label': 'Nom du schéma' }); ti.addEventListener('input', function () { st.sch.titre = ti.value; saveCur(); });
    var vue = el('select', { 'aria-label': 'Partie du terrain', onchange: function () { st.sch.vue = vue.value; saveCur(); draw(); } }); Object.keys(S.vues).forEach(function (k) { vue.appendChild(el('option', { value: k, selected: st.sch.vue === k ? true : null }, S.vues[k][0])); });
    var fond = el('select', { 'aria-label': 'Fond', onchange: function () { st.fond = fond.value; saveCur(); draw(); } }, el('option', { value: 'blanc', selected: st.fond === 'blanc' ? true : null }, 'Tableau blanc'), el('option', { value: 'terrain', selected: st.fond === 'terrain' ? true : null }, 'Terrain en couleur'));
    s.appendChild(el('div', { class: 'cb-h' }, 'Le schéma')); s.appendChild(el('div', { class: 'cb-row' }, ti, vue, fond));
    // étapes
    s.appendChild(el('div', { class: 'cb-h' }, 'Étapes'));
    var steps = el('div', { class: 'cb-steps', role: 'group', 'aria-label': 'Étapes' });
    st.sch.etapes.forEach(function (x, i) { steps.appendChild(el('button', { type: 'button', 'aria-pressed': i === st.etape ? 'true' : 'false', onclick: function () { stopPlay(); st.etape = i; st.sel = null; panel(); draw(); } }, String(i + 1))); });
    steps.appendChild(el('button', { type: 'button', title: 'Ajouter une étape : les joueurs sont repris, déplacez-les', onclick: addStep }, '+ Étape'));
    if (n > 1) steps.appendChild(el('button', { type: 'button', title: 'Supprimer cette étape', onclick: function () { stopPlay(); snap(); st.sch.etapes.splice(st.etape, 1); st.etape = Math.max(0, st.etape - 1); st.sel = null; saveCur(); panel(); draw(); } }, '− Étape'));
    s.appendChild(steps);
    var txt = el('textarea', { rows: '2', maxlength: '220', placeholder: 'Consigne de l’étape ' + (st.etape + 1) + ' (affichée pendant l’animation et dans la vidéo)', 'aria-label': 'Consigne de l’étape' }); txt.value = et().txt || '';
    txt.addEventListener('input', function () { et().txt = txt.value; saveCur(); setCap(st.etape); });
    s.appendChild(el('div', { style: 'margin-top:6px' }, txt));
    // outils
    s.appendChild(el('div', { class: 'cb-h' }, 'Outils'));
    var tg = el('div', { class: 'cb-grid', role: 'toolbar', 'aria-label': 'Outils du tableau' });
    TOOLS.forEach(function (t) { tg.appendChild(tbtn(t[1], t[2], function () { st.tool = t[0]; if (t[0] !== 'main') st.sel = null; panel(); draw(); }, st.tool === t[0])); });
    tg.appendChild(tbtn('undo', 'Annuler', undo, null, '', 'Annuler la dernière action')); tg.lastChild.disabled = !st.hist.length;
    tg.appendChild(tbtn('clear', 'Vider l’étape', function () { if (!et().objets.length) return; snap(); et().objets = []; st.sel = null; saveCur(); panel(); draw(); }));
    s.appendChild(tg);
    selPanel(s);
    s.appendChild(el('p', { class: 'cb-note' }, st.tool === 'main' ? 'Glissez un joueur, le ballon, une flèche ou une zone pour le déplacer. Touchez un élément pour le modifier.' : /course|passe|conduite|tir|pressing/.test(st.tool) ? 'Tracez au doigt : la flèche suit votre geste. À l’animation, le joueur (ou le ballon) suivra ce chemin jusqu’à sa place à l’étape suivante.' : st.tool === 'z' ? 'Appuyez et glissez pour dessiner une zone.' : st.tool === 'gomme' ? 'Touchez un élément pour l’effacer.' : 'Touchez le terrain pour placer l’élément.'));
    // animation et exports
    s.appendChild(el('div', { class: 'cb-h' }, 'Animer et partager'));
    var ag = el('div', { class: 'cb-grid' });
    ag.appendChild(tbtn(st.play && !st.rec ? 'stop' : 'play', st.play && !st.rec ? 'Arrêter' : 'Animer', function () { if (st.play) stopPlay(); else startPlay(); }, null, 'cb-main', 'Faire jouer toutes les étapes'));
    ag.appendChild(tbtn('spd', 'Vitesse ×' + String(st.spd).replace('.', ','), function () { st.spd = SPDS[(SPDS.indexOf(st.spd) + 1) % SPDS.length]; panel(); }));
    ag.appendChild(tbtn(st.rec ? 'stop' : 'rec', st.rec ? 'Fin vidéo' : 'Vidéo', function () { if (st.rec) stopRec(); else startRec(); }, null, st.rec ? 'cb-rec' : '', 'Filmer l’animation et l’enregistrer en vidéo'));
    ag.appendChild(tbtn('img', 'Image', exportPng, null, '', 'Enregistrer l’étape en image'));
    ag.appendChild(tbtn('fmt', FMTS[st.fmt][0].split(' ')[0], function () { var k = Object.keys(FMTS); st.fmt = k[(k.indexOf(st.fmt) + 1) % k.length]; saveCur(); panel(); toast('Format de la vidéo et de l’image : ' + FMTS[st.fmt][0]); }, null, '', 'Format de la vidéo et de l’image'));
    ag.appendChild(tbtn('models', 'Schémas types', sheetModels));
    ag.appendChild(tbtn('compo', 'Notre compo', function () { stopPlay(); snap(); st.sch = compoSchema(st.sport); st.etape = 0; st.sel = null; saveCur(); panel(); draw(); toast(st.o.sport === st.sport && st.o.pos ? 'Votre compo est posée à l’étape 1' : 'Système de base posé à l’étape 1'); }, null, '', 'Reprendre la compo de Ma compo'));
    ag.appendChild(tbtn('save', 'Enregistrer', saveMine));
    ag.appendChild(tbtn('mine', 'Mes schémas', sheetMine));
    ag.appendChild(tbtn('neu', 'Nouveau', function () { stopPlay(); snap(); st.sch = blank(st.sport); st.etape = 0; st.sel = null; saveCur(); panel(); draw(); }));
    s.appendChild(ag);
    setCap(st.etape);
  }
  function selPanel(s) {
    var o = st.sel && findIn(et(), { id: st.sel, t: (et().objets.filter(function (x) { return x.id === st.sel; })[0] || {}).t }); if (!o) return;
    var box = el('div', { class: 'cb-sel' });
    if (o.t === 'j') {
      var num = el('input', { value: o.n || '', maxlength: '3', 'aria-label': 'Numéro', style: 'flex:0 0 56px' }); num.addEventListener('input', function () { allSteps(o, function (x) { x.n = num.value.trim(); }); saveCur(); draw(); });
      var nom = el('input', { value: o.nom || '', maxlength: '14', placeholder: 'Nom', 'aria-label': 'Nom du joueur' }); nom.addEventListener('input', function () { allSteps(o, function (x) { x.nom = nom.value; }); saveCur(); draw(); });
      box.appendChild(num); box.appendChild(nom);
      if (o.camp === 'nous') box.appendChild(el('button', { type: 'button', 'aria-pressed': o.g ? 'true' : 'false', onclick: function () { snap(); var v = !o.g; allSteps(o, function (x) { x.g = v; }); saveCur(); panel(); draw(); } }, 'Gardien'));
    }
    if (o.t === 'tx') { var tx = el('input', { value: o.s || '', maxlength: '40', 'aria-label': 'Texte' }); tx.addEventListener('input', function () { allSteps(o, function (x) { x.s = tx.value; }); saveCur(); draw(); }); box.appendChild(tx); }
    if (o.t === 'f') { var k = el('select', { 'aria-label': 'Type de flèche', onchange: function () { snap(); o.kind = k.value; saveCur(); draw(); } }); [['course', 'Course'], ['passe', 'Passe'], ['conduite', 'Conduite'], ['tir', 'Tir'], ['pressing', 'Pressing']].forEach(function (q) { k.appendChild(el('option', { value: q[0], selected: o.kind === q[0] ? true : null }, q[1])); }); box.appendChild(k); }
    box.appendChild(el('button', { type: 'button', onclick: function () { snap(); et().objets = et().objets.filter(function (x) { return x !== o; }); st.sel = null; saveCur(); panel(); draw(); } }, 'Retirer'));
    s.appendChild(box);
  }
  function allSteps(o, fn) { st.sch.etapes.forEach(function (e) { e.objets.forEach(function (x) { if (x.id === o.id && x.t === o.t) fn(x); }); }); }
  function addStep() {
    stopPlay(); snap(); var cop = et().objets.filter(function (o) { return o.t !== 'f'; }).map(clone);
    st.sch.etapes.splice(st.etape + 1, 0, step('', cop)); st.etape++; st.sel = null; st.tool = 'main'; saveCur(); panel(); draw();
    toast('Étape ' + (st.etape + 1) + ' : déplacez les joueurs vers leur nouvelle place');
  }
  function undo() { var h = st.hist.pop(); if (!h) return; stopPlay(); st.sch = JSON.parse(h); st.etape = Math.min(st.etape, st.sch.etapes.length - 1); st.sel = null; saveCur(); panel(); draw(); }

  /* ----- saisie au doigt ----- */
  function hit(p) {
    var Lo = st.Lo, r = rPx(Lo), objs = et().objets, best = null, bd = 1e9, px = toPx(Lo, p);
    for (var i = objs.length - 1; i >= 0; i--) { var o = objs[i];
      if (o.t === 'j' || o.t === 'b' || o.t === 'c' || o.t === 'tx') { var q = toPx(Lo, [o.x, o.y]), d = Math.hypot(q[0] - px[0], q[1] - px[1]), lim = o.t === 'tx' ? Math.max(24, r * 2.2) : Math.max(16, r * (o.t === 'b' ? 1 : 1.2)); if (d < lim) { var w = d - (o.t === 'b' ? 6 : 0); if (w < bd) { bd = w; best = o; } } }
    }
    if (best) return best;
    for (var j = objs.length - 1; j >= 0; j--) { var f = objs[j]; if (f.t !== 'f') continue; var P = f.p.map(function (q) { return toPx(Lo, q); });
      for (var k = 1; k < P.length; k++) { var a = P[k - 1], b = P[k], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1, t = clamp(((px[0] - a[0]) * dx + (px[1] - a[1]) * dy) / l2, 0, 1), dd = Math.hypot(a[0] + dx * t - px[0], a[1] + dy * t - px[1]); if (dd < Math.max(12, r * 0.7)) return f; } }
    for (var z = objs.length - 1; z >= 0; z--) { var o2 = objs[z]; if (o2.t === 'z' && p[0] >= Math.min(o2.x, o2.x + o2.w) && p[0] <= Math.max(o2.x, o2.x + o2.w) && p[1] >= Math.min(o2.y, o2.y + o2.h) && p[1] <= Math.max(o2.y, o2.y + o2.h)) return o2; }
    return null;
  }
  function nextNum(camp) { var nums = et().objets.filter(function (o) { return o.t === 'j' && o.camp === camp; }).map(function (o) { return parseInt(o.n, 10) || 0; }), n = 1; while (nums.indexOf(n) >= 0) n++; return String(n); }
  function r1(v) { return Math.round(v * 100) / 100; }
  function bindPointer(cv) {
    function pt(ev) { var r = cv.getBoundingClientRect(); return toM(st.Lo, ev.clientX - r.left, ev.clientY - r.top); }
    cv.addEventListener('pointerdown', function (ev) {
      if (!st || st.rec) return; if (st.play) { stopPlay(); return; }
      ev.preventDefault(); var p = pt(ev), tool = st.tool;
      try { cv.setPointerCapture(ev.pointerId); } catch (e) {}
      if (tool === 'gomme') { var h = hit(p); if (h) { snap(); et().objets = et().objets.filter(function (x) { return x !== h; }); st.sel = null; saveCur(); panel(); draw(); } return; }
      if (tool === 'main') { var o = hit(p); var prev = st.sel; st.sel = o ? o.id : null; if (o) { snap(); st.drag = { o: o, p0: p, orig: clone(o), moved: false }; } if (prev !== st.sel) panel(); draw(); return; }
      if (['nous', 'adv', 'b', 'c', 'tx'].indexOf(tool) >= 0) {
        snap(); var n = { id: uid(), t: tool === 'nous' || tool === 'adv' ? 'j' : tool, x: r1(p[0]), y: r1(p[1]) };
        if (n.t === 'j') { n.camp = tool; n.n = nextNum(tool); }
        if (n.t === 'b') { var ob = et().objets.filter(function (x) { return x.t === 'b'; })[0]; if (ob) { ob.x = n.x; ob.y = n.y; saveCur(); draw(); return; } n.id = 'ball'; }
        if (n.t === 'tx') { var s = window.prompt('Texte à écrire sur le terrain', 'Texte'); if (!s) { st.hist.pop(); return; } n.s = s.slice(0, 40); }
        et().objets.push(n); st.sel = n.id; saveCur(); panel(); draw(); return;
      }
      st.drag = { neuf: tool, pts: [p], p0: p };
    });
    cv.addEventListener('pointermove', function (ev) {
      var d = st && st.drag; if (!d) return; var p = pt(ev);
      if (d.o) { var dx = p[0] - d.p0[0], dy = p[1] - d.p0[1], o = d.o, g = d.orig; d.moved = true;
        if (o.t === 'f') o.p = g.p.map(function (q) { return [r1(q[0] + dx), r1(q[1] + dy)]; }); else { o.x = r1(g.x + dx); o.y = r1(g.y + dy); }
        draw(); return; }
      if (d.neuf === 'z') { d.cur = p; st.tmp = { t: 'z', id: '_', x: d.p0[0], y: d.p0[1], w: p[0] - d.p0[0], h: p[1] - d.p0[1] }; draw(); return; }
      var last = d.pts[d.pts.length - 1], step2 = sdef().R * 0.9; if (Math.hypot(p[0] - last[0], p[1] - last[1]) >= step2) d.pts.push(p); d.cur = p;
      st.tmp = { t: 'f', id: '_', kind: d.neuf, p: d.pts.concat([p]) }; draw();
    });
    function fin() {
      var d = st && st.drag; if (!d) return; st.drag = null; st.tmp = null;
      if (d.o) { if (!d.moved) st.hist.pop(); saveCur(); draw(); return; }
      var R = sdef().R;
      var pts = d.pts.slice(); if (d.cur) pts.push(d.cur);
      if (d.neuf === 'z') { var a = d.p0, b = pts[pts.length - 1]; if (Math.abs(b[0] - a[0]) < R || Math.abs(b[1] - a[1]) < R) { draw(); return; } snap(); var nz = { id: uid(), t: 'z', x: r1(Math.min(a[0], b[0])), y: r1(Math.min(a[1], b[1])), w: r1(Math.abs(b[0] - a[0])), h: r1(Math.abs(b[1] - a[1])) }; et().objets.push(nz); st.sel = nz.id; saveCur(); panel(); draw(); return; }
      var tot = 0; for (var i = 1; i < pts.length; i++) tot += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      if (tot < R * 1.4) { draw(); return; }
      // tracé simplifié : on garde un point tous les ~2 rayons, la courbe est lissée au dessin
      var keep = [pts[0]], acc = 0; for (var k = 1; k < pts.length - 1; k++) { acc += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); if (acc >= R * 2.2) { keep.push(pts[k]); acc = 0; } } keep.push(pts[pts.length - 1]);
      if (keep.length > 2) { var A = keep[0], Bp = keep[keep.length - 1], straight = true; for (var q = 1; q < keep.length - 1; q++) { var ddx = Bp[0] - A[0], ddy = Bp[1] - A[1], l = Math.hypot(ddx, ddy) || 1; if (Math.abs((keep[q][0] - A[0]) * ddy - (keep[q][1] - A[1]) * ddx) / l > R * 0.6) { straight = false; break; } } if (straight) keep = [A, Bp]; }
      snap(); var f = { id: uid(), t: 'f', kind: d.neuf, p: keep.map(function (q) { return [r1(q[0]), r1(q[1])]; }) }; et().objets.push(f); saveCur(); draw();
    }
    cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
  }

  /* ----- lecture animée ----- */
  function startPlay(onEnd, loop) {
    stopPlay(); if (st.sch.etapes.length < 2) { toast('Ajoutez au moins une 2e étape (« + Étape ») pour animer'); return false; }
    st.sel = null; var PL = plan(st.sch), TL = timeline(st.sch, st.spd), t0 = performance.now(), me = { stop: false };
    st.play = me; panel();
    (function tick(now) {
      if (me.stop || !st) return; var t = (now - t0) / 1000;
      if (t > TL.total) { if (loop) { t0 = now; t = 0; } else { me.stop = true; st.play = null; st.etape = st.sch.etapes.length - 1; panel(); draw(); if (onEnd) onEnd(); return; } }
      var F = frameAt(st.sch, PL, TL, t); setCap(Math.min(F.i + (F.k > 0.5 && F.k < 1 ? 1 : 0), st.sch.etapes.length - 1)); draw(F.fr);
      if (st.rec) recFrame(F, t, TL);
      requestAnimationFrame(tick);
    })(t0);
    return true;
  }
  function stopPlay() { if (st && st.play) { st.play.stop = true; st.play = null; if (st.side) { panel(); draw(); } } }

  /* ----- exports : image et vidéo (même mise en page) ----- */
  function exportFrame(g, W, H, F, stepIdx) {
    var pad = Math.round(Math.min(W, H) * 0.035), head = Math.round(Math.max(W, H) * 0.075), foot = Math.round(Math.max(W, H) * 0.1);
    g.fillStyle = NAVY; g.fillRect(0, 0, W, H);
    g.fillStyle = GOLD; g.fillRect(0, 0, W, Math.max(4, Math.round(H * 0.006)));
    g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    g.fillStyle = GOLD; g.font = '900 ' + Math.round(head * 0.46) + 'px ' + SP; g.fillText('BE+', pad, pad + head * 0.5);
    var bw = g.measureText('BE+ ').width; g.fillStyle = IVORY; g.font = '800 ' + Math.round(head * 0.24) + 'px ' + SP; g.fillText(('Banc Tactique · ' + LABEL[st.sport]).toUpperCase(), pad + bw, pad + head * 0.5);
    var title = st.sch.titre || 'Schéma tactique'; g.font = '900 ' + Math.round(head * 0.36) + 'px ' + SP; g.fillStyle = IVORY; g.fillText(fitText(g, title.toUpperCase(), W - 2 * pad), pad, pad + head * 0.95);
    var top = pad + head * 1.15, Lo = layout(st.sch, pad, top, W - 2 * pad, H - top - foot - pad, true);
    g.fillStyle = st.fond === 'blanc' ? '#ffffff' : '#07141f';
    paint(g, Lo, st.sch, F, st.fond, null, function () {});
    // légende de l'étape
    var n = st.sch.etapes.length, e = st.sch.etapes[stepIdx] || {}, y0 = H - foot - pad * 0.4;
    g.fillStyle = 'rgba(242,179,61,1)'; g.fillRect(pad, y0, 4, foot * 0.9);
    g.font = '900 ' + Math.round(foot * 0.2) + 'px ' + SP; g.fillStyle = GOLD; g.fillText(n > 1 ? ('Étape ' + (stepIdx + 1) + '/' + n).toUpperCase() : 'CONSIGNE', pad + 14, y0 + foot * 0.24);
    g.font = '600 ' + Math.round(foot * 0.2) + 'px ' + SP; g.fillStyle = IVORY; wrap(g, e.txt || '', pad + 14, y0 + foot * 0.5, W - 2 * pad - 14, foot * 0.24, 2);
    g.textAlign = 'right'; g.font = '700 ' + Math.round(foot * 0.14) + 'px ' + SP; g.fillStyle = 'rgba(246,240,225,.55)'; g.fillText('casabesports', W - pad, H - pad * 0.5); g.textAlign = 'left';
  }
  function fitText(g, t, w) { if (g.measureText(t).width <= w) return t; while (t.length > 3 && g.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; }
  function wrap(g, t, x, y, w, lh, max) { var words = String(t).split(/\s+/), line = '', n = 0; for (var i = 0; i < words.length; i++) { var test = line ? line + ' ' + words[i] : words[i]; if (g.measureText(test).width > w && line) { if (n === max - 1) { g.fillText(fitText(g, line + ' ' + words.slice(i).join(' '), w), x, y + n * lh); return; } g.fillText(line, x, y + n * lh); n++; line = words[i]; } else line = test; } if (line) g.fillText(line, x, y + n * lh); }
  function fileName(ext) { var t = (st.sch.titre || 'schema').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'schema'; return 'banc-tactique-' + st.sport + '-' + t + '.' + ext; }
  function exportPng() {
    stopPlay(); var f = FMTS[st.fmt], c = document.createElement('canvas'); c.width = f[1]; c.height = f[2]; var g = c.getContext('2d');
    var go = function () { exportFrame(g, c.width, c.height, staticFrame(et()), st.etape); c.toBlob(function (b) { if (b) offer(b, fileName('png'), 'Image prête'); }, 'image/png'); };
    if (!bgImage(st.sch, st.fond, go)) return; go();
  }
  function recMime() { var c = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']; for (var i = 0; i < c.length; i++) try { if (window.MediaRecorder && MediaRecorder.isTypeSupported(c[i])) return c[i]; } catch (e) {} return ''; }
  function startRec() {
    if (st.sch.etapes.length < 2) { toast('Ajoutez au moins une 2e étape pour faire une vidéo'); return; }
    var probe = document.createElement('canvas'); if (!window.MediaRecorder || !probe.captureStream) { toast('Vidéo indisponible sur ce navigateur : utilisez « Image » ou l’enregistrement d’écran du téléphone'); return; }
    var f = FMTS[st.fmt], c = el('canvas', { 'aria-hidden': 'true', style: 'position:fixed;left:-9999px;top:0;width:2px;height:2px' }); c.width = f[1]; c.height = f[2]; document.body.appendChild(c);
    var g = c.getContext('2d'), mime = recMime(), stream = c.captureStream(30), mr; try { mr = mime ? new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6e6 }) : new MediaRecorder(stream); } catch (e) { c.remove(); toast('Vidéo indisponible sur ce navigateur'); return; }
    var chunks = []; mr.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
    var R = st.rec = { c: c, g: g, mr: mr, mime: mr.mimeType || mime || 'video/webm', chunks: chunks };
    mr.onstop = function () { c.remove(); if (R.cancel) return; var b = new Blob(chunks, { type: R.mime.split(';')[0] }); offer(b, fileName(/mp4/.test(R.mime) ? 'mp4' : 'webm'), 'Vidéo prête'); };
    var go = function () { exportFrame(g, c.width, c.height, staticFrame(st.sch.etapes[0]), 0); mr.start(250); panel(); if (!startPlay(function () { setTimeout(function () { stopRec(); }, 400); })) stopRec(true); };
    if (!bgImage(st.sch, st.fond, go)) return; go();
  }
  function recFrame(F) { var R = st.rec; if (!R) return; exportFrame(R.g, R.c.width, R.c.height, F.fr, Math.min(F.i + (F.k > 0.5 && F.k < 1 ? 1 : 0), st.sch.etapes.length - 1)); }
  function stopRec(cancel) { var R = st && st.rec; if (!R) return; R.cancel = !!cancel; st.rec = null; try { R.mr.stop(); } catch (e) {} if (st.play) stopPlay(); else { panel(); draw(); } }
  function offer(blob, name, title) {
    if (!st) return; var url = URL.createObjectURL(blob), file = null; try { file = new File([blob], name, { type: blob.type }); } catch (e) {}
    var card = el('div', { class: 'cb-card', role: 'document' }, el('h3', {}, title), el('p', { class: 'cb-note' }, name + ' · ' + Math.max(1, Math.round(blob.size / 1024)) + ' Ko'));
    var row = el('div', { class: 'cb-row', style: 'margin-top:.7rem' });
    row.appendChild(el('a', { class: 'cb-btn', href: url, download: name, style: 'display:inline-flex;align-items:center;justify-content:center;text-decoration:none' }, 'Télécharger'));
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) row.appendChild(el('button', { type: 'button', class: 'cb-btn cb-ghost', onclick: function () { navigator.share({ files: [file], title: st.sch.titre || 'Banc tactique BE+' }).catch(function () {}); } }, 'Partager'));
    row.appendChild(el('button', { type: 'button', class: 'cb-btn cb-ghost', onclick: function () { sh.remove(); } }, 'Fermer'));
    card.appendChild(row);
    if (/^video/.test(blob.type)) { var v = el('video', { src: url, controls: true, playsinline: true, muted: true, style: 'width:100%;margin-top:.7rem;background:#000;max-height:46vh' }); card.insertBefore(v, row); }
    else card.insertBefore(el('img', { src: url, alt: 'Aperçu', style: 'width:100%;margin-top:.7rem;max-height:46vh;object-fit:contain;background:#000' }), row);
    var sh = el('div', { class: 'cb-sheet', onclick: function (e) { if (e.target === sh) sh.remove(); } }, card); st.root.appendChild(sh);
  }

  /* ----- schémas types et schémas enregistrés ----- */
  function sheet(title, sub, items) {
    var card = el('div', { class: 'cb-card' }, el('h3', {}, title), sub ? el('p', { class: 'cb-note' }, sub) : null);
    items.forEach(function (it) { card.appendChild(it); });
    card.appendChild(el('div', { class: 'cb-row', style: 'margin-top:.8rem' }, el('button', { type: 'button', class: 'cb-btn cb-ghost', onclick: function () { sh.remove(); } }, 'Fermer')));
    var sh = el('div', { class: 'cb-sheet', onclick: function (e) { if (e.target === sh) sh.remove(); } }, card); st.root.appendChild(sh); return sh;
  }
  function sheetModels() {
    stopPlay(); var list = MODELES[st.sport] || [], sh;
    var items = list.map(function (m) { return el('div', { class: 'cb-li' }, el('span', {}, m.titre, el('small', {}, m.etapes.length + ' étapes · ' + (m.etapes[0].txt || ''))), el('button', { type: 'button', class: 'cb-btn', onclick: function () { snap(); st.sch = fromModel(st.sport, m); st.etape = 0; st.sel = null; saveCur(); sh.remove(); panel(); draw(); toast('« ' + m.titre + ' » chargé : touchez Animer'); } }, 'Ouvrir')); });
    sh = sheet('Schémas types · ' + LABEL[st.sport], 'Des exemples prêts à animer, à modifier ensuite comme vous voulez.', items);
  }
  function saveMine() {
    var d = load(); d.mine = d.mine || []; if (!st.sch.titre) { var t = window.prompt('Nom du schéma', 'Mon schéma'); if (!t) return; st.sch.titre = t.slice(0, 60); }
    var s = clone(st.sch); s.date = Date.now(); var i = d.mine.findIndex(function (x) { return x.id === s.id; }); if (i >= 0) d.mine[i] = s; else d.mine.unshift(s); d.mine = d.mine.slice(0, 60);
    d.cur = d.cur || {}; d.cur[st.sport] = st.sch; store(d); panel(); toast('Schéma enregistré sur cet appareil');
  }
  function sheetMine() {
    stopPlay(); var d = load(), mine = (d.mine || []).filter(function (x) { return x.sport === st.sport; }), sh;
    var items = mine.length ? mine.map(function (m) { return el('div', { class: 'cb-li' }, el('span', {}, m.titre || 'Sans nom', el('small', {}, m.etapes.length + ' étape' + (m.etapes.length > 1 ? 's' : '') + ' · ' + new Date(m.date || Date.now()).toLocaleDateString('fr-FR'))),
      el('button', { type: 'button', class: 'cb-btn', onclick: function () { snap(); st.sch = clone(m); st.etape = 0; st.sel = null; saveCur(); sh.remove(); panel(); draw(); } }, 'Ouvrir'),
      el('button', { type: 'button', class: 'cb-btn cb-ghost', 'aria-label': 'Supprimer ' + (m.titre || ''), onclick: function () { if (!window.confirm('Supprimer ce schéma ?')) return; var d2 = load(); d2.mine = (d2.mine || []).filter(function (x) { return x.id !== m.id; }); store(d2); sh.remove(); sheetMine(); } }, 'Suppr.')); })
      : [el('p', { class: 'cb-note' }, 'Aucun schéma enregistré pour ' + LABEL[st.sport] + '. Utilisez « Enregistrer » pour garder vos schémas sur cet appareil.')];
    sh = sheet('Mes schémas · ' + LABEL[st.sport], null, items);
  }

  window.CasaBanc = { open: open, close: close, MODELES: MODELES, _frameAt: frameAt, _plan: plan, _st: function () { return st; } };
})();
