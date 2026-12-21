// Identifiant de catalogue conservé pour les commandes et paniers existants.
window.CasaPatchwork = (function () {
  var ID = 'patchwork-ma-ville';
  var PALETTE = [
    ['NU', 'Bleu nuit', '#10283a'], ['OR', 'Or', '#f2b33d'], ['BL', 'Blanc', '#ffffff'], ['RO', 'Rouge', '#c8102e'],
    ['BO', 'Bordeaux', '#7a1f2b'], ['VE', 'Vert', '#0e7a3e'], ['CI', 'Ciel', '#7fb6e3'], ['MA', 'Marine', '#1f3f8f'],
    ['JA', 'Jaune', '#ffd23f'], ['OA', 'Orange', '#e8742a'], ['NO', 'Noir', '#141414'], ['GA', 'Gris galet', '#9aa3a8']
  ];

  // Teintes indicatives des écussons BE+ et liens publics de secours.
  var marks = {
  "as-verson": [
    "BLNO",
    "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQv-RP8zUbqezChESeYLSMXTDOHl3eb8_W3vBnVyHAmD4NHvXazXMLE9MQ&s=10"
  ],
  "esph": [
    "MABL",
    "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTaoc66WpOJBECXxuO7G3DwLly_fPdaSZDtnDg1MvMScOYnKucwL-Z0XmI&s=10"
  ],
  "as-cherbourg": [
    "MAJA",
    "https://upload.wikimedia.org/wikipedia/fr/f/f7/Logo_AS_Cherbourg_%282023%29.png"
  ],
  "as-tourlaville": [
    "NOVE",
    "https://neqfijlevavpkwaiouql.supabase.co/storage/v1/object/public/medias/clubs/1792164665575-sans-titre-1.png"
  ],
  "a2c": [
    "CIJA",
    "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRSCxBytdt4Rni9izxYrBGKKj1I887E-WkC41HS8DnCVmCQY0GZYKTF3UW5&s=10"
  ],
  "fceh": [
    "ROBL",
    "https://www.fceh.fr/wp-content/uploads/2022/12/fceh.png"
  ],
  "redoutables": [
    "NURO",
    "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQOTV4-2kII80ft832gEWfyi5uF9i5dxSLAhutNUIZcPg5Pw_ZnlgO3PjNd&s=10"
  ],
  "marais-basket": [
    "MABL",
    "https://kexofvitykxrjknnlyvf.supabase.co/storage/v1/object/public/site/images/20261214-cbb-logo-16-ilx2.png"
  ],
  "bc-hague": [
    "CIJA",
    "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQZDNcyKk1yQSBIWDvK5Szia-vP-pL77rFVbfEXCy6a4g&s=10"
  ],
  "bayeux-fc": [
    "MAJA",
    "https://thumb.wikimedia.org/wikipedia/fr/thumb/5/53/Logo_Bayeux_FC_-_2024.svg/1920px-Logo_Bayeux_FC_-_2024.svg.png"
  ],
  "cs-barfleur": [
    "VEJA",
    "https://s1.static-footeo.com/uploads/csb-barfleur/logo__saebsl.png"
  ],
  "cs-carentan": [
    "ROBL",
    "https://pbs.twimg.com/profile_images/1509891801439682560/KNbQEnuG_400x400.jpg"
  ],
  "fc-digosville": [
    "VIBL",
    "https://s3.static-footeo.com/uploads/fcdigosville/logo__sdfrhk.png"
  ],
  "fc-saint-lo": [
    "MABL",
    "https://thumb.wikimedia.org/wikipedia/fr/thumb/8/81/Logo_FC_Saint-L%C3%B4_Manche_-_2024.svg/1920px-Logo_FC_Saint-L%C3%B4_Manche_-_2024.svg.png"
  ],
  "flers": [
    "GARO",
    "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQEX_P2kL85sFkg2JGJdXcscglJDS1q2XV4vUVSRLMnlw&s=10"
  ],
  "gazelec": [
    "MAJA",
    "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSkYJiR5xQ01EQhCr-4bCuTaN185A2cptsqR0sBFU-CgFjPa-PjCCQo5VyS&s=10"
  ],
  "valognaise": [
    "NOVI",
    "https://lavalognaisebasket.kalisport.com/public/5208/upload/theme/kal-theme-logo-header_2.png"
  ],
  "pl-octeville": [
    "VERO",
    "https://kexofvitykxrjknnlyvf.supabase.co/storage/v1/object/public/site/images/20261220-img-3938-sxcq.png"
  ],
  "pl-tourlaville": [
    "VEBL",
    "https://pltourlavillebasket.kalisport.com/public/3127/upload/images/clubs/logo-pl-tourlaville-basket.png"
  ],
  "sc-douve": [
    "ROJA",
    "https://s1.static-footeo.com/uploads/s-c-u-douve-divette/logo__t1wiax.png"
  ],
  "uc-briquebec": [
    "BONO",
    "https://ucbricquebec.fr/wp-content/uploads/2022/12/Fanion-UCB-a-utiliser-en-priorite.png"
  ],
  "us-avranches": [
    "MABL",
    "https://kexofvitykxrjknnlyvf.supabase.co/storage/v1/object/public/site/images/20261220-img-3939-jy4s.jpg"
  ],
  "us-cote-isles": [
    "ROBL",
    "https://usci2000.fr/public/3018/upload/theme/kal-theme-logo-footer_1.png"
  ],
  "as-greville": [
    "ROBL",
    "https://s1.static-footeo.com/uploads/as-greville-hague/logo__saeaoa.png"
  ],
  "rcch": [
    "MAJA",
    "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQx9ra2tfkcuwpJLYYpFgJTkpxLoQdzTcJhR8wET1Nq7g&s"
  ],
  "tennis-club-de-la-hague": [
    "NUCI",
    "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTm6JsQ33lFMxNk4DXuy7yuUl4PayT4bQdRTKLA23xXv4lZNzb_L3182TQ&s=10"
  ],
  "les-vikings-de-cherbourg": [
    "NUOR",
    "https://kexofvitykxrjknnlyvf.supabase.co/storage/v1/object/public/site/images/20261218-cropped-android-chrome-512x512-1-8tng.png"
  ],
  "agneaux-fc": [
    "NUBL",
    "https://www.wikimanche.fr/images/thumb/9/9b/Agneauxfc-logo1.jpeg/200px-Agneauxfc-logo1.jpeg"
  ],
  "hb-club-2838": [
    "ROBL",
    "https://s2.static-footeo.com/uploads/asqfoot/logo__sae7xp.png"
  ],
  "hb-club-2844": [
    "MABL",
    "https://clt-tourlaville.com/wp-content/uploads/2023/04/Logo-CLT-Nouveau.png"
  ],
  "hb-club-2905": [
    "CIBL",
    "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ1zCPpM-O3xF4o5r2ZklrkaaNwl7GX7fbOG_Cmbc7OWA&s=10"
  ],
  "hb-club-2827": [
    "VIBL",
    "https://backend.jscherbourg.fr/storage/clubs/from_drupal/jscherbourglogoprincipal-copie.png"
  ],
  "af-virois": [
    "NUBL",
    "https://thumb.wikimedia.org/wikipedia/fr/thumb/4/4f/Logo_AF_Virois_-_2023.svg/1280px-Logo_AF_Virois_-_2023.svg.png"
  ],
  "as-jullouville-sart": [
    "BLMA",
    "https://s2.static-footeo.com/uploads/asjullouvillesartilly/logo__saec45.png"
  ],
  "as-ptt-caen": [
    "NOJA",
    "https://thumb.wikimedia.org/wikipedia/fr/thumb/a/a4/Logo_ASPTT_Caen_Football_-_2016.svg/960px-Logo_ASPTT_Caen_Football_-_2016.svg.png"
  ],
  "us-ducev-isigny": [
    "MACI",
    "https://clubshop.macron.com/media/macron/club/resized/250/DUCEY_LOGO.png"
  ],
  "lac-lions-athletic-club": [
    "NOOR",
    "https://kexofvitykxrjknnlyvf.supabase.co/storage/v1/object/public/site/images/20261219-lion-geometrique-au-monogramme-discret-q4wn.png"
  ]
};
  PALETTE.push(['VI','Violet','#502375']);
  var backup=[{"id":"as-verson","name":"AS Verson"},{"id":"esph","name":"ES Pointe Hague"},{"id":"as-cherbourg","name":"AS Cherbourg Football"},{"id":"as-tourlaville","name":"AS Tourlaville Football"},{"id":"a2c","name":"A2C"},{"id":"fceh","name":"FCEH"},{"id":"redoutables","name":"Les Redoutables"},{"id":"marais-basket","name":"Cherbourg Basketball"},{"id":"bc-hague","name":"Basket Club de la Hague"},{"id":"bayeux-fc","name":"Bayeux FC"},{"id":"cs-barfleur","name":"CS Barfleur"},{"id":"cs-carentan","name":"CS Carentan Football"},{"id":"fc-digosville","name":"FC Digosville"},{"id":"fc-saint-lo","name":"FC Saint-Lô Manche"},{"id":"flers","name":"Flers FC"},{"id":"gazelec","name":"Gazélec FC"},{"id":"valognaise","name":"La Valognaise Basket"},{"id":"pl-octeville","name":"PL Octeville"},{"id":"pl-tourlaville","name":"PL Tourlaville Basket"},{"id":"sc-douve","name":"SC Douve Divette"},{"id":"uc-briquebec","name":"UC Briquebec"},{"id":"us-avranches","name":"US Avranches MSM"},{"id":"us-cote-isles","name":"US Côte des Isles"},{"id":"as-greville","name":"AS Gréville-Hague"},{"id":"rcch","name":"RCCH"},{"id":"tennis-club-de-la-hague","name":"Tennis Club de La Hague"},{"id":"les-vikings-de-cherbourg","name":"Les vikings de Cherbourg"},{"id":"agneaux-fc","name":"Agneaux FC"},{"id":"hb-club-2838","name":"AS Querqueville"},{"id":"hb-club-2844","name":"CL Tourlaville"},{"id":"hb-club-2905","name":"CMS Oissel"},{"id":"hb-club-2827","name":"JS Cherbourg"},{"id":"af-virois","name":"AF Virois"},{"id":"as-jullouville-sart","name":"AS Jullouville Sart"},{"id":"as-ptt-caen","name":"AS PTT Caen"},{"id":"us-ducev-isigny","name":"US Ducey Isigny"},{"id":"lac-lions-athletic-club","name":"LAC Lions Athletic Club"}];
  function identity(clubs,name) {
    var c=clubs.find(function(row){return row.name===name;})||{};
    var item=marks[c.id]||[];
    var url=String(c.logo||'').trim();
    if(!/^https:\/\//i.test(url) && !/^\/[^/]/.test(url)) url=item[1]||'';
    return {pair:item[0]||'',logo:url};
  }
  var styles = ['Uni','Classique','Rayures','Diagonale'];
  // Bases neutres (blanches par défaut) sur lesquelles on dessine. Coordonnées 400 × 500.
  var MODELES = [
    { id: 'foot', label: 'Maillot de foot', corps: 'M150 40 Q200 56 250 40 L330 70 L395 150 L345 195 L320 170 L320 470 Q200 485 80 470 L80 170 L55 195 L5 150 L70 70 Z',
      int: 'M150 40 Q200 56 250 40 L200 96 Z', col: 'M150 40L200 96L250 40', manche: 'M-5 137L70 206 M405 137L330 206 M78 80L121 60 M322 80L279 60', ourlet: 'M80 458Q200 472 320 458',
      plis: 'M80 170L148 213L81 189Z M320 170L239 225L319 186Z M80 403L219 441L80 424Z M320 393L207 431L320 417Z M70 70L25 158L81 170Z M330 70L375 158L319 170Z' },
    { id: 'basket', label: 'Débardeur de basket', corps: 'M140 40 Q200 62 260 40 L302 42 Q300 150 342 192 L342 470 Q200 485 58 470 L58 192 Q100 150 98 42 Z',
      int: 'M140 40 Q200 62 260 40 Q200 150 140 40 Z', col: 'M140 40Q200 150 260 40 M98 42Q100 150 58 192 M302 42Q300 150 342 192', manche: '', ourlet: 'M58 458Q200 472 342 458',
      plis: 'M58 400L190 440L58 424Z M342 392L215 432L342 418Z' },
    { id: 'tee', label: 'T-shirt classique', corps: 'M150 40 Q200 66 250 40 L335 66 L398 166 L348 200 L322 180 L322 472 Q200 480 78 472 L78 180 L52 200 L2 166 L65 66 Z',
      int: 'M150 40Q200 111 250 40Q200 66 150 40Z', col: 'M150 40Q200 116 250 40', manche: 'M8 158L56 191 M392 158L344 191', ourlet: 'M78 460Q200 468 322 460',
      plis: 'M78 180L148 220L79 196Z M322 180L245 228L321 194Z M65 66L22 160L80 178Z M335 66L378 160L320 178Z' },
    { id: 'ajuste', label: 'Tee ajusté', corps: 'M160 40 Q200 62 240 40 L310 60 L362 140 L324 168 L306 152 Q290 250 305 320 Q312 380 302 430 Q200 442 98 430 Q88 380 95 320 Q110 250 94 152 L76 168 L38 140 L90 60 Z',
      int: 'M160 40Q200 98 240 40Q200 62 160 40Z', col: 'M160 40Q200 102 240 40', manche: 'M44 134L81 162 M356 134L319 162', ourlet: 'M98 419Q200 431 302 419',
      plis: 'M96 290L170 312L95 322Z M304 290L230 312L305 322Z M94 152L150 190L96 172Z M306 152L250 190L304 172Z' }
  ];
  var modele = function (id) { return MODELES.find(function (m) { return m.id === id; }) || MODELES[0]; };
  var DEF = {open:false, club:'', custom:'', modele:'foot', primary:'BL', trim:'BL', style:0, face:'avant', nom:'', num:'', size:null, err:''};
  var col = function (code) { return PALETTE.find(function (p) { return p[0] === code; }) || PALETTE[0]; };
  var clair = function (hex) { var n = parseInt(hex.slice(1), 16); var r = n >> 16, g = (n >> 8) & 255, b = n & 255; return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62; };

  // Accord des clubs (décision du 21/12/2026) : seuls les clubs cochés « Accord écrit pour le maillot BE+ »
  // dans Admin › Clubs (champ maillotAccord) sont proposés. Plus de nom de club libre. « Cotentin » = maillot sans club.
  var NEUTRE = 'Cotentin';
  function signes() { return (Array.isArray(window.CASA_CLUBS) ? window.CASA_CLUBS : []).filter(function (c) { return c && c.name && c.maillotAccord === true; }).map(function (c) { return String(c.name); }); }
  function clubName(p) { var n = String(p.club || '').trim().replace(/\s+/g,' '); return n === NEUTRE || signes().indexOf(n) >= 0 ? n : ''; }
  function config(p) { return [modele(p.modele).label, clubName(p) || 'Sans nom de club', styles[p.style], 'Fond ' + col(p.primary)[1], 'Détails ' + col(p.trim)[1]].join(' · '); }
  function code(p) { return ('CLUB ' + modele(p.modele).id + ' ' + p.primary + '/' + p.trim + ' ' + styles[p.style] + ' ' + clubName(p)).slice(0,60); }
  // ---------- Dessin à main levée sur le maillot (calque <canvas id="atl-dessin"> posé sur l'aperçu) ----------
  // Traits gardés en mémoire par face : { c: couleur, w: épaisseur, g: gomme, p: [[x, y]…] } en coordonnées 400 × 500.
  var D = { corps: MODELES[0].corps, avant: [], dos: [], face: 'avant', outil: 'crayon', c: '#f2b33d', w: 6, el: null, enCours: null, app: null };
  var EPAISSEURS = [['Fin', 3, 6], ['Moyen', 6, 11], ['Épais', 14, 18]];
  var ENCRES = [['Or', '#f2b33d'], ['Blanc', '#ffffff'], ['Noir', '#141414'], ['Bleu nuit', '#10283a'], ['Rouge', '#c8102e'], ['Bordeaux', '#7a1f2b'], ['Vert', '#0e7a3e'], ['Ciel', '#7fb6e3'], ['Marine', '#1f3f8f'], ['Jaune', '#ffd23f'], ['Orange', '#e8742a'], ['Violet', '#502375']];
  function traits(ctx, liste, k) {
    ctx.save(); ctx.scale(k, k); ctx.clip(new Path2D(D.corps)); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    liste.forEach(function (t) {
      ctx.globalCompositeOperation = t.g ? 'destination-out' : 'source-over';
      ctx.strokeStyle = t.g ? '#000' : t.c; ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = t.w;
      if (t.p.length === 1) { ctx.beginPath(); ctx.arc(t.p[0][0], t.p[0][1], t.w / 2, 0, 7); ctx.fill(); return; }
      ctx.beginPath(); ctx.moveTo(t.p[0][0], t.p[0][1]);
      for (var i = 1; i < t.p.length; i++) ctx.lineTo(t.p[i][0], t.p[i][1]);
      ctx.stroke();
    });
    ctx.restore();
  }
  function redessiner() {
    var el = D.el; if (!el) return;
    var ctx = el.getContext('2d'); ctx.clearRect(0, 0, el.width, el.height);
    traits(ctx, D[D.face], el.width / 400);
  }
  function point(e) { var r = D.el.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * 4000) / 10, Math.round((e.clientY - r.top) / r.height * 5000) / 10]; }
  function brancher() {
    var el = document.getElementById('atl-dessin');
    if (!el) { D.el = null; return; }
    if (el !== D.el) {
      D.el = el;
      el.addEventListener('pointerdown', function (e) {
        if (!el.classList.contains('on')) return;
        e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (x) {}
        D.enCours = { c: D.c, w: D.outil === 'gomme' ? D.w * 2.5 : D.w, g: D.outil === 'gomme', p: [point(e)] };
        D[D.face].push(D.enCours); redessiner();
      });
      el.addEventListener('pointermove', function (e) { if (!D.enCours) return; e.preventDefault(); D.enCours.p.push(point(e)); redessiner(); });
      var fin = function () { if (!D.enCours) return; D.enCours = null; if (D.app) D.app.setState({ patchTraits: D.avant.length + D.dos.length }); };
      el.addEventListener('pointerup', fin); el.addEventListener('pointercancel', fin); el.addEventListener('lostpointercapture', fin);
    }
    redessiner();
  }
  // Image envoyée avec la commande : face et dos côte à côte, avec la base choisie et le dessin
  function imageCommande(pw, opts) {
    var W = 400, H = 500, cv = document.createElement('canvas'); cv.width = 2 * W * 2 + 60; cv.height = H * 2 + 120;
    var ctx = cv.getContext('2d'); ctx.fillStyle = '#f4efe6'; ctx.fillRect(0, 0, cv.width, cv.height);
    ['avant', 'dos'].forEach(function (f, i) {
      var calque = document.createElement('canvas'); calque.width = W * 2; calque.height = H * 2;
      var c = calque.getContext('2d'); c.scale(2, 2); c.save(); c.clip(new Path2D(opts.m.corps));
      c.fillStyle = opts.primary; c.fillRect(0, 0, W, H);
      c.fillStyle = opts.ink; c.textAlign = 'center'; c.font = '800 24px "League Spartan", sans-serif';
      if (f === 'avant') {
        if (opts.pattern) { c.strokeStyle = opts.trim; c.lineWidth = opts.patternWidth; c.stroke(new Path2D(opts.pattern)); }
        if (opts.line1) {
        c.fillStyle = opts.primary; c.fillRect(80, 210, 240, 90); c.fillStyle = opts.ink;
        c.font = '800 ' + opts.clubFont + 'px "League Spartan", sans-serif'; c.fillText(opts.line1, 200, 258); if (opts.line2) c.fillText(opts.line2, 200, 281); }
        c.font = '800 24px "League Spartan", sans-serif'; c.textAlign = 'right'; c.fillText('BE', 146, 112); c.textAlign = 'left'; c.fillStyle = '#f2b33d'; c.fillText('+', 146, 112); c.textAlign = 'center';
      } else {
        c.font = '800 ' + opts.nameFont + 'px "League Spartan", sans-serif'; c.fillText(opts.dosNom, 200, 162);
        c.font = '800 152px "League Spartan", sans-serif'; c.fillText(opts.dosNum, 200, 329);
      }
      c.fillStyle = opts.interieur; c.fill(new Path2D(opts.m.int)); c.strokeStyle = opts.trim; c.lineWidth = 10; c.stroke(new Path2D(opts.m.col + ' ' + opts.m.ourlet)); if (opts.m.manche) c.stroke(new Path2D(opts.m.manche));
      c.fillStyle = 'rgba(0,0,0,.08)'; c.fill(new Path2D(opts.m.plis));
      c.restore();
      traits(c, D[f], 1);
      c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 2; c.stroke(new Path2D(opts.m.corps));
      ctx.drawImage(calque, 20 + i * (W * 2 + 20), 20);
      ctx.fillStyle = '#10283a'; ctx.font = '700 26px "League Spartan", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(f === 'avant' ? 'FACE' : 'DOS', 20 + i * (W * 2 + 20) + W, H * 2 + 60);
    });
    ctx.textAlign = 'left'; ctx.font = '500 20px "Mulish", sans-serif'; ctx.fillStyle = '#55687a';
    ctx.fillText(String(opts.legende || '').slice(0, 150), 20, H * 2 + 100);
    return new Promise(function (ok) { cv.toBlob(function (b) { ok(b); }, 'image/png'); });
  }
  function telecharger(blob, nom) { try { var u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = nom; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); } catch (e) {} }

  function vm(app,X) {
    D.app = app;
    var pw = Object.assign({},DEF,app.state.patch||{});
    if (D.face !== pw.face) D.face = pw.face;
    var mod = modele(pw.modele); D.corps = mod.corps;
    setTimeout(brancher, 0);
    if (pw.club && !clubName(pw)) pw.club = ''; // club dont l’accord a été retiré, ou ancien nom libre
    var set = function(o){ app.setState({patch:Object.assign({},pw,o,{err:o.err||''})}); };
    var prod = (X.products||[]).find(function(p){return p.id===ID;});
    if(!prod || (window.CASA_BOUTIQUE||{}).atelierMasque===true) return {show:false};
    var prix=Number(prod.price), dos=pw.nom.trim()||pw.num ? 8:0, arriere=pw.face==='dos';
    var clubs=(app.data().clubs||[]).slice();
    var ids=new Set(clubs.map(function(c){return c.id;}));
    backup.forEach(function(c){if(!ids.has(c.id))clubs.push(c);});
    var chosen=identity(clubs,pw.club);
    var logo=pw.failedLogo===chosen.logo?'':chosen.logo;
    var names=pw.open ? Array.from(new Set(signes())).sort(function(a,b){return a.localeCompare(b,'fr');}):[];
    var club=clubName(pw).toUpperCase();
    var split=club.split(' '), line1=club,line2='';
    if(club.length>17 && split.length>1){
      var cut=1;
      for(var i=1;i<split.length;i++) if(Math.abs(split.slice(0,i).join(' ').length-club.length/2)<Math.abs(split.slice(0,cut).join(' ').length-club.length/2)) cut=i;
      line1=split.slice(0,cut).join(' ');line2=split.slice(cut).join(' ');
    }
    function palette(key){return PALETTE.map(function(p){return {nom:p[1],hex:p[2],on:pw[key]===p[0]?'true':'false',pick:function(){var change={};change[key]=p[0];set(change);}};});}
    var front = pw.style===2?'M0 151H400 M0 187H400 M0 322H400 M0 358H400 M0 394H400 M0 430H400 M0 466H400':pw.style===3?'M325 90L75 395':pw.style===1?'M0 178H400':'';
    var interieur = clair(col(pw.primary)[2]) ? '#c3c8cd' : '#101825';
    var ink=clair(col(pw.primary)[2])?'#10283a':'#ffffff';
    var backName=pw.nom.trim().toUpperCase() || (dos?'':'VOTRE NOM');
    var sizes=prod.sizes||[];
    function exportOpts() { return { m: mod, interieur: interieur, primary: col(pw.primary)[2], trim: col(pw.trim)[2], ink: ink, pattern: front, patternWidth: [0, 5, 13, 46][pw.style], line1: clubName(pw) ? line1 : '', line2: clubName(pw) ? line2 : '', clubFont: Math.min(30, 218 / Math.max(line1.length, line2.length) * 1.24).toFixed(1), dosNom: pw.nom.trim().toUpperCase(), dosNum: pw.num, nameFont: Math.min(34, 220 / Math.max(1, backName.length) * 1.15).toFixed(1), legende: config(pw) }; }
    return {
      show: !!prod, open: pw.open, cls: pw.open ? 'is-open' : '', ferme: !pw.open, prix: prix + ' €',
      toggle: function () { set({ open: !pw.open }); if (!pw.open) setTimeout(function () { try { document.getElementById('atelier-patchwork').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }, 120); },

      avant:!arriere, arriere:arriere,
      dessinCls: 'atl-dessin' + (pw.open ? ' on' : ''),
      outils: [['crayon', 'Crayon'], ['gomme', 'Gomme']].map(function (o) { return { label: o[1], on: D.outil === o[0] ? 'true' : 'false', pick: function () { D.outil = o[0]; set({}); } }; }),
      epaisseurs: EPAISSEURS.map(function (o) { return { label: o[0], px: o[2], on: D.w === o[1] ? 'true' : 'false', pick: function () { D.w = o[1]; set({}); } }; }),
      encres: ENCRES.map(function (o) { return { nom: o[0], hex: o[1], on: D.c === o[1] && D.outil === 'crayon' ? 'true' : 'false', pick: function () { D.c = o[1]; D.outil = 'crayon'; set({}); } }; }),
      annuler: function () { D[D.face].pop(); redessiner(); set({}); },
      effacer: function () { D[D.face] = []; redessiner(); set({}); },
      aDessin: D[D.face].length > 0, sansDessin: D[D.face].length === 0, envoi: !!pw.envoi, ajouterLabel: pw.envoi ? 'Envoi du dessin…' : 'Ajouter au panier', dessinAide: (arriere ? 'Au dos' : 'Sur la face') + ' · au doigt, à la souris ou au stylet', knitOp: clair(col(pw.primary)[2]) ? '.2' : '1',
      telecharger: function () { imageCommande(pw, exportOpts()).then(function (b) { if (b) telecharger(b, 'mon-maillot-be-plus.png'); }); },
      primary:col(pw.primary)[2],trim:col(pw.trim)[2],ink:ink,pattern:front,patternWidth:[0,5,13,46][pw.style],
      corps:mod.corps,int:mod.int,interieur:interieur,col:mod.col,manche:mod.manche,ourlet:mod.ourlet,plis:mod.plis,blanc:clair(col(pw.primary)[2]),stageCls:'atl-stage'+(clair(col(pw.primary)[2])?' atl-clair':''),
      modeles:MODELES.map(function(m){return {label:m.label,corps:m.corps,col:m.col,on:pw.modele===m.id?'true':'false',pick:function(){D.corps=m.corps;set({modele:m.id});}};}),
      crayonOn: D.outil === 'crayon' ? 'true' : 'false', gommeOn: D.outil === 'gomme' ? 'true' : 'false',
      pickCrayon: function () { D.outil = 'crayon'; set({}); }, pickGomme: function () { D.outil = 'gomme'; set({}); },
      encreHex: D.c, encreNom: (ENCRES.find(function (o) { return o[1] === D.c; }) || ['Or'])[0], faceNom: arriere ? 'Dos' : 'Face',
      line1:line1,line2:line2,clubFont:Math.min(30,218/Math.max(line1.length,line2.length)*1.24).toFixed(1),
      clubs:[''].concat(names,[NEUTRE]).map(function(n){return {v:n,l:n===NEUTRE?'COTENTIN (sans club)':n||'Pas de nom sur la poitrine',sel:n===pw.club};}),
      accordNote: names.length ? 'Seuls les clubs partenaires qui ont donné leur accord sont proposés. Votre club n’y est pas ? Écrivez-nous.' : 'Les maillots aux noms des clubs arrivent avec l’accord de chaque club. En attendant, composez votre maillot « Cotentin ».',
      logo:logo,hasLogo:!!logo,
      logoError:function(e){
        if(!logo || e.target.getAttribute('href')!==logo)return;
        var current=app.state.patch||{};
        if(current.club===pw.club)app.setState({patch:Object.assign({},current,{failedLogo:logo})});
      },
      clubInfo:!pw.club?'Facultatif : le nom d’un club partenaire, ou COTENTIN, écrit sur la poitrine.':
        (chosen.pair?'Couleurs inspirées du club, modifiables. ':'Sélectionnez vous-même les couleurs. ')+
        (logo?'Écusson à valider avant fabrication.':'Écusson indisponible. Le nom du club reste sur le maillot.'),
      pickClub:function(e){
        var club=e.target.value, pair=identity(clubs,club).pair||'BLBL';
        set({club:club,face:'avant',primary:pair.slice(0,2),trim:pair.slice(2),failedLogo:''});
      },
      isCustom:false, custom:pw.custom, onCustom:function(e){set({custom:e.target.value.slice(0,36),face:'avant'});},
      styles:styles.map(function(n,i){return {label:n,on:pw.style===i?'true':'false',pick:function(){set({style:i,face:'avant'});}};}),
      mainColors:palette('primary'),trimColors:palette('trim'),
      mainLabel:col(pw.primary)[1],trimLabel:col(pw.trim)[1],
      faces: [['avant', 'Face'], ['dos', 'Dos']].map(function (f) { return { label: f[1], on: pw.face === f[0] ? 'true' : 'false', pick: function () { set({ face: f[0] }); } }; }),
      dosNom:backName,dosNum:pw.num||(dos?'':'10'),dosOp:dos?'1':'.55',nameFont:Math.min(34,220/Math.max(1,backName.length)*1.15).toFixed(1),
      nom: pw.nom, num: pw.num,
      onNom: function (e) { set({ nom: String(e.target.value || '').replace(/[^A-Za-zÀ-ÿ' -]/g, '').slice(0, 12), face: 'dos' }); },
      onNum: function (e) { set({ num: String(e.target.value || '').replace(/\D/g, '').slice(0, 2), face: 'dos' }); },
      tailles: sizes.map(function (t) { return { label: t, on: pw.size === t ? 'true' : 'false', pick: function () { set({ size: t }); } }; }),

      total:(prix+dos).toLocaleString('fr-FR')+' €',dosPrix:dos?'Flocage inclus (+8 €)':'Flocage facultatif (+8 €)',
      err:pw.err,
      ajouter:function(){
        if(!sizes.includes(pw.size))return set({err:'Choisissez une taille.'});
        if(prod.disponibilite==='rupture')return set({err:'Ce maillot est en rupture de stock.'});
        var perso=[pw.nom.trim().toUpperCase(),pw.num].filter(Boolean).join(' ');
        var base = config(pw) + (logo ? ' · Écusson à valider' : '');
        var nbTraits = D.avant.length + D.dos.length;
        var fini = function (suite, piece) {
          app.addLine(prod, 0, pw.size, 1, perso, prix + dos, Object.assign({ config: base + suite, code: code(pw) }, piece ? { piece: piece } : {}));
          set({ err: '', envoi: false }); app.setState({ cartOpen: true });
        };
        if (!nbTraits) return fini(' · Sans dessin');
        if (pw.envoi) return;
        set({ envoi: true });
        imageCommande(pw, exportOpts()).then(function (blob) {
          var A = window.CasaAuth;
          if (!blob) throw new Error('image');
          var f = new File([blob], 'maillot-dessine.png', { type: 'image/png' });
          if (!A || !A.uploadPiece) { telecharger(blob, 'mon-maillot-be-plus.png'); return fini(' · Dessin à joindre (téléchargé)'); }
          return A.uploadPiece('contact', f).then(function (piece) { fini(' · Dessin joint', piece); }, function () {
            telecharger(blob, 'mon-maillot-be-plus.png');
            app.say('Le dessin n’a pas pu être envoyé : il a été téléchargé, joignez-le depuis la page Contact.');
            fini(' · Dessin à joindre (téléchargé)');
          });
        }).catch(function () { set({ envoi: false, err: 'Le dessin n’a pas pu être préparé. Réessayez.' }); });
      }
    };
  }
  return {ID:ID,vm:vm,config:config,code:code,PALETTE:PALETTE};
})();
