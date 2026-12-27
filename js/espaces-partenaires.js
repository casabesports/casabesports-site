/*!
 * Casa Besports — Espaces partenaires de l'écosystème BE+ (décembre 2026).
 *
 *  #/espaces          : les espaces partenaires ouverts (A2I, KINSEMY Agency, KINSEMI, CCCIBW…)
 *  #/espace/<id>      : la page d'un espace (présentation éditoriale, rubriques, formulaires, suivi des demandes)
 *
 * Structure des espaces : contenus/espaces-partenaires.js (rubriques). Présentation du partenaire : saisie par l'admin
 * sur la page (« Gérer l'espace »), enregistrée dans be_modules.reglages.presentation. Rien n'est écrit sur un partenaire
 * tant que l'admin ne l'a pas saisi.
 * Visibilité : celle du module du même identifiant (Écosystème BE+ › Modules). « Projet » = admin seul.
 * Données : supabase/espaces-partenaires-eco.sql (contenus, annuaire, demandes, régions) + supabase/ecosysteme.sql
 * (modules, organisations, registre des intermédiations). Guide : docs/ESPACES-PARTENAIRES-ECO.md
 *
 * Extension par d'autres modules (prestations KINSEMY, financement KINSEMI, Détection…) :
 *   CasaEspaces.ajouterRubrique('kinsemy', { id: 'packs', titre: 'Pack Image Athlète', avant: 'suivi', rendu: function (ctx) { return Element; } })
 *   ctx = { el, espace, module, admin, moi, db, say, rafraichir }
 */
