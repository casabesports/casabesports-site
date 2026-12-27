/*!
 * Casa Besports — Écosystème BE+ (socle commun, décembre 2026).
 *
 *  1. Modules activables : chaque module (BE+ Carrière, POTENTIEL, Détection, Network, Business, offres partenaires…)
 *     a un état réglé par l'administrateur, sans toucher au code : projet, expérimentation, liste d'attente, disponible, suspendu.
 *     Un module qui n'est pas « disponible » n'est jamais présenté comme un service disponible.
 *  2. BE+ Carrière et POTENTIEL : deux onglets de Ma trajectoire (js/trajectoire.js appelle vueCarriere / vuePotentiel).
 *     Données déclarées par la personne, vérifiées par BE+, estimées par le calcul : toujours étiquetées séparément.
 *  3. Sondages de validation commerciale : page #/sondage/<id> (lien partageable et QR code, avec ou sans compte).
 *  4. Administration : onglet « Écosystème » de l'espace admin (tableau de bord, modules, rôles et accès, organisations,
 *     sondages, registre des intermédiations, journal).
 *
 * Données et droits chez Supabase : supabase/ecosysteme.sql (RLS : chacun ne voit que ce qui lui revient).
 * Sans ce script, rien ne casse : Carrière et POTENTIEL gardent les données sur l'appareil, l'admin affiche l'étape à faire.
 * Guide : docs/ECOSYSTEME.md
 */
