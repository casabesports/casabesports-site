/*!
 * Casa Besports — BE+ Prestations : KINSEMY Agency (image et carrière) et professionnels indépendants référencés.
 *
 *  1. Dans Ma trajectoire (onglets POTENTIEL et BE+ Carrière) : un encart « Image et carrière » ouvre le panneau des prestations.
 *  2. Panneau : catalogue (KINSEMY Agency + indépendants référencés), réservation (sans paiement en ligne : devis dans BE+),
 *     suivi pas à pas, livrables privés (lien sécurisé à durée limitée), validation par le client, autorisation de publication,
 *     facture et règlement notés par le prestataire, messages.
 *  3. Espace prestataire : demandes reçues, mes prestations (validées par BE+ avant publication), ma fiche, cahier des charges.
 *  4. Administration : Espace admin › Écosystème BE+ › Prestations (référencements, catalogue, réservations, cahier des charges).
 *
 * Rien n'est visible du public tant que l'admin n'ouvre pas les modules « kinsemy » (KINSEMY Agency) et « business » (indépendants).
 * Données et droits : supabase/prestations.sql (après supabase/ecosysteme.sql). Guide : docs/PRESTATIONS.md
 */
var CasaPresta = (typeof window !== 'undefined' && window.CasaPresta) || (function () {
  'use strict';

  // ---------------------------------------------------------------- référentiels
  var CATS = { pack_image: 'Pack Image Athlète', branding: 'Personal branding', shooting: 'Shooting photo', portrait_video: 'Portrait vidéo', highlights: 'Vidéos highlights',
    communication: 'Communication digitale', image_publique: 'Image publique', sponsoring: 'Dossier de sponsoring', partenaires: 'Recherche de partenaires',
    accompagnement: 'Accompagnement des sportifs', debutants: 'Accompagnement des débutants', redaction: 'Rédaction', preparation: 'Préparation physique', autre: 'Autre' };
  var IMAGE = ['pack_image', 'shooting', 'portrait_video', 'highlights'];
  var ETAPES = [['demande', 'Demande'], ['devis', 'Devis'], ['acceptee', 'Accord'], ['planifiee', 'Planifiée'], ['realisee', 'Réalisée'], ['livree', 'Livrée'], ['validee', 'Validée']];
  var STATUTS = { demande: 'Demande envoyée', devis: 'Devis reçu', acceptee: 'Devis accepté', planifiee: 'Planifiée', realisee: 'Réalisée', livree: 'Livrables à valider', validee: 'Terminée', annulee: 'Annulée', litige: 'Litige' };
  var STATUTS_P = { demande: 'Nouvelle demande', devis: 'Devis envoyé', acceptee: 'À planifier', planifiee: 'Planifiée', realisee: 'À livrer', livree: 'En attente de validation', validee: 'Terminée', annulee: 'Annulée', litige: 'Litige' };
  var PSTATUT = { brouillon: 'Brouillon', a_valider: 'À valider par BE+', publie: 'Publiée', retire: 'Retirée' };
  var FSTATUT = { demande: 'Demande en cours d’examen', reference: 'Référencé BE+', suspendu: 'Suspendu', refuse: 'Refusé' };
  var ACTIVITES = { photographe: 'Photographe', videaste: 'Vidéaste', redacteur: 'Rédacteur, journaliste', createur: 'Créateur de contenus', preparateur: 'Préparateur physique',
    coach: 'Coach, consultant', graphiste: 'Graphiste', communication: 'Chargé de communication', autre: 'Autre' };
  var PUBLICS = { sportif: 'Sportifs', jeune: 'Jeunes sportifs', entraineur: 'Entraîneurs', club: 'Clubs', photographe: 'Photographes', videaste: 'Vidéastes', redacteur: 'Rédacteurs', createur: 'Créateurs' };
  var BUCKET = 'be-prestations', LIEN_JOURS = 7;

  // ---------------------------------------------------------------- outils
  function el(tag, attrs) {
    var e = document.createElement(tag); attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) { var v = attrs[k]; if (v == null || v === false) return;
      if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v;
      else if (k === 'value') e.value = v; else if (k === 'checked') e.checked = !!v; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2).toLowerCase(), v); else e.setAttribute(k, v === true ? '' : v); });
    for (var i = 2; i < arguments.length; i++) add(e, arguments[i]);
    return e;
  }
  // add(parent, enfant1, enfant2, …) : accepte plusieurs enfants (et des tableaux) ; null et false sont ignorés
  function add(e, c) {
    if (arguments.length > 2) { for (var i = 1; i < arguments.length; i++) add(e, arguments[i]); return; }
    if (c == null || c === false) return; if (Array.isArray(c)) { c.forEach(function (x) { add(e, x); }); return; } e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
  }
  function A() { return window.CasaAuth && window.CasaAuth.on ? window.CasaAuth : null; }
  function moi() { var a = A(); return a && a.user ? a.user.id : null; }
  function db(fn) { var a = A(); return a ? a.db(fn) : Promise.reject(new Error('Comptes non configurés')); }
  function Eco() { return window.CasaEco || null; }
  function estSql(e) { return /be_[a-z_]+|does not exist|PGRST20[25]|42P01|42883|schema cache/i.test(String((e && (e.message || e.code)) || e || '')); }
  function msg(e) { return String((e && e.message) || e || 'Erreur'); }
  function eur(n) { return (Number(n) || 0).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 2, minimumFractionDigits: 0 }); }
  function dateFr(s, h) { if (!s) return ''; var d = new Date(String(s).length === 10 ? s + 'T12:00:00' : s); if (isNaN(d)) return '';
    return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) + (h ? ' à ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : ''); }
  function txt(v, max) { return String(v == null ? '' : v).trim().slice(0, max || 200); }
  function num(v) { var n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (x) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]; }); }
  function prix(p) {
    if (p.prix_mode === 'fixe' && p.prix_min != null) return eur(p.prix_min);
    if (p.prix_mode === 'fourchette' && p.prix_min != null) return eur(p.prix_min) + (p.prix_max != null ? ' à ' + eur(p.prix_max) : ' et plus');
    return 'Sur devis';
  }
  function prixNote(p) { return p.prix_mode !== 'devis' && !p.tarif_valide ? 'Tarif indicatif, à confirmer' : ''; }
  function csv(nom, entetes, lignes) {
    var q = function (v) { v = v == null ? '' : String(v); return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var t = '\ufeff' + [entetes].concat(lignes).map(function (l) { return l.map(q).join(';'); }).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv;charset=utf-8' })); a.download = nom; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function cahier() { var E = Eco(), m = E && E._etat.modules && E._etat.modules.business; var c = m && m.reglages && m.reglages.cahier; return c && c.texte ? c : { version: 1, texte: '' }; }
  function ouvertK() { var E = Eco(); return !!E && E.ouvert('kinsemy'); }
  function ouvertB() { var E = Eco(); return !!E && E.ouvert('business'); }

  // ---------------------------------------------------------------- état
  var P = { charge: null, sql: true, catalogue: [], publics: {}, resas: [], fiche: null, orgs: [], suivi: {}, livrables: {}, vue: 'catalogue', resa: null, cat: '', qui: '', ctx: null };

  function charger() {
    var u = moi();
    var q = function (f, def) { return db(f).catch(function (e) { if (estSql(e)) P.sql = false; return def; }); };
    P.sql = true;
    P.charge = Promise.all([
      q(function (c) { return c.from('be_prestations').select('*').order('ordre').order('titre'); }, []),
      q(function (c) { return c.rpc('be_prestataires_publics'); }, []),
      u ? q(function (c) { return c.from('be_reservations').select('*').order('cree_le', { ascending: false }).limit(500); }, []) : Promise.resolve([]),
      u ? q(function (c) { return c.from('be_prestataires').select('*').eq('user_id', u).maybeSingle(); }, null) : Promise.resolve(null),
      u ? db(function (c) { return c.rpc('be_mes_organisations'); }).catch(function () { return []; }) : Promise.resolve([])
    ]).then(function (r) {
      P.catalogue = r[0] || []; P.publics = {}; (r[1] || []).forEach(function (x) { P.publics[x.user_id] = x; });
      P.resas = r[2] || []; P.fiche = r[3] || null;
      P.orgs = (r[4] || []).filter(function (o) { return o.statut !== 'suspendu' && (o.gestionnaire || (o.permissions || []).indexOf('prestations') >= 0); });
      return P;
    });
    return P.charge;
  }
  function estAdmin() { var E = Eco(); return !!E && E._etat.admin; }
  function orgIds() { return P.orgs.map(function (o) { return o.id; }); }
  function cotePresta(r) { return (r.prestataire_id && r.prestataire_id === moi()) || (r.org_id && orgIds().indexOf(r.org_id) >= 0); }
  function estPresta() { return !!(P.fiche && P.fiche.statut === 'reference') || P.orgs.length > 0; }
  function nomOrg(id) { var o = P.orgs.filter(function (x) { return x.id === id; })[0]; return o ? o.nom : (P.catalogue.filter(function (p) { return p.org_id === id; }).length ? 'KINSEMY Agency' : 'Agence partenaire'); }
  function auteur(p) {
    if (p.org_id) return { nom: /kinsemy/i.test(nomOrg(p.org_id)) || p.module_id === 'kinsemy' ? 'KINSEMY Agency' : nomOrg(p.org_id), type: 'Agence partenaire de BE+' };
    var f = P.publics[p.prestataire_id] || (P.fiche && P.fiche.user_id === p.prestataire_id ? P.fiche : null);
    return { nom: f ? f.nom_pro : 'Professionnel référencé', type: f ? (ACTIVITES[f.activite] || 'Indépendant') + (f.zone ? ' · ' + f.zone : '') : 'Indépendant référencé BE+' };
  }

  // ---------------------------------------------------------------- encart dans Ma trajectoire (POTENTIEL et BE+ Carrière)
  function bloc(ctx, ou) {
    var E = Eco(); if (!E) return null;
    var vk = E.visible('kinsemy'), vb = E.visible('business');
    if (!vk && !vb) return null;
    var ouvert = E.ouvert('kinsemy') || E.ouvert('business');
    var sec = el('section', { class: 'tj-box eco-box bp-encart' });
    add(sec, el('div', { class: 'eco-box-h' }, el('div', null, el('span', { class: 'tj-k' }, vk ? 'Avec KINSEMY Agency · partenaire BE+' : 'Professionnels référencés BE+'),
      el('h2', { class: 'tj-h2' }, 'Image et carrière')), E.etiquette(vk ? 'kinsemy' : 'business')));
    add(sec, el('p', { class: 'tj-muted' }, ou === 'potentiel'
      ? 'Shooting, portrait vidéo et highlights pour montrer votre POTENTIEL aux clubs et aux recruteurs. Vos fichiers vous sont livrés dans BE+ et rien n’est publié sans votre accord.'
      : 'Pack Image Athlète, personal branding, dossier de sponsoring, accompagnement des débutants, et les prestations des photographes, vidéastes et rédacteurs référencés par BE+.'));
    if (!ouvert) {
      var m = E._etat.modules[vk ? 'kinsemy' : 'business'];
      add(sec, el('p', { class: 'tj-info' }, 'Ce service est en préparation : il n’est pas encore disponible. Donnez votre avis pour être prévenu à son ouverture.'));
      if (m && m.reglages && m.reglages.sondage) add(sec, el('button', { type: 'button', class: 'tj-btn tj-btn-s', onclick: function () { E.ouvrirSondage(m.reglages.sondage, 'site'); } }, 'Donner mon avis (3 min)'));
      return sec;
    }
    var row = el('div', { class: 'tj-row' },
      el('button', { type: 'button', class: 'tj-btn tj-btn-s', onclick: function () { ouvrir({ source: ou }); } }, 'Voir les prestations'),
      moi() ? el('button', { type: 'button', class: 'tj-btn tj-btn-s eco-btn2', onclick: function () { ouvrir({ source: ou, vue: 'resas' }); } }, 'Mes réservations') : null,
      ou === 'carriere' && E.ouvert('business') ? el('button', { type: 'button', class: 'tj-lnk', onclick: function () { ouvrir({ source: ou, vue: estPresta() ? 'pro' : 'devenir' }); } }, 'Je suis prestataire') : null);
    add(sec, row);
    return sec;
  }

  // ---------------------------------------------------------------- panneau plein écran
  var R = null;   // racine
  function ouvrir(opts) {
    opts = opts || {};
    var E = Eco(); if (!E) return;
    fermer();
    P.source = opts.source || 'catalogue'; P.vue = opts.vue || 'catalogue'; P.resa = opts.resa || null;
    R = el('div', { id: 'bp', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Image et carrière' });
    P.back = document.activeElement; P.ovf = document.body.style.overflow; document.body.style.overflow = 'hidden';
    R.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (R.querySelector('.bp-modal')) fermerModal(); else fermer(); } });
    document.body.appendChild(R);
    draw();
    E.charger().then(charger).then(function () { if (P.resa) P.vue = 'resa'; draw(); if (P.resa) chargerResa(P.resa);
      if (opts.fiche) { var p = P.catalogue.filter(function (x) { return x.id === opts.fiche; })[0]; if (p) fiche(p); } });
  }
  function fermer() {
    if (!R) return; R.remove(); R = null; document.body.style.overflow = P.ovf || '';
    var b = P.back; if (b && b.focus) try { b.focus(); } catch (e) {}
  }
  function say(t) {
    if (!R) return; var o = R.querySelector('.bp-toast'); if (o) o.remove();
    var n = el('div', { class: 'bp-toast', role: 'status' }, t); R.appendChild(n); setTimeout(function () { n.remove(); }, 3600);
  }
  function aller(v, id) { P.vue = v; if (id !== undefined) P.resa = id; draw(); var m = R && R.querySelector('.bp-main'); if (m) m.scrollTop = 0; if (v === 'resa' && P.resa) chargerResa(P.resa); }

  function draw() {
    if (!R) return; R.innerHTML = '';
    var E = Eco(), u = moi();
    var onglets = [['catalogue', 'Prestations']];
    if (u) onglets.push(['resas', 'Mes réservations' + (nbAction('client') ? ' (' + nbAction('client') + ')' : '')]);
    if (u && (estPresta() || (P.fiche && P.fiche.statut !== 'refuse'))) onglets.push(['pro', 'Espace prestataire' + (nbAction('presta') ? ' (' + nbAction('presta') + ')' : '')]);
    else if (u && ouvertB()) onglets.push(['devenir', 'Devenir prestataire']);
    add(R, el('header', { class: 'bp-top' },
      el('div', { class: 'bp-brand' }, el('span', { class: 'bp-k' }, 'BE+ · Prestations'), el('b', null, 'Image et carrière')),
      el('button', { type: 'button', class: 'bp-x', onclick: fermer }, 'Fermer')));
    var actif = P.vue === 'resa' ? (P.resaCote === 'presta' ? 'pro' : 'resas') : P.vue === 'fiche' ? 'pro' : P.vue;
    add(R, el('nav', { class: 'bp-tabs', 'aria-label': 'Rubriques' }, onglets.map(function (o) {
      return el('button', { type: 'button', class: 'bp-tab' + (actif === o[0] ? ' is-on' : ''), 'aria-current': actif === o[0] ? 'page' : null, onclick: function () { aller(o[0]); } }, o[1]);
    })));
    var main = el('main', { class: 'bp-main' }), wrap = el('div', { class: 'bp-wrap' }); add(main, wrap); add(R, main);
    if (!P.charge) { add(wrap, el('p', { class: 'bp-muted' }, 'Chargement…')); return; }
    if (!P.sql && estAdmin()) add(wrap, el('p', { class: 'bp-info is-warn' }, 'Mise en service à terminer : lancez supabase/prestations.sql dans Supabase (guide docs/PRESTATIONS.md).'));
    var etats = [E && E.etiquette('kinsemy'), E && E.etiquette('business')].filter(Boolean);
    if (etats.length && estAdmin()) add(wrap, el('div', { class: 'bp-etats' }, el('span', { class: 'bp-muted' }, 'Aperçu administrateur : '), etats.map(function (x, i) { return [i ? ' ' : '', x]; })));
    if (P.vue === 'catalogue') vueCatalogue(wrap);
    else if (P.vue === 'resas') vueResas(wrap);
    else if (P.vue === 'pro') vuePro(wrap);
    else if (P.vue === 'devenir') vueDevenir(wrap);
    else if (P.vue === 'fiche') vueDevenir(wrap, true);
    else if (P.vue === 'resa') vueResa(wrap);
  }
  function nbAction(cote) {
    var u = moi(); if (!u) return 0;
    return P.resas.filter(function (r) {
      if (cote === 'client') return r.client_id === u && (r.statut === 'devis' || r.statut === 'livree');
      return cotePresta(r) && (r.statut === 'demande' || r.statut === 'acceptee' || r.statut === 'realisee');
    }).length;
  }

  // ---------------------------------------------------------------- catalogue
  function vueCatalogue(wrap) {
    var liste = P.catalogue.filter(function (p) { return p.statut === 'publie' && (p.module_id === 'kinsemy' ? ouvertK() : ouvertB()); });
    add(wrap, el('section', { class: 'bp-hero' },
      el('span', { class: 'bp-k' }, 'Image · Carrière · Visibilité'),
      el('h1', { class: 'bp-h1' }, 'Faites-vous connaître'),
      el('p', null, 'Des prestations pensées pour les sportifs, les clubs et les créateurs du sport. Vous demandez, le professionnel vous répond par un devis dans BE+ : aucun paiement en ligne, aucun engagement avant votre accord.')));
    var cats = Object.keys(CATS).filter(function (k) { return liste.some(function (p) { return p.categorie === k; }); });
    var aK = liste.some(function (p) { return p.org_id; }), aI = liste.some(function (p) { return p.prestataire_id; });
    if (aK && aI) add(wrap, el('div', { class: 'bp-seg', role: 'radiogroup', 'aria-label': 'Proposé par' }, [['', 'Tous'], ['k', 'KINSEMY Agency'], ['i', 'Indépendants référencés']].map(function (x) {
      return el('button', { type: 'button', role: 'radio', 'aria-checked': P.qui === x[0] ? 'true' : 'false', class: 'bp-segb' + (P.qui === x[0] ? ' is-on' : ''), onclick: function () { P.qui = x[0]; draw(); } }, x[1]);
    })));
    if (cats.length > 1) add(wrap, el('div', { class: 'bp-chips' }, [['', 'Tout']].concat(cats.map(function (k) { return [k, CATS[k]]; })).map(function (x) {
      return el('button', { type: 'button', class: 'bp-chip' + (P.cat === x[0] ? ' is-on' : ''), 'aria-pressed': P.cat === x[0] ? 'true' : 'false', onclick: function () { P.cat = x[0]; draw(); } }, x[1]);
    })));
    var l = liste.filter(function (p) { return (!P.cat || p.categorie === P.cat) && (!P.qui || (P.qui === 'k' ? !!p.org_id : !!p.prestataire_id)); });
    if (!l.length) {
      add(wrap, el('p', { class: 'bp-info' }, liste.length ? 'Aucune prestation dans cette catégorie.' : 'Aucune prestation n’est encore proposée. Revenez bientôt.'));
      if (estAdmin() && !liste.length) add(wrap, el('p', { class: 'bp-muted' }, 'Administrateur : publiez les prestations dans Espace admin › Écosystème BE+ › Prestations, puis ouvrez les modules « Image et carrière » (KINSEMY Agency) et « BE+ Business » (indépendants).'));
      return;
    }
    add(wrap, el('div', { class: 'bp-grille' }, l.map(function (p) {
      var a = auteur(p);
      return el('article', { class: 'bp-carte' + (p.org_id ? ' is-k' : '') },
        el('span', { class: 'bp-k bp-k-ink' }, CATS[p.categorie] || 'Prestation'),
        el('h3', { class: 'bp-h3' }, p.titre),
        p.accroche ? el('p', { class: 'bp-acc' }, p.accroche) : null,
        el('p', { class: 'bp-par' }, el('b', null, a.nom), el('span', null, ' · ' + a.type)),
        el('div', { class: 'bp-prix' }, el('b', null, prix(p)), prixNote(p) ? el('small', null, prixNote(p)) : null, p.delai ? el('small', null, 'Délai : ' + p.delai) : null),
        el('button', { type: 'button', class: 'bp-btn', onclick: function () { fiche(p); } }, 'Détails et demande'));
    })));
    add(wrap, el('p', { class: 'bp-muted bp-legal' }, 'BE+ met en relation et suit la prestation. Le professionnel établit son devis et sa facture. Les contrats sportifs et transferts ne sont pas proposés ici : ils relèvent des agents sportifs licenciés.'));
  }

  function fiche(p) {
    var a = auteur(p), u = moi(), user = A() && A().user, meta = (user && user.user_metadata) || {};
    var f = { client_nom: meta.name || meta.full_name || '', client_email: (user && user.email) || '', client_tel: '', date_souhaitee: '', lieu: '', message: '', pour_mineur: false, tuteur_nom: '', tuteur_email: '', accord_droit_image: false };
    var crr = window.CasaEco && window.CasaEco.carriere ? window.CasaEco.carriere() : null, mineurProfil = !!(crr && crr.mineur);
    var corps = el('div', null,
      el('p', { class: 'bp-par' }, el('b', null, a.nom), el('span', null, ' · ' + a.type)),
      el('div', { class: 'bp-prix' }, el('b', null, prix(p)), prixNote(p) ? el('small', null, prixNote(p)) : null, p.delai ? el('small', null, 'Délai : ' + p.delai) : null),
      p.description ? el('p', null, p.description) : null,
      p.livrables ? el('div', { class: 'bp-livr' }, el('span', { class: 'bp-lbl' }, 'Ce que vous recevez'), el('p', null, p.livrables)) : null,
      (p.publics || []).length ? el('p', { class: 'bp-muted' }, 'Pour : ' + p.publics.map(function (x) { return PUBLICS[x] || x; }).join(', ')) : null);
    if (!u) {
      add(corps, el('p', { class: 'bp-info' }, 'Connectez-vous à votre compte BE+ pour envoyer une demande et suivre la prestation.'));
      add(corps, el('button', { type: 'button', class: 'bp-btn', onclick: function () { fermer(); if (window.CasaSite && window.CasaSite.setState) window.CasaSite.setState({ loginOpen: true, linkSent: false, formError: '', loginMode: 'password', resetSent: false }); } }, 'Me connecter'));
      return modal(p.titre, corps);
    }
    var tuteur = el('div', { class: 'bp-tuteur', hidden: !(f.pour_mineur || mineurProfil) },
      lab('Nom du parent ou tuteur', inp(f, 'tuteur_nom', '', 120)), lab('E-mail du parent ou tuteur', inp(f, 'tuteur_email', '', 200, 'email')),
      el('p', { class: 'bp-muted' }, 'Pour un mineur, la prestation n’est planifiée qu’après validation de l’accord parental par BE+.'));
    if (mineurProfil) f.pour_mineur = true;
    add(corps, el('h3', { class: 'bp-h3 bp-sep' }, 'Votre demande'),
      el('div', { class: 'bp-2' }, lab('Nom', inp(f, 'client_nom', '', 120)), lab('E-mail', inp(f, 'client_email', '', 200, 'email'))),
      el('div', { class: 'bp-2' }, lab('Téléphone (facultatif)', inp(f, 'client_tel', '', 40, 'tel')), lab('Date souhaitée (facultatif)', inp(f, 'date_souhaitee', '', 10, 'date'))),
      lab('Lieu (club, ville)', inp(f, 'lieu', 'Ex. : stade Maurice-Postaire, Cherbourg', 200)),
      lab('Votre besoin', zone(f, 'message', 'Discipline, niveau, objectif (recrutement, sponsor, réseaux…), contraintes.', 3000)),
      mineurProfil ? el('p', { class: 'bp-info is-warn' }, 'Votre profil indique que vous avez moins de 18 ans.') :
        el('label', { class: 'bp-case' }, el('input', { type: 'checkbox', onchange: function (e) { f.pour_mineur = e.target.checked; tuteur.hidden = !e.target.checked; } }), ' La prestation concerne une personne de moins de 18 ans'),
      tuteur,
      p.droit_image || IMAGE.indexOf(p.categorie) >= 0 ? el('label', { class: 'bp-case' }, el('input', { type: 'checkbox', onchange: function (e) { f.accord_droit_image = e.target.checked; } }),
        ' J’accepte d’être photographié(e) ou filmé(e) pour cette prestation. Les images me sont livrées ; leur publication par le prestataire demande mon autorisation séparée.') : null,
      el('p', { class: 'bp-muted' }, 'Vos coordonnées sont transmises au seul prestataire choisi, pour cette demande. Aucun paiement en ligne : vous recevez un devis dans BE+.'));
    modal(p.titre, corps, function () {
      if (!txt(f.client_nom) || !txt(f.client_email)) { say('Indiquez votre nom et votre e-mail.'); return; }
      if ((p.droit_image || IMAGE.indexOf(p.categorie) >= 0) && !f.accord_droit_image) { say('Cochez l’accord de droit à l’image.'); return; }
      if (f.pour_mineur && (!txt(f.tuteur_nom) || !txt(f.tuteur_email))) { say('Indiquez le nom et l’e-mail du parent ou tuteur.'); return; }
      var row = { prestation_id: p.id, client_nom: txt(f.client_nom, 120), client_email: txt(f.client_email, 200), client_tel: txt(f.client_tel, 40) || null,
        date_souhaitee: f.date_souhaitee || null, lieu: txt(f.lieu, 200) || null, message: txt(f.message, 3000) || null, pour_mineur: !!f.pour_mineur,
        tuteur_nom: f.pour_mineur ? txt(f.tuteur_nom, 120) : null, tuteur_email: f.pour_mineur ? txt(f.tuteur_email, 200) : null, accord_droit_image: !!f.accord_droit_image,
        source: ['potentiel', 'carriere', 'sondage', 'lien'].indexOf(P.source) >= 0 ? P.source : 'catalogue' };
      db(function (c) { return c.from('be_reservations').insert(row).select('*'); }).then(function (r) {
        fermerModal(); say('Demande envoyée. Le prestataire vous répond dans « Mes réservations ».');
        var x = r && r[0]; if (x) P.resas.unshift(x);
        aller('resas');
      }, function (e) { say(estSql(e) ? 'Les réservations ouvrent bientôt.' : msg(e)); });
    }, null, 'Envoyer la demande');
  }

  // ---------------------------------------------------------------- mes réservations (client)
  function vueResas(wrap) {
    var u = moi(), l = P.resas.filter(function (r) { return r.client_id === u; });
    add(wrap, el('h1', { class: 'bp-h1 bp-h1-s' }, 'Mes réservations'));
    if (!l.length) { add(wrap, el('p', { class: 'bp-info' }, 'Vous n’avez encore rien demandé.'), el('button', { type: 'button', class: 'bp-btn', onclick: function () { aller('catalogue'); } }, 'Voir les prestations')); return; }
    add(wrap, listeResas(l, 'client'));
  }
  function listeResas(l, cote) {
    var lab2 = cote === 'client' ? STATUTS : STATUTS_P;
    return el('ul', { class: 'bp-list' }, l.map(function (r) {
      var urgent = cote === 'client' ? (r.statut === 'devis' || r.statut === 'livree') : (r.statut === 'demande' || r.statut === 'acceptee' || r.statut === 'realisee');
      return el('li', { class: 'bp-li' }, el('button', { type: 'button', class: 'bp-li-b', onclick: function () { P.resaCote = cote === 'client' ? 'client' : 'presta'; aller('resa', r.id); } },
        el('span', { class: 'bp-li-t' }, el('b', null, r.titre || 'Prestation'), el('span', { class: 'bp-muted' }, [r.ref, cote === 'client' ? '' : r.client_nom, dateFr(r.cree_le)].filter(Boolean).join(' · '))),
        el('span', { class: 'bp-pill bp-s-' + r.statut + (urgent ? ' is-urgent' : '') }, lab2[r.statut] || r.statut)));
    }));
  }

  // ---------------------------------------------------------------- détail d'une réservation (client, prestataire ou admin)
  function chargerResa(id) {
    return Promise.all([
      db(function (c) { return c.from('be_resa_suivi').select('*').eq('resa_id', id).order('cree_le'); }).catch(function () { return []; }),
      db(function (c) { return c.from('be_livrables').select('*').eq('resa_id', id).order('cree_le'); }).catch(function () { return []; }),
      P.resas.some(function (r) { return r.id === id; }) ? Promise.resolve(null) : db(function (c) { return c.from('be_reservations').select('*').eq('id', id).maybeSingle(); }).catch(function () { return null; })
    ]).then(function (r) { P.suivi[id] = r[0] || []; P.livrables[id] = r[1] || []; if (r[2]) P.resas.push(r[2]); if (P.vue === 'resa' && P.resa === id) draw(); });
  }
  function maj(r, champs, ok) {
    return db(function (c) { return c.from('be_reservations').update(champs).eq('id', r.id).select('*'); }).then(function (x) {
      var n = x && x[0]; if (n) Object.assign(r, n); if (ok) say(ok); chargerResa(r.id); draw();
    }, function (e) { say(msg(e)); });
  }
  function vueResa(wrap) {
    var r = P.resas.filter(function (x) { return x.id === P.resa; })[0];
    if (!r) { add(wrap, el('p', { class: 'bp-muted' }, 'Chargement…')); return; }
    var u = moi(), client = r.client_id === u, presta = cotePresta(r), adm = estAdmin() && !client && !presta;
    var cote = presta ? 'presta' : 'client';
    add(wrap, el('button', { type: 'button', class: 'bp-lnk', onclick: function () { aller(presta ? 'pro' : 'resas'); } }, '← Retour'));
    add(wrap, el('div', { class: 'bp-resa-h' }, el('div', null, el('span', { class: 'bp-k bp-k-ink' }, r.ref + (adm ? ' · vue administrateur' : '')), el('h1', { class: 'bp-h1 bp-h1-s' }, r.titre || 'Prestation')),
      el('span', { class: 'bp-pill bp-s-' + r.statut }, (cote === 'presta' ? STATUTS_P : STATUTS)[r.statut])));
    // frise des étapes
    var i = ETAPES.map(function (x) { return x[0]; }).indexOf(r.statut);
    if (r.statut !== 'annulee') add(wrap, el('ol', { class: 'bp-frise', 'aria-label': 'Étapes' }, ETAPES.map(function (x, k) {
      return el('li', { class: k < i ? 'is-fait' : k === i ? 'is-ici' : '', 'aria-current': k === i ? 'step' : null }, el('span', null, x[1]));
    })));
    if (r.pour_mineur) add(wrap, el('p', { class: 'bp-info is-warn' }, 'Mineur : la prestation n’est planifiée qu’après validation de l’accord parental par BE+' + (r.tuteur_nom ? ' (parent ou tuteur : ' + r.tuteur_nom + ')' : '') + '.'));
    if (r.statut === 'litige') add(wrap, el('p', { class: 'bp-info is-warn' }, 'Un litige est signalé. BE+ est prévenu et vous recontacte. Vous pouvez continuer à échanger ci-dessous.'));

    // informations
    var infos = [['Demandé le', dateFr(r.cree_le)], ['Date souhaitée', dateFr(r.date_souhaitee)], ['Lieu', r.lieu], ['Date prévue', dateFr(r.date_prevue, true)],
      ['Devis', r.devis_montant != null ? eur(r.devis_montant) : ''], ['Facture', r.facture_ref ? r.facture_ref + (r.facture_montant != null ? ' · ' + eur(r.facture_montant) : '') : ''],
      ['Règlement', r.facture_ref ? { a_regler: 'À régler au prestataire', regle: 'Réglé', sans_objet: 'Sans objet' }[r.reglement] : '']];
    if (presta || adm) infos.unshift(['Client', [r.client_nom, r.client_email, r.client_tel].filter(Boolean).join(' · ')]);
    add(wrap, el('section', { class: 'bp-box' }, el('dl', { class: 'bp-dl' }, infos.filter(function (x) { return x[1]; }).map(function (x) { return [el('dt', null, x[0]), el('dd', null, x[1])]; })),
      r.message ? el('div', { class: 'bp-livr' }, el('span', { class: 'bp-lbl' }, 'Besoin exprimé'), el('p', null, r.message)) : null,
      r.devis_detail ? el('div', { class: 'bp-livr' }, el('span', { class: 'bp-lbl' }, 'Détail du devis'), el('p', null, r.devis_detail)) : null,
      el('div', { class: 'bp-row' }, el('button', { type: 'button', class: 'bp-lnk', onclick: function () { recap(r); } }, 'Récapitulatif imprimable (PDF)'))));

    // actions
    var act = el('div', { class: 'bp-row' });
    if (client) {
      if (r.statut === 'devis') { add(act, el('button', { type: 'button', class: 'bp-btn', onclick: function () { if (window.confirm('Accepter ce devis de ' + eur(r.devis_montant) + ' ? Le règlement se fait directement auprès du prestataire.')) maj(r, { statut: 'acceptee' }, 'Devis accepté'); } }, 'Accepter le devis')); }
      if (r.statut === 'livree') add(act, el('button', { type: 'button', class: 'bp-btn', onclick: function () {
        var l = P.livrables[r.id] || []; if (l.some(function (x) { return x.statut !== 'valide'; }) && !window.confirm('Certains fichiers ne sont pas encore validés. Terminer quand même ?')) return;
        maj(r, { statut: 'validee' }, 'Merci ! Prestation terminée.'); } }, 'Valider la livraison'));
      if (['demande', 'devis', 'acceptee', 'planifiee'].indexOf(r.statut) >= 0) add(act, el('button', { type: 'button', class: 'bp-btn bp-ghost', onclick: function () { if (window.confirm('Annuler cette demande ?')) maj(r, { statut: 'annulee' }, 'Demande annulée'); } }, 'Annuler'));
    }
    if (presta) {
      if (r.statut === 'demande' || r.statut === 'devis') add(wrap, formDevis(r));
      if (r.statut === 'acceptee' || r.statut === 'planifiee') add(wrap, formPlanif(r));
      if (r.statut === 'planifiee') add(act, el('button', { type: 'button', class: 'bp-btn', onclick: function () { maj(r, { statut: 'realisee' }, 'Prestation réalisée : déposez les livrables'); } }, 'Marquer comme réalisée'));
      if (r.statut === 'realisee') add(act, el('button', { type: 'button', class: 'bp-btn', onclick: function () {
        if (!(P.livrables[r.id] || []).length && !window.confirm('Aucun livrable déposé. Marquer comme livrée quand même ?')) return; maj(r, { statut: 'livree' }, 'Livraison signalée au client'); } }, 'Marquer comme livrée'));
      if (['demande', 'devis', 'acceptee', 'planifiee'].indexOf(r.statut) >= 0) add(act, el('button', { type: 'button', class: 'bp-btn bp-ghost', onclick: function () { if (window.confirm('Annuler cette réservation ?')) maj(r, { statut: 'annulee' }, 'Réservation annulée'); } }, 'Annuler'));
    }
    if ((client || presta) && ['annulee', 'demande', 'litige'].indexOf(r.statut) < 0) add(act, el('button', { type: 'button', class: 'bp-lnk', onclick: function () { if (window.confirm('Signaler un problème à BE+ ? La réservation passe en litige.')) maj(r, { statut: 'litige' }, 'BE+ est prévenu'); } }, 'Signaler un problème'));
    if (adm) add(act, el('label', { class: 'bp-lab bp-inl' }, el('span', { class: 'bp-lbl' }, 'Étape (administrateur)'), el('select', { class: 'bp-in', onchange: function (e) { maj(r, { statut: e.target.value }, 'Étape modifiée'); } },
      Object.keys(STATUTS).map(function (k) { var o = el('option', { value: k }, STATUTS[k]); if (k === r.statut) o.selected = true; return o; }))));
    if (act.childNodes.length) add(wrap, act);
    if ((presta || adm) && ['realisee', 'livree', 'validee', 'litige'].indexOf(r.statut) >= 0) add(wrap, formFacture(r));

    // livrables
    add(wrap, boiteLivrables(r, client, presta || adm));
    // suivi
    add(wrap, boiteSuivi(r));
  }
  function formDevis(r) {
    var f = { devis_montant: r.devis_montant == null ? '' : r.devis_montant, devis_detail: r.devis_detail || '' };
    return el('section', { class: 'bp-box' }, el('h2', { class: 'bp-h2' }, r.statut === 'devis' ? 'Modifier le devis' : 'Envoyer un devis'),
      el('div', { class: 'bp-2' }, lab('Montant TTC (€)', inp(f, 'devis_montant', '', 10, 'number')), el('span')),
      lab('Détail (ce qui est inclus, durée, nombre de photos, délai)', zone(f, 'devis_detail', '', 3000)),
      el('p', { class: 'bp-muted' }, 'Le client accepte le devis dans BE+. Vous facturez et encaissez directement : BE+ n’encaisse rien à votre place.'),
      el('button', { type: 'button', class: 'bp-btn', onclick: function () { var m = num(f.devis_montant); if (!m) { say('Indiquez le montant du devis.'); return; }
        maj(r, { statut: 'devis', devis_montant: m, devis_detail: txt(f.devis_detail, 3000) || null }, 'Devis envoyé au client'); } }, 'Envoyer le devis'));
  }
  function formPlanif(r) {
    var v = r.date_prevue ? new Date(r.date_prevue) : null, f = { d: v ? new Date(v.getTime() - v.getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : '' };
    return el('section', { class: 'bp-box' }, el('h2', { class: 'bp-h2' }, 'Planifier'),
      lab('Date et heure', inp(f, 'd', '', 16, 'datetime-local')),
      el('button', { type: 'button', class: 'bp-btn', onclick: function () { if (!f.d) { say('Choisissez une date.'); return; } maj(r, { statut: 'planifiee', date_prevue: new Date(f.d).toISOString() }, 'Rendez-vous enregistré'); } }, r.statut === 'planifiee' ? 'Changer la date' : 'Planifier'));
  }
  function formFacture(r) {
    var f = { facture_ref: r.facture_ref || '', facture_montant: r.facture_montant == null ? (r.devis_montant == null ? '' : r.devis_montant) : r.facture_montant, reglement: r.reglement || 'a_regler' };
    return el('section', { class: 'bp-box' }, el('h2', { class: 'bp-h2' }, 'Facture et règlement'),
      el('p', { class: 'bp-muted' }, 'Notez la facture que vous avez émise. Le montant sert au suivi commercial et au calcul de la commission prévue dans votre accord avec BE+.'),
      el('div', { class: 'bp-2' }, lab('N° de facture', inp(f, 'facture_ref', 'Ex. : 2026-042', 60)), lab('Montant facturé TTC (€)', inp(f, 'facture_montant', '', 10, 'number'))),
      lab('Règlement', sel(f, 'reglement', [['a_regler', 'À régler'], ['regle', 'Réglé'], ['sans_objet', 'Sans objet']])),
      el('button', { type: 'button', class: 'bp-btn bp-btn-s', onclick: function () { maj(r, { facture_ref: txt(f.facture_ref, 60) || null, facture_montant: num(f.facture_montant), reglement: f.reglement }, 'Facture enregistrée'); } }, 'Enregistrer'));
  }
  function boiteLivrables(r, client, cotePro) {
    var l = P.livrables[r.id] || [];
    var sec = el('section', { class: 'bp-box' }, el('h2', { class: 'bp-h2' }, 'Livrables'),
      el('p', { class: 'bp-muted' }, 'Fichiers privés : seuls vous, le prestataire et BE+ y avez accès. Les liens de téléchargement expirent après ' + LIEN_JOURS + ' jours.'));
    if (!l.length) add(sec, el('p', { class: 'bp-muted' }, cotePro ? 'Déposez ici les photos, vidéos ou documents livrés.' : 'Les fichiers apparaîtront ici dès leur dépôt.'));
    add(sec, el('ul', { class: 'bp-list' }, l.map(function (x) {
      var ops = el('div', { class: 'bp-row bp-row-s' },
        el('button', { type: 'button', class: 'bp-btn bp-btn-s', onclick: function () { ouvrirLivrable(x); } }, 'Ouvrir'),
        cotePro && x.chemin ? el('button', { type: 'button', class: 'bp-lnk', onclick: function () { lienSecurise(x); } }, 'Copier le lien sécurisé') : null);
      if (client) {
        if (x.statut !== 'valide') add(ops, el('button', { type: 'button', class: 'bp-btn bp-btn-s', onclick: function () { majLiv(r, x, { statut: 'valide' }, 'Fichier validé'); } }, 'Valider'));
        add(ops, el('button', { type: 'button', class: 'bp-lnk', onclick: function () { var t = window.prompt('Que faut-il retoucher ?', x.commentaire || ''); if (t == null) return; majLiv(r, x, { statut: 'retouche', commentaire: txt(t, 2000) }, 'Demande de retouche envoyée'); } }, 'Demander une retouche'));
        add(ops, el('label', { class: 'bp-case bp-case-s' }, el('input', { type: 'checkbox', checked: x.publication_autorisee, onchange: function (e) { majLiv(r, x, { publication_autorisee: e.target.checked }, e.target.checked ? 'Publication autorisée' : 'Publication refusée'); } }), ' J’autorise le prestataire à publier ce contenu'));
      }
      return el('li', { class: 'bp-li bp-li-col' }, el('div', { class: 'bp-li-t' }, el('b', null, x.titre + (x.version > 1 ? ' (version ' + x.version + ')' : '')),
        el('span', { class: 'bp-muted' }, [dateFr(x.cree_le), x.taille ? Math.round(x.taille / 1048576 * 10) / 10 + ' Mo' : '', x.publication_autorisee ? 'publication autorisée' : 'publication non autorisée'].filter(Boolean).join(' · ')),
        x.commentaire ? el('span', { class: 'bp-com' }, 'Retouche demandée : ' + x.commentaire) : null),
        el('span', { class: 'bp-pill bp-l-' + x.statut }, { propose: 'À valider', valide: 'Validé', retouche: 'Retouche demandée' }[x.statut]), ops);
    })));
    if (cotePro && ['acceptee', 'planifiee', 'realisee', 'livree', 'litige'].indexOf(r.statut) >= 0) {
      var file = el('input', { type: 'file', class: 'bp-file', 'aria-label': 'Choisir un fichier', accept: 'image/*,video/mp4,video/quicktime,video/webm,application/pdf,application/zip,.zip,.docx,.pptx,.txt', onchange: function (e) { var fl = e.target.files && e.target.files[0]; if (fl) deposer(r, fl); e.target.value = ''; } });
      add(sec, el('div', { class: 'bp-row' }, el('label', { class: 'bp-btn bp-btn-s bp-upl' }, 'Déposer un fichier (50 Mo max)', file),
        el('button', { type: 'button', class: 'bp-lnk', onclick: function () {
          var t = window.prompt('Lien de la galerie ou du transfert (commence par https://)'); if (!t) return; t = t.trim(); if (!/^https:\/\//.test(t)) { say('Le lien doit commencer par https://'); return; }
          var n = window.prompt('Titre du livrable', 'Galerie') || 'Livrable';
          db(function (c) { return c.from('be_livrables').insert({ resa_id: r.id, titre: txt(n, 160), lien: t.slice(0, 600) }).select('id'); }).then(function () { say('Lien ajouté'); chargerResa(r.id); }, function (e) { say(msg(e)); });
        } }, 'Ajouter un lien de galerie')));
    }
    return sec;
  }
  function deposer(r, fl) {
    if (fl.size > 52428800) { say('Fichier trop lourd (50 Mo maximum). Pour une vidéo plus lourde, ajoutez un lien de transfert.'); return; }
    var nom = fl.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.\-]+/g, '-').slice(-80);
    var chemin = r.id + '/' + Date.now().toString(36) + '-' + nom;
    say('Envoi en cours…');
    db(function (c) { return c.storage.from(BUCKET).upload(chemin, fl, { contentType: fl.type || 'application/octet-stream', upsert: false }); })
      .then(function () { return db(function (c) { return c.from('be_livrables').insert({ resa_id: r.id, titre: txt(fl.name, 160), chemin: chemin, type_mime: fl.type || null, taille: fl.size }).select('id'); }); })
      .then(function () { say('Fichier déposé'); chargerResa(r.id); }, function (e) { say(msg(e)); });
  }
  function urlSignee(x, jours) {
    return db(function (c) { return c.storage.from(BUCKET).createSignedUrl(x.chemin, (jours || 1) * 86400); }).then(function (d) { if (!d || !d.signedUrl) throw new Error('Lien indisponible'); return d.signedUrl; });
  }
  function ouvrirLivrable(x) {
    if (x.lien) { window.open(x.lien, '_blank', 'noopener'); return; }
    var w = window.open('', '_blank');
    urlSignee(x, 1).then(function (u) { if (w) w.location = u; else window.location.assign(u); }, function (e) { if (w) w.close(); say(msg(e)); });
  }
  function lienSecurise(x) {
    urlSignee(x, LIEN_JOURS).then(function (u) {
      var ok = function () { say('Lien copié : valable ' + LIEN_JOURS + ' jours'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(ok, function () { window.prompt('Lien sécurisé (' + LIEN_JOURS + ' jours)', u); });
      else window.prompt('Lien sécurisé (' + LIEN_JOURS + ' jours)', u);
    }, function (e) { say(msg(e)); });
  }
  function majLiv(r, x, champs, ok) {
    db(function (c) { return c.from('be_livrables').update(champs).eq('id', x.id).select('*'); }).then(function () {
      if (champs.statut === 'retouche') db(function (c) { return c.from('be_resa_suivi').insert({ resa_id: r.id, type: 'retouche', texte: 'Retouche demandée sur « ' + x.titre + ' » : ' + (champs.commentaire || '') }); }).catch(function () {});
      say(ok); chargerResa(r.id);
    }, function (e) { say(msg(e)); });
  }
  function boiteSuivi(r) {
    var l = P.suivi[r.id] || [], f = { t: '' };
    var qui = { client: 'Client', prestataire: 'Prestataire', be: 'BE+', systeme: 'BE+' };
    var sec = el('section', { class: 'bp-box' }, el('h2', { class: 'bp-h2' }, 'Suivi et messages'),
      el('ol', { class: 'bp-fil' }, l.map(function (m) {
        return el('li', { class: 'bp-msg bp-m-' + m.cote + (m.type === 'etape' ? ' is-etape' : '') }, el('span', { class: 'bp-muted' }, (m.type === 'etape' ? '' : qui[m.cote] + ' · ') + dateFr(m.cree_le, true)), el('p', null, m.texte));
      })));
    if (r.statut !== 'annulee') add(sec, lab('Votre message', zone(f, 't', 'Question, précision, rendez-vous…', 3000)),
      el('button', { type: 'button', class: 'bp-btn bp-btn-s', onclick: function () {
        var t = txt(f.t, 3000); if (!t) return;
        db(function (c) { return c.from('be_resa_suivi').insert({ resa_id: r.id, texte: t }).select('id'); }).then(function () { say('Message envoyé'); chargerResa(r.id); }, function (e) { say(msg(e)); });
      } }, 'Envoyer'));
    return sec;
  }
  function recap(r) {
    var lignes = [['Référence', r.ref], ['Prestation', r.titre], ['Client', r.client_nom], ['Demandée le', dateFr(r.cree_le)], ['Date prévue', dateFr(r.date_prevue, true)],
      ['Devis', r.devis_montant != null ? eur(r.devis_montant) : ''], ['Détail', r.devis_detail], ['Facture', r.facture_ref], ['Montant facturé', r.facture_montant != null ? eur(r.facture_montant) : ''], ['Étape', STATUTS[r.statut]]];
    var h = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>' + esc(r.ref) + ' · BE+</title><style>body{font:15px/1.5 Inter,system-ui,sans-serif;color:#10283a;margin:2.2cm}' +
      'h1{font:800 26px "League Spartan",sans-serif;text-transform:uppercase;margin:0 0 .2em}.k{font:700 12px sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#a87a12}' +
      'table{border-collapse:collapse;width:100%;margin-top:1.2em}td{border-bottom:1px solid #d3dedc;padding:.5em .3em;vertical-align:top}td:first-child{font-weight:700;width:34%}p.n{font-size:12.5px;color:#587080;margin-top:2em}</style></head><body>' +
      '<div class="k">BE+ · Récapitulatif de prestation</div><h1>' + esc(r.titre || '') + '</h1><table>' + lignes.filter(function (x) { return x[1]; }).map(function (x) { return '<tr><td>' + esc(x[0]) + '</td><td>' + esc(x[1]) + '</td></tr>'; }).join('') +
      '</table><p class="n">Document de suivi édité par BE+ (Casa Besports). Ce n’est pas une facture : la facture est établie par le prestataire.</p></body></html>';
    var w = window.open('', '_blank'); if (!w) { say('Autorisez l’ouverture de fenêtres pour imprimer.'); return; }
    w.document.open(); w.document.write(h); w.document.close(); setTimeout(function () { try { w.focus(); w.print(); } catch (e) {} }, 400);
  }

  // ---------------------------------------------------------------- espace prestataire
  function vuePro(wrap) {
    var u = moi(), ids = orgIds();
    var recues = P.resas.filter(cotePresta);
    var miennes = P.catalogue.filter(function (p) { return p.prestataire_id === u || (p.org_id && ids.indexOf(p.org_id) >= 0); });
    var c = cahier();
    add(wrap, el('h1', { class: 'bp-h1 bp-h1-s' }, 'Espace prestataire'));
    if (P.fiche) add(wrap, el('div', { class: 'bp-fiche-h' }, el('span', null, el('b', null, P.fiche.nom_pro), ' · ' + (ACTIVITES[P.fiche.activite] || '')),
      el('span', { class: 'bp-pill bp-f-' + P.fiche.statut }, FSTATUT[P.fiche.statut]), el('button', { type: 'button', class: 'bp-lnk', onclick: function () { aller('fiche'); } }, 'Ma fiche')));
    if (P.orgs.length) add(wrap, el('p', { class: 'bp-muted' }, 'Organisation : ' + P.orgs.map(function (o) { return o.nom; }).join(', ')));
    if (P.fiche && P.fiche.statut === 'demande') add(wrap, el('p', { class: 'bp-info' }, 'Votre demande de référencement est en cours d’examen par BE+. Vous pourrez proposer vos prestations dès sa validation.'));
    if (P.fiche && P.fiche.statut === 'suspendu') add(wrap, el('p', { class: 'bp-info is-warn' }, 'Votre référencement est suspendu. Contactez BE+ pour en savoir plus.'));
    if (P.fiche && c.texte && (P.fiche.cahier_version || 0) < (c.version || 1)) add(wrap, el('p', { class: 'bp-info is-warn' }, 'Le cahier des charges des prestataires a changé (version ' + c.version + '). ',
      el('button', { type: 'button', class: 'bp-lnk', onclick: function () { aller('fiche'); } }, 'Le relire et l’accepter')));
    var real = recues.filter(function (r) { return ['realisee', 'livree', 'validee'].indexOf(r.statut) >= 0; });
    var ca = real.reduce(function (s, r) { return s + (+(r.facture_montant != null ? r.facture_montant : r.devis_montant) || 0); }, 0);
    add(wrap, el('div', { class: 'bp-kpi' }, [['Demandes en cours', recues.filter(function (r) { return ['demande', 'devis', 'acceptee', 'planifiee', 'realisee', 'livree'].indexOf(r.statut) >= 0; }).length],
      ['Réalisées', real.length], ['Montant réalisé', eur(ca)], P.fiche && P.fiche.taux_commission != null ? ['Commission BE+', String(P.fiche.taux_commission).replace('.', ',') + ' %'] : null].filter(Boolean)
      .map(function (k) { return el('div', null, el('span', null, k[0]), el('b', null, String(k[1]))); })));
    add(wrap, el('h2', { class: 'bp-h2 bp-sep' }, 'Demandes reçues'));
    add(wrap, recues.length ? listeResas(recues, 'presta') : el('p', { class: 'bp-muted' }, 'Aucune demande pour l’instant.'));
    add(wrap, el('div', { class: 'bp-sep bp-row bp-row-h' }, el('h2', { class: 'bp-h2' }, 'Mes prestations'),
      (P.fiche && P.fiche.statut === 'reference') || P.orgs.length ? el('button', { type: 'button', class: 'bp-btn bp-btn-s', onclick: function () { formPresta(null); } }, '+ Nouvelle prestation') : null));
    add(wrap, el('p', { class: 'bp-muted' }, 'Chaque prestation est relue par BE+ avant d’être publiée, selon le cahier des charges. Une modification d’une prestation publiée la renvoie en validation.'));
    add(wrap, miennes.length ? el('ul', { class: 'bp-list' }, miennes.map(function (p) {
      return el('li', { class: 'bp-li' }, el('div', { class: 'bp-li-t' }, el('b', null, p.titre), el('span', { class: 'bp-muted' }, [CATS[p.categorie], prix(p), p.org_id ? nomOrg(p.org_id) : ''].filter(Boolean).join(' · '))),
        el('span', { class: 'bp-pill bp-p-' + p.statut }, PSTATUT[p.statut]),
        el('button', { type: 'button', class: 'bp-lnk', onclick: function () { formPresta(p); } }, 'Modifier'));
    })) : el('p', { class: 'bp-muted' }, 'Aucune prestation.'));
  }
  function formPresta(p) {
    var u = moi(), neuf = !p;
    var o = p ? JSON.parse(JSON.stringify(p)) : { titre: '', categorie: 'shooting', accroche: '', description: '', livrables: '', delai: '', publics: [], prix_mode: 'devis', prix_min: '', prix_max: '', org_id: P.fiche && P.fiche.statut === 'reference' ? '' : (P.orgs[0] && P.orgs[0].id) || '' };
    var pub = el('div', { class: 'bp-chips' }, Object.keys(PUBLICS).map(function (k) {
      return el('label', { class: 'bp-case bp-case-s' }, el('input', { type: 'checkbox', checked: o.publics.indexOf(k) >= 0, onchange: function (e) { o.publics = o.publics.filter(function (x) { return x !== k; }); if (e.target.checked) o.publics.push(k); } }), ' ' + PUBLICS[k]);
    }));
    var corps = el('div', null,
      neuf && P.orgs.length ? lab('Proposée par', sel(o, 'org_id', (P.fiche && P.fiche.statut === 'reference' ? [['', 'Moi (' + P.fiche.nom_pro + ')']] : []).concat(P.orgs.map(function (g) { return [g.id, g.nom]; })))) : null,
      lab('Titre', inp(o, 'titre', 'Ex. : Shooting match et portraits', 120)),
      lab('Catégorie', sel(o, 'categorie', Object.keys(CATS).map(function (k) { return [k, CATS[k]]; }))),
      lab('Accroche (une phrase)', inp(o, 'accroche', '', 240)),
      lab('Description', zone(o, 'description', 'Déroulé, durée, lieu, matériel…', 4000)),
      lab('Livrables', zone(o, 'livrables', 'Ex. : 40 photos retouchées en haute définition', 2000)),
      lab('Délai de livraison', inp(o, 'delai', 'Ex. : 7 jours', 120)),
      el('span', { class: 'bp-lbl' }, 'Pour qui'), pub,
      el('div', { class: 'bp-2' }, lab('Prix', sel(o, 'prix_mode', [['devis', 'Sur devis'], ['fixe', 'Prix fixe'], ['fourchette', 'Fourchette']])), el('span')),
      el('div', { class: 'bp-2' }, lab('Prix (ou minimum) TTC €', inp(o, 'prix_min', '', 10, 'number')), lab('Maximum TTC € (fourchette)', inp(o, 'prix_max', '', 10, 'number'))),
      el('p', { class: 'bp-muted' }, 'Le tarif est affiché « indicatif » tant que BE+ ne l’a pas validé.'));
    var sauver = function (statut) {
      if (txt(o.titre).length < 3) { say('Donnez un titre.'); return; }
      var row = { titre: txt(o.titre, 120), categorie: o.categorie, accroche: txt(o.accroche, 240) || null, description: txt(o.description, 4000) || null, livrables: txt(o.livrables, 2000) || null,
        delai: txt(o.delai, 120) || null, publics: o.publics, prix_mode: o.prix_mode, prix_min: o.prix_mode === 'devis' ? null : num(o.prix_min), prix_max: o.prix_mode === 'fourchette' ? num(o.prix_max) : null, statut: statut };
      var q = neuf ? function (c) { var r2 = Object.assign({}, row); if (o.org_id) r2.org_id = o.org_id; else r2.prestataire_id = u; return c.from('be_prestations').insert(r2).select('*'); }
        : function (c) { return c.from('be_prestations').update(row).eq('id', p.id).select('*'); };
      db(q).then(function () { fermerModal(); say(statut === 'a_valider' ? 'Envoyée à BE+ pour validation' : statut === 'retire' ? 'Prestation retirée' : 'Brouillon enregistré'); charger().then(draw); }, function (e) { say(msg(e)); });
    };
    modal(neuf ? 'Nouvelle prestation' : 'Modifier la prestation', corps, function () { sauver('a_valider'); }, !neuf && p.statut !== 'publie' ? function () {
      if (!window.confirm('Supprimer cette prestation ?')) return;
      db(function (c) { return c.from('be_prestations').delete().eq('id', p.id).select('id'); }).then(function () { fermerModal(); say('Supprimée'); charger().then(draw); }, function (e) { say(msg(e)); });
    } : null, 'Envoyer à BE+ pour validation', [['Enregistrer en brouillon', function () { sauver('brouillon'); }], !neuf && p.statut === 'publie' ? ['Retirer du catalogue', function () { sauver('retire'); }] : null].filter(Boolean));
  }

  // ---------------------------------------------------------------- devenir prestataire / ma fiche
  function vueDevenir(wrap, edition) {
    var c = cahier(), f = P.fiche ? JSON.parse(JSON.stringify(P.fiche)) : { nom_pro: '', activite: 'photographe', presentation: '', zone: '', portfolio: '', siret: '', assurance_rc: false, contact_email: (A() && A().user && A().user.email) || '', contact_tel: '' };
    var ok = { lu: !!(P.fiche && (P.fiche.cahier_version || 0) >= (c.version || 1)) };
    if (edition) add(wrap, el('button', { type: 'button', class: 'bp-lnk', onclick: function () { aller('pro'); } }, '← Espace prestataire'));
    add(wrap, el('h1', { class: 'bp-h1 bp-h1-s' }, edition ? 'Ma fiche prestataire' : 'Devenir prestataire BE+'));
    if (!edition) add(wrap, el('p', null, 'Photographe, vidéaste, rédacteur, créateur, préparateur : proposez vos prestations aux sportifs et aux clubs de BE+. BE+ vérifie votre profil, relit vos offres et vous transmet les demandes.'));
    if (P.fiche) add(wrap, el('p', null, el('span', { class: 'bp-pill bp-f-' + P.fiche.statut }, FSTATUT[P.fiche.statut]), P.fiche.taux_commission != null ? '  Commission BE+ convenue : ' + String(P.fiche.taux_commission).replace('.', ',') + ' %' : ''));
    add(wrap, el('section', { class: 'bp-box' },
      el('div', { class: 'bp-2' }, lab('Nom professionnel', inp(f, 'nom_pro', 'Ex. : Studio Marée', 120)), lab('Activité', sel(f, 'activite', Object.keys(ACTIVITES).map(function (k) { return [k, ACTIVITES[k]]; })))),
      lab('Présentation', zone(f, 'presentation', 'Votre spécialité, vos références, votre matériel.', 2000)),
      el('div', { class: 'bp-2' }, lab('Zone d’intervention', inp(f, 'zone', 'Ex. : Cotentin, Manche', 160)), lab('Portfolio (lien)', inp(f, 'portfolio', 'https://', 300, 'url'))),
      el('div', { class: 'bp-2' }, lab('SIRET', inp(f, 'siret', '14 chiffres', 20)), el('label', { class: 'bp-case', style: 'align-self:end' }, el('input', { type: 'checkbox', checked: f.assurance_rc, onchange: function (e) { f.assurance_rc = e.target.checked; } }), ' J’ai une assurance responsabilité civile professionnelle')),
      el('div', { class: 'bp-2' }, lab('E-mail professionnel', inp(f, 'contact_email', '', 200, 'email')), lab('Téléphone', inp(f, 'contact_tel', '', 40, 'tel'))),
      el('p', { class: 'bp-muted' }, 'Votre SIRET, vos coordonnées et votre commission ne sont jamais montrés au public : seul votre nom, votre activité, votre zone et votre présentation apparaissent dans le catalogue.')));
    add(wrap, el('section', { class: 'bp-box' }, el('h2', { class: 'bp-h2' }, 'Cahier des charges des prestataires', el('small', null, ' · version ' + (c.version || 1))),
      c.texte ? el('div', { class: 'bp-cahier' }, c.texte.split('\n').filter(Boolean).map(function (l) { return el('p', null, l); })) : el('p', { class: 'bp-muted' }, 'Le cahier des charges sera publié par BE+.'),
      el('label', { class: 'bp-case' }, el('input', { type: 'checkbox', checked: ok.lu, onchange: function (e) { ok.lu = e.target.checked; } }), ' J’ai lu et j’accepte le cahier des charges (version ' + (c.version || 1) + ')')));
    add(wrap, el('button', { type: 'button', class: 'bp-btn', onclick: function () {
      if (txt(f.nom_pro).length < 2) { say('Indiquez votre nom professionnel.'); return; }
      if (!ok.lu) { say('Acceptez le cahier des charges.'); return; }
      if (f.portfolio && !/^https?:\/\//.test(txt(f.portfolio))) { say('Le lien du portfolio doit commencer par https://'); return; }
      var row = { user_id: moi(), nom_pro: txt(f.nom_pro, 120), activite: f.activite, presentation: txt(f.presentation, 2000) || null, zone: txt(f.zone, 160) || null, portfolio: txt(f.portfolio, 300) || null,
        siret: txt(f.siret, 20).replace(/\s/g, '') || null, assurance_rc: !!f.assurance_rc, contact_email: txt(f.contact_email, 200) || null, contact_tel: txt(f.contact_tel, 40) || null, cahier_version: c.version || 1 };
      db(function (cl) { return cl.from('be_prestataires').upsert(row, { onConflict: 'user_id' }).select('*'); }).then(function (r) {
        P.fiche = (r && r[0]) || P.fiche; say(P.fiche && P.fiche.statut === 'reference' ? 'Fiche enregistrée' : 'Demande envoyée : BE+ l’examine et vous répond.'); aller('pro');
      }, function (e) { say(estSql(e) ? 'Le référencement ouvre bientôt.' : msg(e)); });
    } }, P.fiche ? 'Enregistrer ma fiche' : 'Demander mon référencement'));
  }

  // ---------------------------------------------------------------- petits composants (panneau)
  function lab(t, i) { return el('label', { class: 'bp-lab' }, el('span', { class: 'bp-lbl' }, t), i); }
  function inp(o, k, ph, max, type) { return el('input', { class: 'bp-in', type: type || 'text', value: o[k] == null ? '' : o[k], maxlength: type === 'number' ? null : String(max || 120), min: type === 'number' ? '0' : null, step: type === 'number' ? 'any' : null, inputmode: type === 'number' ? 'decimal' : null, placeholder: ph || '', oninput: function (e) { o[k] = e.target.value; } }); }
  function zone(o, k, ph, max) { return el('textarea', { class: 'bp-in bp-ta', rows: '3', maxlength: String(max || 1500), placeholder: ph || '', oninput: function (e) { o[k] = e.target.value; } }, o[k] || ''); }
  function sel(o, k, opts) { return el('select', { class: 'bp-in', onchange: function (e) { o[k] = e.target.value; } }, opts.map(function (x) { var op = el('option', { value: x[0] }, x[1]); if (String(o[k] == null ? '' : o[k]) === x[0]) op.selected = true; return op; })); }
  function modal(titre, corps, ok, supprimer, okLib, autres) {
    fermerModal(); if (!R) return;
    var m = el('div', { class: 'bp-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': titre },
      el('div', { class: 'bp-modal-in' }, el('div', { class: 'bp-modal-h' }, el('h2', { class: 'bp-h2' }, titre), el('button', { type: 'button', class: 'bp-lnk', onclick: fermerModal }, ok ? 'Annuler' : 'Fermer')),
        corps, ok || supprimer ? el('div', { class: 'bp-row bp-foot' }, ok ? el('button', { type: 'button', class: 'bp-btn', onclick: ok }, okLib || 'Enregistrer') : null,
          (autres || []).map(function (a) { return el('button', { type: 'button', class: 'bp-btn bp-ghost', onclick: a[1] }, a[0]); }),
          supprimer ? el('button', { type: 'button', class: 'bp-btn bp-danger', onclick: supprimer }, 'Supprimer') : null) : null));
    m.addEventListener('click', function (e) { if (e.target === m) fermerModal(); });
    R.appendChild(m); var f = m.querySelector('input:not([type=checkbox]), select, textarea'); if (f) try { f.focus(); } catch (e) {}
  }
  function fermerModal() { var m = R && R.querySelector('.bp-modal'); if (m) m.remove(); }

  // ---------------------------------------------------------------- administration (Écosystème BE+ › Prestations)
  var ad = { charge: false, err: null, vue: 'bord', prestataires: [], prestations: [], resas: [], orgs: [], chiffres: {}, filtre: '', fStatut: '', edit: null, cahier: null };
  function adCharger(ctx) {
    ad.charge = true; ad.err = null;
    var q = function (f) { return ctx.db(f); };
    return Promise.all([
      q(function (c) { return c.from('be_prestataires').select('*').order('cree_le', { ascending: false }); }),
      q(function (c) { return c.from('be_prestations').select('*').order('ordre').order('titre'); }),
      q(function (c) { return c.from('be_reservations').select('*').order('cree_le', { ascending: false }).limit(2000); }),
      q(function (c) { return c.from('be_organisations').select('id, nom, modules, statut').order('nom'); }),
      q(function (c) { return c.rpc('be_presta_chiffres'); }),
      q(function (c) { return c.from('be_modules').select('id, nom, etat, reglages').in('id', ['kinsemy', 'business']); })
    ]).then(function (r) {
      ad.prestataires = r[0] || []; ad.prestations = r[1] || []; ad.resas = r[2] || []; ad.orgs = r[3] || []; ad.chiffres = r[4] || {}; ad.modules = r[5] || [];
      var b = ad.modules.filter(function (m) { return m.id === 'business'; })[0]; ad.cahier = (b && b.reglages && b.reglages.cahier) || { version: 1, texte: '' };
      ctx.render();
    }, function (e) { ad.err = estSql(e) ? 'sql' : msg(e); ctx.render(); });
  }
  function adSave(ctx, p, ok) { return ctx.db(p).then(function (r) { if (ok) ctx.toast(ok); adCharger(ctx); return r; }, function (e) { ctx.toast(msg(e)); throw e; }); }
  function adNom(p) {
    if (p.org_id) { var g = ad.orgs.filter(function (o) { return o.id === p.org_id; })[0]; return g ? g.nom : 'Organisation'; }
    var f = ad.prestataires.filter(function (x) { return x.user_id === p.prestataire_id; })[0]; return f ? f.nom_pro : 'Indépendant';
  }
  function adVue(ctx) {
    var E = ctx.E;
    if (!ad.charge) { adCharger(ctx); return [E('p', {}, 'Chargement…')]; }
    if (ad.err === 'sql') return [E('div', { class: 'cba-card' }, E('strong', {}, 'Une étape à faire une seule fois (2 minutes)'),
      E('ol', { style: 'line-height:1.8;margin:.5rem 0 .8rem;padding-left:1.2rem' },
        E('li', {}, 'Ouvrez supabase.com, connectez-vous et ouvrez le projet Casa Besports.'),
        E('li', {}, 'Menu de gauche : « SQL Editor », puis « New query ».'),
        E('li', {}, 'Sur GitHub, ouvrez supabase/prestations.sql, cliquez « Copy raw file », collez tout dans Supabase.'),
        E('li', {}, 'Cliquez « Run ». Le message « Success » s’affiche.'),
        E('li', {}, 'Revenez ici et cliquez « Actualiser ».')),
      E('p', { class: 'cba-sub' }, 'À lancer après supabase/ecosysteme.sql. Rien ne devient public : les modules restent à l’état « Projet ».'),
      E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { ad.charge = false; ctx.render(); } }, 'Actualiser'))];
    if (ad.err) return [E('div', { class: 'cba-note' }, ad.err), E('button', { type: 'button', class: 'cba-btn', onclick: function () { ad.charge = false; ctx.render(); } }, 'Réessayer')];
    var nRef = ad.prestataires.filter(function (x) { return x.statut === 'demande'; }).length, nVal = ad.prestations.filter(function (x) { return x.statut === 'a_valider'; }).length;
    var onglets = [['bord', 'Synthèse'], ['ref', 'Référencements' + (nRef ? ' (' + nRef + ')' : '')], ['cat', 'Catalogue' + (nVal ? ' (' + nVal + ' à valider)' : '')], ['resas', 'Réservations'], ['cahier', 'Cahier des charges']];
    var nav = E('div', { class: 'eco-ad-nav bp-ad-nav', role: 'tablist' }, onglets.map(function (o) {
      return E('button', { type: 'button', role: 'tab', 'aria-selected': ad.vue === o[0] ? 'true' : 'false', class: 'cba-btn sm' + (ad.vue === o[0] ? ' pri' : ''), onclick: function () { ad.vue = o[0]; ad.edit = null; ctx.render(); } }, o[1]);
    }));
    var corps = ({ bord: adBord, ref: adRef, cat: adCat, resas: adResas, cahier: adCahier })[ad.vue](ctx);
    return [E('p', { class: 'cba-sub' }, 'KINSEMY Agency et professionnels indépendants : référencement, catalogue validé par vous, réservations, livrables, facturation notée par le prestataire. Aucun paiement en ligne. Chaque prestation réalisée entre seule dans le registre des intermédiations.'), nav].concat(corps);
  }
  function adBord(ctx) {
    var E = ctx.E, k = ad.chiffres || {};
    var t = function (l, v, s, petit) { return E('div', { class: 'eco-ad-tuile' }, E('span', {}, l), E('b', petit ? { style: 'font-size:1.05rem;overflow-wrap:anywhere' } : {}, String(v)), s ? E('small', {}, s) : null); };
    var etat = function (id) { var m = ad.modules.filter(function (x) { return x.id === id; })[0]; return m ? (window.CasaEco ? window.CasaEco.ETATS[m.etat] : m.etat) : '—'; };
    return [E('div', { class: 'eco-ad-tuiles' },
      t('Module KINSEMY', etat('kinsemy'), 'Modules › Image et carrière', true), t('Module indépendants', etat('business'), 'Modules › BE+ Business', true),
      t('Prestataires référencés', k.prestataires || 0, (k.demandes_referencement || 0) + ' demande(s)'), t('Catalogue publié', k.catalogue_publie || 0, (k.a_valider || 0) + ' à valider'),
      t('Réservations', k.reservations || 0, (k.en_cours || 0) + ' en cours · ' + (k.litiges || 0) + ' litige(s)'), t('Montant réalisé', eur(k.montant_realise), 'facturé par les prestataires'),
      t('Commission due à BE+', eur(k.commission_due), 'voir le Registre')),
      E('div', { class: 'eco-ad-s' }, 'Réservations par catégorie'),
      (k.par_categorie || []).length ? (k.par_categorie || []).map(function (x) { var max = Math.max.apply(null, k.par_categorie.map(function (y) { return y.n; })) || 1;
        return E('div', { class: 'eco-ad-bar' }, E('span', {}, CATS[x.categorie] || x.categorie), E('i', { style: 'width:' + Math.round(x.n / max * 100) + '%' }), E('b', {}, String(x.n))); }) : E('p', { class: 'cba-sub' }, 'Aucune réservation.'),
      E('div', { class: 'cba-card' }, E('strong', {}, 'Avant d’ouvrir au public'),
        E('ul', { style: 'margin:.4rem 0 0;padding-left:1.1rem;line-height:1.7' },
          E('li', {}, 'Relire et publier le catalogue KINSEMY Agency avec l’agence (onglet Catalogue). Les prix sont des hypothèses à tester tant que « Tarif validé » n’est pas coché.'),
          E('li', {}, 'Fixer la commission de KINSEMY Agency dans Organisations › conditions, et celle de chaque indépendant dans Référencements.'),
          E('li', {}, 'Tester avec quelques comptes « Testeur » (module en Expérimentation), et lancer le sondage KINSEMY (onglet Sondages).'),
          E('li', {}, 'Faire relire par un juriste : conditions générales prestataires, mention « BE+ met en relation », droit à l’image des mineurs.')))];
  }
  function adRef(ctx) {
    var E = ctx.E, f = ad.filtre.toLowerCase();
    var l = ad.prestataires.filter(function (x) { return (!ad.fStatut || x.statut === ad.fStatut) && (!f || [x.nom_pro, x.zone, x.contact_email, x.siret].join(' ').toLowerCase().indexOf(f) >= 0); });
    return [E('div', { class: 'eco-ad-row' }, E('input', { class: 'cba-in', type: 'search', placeholder: 'Rechercher (nom, zone, e-mail, SIRET)', value: ad.filtre, oninput: function (e) { ad.filtre = e.target.value; ctx.render(); } }),
        E('select', { class: 'cba-in', onchange: function (e) { ad.fStatut = e.target.value; ctx.render(); } }, [['', 'Tous les statuts']].concat(Object.keys(FSTATUT).map(function (k) { return [k, FSTATUT[k]]; })).map(function (x) { var o = E('option', { value: x[0] }, x[1]); if (ad.fStatut === x[0]) o.selected = true; return o; })),
        E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { csv('prestataires-be.csv', ['Nom', 'Activité', 'Zone', 'SIRET', 'Assurance RC', 'E-mail', 'Téléphone', 'Statut', 'Commission %', 'Cahier accepté (version)', 'Demandé le'],
          l.map(function (x) { return [x.nom_pro, ACTIVITES[x.activite], x.zone, x.siret, x.assurance_rc ? 'oui' : 'non', x.contact_email, x.contact_tel, FSTATUT[x.statut], x.taux_commission, x.cahier_version, dateFr(x.cree_le)]; })); } }, 'Exporter (CSV)')),
      l.length ? l.map(function (x) {
        var o = { taux: x.taux_commission == null ? '' : x.taux_commission, note: x.note_admin || '' };
        var maj = function (champs, ok) { adSave(ctx, function (c) { return c.from('be_prestataires').update(champs).eq('user_id', x.user_id).select('user_id'); }, ok); };
        return E('div', { class: 'cba-card' }, E('div', { class: 'eco-ad-mod-h' }, E('strong', {}, x.nom_pro + ' · ' + (ACTIVITES[x.activite] || '')), E('span', { class: 'eco-ad-pill bp-ad-' + x.statut }, FSTATUT[x.statut])),
          E('div', { class: 'cba-sub', style: 'margin:.3rem 0' }, [x.zone, x.siret ? 'SIRET ' + x.siret : 'SIRET non indiqué', x.assurance_rc ? 'RC pro déclarée' : 'RC pro non déclarée', x.contact_email, x.contact_tel, 'cahier v' + (x.cahier_version || '?')].filter(Boolean).join(' · ')),
          x.presentation ? E('p', { style: 'margin:.3rem 0' }, x.presentation) : null,
          x.portfolio ? E('a', { href: x.portfolio, target: '_blank', rel: 'noopener' }, 'Portfolio') : null,
          E('div', { class: 'eco-ad-row' }, E('label', { class: 'eco-ad-l' }, 'Commission BE+ (%)', E('input', { class: 'cba-in', type: 'number', min: '0', max: '100', step: '0.5', value: o.taux, oninput: function (e) { o.taux = e.target.value; } })),
            E('label', { class: 'eco-ad-l' }, 'Note interne', E('input', { class: 'cba-in', value: o.note, maxlength: '2000', oninput: function (e) { o.note = e.target.value; } }))),
          E('div', { class: 'eco-ad-row' },
            x.statut !== 'reference' ? E('button', { type: 'button', class: 'cba-btn sm pri', onclick: function () { maj({ statut: 'reference', taux_commission: num(o.taux), note_admin: txt(o.note, 2000) || null }, 'Référencé'); } }, 'Référencer') : null,
            E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { maj({ taux_commission: num(o.taux), note_admin: txt(o.note, 2000) || null }, 'Enregistré'); } }, 'Enregistrer'),
            x.statut === 'reference' ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { maj({ statut: 'suspendu' }, 'Suspendu'); } }, 'Suspendre') : null,
            x.statut === 'demande' ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { maj({ statut: 'refuse', note_admin: txt(o.note, 2000) || null }, 'Refusé'); } }, 'Refuser') : null));
      }) : E('p', { class: 'cba-sub' }, 'Aucune demande de référencement.')];
  }
  function adCat(ctx) {
    var E = ctx.E;
    var ouvert = ad.edit || null;   // « Modifier » : le formulaire prend la place de la ligne (js/sur-place.js)
    var f = ad.filtre.toLowerCase();
    var l = ad.prestations.filter(function (p) { return (!ad.fStatut || p.statut === ad.fStatut) && (!f || [p.titre, adNom(p), CATS[p.categorie]].join(' ').toLowerCase().indexOf(f) >= 0); });
    var kin = ad.orgs.filter(function (o) { return /kinsemy agency/i.test(o.nom); })[0];
    return [E('div', { class: 'eco-ad-row' }, E('input', { class: 'cba-in', type: 'search', placeholder: 'Rechercher', value: ad.filtre, oninput: function (e) { ad.filtre = e.target.value; ctx.render(); } }),
        E('select', { class: 'cba-in', onchange: function (e) { ad.fStatut = e.target.value; ctx.render(); } }, [['', 'Tous les statuts']].concat(Object.keys(PSTATUT).map(function (k) { return [k, PSTATUT[k]]; })).map(function (x) { var o = E('option', { value: x[0] }, x[1]); if (ad.fStatut === x[0]) o.selected = true; return o; })),
        kin ? E('button', { type: 'button', class: 'cba-btn sm pri', onclick: function () { ad.edit = { org_id: kin.id, module_id: 'kinsemy', titre: '', categorie: 'pack_image', publics: [], prix_mode: 'devis', statut: 'brouillon', ordre: 200 }; ctx.render(); } }, '+ Prestation KINSEMY') : null,
        E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { window.CasaPresta.ouvrir({}); } }, 'Voir comme un abonné')),
      l.length || ouvert ? CasaSurPlace.liste(l, ouvert, function (p) {
        var maj = function (champs, ok) { adSave(ctx, function (c) { return c.from('be_prestations').update(champs).eq('id', p.id).select('id'); }, ok); };
        return E('div', { class: 'cba-card eco-ad-li' }, E('div', { class: 'eco-ad-li-t' }, E('strong', {}, p.titre), E('span', { class: 'eco-ad-pill bp-ad-' + p.statut }, PSTATUT[p.statut]), p.tarif_valide ? E('span', { class: 'eco-ad-pill' }, 'Tarif validé') : null,
            E('div', { class: 'cba-sub', style: 'margin:.2rem 0 0' }, [adNom(p), CATS[p.categorie], prix(p), p.module_id === 'kinsemy' ? 'module KINSEMY' : 'module Business'].join(' · '))),
          E('div', { class: 'eco-ad-act' },
            p.statut !== 'publie' ? E('button', { type: 'button', class: 'cba-btn sm pri', onclick: function () { maj({ statut: 'publie' }, 'Publiée (visible quand le module est ouvert)'); } }, 'Publier') : E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { maj({ statut: 'retire' }, 'Retirée'); } }, 'Retirer'),
            p.prix_mode !== 'devis' ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { maj({ tarif_valide: !p.tarif_valide }, p.tarif_valide ? 'Tarif repassé « indicatif »' : 'Tarif validé'); } }, p.tarif_valide ? 'Tarif à confirmer' : 'Valider le tarif') : null,
            E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { ad.edit = JSON.parse(JSON.stringify(p)); ctx.render(); } }, 'Modifier')));
      }, function (o) { return adPrestaForm(ctx, o); }) : E('p', { class: 'cba-sub' }, 'Aucune prestation.')];
  }
  function adPrestaForm(ctx, o) {
    var E = ctx.E;
    var champ = function (l, k, type) { return E('label', { class: 'eco-ad-l' }, l, E('input', { class: 'cba-in', type: type || 'text', value: o[k] == null ? '' : o[k], oninput: function (e) { o[k] = e.target.value; } })); };
    var zone2 = function (l, k) { return E('label', { class: 'eco-ad-l' }, l, E('textarea', { class: 'cba-in', rows: 3, oninput: function (e) { o[k] = e.target.value; } }, o[k] || '')); };
    var choix = function (l, k, m) { return E('label', { class: 'eco-ad-l' }, l, E('select', { class: 'cba-in', onchange: function (e) { o[k] = e.target.value; } }, Object.keys(m).map(function (x) { var op = E('option', { value: x }, m[x]); if (o[k] === x) op.selected = true; return op; }))); };
    o.publics = o.publics || [];
    return [E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { ad.edit = null; ctx.render(); } }, '✕ Fermer'),
      E('div', { class: 'cba-card' }, E('strong', {}, (o.id ? 'Modifier' : 'Nouvelle prestation') + ' · ' + adNom(o)),
        champ('Titre', 'titre'), choix('Catégorie', 'categorie', CATS), champ('Accroche', 'accroche'), zone2('Description', 'description'), zone2('Livrables', 'livrables'), champ('Délai', 'delai'),
        E('div', { class: 'eco-ad-l' }, 'Pour qui', E('div', { class: 'eco-ad-chips' }, Object.keys(PUBLICS).map(function (k) { return E('label', { class: 'eco-ad-chip' }, E('input', { type: 'checkbox', checked: o.publics.indexOf(k) >= 0, onchange: function (e) { o.publics = o.publics.filter(function (x) { return x !== k; }); if (e.target.checked) o.publics.push(k); } }), PUBLICS[k]); }))),
        E('div', { class: 'eco-ad-row' }, choix('Prix', 'prix_mode', { devis: 'Sur devis', fixe: 'Prix fixe', fourchette: 'Fourchette' }), champ('Prix ou minimum (€)', 'prix_min', 'number'), champ('Maximum (€)', 'prix_max', 'number')),
        E('label', { class: 'eco-ad-chip' }, E('input', { type: 'checkbox', checked: !!o.tarif_valide, onchange: function (e) { o.tarif_valide = e.target.checked; } }), 'Tarif validé (sinon affiché « tarif indicatif, à confirmer »)'),
        E('div', { class: 'eco-ad-row' }, choix('Statut', 'statut', PSTATUT), champ('Ordre d’affichage', 'ordre', 'number')),
        E('div', { class: 'eco-ad-row' }, E('button', { type: 'button', class: 'cba-btn pri', onclick: function () {
          if (txt(o.titre).length < 3) { ctx.toast('Donnez un titre.'); return; }
          var row = { titre: txt(o.titre, 120), categorie: o.categorie, accroche: txt(o.accroche, 240) || null, description: txt(o.description, 4000) || null, livrables: txt(o.livrables, 2000) || null, delai: txt(o.delai, 120) || null,
            publics: o.publics, prix_mode: o.prix_mode, prix_min: o.prix_mode === 'devis' ? null : num(o.prix_min), prix_max: o.prix_mode === 'fourchette' ? num(o.prix_max) : null, tarif_valide: !!o.tarif_valide, statut: o.statut, ordre: parseInt(o.ordre, 10) || 100 };
          adSave(ctx, o.id ? function (c) { return c.from('be_prestations').update(row).eq('id', o.id).select('id'); } : function (c) { return c.from('be_prestations').insert(Object.assign({ org_id: o.org_id || null, prestataire_id: o.prestataire_id || null, module_id: o.module_id || 'business' }, row)).select('id'); }, 'Enregistré')
            .then(function () { ad.edit = null; ctx.render(); }, function () {});
        } }, 'Enregistrer'),
          o.id ? E('button', { type: 'button', class: 'cba-btn', onclick: function () { if (!window.confirm('Supprimer définitivement cette prestation ? Les réservations passées gardent leur titre.')) return; adSave(ctx, function (c) { return c.from('be_prestations').delete().eq('id', o.id).select('id'); }, 'Supprimée').then(function () { ad.edit = null; ctx.render(); }, function () {}); } }, 'Supprimer') : null))];
  }
  function adResas(ctx) {
    var E = ctx.E, f = ad.filtre.toLowerCase();
    var nomP = function (r) { return adNom({ org_id: r.org_id, prestataire_id: r.prestataire_id }); };
    var l = ad.resas.filter(function (r) { return (!ad.fStatut || r.statut === ad.fStatut) && (!f || [r.ref, r.titre, r.client_nom, r.client_email, nomP(r)].join(' ').toLowerCase().indexOf(f) >= 0); });
    var tot = l.reduce(function (s, r) { return s + (+(r.facture_montant != null ? r.facture_montant : 0) || 0); }, 0);
    return [E('div', { class: 'eco-ad-row' }, E('input', { class: 'cba-in', type: 'search', placeholder: 'Rechercher (référence, client, prestataire)', value: ad.filtre, oninput: function (e) { ad.filtre = e.target.value; ctx.render(); } }),
        E('select', { class: 'cba-in', onchange: function (e) { ad.fStatut = e.target.value; ctx.render(); } }, [['', 'Toutes les étapes']].concat(Object.keys(STATUTS).map(function (k) { return [k, STATUTS[k]]; })).map(function (x) { var o = E('option', { value: x[0] }, x[1]); if (ad.fStatut === x[0]) o.selected = true; return o; })),
        E('span', { class: 'cba-sub', style: 'margin:0' }, l.length + ' réservation(s) · facturé ' + eur(tot)),
        E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { csv('reservations-prestations-be.csv', ['Référence', 'Date', 'Prestation', 'Prestataire', 'Client', 'E-mail client', 'Mineur', 'Étape', 'Devis', 'Facture', 'Montant facturé', 'Règlement', 'Source'],
          l.map(function (r) { return [r.ref, dateFr(r.cree_le), r.titre, nomP(r), r.client_nom, r.client_email, r.pour_mineur ? 'oui' : 'non', STATUTS[r.statut], r.devis_montant, r.facture_ref, r.facture_montant, r.reglement, r.source]; })); } }, 'Exporter (CSV)')),
      l.length ? E('div', { class: 'eco-ad-tw' }, E('table', { class: 'eco-ad-t' }, E('thead', {}, E('tr', {}, ['Référence', 'Prestation', 'Prestataire', 'Client', 'Étape', 'Montant', ''].map(function (h) { return E('th', {}, h); }))),
        E('tbody', {}, l.map(function (r) { return E('tr', {}, E('td', {}, r.ref), E('td', {}, r.titre || ''), E('td', {}, nomP(r)), E('td', {}, (r.client_nom || '') + (r.pour_mineur ? ' (mineur)' : '')), E('td', {}, STATUTS[r.statut]),
          E('td', {}, r.facture_montant != null ? eur(r.facture_montant) : r.devis_montant != null ? eur(r.devis_montant) + ' (devis)' : ''),
          E('td', {}, E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { window.CasaPresta.ouvrir({ resa: r.id, vue: 'resa' }); } }, 'Ouvrir'))); })))) : E('p', { class: 'cba-sub' }, 'Aucune réservation.')];
  }
  function adCahier(ctx) {
    var E = ctx.E, o = { texte: ad.cahier.texte || '' };
    return [E('p', { class: 'cba-sub' }, 'Les règles que chaque prestataire indépendant accepte pour être référencé. Enregistrer crée une nouvelle version : les prestataires déjà référencés sont invités à la relire et l’accepter.'),
      E('div', { class: 'cba-card' }, E('strong', {}, 'Version actuelle : ' + (ad.cahier.version || 1)),
        E('textarea', { class: 'cba-in', rows: 16, style: 'margin-top:.5rem', oninput: function (e) { o.texte = e.target.value; } }, o.texte),
        E('div', { class: 'eco-ad-row' }, E('button', { type: 'button', class: 'cba-btn pri', onclick: function () {
          var b = ad.modules.filter(function (m) { return m.id === 'business'; })[0]; if (!b) { ctx.toast('Module « business » introuvable : lancez supabase/ecosysteme.sql.'); return; }
          var reg = Object.assign({}, b.reglages || {}, { cahier: { version: (ad.cahier.version || 1) + 1, texte: txt(o.texte, 15000) } });
          adSave(ctx, function (c) { return c.from('be_modules').update({ reglages: reg }).eq('id', 'business').select('id'); }, 'Nouvelle version enregistrée').then(function () { if (window.CasaEco) window.CasaEco.charger(true); }, function () {});
        } }, 'Enregistrer une nouvelle version')))];
  }

  // ---------------------------------------------------------------- page partenaire #/espace/kinsemy (js/espaces-partenaires.js, si présent)
  // La page KINSEMY Agency affiche le catalogue de l'agence et ouvre le panneau des prestations. Sans cette page, rien ne change.
  var espaceBranche = false;
  function rubriqueEspace(ctx) {
    var box = el('div', { class: 'bp-esp' });
    var dessiner = function () {
      box.innerHTML = '';
      var l = P.catalogue.filter(function (p) { return p.module_id === 'kinsemy' && p.statut === 'publie'; });
      if (!ouvertK() && !estAdmin()) { add(box, el('p', { class: 'bp-muted' }, 'Les prestations de KINSEMY Agency ouvrent bientôt sur BE+.')); return; }
      if (!l.length) { add(box, el('p', { class: 'bp-muted' }, estAdmin() ? 'Aucune prestation publiée : Espace admin › Écosystème BE+ › Prestations › Catalogue.' : 'Les prestations arrivent bientôt.')); return; }
      add(box, el('ul', { class: 'bp-list' }, l.map(function (p) {
        return el('li', { class: 'bp-li' }, el('div', { class: 'bp-li-t' }, el('b', null, p.titre), el('span', { class: 'bp-muted' }, [p.accroche, prix(p), prixNote(p)].filter(Boolean).join(' · '))),
          el('button', { type: 'button', class: 'bp-btn bp-btn-s', onclick: function () { ouvrir({ source: 'lien', fiche: p.id }); } }, 'Détails'));
      })));
      add(box, el('div', { class: 'bp-row' }, el('button', { type: 'button', class: 'bp-btn', onclick: function () { ouvrir({ source: 'lien' }); } }, 'Toutes les prestations'),
        moi() ? el('button', { type: 'button', class: 'bp-lnk', onclick: function () { ouvrir({ source: 'lien', vue: 'resas' }); } }, 'Mes réservations') : null));
    };
    add(box, el('p', { class: 'bp-muted' }, 'Chargement…'));
    var E = Eco(); (E ? E.charger() : Promise.resolve()).then(charger).then(dessiner, dessiner);
    return box;
  }
  function brancherEspace() {
    if (espaceBranche || !window.CasaEspaces || typeof window.CasaEspaces.ajouterRubrique !== 'function') return;
    espaceBranche = true;
    window.CasaEspaces.ajouterRubrique('kinsemy', { id: 'prestations', titre: 'Prestations et réservation', avant: 'suivi', rendu: rubriqueEspace });
  }
  if (typeof window !== 'undefined') {
    setTimeout(brancherEspace, 0);
    window.addEventListener('hashchange', function () { if (/^#\/espace/.test(location.hash)) setTimeout(brancherEspace, 400); });
    window.addEventListener('load', function () { setTimeout(brancherEspace, 1500); });
  }

  // ---------------------------------------------------------------- styles (charte BE+ : League Spartan, bleu nuit, or, herbe ; bordures carrées)
  function injecterStyles() {
    if (document.getElementById('bp-styles')) return;
    var s = document.createElement('style'); s.id = 'bp-styles';
    s.textContent = [
      '#bp{--bp-rade:var(--rade,#10283a);--bp-sun:var(--sun,#f2b33d);--bp-herbe:var(--herbe,#2f6b4f);position:fixed;inset:0;z-index:9100;background:var(--bg,#e9efee);color:var(--text,#142b3b);display:flex;flex-direction:column;font-family:Inter,system-ui,sans-serif;font-size:15px;line-height:1.5}',
      '#bp *{box-sizing:border-box}#bp :focus-visible{outline:3px solid var(--bp-sun);outline-offset:2px}',
      '.bp-top{display:flex;align-items:center;justify-content:space-between;gap:.8rem;padding:calc(.7rem + env(safe-area-inset-top,0px)) 1rem .7rem;background:var(--bp-rade);color:#fff;border-bottom:3px solid var(--bp-sun)}',
      '.bp-brand{display:flex;flex-direction:column;line-height:1.1}.bp-brand b{font:800 1.25rem "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.02em}',
      '.bp-k{display:block;font:700 11.5px/1.2 "Barlow Condensed",sans-serif;text-transform:uppercase;letter-spacing:.12em;color:var(--bp-sun)}.bp-k-ink{color:var(--muted,#587080)}',
      '.bp-x{min-height:40px;padding:.4rem .9rem;border:1.5px solid rgba(255,255,255,.7);background:none;color:#fff;font:800 12.5px "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.05em;cursor:pointer;border-radius:0}',
      '.bp-tabs{display:flex;gap:0;overflow-x:auto;scrollbar-width:none;background:var(--surface,#fff);border-bottom:1px solid var(--line,#d3dedc);padding:0 .6rem}',
      '.bp-tab{flex:none;min-height:46px;padding:.6rem .9rem;border:0;border-bottom:3px solid transparent;background:none;color:var(--muted,#587080);font:800 13px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.03em;cursor:pointer}.bp-tab.is-on{color:var(--ink,#10283a);border-bottom-color:var(--bp-sun)}',
      '.bp-main{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch}.bp-wrap{max-width:1040px;margin:0 auto;padding:1rem 1rem calc(2.5rem + env(safe-area-inset-bottom,0px))}',
      '.bp-hero{background:radial-gradient(120% 90% at 50% 0%,#1d4561 0%,#10283a 55%,#0b1c29 100%);color:#fff;padding:1.4rem 1.2rem;border-bottom:3px solid var(--bp-sun);margin:0 0 1rem}.bp-hero p{margin:.3rem 0 0;max-width:62ch;color:rgba(255,255,255,.88)}',
      '.bp-h1{font:800 clamp(1.7rem,4.4vw,2.5rem)/1.02 "League Spartan",sans-serif;text-transform:uppercase;margin:.2rem 0 .3rem;text-wrap:balance}.bp-h1-s{font-size:clamp(1.4rem,3.4vw,1.9rem);color:var(--ink,#10283a);margin:.3rem 0 .7rem}',
      '.bp-h2{font:800 clamp(1.1rem,2.4vw,1.35rem)/1.1 "League Spartan",sans-serif;text-transform:uppercase;margin:0 0 .5rem;color:var(--ink,#10283a)}.bp-h2 small{font:600 12.5px Inter,sans-serif;text-transform:none;color:var(--muted,#587080)}',
      '.bp-h3{font:800 1.12rem/1.15 "League Spartan",sans-serif;text-transform:uppercase;margin:.25rem 0 .35rem;color:var(--ink,#10283a)}.bp-sep{margin-top:1.4rem}',
      '.bp-muted{color:var(--muted,#587080);font-size:14px}.bp-legal{margin-top:1.2rem;font-size:13px}',
      '.bp-info{margin:.6rem 0;padding:.75rem .9rem;background:var(--note-bg,#f1f5f4);border-left:3px solid var(--bp-herbe);font-size:14px}.bp-info.is-warn{border-left-color:var(--bp-sun)}',
      '.bp-btn{display:inline-flex;align-items:center;justify-content:center;gap:.4rem;min-height:44px;padding:.55rem 1rem .45rem;border:0;background:var(--bp-sun);color:#10283a;font:800 13px/1.1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.04em;cursor:pointer;border-radius:0;text-align:center}',
      '.bp-btn:hover,.bp-btn:focus-visible{background:var(--ink,#10283a);color:#fff}.bp-btn-s{min-height:38px;padding:.4rem .75rem}.bp-ghost{background:transparent;border:1.5px solid var(--ink,#10283a);color:var(--ink,#10283a)}.bp-danger{background:#b3261e;color:#fff}',
      '.bp-lnk{background:none;border:0;padding:.2rem 0;min-height:36px;color:var(--ink,#10283a);font:700 13px/1.2 Inter,sans-serif;text-decoration:underline;text-underline-offset:3px;cursor:pointer}',
      '.bp-row{display:flex;flex-wrap:wrap;gap:.5rem .8rem;align-items:center;margin:.7rem 0}.bp-row-s{margin:.4rem 0 0}.bp-row-h{justify-content:space-between}.bp-row-h .bp-h2{margin:0}',
      '.bp-seg{display:inline-flex;flex-wrap:wrap;border:1.5px solid var(--ink,#10283a);margin:0 0 .7rem}.bp-segb{min-height:40px;padding:.4rem .85rem;border:0;background:none;color:var(--ink,#10283a);font:800 12.5px "League Spartan",sans-serif;text-transform:uppercase;cursor:pointer}.bp-segb.is-on{background:var(--ink,#10283a);color:#fff}',
      '.bp-chips{display:flex;flex-wrap:wrap;gap:.4rem;margin:0 0 1rem}.bp-chip{min-height:36px;padding:.35rem .7rem;border:1px solid var(--line-2,#b4c6c4);background:var(--surface,#fff);color:var(--ink,#10283a);font:600 13px Inter,sans-serif;cursor:pointer;border-radius:0}.bp-chip.is-on{background:var(--ink,#10283a);color:#fff;border-color:var(--ink,#10283a)}',
      '.bp-grille{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:1px;background:var(--line,#d3dedc);border:1px solid var(--line,#d3dedc)}',
      '.bp-carte{background:var(--surface,#fff);padding:1rem 1rem 1.1rem;display:flex;flex-direction:column;gap:.15rem;border-top:3px solid transparent}.bp-carte.is-k{border-top-color:var(--bp-sun)}.bp-carte .bp-btn{margin-top:auto;align-self:flex-start}',
      '.bp-acc{margin:0 0 .3rem;color:var(--text-2,#2d4656)}.bp-par{margin:.1rem 0;font-size:13.5px}.bp-par span{color:var(--muted,#587080)}',
      '.bp-prix{display:flex;flex-direction:column;margin:.35rem 0 .7rem}.bp-prix b{font:800 1.15rem "League Spartan",sans-serif;color:var(--ink,#10283a)}.bp-prix small{font-size:12.5px;color:var(--muted,#587080)}',
      '.bp-box{background:var(--surface,#fff);border:1px solid var(--line,#d3dedc);padding:1rem 1.1rem;margin:0 0 .9rem}',
      '.bp-list{list-style:none;margin:0;padding:0;border-top:1px solid var(--line,#d3dedc)}.bp-li{display:flex;gap:.8rem;align-items:center;padding:.65rem 0;border-bottom:1px solid var(--line,#d3dedc)}.bp-li-col{flex-wrap:wrap}',
      '.bp-li-b{display:flex;gap:.8rem;align-items:center;justify-content:space-between;width:100%;min-height:48px;background:none;border:0;padding:0;text-align:left;color:inherit;font:inherit;cursor:pointer}',
      '.bp-li-t{display:flex;flex-direction:column;gap:.1rem;flex:1;min-width:0;overflow-wrap:anywhere}.bp-com{font-size:13.5px;color:#8a5a00}',
      '.bp-pill{flex:none;display:inline-block;padding:.15rem .5rem;font:800 11.5px/1.4 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.04em;border:1.5px solid var(--line-2,#b4c6c4);color:var(--ink,#10283a);white-space:nowrap}',
      '.bp-pill.is-urgent,.bp-s-devis,.bp-s-livree,.bp-l-propose,.bp-p-a_valider,.bp-f-demande{background:var(--bp-sun);border-color:var(--bp-sun);color:#10283a}',
      '.bp-s-validee,.bp-l-valide,.bp-p-publie,.bp-f-reference{background:var(--bp-herbe);border-color:var(--bp-herbe);color:#fff}.bp-s-annulee,.bp-p-retire{opacity:.65}.bp-s-litige,.bp-l-retouche,.bp-f-suspendu,.bp-f-refuse{border-color:#b3261e;color:#b3261e}',
      '.bp-resa-h{display:flex;justify-content:space-between;align-items:flex-start;gap:.8rem;flex-wrap:wrap}',
      '.bp-frise{list-style:none;display:grid;grid-template-columns:repeat(7,1fr);gap:2px;margin:.4rem 0 1rem;padding:0;counter-reset:e}',
      '.bp-frise li{counter-increment:e;background:var(--surface,#fff);border-top:4px solid var(--line,#d3dedc);padding:.4rem .3rem;font:700 11.5px/1.2 "Barlow Condensed",sans-serif;text-transform:uppercase;letter-spacing:.04em;color:var(--muted,#587080);text-align:center}',
      '.bp-frise li.is-fait{border-top-color:var(--bp-herbe);color:var(--ink,#10283a)}.bp-frise li.is-ici{border-top-color:var(--bp-sun);color:var(--ink,#10283a);background:#fff8e6}',
      '.bp-dl{display:grid;grid-template-columns:max-content 1fr;gap:.35rem 1rem;margin:0}.bp-dl dt{font:700 12.5px "Barlow Condensed",sans-serif;text-transform:uppercase;letter-spacing:.06em;color:var(--muted,#587080);padding-top:.15rem}.bp-dl dd{margin:0;overflow-wrap:anywhere}',
      '.bp-livr{margin:.7rem 0 0}.bp-livr p{margin:.15rem 0 0;white-space:pre-line}',
      '.bp-lab{display:flex;flex-direction:column;gap:.3rem;margin:.45rem 0;min-width:0}.bp-lbl{display:block;font:700 12.5px/1.2 "Barlow Condensed",sans-serif;text-transform:uppercase;letter-spacing:.06em;color:var(--muted,#587080);margin-top:.5rem}.bp-lab .bp-lbl{margin-top:0}.bp-inl{flex-direction:row;align-items:center}',
      '.bp-in{width:100%;min-height:44px;padding:.5rem .7rem;border:1.5px solid var(--line-2,#b4c6c4);background:var(--surface,#fff);color:var(--text,#142b3b);font:500 16px Inter,sans-serif;border-radius:0}.bp-in:focus{outline:2px solid var(--bp-sun);outline-offset:1px}.bp-ta{min-height:92px;resize:vertical}',
      '.bp-2{display:grid;grid-template-columns:1fr 1fr;gap:0 .8rem}.bp-case{display:flex;gap:.5rem;align-items:flex-start;margin:.55rem 0;font-size:14.5px;cursor:pointer}.bp-case input{width:20px;height:20px;flex:none;margin-top:.1rem;accent-color:#10283a}.bp-case-s{margin:.2rem 0;font-size:13.5px}',
      '.bp-tuteur{border-left:3px solid var(--bp-sun);padding-left:.8rem;margin:.3rem 0}.bp-tuteur[hidden]{display:none}',
      '.bp-upl{position:relative;overflow:hidden}.bp-file{position:absolute;inset:0;opacity:0;cursor:pointer}',
      '.bp-fil{list-style:none;margin:0 0 .6rem;padding:0;display:flex;flex-direction:column;gap:.45rem}.bp-msg{padding:.5rem .7rem;background:var(--note-bg,#f1f5f4);border-left:3px solid var(--line-2,#b4c6c4);max-width:88%}.bp-msg p{margin:.1rem 0 0;white-space:pre-line}',
      '.bp-m-prestataire{align-self:flex-end;border-left-color:var(--bp-sun)}.bp-m-be{border-left-color:var(--bp-herbe)}.bp-msg.is-etape{background:none;border-left:0;padding:.1rem 0;max-width:none;font-size:13px;color:var(--muted,#587080)}.bp-msg.is-etape p{display:inline;margin-left:.4rem}',
      '.bp-kpi{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:1px;background:var(--line,#d3dedc);border:1px solid var(--line,#d3dedc);margin:.6rem 0}.bp-kpi div{background:var(--surface,#fff);padding:.65rem .8rem;display:flex;flex-direction:column}.bp-kpi span{font:700 12px "Barlow Condensed",sans-serif;text-transform:uppercase;letter-spacing:.06em;color:var(--muted,#587080)}.bp-kpi b{font:800 1.4rem "League Spartan",sans-serif;color:var(--ink,#10283a)}',
      '.bp-fiche-h{display:flex;flex-wrap:wrap;gap:.5rem .8rem;align-items:center}.bp-cahier{max-height:320px;overflow-y:auto;border:1px solid var(--line,#d3dedc);padding:.4rem .8rem;margin:0 0 .5rem;font-size:14px}.bp-cahier p{margin:.4rem 0}',
      '.bp-etats{display:flex;flex-wrap:wrap;gap:.3rem;align-items:center;margin:0 0 .7rem}',
      '.bp-modal{position:fixed;inset:0;z-index:9110;background:rgba(8,20,30,.55);display:flex;align-items:flex-start;justify-content:center;padding:4vh 1rem;overflow-y:auto}',
      '.bp-modal-in{background:var(--surface,#fff);color:var(--text,#142b3b);width:100%;max-width:640px;padding:1.1rem 1.2rem 1.2rem;border-top:4px solid var(--bp-sun)}.bp-modal-h{display:flex;justify-content:space-between;align-items:flex-start;gap:.8rem}.bp-foot{margin-top:1rem}',
      '.bp-toast{position:fixed;left:50%;bottom:calc(1.2rem + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:9120;background:var(--bp-rade);color:#fff;padding:.7rem 1rem;max-width:90vw;font-size:14px;border-left:4px solid var(--bp-sun)}',
      '.bp-encart{border-top:3px solid var(--bp-sun)}',
      '.bp-esp .bp-btn{background:var(--sun,#f2b33d)!important;color:#10283a!important;border:0!important;padding:.45rem .85rem!important;min-height:40px}.bp-esp .bp-li{gap:.8rem}',
      '@media(max-width:640px){.bp-2{grid-template-columns:1fr}.bp-frise{grid-template-columns:repeat(4,1fr)}.bp-li-b{flex-wrap:wrap}.bp-modal{padding:0}.bp-modal-in{min-height:100%;max-width:none}.bp-dl{grid-template-columns:1fr}.bp-dl dt{padding-top:.4rem}.bp-msg{max-width:100%}}',
      '[data-theme=dark] #bp,.theme-dark #bp{--note-bg:#18303f}'
    ].join('');
    document.head.appendChild(s);
  }
  if (typeof document !== 'undefined') injecterStyles();

  return { bloc: bloc, ouvrir: ouvrir, fermer: fermer, adVue: adVue, adCharger: function (ctx) { ad.charge = false; adCharger(ctx); }, CATS: CATS };
})();
if (typeof window !== 'undefined') window.CasaPresta = CasaPresta;