var CasaEspaces = (typeof window !== 'undefined' && window.CasaEspaces) || (function () {
  'use strict';

  var T_CONTENU = { episode: 'Épisode', ressource: 'Fiche pratique', webinaire: 'Webinaire', conference: 'Conférence', masterclass: 'Masterclass', evenement: 'Événement',
    appel_projets: 'Appel à projets', opportunite: 'Opportunité', portrait: 'Portrait', interview: 'Interview', offre: 'Offre partenaire', trophee: 'Trophée' };
  var T_INSCRIPTION = { webinaire: 1, conference: 1, masterclass: 1, evenement: 1 };   // les autres : candidature
  var T_ANNUAIRE = { institution: 'Institution', entreprise: 'Entreprise', club: 'Club', association: 'Association', professionnel: 'Professionnel', correspondant: 'Correspondant' };
  var T_DEMANDE = { qualification: 'Projet', rendez_vous: 'Rendez-vous', inscription: 'Inscription', candidature: 'Candidature', mobilite: 'Mobilité', mise_en_relation: 'Mise en relation', contact: 'Contact' };
  var S_DEMANDE = { nouvelle: 'Nouvelle', qualifiee: 'Qualifiée', transmise: 'Transmise au partenaire', rendez_vous: 'Rendez-vous pris', en_cours: 'En cours', conclue: 'Conclue', sans_suite: 'Sans suite', archivee: 'Archivée' };
  var LIBELLES = { situation: 'Situation', projet: 'Projet', lieu: 'Lieu', ville: 'Ville ou secteur', horizon: 'Échéance', budget: 'Budget', apport: 'Apport', besoins: 'Besoins', rdv: 'Rendez-vous souhaité',
    mode: 'Rendez-vous par', moments: 'Disponibilités', je: 'Profil', structure: 'Structure', pays: 'Pays', cherche: 'Recherche', message: 'Message', de: 'Pays de départ', vers: 'Pays souhaité', motif: 'Motif', besoin: 'Besoin', lien: 'Lien' };
  var S_PARTENAIRE = ['transmise', 'rendez_vous', 'en_cours', 'conclue', 'sans_suite'];

  // ---------------------------------------------------------------- outils
  function el(tag, attrs) {
    var e = document.createElement(tag); attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) { var v = attrs[k]; if (v == null || v === false) return;
      if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k === 'style') e.style.cssText = v;
      else if (k === 'value') e.value = v; else if (k === 'checked') e.checked = !!v; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2).toLowerCase(), v); else e.setAttribute(k, v === true ? '' : v); });
    for (var i = 2; i < arguments.length; i++) add(e, arguments[i]);
    return e;
  }
  function add(e, c) { if (arguments.length > 2) { for (var i = 1; i < arguments.length; i++) add(e, arguments[i]); return; } if (c == null || c === false) return; if (Array.isArray(c)) { c.forEach(function (x) { add(e, x); }); return; } e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c))); }
  function A() { return window.CasaAuth && window.CasaAuth.on ? window.CasaAuth : null; }
  function moi() { var a = A(); return a && a.user ? a.user.id : null; }
  function monEmail() { var a = A(); return (a && a.user && a.user.email) || ''; }
  function db(fn) { var a = A(); return a ? a.db(fn) : Promise.reject(new Error('Comptes non configurés')); }
  function estSql(e) { return /be_[a-z_]+|does not exist|PGRST20[25]|42P01|42883|schema cache/i.test(String((e && (e.message || e.code)) || e || '')); }
  function msg(e) { return String((e && e.message) || e || 'Erreur'); }
  function txt(v, max) { return String(v == null ? '' : v).trim().slice(0, max || 200); }
  function dateFr(s, heure) { if (!s) return ''; var d = new Date(String(s).length === 10 ? s + 'T12:00:00' : s); if (isNaN(d)) return '';
    return d.toLocaleDateString('fr-FR', { weekday: heure ? 'short' : undefined, day: 'numeric', month: 'long', year: 'numeric' }) + (heure ? ' · ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : ''); }
  function eur(n) { return (Math.round(Number(n) || 0)).toLocaleString('fr-FR') + ' €'; }
  function num(v) { var n = parseFloat(String(v == null ? '' : v).replace(/\s/g, '').replace(',', '.')); return isFinite(n) ? n : NaN; }
  function lienSur(u) { u = txt(u, 500); return /^https:\/\//i.test(u) ? u : ''; }
  function csv(nom, entetes, lignes) {
    var q = function (v) { v = v == null ? '' : String(v); return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var t = '\ufeff' + [entetes].concat(lignes).map(function (l) { return l.map(q).join(';'); }).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv;charset=utf-8' })); a.download = nom; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function eco() { return window.CasaEco || null; }
  function cfgs() { return window.CASA_ESPACES || {}; }

  // ---------------------------------------------------------------- extensions (autres fils : KINSEMY, KINSEMI, Détection…)
  var extensions = {};
  function ajouterRubrique(espace, r) { if (!espace || !r || !r.id || typeof r.rendu !== 'function') return; (extensions[espace] = extensions[espace] || []).push(r); if (st.id === espace) draw(); }
  function rubriques(id) {
    var base = ((cfgs()[id] || {}).rubriques || []).slice();
    (extensions[id] || []).forEach(function (r) {
      var x = Object.assign({ type: 'extension' }, r), i = r.avant ? base.findIndex(function (b) { return b.id === r.avant; }) : -1;
      if (i >= 0) base.splice(i, 0, x); else base.push(x);
    });
    return base;
  }

  // ---------------------------------------------------------------- état de la page ouverte
  var st = { id: null, racine: null, module: null, sql: true, err: '', charge: false, region: '', contenus: [], annuaire: [], regions: [], mes: [], mesOrgs: [],
    gerer: false, vueG: 'presentation', adm: { demandes: [], orgs: [], chiffres: null, annuaire: [], charge: false, filtre: '', fStatut: '', fType: '', choix: {} },
    form: {}, envoi: '', fini: {}, edit: null, retour: null, ann: { q: '', type: '' } };

  function admin() { var E = eco(); return !!(E && E._etat && E._etat.admin); }
  function moduleDe(id) { var E = eco(); return E && E._etat && E._etat.modules ? E._etat.modules[id] : null; }
  function presentation() { var m = st.module; return (m && m.reglages && m.reglages.presentation) || {}; }
  function orgId() { var m = st.module; return (m && m.reglages && m.reglages.org_id) || ''; }
  function monOrg() { var o = orgId(); return o ? st.mesOrgs.filter(function (x) { return x.id === o; })[0] || null : null; }
  function orgPeut(p) { var o = monOrg(); return !!o && o.statut !== 'suspendu' && (o.gestionnaire || (o.permissions || []).indexOf(p) >= 0); }
  // L'outil est-il utilisable (module ouvert) ? En liste d'attente : la page se présente, mais formulaires et outils sont fermés.
  function utilisable() { var E = eco(); return !!(E && E.ouvert(st.id)); }

  function say(t) { if (window.CasaSite && window.CasaSite.say) window.CasaSite.say(t); else { var n = el('div', { class: 'esp-toast', role: 'status' }, t); document.body.appendChild(n); setTimeout(function () { n.remove(); }, 3200); } }

  // ---------------------------------------------------------------- ouverture / fermeture
  function fermer() {
    if (st.racine) st.racine.remove(); st.racine = null; st.id = null; document.body.style.overflow = '';
    if (/^#\/espaces?(\/|$)/.test(location.hash)) try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    if (st.retour && st.retour.focus) try { st.retour.focus(); } catch (e) {}
  }
  function cadre(titreAria) {
    injecterStyles();
    if (!st.racine) {
      st.retour = document.activeElement;
      st.racine = el('div', { id: 'esp', class: 'esp', role: 'dialog', 'aria-modal': 'true', 'aria-label': titreAria, tabindex: '-1' });
      st.racine.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !st.edit) fermer(); });
      document.body.appendChild(st.racine); document.body.style.overflow = 'hidden';
    }
    st.racine.setAttribute('aria-label', titreAria);
    return st.racine;
  }
  function pret() {
    var E = eco();
    if (E) return E.charger();
    return (window.CasaCharge && window.CASA_LIBS && window.CASA_LIBS.eco ? window.CasaCharge(window.CASA_LIBS.eco) : Promise.reject(new Error('eco')))
      .then(function () { return window.CasaEco.charger(); });
  }

  // #/espaces : liste des espaces que la personne peut voir
  function ouvrirListe() {
    st.id = null; var r = cadre('Espaces partenaires BE+'); r.innerHTML = '';
    add(r, el('div', { class: 'esp-in' }, barre('Espaces partenaires'), el('p', { class: 'esp-p' }, 'Chargement…')));
    pret().then(function () {
      var ids = Object.keys(cfgs()).filter(function (id) { var E = eco(); return E && E.visible(id); });
      r.innerHTML = '';
      var box = el('div', { class: 'esp-in' }, barre('Espaces partenaires'),
        el('header', { class: 'esp-hero' }, el('span', { class: 'esp-k' }, 'BE+ · Partenaires stratégiques'), el('h1', { class: 'esp-h1' }, 'Les espaces partenaires'),
          el('p', { class: 'esp-lead' }, 'Des services construits avec des partenaires choisis, pour les sportifs, les clubs et les professionnels du sport.')));
      if (!ids.length) add(box, el('p', { class: 'esp-p esp-wrap' }, 'Aucun espace partenaire n’est encore ouvert. Revenez bientôt.'));
      else add(box, el('div', { class: 'esp-wrap esp-grille' }, ids.map(function (id) {
        var c = cfgs()[id], m = moduleDe(id) || {}, p = (m.reglages && m.reglages.presentation) || {}, E = eco();
        return el('a', { class: 'esp-carte', href: '#/espace/' + id },
          p.logo && lienLogo(p.logo) ? el('img', { class: 'esp-carte-logo', src: lienLogo(p.logo), alt: '' }) : el('span', { class: 'esp-carte-mono', 'aria-hidden': 'true' }, c.partenaire),
          el('span', { class: 'esp-k' }, 'BE+ × ' + c.partenaire), el('strong', null, m.nom || c.accroche), el('span', { class: 'esp-carte-t' }, p.accroche || c.intro), E ? E.etiquette(id) : null);
      })));
      add(r, box);
    }, function () { r.innerHTML = ''; add(r, el('div', { class: 'esp-in' }, barre('Espaces partenaires'), el('p', { class: 'esp-p esp-wrap' }, 'Les espaces partenaires ne sont pas disponibles sur cette version du site.'))); });
  }
  function lienLogo(u) { u = txt(u, 500); return /^(https:\/\/|assets\/)/i.test(u) ? u : ''; }
  function barre(titre) {
    return el('div', { class: 'esp-top' }, el('button', { type: 'button', class: 'esp-x', onclick: fermer }, '← Retour'), el('span', { class: 'esp-top-t' }, titre));
  }

  // #/espace/<id>
  function ouvrir(id) {
    if (!cfgs()[id]) { ouvrirListe(); return; }
    if (st.id !== id) { st.contenus = []; st.annuaire = []; st.mes = []; st.region = ''; st.gerer = false; st.fini = {}; st.form = {}; st.adm.charge = false; st.edit = null; }
    st.id = id; st.charge = false; st.err = '';
    cadre('BE+ × ' + cfgs()[id].partenaire); draw();
    pret().then(function () {
      st.module = moduleDe(id);
      var E = eco();
      if (!st.module) { st.err = E && E._etat && E._etat.sql ? 'sql' : 'absent'; st.charge = true; draw(); return; }
      if (!E.visible(id)) { st.err = 'ferme'; st.charge = true; draw(); return; }
      return chargerDonnees().then(function () { st.charge = true; draw(); var f = st.racine && st.racine.querySelector('.esp-x'); if (f) f.focus(); });
    }).catch(function (e) { st.err = estSql(e) ? 'sql' : msg(e); st.charge = true; draw(); });
  }
  function chargerDonnees() {
    var id = st.id, q = function (f) { return db(f).catch(function (e) { if (estSql(e)) st.sql = false; return []; }); };
    st.sql = true;
    return Promise.all([
      q(function (c) { return c.from('be_espace_contenus').select('*').eq('espace', id).neq('statut', 'archive').order('ordre').order('date_debut', { ascending: true, nullsFirst: false }); }),
      q(function (c) { return c.from('be_espace_annuaire').select('*').eq('espace', id).in('statut', admin() ? ['publie', 'demande'] : ['publie']).order('nom'); }),
      q(function (c) { return c.from('be_regions').select('*').eq('actif', true).order('ordre'); }),
      moi() ? q(function (c) { return c.from('be_espace_demandes').select('id, type, statut, cree_le, contenu_id, donnees, partage_partenaire').eq('espace', id).eq('user_id', moi()).order('cree_le', { ascending: false }); }) : Promise.resolve([]),
      moi() ? q(function (c) { return c.rpc('be_mes_organisations'); }) : Promise.resolve([])
    ]).then(function (r) {
      st.contenus = r[0] || []; st.annuaire = r[1] || []; st.regions = r[2] || []; st.mes = r[3] || []; st.mesOrgs = Array.isArray(r[4]) ? r[4] : [];
      // l'annuaire publié pour le public, + mes propres fiches (lecture autorisée par la base)
      if (moi() && !admin()) return q(function (c) { return c.from('be_espace_annuaire').select('*').eq('espace', id).eq('user_id', moi()); }).then(function (mine) {
        (mine || []).forEach(function (f) { if (!st.annuaire.some(function (x) { return x.id === f.id; })) st.annuaire.push(f); });
      });
    });
  }

  // ---------------------------------------------------------------- page
  function draw() {
    if (!st.racine || !st.id) return;
    var c = cfgs()[st.id], r = st.racine, haut = r.scrollTop;
    // garder la saisie en cours (champ, curseur) quand la page se redessine
    var actif = document.activeElement, focusId = actif && r.contains(actif) && actif.id ? actif.id : null, sel = null;
    try { if (focusId && actif.selectionStart != null) sel = [actif.selectionStart, actif.selectionEnd]; } catch (e) {}
    if (focusId) setTimeout(function () { var n = document.getElementById(focusId); if (!n) return; try { n.focus({ preventScroll: true }); if (sel) n.setSelectionRange(sel[0], sel[1]); } catch (e) {} r.scrollTop = haut; }, 0);
    r.innerHTML = '';
    var box = el('div', { class: 'esp-in' }, barre('BE+ × ' + c.partenaire));
    add(r, box);
    if (!st.charge) { add(box, el('p', { class: 'esp-p esp-wrap' }, 'Chargement…')); return; }
    if (st.err === 'ferme' || st.err === 'absent') { add(box, el('div', { class: 'esp-wrap' }, el('h1', { class: 'esp-h2' }, 'Cet espace n’est pas encore ouvert'), el('p', { class: 'esp-p' }, 'Revenez bientôt : nous vous préviendrons à son ouverture.'))); return; }
    if (st.err === 'sql') { add(box, el('div', { class: 'esp-wrap' }, admin() ? etapeSql('supabase/ecosysteme.sql') : el('p', { class: 'esp-p' }, 'Cet espace ouvre bientôt.'))); return; }
    if (st.err) { add(box, el('p', { class: 'esp-p esp-wrap' }, st.err)); return; }
    var m = st.module, p = presentation(), E = eco(), ouvert = utilisable(), rubs = rubriques(st.id);

    // en-tête
    var site = lienSur(p.site);
    add(box, el('header', { class: 'esp-hero' },
      el('div', { class: 'esp-hero-l' },
        el('span', { class: 'esp-k' }, 'BE+ × ' + c.partenaire), E ? E.etiquette(st.id) : null,
        el('h1', { class: 'esp-h1' }, m.nom || c.accroche),
        el('p', { class: 'esp-lead' }, p.accroche || c.intro)),
      p.logo && lienLogo(p.logo) ? el('img', { class: 'esp-hero-logo', src: lienLogo(p.logo), alt: 'Logo ' + c.partenaire }) : null));
    if (admin() || orgPeut('prospects') || orgPeut('projets') || orgPeut('stats')) add(box, el('div', { class: 'esp-wrap esp-pilote' },
      el('button', { type: 'button', class: 'esp-btn' + (st.gerer ? '' : ' esp-btn2'), 'aria-pressed': st.gerer ? 'true' : 'false', onclick: function () { st.gerer = !st.gerer; if (st.gerer) chargerAdm(); draw(); } },
        st.gerer ? 'Revenir à la page' : admin() ? 'Gérer l’espace' : 'Espace de travail ' + c.partenaire),
      admin() && m.etat !== 'disponible' ? el('span', { class: 'esp-m' }, m.etat === 'projet' ? 'Vous seul voyez cette page (état « Projet »). Changez l’état dans Écosystème BE+ › Modules.' : (E.ETATS[m.etat] || m.etat)) : null));
    if (st.gerer) { add(box, vueGestion()); r.scrollTop = haut; return; }
    if (!st.sql && admin()) add(box, el('div', { class: 'esp-wrap' }, etapeSql('supabase/espaces-partenaires-eco.sql')));

    // sommaire des rubriques
    add(box, el('nav', { class: 'esp-nav', 'aria-label': 'Rubriques de l’espace' }, [['presentation', 'Présentation']].concat(rubs.filter(function (x) { return x.type !== 'suivi' || moi(); }).map(function (x) { return [x.id, x.titre]; }))
      .map(function (x) { return el('a', { href: '#esp-' + x[0], class: 'esp-nav-a', onclick: function (e) { e.preventDefault(); var t = r.querySelector('#esp-' + x[0]); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, x[1]); })));

    // présentation éditoriale (saisie par l'admin ; rien d'inventé)
    var pres = el('section', { id: 'esp-presentation', class: 'esp-sec esp-wrap' }, el('h2', { class: 'esp-h2' }, 'Présentation'));
    if (txt(p.texte, 10)) add(pres, String(p.texte).split(/\n{2,}/).map(function (para) { return el('p', { class: 'esp-p' }, para.trim()); }));
    else add(pres, el('p', { class: 'esp-p' }, c.intro), admin() ? el('p', { class: 'esp-a-faire' }, 'À compléter : la présentation de ' + c.partenaire + ' (texte validé par le partenaire, site, logo). Bouton « Gérer l’espace » › Présentation.') : null);
    if (site || txt(p.contact)) add(pres, el('p', { class: 'esp-m' }, site ? el('a', { href: site, target: '_blank', rel: 'noopener' }, 'Site de ' + c.partenaire + ' ↗') : null, site && txt(p.contact) ? ' · ' : '', txt(p.contact)));
    add(pres, el('p', { class: 'esp-cadre', role: 'note' }, c.cadre));
    if (m.etat === 'liste_attente') add(pres, attente(m));
    add(box, pres);

    // filtre par région (CCCIBW et futurs espaces internationaux)
    if (c.regions && st.regions.length) add(box, el('div', { class: 'esp-wrap esp-regions', role: 'group', 'aria-label': 'Filtrer par région' },
      el('span', { class: 'esp-m' }, 'Région'), [{ id: '', nom: 'Toutes' }].concat(st.regions).map(function (g) {
        return el('button', { type: 'button', class: 'esp-chip' + (st.region === g.id ? ' is-on' : ''), 'aria-pressed': st.region === g.id ? 'true' : 'false', onclick: function () { st.region = g.id; draw(); } }, g.nom);
      })));

    rubs.forEach(function (rb) {
      if (rb.type === 'suivi' && !moi()) return;
      var sec = el('section', { id: 'esp-' + rb.id, class: 'esp-sec esp-wrap' }, el('h2', { class: 'esp-h2' }, rb.titre));
      try {
        if (rb.type === 'contenus') add(sec, listeContenus(rb, ouvert));
        else if (rb.type === 'outil') add(sec, rb.outil === 'budget' ? simulateur() : null);
        else if (rb.type === 'formulaire') add(sec, !ouvert ? fermeAttente() : rb.formulaire === 'qualification' || st.form['o' + rb.id] || st.fini[rb.formulaire] ? formulaire(rb.formulaire, null)
          : el('div', null, rb.intro ? el('p', { class: 'esp-p' }, rb.intro) : null, el('button', { type: 'button', class: 'esp-btn esp-btn2', 'aria-expanded': 'false', onclick: function () { st.form['o' + rb.id] = true; draw(); } }, rb.bouton || 'Faire une demande')));
        else if (rb.type === 'annuaire') add(sec, annuaire(rb, ouvert));
        else if (rb.type === 'detection') add(sec, detection());
        else if (rb.type === 'suivi') add(sec, suivi());
        else if (rb.type === 'extension') add(sec, rb.rendu({ el: el, espace: st.id, module: m, admin: admin(), moi: moi(), db: db, say: say, rafraichir: function () { chargerDonnees().then(draw); }, utilisable: ouvert }));
      } catch (e) { add(sec, el('p', { class: 'esp-m' }, 'Rubrique indisponible.')); }
      add(box, sec);
    });
    add(box, el('footer', { class: 'esp-wrap esp-pied' }, el('p', { class: 'esp-m' }, 'Vos données : chaque demande est conservée 3 ans au plus. Vous pouvez la supprimer à tout moment dans « Mes demandes », ou nous écrire depuis la page Contact. Les contenus marqués « Partenariat » sont sponsorisés.')));
    r.scrollTop = haut;
  }
  function etapeSql(fichier) {
    return el('div', { class: 'esp-card' }, el('strong', null, 'Une étape à faire une seule fois (2 minutes)'),
      el('ol', { class: 'esp-ol' }, el('li', null, 'Ouvrez supabase.com, connectez-vous, ouvrez le projet Casa Besports.'), el('li', null, 'Menu de gauche : « SQL Editor », puis « New query ».'),
        el('li', null, 'Sur GitHub, ouvrez ' + fichier + ', cliquez « Copy raw file », collez tout dans Supabase.'), el('li', null, 'Cliquez « Run ». Le message « Success » s’affiche. Revenez ici et rechargez la page.')),
      el('p', { class: 'esp-m' }, 'Guide : docs/ESPACES-PARTENAIRES-ECO.md'));
  }
  function attente(m) {
    var sd = m.reglages && m.reglages.sondage, E = eco();
    return el('div', { class: 'esp-card esp-card-or' }, el('strong', null, 'Bientôt'), el('p', { class: 'esp-p' }, 'Cet espace est en préparation. Donnez votre avis et inscrivez-vous pour être prévenu à son ouverture.'),
      sd && E ? el('button', { type: 'button', class: 'esp-btn', onclick: function () { E.ouvrirSondage(sd, 'site'); } }, 'Donner mon avis (3 min)') : null);
  }
  function fermeAttente() { return el('p', { class: 'esp-m' }, 'Disponible à l’ouverture de l’espace.'); }

  // ---------------------------------------------------------------- contenus (épisodes, webinaires, opportunités…)
  function listeContenus(rb, ouvert) {
    var l = st.contenus.filter(function (x) { return rb.types.indexOf(x.type) >= 0 && (x.statut === 'publie' || admin()) && (!st.region || !x.region || x.region === st.region); });
    if (!l.length) return el('p', { class: 'esp-vide' }, rb.vide || 'Rien pour l’instant.');
    return el('div', { class: 'esp-liste' }, l.map(function (x) { return carteContenu(x, ouvert); }));
  }
  function carteContenu(x, ouvert) {
    var lien = lienSur(x.lien), img = lienLogo(x.image), passe = x.date_limite && new Date(x.date_limite + 'T23:59:59') < new Date(), deja = st.mes.some(function (d) { return d.contenu_id === x.id; });
    var reg = x.region && st.regions.filter(function (g) { return g.id === x.region; })[0];
    var ouvertForm = st.form['c' + x.id];
    var carte = el('article', { class: 'esp-item' + (img ? ' a-img' : '') },
      img ? el('img', { class: 'esp-item-img', src: img, alt: '', loading: 'lazy' }) : null,
      el('div', { class: 'esp-item-c' },
        el('div', { class: 'esp-item-k' }, el('span', null, T_CONTENU[x.type] || x.type), x.sponsorise ? el('span', { class: 'esp-spon', title: 'Contenu sponsorisé' }, 'Partenariat') : null,
          x.statut !== 'publie' ? el('span', { class: 'esp-brouillon' }, 'Brouillon · non visible') : null),
        el('h3', { class: 'esp-h3' }, x.titre),
        x.date_debut || x.lieu || reg ? el('p', { class: 'esp-m' }, [x.date_debut ? dateFr(x.date_debut, true) : '', x.lieu, reg ? reg.nom : ''].filter(Boolean).join(' · ')) : null,
        x.resume ? el('p', { class: 'esp-p' }, x.resume) : null,
        x.corps && st.form['l' + x.id] ? String(x.corps).split(/\n{2,}/).map(function (p) { return el('p', { class: 'esp-p' }, p.trim()); }) : null,
        el('div', { class: 'esp-row' },
          x.corps ? el('button', { type: 'button', class: 'esp-lien', 'aria-expanded': st.form['l' + x.id] ? 'true' : 'false', onclick: function () { st.form['l' + x.id] = !st.form['l' + x.id]; draw(); } }, st.form['l' + x.id] ? 'Réduire' : 'Lire la suite') : null,
          lien ? el('a', { class: 'esp-lien', href: lien, target: '_blank', rel: 'noopener' + (x.sponsorise ? ' sponsored' : '') }, x.type === 'webinaire' ? 'Lien du webinaire ↗' : 'En savoir plus ↗') : null,
          x.date_limite ? el('span', { class: 'esp-m' }, (passe ? 'Clos depuis le ' : 'Jusqu’au ') + dateFr(x.date_limite)) : null,
          x.inscription && ouvert && !passe ? (deja ? el('span', { class: 'esp-ok' }, '✓ Demande envoyée') :
            el('button', { type: 'button', class: 'esp-btn', 'aria-expanded': ouvertForm ? 'true' : 'false', onclick: function () { st.form['c' + x.id] = !ouvertForm; draw(); } }, T_INSCRIPTION[x.type] ? 'S’inscrire' : 'Candidater')) : null),
        ouvertForm && !deja ? formulaire(T_INSCRIPTION[x.type] ? 'inscription' : 'candidature', x) : null));
    return carte;
  }

  // ---------------------------------------------------------------- formulaires de demande
  var CHOIX = {
    a2i_situation: ['Sportif professionnel', 'Sportif amateur', 'Entraîneur, éducateur', 'Salarié ou bénévole du sport', 'Autre'],
    a2i_projet: ['Résidence principale', 'Investissement locatif', 'Résidence secondaire', 'Je me renseigne'],
    a2i_lieu: ['Dans la Manche', 'Ailleurs en Normandie', 'Ailleurs en France', 'À l’étranger'],
    a2i_horizon: ['Moins de 6 mois', '6 à 12 mois', 'Plus d’un an', 'Je ne sais pas encore'],
    a2i_budget: ['Moins de 150 000 €', '150 000 à 250 000 €', '250 000 à 400 000 €', 'Plus de 400 000 €', 'Je ne sais pas'],
    a2i_apport: ['Pas d’apport', 'Moins de 10 % du projet', '10 à 20 %', 'Plus de 20 %', 'Je ne sais pas'],
    a2i_besoins: ['Comprendre les étapes', 'Faire le point sur mon budget', 'Être mis en relation avec un professionnel', 'Suivre un webinaire', 'Préparer l’après-carrière'],
    rdv_mode: ['Téléphone', 'Visio', 'En personne'],
    rdv_moment: ['En semaine, le matin', 'En semaine, le midi', 'En semaine, en fin de journée', 'Le samedi'],
    club_je: ['Club européen', 'Club africain', 'Club d’une autre région', 'Institution, collectivité', 'Entreprise'],
    club_cherche: ['Partenariat entre clubs', 'Stages et tournois', 'Formation des éducateurs', 'Matériel et équipements', 'Détection et recrutement encadrés', 'Autre'],
    mob_je: ['Sportif ou sportive (majeur)', 'Parent d’un jeune sportif', 'Entraîneur, éducateur', 'Professionnel du sport', 'Étudiant'],
    mob_motif: ['Essai ou détection', 'Études', 'Emploi', 'Stage ou formation', 'Autre'],
    mob_besoin: ['Trouver un club d’accueil', 'Comprendre les démarches', 'Logement et installation', 'Formation', 'Contact avec la communauté sur place']
  };
  function champChoix(f, cle, libelle, liste, multi, oblig) {
    var v = f[cle];
    return el('fieldset', { class: 'esp-fs' }, el('legend', null, libelle, oblig ? el('span', { class: 'esp-oblig', 'aria-label': 'obligatoire' }, ' *') : null),
      el('div', { class: 'esp-opts' }, liste.map(function (o) {
        var on = multi ? (v || []).indexOf(o) >= 0 : v === o;
        return el('label', { class: 'esp-opt' + (on ? ' is-on' : '') }, el('input', { type: multi ? 'checkbox' : 'radio', name: 'f-' + cle, checked: on, onchange: function (e) {
          if (multi) { var l = (f[cle] || []).filter(function (x) { return x !== o; }); if (e.target.checked) l.push(o); f[cle] = l; } else f[cle] = o; draw(); } }), ' ', o);
      })));
  }
  var nForm = 0;
  function champTexte(f, cle, libelle, opts) {
    opts = opts || {};
    if (!f._k) Object.defineProperty(f, '_k', { value: 'f' + (++nForm), enumerable: false });
    var attrs = { class: 'esp-in2', id: 'esp-' + f._k + '-' + cle, maxlength: String(opts.max || 200), value: f[cle] || '', placeholder: opts.ph || null, type: opts.type || 'text', inputmode: opts.mode || null, autocomplete: opts.ac || null,
      oninput: function (e) { f[cle] = e.target.value; if (opts.live) draw(); } };
    return el('label', { class: 'esp-lab', for: attrs.id }, el('span', null, libelle, opts.oblig ? el('span', { class: 'esp-oblig', 'aria-label': 'obligatoire' }, ' *') : null),
      opts.zone ? el('textarea', Object.assign({}, attrs, { rows: '3', value: null }), f[cle] || '') : el('input', attrs));
  }
  function formulaire(type, contenu) {
    var cle = type + (contenu ? '-' + contenu.id : ''), c = cfgs()[st.id];
    if (st.fini[cle]) return el('div', { class: 'esp-card esp-card-ok', role: 'status' }, el('strong', null, 'Merci, votre demande est bien envoyée.'),
      el('p', { class: 'esp-p' }, st.fini[cle] === 'partage' ? 'BE+ la transmet à ' + c.partenaire + ', qui vous recontactera.' : 'L’équipe BE+ vous recontacte. Rien n’est transmis au partenaire sans votre accord.'),
      moi() ? el('p', { class: 'esp-m' }, 'Suivi : rubrique « Mes demandes ».') : null);
    var f = st.form[cle] = st.form[cle] || { nom: '', email: monEmail(), tel: '', rgpd: false, partage: false, rdv: false };
    var corps = [];
    if (type === 'qualification') corps.push(
      el('p', { class: 'esp-p' }, 'Quelques questions pour comprendre votre projet (2 minutes). Aucune donnée bancaire ni justificatif n’est demandé ici.'),
      champChoix(f, 'situation', 'Vous êtes', CHOIX.a2i_situation, false, true),
      champChoix(f, 'projet', 'Votre projet', CHOIX.a2i_projet, false, true),
      champChoix(f, 'lieu', 'Où ?', CHOIX.a2i_lieu, false, true),
      f.lieu ? champTexte(f, 'ville', 'Ville ou secteur (facultatif)', { max: 80 }) : null,
      champChoix(f, 'horizon', 'Quand ?', CHOIX.a2i_horizon, false, true),
      champChoix(f, 'budget', 'Budget envisagé', CHOIX.a2i_budget),
      champChoix(f, 'apport', 'Apport personnel', CHOIX.a2i_apport),
      champChoix(f, 'besoins', 'Ce dont vous avez besoin', CHOIX.a2i_besoins, true),
      el('label', { class: 'esp-opt esp-opt-l' + (f.rdv ? ' is-on' : '') }, el('input', { type: 'checkbox', checked: f.rdv, onchange: function (e) { f.rdv = e.target.checked; draw(); } }), ' Je souhaite un rendez-vous avec un professionnel partenaire'),
      f.rdv ? [champChoix(f, 'mode', 'Rendez-vous par', CHOIX.rdv_mode, false, true), champChoix(f, 'moments', 'Vos disponibilités', CHOIX.rdv_moment, true)] : null);
    else if (type === 'mise_en_relation') corps.push(
      el('p', { class: 'esp-p' }, 'Vous représentez un club, une institution ou une entreprise et souhaitez créer un lien entre l’Europe et l’Afrique centrale ? Décrivez votre besoin : BE+ étudie la demande et propose une mise en relation.'),
      champChoix(f, 'je', 'Vous êtes', CHOIX.club_je, false, true), champTexte(f, 'structure', 'Nom de la structure', { max: 140, oblig: true }), champTexte(f, 'pays', 'Pays', { max: 80, oblig: true }),
      champChoix(f, 'cherche', 'Vous recherchez', CHOIX.club_cherche, true, true), champTexte(f, 'message', 'Votre message', { max: 1500, zone: true }));
    else if (type === 'mobilite') corps.push(
      el('p', { class: 'esp-p' }, 'Un projet sportif ou professionnel dans un autre pays ? BE+ vous oriente vers les bons interlocuteurs du réseau. BE+ ne délivre ni visa ni contrat, et n’organise aucun transfert.'),
      champChoix(f, 'je', 'Vous êtes', CHOIX.mob_je, false, true), champTexte(f, 'de', 'Pays de départ', { max: 80, oblig: true }), champTexte(f, 'vers', 'Pays souhaité', { max: 80, oblig: true }),
      champChoix(f, 'motif', 'Motif', CHOIX.mob_motif, false, true), champChoix(f, 'besoin', 'Votre besoin', CHOIX.mob_besoin, true), champTexte(f, 'message', 'Précisions (facultatif)', { max: 1500, zone: true }),
      f.je === 'Parent d’un jeune sportif' ? el('p', { class: 'esp-cadre' }, 'Pour un mineur, BE+ ne communique qu’avec ses parents ou son représentant légal. Aucun échange direct avec un recruteur n’est possible sans votre accord.') : null);
    else if (type === 'contact') corps.push(champTexte(f, 'message', 'Votre besoin', { max: 1500, zone: true, oblig: true }));
    else if (type === 'inscription') corps.push(el('p', { class: 'esp-m' }, 'Inscription à « ' + contenu.titre + ' ».'), champTexte(f, 'message', 'Une question pour l’intervenant ? (facultatif)', { max: 600, zone: true }));
    else if (type === 'candidature') corps.push(el('p', { class: 'esp-m' }, 'Candidature : « ' + contenu.titre + ' ».'),
      champTexte(f, 'structure', 'Nom du projet ou de la structure', { max: 140 }), champTexte(f, 'message', 'Présentez votre candidature', { max: 3000, zone: true, oblig: true }),
      champTexte(f, 'lien', 'Lien vers un dossier ou une vidéo (facultatif, https://…)', { max: 300, type: 'url' }));
    // coordonnées et accords
    corps.push(el('div', { class: 'esp-coord' },
      champTexte(f, 'nom', 'Nom et prénom', { max: 120, oblig: true, ac: 'name' }),
      champTexte(f, 'email', 'E-mail', { max: 200, type: 'email', ac: 'email', oblig: !moi() }),
      champTexte(f, 'tel', 'Téléphone' + (type === 'qualification' && f.rdv && f.mode === 'Téléphone' ? '' : ' (facultatif)'), { max: 40, type: 'tel', ac: 'tel', oblig: type === 'qualification' && f.rdv && f.mode === 'Téléphone' })));
    if (orgId()) corps.push(el('label', { class: 'esp-opt esp-opt-l' + (f.partage ? ' is-on' : '') }, el('input', { type: 'checkbox', checked: f.partage, onchange: function (e) { f.partage = e.target.checked; draw(); } }),
      ' J’accepte que BE+ transmette ma demande et mes coordonnées à ' + c.partenaire + ' pour qu’il me recontacte'));
    corps.push(el('label', { class: 'esp-opt esp-opt-l' + (f.rgpd ? ' is-on' : '') }, el('input', { type: 'checkbox', checked: f.rgpd, onchange: function (e) { f.rgpd = e.target.checked; draw(); } }),
      ' J’accepte que BE+ conserve cette demande pour y répondre (3 ans au plus, suppression à tout moment)', el('span', { class: 'esp-oblig', 'aria-label': 'obligatoire' }, ' *')));
    if (c.reglemente) corps.push(el('p', { class: 'esp-cadre' }, 'BE+ ne donne pas de conseil : votre demande est une simple mise en relation.'));
    corps.push(el('button', { type: 'button', class: 'esp-btn esp-btn-l', disabled: st.envoi === cle ? true : null, onclick: function () { envoyer(type, contenu, f, cle); } }, st.envoi === cle ? 'Envoi…' : 'Envoyer ma demande'));
    return el('form', { class: 'esp-form', onsubmit: function (e) { e.preventDefault(); } }, corps);
  }
  function envoyer(type, contenu, f, cle) {
    var req = { qualification: ['situation', 'projet', 'lieu', 'horizon'], mise_en_relation: ['je', 'structure', 'pays', 'cherche'], mobilite: ['je', 'de', 'vers', 'motif'], contact: ['message'], candidature: ['message'], inscription: [] }[type] || [];
    if (type === 'qualification' && f.rdv) req = req.concat(['mode']);
    var manque = req.filter(function (k) { var v = f[k]; return v == null || v === '' || (Array.isArray(v) && !v.length); });
    if (manque.length) { alerte('Merci de compléter les champs marqués d’un astérisque.'); return; }
    if (!txt(f.nom)) { alerte('Indiquez votre nom.'); return; }
    if (!moi() && !txt(f.email) && !txt(f.tel)) { alerte('Laissez un e-mail ou un téléphone pour être recontacté.'); return; }
    if (txt(f.email) && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(txt(f.email))) { alerte('L’adresse e-mail semble incomplète.'); return; }
    if (type === 'qualification' && f.rdv && f.mode === 'Téléphone' && !txt(f.tel)) { alerte('Indiquez un téléphone pour un rendez-vous par téléphone.'); return; }
    if (f.lien && !lienSur(f.lien)) { alerte('Le lien doit commencer par https://'); return; }
    if (!f.rgpd) { alerte('Cochez l’accord de conservation de votre demande.'); return; }
    var donnees = {};
    Object.keys(f).forEach(function (k) { if (['nom', 'email', 'tel', 'rgpd', 'partage'].indexOf(k) >= 0) return; var v = f[k]; if (v === '' || v == null || v === false) return; donnees[k] = Array.isArray(v) ? v.slice(0, 12) : typeof v === 'string' ? txt(v, 3000) : v; });
    var t = type === 'qualification' && f.rdv ? 'rendez_vous' : type;
    var src = (String(location.hash).match(/[?&]src=([a-z]+)/i) || [])[1] || 'site';
    st.envoi = cle; draw();
    db(function (cl) { return cl.rpc('be_espace_demander', { p_espace: st.id, p_type: t, p_donnees: donnees, p_contenu: contenu ? contenu.id : null, p_nom: txt(f.nom, 120), p_email: txt(f.email, 200) || null,
      p_tel: txt(f.tel, 40) || null, p_partage: !!(f.partage && orgId()), p_rgpd: true, p_source: src }); })
      .then(function () { st.envoi = ''; st.fini[cle] = f.partage && orgId() ? 'partage' : 'ok'; delete st.form[cle]; if (contenu) delete st.form['c' + contenu.id]; return chargerDonnees(); }, function (e) { st.envoi = ''; draw(); alerte(estSql(e) ? 'Les demandes ouvrent bientôt.' : msg(e)); })
      .then(function () { draw(); });
  }
  function alerte(t) {
    if (!st.racine) return; var old = st.racine.querySelector('.esp-alerte'); if (old) old.remove();
    var b = st.racine.querySelector('.esp-btn-l:not([disabled])') || st.racine.querySelector('.esp-btn-l');
    var n = el('p', { class: 'esp-alerte', role: 'alert' }, t); if (b) b.parentNode.insertBefore(n, b); else st.racine.firstChild.appendChild(n);
    n.scrollIntoView({ block: 'center' });
  }

  // ---------------------------------------------------------------- simulateur indicatif (A2I)
  // Repères publics : taux d'effort de 35 % au plus, assurance comprise, et durée de 25 ans au plus (recommandation du HCSF, appliquée par les banques).
  // Pédagogique seulement : aucun taux n'est proposé par BE+, la personne saisit le sien. Désactivable : reglages.simulateur = false.
  function simulateur() {
    var m = st.module || {};
    if (m.reglages && m.reglages.simulateur === false && !admin()) return el('p', { class: 'esp-vide' }, 'Le simulateur revient bientôt.');
    var f = st.form.simu = st.form.simu || { revenus: '', charges: '', apport: '', duree: '20', taux: '', assu: '', type: 'ancien' };
    var rev = num(f.revenus), ch = num(f.charges) || 0, ap = num(f.apport) || 0, n = Math.round(num(f.duree)) * 12, t = num(f.taux) / 100 / 12, as = (num(f.assu) || 0) / 100 / 12;
    var res = null;
    if (rev > 0 && n > 0 && num(f.taux) >= 0 && isFinite(num(f.taux))) {
      var mensMax = Math.max(0, rev * 0.35 - ch);
      var facteur = (t > 0 ? (1 - Math.pow(1 + t, -n)) / t : n);     // capital par euro de mensualité hors assurance
      var capital = mensMax / (1 / facteur + as);                   // l'assurance est calculée sur le capital emprunté
      var frais = f.type === 'neuf' ? 0.025 : 0.075;                 // ordre de grandeur des frais d'acquisition (notaire)
      var budget = (capital + ap) / (1 + frais);
      res = { mens: mensMax, capital: capital, budget: budget, frais: budget * frais, cout: mensMax * n - capital };
    }
    return el('div', { class: 'esp-simu' + (m.reglages && m.reglages.simulateur === false ? ' is-off' : '') },
      m.reglages && m.reglages.simulateur === false ? el('p', { class: 'esp-a-faire' }, 'Simulateur masqué au public (réglage de l’espace).') : null,
      el('p', { class: 'esp-p' }, 'Estimez un ordre de grandeur de budget. Saisissez vos propres chiffres : BE+ ne propose aucun taux et ne conserve rien de ce que vous tapez ici.'),
      el('div', { class: 'esp-simu-g' },
        champTexte(f, 'revenus', 'Revenus nets mensuels du foyer (€)', { mode: 'decimal', live: true, max: 12 }),
        champTexte(f, 'charges', 'Crédits en cours par mois (€)', { mode: 'decimal', live: true, max: 12 }),
        champTexte(f, 'apport', 'Apport personnel (€)', { mode: 'decimal', live: true, max: 12 }),
        champTexte(f, 'taux', 'Taux annuel du prêt (%)', { mode: 'decimal', live: true, max: 6, ph: 'à demander à votre banque' }),
        champTexte(f, 'assu', 'Taux annuel d’assurance (%, facultatif)', { mode: 'decimal', live: true, max: 6 }),
        el('label', { class: 'esp-lab' }, 'Durée', el('select', { class: 'esp-in2', onchange: function (e) { f.duree = e.target.value; draw(); } }, ['10', '15', '20', '25'].map(function (d) { var o = el('option', { value: d }, d + ' ans'); if (f.duree === d) o.selected = true; return o; }))),
        el('label', { class: 'esp-lab' }, 'Logement', el('select', { class: 'esp-in2', onchange: function (e) { f.type = e.target.value; draw(); } }, [['ancien', 'Ancien'], ['neuf', 'Neuf']].map(function (d) { var o = el('option', { value: d[0] }, d[1]); if (f.type === d[0]) o.selected = true; return o; })))),
      res ? el('div', { class: 'esp-simu-r', 'aria-live': 'polite' },
        el('div', null, el('span', null, 'Mensualité maximale'), el('b', null, eur(res.mens))),
        el('div', null, el('span', null, 'Capital empruntable'), el('b', null, eur(res.capital))),
        el('div', null, el('span', null, 'Prix du bien envisageable'), el('b', null, eur(res.budget))),
        el('div', null, el('span', null, 'Frais d’acquisition (ordre de grandeur)'), el('b', null, eur(res.frais)))) :
        el('p', { class: 'esp-m', 'aria-live': 'polite' }, 'Renseignez au moins vos revenus et un taux pour voir l’estimation.'),
      el('p', { class: 'esp-cadre' }, 'Estimation indicative, sans valeur d’offre de prêt. Elle reprend un repère public : des mensualités de crédit (assurance comprise) de 35 % des revenus au plus, sur 25 ans au plus. Frais d’acquisition estimés à 7,5 % dans l’ancien et 2,5 % dans le neuf. Votre situation réelle est étudiée par un professionnel.'),
      utilisable() ? el('button', { type: 'button', class: 'esp-btn esp-btn2', onclick: function () { var t = st.racine.querySelector('#esp-projet'); if (t) t.scrollIntoView({ behavior: 'smooth' }); } }, 'Parler de mon projet') : null);
  }

  // ---------------------------------------------------------------- annuaire (CCCIBW…)
  function annuaire(rb, ouvert) {
    var q = st.ann.q.toLowerCase(), types = rb.types, cleT = 'ann-' + rb.id;
    var l = st.annuaire.filter(function (x) { return types.indexOf(x.type) >= 0 && (x.statut === 'publie' || admin() || x.user_id === moi()) && (!st.region || x.region === st.region)
      && (!st.ann['t' + rb.id] || x.type === st.ann['t' + rb.id]) && (!q || [x.nom, x.pays, x.ville, x.secteur, x.description].join(' ').toLowerCase().indexOf(q) >= 0); });
    var box = el('div', null);
    if (types.length > 1 || st.annuaire.length > 6) add(box, el('div', { class: 'esp-row esp-filtres' },
      el('input', { class: 'esp-in2', type: 'search', placeholder: 'Rechercher un nom, un pays, un secteur', 'aria-label': 'Rechercher dans l’annuaire', value: st.ann.q, oninput: function (e) { st.ann.q = e.target.value; clearTimeout(st.ann.tm); st.ann.tm = setTimeout(draw, 250); } }),
      types.length > 1 ? el('select', { class: 'esp-in2', 'aria-label': 'Type', onchange: function (e) { st.ann['t' + rb.id] = e.target.value; draw(); } }, [['', 'Tous les types']].concat(types.map(function (t) { return [t, T_ANNUAIRE[t]]; })).map(function (o) { var op = el('option', { value: o[0] }, o[1]); if ((st.ann['t' + rb.id] || '') === o[0]) op.selected = true; return op; })) : null));
    if (!l.length) add(box, el('p', { class: 'esp-vide' }, 'L’annuaire se construit : les premières fiches sont en cours de vérification.'));
    else add(box, el('div', { class: 'esp-ann' }, l.map(function (x) {
      var reg = st.regions.filter(function (g) { return g.id === x.region; })[0], site = lienSur(x.site);
      return el('article', { class: 'esp-fiche' }, el('span', { class: 'esp-item-k' }, el('span', null, T_ANNUAIRE[x.type]), x.statut !== 'publie' ? el('span', { class: 'esp-brouillon' }, { demande: 'En vérification', refuse: 'Refusée', retire: 'Retirée' }[x.statut]) : null),
        el('h3', { class: 'esp-h3' }, x.nom), el('p', { class: 'esp-m' }, [x.ville, x.pays, reg ? reg.nom : '', x.secteur].filter(Boolean).join(' · ')),
        x.description ? el('p', { class: 'esp-p' }, x.description) : null,
        el('div', { class: 'esp-row' }, site ? el('a', { class: 'esp-lien', href: site, target: '_blank', rel: 'noopener' }, 'Site ↗') : null, x.contact_public ? el('span', { class: 'esp-m' }, x.contact_public) : null,
          x.user_id === moi() && x.statut !== 'retire' ? el('button', { type: 'button', class: 'esp-lien', onclick: function () { if (!window.confirm('Retirer votre fiche de l’annuaire ?')) return;
            db(function (c) { return c.from('be_espace_annuaire').update({ statut: 'retire' }).eq('id', x.id).select('id'); }).then(function () { say('Fiche retirée'); return chargerDonnees(); }, function (e) { say(msg(e)); }).then(draw); } }, 'Retirer ma fiche') : null));
    })));
    if (!ouvert) return box;
    if (!moi()) { add(box, el('p', { class: 'esp-m' }, 'Connectez-vous à BE+ pour référencer votre structure.')); return box; }
    var f = st.form[cleT];
    add(box, el('div', { class: 'esp-row' }, el('button', { type: 'button', class: 'esp-btn esp-btn2', 'aria-expanded': f ? 'true' : 'false', onclick: function () { st.form[cleT] = f ? null : { type: types.length === 1 ? types[0] : '', nom: '', pays: '', ville: '', region: st.region || '', secteur: '', description: '', site: '', contact_public: '', majeur: false, justificatif: '' }; draw(); } },
      rb.devenir ? 'Devenir correspondant' : 'Référencer ma structure')));
    if (f) add(box, formAnnuaire(rb, f, cleT));
    return box;
  }
  function formAnnuaire(rb, f, cleT) {
    return el('form', { class: 'esp-form', onsubmit: function (e) { e.preventDefault(); } },
      rb.devenir ? el('p', { class: 'esp-p' }, 'Les correspondants BE+ racontent le sport de leur pays ou de leur ville et relaient les opportunités. Votre demande est vérifiée par BE+ avant toute publication.') : null,
      rb.types.length > 1 ? el('label', { class: 'esp-lab' }, 'Type', el('select', { class: 'esp-in2', onchange: function (e) { f.type = e.target.value; } }, [['', 'Choisir']].concat(rb.types.map(function (t) { return [t, T_ANNUAIRE[t]]; })).map(function (o) { var op = el('option', { value: o[0] }, o[1]); if (f.type === o[0]) op.selected = true; return op; }))) : null,
      champTexte(f, 'nom', rb.devenir ? 'Nom et prénom' : 'Nom de la structure', { max: 140, oblig: true }),
      el('div', { class: 'esp-simu-g' }, champTexte(f, 'pays', 'Pays', { max: 80, oblig: true }), champTexte(f, 'ville', 'Ville', { max: 80 }),
        st.regions.length ? el('label', { class: 'esp-lab' }, 'Région', el('select', { class: 'esp-in2', onchange: function (e) { f.region = e.target.value; } }, [{ id: '', nom: 'Choisir' }].concat(st.regions).map(function (g) { var o = el('option', { value: g.id }, g.nom); if (f.region === g.id) o.selected = true; return o; }))) : null,
        champTexte(f, 'secteur', rb.devenir ? 'Disciplines suivies' : 'Discipline ou secteur', { max: 120 })),
      champTexte(f, 'description', 'Présentation courte', { max: 1500, zone: true }),
      champTexte(f, 'site', 'Site (https://…, facultatif)', { max: 300, type: 'url' }),
      champTexte(f, 'contact_public', 'Contact à afficher publiquement (facultatif)', { max: 200 }),
      rb.devenir ? champTexte(f, 'justificatif', 'Votre expérience (média, club, réseau… facultatif)', { max: 1000, zone: true }) : null,
      el('label', { class: 'esp-opt esp-opt-l' + (f.majeur ? ' is-on' : '') }, el('input', { type: 'checkbox', checked: f.majeur, onchange: function (e) { f.majeur = e.target.checked; draw(); } }), ' Je suis majeur et j’agis pour moi-même ou pour la structure que je représente', el('span', { class: 'esp-oblig' }, ' *')),
      el('p', { class: 'esp-m' }, 'La fiche est publiée après vérification par BE+. Vous pouvez la retirer à tout moment.'),
      el('button', { type: 'button', class: 'esp-btn esp-btn-l', disabled: st.envoi === cleT ? true : null, onclick: function () {
        if (!f.type || !txt(f.nom) || !txt(f.pays)) { alerte('Merci de compléter les champs marqués d’un astérisque.'); return; }
        if (f.site && !lienSur(f.site)) { alerte('Le site doit commencer par https://'); return; }
        if (!f.majeur) { alerte('Le référencement est réservé aux personnes majeures et aux structures. Les jeunes sportifs passent par POTENTIEL, avec l’accord de leurs parents.'); return; }
        st.envoi = cleT; draw();
        var ligne = { espace: st.id, type: f.type, nom: txt(f.nom, 140), pays: txt(f.pays, 80), ville: txt(f.ville, 80) || null, region: f.region || null, secteur: txt(f.secteur, 120) || null,
          description: txt(f.description, 1500) || null, site: lienSur(f.site) || null, contact_public: txt(f.contact_public, 200) || null, majeur: true, user_id: moi() };
        var p = db(function (c) { return c.from('be_espace_annuaire').insert(ligne).select('id'); });
        if (rb.devenir) p = p.then(function () { return db(function (c) { return c.from('be_roles').upsert({ user_id: moi(), role: rb.devenir, structure: txt(f.nom, 120), justificatif: txt(f.justificatif, 2000) || null }, { onConflict: 'user_id,role' }).select('id'); }).catch(function () {}); });
        p.then(function () { st.envoi = ''; st.form[cleT] = null; say('Merci ! Votre fiche sera publiée après vérification.'); return chargerDonnees(); }, function (e) { st.envoi = ''; draw(); alerte(estSql(e) ? 'L’annuaire ouvre bientôt.' : msg(e)); }).then(draw);
      } }, st.envoi === cleT ? 'Envoi…' : 'Envoyer pour vérification'));
  }

  // ---------------------------------------------------------------- détection internationale à distance (relie POTENTIEL et BE+ Détection)
  function detection() {
    var E = eco(), pot = E && E.visible('potentiel'), det = E && E.visible('detection');
    return el('div', null,
      el('p', { class: 'esp-p' }, 'Être repéré sans avoir à voyager : profil POTENTIEL complet, vidéos, puis entretiens à distance avec des recruteurs habilités par BE+. Les sportifs choisissent qui peut voir leur profil ; un mineur n’est jamais visible sans l’accord de ses parents validé par BE+.'),
      el('ol', { class: 'esp-ol' }, el('li', null, 'Je complète mon profil POTENTIEL dans Ma trajectoire (données déclarées, puis vérifiées par BE+).'), el('li', null, 'J’ajoute mes vidéos et j’indique ma mobilité et mes disponibilités.'),
        el('li', null, 'Je choisis la visibilité « recruteurs habilités ».'), el('li', null, 'Un recruteur intéressé me propose un entretien ou un essai, que j’accepte ou non.')),
      el('div', { class: 'esp-row' },
        pot && window.CasaSite && window.CasaSite.openTrajectoire ? el('button', { type: 'button', class: 'esp-btn', onclick: function () { fermer(); window.CasaSite.openTrajectoire(); } }, 'Préparer mon profil POTENTIEL') : el('span', { class: 'esp-m' }, 'POTENTIEL ouvre bientôt dans Ma trajectoire.'),
        det ? el('button', { type: 'button', class: 'esp-btn esp-btn2', onclick: function () { fermer(); location.hash = '#/detection'; } }, 'Voir les détections BE+') : null));
  }

  // ---------------------------------------------------------------- mes demandes
  function suivi() {
    if (!st.mes.length) return el('p', { class: 'esp-vide' }, 'Aucune demande pour l’instant.');
    return el('div', { class: 'esp-liste' }, st.mes.map(function (d) {
      var ct = d.contenu_id && st.contenus.filter(function (x) { return x.id === d.contenu_id; })[0];
      return el('div', { class: 'esp-item esp-suivi' }, el('div', { class: 'esp-item-c' },
        el('div', { class: 'esp-item-k' }, el('span', null, T_DEMANDE[d.type] || d.type), el('span', { class: 'esp-statut esp-s-' + d.statut }, S_DEMANDE[d.statut] || d.statut)),
        el('p', { class: 'esp-p' }, ct ? ct.titre : resumeDemande(d)), el('p', { class: 'esp-m' }, 'Envoyée le ' + dateFr(d.cree_le) + (d.partage_partenaire ? ' · transmise au partenaire avec votre accord' : ' · non transmise au partenaire')),
        el('button', { type: 'button', class: 'esp-lien', onclick: function () { if (!window.confirm('Supprimer définitivement cette demande ?')) return;
          db(function (c) { return c.from('be_espace_demandes').delete().eq('id', d.id).select('id'); }).then(function () { say('Demande supprimée'); return chargerDonnees(); }, function (e) { say(msg(e)); }).then(draw); } }, 'Supprimer')));
    }));
  }
  function resumeDemande(d) { var x = d.donnees || {}; return [x.projet, x.lieu, x.structure, x.motif, x.de && x.vers ? x.de + ' → ' + x.vers : '', x.message ? String(x.message).slice(0, 90) : ''].filter(Boolean).join(' · ') || T_DEMANDE[d.type]; }

  // ---------------------------------------------------------------- gestion (admin) et espace de travail (partenaire)
  function chargerAdm() {
    var a = st.adm, id = st.id, q = function (f) { return db(f).catch(function (e) { if (estSql(e)) st.sql = false; return null; }); };
    a.charge = false;
    var org = orgId(), peutP = admin() || orgPeut('prospects'), peutS = admin() || orgPeut('stats');
    return Promise.all([
      peutP ? q(function (c) { var r = c.from('be_espace_demandes').select('*').eq('espace', id).order('cree_le', { ascending: false }).limit(2000); return admin() ? r : r.eq('partage_partenaire', true); }) : null,
      admin() ? q(function (c) { return c.from('be_organisations').select('id, nom, type, statut').order('nom'); }) : null,
      peutS ? q(function (c) { return c.rpc('be_espace_chiffres', { p_espace: id }); }) : null,
      admin() ? q(function (c) { return c.from('be_espace_annuaire').select('*').eq('espace', id).order('cree_le', { ascending: false }); }) : null,
      admin() || orgPeut('projets') ? q(function (c) { return c.from('be_espace_contenus').select('*').eq('espace', id).order('ordre').order('cree_le', { ascending: false }); }) : null
    ]).then(function (r) {
      a.demandes = r[0] || []; a.orgs = r[1] || []; a.chiffres = r[2]; a.annuaire = r[3] || []; if (r[4]) a.contenus = r[4]; a.charge = true; a.org = org;
      if (!admin()) st.vueG = orgPeut('prospects') ? 'demandes' : orgPeut('projets') ? 'contenus' : 'chiffres';
      draw();
    });
  }
  function vueGestion() {
    var a = st.adm, box = el('div', { class: 'esp-wrap esp-gestion' });
    if (!a.charge) { add(box, el('p', { class: 'esp-p' }, 'Chargement…')); return box; }
    if (!st.sql) add(box, etapeSql('supabase/espaces-partenaires-eco.sql'));
    var onglets = admin() ? [['presentation', 'Présentation et réglages'], ['contenus', 'Contenus'], ['demandes', 'Demandes et prospects'], ['annuaire', 'Annuaire' + (a.annuaire.filter(function (x) { return x.statut === 'demande'; }).length ? ' (' + a.annuaire.filter(function (x) { return x.statut === 'demande'; }).length + ')' : '')], ['chiffres', 'Chiffres']]
      : [orgPeut('prospects') ? ['demandes', 'Prospects transmis'] : null, orgPeut('projets') ? ['contenus', 'Proposer un contenu'] : null, orgPeut('stats') ? ['chiffres', 'Chiffres'] : null].filter(Boolean);
    add(box, el('div', { class: 'esp-nav esp-nav-g', role: 'tablist' }, onglets.map(function (o) { return el('button', { type: 'button', role: 'tab', 'aria-selected': st.vueG === o[0] ? 'true' : 'false', class: 'esp-chip' + (st.vueG === o[0] ? ' is-on' : ''), onclick: function () { st.vueG = o[0]; st.edit = null; draw(); } }, o[1]); }),
      el('button', { type: 'button', class: 'esp-chip', onclick: function () { chargerAdm(); } }, '↻ Actualiser')));
    var v = ({ presentation: gPresentation, contenus: gContenus, demandes: gDemandes, annuaire: gAnnuaire, chiffres: gChiffres })[st.vueG];
    add(box, v ? v() : null);
    return box;
  }
  function majModule(patch, ok) {
    var m = st.module; var reg = Object.assign({}, m.reglages || {}, patch);
    return db(function (c) { return c.from('be_modules').update({ reglages: reg, maj_le: new Date().toISOString() }).eq('id', m.id).select('*'); }).then(function (r) {
      if (r && r[0]) { st.module = r[0]; var E = eco(); if (E && E._etat && E._etat.modules) E._etat.modules[m.id] = r[0]; } say(ok || 'Enregistré'); draw();
    }, function (e) { say(msg(e)); });
  }
  function gPresentation() {
    var c = cfgs()[st.id], p = Object.assign({ accroche: '', texte: '', site: '', logo: '', contact: '' }, presentation()), m = st.module, f = st.form.pres = st.form.pres || p;
    return el('div', null,
      el('div', { class: 'esp-card' }, el('strong', null, 'Présentation de ' + c.partenaire),
        el('p', { class: 'esp-m' }, 'Saisissez uniquement des informations validées par ' + c.partenaire + ' (texte relu, site officiel, logo fourni). Rien n’est publié tant que l’espace est en « Projet ».'),
        champTexte(f, 'accroche', 'Accroche (une phrase)', { max: 200, ph: c.intro.slice(0, 60) + '…' }),
        champTexte(f, 'texte', 'Texte de présentation (paragraphes séparés par une ligne vide)', { max: 6000, zone: true }),
        champTexte(f, 'site', 'Site officiel (https://…)', { max: 300, type: 'url' }),
        champTexte(f, 'logo', 'Logo (adresse https://… ou fichier assets/partenaires/…)', { max: 300 }),
        champTexte(f, 'contact', 'Contact affiché publiquement (facultatif)', { max: 200 }),
        el('button', { type: 'button', class: 'esp-btn', onclick: function () {
          if (f.site && !lienSur(f.site)) { say('Le site doit commencer par https://'); return; }
          if (f.logo && !lienLogo(f.logo)) { say('Le logo doit être une adresse https:// ou un fichier assets/…'); return; }
          majModule({ presentation: { accroche: txt(f.accroche, 200), texte: txt(f.texte, 6000), site: lienSur(f.site), logo: lienLogo(f.logo), contact: txt(f.contact, 200) } }, 'Présentation enregistrée'); st.form.pres = null;
        } }, 'Enregistrer la présentation')),
      el('div', { class: 'esp-card' }, el('strong', null, 'Organisation partenaire reliée'),
        el('p', { class: 'esp-m' }, 'Les membres de cette organisation (Écosystème BE+ › Organisations) voient ici, selon leurs permissions : les prospects qui ont accepté le partage (« Prospects »), la proposition de contenus (« Projets »), les chiffres (« Statistiques »). Ils ne voient jamais vos conditions commerciales.'),
        el('select', { class: 'esp-in2', 'aria-label': 'Organisation reliée', onchange: function (e) { var v = e.target.value; majModule({ org_id: v || null }, v ? 'Organisation reliée' : 'Organisation retirée'); } },
          [{ id: '', nom: 'Aucune (les demandes restent chez BE+)' }].concat(st.adm.orgs).map(function (o) { var op = el('option', { value: o.id }, o.nom + (o.statut ? ' · ' + o.statut : '')); if ((orgId() || '') === o.id) op.selected = true; return op; })),
        !st.adm.orgs.length ? el('p', { class: 'esp-m' }, 'Créez d’abord l’organisation dans Écosystème BE+ › Organisations.') : null),
      st.id === 'a2i' ? el('div', { class: 'esp-card' }, el('strong', null, 'Simulateur indicatif'),
        el('label', { class: 'esp-opt esp-opt-l' }, el('input', { type: 'checkbox', checked: !(m.reglages && m.reglages.simulateur === false), onchange: function (e) { majModule({ simulateur: e.target.checked }, e.target.checked ? 'Simulateur affiché' : 'Simulateur masqué'); } }), ' Afficher le simulateur au public'),
        el('p', { class: 'esp-m' }, 'À faire valider par un juriste avant l’ouverture : un outil de simulation proposé par un apporteur non immatriculé peut être requalifié en intermédiation en crédit (voir le guide).')) : null);
  }
  function gContenus() {
    var a = st.adm, l = a.contenus || st.contenus, c = cfgs()[st.id], types = [];
    rubriques(st.id).forEach(function (r) { (r.type === 'contenus' ? r.types : []).forEach(function (t) { if (types.indexOf(t) < 0) types.push(t); }); });
    // « Modifier » ouvre le formulaire à la place de la ligne du tableau, « + » juste sous le bouton (js/sur-place.js)
    var ouvert = st.edit && st.edit.t === 'contenu' ? st.edit.o : null;
    var dansListe = !!(ouvert && ouvert.id && l.some(function (x) { return x.id === ouvert.id; }));
    return el('div', null,
      el('div', { class: 'esp-row' }, el('button', { type: 'button', class: 'esp-btn', onclick: function () { st.edit = { t: 'contenu', o: { type: types[0], titre: '', resume: '', corps: '', lien: '', image: '', date_debut: '', date_limite: '', lieu: '', region: '', sponsorise: false, inscription: false, statut: 'brouillon', ordre: 100 } }; draw(); } }, '+ Nouveau contenu'),
        !admin() ? el('span', { class: 'esp-m' }, 'Vos propositions restent en brouillon jusqu’à la validation de BE+ et sont signalées « Partenariat ».') : null),
      ouvert && !dansListe ? CasaSurPlace.boite('esp-nouveau', formContenu(ouvert, types)) : null,
      !l.length ? (ouvert ? null : el('p', { class: 'esp-vide' }, 'Aucun contenu. Ajoutez le premier épisode, webinaire ou appel à projets de ' + c.partenaire + '.')) :
        el('div', { class: 'esp-tw' }, el('table', { class: 'esp-t' }, el('thead', null, el('tr', null, ['Type', 'Titre', 'Date', 'État', ''].map(function (h) { return el('th', null, h); }))),
          el('tbody', null, l.map(function (x) {
            if (dansListe && x.id === ouvert.id) return el('tr', { class: 'esp-t-ici' }, el('td', { colspan: '5' }, CasaSurPlace.boite('esp-' + x.id, formContenu(ouvert, types))));
            return el('tr', null, el('td', null, T_CONTENU[x.type]), el('td', null, x.titre, x.sponsorise ? el('span', { class: 'esp-spon' }, 'Partenariat') : null), el('td', null, x.date_debut ? dateFr(x.date_debut) : ''), el('td', null, { brouillon: 'Brouillon', publie: 'Publié', archive: 'Archivé' }[x.statut]),
              el('td', { class: 'esp-act' },
                el('button', { type: 'button', class: 'esp-lien', onclick: function () { st.edit = { t: 'contenu', o: Object.assign({}, x, { date_debut: x.date_debut ? String(x.date_debut).slice(0, 16) : '' }) }; draw(); } }, 'Modifier'),
                admin() && x.statut !== 'publie' ? el('button', { type: 'button', class: 'esp-lien', onclick: function () { saveContenu({ id: x.id, statut: 'publie' }, 'Publié'); } }, 'Publier') : null,
                admin() && x.statut === 'publie' ? el('button', { type: 'button', class: 'esp-lien', onclick: function () { saveContenu({ id: x.id, statut: 'archive' }, 'Archivé'); } }, 'Archiver') : null,
                el('button', { type: 'button', class: 'esp-lien', onclick: function () { if (!window.confirm('Supprimer « ' + x.titre + ' » ?')) return;
                  db(function (cl) { return cl.from('be_espace_contenus').delete().eq('id', x.id).select('id'); }).then(function () { say('Supprimé'); return Promise.all([chargerDonnees(), chargerAdm()]); }, function (e) { say(msg(e)); }); } }, 'Supprimer')));
          })))));
  }
  function formContenu(o, types) {
    var f = o;
    return el('form', { class: 'esp-card esp-form', onsubmit: function (e) { e.preventDefault(); } }, el('strong', null, o.id ? 'Modifier le contenu' : 'Nouveau contenu'),
      el('label', { class: 'esp-lab' }, 'Type', el('select', { class: 'esp-in2', onchange: function (e) { f.type = e.target.value; f.inscription = !!T_INSCRIPTION[f.type] || ['appel_projets', 'opportunite', 'trophee'].indexOf(f.type) >= 0; draw(); } },
        types.map(function (t) { var op = el('option', { value: t }, T_CONTENU[t]); if (f.type === t) op.selected = true; return op; }))),
      champTexte(f, 'titre', 'Titre', { max: 160, oblig: true }), champTexte(f, 'resume', 'Résumé', { max: 1200, zone: true }), champTexte(f, 'corps', 'Texte complet (facultatif)', { max: 20000, zone: true }),
      el('div', { class: 'esp-simu-g' },
        champTexte(f, 'date_debut', 'Date et heure (facultatif)', { type: 'datetime-local', max: 20 }), champTexte(f, 'date_limite', 'Date limite d’inscription ou de candidature', { type: 'date', max: 10 }),
        champTexte(f, 'lieu', 'Lieu (ou « En ligne »)', { max: 160 }),
        st.regions.length ? el('label', { class: 'esp-lab' }, 'Région', el('select', { class: 'esp-in2', onchange: function (e) { f.region = e.target.value; } }, [{ id: '', nom: 'Toutes' }].concat(st.regions).map(function (g) { var op = el('option', { value: g.id }, g.nom); if ((f.region || '') === g.id) op.selected = true; return op; }))) : null,
        champTexte(f, 'lien', 'Lien (https://…)', { max: 500, type: 'url' }), champTexte(f, 'image', 'Image (https://… ou assets/…)', { max: 500 })),
      el('label', { class: 'esp-opt esp-opt-l' }, el('input', { type: 'checkbox', checked: f.inscription, onchange: function (e) { f.inscription = e.target.checked; } }), ' Bouton « S’inscrire » ou « Candidater »'),
      admin() ? el('label', { class: 'esp-opt esp-opt-l' }, el('input', { type: 'checkbox', checked: f.sponsorise, onchange: function (e) { f.sponsorise = e.target.checked; } }), ' Contenu sponsorisé (affiché « Partenariat »)') : null,
      el('div', { class: 'esp-row' },
        el('button', { type: 'button', class: 'esp-btn', onclick: function () {
          if (!txt(f.titre)) { say('Indiquez un titre.'); return; }
          if (f.lien && !lienSur(f.lien)) { say('Le lien doit commencer par https://'); return; }
          if (f.image && !lienLogo(f.image)) { say('L’image doit être une adresse https:// ou un fichier assets/…'); return; }
          var ligne = { espace: st.id, type: f.type, titre: txt(f.titre, 160), resume: txt(f.resume, 1200) || null, corps: txt(f.corps, 20000) || null, lien: lienSur(f.lien) || null, image: lienLogo(f.image) || null,
            date_debut: f.date_debut ? new Date(f.date_debut).toISOString() : null, date_limite: f.date_limite || null, lieu: txt(f.lieu, 160) || null, region: f.region || null,
            sponsorise: !!f.sponsorise, inscription: !!f.inscription };
          if (o.id) ligne.id = o.id;
          saveContenu(ligne, o.id ? 'Contenu enregistré' : 'Contenu créé (brouillon)').then(function (ok) { if (ok) { st.edit = null; draw(); } });
        } }, 'Enregistrer'),
        el('button', { type: 'button', class: 'esp-btn esp-btn2', onclick: function () { st.edit = null; draw(); } }, 'Annuler')));
  }
  function saveContenu(ligne, ok) {
    var p = ligne.id ? db(function (c) { var x = Object.assign({}, ligne); delete x.id; return c.from('be_espace_contenus').update(x).eq('id', ligne.id).select('id'); })
      : db(function (c) { return c.from('be_espace_contenus').insert(ligne).select('id'); });
    return p.then(function () { say(ok); return Promise.all([chargerDonnees(), chargerAdm()]).then(function () { return true; }); }, function (e) { say(msg(e)); return false; });
  }
  function gDemandes() {
    var a = st.adm, f = a.filtre.toLowerCase(), c = cfgs()[st.id];
    var l = a.demandes.filter(function (d) { return (!a.fStatut || d.statut === a.fStatut) && (!a.fType || d.type === a.fType) && (!f || [d.nom, d.email, d.tel, JSON.stringify(d.donnees || {})].join(' ').toLowerCase().indexOf(f) >= 0); });
    var ids = Object.keys(a.choix).filter(function (k) { return a.choix[k]; });
    var statuts = admin() ? Object.keys(S_DEMANDE) : S_PARTENAIRE;
    return el('div', null,
      el('p', { class: 'esp-m' }, admin() ? 'Toutes les demandes de l’espace. Le partenaire ne voit que celles dont la personne a accepté le partage. « Registre » inscrit la mise en relation dans le registre des intermédiations BE+.'
        : 'Les demandes que les personnes ont accepté de vous transmettre. Mettez à jour le suivi : BE+ le voit aussi.'),
      el('div', { class: 'esp-row esp-filtres' },
        el('input', { class: 'esp-in2', type: 'search', placeholder: 'Rechercher', 'aria-label': 'Rechercher une demande', value: a.filtre, oninput: function (e) { a.filtre = e.target.value; clearTimeout(a.tm); a.tm = setTimeout(draw, 250); } }),
        el('select', { class: 'esp-in2', 'aria-label': 'Type', onchange: function (e) { a.fType = e.target.value; draw(); } }, [['', 'Tous les types']].concat(Object.keys(T_DEMANDE).map(function (k) { return [k, T_DEMANDE[k]]; })).map(function (o) { var op = el('option', { value: o[0] }, o[1]); if (a.fType === o[0]) op.selected = true; return op; })),
        el('select', { class: 'esp-in2', 'aria-label': 'Statut', onchange: function (e) { a.fStatut = e.target.value; draw(); } }, [['', 'Tous les statuts']].concat(Object.keys(S_DEMANDE).map(function (k) { return [k, S_DEMANDE[k]]; })).map(function (o) { var op = el('option', { value: o[0] }, o[1]); if (a.fStatut === o[0]) op.selected = true; return op; }))),
      el('div', { class: 'esp-row' }, el('span', { class: 'esp-m' }, l.length + ' demande' + (l.length > 1 ? 's' : '') + (ids.length ? ' · ' + ids.length + ' sélectionnée' + (ids.length > 1 ? 's' : '') : '')),
        ids.length ? el('select', { class: 'esp-in2 esp-in-auto', 'aria-label': 'Changer le statut de la sélection', onchange: function (e) { var v = e.target.value; if (!v) return; statutDemandes(ids, v); } }, [['', 'Changer le statut…']].concat(statuts.map(function (k) { return [k, S_DEMANDE[k]]; })).map(function (o) { return el('option', { value: o[0] }, o[1]); })) : null,
        admin() && ids.length ? el('button', { type: 'button', class: 'esp-lien', onclick: function () { if (!window.confirm('Supprimer définitivement ' + ids.length + ' demande(s) ?')) return;
          db(function (cl) { return cl.from('be_espace_demandes').delete().in('id', ids).select('id'); }).then(function () { a.choix = {}; say('Supprimé'); chargerAdm(); }, function (e) { say(msg(e)); }); } }, 'Supprimer') : null,
        admin() || orgPeut('exports') ? el('button', { type: 'button', class: 'esp-lien', onclick: function () {
          csv('demandes-' + st.id + '.csv', ['Date', 'Type', 'Statut', 'Nom', 'E-mail', 'Téléphone', 'Partage partenaire', 'Source', 'Détails', 'Note'], l.map(function (d) { return [d.cree_le, T_DEMANDE[d.type], S_DEMANDE[d.statut], d.nom, d.email, d.tel, d.partage_partenaire ? 'oui' : 'non', d.source, resumeDemande(d), admin() ? d.note_admin : d.note_partenaire]; }));
        } }, 'Exporter') : null,
        admin() ? el('button', { type: 'button', class: 'esp-lien', onclick: function () { if (!window.confirm('Supprimer les demandes arrivées au bout de leur durée de conservation (3 ans) ?')) return;
          db(function (cl) { return cl.rpc('be_espace_purger'); }).then(function (n) { say((n || 0) + ' demande(s) supprimée(s)'); chargerAdm(); }, function (e) { say(msg(e)); }); } }, 'Purger les anciennes') : null),
      !l.length ? el('p', { class: 'esp-vide' }, 'Aucune demande.') : el('div', { class: 'esp-liste' }, l.map(function (d) {
        var ct = d.contenu_id && (a.contenus || st.contenus).filter(function (x) { return x.id === d.contenu_id; })[0], dn = d.donnees || {}, noteK = admin() ? 'note_admin' : 'note_partenaire';
        return el('div', { class: 'esp-item esp-dem' }, el('label', { class: 'esp-chk' }, el('input', { type: 'checkbox', checked: !!a.choix[d.id], 'aria-label': 'Sélectionner', onchange: function (e) { a.choix[d.id] = e.target.checked; draw(); } })),
          el('div', { class: 'esp-item-c' },
            el('div', { class: 'esp-item-k' }, el('span', null, T_DEMANDE[d.type]), el('span', { class: 'esp-statut esp-s-' + d.statut }, S_DEMANDE[d.statut]), d.partage_partenaire ? el('span', { class: 'esp-spon' }, 'Partage accepté') : el('span', { class: 'esp-brouillon' }, 'Non partagée'), d.intermediation_id ? el('span', { class: 'esp-spon' }, 'Au registre') : null),
            el('strong', null, d.nom || 'Sans nom'), el('p', { class: 'esp-m' }, [d.email, d.tel, dateFr(d.cree_le), d.source ? 'via ' + d.source : ''].filter(Boolean).join(' · ')),
            ct ? el('p', { class: 'esp-p' }, ct.titre) : null,
            el('dl', { class: 'esp-dl' }, Object.keys(dn).map(function (k) { return [el('dt', null, LIBELLES[k] || k), el('dd', null, Array.isArray(dn[k]) ? dn[k].join(', ') : String(dn[k]))]; })),
            el('div', { class: 'esp-row' },
              el('select', { class: 'esp-in2 esp-in-auto', 'aria-label': 'Statut', onchange: function (e) { statutDemandes([d.id], e.target.value); } }, statuts.concat(statuts.indexOf(d.statut) < 0 ? [d.statut] : []).map(function (k) { var op = el('option', { value: k }, S_DEMANDE[k]); if (k === d.statut) op.selected = true; return op; })),
              el('input', { class: 'esp-in2', placeholder: admin() ? 'Note interne BE+' : 'Note de suivi', maxlength: '2000', value: d[noteK] || '', 'aria-label': 'Note', onchange: function (e) { var v = txt(e.target.value, 2000); var patch = {}; patch[noteK] = v || null;
                db(function (cl) { return cl.from('be_espace_demandes').update(patch).eq('id', d.id).select('id'); }).then(function () { d[noteK] = v; say('Note enregistrée'); }, function (e2) { say(msg(e2)); }); } }),
              admin() && !d.intermediation_id ? el('button', { type: 'button', class: 'esp-lien', onclick: function () { versRegistre(d); } }, 'Inscrire au registre') : null,
              d.email ? el('a', { class: 'esp-lien', href: 'mailto:' + encodeURIComponent(d.email) + '?subject=' + encodeURIComponent('Votre demande BE+ × ' + c.partenaire) }, 'Écrire') : null)));
      })));
  }
  function statutDemandes(ids, v) {
    db(function (cl) { return cl.from('be_espace_demandes').update({ statut: v }).in('id', ids).select('id'); }).then(function (r) { st.adm.choix = {}; say((r || []).length + ' mise(s) à jour'); chargerAdm(); }, function (e) { say(msg(e)); });
  }
  // Inscription au registre des intermédiations (supabase/ecosysteme.sql) : aucune rémunération sur une opération réglementée sans validation juridique
  function versRegistre(d) {
    var c = cfgs()[st.id];
    var ligne = { origine: 'partenaire', module_id: st.id, org_id: orgId() || null, partie_a: txt(d.nom || d.email || 'Demandeur', 200), partie_b: c.partenaire,
      date_mise_en_relation: new Date().toISOString().slice(0, 10), etat: 'ouverte', prestation: (T_DEMANDE[d.type] + ' · ' + resumeDemande(d)).slice(0, 1000),
      reglementee: !!c.reglemente, mode_remuneration: 'aucune', territoire: txt((d.donnees || {}).lieu || (d.donnees || {}).pays || '', 120) || null,
      notes: 'Depuis l’espace ' + c.partenaire + (d.partage_partenaire ? ' · partage accepté par la personne' : ' · partage NON accepté : ne pas transmettre ses coordonnées') };
    db(function (cl) { return cl.from('be_intermediations').insert(ligne).select('id, ref'); }).then(function (r) {
      var x = r && r[0]; if (!x) return;
      return db(function (cl) { return cl.from('be_espace_demandes').update({ intermediation_id: x.id, statut: d.statut === 'nouvelle' ? 'qualifiee' : d.statut }).eq('id', d.id).select('id'); }).then(function () { say('Inscrit au registre : ' + (x.ref || '')); chargerAdm(); });
    }, function (e) { say(msg(e)); });
  }
  function gAnnuaire() {
    var l = st.adm.annuaire;
    if (!l.length) return el('p', { class: 'esp-vide' }, 'Aucune fiche. Les demandes de référencement apparaîtront ici.');
    return el('div', { class: 'esp-liste' }, l.map(function (x) {
      return el('div', { class: 'esp-item' }, el('div', { class: 'esp-item-c' },
        el('div', { class: 'esp-item-k' }, el('span', null, T_ANNUAIRE[x.type]), el('span', { class: 'esp-statut esp-s-' + x.statut }, { demande: 'À vérifier', publie: 'Publiée', refuse: 'Refusée', retire: 'Retirée' }[x.statut])),
        el('strong', null, x.nom), el('p', { class: 'esp-m' }, [x.ville, x.pays, x.secteur, lienSur(x.site), x.contact_public, 'reçue le ' + dateFr(x.cree_le)].filter(Boolean).join(' · ')), x.description ? el('p', { class: 'esp-p' }, x.description) : null,
        x.type === 'correspondant' ? el('p', { class: 'esp-m' }, 'Pensez à activer le rôle « Correspondant international » dans Écosystème BE+ › Rôles et accès.') : null,
        el('div', { class: 'esp-row' },
          x.statut !== 'publie' ? el('button', { type: 'button', class: 'esp-btn', onclick: function () { modAnnuaire(x, { statut: 'publie', note_admin: null }, 'Fiche publiée'); } }, '✓ Publier') : el('button', { type: 'button', class: 'esp-lien', onclick: function () { modAnnuaire(x, { statut: 'retire' }, 'Fiche retirée'); } }, 'Retirer'),
          x.statut === 'demande' ? el('button', { type: 'button', class: 'esp-lien', onclick: function () { var m = window.prompt('Motif du refus (visible par la personne) :', ''); if (m == null) return; modAnnuaire(x, { statut: 'refuse', note_admin: txt(m, 1000) }, 'Fiche refusée'); } }, 'Refuser') : null,
          el('button', { type: 'button', class: 'esp-lien', onclick: function () { if (!window.confirm('Supprimer cette fiche ?')) return; db(function (c) { return c.from('be_espace_annuaire').delete().eq('id', x.id).select('id'); }).then(function () { say('Supprimée'); chargerAdm(); chargerDonnees(); }, function (e) { say(msg(e)); }); } }, 'Supprimer'))));
    }));
  }
  function modAnnuaire(x, patch, ok) { db(function (c) { return c.from('be_espace_annuaire').update(patch).eq('id', x.id).select('id'); }).then(function () { say(ok); chargerAdm(); chargerDonnees(); }, function (e) { say(msg(e)); }); }
  function gChiffres() {
    var k = st.adm.chiffres;
    if (!k) return el('p', { class: 'esp-vide' }, 'Chiffres indisponibles pour l’instant.');
    var tuile = function (l, v, s) { return el('div', { class: 'esp-tuile' }, el('span', null, l), el('b', null, String(v)), s ? el('small', null, s) : null); };
    var barres = function (titre, o, noms) { var ks = Object.keys(o || {}); if (!ks.length) return null; var max = Math.max.apply(null, ks.map(function (x) { return o[x]; }));
      return el('div', { class: 'esp-card' }, el('strong', null, titre), ks.sort(function (a, b) { return o[b] - o[a]; }).map(function (x) { return el('div', { class: 'esp-barre' }, el('span', null, (noms && noms[x]) || x), el('i', { style: 'width:' + Math.max(2, o[x] / max * 100) + '%' }), el('b', null, String(o[x]))); })); };
    return el('div', null,
      el('div', { class: 'esp-tuiles' }, tuile('Demandes', k.demandes || 0, (k.partagees || 0) + ' avec partage accepté'), tuile('Contenus publiés', k.contenus_publies || 0), tuile('Fiches annuaire', k.annuaire || 0, (k.annuaire_a_valider || 0) + ' à vérifier')),
      barres('Par type de demande', k.par_type, T_DEMANDE), barres('Par statut', k.par_statut, S_DEMANDE), barres('Par origine (lien, QR, notification…)', k.par_source),
      el('p', { class: 'esp-m' }, 'Chiffres agrégés : aucune donnée personnelle. Les montants et commissions se suivent dans Écosystème BE+ › Registre.'));
  }

  // ---------------------------------------------------------------- styles (charte BE+ : bleu nuit, or, League Spartan, bords carrés)
  function injecterStyles() {
    if (document.getElementById('esp-css')) return;
    var s = document.createElement('style'); s.id = 'esp-css';
    s.textContent = [
      '.esp{position:fixed;inset:0;z-index:2147481000;background:#f6f4ee;color:#10283a;overflow:auto;-webkit-overflow-scrolling:touch;font:15.5px/1.55 Inter,system-ui,sans-serif}',
      '.esp-in{min-height:100%;padding-bottom:max(24px,env(safe-area-inset-bottom))}.esp-wrap{max-width:980px;margin:0 auto;padding:0 18px}',
      '.esp-top{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:.8rem;background:#10283a;color:#fff;padding:max(6px,env(safe-area-inset-top)) 14px 6px}',
      '.esp-x{min-height:44px;border:0;background:none;color:#fff;font:700 14px Inter,sans-serif;cursor:pointer;padding:0 .4rem}.esp-top-t{font:800 12.5px "League Spartan",sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#f2b33d}',
      '.esp-hero{background:#10283a;color:#fff;border-bottom:4px solid #f2b33d;padding:1.6rem 18px 1.8rem;display:flex;justify-content:center;gap:1.2rem}',
      '.esp-hero-l{max-width:944px;flex:1}.esp-hero-logo{width:96px;height:96px;object-fit:contain;background:#fff;padding:8px;align-self:center}',
      '.esp-hero .eco-etat{color:#f2b33d}.esp-k{font:800 12px "League Spartan",sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#f2b33d}',
      '.esp-h1{font:800 clamp(1.8rem,6vw,2.9rem)/1.02 "League Spartan",sans-serif;text-transform:uppercase;margin:.35rem 0 .5rem;letter-spacing:.01em}',
      '.esp-lead{font-size:clamp(1rem,2.4vw,1.15rem);max-width:720px;margin:0;color:#dfe7ec}',
      '.esp-pilote{display:flex;flex-wrap:wrap;gap:.6rem;align-items:center;padding-top:1rem}',
      '.esp-nav{display:flex;gap:.35rem;overflow-x:auto;scrollbar-width:none;max-width:980px;margin:1rem auto 0;padding:0 18px .2rem}.esp-nav::-webkit-scrollbar{display:none}',
      '.esp-nav-a,.esp-chip{flex:none;display:inline-flex;align-items:center;min-height:40px;padding:0 .8rem;border:1.5px solid #b4c6c4;background:#fff;color:#10283a;font:700 13px Inter,sans-serif;text-decoration:none;cursor:pointer;white-space:nowrap;border-radius:0}',
      '.esp-nav-a:hover,.esp-chip:hover{border-color:#10283a}.esp-chip.is-on{background:#10283a;border-color:#10283a;color:#fff}.esp-nav-g{padding:0;margin:0 0 1rem;flex-wrap:wrap}',
      '.esp-sec,.esp section,.esp article{box-shadow:none}.esp-sec{padding-top:2rem;scroll-margin-top:64px;background:none!important;border:0!important;margin:0 auto!important;max-width:980px}.esp-h2{font:800 clamp(1.25rem,3.6vw,1.6rem)/1.1 "League Spartan",sans-serif;text-transform:uppercase;margin:0 0 .7rem;padding-top:.7rem;border-top:3px solid #10283a}',
      '.esp-h3{font:700 1.08rem/1.25 "League Spartan",sans-serif;margin:.15rem 0 .3rem}.esp-p{margin:0 0 .6rem;max-width:72ch}.esp-m{color:#587080;font-size:13.5px;margin:.2rem 0}',
      '.esp-vide{color:#587080;font-size:14.5px;border:1.5px dashed #b4c6c4;padding:.9rem 1rem;margin:0;background:#fff}',
      '.esp-cadre{font-size:13px;line-height:1.5;color:#3d5363;border-left:3px solid #f2b33d;background:#fff;padding:.6rem .8rem;margin:.8rem 0;max-width:80ch}',
      '.esp-a-faire{font-size:13.5px;background:#fff6e0;border:1.5px solid #f2b33d;padding:.6rem .8rem;margin:.6rem 0}',
      '.esp-regions{display:flex;flex-wrap:wrap;gap:.35rem;align-items:center;padding-top:1.4rem}',
      '.esp-liste{display:flex;flex-direction:column;gap:1px;background:#d3dedc;border:1px solid #d3dedc}',
      '.esp-item{background:#fff;padding:.9rem 1rem;display:flex;gap:.9rem}.esp-item.a-img{padding-left:.9rem}.esp-item-img{width:132px;height:96px;object-fit:cover;flex:none}.esp-item-c{flex:1;min-width:0;overflow-wrap:anywhere}',
      '.esp-item-k{display:flex;flex-wrap:wrap;gap:.4rem;align-items:center;font:700 11.5px/1.3 "Barlow Condensed",Inter,sans-serif;text-transform:uppercase;letter-spacing:.07em;color:#8a6d1f}',
      '.esp-spon,.esp-brouillon,.esp-statut{display:inline-block;padding:.05rem .4rem;border:1px solid currentColor;font:700 10.5px/1.4 "Barlow Condensed",Inter,sans-serif;text-transform:uppercase;letter-spacing:.06em;margin-left:.2rem}',
      '.esp-spon{color:#587080}.esp-brouillon{color:#b5532f}.esp-statut{color:#10283a}.esp-s-conclue,.esp-s-publie{background:#2f6b4f;color:#fff;border-color:#2f6b4f}.esp-s-nouvelle,.esp-s-demande{background:#f2b33d;border-color:#f2b33d}.esp-s-sans_suite,.esp-s-refuse{color:#b3261e}',
      '.esp-row{display:flex;flex-wrap:wrap;gap:.5rem .9rem;align-items:center;margin-top:.5rem}',
      '.esp-btn{min-height:46px;padding:0 1.1rem;border:2px solid #f2b33d;background:#f2b33d;color:#10283a;font:800 14px "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.05em;cursor:pointer;border-radius:0}',
      '.esp-btn:hover{background:#10283a;border-color:#10283a;color:#fff}.esp-btn2{background:transparent;border-color:#10283a}.esp-btn[disabled]{opacity:.6}.esp-btn-l{width:100%;margin-top:.6rem}',
      '.esp-lien{min-height:40px;display:inline-flex;align-items:center;border:0;background:none;padding:0;color:#10283a;font:700 14px Inter,sans-serif;text-decoration:underline;text-underline-offset:3px;cursor:pointer}',
      '.esp-ok{color:#2f6b4f;font-weight:700;font-size:14px}',
      '.esp-form{background:#fff;border:1.5px solid #d3dedc;padding:1rem;margin-top:.7rem}.esp-card{background:#fff;border:1.5px solid #d3dedc;padding:1rem;margin:.7rem 0}.esp-card>strong{display:block;font:800 15px "League Spartan",sans-serif;text-transform:uppercase;margin-bottom:.3rem}',
      '.esp-card-or{border-color:#f2b33d;border-width:2px}.esp-card-ok{border-color:#2f6b4f;border-width:2px}',
      '.esp-fs{border:0;margin:0;padding:.6rem 0;min-width:0}.esp-fs legend{font:700 14.5px/1.35 Inter,sans-serif;padding:0;margin-bottom:.4rem}.esp-oblig{color:#b3261e}',
      '.esp-opts{display:flex;flex-wrap:wrap;gap:.4rem}.esp-opt{display:inline-flex;gap:.5rem;align-items:center;min-height:44px;padding:.35rem .75rem;border:1.5px solid #b4c6c4;cursor:pointer;font-size:14.5px;background:#fff}',
      '.esp-opt.is-on{border-color:#10283a;background:#f6f0e1}.esp-opt input{width:19px;height:19px;accent-color:#10283a;flex:none;margin:0}.esp-opt-l{display:flex;margin:.45rem 0}',
      '.esp-lab{display:flex;flex-direction:column;gap:.2rem;font-weight:700;font-size:13.5px;margin:.45rem 0}.esp-in2{width:100%;min-height:46px;border:1.5px solid #b4c6c4;padding:.5rem .7rem;font:16px Inter,sans-serif;color:#10283a;background:#fff;border-radius:0;box-sizing:border-box}',
      'textarea.esp-in2{min-height:92px;resize:vertical;line-height:1.45}.esp-in-auto{width:auto}.esp-coord{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:0 .7rem;margin-top:.4rem;border-top:1px solid #d3dedc;padding-top:.4rem}',
      '.esp-alerte{background:#fdecea;color:#8c1d18;padding:.6rem .8rem;margin:.6rem 0 0;border-left:3px solid #b3261e}',
      '.esp-simu{background:#fff;border:1.5px solid #d3dedc;padding:1rem}.esp-simu.is-off{opacity:.75}.esp-simu-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:0 .8rem}',
      '.esp-simu-r{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:1px;background:#10283a;border:1px solid #10283a;margin:.8rem 0}',
      '.esp-simu-r div{background:#10283a;color:#fff;padding:.8rem}.esp-simu-r span{display:block;font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:#c4d3db}.esp-simu-r b{font:800 1.45rem/1.15 "League Spartan",sans-serif;color:#f2b33d}',
      '.esp-ann{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:1px;background:#d3dedc;border:1px solid #d3dedc}.esp-fiche{background:#fff;padding:.9rem 1rem}',
      '.esp-filtres{margin:0 0 .7rem}.esp-filtres .esp-in2{flex:1 1 200px;width:auto}',
      '.esp-ol{margin:.3rem 0 .6rem;padding-left:1.25rem;line-height:1.65}',
      '.esp-grille{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:1px;background:#d3dedc;border:1px solid #d3dedc;margin-top:1.4rem}',
      '.esp-carte{display:flex;flex-direction:column;gap:.35rem;background:#fff;padding:1.1rem;color:#10283a;text-decoration:none;min-height:190px}.esp-carte:hover{background:#f6f0e1}.esp-carte strong{font:800 1.2rem/1.1 "League Spartan",sans-serif;text-transform:uppercase}',
      '.esp-carte-t{font-size:14px;color:#3d5363}.esp-carte-logo{height:44px;width:auto;max-width:150px;object-fit:contain;align-self:flex-start}.esp-carte-mono{font:800 1.5rem "League Spartan",sans-serif;color:#10283a;border-bottom:3px solid #f2b33d;align-self:flex-start}',
      '.esp-gestion{padding-top:1.2rem}.esp-tw{overflow-x:auto;background:#fff;border:1px solid #d3dedc}.esp-t{width:100%;border-collapse:collapse;font-size:14px}.esp-t th,.esp-t td{text-align:left;padding:.5rem .6rem;border-bottom:1px solid #d3dedc;vertical-align:top}.esp-t th{font-size:12px;text-transform:uppercase;letter-spacing:.05em}',
      '.esp-act{display:flex;flex-wrap:wrap;gap:.2rem .7rem}.esp-dem{align-items:flex-start}.esp-chk input{width:20px;height:20px;margin-top:.2rem}',
      '.esp-dl{display:grid;grid-template-columns:max-content 1fr;gap:.15rem .7rem;font-size:13.5px;margin:.4rem 0}.esp-dl dt{font-weight:700;color:#587080}.esp-dl dd{margin:0}',
      '.esp-tuiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:1px;background:#d3dedc;border:1px solid #d3dedc;margin-bottom:.7rem}.esp-tuile{background:#fff;padding:.8rem}.esp-tuile span{display:block;font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:#587080}.esp-tuile b{font:800 1.6rem/1.1 "League Spartan",sans-serif}.esp-tuile small{color:#587080}',
      '.esp-barre{display:grid;grid-template-columns:minmax(110px,1fr) 2fr auto;gap:.5rem;align-items:center;margin:.3rem 0;font-size:14px}.esp-barre i{display:block;height:12px;background:#f2b33d}',
      '.esp-pied{padding-top:2.2rem}.esp-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483000;background:#10283a;color:#fff;padding:.7rem 1rem;font-size:14px}',
      '.esp :focus-visible{outline:3px solid #f2b33d;outline-offset:2px}.esp-chip::before,.esp-chip::after{content:none!important;display:none!important}',
      '@media(max-width:640px){.esp-hero{padding:1.2rem 16px 1.4rem}.esp-hero-logo{width:64px;height:64px}.esp-item{flex-direction:column}.esp-item-img{width:100%;height:160px}.esp-wrap{padding:0 14px}.esp-nav{padding:0 14px}}',
      'html.dark .esp,body.dark .esp{background:#0b1b27;color:#e8eef2}',
      '@media(prefers-reduced-motion:reduce){.esp *{scroll-behavior:auto!important}}'
    ].join('');
    document.head.appendChild(s);
  }

  // ---------------------------------------------------------------- adresses #/espaces et #/espace/<id>
  function route() {
    var h = String(location.hash || ''), m = h.match(/^#\/espace\/([a-z0-9-]{2,40})/i);
    if (m) { ouvrir(m[1].toLowerCase()); return true; }
    if (/^#\/espaces\/?(\?|$)/i.test(h)) { ouvrirListe(); return true; }
    return false;
  }

  return { ouvrir: ouvrir, ouvrirListe: ouvrirListe, fermer: fermer, route: route, ajouterRubrique: ajouterRubrique, _st: st };
})();
if (typeof window !== 'undefined') window.CasaEspaces = CasaEspaces;
