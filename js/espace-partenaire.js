/*!
 * Casa Besports — Espace partenaire (#/espace-partenaire) et validation par l'administrateur.
 *  - Un partenaire (Le Narval, Driver50, OlistO…) se connecte avec son compte abonné, relié à son entreprise par l'administrateur.
 *  - Il crée ses fiches : produit, offre, carte cadeau, événement (photo, prix, avantage BE+, lien, dates).
 *  - Il les envoie « à valider » : rien n'est public avant que l'administrateur clique « Publier ».
 *  - Les fiches publiées s'affichent sur la page Partenaires et sur la fiche du partenaire (js/app.js, index.html).
 * Données et droits chez Supabase : supabase/espace-partenaires.sql (chaque partenaire ne voit que ses fiches).
 * Côté administrateur : onglet « Espace partenaires » de js/admin.js (CasaEspacePartenaire.adminView).
 * Guide : docs/ESPACE-PARTENAIRES.md
 */
var CasaEspacePartenaire = (function () {
  'use strict';
  var TYPES = [['produit', 'Produit', 'Un article que vous vendez (plat, boisson, vêtement, service…)'], ['offre', 'Offre', 'Une promotion ou une réduction'], ['carte-cadeau', 'Carte cadeau', 'Un bon d’achat que les abonnés peuvent gagner avec leurs points BE+'], ['evenement', 'Événement', 'Une soirée, une diffusion de match, une animation']];
  // Boutons d'action d'une fiche (3 au plus). m = où mène le bouton : lien, téléphone, e-mail, WhatsApp, adresse ou formulaire BE+
  var ACTIONS = {
    commander: { l: 'Commander', modes: ['lien', 'formulaire', 'tel'], d: 'À emporter, livraison, click & collect' },
    reserver: { l: 'Réserver', modes: ['lien', 'formulaire', 'tel'], d: 'Une table, une course, un créneau' },
    appeler: { l: 'Appeler', modes: ['tel'], d: 'Le téléphone s’ouvre directement' },
    devis: { l: 'Demander un devis', modes: ['formulaire', 'email', 'lien'], d: 'Le client décrit son projet' },
    rdv: { l: 'Prendre rendez-vous', modes: ['lien', 'formulaire', 'tel'], d: 'Votre agenda en ligne ou une demande' },
    postuler: { l: 'Postuler', modes: ['formulaire', 'email', 'lien'], d: 'Une offre d’emploi, de stage, d’alternance' },
    ecrire: { l: 'Écrire', modes: ['email', 'formulaire'], d: 'Une question, un renseignement' },
    whatsapp: { l: 'WhatsApp', modes: ['whatsapp'], d: 'La conversation s’ouvre sur WhatsApp' },
    itineraire: { l: 'Y aller', modes: ['adresse'], d: 'L’itinéraire jusqu’à vous' },
    inscrire: { l: 'S’inscrire', modes: ['formulaire', 'lien'], d: 'Un événement, un stage, une soirée' },
    acheter: { l: 'Acheter en ligne', modes: ['lien'], d: 'Votre boutique en ligne' }
  };
  var MODES = { lien: ['Lien internet', 'https://…'], tel: ['Téléphone', '02 33 00 00 00'], email: ['E-mail', 'contact@votre-entreprise.fr'], formulaire: ['Formulaire BE+', ''], whatsapp: ['Numéro WhatsApp', '06 00 00 00 00'], adresse: ['Adresse', '38 quai de Caligny, Cherbourg'] };
  // Activités : les 3 boutons proposés d'office (le partenaire peut en choisir d'autres)
  var ACTIVITES = [
    ['commerce', 'Commerce, boutique', ['commander', 'appeler', 'itineraire']],
    ['restauration', 'Bar, restaurant, café', ['reserver', 'commander', 'appeler']],
    ['artisan', 'Artisan, BTP', ['devis', 'appeler', 'rdv']],
    ['industrie', 'Industrie, PME', ['devis', 'postuler', 'ecrire']],
    ['services', 'Services, bureaux (banque, assurance, conseil, immobilier)', ['rdv', 'devis', 'ecrire']],
    ['sante', 'Santé, beauté, bien-être, salle de sport', ['rdv', 'reserver', 'appeler']],
    ['transport', 'Transport, VTC, taxi', ['reserver', 'appeler', 'whatsapp']],
    ['micro', 'Micro-entreprise, indépendant', ['devis', 'whatsapp', 'rdv']],
    ['association', 'Association, culture, événementiel', ['inscrire', 'reserver', 'ecrire']],
    ['autre', 'Autre activité', ['ecrire', 'appeler', 'itineraire']]
  ];
  function activiteDe(id) { return ACTIVITES.filter(function (a) { return a[0] === id; })[0] || null; }
  function devinerActivite(p) {
    var t = sansAccent([p && p.sector, p && p.name].join(' '));
    if (/bar|restau|cafe|brasserie|pizz|creperie|tabac|traiteur/.test(t)) return 'restauration';
    if (/vtc|taxi|transport|ambulan|navette/.test(t)) return 'transport';
    if (/credit|assurance|banque|immobili|courtage|conseil|comptab|avocat|notaire|agence/.test(t)) return 'services';
    if (/plomb|electric|maçon|macon|menuis|btp|batiment|couvreur|peint|artisan|charpent/.test(t)) return 'artisan';
    if (/industr|usine|chantier naval|metallur|logisti/.test(t)) return 'industrie';
    if (/sante|kine|osteo|coiff|beaute|esthet|bien-etre|salle de sport|fitness|coach/.test(t)) return 'sante';
    if (/boutique|magasin|epicerie|boulang|cave|fleur|librair|commerce|vetement|textile/.test(t)) return 'commerce';
    if (/association|club|culture|evenement/.test(t)) return 'association';
    return '';
  }
  var STATUTS = { brouillon: ['Brouillon', 'Visible par vous seul'], a_valider: ['À valider', 'En attente de l’équipe Casa Besports'], publie: ['En ligne', 'Visible par tous les visiteurs'], refuse: ['À corriger', 'Renvoyée par l’équipe : lisez la note'], retire: ['Retirée', 'N’est plus affichée'] };
  var P = { mien: undefined, compte: null, fiches: null, err: '', sql: false, user: null, enLigne: [], enLigneOk: false };
  var A_ = { list: null, comptes: null, err: '', sql: false, note: {}, q: '', pid: '', voir: 'a_valider', prevenir: {}, annonces: null };
  var root = null, toastEl = null, pushed = false, edit = null;

  function C() { return window.CasaAuth && window.CasaAuth.on ? window.CasaAuth : null; }
  function uid() { var a = C(); return a && a.user ? a.user.id : null; }
  function db(fn) { var a = C(); return a ? a.db(fn) : Promise.reject(new Error('Comptes non configurés')); }
  function sqlManque(e) { return /partenaires_|placements_en_ligne|mon_partenaire|does not exist|PGRST20[25]|42P01|42883|schema cache|Could not find/i.test(String((e && (e.message || e.code)) || e || '')); }
  function tick() { try { if (window.CasaSite) window.CasaSite.setState({ cbpTick: Date.now() }); } catch (e) {} }
  function partenaires() { return (Array.isArray(window.CASA_PARTENAIRES) ? window.CASA_PARTENAIRES : []).filter(function (p) { return p && p.id && p.name; }); }
  function partenaire(id) { return partenaires().filter(function (p) { return p.id === id; })[0] || null; }
  function nomPart(id) { var p = partenaire(id); return p ? p.name : id; }
  function typeLabel(t) { return (TYPES.filter(function (x) { return x[0] === t; })[0] || TYPES[0])[1]; }
  function sansAccent(v) { return String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  function jour(d) { if (!d) return ''; var x = new Date(String(d).length === 10 ? d + 'T12:00:00' : d); return x.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); }
  function periode(f) { return f.debut && f.fin ? 'Du ' + jour(f.debut) + ' au ' + jour(f.fin) : f.debut ? 'À partir du ' + jour(f.debut) : f.fin ? 'Jusqu’au ' + jour(f.fin) : ''; }
  function euros(v) { return v == null || v === '' ? '' : Number(v).toLocaleString('fr-FR', { minimumFractionDigits: Number(v) % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' €'; }

  function E(tag, props) {
    var e = document.createElement(tag); props = props || {};
    Object.keys(props).forEach(function (k) {
      var v = props[k]; if (v == null || v === false) return;
      if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (k === 'text') e.textContent = v; else if (k === 'value') e.value = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2).toLowerCase(), v); else e.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) add(e, arguments[i]);
    return e;
  }
  function add(e, c) { if (c == null || c === false) return; if (Array.isArray(c)) { c.forEach(function (x) { add(e, x); }); return; } e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c))); }
  function toast(msg, bad) { if (!toastEl) return; toastEl.textContent = msg; toastEl.className = 'cba-toast on' + (bad ? ' bad' : ''); clearTimeout(toastEl._t); toastEl._t = setTimeout(function () { toastEl.className = 'cba-toast'; }, 3800); }

  // ================= Données du partenaire connecté =================
  function chargerMoi() {
    var u = uid();
    if (u !== P.user) { P.user = u; P.mien = undefined; P.compte = null; P.fiches = null; P.err = ''; }
    if (!u) { P.mien = null; tick(); return Promise.resolve(null); }
    return db(function (c) { return c.from('partenaires_comptes').select('*').eq('user_id', u).maybeSingle(); }).then(function (r) {
      P.sql = false; P.compte = r || null; P.mien = r ? r.partenaire_id : null; tick(); if (root) render(); return P.mien;
    }, function (e) { P.mien = null; if (sqlManque(e)) P.sql = true; tick(); if (root) render(); return null; });
  }
  function chargerFiches() {
    if (!P.mien) return Promise.resolve();
    return db(function (c) { return c.from('partenaires_placements').select('*').eq('partenaire_id', P.mien).order('modifie_le', { ascending: false }).limit(200); })
      .then(function (r) { P.fiches = r || []; P.err = ''; render(); }, function (e) { P.fiches = []; P.err = (e && e.message) || 'Erreur'; render(); });
  }
  // Fiches publiées, pour tous les visiteurs (page Partenaires, fiche partenaire, récompenses)
  // Demandes reçues par les boutons « Formulaire BE+ » (supabase/partenaires-actions.sql)
  function chargerDemandes() {
    if (!P.mien) return;
    P.demandes = P.demandes || null;
    db(function (c) { return c.from('partenaires_demandes').select('*').eq('partenaire_id', P.mien).order('recu_le', { ascending: false }).limit(300); })
      .then(function (r) { P.demandes = r || []; P.demErr = ''; render(); }, function (e) { P.demandes = []; P.demErr = sqlManque(e) ? 'bientot' : ((e && e.message) || 'Erreur'); render(); });
  }
  var DETAILS = { commande: 'Commande', quand: 'Pour quand', date: 'Date', heure: 'Heure', personnes: 'Personnes', creneau: 'Créneau', projet: 'Projet', ville: 'Commune', poste: 'Poste visé', cv: 'CV', jours: 'Jours d’appel', creneaux: 'Créneaux d’appel', rdv: 'Rendez-vous', origine: 'Arrivée par' };
  function vueDemandes() {
    var l = P.demandes;
    var out = [E('p', { class: 'cba-sub' }, 'Les commandes, réservations, demandes de devis, fiches de contact (candidatures, rendez-vous) envoyées depuis vos boutons « Formulaire BE+ », votre QR code ou votre lien. Rappelez la personne sur le créneau choisi, puis marquez la demande comme traitée. Votre QR code se trouve sous chaque fiche en ligne (« QR code et lien »).')];
    if (l === null || l === undefined) return out.concat(E('p', {}, 'Chargement…'));
    if (P.demErr === 'bientot') return out.concat(E('div', { class: 'cba-note' }, 'La réception des demandes ouvre très bientôt. Vos boutons « Appeler », « WhatsApp », « E-mail » et vos liens fonctionnent déjà.'));
    if (P.demErr) return out.concat(E('div', { class: 'cba-note' }, 'Vos demandes n’ont pas pu être chargées : ' + P.demErr), E('button', { type: 'button', class: 'cba-btn', onclick: chargerDemandes }, 'Réessayer'));
    out.push(E('div', { class: 'cba-row', style: 'margin:0 0 1rem' }, E('button', { type: 'button', class: 'cba-btn sm', style: 'margin-left:auto', onclick: chargerDemandes }, 'Actualiser')));
    if (!l.length) return out.concat(E('div', { class: 'cba-card', style: 'padding:1rem' }, E('strong', {}, 'Aucune demande pour le moment'), E('p', { style: 'margin:.4rem 0 0' }, 'Ajoutez un bouton « Formulaire BE+ » (Commander, Réserver, Demander un devis, Postuler…) à l’une de vos fiches : les demandes arriveront ici.')));
    return out.concat(l.map(function (d) { return carteDemande(d, false); }));
  }
  function carteDemande(d, admin, h) {
    var det = d.details && typeof d.details === 'object' ? d.details : {};
    var quand = new Date(d.recu_le);
    var classer = function (st) {
      var go = admin ? h.db : db;
      go(function (c) { return c.from('partenaires_demandes').update({ statut: st, traite_le: st === 'traitee' ? new Date().toISOString() : null }).eq('id', d.id); })
        .then(function () { d.statut = st; if (admin) h.render(); else render(); }, function (e) { (admin ? h.toast : toast)((e && e.message) || 'Erreur', true); });
    };
    var attrs = { class: 'cbp-dmd' + (d.statut === 'nouvelle' ? ' neuf' : '') };
    if (admin && h && h.pickAttrs) attrs = h.pickAttrs(attrs, 'demande partenaire', d.id, d.nom || d.fiche);
    return E('div', attrs,
      E('div', { class: 'cbp-dmd-h' },
        E('span', { class: 'cbp-act pri' }, LIB_DEM[d.action] || d.action),
        d.statut === 'nouvelle' ? E('span', { class: 'cbp-st a_valider' }, 'Nouvelle') : E('span', { class: 'cbp-st publie' }, 'Traitée'),
        d.abonne ? E('span', { class: 'cbp-st' }, 'Abonné BE+') : null,
        E('span', { class: 'cbp-aide', style: 'margin:0 0 0 auto' }, quand.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) + ' à ' + quand.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }))),
      E('div', { class: 'cbp-dmd-t' }, d.nom, admin ? E('span', { class: 'cbp-aide', style: 'margin:0 0 0 .4rem;display:inline' }, 'pour ' + nomPart(d.partenaire_id)) : null),
      d.fiche ? E('div', { class: 'cbp-aide', style: 'margin:0 0 .3rem' }, 'Fiche : ' + d.fiche) : null,
      Object.keys(det).length ? E('dl', { class: 'cbp-dmd-dl' }, Object.keys(det).map(function (k) { return [E('dt', {}, DETAILS[k] || k), E('dd', {}, k === 'date' && /^\d{4}-\d\d-\d\d$/.test(det[k]) ? jour(det[k]) : k === 'cv' && /^https?:\/\//i.test(det[k]) ? E('a', { href: det[k], target: '_blank', rel: 'noopener' }, 'Ouvrir le CV ↗') : String(det[k]))]; })) : null,
      d.message ? E('p', { class: 'cbp-p', style: 'margin:.3rem 0' }, d.message) : null,
      E('div', { class: 'cba-row', style: 'gap:.4rem;flex-wrap:wrap;margin-top:.5rem' },
        d.telephone ? E('a', { class: 'cba-btn sm pri', href: 'tel:' + telNet(d.telephone) }, 'Appeler ' + d.telephone) : null,
        d.email ? E('a', { class: 'cba-btn sm' + (d.telephone ? '' : ' pri'), href: 'mailto:' + d.email + '?subject=' + encodeURIComponent((LIB_DEM[d.action] || 'Votre demande') + ' · ' + (d.fiche || nomPart(d.partenaire_id))) }, 'Répondre par e-mail') : null,
        d.statut === 'nouvelle' ? E('button', { type: 'button', class: 'cba-btn sm', style: 'margin-left:auto', onclick: function () { classer('traitee'); } }, '✓ Marquer comme traitée')
          : E('button', { type: 'button', class: 'cba-btn sm', style: 'margin-left:auto', onclick: function () { classer('nouvelle'); } }, 'Remettre à traiter')));
  }
  function chargerEnLigne() {
    var a = C(); if (!a) return;
    a.db(function (c) { return c.rpc('placements_en_ligne'); }).then(function (r) { P.enLigne = r || []; P.enLigneOk = true; window.CASA_PLACEMENTS = P.enLigne; tick(); }, function () { P.enLigne = []; P.enLigneOk = true; });
  }
  var vus = {};
  function stat(id, quoi) { if (!id || (quoi === 'vue' && vus[id])) return; if (quoi === 'vue') vus[id] = 1; var a = C(); if (a) a.db(function (c) { return c.rpc('placement_stat', { p_id: id, p_quoi: quoi }); }).catch(function () {}); }

  // ================= Photo : redimensionnée (1600 px) puis déposée dans le dossier du partenaire =================
  function reduire(file) {
    return new Promise(function (ok, ko) {
      if (!/^image\//.test(file.type || '')) { ko(new Error('Choisissez une image (JPEG, PNG, WebP).')); return; }
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var m = 1600, w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, m / Math.max(w, h));
        var cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
        var x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(img, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url);
        cv.toBlob(function (b) { if (b) ok(b); else ko(new Error('Image illisible')); }, 'image/jpeg', 0.86);
      };
      img.onerror = function () { URL.revokeObjectURL(url); ko(new Error('Image illisible')); };
      img.src = url;
    });
  }
  function envoyerPhoto(file, pid) {
    return reduire(file).then(function (b) { return C().uploadImage(b, 'partenaires-espace/' + pid + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 7) + '.jpg'); });
  }

  // ================= Boutons d'action : nettoyage, adresse de chaque bouton =================
  function actionsValides(a) {
    return (Array.isArray(a) ? a : []).filter(function (b) { return b && ACTIONS[b.t] && MODES[b.m] && (b.m === 'formulaire' || String(b.v || '').trim()); }).slice(0, 3);
  }
  function telNet(v) { var t = String(v || '').replace(/[^\d+]/g, ''); if (/^0\d{9}$/.test(t)) t = '+33' + t.slice(1); return t; }
  function telOk(v) { return /^\+?\d{9,15}$/.test(telNet(v)); }
  function mailOk(v) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(v || '').trim()); }
  // Adresse cliquable d'un bouton (null = formulaire BE+)
  function hrefAction(b, f, pid) {
    var v = String(b.v || '').trim();
    if (b.m === 'tel') return 'tel:' + telNet(v);
    if (b.m === 'whatsapp') return 'https://wa.me/' + telNet(v).replace(/^\+/, '') + '?text=' + encodeURIComponent('Bonjour, je vous contacte depuis BE+ (Casa Besports) au sujet de « ' + (f.titre || '') + ' ».');
    if (b.m === 'email') return 'mailto:' + v + '?subject=' + encodeURIComponent((b.l || ACTIONS[b.t].l) + ' · ' + (f.titre || '') + ' (via BE+)');
    if (b.m === 'adresse') return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(v);
    if (b.m === 'lien') return typeof cbPartnerLink === 'function' ? cbPartnerLink(v, pid, 'fiche-' + b.t) : v;
    return null;
  }
  // Vérifie les boutons avant l'enregistrement : renvoie un message d'erreur ou ''
  function verifierActions(l) {
    for (var i = 0; i < l.length; i++) {
      var b = l[i], v = String(b.v || '').trim(), nom = '« ' + (b.l || ACTIONS[b.t].l) + ' »';
      if (b.m === 'formulaire') continue;
      if (!v) return 'Complétez le bouton ' + nom + ' (' + MODES[b.m][0].toLowerCase() + ')';
      if ((b.m === 'tel' || b.m === 'whatsapp') && !telOk(v)) return 'Le numéro du bouton ' + nom + ' semble incorrect';
      if (b.m === 'email' && !mailOk(v)) return 'L’e-mail du bouton ' + nom + ' semble incorrect';
      if (b.m === 'lien') { if (!/^https:\/\//i.test(v)) { if (/^[\w.-]+\.[a-z]{2,}/i.test(v)) b.v = 'https://' + v; else return 'Le lien du bouton ' + nom + ' doit commencer par https://'; } }
    }
    return '';
  }

  // ================= Le formulaire BE+ (sur le site, pour l'abonné ou le visiteur) =================
  var CHAMPS = {
    commander: [['commande', 'Votre commande', 'area', 'Ex. : 2 menus d’avant-match, 1 maillot taille M…', true], ['quand', 'Pour quand ?', 'text', 'Ex. : samedi vers 18 h, à emporter']],
    reserver: [['date', 'Date', 'date', '', true], ['heure', 'Heure', 'time', ''], ['personnes', 'Nombre de personnes', 'number', '2']],
    rdv: [['date', 'Date souhaitée', 'date', ''], ['creneau', 'Créneau', 'select', ['Peu importe', 'Matin', 'Midi', 'Après-midi', 'Soir']]],
    devis: [['projet', 'Votre projet', 'area', 'Décrivez votre besoin : quoi, combien, quand…', true], ['ville', 'Commune', 'text', 'Ex. : Cherbourg-en-Cotentin']],
    postuler: [['poste', 'Poste ou offre visée', 'text', 'Ex. : serveur ou serveuse en extra', true], ['cv', 'Lien vers votre CV ou LinkedIn (facultatif)', 'url', 'https://…']],
    inscrire: [['personnes', 'Nombre de personnes', 'number', '1']],
    ecrire: []
  };
  var TITRES_DEM = { commander: 'Votre commande', reserver: 'Votre réservation', rdv: 'Votre demande de rendez-vous', devis: 'Votre demande de devis', postuler: 'Votre candidature', inscrire: 'Votre inscription', ecrire: 'Votre message' };
  var LIB_DEM = { commander: 'Commande', reserver: 'Réservation', rdv: 'Rendez-vous', devis: 'Devis', postuler: 'Candidature', inscrire: 'Inscription', ecrire: 'Message', appeler: 'Appel', whatsapp: 'WhatsApp', itineraire: 'Itinéraire', acheter: 'Achat' };
  function ouvrirDemande(f, b, origine) {
    if (CONTACT[b.t]) return ouvrirContact(f, b, origine);
    css();
    var a = C(), u = a && a.user || {}, pnom = nomPart(f.partenaire_id), vals = {};
    var fond = E('div', { class: 'cbp-dem-fond', role: 'dialog', 'aria-modal': 'true', 'aria-label': (b.l || ACTIONS[b.t].l) + ' · ' + pnom });
    var fermerD = function () { fond.remove(); document.removeEventListener('keydown', esc); };
    var esc = function (e) { if (e.key === 'Escape') fermerD(); };
    document.addEventListener('keydown', esc);
    fond.addEventListener('click', function (e) { if (e.target === fond) fermerD(); });
    var inp = function (k, type, ph, val) {
      var el = type === 'area' ? E('textarea', { class: 'cbp-dem-in', rows: '3', maxlength: '1500', placeholder: ph || '' })
        : type === 'select' ? E('select', { class: 'cbp-dem-in' }, ph.map(function (o) { return E('option', { value: o }, o); }))
        : E('input', { class: 'cbp-dem-in', type: type, placeholder: ph || '', maxlength: type === 'url' ? '300' : '120', min: type === 'number' ? '1' : (type === 'date' ? new Date().toISOString().slice(0, 10) : null), max: type === 'number' ? '500' : null });
      if (val) el.value = val;
      vals[k] = el; return el;
    };
    var lab = function (t, el, oblig) { return E('label', { class: 'cbp-dem-l' }, E('span', {}, t + (oblig ? ' *' : '')), el); };
    var extra = (CHAMPS[b.t] || []).map(function (c) { return lab(c[1], inp(c[0], c[2], c[3]), c[4]); });
    var ok = E('input', { type: 'checkbox' });
    var msgEl = E('p', { class: 'cbp-dem-err', role: 'alert' });
    var btn = E('button', { type: 'submit', class: 'cbp-dem-go' }, 'Envoyer à ' + pnom);
    var form = E('form', { class: 'cbp-dem', novalidate: 'novalidate' },
      E('button', { type: 'button', class: 'cbp-dem-x', 'aria-label': 'Fermer', onclick: fermerD }, '✕'),
      E('div', { class: 'cbp-dem-k' }, pnom + ' · ' + (f.titre || '')),
      E('h2', { class: 'cbp-dem-h' }, TITRES_DEM[b.t] || (b.l || ACTIONS[b.t].l)),
      f.avantage ? E('div', { class: 'cbp-av', style: 'margin:0 0 .6rem' }, E('span', {}, 'Avantage BE+'), ' ', f.avantage) : null,
      extra,
      lab('Votre nom', inp('nom', 'text', 'Prénom et nom', u.name || ''), true),
      E('div', { class: 'cbp-dem-2' }, lab('Téléphone', inp('telephone', 'tel', '06 00 00 00 00', u.phone || '')), lab('E-mail', inp('email', 'email', 'vous@exemple.fr', u.email || ''))),
      lab(b.t === 'postuler' ? 'Quelques mots sur vous' : 'Message (facultatif)', inp('message', 'area', b.t === 'postuler' ? 'Votre expérience, vos disponibilités…' : 'Une précision, une question…')),
      E('label', { class: 'cbp-dem-ok' }, ok, E('span', {}, 'J’accepte que mes coordonnées soient transmises à ' + pnom + ' pour répondre à ma demande. Elles ne servent à rien d’autre.')),
      msgEl, btn,
      E('p', { class: 'cbp-dem-pied' }, pnom + ' reçoit votre demande et vous répond directement. Casa Besports en garde une copie pour s’assurer qu’elle a bien été traitée.'));
    form.addEventListener('submit', function (e) {
      e.preventDefault(); msgEl.textContent = '';
      var v = function (k) { return vals[k] ? String(vals[k].value || '').trim() : ''; };
      var manque = (CHAMPS[b.t] || []).filter(function (c) { return c[4] && !v(c[0]); })[0];
      if (manque) { msgEl.textContent = 'Complétez : ' + manque[1].toLowerCase(); vals[manque[0]].focus(); return; }
      if (!v('nom')) { msgEl.textContent = 'Indiquez votre nom'; vals.nom.focus(); return; }
      if (!v('telephone') && !v('email')) { msgEl.textContent = 'Indiquez un téléphone ou un e-mail pour qu’on puisse vous répondre'; vals.telephone.focus(); return; }
      if (v('email') && !mailOk(v('email'))) { msgEl.textContent = 'L’adresse e-mail semble incorrecte'; vals.email.focus(); return; }
      if (v('telephone') && !/^[0-9 +().-]{6,40}$/.test(v('telephone'))) { msgEl.textContent = 'Le numéro de téléphone semble incorrect'; vals.telephone.focus(); return; }
      if (!ok.checked) { msgEl.textContent = 'Cochez la case pour accepter la transmission de vos coordonnées'; return; }
      var det = {}; (CHAMPS[b.t] || []).forEach(function (c) { if (v(c[0])) det[c[0]] = v(c[0]).slice(0, 600); });
      var cli = C();
      if (!cli) { msgEl.textContent = 'L’envoi n’est pas encore possible sur ce site. Contactez directement ' + pnom + '.'; return; }
      btn.disabled = true; btn.textContent = 'Envoi…';
      cli.db(function (c) { return c.rpc('partenaire_demande', { p_placement: f.id, p_action: b.t, p_nom: v('nom'), p_telephone: v('telephone') || null, p_email: v('email') || null, p_message: v('message') || null, p_details: Object.keys(det).length ? det : null }); })
        .then(function () {
          form.textContent = '';
          add(form, [E('button', { type: 'button', class: 'cbp-dem-x', 'aria-label': 'Fermer', onclick: fermerD }, '✕'),
            E('div', { class: 'cbp-dem-k' }, pnom), E('h2', { class: 'cbp-dem-h' }, 'C’est envoyé'),
            E('p', {}, pnom + ' a bien reçu votre demande et vous répond ' + (v('telephone') && v('email') ? 'par téléphone ou par e-mail.' : v('telephone') ? 'par téléphone.' : 'par e-mail.')),
            f.avantage ? E('p', {}, 'Pensez à rappeler votre avantage BE+ : ' + f.avantage) : null,
            E('button', { type: 'button', class: 'cbp-dem-go', onclick: fermerD }, 'Fermer')]);
        }, function (er) { btn.disabled = false; btn.textContent = 'Envoyer à ' + pnom; msgEl.textContent = /partenaire_demande|Could not find|42883|PGRST20/.test(String(er && er.message)) ? 'L’envoi par formulaire ouvre très bientôt. En attendant, contactez directement ' + pnom + '.' : ((er && er.message) || 'Envoi impossible'); });
    });
    add(fond, form); document.body.appendChild(fond);
    setTimeout(function () { var x = form.querySelector('input,textarea,select'); if (x) x.focus(); }, 30);
  }

  // ================= Fiche de contact BE+ (Postuler, Prendre rendez-vous) =================
  // Coordonnées, jours et créneaux pour être rappelé, rendez-vous en face à face ou à distance.
  // La fiche part dans l'espace du partenaire (onglet « Mes demandes ») ; l'administrateur voit tout.
  // Ouverte depuis le bouton d'une fiche, ou par le QR code / le lien (?contact=ID&b=postuler&o=qr|lien).
  var CONTACT = { postuler: 1, rdv: 1 };
  var JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
  var CRENEAUX = ['8 h – 10 h', '10 h – 12 h', '12 h – 14 h', '14 h – 17 h', '17 h – 19 h'];
  var RDV = [['face', 'En face à face', 'Sur place, chez le partenaire'], ['distance', 'À distance', 'En visio ou par téléphone'], ['non', 'Pas besoin pour l’instant', 'Un premier appel suffit']];
  // Adresse du QR code et du lien : celle du site réellement ouvert (casabesports.pages.dev aujourd'hui, casabesports.fr une fois le domaine branché).
  // Pas cbSiteUrl() : il peut renvoyer casabesports.fr, où l'ancien site est encore en ligne.
  function siteUrl() { try { if (/^https:$/.test(location.protocol) && !/^(localhost|127\.)/.test(location.hostname)) return location.origin + '/'; } catch (e) {} return 'https://casabesports.pages.dev/'; }
  // « Postuler » ouvre toujours la fiche de contact BE+ (le lien ou l'e-mail du partenaire est proposé dedans)
  function versFiche(b) { return b.m === 'formulaire' || b.t === 'postuler'; }
  function lienContact(f, t, o) { return siteUrl() + '?contact=' + f.id + '&b=' + (t || 'postuler') + (o ? '&o=' + o : ''); }
  function mobileOk(v) { var t = String(v || '').replace(/[\s.\-()]/g, ''); return /^(?:\+33|0033|0)[67]\d{8}$/.test(t) || /^\+(?!33)\d{8,15}$/.test(t); }
  function dire(m) { if (window.CasaSite && window.CasaSite.say) window.CasaSite.say(m); else alert(m); }
  function ouvrirContact(f, b, origine) {
    css();
    var a = C(), u = a && a.user || {}, pnom = nomPart(f.partenaire_id), vals = {}, choix = { jours: [], creneaux: [], rdv: b.t === 'rdv' ? 'face' : '' };
    var noms = String(u.name || '').trim().split(/\s+/);
    var fond = E('div', { class: 'cbp-dem-fond', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Fiche de contact · ' + pnom });
    var fermerD = function () { fond.remove(); document.removeEventListener('keydown', esc); };
    var esc = function (e) { if (e.key === 'Escape') fermerD(); };
    document.addEventListener('keydown', esc);
    fond.addEventListener('click', function (e) { if (e.target === fond) fermerD(); });
    var inp = function (k, type, ph, val, max) {
      var el = type === 'area' ? E('textarea', { class: 'cbp-dem-in', rows: '3', maxlength: '1500', placeholder: ph || '' })
        : E('input', { class: 'cbp-dem-in', type: type, placeholder: ph || '', maxlength: max || (type === 'url' ? '300' : '120'), min: type === 'date' ? new Date().toISOString().slice(0, 10) : null,
          autocomplete: { prenom: 'given-name', nom: 'family-name', telephone: 'tel', email: 'email', ville: 'address-level2' }[k] || null, inputmode: k === 'telephone' ? 'tel' : null });
      if (val) el.value = val;
      vals[k] = el; return el;
    };
    var lab = function (t, el, oblig, cls) { return E('label', { class: 'cbp-dem-l' + (cls ? ' ' + cls : '') }, E('span', {}, t + (oblig ? ' *' : '')), el); };
    var puces = function (cle, liste) {
      return E('div', { class: 'cbp-ct-puces', role: 'group', 'aria-label': cle === 'jours' ? 'Jours' : 'Créneaux' }, liste.map(function (x) {
        var bt = E('button', { type: 'button', class: 'cbp-ct-puce', 'aria-pressed': 'false', onclick: function () {
          var l = choix[cle], i = l.indexOf(x); if (i >= 0) l.splice(i, 1); else l.push(x);
          bt.setAttribute('aria-pressed', String(l.indexOf(x) >= 0));
        } }, x);
        return bt;
      }));
    };
    var blocDate = E('div', { class: 'cbp-ct-date' }, lab('Date souhaitée (facultatif)', inp('date', 'date', '')));
    var options = RDV.filter(function (r) { return b.t !== 'rdv' || r[0] !== 'non'; });
    var rdvBox = E('div', { class: 'cbp-ct-rdv', role: 'radiogroup', 'aria-label': 'Rendez-vous' });
    var majRdv = function () {
      [].forEach.call(rdvBox.children, function (x) { x.setAttribute('aria-checked', String(x.getAttribute('data-v') === choix.rdv)); });
      blocDate.style.display = choix.rdv && choix.rdv !== 'non' ? '' : 'none';
    };
    options.forEach(function (r) {
      add(rdvBox, E('button', { type: 'button', role: 'radio', class: 'cbp-ct-opt', 'data-v': r[0], 'aria-checked': 'false', onclick: function () { choix.rdv = r[0]; majRdv(); } },
        E('b', {}, r[1]), E('small', {}, r[0] === 'face' ? 'Sur place, chez ' + pnom : r[2])));
    });
    majRdv();
    var sec = function (n, titre, aide) { return E('div', { class: 'cbp-ct-sec' }, E('span', { class: 'cbp-ct-n' }, n), E('span', { class: 'cbp-ct-st' }, titre), aide ? E('small', {}, aide) : null); };
    var ok = E('input', { type: 'checkbox' });
    var msgEl = E('p', { class: 'cbp-dem-err', role: 'alert' });
    var btn = E('button', { type: 'submit', class: 'cbp-dem-go' }, 'Envoyer ma fiche à ' + pnom);
    var form = E('form', { class: 'cbp-dem cbp-ct', novalidate: 'novalidate' },
      E('button', { type: 'button', class: 'cbp-dem-x', 'aria-label': 'Fermer', onclick: fermerD }, '✕'),
      E('div', { class: 'cbp-dem-k' }, 'Fiche de contact BE+'),
      E('h2', { class: 'cbp-dem-h' }, b.t === 'postuler' ? 'Postuler' : (b.l || ACTIONS[b.t].l)),
      E('dl', { class: 'cbp-ct-recap' },
        E('dt', {}, 'Partenaire'), E('dd', {}, pnom),
        E('dt', {}, 'Partenariat'), E('dd', {}, f.titre || typeLabel(f.type)),
        f.avantage ? [E('dt', {}, 'Avantage BE+'), E('dd', {}, f.avantage)] : null),
      sec('1', 'Vos coordonnées'),
      E('div', { class: 'cbp-dem-2' }, lab('Prénom', inp('prenom', 'text', 'Prénom', noms.length > 1 ? noms[0] : (u.name || '')), true), lab('Nom', inp('nom', 'text', 'Nom', noms.length > 1 ? noms.slice(1).join(' ') : ''), true)),
      E('div', { class: 'cbp-dem-2' }, lab('Téléphone portable', inp('telephone', 'tel', '06 00 00 00 00', u.phone || '', '40'), true), lab('E-mail', inp('email', 'email', 'vous@exemple.fr', u.email || '', '200'), true)),
      E('div', { class: 'cbp-dem-2' }, lab('Commune', inp('ville', 'text', 'Ex. : Cherbourg-en-Cotentin')),
        b.t === 'postuler' ? lab('Poste visé', inp('poste', 'text', 'Le poste ou la formation', f.titre || '')) : E('span', {})),
      b.t === 'postuler' ? lab('Lien vers votre CV ou LinkedIn (facultatif)', inp('cv', 'url', 'https://…')) : null,
      sec('2', 'Quand vous appeler ?', 'Touchez un ou plusieurs jours, puis vos créneaux.'),
      E('div', { class: 'cbp-ct-l' }, 'Jours'), puces('jours', JOURS),
      E('div', { class: 'cbp-ct-l' }, 'Créneaux'), puces('creneaux', CRENEAUX),
      sec('3', b.t === 'rdv' ? 'Votre rendez-vous' : 'Un rendez-vous si besoin ?'),
      rdvBox, blocDate,
      lab(b.t === 'postuler' ? 'Quelques mots sur vous (facultatif)' : 'Votre demande (facultatif)', inp('message', 'area', b.t === 'postuler' ? 'Votre expérience, vos disponibilités…' : 'L’objet du rendez-vous, une question…')),
      E('label', { class: 'cbp-dem-ok' }, ok, E('span', {}, 'J’accepte que ma fiche soit transmise à ' + pnom + ' pour me recontacter. Elle ne sert à rien d’autre.')),
      msgEl, btn,
      b.m !== 'formulaire' && String(b.v || '').trim() ? E('p', { class: 'cbp-ct-ext' }, 'Vous préférez ' + (b.m === 'email' ? 'écrire' : 'passer par le site de ' + pnom) + ' ? ', E('a', { href: hrefAction(b, f, f.partenaire_id), target: b.m === 'lien' ? '_blank' : '_self', rel: 'noopener' }, b.m === 'email' ? 'Envoyer un e-mail' : 'Postuler sur leur site ↗')) : null,
      E('p', { class: 'cbp-dem-pied' }, pnom + ' reçoit votre fiche dans son espace partenaire et vous rappelle sur le créneau choisi. Casa Besports en garde une copie pour s’assurer qu’elle a bien été traitée.'));
    form.addEventListener('submit', function (e) {
      e.preventDefault(); msgEl.textContent = '';
      var v = function (k) { return vals[k] ? String(vals[k].value || '').trim() : ''; };
      var err = function (m, k) { msgEl.textContent = m; if (k && vals[k]) vals[k].focus(); };
      if (!v('prenom')) return err('Indiquez votre prénom', 'prenom');
      if (!v('nom')) return err('Indiquez votre nom', 'nom');
      if (!v('telephone')) return err('Indiquez votre numéro de portable', 'telephone');
      if (!mobileOk(v('telephone'))) return err('Le numéro de portable semble incorrect (06 ou 07…)', 'telephone');
      if (!v('email')) return err('Indiquez votre e-mail', 'email');
      if (!mailOk(v('email'))) return err('L’adresse e-mail semble incorrecte', 'email');
      if (v('cv') && !/^https?:\/\/\S+$/i.test(v('cv'))) return err('Le lien du CV doit commencer par https://', 'cv');
      if (b.t === 'rdv' && !choix.rdv) return err('Choisissez : en face à face ou à distance');
      if (!ok.checked) return err('Cochez la case pour accepter la transmission de votre fiche');
      var lib = RDV.filter(function (r) { return r[0] === choix.rdv; })[0];
      var det = {};
      if (v('poste')) det.poste = v('poste').slice(0, 200);
      if (v('ville')) det.ville = v('ville').slice(0, 120);
      if (v('cv')) det.cv = v('cv').slice(0, 300);
      det.jours = choix.jours.length ? JOURS.filter(function (j) { return choix.jours.indexOf(j) >= 0; }).join(', ') : 'Peu importe';
      det.creneaux = choix.creneaux.length ? CRENEAUX.filter(function (c) { return choix.creneaux.indexOf(c) >= 0; }).join(', ') : 'Peu importe';
      if (lib) det.rdv = lib[0] === 'face' ? 'En face à face' : lib[0] === 'distance' ? 'À distance (visio ou téléphone)' : 'Pas besoin pour l’instant';
      if (lib && lib[0] !== 'non' && v('date')) det.date = v('date');
      if (origine) det.origine = origine;
      var nomComplet = (v('prenom') + ' ' + v('nom')).slice(0, 120);
      var cli = C();
      if (!cli) return err('L’envoi n’est pas encore possible sur ce site. Contactez directement ' + pnom + '.');
      btn.disabled = true; btn.textContent = 'Envoi…';
      cli.db(function (c) { return c.rpc('partenaire_demande', { p_placement: f.id, p_action: b.t, p_nom: nomComplet, p_telephone: v('telephone'), p_email: v('email'), p_message: v('message') || null, p_details: det }); })
        .then(function () {
          form.textContent = '';
          add(form, [E('button', { type: 'button', class: 'cbp-dem-x', 'aria-label': 'Fermer', onclick: fermerD }, '✕'),
            E('div', { class: 'cbp-dem-k' }, 'Fiche de contact BE+ · ' + pnom), E('h2', { class: 'cbp-dem-h' }, 'C’est envoyé'),
            E('p', {}, pnom + ' a bien reçu votre fiche et vous rappelle au ' + v('telephone') + ([det.jours, det.creneaux].filter(function (x) { return x !== 'Peu importe'; }).length ? ' : ' + [det.jours.toLowerCase(), det.creneaux].filter(function (x) { return x !== 'peu importe' && x !== 'Peu importe'; }).join(' · ') : '') + '.'),
            det.rdv && lib[0] !== 'non' ? E('p', {}, 'Rendez-vous souhaité : ' + det.rdv.toLowerCase() + (det.date ? ', le ' + jour(det.date) : '') + '.') : null,
            f.avantage ? E('p', {}, 'Pensez à rappeler votre avantage BE+ : ' + f.avantage) : null,
            E('button', { type: 'button', class: 'cbp-dem-go', onclick: fermerD }, 'Fermer')]);
        }, function (er) { btn.disabled = false; btn.textContent = 'Envoyer ma fiche à ' + pnom; msgEl.textContent = /partenaire_demande|Could not find|42883|PGRST20|accepte pas de demande/.test(String(er && er.message)) ? 'L’envoi par formulaire ouvre très bientôt. En attendant, contactez directement ' + pnom + '.' : ((er && er.message) || 'Envoi impossible'); });
    });
    add(fond, form); document.body.appendChild(fond);
    setTimeout(function () { var x = form.querySelector('input'); if (x && !x.value) x.focus(); }, 30);
  }

  // Ouverture par le QR code ou le lien partagé : /?contact=ID&b=postuler&o=qr
  function depuisLienContact() {
    var q; try { q = new URLSearchParams(location.search); } catch (e) { return; }
    var id = q.get('contact'); if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return;
    var t = q.get('b') || 'postuler', o = q.get('o');
    window.CB_LIEN_DIRECT = 'contact';   // l'accueil de bienvenue (js/bienvenue.js) ne s'ouvre pas sur ce lien
    try { ['contact', 'b', 'o'].forEach(function (k) { q.delete(k); }); history.replaceState(history.state, '', location.pathname + (q.toString() ? '?' + q.toString() : '') + location.hash); } catch (e) {}
    var n = 0;
    (function attendre() {
      var f = (P.enLigne || []).filter(function (x) { return x.id === id; })[0];
      if ((!f && !P.enLigneOk) || !partenaires().length) { if (n++ < 80) { setTimeout(attendre, 250); return; } }
      if (!f) { dire('Cette offre n’est plus en ligne. Retrouvez les offres du moment sur la page Partenaires.'); return; }
      var l = actionsValides(f.actions).filter(versFiche);
      var b = l.filter(function (x) { return x.t === t; })[0] || l[0];
      if (!b) { dire('Cette fiche de contact n’est plus disponible. Contactez directement ' + nomPart(f.partenaire_id) + '.'); return; }
      stat(f.id, 'clic');
      if (window.CasaBilan) window.CasaBilan.compter(f.partenaire_id, 'action', b.t, true);
      ouvrirDemande(f, b, o === 'qr' ? 'QR code' : o === 'lien' ? 'Lien partagé' : 'Lien direct');
    })();
  }

  // ================= QR code et lien de la fiche de contact (espace partenaire et administrateur) =================
  function qrModules(txt) { if (!window.qrcode) return null; var q = window.qrcode(0, 'M'); q.addData(txt); q.make(); return q; }
  function qrSvg(txt) {
    var q = qrModules(txt); if (!q) return E('p', {}, txt);
    var n = q.getModuleCount(), d = '';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + (c + 4) + ' ' + (r + 4) + 'h1v1h-1z';
    var ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), bg = document.createElementNS(ns, 'rect'), p = document.createElementNS(ns, 'path');
    svg.setAttribute('viewBox', '0 0 ' + (n + 8) + ' ' + (n + 8)); svg.setAttribute('shape-rendering', 'crispEdges'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'QR code vers la fiche de contact');
    bg.setAttribute('width', n + 8); bg.setAttribute('height', n + 8); bg.setAttribute('fill', '#fff'); p.setAttribute('d', d); p.setAttribute('fill', '#10283a');
    svg.appendChild(bg); svg.appendChild(p); return svg;
  }
  function dessinerQR(ctx, txt, x, y, taille, encre) {
    var q = qrModules(txt); if (!q) return;
    var n = q.getModuleCount(), m = taille / (n + 8);
    ctx.fillStyle = '#fff'; ctx.fillRect(x, y, taille, taille); ctx.fillStyle = encre || '#10283a';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) ctx.fillRect(Math.floor(x + (c + 4) * m), Math.floor(y + (r + 4) * m), Math.ceil(m), Math.ceil(m));
  }
  function lignes(ctx, txt, larg) {
    var mots = String(txt || '').split(/\s+/), out = [], l = '';
    mots.forEach(function (w) { var t = l ? l + ' ' + w : w; if (ctx.measureText(t).width > larg && l) { out.push(l); l = w; } else l = t; });
    if (l) out.push(l); return out;
  }
  function telecharger(cv, nom) {
    cv.toBlob(function (bl) {
      if (!bl) return;
      var u = URL.createObjectURL(bl), aEl = E('a', { href: u, download: nom });
      document.body.appendChild(aEl); aEl.click(); setTimeout(function () { URL.revokeObjectURL(u); aEl.remove(); }, 4000);
    }, 'image/png');
  }
  function nomFichier(f, b, quoi) { return (quoi + '-' + sansAccent(nomPart(f.partenaire_id) + '-' + (f.titre || b.t)).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')).slice(0, 80) + '.png'; }
  // Affiche A4 (1240 × 1754 px) à imprimer pour les panneaux en ville
  function affiche(f, b) {
    var polices = document.fonts && document.fonts.load ? Promise.all(['800 90px "League Spartan"', '600 40px "League Spartan"', '400 30px Inter'].map(function (p) { return document.fonts.load(p).catch(function () {}); })) : Promise.resolve();
    var logo = new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = 'assets/logo-be.svg'; });
    return Promise.all([polices, logo]).then(function (r) {
      var W = 1240, H = 1754, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      var x = cv.getContext('2d'), F = '"League Spartan", "Arial Black", sans-serif', nuit = '#10283a', or = '#f2b33d', pnom = nomPart(f.partenaire_id);
      x.fillStyle = nuit; x.fillRect(0, 0, W, H);
      x.fillStyle = or; x.fillRect(0, 0, W, 14);
      x.fillStyle = or; x.font = '700 30px ' + F; x.textBaseline = 'alphabetic';
      if (x.letterSpacing !== undefined) x.letterSpacing = '6px';
      x.fillText('FICHE DE CONTACT BE+', 100, 150);
      if (x.letterSpacing !== undefined) x.letterSpacing = '0px';
      x.fillStyle = '#fff'; x.font = '800 96px ' + F;
      var y = 260; lignes(x, pnom.toUpperCase(), W - 200).slice(0, 2).forEach(function (l) { x.fillText(l, 100, y); y += 100; });
      x.fillStyle = or; x.font = '600 50px ' + F;
      lignes(x, f.titre || '', W - 200).slice(0, 2).forEach(function (l) { x.fillText(l, 100, y + 6); y += 60; });
      var q = 760, qx = (W - q) / 2, qy = Math.max(y + 60, 560);
      x.fillStyle = '#fff'; x.fillRect(qx - 30, qy - 30, q + 60, q + 60);
      dessinerQR(x, lienContact(f, b.t, 'qr'), qx, qy, q);
      var y2 = qy + q + 120;
      x.fillStyle = '#fff'; x.font = '800 74px ' + F; x.textAlign = 'center';
      x.fillText(('Scannez pour ' + (b.t === 'postuler' ? 'postuler' : 'prendre rendez-vous')).toUpperCase(), W / 2, y2);
      x.fillStyle = 'rgba(255,255,255,.82)'; x.font = '400 32px Inter, system-ui, sans-serif';
      var y3 = y2 + 70; lignes(x, 'Vos coordonnées, vos créneaux pour être rappelé, un rendez-vous sur place ou à distance. ' + pnom + ' vous recontacte.', W - 260).forEach(function (l) { x.fillText(l, W / 2, y3); y3 += 46; });
      x.fillStyle = or; x.fillRect(100, H - 150, W - 200, 3);
      x.textAlign = 'left'; x.fillStyle = 'rgba(255,255,255,.75)'; x.font = '500 26px Inter, system-ui, sans-serif';
      x.fillText(siteUrl().replace(/^https?:\/\//, '').replace(/\/$/, ''), 100, H - 80);
      if (r[1]) { var lh = 64, lw = r[1].naturalWidth && r[1].naturalHeight ? lh * r[1].naturalWidth / r[1].naturalHeight : 108; x.drawImage(r[1], W - 100 - lw, H - 124, lw, lh); }
      else { x.textAlign = 'right'; x.fillStyle = '#fff'; x.font = '900 52px ' + F; x.fillText('BE+', W - 100, H - 75); }
      return cv;
    });
  }
  function qrSeul(f, b) {
    var cv = document.createElement('canvas'); cv.width = cv.height = 1200;
    dessinerQR(cv.getContext('2d'), lienContact(f, b.t, 'qr'), 0, 0, 1200, '#000');
    return cv;
  }
  function aContact(f) { return actionsValides(f.actions).some(versFiche); }
  function ouvrirQR(f, toastFn) {
    css();
    var forms = actionsValides(f.actions).filter(versFiche);
    var note = toastFn || dire;
    if (!forms.length) { note('Ajoutez d’abord un bouton « Postuler » ou « Prendre rendez-vous » en « Formulaire BE+ » à cette fiche.'); return; }
    var cur = forms.filter(function (x) { return CONTACT[x.t]; })[0] || forms[0], pnom = nomPart(f.partenaire_id);
    var fond = E('div', { class: 'cbp-dem-fond', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'QR code · ' + (f.titre || '') });
    var fermerQ = function () { fond.remove(); document.removeEventListener('keydown', esc); };
    var esc = function (e) { if (e.key === 'Escape') fermerQ(); };
    document.addEventListener('keydown', esc);
    fond.addEventListener('click', function (e) { if (e.target === fond) fermerQ(); });
    var box = E('div', { class: 'cbp-dem cbp-qr' });
    var dessiner = function () {
      box.textContent = '';
      var lien = lienContact(f, cur.t, 'lien'), champ = E('input', { class: 'cbp-dem-in', type: 'text', readonly: 'readonly', value: lien, 'aria-label': 'Lien de la fiche de contact', onfocus: function (e) { e.target.select(); } });
      var copier = function () {
        var fin = function () { note('Lien copié'); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(lien).then(fin, function () { champ.select(); try { document.execCommand('copy'); fin(); } catch (e) {} });
        else { champ.select(); try { document.execCommand('copy'); fin(); } catch (e) {} }
      };
      var texteMsg = (cur.t === 'postuler' ? 'Postulez' : 'Prenez rendez-vous') + ' auprès de ' + pnom + ' (' + (f.titre || '') + ') sur BE+ : ' + lien;
      add(box, [
        E('button', { type: 'button', class: 'cbp-dem-x', 'aria-label': 'Fermer', onclick: fermerQ }, '✕'),
        E('div', { class: 'cbp-dem-k' }, pnom + ' · ' + (f.titre || '')),
        E('h2', { class: 'cbp-dem-h' }, 'QR code et lien'),
        forms.length > 1 ? E('div', { class: 'cbp-ct-puces', style: 'margin:0 0 .7rem' }, forms.map(function (x) { return E('button', { type: 'button', class: 'cbp-ct-puce', 'aria-pressed': String(x === cur), onclick: function () { cur = x; dessiner(); } }, x.l || ACTIONS[x.t].l); })) : null,
        f.statut && f.statut !== 'publie' ? E('p', { class: 'cbp-dem-err' }, 'Cette fiche n’est pas encore en ligne : le QR code fonctionnera dès sa publication.') : null,
        E('div', { class: 'cbp-qr-g' },
          E('div', { class: 'cbp-qr-img' }, qrSvg(lienContact(f, cur.t, 'qr'))),
          E('div', { class: 'cbp-qr-t' },
            E('p', { style: 'margin:0 0 .6rem' }, 'Le QR code ouvre la fiche de contact « ' + (cur.l || ACTIONS[cur.t].l) + ' ». Chaque fiche envoyée arrive dans l’onglet « Mes demandes » de ' + pnom + '.'),
            E('button', { type: 'button', class: 'cbp-dem-go', onclick: function (e) { var bt = e.currentTarget; bt.disabled = true; affiche(f, cur).then(function (cv) { telecharger(cv, nomFichier(f, cur, 'affiche')); bt.disabled = false; }, function () { bt.disabled = false; }); } }, 'Télécharger l’affiche A4'),
            E('button', { type: 'button', class: 'cbp-qr-b', onclick: function () { telecharger(qrSeul(f, cur), nomFichier(f, cur, 'qr')); } }, 'Télécharger le QR code seul'))),
        E('div', { class: 'cbp-ct-l', style: 'margin-top:1rem' }, 'Le lien à envoyer'),
        E('div', { class: 'cbp-qr-lien' }, champ, E('button', { type: 'button', class: 'cbp-qr-b', onclick: copier }, 'Copier')),
        E('div', { class: 'cbp-qr-env' },
          navigator.share ? E('button', { type: 'button', class: 'cbp-qr-b', onclick: function () { navigator.share({ title: f.titre || pnom, text: texteMsg.replace(': ' + lien, ''), url: lien }).catch(function () {}); } }, 'Partager…') : null,
          E('a', { class: 'cbp-qr-b', href: 'https://wa.me/?text=' + encodeURIComponent(texteMsg), target: '_blank', rel: 'noopener' }, 'WhatsApp'),
          E('a', { class: 'cbp-qr-b', href: 'sms:?&body=' + encodeURIComponent(texteMsg) }, 'SMS'),
          E('a', { class: 'cbp-qr-b', href: 'mailto:?subject=' + encodeURIComponent((f.titre || pnom) + ' · ' + (cur.l || ACTIONS[cur.t].l)) + '&body=' + encodeURIComponent(texteMsg) }, 'E-mail')),
        E('p', { class: 'cbp-dem-pied' }, 'Imprimez l’affiche pour vos panneaux et vitrines, ou envoyez le lien. Le bilan du mois compte les fiches arrivées par le QR code et par le lien.')]);
    };
    dessiner();
    add(fond, box); document.body.appendChild(fond);
  }

  // ================= Liseuse : une publication au texte long, lisible au téléphone en vertical comme en horizontal =================
  var PUCE = /^\s*(?:[-–•·*▪►▶➤✓✔✅☑👉➡]|\d{1,2}[.)])\s+/;
  function mettreEnForme(txt) {
    var out = [], liste = null;
    String(txt || '').replace(/\r/g, '').split('\n').forEach(function (l, i) {
      var t = l.trim();
      if (!t) { liste = null; return; }
      if (PUCE.test(t)) { if (!liste) { liste = E('ul', {}); out.push(liste); } add(liste, E('li', {}, t.replace(PUCE, ''))); return; }
      liste = null;
      var lettres = t.replace(/[^A-Za-zÀ-ÿ]/g, '');
      if ((lettres.length > 3 && lettres === lettres.toUpperCase() && t.length < 70) || (/:$/.test(t) && t.length < 70)) out.push(E('h3', {}, t));
      else out.push(E('p', {}, t));
    });
    return out;
  }
  function ouvrirLecture(f) {
    css();
    var pnom = nomPart(f.partenaire_id);
    var fond = E('div', { class: 'cbp-lec-fond', role: 'dialog', 'aria-modal': 'true', 'aria-label': f.titre || pnom });
    var fermerL = function () { fond.remove(); document.removeEventListener('keydown', esc); document.documentElement.classList.remove('cbp-lec-on'); };
    var esc = function (e) { if (e.key === 'Escape' && !document.querySelector('.cbp-dem-fond')) fermerL(); };
    document.addEventListener('keydown', esc);
    fond.addEventListener('click', function (e) { if (e.target === fond) fermerL(); });
    var acts = actionsValides(f.actions).map(function (b, i) {
      var href = versFiche(b) ? null : hrefAction(b, f, f.partenaire_id), ext = b.m === 'lien' || b.m === 'whatsapp' || b.m === 'adresse';
      var go = function (e) { if (window.CasaBilan) window.CasaBilan.compter(f.partenaire_id, 'action', b.t, true); stat(f.id, 'clic'); if (!href) { e.preventDefault(); ouvrirDemande(f, b); } };
      return href ? E('a', { class: 'cbp-lec-act' + (i ? '' : ' pri'), href: href, target: ext ? '_blank' : '_self', rel: 'noopener', onclick: go }, b.l || ACTIONS[b.t].l)
        : E('button', { type: 'button', class: 'cbp-lec-act' + (i ? '' : ' pri'), onclick: go }, b.l || ACTIONS[b.t].l);
    });
    var voir = E('button', { type: 'button', class: 'cbp-lec-voir', onclick: function () { fermerL(); stat(f.id, 'clic'); var S = window.CasaSite; if (S) { if (S.state && S.state.view !== 'partners') S.go('partners'); setTimeout(function () { S.setState({ partnerId: f.partenaire_id }); }, 60); } } }, 'Voir la fiche de ' + pnom + ' →');
    var art = E('article', { class: 'cbp-lec' + (f.image ? '' : ' sans-img'), tabindex: '-1' },
      E('button', { type: 'button', class: 'cbp-lec-x', 'aria-label': 'Fermer', onclick: fermerL }, '✕'),
      f.image ? E('div', { class: 'cbp-lec-img' }, E('img', { src: f.image, alt: f.titre || '' })) : null,
      E('div', { class: 'cbp-lec-d' },
        E('div', { class: 'cbp-lec-c' },
          E('div', { class: 'cbp-lec-k' }, pnom + ' · ' + typeLabel(f.type)),
          E('h2', { class: 'cbp-lec-t' }, f.titre || ''),
          f.prix ? E('div', { class: 'cbp-lec-prix' }, f.prix) : null,
          f.avantage ? E('div', { class: 'cbp-lec-av' }, E('b', {}, 'BE+'), f.avantage) : null,
          periode(f) ? E('div', { class: 'cbp-lec-per' }, periode(f)) : null,
          E('div', { class: 'cbp-lec-txt' }, mettreEnForme(f.texte)),
          voir),
        acts.length ? E('div', { class: 'cbp-lec-acts' }, acts) : null));
    add(fond, art); document.body.appendChild(fond);
    document.documentElement.classList.add('cbp-lec-on');
    stat(f.id, 'clic');
    setTimeout(function () { try { art.focus({ preventScroll: true }); } catch (e) {} }, 30);
  }

  // ================= La carte d'une fiche (même rendu que sur le site) =================
  function carte(f, extra) {
    return E('div', { class: 'cbp-carte' },
      f.image ? E('div', { class: 'cbp-img' }, E('img', { src: f.image, alt: f.titre || '', loading: 'lazy' })) : E('div', { class: 'cbp-img cbp-img-vide' }, E('span', {}, typeLabel(f.type))),
      E('div', { class: 'cbp-c' },
        E('div', { class: 'cbp-k' }, typeLabel(f.type) + (f.type === 'carte-cadeau' && f.valeur_euros != null ? ' · ' + euros(f.valeur_euros) : '')),
        E('div', { class: 'cbp-t' }, f.titre || 'Sans titre'),
        f.prix ? E('div', { class: 'cbp-prix' }, f.prix) : null,
        f.texte ? E('p', { class: 'cbp-p' }, f.texte) : null,
        f.avantage ? E('div', { class: 'cbp-av' }, E('span', {}, 'Avantage BE+'), ' ', f.avantage) : null,
        f.type === 'carte-cadeau' && f.points ? E('div', { class: 'cbp-av' }, E('span', {}, 'Points'), ' ', Number(f.points).toLocaleString('fr-FR') + ' points BE+') : null,
        periode(f) ? E('div', { class: 'cbp-d' }, periode(f)) : null,
        actionsValides(f.actions).length ? E('div', { class: 'cbp-acts' }, actionsValides(f.actions).map(function (b, i) {
          return E('span', { class: 'cbp-act' + (i ? '' : ' pri'), title: (MODES[b.m] || [''])[0] + (b.v ? ' : ' + b.v : '') }, b.l || ACTIONS[b.t].l, E('small', {}, versFiche(b) ? (CONTACT[b.t] ? 'fiche de contact BE+' : 'formulaire BE+') : (MODES[b.m] || [''])[0].toLowerCase()));
        })) : null,
        extra || null));
  }

  // ================= Styles (reprend ceux de l'espace administrateur) =================
  var CSS2 = '' +
    '#cbp .cbp-carte,#cba .cbp-carte{display:grid;grid-template-columns:150px 1fr;gap:0;border:1px solid var(--line);background:var(--surface);margin:0 0 .8rem}' +
    '#cbp .cbp-img,#cba .cbp-img{background:#10283a;min-height:130px;display:flex;align-items:flex-start;justify-content:center;overflow:hidden}' +
    '#cbp .cbp-img img,#cba .cbp-img img{width:100%;height:auto;object-fit:contain;display:block}' +
    '#cbp .cbp-img-vide span,#cba .cbp-img-vide span{color:#f2b33d;font-family:var(--cf);font-weight:800;letter-spacing:.08em;text-transform:uppercase;font-size:12px}' +
    '#cbp .cbp-c,#cba .cbp-c{padding:.85rem 1rem;min-width:0}' +
    '#cbp .cbp-k,#cba .cbp-k{font-family:var(--cf);font-weight:700;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--text-2)}' +
    '#cbp .cbp-t,#cba .cbp-t{font-family:var(--cf);font-weight:800;font-size:1.25rem;line-height:1.15;margin:.2rem 0 .3rem;color:var(--ink)}' +
    '#cbp .cbp-prix,#cba .cbp-prix{font-weight:800;margin-bottom:.3rem}' +
    '#cbp .cbp-p,#cba .cbp-p{margin:.2rem 0 .5rem;line-height:1.55;white-space:pre-line;color:var(--text)}' +
    '#cbp .cbp-av,#cba .cbp-av{font-size:14px;margin:.25rem 0}' +
    '#cbp .cbp-av span,#cba .cbp-av span{background:#10283a;color:#f2b33d;font-family:var(--cf);font-weight:700;font-size:11px;letter-spacing:.08em;text-transform:uppercase;padding:.18rem .4rem .1rem}' +
    '#cbp .cbp-d,#cba .cbp-d{font-size:13px;color:var(--muted);margin-top:.3rem}' +
    '#cbp .cbp-st,#cba .cbp-st{display:inline-block;font-family:var(--cf);font-weight:700;font-size:11px;letter-spacing:.08em;text-transform:uppercase;padding:.22rem .5rem .14rem;background:var(--surface-2,#eef2f2);color:var(--ink)}' +
    '#cbp .cbp-st.publie,#cba .cbp-st.publie{background:#1f7a4d;color:#fff}' +
    '#cbp .cbp-st.a_valider,#cba .cbp-st.a_valider{background:#f2b33d;color:#10283a}' +
    '#cbp .cbp-st.refuse,#cba .cbp-st.refuse{background:var(--danger,#b3261e);color:#fff}' +
    '#cbp .cbp-note,#cba .cbp-note{border:0;padding:.7rem 0 0;margin:.5rem 0;background:linear-gradient(var(--danger,#b3261e),var(--danger,#b3261e)) 0 0/52px 2px no-repeat;font:italic 500 17px/1.42 "Cormorant Garamond",Georgia,serif;color:var(--ink,var(--text))}' +
    '#cbp .cbp-chiffres{display:grid;grid-template-columns:repeat(4,1fr);gap:.5rem;margin:1rem 0}' +
    '#cbp .cbp-ch{border:1px solid var(--line);background:var(--surface);padding:.7rem .8rem}' +
    '#cbp .cbp-ch b{display:block;font-family:var(--cf);font-weight:800;font-size:1.6rem;line-height:1;color:var(--ink)}' +
    '#cbp .cbp-ch span{font-size:12.5px;color:var(--text-2)}' +
    '#cbp .cbp-f label{display:block}' +
    '#cbp .cbp-f .cba-in{width:100%}' +
    '#cbp .cbp-2{display:grid;grid-template-columns:1fr 1fr;gap:0 .8rem}' +
    '#cbp .cbp-types{display:grid;grid-template-columns:repeat(4,1fr);gap:.5rem}' +
    '#cbp .cbp-type{text-align:left;border:1.5px solid var(--line-2);background:var(--surface);padding:.6rem .7rem;cursor:pointer;font:inherit;color:var(--text)}' +
    '#cbp .cbp-type b{display:block;font-family:var(--cf);font-size:14px}' +
    '#cbp .cbp-type small{color:var(--text-2);font-size:12px;line-height:1.35;display:block;margin-top:.2rem}' +
    '#cbp .cbp-type[aria-pressed="true"]{border-color:#10283a;box-shadow:inset 0 0 0 2px #f2b33d}' +
    '#cbp .cbp-photo{display:flex;gap:.8rem;align-items:center;flex-wrap:wrap}' +
    '#cbp .cbp-photo img{width:120px;height:90px;object-fit:cover;border:1px solid var(--line)}' +
    '#cbp .cbp-aide{font-size:13px;color:var(--text-2);margin:.25rem 0 0;line-height:1.45}' +
    '#cba .cbp-acc{display:flex;gap:.6rem;align-items:center;flex-wrap:wrap;border-bottom:1px solid var(--line);padding:.55rem 0}' +
    '#cba .cbp-acc .cbp-acc-n{flex:1;min-width:180px}' +
    '#cba .cbp-res{max-height:260px;overflow:auto;border:1px solid var(--line);margin:.4rem 0}' +
    '#cba .cbp-res button{display:block;width:100%;text-align:left;border:0;border-bottom:1px solid var(--line);background:var(--surface);padding:.55rem .7rem;font:inherit;color:var(--text);cursor:pointer}' +
    '#cba .cbp-res button:hover,#cba .cbp-res button[aria-pressed="true"]{background:var(--surface-2,#eef2f2)}' +
    '#cbp .cbp-acts,#cba .cbp-acts{display:flex;gap:.35rem;flex-wrap:wrap;margin:.55rem 0 .1rem}' +
    '#cbp .cbp-act,#cba .cbp-act{display:inline-flex;flex-direction:column;align-items:flex-start;border:1.5px solid var(--ink,#10283a);color:var(--ink,#10283a);background:transparent;font-family:var(--cf);font-weight:700;font-size:13px;padding:.32rem .6rem .25rem;line-height:1.1}' +
    '#cbp .cbp-act.pri,#cba .cbp-act.pri{background:#10283a;border-color:#10283a;color:#f2b33d}' +
    '#cbp .cbp-act small,#cba .cbp-act small{font-family:Inter,system-ui,sans-serif;font-weight:500;font-size:10.5px;opacity:.75;letter-spacing:0}' +
    '#cbp .cbp-sec{border:1px solid var(--line);background:var(--surface);padding:.9rem 1rem;margin:1rem 0}' +
    '#cbp .cbp-sec-h{font-family:var(--cf);font-weight:800;font-size:15px;letter-spacing:.06em;text-transform:uppercase;color:var(--ink);margin-bottom:.2rem}' +
    '#cbp .cbp-puces{display:flex;gap:.35rem;flex-wrap:wrap;margin:.2rem 0 .5rem}' +
    '#cbp .cbp-puce{border:1.5px solid var(--line-2);background:var(--surface);color:var(--text);font:inherit;font-size:13.5px;font-weight:600;padding:.4rem .65rem;cursor:pointer;min-height:38px}' +
    '#cbp .cbp-puce.conseil{border-color:#10283a;box-shadow:inset 0 -3px 0 #f2b33d}' +
    '#cbp .cbp-puce[disabled]{opacity:.5;cursor:default}' +
    '#cbp .cbp-bouton{border-top:1px solid var(--line);padding:.7rem 0 .5rem}' +
    '#cbp .cbp-bouton-h{display:flex;gap:.5rem;align-items:center;margin-bottom:.45rem}' +
    '#cbp .cbp-modes{display:flex;gap:.3rem;flex-wrap:wrap;margin-bottom:.45rem}' +
    '#cbp .cbp-bouton .cba-in{width:100%}' +
    '#cbp .cbp-dmd,#cba .cbp-dmd{border:1px solid var(--line);background:var(--surface);padding:.8rem 1rem;margin:0 0 .6rem}' +
    '#cbp .cbp-dmd.neuf,#cba .cbp-dmd.neuf{border-left:4px solid #f2b33d}' +
    '#cbp .cbp-dmd-h,#cba .cbp-dmd-h{display:flex;gap:.4rem;align-items:center;flex-wrap:wrap}' +
    '#cbp .cbp-dmd-t,#cba .cbp-dmd-t{font-family:var(--cf);font-weight:800;font-size:1.15rem;color:var(--ink);margin:.45rem 0 .1rem}' +
    '#cbp .cbp-dmd-dl,#cba .cbp-dmd-dl{display:grid;grid-template-columns:max-content 1fr;gap:.15rem .7rem;margin:.3rem 0;font-size:14px}' +
    '#cbp .cbp-dmd-dl dt,#cba .cbp-dmd-dl dt{color:var(--text-2)}#cbp .cbp-dmd-dl dd,#cba .cbp-dmd-dl dd{margin:0;font-weight:600;white-space:pre-line}' +
    '.cbp-dem-fond{position:fixed;inset:0;z-index:2147483000;background:rgba(8,20,30,.62);display:flex;align-items:center;justify-content:center;padding:max(12px,env(safe-area-inset-top)) 12px max(12px,env(safe-area-inset-bottom))}' +
    '.cbp-dem{position:relative;background:var(--surface,#fff);color:var(--text,#14212b);width:min(520px,100%);max-height:100%;overflow:auto;padding:1.3rem 1.3rem 1rem;border-top:5px solid #f2b33d;font:15px/1.45 Inter,system-ui,sans-serif}' +
    '.cbp-dem-x{position:absolute;top:.6rem;right:.6rem;width:36px;height:36px;border:1px solid var(--line,#d5dde0);background:transparent;color:inherit;font-size:16px;cursor:pointer}' +
    '.cbp-dem-k{font:700 11px "League Spartan",system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--text-2,#5a6670);padding-right:2.6rem}' +
    '.cbp-dem-h{font:800 1.6rem/1.05 "League Spartan",system-ui,sans-serif;color:var(--ink,#10283a);margin:.3rem 0 .8rem}' +
    '.cbp-dem .cbp-av span{background:#10283a;color:#f2b33d;font:700 11px "League Spartan",sans-serif;letter-spacing:.08em;text-transform:uppercase;padding:.18rem .4rem .1rem}' +
    '.cbp-dem-l{display:block;margin:0 0 .65rem}.cbp-dem-l>span{display:block;font-size:13px;font-weight:600;margin-bottom:.2rem}' +
    '.cbp-dem-in{width:100%;box-sizing:border-box;border:1.5px solid var(--line-2,#c9d2d7);background:var(--bg,#fff);color:inherit;font:inherit;font-size:16px;padding:.55rem .65rem;min-height:44px;border-radius:0}' +
    '.cbp-dem-2{display:grid;grid-template-columns:1fr 1fr;gap:0 .6rem}' +
    '.cbp-dem-ok{display:flex;gap:.55rem;align-items:flex-start;font-size:13px;margin:.2rem 0 .6rem;color:var(--text-2,#5a6670)}.cbp-dem-ok input{width:20px;height:20px;flex:none;margin:0}' +
    '.cbp-dem-err{color:var(--danger,#b3261e);font-weight:600;font-size:14px;margin:.2rem 0 .5rem;min-height:0}' +
    '.cbp-dem-go{width:100%;min-height:48px;border:0;background:#10283a;color:#f2b33d;font:800 15px "League Spartan",system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;cursor:pointer}' +
    '.cbp-dem-go[disabled]{opacity:.6}' +
    '.cbp-dem-pied{font-size:12px;color:var(--muted,#6b7780);margin:.7rem 0 0}' +
    '@media (max-width:520px){.cbp-dem-2{grid-template-columns:1fr}.cbp-dem{padding:1.1rem 1rem .9rem}}' +
    // Fiche de contact BE+
    '.cbp-ct{width:min(600px,100%)}' +
    '.cbp-ct-ext{font-size:14px;margin:.6rem 0 0;text-align:center}.cbp-ct-ext a{color:var(--ink,#10283a);font-weight:700;text-decoration:underline;text-decoration-color:#f2b33d;text-underline-offset:3px}' +
    '.cbp-ct-recap{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:.25rem .9rem;margin:0 0 1rem;padding:.75rem .9rem;background:#10283a;color:#fff;font-size:14.5px}' +
    '.cbp-ct-recap dt{font:700 10.5px/1.9 "League Spartan",system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#f2b33d}.cbp-ct-recap dd{margin:0;font-weight:600;overflow-wrap:anywhere}' +
    '.cbp-ct-sec{display:flex;align-items:baseline;flex-wrap:wrap;gap:.2rem .55rem;margin:1.1rem 0 .55rem;padding-top:.75rem;border-top:1px solid var(--line,#d5dde0)}' +
    '.cbp-ct-n{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;background:#f2b33d;color:#10283a;font:800 13px/1 "League Spartan",sans-serif;flex:none}' +
    '.cbp-ct-st{font:800 15px "League Spartan",system-ui,sans-serif;letter-spacing:.05em;text-transform:uppercase;color:var(--ink,#10283a)}' +
    '.cbp-ct-sec small{flex-basis:100%;font-size:13px;color:var(--text-2,#5a6670)}' +
    '.cbp-ct-l{font-size:13px;font-weight:600;margin:.35rem 0 .3rem}' +
    '.cbp-ct-puces{display:flex;flex-wrap:wrap;gap:.35rem;margin:0 0 .5rem}' +
    '.cbp-ct-puce{min-height:40px;padding:.4rem .7rem;border:1.5px solid var(--line-2,#c9d2d7);background:var(--surface,#fff);color:var(--text,#14212b);font:600 14px Inter,system-ui,sans-serif;cursor:pointer;border-radius:0}' +
    '.cbp-ct-puce[aria-pressed="true"]{background:#10283a;border-color:#10283a;color:#f2b33d}' +
    '.cbp-ct-rdv{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:.4rem;margin:0 0 .6rem}' +
    '.cbp-ct-opt{display:flex;flex-direction:column;align-items:flex-start;gap:.15rem;text-align:left;min-height:56px;padding:.55rem .7rem;border:1.5px solid var(--line-2,#c9d2d7);background:var(--surface,#fff);color:var(--text,#14212b);font:inherit;cursor:pointer;border-radius:0}' +
    '.cbp-ct-opt b{font:700 14.5px "League Spartan",system-ui,sans-serif}.cbp-ct-opt small{font-size:12.5px;color:var(--text-2,#5a6670)}' +
    '.cbp-ct-opt[aria-checked="true"]{border-color:#10283a;box-shadow:inset 0 0 0 2px #f2b33d}' +
    '.cbp-ct-puce:focus-visible,.cbp-ct-opt:focus-visible,.cbp-qr-b:focus-visible,.cbp-lec-act:focus-visible{outline:3px solid #f2b33d;outline-offset:2px}' +
    // QR code et lien
    '.cbp-qr{width:min(640px,100%)}' +
    '.cbp-qr-g{display:grid;grid-template-columns:minmax(0,220px) minmax(0,1fr);gap:1rem;align-items:start}' +
    '.cbp-qr-img{background:#fff;border:1px solid var(--line,#d5dde0)}.cbp-qr-img svg{display:block;width:100%;height:auto}' +
    '.cbp-qr-t .cbp-dem-go{margin:0 0 .45rem}' +
    '.cbp-qr-b{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:.4rem .85rem;border:1.5px solid #10283a;background:transparent;color:var(--ink,#10283a);font:700 14px "League Spartan",system-ui,sans-serif;text-decoration:none;cursor:pointer;border-radius:0}' +
    '.cbp-qr-t .cbp-qr-b{width:100%}' +
    '.cbp-qr-lien{display:flex;gap:.4rem}.cbp-qr-lien .cbp-dem-in{flex:1;min-width:0;font-size:14px}' +
    '.cbp-qr-env{display:flex;flex-wrap:wrap;gap:.4rem;margin-top:.5rem}' +
    '@media (max-width:520px){.cbp-qr-g{grid-template-columns:1fr}.cbp-qr-img{width:min(260px,100%);justify-self:center}}' +
    // Liseuse des publications partenaires
    'html.cbp-lec-on{overflow:hidden}' +
    '.cbp-lec-fond{position:fixed;inset:0;z-index:2147482990;background:rgba(8,20,30,.7);display:flex;align-items:center;justify-content:center;padding:max(10px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left))}' +
    '.cbp-lec:focus{outline:none}.cbp-lec{position:relative;background:var(--surface,#fff);color:var(--text,#14212b);width:min(1040px,100%);max-height:100%;overflow:auto;overscroll-behavior:contain;border-top:5px solid #f2b33d;font:16px/1.6 Inter,system-ui,sans-serif;-webkit-overflow-scrolling:touch}' +
    '.cbp-lec-x{position:absolute;top:.55rem;right:.55rem;z-index:3;width:40px;height:40px;border:0;background:rgba(16,40,58,.82);color:#fff;font-size:17px;cursor:pointer}' +
    '.cbp-lec-img{background:#10283a;display:flex;align-items:center;justify-content:center}' +
    '.cbp-lec-img img{display:block;width:100%;height:auto;max-height:62vh;object-fit:contain}' +
    '.cbp-lec-c{padding:1.1rem 1.2rem 1.2rem;max-width:40rem}' +
    '.cbp-lec-k{font:700 11px "League Spartan",system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--text-2,#5a6670);padding-right:2.8rem}' +
    '.sans-img .cbp-lec-k{padding-right:3rem}' +
    '.cbp-lec-t{font:800 clamp(1.45rem,4.6vw,2.1rem)/1.08 "League Spartan",system-ui,sans-serif;letter-spacing:-.01em;color:var(--ink,#10283a);margin:.3rem 0 .6rem;text-wrap:balance;overflow-wrap:anywhere}' +
    '.cbp-lec-prix{font-weight:800;margin:0 0 .4rem}' +
    '.cbp-lec-av{font-size:15px;margin:0 0 .5rem}.cbp-lec-av b{background:#10283a;color:#f2b33d;font:700 11px "League Spartan",sans-serif;letter-spacing:.08em;padding:.18rem .4rem .1rem;margin-right:.4rem}' +
    '.cbp-lec-per{font-size:14px;color:var(--muted,#6b7780);margin:0 0 .6rem}' +
    '.cbp-lec-txt{border-top:1px solid var(--line,#d5dde0);padding-top:.8rem;margin-top:.4rem;overflow-wrap:anywhere;hyphens:auto}' +
    '.cbp-lec-txt p{margin:0 0 .7rem}' +
    '.cbp-lec-txt h3{font:800 15px/1.3 "League Spartan",system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:var(--ink,#10283a);margin:1.1rem 0 .4rem}' +
    '.cbp-lec-txt h3:first-child{margin-top:0}' +
    '.cbp-lec-txt ul{list-style:none;margin:0 0 .8rem;padding:0}' +
    '.cbp-lec-txt li{position:relative;padding-left:1.1rem;margin:0 0 .35rem}.cbp-lec-txt li::before{content:"";position:absolute;left:0;top:.62em;width:7px;height:7px;background:#f2b33d}' +
    '.cbp-lec-voir{border:0;background:none;padding:.3rem 0;min-height:40px;font:700 14.5px "League Spartan",system-ui,sans-serif;color:var(--ink,#10283a);text-decoration:underline;text-decoration-color:#f2b33d;text-underline-offset:3px;cursor:pointer}' +
    '.cbp-lec-acts{position:sticky;bottom:0;z-index:2;display:flex;gap:.45rem;flex-wrap:wrap;padding:.7rem 1.2rem calc(.7rem + env(safe-area-inset-bottom,0px));background:var(--surface,#fff);border-top:1px solid var(--line,#d5dde0)}' +
    '.cbp-lec-act{flex:1 1 140px;display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:.45rem .9rem;border:1.5px solid #10283a;background:transparent;color:var(--ink,#10283a);font:700 14.5px "League Spartan",system-ui,sans-serif;text-decoration:none;cursor:pointer;border-radius:0;text-align:center}' +
    '.cbp-lec-act.pri{background:#10283a;color:#f2b33d}' +
    // Horizontal (téléphone couché, tablette, ordinateur) : l'image à gauche, le texte défile à droite, les boutons restent en bas
    '@media (orientation:landscape) and (min-width:560px){' +
      '.cbp-lec{display:grid;grid-template-columns:minmax(0,44%) minmax(0,1fr);height:min(100%,780px);overflow:hidden}' +
      '.cbp-lec.sans-img{grid-template-columns:1fr;width:min(760px,100%)}' +
      '.cbp-lec-img{height:100%;min-height:0;overflow:hidden}.cbp-lec-img img{max-height:100%;height:100%;width:100%}' +
      '.cbp-lec-d{display:flex;flex-direction:column;min-height:0;height:100%}' +
      '.cbp-lec-c{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;max-width:none}' +
      '.cbp-lec-acts{position:static;padding-bottom:.7rem}' +
    '}' +
    '@media (orientation:landscape) and (max-height:500px){.cbp-lec-fond{padding:6px max(6px,env(safe-area-inset-right)) 6px max(6px,env(safe-area-inset-left))}.cbp-lec{height:100%}.cbp-lec-t{font-size:1.35rem}.cbp-lec-c{padding:.8rem 1rem}.cbp-lec-acts{padding:.5rem 1rem}.cbp-lec-act{min-height:42px}}' +
    '@media (max-width:559px){.cbp-lec-fond{padding:0;align-items:stretch}.cbp-lec{width:100%;max-height:none;height:100%;border-top-width:4px}.cbp-lec-img img{max-height:52vh}.cbp-lec-c{padding:1rem 1rem 1.1rem}.cbp-lec-acts{padding:.6rem 1rem calc(.6rem + env(safe-area-inset-bottom,0px))}}' +
    '@media (max-width:640px){#cbp .cbp-carte,#cba .cbp-carte{grid-template-columns:1fr}#cbp .cbp-img,#cba .cbp-img{min-height:170px}#cbp .cbp-img img,#cba .cbp-img img{max-height:70vh}#cbp .cbp-chiffres{grid-template-columns:1fr 1fr}#cbp .cbp-2{grid-template-columns:1fr}#cbp .cbp-types{grid-template-columns:1fr 1fr}}';
  function css() {
    if (document.getElementById('cbp-css')) return;
    var base = window.CasaAdmin && window.CasaAdmin.css ? window.CasaAdmin.css().replace(/#cba\b/g, '#cbp') : '';
    document.head.appendChild(E('style', { id: 'cbp-css', text: base + CSS2 }));
  }

  // ================= Le panneau du partenaire =================
  function ouvrir() {
    var a = C();
    if (!a) { if (window.CasaSite) window.CasaSite.say('Les comptes ne sont pas encore activés sur ce site.'); return; }
    if (!a.user) {
      if (window.CasaSite) { window.CasaSite.setState({ loginOpen: true, linkSent: false }); window.CasaSite.say('Connectez-vous avec le compte relié à votre entreprise : votre espace partenaire s’ouvrira ensuite.'); }
      attendre = Date.now() + 600000; return;
    }
    if (root) return;
    if (window.CasaAdmin && window.CasaAdmin.isOpen && window.CasaAdmin.isOpen()) window.CasaAdmin.close();
    css();
    root = E('div', { id: 'cbp', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Partenaire', translate: 'no', class: 'notranslate' });
    toastEl = E('div', { class: 'cba-toast', role: 'status', 'aria-live': 'polite' });
    document.body.appendChild(root); document.body.appendChild(toastEl);
    document.documentElement.style.overflow = 'hidden';
    if (location.hash !== '#/espace-partenaire') { try { history.pushState(null, '', '#/espace-partenaire'); pushed = true; } catch (e) {} }
    try { document.title = 'Partenaire · Casa Besports'; } catch (e) {}
    render();
    chargerMoi().then(function () { chargerFiches(); });
  }
  function fermer(fromPop) {
    if (!root) return;
    if (edit && edit.modifie && !confirm('La fiche n’est pas enregistrée. Quitter quand même ?')) { if (fromPop) { try { history.pushState(null, '', '#/espace-partenaire'); } catch (e) {} } return; }
    root.remove(); root = null; edit = null; if (toastEl) toastEl.remove(); toastEl = null;
    document.documentElement.style.overflow = '';
    if (!fromPop) { if (pushed) { try { history.back(); } catch (e) {} } else { try { history.replaceState(null, '', '#/'); } catch (e) {} } }
    pushed = false;
    if (window.CasaSite) { try { window.CasaSite.syncRoute(window.CasaSite.state, true); } catch (e) {} }
  }
  var attendre = 0;
  setInterval(function () { if (attendre && !root && uid()) { attendre = 0; ouvrir(); } else if (attendre && Date.now() > attendre) attendre = 0; }, 500);
  window.addEventListener('popstate', function () { if (root && location.hash !== '#/espace-partenaire') fermer(true); });
  window.addEventListener('keydown', function (e) { if (root && e.key === 'Escape' && !edit) fermer(); });
  function depuisAdresse() {
    if (location.hash !== '#/espace-partenaire' || root) return;
    (function wait(n) { if (root || location.hash !== '#/espace-partenaire') return; if (uid() || n > 16) { ouvrir(); return; } setTimeout(function () { wait(n + 1); }, 250); })(0);
  }
  window.addEventListener('hashchange', depuisAdresse);

  function render() {
    if (!root) return;
    var body0 = root.querySelector('.cba-body'), y = body0 ? body0.scrollTop : 0;
    root.textContent = '';
    var p = P.mien ? partenaire(P.mien) : null;
    add(root, E('div', { class: 'cba-top' },
      E('span', { class: 'cba-brand' }, E('img', { src: 'assets/logo-be.svg', alt: 'BE+', width: '54', height: '32' }), E('span', { class: 'cba-brand-t' }, 'Partenaire')),
      E('span', { class: 'cba-cur' }, p ? p.name : ''),
      E('button', { type: 'button', class: 'cba-x', onclick: function () { if (edit) { if (edit.modifie && !confirm('La fiche n’est pas enregistrée. Revenir à la liste quand même ?')) return; edit = null; render(); return; } fermer(); } }, edit ? '← Mes fiches' : 'Voir le site ✕')));
    var body = E('div', { class: 'cba-body', style: 'flex:1;overflow:auto' });
    var w = E('div', { class: 'cba-wrap' });
    add(w, contenu(p));
    add(body, w); add(root, body);
    body.scrollTop = y;   // la fiche s'ouvre sur place : la page ne bouge pas
  }
  function contenu(p) {
    if (P.mien === undefined) return E('p', {}, 'Chargement…');
    if (P.sql) return [E('h1', { class: 'cba-h' }, 'Partenaire'), E('div', { class: 'cba-note' }, 'L’espace partenaire ouvre bientôt. L’équipe Casa Besports termine son installation : revenez dans quelques jours, ou écrivez-nous depuis la page Contact.')];
    if (!P.mien) return demandeAcces();
    if (edit && P.onglet && P.onglet !== 'fiches') edit = null;
    var l = P.fiches;
    // Deux onglets : « Mes fiches » et « Mon bilan » (js/bilan-partenaires.js, réservé à ce partenaire et à l'administrateur)
    if (P.demandes === undefined) chargerDemandes();
    var nouv = (P.demandes || []).filter(function (d) { return d.statut === 'nouvelle'; }).length;
    var onglets = E('div', { class: 'cba-row', role: 'tablist', 'aria-label': 'Partenaire', style: 'gap:.4rem;flex-wrap:wrap;margin:0 0 1rem' },
      [['fiches', 'Mes fiches'], ['demandes', 'Mes demandes' + (nouv ? ' (' + nouv + ' nouvelle' + (nouv > 1 ? 's' : '') + ')' : '')]].concat(window.CasaPartNotifs ? [['notifs', 'Notifications']] : [], window.CasaAvantages ? [['caisse', 'Mode caisse']] : [], window.CasaBilan ? [['bilan', 'Mon bilan']] : []).map(function (o) { return E('button', { type: 'button', class: 'cba-chip', role: 'tab', 'aria-selected': String((P.onglet || 'fiches') === o[0]), 'aria-pressed': String((P.onglet || 'fiches') === o[0]), onclick: function () { P.onglet = o[0]; if (o[0] === 'demandes') chargerDemandes(); render(); } }, o[1]); }));
    if (P.onglet === 'demandes') return [E('h1', { class: 'cba-h' }, 'Bonjour, ' + (p ? p.name : P.mien)), onglets].concat(vueDemandes());
    // « Notifications » : écrire aux clubs soutenus et à leurs athlètes, avec aperçu (js/partenaire-notifs.js)
    if (P.onglet === 'notifs' && window.CasaPartNotifs) return [E('h1', { class: 'cba-h' }, 'Bonjour, ' + (p ? p.name : P.mien)), onglets].concat(window.CasaPartNotifs.vue(P.mien, p ? p.name : P.mien, P.enLigne, render, toast));
    // « Mode caisse » : scanner la carte BE+ des abonnés et régler son avantage (js/avantages.js)
    if (P.onglet === 'caisse' && window.CasaAvantages) return [E('h1', { class: 'cba-h' }, 'Bonjour, ' + (p ? p.name : P.mien)), onglets].concat(window.CasaAvantages.partenaireVue(P.mien, render));
    if (P.onglet === 'bilan' && window.CasaBilan) return [E('h1', { class: 'cba-h' }, 'Bonjour, ' + (p ? p.name : P.mien)), onglets,
      E('p', { class: 'cba-sub' }, 'Vos chiffres sur BE+ mois par mois : vues de votre logo et de votre fiche, clics vers votre site, appels, itinéraires, clubs soutenus. Ils ne sont visibles que par vous et par l’équipe Casa Besports.')].concat(window.CasaBilan.partenaireVue(P.mien, render));
    var head = [E('h1', { class: 'cba-h' }, 'Bonjour, ' + (p ? p.name : P.mien)), onglets,
      E('p', { class: 'cba-sub' }, 'Présentez vos produits, vos offres et vos cartes cadeaux aux abonnés BE+. Chaque fiche est relue par l’équipe Casa Besports avant d’être publiée sur la page Partenaires et sur votre fiche.')];
    if (l === null) return head.concat(E('p', {}, 'Chargement…'));
    if (P.err) return head.concat(E('div', { class: 'cba-note' }, 'Vos fiches n’ont pas pu être chargées : ' + P.err), E('button', { type: 'button', class: 'cba-btn', onclick: chargerFiches }, 'Réessayer'));
    var n = function (s) { return l.filter(function (f) { return f.statut === s; }).length; };
    var somme = function (k) { return l.reduce(function (t, f) { return t + (f[k] || 0); }, 0); };
    head.push(E('div', { class: 'cbp-chiffres' },
      E('div', { class: 'cbp-ch' }, E('b', {}, String(n('publie'))), E('span', {}, 'en ligne')),
      E('div', { class: 'cbp-ch' }, E('b', {}, String(n('a_valider'))), E('span', {}, 'à valider')),
      E('div', { class: 'cbp-ch' }, E('b', {}, String(somme('vues'))), E('span', {}, 'vues')),
      E('div', { class: 'cbp-ch' }, E('b', {}, String(somme('clics'))), E('span', {}, 'clics vers votre lien'))));
    head.push(E('div', { class: 'cba-row', style: 'margin:0 0 1rem' },
      E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { edit = { f: { type: 'produit', statut: 'brouillon' }, modifie: false }; render(); } }, '＋ Nouvelle fiche'),
      E('button', { type: 'button', class: 'cba-btn sm', style: 'margin-left:auto', onclick: chargerFiches }, 'Actualiser')));
    // « Nouvelle fiche » s'ouvre juste sous le bouton, « Modifier » à la place de la fiche (js/sur-place.js)
    var ici = edit && edit.f.id && l.some(function (f) { return f.id === edit.f.id; });
    if (edit && !ici) head.push(CasaSurPlace.boite('cbp-nouvelle', formulaire(p), 'cbp-ici'));
    if (!l.length) return edit ? head : head.concat(E('div', { class: 'cba-card', style: 'padding:1rem' },
      E('strong', {}, 'Votre première fiche en 3 étapes'),
      E('ol', { style: 'line-height:1.8;margin:.5rem 0 0;padding-left:1.2rem' },
        E('li', {}, 'Touchez « Nouvelle fiche » et choisissez : produit, offre, carte cadeau ou événement.'),
        E('li', {}, 'Ajoutez un titre, une photo, un prix et, si vous le souhaitez, un avantage pour les abonnés BE+.'),
        E('li', {}, 'Touchez « Envoyer à valider ». L’équipe Casa Besports la relit et la publie, en général sous 48 h.'))));
    return head.concat(l.map(function (f) { return ici && f.id === edit.f.id ? CasaSurPlace.boite('cbp-' + f.id, formulaire(p), 'cbp-ici') : ficheListe(f); }));
  }
  function ficheListe(f) {
    var st = STATUTS[f.statut] || STATUTS.brouillon;
    var actions = E('div', { class: 'cba-row', style: 'margin-top:.6rem;gap:.4rem;flex-wrap:wrap' },
      E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { edit = { f: JSON.parse(JSON.stringify(f)), modifie: false }; render(); } }, 'Modifier'),
      f.statut === 'brouillon' || f.statut === 'refuse' || f.statut === 'retire' ? E('button', { type: 'button', class: 'cba-btn sm pri', onclick: function () { changer(f, 'a_valider'); } }, 'Envoyer à valider') : null,
      f.statut === 'a_valider' ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { changer(f, 'brouillon'); } }, 'Reprendre en brouillon') : null,
      f.statut === 'publie' && aContact(f) ? E('button', { type: 'button', class: 'cba-btn sm pri', onclick: function () { ouvrirQR(f, toast); } }, 'QR code et lien') : null,
      f.statut === 'publie' ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { if (confirm('Retirer « ' + f.titre + ' » du site ? Vous pourrez la renvoyer à valider plus tard.')) changer(f, 'retire'); } }, 'Retirer du site') : null,
      f.statut !== 'publie' ? E('button', { type: 'button', class: 'cba-btn sm dan', style: 'margin-left:auto', onclick: function () { supprimer(f); } }, 'Supprimer') : null);
    return E('div', {},
      E('div', { style: 'display:flex;gap:.5rem;align-items:center;margin:.2rem 0 .35rem;flex-wrap:wrap' }, E('span', { class: 'cbp-st ' + f.statut }, st[0]), E('span', { style: 'font-size:13px;color:var(--muted)' }, st[1] + (f.statut === 'publie' ? ' · ' + (f.vues || 0) + ' vue(s) · ' + (f.clics || 0) + ' clic(s)' : ''))),
      f.statut === 'refuse' && f.note_admin ? E('div', { class: 'cbp-note' }, E('strong', {}, 'Note de l’équipe : '), f.note_admin) : null,
      carte(f, actions));
  }
  function changer(f, statut) {
    db(function (c) { return c.from('partenaires_placements').update({ statut: statut }).eq('id', f.id).select('statut'); }).then(function (r) {
      var s = r && r[0] && r[0].statut;
      toast(s === 'a_valider' ? 'Envoyée à l’équipe Casa Besports : vous serez publié après relecture' : s === 'retire' ? 'Fiche retirée du site' : 'Fiche enregistrée');
      chargerFiches();
    }, function (e) { toast((e && e.message) || 'Erreur', true); });
  }
  function supprimer(f) {
    if (!confirm('Supprimer définitivement « ' + (f.titre || 'cette fiche') + ' » ?')) return;
    db(function (c) { return c.from('partenaires_placements').delete().eq('id', f.id); }).then(function () { toast('Fiche supprimée'); chargerFiches(); }, function (e) { toast((e && e.message) || 'Erreur', true); });
  }

  function formulaire(p) {
    var f = edit.f, neuf = !f.id, apercu = null;
    var maj = function (k, v) { f[k] = v; edit.modifie = true; if (apercu) dessinerApercu(); };
    var champ = function (k, label, o) {
      o = o || {};
      var inp = o.area ? E('textarea', { class: 'cba-in', rows: String(o.rows || 5), maxlength: o.max ? String(o.max) : null, placeholder: o.ph || '', oninput: function (e) { maj(k, e.target.value); } })
        : E('input', Object.assign({ class: 'cba-in', type: 'text', maxlength: o.max ? String(o.max) : null, placeholder: o.ph || '', value: f[k] == null ? '' : String(f[k]), oninput: function (e) { maj(k, e.target.value); } }, o.p || {}));
      if (o.area) inp.value = f[k] || '';
      return E('label', {}, E('div', { class: 'cba-lbl' }, label), inp, o.aide ? E('p', { class: 'cbp-aide' }, o.aide) : null);
    };
    apercu = E('div', {});
    var dessinerApercu = function () { apercu.textContent = ''; add(apercu, carte(f)); };
    var photo = E('div', { class: 'cbp-photo' });
    var dessinerPhoto = function () {
      photo.textContent = '';
      if (f.image) add(photo, E('img', { src: f.image, alt: '' }));
      var inp = E('input', { type: 'file', accept: 'image/*', style: 'display:none', onchange: function (e) {
        var file = e.target.files && e.target.files[0]; if (!file) return;
        btn.disabled = true; btn.textContent = 'Envoi de la photo…';
        envoyerPhoto(file, P.mien).then(function (url) { maj('image', url); dessinerPhoto(); dessinerApercu(); toast('Photo ajoutée'); }, function (er) { toast((er && er.message) || 'Envoi impossible', true); dessinerPhoto(); });
      } });
      var btn = E('button', { type: 'button', class: 'cba-btn', onclick: function () { inp.click(); } }, f.image ? 'Changer la photo' : '＋ Ajouter une photo');
      add(photo, [inp, btn, f.image ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { maj('image', ''); dessinerPhoto(); dessinerApercu(); } }, 'Retirer') : null]);
    };
    dessinerPhoto(); dessinerApercu();
    var types = E('div', { class: 'cbp-types', role: 'radiogroup', 'aria-label': 'Type de fiche' });
    var dessinerTypes = function () {
      types.textContent = '';
      add(types, TYPES.map(function (t) { return E('button', { type: 'button', class: 'cbp-type', role: 'radio', 'aria-pressed': String(f.type === t[0]), 'aria-checked': String(f.type === t[0]), onclick: function () { maj('type', t[0]); dessinerTypes(); cadeau.style.display = f.type === 'carte-cadeau' ? '' : 'none'; dessinerApercu(); } }, E('b', {}, t[1]), E('small', {}, t[2])); }));
    };
    dessinerTypes();
    var cadeau = E('div', { class: 'cbp-2', style: f.type === 'carte-cadeau' ? '' : 'display:none' },
      champ('valeur_euros', 'Valeur de la carte (€)', { p: { type: 'number', min: '0', step: '1', inputmode: 'decimal' }, ph: '20' }),
      champ('points', 'Points BE+ demandés (proposition)', { p: { type: 'number', min: '0', step: '100', inputmode: 'numeric' }, ph: '10000', aide: 'L’équipe Casa Besports fixe le nombre de points définitif.' }));
    // ----- Boutons d'action (3 au plus), proposés selon l'activité -----
    if (!f.activite) f.activite = (P.fiches || []).map(function (x) { return x.activite; }).filter(Boolean)[0] || devinerActivite(p) || '';
    if (!Array.isArray(f.actions)) f.actions = [];
    var boutons = E('div', { class: 'cbp-btns' });
    var dessinerBoutons = function () {
      boutons.textContent = '';
      var act = activiteDe(f.activite), choisis = f.actions.map(function (b) { return b.t; });
      var sel = E('select', { class: 'cba-in', onchange: function (e) { maj('activite', e.target.value); dessinerBoutons(); } },
        E('option', { value: '' }, 'Choisir votre activité…'), ACTIVITES.map(function (x) { return E('option', { value: x[0] }, x[1]); }));
      sel.value = f.activite || '';
      add(boutons, E('label', {}, E('div', { class: 'cba-lbl' }, 'Votre activité'), sel));
      var ajouter = function (t) {
        if (f.actions.length >= 3) { toast('3 boutons au plus par fiche : retirez-en un d’abord', true); return; }
        var m = ACTIONS[t].modes.indexOf('formulaire') >= 0 ? 'formulaire' : ACTIONS[t].modes[0], par = (p && p.telephone ? String(p.telephone).split('\n')[0].replace(/\s+-\s+.*$/, '') : '');
        var v = m === 'tel' || m === 'whatsapp' ? par : m === 'adresse' ? (p && p.adresse ? String(p.adresse).replace(/\n/g, ', ') : '') : m === 'email' ? (p && p.email) || '' : m === 'lien' ? (p && p.site) || '' : '';
        f.actions.push({ t: t, m: m, v: v }); edit.modifie = true; dessinerBoutons(); dessinerApercu();
      };
      var puce = function (t, conseil) {
        var on = choisis.indexOf(t) >= 0;
        return E('button', { type: 'button', class: 'cbp-puce' + (conseil ? ' conseil' : ''), 'aria-pressed': String(on), disabled: on ? 'disabled' : null, title: ACTIONS[t].d, onclick: function () { ajouter(t); } }, (on ? '✓ ' : '＋ ') + ACTIONS[t].l);
      };
      if (act) add(boutons, [E('div', { class: 'cba-lbl' }, 'Conseillés pour « ' + act[1] + ' »'), E('div', { class: 'cbp-puces' }, act[2].map(function (t) { return puce(t, true); }),
        act[2].some(function (t) { return choisis.indexOf(t) < 0; }) && f.actions.length === 0 ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { act[2].forEach(function (t) { if (f.actions.length < 3) ajouter(t); }); } }, 'Ajouter les 3') : null)]);
      add(boutons, [E('div', { class: 'cba-lbl' }, act ? 'Autres boutons' : 'Boutons possibles'), E('div', { class: 'cbp-puces' }, Object.keys(ACTIONS).filter(function (t) { return !act || act[2].indexOf(t) < 0; }).map(function (t) { return puce(t, false); }))]);
      add(boutons, f.actions.map(function (b, i) {
        var modes = ACTIONS[b.t].modes;
        var val = b.t === 'postuler' && b.m !== 'formulaire' ? E('div', {}, E('input', { class: 'cba-in', type: b.m === 'lien' ? 'url' : 'email', maxlength: '600', placeholder: MODES[b.m][1], value: b.v || '', 'aria-label': MODES[b.m][0], oninput: function (e) { b.v = e.target.value; edit.modifie = true; dessinerApercu(); } }), E('p', { class: 'cbp-aide', style: 'margin:.4rem 0 0' }, '« Postuler » ouvre toujours la fiche de contact BE+ (coordonnées, créneaux d’appel, rendez-vous). Votre ' + (b.m === 'lien' ? 'lien' : 'e-mail') + ' y est proposé en plus. Les fiches arrivent dans « Mes demandes ».'))
          : b.m === 'formulaire' ? E('p', { class: 'cbp-aide', style: 'margin:.4rem 0 0' }, 'Le client remplit une courte demande sur BE+ (' + ({ commander: 'sa commande', reserver: 'date, heure, nombre de personnes', rdv: 'fiche de contact : jours et créneaux d’appel, rendez-vous sur place ou à distance', devis: 'son projet et sa commune', postuler: 'fiche de contact : poste visé, CV, jours et créneaux d’appel, rendez-vous sur place ou à distance', inscrire: 'le nombre de personnes', ecrire: 'son message' }[b.t] || 'son message') + ', nom, téléphone ou e-mail). Vous la recevez dans l’onglet « Mes demandes ».')
          : E('input', { class: 'cba-in', type: b.m === 'lien' ? 'url' : b.m === 'email' ? 'email' : (b.m === 'tel' || b.m === 'whatsapp') ? 'tel' : 'text', maxlength: '600', placeholder: MODES[b.m][1], value: b.v || '', 'aria-label': MODES[b.m][0], oninput: function (e) { b.v = e.target.value; edit.modifie = true; dessinerApercu(); } });
        return E('div', { class: 'cbp-bouton' },
          E('div', { class: 'cbp-bouton-h' },
            E('span', { class: 'cbp-act' + (i ? '' : ' pri') }, b.l || ACTIONS[b.t].l),
            E('span', { class: 'cbp-aide', style: 'margin:0' }, i === 0 ? 'bouton principal' : ''),
            E('span', { style: 'margin-left:auto;display:flex;gap:.3rem' },
              i > 0 ? E('button', { type: 'button', class: 'cba-btn sm', title: 'Monter', 'aria-label': 'Monter', onclick: function () { f.actions.splice(i - 1, 0, f.actions.splice(i, 1)[0]); edit.modifie = true; dessinerBoutons(); dessinerApercu(); } }, '↑') : null,
              E('button', { type: 'button', class: 'cba-btn sm dan', onclick: function () { f.actions.splice(i, 1); edit.modifie = true; dessinerBoutons(); dessinerApercu(); } }, 'Retirer'))),
          modes.length > 1 ? E('div', { class: 'cbp-modes', role: 'radiogroup', 'aria-label': 'Ce que fait le bouton' }, modes.map(function (m) {
            return E('button', { type: 'button', role: 'radio', class: 'cba-chip', 'aria-pressed': String(b.m === m), 'aria-checked': String(b.m === m), onclick: function () { if (b.m !== m) { b.m = m; b.v = ''; edit.modifie = true; dessinerBoutons(); dessinerApercu(); } } }, MODES[m][0]);
          })) : E('div', { class: 'cbp-aide' }, MODES[b.m][0]),
          val);
      }));
      if (!f.actions.length) add(boutons, E('p', { class: 'cbp-aide' }, 'Aucun bouton pour l’instant : touchez un bouton ci-dessus pour l’ajouter.'));
    };
    dessinerBoutons();
    var enregistrer = function (statut) {
      var titre = String(f.titre || '').trim();
      if (!titre) { toast('Donnez un titre à la fiche', true); return; }
      var lien = String(f.lien || '').trim();
      if (lien && !/^https:\/\//i.test(lien)) { if (/^[\w.-]+\.[a-z]{2,}/i.test(lien)) lien = 'https://' + lien; else { toast('Le lien doit commencer par https://', true); return; } }
      if (f.debut && f.fin && f.fin < f.debut) { toast('La date de fin est avant la date de début', true); return; }
      var errB = verifierActions(f.actions); if (errB) { toast(errB, true); return; }
      var acts = f.actions.map(function (b) { var o = { t: b.t, m: b.m }; if (b.m !== 'formulaire') o.v = String(b.v || '').trim().slice(0, 600); if (b.l) o.l = String(b.l).slice(0, 40); return o; });
      var num = function (v) { return v === '' || v == null || isNaN(Number(v)) ? null : Number(v); };
      var ligne = { partenaire_id: P.mien, type: f.type || 'produit', titre: titre.slice(0, 120), texte: String(f.texte || '').trim().slice(0, 2000) || null, image: f.image || null,
        prix: String(f.prix || '').trim().slice(0, 40) || null, avantage: String(f.avantage || '').trim().slice(0, 200) || null, lien: lien || null,
        valeur_euros: f.type === 'carte-cadeau' ? num(f.valeur_euros) : null, points: f.type === 'carte-cadeau' && num(f.points) != null ? Math.round(num(f.points)) : null,
        debut: f.debut || null, fin: f.fin || null, statut: statut, actions: acts.length ? acts : null, activite: f.activite || null };
      var envoi = function (l) { return db(function (c) { return neuf ? c.from('partenaires_placements').insert(l).select('id, statut') : c.from('partenaires_placements').update(l).eq('id', f.id).select('id, statut'); }); };
      var fini = function (r, sansBoutons) {
        var s = r && r[0] && r[0].statut;
        toast((s === 'a_valider' ? 'Envoyée à valider : l’équipe Casa Besports la relit avant publication' : s === 'publie' ? 'Enregistrée (toujours en ligne)' : 'Brouillon enregistré') + (sansBoutons ? '. Les boutons d’action ouvrent très bientôt : ils n’ont pas encore été enregistrés.' : ''), !!sansBoutons);
        edit = null; chargerFiches();
      };
      envoi(ligne).then(function (r) { fini(r); }, function (e) {
        // boutons pas encore installés chez Supabase (supabase/partenaires-actions.sql) : on enregistre la fiche sans eux
        if (/actions|activite/.test(String(e && e.message)) && /column|schema cache|Could not find|PGRST204/i.test(String(e && (e.message || e.code)))) {
          delete ligne.actions; delete ligne.activite; envoi(ligne).then(function (r) { fini(r, true); }, function (e2) { toast((e2 && e2.message) || 'Enregistrement impossible', true); });
          return;
        }
        toast((e && e.message) || 'Enregistrement impossible', true);
      });
    };
    var publiee = f.statut === 'publie';
    return [E('h2', { class: 'cba-h' }, neuf ? 'Nouvelle fiche' : 'Modifier la fiche'),
      publiee ? E('div', { class: 'cba-note' }, 'Cette fiche est en ligne. Si vous changez son contenu, elle repasse « à valider » et quitte le site le temps de la relecture (en général sous 48 h).') : null,
      f.statut === 'refuse' && f.note_admin ? E('div', { class: 'cbp-note' }, E('strong', {}, 'Note de l’équipe : '), f.note_admin) : null,
      E('div', { class: 'cbp-f' },
        E('div', { class: 'cba-lbl' }, 'Type de fiche'), types,
        champ('titre', 'Titre', { max: 120, ph: 'Ex. : Le menu d’avant-match' }),
        E('div', { class: 'cba-lbl' }, 'Photo'), photo,
        E('p', { class: 'cbp-aide' }, 'Une photo nette de votre produit ou de votre établissement. Elle est réduite automatiquement. N’utilisez que des photos dont vous avez les droits.'),
        champ('texte', 'Description', { area: true, max: 2000, ph: 'Ce que c’est, pourquoi les supporters vont aimer, comment en profiter.' }),
        E('div', { class: 'cbp-2' },
          champ('prix', 'Prix (facultatif)', { max: 40, ph: 'Ex. : 12 € · à partir de 25 €' }),
          champ('avantage', 'Avantage abonnés BE+ (facultatif)', { max: 200, ph: 'Ex. : -10 % sur présentation de la carte membre' })),
        cadeau,
        E('div', { class: 'cbp-sec' }, E('div', { class: 'cbp-sec-h' }, 'Boutons d’action'), E('p', { class: 'cbp-aide', style: 'margin:0 0 .4rem' }, 'Jusqu’à 3 boutons sous votre fiche : Commander, Réserver, Appeler, Demander un devis, Postuler, Prendre rendez-vous… Le premier est mis en avant. L’équipe Casa Besports les vérifie avec la fiche.'), boutons),
        champ('lien', 'Lien « En savoir plus » (facultatif)', { max: 600, p: { type: 'url', inputmode: 'url' }, ph: 'https://…', aide: 'Les visites venant de BE+ sont marquées « casabesports » : vous les retrouvez dans vos statistiques.' }),
        E('div', { class: 'cbp-2' },
          champ('debut', 'Visible à partir du (facultatif)', { p: { type: 'date' } }),
          champ('fin', 'Jusqu’au (facultatif)', { p: { type: 'date' } }))),
      E('div', { class: 'cba-lbl', style: 'margin-top:1.4rem' }, 'Aperçu sur le site'),
      apercu,
      E('div', { class: 'cba-row', style: 'gap:.5rem;flex-wrap:wrap;margin:.4rem 0 2rem' },
        E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { enregistrer('a_valider'); } }, 'Envoyer à valider'),
        E('button', { type: 'button', class: 'cba-btn', onclick: function () { enregistrer(publiee ? 'publie' : 'brouillon'); } }, publiee ? 'Enregistrer' : 'Garder en brouillon'),
        E('button', { type: 'button', class: 'cba-btn sm', style: 'margin-left:auto', onclick: function () { if (edit.modifie && !confirm('Abandonner les changements ?')) return; edit = null; render(); } }, 'Annuler'))];
  }

  // Compte connecté mais pas encore relié à un partenaire : demande d'accès envoyée à la Messagerie de l'admin
  function demandeAcces() {
    var a = C(), u = a && a.user || {};
    var ent = E('input', { class: 'cba-in', type: 'text', maxlength: '120', placeholder: 'Nom de votre entreprise', style: 'width:100%' });
    var tel = E('input', { class: 'cba-in', type: 'tel', maxlength: '40', placeholder: 'Votre téléphone', style: 'width:100%' });
    var envoyer = function () {
      var nom = ent.value.trim(); if (!nom) { toast('Indiquez le nom de votre entreprise', true); return; }
      db(function (c) { return c.from('messages').insert({ source: 'espace-partenaire', nom: (u.name || '').slice(0, 120) || nom, email: u.email || null, telephone: tel.value.trim() || u.phone || null, profil: 'Partenaire',
        sujet: 'Demande d’accès à l’espace partenaire : ' + nom, message: 'Entreprise : ' + nom + '\nCompte : ' + (u.email || u.phone || '') + '\nÀ relier dans Administration › Fiches partenaires › Donner l’accès.', page: '#/espace-partenaire' }); })
        .then(function () { toast('Demande envoyée : l’équipe Casa Besports vous répond rapidement'); ent.value = ''; }, function (e) { toast((e && e.message) || 'Envoi impossible', true); });
    };
    return [E('h1', { class: 'cba-h' }, 'Partenaire'),
      E('p', { class: 'cba-sub' }, 'Cet espace permet aux partenaires de Casa Besports de présenter leurs produits, offres et cartes cadeaux aux abonnés BE+.'),
      E('div', { class: 'cba-note' }, 'Ce compte (' + (u.email || u.phone || 'connecté') + ') n’est pas encore relié à un partenaire.'),
      E('div', { class: 'cba-card', style: 'padding:1rem' },
        E('strong', {}, 'Vous êtes partenaire ? Demandez votre accès'),
        E('div', { class: 'cba-lbl' }, 'Entreprise'), ent, E('div', { class: 'cba-lbl' }, 'Téléphone (facultatif)'), tel,
        E('div', { class: 'cba-row', style: 'margin-top:.8rem' }, E('button', { type: 'button', class: 'cba-btn pri', onclick: envoyer }, 'Envoyer ma demande'))),
      E('p', { class: 'cbp-aide', style: 'margin-top:1rem' }, 'Vous n’êtes pas encore partenaire ? Découvrez les formules sur la page Partenaires, rubrique Tarifs.')];
  }

  // ================= Côté administrateur (onglet « Espace partenaires » de js/admin.js) =================
  // h = { E, add, db, toast, render, setTab, abonnes: function () → liste des abonnés ou null, chargerAbonnes }
  function adminCharger(h) {
    return Promise.all([
      h.db(function (c) { return c.from('partenaires_placements').select('*').order('modifie_le', { ascending: false }).limit(500); }),
      h.db(function (c) { return c.from('partenaires_comptes').select('*').order('ajoute_le', { ascending: false }); })
    ]).then(function (r) { A_.list = r[0] || []; A_.comptes = r[1] || []; A_.err = ''; A_.sql = false; h.render();
      h.db(function (c) { return c.from('partenaires_demandes').select('*').order('recu_le', { ascending: false }).limit(300); }).then(function (d) { A_.demandes = d || []; h.render(); }, function () { A_.demandes = null; });
      // Offres déjà annoncées aux abonnés (supabase/annonces-partenaires.sql ; absent = pas encore lancé)
      h.db(function (c) { return c.from('partenaires_annonces').select('placement_id, public, envoyees, cree_le').limit(1000); }).then(function (d) { A_.annonces = {}; (d || []).forEach(function (x) { A_.annonces[x.placement_id] = x; }); h.render(); }, function () { A_.annonces = null; });
    },
      function (e) { A_.list = []; A_.comptes = []; A_.sql = sqlManque(e); A_.err = A_.sql ? '' : ((e && e.message) || 'Erreur'); h.render(); });
  }
  function adminEnAttente() { return (A_.list || []).filter(function (f) { return f.statut === 'a_valider'; }).length; }
  function adminView(h) {
    var head = [E('h1', { class: 'cba-h' }, 'Fiches partenaires'),
      E('p', { class: 'cba-sub' }, 'Vos partenaires proposent eux-mêmes leurs produits, offres, cartes cadeaux et événements depuis leur espace (adresse #/espace-partenaire). Rien n’est publié sans votre clic sur « Publier ». Chaque partenaire ne voit que ses propres fiches (vérifié par Supabase).')];
    if (A_.list === null) { adminCharger(h); return head.concat(E('p', {}, 'Chargement…')); }
    if (A_.sql) return head.concat(E('div', { class: 'cba-card', style: 'padding:1rem' },
      E('strong', {}, 'Une étape à faire une seule fois (2 minutes)'),
      E('ol', { style: 'line-height:1.8;margin:.5rem 0 .8rem;padding-left:1.2rem' },
        E('li', {}, 'Ouvrez supabase.com, connectez-vous et ouvrez le projet Casa Besports.'),
        E('li', {}, 'Dans le menu de gauche, cliquez « SQL Editor », puis « New query ».'),
        E('li', {}, 'Sur GitHub, ouvrez le fichier supabase/espace-partenaires.sql du dépôt, cliquez l’icône « Copy raw file », puis collez tout dans Supabase.'),
        E('li', {}, 'Cliquez « Run ». Le message « Success. No rows returned » s’affiche : c’est bon.'),
        E('li', {}, 'Revenez ici et cliquez « Actualiser ».')),
      E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { A_.list = null; h.render(); } }, 'Actualiser')));
    if (A_.err) return head.concat(E('div', { class: 'cba-note' }, 'Chargement impossible : ' + A_.err), E('button', { type: 'button', class: 'cba-btn', onclick: function () { A_.list = null; h.render(); } }, 'Réessayer'));
    var l = A_.list;
    var groupes = [['a_valider', 'À valider'], ['publie', 'En ligne'], ['refuse', 'Renvoyées pour correction'], ['brouillon', 'Brouillons des partenaires'], ['retire', 'Retirées']];
    var chips = groupes.map(function (g) { var k = l.filter(function (f) { return f.statut === g[0]; }).length; return E('button', { type: 'button', class: 'cba-chip', 'aria-pressed': String(A_.voir === g[0]), onclick: function () { A_.voir = g[0]; h.render(); } }, g[1] + ' (' + k + ')'); });
    if (window.CasaBilan) chips.push(E('button', { type: 'button', class: 'cba-chip', 'aria-pressed': String(A_.voir === 'bilans'), onclick: function () { A_.voir = 'bilans'; h.render(); } }, 'Bilans du mois'));
    if (A_.demandes) chips.push(E('button', { type: 'button', class: 'cba-chip', 'aria-pressed': String(A_.voir === 'demandes'), onclick: function () { A_.voir = 'demandes'; h.render(); } }, 'Demandes des clients (' + A_.demandes.filter(function (d) { return d.statut === 'nouvelle'; }).length + ' nouvelle' + (A_.demandes.filter(function (d) { return d.statut === 'nouvelle'; }).length > 1 ? 's' : '') + ')'));
    if (window.CasaAvantages) chips.push(E('button', { type: 'button', class: 'cba-chip', 'aria-pressed': String(A_.voir === 'avantages'), onclick: function () { A_.voir = 'avantages'; h.render(); } }, 'Avantages abonnés' + (window.CasaAvantages.adminEnAttente() ? ' (' + window.CasaAvantages.adminEnAttente() + ' à valider)' : '')));
    chips.push(E('button', { type: 'button', class: 'cba-chip', 'aria-pressed': String(A_.voir === 'acces'), onclick: function () { A_.voir = 'acces'; h.render(); } }, 'Accès des partenaires (' + A_.comptes.length + ')'));
    var out = head.concat(
      E('div', { class: 'cba-row', style: 'margin-bottom:.7rem;flex-wrap:wrap;gap:.4rem' }, chips, E('button', { type: 'button', class: 'cba-btn sm', style: 'margin-left:auto', onclick: function () { adminCharger(h); if (window.CasaBilan && A_.voir === 'bilans') window.CasaBilan.adminRecharger(); } }, 'Actualiser')));
    if (A_.voir === 'acces') return out.concat(adminAcces(h));
    if (A_.voir === 'demandes' && A_.demandes) return out.concat(E('p', { class: 'cba-sub' }, 'Les demandes envoyées par les boutons « Formulaire BE+ » des fiches. Chaque partenaire voit les siennes dans son espace (onglet « Mes demandes ») et y répond lui-même. Vous les voyez toutes pour vérifier qu’elles sont bien traitées.'),
      A_.demandes.length ? A_.demandes.map(function (d) { return carteDemande(d, true, h); }) : E('div', { class: 'cba-card', style: 'padding:1rem' }, 'Aucune demande pour le moment.'));
    if (A_.voir === 'bilans' && window.CasaBilan) return out.concat(window.CasaBilan.adminView(h));
    if (A_.voir === 'avantages' && window.CasaAvantages) return out.concat(window.CasaAvantages.adminView(h));
    var liste = l.filter(function (f) { return f.statut === A_.voir; });
    if (!liste.length) return out.concat(E('div', { class: 'cba-card', style: 'padding:1rem' }, A_.voir === 'a_valider' ? 'Rien à valider pour le moment.' : 'Aucune fiche ici.',
      !A_.comptes.length ? E('p', { style: 'margin:.6rem 0 0' }, 'Aucun partenaire n’a encore d’accès. ', E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { A_.voir = 'acces'; h.render(); } }, 'Donner un accès')) : null));
    return out.concat(liste.map(function (f) { return adminFiche(h, f); }));
  }
  function adminDecider(h, f, statut) {
    var note = String(A_.note[f.id] || '').trim();
    if (statut === 'refuse' && !note) { h.toast('Écrivez dans la case ce qu’il faut corriger : le partenaire le lira', true); return; }
    var maj = { statut: statut }; if (statut === 'refuse') maj.note_admin = note.slice(0, 1000); if (statut === 'publie') maj.note_admin = null;
    h.db(function (c) { return c.from('partenaires_placements').update(maj).eq('id', f.id); }).then(function () {
      h.toast(statut === 'publie' ? 'Publiée : visible sur la page Partenaires' : statut === 'refuse' ? 'Renvoyée au partenaire avec votre note' : 'Retirée du site');
      A_.note[f.id] = ''; adminCharger(h); chargerEnLigne();
      if (statut === 'publie') annoncer(h, f);
    }, function (e) { h.toast((e && e.message) || 'Erreur', true); });
  }
  // ----- Prévenir les abonnés d'une fiche publiée : notification (téléphone, ordinateur) + fenêtre sur l'accueil -----
  // 'clubs' = abonnés des clubs que le partenaire accompagne (Contenus › Partenaires › Clubs accompagnés), 'tous', 'aucun'
  function clubsDe(pid) { var p = partenaire(pid); return p && Array.isArray(p.clubs) ? p.clubs.filter(Boolean) : []; }
  function choixPrevenir(f) { var v = A_.prevenir[f.id]; return v === 'tous' || v === 'aucun' || v === 'clubs' ? v : (clubsDe(f.partenaire_id).length ? 'clubs' : 'tous'); }
  function annoncer(h, f) {
    var pub = choixPrevenir(f), a = C();
    if (!a || !a.appel) return;
    a.appel('notifications', { action: 'partenaire', placement: f.id, public: pub, clubs: clubsDe(f.partenaire_id), partenaire: nomPart(f.partenaire_id) }).then(function (r) {
      if (pub === 'aucun') h.toast('Publiée sans prévenir les abonnés');
      else if (r && r.deja) h.toast('Cette fiche avait déjà été annoncée : pas de nouvelle notification');
      else h.toast('Publiée · notification envoyée à ' + ((r && r.envoyees) || 0) + ' appareil' + ((r && r.envoyees) > 1 ? 's' : '') + ' · visible en fenêtre sur leur accueil');
      adminCharger(h);
    }, function (e) {
      var m = String((e && e.message) || e || '');
      h.toast(/annonces-partenaires|Action inconnue/.test(m) || (e && e.pasActive) ? 'Publiée. Pour prévenir les abonnés, lancez d’abord supabase/annonces-partenaires.sql puis redéployez « notifications ».' : 'Publiée, mais notification non envoyée : ' + m, true);
    });
  }
  function blocPrevenir(h, f) {
    var clubs = clubsDe(f.partenaire_id), nom = nomPart(f.partenaire_id);
    var dejaFait = A_.annonces && A_.annonces[f.id];
    if (f.statut === 'publie' && A_.annonces === null) return null;
    if (dejaFait) {
      return E('p', { class: 'cbp-aide', style: 'margin:.4rem 0 0' }, dejaFait.public === 'aucun' ? 'Publiée sans prévenir les abonnés.' : '🔔 Abonnés prévenus le ' + jour(dejaFait.cree_le) + ' (' + (dejaFait.envoyees || 0) + ' appareil' + (dejaFait.envoyees > 1 ? 's' : '') + ')' + (dejaFait.public === 'tous' ? ', tous les abonnés.' : ', abonnés des clubs soutenus.'));
    }
    var opts = [['clubs', 'Les abonnés des clubs soutenus par ' + nom + (clubs.length ? ' (' + clubs.length + ' club' + (clubs.length > 1 ? 's' : '') + ')' : ' : aucun club coché')], ['tous', 'Tous les abonnés'], ['aucun', 'Personne']];
    var sel = E('select', { class: 'cba-in', style: 'width:100%', onchange: function (e) { A_.prevenir[f.id] = e.target.value; } }, opts.map(function (o) { return E('option', { value: o[0] }, o[1]); }));
    sel.value = choixPrevenir(f);
    return E('div', { style: 'margin-top:.5rem' },
      E('div', { class: 'cba-lbl' }, f.statut === 'publie' ? '🔔 Prévenir les abonnés de cette fiche' : '🔔 À la publication, prévenir'),
      sel,
      E('p', { class: 'cbp-aide', style: 'margin:.3rem 0 0' }, 'Notification sur leur téléphone et leur ordinateur (s’ils ont activé les notifications), et l’offre s’affiche une fois en petite fenêtre sur leur accueil. Une fiche n’est annoncée qu’une seule fois.' + (clubs.length ? '' : ' Pour cibler des clubs, cochez-les dans Contenus du site › Partenaires › Clubs accompagnés.')),
      f.statut === 'publie' ? E('button', { type: 'button', class: 'cba-btn sm pri', style: 'margin-top:.4rem', onclick: function () { if (choixPrevenir(f) === 'aucun') { h.toast('Choisissez qui prévenir', true); return; } annoncer(h, f); } }, 'Prévenir maintenant') : null);
  }
  function adminFiche(h, f) {
    var note = E('textarea', { class: 'cba-in', rows: '2', maxlength: '1000', placeholder: 'Note pour le partenaire (obligatoire pour « À corriger »)', style: 'width:100%;margin-top:.5rem', oninput: function (e) { A_.note[f.id] = e.target.value; } });
    note.value = A_.note[f.id] || f.note_admin || '';
    var actions = E('div', {},
      f.statut !== 'publie' && f.statut !== 'retire' ? note : null,
      blocPrevenir(h, f),
      E('div', { class: 'cba-row', style: 'margin-top:.5rem;gap:.4rem;flex-wrap:wrap' },
        f.statut !== 'publie' ? E('button', { type: 'button', class: 'cba-btn sm pri', onclick: function () { adminDecider(h, f, 'publie'); } }, '✓ Publier') : null,
        f.statut === 'a_valider' || f.statut === 'brouillon' ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { adminDecider(h, f, 'refuse'); } }, 'À corriger') : null,
        f.statut === 'publie' ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { if (confirm('Retirer « ' + f.titre + ' » du site ?')) adminDecider(h, f, 'retire'); } }, 'Retirer du site') : null,
        f.lien ? E('a', { class: 'cba-btn sm', href: f.lien, target: '_blank', rel: 'noopener' }, 'Ouvrir le lien ↗') : null,
        aContact(f) ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { ouvrirQR(f, h.toast); } }, 'QR code et lien') : null,
        E('button', { type: 'button', class: 'cba-btn sm dan', style: 'margin-left:auto', onclick: function () { if (!confirm('Supprimer définitivement « ' + f.titre + ' » ?')) return; h.db(function (c) { return c.from('partenaires_placements').delete().eq('id', f.id); }).then(function () { h.toast('Supprimée'); adminCharger(h); chargerEnLigne(); }, function (e) { h.toast((e && e.message) || 'Erreur', true); }); } }, 'Supprimer')));
    var attrs = { style: 'margin-bottom:.4rem' };
    if (h.pickAttrs) attrs = h.pickAttrs(attrs, 'fiche partenaire', f.id, f.titre || nomPart(f.partenaire_id));
    return E('div', attrs,
      E('div', { style: 'display:flex;gap:.5rem;align-items:center;flex-wrap:wrap;margin:.3rem 0' },
        E('strong', {}, nomPart(f.partenaire_id)), E('span', { class: 'cbp-st ' + f.statut }, (STATUTS[f.statut] || STATUTS.brouillon)[0]),
        E('span', { style: 'font-size:13px;color:var(--muted)' }, (f.envoye_le ? 'envoyée le ' + jour(f.envoye_le) : 'modifiée le ' + jour(f.modifie_le)) + (f.statut === 'publie' ? ' · ' + (f.vues || 0) + ' vue(s) · ' + (f.clics || 0) + ' clic(s)' : ''))),
      carte(f, actions));
  }
  function adminAcces(h) {
    var subs = h.abonnes ? h.abonnes() : null;
    if (subs === null && h.chargerAbonnes) h.chargerAbonnes();
    var compteDe = function (id) { return (subs || []).filter(function (u) { return u.id === id; })[0] || null; };
    var existants = A_.comptes.map(function (c) {
      var u = compteDe(c.user_id);
      var attrs = { class: 'cbp-acc' };
      if (h.pickAttrs) attrs = h.pickAttrs(attrs, 'accès partenaire', c.user_id, nomPart(c.partenaire_id));
      return E('div', attrs,
        E('div', { class: 'cbp-acc-n' }, E('strong', {}, nomPart(c.partenaire_id)), E('div', { style: 'font-size:13.5px;color:var(--text-2)' }, (u ? (u.nom ? u.nom + ' · ' : '') + (u.email || u.telephone || '') : (c.nom || 'Compte ' + c.user_id.slice(0, 8))) + ' · depuis le ' + jour(c.ajoute_le))),
        E('button', { type: 'button', class: 'cba-btn sm dan', onclick: function () {
          if (!confirm('Retirer l’accès de ce compte à l’espace de ' + nomPart(c.partenaire_id) + ' ?\nSes fiches restent en place.')) return;
          h.db(function (x) { return x.from('partenaires_comptes').delete().eq('user_id', c.user_id); }).then(function () { h.toast('Accès retiré'); adminCharger(h); }, function (e) { h.toast((e && e.message) || 'Erreur', true); });
        } }, 'Retirer l’accès'));
    });
    var choix = { user: null };
    var sel = E('select', { class: 'cba-in', style: 'width:100%', onchange: function (e) { A_.pid = e.target.value; } },
      E('option', { value: '' }, 'Choisir le partenaire…'), partenaires().map(function (p) { return E('option', { value: p.id }, p.name + (p.sector ? ' · ' + p.sector : '')); }));
    sel.value = A_.pid || '';
    var res = E('div', { class: 'cbp-res' });
    var q = E('input', { class: 'cba-in', type: 'search', placeholder: 'Nom, prénom, e-mail ou téléphone du compte', style: 'width:100%', value: A_.q || '', oninput: function (e) { A_.q = e.target.value; dessiner(); } });
    var dessiner = function () {
      res.textContent = '';
      if (subs === null) { add(res, E('p', { style: 'margin:.6rem' }, 'Chargement des abonnés…')); return; }
      var t = sansAccent(A_.q.trim());
      if (t.length < 2) { add(res, E('p', { style: 'margin:.6rem;color:var(--muted)' }, 'Tapez au moins 2 lettres.')); return; }
      var hits = subs.filter(function (u) { return sansAccent([u.nom, u.email, u.telephone].join(' ')).indexOf(t) >= 0; }).slice(0, 30);
      if (!hits.length) { add(res, E('p', { style: 'margin:.6rem' }, 'Aucun compte trouvé. Le partenaire doit d’abord créer son compte sur le site (bouton Se connecter).')); return; }
      add(res, hits.map(function (u) {
        return E('button', { type: 'button', 'aria-pressed': String(choix.user === u.id), onclick: function () { choix.user = u.id; dessiner(); } },
          E('strong', {}, u.nom || (u.email ? u.email.split('@')[0] : 'Sans nom')), ' · ', u.email || u.telephone || '');
      }));
    };
    dessiner();
    var donner = function () {
      if (!A_.pid) { h.toast('Choisissez le partenaire', true); return; }
      if (!choix.user) { h.toast('Touchez le compte de la personne dans la liste', true); return; }
      var u = compteDe(choix.user);
      h.db(function (c) { return c.from('partenaires_comptes').upsert({ user_id: choix.user, partenaire_id: A_.pid, nom: u && u.nom ? String(u.nom).slice(0, 120) : null }, { onConflict: 'user_id' }); }).then(function () {
        h.toast('Accès donné : ' + (u && (u.nom || u.email) || 'le compte') + ' gère ' + nomPart(A_.pid)); A_.q = ''; adminCharger(h);
      }, function (e) { h.toast((e && e.message) || 'Erreur', true); });
    };
    return [E('div', { class: 'cba-card', style: 'padding:1rem;margin-bottom:1rem' },
        E('strong', {}, 'Donner l’accès à un partenaire'),
        E('p', { class: 'cba-sub', style: 'margin:.3rem 0 .4rem' }, 'La personne crée d’abord son compte sur le site (bouton Se connecter). Vous la retrouvez ici, vous choisissez son entreprise, et elle voit « Mon espace partenaire » dans Mon espace. Plusieurs personnes peuvent gérer le même partenaire. Les partenaires viennent de Contenus du site › Partenaires.'),
        E('div', { class: 'cba-lbl' }, 'Partenaire'), sel,
        E('div', { class: 'cba-lbl' }, 'Compte de la personne'), q, res,
        E('button', { type: 'button', class: 'cba-btn pri', onclick: donner }, 'Donner l’accès')),
      E('div', { class: 'cba-lbl' }, 'Comptes partenaires'),
      existants.length ? existants : E('p', {}, 'Aucun accès pour le moment.')];
  }

  // ================= Pour le site (js/app.js) =================
  function pourSite(app) {
    var a = C(), connecte = !!(a && a.user);
    if (connecte && P.user !== uid()) chargerMoi();
    if (!connecte && P.user) { P.user = null; P.mien = null; }
    var map = function (f) {
      var p = partenaire(f.partenaire_id) || {};
      var lien = f.lien && typeof cbPartnerLink === 'function' ? cbPartnerLink(f.lien, f.partenaire_id, 'fiche-' + f.type) : (f.lien || '');
      var long = String(f.texte || '').length > 140 || String(f.texte || '').split('\n').length > 3;
      return { id: f.id, titre: f.titre, texte: f.texte || '', hasTexte: !!f.texte, long: long, cls: '', suiteTxt: 'Lire la suite',
        suite: function () { ouvrirLecture(f); }, img: f.image || '', hasImg: !!f.image, noImg: !f.image, prix: f.prix || '', hasPrix: !!f.prix,
        avantage: f.avantage || '', hasAvantage: !!f.avantage, type: typeLabel(f.type) + (f.type === 'carte-cadeau' && f.valeur_euros != null ? ' · ' + euros(f.valeur_euros) : ''), periode: periode(f), hasPeriode: !!periode(f),
        lien: lien, hasLien: !!lien, partenaire: p.name || f.partenaire_id, color: p.color || '#10283a',
        actions: actionsValides(f.actions).map(function (b, i) {
          var href = versFiche(b) ? null : hrefAction(b, f, f.partenaire_id), ext = b.m === 'lien' || b.m === 'whatsapp' || b.m === 'adresse';
          return { label: b.l || ACTIONS[b.t].l, cls: i ? '' : 'pri', isLien: !!href, isForm: !href, href: href || '#', target: ext ? '_blank' : '_self',
            go: function (e) { if (window.CasaBilan) window.CasaBilan.compter(f.partenaire_id, 'action', b.t, true); stat(f.id, 'clic'); if (!href) { if (e && e.preventDefault) e.preventDefault(); ouvrirDemande(f, b); } } };
        }), hasActions: actionsValides(f.actions).length > 0,
        clic: function () { stat(f.id, 'clic'); }, voir: function () { stat(f.id, 'clic'); if (app) app.setState({ partnerId: f.partenaire_id }); } };
    };
    var tout = (P.enLigne || []).filter(function (f) { return partenaire(f.partenaire_id); });
    return {
      on: !!P.mien, nom: P.mien ? nomPart(P.mien) : '',
      open: ouvrir,
      offres: tout.map(map), hasOffres: tout.length > 0,
      de: function (pid) { var l = tout.filter(function (f) { return f.partenaire_id === pid; }); l.forEach(function (f) { stat(f.id, 'vue'); }); if (l.length && window.CasaBilan) window.CasaBilan.compter(pid, 'offre', 'fiche'); return l.map(map); }
    };
  }

  // ================= Fenêtre « Nouveau chez nos partenaires » sur l'accueil =================
  // Une offre annoncée par l'administrateur (supabase/annonces-partenaires.sql) s'affiche UNE fois, en petite fenêtre
  // fermable, sur l'accueil des abonnés qui suivent un club soutenu par ce partenaire (ou de tous si « Tous les abonnés »).
  // Le lien de la notification (/?offre=identifiant) l'ouvre directement.
  var POP = { annonces: [], charge: 0, el: null, force: null, attente: 0 };
  var CLE_VUES = 'cb-offres-vues';
  function vues() { try { var v = JSON.parse(localStorage.getItem(CLE_VUES) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function marquerVue(id) { var v = vues().filter(function (x) { return x !== id; }); v.unshift(id); try { localStorage.setItem(CLE_VUES, JSON.stringify(v.slice(0, 200))); } catch (e) {} }
  function chargerAnnonces() {
    var a = C(); if (!a) return;
    POP.charge = Date.now();
    a.db(function (c) { return c.rpc('annonces_partenaires'); }).then(function (r) { POP.annonces = Array.isArray(r) ? r : []; }, function () { POP.annonces = []; });
  }
  function mesClubs() {
    var st = window.CasaSite && window.CasaSite.state || {};
    return [].concat(Array.isArray(st.follows) ? st.follows : [], Array.isArray(st.favClubs) ? st.favClubs : []);
  }
  function aMontrer() {
    var enLigne = P.enLigne || [], parId = {};
    enLigne.forEach(function (f) { parId[f.id] = f; });
    if (POP.force) { var f0 = parId[POP.force]; if (f0 && partenaire(f0.partenaire_id)) return f0; if (P.enLigneOk && Date.now() - POP.attente > 15000) POP.force = null; return null; }
    var deja = vues(), miens = mesClubs();
    for (var i = 0; i < POP.annonces.length; i++) {
      var an = POP.annonces[i], f = parId[an.placement_id];
      if (!f || deja.indexOf(f.id) >= 0 || !partenaire(f.partenaire_id)) continue;
      if (an.public === 'tous' || (an.clubs || []).some(function (c) { return miens.indexOf(c) >= 0; })) return f;
    }
    return null;
  }
  function popLibre() {
    var S = window.CasaSite, st = S && S.state;
    if (!st || st.view !== 'home' || document.hidden || root || POP.el) return false;
    if (st.loginOpen || st.readerOpen || st.partnerId || st.menuOpen || st.moreOpen || st.searchOpen || st.cartOpen || st.customizeOpen || st.aiOpen) return false;
    if (window.CasaAdmin && window.CasaAdmin.isOpen && window.CasaAdmin.isOpen()) return false;
    if (document.querySelector('.cbp-dem-fond, #cbp, #cb-bv')) return false;
    return true;
  }
  var POP_CSS = '' +
    '#cbo-pop{position:fixed;right:20px;bottom:20px;z-index:900;width:340px;max-width:calc(100vw - 24px);background:#fff;color:#10283a;box-shadow:0 18px 50px rgba(8,22,34,.32);border-top:3px solid #f2b33d;font-family:"League Spartan",system-ui,sans-serif;animation:cboIn .35s ease-out}' +
    '@keyframes cboIn{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}' +
    '@media (prefers-reduced-motion:reduce){#cbo-pop{animation:none}}' +
    '#cbo-pop .cbo-x{position:absolute;top:8px;right:8px;width:34px;height:34px;border:0;background:rgba(16,40,58,.78);color:#fff;font-size:18px;line-height:1;cursor:pointer;z-index:1}' +
    '#cbo-pop .cbo-img{min-height:90px;background:#10283a;overflow:hidden;display:flex;align-items:center;justify-content:center}' +
    '#cbo-pop .cbo-img img{width:100%;height:auto;max-height:42vh;object-fit:contain;display:block}' +
    '#cbo-pop .cbo-img span{color:#f2b33d;font-weight:800;letter-spacing:.1em;text-transform:uppercase;font-size:13px}' +
    '#cbo-pop .cbo-c{padding:.85rem 1rem 1rem}' +
    '#cbo-pop .cbo-eb{font-size:10.5px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#8a6a1f}' +
    '#cbo-pop .cbo-k{font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#5b6b78;margin-top:.35rem}' +
    '#cbo-pop .cbo-t{font-weight:800;font-size:1.2rem;line-height:1.15;margin:.15rem 0 .35rem;text-transform:uppercase}' +
    '#cbo-pop .cbo-av{font-size:14px;line-height:1.35;margin:0 0 .6rem}#cbo-pop .cbo-av b{background:#10283a;color:#f2b33d;padding:1px 6px;margin-right:6px;font-size:12px}' +
    '#cbo-pop .cbo-btns{display:flex;gap:.5rem;align-items:center}' +
    '#cbo-pop .cbo-go{flex:1;min-height:44px;border:0;background:#10283a;color:#f2b33d;font:800 14px "League Spartan",system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;cursor:pointer}' +
    '#cbo-pop .cbo-later{min-height:44px;border:1px solid #c9d1d8;background:#fff;color:#10283a;font:700 14px "League Spartan",system-ui,sans-serif;padding:0 .9rem;cursor:pointer}' +
    '@media (max-width:640px){#cbo-pop{left:12px;right:12px;width:auto;bottom:calc(84px + env(safe-area-inset-bottom,0px))}#cbo-pop .cbo-img img{max-height:30vh}}';
  function fermerPop() { if (POP.el) { POP.el.remove(); POP.el = null; } document.removeEventListener('keydown', escPop); }
  function escPop(e) { if (e.key === 'Escape') fermerPop(); }
  function montrerPop(f) {
    if (!document.getElementById('cbo-css')) document.head.appendChild(E('style', { id: 'cbo-css', text: POP_CSS }));
    marquerVue(f.id); POP.force = null;
    var p = partenaire(f.partenaire_id) || {}, nom = p.name || f.partenaire_id;
    var voir = function () {
      stat(f.id, 'clic'); fermerPop();
      var S = window.CasaSite; if (!S) return;
      S.go('partners'); setTimeout(function () { S.setState({ partnerId: f.partenaire_id }); }, 60);
    };
    POP.el = E('div', { id: 'cbo-pop', role: 'dialog', 'aria-label': 'Nouveau chez ' + nom },
      E('button', { type: 'button', class: 'cbo-x', 'aria-label': 'Fermer', onclick: fermerPop }, '✕'),
      E('div', { class: 'cbo-img' }, f.image ? E('img', { src: f.image, alt: f.titre || '' }) : E('span', {}, nom)),
      E('div', { class: 'cbo-c' },
        E('div', { class: 'cbo-eb' }, 'Nouveau chez nos partenaires'),
        E('div', { class: 'cbo-k' }, nom + ' · ' + typeLabel(f.type)),
        E('div', { class: 'cbo-t' }, f.titre || ''),
        f.avantage ? E('p', { class: 'cbo-av' }, E('b', {}, 'BE+'), f.avantage) : null,
        E('div', { class: 'cbo-btns' },
          E('button', { type: 'button', class: 'cbo-go', onclick: voir }, 'Découvrir'),
          E('button', { type: 'button', class: 'cbo-later', onclick: fermerPop }, 'Plus tard'))));
    document.body.appendChild(POP.el);
    document.addEventListener('keydown', escPop);
    stat(f.id, 'vue');
  }
  function guetterPop() {
    if (Date.now() - POP.charge > 600000) chargerAnnonces(); // annonces relues toutes les 10 minutes
    if (POP.el && window.CasaSite && window.CasaSite.state && window.CasaSite.state.view !== 'home') { fermerPop(); return; }
    if (!popLibre()) { POP.pret = 0; return; }
    if (!POP.pret) { POP.pret = Date.now(); return; }
    if (Date.now() - POP.pret < 2500) return; // l'accueil s'affiche d'abord, la fenêtre arrive ensuite
    var f = aMontrer(); if (f) montrerPop(f);
  }

  // Démarrage : fiches publiées pour tous, et « suis-je un partenaire ? » à chaque connexion
  function demarrer() {
    var a = C(); if (!a) return;
    chargerEnLigne();
    try { var oq = new URLSearchParams(location.search).get('offre'); if (oq && /^[0-9a-f-]{36}$/i.test(oq)) { POP.force = oq; POP.attente = Date.now(); } } catch (e) {}
    // Lien d'une notification envoyée par un partenaire (/?partenaire=identifiant) : ouvre sa fiche
    try { var pq = new URLSearchParams(location.search).get('partenaire'); if (pq && /^[a-z0-9-]{1,60}$/.test(pq)) { var essais = 0, t = setInterval(function () { essais++; if (window.CasaSite && window.CasaSite.go) { clearInterval(t); window.CasaSite.go('partners', { partnerId: pq }); } else if (essais > 40) clearInterval(t); }, 250); } } catch (e) {}
    chargerAnnonces();
    setInterval(guetterPop, 1000);
    if (a.onChange) a.onChange(function () { chargerMoi(); });
    depuisAdresse();
    depuisLienContact();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(demarrer, 0); }); else setTimeout(demarrer, 0);

  return { open: ouvrir, close: fermer, pourSite: pourSite, recharger: chargerEnLigne, enLigne: function () { return P.enLigne.slice(); }, stat: stat,
    adminView: adminView, adminCharger: adminCharger, qr: ouvrirQR, lire: ouvrirLecture, contact: function (f, t, o) { var b = actionsValides(f.actions).filter(function (x) { return x.t === t; })[0] || { t: t || 'postuler', m: 'formulaire' }; ouvrirDemande(f, b, o); }, adminEnAttente: adminEnAttente, estPartenaire: function () { return !!P.mien; } };
})();
window.CasaEspacePartenaire = CasaEspacePartenaire;
