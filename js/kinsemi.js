/* BE+ × KINSEMI : RSE et financement du sport (supabase/kinsemi.sql, guide docs/KINSEMI-RSE.md)
 *
 *  1. Espace RSE (#/rse) : catalogue des projets de clubs à financer, « Soutenir ce projet » pour les entreprises,
 *     tableau de bord et rapport d'impact de l'entreprise, espace du club (publier un besoin, déposer les livrables),
 *     invitations des sportifs à qui une entreprise offre un accès BE+.
 *  2. Administration : onglet « RSE · KINSEMI » ajouté à Espace admin › Écosystème BE+ (projets, engagements,
 *     accès financés, visibilité, rapports).
 *
 *  Tout dépend de l'état du module « kinsemi » (Écosystème BE+ › Modules) : à l'état « Projet », seul l'administrateur
 *  voit l'espace. Aucun paiement en ligne : les montants sont déclaratifs (conventions et factures hors site).
 *  KINSEMI (RSE et financement) et KINSEMY Agency (image et carrière) sont deux partenaires distincts.
 */
var CasaKinsemi = (typeof window !== 'undefined' && window.CasaKinsemi) || (function () {
  'use strict';
  var CATS = { equipement: 'Équipement', acces_be: 'Accès BE+ pour les sportifs', audiovisuel: 'Vidéo et audiovisuel', formation: 'Formation', inclusion: 'Inclusion et handisport', jeunes: 'Jeunes sportifs', evenement: 'Événement', autre: 'Autre' };
  var TYPES = { sponsoring: 'Sponsoring', mecenat: 'Mécénat', nature: 'Don en nature', acces: 'Accès BE+ financé' };
  var ETATS_P = { brouillon: 'Brouillon', soumis: 'À relire', publie: 'Publié', finance: 'Financé', realise: 'Réalisé', refuse: 'À revoir', archive: 'Archivé' };
  var ETATS_E = { intention: 'Intention', proposition: 'Proposition', convention: 'Convention signée', verse: 'Versé', livre: 'Livré', clos: 'Clos', annule: 'Annulé' };
  var MODULES = { carriere: 'BE+ Carrière', potentiel: 'POTENTIEL', 'analyse-video': 'Analyse vidéo pro' };
  // Formule donnée par admin_offrir (même système que les offres d'Admin › Abonnés)
  var FORMULES = { carriere: 'carriere-premium', potentiel: 'potentiel-pro', 'analyse-video': 'ar-pro' };
  var STRUCT = { association: 'Association', societe: 'Société sportive', collectivite: 'Collectivité', autre: 'Autre' };
  var CANAUX = { page: 'Espace RSE', article: 'Articles', direct: 'Direct BE+', gazette: 'La Gazette', reseaux: 'Réseaux sociaux', evenement: 'Événement', autre: 'Autre' };
  var IMPACT = [['licencies', 'Licenciés concernés'], ['jeunes', 'Dont jeunes'], ['filles', 'Dont filles et femmes'], ['handicap', 'Personnes en situation de handicap'], ['heures', 'Heures de formation']];

  // ---------------------------------------------------------------- outils
  function el(tag, attrs) {
    var e = document.createElement(tag); attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) { var v = attrs[k]; if (v == null || v === false) return;
      if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (k === 'value') e.value = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2).toLowerCase(), v); else e.setAttribute(k, v === true ? '' : v); });
    for (var i = 2; i < arguments.length; i++) add(e, arguments[i]);
    return e;
  }
  function add(e, c) { if (arguments.length > 2) { for (var i = 1; i < arguments.length; i++) add(e, arguments[i]); return; } if (c == null || c === false) return; if (Array.isArray(c)) { c.forEach(function (x) { add(e, x); }); return; } e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c))); }
  function A() { return window.CasaAuth && window.CasaAuth.on ? window.CasaAuth : null; }
  function moi() { var a = A(); return a && a.user ? a.user.id : null; }
  function db(fn) { var a = A(); return a ? a.db(fn) : Promise.reject(new Error('Connectez-vous pour continuer')); }
  function estSql(e) { return /rse_[a-z_]+|be_[a-z_]+|does not exist|PGRST20[25]|42P01|42883|schema cache/i.test(String((e && (e.message || e.code)) || e || '')); }
  function msg(e) { return String((e && e.message) || e || 'Erreur'); }
  function eur(n) { return (Number(n) || 0).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }); }
  function dateFr(s) { if (!s) return ''; var d = new Date(String(s).length === 10 ? s + 'T12:00:00' : s); return isNaN(d) ? '' : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }); }
  function txt(v, max) { return String(v == null ? '' : v).trim().slice(0, max || 200); }
  function num(v) { v = +String(v == null ? '' : v).replace(',', '.'); return isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : 0; }
  function obj(m) { return Object.keys(m).map(function (k) { return [k, m[k]]; }); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (x) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]; }); }
  function csv(nom, entetes, lignes) {
    var q = function (v) { v = v == null ? '' : String(v); return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var t = '\ufeff' + [entetes].concat(lignes).map(function (l) { return l.map(q).join(';'); }).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv;charset=utf-8' })); a.download = nom; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function eco() { return window.CasaEco || null; }
  function jauge(fait, besoin) {
    var p = besoin > 0 ? Math.min(100, Math.round(fait / besoin * 100)) : 0;
    return el('div', { class: 'rse-jauge', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(p), 'aria-label': 'Financement obtenu' }, el('i', { style: 'width:' + p + '%' }));
  }

  // ---------------------------------------------------------------- rapport d'impact (imprimable, PDF via « Enregistrer en PDF »)
  function rapportHtml(r) {
    var l = function (k, v, s) { return '<div class="t"><span>' + esc(k) + '</span><b>' + esc(v) + '</b>' + (s ? '<small>' + esc(s) + '</small>' : '') + '</div>'; };
    var engs = (r.engagements || []).map(function (e) {
      var imp = e.impact && Object.keys(e.impact).length ? IMPACT.filter(function (x) { return e.impact[x[0]]; }).map(function (x) { return esc(x[1]) + ' : ' + esc(e.impact[x[0]]); }).join(' · ') + ' <span class="tag">' + (e.impact_verifie ? 'vérifié BE+' : 'déclaré par le club') + '</span>' : '';
      var liv = (e.livrables || []).map(function (x) { return '<li>' + esc(x.titre) + ' <span class="s">' + esc(dateFr(x.date)) + (String(x.valide) === 'true' ? ' · validé BE+' : '') + '</span></li>'; }).join('');
      return '<tr><td><b>' + esc(e.projet) + '</b>' + (e.club ? '<br><span class="s">' + esc(e.club) + '</span>' : '') + (imp ? '<br><span class="s">' + imp + '</span>' : '') + (liv ? '<ul>' + liv + '</ul>' : '') + '</td><td>' + esc(TYPES[e.type] || e.type) + '</td><td>' + esc(ETATS_E[e.statut] || e.statut) + '</td><td class="n">' + esc(eur(e.montant)) + '</td></tr>';
    }).join('');
    var vis = (r.visibilite || []).map(function (v) { return '<tr><td>' + esc(CANAUX[v.canal] || v.canal) + (v.declare ? ' <span class="tag">déclaré</span>' : '') + '</td><td class="n">' + esc(v.vues) + '</td><td class="n">' + esc(v.clics) + '</td></tr>'; }).join('');
    return '<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Rapport d’impact RSE · ' + esc(r.organisation) + '</title><style>' +
      '@import url("https://fonts.googleapis.com/css2?family=League+Spartan:wght@700;800&family=Inter:wght@400;600&display=swap");' +
      'body{font:14px/1.5 Inter,system-ui,sans-serif;color:#10283a;max-width:820px;margin:0 auto;padding:28px}h1{font:800 30px/1.05 "League Spartan",sans-serif;text-transform:uppercase;margin:.2em 0}' +
      'h2{font:800 16px "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.06em;border-bottom:3px solid #f2b33d;padding-bottom:4px;margin:26px 0 10px}.k{font:800 12px "League Spartan",sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#8a6d1f}' +
      '.g{display:grid;grid-template-columns:repeat(3,1fr);gap:1px;background:#d3dedc;border:1px solid #d3dedc}.t{background:#fff;padding:10px 12px;display:flex;flex-direction:column}.t span{font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:#587080}.t b{font:800 22px "League Spartan",sans-serif}.t small{color:#587080}' +
      'table{width:100%;border-collapse:collapse}td,th{text-align:left;padding:7px 6px;border-bottom:1px solid #d3dedc;vertical-align:top}th{font-size:11px;text-transform:uppercase;letter-spacing:.05em}.n{text-align:right;white-space:nowrap}.s{color:#587080;font-size:12.5px}ul{margin:4px 0 0;padding-left:18px}' +
      '.tag{display:inline-block;border:1px solid #b4c6c4;padding:0 5px;font-size:10.5px;text-transform:uppercase;letter-spacing:.05em;color:#587080}.note{font-size:12px;color:#587080;margin-top:24px;border-top:1px solid #d3dedc;padding-top:10px}' +
      '@media print{body{padding:0}button{display:none}}</style></head><body>' +
      '<button onclick="print()" style="float:right;min-height:40px;border:0;background:#10283a;color:#fff;font:700 13px Inter;padding:0 14px;cursor:pointer">Imprimer ou enregistrer en PDF</button>' +
      '<div class="k">BE+ · RSE et financement du sport</div><h1>Rapport d’impact</h1><p><b>' + esc(r.organisation) + '</b> · du ' + esc(dateFr(r.debut)) + ' au ' + esc(dateFr(r.fin)) + '</p>' +
      '<h2>En chiffres</h2><div class="g">' + l('Engagé', eur(r.engage), 'conventions signées') + l('Versé', eur(r.verse)) + l('Clubs soutenus', r.clubs || 0) +
      l('Projets', r.projets || 0, (r.projets_jeunes || 0) + ' jeunes · ' + (r.projets_inclusion || 0) + ' inclusion') + l('Sportifs équipés BE+', r.beneficiaires_actifs || 0, (r.beneficiaires_mineurs || 0) + ' mineurs (anonymes)') +
      l('Livrables', r.livrables || 0, (r.livrables_valides || 0) + ' validés par BE+') + '</div>' +
      '<h2>Projets soutenus</h2><table><thead><tr><th>Projet</th><th>Type</th><th>État</th><th class="n">Montant</th></tr></thead><tbody>' + (engs || '<tr><td colspan="4">Aucun engagement sur la période.</td></tr>') + '</tbody></table>' +
      '<h2>Visibilité obtenue</h2><table><thead><tr><th>Canal</th><th class="n">Affichages</th><th class="n">Clics</th></tr></thead><tbody>' + (vis || '<tr><td colspan="3">Pas encore de mesure sur la période.</td></tr>') + '</tbody></table>' +
      ((r.beneficiaires_nommes || []).length ? '<h2>Sportifs qui ont accepté d’être cités</h2><p>' + r.beneficiaires_nommes.map(esc).join(', ') + '</p>' : '') +
      '<p class="note">Affichages et clics : compteurs anonymes de BE+, sans donnée personnelle. Indicateurs « déclaré par le club » : chiffres fournis par le club, non audités. ' +
      'Les reçus fiscaux de mécénat sont émis par les clubs bénéficiaires, jamais par BE+. Document généré le ' + esc(dateFr(new Date().toISOString())) + '.</p></body></html>';
  }
  function ouvrirRapport(r) {
    var w = window.open('', '_blank');
    if (!w) { alert('Autorisez les fenêtres pour afficher le rapport.'); return; }
    w.document.open(); w.document.write(rapportHtml(r)); w.document.close();
  }

  // ---------------------------------------------------------------- espace RSE (#/rse)
  var vus = {};
  function ouvrir(onglet) {
    var E = el, racine = el('div', { class: 'eco-sd rse', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'RSE et financement du sport' });
    document.body.appendChild(racine); document.body.style.overflow = 'hidden';
    var st = { vue: onglet || 'projets', cat: '', cata: null, structs: [], invits: [], mesProjets: [], recus: [], err: '', edit: null, rapport: null, soutien: null, livrable: null, charge: false };
    var retour = document.activeElement;
    function fermer() { racine.remove(); document.body.style.overflow = ''; if (/^#\/rse/.test(location.hash)) try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} if (retour && retour.focus) try { retour.focus(); } catch (e) {} }
    racine.addEventListener('keydown', function (e) { if (e.key === 'Escape') fermer(); });
    function charger() {
      var e = eco();
      var etape = e ? e.charger() : Promise.resolve();
      etape.then(function () {
        if (e && !e.ouvert('kinsemi')) { st.ferme = true; st.charge = true; draw(); return; }
        return Promise.all([
          db(function (c) { return c.rpc('rse_catalogue'); }).catch(function (x) { if (estSql(x)) throw x; return []; }),
          moi() ? db(function (c) { return c.rpc('rse_mes_structures'); }).catch(function () { return []; }) : [],
          moi() ? db(function (c) { return c.rpc('rse_mes_invitations'); }).catch(function () { return []; }) : []
        ]).then(function (r) {
          st.cata = r[0] || []; st.structs = r[1] || []; st.invits = r[2] || []; st.charge = true;
          var clubs = st.structs.filter(function (s) { return s.club; });
          if (moi()) return Promise.all([
            db(function (c) { return c.from('rse_projets').select('*').order('cree_le', { ascending: false }); }).catch(function () { return []; }),
            db(function (c) { return c.from('rse_engagements').select('*').order('cree_le', { ascending: false }); }).catch(function () { return []; })
          ]).then(function (x) { st.mesProjets = (x[0] || []).filter(function (p) { return p.porteur_id === moi() || clubs.some(function (c) { return c.id === p.org_id; }); }); st.engs = x[1] || []; });
        });
      }).then(draw, function (x) { st.err = estSql(x) ? 'L’espace RSE ouvre bientôt.' : 'L’espace n’a pas pu se charger : ' + msg(x); st.charge = true; draw(); });
    }
    function tete(box) {
      add(box, el('div', { class: 'eco-sd-top' }, el('span', { class: 'eco-sd-k' }, 'BE+ · RSE et financement du sport'), el('button', { type: 'button', class: 'eco-sd-x', onclick: fermer }, 'Fermer')));
    }
    function draw() {
      racine.innerHTML = '';
      var box = el('div', { class: 'eco-sd-in rse-in' }); add(racine, box); tete(box);
      if (!st.charge) { add(box, el('p', { class: 'eco-sd-p' }, 'Chargement…')); return; }
      if (st.err) { add(box, el('p', { class: 'eco-sd-p' }, st.err)); return; }
      if (st.ferme) {
        var m = eco() && eco()._etat.modules && eco()._etat.modules.kinsemi;
        add(box, el('h1', { class: 'eco-sd-h' }, 'Financer le sport local'),
          el('p', { class: 'eco-sd-p' }, 'BE+ prépare un espace où les entreprises soutiennent les projets des clubs et des sportifs du territoire : équipements, formation, jeunes, inclusion, vidéo, accès BE+ offerts, avec un rapport d’impact RSE.'),
          el('p', { class: 'eco-sd-m' }, m && m.etat === 'liste_attente' ? 'Bientôt disponible. Donnez votre avis pour nous aider à le construire.' : 'Cet espace n’est pas encore ouvert.'),
          m && m.etat === 'liste_attente' && m.reglages && m.reglages.sondage && eco().ouvrirSondage ? el('button', { type: 'button', class: 'eco-sd-btn', onclick: function () { fermer(); eco().ouvrirSondage(m.reglages.sondage, 'site'); } }, 'Donner mon avis (3 min)') : null);
        return;
      }
      if (st.soutien) return formSoutien(box);
      // « Modifier » et « + Livrable » de Mon club s'ouvrent sur place, sous le projet (js/sur-place.js)
      if (st.edit && st.vue !== 'club') return formProjet(box);
      if (st.livrable && st.vue !== 'club') return formLivrable(box);
      add(box, el('h1', { class: 'eco-sd-h' }, 'Financer le sport local'),
        el('p', { class: 'eco-sd-p' }, 'Les clubs publient leurs besoins, les entreprises les financent, BE+ suit les engagements, les livrables et l’impact.'));
      var fin = st.structs.filter(function (s) { return s.financeur || s.rapports; }), clubs = st.structs.filter(function (s) { return s.club; });
      var ongs = [['projets', 'Projets à soutenir']];
      if (fin.length) ongs.push(['entreprise', 'Mon entreprise']);
      if (moi()) ongs.push(['club', 'Mon club']);
      if (st.invits.length) ongs.push(['offerts', 'Mes accès offerts']);
      if (!ongs.some(function (o) { return o[0] === st.vue; })) st.vue = 'projets';
      if (ongs.length > 1) add(box, el('div', { class: 'rse-nav', role: 'tablist' }, ongs.map(function (o) { return el('button', { type: 'button', role: 'tab', 'aria-selected': st.vue === o[0] ? 'true' : 'false', class: 'rse-tab' + (st.vue === o[0] ? ' is-on' : ''), onclick: function () { st.vue = o[0]; draw(); } }, o[1]); })));
      ({ projets: vueCatalogue, entreprise: vueEntreprise, club: vueClub, offerts: vueOfferts })[st.vue](box, fin, clubs);
    }
    function vueCatalogue(box, fin) {
      var cats = {}; (st.cata || []).forEach(function (p) { cats[p.categorie] = 1; });
      if (Object.keys(cats).length > 1) add(box, el('div', { class: 'rse-filtres' }, [['', 'Tous']].concat(Object.keys(cats).map(function (k) { return [k, CATS[k] || k]; })).map(function (c) {
        return el('button', { type: 'button', class: 'rse-chip' + (st.cat === c[0] ? ' is-on' : ''), 'aria-pressed': st.cat === c[0] ? 'true' : 'false', onclick: function () { st.cat = c[0]; draw(); } }, c[1]); })));
      var l = (st.cata || []).filter(function (p) { return !st.cat || p.categorie === st.cat; });
      if (!l.length) { add(box, el('p', { class: 'eco-sd-m' }, 'Aucun projet publié pour le moment.')); return; }
      l.forEach(function (p) {
        (p.soutiens || []).forEach(function (s) { if (!vus[s.id]) { vus[s.id] = 1; db(function (c) { return c.rpc('rse_compter', { p_engagement: s.id, p_canal: 'page', p_clic: false }); }).catch(function () {}); } });
        add(box, el('article', { class: 'rse-carte' },
          p.image ? el('img', { class: 'rse-img', src: p.image, alt: '', loading: 'lazy' }) : null,
          el('div', { class: 'rse-k' }, [CATS[p.categorie], p.discipline, p.territoire].filter(Boolean).join(' · ')),
          el('h2', { class: 'rse-h' }, p.titre),
          el('div', { class: 'rse-club' }, p.club_nom + ' · ' + (STRUCT[p.structure] || '')),
          p.resume ? el('p', { class: 'rse-p' }, p.resume) : null,
          el('div', { class: 'rse-tags' }, p.public_jeunes ? el('span', { class: 'rse-tag' }, 'Jeunes') : null, p.public_inclusion ? el('span', { class: 'rse-tag' }, 'Inclusion') : null,
            p.acces_module ? el('span', { class: 'rse-tag' }, MODULES[p.acces_module]) : null, p.mecenat_eligible ? el('span', { class: 'rse-tag rse-tag-v' }, 'Mécénat possible') : null,
            p.statut === 'finance' ? el('span', { class: 'rse-tag rse-tag-v' }, 'Financé') : p.statut === 'realise' ? el('span', { class: 'rse-tag rse-tag-v' }, 'Réalisé') : null),
          p.montant_besoin > 0 ? [jauge(p.montant_engage, p.montant_besoin), el('div', { class: 'rse-chiffres' }, el('b', null, eur(p.montant_engage)), ' engagés sur ' + eur(p.montant_besoin), p.echeance ? ' · avant le ' + dateFr(p.echeance) : '')] : null,
          p.contreparties ? el('p', { class: 'rse-cp' }, el('b', null, 'Contreparties proposées : '), p.contreparties) : null,
          p.impact && Object.keys(p.impact).length ? el('p', { class: 'rse-cp' }, IMPACT.filter(function (x) { return p.impact[x[0]]; }).map(function (x) { return x[1] + ' : ' + p.impact[x[0]]; }).join(' · '), ' ', el('span', { class: 'eco-src ' + (p.impact_verifie ? 'eco-src-verifie' : 'eco-src-declare') }, p.impact_verifie ? 'Vérifié BE+' : 'Déclaré par le club')) : null,
          (p.soutiens || []).length ? el('p', { class: 'rse-soutiens' }, 'Avec le soutien de ', (p.soutiens || []).map(function (s) { return s.nom; }).join(', ')) : null,
          p.statut === 'publie' ? (fin.some(function (s) { return s.financeur; }) ? el('button', { type: 'button', class: 'eco-sd-btn', onclick: function () { st.soutien = { p: p, org: fin.filter(function (s) { return s.financeur; })[0].id, type: 'sponsoring', montant: '', message: '' }; draw(); } }, 'Soutenir ce projet')
            : el('p', { class: 'eco-sd-m' }, moi() ? 'Pour soutenir ce projet au nom de votre entreprise, demandez un accès entreprise à BE+ via Contact.' : 'Connectez-vous avec le compte de votre entreprise pour soutenir ce projet.')) : null));
      });
    }
    function formSoutien(box) {
      var s = st.soutien, p = s.p, fin = st.structs.filter(function (x) { return x.financeur; });
      add(box, el('button', { type: 'button', class: 'eco-sd-x rse-retour', onclick: function () { st.soutien = null; draw(); } }, '← Projets'), el('h1', { class: 'eco-sd-h' }, 'Soutenir « ' + p.titre + ' »'),
        el('p', { class: 'eco-sd-p' }, 'Votre proposition est une intention : elle n’engage rien. BE+ vous met en relation avec ' + p.club_nom + ', puis une convention est signée entre vous et le club, hors du site.'));
      var f = el('div', { class: 'rse-form' });
      if (fin.length > 1) add(f, champSel('Au nom de', s, 'org', fin.map(function (x) { return [x.id, x.nom]; })));
      var types = [['sponsoring', 'Sponsoring (contreparties de visibilité, facture du club)'], ['nature', 'Don en nature (matériel, service)']];
      if (p.mecenat_eligible) types.splice(1, 0, ['mecenat', 'Mécénat (don sans contrepartie significative, reçu fiscal émis par le club)']);
      if (p.categorie === 'acces_be') types.push(['acces', 'Accès BE+ pour les sportifs du club']);
      add(f, champSel('Type de soutien', s, 'type', types), champ('Montant envisagé (€)', s, 'montant', 'number'), champZone('Un mot pour le club (facultatif)', s, 'message'));
      add(f, el('p', { class: 'eco-sd-m' }, 'Mécénat : BE+ ne délivre aucun reçu fiscal et ne donne pas de conseil fiscal. Vérifiez l’éligibilité et l’avantage fiscal avec votre expert-comptable.'));
      add(f, el('button', { type: 'button', class: 'eco-sd-btn', onclick: function (ev) {
        ev.target.disabled = true;
        db(function (c) { return c.rpc('rse_soutenir', { p_projet: p.id, p_org: s.org, p_type: s.type, p_montant: num(s.montant), p_message: txt(s.message, 2000) || null }); })
          .then(function () { st.soutien = null; st.vue = 'entreprise'; charger(); alert('Merci ! Votre intention est enregistrée. BE+ revient vers vous pour la mise en relation avec le club.'); }, function (e) { ev.target.disabled = false; alert(msg(e)); });
      } }, 'Envoyer mon intention'));
      add(box, f);
    }
    function vueEntreprise(box, fin) {
      fin.forEach(function (s) {
        var engs = (st.engs || []).filter(function (e) { return e.financeur_org === s.id; });
        var proj = function (id) { var p = (st.cata || []).filter(function (x) { return x.id === id; })[0]; return p ? p.titre + ' · ' + p.club_nom : 'Accès BE+ financé'; };
        add(box, el('section', { class: 'rse-bloc' }, el('h2', { class: 'rse-h' }, s.nom),
          s.rapports ? el('div', { class: 'rse-row' }, el('button', { type: 'button', class: 'rse-btn', onclick: function () {
            db(function (c) { return c.rpc('rse_rapport', { p_org: s.id }); }).then(ouvrirRapport, function (e) { alert(msg(e)); }); } }, 'Rapport d’impact (année en cours)'),
            el('button', { type: 'button', class: 'rse-btn rse-btn2', onclick: function () {
              var y = new Date().getFullYear() - 1; db(function (c) { return c.rpc('rse_rapport', { p_org: s.id, p_debut: y + '-01-01', p_fin: y + '-12-31' }); }).then(ouvrirRapport, function (e) { alert(msg(e)); }); } }, 'Année ' + (new Date().getFullYear() - 1))) : null,
          engs.length ? el('ul', { class: 'rse-list' }, engs.map(function (e) {
            return el('li', null, el('div', null, el('b', null, proj(e.projet_id)), el('div', { class: 'eco-sd-m', style: 'margin:0' }, [TYPES[e.type], ETATS_E[e.statut], e.montant ? eur(e.montant) : '', (e.livrables || []).length ? (e.livrables.length + ' livrable(s)') : ''].filter(Boolean).join(' · '))),
              /intention|proposition/.test(e.statut) ? el('button', { type: 'button', class: 'eco-sd-x', onclick: function () { if (!confirm('Retirer cette intention ?')) return; db(function (c) { return c.rpc('rse_annuler_intention', { p_engagement: e.id }); }).then(charger, function (x) { alert(msg(x)); }); } }, 'Retirer') : null);
          })) : el('p', { class: 'eco-sd-m' }, 'Aucun engagement pour le moment. Choisissez un projet dans « Projets à soutenir ».')));
      });
    }
    function vueClub(box, fin, clubs) {
      add(box, el('p', { class: 'eco-sd-p' }, 'Publiez un besoin de votre club. BE+ le relit avant de le présenter aux entreprises.'),
        el('button', { type: 'button', class: 'eco-sd-btn', onclick: function () { st.edit = { org_id: clubs[0] ? clubs[0].id : null, club_nom: clubs[0] ? clubs[0].nom : '', structure: 'association', categorie: 'equipement', impact: {}, statut: 'brouillon' }; draw(); } }, '+ Proposer un projet'));
      var ici = function (cle, faire) { var d = el('section', { class: 'rse-bloc rse-ici' }); faire(d, true); return CasaSurPlace.boite(cle, d); };
      if (st.edit && !st.edit.id) add(box, ici('rse-nouveau', formProjet));
      if (!st.mesProjets.length) { if (!st.edit) add(box, el('p', { class: 'eco-sd-m' }, 'Aucun projet proposé.')); return; }
      st.mesProjets.forEach(function (p) {
        var engs = (st.engs || []).filter(function (e) { return e.projet_id === p.id && e.statut !== 'annule'; });
        if (st.edit && st.edit.id === p.id) { add(box, ici('rse-' + p.id, formProjet)); return; }
        if (st.livrable && st.livrable.e && engs.some(function (e) { return e.id === st.livrable.e.id; })) add(box, ici('rse-liv-' + st.livrable.e.id, formLivrable));
        add(box, el('section', { class: 'rse-bloc' }, el('div', { class: 'rse-k' }, (ETATS_P[p.statut] || p.statut) + ' · ' + (p.ref || '')), el('h2', { class: 'rse-h' }, p.titre),
          p.note_admin ? el('p', { class: 'eco-sd-alerte' }, 'Message de BE+ : ' + p.note_admin) : null,
          /brouillon|soumis|refuse/.test(p.statut) ? el('button', { type: 'button', class: 'rse-btn', onclick: function () { st.edit = JSON.parse(JSON.stringify(p)); draw(); } }, 'Modifier') : null,
          engs.length ? el('ul', { class: 'rse-list' }, engs.map(function (e) {
            return el('li', null, el('div', null, el('b', null, TYPES[e.type] + ' · ' + ETATS_E[e.statut]), e.montant ? ' · ' + eur(e.montant) : '', e.message ? el('div', { class: 'eco-sd-m', style: 'margin:0' }, '« ' + e.message + ' »') : null,
              (e.livrables || []).length ? el('div', { class: 'eco-sd-m', style: 'margin:0' }, e.livrables.map(function (x) { return x.titre + (String(x.valide) === 'true' ? ' ✓' : ''); }).join(' · ')) : null),
              /convention|verse|livre/.test(e.statut) ? el('button', { type: 'button', class: 'rse-btn rse-btn2', onclick: function () { st.livrable = { e: e, titre: '', lien: '', note: '' }; draw(); } }, '+ Livrable') : null);
          })) : null));
      });
    }
    function formProjet(box, surPlace) {
      var o = st.edit; o.impact = o.impact || {};
      var clubs = st.structs.filter(function (s) { return s.club; });
      add(box, el('button', { type: 'button', class: 'eco-sd-x rse-retour', onclick: function () { st.edit = null; draw(); } }, surPlace ? '✕ Fermer' : '← Mon club'), el(surPlace ? 'h2' : 'h1', { class: surPlace ? 'rse-h' : 'eco-sd-h' }, o.id ? 'Modifier le projet' : 'Proposer un projet'));
      var f = el('div', { class: 'rse-form' });
      if (clubs.length > 1 && !o.id) add(f, champSel('Club', o, 'org_id', clubs.map(function (c) { return [c.id, c.nom]; }), function () { var c = clubs.filter(function (x) { return x.id === o.org_id; })[0]; if (c) o.club_nom = c.nom; }));
      add(f, champ('Nom du club', o, 'club_nom'), champSel('Statut juridique', o, 'structure', obj(STRUCT)), champ('Titre du projet', o, 'titre'), champZone('Le projet en quelques lignes', o, 'resume'),
        champSel('Catégorie', o, 'categorie', obj(CATS), draw));
      if (o.categorie === 'acces_be') add(f, champSel('Accès souhaité', o, 'acces_module', [['', 'Choisir']].concat(obj(MODULES))));
      add(f, el('div', { class: 'rse-grid' }, champ('Discipline', o, 'discipline'), champ('Territoire', o, 'territoire'), champ('Montant nécessaire (€)', o, 'montant_besoin', 'number'), champ('Sportifs concernés', o, 'beneficiaires_prevus', 'number'), champ('À financer avant le', o, 'echeance', 'date')),
        caseB('Projet pour les jeunes', o, 'public_jeunes'), caseB('Projet d’inclusion (handisport, quartiers, filles et femmes…)', o, 'public_inclusion'),
        champZone('Contreparties proposées (logo maillot, panneau, invitation, contenu BE+…)', o, 'contreparties'),
        el('div', { class: 'rse-lbl' }, 'Impact attendu (déclaré par le club)'), el('div', { class: 'rse-grid' }, IMPACT.map(function (x) { return champ(x[1], o.impact, x[0], 'number'); })),
        el('p', { class: 'eco-sd-m' }, 'Le mécénat n’est proposé aux entreprises qu’après vérification par BE+ de l’éligibilité de votre club (association d’intérêt général). C’est votre club qui émet les reçus fiscaux.'));
      var go = function (statut) { return function (ev) {
        if (!txt(o.club_nom) || txt(o.titre).length < 3) { alert('Indiquez le club et le titre du projet.'); return; }
        var imp = {}; IMPACT.forEach(function (x) { var v = parseInt(o.impact[x[0]], 10); if (v > 0) imp[x[0]] = v; });
        var row = { org_id: o.org_id || null, club_nom: txt(o.club_nom, 120), structure: o.structure, titre: txt(o.titre, 140), resume: txt(o.resume, 3000) || null, categorie: o.categorie,
          acces_module: o.categorie === 'acces_be' ? o.acces_module || null : null, discipline: txt(o.discipline, 60) || null, territoire: txt(o.territoire, 120) || null, montant_besoin: num(o.montant_besoin),
          beneficiaires_prevus: parseInt(o.beneficiaires_prevus, 10) || null, echeance: o.echeance || null, public_jeunes: !!o.public_jeunes, public_inclusion: !!o.public_inclusion,
          contreparties: txt(o.contreparties, 2000) || null, impact: imp, statut: statut };
        ev.target.disabled = true;
        db(function (c) { return o.id ? c.from('rse_projets').update(row).eq('id', o.id).select('id') : c.from('rse_projets').insert(row).select('id'); })
          .then(function () { st.edit = null; st.vue = 'club'; charger(); if (statut === 'soumis') alert('Projet envoyé à BE+ pour relecture.'); }, function (e) { ev.target.disabled = false; alert(msg(e)); });
      }; };
      add(f, el('div', { class: 'rse-row' }, el('button', { type: 'button', class: 'rse-btn rse-btn2', onclick: go('brouillon') }, 'Enregistrer le brouillon'), el('button', { type: 'button', class: 'eco-sd-btn', style: 'margin:0', onclick: go('soumis') }, 'Envoyer à BE+')));
      if (o.id && /brouillon|refuse/.test(o.statut)) add(f, el('button', { type: 'button', class: 'eco-sd-x', onclick: function () { if (!confirm('Supprimer ce projet ?')) return; db(function (c) { return c.from('rse_projets').delete().eq('id', o.id).select('id'); }).then(function () { st.edit = null; charger(); }, function (e) { alert(msg(e)); }); } }, 'Supprimer'));
      add(box, f);
    }
    function formLivrable(box, surPlace) {
      var o = st.livrable;
      add(box, el('button', { type: 'button', class: 'eco-sd-x rse-retour', onclick: function () { st.livrable = null; draw(); } }, surPlace ? '✕ Fermer' : '← Mon club'), el(surPlace ? 'h2' : 'h1', { class: surPlace ? 'rse-h' : 'eco-sd-h' }, 'Déposer un livrable'),
        el('p', { class: 'eco-sd-p' }, 'Photo de l’équipement, attestation de formation, facture, reçu fiscal émis par le club, article… Le lien peut pointer vers BE+ Cloud ou un autre espace sécurisé.'));
      var f = el('div', { class: 'rse-form' }, champ('Titre', o, 'titre'), champ('Lien (https://…)', o, 'lien', 'url'), champZone('Note (facultatif)', o, 'note'));
      add(f, el('button', { type: 'button', class: 'eco-sd-btn', onclick: function (ev) {
        ev.target.disabled = true;
        db(function (c) { return c.rpc('rse_ajouter_livrable', { p_engagement: o.e.id, p_titre: txt(o.titre, 160), p_lien: txt(o.lien, 500) || null, p_note: txt(o.note, 600) || null }); })
          .then(function () { st.livrable = null; charger(); }, function (e) { ev.target.disabled = false; alert(msg(e)); });
      } }, 'Déposer'));
      add(box, f);
    }
    function vueOfferts(box) {
      add(box, el('p', { class: 'eco-sd-p' }, 'Une entreprise vous offre un accès BE+. Rien ne se passe sans votre accord.'));
      st.invits.forEach(function (i) {
        var o = { partage: !!i.partage_financeur };
        add(box, el('section', { class: 'rse-bloc' }, el('div', { class: 'rse-k' }, MODULES[i.module] || i.module), el('h2', { class: 'rse-h' }, 'Offert par ' + i.financeur),
          el('p', { class: 'eco-sd-m' }, 'Du ' + dateFr(i.debut) + ' au ' + dateFr(i.fin) + (i.projet ? ' · ' + i.projet : '')),
          i.statut === 'invite' || i.statut === 'refuse' ? [
            !i.mineur ? caseB('J’accepte que ' + i.financeur + ' voie mon nom dans son rapport d’impact (sinon je reste anonyme)', o, 'partage') : el('p', { class: 'eco-sd-m' }, 'Vous avez moins de 18 ans : votre nom n’est jamais transmis à l’entreprise. L’accès s’active après l’accord de vos parents, validé par BE+.'),
            el('div', { class: 'rse-row' }, el('button', { type: 'button', class: 'eco-sd-btn', style: 'margin:0', onclick: function () { rep(i, true, o.partage); } }, 'Accepter'),
              i.statut === 'invite' ? el('button', { type: 'button', class: 'rse-btn rse-btn2', onclick: function () { rep(i, false, false); } }, 'Refuser') : null)]
            : el('p', { class: 'rse-ok' }, i.statut === 'actif' ? 'Accès actif. Il apparaît dans Mon espace › Abonnement.' : i.statut === 'accepte' ? 'Accepté. BE+ active votre accès très vite.' : 'Accès retiré.')));
      });
      function rep(i, oui, partage) { db(function (c) { return c.rpc('rse_repondre_invitation', { p_id: i.id, p_accepte: oui, p_partage: partage }); }).then(charger, function (e) { alert(msg(e)); }); }
    }
    // petits champs (espace public)
    function champ(l, o, k, type) { return el('label', { class: 'rse-l' }, el('span', { class: 'rse-lbl' }, l), el('input', { class: 'eco-sd-in2', type: type || 'text', value: o[k] == null ? '' : o[k], inputmode: type === 'number' ? 'decimal' : null, min: type === 'number' ? '0' : null, oninput: function (e) { o[k] = e.target.value; } })); }
    function champZone(l, o, k) { return el('label', { class: 'rse-l' }, el('span', { class: 'rse-lbl' }, l), el('textarea', { class: 'eco-sd-in2', rows: '3', maxlength: '3000', oninput: function (e) { o[k] = e.target.value; } }, o[k] || '')); }
    function champSel(l, o, k, opts, apres) { var s = el('select', { class: 'eco-sd-in2', onchange: function (e) { o[k] = e.target.value; if (apres) apres(); } }, opts.map(function (x) { var op = el('option', { value: x[0] }, x[1]); if (x[0] === (o[k] || '')) op.selected = true; return op; })); return el('label', { class: 'rse-l' }, el('span', { class: 'rse-lbl' }, l), s); }
    function caseB(l, o, k) { return el('label', { class: 'eco-sd-opt' + (o[k] ? ' is-on' : '') }, el('input', { type: 'checkbox', checked: !!o[k], onchange: function (e) { o[k] = e.target.checked; e.target.parentNode.classList.toggle('is-on', o[k]); } }), ' ', l); }
    draw(); charger();
    setTimeout(function () { var b = racine.querySelector('.eco-sd-x'); if (b) b.focus(); }, 50);
  }

  // ---------------------------------------------------------------- administration (onglet de Écosystème BE+)
  var ad = { vue: 'projets', charge: false, err: '', projets: [], engs: [], acces: [], vis: [], chiffres: {}, edit: null, benef: null, filtre: '', fEtat: '', rapport: { org: '', debut: '', fin: '' } };
  function adCharger(ctx) {
    ad.charge = true; ad.err = '';
    var q = ctx.db;
    Promise.all([
      q(function (c) { return c.from('rse_projets').select('*').order('cree_le', { ascending: false }).limit(2000); }),
      q(function (c) { return c.from('rse_engagements').select('*').order('cree_le', { ascending: false }).limit(2000); }),
      q(function (c) { return c.from('rse_acces').select('*').order('cree_le', { ascending: false }); }),
      q(function (c) { return c.from('rse_visibilite').select('*').order('jour', { ascending: false }).limit(1000); }),
      q(function (c) { return c.rpc('rse_chiffres'); })
    ]).then(function (r) { ad.projets = r[0] || []; ad.engs = r[1] || []; ad.acces = r[2] || []; ad.vis = r[3] || []; ad.chiffres = r[4] || {}; ctx.render(); },
      function (e) { ad.err = estSql(e) ? 'sql' : msg(e); ctx.render(); });
  }
  function adSave(ctx, p, ok) { return ctx.db(p).then(function (r) { if (ok) ctx.toast(ok); adCharger(ctx); return r; }, function (e) { ctx.toast(msg(e)); throw e; }); }
  function adVue(ctx, infos) {
    var E = ctx.E; infos = infos || {};
    var orgs = infos.orgs || [];
    if (!ad.charge) { adCharger(ctx); return [E('p', {}, 'Chargement…')]; }
    if (ad.err === 'sql') return [E('div', { class: 'cba-card' }, E('strong', {}, 'Une étape à faire une seule fois (2 minutes)'),
      E('ol', { style: 'line-height:1.8;margin:.5rem 0 .8rem;padding-left:1.2rem' },
        E('li', {}, 'Ouvrez supabase.com, projet Casa Besports, menu « SQL Editor », puis « New query ».'),
        E('li', {}, 'Sur GitHub, ouvrez supabase/kinsemi.sql, cliquez « Copy raw file », collez tout dans Supabase.'),
        E('li', {}, 'Cliquez « Run ». Le message « Success » s’affiche.'),
        E('li', {}, 'Revenez ici et cliquez « Actualiser ».')),
      E('p', { class: 'cba-sub' }, 'Il faut avoir lancé avant supabase/ecosysteme.sql et supabase/postes-notifications.sql. Guide : docs/KINSEMI-RSE.md.'),
      E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { ad.charge = false; ctx.render(); } }, 'Actualiser'))];
    if (ad.err) return [E('div', { class: 'cba-note' }, ad.err), E('button', { type: 'button', class: 'cba-btn', onclick: function () { ad.charge = false; ctx.render(); } }, 'Réessayer')];
    var mod = (infos.modules || []).filter(function (m) { return m.id === 'kinsemi'; })[0];
    var k = ad.chiffres || {};
    var tete = [E('p', { class: 'cba-sub' }, 'Les entreprises financent les projets des clubs et des accès BE+ pour les sportifs. Module ' + (mod ? '« ' + ({ projet: 'Projet', experimentation: 'Expérimentation', liste_attente: 'Liste d’attente', disponible: 'Disponible', suspendu: 'Suspendu' }[mod.etat] || mod.etat) + ' »' : '') + ' : changez son état dans l’onglet Modules. Aucun paiement en ligne ici.'),
      E('div', { class: 'eco-ad-tuiles' },
        tuile(E, 'Projets à relire', k.projets_soumis || 0), tuile(E, 'Projets publiés', k.projets_publies || 0, eur(k.besoin_total) + ' de besoins'), tuile(E, 'Intentions à traiter', k.intentions || 0),
        tuile(E, 'Engagé', eur(k.engage), eur(k.verse) + ' versés'), tuile(E, 'Entreprises', k.financeurs || 0), tuile(E, 'Sportifs équipés', k.beneficiaires_actifs || 0, (k.invitations || 0) + ' invitations en cours')),
      E('div', { class: 'eco-ad-row' }, E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { ouvrir(); } }, 'Voir l’espace RSE comme un visiteur'),
        !orgs.some(function (o) { return (o.modules || []).indexOf('kinsemi') >= 0; }) ? E('span', { class: 'cba-sub', style: 'margin:0' }, 'Astuce : créez l’organisation KINSEMI (onglet Organisations, module « kinsemi ») pour qu’elle soit le partenaire concerné dans le registre.') : null)];
    var sous = [['projets', 'Projets' + (k.projets_soumis ? ' (' + k.projets_soumis + ')' : '')], ['engs', 'Engagements' + (k.intentions ? ' (' + k.intentions + ')' : '')], ['acces', 'Accès financés'], ['vis', 'Visibilité'], ['rapports', 'Rapports']];
    var nav = E('div', { class: 'eco-ad-nav rse-ad-nav' }, sous.map(function (o) { return E('button', { type: 'button', class: 'cba-btn sm' + (ad.vue === o[0] ? ' pri' : ''), 'aria-pressed': ad.vue === o[0] ? 'true' : 'false', onclick: function () { ad.vue = o[0]; ad.edit = null; ad.benef = null; ad.filtre = ''; ad.fEtat = ''; ctx.render(); } }, o[1]); }));
    var corps = ({ projets: adProjets, engs: adEngs, acces: adAcces, vis: adVis, rapports: adRapports })[ad.vue](ctx, orgs);
    return tete.concat(nav, corps);
  }
  function tuile(E, l, v, s) { return E('div', { class: 'eco-ad-tuile' }, E('span', {}, l), E('b', {}, String(v)), s ? E('small', {}, s) : null); }
  function fChamp(E, o, l, k, type) { return E('label', { class: 'eco-ad-l' }, l, E('input', { class: 'cba-in', type: type || 'text', value: o[k] == null ? '' : o[k], oninput: function (e) { o[k] = e.target.value; } })); }
  function fSel(E, o, l, k, opts, ctx) { return E('label', { class: 'eco-ad-l' }, l, E('select', { class: 'cba-in', onchange: function (e) { o[k] = e.target.value; if (ctx) ctx.render(); } }, opts.map(function (x) { var op = E('option', { value: x[0] }, x[1]); if (x[0] === (o[k] == null ? '' : o[k])) op.selected = true; return op; }))); }
  function fZone(E, o, l, k) { return E('label', { class: 'eco-ad-l' }, l, E('textarea', { class: 'cba-in', rows: 2, oninput: function (e) { o[k] = e.target.value; } }, o[k] || '')); }
  function fCase(E, o, l, k, ctx) { return E('label', { class: 'eco-ad-chip' }, E('input', { type: 'checkbox', checked: !!o[k], onchange: function (e) { o[k] = e.target.checked; if (ctx) ctx.render(); } }), ' ', l); }
  function filtres(E, ctx, etats) {
    return E('div', { class: 'eco-ad-row' }, E('input', { class: 'cba-in', type: 'search', placeholder: 'Rechercher', value: ad.filtre, oninput: function (e) { ad.filtre = e.target.value; clearTimeout(ad._t); ad._t = setTimeout(ctx.render, 250); } }),
      E('select', { class: 'cba-in eco-ad-sel', onchange: function (e) { ad.fEtat = e.target.value; ctx.render(); } }, [['', 'Tous les états']].concat(obj(etats)).map(function (x) { var o = E('option', { value: x[0] }, x[1]); if (x[0] === ad.fEtat) o.selected = true; return o; })));
  }
  function orgNom(orgs, id) { var g = orgs.filter(function (o) { return o.id === id; })[0]; return g ? g.nom : ''; }

  function adProjets(ctx, orgs) {
    var E = ctx.E;
    var ouvert = ad.edit && ad.edit.t === 'projet' ? ad.edit.o : null;   // formulaire à la place de la ligne (js/sur-place.js)
    var f = ad.filtre.toLowerCase();
    var l = ad.projets.filter(function (p) { return (!ad.fEtat ? p.statut !== 'archive' : p.statut === ad.fEtat) && (!f || [p.ref, p.titre, p.club_nom, p.territoire, p.discipline].join(' ').toLowerCase().indexOf(f) >= 0); });
    var engage = function (id) { return ad.engs.filter(function (e) { return e.projet_id === id && /convention|verse|livre|clos/.test(e.statut); }).reduce(function (s, e) { return s + (+e.montant || 0); }, 0); };
    return [E('div', { class: 'eco-ad-row' }, E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { ad.edit = { t: 'projet', o: { club_nom: '', structure: 'association', titre: '', categorie: 'equipement', statut: 'brouillon', mecenat_eligible: 'non_verifie', impact: {} } }; ctx.render(); } }, '+ Projet (saisi pour un club)'),
        E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { csv('rse-projets-be.csv', ['Référence', 'Club', 'Titre', 'Catégorie', 'Territoire', 'Besoin', 'Engagé', 'État', 'Mécénat', 'Jeunes', 'Inclusion', 'Échéance'],
          l.map(function (p) { return [p.ref, p.club_nom, p.titre, CATS[p.categorie], p.territoire, p.montant_besoin, engage(p.id), ETATS_P[p.statut], p.mecenat_eligible, p.public_jeunes ? 'oui' : '', p.public_inclusion ? 'oui' : '', p.echeance]; })); } }, 'Exporter')),
      filtres(E, ctx, ETATS_P),
      l.length || ouvert ? CasaSurPlace.liste(l, ouvert, function (p) {
        return E('div', { class: 'cba-card eco-ad-li' }, E('div', { class: 'eco-ad-li-t' }, E('strong', {}, (p.ref || '') + ' · ' + p.titre), E('span', { class: 'eco-ad-pill' + (p.statut === 'soumis' ? ' eco-r-demande' : /publie|finance|realise/.test(p.statut) ? ' eco-r-actif' : '') }, ETATS_P[p.statut]),
          p.mecenat_eligible === 'eligible' ? E('span', { class: 'eco-ad-pill' }, 'Mécénat éligible') : null,
          E('div', { class: 'cba-sub', style: 'margin:.2rem 0 0' }, [p.club_nom, CATS[p.categorie], p.territoire, p.montant_besoin ? eur(engage(p.id)) + ' / ' + eur(p.montant_besoin) : '', p.echeance ? 'avant le ' + dateFr(p.echeance) : ''].filter(Boolean).join(' · '))),
          E('div', { class: 'eco-ad-act' },
            p.statut === 'soumis' || p.statut === 'refuse' ? E('button', { type: 'button', class: 'cba-btn sm pri', onclick: function () { adSave(ctx, function (c) { return c.from('rse_projets').update({ statut: 'publie', note_admin: null }).eq('id', p.id).select('id'); }, 'Projet publié au catalogue'); } }, 'Publier') : null,
            p.statut === 'soumis' ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { var n = window.prompt('Message au club (ce qu’il faut revoir) :', ''); if (n == null) return; adSave(ctx, function (c) { return c.from('rse_projets').update({ statut: 'refuse', note_admin: txt(n, 2000) || null }).eq('id', p.id).select('id'); }, 'Renvoyé au club'); } }, 'À revoir') : null,
            E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { ad.edit = { t: 'projet', o: JSON.parse(JSON.stringify(p)) }; ctx.render(); } }, 'Ouvrir')));
      }, function (o) { return adProjetForm(ctx, orgs, o); }) : E('p', { class: 'cba-sub' }, 'Aucun projet.')];
  }
  function adProjetForm(ctx, orgs, o) {
    var E = ctx.E; o.impact = o.impact || {};
    var clubs = orgs.filter(function (g) { return g.type === 'club'; });
    return [E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { ad.edit = null; ctx.render(); } }, '✕ Fermer'),
      E('div', { class: 'cba-card' }, E('strong', {}, o.ref || 'Nouveau projet'),
        E('div', { class: 'eco-ad-row' }, fSel(E, o, 'Organisation club (facultatif)', 'org_id', [['', 'Aucune']].concat(clubs.map(function (g) { return [g.id, g.nom]; }))), fChamp(E, o, 'Nom du club', 'club_nom'), fSel(E, o, 'Statut juridique', 'structure', obj(STRUCT)), fChamp(E, o, 'Club dans le Vestiaire (identifiant, pour « club entier »)', 'club_vestiaire')),
        fChamp(E, o, 'Titre', 'titre'), fZone(E, o, 'Résumé', 'resume'),
        E('div', { class: 'eco-ad-row' }, fSel(E, o, 'Catégorie', 'categorie', obj(CATS), ctx), o.categorie === 'acces_be' ? fSel(E, o, 'Accès BE+', 'acces_module', [['', 'Choisir']].concat(obj(MODULES))) : null, fChamp(E, o, 'Discipline', 'discipline'), fChamp(E, o, 'Territoire', 'territoire')),
        E('div', { class: 'eco-ad-row' }, fChamp(E, o, 'Montant nécessaire (€)', 'montant_besoin', 'number'), fChamp(E, o, 'Sportifs concernés', 'beneficiaires_prevus', 'number'), fChamp(E, o, 'Échéance', 'echeance', 'date'), fChamp(E, o, 'Image (lien https)', 'image')),
        E('div', { class: 'eco-ad-row' }, fCase(E, o, 'Jeunes', 'public_jeunes'), fCase(E, o, 'Inclusion', 'public_inclusion')),
        fZone(E, o, 'Contreparties proposées', 'contreparties'),
        E('div', { class: 'eco-ad-row' }, IMPACT.map(function (x) { return fChamp(E, o.impact, x[1] + ' (déclaré)', x[0], 'number'); })),
        fCase(E, o, 'Impact vérifié par BE+ (justificatifs vus)', 'impact_verifie'),
        E('div', { class: 'eco-ad-row' }, fSel(E, o, 'Mécénat', 'mecenat_eligible', [['non_verifie', 'Éligibilité non vérifiée'], ['eligible', 'Éligible (intérêt général vérifié)'], ['non_eligible', 'Non éligible']]), fSel(E, o, 'État', 'statut', obj(ETATS_P))),
        E('p', { class: 'cba-sub' }, 'Mécénat : marquez « éligible » seulement après avoir vu la preuve (association d’intérêt général, rescrit fiscal ou statut équivalent). Le club émet les reçus fiscaux, jamais BE+.'),
        fZone(E, o, 'Message au club (visible du porteur)', 'note_admin'),
        E('div', { class: 'eco-ad-row', style: 'margin-top:.6rem' }, E('button', { type: 'button', class: 'cba-btn pri', onclick: function () {
          if (!txt(o.club_nom) || txt(o.titre).length < 3) { ctx.toast('Indiquez le club et le titre.'); return; }
          var imp = {}; IMPACT.forEach(function (x) { var v = parseInt(o.impact[x[0]], 10); if (v > 0) imp[x[0]] = v; });
          var row = { org_id: o.org_id || null, club_nom: txt(o.club_nom, 120), club_vestiaire: txt(o.club_vestiaire, 60) || null, structure: o.structure, titre: txt(o.titre, 140), resume: txt(o.resume, 3000) || null, categorie: o.categorie,
            acces_module: o.categorie === 'acces_be' ? o.acces_module || null : null, discipline: txt(o.discipline, 60) || null, territoire: txt(o.territoire, 120) || null, montant_besoin: num(o.montant_besoin),
            beneficiaires_prevus: parseInt(o.beneficiaires_prevus, 10) || null, echeance: o.echeance || null, image: /^https:\/\//.test(txt(o.image, 500)) ? txt(o.image, 500) : null, public_jeunes: !!o.public_jeunes, public_inclusion: !!o.public_inclusion,
            contreparties: txt(o.contreparties, 2000) || null, impact: imp, impact_verifie: !!o.impact_verifie, mecenat_eligible: o.mecenat_eligible, statut: o.statut, note_admin: txt(o.note_admin, 2000) || null };
          adSave(ctx, function (c) { return o.id ? c.from('rse_projets').update(row).eq('id', o.id).select('*') : c.from('rse_projets').insert(row).select('*'); }, 'Enregistré').then(function (r) { if (r && r[0]) ad.edit = { t: 'projet', o: r[0] }; ctx.render(); });
        } }, 'Enregistrer'),
          o.id ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { adSave(ctx, function (c) { return c.from('rse_projets').update({ statut: 'archive' }).eq('id', o.id).select('id'); }, 'Archivé').then(function () { ad.edit = null; }); } }, 'Archiver') : null,
          o.id ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { if (!window.confirm('Supprimer définitivement ce projet ? (impossible s’il a des engagements : archivez-le)')) return; adSave(ctx, function (c) { return c.from('rse_projets').delete().eq('id', o.id).select('id'); }, 'Supprimé').then(function () { ad.edit = null; }); } }, 'Supprimer') : null))];
  }

  function adEngs(ctx, orgs) {
    var E = ctx.E;
    var ouvert = ad.edit && ad.edit.t === 'eng' ? ad.edit.o : null;   // formulaire à la place de la ligne (js/sur-place.js)
    var f = ad.filtre.toLowerCase();
    var proj = function (id) { return ad.projets.filter(function (p) { return p.id === id; })[0]; };
    var l = ad.engs.filter(function (e) { var p = proj(e.projet_id); return (!ad.fEtat || e.statut === ad.fEtat) && (!f || [e.ref, orgNom(orgs, e.financeur_org), p && p.titre, p && p.club_nom].join(' ').toLowerCase().indexOf(f) >= 0); });
    var financeurs = orgs.filter(function (g) { return /entreprise|sponsor|institution|partenaire/.test(g.type); });
    return [E('p', { class: 'cba-sub' }, 'Chaque soutien proposé par une entreprise crée aussi une ligne dans le Registre (mise en relation BE+). Faites avancer l’état au fil de la convention, du versement et des livrables.'),
      E('div', { class: 'eco-ad-row' }, E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { if (!financeurs.length) { ctx.toast('Créez d’abord l’organisation de l’entreprise (onglet Organisations, type entreprise ou sponsor).'); return; } ad.edit = { t: 'eng', o: { financeur_org: financeurs[0].id, type: 'sponsoring', statut: 'proposition', montant: 0, montant_verse: 0, livrables: [] } }; ctx.render(); } }, '+ Engagement'),
        E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { csv('rse-engagements-be.csv', ['Référence', 'Entreprise', 'Projet', 'Club', 'Type', 'État', 'Montant', 'Versé', 'Convention', 'Versement', 'Livrables', 'Justificatifs'],
          l.map(function (e) { var p = proj(e.projet_id); return [e.ref, orgNom(orgs, e.financeur_org), p ? p.titre : 'Accès BE+ financé', p ? p.club_nom : '', TYPES[e.type], ETATS_E[e.statut], e.montant, e.montant_verse, e.date_convention, e.date_versement, (e.livrables || []).length, e.justificatifs]; })); } }, 'Exporter')),
      filtres(E, ctx, ETATS_E),
      l.length || ouvert ? CasaSurPlace.liste(l, ouvert, function (e) {
        var p = proj(e.projet_id);
        return E('div', { class: 'cba-card eco-ad-li' }, E('div', { class: 'eco-ad-li-t' }, E('strong', {}, e.ref + ' · ' + orgNom(orgs, e.financeur_org) + ' → ' + (p ? p.club_nom : 'Accès BE+')), E('span', { class: 'eco-ad-pill' + (/intention|proposition/.test(e.statut) ? ' eco-r-demande' : e.statut === 'annule' ? ' eco-r-refuse' : ' eco-r-actif') }, ETATS_E[e.statut]),
          E('div', { class: 'cba-sub', style: 'margin:.2rem 0 0' }, [TYPES[e.type], p ? p.titre : '', e.montant ? eur(e.montant) : '', e.montant_verse ? 'versé ' + eur(e.montant_verse) : '', (e.livrables || []).length ? e.livrables.length + ' livrable(s)' : '', dateFr(e.cree_le)].filter(Boolean).join(' · '))),
          E('div', { class: 'eco-ad-act' }, E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { ad.edit = { t: 'eng', o: JSON.parse(JSON.stringify(e)) }; ctx.render(); } }, 'Ouvrir')));
      }, function (o) { return adEngForm(ctx, orgs, o); }) : E('p', { class: 'cba-sub' }, 'Aucun engagement.')];
  }
  function adEngForm(ctx, orgs, o) {
    var E = ctx.E; o.livrables = o.livrables || [];
    var financeurs = orgs.filter(function (g) { return /entreprise|sponsor|institution|partenaire/.test(g.type); });
    var projs = ad.projets.filter(function (p) { return /publie|finance|realise/.test(p.statut) || p.id === o.projet_id; });
    return [E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { ad.edit = null; ctx.render(); } }, '✕ Fermer'),
      E('div', { class: 'cba-card' }, E('strong', {}, o.ref || 'Nouvel engagement'),
        E('div', { class: 'eco-ad-row' }, fSel(E, o, 'Entreprise', 'financeur_org', financeurs.map(function (g) { return [g.id, g.nom]; })), fSel(E, o, 'Projet', 'projet_id', [['', 'Aucun (accès BE+ financé)']].concat(projs.map(function (p) { return [p.id, p.ref + ' · ' + p.titre]; }))),
          fSel(E, o, 'Type', 'type', obj(TYPES)), fSel(E, o, 'État', 'statut', obj(ETATS_E))),
        E('div', { class: 'eco-ad-row' }, fChamp(E, o, 'Montant (€)', 'montant', 'number'), fChamp(E, o, 'Versé (€)', 'montant_verse', 'number'), fChamp(E, o, 'Convention signée le', 'date_convention', 'date'), fChamp(E, o, 'Versé le', 'date_versement', 'date')),
        o.message ? E('p', { class: 'cba-sub' }, 'Mot de l’entreprise : « ' + o.message + ' »') : null,
        fZone(E, o, 'Contreparties négociées (sponsoring)', 'contreparties'),
        E('div', { class: 'eco-ad-row' }, fChamp(E, o, 'Mention publique (« Avec le soutien de … »)', 'mention'), fCase(E, o, 'Afficher le soutien dans l’espace RSE (l’entreprise est d’accord)', 'afficher_soutien')),
        fZone(E, o, 'Justificatifs (n° de convention, facture, reçu fiscal émis par le club)', 'justificatifs'),
        E('div', { class: 'eco-ad-l' }, 'Livrables déposés', o.livrables.length ? E('ul', { class: 'rse-ad-liv' }, o.livrables.map(function (x) {
          return E('li', {}, E('label', { class: 'eco-ad-chip' }, E('input', { type: 'checkbox', checked: String(x.valide) === 'true', onchange: function (e) { x.valide = e.target.checked; } }), ' Validé'), ' ', x.lien ? E('a', { href: x.lien, target: '_blank', rel: 'noopener' }, x.titre) : x.titre, E('span', { class: 'cba-sub' }, ' ' + dateFr(x.date) + (x.note ? ' · ' + x.note : '')));
        })) : E('span', { class: 'cba-sub' }, 'Aucun (le club les dépose depuis l’espace RSE).')),
        o.type === 'mecenat' ? E('p', { class: 'cba-note' }, 'Mécénat : la ligne du registre est « réglementée ». Aucune commission de BE+ sur un don sans avis écrit d’un juriste ; une contrepartie trop importante peut requalifier le don en sponsoring.') : null,
        E('div', { class: 'eco-ad-row', style: 'margin-top:.6rem' }, E('button', { type: 'button', class: 'cba-btn pri', onclick: function () {
          var row = { financeur_org: o.financeur_org, projet_id: o.projet_id || null, type: o.type, statut: o.statut, montant: num(o.montant), montant_verse: num(o.montant_verse), date_convention: o.date_convention || null, date_versement: o.date_versement || null,
            contreparties: txt(o.contreparties, 2000) || null, mention: txt(o.mention, 120) || null, afficher_soutien: !!o.afficher_soutien, justificatifs: txt(o.justificatifs, 4000) || null, livrables: o.livrables };
          adSave(ctx, function (c) { return o.id ? c.from('rse_engagements').update(row).eq('id', o.id).select('*') : c.from('rse_engagements').insert(row).select('*'); }, 'Enregistré').then(function (r) {
            if (r && r[0]) { ad.edit = { t: 'eng', o: r[0] };
              // le projet passe « Financé » quand les conventions couvrent le besoin
              var p = ad.projets.filter(function (x) { return x.id === r[0].projet_id; })[0];
              if (p && p.statut === 'publie' && p.montant_besoin > 0) { var tot = ad.engs.filter(function (e) { return e.projet_id === p.id && e.id !== r[0].id && /convention|verse|livre|clos/.test(e.statut); }).reduce(function (s, e) { return s + (+e.montant || 0); }, /convention|verse|livre|clos/.test(r[0].statut) ? +r[0].montant : 0);
                if (tot >= p.montant_besoin && window.confirm('Les engagements couvrent le besoin. Marquer le projet « Financé » ?')) adSave(ctx, function (c) { return c.from('rse_projets').update({ statut: 'finance' }).eq('id', p.id).select('id'); }, 'Projet financé'); }
            } ctx.render(); });
        } }, 'Enregistrer'),
          o.id && o.intermediation_id ? E('span', { class: 'cba-sub', style: 'margin:0' }, 'Relié au registre (onglet Registre) : saisissez-y la rémunération de BE+ si un contrat la prévoit.') : null,
          o.id && o.type === 'acces' ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { ad.vue = 'acces'; ad.edit = { t: 'acces', o: { engagement_id: o.id, module: 'potentiel', formule: FORMULES.potentiel, portee: 'selection', places: 10, debut: new Date().toISOString().slice(0, 10), fin: new Date(Date.now() + 365 * 864e5).toISOString().slice(0, 10) } }; ctx.render(); } }, 'Créer l’accès financé') : null))];
  }

  function adAcces(ctx, orgs) {
    var E = ctx.E;
    var ouvert = ad.edit && ad.edit.t === 'acces' ? ad.edit.o : null;   // formulaire à la place de la ligne (js/sur-place.js)
    if (ad.benef) return adBenef(ctx, orgs);
    var eng = function (id) { return ad.engs.filter(function (e) { return e.id === id; })[0] || {}; };
    var engsOk = ad.engs.filter(function (e) { return e.statut !== 'annule' && (e.type === 'acces' || (ad.projets.filter(function (p) { return p.id === e.projet_id; })[0] || {}).categorie === 'acces_be'); });
    return [E('p', { class: 'cba-sub' }, 'Une entreprise finance BE+ Carrière, POTENTIEL ou l’analyse vidéo pour un club entier ou une sélection de sportifs. Chaque sportif accepte d’abord ; l’activation utilise les offres d’Admin › Abonnés (« offert ») avec une date de fin. Un mineur n’est activé qu’avec l’accord parental validé.'),
      E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { if (!engsOk.length) { ctx.toast('Créez d’abord un engagement de type « Accès BE+ financé » (onglet Engagements).'); return; } ad.edit = { t: 'acces', o: { engagement_id: engsOk[0].id, module: 'potentiel', formule: FORMULES.potentiel, portee: 'selection', places: 10, debut: new Date().toISOString().slice(0, 10), fin: new Date(Date.now() + 365 * 864e5).toISOString().slice(0, 10) } }; ctx.render(); } }, '+ Accès financé'),
      ad.acces.length || ouvert ? CasaSurPlace.liste(ad.acces, ouvert, function (a) {
        var e = eng(a.engagement_id);
        return E('div', { class: 'cba-card eco-ad-li' }, E('div', { class: 'eco-ad-li-t' }, E('strong', {}, MODULES[a.module] + ' · offert par ' + orgNom(orgs, e.financeur_org)), E('span', { class: 'eco-ad-pill' + (a.statut === 'actif' ? ' eco-r-actif' : a.statut === 'annule' ? ' eco-r-refuse' : '') }, { prevu: 'Prévu', actif: 'Actif', termine: 'Terminé', annule: 'Annulé' }[a.statut]),
          E('div', { class: 'cba-sub', style: 'margin:.2rem 0 0' }, [a.portee === 'club' ? 'Club entier' + (a.club_vestiaire ? ' (' + a.club_vestiaire + ')' : '') : 'Sélection', a.places + ' places', 'du ' + dateFr(a.debut) + ' au ' + dateFr(a.fin), 'formule ' + a.formule, e.ref].filter(Boolean).join(' · '))),
          E('div', { class: 'eco-ad-act' }, E('button', { type: 'button', class: 'cba-btn sm pri', onclick: function () { ad.benef = { a: a, l: null, email: '' }; chargerBenef(ctx); } }, 'Bénéficiaires'),
            E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { ad.edit = { t: 'acces', o: JSON.parse(JSON.stringify(a)) }; ctx.render(); } }, 'Modifier')));
      }, function (o) { return adAccesForm(ctx, orgs, o); }) : E('p', { class: 'cba-sub' }, 'Aucun accès financé.')];
  }
  function adAccesForm(ctx, orgs, o) {
    var E = ctx.E;
    var engs = ad.engs.filter(function (e) { return e.statut !== 'annule'; });
    return [E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { ad.edit = null; ctx.render(); } }, '✕ Fermer'),
      E('div', { class: 'cba-card' }, E('strong', {}, o.id ? 'Modifier l’accès' : 'Nouvel accès financé'),
        E('div', { class: 'eco-ad-row' }, fSel(E, o, 'Engagement', 'engagement_id', engs.map(function (e) { return [e.id, e.ref + ' · ' + orgNom(orgs, e.financeur_org) + ' · ' + TYPES[e.type]]; })),
          E('label', { class: 'eco-ad-l' }, 'Module', E('select', { class: 'cba-in', onchange: function (e) { o.module = e.target.value; o.formule = FORMULES[o.module]; ctx.render(); } }, obj(MODULES).map(function (x) { var op = E('option', { value: x[0] }, x[1]); if (x[0] === o.module) op.selected = true; return op; }))),
          fChamp(E, o, 'Formule donnée (Admin › Abonnés)', 'formule')),
        E('div', { class: 'eco-ad-row' }, fSel(E, o, 'Pour', 'portee', [['selection', 'Une sélection de sportifs'], ['club', 'Un club entier (membres du Vestiaire)']], ctx), o.portee === 'club' ? fChamp(E, o, 'Club du Vestiaire (identifiant)', 'club_vestiaire') : null,
          fChamp(E, o, 'Places financées', 'places', 'number'), fChamp(E, o, 'Début', 'debut', 'date'), fChamp(E, o, 'Fin', 'fin', 'date'),
          o.id ? fSel(E, o, 'État', 'statut', [['prevu', 'Prévu'], ['actif', 'Actif'], ['termine', 'Terminé'], ['annule', 'Annulé']]) : null),
        E('p', { class: 'cba-sub' }, 'Formules proposées : carriere-premium (BE+ Carrière), potentiel-pro (POTENTIEL), ar-pro (Analyse vidéo Pro) ; pour un club, club-pro-video. Tant que les offres Carrière et POTENTIEL ne sont pas validées par les sondages, ces formules servent de trace : elles n’ouvrent rien de payant.'),
        E('button', { type: 'button', class: 'cba-btn pri', onclick: function () {
          var row = { engagement_id: o.engagement_id, module: o.module, formule: txt(o.formule, 30).toLowerCase(), portee: o.portee, club_vestiaire: o.portee === 'club' ? txt(o.club_vestiaire, 60) || null : null, places: Math.max(1, parseInt(o.places, 10) || 1), debut: o.debut, fin: o.fin };
          if (o.id) row.statut = o.statut;
          adSave(ctx, function (c) { return o.id ? c.from('rse_acces').update(row).eq('id', o.id).select('*') : c.from('rse_acces').insert(row).select('*'); }, 'Enregistré').then(function () { ad.edit = null; ctx.render(); });
        } }, 'Enregistrer'))];
  }
  function chargerBenef(ctx) {
    ctx.db(function (c) { return c.rpc('rse_admin_beneficiaires', { p_acces: ad.benef.a.id }); }).then(function (l) { ad.benef.l = l || []; ctx.render(); }, function (e) { ctx.toast(msg(e)); ad.benef.l = []; ctx.render(); });
    ctx.render();
  }
  function adBenef(ctx) {
    var E = ctx.E, b = ad.benef, a = b.a;
    var ETB = { invite: 'Invité', accepte: 'A accepté', actif: 'Actif', refuse: 'A refusé', retire: 'Retiré' };
    var rpc = function (nom, args, ok) { return ctx.db(function (c) { return c.rpc(nom, args); }).then(function (r) { ctx.toast(typeof r === 'number' ? ok.replace('%', r) : (typeof r === 'string' && r !== 'Invité' ? r : ok)); chargerBenef(ctx); adCharger(ctx); }, function (e) { ctx.toast(msg(e)); }); };
    var l = b.l || [];
    return [E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { ad.benef = null; ctx.render(); } }, '← Accès financés'),
      E('div', { class: 'cba-card' }, E('strong', {}, MODULES[a.module] + ' · ' + l.filter(function (x) { return /invite|accepte|actif/.test(x.statut); }).length + ' / ' + a.places + ' places'),
        E('div', { class: 'eco-ad-row' }, E('input', { class: 'cba-in', type: 'email', placeholder: 'E-mail du compte BE+ du sportif', value: b.email, oninput: function (e) { b.email = e.target.value; } }),
          E('button', { type: 'button', class: 'cba-btn sm pri', onclick: function () { if (!txt(b.email)) return; rpc('rse_inviter', { p_acces: a.id, p_email: txt(b.email) }, 'Invité'); b.email = ''; } }, 'Inviter'),
          a.portee === 'club' ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { rpc('rse_inviter_club', { p_acces: a.id }, '% membre(s) du club invité(s)'); } }, 'Inviter tout le club') : null,
          E('button', { type: 'button', class: 'cba-btn sm pri', onclick: function () { if (!window.confirm('Activer l’accès pour les sportifs qui ont accepté ? (offre « ' + a.formule + ' » jusqu’au ' + dateFr(a.fin) + ')')) return; rpc('rse_activer', { p_acces: a.id }, '% accès activé(s)'); } }, 'Activer les acceptés')),
        E('p', { class: 'cba-sub' }, 'Le sportif voit l’invitation dans l’espace RSE (lien casabesports.fr/#/rse) et l’accepte. Pensez à le prévenir par la Messagerie ou une notification.'),
        b.l == null ? E('p', {}, 'Chargement…') : l.length ? E('div', { class: 'eco-ad-tw' }, E('table', { class: 'eco-ad-t' }, E('thead', {}, E('tr', {}, ['Personne', 'État', 'Mineur', 'Nom partagé', ''].map(function (h) { return E('th', {}, h); }))),
          E('tbody', {}, l.map(function (x) { return E('tr', {}, E('td', {}, (x.nom ? x.nom + ' · ' : '') + x.email), E('td', {}, ETB[x.statut]), E('td', {}, x.mineur ? (x.accord_parental ? 'oui · accord parental ✓' : 'oui · accord parental manquant') : ''), E('td', {}, x.partage_financeur ? 'oui' : ''),
            E('td', {}, /invite|accepte|actif/.test(x.statut) ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { if (window.confirm('Retirer cet accès ?')) rpc('rse_retirer', { p_benef: x.id }, 'Retiré'); } }, 'Retirer') : null)); })))) : E('p', { class: 'cba-sub' }, 'Personne pour le moment.'))];
  }

  function adVis(ctx, orgs) {
    var E = ctx.E, o = ad._v = ad._v || { engagement_id: '', canal: 'gazette', jour: new Date().toISOString().slice(0, 10), vues: '', clics: '' };
    var engs = ad.engs.filter(function (e) { return /convention|verse|livre|clos/.test(e.statut); });
    var nom = function (id) { var e = ad.engs.filter(function (x) { return x.id === id; })[0]; return e ? e.ref + ' · ' + orgNom(orgs, e.financeur_org) : ''; };
    if (!o.engagement_id && engs[0]) o.engagement_id = engs[0].id;
    var tot = {}; ad.vis.forEach(function (v) { var k = v.engagement_id; tot[k] = tot[k] || { vues: 0, clics: 0 }; tot[k].vues += v.vues; tot[k].clics += v.clics; });
    return [E('p', { class: 'cba-sub' }, 'L’espace RSE compte tout seul les affichages des mentions « Avec le soutien de » (compteurs anonymes). Ajoutez ici les chiffres d’autres canaux (Gazette papier, réseaux sociaux, événement) : ils apparaissent « déclarés » dans le rapport.'),
      engs.length ? E('div', { class: 'cba-card' }, E('strong', {}, 'Saisir une mesure'),
        E('div', { class: 'eco-ad-row' }, fSel(E, o, 'Engagement', 'engagement_id', engs.map(function (e) { return [e.id, nom(e.id)]; })), fSel(E, o, 'Canal', 'canal', obj(CANAUX)), fChamp(E, o, 'Jour', 'jour', 'date'), fChamp(E, o, 'Affichages / portée', 'vues', 'number'), fChamp(E, o, 'Clics', 'clics', 'number')),
        E('button', { type: 'button', class: 'cba-btn pri', onclick: function () {
          var row = { engagement_id: o.engagement_id, canal: o.canal, jour: o.jour, vues: parseInt(o.vues, 10) || 0, clics: parseInt(o.clics, 10) || 0, saisie_admin: true };
          adSave(ctx, function (c) { return c.from('rse_visibilite').upsert(row, { onConflict: 'engagement_id,jour,canal,saisie_admin' }).select('*'); }, 'Mesure enregistrée').then(function () { o.vues = ''; o.clics = ''; });
        } }, 'Enregistrer')) : E('p', { class: 'cba-sub' }, 'Aucune convention signée pour le moment.'),
      E('div', { class: 'eco-ad-tw' }, E('table', { class: 'eco-ad-t' }, E('thead', {}, E('tr', {}, ['Engagement', 'Affichages', 'Clics'].map(function (h) { return E('th', {}, h); }))),
        E('tbody', {}, Object.keys(tot).length ? Object.keys(tot).map(function (k) { return E('tr', {}, E('td', {}, nom(k)), E('td', {}, String(tot[k].vues)), E('td', {}, String(tot[k].clics))); }) : E('tr', {}, E('td', { colspan: '3' }, 'Pas encore de mesure.')))))];
  }

  function adRapports(ctx, orgs) {
    var E = ctx.E, o = ad.rapport, y = new Date().getFullYear();
    var fin = orgs.filter(function (g) { return ad.engs.some(function (e) { return e.financeur_org === g.id; }); });
    if (!o.org && fin[0]) o.org = fin[0].id;
    if (!o.debut) o.debut = y + '-01-01';
    if (!o.fin) o.fin = new Date().toISOString().slice(0, 10);
    return [E('p', { class: 'cba-sub' }, 'Le rapport d’impact RSE d’une entreprise : montants, clubs et projets soutenus, sportifs équipés (anonymes sauf accord, jamais les mineurs), livrables, visibilité obtenue. L’entreprise l’obtient elle-même depuis l’espace RSE si son collaborateur a la permission « rapports ».'),
      fin.length ? E('div', { class: 'cba-card' }, E('div', { class: 'eco-ad-row' }, fSel(E, o, 'Entreprise', 'org', fin.map(function (g) { return [g.id, g.nom]; })), fChamp(E, o, 'Du', 'debut', 'date'), fChamp(E, o, 'Au', 'fin', 'date')),
        E('div', { class: 'eco-ad-row' }, E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { ctx.db(function (c) { return c.rpc('rse_rapport', { p_org: o.org, p_debut: o.debut, p_fin: o.fin }); }).then(ouvrirRapport, function (e) { ctx.toast(msg(e)); }); } }, 'Ouvrir le rapport (imprimer ou PDF)'),
          E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { ctx.db(function (c) { return c.rpc('rse_rapport', { p_org: o.org, p_debut: o.debut, p_fin: o.fin }); }).then(function (r) {
            csv('rapport-rse-' + (r.organisation || '').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.csv', ['Référence', 'Projet', 'Club', 'Type', 'État', 'Montant', 'Versé', 'Livrables'], (r.engagements || []).map(function (e) { return [e.ref, e.projet, e.club, TYPES[e.type], ETATS_E[e.statut], e.montant, e.verse, (e.livrables || []).length]; }));
          }, function (e) { ctx.toast(msg(e)); }); } }, 'Exporter (tableur)'))) : E('p', { class: 'cba-sub' }, 'Aucune entreprise engagée pour le moment.')];
  }

  // ---------------------------------------------------------------- styles (charte BE+ : bleu nuit, or, angles droits, League Spartan)
  function styles() {
    if (document.getElementById('rse-css')) return;
    var s = document.createElement('style'); s.id = 'rse-css';
    s.textContent = [
      '.rse-in{max-width:760px}.rse-nav{display:flex;gap:0;border-bottom:1.5px solid #d3dedc;margin:.4rem 0 1rem;overflow-x:auto;scrollbar-width:none}',
      '.rse-tab{flex:none;min-height:46px;padding:0 .9rem;border:0;border-bottom:3px solid transparent;background:none;color:#587080;font:800 13px "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.06em;cursor:pointer}.rse-tab.is-on{color:#10283a;border-bottom-color:#f2b33d}',
      '.rse-filtres{display:flex;flex-wrap:wrap;gap:.35rem;margin:0 0 .8rem}.rse-chip{min-height:38px;padding:0 .7rem;border:1.5px solid #b4c6c4;background:#fff;color:#10283a;font:600 13px Inter,sans-serif;cursor:pointer}.rse-chip.is-on{background:#10283a;color:#fff;border-color:#10283a}',
      '.rse-carte,.rse-bloc{border:1px solid #d3dedc;border-top:4px solid #10283a;padding:.9rem 1rem 1rem;margin:0 0 .9rem}.rse-img{display:block;width:calc(100% + 2rem);margin:-.9rem -1rem .8rem;aspect-ratio:16/7;object-fit:cover}',
      '.rse-k{font:800 11.5px "League Spartan",sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#8a6d1f}.rse-h{font:800 1.3rem/1.1 "League Spartan",sans-serif;margin:.25rem 0 .2rem}.rse-club{font-weight:600;font-size:14px;color:#587080;margin-bottom:.4rem}',
      '.rse-p{margin:.3rem 0 .6rem}.rse-tags{display:flex;flex-wrap:wrap;gap:.3rem;margin:.2rem 0 .6rem}.rse-tag{padding:.08rem .45rem;border:1px solid #b4c6c4;font:700 11px/1.5 "Barlow Condensed",Inter,sans-serif;text-transform:uppercase;letter-spacing:.06em;color:#587080}.rse-tag-v{background:#2f6b4f;border-color:#2f6b4f;color:#fff}',
      '.rse-jauge{height:10px;background:#e7eeec;margin:.4rem 0 .3rem}.rse-jauge i{display:block;height:100%;background:#f2b33d;min-width:2px}.rse-chiffres{font-size:14px}.rse-chiffres b{font:800 17px "League Spartan",sans-serif}',
      '.rse-cp{font-size:13.5px;margin:.5rem 0 0}.rse-soutiens{font-size:13px;margin:.5rem 0 0;color:#2f6b4f;font-weight:600}.rse-soutiens::before{content:"";display:inline-block;width:8px;height:8px;background:#f2b33d;margin-right:.4rem}',
      '.rse-form{display:flex;flex-direction:column;gap:.1rem}.rse-l{display:flex;flex-direction:column;margin:.25rem 0}.rse-lbl{font:700 13px Inter,sans-serif;margin:.4rem 0 .1rem}.rse-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:0 .6rem}',
      '.rse-row{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;margin:.5rem 0}.rse-btn{min-height:44px;padding:0 1rem;border:0;background:#10283a;color:#fff;font:800 13px "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.05em;cursor:pointer}',
      '.rse-btn2{background:transparent;color:#10283a;border:1.5px solid #10283a}.rse-retour{padding:0;margin-bottom:.2rem}.rse-list{list-style:none;margin:.6rem 0 0;padding:0}.rse-list li{display:flex;justify-content:space-between;gap:.6rem;align-items:center;padding:.55rem 0;border-top:1px solid #e7eeec}',
      '.rse-ok{color:#2f6b4f;font-weight:600;margin:.4rem 0 0}.rse-ad-liv{margin:.2rem 0;padding-left:1rem;font-weight:400}.rse-ad-nav{border-top:1px solid var(--line,#ddd);padding-top:.7rem}',
      '@media(max-width:600px){.rse-h{font-size:1.15rem}.rse-list li{flex-wrap:wrap}}'
    ].join('');
    document.head.appendChild(s);
  }
  if (typeof document !== 'undefined') styles();

  // Onglet ajouté à l'administration Écosystème BE+ (js/ecosysteme.js lit window.CasaEcoOnglets)
  if (typeof window !== 'undefined') {
    window.CasaEcoOnglets = window.CasaEcoOnglets || [];
    if (!window.CasaEcoOnglets.some(function (x) { return x.id === 'rse'; }))
      window.CasaEcoOnglets.push({ id: 'rse', label: function () { var n = (ad.chiffres && (ad.chiffres.projets_soumis || 0) + (ad.chiffres.intentions || 0)) || 0; return 'RSE · KINSEMI' + (n ? ' (' + n + ')' : ''); }, vue: function (ctx, infos) { return adVue(ctx, infos); } });
  }

  // Page partenaire #/espace/kinsemi (js/espaces-partenaires.js, si présente) : rubrique « Financer un projet » qui ouvre l'espace RSE.
  // Sans cette page, rien ne change : l'espace RSE reste accessible par #/rse.
  var rubriqueOk = false;
  function brancherEspace() {
    if (rubriqueOk || typeof window === 'undefined' || !window.CasaEspaces || typeof window.CasaEspaces.ajouterRubrique !== 'function') return;
    rubriqueOk = true;
    try {
      window.CasaEspaces.ajouterRubrique('kinsemi', { id: 'rse', titre: 'Financer un projet', avant: 'suivi', rendu: function () {
        return el('div', { class: 'rse-espace' }, el('p', null, 'Les clubs publient leurs besoins (équipements, formation, jeunes, inclusion, vidéo, accès BE+). Les entreprises les soutiennent par du sponsoring, du mécénat quand il est possible, ou en offrant BE+ à leurs sportifs, avec un rapport d’impact RSE.'),
          el('button', { type: 'button', class: 'rse-btn', onclick: function () { ouvrir(); } }, 'Voir les projets à soutenir'));
      } });
    } catch (e) { rubriqueOk = false; }
  }
  if (typeof window !== 'undefined') { brancherEspace(); window.addEventListener('load', function () { brancherEspace(); setTimeout(brancherEspace, 2000); }); }

  return { ouvrir: ouvrir, rapportHtml: rapportHtml, brancherEspace: brancherEspace,
    compter: function (engagement, canal, clic) { return db(function (c) { return c.rpc('rse_compter', { p_engagement: engagement, p_canal: canal || 'autre', p_clic: !!clic }); }).catch(function () {}); } };
})();
if (typeof window !== 'undefined') window.CasaKinsemi = CasaKinsemi;
