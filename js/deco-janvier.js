/*
 * Casa Besports — décoration de l'accueil pour janvier 2027 : « Que vos rêves se réalisent ».
 * Deux scènes animées côte à côte (ordinateur) ou en alternance (téléphone) :
 *   1. le hublot au coucher du soleil, avec ses panneaux de verre BE+ (l'inscription est dans le dernier panneau) ;
 *   2. l'avion qui décolle au-dessus de la piste.
 * - Apparaît toute seule du 1er au 31 janvier 2027 inclus (heure de Paris), puis disparaît sans rien toucher.
 * - Deux variantes : « a » (triptyque, scènes en alternance sur téléphone) et « b » (affiche : le décollage et la vue du hublot
 *   visibles ensemble, aussi sur téléphone). La variante en ligne se choisit avec VARIANTE ci-dessous.
 *   Variante « c » : Grand Prix BE+ (3 scènes de Formule 1 habillées BE+ et partenaires, marques d'origine effacées).
 * - Essai avant la date : ?deco=janvier (variante choisie), ?deco=a, ?deco=b, ?deco=c, ?deco=d (film avions) ou ?deco=e (film avec les vraies vidéos ; ?deco=hublot ou ?deco=decollage : une seule scène).
 * - Reste visible tout le mois : pas de bouton pour la masquer.
 * - Images légères dans le dépôt (assets/deco/janvier-2027/), rien n'est lu chez Supabase.
 * - Angles droits partout, thème BE+ bleu nuit et or, League Spartan et Cormorant Garamond italique.
 */