var CasaEco = (typeof window !== 'undefined' && window.CasaEco) || (function () {
  'use strict';

  // ---------------------------------------------------------------- référentiels
  var ETATS = { projet: 'Projet', experimentation: 'Expérimentation', liste_attente: 'Liste d’attente', disponible: 'Disponible', suspendu: 'Suspendu' };
  var ETATS_AIDE = {
    projet: 'Invisible du public. Vous seul le voyez.',
    experimentation: 'Visible par vous et les comptes « testeur » seulement.',
    liste_attente: 'Présenté comme « bientôt », avec inscription sur liste d’attente. Pas utilisable.',
    disponible: 'Ouvert à tous les comptes concernés.',
    suspendu: 'Fermé temporairement. Les données sont conservées.'
  };
  var ACTIVITES = [['sportif', 'Sportif ou sportive'], ['jeune', 'Jeune sportif (moins de 18 ans)'], ['entraineur', 'Entraîneur, éducateur'], ['photographe', 'Photographe sportif'], ['videaste', 'Vidéaste'],
    ['redacteur', 'Journaliste, rédacteur'], ['createur', 'Créateur de contenus'], ['arbitre', 'Arbitre'], ['recruteur', 'Agent, recruteur'], ['preparateur', 'Préparateur physique'],
    ['professionnel', 'Professionnel du sport'], ['reconversion', 'En reconversion']];
  var ROLES = { sportif: 'Sportif', entraineur: 'Entraîneur', photographe: 'Photographe', videaste: 'Vidéaste', redacteur: 'Rédacteur', createur: 'Créateur de contenus', arbitre: 'Arbitre',
    preparateur: 'Préparateur physique', professionnel: 'Professionnel', reconversion: 'Reconversion',
    recruteur: 'Recruteur', scout: 'Scout', agent: 'Agent habilité', partenaire: 'Partenaire commercial', sponsor: 'Sponsor', institution: 'Institution', prestataire: 'Prestataire',
    entreprise: 'Entreprise', gestionnaire_projet: 'Gestionnaire de projet', correspondant_international: 'Correspondant international', testeur: 'Testeur (accès expérimentations)' };
  var HABILITES = ['recruteur', 'scout', 'agent', 'partenaire', 'sponsor', 'institution', 'prestataire', 'entreprise', 'gestionnaire_projet', 'correspondant_international', 'testeur'];
  var PERMS = { tableau: 'Tableau de bord', prospects: 'Prospects autorisés', projets: 'Projets', prestations: 'Prestations', documents: 'Documents', rdv: 'Rendez-vous', messagerie: 'Messagerie',
    stats: 'Statistiques', facturation: 'Facturation', commissions: 'Commissions', rapports: 'Rapports', exports: 'Exports', sondages: 'Sondages', registre: 'Registre (lecture)' };
  var ETATS_I = { ouverte: 'Ouverte', negociation: 'En négociation', conclue: 'Conclue', realisee: 'Réalisée', perdue: 'Perdue', litige: 'Litige', archivee: 'Archivée' };
  var ORIGINES = { network: 'BE+ Network', detection: 'BE+ Détection', business: 'BE+ Business', partenaire: 'Partenaire', sondage: 'Sondage', redaction: 'Rédaction', evenement: 'Événement', direct: 'Direct', autre: 'Autre' };
  var MODES = { aucune: 'Aucune', commission: 'Commission', forfait: 'Forfait', apport_affaires: 'Apport d’affaires', abonnement: 'Abonnement', echange: 'Échange de visibilité' };
  var Q_TYPES = { choix: 'Choix unique', multi: 'Choix multiples', echelle: 'Intérêt de 0 à 10', prix: 'Prix acceptable', texte: 'Réponse libre' };

  // ---------------------------------------------------------------- outils
  function el(tag, attrs) {
    var e = document.createElement(tag); attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) { var v = attrs[k]; if (v == null || v === false) return;
      if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k === 'html') e.innerHTML = v; else if (k === 'style') e.style.cssText = v;
      else if (k === 'value') e.value = v; else if (k === 'checked') e.checked = !!v; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2).toLowerCase(), v); else e.setAttribute(k, v === true ? '' : v); });
    for (var i = 2; i < arguments.length; i++) add(e, arguments[i]);
    return e;
  }
  function add(e, c) { if (arguments.length > 2) { for (var i = 1; i < arguments.length; i++) add(e, arguments[i]); return; } if (c == null || c === false) return; if (Array.isArray(c)) { c.forEach(function (x) { add(e, x); }); return; } e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c))); }
  function A() { return window.CasaAuth && window.CasaAuth.on ? window.CasaAuth : null; }
  function moi() { var a = A(); return a && a.user ? a.user.id : null; }
  function db(fn) { var a = A(); return a ? a.db(fn) : Promise.reject(new Error('Comptes non configurés')); }
  function estSql(e) { return /be_[a-z_]+|does not exist|PGRST20[25]|42P01|42883|schema cache/i.test(String((e && (e.message || e.code)) || e || '')); }
  function msg(e) { return String((e && e.message) || e || 'Erreur'); }
  function nid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function eur(n) { return (Number(n) || 0).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }); }
  function dateFr(s) { if (!s) return ''; var d = new Date(String(s).length === 10 ? s + 'T12:00:00' : s); return isNaN(d) ? '' : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }); }
  function txt(v, max) { return String(v == null ? '' : v).trim().slice(0, max || 200); }
  function csv(nom, entetes, lignes) {
    var q = function (v) { v = v == null ? '' : String(v); return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var t = '\ufeff' + [entetes].concat(lignes).map(function (l) { return l.map(q).join(';'); }).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv;charset=utf-8' })); a.download = nom; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  // ---------------------------------------------------------------- état des modules et rôles de la personne connectée
  var etat = { modules: null, roles: [], admin: false, charge: null, sql: false, ecouteurs: [] };
  function charger(force) {
    if (etat.charge && !force) return etat.charge;
    var a = A();
    if (!a) { etat.modules = {}; etat.charge = Promise.resolve(etat); return etat.charge; }
    etat.charge = db(function (c) { return c.from('be_modules').select('id, nom, famille, etat, description, partenaire, reglages, ordre').order('ordre'); }).then(function (rows) {
      etat.modules = {}; (rows || []).forEach(function (m) { etat.modules[m.id] = m; }); etat.sql = false;
      if (!moi()) { etat.roles = []; etat.admin = false; return etat; }
      return Promise.all([
        db(function (c) { return c.rpc('be_mes_roles'); }).catch(function () { return []; }),
        db(function (c) { return c.rpc('est_admin'); }).catch(function () { return false; })
      ]).then(function (r) { etat.roles = Array.isArray(r[0]) ? r[0] : []; etat.admin = r[1] === true; return etat; });
    }, function (e) { etat.modules = {}; etat.sql = estSql(e); return etat; }).then(function (x) { etat.ecouteurs.forEach(function (f) { try { f(); } catch (e) {} }); return x; });
    return etat.charge;
  }
  function a(role) { return etat.admin || etat.roles.indexOf(role) >= 0; }
  // Le module est-il utilisable par la personne ? (même règle que be_module_ouvert() côté serveur)
  function ouvert(id) {
    var m = etat.modules && etat.modules[id]; if (!m) return false;
    if (m.etat === 'disponible') return true;
    if (m.etat === 'experimentation') return etat.admin || a('testeur');
    return etat.admin;
  }
  // Faut-il afficher l'entrée du module ? (ouvert, ou présenté « bientôt » avec liste d'attente)
  function visible(id) { var m = etat.modules && etat.modules[id]; return !!m && (ouvert(id) || m.etat === 'liste_attente'); }
  function etiquette(id) {
    var m = etat.modules && etat.modules[id]; if (!m || m.etat === 'disponible') return null;
    var t = m.etat === 'liste_attente' ? 'Bientôt · liste d’attente' : m.etat === 'experimentation' ? 'Expérimentation privée' : m.etat === 'projet' ? 'Projet · visible de l’admin seul' : 'Suspendu';
    return el('span', { class: 'eco-etat eco-etat-' + m.etat, title: ETATS_AIDE[m.etat] }, t);
  }

  // ---------------------------------------------------------------- données Carrière / POTENTIEL (appareil + compte)
  var KEY = 'cb-eco-carriere';
  var cr = null;   // { activite, carriere, potentiel, verifie, visibilite, disponible_essais, mineur, tuteur_email, accord_parental, maj }
  function vide() { return { activite: '', carriere: { experiences: [], diplomes: [], competences: [], objectifs: [], dispo: { statut: '', texte: '' }, candidatures: [], contacts: [], portfolio: [], contrats: [], partenariats: [] },
    potentiel: { discipline: '', poste: '', categorie: '', niveau: '', club: '', lateralite: '', taille: '', poids: '', mobilite: '', forces: '', axes: '', objCourt: '', objMoyen: '', objLong: '', essais: '', programme: [], evaluations: [] },
    verifie: {}, visibilite: 'prive', disponible_essais: false, mineur: false, tuteur_email: '', accord_parental: false, maj: 0, sql: false, recos: [], vues: [] }; }
  function lireLocal() { try { var v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v) return fusion(vide(), v); } catch (e) {} return vide(); }
  function fusion(base, v) { var o = Object.assign(base, v); o.carriere = Object.assign(vide().carriere, v.carriere || {}); o.potentiel = Object.assign(vide().potentiel, v.potentiel || {}); return o; }
  function ecrireLocal() { try { var c = Object.assign({}, cr); delete c.recos; delete c.vues; localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {} }
  function chargerCarriere(redraw) {
    if (!cr) cr = lireLocal();
    if (!moi() || cr._lu) return Promise.resolve(cr);
    cr._lu = true;
    return db(function (c) { return c.from('be_carriere').select('*').eq('user_id', moi()).maybeSingle(); }).then(function (row) {
      if (row && new Date(row.maj_le).getTime() >= (cr.maj || 0)) {
        cr = fusion(cr, { activite: row.activite || '', carriere: row.carriere || {}, potentiel: row.potentiel || {}, verifie: row.verifie || {}, visibilite: row.visibilite,
          disponible_essais: row.disponible_essais, mineur: row.mineur, tuteur_email: row.tuteur_email || '', accord_parental: row.accord_parental, maj: new Date(row.maj_le).getTime() });
        cr._lu = true; ecrireLocal();
      }
      cr.sql = true;
      return Promise.all([
        db(function (c) { return c.from('be_observations').select('id, contenu, cree_le, auteur_id').eq('joueur_id', moi()).eq('type', 'recommandation').order('cree_le', { ascending: false }); }).catch(function () { return []; }),
        db(function (c) { return c.from('be_potentiel_vues').select('jour, role, vues').eq('joueur_id', moi()).order('jour', { ascending: false }).limit(90); }).catch(function () { return []; })
      ]).then(function (r) { cr.recos = r[0] || []; cr.vues = r[1] || []; if (redraw) redraw(); return cr; });
    }, function (e) { cr.sql = false; cr.sqlManque = estSql(e); if (redraw) redraw(); return cr; });
  }
  var tSync = null;
  function sauver(say) {
    cr.maj = Date.now(); ecrireLocal();
    if (!moi() || !cr.sql) return;
    clearTimeout(tSync);
    tSync = setTimeout(function () {
      db(function (c) { return c.from('be_carriere').upsert({ user_id: moi(), activite: cr.activite || null, carriere: cr.carriere, potentiel: cr.potentiel, visibilite: cr.visibilite,
        disponible_essais: !!cr.disponible_essais, mineur: !!cr.mineur, tuteur_email: cr.tuteur_email || null }, { onConflict: 'user_id' }).select('visibilite, mineur, accord_parental'); })
        .then(function (r) { var x = r && r[0]; if (x) { cr.visibilite = x.visibilite; cr.mineur = x.mineur; cr.accord_parental = x.accord_parental; ecrireLocal(); } },
          function (e) { if (say) say('Enregistré sur cet appareil. Copie en ligne impossible : ' + msg(e)); });
    }, 700);
  }

  // ---------------------------------------------------------------- briques d'interface communes (classes de Ma trajectoire)
  function lab(t, inp, aide) { return el('label', { class: 'tj-lab' }, el('span', { class: 'tj-lbl' }, t), inp, aide ? el('span', { class: 'eco-aide' }, aide) : null); }
  function inp(o, k, ph, max, type) { return el('input', { class: 'tj-in', type: type || 'text', value: o[k] == null ? '' : o[k], maxlength: String(max || 120), placeholder: ph || '', oninput: function (e) { o[k] = e.target.value; } }); }
  function zone(o, k, ph, max) { return el('textarea', { class: 'tj-in eco-ta', maxlength: String(max || 1500), placeholder: ph || '', rows: '3', oninput: function (e) { o[k] = e.target.value; } }, o[k] || ''); }
  function sel(o, k, opts, vide) { var s = el('select', { class: 'tj-in', onchange: function (e) { o[k] = e.target.value; } }, vide ? el('option', { value: '' }, vide) : null, opts.map(function (x) { return el('option', { value: x[0] }, x[1]); })); s.value = o[k] || ''; return s; }
  function badge(source) {
    var t = { declare: 'Déclaré', verifie: 'Vérifié BE+', estime: 'Estimation' }[source];
    return el('span', { class: 'eco-src eco-src-' + source, title: source === 'estime' ? 'Calcul indicatif à partir de vos saisies : ce n’est ni une mesure officielle ni une prévision sur votre avenir.' : source === 'verifie' ? 'Vérifié par l’équipe BE+ ou un entraîneur habilité.' : 'Saisi par vous-même.' }, t);
  }
  function boite(titre, sous, corps, actions) {
    return el('section', { class: 'tj-box eco-box' }, el('div', { class: 'eco-box-h' }, el('div', null, el('h2', { class: 'tj-h2' }, titre), sous ? el('p', { class: 'tj-muted' }, sous) : null), actions || null), corps);
  }

  // Liste éditable générique (expériences, diplômes, candidatures…) : champs = [[clé, libellé, type?, options?]]
  function liste(ctx, arr, titre, sous, champs, resume, vide) {
    var ul = el('ul', { class: 'tj-list' });
    if (!arr.length) add(ul, el('li', { class: 'tj-li eco-vide' }, vide || 'Rien pour l’instant.'));
    arr.forEach(function (x) {
      add(ul, el('li', { class: 'tj-li eco-li' }, el('div', { class: 'eco-li-t' }, resume(x)),
        el('button', { type: 'button', class: 'tj-lnk', onclick: function () { formulaire(ctx, titre, champs, x, arr); } }, 'Modifier')));
    });
    return boite(titre, sous, ul, el('button', { type: 'button', class: 'tj-btn tj-btn-s', onclick: function () { formulaire(ctx, titre, champs, null, arr); } }, '+ Ajouter'));
  }
  function formulaire(ctx, titre, champs, x, arr) {
    var o = x ? JSON.parse(JSON.stringify(x)) : { id: nid() };
    var corps = el('div', null, champs.map(function (c) {
      if (c[2] === 'zone') return lab(c[1], zone(o, c[0], c[4] || '', 2000));
      if (c[2] === 'select') return lab(c[1], sel(o, c[0], c[3], 'Choisir'));
      if (c[2] === 'case') return el('label', { class: 'eco-case' }, el('input', { type: 'checkbox', checked: !!o[c[0]], onchange: function (e) { o[c[0]] = e.target.checked; } }), ' ', c[1]);
      return lab(c[1], inp(o, c[0], c[4] || '', c[0] === 'lien' ? 400 : 160, c[2] || 'text'));
    }));
    ctx.modal(x ? 'Modifier' : titre, corps, function () {
      if (!txt(o[champs[0][0]])) { ctx.say('Remplissez au moins « ' + champs[0][1] + ' ».'); return; }
      champs.forEach(function (c) { if (typeof o[c[0]] === 'string') o[c[0]] = txt(o[c[0]], c[2] === 'zone' ? 2000 : 400); });
      if (o.lien && !/^https?:\/\//i.test(o.lien)) o.lien = '';
      if (x) arr[arr.indexOf(x)] = o; else arr.unshift(o);
      sauver(ctx.say); ctx.fermerModal(); ctx.redraw();
    }, x ? function () { if (!window.confirm('Supprimer cet élément ?')) return; arr.splice(arr.indexOf(x), 1); sauver(ctx.say); ctx.fermerModal(); ctx.redraw(); } : null);
  }
  function infoSql(ctx) {
    if (!moi()) return el('p', { class: 'tj-info' }, 'Non connecté : vos informations restent sur cet appareil. Connectez-vous pour les retrouver partout et choisir qui peut les voir.');
    if (cr.sqlManque) return el('p', { class: 'tj-info is-warn' }, 'Enregistré sur cet appareil. La copie dans votre compte s’activera quand BE+ aura terminé la mise en service.');
    return null;
  }
  function attente(id, ctx) {
    // Module présenté « bientôt » : on ne le décrit pas comme disponible, on propose la liste d'attente
    var m = etat.modules[id];
    return el('section', { class: 'tj-box eco-box' }, el('span', { class: 'tj-k tj-k-ink' }, 'Bientôt sur BE+'), el('h2', { class: 'tj-h2' }, m.nom),
      el('p', { class: 'tj-muted' }, m.description || ''), el('p', { class: 'tj-info' }, 'Ce service est en préparation : il n’est pas encore disponible. Inscrivez-vous pour être prévenu à son ouverture et donner votre avis.'),
      m.reglages && m.reglages.sondage ? el('button', { type: 'button', class: 'tj-btn', onclick: function () { ouvrirSondage(m.reglages.sondage, 'site'); } }, 'Donner mon avis (3 min)') : null);
  }

  // ---------------------------------------------------------------- BE+ Carrière (onglet de Ma trajectoire)
  // BE+ Network (js/network.js, chargé à la demande) : opportunités, annuaire, mises en relation
  function ouvrirNetwork(o) {
    if (window.CasaNetwork) { window.CasaNetwork.ouvrir(o); return; }
    if (window.CasaCharge && window.CASA_LIBS && window.CASA_LIBS.network) window.CasaCharge(window.CASA_LIBS.network).then(function () { if (window.CasaNetwork) window.CasaNetwork.ouvrir(o); }).catch(function () {});
  }
  function vueCarriere(ctx) {
    if (!cr) cr = lireLocal();
    if (!etat.modules) return el('p', { class: 'tj-muted' }, 'Chargement…');
    if (!ouvert('carriere')) return attente('carriere', ctx);
    chargerCarriere(ctx.redraw);
    var c = cr.carriere, wrap = el('div', { class: 'eco-wrap' });
    var act = ACTIVITES.filter(function (x) { return x[0] === cr.activite; })[0];
    add(wrap, el('section', { class: 'tj-box eco-hero' },
      el('span', { class: 'tj-k tj-k-ink' }, 'BE+ Carrière'), etiquette('carriere'),
      el('h1', { class: 'tj-h1' }, act ? act[1] : 'Votre carrière, en un seul endroit'),
      el('p', { class: 'tj-muted' }, 'Vos expériences, diplômes, compétences, objectifs, candidatures et contacts restent à vous, quel que soit votre club ou votre employeur. Vous choisissez qui peut les voir.'),
      lab('Mon activité principale', sel(cr, 'activite', ACTIVITES, 'Choisir')),
      el('div', { class: 'tj-row' }, el('button', { type: 'button', class: 'tj-btn tj-btn-s', onclick: function () { sauver(ctx.say); ctx.say('Activité enregistrée'); ctx.redraw(); } }, 'Enregistrer'),
        el('button', { type: 'button', class: 'tj-btn tj-btn-s eco-btn2', onclick: function () { dossierPdf(ctx); } }, 'Dossier de présentation (PDF)'),
        ctx.ouvrirCV ? el('button', { type: 'button', class: 'tj-btn tj-btn-s eco-btn2', onclick: ctx.ouvrirCV }, 'Mon CV BE+') : null,
        visible('network') ? el('button', { type: 'button', class: 'tj-btn tj-btn-s eco-btn2', onclick: function () { ouvrirNetwork({ vue: 'opps' }); } }, 'Opportunités · BE+ Network') : null),
      infoSql(ctx)));
    // Indicateurs
    var vues = (cr.vues || []).reduce(function (s, v) { return s + (v.vues || 0); }, 0);
    add(wrap, el('div', { class: 'tj-ratios eco-kpi' }, [['Expériences', c.experiences.length], ['Diplômes', c.diplomes.length], ['Candidatures en cours', c.candidatures.filter(function (x) { return !/accept|refus|abandon/.test(x.statut || ''); }).length],
      ['Vues recruteurs (90 j)', moi() && cr.sql ? vues : '—']].map(function (k) { return el('div', { class: 'tj-ratio' }, el('span', { class: 'tj-lbl' }, k[0]), el('b', { class: 'eco-kpi-v' }, String(k[1]))); })));
    // Disponibilités
    var dsp = c.dispo;
    add(wrap, boite('Disponibilités', 'Ce que vous recherchez en ce moment.', el('div', null,
      lab('Statut', sel(dsp, 'statut', [['ecoute', 'À l’écoute d’opportunités'], ['recherche', 'En recherche active'], ['indispo', 'Pas disponible']], 'Choisir')),
      lab('Précisions', zone(dsp, 'texte', 'Ex. : disponible les week-ends, mission photo en Normandie, club de N3 ou R1…', 600)),
      el('button', { type: 'button', class: 'tj-btn tj-btn-s', onclick: function () { sauver(ctx.say); ctx.say('Disponibilités enregistrées'); } }, 'Enregistrer'))));
    add(wrap, liste(ctx, c.experiences, 'Expériences', 'Clubs, employeurs, missions. Votre historique vous suit quand vous changez de structure.',
      [['structure', 'Club ou structure'], ['role', 'Poste ou mission'], ['debut', 'Début', 'month'], ['fin', 'Fin (vide = en cours)', 'month'], ['details', 'Ce que vous y avez fait', 'zone']],
      function (x) { return [el('b', null, x.role || ''), ' · ', x.structure, el('span', { class: 'tj-muted eco-d' }, ' ' + [x.debut, x.fin || 'en cours'].filter(Boolean).join(' → '))]; }, 'Ajoutez vos clubs et expériences.'));
    add(wrap, liste(ctx, c.diplomes, 'Diplômes et certifications', 'BPJEPS, DES, brevets fédéraux, carte de presse, licences… Les justificatifs se rangent dans BE+ Cloud.',
      [['intitule', 'Intitulé'], ['organisme', 'Organisme'], ['annee', 'Année', 'number'], ['lien', 'Lien du justificatif (BE+ Cloud ou autre, facultatif)', 'url']],
      function (x) { return [el('b', null, x.intitule), x.organisme ? ' · ' + x.organisme : '', x.annee ? ' · ' + x.annee : '']; }));
    add(wrap, liste(ctx, c.competences, 'Compétences et spécialisations', null, [['nom', 'Compétence'], ['niveau', 'Niveau', 'select', [['debutant', 'Débutant'], ['confirme', 'Confirmé'], ['expert', 'Expert']]]],
      function (x) { return [el('b', null, x.nom), x.niveau ? ' · ' + ({ debutant: 'Débutant', confirme: 'Confirmé', expert: 'Expert' }[x.niveau] || '') : '']; }));
    add(wrap, liste(ctx, c.objectifs, 'Objectifs professionnels', 'Court, moyen et long terme.',
      [['texte', 'Objectif'], ['horizon', 'Horizon', 'select', [['court', 'Moins de 6 mois'], ['moyen', '6 mois à 2 ans'], ['long', 'Plus de 2 ans']]], ['fait', 'Atteint', 'case']],
      function (x) { return [x.fait ? '✓ ' : '', el('b', null, x.texte), x.horizon ? ' · ' + ({ court: 'court terme', moyen: 'moyen terme', long: 'long terme' }[x.horizon]) : '']; }));
    add(wrap, liste(ctx, c.portfolio, 'Portfolio', 'Highlights, reportages, articles, galeries : un lien par réalisation.',
      [['titre', 'Titre'], ['lien', 'Lien', 'url'], ['annee', 'Année', 'number'], ['details', 'Contexte', 'zone']],
      function (x) { return [el('b', null, x.titre), x.annee ? ' · ' + x.annee : '', x.lien ? [' · ', el('a', { href: x.lien, target: '_blank', rel: 'noopener' }, 'voir')] : '']; }));
    add(wrap, liste(ctx, c.candidatures, 'Candidatures et propositions', 'Suivez chaque démarche, envoyée ou reçue.',
      [['structure', 'Club, structure ou client'], ['objet', 'Poste, essai ou mission'], ['date', 'Date', 'date'], ['sens', 'Sens', 'select', [['envoyee', 'Candidature envoyée'], ['recue', 'Proposition reçue']]],
        ['statut', 'Statut', 'select', [['attente', 'En attente'], ['entretien', 'Entretien ou essai prévu'], ['acceptee', 'Acceptée'], ['refusee', 'Refusée'], ['abandon', 'Abandonnée']]], ['notes', 'Notes', 'zone']],
      function (x) { return [el('b', null, x.structure), x.objet ? ' · ' + x.objet : '', el('span', { class: 'tj-muted eco-d' }, ' ' + [dateFr(x.date), { attente: 'en attente', entretien: 'entretien prévu', acceptee: 'acceptée', refusee: 'refusée', abandon: 'abandonnée' }[x.statut] || ''].filter(Boolean).join(' · '))]; }));
    add(wrap, liste(ctx, c.contacts, 'Contacts professionnels', 'Votre carnet personnel : visible de vous seul.',
      [['nom', 'Nom'], ['structure', 'Structure'], ['role', 'Rôle'], ['tel', 'Téléphone', 'tel'], ['email', 'E-mail', 'email'], ['notes', 'Notes', 'zone']],
      function (x) { return [el('b', null, x.nom), x.structure ? ' · ' + x.structure : '', x.role ? ' · ' + x.role : '']; }));
    add(wrap, liste(ctx, c.contrats, 'Contrats et échéances', 'Licence, contrat, convention, assurance : la date à ne pas manquer. Visible de vous seul.',
      [['intitule', 'Intitulé'], ['avec', 'Avec'], ['echeance', 'Échéance', 'date'], ['notes', 'Notes', 'zone']],
      function (x) { return [el('b', null, x.intitule), x.avec ? ' · ' + x.avec : '', x.echeance ? el('span', { class: 'tj-muted eco-d' }, ' · échéance ' + dateFr(x.echeance)) : '']; }));
    add(wrap, liste(ctx, c.partenariats, 'Partenariats personnels et revenus', 'Sponsors personnels, prestations, primes. Indicatif, visible de vous seul ; BE+ ne prélève rien.',
      [['partenaire', 'Partenaire'], ['nature', 'Nature (dotation, sponsoring, prestation…)'], ['montant', 'Montant annuel indicatif (€)', 'number'], ['fin', 'Fin', 'date']],
      function (x) { return [el('b', null, x.partenaire), x.nature ? ' · ' + x.nature : '', x.montant ? ' · ' + eur(x.montant) : '']; }));
    // Recommandations reçues
    add(wrap, boite('Recommandations', 'Écrites par des entraîneurs habilités par BE+. Vous ne voyez jamais les notes privées des recruteurs.',
      (cr.recos || []).length ? el('ul', { class: 'tj-list' }, cr.recos.map(function (r) { return el('li', { class: 'tj-li' }, el('div', null, el('p', { class: 'eco-reco' }, '« ' + txt(r.contenu && r.contenu.texte, 1500) + ' »'), el('span', { class: 'tj-muted' }, [r.contenu && r.contenu.signature, dateFr(r.cree_le)].filter(Boolean).join(' · ')))); }))
        : el('p', { class: 'tj-muted' }, 'Aucune recommandation pour l’instant.')));
    add(wrap, window.CasaPresta ? window.CasaPresta.bloc(ctx, 'carriere') : null);   // Image et carrière (js/prestations.js)
    add(wrap, confidentialite(ctx));
    add(wrap, accompagnement(ctx, 'carriere'));
    return wrap;
  }

  // ---------------------------------------------------------------- POTENTIEL (onglet de Ma trajectoire, mis en avant)
  function vuePotentiel(ctx) {
    if (!cr) cr = lireLocal();
    if (!etat.modules) return el('p', { class: 'tj-muted' }, 'Chargement…');
    if (!ouvert('potentiel')) return attente('potentiel', ctx);
    chargerCarriere(ctx.redraw);
    var p = cr.potentiel, v = cr.verifie || {}, tj = ctx.trajectoire || {}, wrap = el('div', { class: 'eco-wrap' });
    if (!p.discipline && tj.discipline) p.discipline = tj.discipline;
    if (!p.poste && tj.poste) p.poste = tj.poste;
    if (!p.club && tj.club) p.club = tj.club;
    add(wrap, el('section', { class: 'tj-box eco-hero eco-pot' },
      el('span', { class: 'tj-k tj-k-ink' }, 'POTENTIEL'), etiquette('potentiel'),
      el('h1', { class: 'tj-h1' }, 'Faites connaître ce que vous valez'),
      el('p', { class: 'tj-muted' }, 'Votre profil sportif, vos progrès et vos ambitions, quels que soient votre niveau et votre ville. Trois repères séparent toujours les informations : '),
      el('div', { class: 'eco-srcs' }, badge('declare'), el('span', null, 'ce que vous saisissez'), badge('verifie'), el('span', null, 'contrôlé par BE+ ou un entraîneur habilité'), badge('estime'), el('span', null, 'calculé à partir de vos saisies, jamais une certitude')),
      infoSql(ctx)));
    // Profil sportif
    var champs = [['discipline', 'Discipline'], ['poste', 'Poste ou spécialité'], ['categorie', 'Catégorie (U17, seniors…)'], ['niveau', 'Niveau actuel (R1, N3, départemental…)'], ['club', 'Club actuel'],
      ['lateralite', 'Pied ou main fort(e)'], ['taille', 'Taille (cm)'], ['poids', 'Poids (kg)'], ['mobilite', 'Mobilité géographique']];
    var grille = el('div', { class: 'eco-carac' }, champs.map(function (c) {
      var ver = v[c[0]] != null && v[c[0]] !== '';
      return el('div', { class: 'eco-c' }, el('span', { class: 'tj-lbl' }, c[1]), el('b', null, ver ? String(v[c[0]]) : (p[c[0]] || '—')), p[c[0]] || ver ? badge(ver ? 'verifie' : 'declare') : null);
    }));
    add(wrap, boite('Profil sportif', 'Ce que voient les recruteurs habilités si vous l’autorisez.', grille, el('button', { type: 'button', class: 'tj-btn tj-btn-s', onclick: function () { formProfil(ctx); } }, 'Modifier')));
    // Indicateurs estimés à partir de Ma trajectoire (jamais stockés comme des faits)
    var est = ctx.estimations ? ctx.estimations() : [];
    add(wrap, boite('Indicateurs de progression', 'Calculés à partir de vos matchs et performances saisis dans Ma trajectoire. Comparaison avec vous-même, jamais avec les autres.',
      est.length ? el('div', { class: 'tj-ratios' }, est.map(function (x) { return el('div', { class: 'tj-ratio' }, el('span', { class: 'tj-lbl' }, x.l), el('b', { class: 'eco-kpi-v' }, x.v), x.d ? el('span', { class: 'tj-muted eco-d' }, x.d) : null, badge('estime')); }))
        : el('p', { class: 'tj-muted' }, 'Saisissez quelques matchs ou performances dans Ma trajectoire pour voir votre progression.')));
    // Points forts, axes, objectifs
    add(wrap, boite('Points forts et axes de progression', null, el('div', null,
      lab('Points forts', zone(p, 'forces', 'Ex. : jeu de tête, volume de course, lecture du jeu…', 800)),
      lab('Axes de progression', zone(p, 'axes', 'Ex. : pied gauche, prise de parole, explosivité…', 800)),
      el('div', { class: 'tj-cols' }, lab('Objectif à court terme', inp(p, 'objCourt', 'Ex. : titulaire en U19 R1', 160)), lab('À moyen terme', inp(p, 'objMoyen', 'Ex. : signer en N3', 160))),
      lab('À long terme', inp(p, 'objLong', 'Ex. : vivre du football', 160)),
      lab('Disponibilités pour des essais', inp(p, 'essais', 'Ex. : vacances de février, week-ends', 200)),
      el('label', { class: 'eco-case' }, el('input', { type: 'checkbox', checked: !!cr.disponible_essais, onchange: function (e) { cr.disponible_essais = e.target.checked; } }), ' Je suis disponible pour des essais ou détections'),
      el('button', { type: 'button', class: 'tj-btn tj-btn-s', onclick: function () { sauver(ctx.say); ctx.say('POTENTIEL enregistré'); } }, 'Enregistrer'))));
    // Programme de développement
    add(wrap, liste(ctx, p.programme, 'Programme personnalisé de développement', 'Vos actions concrètes, avec une échéance. Cochez-les quand elles sont faites.',
      [['action', 'Action'], ['echeance', 'Échéance', 'date'], ['fait', 'Faite', 'case'], ['notes', 'Notes', 'zone']],
      function (x) { return [x.fait ? '✓ ' : '', el('b', null, x.action), x.echeance ? el('span', { class: 'tj-muted eco-d' }, ' · ' + dateFr(x.echeance)) : '']; }, 'Ex. : 3 séances de pied faible par semaine jusqu’en mars.'));
    // Historique des évaluations
    add(wrap, liste(ctx, p.evaluations, 'Historique des évaluations', 'Tests physiques, détections, évaluations de club. Indiquez la source : seul BE+ peut marquer un résultat comme vérifié.',
      [['intitule', 'Test ou évaluation'], ['date', 'Date', 'date'], ['resultat', 'Résultat'], ['par', 'Réalisé par (club, préparateur…)']],
      function (x) { return [el('b', null, x.intitule), x.resultat ? ' · ' + x.resultat : '', el('span', { class: 'tj-muted eco-d' }, ' ' + [dateFr(x.date), x.par].filter(Boolean).join(' · ')), ' ', badge('declare')]; }));
    // Détections et essais (js/detection.js) : seulement si l'administrateur a ouvert BE+ Détection
    if (visible('detection') && window.CasaOuvrirDetection) add(wrap, boite('Détections et essais', 'Inscrivez-vous aux détections sur place ou à distance ; votre profil POTENTIEL sert de dossier. Suivez vos convocations, vos résultats et les demandes des recruteurs.',
      el('div', { class: 'tj-row' }, etiquette('detection'), el('button', { type: 'button', class: 'tj-btn tj-btn-s', onclick: function () { window.CasaOuvrirDetection(); } }, 'Ouvrir BE+ Détection'))));
    // Vidéos et analyse
    add(wrap, boite('Vidéos et analyse', 'Vos highlights et analyses restent dans votre BE+ Cloud. Partagez-les avec un recruteur vérifié depuis le Cloud (accord parental obligatoire pour les mineurs).',
      el('div', { class: 'tj-row' }, ctx.cloud ? el('button', { type: 'button', class: 'tj-btn tj-btn-s', onclick: function () { ctx.cloud({}); } }, 'Ouvrir BE+ Cloud') : null,
        ctx.analyse ? el('button', { type: 'button', class: 'tj-btn tj-btn-s eco-btn2', onclick: ctx.analyse }, 'Analyse vidéo') : null)));
    // Recommandations d'entraîneurs
    add(wrap, boite('Recommandations d’entraîneurs', 'Les observations des recruteurs restent confidentielles : vous ne les voyez pas, personne d’autre non plus.',
      (cr.recos || []).length ? el('ul', { class: 'tj-list' }, cr.recos.map(function (r) { return el('li', { class: 'tj-li' }, el('div', null, el('p', { class: 'eco-reco' }, '« ' + txt(r.contenu && r.contenu.texte, 1500) + ' »'), el('span', { class: 'tj-muted' }, [r.contenu && r.contenu.signature, dateFr(r.cree_le)].filter(Boolean).join(' · ')), ' ', badge('verifie'))); }))
        : el('p', { class: 'tj-muted' }, 'Aucune recommandation pour l’instant.')));
    add(wrap, window.CasaPresta ? window.CasaPresta.bloc(ctx, 'potentiel') : null);   // Image et carrière (js/prestations.js)
    add(wrap, confidentialite(ctx));
    add(wrap, accompagnement(ctx, 'potentiel'));
    return wrap;
  }
  function formProfil(ctx) {
    var p = JSON.parse(JSON.stringify(cr.potentiel));
    var corps = el('div', null,
      el('div', { class: 'tj-cols' }, lab('Discipline', inp(p, 'discipline', 'football', 40)), lab('Poste ou spécialité', inp(p, 'poste', 'Milieu relayeur', 60))),
      el('div', { class: 'tj-cols' }, lab('Catégorie', inp(p, 'categorie', 'Seniors, U19…', 40)), lab('Niveau actuel', inp(p, 'niveau', 'R1, N3, départemental…', 60))),
      el('div', { class: 'tj-cols' }, lab('Club actuel', inp(p, 'club', '', 80)), lab('Pied ou main fort(e)', sel(p, 'lateralite', [['droit', 'Droit(e)'], ['gauche', 'Gauche'], ['deux', 'Les deux']], 'Choisir'))),
      el('div', { class: 'tj-cols' }, lab('Taille (cm)', inp(p, 'taille', '', 5, 'number')), lab('Poids (kg)', inp(p, 'poids', '', 5, 'number'))),
      lab('Mobilité géographique', inp(p, 'mobilite', 'Manche, Normandie, France, étranger…', 120)));
    ctx.modal('Profil sportif', corps, function () {
      Object.keys(p).forEach(function (k) { if (typeof p[k] === 'string') p[k] = txt(p[k], 160); });
      cr.potentiel = Object.assign(cr.potentiel, p); sauver(ctx.say); ctx.fermerModal(); ctx.redraw();
    });
  }
  function confidentialite(ctx) {
    var verrou = cr.mineur && !cr.accord_parental;
    return boite('Confidentialité et visibilité', 'Par défaut, tout est privé. Vous pouvez tout effacer à tout moment.', el('div', null,
      el('div', { class: 'tj-seg', role: 'radiogroup' }, [['prive', 'Privé (moi seul)'], ['recruteurs', 'Recruteurs habilités par BE+']].map(function (x) {
        return el('button', { type: 'button', role: 'radio', 'aria-checked': cr.visibilite === x[0] ? 'true' : 'false', class: 'tj-segb' + (cr.visibilite === x[0] ? ' is-on' : ''), disabled: verrou && x[0] !== 'prive' ? true : null,
          onclick: function () { cr.visibilite = x[0]; sauver(ctx.say); ctx.redraw(); } }, x[1]);
      })),
      el('label', { class: 'eco-case' }, el('input', { type: 'checkbox', checked: !!cr.mineur, disabled: cr.mineur && cr.sql ? true : null, onchange: function (e) { cr.mineur = e.target.checked; if (cr.mineur) cr.visibilite = 'prive'; sauver(ctx.say); ctx.redraw(); } }), ' J’ai moins de 18 ans'),
      cr.mineur ? el('div', null, lab('E-mail d’un parent ou tuteur légal', inp(cr, 'tuteur_email', 'parent@exemple.fr', 200, 'email')),
        el('p', { class: 'tj-info is-warn' }, cr.accord_parental ? 'Accord parental validé par BE+ : vous pouvez rendre votre profil visible des recruteurs habilités. Les échanges avec eux restent supervisés.' : 'Profil visible de vous seul tant que BE+ n’a pas validé l’accord de votre parent ou tuteur. Aucun recruteur ne peut vous contacter directement.'),
        el('button', { type: 'button', class: 'tj-btn tj-btn-s', onclick: function () { sauver(ctx.say); ctx.say('Enregistré'); } }, 'Enregistrer')) : null,
      el('p', { class: 'tj-muted eco-d' }, 'Les recruteurs, scouts et agents sont vérifiés par BE+ avant d’avoir accès. Ils ne voient jamais votre e-mail ni votre téléphone. Le nombre de consultations de votre profil est compté par jour, sans savoir qui l’a vu.'),
      el('button', { type: 'button', class: 'tj-btn tj-btn-s tj-danger', onclick: function () { effacer(ctx); } }, 'Effacer mon profil Carrière et POTENTIEL')));
  }
  function effacer(ctx) {
    if (!window.confirm('Effacer votre profil Carrière et POTENTIEL sur cet appareil et dans votre compte ? C’est définitif.')) return;
    var fin = function () { cr = vide(); try { localStorage.removeItem(KEY); } catch (e) {} ctx.say('Profil effacé'); ctx.redraw(); };
    if (moi() && cr.sql) db(function (c) { return c.from('be_carriere').delete().eq('user_id', moi()); }).then(fin, function (e) { ctx.say(msg(e)); }); else fin();
  }
  // Accompagnement : conseils concrets, calculés sur ce que la personne a rempli. Rien d'inventé, aucune prédiction.
  function accompagnement(ctx, quoi) {
    var c = cr.carriere, p = cr.potentiel, l = [];
    if (quoi === 'carriere') {
      if (!cr.activite) l.push('Choisissez votre activité principale : les opportunités proposées en dépendront.');
      if (!c.experiences.length) l.push('Ajoutez au moins une expérience : c’est la première chose qu’un recruteur regarde.');
      if (!c.competences.length) l.push('Listez 3 à 5 compétences précises plutôt que des qualités générales.');
      if (!c.portfolio.length && /photographe|videaste|redacteur|createur/.test(cr.activite)) l.push('Ajoutez 3 réalisations à votre portfolio : un lien suffit.');
      if (!c.dispo.statut) l.push('Indiquez votre disponibilité pour que BE+ puisse vous signaler les bonnes opportunités.');
      c.contrats.forEach(function (x) { if (x.echeance) { var j = Math.round((new Date(x.echeance + 'T12:00:00') - new Date()) / 864e5); if (j >= 0 && j <= 60) l.push('« ' + x.intitule + ' » arrive à échéance dans ' + j + ' jour' + (j > 1 ? 's' : '') + '.'); } });
    } else {
      if (!p.poste) l.push('Précisez votre poste ou spécialité.');
      if (!p.forces || !p.axes) l.push('Décrivez vos points forts et vos axes de progression : c’est la base de votre programme.');
      if (!p.programme.length) l.push('Ajoutez une première action à votre programme de développement, avec une date.');
      if (!(ctx.estimations && ctx.estimations().length)) l.push('Saisissez vos matchs ou performances dans Ma trajectoire pour suivre votre progression.');
      if (cr.visibilite === 'prive' && !cr.mineur) l.push('Votre profil est privé : passez-le en « Recruteurs habilités » quand il sera complet.');
    }
    if (!l.length) l.push('Votre profil est complet. Mettez-le à jour après chaque étape importante.');
    return boite('Accompagnement', 'Conseils calculés à partir de ce que vous avez rempli. Aucun avis sur votre avenir.', el('ul', { class: 'eco-conseils' }, l.slice(0, 5).map(function (t) { return el('li', null, t); })));
  }
  // Dossier de présentation : page imprimable aux couleurs BE+ (le navigateur propose « Enregistrer en PDF »)
  function dossierPdf(ctx) {
    var c = cr.carriere, p = cr.potentiel, nom = ctx.nom || 'Mon dossier', act = (ACTIVITES.filter(function (x) { return x[0] === cr.activite; })[0] || [0, ''])[1];
    var e = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (x) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]; }); };
    var sec = function (t, items) { return items.length ? '<h2>' + t + '</h2><ul>' + items.map(function (i) { return '<li>' + i + '</li>'; }).join('') + '</ul>' : ''; };
    var h = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>' + e(nom) + ' · BE+ Carrière</title><style>@page{size:A4;margin:16mm}body{font:14px/1.5 Inter,Arial,sans-serif;color:#10283a;margin:0}' +
      'header{background:#10283a;color:#fff;padding:22px 26px;border-bottom:5px solid #f2b33d}header small{letter-spacing:.14em;text-transform:uppercase;color:#f2b33d;font-weight:800}h1{font:800 30px/1.05 "League Spartan",Arial Black,sans-serif;text-transform:uppercase;margin:6px 0 2px}' +
      'main{padding:4px 26px}h2{font:800 15px "League Spartan",Arial Black,sans-serif;text-transform:uppercase;border-bottom:2px solid #f2b33d;padding-bottom:3px;margin:18px 0 6px}ul{margin:0;padding-left:18px}.s{color:#587080;font-size:12px}' +
      '.tag{display:inline-block;border:1px solid #2f6b4f;color:#2f6b4f;font-size:10px;padding:0 4px;margin-left:4px;text-transform:uppercase}footer{margin:22px 26px;color:#587080;font-size:11px;border-top:1px solid #d3dedc;padding-top:6px}</style></head><body>' +
      '<header><small>BE+ Carrière' + (p.discipline ? ' · POTENTIEL' : '') + '</small><h1>' + e(nom) + '</h1><div>' + e([act, p.poste, p.club].filter(Boolean).join(' · ')) + '</div></header><main>' +
      (c.dispo.statut ? '<p><b>' + e({ ecoute: 'À l’écoute d’opportunités', recherche: 'En recherche active', indispo: 'Pas disponible' }[c.dispo.statut]) + '</b>' + (c.dispo.texte ? ' · ' + e(c.dispo.texte) : '') + '</p>' : '') +
      (p.discipline ? sec('Profil sportif', [['Discipline', p.discipline], ['Poste', p.poste], ['Catégorie', p.categorie], ['Niveau', p.niveau], ['Taille', p.taille && p.taille + ' cm'], ['Mobilité', p.mobilite]].filter(function (x) { return x[1]; })
        .map(function (x) { var ver = cr.verifie && cr.verifie[x[0].toLowerCase()]; return e(x[0]) + ' : ' + e(ver || x[1]) + '<span class="tag">' + (ver ? 'vérifié BE+' : 'déclaré') + '</span>'; })) : '') +
      (p.forces ? '<h2>Points forts</h2><p>' + e(p.forces) + '</p>' : '') +
      sec('Expériences', c.experiences.map(function (x) { return '<b>' + e(x.role) + '</b> · ' + e(x.structure) + ' <span class="s">' + e([x.debut, x.fin || 'en cours'].filter(Boolean).join(' → ')) + '</span>' + (x.details ? '<br>' + e(x.details) : ''); })) +
      sec('Diplômes et certifications', c.diplomes.map(function (x) { return '<b>' + e(x.intitule) + '</b>' + (x.organisme ? ' · ' + e(x.organisme) : '') + (x.annee ? ' · ' + e(x.annee) : ''); })) +
      sec('Compétences', c.competences.map(function (x) { return e(x.nom); })) +
      sec('Portfolio', c.portfolio.map(function (x) { return '<b>' + e(x.titre) + '</b>' + (x.lien ? ' · ' + e(x.lien) : ''); })) +
      sec('Objectifs', c.objectifs.filter(function (x) { return !x.fait; }).map(function (x) { return e(x.texte); })) +
      sec('Recommandations', (cr.recos || []).map(function (r) { return '« ' + e(r.contenu && r.contenu.texte) + ' »' + (r.contenu && r.contenu.signature ? ' <span class="s">' + e(r.contenu.signature) + '</span>' : ''); })) +
      '</main><footer>Dossier généré avec BE+ le ' + new Date().toLocaleDateString('fr-FR') + '. Les informations « déclarées » sont fournies par la personne ; seules celles marquées « vérifié BE+ » ont été contrôlées.</footer></body></html>';
    var w = window.open('', '_blank');
    if (!w) { ctx.say('Autorisez l’ouverture des fenêtres pour créer le PDF.'); return; }
    w.document.open(); w.document.write(h); w.document.close(); setTimeout(function () { try { w.focus(); w.print(); } catch (e) {} }, 400);
  }

  // ---------------------------------------------------------------- sondages : page publique #/sondage/<id>
  function ouvrirSondage(id, source) {
    var a0 = A(); var racine = el('div', { id: 'eco-sd', class: 'eco-sd', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Sondage BE+' });
    var st = { s: null, r: {}, fin: false, envoi: false, err: '', c: { profil: '', attente: false, lettre: false, nom: '', email: '', tel: '', partage: false, rgpd: false } };
    var retour = document.activeElement;
    function fermer() { racine.remove(); document.body.style.overflow = ''; if (/^#\/sondage\//.test(location.hash)) try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} if (retour && retour.focus) try { retour.focus(); } catch (e) {} }
    function draw() {
      racine.innerHTML = '';
      var box = el('div', { class: 'eco-sd-in' }, el('div', { class: 'eco-sd-top' }, el('span', { class: 'eco-sd-k' }, 'BE+ · Votre avis compte'), el('button', { type: 'button', class: 'eco-sd-x', onclick: fermer }, 'Fermer')));
      add(racine, box);
      if (st.err) { add(box, el('p', { class: 'eco-sd-p' }, st.err)); return; }
      if (!st.s) { add(box, el('p', { class: 'eco-sd-p' }, 'Chargement…')); return; }
      var s = st.s;
      if (st.fin) { add(box, el('h1', { class: 'eco-sd-h' }, 'Merci !'), el('p', { class: 'eco-sd-p' }, 'Votre réponse est enregistrée. Elle aide BE+ et ses partenaires à construire des services utiles, au bon prix.'), el('button', { type: 'button', class: 'eco-sd-btn', onclick: fermer }, 'Revenir à BE+')); return; }
      add(box, el('h1', { class: 'eco-sd-h' }, s.titre), s.intro ? el('p', { class: 'eco-sd-p' }, s.intro) : null, el('p', { class: 'eco-sd-m' }, (s.minutes || 3) + ' minute' + ((s.minutes || 3) > 1 ? 's' : '') + ' maximum · ' + (s.questions || []).length + ' question' + ((s.questions || []).length > 1 ? 's' : '')));
      (s.questions || []).forEach(function (q, i) {
        var k = 'q' + i, f = el('fieldset', { class: 'eco-sd-q' }, el('legend', null, (i + 1) + '. ' + q.t, q.oblig ? el('span', { class: 'eco-sd-o', 'aria-label': 'obligatoire' }, ' *') : null));
        if (q.type === 'choix' || q.type === 'multi' || q.type === 'prix') {
          (q.options || []).forEach(function (o) {
            var on = q.type === 'multi' ? (st.r[k] || []).indexOf(o) >= 0 : st.r[k] === o;
            add(f, el('label', { class: 'eco-sd-opt' + (on ? ' is-on' : '') }, el('input', { type: q.type === 'multi' ? 'checkbox' : 'radio', name: k, checked: on, onchange: function (e) {
              if (q.type === 'multi') { var l = (st.r[k] || []).filter(function (x) { return x !== o; }); if (e.target.checked) l.push(o); st.r[k] = l; } else st.r[k] = o; draw(); } }), ' ', o));
          });
        } else if (q.type === 'echelle') {
          add(f, el('div', { class: 'eco-sd-ech' }, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) { return el('button', { type: 'button', class: 'eco-sd-n' + (st.r[k] === n ? ' is-on' : ''), 'aria-pressed': st.r[k] === n ? 'true' : 'false', onclick: function () { st.r[k] = n; draw(); } }, String(n)); })),
            el('div', { class: 'eco-sd-leg' }, el('span', null, 'Pas du tout'), el('span', null, 'Énormément')));
        } else add(f, el('textarea', { class: 'eco-sd-in2', rows: '3', maxlength: '800', oninput: function (e) { st.r[k] = e.target.value; } }, st.r[k] || ''));
        add(box, f);
      });
      var c = st.c;
      add(box, el('fieldset', { class: 'eco-sd-q' }, el('legend', null, 'Vous êtes'),
        el('select', { class: 'eco-sd-in2', onchange: function (e) { c.profil = e.target.value; } }, el('option', { value: '' }, 'Choisir (facultatif)'),
          [['sportif', 'Sportif ou sportive'], ['parent', 'Parent'], ['club', 'Dirigeant de club'], ['entraineur', 'Entraîneur'], ['recruteur', 'Recruteur, agent'], ['photographe', 'Photographe, vidéaste'], ['redacteur', 'Rédacteur, créateur'],
            ['entreprise', 'Entreprise'], ['institution', 'Institution, collectivité'], ['autre', 'Autre']].map(function (x) { var o = el('option', { value: x[0] }, x[1]); if (c.profil === x[0]) o.selected = true; return o; }))));
      add(box, el('fieldset', { class: 'eco-sd-q' }, el('legend', null, 'Pour aller plus loin (facultatif)'),
        el('label', { class: 'eco-sd-opt' + (c.attente ? ' is-on' : '') }, el('input', { type: 'checkbox', checked: c.attente, onchange: function (e) { c.attente = e.target.checked; draw(); } }), ' M’inscrire sur la liste d’attente et être prévenu à l’ouverture'),
        el('label', { class: 'eco-sd-opt' + (c.lettre ? ' is-on' : '') }, el('input', { type: 'checkbox', checked: c.lettre, onchange: function (e) { c.lettre = e.target.checked; draw(); } }), ' Je manifeste mon intérêt (lettre d’intention non engageante : aucun paiement, aucun contrat)'),
        c.attente || c.lettre ? el('div', { class: 'eco-sd-contact' },
          el('input', { class: 'eco-sd-in2', placeholder: 'Nom ou structure', maxlength: '120', value: c.nom, oninput: function (e) { c.nom = e.target.value; } }),
          el('input', { class: 'eco-sd-in2', type: 'email', placeholder: 'E-mail', maxlength: '200', value: c.email, oninput: function (e) { c.email = e.target.value; } }),
          el('input', { class: 'eco-sd-in2', type: 'tel', placeholder: 'Téléphone (facultatif)', maxlength: '40', value: c.tel, oninput: function (e) { c.tel = e.target.value; } }),
          s.org_id ? el('label', { class: 'eco-sd-opt' }, el('input', { type: 'checkbox', checked: c.partage, onchange: function (e) { c.partage = e.target.checked; } }), ' J’accepte que BE+ transmette mes coordonnées au partenaire concerné par ce service') : null,
          el('label', { class: 'eco-sd-opt' }, el('input', { type: 'checkbox', checked: c.rgpd, onchange: function (e) { c.rgpd = e.target.checked; } }), ' J’accepte que BE+ garde ces coordonnées pour me recontacter à ce sujet (12 mois maximum, retrait à tout moment via Contact)')) : null));
      add(box, el('button', { type: 'button', class: 'eco-sd-btn', disabled: st.envoi ? true : null, onclick: envoyer }, st.envoi ? 'Envoi…' : 'Envoyer mes réponses'),
        el('p', { class: 'eco-sd-m' }, 'Réponses anonymes sauf si vous laissez vos coordonnées. Ce service est en cours de validation : il n’est pas encore commercialisé.'));
    }
    function envoyer() {
      var s = st.s, c = st.c, manque = (s.questions || []).filter(function (q, i) { var v = st.r['q' + i]; return q.oblig && (v == null || v === '' || (Array.isArray(v) && !v.length)); });
      if (manque.length) { alerte('Répondez à la question « ' + manque[0].t + ' ».'); return; }
      if ((c.attente || c.lettre) && !txt(c.email) && !txt(c.tel) && !moi()) { alerte('Laissez un e-mail ou un téléphone pour être prévenu.'); return; }
      if ((c.attente || c.lettre) && (txt(c.email) || txt(c.tel)) && !c.rgpd) { alerte('Cochez l’accord pour que BE+ garde vos coordonnées.'); return; }
      var interet = null, prix = null;
      (s.questions || []).forEach(function (q, i) { var v = st.r['q' + i]; if (q.type === 'echelle' && typeof v === 'number' && interet == null) interet = v; if (q.type === 'prix' && v && prix == null) { var m = String(v).replace(',', '.').match(/(\d+(?:\.\d+)?)/g); if (m) prix = parseFloat(m[m.length - 1]); if (/^(0|gratuit|rien)/i.test(v)) prix = 0; } });
      var rep = {}; (s.questions || []).forEach(function (q, i) { if (st.r['q' + i] != null) rep['q' + i] = Array.isArray(st.r['q' + i]) ? st.r['q' + i].slice(0, 12) : typeof st.r['q' + i] === 'string' ? txt(st.r['q' + i], 800) : st.r['q' + i]; });
      st.envoi = true; draw();
      db(function (cl) { return cl.rpc('be_repondre', { p_sondage: s.id, p_reponses: rep, p_profil: c.profil || null, p_interet: interet, p_prix: prix, p_attente: c.attente, p_lettre: c.lettre,
        p_nom: c.rgpd ? txt(c.nom, 120) : null, p_email: c.rgpd ? txt(c.email, 200) : null, p_tel: c.rgpd ? txt(c.tel, 40) : null, p_partage: c.rgpd && c.partage, p_source: source || 'lien' }); })
        .then(function () { st.envoi = false; st.fin = true; draw(); }, function (e) { st.envoi = false; draw(); alerte(msg(e)); });
    }
    function alerte(t) { var p = racine.querySelector('.eco-sd-alerte'); if (p) p.remove(); var b = racine.querySelector('.eco-sd-btn'); var n = el('p', { class: 'eco-sd-alerte', role: 'alert' }, t); if (b) b.parentNode.insertBefore(n, b); else racine.firstChild.appendChild(n); }
    injecterStyles(); document.body.appendChild(racine); document.body.style.overflow = 'hidden'; draw();
    racine.addEventListener('keydown', function (e) { if (e.key === 'Escape') fermer(); });
    if (!a0) { st.err = 'Les sondages ne sont pas disponibles sur cette version du site.'; draw(); return; }
    db(function (c) { return c.from('be_sondages').select('id, titre, intro, questions, minutes, statut, org_id').eq('id', id).maybeSingle(); }).then(function (s) {
      if (!s) { st.err = 'Ce sondage n’existe pas ou est terminé. Merci de votre intérêt !'; } else if (s.statut !== 'ouvert' && !etat.admin) { st.err = 'Ce sondage est terminé. Merci de votre intérêt !'; } else st.s = s;
      draw(); var f = racine.querySelector('button, input'); if (f) f.focus();
    }, function (e) { st.err = estSql(e) ? 'Les sondages BE+ ouvrent bientôt.' : 'Le sondage n’a pas pu se charger. Vérifiez votre connexion.'; draw(); });
  }
  function lienSondage(id, src) { return location.origin + '/#/sondage/' + id + (src ? '?src=' + src : ''); }
  function qrSvg(texte) {
    if (!window.qrcode) return null;
    var q = window.qrcode(0, 'M'); q.addData(texte); q.make();
    var n = q.getModuleCount(), m = 4, t = n + m * 2, d = '';
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (q.isDark(y, x)) d += 'M' + (x + m) + ' ' + (y + m) + 'h1v1h-1z';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + t + ' ' + t + '" shape-rendering="crispEdges"><rect width="' + t + '" height="' + t + '" fill="#fff"/><path d="' + d + '" fill="#10283a"/></svg>';
  }

  // ---------------------------------------------------------------- administration (onglet « Écosystème » de js/admin.js)
  var ad = { vue: 'bord', charge: false, err: '', modules: [], roles: [], orgs: [], membres: [], conds: [], sondages: [], registre: [], journal: [], chiffres: null,
    filtre: '', fEtat: '', fRole: '', choix: {}, edit: null, resultats: null, voirArch: false };
  function adCharger(ctx, force) {
    if (ad.charge && !force) return;
    ad.charge = true; ad.err = '';
    var q = function (f) { return ctx.db(f); };
    Promise.all([
      q(function (c) { return c.from('be_modules').select('*').order('ordre'); }),
      q(function (c) { return c.rpc('be_admin_roles'); }),
      q(function (c) { return c.from('be_organisations').select('*').order('nom'); }),
      q(function (c) { return c.from('be_org_membres').select('*'); }),
      q(function (c) { return c.from('be_org_conditions').select('*'); }),
      q(function (c) { return c.from('be_sondages').select('*').order('cree_le', { ascending: false }); }),
      q(function (c) { return c.from('be_intermediations').select('*').order('date_mise_en_relation', { ascending: false }).limit(2000); }),
      q(function (c) { return c.from('be_journal').select('*').order('quand', { ascending: false }).limit(200); }),
      q(function (c) { return c.rpc('be_eco_chiffres'); })
    ]).then(function (r) {
      ad.modules = r[0] || []; ad.roles = r[1] || []; ad.orgs = r[2] || []; ad.membres = r[3] || []; ad.conds = r[4] || []; ad.sondages = r[5] || []; ad.registre = r[6] || []; ad.journal = r[7] || []; ad.chiffres = r[8] || {};
      ctx.render();
    }, function (e) { ad.err = estSql(e) ? 'sql' : msg(e); ctx.render(); });
  }
  // Extensions : un autre fichier ajoute un onglet à l'administration Écosystème en poussant { id, label, vue(ctx, infos) }
  // dans window.CasaEcoOnglets (chargé avant ou après ce fichier). Évite de grossir ce fichier pour chaque partenaire.
  var EXT = (typeof window !== 'undefined' && (window.CasaEcoOnglets = window.CasaEcoOnglets || [])) || [];
  function adEnAttente() { return (ad.roles || []).filter(function (r) { return r.statut === 'demande'; }).length; }
  function adVue(ctx) {
    var E = ctx.E;
    var tete = [E('h1', { class: 'cba-h' }, 'Écosystème BE+'),
      E('p', { class: 'cba-sub' }, 'Pilotez BE+ Carrière, POTENTIEL, les accès professionnels, les organisations partenaires, les sondages et le registre des intermédiations. Chaque module s’ouvre ou se ferme ici, sans toucher au code.')];
    if (!ad.charge) { adCharger(ctx); return tete.concat(E('p', {}, 'Chargement…')); }
    if (ad.err === 'sql') return tete.concat(E('div', { class: 'cba-card' }, E('strong', {}, 'Une étape à faire une seule fois (2 minutes)'),
      E('ol', { style: 'line-height:1.8;margin:.5rem 0 .8rem;padding-left:1.2rem' },
        E('li', {}, 'Ouvrez supabase.com, connectez-vous et ouvrez le projet Casa Besports.'),
        E('li', {}, 'Dans le menu de gauche, cliquez « SQL Editor », puis « New query ».'),
        E('li', {}, 'Sur GitHub, ouvrez le fichier supabase/ecosysteme.sql du dépôt, cliquez l’icône « Copy raw file », puis collez tout dans Supabase.'),
        E('li', {}, 'Cliquez « Run » (en bas à droite). Le message « Success » s’affiche : c’est bon.'),
        E('li', {}, 'Revenez ici et cliquez « Actualiser ».')),
      E('p', { class: 'cba-sub' }, 'Tous les modules démarrent à l’état « Projet » : rien n’apparaît pour le public tant que vous ne l’ouvrez pas.'),
      E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { ad.charge = false; ctx.render(); } }, 'Actualiser')));
    if (ad.err) return tete.concat(E('div', { class: 'cba-note' }, ad.err), E('button', { type: 'button', class: 'cba-btn', onclick: function () { ad.charge = false; ctx.render(); } }, 'Réessayer'));
    var nNet = window.CasaNetwork ? window.CasaNetwork.adEnAttente() : 0;
    var onglets = [['bord', 'Tableau de bord'], ['modules', 'Modules'], ['roles', 'Rôles et accès' + (adEnAttente() ? ' (' + adEnAttente() + ')' : '')], ['orgs', 'Organisations'], ['sondages', 'Sondages'], ['network', 'BE+ Network' + (nNet ? ' (' + nNet + ')' : '')], ['registre', 'Registre'], ['journal', 'Journal']]
      .concat(EXT.filter(function (x) { return x && x.id && x.vue; }).map(function (x) { return [x.id, typeof x.label === 'function' ? x.label() : x.label]; }));   // onglets ajoutés par d'autres fichiers (js/kinsemi.js…)
    if (window.CasaPresta) onglets.splice(onglets.length - 2, 0, ['presta', 'Prestations']);   // KINSEMY Agency + indépendants (js/prestations.js)
    var nav = E('div', { class: 'eco-ad-nav', role: 'tablist' }, onglets.map(function (o) { return E('button', { type: 'button', role: 'tab', 'aria-selected': ad.vue === o[0] ? 'true' : 'false', class: 'cba-btn sm' + (ad.vue === o[0] ? ' pri' : ''), onclick: function () { ad.vue = o[0]; ad.edit = null; ad.resultats = null; ad.choix = {}; ctx.render(); } }, o[1]); }),
      E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { ad.charge = false; ctx.render(); } }, '↻ Actualiser'));
    var ext = EXT.filter(function (x) { return x && x.id === ad.vue; })[0];
    var corps = ext ? ext.vue(ctx, { orgs: ad.orgs, modules: ad.modules, recharger: function () { ad.charge = false; ctx.render(); } }) : ({ bord: adBord, modules: adModules, roles: adRoles, orgs: adOrgs, sondages: adSondages, network: adNetwork, registre: adRegistre, journal: adJournal, presta: function (c) { return window.CasaPresta.adVue(c); } })[ad.vue](ctx);
    return tete.concat(nav, corps);
  }
  // BE+ Network : volet d'administration dans js/network.js (chargé à la demande, fichier séparé)
  var netLoad = false;
  function adNetwork(ctx) {
    if (window.CasaNetwork) return window.CasaNetwork.adVue(ctx);
    if (!netLoad && window.CasaCharge && window.CASA_LIBS && window.CASA_LIBS.network) {
      netLoad = true; window.CasaCharge(window.CASA_LIBS.network).then(function () { netLoad = false; ctx.render(); }, function () { netLoad = false; ctx.toast('BE+ Network n’a pas pu se charger.'); });
    }
    return [ctx.E('p', {}, 'Chargement de BE+ Network…')];
  }
  function save(ctx, p, ok) { return ctx.db(p).then(function (r) { if (ok) ctx.toast(ok); ad.charge = false; adCharger(ctx); charger(true); return r; }, function (e) { ctx.toast(msg(e)); throw e; }); }
  function tuile(E, l, v, s) { return E('div', { class: 'eco-ad-tuile' }, E('span', {}, l), E('b', {}, String(v)), s ? E('small', {}, s) : null); }

  function adBord(ctx) {
    var E = ctx.E, k = ad.chiffres || {}, roles = k.roles || {};
    var dispo = ad.modules.filter(function (m) { return m.etat === 'disponible'; }).length;
    return [E('div', { class: 'eco-ad-tuiles' },
      tuile(E, 'Comptes', k.comptes || 0, (k.actifs_30j || 0) + ' actifs sur 30 jours'),
      tuile(E, 'Sportifs', roles.sportif || 0, (k.carrieres || 0) + ' profils Carrière'),
      tuile(E, 'Recruteurs et scouts', (roles.recruteur || 0) + (roles.scout || 0) + (roles.agent || 0), (k.potentiel_visibles || 0) + ' profils POTENTIEL visibles'),
      tuile(E, 'Professionnels', ['photographe', 'videaste', 'redacteur', 'createur', 'prestataire', 'preparateur', 'professionnel'].reduce(function (s, r) { return s + (roles[r] || 0); }, 0)),
      tuile(E, 'Partenaires', k.organisations || 0, ((roles.sponsor || 0) + (roles.institution || 0) + (roles.entreprise || 0)) + ' comptes sponsor, entreprise, institution'),
      tuile(E, 'Demandes d’accès', k.roles_en_attente || 0, 'à vérifier'),
      tuile(E, 'Sondages ouverts', k.sondages_ouverts || 0, (k.reponses || 0) + ' réponses'),
      tuile(E, 'Liste d’attente', k.liste_attente || 0, (k.lettres || 0) + ' lettres d’intention'),
      tuile(E, 'Mises en relation', k.intermediations || 0),
      tuile(E, 'Montant généré', eur(k.montant_genere), 'conclu ou réalisé'),
      tuile(E, 'Dû à BE+', eur(k.remuneration_due), eur(k.remuneration_reglee) + ' réglé'),
      tuile(E, 'Modules ouverts', dispo + ' / ' + ad.modules.length)),
      E('h2', { class: 'eco-ad-s' }, 'Par partenaire'),
      tableau(E, ['Partenaire', 'Mises en relation', 'Montant', 'Dû à BE+'], (k.par_partenaire || []).map(function (x) { return [x.nom, x.n, eur(x.montant), eur(x.du)]; }), 'Aucune mise en relation enregistrée.'),
      E('h2', { class: 'eco-ad-s' }, 'Par territoire'),
      tableau(E, ['Territoire', 'Mises en relation', 'Dû à BE+'], (k.par_territoire || []).map(function (x) { return [x.territoire, x.n, eur(x.du)]; }), 'Aucune donnée.'),
      E('p', { class: 'cba-sub' }, 'Coûts, marges et impact : à saisir dans les notes du registre et des organisations tant que la facturation réelle (Stripe en mode réel) n’est pas active.')];
  }
  function tableau(E, entetes, lignes, vide) {
    if (!lignes.length) return E('p', { class: 'cba-sub' }, vide || 'Rien.');
    return E('div', { class: 'eco-ad-tw' }, E('table', { class: 'eco-ad-t' }, E('thead', {}, E('tr', {}, entetes.map(function (h) { return E('th', {}, h); }))),
      E('tbody', {}, lignes.map(function (l) { return E('tr', {}, l.map(function (c) { return E('td', {}, c == null ? '' : c); })); }))));
  }

  function adModules(ctx) {
    var E = ctx.E;
    return [E('p', { class: 'cba-sub' }, 'Projet : vous seul. Expérimentation : vous + comptes « testeur ». Liste d’attente : présenté « bientôt » avec inscription. Disponible : ouvert. Suspendu : fermé, données gardées.'),
      ad.modules.map(function (m) {
        var o = { etat: m.etat, description: m.description || '', sondage: (m.reglages && m.reglages.sondage) || '' };
        return E('div', { class: 'cba-card eco-ad-mod' },
          E('div', { class: 'eco-ad-mod-h' }, E('div', {}, E('strong', {}, m.nom), m.partenaire ? E('span', { class: 'eco-ad-pill' }, m.partenaire) : null, E('span', { class: 'eco-ad-pill eco-' + m.etat }, ETATS[m.etat])),
            E('select', { class: 'cba-in eco-ad-sel', 'aria-label': 'État de ' + m.nom, onchange: function (e) {
              var v = e.target.value;
              if (v === 'disponible' && m.famille === 'partenaire' && !window.confirm('Rendre « ' + m.nom + ' » disponible au public ? Faites-le seulement si l’offre est validée commercialement et que le contrat avec ' + (m.partenaire || 'le partenaire') + ' est signé.')) { e.target.value = m.etat; return; }
              save(ctx, function (c) { return c.from('be_modules').update({ etat: v, maj_le: new Date().toISOString() }).eq('id', m.id).select('id'); }, m.nom + ' : ' + ETATS[v]);
            } }, Object.keys(ETATS).map(function (k) { var op = E('option', { value: k }, ETATS[k]); if (k === m.etat) op.selected = true; return op; }))),
          E('p', { class: 'cba-sub', style: 'margin:.3rem 0' }, ETATS_AIDE[m.etat]),
          m.famille === 'partenaire' ? E('p', { style: 'margin:.1rem 0 .4rem' }, E('a', { href: '#/espace/' + m.id, class: 'cba-btn sm' }, 'Ouvrir et gérer l’espace ' + (m.partenaire || m.nom))) : null,
          E('textarea', { class: 'cba-in', rows: 2, maxlength: 1000, oninput: function (e) { o.description = e.target.value; } }, o.description),
          E('label', { class: 'eco-ad-l' }, 'Sondage relié (affiché quand le module est en liste d’attente)',
            E('select', { class: 'cba-in', onchange: function (e) { o.sondage = e.target.value; } }, E('option', { value: '' }, 'Aucun'), ad.sondages.map(function (s) { var op = E('option', { value: s.id }, s.titre); if (s.id === o.sondage) op.selected = true; return op; }))),
          E('button', { type: 'button', class: 'cba-btn sm', onclick: function () {
            var reg = Object.assign({}, m.reglages || {}); if (o.sondage) reg.sondage = o.sondage; else delete reg.sondage;
            save(ctx, function (c) { return c.from('be_modules').update({ description: txt(o.description, 1000), reglages: reg }).eq('id', m.id).select('id'); }, 'Enregistré');
          } }, 'Enregistrer'),
          // BE+ Détection a son propre espace de travail (js/detection.js, supabase/detection.sql)
          m.id === 'detection' && window.CasaOuvrirDetection ? E('button', { type: 'button', class: 'cba-btn sm pri', style: 'margin-left:.4rem', onclick: function () { window.CasaOuvrirDetection(); } }, 'Ouvrir l’espace Détection') : null);
      })];
  }

  function adRoles(ctx) {
    var E = ctx.E, f = ad.filtre.toLowerCase();
    var l = ad.roles.filter(function (r) { return (!ad.fRole || r.role === ad.fRole) && (!ad.fEtat || r.statut === ad.fEtat) && (!f || [r.email, r.nom, r.structure].join(' ').toLowerCase().indexOf(f) >= 0); });
    var n = { email: '', role: 'recruteur', structure: '' };
    var ids = Object.keys(ad.choix).filter(function (k) { return ad.choix[k]; });
    return [E('div', { class: 'cba-card' }, E('strong', {}, 'Donner un rôle à un compte existant'),
        E('p', { class: 'cba-sub', style: 'margin:.2rem 0 .5rem' }, 'Un même compte peut cumuler plusieurs rôles. Vérifiez avant d’activer un recruteur ou un agent : licence d’agent sportif (FFF, FFBB…), structure, identité.'),
        E('div', { class: 'eco-ad-row' }, E('input', { class: 'cba-in', type: 'email', placeholder: 'Adresse e-mail du compte BE+', oninput: function (e) { n.email = e.target.value; } }),
          E('select', { class: 'cba-in', onchange: function (e) { n.role = e.target.value; } }, Object.keys(ROLES).map(function (k) { var o = E('option', { value: k }, ROLES[k]); if (k === n.role) o.selected = true; return o; })),
          E('input', { class: 'cba-in', placeholder: 'Structure (facultatif)', oninput: function (e) { n.structure = e.target.value; } }),
          E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { if (!txt(n.email)) { ctx.toast('Indiquez l’adresse e-mail.'); return; }
            save(ctx, function (c) { return c.rpc('be_admin_donner_role', { p_email: txt(n.email), p_role: n.role, p_structure: txt(n.structure) || null, p_expire: null }); }, 'Rôle donné'); } }, 'Donner'))),
      filtres(ctx, [['', 'Tous les rôles']].concat(Object.keys(ROLES).map(function (k) { return [k, ROLES[k]]; })), 'fRole', [['', 'Tous les statuts'], ['demande', 'Demandes'], ['actif', 'Actifs'], ['suspendu', 'Suspendus'], ['refuse', 'Refusés']]),
      E('div', { class: 'eco-ad-row' }, E('span', { class: 'cba-sub', style: 'margin:0' }, l.length + ' rôle' + (l.length > 1 ? 's' : '') + (ids.length ? ' · ' + ids.length + ' sélectionné' + (ids.length > 1 ? 's' : '') : '')),
        ids.length ? [['actif', 'Activer'], ['suspendu', 'Suspendre'], ['refuse', 'Refuser']].map(function (x) { return E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { save(ctx, function (c) { return c.from('be_roles').update({ statut: x[0] }).in('id', ids).select('id'); }, ids.length + ' mis à jour').then(function () { ad.choix = {}; }); } }, x[1]); }) : null,
        E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { csv('roles-be.csv', ['E-mail', 'Nom', 'Rôle', 'Statut', 'Structure', 'Vérifié le', 'Demandé le'], l.map(function (r) { return [r.email, r.nom, ROLES[r.role] || r.role, r.statut, r.structure, r.verifie_le, r.cree_le]; })); } }, 'Exporter')),
      l.map(function (r) {
        return E('div', { class: 'cba-card eco-ad-li' }, E('label', { class: 'eco-ad-chk' }, E('input', { type: 'checkbox', checked: !!ad.choix[r.id], onchange: function (e) { ad.choix[r.id] = e.target.checked; ctx.render(); }, 'aria-label': 'Sélectionner' })),
          E('div', { class: 'eco-ad-li-t' }, E('strong', {}, r.nom || r.email), E('span', { class: 'eco-ad-pill' }, ROLES[r.role] || r.role), E('span', { class: 'eco-ad-pill eco-r-' + r.statut }, { demande: 'Demande', actif: 'Actif', suspendu: 'Suspendu', refuse: 'Refusé' }[r.statut]),
            E('div', { class: 'cba-sub', style: 'margin:.2rem 0 0' }, [r.email, r.structure, r.justificatif ? 'Justificatif : ' + r.justificatif : '', r.verifie_le ? 'vérifié le ' + dateFr(r.verifie_le) : 'demandé le ' + dateFr(r.cree_le)].filter(Boolean).join(' · '))),
          E('div', { class: 'eco-ad-act' }, r.statut !== 'actif' ? E('button', { type: 'button', class: 'cba-btn sm pri', onclick: function () { save(ctx, function (c) { return c.from('be_roles').update({ statut: 'actif' }).eq('id', r.id).select('id'); }, 'Rôle activé'); } }, '✓ Activer') : null,
            r.statut === 'actif' ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { save(ctx, function (c) { return c.from('be_roles').update({ statut: 'suspendu' }).eq('id', r.id).select('id'); }, 'Rôle suspendu'); } }, 'Suspendre') : null,
            r.statut === 'demande' ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { var m = window.prompt('Motif du refus (visible par la personne) :', ''); if (m == null) return; save(ctx, function (c) { return c.from('be_roles').update({ statut: 'refuse', note_admin: txt(m, 2000) }).eq('id', r.id).select('id'); }, 'Demande refusée'); } }, 'Refuser') : null,
            E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { if (!window.confirm('Retirer ce rôle ?')) return; save(ctx, function (c) { return c.from('be_roles').delete().eq('id', r.id).select('id'); }, 'Rôle retiré'); } }, 'Retirer')));
      }),
      E('h2', { class: 'eco-ad-s' }, 'Profils POTENTIEL à vérifier'),
      E('p', { class: 'cba-sub' }, 'Pour marquer une donnée « vérifiée » (taille, poste, niveau…) ou valider l’accord parental d’un mineur, ouvrez Supabase › Table editor › be_carriere. Un écran dédié viendra avec la phase Détection.')];
  }
  function filtres(ctx, opts1, cle1, opts2) {
    var E = ctx.E;
    return E('div', { class: 'eco-ad-row' }, E('input', { class: 'cba-in', type: 'search', placeholder: 'Rechercher', value: ad.filtre, oninput: function (e) { ad.filtre = e.target.value; clearTimeout(ad.tf); ad.tf = setTimeout(ctx.render, 250); } }),
      opts1 ? E('select', { class: 'cba-in', onchange: function (e) { ad[cle1] = e.target.value; ctx.render(); } }, opts1.map(function (x) { var o = E('option', { value: x[0] }, x[1]); if (x[0] === ad[cle1]) o.selected = true; return o; })) : null,
      opts2 ? E('select', { class: 'cba-in', onchange: function (e) { ad.fEtat = e.target.value; ctx.render(); } }, opts2.map(function (x) { var o = E('option', { value: x[0] }, x[1]); if (x[0] === ad.fEtat) o.selected = true; return o; })) : null);
  }

  function adOrgs(ctx) {
    var E = ctx.E;
    // « Ouvrir » : la fiche s'ouvre à la place de la ligne (js/sur-place.js), pas en haut de la rubrique
    var ouvert = ad.edit && ad.edit.t === 'org' ? ad.edit.o : null;
    return [E('p', { class: 'cba-sub' }, 'Un espace de travail par organisation partenaire (A2I, KINSEMY Agency, KINSEMI, CCCIBW, clubs, sponsors…). Chaque organisation ne voit que ses propres données. Les conditions commerciales restent visibles de vous seul.'),
      E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { ad.edit = { t: 'org', o: { nom: '', type: 'partenaire', territoire: '', modules: [], statut: 'pilote', site: '' } }; ctx.render(); } }, '+ Nouvelle organisation'),
      ad.orgs.length || ouvert ? CasaSurPlace.liste(ad.orgs, ouvert, function (g) {
        var mb = ad.membres.filter(function (m) { return m.org_id === g.id; });
        return E('div', { class: 'cba-card eco-ad-li' }, E('div', { class: 'eco-ad-li-t' }, E('strong', {}, g.nom), E('span', { class: 'eco-ad-pill' }, g.type), E('span', { class: 'eco-ad-pill' }, { pilote: 'Pilote', actif: 'Actif', suspendu: 'Suspendu', archive: 'Archivé' }[g.statut]),
          E('div', { class: 'cba-sub', style: 'margin:.2rem 0 0' }, [g.territoire, mb.length + ' collaborateur' + (mb.length > 1 ? 's' : ''), (g.modules || []).length ? 'Modules : ' + g.modules.join(', ') : 'Aucun module'].filter(Boolean).join(' · '))),
          E('div', { class: 'eco-ad-act' }, E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { ad.edit = { t: 'org', o: JSON.parse(JSON.stringify(g)) }; ctx.render(); } }, 'Ouvrir')));
      }, function (o) { return adOrgForm(ctx, o); }) : E('p', { class: 'cba-sub' }, 'Aucune organisation. Commencez par les quatre partenaires pilotes, à l’état « Pilote ».')];
  }
  function adOrgForm(ctx, o) {
    var E = ctx.E, cond = Object.assign({ org_id: o.id, remuneration: '', taux_commission: '', forfait_mensuel: '', contreparties: '', contrat_signe: false, echeance: '', notes: '' }, ad.conds.filter(function (c) { return c.org_id === o.id; })[0] || {});
    var mb = ad.membres.filter(function (m) { return m.org_id === o.id; }), nv = { email: '', perms: ['tableau'] };
    var champ = function (l, k, obj, type) { return E('label', { class: 'eco-ad-l' }, l, E('input', { class: 'cba-in', type: type || 'text', value: obj[k] == null ? '' : obj[k], oninput: function (e) { obj[k] = e.target.value; } })); };
    var nomRole = function (uid) { var r = ad.roles.filter(function (x) { return x.user_id === uid; })[0]; return r ? (r.nom || r.email) : uid.slice(0, 8) + '…'; };
    return [E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { ad.edit = null; ctx.render(); } }, '✕ Fermer'),
      E('div', { class: 'cba-card' }, E('strong', {}, o.id ? o.nom : 'Nouvelle organisation'),
        champ('Nom', 'nom', o),
        E('label', { class: 'eco-ad-l' }, 'Type', E('select', { class: 'cba-in', onchange: function (e) { o.type = e.target.value; } }, ['partenaire', 'sponsor', 'institution', 'club', 'entreprise', 'agence', 'prestataire'].map(function (k) { var op = E('option', { value: k }, k); if (k === o.type) op.selected = true; return op; }))),
        champ('Territoire (Manche, Normandie, Afrique centrale…)', 'territoire', o), champ('Site', 'site', o, 'url'),
        E('label', { class: 'eco-ad-l' }, 'Statut', E('select', { class: 'cba-in', onchange: function (e) { o.statut = e.target.value; } }, [['pilote', 'Pilote'], ['actif', 'Actif'], ['suspendu', 'Suspendu'], ['archive', 'Archivé']].map(function (k) { var op = E('option', { value: k[0] }, k[1]); if (k[0] === o.statut) op.selected = true; return op; }))),
        E('div', { class: 'eco-ad-l' }, 'Modules ouverts à cette organisation', E('div', { class: 'eco-ad-chips' }, ad.modules.map(function (m) { return E('label', { class: 'eco-ad-chip' }, E('input', { type: 'checkbox', checked: (o.modules || []).indexOf(m.id) >= 0, onchange: function (e) { o.modules = (o.modules || []).filter(function (x) { return x !== m.id; }); if (e.target.checked) o.modules.push(m.id); } }), ' ' + m.nom); }))),
        E('button', { type: 'button', class: 'cba-btn pri', onclick: function () {
          if (!txt(o.nom)) { ctx.toast('Indiquez le nom.'); return; }
          var row = { nom: txt(o.nom, 120), type: o.type, territoire: txt(o.territoire, 120) || null, modules: o.modules || [], statut: o.statut, site: /^https?:\/\//.test(o.site || '') ? txt(o.site, 300) : null };
          save(ctx, function (c) { return o.id ? c.from('be_organisations').update(row).eq('id', o.id).select('*') : c.from('be_organisations').insert(row).select('*'); }, 'Organisation enregistrée').then(function (r) { if (r && r[0]) ad.edit = { t: 'org', o: r[0] }; ctx.render(); });
        } }, 'Enregistrer')),
      o.id ? E('div', { class: 'cba-card' }, E('strong', {}, 'Collaborateurs et permissions'),
        E('p', { class: 'cba-sub', style: 'margin:.2rem 0 .5rem' }, 'Le gestionnaire peut ensuite ajouter ses propres collaborateurs. Chaque permission est individuelle.'),
        mb.map(function (m) { return E('div', { class: 'eco-ad-row' }, E('span', {}, nomRole(m.user_id) + (m.gestionnaire ? ' · gestionnaire' : '') + ' · ' + (m.permissions || []).map(function (p) { return PERMS[p] || p; }).join(', ')),
          E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { save(ctx, function (c) { return c.from('be_org_membres').update({ gestionnaire: !m.gestionnaire }).eq('org_id', o.id).eq('user_id', m.user_id).select('org_id'); }, 'Mis à jour'); } }, m.gestionnaire ? 'Retirer gestionnaire' : 'Nommer gestionnaire'),
          E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { if (!window.confirm('Retirer ce collaborateur ?')) return; save(ctx, function (c) { return c.from('be_org_membres').delete().eq('org_id', o.id).eq('user_id', m.user_id).select('org_id'); }, 'Retiré'); } }, 'Retirer')); }),
        E('div', { class: 'eco-ad-row' }, E('input', { class: 'cba-in', type: 'email', placeholder: 'E-mail du compte BE+', oninput: function (e) { nv.email = e.target.value; } })),
        E('div', { class: 'eco-ad-chips' }, Object.keys(PERMS).map(function (p) { return E('label', { class: 'eco-ad-chip' }, E('input', { type: 'checkbox', checked: nv.perms.indexOf(p) >= 0, onchange: function (e) { nv.perms = nv.perms.filter(function (x) { return x !== p; }); if (e.target.checked) nv.perms.push(p); } }), ' ' + PERMS[p]); })),
        E('button', { type: 'button', class: 'cba-btn', onclick: function () { if (!txt(nv.email)) { ctx.toast('Indiquez l’adresse.'); return; } save(ctx, function (c) { return c.rpc('be_org_collaborateur', { p_org: o.id, p_email: txt(nv.email), p_permissions: nv.perms, p_retirer: false }); }, 'Collaborateur ajouté'); } }, 'Ajouter')) : null,
      o.id ? E('div', { class: 'cba-card' }, E('strong', {}, 'Conditions commerciales (visibles de vous seul)'),
        champ('Mode de rémunération de BE+', 'remuneration', cond), champ('Taux de commission (%)', 'taux_commission', cond, 'number'), champ('Forfait mensuel (€ HT)', 'forfait_mensuel', cond, 'number'),
        E('label', { class: 'eco-ad-l' }, 'Contreparties non financières (réseau, locaux, experts, diffusion…)', E('textarea', { class: 'cba-in', rows: 3, oninput: function (e) { cond.contreparties = e.target.value; } }, cond.contreparties || '')),
        champ('Échéance', 'echeance', cond, 'date'),
        E('label', { class: 'eco-ad-chip' }, E('input', { type: 'checkbox', checked: !!cond.contrat_signe, onchange: function (e) { cond.contrat_signe = e.target.checked; } }), ' Contrat signé'),
        E('label', { class: 'eco-ad-l' }, 'Notes (coûts, marge, impact)', E('textarea', { class: 'cba-in', rows: 3, oninput: function (e) { cond.notes = e.target.value; } }, cond.notes || '')),
        E('button', { type: 'button', class: 'cba-btn pri', onclick: function () {
          var row = { org_id: o.id, remuneration: txt(cond.remuneration, 2000) || null, taux_commission: cond.taux_commission === '' || cond.taux_commission == null ? null : Math.max(0, Math.min(100, +cond.taux_commission)),
            forfait_mensuel: cond.forfait_mensuel === '' || cond.forfait_mensuel == null ? null : Math.max(0, +cond.forfait_mensuel), contreparties: txt(cond.contreparties, 4000) || null, contrat_signe: !!cond.contrat_signe, echeance: cond.echeance || null, notes: txt(cond.notes, 4000) || null };
          save(ctx, function (c) { return c.from('be_org_conditions').upsert(row, { onConflict: 'org_id' }).select('org_id'); }, 'Conditions enregistrées');
        } }, 'Enregistrer les conditions')) : null];
  }

  function adSondages(ctx) {
    var E = ctx.E;
    var ouvert = ad.edit && ad.edit.t === 'sondage' ? ad.edit.o : null;
    if (ad.resultats) return adResultats(ctx);
    return [E('p', { class: 'cba-sub' }, 'Testez chaque offre avant de la lancer : 3 minutes maximum, lien public, QR code, notification. Les offres restent à l’état « Projet » ou « Liste d’attente » tant que les réponses ne les valident pas.'),
      E('div', { class: 'eco-ad-row' }, E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { ad.edit = { t: 'sondage', o: { titre: '', intro: '', module_id: '', org_id: '', cible: [], questions: [], statut: 'brouillon', sans_compte: true, minutes: 3 } }; ctx.render(); } }, '+ Nouveau sondage'),
        E('button', { type: 'button', class: 'cba-btn', onclick: function () { modelesSondages(ctx); } }, 'Créer les 4 sondages partenaires (modèles)')),
      ad.sondages.length || ouvert ? CasaSurPlace.liste(ad.sondages, ouvert, function (s) {
        var mod = ad.modules.filter(function (m) { return m.id === s.module_id; })[0];
        return E('div', { class: 'cba-card eco-ad-li' }, E('div', { class: 'eco-ad-li-t' }, E('strong', {}, s.titre), E('span', { class: 'eco-ad-pill' }, { brouillon: 'Brouillon', ouvert: 'Ouvert', ferme: 'Fermé' }[s.statut]),
          E('div', { class: 'cba-sub', style: 'margin:.2rem 0 0' }, [mod ? mod.nom : '', (s.questions || []).length + ' questions', s.sans_compte ? 'sans compte' : 'compte requis', 'créé le ' + dateFr(s.cree_le)].filter(Boolean).join(' · '))),
          E('div', { class: 'eco-ad-act' }, E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { ad.edit = { t: 'sondage', o: JSON.parse(JSON.stringify(s)) }; ctx.render(); } }, 'Modifier'),
            E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { ad.resultats = { s: s, rows: null }; ctx.render(); ctx.db(function (c) { return c.rpc('be_sondage_resultats', { p_sondage: s.id }); }).then(function (r) { ad.resultats.rows = r || []; ctx.render(); }, function (e) { ctx.toast(msg(e)); }); } }, 'Résultats'),
            E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { ouvrirSondage(s.id, 'site'); } }, 'Aperçu'),
            s.statut !== 'ouvert' ? E('button', { type: 'button', class: 'cba-btn sm pri', onclick: function () { if (!(s.questions || []).length) { ctx.toast('Ajoutez au moins une question.'); return; } save(ctx, function (c) { return c.from('be_sondages').update({ statut: 'ouvert' }).eq('id', s.id).select('id'); }, 'Sondage ouvert'); } }, 'Ouvrir')
              : E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { save(ctx, function (c) { return c.from('be_sondages').update({ statut: 'ferme', ferme_le: new Date().toISOString() }).eq('id', s.id).select('id'); }, 'Sondage fermé'); } }, 'Fermer')));
      }, function (o) { return adSondageForm(ctx, o); }) : E('p', { class: 'cba-sub' }, 'Aucun sondage.')];
  }
  function adSondageForm(ctx, o) {
    var E = ctx.E;
    var qs = o.questions || (o.questions = []);
    var lien = o.id ? lienSondage(o.id, 'lien') : '', qr = o.id ? qrSvg(lienSondage(o.id, 'qr')) : null;
    return [E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { ad.edit = null; ctx.render(); } }, '✕ Fermer'),
      E('div', { class: 'cba-card' },
        E('label', { class: 'eco-ad-l' }, 'Titre', E('input', { class: 'cba-in', value: o.titre, maxlength: 140, oninput: function (e) { o.titre = e.target.value; } })),
        E('label', { class: 'eco-ad-l' }, 'Introduction (pourquoi on demande, 2 phrases)', E('textarea', { class: 'cba-in', rows: 2, maxlength: 1200, oninput: function (e) { o.intro = e.target.value; } }, o.intro || '')),
        E('div', { class: 'eco-ad-row' },
          E('label', { class: 'eco-ad-l' }, 'Module testé', E('select', { class: 'cba-in', onchange: function (e) { o.module_id = e.target.value; } }, E('option', { value: '' }, 'Aucun'), ad.modules.map(function (m) { var op = E('option', { value: m.id }, m.nom); if (m.id === o.module_id) op.selected = true; return op; }))),
          E('label', { class: 'eco-ad-l' }, 'Partenaire (voit les résultats)', E('select', { class: 'cba-in', onchange: function (e) { o.org_id = e.target.value; } }, E('option', { value: '' }, 'Aucun'), ad.orgs.map(function (g) { var op = E('option', { value: g.id }, g.nom); if (g.id === o.org_id) op.selected = true; return op; })))),
        E('div', { class: 'eco-ad-l' }, 'Profils visés (pour la notification ciblée)', E('div', { class: 'eco-ad-chips' }, ['sportif', 'parent', 'club', 'entraineur', 'recruteur', 'photographe', 'redacteur', 'entreprise', 'institution'].map(function (p) {
          return E('label', { class: 'eco-ad-chip' }, E('input', { type: 'checkbox', checked: (o.cible || []).indexOf(p) >= 0, onchange: function (e) { o.cible = (o.cible || []).filter(function (x) { return x !== p; }); if (e.target.checked) o.cible.push(p); } }), ' ' + p); }))),
        E('label', { class: 'eco-ad-chip' }, E('input', { type: 'checkbox', checked: o.sans_compte !== false, onchange: function (e) { o.sans_compte = e.target.checked; } }), ' Ouvert sans compte (lien public et QR code)'),
        E('h2', { class: 'eco-ad-s' }, 'Questions (' + qs.length + ' / 12, environ 15 secondes chacune)'),
        qs.map(function (q, i) {
          return E('div', { class: 'eco-ad-q' }, E('div', { class: 'eco-ad-row' }, E('input', { class: 'cba-in', value: q.t, maxlength: 200, placeholder: 'Question', oninput: function (e) { q.t = e.target.value; } }),
            E('select', { class: 'cba-in', onchange: function (e) { q.type = e.target.value; ctx.render(); } }, Object.keys(Q_TYPES).map(function (k) { var op = E('option', { value: k }, Q_TYPES[k]); if (k === q.type) op.selected = true; return op; })),
            E('label', { class: 'eco-ad-chip' }, E('input', { type: 'checkbox', checked: !!q.oblig, onchange: function (e) { q.oblig = e.target.checked; } }), ' obligatoire'),
            E('button', { type: 'button', class: 'cba-btn sm', 'aria-label': 'Monter', onclick: function () { if (i) { qs.splice(i - 1, 0, qs.splice(i, 1)[0]); ctx.render(); } } }, '↑'),
            E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { qs.splice(i, 1); ctx.render(); } }, 'Retirer')),
            /choix|multi|prix/.test(q.type) ? E('textarea', { class: 'cba-in', rows: 2, placeholder: 'Une réponse par ligne' + (q.type === 'prix' ? ' (ex. « Gratuit uniquement », « Jusqu’à 9,90 €/mois »…)' : ''), oninput: function (e) { q.options = e.target.value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 10); } }, (q.options || []).join('\n')) : null);
        }),
        qs.length < 12 ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { qs.push({ t: '', type: 'choix', options: [], oblig: false }); ctx.render(); } }, '+ Question') : null,
        E('div', { class: 'eco-ad-row', style: 'margin-top:.8rem' }, E('button', { type: 'button', class: 'cba-btn pri', onclick: function () {
          if (!txt(o.titre)) { ctx.toast('Indiquez un titre.'); return; }
          var qq = qs.filter(function (q) { return txt(q.t); }).map(function (q) { return { t: txt(q.t, 200), type: q.type, oblig: !!q.oblig, options: /choix|multi|prix/.test(q.type) ? (q.options || []) : undefined }; });
          var row = { titre: txt(o.titre, 140), intro: txt(o.intro, 1200) || null, module_id: o.module_id || null, org_id: o.org_id || null, cible: o.cible || [], questions: qq, sans_compte: o.sans_compte !== false, minutes: Math.min(3, Math.max(1, Math.ceil(qq.length * 15 / 60) + 1)) };
          save(ctx, function (c) { return o.id ? c.from('be_sondages').update(row).eq('id', o.id).select('*') : c.from('be_sondages').insert(row).select('*'); }, 'Sondage enregistré').then(function (r) { if (r && r[0]) ad.edit = { t: 'sondage', o: r[0] }; ctx.render(); });
        } }, 'Enregistrer'))),
      o.id ? E('div', { class: 'cba-card' }, E('strong', {}, 'Diffuser'),
        E('p', { class: 'cba-sub', style: 'margin:.2rem 0 .5rem' }, o.statut === 'ouvert' ? 'Le sondage est ouvert.' : 'Ouvrez le sondage (liste des sondages › « Ouvrir ») avant de le diffuser.'),
        E('div', { class: 'eco-ad-row' }, E('input', { class: 'cba-in', readonly: true, value: lien, onfocus: function (e) { e.target.select(); } }),
          E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { try { navigator.clipboard.writeText(lien); ctx.toast('Lien copié'); } catch (e) { ctx.toast(lien); } } }, 'Copier le lien')),
        qr ? E('div', { class: 'eco-ad-qr', html: qr }) : null,
        qr ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { var a2 = document.createElement('a'); a2.href = URL.createObjectURL(new Blob([qr], { type: 'image/svg+xml' })); a2.download = 'qr-sondage-be.svg'; a2.click(); } }, 'Télécharger le QR code (SVG)') : null,
        E('p', { class: 'cba-sub' }, 'Notification : Espace admin › Notifications, collez ce lien dans « Lien » (avec une image si vous voulez). Ajoutez ?src=notification au bout pour mesurer la source.')) : null];
  }
  function adResultats(ctx) {
    var E = ctx.E, s = ad.resultats.s, rows = ad.resultats.rows;
    var back = E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { ad.resultats = null; ctx.render(); } }, '← Sondages');
    if (!rows) return [back, E('p', {}, 'Chargement…')];
    var n = rows.length, moy = function (k) { var v = rows.map(function (r) { return r[k]; }).filter(function (x) { return x != null; }); return v.length ? (v.reduce(function (a2, b) { return a2 + +b; }, 0) / v.length) : null; };
    var interet = moy('interet'), prix = rows.map(function (r) { return r.prix_max; }).filter(function (x) { return x != null; }).sort(function (a2, b) { return a2 - b; });
    var med = prix.length ? prix[Math.floor(prix.length / 2)] : null;
    var blocs = (s.questions || []).map(function (q, i) {
      var k = 'q' + i, cpt = {};
      rows.forEach(function (r) { var v = r.reponses && r.reponses[k]; if (v == null || v === '') return; (Array.isArray(v) ? v : [v]).forEach(function (x) { cpt[x] = (cpt[x] || 0) + 1; }); });
      var tot = Object.keys(cpt).reduce(function (a2, x) { return a2 + cpt[x]; }, 0);
      if (q.type === 'texte') return E('div', { class: 'cba-card' }, E('strong', {}, q.t), E('ul', {}, Object.keys(cpt).slice(0, 50).map(function (x) { return E('li', {}, x); })));
      var cles = q.type === 'echelle' ? Object.keys(cpt).sort(function (a2, b) { return a2 - b; }) : Object.keys(cpt).sort(function (a2, b) { return cpt[b] - cpt[a2]; });
      return E('div', { class: 'cba-card' }, E('strong', {}, q.t), cles.map(function (x) { var p = tot ? Math.round(cpt[x] / tot * 100) : 0;
        return E('div', { class: 'eco-ad-bar' }, E('span', {}, x), E('i', { style: 'width:' + p + '%' }), E('b', {}, p + ' % (' + cpt[x] + ')')); }));
    });
    return [back, E('h2', { class: 'eco-ad-s' }, s.titre),
      E('div', { class: 'eco-ad-tuiles' }, tuile(E, 'Réponses', n), tuile(E, 'Intérêt moyen', interet == null ? '—' : interet.toFixed(1) + ' / 10'), tuile(E, 'Prix médian accepté', med == null ? '—' : eur(med)),
        tuile(E, 'Liste d’attente', rows.filter(function (r) { return r.liste_attente; }).length), tuile(E, 'Lettres d’intention', rows.filter(function (r) { return r.lettre_intention; }).length)),
      E('p', { class: 'cba-sub' }, 'Lecture prudente : en dessous de 30 réponses par public, les pourcentages sont des tendances, pas une validation.'),
      E('button', { type: 'button', class: 'cba-btn', onclick: function () {
        csv('sondage-' + s.id.slice(0, 8) + '.csv', ['Date', 'Profil', 'Intérêt', 'Prix max', 'Liste d’attente', 'Lettre d’intention', 'Nom', 'E-mail', 'Téléphone', 'Source'].concat((s.questions || []).map(function (q) { return q.t; })),
          rows.map(function (r) { return [r.cree_le, r.profil, r.interet, r.prix_max, r.liste_attente ? 'oui' : '', r.lettre_intention ? 'oui' : '', r.contact_nom, r.contact_email, r.contact_tel, r.source].concat((s.questions || []).map(function (q, i) { var v = r.reponses && r.reponses['q' + i]; return Array.isArray(v) ? v.join(' | ') : v; })); }));
      } }, 'Exporter les réponses (tableur)'), blocs];
  }
  // Les 4 sondages proposés pour les offres partenaires (créés en brouillon : rien n'est diffusé tant que vous ne les ouvrez pas)
  function modelesSondages(ctx) {
    var m = function (module, titre, intro, cible, qs) { return { module_id: module, titre: titre, intro: intro, cible: cible, questions: qs, statut: 'brouillon', sans_compte: true, minutes: 3 }; };
    var prix = function (t, o) { return { t: t, type: 'prix', oblig: false, options: o }; }, ch = function (t, o, multi) { return { t: t, type: multi ? 'multi' : 'choix', oblig: true, options: o }; }, ech = function (t) { return { t: t, type: 'echelle', oblig: true }; };
    var lot = [
      m('a2i', 'Devenir propriétaire quand on vit du sport', 'BE+ prépare avec un partenaire une série « Devenir propriétaire » : éducation financière, simulateurs indicatifs, rendez-vous. Votre avis décide si nous la lançons.', ['sportif', 'entraineur', 'parent'],
        [ech('Ce sujet vous intéresse-t-il ?'), ch('Votre situation', ['Locataire', 'Propriétaire', 'Chez mes parents', 'Autre']), ch('Votre projet', ['Acheter dans les 12 mois', 'Acheter dans 1 à 3 ans', 'Pas de projet', 'Investir'], false),
          ch('Ce qui vous aiderait le plus', ['Articles et vidéos', 'Webinaire', 'Simulateur', 'Rendez-vous avec un conseiller'], true), prix('Payeriez-vous pour un accompagnement personnalisé ?', ['Non, gratuit uniquement', 'Jusqu’à 49 €', 'Jusqu’à 149 €', 'Plus de 149 €'])]),
      m('kinsemy', 'Votre image de sportif ou de créateur', 'BE+ et une agence partenaire préparent un « Pack Image » : shooting, portrait vidéo, highlights, dossier de sponsoring. Dites-nous ce qui compte pour vous.', ['sportif', 'photographe', 'redacteur'],
        [ech('Un accompagnement de votre image vous intéresse-t-il ?'), ch('Ce dont vous avez besoin', ['Photos professionnelles', 'Vidéo highlights', 'Portrait vidéo', 'Dossier de sponsoring', 'Réseaux sociaux'], true),
          prix('Budget envisageable pour un pack complet', ['Moins de 150 €', '150 à 400 €', '400 à 990 €', 'Plus de 990 €']), ch('Qui pourrait le financer ?', ['Moi-même', 'Mon club', 'Un sponsor', 'Je ne sais pas'])]),
      m('kinsemi', 'Financer le développement des clubs', 'BE+ prépare un espace où les entreprises financent des projets de clubs et de jeunes sportifs (équipements, formations, accès BE+), avec un rapport d’impact.', ['club', 'entreprise', 'institution'],
        [ch('Vous êtes', ['Club ou association', 'Entreprise', 'Collectivité', 'Autre']), ech('Ce service vous intéresse-t-il ?'), ch('Projets prioritaires', ['Équipements', 'Formation des éducateurs', 'Jeunes sportifs', 'Inclusion et handisport', 'Vidéo et visibilité'], true),
          prix('Pour une entreprise : budget annuel envisageable', ['Moins de 1 000 €', '1 000 à 5 000 €', '5 000 à 20 000 €', 'Plus de 20 000 €', 'Je suis un club']), ch('Ce qui compte le plus', ['Rapport d’impact RSE', 'Visibilité', 'Avantage fiscal', 'Lien avec le territoire'], true)]),
      m('cccibw', 'Le sport qui relie l’Europe et l’Afrique centrale', 'BE+ prépare avec un réseau institutionnel un espace international : opportunités, détection à distance, relations entre clubs, portraits « Le sport qui relie ».', ['sportif', 'club', 'institution', 'entreprise'],
        [ech('Ce projet vous intéresse-t-il ?'), ch('Votre lien avec l’Afrique centrale', ['J’y vis', 'Diaspora', 'Partenaire ou entreprise', 'Club', 'Aucun']), ch('Ce qui vous serait utile', ['Détection à distance', 'Relations entre clubs', 'Opportunités professionnelles', 'Événements et masterclass', 'Mobilité sportive'], true),
          prix('Un recruteur paierait-il pour un accès dédié ?', ['Non', 'Jusqu’à 49 €/mois', 'Jusqu’à 149 €/mois', 'Sur devis']), { t: 'Une idée ou un besoin à nous signaler ?', type: 'texte', oblig: false }])
    ];
    lot.forEach(function (x) { var g = ad.orgs.filter(function (o) { return o.modules && o.modules.indexOf(x.module_id) >= 0; })[0]; if (g) x.org_id = g.id; });
    save(ctx, function (c) { return c.from('be_sondages').insert(lot).select('id'); }, '4 sondages créés en brouillon');
  }

  function adRegistre(ctx) {
    var E = ctx.E;
    var ouvert = ad.edit && ad.edit.t === 'inter' ? ad.edit.o : null;
    var f = ad.filtre.toLowerCase();
    var l = ad.registre.filter(function (r) { return (ad.voirArch || r.etat !== 'archivee') && (!ad.fEtat || r.etat === ad.fEtat) && (!ad.fRole || r.org_id === ad.fRole) && (!f || [r.ref, r.partie_a, r.partie_b, r.prestation, r.territoire].join(' ').toLowerCase().indexOf(f) >= 0); });
    var ids = Object.keys(ad.choix).filter(function (k) { return ad.choix[k]; });
    var som = function (k) { return l.reduce(function (s, r) { return s + (+r[k] || 0); }, 0); };
    var org = function (id) { var g = ad.orgs.filter(function (o) { return o.id === id; })[0]; return g ? g.nom : ''; };
    return [E('p', { class: 'cba-sub' }, 'Chaque mise en relation générée par BE+ : origine, parties, partenaire, négociation, montant, rémunération due, échéances, règlements, justificatifs, litiges. Aucune commission sur un transfert, un contrat sportif, un crédit ou une opération immobilière sans validation juridique (la base le refuse).'),
      E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { ad.edit = { t: 'inter', o: { origine: 'network', partie_a: '', partie_b: '', date_mise_en_relation: new Date().toISOString().slice(0, 10), etat: 'ouverte', mode_remuneration: 'aucune', montant_genere: 0, remuneration_due: 0, remuneration_reglee: 0, reglementee: false, validation_juridique: false } }; ctx.render(); } }, '+ Nouvelle mise en relation'),
      filtres(ctx, [['', 'Tous les partenaires']].concat(ad.orgs.map(function (g) { return [g.id, g.nom]; })), 'fRole', [['', 'Tous les états']].concat(Object.keys(ETATS_I).map(function (k) { return [k, ETATS_I[k]]; }))),
      E('div', { class: 'eco-ad-row' }, E('label', { class: 'eco-ad-chip' }, E('input', { type: 'checkbox', checked: ad.voirArch, onchange: function (e) { ad.voirArch = e.target.checked; ctx.render(); } }), ' Voir les archivées'),
        E('span', { class: 'cba-sub', style: 'margin:0' }, l.length + ' · généré ' + eur(som('montant_genere')) + ' · dû ' + eur(som('remuneration_due')) + ' · réglé ' + eur(som('remuneration_reglee'))),
        ids.length ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { save(ctx, function (c) { return c.from('be_intermediations').update({ etat: 'archivee' }).in('id', ids).select('id'); }, ids.length + ' archivée(s)').then(function () { ad.choix = {}; }); } }, 'Archiver la sélection') : null,
        ids.length ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { if (!window.confirm('Supprimer définitivement ' + ids.length + ' ligne(s) ? Préférez l’archivage : le registre sert de preuve.')) return; save(ctx, function (c) { return c.from('be_intermediations').delete().in('id', ids).select('id'); }, 'Supprimé').then(function () { ad.choix = {}; }); } }, 'Supprimer') : null,
        E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { csv('registre-intermediations-be.csv', ['Référence', 'Date', 'Origine', 'Partenaire', 'Partie A', 'Partie B', 'État', 'Prestation', 'Montant généré', 'Mode', 'Dû à BE+', 'Réglé', 'Échéance', 'Réglementée', 'Validation juridique', 'Justificatifs', 'Litige', 'Territoire'],
          l.map(function (r) { return [r.ref, r.date_mise_en_relation, ORIGINES[r.origine], org(r.org_id), r.partie_a, r.partie_b, ETATS_I[r.etat], r.prestation, r.montant_genere, MODES[r.mode_remuneration], r.remuneration_due, r.remuneration_reglee, r.echeance, r.reglementee ? 'oui' : '', r.validation_juridique ? 'oui' : '', r.justificatifs, r.litige, r.territoire]; })); } }, 'Exporter')),
      l.length || ouvert ? CasaSurPlace.liste(l, ouvert, function (r) {
        return E('div', { class: 'cba-card eco-ad-li' }, E('label', { class: 'eco-ad-chk' }, E('input', { type: 'checkbox', checked: !!ad.choix[r.id], onchange: function (e) { ad.choix[r.id] = e.target.checked; ctx.render(); }, 'aria-label': 'Sélectionner' })),
          E('div', { class: 'eco-ad-li-t' }, E('strong', {}, r.ref + ' · ' + r.partie_a + ' ↔ ' + r.partie_b), E('span', { class: 'eco-ad-pill' }, ETATS_I[r.etat]), r.reglementee ? E('span', { class: 'eco-ad-pill eco-r-refuse' }, r.validation_juridique ? 'Réglementée · validée' : 'Réglementée') : null,
            E('div', { class: 'cba-sub', style: 'margin:.2rem 0 0' }, [dateFr(r.date_mise_en_relation), ORIGINES[r.origine], org(r.org_id), r.montant_genere ? 'généré ' + eur(r.montant_genere) : '', r.remuneration_due ? 'dû ' + eur(r.remuneration_due) + (r.remuneration_reglee ? ' (réglé ' + eur(r.remuneration_reglee) + ')' : '') : '', r.echeance ? 'échéance ' + dateFr(r.echeance) : ''].filter(Boolean).join(' · '))),
          E('div', { class: 'eco-ad-act' }, E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { ad.edit = { t: 'inter', o: JSON.parse(JSON.stringify(r)) }; ctx.render(); } }, 'Ouvrir')));
      }, function (o) { return adInterForm(ctx, o); }) : E('p', { class: 'cba-sub' }, 'Aucune mise en relation.')];
  }
  function adInterForm(ctx, o) {
    var E = ctx.E;
    var champ = function (l, k, type) { return E('label', { class: 'eco-ad-l' }, l, E('input', { class: 'cba-in', type: type || 'text', value: o[k] == null ? '' : o[k], oninput: function (e) { o[k] = e.target.value; } })); };
    var choix = function (l, k, opts) { return E('label', { class: 'eco-ad-l' }, l, E('select', { class: 'cba-in', onchange: function (e) { o[k] = e.target.value; } }, opts.map(function (x) { var op = E('option', { value: x[0] }, x[1]); if (x[0] === (o[k] || '')) op.selected = true; return op; }))); };
    var zone2 = function (l, k) { return E('label', { class: 'eco-ad-l' }, l, E('textarea', { class: 'cba-in', rows: 2, oninput: function (e) { o[k] = e.target.value; } }, o[k] || '')); };
    var obj = function (m) { return Object.keys(m).map(function (k) { return [k, m[k]]; }); };
    return [E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { ad.edit = null; ctx.render(); } }, '✕ Fermer'),
      E('div', { class: 'cba-card' }, E('strong', {}, o.ref || 'Nouvelle mise en relation'),
        E('div', { class: 'eco-ad-row' }, choix('Origine', 'origine', obj(ORIGINES)), choix('Module', 'module_id', [['', 'Aucun']].concat(ad.modules.map(function (m) { return [m.id, m.nom]; }))), choix('Partenaire concerné', 'org_id', [['', 'Aucun']].concat(ad.orgs.map(function (g) { return [g.id, g.nom]; })))),
        E('div', { class: 'eco-ad-row' }, champ('Partie A (qui cherche)', 'partie_a'), champ('Partie B (qui propose)', 'partie_b'), champ('Date de mise en relation', 'date_mise_en_relation', 'date')),
        E('div', { class: 'eco-ad-row' }, choix('État', 'etat', obj(ETATS_I)), champ('Territoire', 'territoire')),
        zone2('Prestation réalisée', 'prestation'),
        E('div', { class: 'eco-ad-row' }, champ('Montant généré (€ HT)', 'montant_genere', 'number'), choix('Mode de rémunération de BE+', 'mode_remuneration', obj(MODES)), champ('Rémunération due à BE+ (€ HT, contractuelle)', 'remuneration_due', 'number'), champ('Déjà réglé (€)', 'remuneration_reglee', 'number'), champ('Échéance', 'echeance', 'date')),
        zone2('Justificatifs (n° de facture, contrat, lien BE+ Cloud)', 'justificatifs'), zone2('Litige éventuel', 'litige'), zone2('Notes (coûts, marge)', 'notes'),
        E('label', { class: 'eco-ad-chip' }, E('input', { type: 'checkbox', checked: !!o.reglementee, onchange: function (e) { o.reglementee = e.target.checked; ctx.render(); } }), ' Opération réglementée (transfert, contrat sportif, agent, crédit, assurance, immobilier)'),
        o.reglementee ? E('label', { class: 'eco-ad-chip' }, E('input', { type: 'checkbox', checked: !!o.validation_juridique, onchange: function (e) { o.validation_juridique = e.target.checked; } }), ' Validation juridique obtenue (à cocher seulement avec l’avis écrit d’un juriste)') : null,
        E('div', { class: 'eco-ad-row', style: 'margin-top:.6rem' }, E('button', { type: 'button', class: 'cba-btn pri', onclick: function () {
          if (!txt(o.partie_a) || !txt(o.partie_b)) { ctx.toast('Indiquez les deux parties.'); return; }
          var n = function (v) { v = +v; return isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : 0; };
          var row = { origine: o.origine, module_id: o.module_id || null, org_id: o.org_id || null, partie_a: txt(o.partie_a), partie_b: txt(o.partie_b), date_mise_en_relation: o.date_mise_en_relation || new Date().toISOString().slice(0, 10),
            etat: o.etat, prestation: txt(o.prestation, 1000) || null, montant_genere: n(o.montant_genere), mode_remuneration: o.mode_remuneration, remuneration_due: n(o.remuneration_due), remuneration_reglee: n(o.remuneration_reglee),
            echeance: o.echeance || null, justificatifs: txt(o.justificatifs, 4000) || null, litige: txt(o.litige, 4000) || null, notes: txt(o.notes, 4000) || null, territoire: txt(o.territoire, 120) || null, reglementee: !!o.reglementee, validation_juridique: !!(o.reglementee && o.validation_juridique) };
          save(ctx, function (c) { return o.id ? c.from('be_intermediations').update(row).eq('id', o.id).select('*') : c.from('be_intermediations').insert(row).select('*'); }, 'Enregistré').then(function (r) { if (r && r[0]) ad.edit = { t: 'inter', o: r[0] }; ctx.render(); });
        } }, 'Enregistrer')))];
  }
  function adJournal(ctx) {
    var E = ctx.E;
    return [E('p', { class: 'cba-sub' }, 'Les 200 dernières actions sensibles : rôles, modules, collaborateurs, conditions commerciales, registre, visibilité des profils. Le contenu des profils n’y figure jamais.'),
      tableau(E, ['Quand', 'Action', 'Objet'], ad.journal.map(function (j) { return [new Date(j.quand).toLocaleString('fr-FR'), j.action, (j.objet || '').slice(0, 13)]; }), 'Journal vide.')];
  }

  // ---------------------------------------------------------------- styles (charte BE+ : bleu nuit, or, angles droits, League Spartan)
  function injecterStyles() {
    if (document.getElementById('eco-css')) return;
    var s = document.createElement('style'); s.id = 'eco-css';
    s.textContent = [
      '.eco-wrap{display:flex;flex-direction:column;gap:1rem}.eco-box-h{display:flex;justify-content:space-between;align-items:flex-start;gap:.8rem;margin-bottom:.4rem}.eco-box-h .tj-h2{margin:0 0 .2rem}',
      '.eco-hero .tj-h1{margin:.3rem 0 .4rem}.eco-pot{border-top:4px solid var(--tj-sun,#f2b33d)}',
      '.eco-etat{display:inline-block;margin:.15rem 0 0 .5rem;padding:.12rem .45rem;font:700 11px/1.3 "Barlow Condensed",sans-serif;text-transform:uppercase;letter-spacing:.06em;border:1px solid currentColor;color:var(--muted,#587080);vertical-align:2px}',
      '.eco-etat-experimentation{color:#b5532f}.eco-etat-liste_attente{color:#2f6b4f}',
      '.eco-src{display:inline-block;padding:.06rem .38rem;font:700 10.5px/1.4 "Barlow Condensed",sans-serif;text-transform:uppercase;letter-spacing:.06em;border:1px solid;white-space:nowrap}',
      '.eco-src-declare{color:var(--muted,#587080);border-color:var(--line-2,#b4c6c4)}.eco-src-verifie{color:#fff;background:#2f6b4f;border-color:#2f6b4f}.eco-src-estime{color:#10283a;background:repeating-linear-gradient(135deg,rgba(242,179,61,.55) 0 5px,rgba(242,179,61,.25) 5px 10px);border-color:#f2b33d}',
      '.eco-srcs{display:grid;grid-template-columns:auto 1fr;gap:.35rem .6rem;align-items:center;font-size:13.5px;margin:.2rem 0 .6rem}',
      '.eco-carac{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:1px;background:var(--line,#d3dedc);border:1px solid var(--line,#d3dedc)}.eco-c{background:var(--surface,#fff);padding:.7rem .75rem;display:flex;flex-direction:column;gap:.2rem;align-items:flex-start}.eco-c b{font:800 17px/1.15 "League Spartan",sans-serif}',
      '.eco-kpi-v{font:800 24px/1 "League Spartan",sans-serif}.eco-d{font-size:12.5px}.eco-aide{font-size:12.5px;color:var(--muted,#587080)}.eco-ta{min-height:84px;resize:vertical;line-height:1.45}',
      '.eco-li{justify-content:space-between}.eco-li-t{min-width:0;flex:1;overflow-wrap:anywhere}.eco-vide{color:var(--muted,#587080);font-size:14px}.eco-reco{margin:0 0 .2rem;font-style:italic}',
      '.eco-case{display:flex;gap:.5rem;align-items:center;min-height:44px;font-size:14.5px;cursor:pointer}.eco-case input{width:20px;height:20px;accent-color:#f2b33d}',
      '.eco-conseils{margin:0;padding-left:1.1rem;line-height:1.6}.tj-btn.eco-btn2,#tj .tj-btn.eco-btn2{background:transparent;border:1.5px solid currentColor;color:inherit}',
      '#tj .eco-c{background:var(--surface)}#tj .eco-src-declare{color:#c4d3db;border-color:rgba(255,255,255,.3)}',
      // sondage public
      '.eco-sd{position:fixed;inset:0;z-index:2147482000;background:rgba(6,18,28,.78);display:flex;justify-content:center;align-items:flex-start;overflow:auto;padding:max(12px,env(safe-area-inset-top)) 12px 24px}',
      '.eco-sd-in{background:#fff;color:#10283a;width:100%;max-width:640px;border-top:5px solid #f2b33d;padding:1rem 1.2rem 1.4rem;font:15px/1.5 Inter,system-ui,sans-serif}',
      '.eco-sd-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:.4rem}.eco-sd-k{font:800 12px "League Spartan",sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#8a6d1f}',
      '.eco-sd-x{min-height:44px;border:0;background:none;font:700 14px Inter,sans-serif;color:#10283a;cursor:pointer;text-decoration:underline}',
      '.eco-sd-h{font:800 clamp(1.5rem,5vw,2rem)/1.05 "League Spartan",sans-serif;text-transform:uppercase;margin:.2rem 0 .5rem}.eco-sd-p{margin:0 0 .6rem}.eco-sd-m{color:#587080;font-size:13px;margin:.4rem 0 .8rem}',
      '.eco-sd-q{border:0;box-shadow:inset 0 1px 0 #d3dedc;margin:0;padding:.8rem 0;min-width:0}.eco-sd-q legend{float:left;width:100%}.eco-sd-q legend+*{clear:both}.eco-sd-q legend{font:700 15.5px/1.35 Inter,sans-serif;padding:0;margin-bottom:.5rem}.eco-sd-o{color:#b3261e}',
      '.eco-sd-opt{display:flex;gap:.6rem;align-items:center;min-height:46px;padding:.4rem .7rem;border:1.5px solid #b4c6c4;margin:.35rem 0;cursor:pointer}.eco-sd-opt.is-on{border-color:#10283a;background:#f6f0e1}.eco-sd-opt input{width:20px;height:20px;accent-color:#10283a;flex:none}',
      '.eco-sd-ech{display:grid;grid-template-columns:repeat(11,1fr);gap:4px}.eco-sd-n{min-height:44px;border:1.5px solid #b4c6c4;background:#fff;color:#10283a;font:800 15px "League Spartan",sans-serif;cursor:pointer;padding:0}.eco-sd-n.is-on{background:#10283a;color:#fff;border-color:#10283a}',
      '.eco-sd-leg{display:flex;justify-content:space-between;font-size:12px;color:#587080;margin-top:.25rem}',
      '.eco-sd-in2{width:100%;min-height:46px;border:1.5px solid #b4c6c4;padding:.5rem .7rem;font:16px Inter,sans-serif;color:#10283a;background:#fff;border-radius:0;margin:.25rem 0}.eco-sd-contact{margin-top:.4rem}',
      '.eco-sd-btn{width:100%;min-height:50px;border:0;background:#f2b33d;color:#10283a;font:800 15px "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.05em;cursor:pointer;margin-top:.6rem}.eco-sd-btn:hover{background:#10283a;color:#fff}.eco-sd-btn[disabled]{opacity:.6}',
      '.eco-sd-alerte{background:#fdecea;color:#8c1d18;padding:.6rem .8rem;margin:.6rem 0 0;border-left:3px solid #b3261e}',
      '.eco-sd :focus-visible{outline:3px solid #f2b33d;outline-offset:2px}',
      // administration
      '.eco-ad-nav{display:flex;flex-wrap:wrap;gap:.35rem;margin:0 0 1rem}.eco-ad-s{font:800 1.05rem "League Spartan",sans-serif;text-transform:uppercase;margin:1.2rem 0 .5rem}',
      '.eco-ad-tuiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:1px;background:var(--line,#ddd);border:1px solid var(--line,#ddd);margin-bottom:.8rem}',
      '.eco-ad-tuile{background:var(--surface,#fff);padding:.75rem .8rem;display:flex;flex-direction:column;gap:.15rem}.eco-ad-tuile span{font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:var(--text-2,#555)}.eco-ad-tuile b{font:800 1.5rem/1.1 "League Spartan",sans-serif}.eco-ad-tuile small{color:var(--text-2,#555)}',
      '.eco-ad-tw{overflow-x:auto}.eco-ad-t{width:100%;border-collapse:collapse;font-size:14px}.eco-ad-t th,.eco-ad-t td{text-align:left;padding:.45rem .5rem;border-bottom:1px solid var(--line,#ddd)}.eco-ad-t th{font-size:12px;text-transform:uppercase;letter-spacing:.05em}',
      '.eco-ad-row{display:flex;flex-wrap:wrap;gap:.45rem;align-items:center;margin:.4rem 0}.eco-ad-row>.cba-in,.eco-ad-row>.eco-ad-l{flex:1 1 180px;width:auto}',
      '.eco-ad-l{display:flex;flex-direction:column;gap:.25rem;font-size:13px;font-weight:700;margin:.45rem 0}.eco-ad-chips{display:flex;flex-wrap:wrap;gap:.3rem .8rem;font-weight:400}.eco-ad-chip{display:inline-flex;gap:.35rem;align-items:center;min-height:36px;font-size:14px;font-weight:400}',
      '.eco-ad-pill{display:inline-block;margin-left:.4rem;padding:.05rem .4rem;font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;border:1px solid var(--line,#ccc)}',
      '.eco-disponible,.eco-r-actif{background:#2f6b4f;color:#fff;border-color:#2f6b4f}.eco-experimentation,.eco-r-demande{background:#f2b33d;color:#10283a;border-color:#f2b33d}.eco-liste_attente{border-color:#2f6b4f;color:#2f6b4f}.eco-suspendu,.eco-r-suspendu,.eco-r-refuse{border-color:#b3261e;color:#b3261e}',
      '.eco-ad-mod-h{display:flex;justify-content:space-between;gap:.6rem;align-items:center;flex-wrap:wrap}.eco-ad-sel{width:auto;min-width:180px}',
      '.eco-ad-li{display:flex;gap:.6rem;align-items:flex-start}.eco-ad-li-t{flex:1;min-width:0;overflow-wrap:anywhere}.eco-ad-act{display:flex;flex-wrap:wrap;gap:.3rem;justify-content:flex-end}.eco-ad-chk input{width:20px;height:20px;margin-top:.15rem}',
      '.eco-ad-q{border-left:3px solid #f2b33d;padding:.3rem 0 .3rem .6rem;margin:.5rem 0}.eco-ad-qr{width:180px;margin:.5rem 0}.eco-ad-qr svg{width:100%;height:auto;display:block}',
      '.eco-ad-bar{display:grid;grid-template-columns:minmax(120px,1fr) 2fr auto;gap:.5rem;align-items:center;margin:.3rem 0;font-size:14px}.eco-ad-bar i{display:block;height:12px;background:#f2b33d;min-width:2px}.eco-ad-bar b{font-weight:700;font-size:13px}',
      '@media(max-width:600px){.eco-ad-nav{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin-left:-2px}.eco-ad-nav .cba-btn{flex:none}.eco-ad-li{flex-wrap:wrap}.eco-ad-act{width:100%;justify-content:flex-start}.eco-box-h{flex-direction:column}.eco-sd-ech{grid-template-columns:repeat(6,1fr)}}'
    ].join('');
    document.head.appendChild(s);
  }
  if (typeof document !== 'undefined') injecterStyles();

  return {
    charger: charger, ouvert: ouvert, visible: visible, etiquette: etiquette, ETATS: ETATS,
    surChargement: function (f) { etat.ecouteurs.push(f); },
    vueCarriere: vueCarriere, vuePotentiel: vuePotentiel, carriere: function () { return cr; },
    ouvrirSondage: ouvrirSondage, lienSondage: lienSondage, ouvrirNetwork: ouvrirNetwork,
    adVue: adVue, adCharger: function (ctx) { ad.charge = false; adCharger(ctx); }, adEnAttente: adEnAttente,
    _etat: etat
  };
})();
if (typeof window !== 'undefined') window.CasaEco = CasaEco;
