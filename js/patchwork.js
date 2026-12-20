/*
 * Casa Besports — Atelier patchwork de la boutique : maillot « Couleurs de ma ville » composé par le client.
 * 6 carreaux de couleur au choix, 4 fanions au nom des villes du Cotentin, nom et numéro au dos (+8 €), taille.
 * Aucun logo ni nom de club : ce style se vend sans accord des clubs. Les styles avec écussons de clubs
 * (« Fanions des clubs », « Seconde vie ») ne s'ajouteront qu'avec l'accord écrit de chaque club.
 * L'article vendu est le produit « patchwork-ma-ville » de contenus/boutique.js (prix, tailles modifiables dans l'admin).
 * La composition part avec la commande : texte lisible (config) et code court (variant, 60 caractères max), voir docs/ATELIER-PATCHWORK.md.
 */
window.CasaPatchwork = (function () {
  var ID = 'patchwork-ma-ville';
  // [code, nom, couleur]
  var PALETTE = [
    ['NU', 'Bleu nuit', '#10283a'], ['OR', 'Or', '#f2b33d'], ['BL', 'Blanc', '#ffffff'], ['RO', 'Rouge', '#c8102e'],
    ['BO', 'Bordeaux', '#7a1f2b'], ['VE', 'Vert', '#0e7a3e'], ['CI', 'Ciel', '#7fb6e3'], ['MA', 'Marine', '#1f3f8f'],
    ['JA', 'Jaune', '#ffd23f'], ['OA', 'Orange', '#e8742a'], ['NO', 'Noir', '#141414'], ['GA', 'Gris galet', '#9aa3a8']
  ];
  var VILLES = ['Cherbourg', 'La Hague', 'Valognes', 'Barfleur', 'Tourlaville', 'Équeurdreville', 'Octeville', 'Querqueville',
    'Les Pieux', 'Bricquebec', 'Saint-Vaast', 'Barneville', 'Carteret', 'Portbail', 'Flamanville', 'Beaumont', 'Montebourg',
    'Sainte-Mère-Église', 'Saint-Pierre-Église', 'Quettehou', 'Digosville', 'Martinvast', 'Tollevast', 'Cotentin'];
  // Ambiances toutes prêtes (codes de PALETTE, dans l'ordre des carreaux 1 à 6)
  var AMBIANCES = [
    ['Ma ville', ['BL', 'RO', 'NU', 'JA', 'VE', 'CI']],
    ['La rade', ['NU', 'BL', 'CI', 'NU', 'BL', 'MA']],
    ['Marée', ['NU', 'OR', 'CI', 'NU', 'BL', 'OR']],
    ['Bocage', ['VE', 'BL', 'OR', 'VE', 'GA', 'NU']],
    ['Couchant', ['OA', 'BO', 'OR', 'NU', 'RO', 'JA']]
  ];
  var DEF = { open: false, sel: 0, zones: AMBIANCES[0][1].slice(), villes: ['Cherbourg', 'Valognes', 'Barfleur', 'La Hague'], face: 'avant', nom: '', num: '', size: null, err: '' };
  var col = function (code) { return PALETTE.find(function (p) { return p[0] === code; }) || PALETTE[0]; };
  var clair = function (hex) { var n = parseInt(hex.slice(1), 16); var r = n >> 16, g = (n >> 8) & 255, b = n & 255; return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62; };
  // Carreaux : 2 colonnes × 3 rangées sur le dessin 400 × 500
  var Z = [[0, 0, 200, 160], [200, 0, 200, 160], [0, 160, 200, 160], [200, 160, 200, 160], [0, 320, 200, 180], [200, 320, 200, 180]];
  var FAN = [[94, 216], [210, 216], [94, 386], [210, 386]]; // un fanion sur chacun des carreaux 3 à 6

  function etat(app) { var s = app.state.patch; return Object.assign({}, DEF, s || {}, { zones: (s && s.zones) || DEF.zones.slice(), villes: (s && s.villes) || DEF.villes.slice() }); }
  function config(pw) {
    return 'Carreaux : ' + pw.zones.map(function (c, i) { return (i + 1) + ' ' + col(c)[1]; }).join(', ') + ' · Fanions : ' + pw.villes.join(', ');
  }
  function code(pw) { return ('PW ' + pw.zones.join('') + ' ' + pw.villes.map(function (v) { return v.normalize('NFD').replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase(); }).join('/')).slice(0, 60); }

  function vm(app, X) {
    var pw = etat(app);
    var set = function (o) { app.setState({ patch: Object.assign({}, pw, o, { err: o.err || '' }) }); };
    var prod = (X.products || []).find(function (p) { return p.id === ID; });
    var prix = prod ? Number(prod.price) || 59 : 59;
    var dos = pw.nom.trim() ? 8 : 0;
    var arriere = pw.face === 'dos';
    var zones = Z.map(function (z, i) {
      var j = arriere ? (i % 2 ? i - 1 : i + 1) : i; // le dos est le reflet de la face
      var c = col(pw.zones[j]);
      return { x: z[0], y: z[1], w: z[2], h: z[3], fill: c[2], cls: 'atl-z' + (!arriere && pw.sel === i ? ' on' : ''), pick: function () { if (!arriere) set({ sel: i }); }, lbl: String(i + 1) };
    });
    var fanions = arriere ? [] : FAN.map(function (f, k) {
      var fond = col(pw.zones[k + 2])[2], c = clair(fond);
      var v = pw.villes[k].toUpperCase(), fs = Math.min(10.5, 76 / Math.max(4, v.length * 0.66));
      return { tr: 'translate(' + f[0] + ' ' + f[1] + ')', fill: c ? '#10283a' : '#ffffff', ink: c ? '#ffffff' : '#10283a', txt: v, fs: fs.toFixed(1) };
    });
    var sizes = prod && prod.sizes ? prod.sizes : ['6 ans', '8 ans', '10 ans', '12 ans', 'S', 'M', 'L', 'XL', 'XXL'];
    return {
      show: !!prod, open: pw.open, cls: pw.open ? 'is-open' : '', ferme: !pw.open, prix: prix + ' €',
      toggle: function () { set({ open: !pw.open }); if (!pw.open) setTimeout(function () { try { document.getElementById('atelier-patchwork').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }, 120); },
      zones: zones, fanions: fanions, avant: !arriere, arriere: arriere,
      faces: [['avant', 'Face'], ['dos', 'Dos']].map(function (f) { return { label: f[1], on: pw.face === f[0] ? 'true' : 'false', pick: function () { set({ face: f[0] }); } }; }),
      dosNom: (pw.nom.trim() || 'VOTRE NOM').toUpperCase().slice(0, 12), dosNum: pw.num || '10', dosOp: pw.nom.trim() ? '1' : '.45',
      selLabel: 'Carreau ' + (pw.sel + 1) + ' : ' + col(pw.zones[pw.sel])[1],
      carreaux: Z.map(function (z, i) { return { n: String(i + 1), on: pw.sel === i ? 'true' : 'false', bg: col(pw.zones[i])[2], pick: function () { set({ sel: i, face: 'avant' }); } }; }),
      palette: PALETTE.map(function (p) { return { nom: p[1], hex: p[2], on: pw.zones[pw.sel] === p[0] ? 'true' : 'false', pick: function () { var z = pw.zones.slice(); z[pw.sel] = p[0]; set({ zones: z, face: 'avant' }); } }; }),
      ambiances: AMBIANCES.map(function (a) { return { nom: a[0], pick: function () { set({ zones: a[1].slice(), face: 'avant' }); } }; }),
      hasard: function () { var z = pw.zones.map(function () { return PALETTE[Math.floor(Math.random() * PALETTE.length)][0]; }); set({ zones: z, face: 'avant' }); },
      villes: pw.villes.map(function (v, k) {
        return { n: String(k + 1), opts: VILLES.map(function (o) { return { v: o, l: o, sel: o === v }; }),
          onPick: function (e) { var t = pw.villes.slice(); t[k] = e.target.value; set({ villes: t, face: 'avant' }); } };
      }),
      nom: pw.nom, num: pw.num,
      onNom: function (e) { set({ nom: String(e.target.value || '').replace(/[^A-Za-zÀ-ÿ' -]/g, '').slice(0, 12), face: 'dos' }); },
      onNum: function (e) { set({ num: String(e.target.value || '').replace(/\D/g, '').slice(0, 2), face: 'dos' }); },
      tailles: sizes.map(function (t) { return { label: t, on: pw.size === t ? 'true' : 'false', pick: function () { set({ size: t }); } }; }),
      total: (prix + dos) + ' €', dosPrix: dos ? 'dont 8 € de nom et numéro' : 'Nom et numéro au dos : +8 €',
      err: pw.err,
      ajouter: function () {
        if (!prod) return;
        if (!pw.size) { set({ err: 'Choisissez une taille.' }); return; }
        var perso = pw.nom.trim() ? pw.nom.trim().toUpperCase() + (pw.num ? ' ' + pw.num : '') : '';
        app.addLine(prod, 0, pw.size, 1, perso, prix + dos, { config: config(pw), code: code(pw) });
        set({ err: '' });
        app.setState({ cartOpen: true });
      }
    };
  }
  return { ID: ID, vm: vm, config: config, code: code, PALETTE: PALETTE, VILLES: VILLES };
})();