(function () {
  'use strict';
  var DEBUT = '2027-01-01', FIN = '2027-01-31';
  var VARIANTE = 'e';
  var DOSSIER = 'assets/deco/janvier-2027/';
  var timer = null, alterne = null;

  function jourParis() {
    try { return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' }); }
    catch (e) { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  }
  function essai() { try { return (new URLSearchParams(location.search).get('deco') || '').toLowerCase(); } catch (e) { return ''; } }
  function active() {
    var e = essai();
    if (/^(janvier|a|b|c|d|e|film|reel|hublot|decollage)$/.test(e)) return true;
    var j = jourParis();
    return j >= DEBUT && j <= FIN;
  }

  function aller(vue) {
    try { if (window.CasaSite && window.CasaSite.go) { window.CasaSite.go(vue); return; } } catch (e) {}
    location.hash = '#/' + vue;
  }

  var ICO = {
    avion: '<path d="M21 15.5v-1.8L13.5 9V4a1.5 1.5 0 0 0-3 0v5L3 13.7v1.8l7.5-2.3V18l-2 1.5V21l3.5-1 3.5 1v-1.5l-2-1.5v-4.8z"/>',
    bord: '<path d="M17 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M21 20v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
    altitude: '<path d="M3 20l6-10 4 6 3-4 5 8z"/><path d="M14 6l2-2 2 2"/>',
    cap: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
    repere: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.4"/>',
    vent: '<path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8"/>'
  };
  function svg(nom, cls) { return '<svg class="' + (cls || 'dj-i') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICO[nom] + '</svg>'; }
  var AVION_PLEIN = '<svg class="dj-av" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21 15.5v-1.8L13.5 9V4a1.5 1.5 0 0 0-3 0v5L3 13.7v1.8l7.5-2.3V18l-2 1.5V21l3.5-1 3.5 1v-1.5l-2-1.5v-4.8z"/></svg>';

  function sceneHublot() {
    return '<figure class="dj-scene dj-hub" data-scene="hublot">' +
      '<img src="' + DOSSIER + 'hublot.jpg" alt="Vue d’un hublot d’avion au coucher du soleil, au-dessus des nuages" width="736" height="1104" decoding="async">' +
      '<span class="dj-soleil" aria-hidden="true"></span><span class="dj-feu" aria-hidden="true"></span><span class="dj-reflet" aria-hidden="true"></span>' +
      '<span class="dj-brume dj-brume-a" aria-hidden="true"></span><span class="dj-brume dj-brume-b" aria-hidden="true"></span>' +
      // 1. le vol
      '<div class="dj-p dj-vol" style="--d:.15s"><span class="dj-k">' + svg('avion') + 'Votre vol</span>' +
        '<span class="dj-route"><b>2026</b><span class="dj-ligne">' + AVION_PLEIN + '</span><b>2027</b></span>' +
        '<span class="dj-fin"><span><i>Départ</i>31 déc.</span><span><i>Arrivée</i>1<sup>er</sup> janv.</span></span></div>' +
      // 2. les quatre petits panneaux
      '<div class="dj-p dj-s dj-s1" style="--d:.35s">' + svg('avion') + '<span><i>Vol n°</i>BE 2027</span></div>' +
      '<div class="dj-p dj-s dj-s2" style="--d:.45s">' + svg('bord') + '<span><i>À bord</i>La Manche</span></div>' +
      '<div class="dj-p dj-s dj-s3" style="--d:.55s">' + svg('altitude') + '<span><i>Altitude</i>Vos ambitions</span></div>' +
      '<div class="dj-p dj-s dj-s4" style="--d:.65s">' + svg('cap') + '<span><i>Destination</i>Vos rêves</span></div>' +
      // 3. la carte du trajet
      '<div class="dj-p dj-carte" style="--d:.25s" aria-hidden="true"><svg viewBox="0 0 100 92" preserveAspectRatio="none">' +
        '<g class="dj-grille"><path d="M0 23H100M0 46H100M0 69H100M25 0V92M50 0V92M75 0V92"/></g>' +
        '<path class="dj-trace" d="M28 78 C 36 52, 58 40, 72 16"/>' +
        '</svg>' +
        '<span class="dj-pin dj-pin-a">' + svg('repere', 'dj-i') + '<b>Cherbourg</b><i>Départ</i></span>' +
        '<span class="dj-pin dj-pin-b">' + svg('repere', 'dj-i') + '<b>2027</b><i>Vos rêves</i></span>' +
        '<span class="dj-mobile">' + AVION_PLEIN + '</span></div>' +
      // 4. la météo de l'année
      '<div class="dj-p dj-meteo" style="--d:.5s"><span class="dj-sol" aria-hidden="true"></span>' +
        '<span class="dj-mt"><i>Ciel 2027</i><b>Dégagé</b><em>pour tous vos projets</em></span>' +
        '<span class="dj-mv">' + svg('vent') + 'Vent dans le dos</span></div>' +
      // 5. prochaine étape
      '<button type="button" class="dj-p dj-etape" style="--d:.75s" data-aller="live"><span class="dj-k">' + svg('repere') + 'Prochaine étape</span>' +
        '<b>Vos prochains matchs</b><span class="dj-lien">Voir Le Terrain →</span><span class="dj-barre"><span></span></span></button>' +
      // 6. la frise du voyage
      '<div class="dj-p dj-frise" style="--d:.85s"><span class="dj-rail"><span class="dj-pt"></span><span class="dj-suit">' + AVION_PLEIN + '</span><span class="dj-pt"></span></span>' +
        '<span class="dj-fr"><span><b>2026</b><i>Décollé</i></span><span class="dj-mil"><b>En vol</b><i>365 jours devant vous</i></span><span><b>2027</b><i>À vous de jouer</i></span></span></div>' +
      // 7. le lecteur
      '<button type="button" class="dj-p dj-lect" style="--d:.95s" data-aller="podcast"><span class="dj-vign" aria-hidden="true"></span>' +
        '<span class="dj-lt"><b>Le podcast BE+</b><i>Écouter</i><span class="dj-barre"><span></span></span></span><span class="dj-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path fill="currentColor" d="M8 5v14l11-7z"/></svg></span></button>' +
      // 8. l'inscription
      '<div class="dj-p dj-cit" style="--d:1.1s"><span class="dj-g" aria-hidden="true">“</span><p>Que vos rêves se réalisent</p><span class="dj-sig">BE+ · 2027</span></div>' +
      '</figure>';
  }

  function sceneDecollage() {
    return '<figure class="dj-scene dj-dec" data-scene="decollage">' +
      '<div class="dj-zoom"><img src="' + DOSSIER + 'decollage.jpg" alt="Un avion décolle au-dessus de la piste éclairée, au soleil couchant" width="720" height="1280" decoding="async">' +
      '<span class="dj-phare dj-ph-n" aria-hidden="true"></span><span class="dj-phare dj-ph-g" aria-hidden="true"></span><span class="dj-phare dj-ph-d" aria-hidden="true"></span>' +
      '<span class="dj-astre" aria-hidden="true"></span></div>' +
      '<span class="dj-piste" aria-hidden="true"></span>' +
      '<figcaption class="dj-leg"><span>Bonne année</span><b>2027</b></figcaption>' +
      '</figure>';
  }

  function html(mode) {
    var scenes = mode === 'hublot' ? sceneHublot() : mode === 'decollage' ? sceneDecollage() : sceneHublot() + sceneDecollage();
    var deux = mode !== 'hublot' && mode !== 'decollage';
    return '<section class="dj27' + (deux ? ' dj-deux' : ' dj-une') + '" aria-label="Bonne année 2027">' +
      '<div class="dj-cadre">' + scenes + '</div>' +
      '<div class="dj-mot">' +
        '<span class="dj-sur">Janvier 2027 · BE+</span>' +
        '<h2>Cap sur 2027</h2>' +
        '<p class="dj-voeu">Que vos rêves se réalisent.</p>' +
        '<p class="dj-txt">Toute l’équipe BE+ vous souhaite une belle année de sport, sur le terrain, au bord du terrain et dans les tribunes.</p>' +
        '<button type="button" class="dj-btn" data-aller="live">Voir les matchs à venir</button>' +
        (deux ? '<span class="dj-pts" role="tablist" aria-label="Choisir la scène"><button type="button" role="tab" aria-selected="true" aria-label="Le hublot" data-i="0"></button><button type="button" role="tab" aria-selected="false" aria-label="Le décollage" data-i="1"></button></span>' : '') +
      '</div>' +
      '</section>';
  }

  // Variante B « affiche » : le décollage en grand, la vue du hublot (bande sans panneaux) posée dessus avec l'inscription
  function htmlB() {
    return '<section class="dj27 djb" aria-label="Bonne année 2027">' +
      '<figure class="djb-dec dj-dec">' +
        '<div class="dj-zoom"><img src="' + DOSSIER + 'decollage.jpg" alt="Un avion décolle au-dessus de la piste éclairée, au soleil couchant" width="720" height="1280" decoding="async">' +
        '<span class="dj-phare dj-ph-n" aria-hidden="true"></span><span class="dj-phare dj-ph-g" aria-hidden="true"></span><span class="dj-phare dj-ph-d" aria-hidden="true"></span>' +
        '<span class="dj-astre" aria-hidden="true"></span></div>' +
        '<span class="dj-piste" aria-hidden="true"></span>' +
        '<figcaption class="djb-leg"><span>Bonne année</span><b>2027</b></figcaption>' +
      '</figure>' +
      '<div class="djb-col">' +
        '<div class="djb-mot">' +
          '<span class="dj-sur">Janvier 2027 · BE+</span>' +
          '<h2>Embarquement pour 2027</h2>' +
          '<p class="dj-txt">Toute l’équipe BE+ vous souhaite une belle année de sport, sur le terrain, au bord du terrain et dans les tribunes.</p>' +
        '</div>' +
        '<figure class="djb-hub">' +
          '<span class="djb-vue"><img src="' + DOSSIER + 'hublot-paysage.jpg" alt="Vue d’un hublot d’avion : l’aile au-dessus des nuages, au coucher du soleil" width="625" height="285" decoding="async"></span>' +
          '<span class="djb-sol" aria-hidden="true"></span><span class="dj-reflet" aria-hidden="true"></span>' +
          '<span class="dj-brume dj-brume-a" aria-hidden="true"></span>' +
          '<span class="djb-k">' + svg('avion') + 'Vue du hublot</span>' +
          '<div class="djb-vol"><b>2026</b><span class="dj-ligne">' + AVION_PLEIN + '</span><b>2027</b></div>' +
          '<div class="djb-cit"><span class="dj-g" aria-hidden="true">“</span><p>Que vos rêves se réalisent</p><span class="dj-sig">BE+ · 2027</span></div>' +
        '</figure>' +
        '<button type="button" class="dj-btn" data-aller="live">Voir les matchs à venir</button>' +
      '</div>' +
    '</section>';
  }

  // Variante C « Grand Prix BE+ » : cockpit sous la pluie, monoplace dans la fumée, arrêt au stand
  var SPONSORS = ['Rocher', 'BE+ Nachos', 'SAMSIC', 'Thearena'];
  // Logo du partenaire s'il est enregistré dans contenus/partenaires.js (sinon son nom)
  function logoDe(nom) {
    if (nom === 'BE+') return 'assets/logo-be.svg';
    var l = window.CASA_PARTENAIRES || window.CASA_PARTNERS || [];
    if (!Array.isArray(l)) l = l.liste || [];
    var k = String(nom).toLowerCase();
    for (var i = 0; i < l.length; i++) { var p = l[i] || {}; if (String(p.name || p.nom || '').toLowerCase() === k && p.logo) return p.logo; }
    return '';
  }
  function bandeSponsors(cls) {
    var logos = cls.indexOf('djc-ruban') >= 0;
    var t = SPONSORS.concat(['BE+']).map(function (n) {
      var lg = logos ? logoDe(n) : '';
      return lg ? '<span class="djc-lg"><img src="' + lg + '" alt="' + n + '" loading="lazy"></span>' : '<span>' + n + '</span>';
    }).join('<i>·</i>');
    return '<span class="' + cls + '"><span class="djc-defile">' + t + '<i>·</i>' + t + '<i>·</i></span></span>';
  }
  function htmlC() {
    var cockpit = '<figure class="djc-s djc-cockpit">' +
      // calques : la piste (sans les voitures), le décor qui défile, les voitures dépassées, puis le cockpit (fenêtres transparentes)
      '<div class="djc-z"><img src="' + DOSSIER + 'f1-cockpit-piste.jpg" alt="Vue depuis le cockpit d’une monoplace sous la pluie, qui dépasse les voitures devant elle" width="736" height="1308" decoding="async">' +
      '<img class="djc-bloom" src="' + DOSSIER + 'f1-cockpit-piste.jpg" alt="" aria-hidden="true">' +
      '<span class="djc-o djc-pano">BE<b>+</b></span>' +
      '<span class="djc-route djc-r1" aria-hidden="true"><img src="' + DOSSIER + 'f1-cockpit-piste.jpg" alt="">' + '<span class="djc-o djc-pano">BE<b>+</b></span></span>' +
      '<span class="djc-route djc-r2" aria-hidden="true"><img src="' + DOSSIER + 'f1-cockpit-piste.jpg" alt="">' + '<span class="djc-o djc-pano">BE<b>+</b></span></span>' +
      '<span class="djc-route djc-r3" aria-hidden="true"><img src="' + DOSSIER + 'f1-cockpit-piste.jpg" alt="">' + '<span class="djc-o djc-pano">BE<b>+</b></span></span>' +
      '<span class="djc-traits" aria-hidden="true"></span>' +
      '<span class="djc-rival djc-ra" aria-hidden="true"><img src="' + DOSSIER + 'f1-rival-a.webp" alt=""><span class="djc-feu" style="left:39%;top:45.7%"></span><span class="djc-o djc-aileron">Rocher</span></span>' +
      '<span class="djc-rival djc-rb" aria-hidden="true"><img src="' + DOSSIER + 'f1-rival-b.webp" alt=""><span class="djc-feu" style="left:45.5%;top:43%;animation-delay:.4s"></span></span>' +
      '<img class="djc-cadre" src="' + DOSSIER + 'f1-cockpit-cadre.webp" alt="">' +
      '<span class="djc-o djc-halo">BE<b>+</b></span>' +
      '<span class="djc-nezfond" aria-hidden="true"></span><span class="djc-o djc-nez djc-nez-g">BE+</span><span class="djc-o djc-nez djc-nez-d">Nachos</span>' +
      '<span class="djc-o djc-marque">BE+</span>' +
      '<span class="djc-o djc-ecran"><span class="djc-leds">' + new Array(16).join('<i></i>') + '</span><span><i>Tour</i><b>01/12</b><em class="djc-delta">−0.214</em></span><strong class="djc-rap">2</strong><span><i>km/h</i><b class="djc-vit">80</b><em>Cap 2027</em></span></span>' +
      '</div><span class="djc-cine" aria-hidden="true"><i class="djc-rayons"></i><i class="djc-rayons djc-rayons-2"></i><i class="djc-grade"></i><i class="djc-grain"></i><i class="djc-bars"></i></span><span class="djc-pluie" aria-hidden="true"></span><span class="djc-pluie djc-pluie-2" aria-hidden="true"></span>' +
      '<figcaption class="djc-leg">Sous la pluie<b>Tenir le cap</b></figcaption></figure>';
    var fumee = '<figure class="djc-s djc-fumee">' +
      '<div class="djc-z"><img src="' + DOSSIER + 'f1-fumee.jpg" alt="Une monoplace rouge vue du dessus, dans un nuage de fumée rouge" width="736" height="1302" decoding="async">' +
      '<img class="djc-bloom" src="' + DOSSIER + 'f1-fumee.jpg" alt="" aria-hidden="true"><span class="djc-brille djc-brille-f" aria-hidden="true"></span>' +
      '<span class="djc-o djc-capot">BE<b>+</b></span>' +
      '<span class="djc-o djc-pile"><b class="djc-num">27</b><img class="djc-pl-be" src="assets/logo-be.svg" alt="BE+"><img class="djc-pl-lg" src="assets/partenaires/rocher.png" alt="Rocher"><span>SAMSIC</span><span>Thearena</span><span>BE+ Nachos</span></span>' +
      '<span class="djc-o djc-ponton djc-pg"><img src="assets/partenaires/rocher.png" alt="Rocher"></span>' +
      '<span class="djc-o djc-ponton djc-pd"><span>SAMSIC</span></span>' +
      '<span class="djc-o djc-capot2">Thearena</span>' +
      '<span class="djc-souffle" aria-hidden="true"><img src="' + DOSSIER + 'f1-fumee.jpg" alt=""><img src="' + DOSSIER + 'f1-fumee.jpg" alt=""><img src="' + DOSSIER + 'f1-fumee.jpg" alt=""></span>' +
      '</div><span class="djc-cine" aria-hidden="true"><i class="djc-rayons"></i><i class="djc-rayons djc-rayons-2"></i><i class="djc-grade"></i><i class="djc-grain"></i><i class="djc-bars"></i></span><span class="djc-nuage djc-n1"></span><span class="djc-nuage djc-n2"></span><span class="djc-nuage djc-n3"></span><span class="djc-nuage djc-n4"></span><span class="djc-nuage djc-n5"></span>' +
      '<figcaption class="djc-leg">Plein gaz<b>Que vos rêves se réalisent</b></figcaption></figure>';
    var stand = '<figure class="djc-s djc-stand">' +
      '<div class="djc-z"><img src="' + DOSSIER + 'f1-stand-box.jpg" alt="Arrêt au stand vu du dessus : la monoplace arrive et se gare au milieu de ses mécaniciens" width="720" height="1280" decoding="async">' +
      '<img class="djc-bloom" src="' + DOSSIER + 'f1-stand-box.jpg" alt="" aria-hidden="true">' +
      '<span class="djc-box"></span>' +
      '<span class="djc-auto"><img src="' + DOSSIER + 'f1-stand-voiture.webp" alt="">' +
        '<span class="djc-o djc-aile">BE<b>+</b></span>' +
        '<span class="djc-o djc-fleche">BE+ Nachos</span>' +
        '<span class="djc-o djc-pod djc-pod-g"><img src="assets/partenaires/rocher.png" alt="Rocher"></span>' +
        '<span class="djc-o djc-pod djc-pod-d"><span>SAMSIC</span></span>' +
        '<span class="djc-o djc-cap">Thearena</span>' +
        '<span class="djc-o djc-avant"><img src="assets/partenaires/rocher.png" alt="Rocher"></span>' +
        '<span class="djc-brille djc-brille-s" aria-hidden="true"></span></span>' +
      '</div><span class="djc-cine" aria-hidden="true"><i class="djc-rayons"></i><i class="djc-rayons djc-rayons-2"></i><i class="djc-grade"></i><i class="djc-grain"></i><i class="djc-bars"></i></span><span class="djc-chrono"><i>Arrêt au stand</i><b class="djc-t">0,00</b><em>secondes</em></span>' +
      '<figcaption class="djc-leg">Toute l’équipe<b>Prête pour 2027</b></figcaption></figure>';
    return '<section class="dj27 djc" aria-label="Bonne année 2027 : Grand Prix BE+">' +
      '<div class="djc-scenes">' + cockpit + fumee + stand + '</div>' +
      '<div class="djc-bas">' +
        '<div class="djc-mot"><span class="dj-sur">Janvier 2027 · Grand Prix BE+</span><h2>Bonne année 2027</h2><p class="dj-voeu">Que vos rêves se réalisent.</p></div>' +
        '<div class="djc-part"><span class="djc-pk">Avec nos partenaires</span>' + bandeSponsors('djc-ruban') + '</div>' +
        '<button type="button" class="dj-btn" data-aller="live">Voir les matchs à venir</button>' +
        '<span class="dj-pts" role="tablist" aria-label="Choisir la scène"><button type="button" role="tab" aria-selected="true" aria-label="Le cockpit" data-i="0"></button><button type="button" role="tab" aria-selected="false" aria-label="La fumée" data-i="1"></button><button type="button" role="tab" aria-selected="false" aria-label="L’arrêt au stand" data-i="2"></button></span>' +
      '</div></section>';
  }
  // Variante D : le film teaser (vidéo de 18 s en boucle, sans son ; format large sur ordinateur, vertical sur téléphone)
  // Variante E (reel = true) : le film monté avec les vraies vidéos des clubs (format 16:9 plein cadre sur ordinateur)
  function htmlD(reel) {
    var large = window.innerWidth >= 700, f = DOSSIER + (reel ? 'film-reel-2027-' : 'film-2027-') + (large ? 'ordinateur' : 'telephone');
    var calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return '<section class="dj27 djd' + (large ? '' : ' djd-v') + (reel ? ' djd-reel' : '') + '" aria-label="Bonne année 2027 : que vos rêves se réalisent">' +
      '<video class="djd-film" src="' + f + '.mp4" poster="' + f + '.jpg" muted loop playsinline preload="auto"' + (calme ? ' controls' : ' autoplay') +
      ' aria-label="' + (reel ? 'Film : un joueur sur le banc, des enfants qui jouent sur le sable et sur l’herbe, une équipe de rugby, les supporters en tribune, la remise du trophée. Que vos rêves se réalisent. Bonne année 2027.' : 'Film : orage vu du cockpit, pilote au-dessus des nuages, avion qui monte en flèche, avion au sol dans la lumière dorée. Que vos rêves se réalisent. Bonne année 2027.') + '"></video>' +
      '<div class="djd-bas"><span class="dj-sur">Janvier 2027</span><span class="djd-mot">Que vos rêves se réalisent</span>' +
      '<button type="button" class="dj-btn" data-aller="live">Voir les matchs à venir</button></div></section>';
  }
  // Chrono de l'arrêt au stand et vitesse du cockpit
  // Séquence de conduite : accélération rapport par rapport (LED de régime, passage de vitesse), freinage, virage
  var RAPPORTS = [0, 95, 128, 162, 196, 230, 262, 292, 330];
  function conduite(t) {
    var c = t % 10, v;
    if (c < 7) v = 80 + 232 * (1 - Math.exp(-c / 2.4)) / (1 - Math.exp(-7 / 2.4));
    else if (c < 8.4) v = 312 - (c - 7) / 1.4 * 228;
    else v = 84 + Math.sin((c - 8.4) / 1.6 * Math.PI) * 8;
    var g = 1; while (g < 8 && v > RAPPORTS[g]) g++;
    var lo = RAPPORTS[g - 1], hi = RAPPORTS[g], r = Math.max(0, Math.min(1, (v - lo) / (hi - lo)));
    if (c >= 7 && c < 8.4) r = Math.max(.25, r);
    return { v: v, g: g, r: r, frein: c >= 7 && c < 8.4 };
  }
  function chronos(sec) {
    var calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var t = sec.querySelector('.djc-t'), v = sec.querySelector('.djc-vit'), gr = sec.querySelector('.djc-rap'), dl = sec.querySelector('.djc-delta');
    var leds = sec.querySelectorAll('.djc-leds i'), boite = sec.querySelector('.djc-leds');
    if (calme) { if (t) t.textContent = '1,98'; if (v) v.textContent = '286'; if (gr) gr.textContent = '7'; return; }
    var debut = performance.now(), dernier = 0;
    (function boucle(now) {
      if (!sec.isConnected) return;
      var s = (now - debut) / 1000;
      // arrêt au stand : la voiture se gare (0 à 2,1 s), chrono pendant l'arrêt, puis repart
      var c = s % 6;
      if (t) t.textContent = (c < 2.1 ? 0 : Math.min(c - 2.1, 1.98)).toFixed(2).replace('.', ',');
      if (now - dernier > 45) {
        dernier = now;
        var d = conduite(s), n = leds.length, on = Math.round(d.r * n);
        if (v) v.textContent = String(Math.round(d.v));
        if (gr) gr.textContent = String(d.g);
        if (dl) dl.textContent = (d.frein ? '+0.0' : '−0.') + String(100 + Math.floor((s * 37) % 900)).slice(-3);
        for (var i = 0; i < n; i++) { leds[i].className = i < on ? (i >= n - 4 ? 'on b' : i >= n - 8 ? 'on r' : 'on') : ''; }
        if (boite) boite.classList.toggle('flash', d.r > .96 && !d.frein && Math.floor(s * 12) % 2 === 0);
      }
      requestAnimationFrame(boucle);
    })(debut);
  }

  var CSS = [
    '.dj27-slot:empty{display:none}',
    '.dj27{--nuit:#10283a;--or:#f2b33d;position:relative;display:grid;grid-template-columns:1fr;gap:0;margin:0 0 1.5rem;background:var(--nuit);color:#fff;overflow:hidden;border-radius:0;font-family:"League Spartan","Arial Black",sans-serif}',
    '.dj27 *{box-sizing:border-box;border-radius:0}',
    '.dj-cadre{position:relative;aspect-ratio:2/3;overflow:hidden;background:var(--nuit)}',
    '.dj-scene{position:absolute;inset:0;margin:0;overflow:hidden;container-type:inline-size;transition:opacity 1.4s ease}',
    '.dj-deux .dj-scene+.dj-scene{opacity:0}',
    '.dj-deux[data-vue="1"] .dj-hub{opacity:0}.dj-deux[data-vue="1"] .dj-dec{opacity:1}',
    '.dj-scene>img,.dj-zoom>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}',
    /* — hublot — */
    '.dj-hub>img{object-position:50% 50%}',
    '.dj-soleil{position:absolute;left:75%;top:52%;width:46%;aspect-ratio:1;transform:translate(-50%,-50%);background:radial-gradient(circle,rgba(255,214,140,.55) 0,rgba(255,170,70,.18) 35%,transparent 68%);mix-blend-mode:screen;animation:djPulse 6s ease-in-out infinite}',
    '.dj-feu{position:absolute;left:46.2%;top:42.1%;width:1.6%;aspect-ratio:1;transform:translate(-50%,-50%);background:#fff;box-shadow:0 0 6px 3px rgba(255,255,255,.9);opacity:0;animation:djStrobe 2.4s steps(1) infinite}',
    '.dj-reflet{position:absolute;inset:-20%;background:linear-gradient(115deg,transparent 42%,rgba(255,255,255,.16) 49%,rgba(255,255,255,.05) 52%,transparent 58%);transform:translateX(-60%);animation:djReflet 9s ease-in-out infinite;pointer-events:none}',
    '.dj-brume{position:absolute;height:9%;width:70%;background:radial-gradient(ellipse at center,rgba(255,236,214,.22),transparent 70%);filter:blur(6px);pointer-events:none}',
    '.dj-brume-a{top:56%;left:-30%;animation:djNuage 26s linear infinite}',
    '.dj-brume-b{top:64%;left:-50%;animation:djNuage 34s linear infinite 8s}',
    '.dj-p{position:absolute;display:flex;flex-direction:column;justify-content:center;gap:.4cqw;padding:1.6cqw 2.2cqw;background:rgba(12,26,44,.58);border:1px solid rgba(255,255,255,.28);backdrop-filter:blur(10px) saturate(1.2);-webkit-backdrop-filter:blur(10px) saturate(1.2);color:#fff;font:400 2.3cqw/1.2 "League Spartan","Arial Black",sans-serif;text-align:left;box-shadow:inset 0 1px 0 rgba(255,255,255,.12);opacity:0;transform:translateY(1.2cqw);animation:djEntre .9s cubic-bezier(.2,.7,.2,1) forwards;animation-delay:var(--d,0s)}',
    'button.dj-p{cursor:pointer;-webkit-appearance:none;appearance:none}',
    'button.dj-p:hover,button.dj-p:focus-visible{border-color:var(--or);outline:none}',
    '.dj-p i{font-style:normal;display:block;font-size:1.75cqw;letter-spacing:.06em;text-transform:uppercase;color:rgba(255,255,255,.66)}',
    '.dj-i{width:3.2cqw;height:3.2cqw;flex:none}',
    '.dj-k{display:flex;align-items:center;gap:1.2cqw;font-size:1.75cqw;letter-spacing:.18em;text-transform:uppercase;color:rgba(255,255,255,.8)}',
    '.dj-k .dj-i{width:2.8cqw;height:2.8cqw;color:var(--or)}',
    '.dj-vol{left:7.3%;top:4%;width:44%;height:16.5%;gap:1.1cqw}',
    '.dj-route{display:flex;align-items:center;gap:2cqw}.dj-route b{font-weight:700;font-size:5.4cqw;letter-spacing:-.01em;line-height:1}',
    '.dj-ligne{position:relative;flex:1;height:1px;background:linear-gradient(90deg,rgba(255,255,255,.2),rgba(255,255,255,.75),rgba(255,255,255,.2))}',
    '.dj-ligne .dj-av{position:absolute;top:50%;left:0;width:3.4cqw;height:3.4cqw;color:#fff;transform:translate(-50%,-50%) rotate(90deg);animation:djTraverse 5s ease-in-out infinite}',
    '.dj-fin{display:flex;gap:4cqw;border-top:1px solid rgba(255,255,255,.18);padding-top:1cqw;font-size:2.5cqw}',
    '.dj-s{flex-direction:row;align-items:center;justify-content:flex-start;gap:2cqw;left:7.6%;width:28.8%;height:7.6%;font-size:2.4cqw}',
    '.dj-s .dj-i{color:var(--or)}',
    '.dj-s1{top:20.5%}.dj-s2{top:25.9%}.dj-s3{top:31.2%}.dj-s4{top:36.4%}',
    '.dj-carte{left:54.1%;top:5%;width:40.9%;height:25.7%;padding:0;overflow:hidden}',
    '.dj-carte>svg{position:absolute;inset:0;width:100%;height:100%}',
    '.dj-grille path{stroke:rgba(255,255,255,.1);stroke-width:.4;fill:none}',
    '.dj-trace{fill:none;stroke:rgba(255,255,255,.85);stroke-width:.7;stroke-dasharray:2.2 2.2;animation:djPointille 3s linear infinite}',
    '.dj-pin{position:absolute;display:grid;grid-template-columns:auto auto;column-gap:1cqw;align-items:center;font-size:2.4cqw;line-height:1.05}',
    '.dj-pin .dj-i{grid-row:span 2;color:var(--or);width:3.4cqw;height:3.4cqw}',
    '.dj-pin b{font-weight:600}.dj-pin i{font-size:1.6cqw}',
    '.dj-pin-a{left:22%;top:70%}.dj-pin-b{left:66%;top:8%}',
    '.dj-mobile{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}',
    '.dj-mobile .dj-av{position:absolute;width:4cqw;height:4cqw;color:#fff;filter:drop-shadow(0 0 4px rgba(120,190,255,.9));animation:djVol 6s ease-in-out infinite}',
    '.dj-meteo{left:54.1%;top:31.6%;width:40.7%;height:10.4%;flex-direction:row;align-items:center;justify-content:space-between;gap:2cqw}',
    '.dj-sol{flex:none;width:6.4cqw;height:6.4cqw;background:radial-gradient(circle,#ffd98a 0 34%,transparent 36%),repeating-conic-gradient(from 0deg,#ffd98a 0 6deg,transparent 6deg 30deg);-webkit-mask:radial-gradient(circle,#000 0 34%,transparent 35% 44%,#000 45% 70%,transparent 71%);mask:radial-gradient(circle,#000 0 34%,transparent 35% 44%,#000 45% 70%,transparent 71%);animation:djTourne 18s linear infinite}',
    '.dj-mt{flex:1}.dj-mt b{display:block;font-weight:600;font-size:4cqw;line-height:1}.dj-mt em{display:block;font-style:normal;font-size:1.9cqw;color:rgba(255,255,255,.72)}',
    '.dj-mv{display:flex;align-items:center;gap:1cqw;max-width:15cqw;font-size:1.8cqw;line-height:1.15;color:rgba(255,255,255,.8);border-left:1px solid rgba(255,255,255,.2);padding-left:1.8cqw}',
    '.dj-mv .dj-i{width:2.8cqw;height:2.8cqw;flex:none}',
    '.dj-etape{left:10.4%;top:69%;width:33.9%;height:11.8%;gap:.8cqw}',
    '.dj-etape b{font-weight:600;font-size:3.3cqw;line-height:1.05}',
    '.dj-lien{font-size:2cqw;color:var(--or)}',
    '.dj-barre{display:block;height:.6cqw;background:rgba(255,255,255,.18);overflow:hidden}',
    '.dj-barre>span{display:block;height:100%;width:0;background:linear-gradient(90deg,#6fb6ff,#cfe6ff);animation:djBarre 6s ease-in-out infinite}',
    '.dj-frise{left:46.6%;top:72%;width:45.7%;height:10.5%;gap:1.4cqw;padding:1.6cqw 3cqw}',
    '.dj-rail{position:relative;display:flex;align-items:center;justify-content:space-between;height:4cqw}',
    '.dj-rail::before{content:"";position:absolute;left:1cqw;right:1cqw;top:50%;height:1px;background:rgba(255,255,255,.55)}',
    '.dj-pt{position:relative;width:2.4cqw;height:2.4cqw;border:1px solid #fff;background:rgba(255,255,255,.35)}',
    '.dj-suit{position:absolute;top:50%;left:0;width:4cqw;height:4cqw;transform:translate(-50%,-50%);animation:djFrise 8s ease-in-out infinite}',
    '.dj-suit .dj-av{width:100%;height:100%;color:#fff;transform:rotate(90deg)}',
    '.dj-fr{display:flex;justify-content:space-between;font-size:2.4cqw;line-height:1.1}.dj-fr>span:last-child{text-align:right}.dj-fr b{font-weight:600}.dj-mil{text-align:center}.dj-mil b{color:var(--or)}',
    '.dj-lect{left:10.2%;top:83.3%;width:43.3%;height:8.7%;flex-direction:row;align-items:center;gap:2.2cqw}',
    '.dj-vign{flex:none;width:8cqw;height:8cqw;background:linear-gradient(180deg,#f2b33d,#c8562a 70%,#10283a);position:relative}',
    '.dj-vign::after{content:"BE+";position:absolute;inset:0;display:grid;place-items:center;font-weight:800;font-size:2.6cqw;color:#fff;letter-spacing:-.02em}',
    '.dj-lt{flex:1;display:flex;flex-direction:column;gap:.6cqw}.dj-lt b{font-weight:600;font-size:2.7cqw}',
    '.dj-play{flex:none;width:6cqw;height:6cqw;display:grid;place-items:center;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.35);animation:djBat 2.4s ease-in-out infinite}.dj-play svg{width:3.2cqw;height:3.2cqw}',
    '.dj-cit{left:55.4%;top:83.1%;width:37%;height:8.5%;padding:1.4cqw 2.6cqw;gap:.2cqw;border-color:rgba(242,179,61,.75);background:rgba(16,40,58,.72)}',
    '.dj-g{position:absolute;left:2cqw;top:.6cqw;font:italic 600 6cqw/1 "Cormorant Garamond",Georgia,serif;color:var(--or)}',
    '.dj-cit p{margin:0;padding-left:3.6cqw;font:italic 600 4.1cqw/1.02 "Cormorant Garamond",Georgia,serif;background:linear-gradient(100deg,#fff 0 40%,#ffe2a3 48%,#fff 56% 100%);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:djDore 5.5s ease-in-out infinite}',
    '.dj-sig{padding-left:3.6cqw;font-size:1.6cqw;letter-spacing:.18em;color:var(--or)}',
    /* — décollage — */
    '.dj-zoom{position:absolute;inset:0;transform-origin:49% 34%;animation:djApproche 16s ease-in-out infinite alternate}',
    '.dj-zoom>img{object-position:50% 0}',
    '.dj-phare{position:absolute;width:7%;aspect-ratio:1;transform:translate(-50%,-50%);background:radial-gradient(circle,rgba(255,244,214,1) 0,rgba(255,190,90,.55) 30%,transparent 70%);mix-blend-mode:screen;animation:djPhare 1.8s ease-in-out infinite}',
    '.dj-ph-n{left:49%;top:35%;width:10%}.dj-ph-g{left:36.4%;top:43%;animation-delay:.6s}.dj-ph-d{left:61.2%;top:43.2%;animation-delay:1.2s}',
    '.dj-astre{position:absolute;left:44.4%;top:82%;width:40%;aspect-ratio:1;transform:translate(-50%,-50%);background:radial-gradient(circle,rgba(255,226,150,.5) 0,rgba(255,150,60,.15) 40%,transparent 70%);mix-blend-mode:screen;animation:djPulse 5s ease-in-out infinite}',
    '.dj-piste{position:absolute;left:0;right:0;bottom:0;height:8.5%;clip-path:polygon(49.4% 0,50.6% 0,54% 100%,46% 100%);background:repeating-linear-gradient(180deg,transparent 0 22px,rgba(255,236,200,.95) 22px 30px);background-size:100% 64px;mix-blend-mode:screen;opacity:.7;filter:blur(1px);animation:djPiste .9s linear infinite;-webkit-mask:linear-gradient(180deg,transparent,#000 40%);mask:linear-gradient(180deg,transparent,#000 40%)}',
    '.dj-leg{position:absolute;left:0;right:0;top:0;padding:4cqw 6cqw 10cqw;display:flex;flex-direction:column;align-items:center;background:linear-gradient(180deg,rgba(16,40,58,.55),transparent);text-align:center;opacity:0;animation:djEntre 1.2s ease forwards .4s}',
    '.dj-leg span{font-size:3.4cqw;letter-spacing:.32em;text-transform:uppercase;font-weight:500}',
    '.dj-leg b{font-weight:800;font-size:11.5cqw;line-height:.95;letter-spacing:-.03em;text-shadow:0 2px 18px rgba(80,20,0,.45)}',
    /* — mot de BE+ — */
    '.dj-mot{position:relative;padding:1.4rem 1.25rem 1.5rem;display:flex;flex-direction:column;align-items:flex-start;gap:.55rem;border-top:2px solid var(--or)}',
    '.dj-sur{font-size:12px;letter-spacing:.22em;text-transform:uppercase;color:var(--or);font-weight:600}',
    '.dj-mot h2{margin:0;font:800 clamp(2rem,6vw,3.1rem)/.95 "League Spartan","Arial Black",sans-serif;text-transform:uppercase;letter-spacing:-.02em;color:#fff}',
    '.dj-voeu{margin:0;font:italic 600 clamp(1.5rem,4.4vw,2.2rem)/1.05 "Cormorant Garamond",Georgia,serif;color:var(--or)}',
    '.dj-txt{margin:.2rem 0 .4rem;font:400 15px/1.5 "League Spartan",system-ui,sans-serif;color:rgba(255,255,255,.82);max-width:34ch}',
    '.dj-btn{min-height:44px;padding:.7rem 1.1rem;border:1px solid var(--or);background:var(--or);color:var(--nuit);font:600 15px/1 "League Spartan",system-ui,sans-serif;cursor:pointer}',
    '.dj-btn:hover,.dj-btn:focus-visible{background:transparent;color:var(--or);outline:none}',
    '.dj-pts{display:flex;gap:8px;margin-top:.5rem}.dj-pts button{width:28px;height:4px;padding:0;border:0;background:rgba(255,255,255,.3);cursor:pointer}.dj-pts button[aria-selected="true"]{background:var(--or)}',
    '.dj-pts button::before{content:"";display:block;margin:-20px 0;height:44px}',
    /* petits hublots (téléphone) : on garde l'essentiel lisible */
    '@container (max-width:420px){.dj-p i,.dj-k{font-size:2.3cqw}.dj-s i,.dj-fin,.dj-mv,.dj-pin i,.dj-sig,.dj-fr i,.dj-lt i,.dj-mt em{display:none}.dj-s{font-size:2.9cqw}.dj-fr{font-size:2.9cqw}.dj-mt b{font-size:4.6cqw}.dj-etape b{font-size:3.6cqw}.dj-lien{font-size:2.6cqw}.dj-lt b{font-size:3.1cqw}.dj-pin{font-size:2.9cqw}.dj-cit p{font-size:4.1cqw}.dj-vol{gap:1.6cqw}.dj-route b{font-size:6.2cqw}}',
    /* ordinateur : triptyque hublot | mot | décollage */
    '@media (min-width:900px){',
    ' .dj27.dj-deux{grid-template-columns:minmax(0,1fr) minmax(280px,.9fr) minmax(0,1fr);align-items:stretch}',
    ' .dj-deux .dj-cadre{display:contents}',
    ' .dj-deux .dj-scene{position:relative;inset:auto;aspect-ratio:2/3;opacity:1!important}',
    ' .dj-deux .dj-hub{grid-column:1;grid-row:1}.dj-deux .dj-dec{grid-column:3;grid-row:1}',
    ' .dj-deux .dj-mot{grid-column:2;grid-row:1;justify-content:center;padding:2.5rem 2.25rem;border-top:0;border-left:2px solid var(--or);border-right:2px solid var(--or)}',
    ' .dj-deux .dj-pts{display:none}',
    ' .dj27.dj-une{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.dj-une .dj-mot{justify-content:center;padding:2.5rem;border-top:0;border-left:2px solid var(--or)}',
    ' .dj-mot h2{font-size:clamp(2.4rem,3.6vw,3.6rem)}',
    '}',
    /* — variante B — */
    '.djb{grid-template-columns:1fr}',
    '.djb-dec{position:relative;margin:0;aspect-ratio:4/5;overflow:hidden;container-type:inline-size}',
    '.djb-dec .dj-zoom>img{object-position:50% 8%}',
    '.djb-dec .dj-ph-n{top:33.5%}.djb-dec .dj-ph-g{top:41.5%}.djb-dec .dj-ph-d{top:41.7%}.djb-dec .dj-astre{top:78%}.djb-dec .dj-piste{height:12%}',
    '.djb-leg{position:absolute;left:0;right:0;top:0;padding:4cqw 6cqw 10cqw;display:flex;flex-direction:column;align-items:center;background:linear-gradient(180deg,rgba(16,40,58,.55),transparent);opacity:0;animation:djEntre 1.2s ease forwards .4s}',
    '.djb-leg span{font-size:3.4cqw;letter-spacing:.32em;text-transform:uppercase;font-weight:500}.djb-leg b{font-weight:800;font-size:12cqw;line-height:.95;letter-spacing:-.03em;text-shadow:0 2px 18px rgba(80,20,0,.45)}',
    '.djb-col{position:relative;display:flex;flex-direction:column;gap:1rem;padding:0 1.1rem 1.5rem}',
    '.djb-hub{position:relative;order:-1;margin:-18% 0 0;aspect-ratio:625/285;overflow:hidden;border:6px solid var(--nuit);outline:1px solid rgba(242,179,61,.75);box-shadow:0 18px 40px rgba(0,0,0,.45),inset 0 0 0 1px rgba(255,255,255,.15);container-type:inline-size;background:var(--nuit)}',
    '.djb-vue{position:absolute;inset:0;overflow:hidden}.djb-vue img{width:100%;height:100%;object-fit:cover;display:block;transform-origin:30% 40%;animation:djDerive 14s ease-in-out infinite alternate}',
    '.djb-vue::after{content:"";position:absolute;inset:0;box-shadow:inset 0 0 6cqw rgba(0,0,0,.55)}',
    '.djb-sol{position:absolute;left:76%;top:36%;width:34%;aspect-ratio:1;transform:translate(-50%,-50%);background:radial-gradient(circle,rgba(255,214,140,.6) 0,rgba(255,170,70,.18) 35%,transparent 68%);mix-blend-mode:screen;animation:djPulse 6s ease-in-out infinite}',
    '.djb-hub .dj-brume-a{top:48%;height:16%}',
    '.djb-k{position:absolute;left:2.6cqw;top:2.4cqw;display:flex;align-items:center;gap:1cqw;padding:.9cqw 1.6cqw;font-size:2.3cqw;letter-spacing:.18em;text-transform:uppercase;background:rgba(12,26,44,.55);border:1px solid rgba(255,255,255,.28);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}',
    '.djb-k .dj-i{width:2.8cqw;height:2.8cqw;color:var(--or)}',
    '.djb-vol{position:absolute;right:2.6cqw;top:2.4cqw;width:34cqw;display:flex;align-items:center;gap:1.6cqw;padding:1cqw 1.8cqw;background:rgba(12,26,44,.55);border:1px solid rgba(255,255,255,.28);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}',
    '.djb-vol b{font-weight:700;font-size:3.6cqw;line-height:1}.djb-vol .dj-av{width:3cqw;height:3cqw}',
    '.djb-cit{position:absolute;left:50%;bottom:4cqw;transform:translateX(-50%);width:74cqw;padding:2cqw 3cqw 1.6cqw 7cqw;background:rgba(16,40,58,.72);border:1px solid rgba(242,179,61,.8);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);opacity:0;animation:djMonte 1s cubic-bezier(.2,.7,.2,1) forwards .6s}',
    '.djb-cit .dj-g{left:2.4cqw;top:.8cqw;font-size:9cqw}',
    '.djb-cit p{margin:0;font:italic 600 6.2cqw/1 "Cormorant Garamond",Georgia,serif;background:linear-gradient(100deg,#fff 0 40%,#ffe2a3 48%,#fff 56% 100%);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:djDore 5.5s ease-in-out infinite}',
    '.djb-cit .dj-sig{display:block;padding:0;margin-top:.6cqw;font-size:2cqw}',
    '.djb-mot{display:flex;flex-direction:column;gap:.5rem}',
    '.djb-mot h2{margin:0;font:800 clamp(1.9rem,6vw,3.1rem)/.95 "League Spartan","Arial Black",sans-serif;text-transform:uppercase;letter-spacing:-.02em;color:#fff}',
    '.djb .dj-btn{align-self:flex-start}',
    '@media (min-width:900px){',
    ' .djb{grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr);align-items:stretch}',
    ' .djb-dec{aspect-ratio:auto;min-height:600px;height:100%}',
    ' .djb-col{justify-content:center;gap:1.6rem;padding:2.5rem 2.75rem 2.5rem 0;border-left:2px solid var(--or)}',
    ' .djb-hub{order:0;margin:0 0 0 -22%;width:122%}',
    ' .djb-mot{padding-left:2.5rem}.djb .dj-btn{margin-left:2.5rem}',
    ' .djb-mot h2{font-size:clamp(2.4rem,3.4vw,3.4rem)}',
    '}',
    /* — variante C : Grand Prix BE+ — */
    '.djc{grid-template-columns:minmax(0,1fr)}.djc>*,.djc-part{min-width:0}',
    '.djc-scenes{position:relative;aspect-ratio:9/16;overflow:hidden;background:#000}',
    '.djc-s{position:absolute;inset:0;margin:0;overflow:hidden;container-type:inline-size;opacity:0;transition:opacity 1.2s ease}',
    '.djc[data-vue="0"] .djc-cockpit,.djc[data-vue="1"] .djc-fumee,.djc[data-vue="2"] .djc-stand{opacity:1}',
    '.djc-z{position:absolute;inset:0}.djc-z>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}',
    '.djc-o{position:absolute;display:flex;align-items:center;justify-content:center;white-space:nowrap;font-weight:800;letter-spacing:.04em;text-transform:uppercase;line-height:1}',
    '.djc-o b{color:var(--or);font-weight:800}',
    '.djc-cockpit .djc-z{animation:djTremble .16s steps(2) infinite}',
    '.djc-halo{left:39%;top:2.2%;width:21.5%;height:11%;font-size:7.4cqw;color:#fff;background:linear-gradient(180deg,#0b1016,#141b24);box-shadow:0 0 3cqw 1.5cqw #0b1016;text-shadow:0 0 1.2cqw rgba(255,255,255,.35)}',
    '.djc-nezfond{position:absolute;left:23%;top:46.2%;width:52.6%;height:7.4%;background:linear-gradient(180deg,#151c2a,#0e1420);box-shadow:0 0 2.4cqw 1.2cqw #111827}',
    '.djc-portique{left:23.4%;top:28.6%;width:48.6%;height:3.8%;background:#0c2033;border-top:2px solid var(--or);border-bottom:2px solid var(--or);overflow:hidden;justify-content:flex-start;font-size:2.2cqw;color:#ffd98a}',
    '.djc-mur{left:66.8%;top:35.6%;width:33.2%;height:5.4%;background:#0c2033;border-top:2px solid var(--or);overflow:hidden;justify-content:flex-start;font-size:2.6cqw;color:#fff;transform:perspective(40cqw) rotateY(-28deg);transform-origin:0 50%}',
    '.djc-defile{display:inline-flex;align-items:center;gap:2cqw;padding-left:2cqw;animation:djDefile 14s linear infinite}.djc-defile i{font-style:normal;color:var(--or)}',
    '.djc-pano{left:82%;top:25.2%;width:14%;height:5.2%;background:#0c2033;border:1px solid var(--or);font-size:4.4cqw;color:#fff}',
    '.djc-aileron{left:16%;top:11.6%;width:50.5%;height:19.6%;font-size:1.7cqw;color:#fff;letter-spacing:.12em;background:rgba(10,14,20,.85)}',
    '.djc-nez{top:47.6%;height:4.4%;font-size:6.4cqw;letter-spacing:.1em;color:var(--or);opacity:.92;text-shadow:0 .3cqw 0 rgba(0,0,0,.4);transform:perspective(30cqw) rotateX(38deg)}',
    '.djc-nez-g{left:24%;width:22%;justify-content:flex-end}.djc-nez-d{left:52%;width:24%;justify-content:flex-start;color:#fff}',
    '.djc-marque{left:42%;top:57.8%;width:16%;height:1.9%;font-size:2.2cqw;letter-spacing:.3em;color:#fff}',
    '.djc-ecran{left:35.6%;top:60.1%;width:28%;height:8.4%;background:#06121d;border:1px solid rgba(120,190,255,.35);justify-content:space-between;padding:0 1.2cqw;font-weight:600;text-transform:none;letter-spacing:0;color:#e8f4ff;box-shadow:0 0 2cqw rgba(80,160,255,.25)}',
    '.djc-ecran{flex-wrap:wrap;align-content:center;padding-top:2.2cqw}',
    '.djc-leds{position:absolute!important;left:6%;right:6%;top:.8cqw;display:flex!important;flex-direction:row!important;gap:.5cqw!important}',
    '.djc-leds i{flex:1;height:1cqw;background:rgba(255,255,255,.08)}',
    '.djc-leds i.on{background:#3ddc6a}.djc-leds i.on.r{background:#ff3b3b}.djc-leds i.on.b{background:#4aa8ff}',
    '.djc-leds.flash i{background:#4aa8ff!important}',
    '.djc-ecran>span{display:flex;flex-direction:column;gap:.4cqw;font-size:1.9cqw}.djc-ecran i{font-style:normal;font-size:1.3cqw;color:#8fb8d8;text-transform:uppercase}.djc-ecran em{font-style:normal;font-size:1.2cqw;color:#5fe08a}',
    '.djc-ecran>span:last-child{text-align:right;align-items:flex-end}.djc-ecran strong{font-size:6cqw;font-weight:800;color:#fff}',
    '.djc-route{position:absolute;inset:0;transform-origin:49% 38%;opacity:0;animation:djRoute 2.4s linear infinite;pointer-events:none}',
    '.djc-route>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}',
    '.djc-r2{animation-delay:.8s}.djc-r3{animation-delay:1.6s}',
    '.djc-cadre{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none}',
    '.djc-rival{position:absolute;opacity:0;pointer-events:none}',
    '.djc-rival>img{position:absolute;inset:0;width:100%;height:100%}',
    '.djc-ra{left:13.6%;top:35.3%;width:27.2%;height:10.55%;animation:djDepasseA 7s linear infinite}',
    '.djc-rb{left:54.3%;top:36.2%;width:14.95%;height:6.73%;animation:djDepasseB 7s linear infinite 3.5s}',
    '.djc-file{position:absolute;inset:0;pointer-events:none;clip-path:polygon(0 12%,100% 12%,100% 45%,82% 47%,18% 47%,0 45%);-webkit-mask:radial-gradient(ellipse 30% 14% at 49% 38%,transparent 30%,#000 75%);mask:radial-gradient(ellipse 30% 14% at 49% 38%,transparent 30%,#000 75%)}',
    '.djc-file img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform-origin:49% 38%;opacity:0;animation:djFile .9s linear infinite}',
    '.djc-file img:nth-child(2){animation-delay:.3s}.djc-file img:nth-child(3){animation-delay:.6s}',
    '.djc-traits{position:absolute;inset:0;pointer-events:none;clip-path:polygon(0 10%,100% 10%,100% 50%,0 50%);background:repeating-conic-gradient(from 0deg at 49% 38%,rgba(255,255,255,.0) 0 3deg,rgba(235,245,255,.2) 3deg 3.4deg,rgba(255,255,255,0) 3.4deg 7deg);-webkit-mask:radial-gradient(circle at 49% 38%,transparent 12%,#000 55%);mask:radial-gradient(circle at 49% 38%,transparent 12%,#000 55%);mix-blend-mode:screen;animation:djTraits .25s steps(2) infinite}',
    '.djc-feu{position:absolute;width:5%;aspect-ratio:1;transform:translate(-50%,-50%);background:radial-gradient(circle,rgba(255,80,60,1),rgba(255,40,30,.35) 35%,transparent 70%);mix-blend-mode:screen;animation:djFeuArr .8s ease-in-out infinite}',
    '.djc-pluie{position:absolute;inset:-10%;background:repeating-linear-gradient(100deg,transparent 0 9px,rgba(220,235,255,.16) 9px 10px,transparent 10px 23px);background-size:120px 120px;animation:djPluie .45s linear infinite;pointer-events:none;mix-blend-mode:screen}',
    '.djc-pluie-2{background:repeating-linear-gradient(104deg,transparent 0 15px,rgba(220,235,255,.1) 15px 16px,transparent 16px 37px);background-size:160px 160px;animation-duration:.7s}',
    '.djc-fumee .djc-z{animation:djApproche 18s ease-in-out infinite alternate;transform-origin:51% 70%}',
    '.djc-capot{left:48.6%;top:22.6%;width:6%;height:3.4%;font-size:2.6cqw;color:#fff}',
    '.djc-pile{left:47%;top:66.4%;width:7.6%;height:14.8%;flex-direction:column;justify-content:flex-start;gap:.7cqw;padding-top:.3cqw;background:#c40f1f;font-size:1.25cqw;color:#fff;letter-spacing:.02em}',
    '.djc-pl-be{width:84%;height:auto;display:block}.djc-pl-lg{width:86%;height:auto;display:block;filter:brightness(0) invert(1)}',
    '.djc-ponton{top:46%;width:5.6%;height:9.5%}.djc-pg{left:34.6%}.djc-pd{left:60.2%}',
    '.djc-ponton>img,.djc-ponton>span{display:block;transform:rotate(-90deg);white-space:nowrap}',
    '.djc-ponton>img{width:8.6cqw;height:auto;filter:brightness(0) invert(1)}.djc-pd>span{transform:rotate(90deg);font-size:1.7cqw;letter-spacing:.14em;color:#fff}',
    '.djc-capot2{left:47.2%;top:51%;width:7.2%;height:8%;writing-mode:vertical-rl;font-size:1.3cqw;letter-spacing:.16em;color:#fff;opacity:.92}',
    '.djc-pod{top:47%;width:15%;height:24%;background:#0c2033}.djc-pod-g{left:7%}.djc-pod-d{left:78%}',
    '.djc-pod>img,.djc-pod>span{display:block;transform:rotate(-90deg);white-space:nowrap}.djc-pod>img{width:12cqw;height:auto;filter:brightness(0) invert(1)}.djc-pod-d>span{transform:rotate(90deg);font-size:1.8cqw;letter-spacing:.14em;color:#fff}',
    '.djc-z>img:first-child{filter:contrast(1.14) saturate(1.12) brightness(.97)}',
    '.djc-bloom{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;mix-blend-mode:screen;filter:brightness(.9) contrast(3.2) saturate(1.4) blur(9px);opacity:.42;animation:djBloom 5s ease-in-out infinite}',
    '@keyframes djBloom{0%,100%{opacity:.32}50%{opacity:.5}}',
    '.djc-cine{position:absolute;inset:0;pointer-events:none;z-index:4;overflow:hidden}.djc-cine>i{position:absolute;inset:0;display:block}',
    '.djc-rayons{mix-blend-mode:screen;filter:blur(7px);opacity:.5;background:repeating-linear-gradient(104deg,transparent 0 7%,rgba(255,236,200,.16) 8% 10%,transparent 12% 19%);-webkit-mask:linear-gradient(180deg,#000,transparent 70%);mask:linear-gradient(180deg,#000,transparent 70%);animation:djRayons 9s ease-in-out infinite alternate}',
    '.djc-rayons-2{background:repeating-linear-gradient(78deg,transparent 0 11%,rgba(255,255,255,.12) 12% 13.5%,transparent 15% 26%);animation-duration:13s;animation-direction:alternate-reverse}',
    '@keyframes djRayons{0%{transform:translateX(-6%) scaleY(1.05);opacity:.3}50%{opacity:.62}100%{transform:translateX(6%) scaleY(1);opacity:.38}}',
    '.djc-cockpit .djc-rayons:not(.djc-rayons-2){background:repeating-linear-gradient(97deg,transparent 0 9%,rgba(210,230,255,.2) 10% 11.5%,transparent 13% 22%)}',
    '.djc-fumee .djc-rayons:not(.djc-rayons-2){background:repeating-linear-gradient(115deg,transparent 0 8%,rgba(255,120,90,.18) 9% 11%,transparent 13% 21%)}',
    '.djc-grade{background:radial-gradient(120% 85% at 50% 45%,transparent 45%,rgba(0,8,18,.72) 100%),linear-gradient(180deg,rgba(255,170,80,.10),rgba(0,70,110,.16));mix-blend-mode:multiply}',
    '.djc-cine>.djc-grain{inset:-10%;opacity:.13;mix-blend-mode:overlay;background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27160%27 height=%27160%27%3E%3Cfilter id=%27g%27%3E%3CfeTurbulence type=%27fractalNoise%27 baseFrequency=%27.9%27 numOctaves=%272%27/%3E%3C/filter%3E%3Crect width=%27100%25%27 height=%27100%25%27 filter=%27url(%23g)%27/%3E%3C/svg%3E");animation:djGrain .5s steps(4) infinite}',
    '@keyframes djGrain{0%{transform:translate(0,0)}25%{transform:translate(-3%,2%)}50%{transform:translate(2%,-3%)}75%{transform:translate(-2%,-1%)}}',
    '.djc-bars{background:linear-gradient(180deg,#000 0 4.2%,transparent 4.2% 95.8%,#000 95.8%)}',
    '.djc-brille{position:absolute;pointer-events:none;mix-blend-mode:screen;background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.55) 48%,rgba(255,240,210,.2) 52%,transparent 62%);background-size:300% 100%;animation:djBrille 4.5s ease-in-out infinite}',
    '.djc-brille-f{left:28%;top:2%;width:44%;height:86%;-webkit-mask:radial-gradient(50% 50% at 50% 50%,#000 55%,transparent 100%);mask:radial-gradient(50% 50% at 50% 50%,#000 55%,transparent 100%);opacity:.55}',
    '.djc-brille-s{inset:0;-webkit-mask:url(assets/deco/janvier-2027/f1-stand-voiture.webp) center/100% 100%;mask:url(assets/deco/janvier-2027/f1-stand-voiture.webp) center/100% 100%;opacity:.7;animation-duration:6s}',
    '@keyframes djBrille{0%{background-position:120% 0}55%,100%{background-position:-60% 0}}',
    '.djc-leg,.djc-chrono{z-index:5}',
    '.djc-mot h2{white-space:nowrap}',
    '@media (prefers-reduced-motion:reduce){.djc-bloom,.djc-rayons,.djc-grain,.djc-brille{animation:none}}',
    '.djd-film{display:block;width:100%;height:auto;aspect-ratio:2.39/1;object-fit:cover;background:#000}.djd-v .djd-film{aspect-ratio:9/16;max-height:82vh}',
    '.djd-reel .djd-film{aspect-ratio:16/9}.djd-reel.djd-v .djd-film{aspect-ratio:9/16}',
    '.djd-bas{display:flex;flex-wrap:wrap;align-items:center;gap:.6rem 1.4rem;padding:1rem 1.2rem;border-top:2px solid var(--or)}',
    '.djd-mot{flex:1 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:italic 600 clamp(1.3rem,3vw,2rem)/1.1 "Cormorant Garamond",Georgia,serif;color:var(--or)}',
    '.djc-num{display:block;width:84%;padding:.4cqw 0;background:#fff;color:#111!important;font-size:2.6cqw;text-align:center}.djc-be{font-size:2.4cqw}',
    '.djc-nuage{position:absolute;width:60%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,rgba(230,20,50,.55),rgba(200,10,40,.2) 45%,transparent 70%);filter:blur(10px);mix-blend-mode:screen;animation:djNuageMonte 11s cubic-bezier(.3,.1,.3,1) infinite;pointer-events:none}',
    '.djc-n1{left:2%;top:30%}.djc-n2{left:42%;top:14%;animation-delay:2.2s}.djc-n3{left:20%;top:44%;animation-delay:4.4s}.djc-n4{left:48%;top:36%;animation-delay:6.6s}.djc-n5{left:14%;top:6%;animation-delay:8.8s}',
    '.djc-souffle{position:absolute;inset:0;pointer-events:none;clip-path:polygon(0 0,100% 0,100% 64%,69% 64%,69% 31%,31% 31%,31% 64%,0 64%);-webkit-mask:radial-gradient(ellipse 16% 6% at 51% 25%,transparent 55%,#000 100%);mask:radial-gradient(ellipse 16% 6% at 51% 25%,transparent 55%,#000 100%)}',
    '.djc-souffle img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform-origin:51% 26%;opacity:0;animation:djSouffle 7.5s cubic-bezier(.25,.1,.25,1) infinite}',
    '.djc-souffle img:nth-child(2){animation-delay:2.5s}.djc-souffle img:nth-child(3){animation-delay:5s}',
    '.djc-fumee .djc-pile,.djc-fumee .djc-capot{z-index:1}',
    '.djc-box{position:absolute;left:29.6%;top:30.4%;width:41%;height:45.6%;border:2px solid rgba(242,179,61,.9);box-shadow:0 0 2.4cqw rgba(242,179,61,.5);animation:djBox 6s ease-in-out infinite}',
    '.djc-auto{position:absolute;left:34.03%;top:25.78%;width:31.94%;height:53.28%;animation:djGare 6s infinite}',
    '.djc-auto>img{position:absolute;inset:0;width:100%;height:100%;display:block}',
    '.djc-aile{left:3%;top:3%;width:94%;height:13.1%;font-size:8cqw;color:#fff;background:#0c2033}',
    '.djc-fleche{left:42.5%;top:10.7%;width:16.9%;height:38.5%;writing-mode:vertical-rl;font-size:1.7cqw;color:var(--or);background:#0c2033;letter-spacing:.14em}',
    '.djc-cap{left:39.4%;top:60.5%;width:23.2%;height:21.6%;writing-mode:vertical-rl;font-size:2cqw;color:#fff;background:#0c2033;letter-spacing:.12em}',
    '.djc-avant{left:21.8%;top:92.6%;width:56.4%;height:6%;font-size:2.6cqw;color:#fff;background:#0c2033;border-bottom:2px solid var(--or)}',
    '.djc-avant img{height:70%;width:auto;max-width:90%;filter:brightness(0) invert(1)}',
    '.djc-chrono{position:absolute;left:5cqw;top:5cqw;display:flex;flex-direction:column;padding:2cqw 3cqw;background:rgba(12,26,44,.72);border:1px solid rgba(242,179,61,.7);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}',
    '.djc-chrono i{font-style:normal;font-size:2.6cqw;letter-spacing:.2em;text-transform:uppercase;color:var(--or)}.djc-chrono b{font-size:11cqw;font-weight:800;line-height:1;font-variant-numeric:tabular-nums}.djc-chrono em{font-style:normal;font-size:2.4cqw;color:rgba(255,255,255,.7)}',
    '.djc-leg{position:absolute;left:0;right:0;bottom:0;padding:16cqw 6cqw 6cqw;display:flex;flex-direction:column;background:linear-gradient(0deg,rgba(8,18,30,.85),transparent);font-size:3.2cqw;letter-spacing:.24em;text-transform:uppercase;color:var(--or);font-weight:600}',
    '.djc-leg b{margin-top:1cqw;font:italic 600 8cqw/1.02 "Cormorant Garamond",Georgia,serif;letter-spacing:0;text-transform:none;color:#fff}',
    '.djc-bas{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:.8rem;padding:1.3rem 1.2rem 1.4rem;border-top:2px solid var(--or)}',
    '.djc-mot h2{margin:.3rem 0 0;font:800 clamp(1.9rem,6vw,3rem)/.95 "League Spartan","Arial Black",sans-serif;text-transform:uppercase;letter-spacing:-.02em;color:#fff}',
    '.djc-part{width:100%;display:flex;flex-direction:column;gap:.35rem}.djc-pk{font-size:12px;letter-spacing:.22em;text-transform:uppercase;color:rgba(255,255,255,.65)}',
    '.djc-ruban{display:block;width:100%;overflow:hidden;border-top:1px solid rgba(255,255,255,.18);border-bottom:1px solid rgba(255,255,255,.18);padding:.55rem 0;font:800 18px/1 "League Spartan","Arial Black",sans-serif;text-transform:uppercase;letter-spacing:.08em;white-space:nowrap}',
    '.djc-ruban .djc-defile{gap:1.4rem;padding-left:1.4rem;animation-duration:22s}',
    '.djc-lg{display:inline-flex;align-items:center;height:26px}.djc-lg img{height:26px;width:auto;max-width:140px;object-fit:contain;filter:brightness(0) invert(1)}.djc-lg img[src$=".svg"]{filter:none;height:30px}',
    '@media (min-width:900px){',
    ' .djc-scenes{aspect-ratio:auto;display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}',
    ' .djc-s{position:relative;inset:auto;aspect-ratio:9/16;opacity:1!important}',
    ' .djc-s+.djc-s{border-left:2px solid var(--nuit)}',
    ' .djc-mot{max-width:24rem}',
    ' .djc-mot h2{font-size:clamp(1.8rem,2.3vw,2.6rem)}',
    ' .djc-bas{display:grid;grid-template-columns:minmax(0,auto) minmax(0,1fr) auto;align-items:center;column-gap:2.5rem;padding:1.6rem 2.2rem}',
    ' .djc .dj-pts{display:none}',
    '}',
    '@keyframes djRoute{0%{transform:scale(1);opacity:0}20%{opacity:.5}70%{opacity:.35}100%{transform:scale(1.9);opacity:0}}',
    '@keyframes djDepasseA{0%{transform:translate(78%,-28%) scale(.25);opacity:0}8%{opacity:1}45%{transform:translate(0,0) scale(1)}62%{transform:translate(-95%,55%) scale(2.1);opacity:1}70%{transform:translate(-170%,95%) scale(3);opacity:0}100%{transform:translate(-170%,95%) scale(3);opacity:0}}',
    '@keyframes djDepasseB{0%{transform:translate(-88%,-25%) scale(.25);opacity:0}8%{opacity:1}45%{transform:translate(0,0) scale(1)}62%{transform:translate(190%,85%) scale(2.2);opacity:1}70%{transform:translate(380%,160%) scale(3.2);opacity:0}100%{transform:translate(380%,160%) scale(3.2);opacity:0}}',
    '@keyframes djFile{0%{transform:scale(1);opacity:.55}100%{transform:scale(1.22);opacity:0}}',
    '@keyframes djTraits{0%{opacity:.55;transform:rotate(0)}100%{opacity:.85;transform:rotate(.6deg)}}',
    '@keyframes djDefile{to{transform:translateX(-50%)}}',
    '@keyframes djTremble{0%{transform:translate(0,0)}50%{transform:translate(.3%,-.2%)}100%{transform:translate(-.25%,.22%)}}',
    '@keyframes djFeuArr{0%,100%{opacity:.6}50%{opacity:1}}',
    '@keyframes djPluie{to{background-position:-40px 120px}}',
    '@keyframes djNuageMonte{0%{transform:translateY(20%) scale(.7) rotate(0);opacity:0}30%{opacity:.8}100%{transform:translateY(-55%) scale(1.5) rotate(12deg);opacity:0}}',
    '@keyframes djSouffle{0%{transform:scale(1) translateY(0);opacity:0}25%{opacity:.55}100%{transform:scale(1.18) translateY(-3%);opacity:0}}',
    '@keyframes djBox{0%,30%{opacity:.35}38%,82%{opacity:1}90%,100%{opacity:.35}}',
    '@keyframes djGare{0%{transform:translateY(150%);animation-timing-function:cubic-bezier(.12,.75,.25,1)}35%{transform:translateY(0)}36%{transform:translateY(.6%)}38%{transform:translateY(0)}84%{transform:translateY(0);animation-timing-function:cubic-bezier(.6,0,.9,.4)}100%{transform:translateY(-170%)}}',
    '@keyframes djDerive{from{transform:scale(1.04) translate(0,0)}to{transform:scale(1.1) translate(-2%,1%)}}',
    '@keyframes djMonte{from{opacity:0;transform:translate(-50%,2cqw)}to{opacity:1;transform:translate(-50%,0)}}',
    '@keyframes djEntre{to{opacity:1;transform:none}}',
    '@keyframes djPulse{0%,100%{opacity:.75;transform:translate(-50%,-50%) scale(1)}50%{opacity:1;transform:translate(-50%,-50%) scale(1.12)}}',
    '@keyframes djStrobe{0%,8%{opacity:1}9%,100%{opacity:0}}',
    '@keyframes djReflet{0%,55%{transform:translateX(-60%)}85%,100%{transform:translateX(60%)}}',
    '@keyframes djNuage{to{transform:translateX(230%)}}',
    '@keyframes djTraverse{0%{left:0}50%{left:100%}50.01%{left:0;opacity:0}60%{opacity:1}100%{left:0}}',
    '@keyframes djPointille{to{stroke-dashoffset:-8.8}}',
    '@keyframes djVol{0%{left:26%;top:74%;transform:translate(-50%,-50%) rotate(30deg);opacity:0}10%{opacity:1}50%{left:50%;top:42%;transform:translate(-50%,-50%) rotate(36deg)}90%{opacity:1}100%{left:70%;top:18%;transform:translate(-50%,-50%) rotate(40deg);opacity:0}}',
    '@keyframes djTourne{to{transform:rotate(360deg)}}',
    '@keyframes djBarre{0%{width:4%}70%,100%{width:100%}}',
    '@keyframes djFrise{0%{left:4%}100%{left:96%}}',
    '@keyframes djBat{0%,100%{box-shadow:0 0 0 0 rgba(242,179,61,.0)}50%{box-shadow:0 0 0 .8cqw rgba(242,179,61,.25)}}',
    '@keyframes djDore{0%,30%{background-position:100% 0}70%,100%{background-position:0 0}}',
    '@keyframes djApproche{from{transform:scale(1) translateY(0)}to{transform:scale(1.09) translateY(-1.5%)}}',
    '@keyframes djPhare{0%,100%{opacity:.55}50%{opacity:1}}',
    '@keyframes djPiste{to{background-position:0 64px}}',
    '@media (prefers-reduced-motion:reduce){.dj27 *,.dj27 *::before,.dj27 *::after{animation:none!important;transition:none!important}.dj-p,.dj-leg,.djb-leg{opacity:1;transform:none}.djc-pluie,.djc-nuage,.djc-file,.djc-traits,.djc-souffle,.djc-route{display:none}.djc-rival{opacity:1}.djb-cit{opacity:1}.dj-barre>span{width:60%}}'
  ].join('\n');

  function styles() {
    if (document.getElementById('dj27-css')) return;
    var s = document.createElement('style'); s.id = 'dj27-css'; s.textContent = CSS; document.head.appendChild(s);
  }

  function montrer(sec, i) {
    sec.setAttribute('data-vue', String(i));
    var b = sec.querySelectorAll('.dj-pts button');
    for (var k = 0; k < b.length; k++) b[k].setAttribute('aria-selected', String(k === i));
  }

  function brancher(sec) {
    sec.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-aller],.dj-pts button') : null;
      if (!t) return;
      if (t.hasAttribute('data-i')) { montrer(sec, Number(t.getAttribute('data-i'))); lancerAlternance(sec); return; }
      aller(t.getAttribute('data-aller'));
    });
    if (sec.classList.contains('dj-deux') || sec.classList.contains('djc')) { montrer(sec, 0); lancerAlternance(sec); }
    if (sec.classList.contains('djc')) chronos(sec);
  }

  // Téléphone : les deux scènes se relaient toutes les 9 secondes (sur ordinateur, elles sont côte à côte)
  function lancerAlternance(sec) {
    clearInterval(alterne);
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    alterne = setInterval(function () {
      if (!sec.isConnected) { clearInterval(alterne); return; }
      if (window.innerWidth >= 900 || document.hidden) return;
      var n = sec.querySelectorAll('.dj-pts button').length || 2;
      montrer(sec, (Number(sec.getAttribute('data-vue')) + 1) % n);
    }, sec.classList.contains('djc') ? 7000 : 9000);
  }

  function remplir() {
    var slots = document.querySelectorAll('.dj27-slot');
    if (!slots.length) return;
    var ok = active();
    var e = essai(), v = e === 'film' ? 'd' : e === 'reel' ? 'e' : /^[a-e]$/.test(e) ? e : VARIANTE;
    var mode = e === 'hublot' || e === 'decollage' ? e : v === 'b' ? 'affiche' : v === 'c' ? 'gp' : v === 'd' ? 'film' : v === 'e' ? 'reel' : 'deux';
    for (var i = 0; i < slots.length; i++) {
      var slot = slots[i];
      if (!ok) { if (slot.firstChild) slot.innerHTML = ''; continue; }
      if (slot.querySelector('.dj27')) continue;
      styles();
      slot.innerHTML = mode === 'affiche' ? htmlB() : mode === 'gp' ? htmlC() : mode === 'film' ? htmlD() : mode === 'reel' ? htmlD(true) : html(mode);
      brancher(slot.querySelector('.dj27'));
    }
  }

  try {
    new MutationObserver(function () { clearTimeout(timer); timer = setTimeout(remplir, 40); })
      .observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) {}
  // à minuit pile le 1er janvier (et le 1er février), sans recharger la page
  setInterval(remplir, 60000);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', remplir); else remplir();
  window.CasaDecoJanvier = { remplir: remplir };
})();
