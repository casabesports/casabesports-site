/*
 * Casa Besports — espace « Mise à jour du Terrain » (onglets de l'espace administrateur).
 * Réservé à l'administrateur et aux personnes qu'il autorise (Abonnés › Outils réservés › Mise à jour du Terrain,
 * supabase/terrain-equipe.sql). Deux écrans :
 *  - « Sources et démarche » : les liens officiels rangés par discipline et par besoin (résultats, agenda, calendrier,
 *    classement, clubs), la démarche en 4 étapes et le passage direct à l'import (onglet Résultats) ;
 *  - « Effectifs et staffs » : direction, staff et joueurs de chaque club, saisis à la main ou importés
 *    (tableur, .csv, texte collé, JSON, dossier entier). Publiés dans CASA_CLUBS (equipeClub) et CASA_JOUEURS.
 * Règles : rien n'est inventé ; un joueur n'est affiché que si l'accord est coché (accord des parents pour un mineur) ;
 * un mineur est affiché « Prénom N. » sans photo ; aucune date de naissance n'est gardée.
 * Guide : docs/MISE-A-JOUR-TERRAIN.md
 */
(function () {
  'use strict';
  var TYPES = [['resultats', 'Résultats', 'les scores des matchs joués'], ['agenda', 'Agenda', 'les prochains matchs (date, heure, lieu)'], ['calendrier', 'Calendrier', 'toute la saison'], ['classement', 'Classement', 'le tableau de la poule'], ['clubs', 'Clubs, effectifs, staffs', 'fiches officielles des clubs']];
  var CSS = '' +
    '.pt-steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:.6rem;margin:.2rem 0 .9rem;padding:0;list-style:none;counter-reset:pt}' +
    '.pt-steps li{border:1.5px solid var(--line,#ddd);padding:.7rem .8rem;counter-increment:pt;position:relative;line-height:1.4;font-size:14px}' +
    '.pt-steps li::before{content:counter(pt);display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;margin-right:.45rem;background:#ffc252;color:#0b2135;font-weight:900;font-size:14px}' +
    '.pt-steps strong{font-size:15px}' +
    '.pt-steps span{display:block;margin-top:.3rem;opacity:.8;font-size:13px}' +
    '.pt-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:.7rem;margin:.7rem 0}' +
    '.pt-type{border:1.5px solid var(--line,#ddd);padding:.75rem .8rem}' +
    '.pt-type h3{margin:0;font-size:15px;font-weight:900;text-transform:uppercase;letter-spacing:.03em}' +
    '.pt-type>p{margin:.15rem 0 .5rem;font-size:12.5px;opacity:.75}' +
    '.pt-lien{display:block;text-decoration:none;color:inherit;border-left:3px solid #ffc252;padding:.45rem .6rem;margin:.35rem 0;background:rgba(127,127,127,.07)}' +
    '.pt-lien:hover,.pt-lien:focus-visible{background:rgba(255,194,82,.16)}' +
    '.pt-lien b{display:block;font-size:14px}' +
    '.pt-lien i{display:block;font-style:normal;font-size:12px;opacity:.75}' +
    '.pt-lien small{display:block;font-size:12.5px;margin-top:.2rem;line-height:1.4;opacity:.9}' +
    '.pt-lien .pt-out{float:right;font-weight:900;opacity:.6}' +
    '.pt-badge{display:inline-block;font-size:11px;font-weight:800;text-transform:uppercase;padding:.12rem .45rem;margin-left:.4rem;vertical-align:middle;border:1.5px solid currentColor}' +
    '.pt-badge.auto{background:#18705f;border-color:#18705f;color:#fff}' +
    '.pt-ed{display:grid;grid-template-columns:140px 1fr 1fr;gap:.4rem;border:1px dashed var(--line,#ccc);padding:.5rem;margin:.4rem 0}' +
    '.pt-ed .pt-w{grid-column:1/-1}' +
    '@media (max-width:640px){.pt-ed{grid-template-columns:1fr}}' +
    '.pt-clubs{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:.4rem;max-height:340px;overflow:auto;margin:.5rem 0}' +
    '.pt-club{text-align:left;border:1.5px solid var(--line,#ccc);background:transparent;color:inherit;padding:.45rem .6rem;cursor:pointer;font:inherit}' +
    '.pt-club[aria-pressed=true]{border-color:#ffc252;background:rgba(255,194,82,.16)}' +
    '.pt-club b{display:block;font-size:14px}.pt-club small{font-size:12px;opacity:.75}' +
    '.pt-cnt{font-size:12px;font-weight:700}.pt-cnt.vide{color:var(--gold-text,#8a6d00)}';

  function css() { if (!document.getElementById('pt-css')) { var s = document.createElement('style'); s.id = 'pt-css'; s.textContent = CSS; document.head.appendChild(s); } }
  function nrm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function data() { var d = window.CASA_SOURCES_TERRAIN; return d && Array.isArray(d.disciplines) ? d : { disciplines: [] }; }
  // Disciplines : celles des sources, puis celles du Terrain qui n'ont pas encore de liens
  function disciplines(ctx) {
    var out = data().disciplines.map(function (d) { return d.nom; });
    var X = window.CASA_SPORT || {}, A = window.CASA_SPORT_AUTO || {};
    ['Football', 'Basketball', 'Handball', 'Water-polo', 'Rugby', 'Volley-ball', 'Trail', 'Natation', 'Judo', 'Tennis'].concat(Object.keys(X.comps || {}), Object.keys(A)).forEach(function (n) { if (out.indexOf(n) < 0) out.push(n); });
    return out;
  }
  function discDe(nom) { return data().disciplines.find(function (d) { return d.nom === nom; }) || { nom: nom, auto: !!(window.CASA_SPORT_AUTO || {})[nom], note: '', liens: [] }; }
  function compsDe(nom) {
    var out = [], X = window.CASA_SPORT || {}, A = (window.CASA_SPORT_AUTO || {})[nom];
    ((X.comps || {})[nom] || []).forEach(function (c) { out.push({ id: c.id, label: c.label, auto: false }); });
    if (A && Array.isArray(A.comps)) out.push({ id: '', label: A.comps.length + ' compétitions lues automatiquement', auto: true });
    return out;
  }

  // ================= 1. SOURCES ET DÉMARCHE =================
  function vueSources(ctx) {
    css();
    var E = ctx.E, S = ctx.S, st = S.pt = S.pt || { disc: null, edit: false, work: null };
    var noms = disciplines(ctx); if (!st.disc || noms.indexOf(st.disc) < 0) st.disc = noms[0];
    var d = discDe(st.disc), auto = (window.CASA_SPORT_AUTO || {})[st.disc];
    var out = [E('h1', { class: 'cba-h' }, 'Mise à jour du Terrain'),
      E('p', { class: 'cba-sub', style: 'margin:-.3rem 0 .8rem;font-size:14.5px;line-height:1.55' }, 'Tout ce qu’il faut pour tenir Le Terrain à jour dans chaque discipline : les sources officielles rangées par besoin, la démarche, puis l’import. Réservé à l’administrateur et aux personnes qu’il autorise.'),
      E('ol', { class: 'pt-steps', 'aria-label': 'La démarche en 4 étapes' },
        E('li', {}, E('strong', {}, 'Choisissez la discipline'), E('span', {}, 'Les disciplines marquées « Auto » se mettent à jour seules, deux fois par jour.')),
        E('li', {}, E('strong', {}, 'Ouvrez la source officielle'), E('span', {}, 'Résultats, Agenda, Calendrier ou Classement : chaque lien dit quoi faire sur la page.')),
        E('li', {}, E('strong', {}, 'Récupérez les données'), E('span', {}, 'Copiez toute la page, faites une capture, ou téléchargez le PDF, le tableur ou le fichier JSON.')),
        E('li', {}, E('strong', {}, 'Importez, vérifiez, publiez'), E('span', {}, '« Importer » ouvre la compétition : déposez fichiers ou dossier, vérifiez l’aperçu, puis « Enregistrer et publier ».'))),
      E('p', { class: 'cba-note', style: 'margin:0 0 .9rem;font-size:13.5px' }, E('strong', {}, 'Le rythme conseillé. '), 'Dimanche soir ou lundi matin : résultats et classements du week-end. Jeudi : agenda du week-end qui arrive. En début de saison : le calendrier complet de chaque compétition, puis les effectifs et staffs des clubs.')];

    out.push(E('div', { class: 'cba-row', role: 'tablist', 'aria-label': 'Discipline', style: 'margin:.2rem 0 .7rem' }, noms.map(function (n) {
      var x = discDe(n), a = x.auto || !!(window.CASA_SPORT_AUTO || {})[n];
      return E('button', { type: 'button', class: 'cba-chip', role: 'tab', 'aria-pressed': String(n === st.disc), onclick: function () { if (st.edit && !confirm('Quitter la modification des liens sans enregistrer ?')) return; st.disc = n; st.edit = false; st.work = null; ctx.render(); } },
        n, E('span', { class: 'cba-chip-sub' }, a ? 'Auto' : x.aVenir ? 'À venir' : 'À la main'));
    })));

    if (st.edit) { out.push(vueEdition(ctx)); return out; }

    var tete = E('div', { class: 'cba-card' },
      E('div', { class: 'cba-row' }, E('strong', { style: 'font-size:17px;margin-right:auto' }, d.nom, d.auto || auto ? E('span', { class: 'pt-badge auto' }, 'Auto') : E('span', { class: 'pt-badge' }, d.aVenir ? 'À venir' : 'À la main')),
        E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { st.edit = true; st.work = ctx.clone(data()); ctx.render(); } }, 'Modifier les liens')),
      d.note ? E('p', { class: 'cba-sub', style: 'margin:.4rem 0 0;font-size:14px;line-height:1.5' }, d.note) : null,
      auto ? E('p', { class: 'cba-sub', style: 'margin:.3rem 0 0;font-size:13px' }, 'Dernière lecture automatique : ' + (auto.maj ? ctx.fmtDate(auto.maj) : 'jamais') + ' · ' + (auto.comps || []).length + ' compétitions.') : null);
    out.push(tete);

    var liens = d.liens || [];
    out.push(E('div', { class: 'pt-grid' }, TYPES.map(function (t) {
      var l = liens.filter(function (x) { return x.type === t[0] && x.url; });
      return E('section', { class: 'pt-type', 'aria-label': t[1] },
        E('h3', {}, t[1]), E('p', {}, t[2]),
        l.length ? l.map(function (x) {
          return E('a', { class: 'pt-lien', href: x.url, target: '_blank', rel: 'noopener noreferrer' },
            E('span', { class: 'pt-out', 'aria-hidden': 'true' }, '↗'), E('b', {}, x.titre || x.url), x.niveau ? E('i', {}, x.niveau) : null, x.astuce ? E('small', {}, x.astuce) : null);
        }) : E('p', { class: 'cba-sub', style: 'font-size:13px;margin:.3rem 0' }, 'Pas encore de lien : « Modifier les liens » pour en ajouter un.'),
        t[0] === 'clubs' ? E('button', { type: 'button', class: 'cba-btn sm', style: 'margin-top:.4rem', onclick: function () { ctx.S.ef = null; ctx.S.efFiltre = d.nom; ctx.setTab('effectifs'); } }, 'Effectifs et staffs des clubs') : null);
    })));

    // Importer : vers la compétition (onglet Résultats), où se déposent fichiers, captures, dossiers et JSON
    var comps = compsDe(d.nom).filter(function (c) { return !c.auto; });
    out.push(E('div', { class: 'cba-card' }, E('strong', {}, 'Importer dans Le Terrain · ' + d.nom),
      E('p', { class: 'cba-sub', style: 'margin:.3rem 0 .6rem;font-size:14px;line-height:1.5' }, 'Choisissez la compétition : l’import s’ouvre directement. Vous pouvez y déposer des captures, des PDF, des tableurs, des fichiers .csv, .ics ou .json, plusieurs fichiers à la fois ou un dossier entier.' + (d.auto || auto ? ' Cette discipline est déjà mise à jour automatiquement : importez seulement ce qui manque.' : '')),
      comps.length ? E('div', { class: 'cba-row', style: 'margin-bottom:.5rem' }, comps.map(function (c) {
        return E('button', { type: 'button', class: 'cba-btn', onclick: function () { ctx.goSport(c.id); } }, 'Importer dans « ' + c.label + ' »');
      })) : E('p', { class: 'cba-sub', style: 'font-size:13.5px;margin:.2rem 0 .5rem' }, 'Aucune compétition saisie à la main pour cette discipline.'),
      E('button', { type: 'button', class: 'cba-btn cba-add', onclick: function () {
        var n = prompt('Nom de la nouvelle compétition (ex. « District 1 · groupe A »)'); if (!n || !n.trim()) return;
        var id = ctx.newComp(d.nom, n.trim()); if (id) ctx.goSport(id);
      } }, '+ Nouvelle compétition ' + d.nom)));

    out.push(E('details', { class: 'cba-card' }, E('summary', { style: 'cursor:pointer;font-weight:800' }, 'Format JSON accepté à l’import (pour les fichiers préparés à l’avance)'),
      E('p', { class: 'cba-sub', style: 'font-size:13.5px;line-height:1.5' }, 'Un fichier .json au format BE+ est ajouté tel quel, sans relecture : compétitions, classements et matchs. Les autres JSON sont lus comme un tableau.'),
      E('pre', { style: 'white-space:pre-wrap;font-size:12px;background:rgba(127,127,127,.1);padding:.6rem;overflow:auto' }, JSON.stringify(MODELE_RESULTATS, null, 2)),
      E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { telecharger('modele-resultats-be.json', JSON.stringify(MODELE_RESULTATS, null, 2), 'application/json'); } }, 'Télécharger ce modèle')));
    return out;
  }
  var MODELE_RESULTATS = {
    comps: { Football: [{ id: 'district-1-groupe-a', label: 'District 1 · groupe A' }] },
    tables: { 'district-1-groupe-a': [{ team: 'Équipe A', j: 10, g: 7, n: 2, p: 1, diff: 12, pts: 23, form: 'VVNVD' }] },
    matches: [
      { comp: 'district-1-groupe-a', date: '2027-01-17', time: '15:00', home: 'Équipe A', away: 'Équipe B', hs: 2, as: 1, venue: 'Stade municipal' },
      { comp: 'district-1-groupe-a', date: '2027-01-24', time: '15:00', home: 'Équipe C', away: 'Équipe A', hs: null, as: null }
    ]
  };

  function vueEdition(ctx) {
    var E = ctx.E, st = ctx.S.pt, w = st.work;
    var d = w.disciplines.find(function (x) { return x.nom === st.disc; });
    if (!d) { d = { nom: st.disc, auto: false, note: '', liens: [] }; w.disciplines.push(d); }
    var inp = function (o, k, ph, type) { return E('input', { class: 'cba-in', type: type || 'text', value: o[k] || '', placeholder: ph, 'aria-label': ph, oninput: function (e) { o[k] = e.target.value; } }); };
    return E('div', { class: 'cba-card' },
      E('div', { class: 'cba-row' }, E('strong', { style: 'margin-right:auto' }, 'Modifier les liens · ' + d.nom),
        E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { st.edit = false; st.work = null; ctx.render(); } }, 'Annuler'),
        E('button', { type: 'button', class: 'cba-btn sm pri', onclick: function () { enregistrerSources(ctx); } }, 'Enregistrer')),
      E('label', { class: 'cba-lbl' }, 'Ce qu’il faut savoir sur cette discipline'),
      E('textarea', { class: 'cba-in', rows: 2, style: 'width:100%', oninput: function (e) { d.note = e.target.value; } }, d.note || ''),
      E('label', { style: 'display:flex;gap:.4rem;align-items:center;font-size:14px;margin:.4rem 0' }, E('input', { type: 'checkbox', checked: d.aVenir || null, onchange: function (e) { d.aVenir = e.target.checked; } }), 'Discipline à venir (pas encore sur Le Terrain)'),
      d.liens.map(function (l, i) {
        return E('div', { class: 'pt-ed' },
          E('select', { class: 'cba-in', 'aria-label': 'Besoin', onchange: function (e) { l.type = e.target.value; } }, TYPES.map(function (t) { return E('option', { value: t[0], selected: l.type === t[0] || null }, t[1]); })),
          inp(l, 'titre', 'Titre (ex. District de la Manche · Résultats)'), inp(l, 'niveau', 'Niveau (District, Ligue, National…)'),
          E('div', { class: 'pt-w' }, inp(l, 'url', 'Adresse du lien (https://…)', 'url')),
          E('div', { class: 'pt-w' }, inp(l, 'astuce', 'Quoi faire sur la page (ex. Compétition, puis Classement, copier la page)')),
          E('div', { class: 'pt-w cba-row' },
            E('button', { type: 'button', class: 'cba-btn sm', disabled: i === 0 || null, onclick: function () { d.liens.splice(i - 1, 0, d.liens.splice(i, 1)[0]); ctx.render(); } }, '↑'),
            E('button', { type: 'button', class: 'cba-btn sm', disabled: i === d.liens.length - 1 || null, onclick: function () { d.liens.splice(i + 1, 0, d.liens.splice(i, 1)[0]); ctx.render(); } }, '↓'),
            E('button', { type: 'button', class: 'cba-btn sm dan', onclick: function () { d.liens.splice(i, 1); ctx.render(); } }, 'Retirer ce lien')));
      }),
      E('div', { class: 'cba-row', style: 'margin-top:.6rem' },
        E('button', { type: 'button', class: 'cba-btn cba-add', onclick: function () { d.liens.push({ type: 'resultats', titre: '', niveau: '', url: '', astuce: '' }); ctx.render(); } }, '+ Ajouter un lien'),
        E('button', { type: 'button', class: 'cba-btn', onclick: function () {
          var n = prompt('Nom de la nouvelle discipline (comme dans Le Terrain, ex. « Hockey »)'); if (!n || !n.trim()) return; n = n.trim();
          if (!w.disciplines.some(function (x) { return x.nom === n; })) w.disciplines.push({ nom: n, auto: false, aVenir: true, note: '', liens: [] });
          st.disc = n; ctx.render();
        } }, '+ Ajouter une discipline'),
        E('button', { type: 'button', class: 'cba-btn dan', onclick: function () {
          if (!confirm('Retirer « ' + d.nom + ' » et tous ses liens de cette liste ?')) return;
          w.disciplines = w.disciplines.filter(function (x) { return x !== d; }); st.disc = null; ctx.render();
        } }, 'Retirer cette discipline')));
  }
  function enregistrerSources(ctx) {
    var st = ctx.S.pt, w = st.work, bad = null;
    w.disciplines.forEach(function (d) {
      d.liens = (d.liens || []).filter(function (l) { return String(l.url || '').trim() || String(l.titre || '').trim(); });
      d.liens.forEach(function (l) { l.url = String(l.url || '').trim(); if (!/^https:\/\/\S+\.\S+/.test(l.url)) bad = bad || ('Adresse invalide pour « ' + (l.titre || d.nom) + ' » (elle doit commencer par https://)'); });
    });
    if (bad) { ctx.toast(bad, true); return; }
    ctx.saveContent('CASA_SOURCES_TERRAIN', w).then(function () { st.edit = false; st.work = null; ctx.render(); ctx.toast('Liens enregistrés pour toute l’équipe'); }, ctx.err);
  }

  // ================= 2. EFFECTIFS, STAFFS ET DIRECTION =================
  var DIRECTION = ['Président', 'Présidente', 'Vice-président', 'Vice-présidente', 'Secrétaire', 'Trésorier', 'Trésorière', 'Directeur sportif', 'Responsable des jeunes', 'Correspondant du club'];
  var STAFF = ['Entraîneur principal', 'Entraîneur adjoint', 'Entraîneur des gardiens', 'Préparateur physique', 'Kinésithérapeute', 'Médecin', 'Analyste vidéo', 'Dirigeant d’équipe', 'Intendant', 'Arbitre du club'];
  var JEUNES = /\b(u\s?\d{1,2}|moins de \d{1,2}|-\s?\d{1,2}\s?ans|jeunes?|cadets?|cadettes?|juniors?|minimes?|benjamin|poussin|ecole de|baby)\b/i;
  function lesClubs() {
    var cl = (Array.isArray(window.CASA_CLUBS) ? window.CASA_CLUBS : []).filter(function (c) { return c && c.id && c.name; });
    var auto = ((window.CASA_SPORT || {}).clubs || []).filter(function (c) { return c && c.id && c.name && !cl.some(function (x) { return x.id === c.id; }); });
    return { site: cl, auto: auto };
  }
  function efEtat(ctx) {
    var S = ctx.S;
    if (!S.ef) {
      var brouillon = ctx.draftGet('EFFECTIFS');
      S.ef = { clubs: ctx.clone(window.CASA_CLUBS) || [], joueurs: ctx.clone(window.CASA_JOUEURS) || [], club: null, q: '', dirty: false, imp: null, brouillon: brouillon || null };
    }
    return S.ef;
  }
  function clubDe(ef, id) {
    var c = ef.clubs.find(function (x) { return x.id === id; });
    if (c) return c;
    var a = lesClubs().auto.find(function (x) { return x.id === id; });
    if (!a) return null;
    c = { id: a.id, name: a.name, sport: a.sport || '', city: a.city || '', img: '', equipeClub: [] };
    ef.clubs.push(c);
    return c;
  }
  function marquer(ctx) { var ef = ctx.S.ef; ef.dirty = true; ctx.draftPut('EFFECTIFS', { clubs: ef.clubs, joueurs: ef.joueurs }); ctx.dirty(true); }
  function idJoueur(ef, club, nom) {
    var b = (club + '-' + nrm(nom).replace(/ /g, '-')).slice(0, 60) || 'joueur', id = b, i = 2;
    while (ef.joueurs.some(function (p) { return p.id === id; })) id = b + '-' + (i++);
    return id;
  }

  function vueEffectifs(ctx) {
    css();
    var E = ctx.E, S = ctx.S, ef = efEtat(ctx), L = lesClubs();
    var filtre = S.efFiltre || 'Toutes';
    var tous = L.site.concat(L.auto);
    var sports = ['Toutes'].concat(tous.map(function (c) { return c.sport || ''; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; }).sort());
    var visibles = tous.filter(function (c) { return (filtre === 'Toutes' || c.sport === filtre) && (!ef.q || nrm(c.name + ' ' + (c.city || '')).indexOf(nrm(ef.q)) >= 0); });
    var compte = function (c) {
      var w = ef.clubs.find(function (x) { return x.id === c.id; }) || c, eq = (w.equipeClub || []);
      return { dir: eq.filter(function (m) { return m.groupe === 'Direction' || m.groupe === 'Bureau'; }).length, staff: eq.filter(function (m) { return m.groupe !== 'Direction' && m.groupe !== 'Bureau'; }).length, j: ef.joueurs.filter(function (p) { return p.club === c.id; }).length };
    };
    var out = [ctx.bar({
      title: 'Effectifs, staffs et direction',
      preview: function () { apercu(ctx); },
      draft: function () { ctx.toast(ctx.draftPut('EFFECTIFS', { clubs: ef.clubs, joueurs: ef.joueurs }) ? 'Brouillon enregistré sur cet appareil (non publié)' : 'Brouillon impossible'); },
      save: function () { publier(ctx); },
      cancel: function () { if (ef.dirty && !confirm('Abandonner les modifications et supprimer le brouillon ?')) return; ctx.draftDel('EFFECTIFS'); S.ef = null; ctx.dirty(false); ctx.render(); } }),
      ctx.howTo('Pour chaque club : la direction (bureau), le staff de chaque équipe et les joueurs. Saisissez à la main ou importez un tableur, un .csv, un texte copié, un fichier JSON ou un dossier entier. Un joueur n’apparaît sur le site que si son accord est coché (celui de ses parents s’il est mineur) ; un mineur est affiché « Prénom N. », sans photo. Aucune date de naissance n’est gardée.')];
    if (ef.brouillon && !ef.dirty) out.push(E('div', { class: 'cba-note', style: 'margin:0 0 .8rem' }, 'Un brouillon non publié existe sur cet appareil. ',
      E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { ef.clubs = ef.brouillon.v.clubs; ef.joueurs = ef.brouillon.v.joueurs; ef.brouillon = null; ef.dirty = true; ctx.dirty(true); ctx.render(); } }, 'Reprendre le brouillon'),
      E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { ctx.draftDel('EFFECTIFS'); ef.brouillon = null; ctx.render(); } }, 'L’effacer')));

    out.push(E('div', { class: 'cba-card' }, E('strong', {}, '1. Choisissez le club'),
      E('div', { class: 'cba-row', style: 'margin:.5rem 0' },
        E('input', { class: 'cba-in', type: 'search', style: 'flex:1 1 220px', placeholder: 'Nom du club ou ville', value: ef.q, 'aria-label': 'Chercher un club', oninput: function (e) { ef.q = e.target.value; clearTimeout(ef.t); ef.t = setTimeout(ctx.render, 250); } }),
        E('select', { class: 'cba-in', style: 'flex:0 1 180px', 'aria-label': 'Discipline', onchange: function (e) { S.efFiltre = e.target.value; ctx.render(); } }, sports.map(function (s) { return E('option', { value: s, selected: s === filtre || null }, s === 'Toutes' ? 'Toutes les disciplines' : s); }))),
      E('div', { class: 'pt-clubs' }, visibles.map(function (c) {
        var n = compte(c), vide = !n.dir && !n.staff && !n.j;
        return E('button', { type: 'button', class: 'pt-club', 'aria-pressed': String(ef.club === c.id), onclick: function () { ef.club = c.id; ctx.render(); } },
          E('b', {}, c.name), E('small', {}, [c.sport, c.city].filter(Boolean).join(' · ') || '—'),
          E('span', { class: 'pt-cnt' + (vide ? ' vide' : ''), style: 'display:block' }, vide ? 'À compléter' : n.dir + ' direction · ' + n.staff + ' staff · ' + n.j + ' joueurs'));
      })),
      !visibles.length ? E('p', { class: 'cba-sub', style: 'font-size:13.5px' }, 'Aucun club. Les clubs se créent dans Contenus du site › Clubs, ou d’office à l’import des résultats.') : null));

    var c = ef.club ? clubDe(ef, ef.club) : null;
    if (c) out = out.concat(vueClub(ctx, ef, c));
    out.push(vueImportEffectifs(ctx, ef, c));
    return out;
  }

  function vueClub(ctx, ef, c) {
    var E = ctx.E;
    c.equipeClub = Array.isArray(c.equipeClub) ? c.equipeClub : [];
    var direction = c.equipeClub.filter(function (m) { return m.groupe === 'Direction' || m.groupe === 'Bureau'; });
    var staff = c.equipeClub.filter(function (m) { return m.groupe !== 'Direction' && m.groupe !== 'Bureau'; });
    var joueurs = ef.joueurs.filter(function (p) { return p.club === c.id; });
    var inp = function (o, k, ph, w, list) { return E('input', { class: 'cba-in', value: o[k] == null ? '' : String(o[k]), placeholder: ph, list: list || null, 'aria-label': ph, style: 'padding:.35rem .45rem;min-width:' + (w || 120) + 'px', oninput: function (e) { o[k] = e.target.value; marquer(ctx); } }); };
    var retirerM = function (m) { return E('button', { type: 'button', class: 'cba-btn sm dan', 'aria-label': 'Retirer', onclick: function () { c.equipeClub.splice(c.equipeClub.indexOf(m), 1); marquer(ctx); ctx.render(); } }, '✕'); };
    var equipes = joueurs.map(function (p) { return p.equipe; }).concat(staff.map(function (m) { return m.equipe; })).filter(function (x, i, a) { return x && a.indexOf(x) === i; });
    return [
      E('datalist', { id: 'pt-dir' }, DIRECTION.map(function (x) { return E('option', { value: x }); })),
      E('datalist', { id: 'pt-staff' }, STAFF.map(function (x) { return E('option', { value: x }); })),
      E('datalist', { id: 'pt-eq' }, equipes.concat(['Seniors A', 'Seniors B', 'Seniors féminines', 'U19', 'U17', 'U15', 'U13']).filter(function (x, i, a) { return a.indexOf(x) === i; }).map(function (x) { return E('option', { value: x }); })),
      E('div', { class: 'cba-card' }, E('strong', {}, '2. Direction du club · ' + c.name),
        E('p', { class: 'cba-sub', style: 'margin:.3rem 0 .5rem;font-size:13.5px' }, 'Le bureau : président, secrétaire, trésorier… Visible dans l’onglet « Staff et bureau » de la page du club.'),
        E('button', { type: 'button', class: 'cba-btn cba-add', onclick: function () { c.equipeClub.push({ groupe: 'Direction', fonction: '', nom: '', photo: '' }); marquer(ctx); ctx.render(); } }, '+ Ajouter une personne'),
        direction.length ? E('div', { style: 'overflow-x:auto' }, E('table', { class: 'cba-tbl' }, E('thead', {}, E('tr', {}, ['Fonction', 'Prénom Nom', ''].map(function (h) { return E('th', {}, h); }))),
          E('tbody', {}, direction.map(function (m) { return E('tr', {}, E('td', {}, inp(m, 'fonction', 'Fonction', 160, 'pt-dir')), E('td', {}, inp(m, 'nom', 'Prénom Nom', 180)), E('td', {}, retirerM(m))); })))) : null),
      E('div', { class: 'cba-card' }, E('strong', {}, '3. Staff des équipes'),
        E('p', { class: 'cba-sub', style: 'margin:.3rem 0 .5rem;font-size:13.5px' }, 'Entraîneurs, adjoints, préparateurs, dirigeants d’équipe… avec l’équipe concernée.'),
        E('button', { type: 'button', class: 'cba-btn cba-add', onclick: function () { c.equipeClub.push({ groupe: 'Staff', fonction: '', equipe: '', nom: '', photo: '' }); marquer(ctx); ctx.render(); } }, '+ Ajouter une personne'),
        staff.length ? E('div', { style: 'overflow-x:auto' }, E('table', { class: 'cba-tbl' }, E('thead', {}, E('tr', {}, ['Fonction', 'Équipe', 'Prénom Nom', ''].map(function (h) { return E('th', {}, h); }))),
          E('tbody', {}, staff.map(function (m) { return E('tr', {}, E('td', {}, inp(m, 'fonction', 'Fonction', 160, 'pt-staff')), E('td', {}, inp(m, 'equipe', 'Équipe', 120, 'pt-eq')), E('td', {}, inp(m, 'nom', 'Prénom Nom', 180)), E('td', {}, retirerM(m))); })))) : null),
      E('div', { class: 'cba-card' }, E('strong', {}, '4. Joueurs (' + joueurs.length + ')'),
        E('p', { class: 'cba-sub', style: 'margin:.3rem 0 .5rem;font-size:13.5px;line-height:1.5' }, 'Affiché seulement si « Accord » est coché : accord écrit du joueur, ou de ses parents s’il est mineur. Sans accord, la ligne reste ici, invisible sur le site. Équipe de jeunes (U17, cadets…) : « Mineur » se coche tout seul.'),
        E('button', { type: 'button', class: 'cba-btn cba-add', onclick: function () { ef.joueurs.unshift({ id: idJoueur(ef, c.id, 'nouveau ' + Date.now()), num: '', name: '', role: '', club: c.id, clubLabel: c.name, img: '', sport: c.sport || '', equipe: '', mineur: false, accord: false }); marquer(ctx); ctx.render(); } }, '+ Ajouter un joueur'),
        joueurs.length ? E('div', { style: 'overflow-x:auto' }, E('table', { class: 'cba-tbl' }, E('thead', {}, E('tr', {}, ['Prénom Nom', 'N°', 'Poste', 'Équipe', 'Mineur', 'Accord', ''].map(function (h) { return E('th', {}, h); }))),
          E('tbody', {}, joueurs.map(function (p) {
            return E('tr', { style: p.accord ? null : 'opacity:.7' },
              E('td', {}, inp(p, 'name', 'Prénom Nom', 170)), E('td', {}, inp(p, 'num', 'N°', 50)), E('td', {}, inp(p, 'role', 'Poste', 120)),
              E('td', {}, E('input', { class: 'cba-in', value: p.equipe || '', list: 'pt-eq', placeholder: 'Équipe', 'aria-label': 'Équipe', style: 'padding:.35rem .45rem;min-width:110px', oninput: function (e) { p.equipe = e.target.value; if (JEUNES.test(p.equipe)) p.mineur = true; marquer(ctx); }, onchange: function () { ctx.render(); } })),
              E('td', {}, E('input', { type: 'checkbox', checked: p.mineur || null, 'aria-label': 'Mineur', onchange: function (e) { p.mineur = e.target.checked; marquer(ctx); } })),
              E('td', {}, E('input', { type: 'checkbox', checked: p.accord || null, 'aria-label': 'Accord donné', onchange: function (e) { p.accord = e.target.checked; marquer(ctx); ctx.render(); } })),
              E('td', {}, E('button', { type: 'button', class: 'cba-btn sm dan', 'aria-label': 'Retirer ce joueur', onclick: function () { ef.joueurs.splice(ef.joueurs.indexOf(p), 1); marquer(ctx); ctx.render(); } }, '✕')));
          })))) : null)];
  }

  // ---------- Import des effectifs : tableur, .csv, texte, JSON, dossier ----------
  var COLS_EF = [['club', /^(club|nom du club|association|structure)$/], ['type', /^(type|groupe|qualite|statut|categorie de personne|role dans le club)$/], ['prenom', /^(prenom|first ?name)$/], ['nom', /^(nom|nom complet|nom prenom|prenom nom|joueur|joueuse|personne|name|last ?name)$/],
    ['fonction', /^(poste|fonction|role|position|fonction ou poste|fonction_ou_poste)$/], ['equipe', /^(equipe|categorie|team|niveau)$/], ['num', /^(n|no|num|numero|n maillot|maillot|dossard)$/], ['accord', /^(accord|consentement|autorisation|accord ecrit|droit a l image)$/], ['mineur', /^(mineur|moins de 18 ans)$/], ['naissance', /^(date de naissance|ne le|nee le|naissance|ne e le)$/]];
  function oui(v) { return /^(oui|o|yes|y|x|1|true|vrai|ok)$/i.test(String(v == null ? '' : v).trim()); }
  function typeDe(t, fonction) {
    var x = nrm(t);
    if (/joueu|player|athlete|licenci/.test(x)) return 'joueur';
    if (/direction|bureau|dirigeant du club|comite/.test(x)) return 'direction';
    if (/staff|encadr|entraineur|coach|technique/.test(x)) return 'staff';
    var f = nrm(fonction);
    if (/president|secretaire|tresori|vice|directeur|bureau|correspondant/.test(f)) return 'direction';
    if (/entraineur|coach|adjoint|preparateur|kine|medecin|analyste|intendant|manager|dirigeant|educateur|responsable|arbitre/.test(f)) return 'staff';
    return 'joueur';
  }
  // Une ligne lue : { club, type, nom, fonction, equipe, num, accord, mineur }
  function lignesDeTexte(texte) {
    var lignes = String(texte || '').split(/\r?\n/).map(function (l) { return l.replace(/\s+$/, ''); }).filter(function (l) { return l.trim(); });
    if (!lignes.length) return { lignes: [], entete: false };
    var sep = /\t/.test(lignes[0]) ? '\t' : (lignes[0].split(';').length > 1 ? ';' : ',');
    var dec = function (l) { return l.split(sep).map(function (x) { return x.trim().replace(/^"|"$/g, ''); }); };
    var tete = dec(lignes[0]).map(function (h) { var k = nrm(h); var m = COLS_EF.find(function (c) { return c[1].test(k); }); return m ? m[0] : null; });
    var aEntete = tete.filter(Boolean).length >= 2 && tete.indexOf('nom') >= 0;
    var cols = aEntete ? tete : ['nom', 'fonction', 'equipe', 'num'];
    var out = (aEntete ? lignes.slice(1) : lignes).map(function (l) {
      var v = dec(l), o = {};
      cols.forEach(function (k, i) { if (k && v[i] != null && v[i] !== '') o[k] = v[i]; });
      return o;
    });
    return { lignes: normaliser(out), entete: aEntete };
  }
  function normaliser(rows) {
    var an = new Date();
    return rows.map(function (o) {
      var nom = String(o.nom || o.name || '').trim(), pre = String(o.prenom || '').trim();
      if (pre && nom.indexOf(pre) < 0) nom = pre + ' ' + nom;
      var mineur = o.mineur != null ? oui(o.mineur) : false;
      // une date de naissance sert seulement à savoir si la personne est mineure : elle n'est pas gardée
      if (o.naissance) { var m = String(o.naissance).match(/(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})|(\d{4})-(\d{2})-(\d{2})/); if (m) { var d = m[3] ? new Date(+m[3], +m[2] - 1, +m[1]) : new Date(+m[4], +m[5] - 1, +m[6]); var age = (an - d) / 31557600000; if (age < 18) mineur = true; } }
      var equipe = String(o.equipe || '').trim();
      if (JEUNES.test(equipe)) mineur = true;
      var fonction = String(o.fonction || o.poste || o.role || '').trim();
      return { ok: !!nom, club: String(o.club || '').trim(), type: typeDe(o.type || '', fonction), nom: nom.replace(/\s+/g, ' '), fonction: fonction, equipe: equipe, num: String(o.num || o.numero || '').trim(), accord: oui(o.accord), mineur: mineur };
    }).filter(function (r) { return r.nom; });
  }
  // JSON : liste de personnes, ou { clubs: [{ club, direction:[], staff:[], joueurs:[] }] }
  function lignesDeJson(obj) {
    var out = [];
    var personne = function (p, type, club) { if (!p || typeof p !== 'object') return; out.push(Object.assign({}, p, { type: p.type || type, club: p.club || club, fonction: p.fonction || p.poste || p.role || '', num: p.num || p.numero || '' })); };
    var clubs = Array.isArray(obj) && obj.length && obj[0] && (obj[0].joueurs || obj[0].staff || obj[0].direction) ? obj : (obj && Array.isArray(obj.clubs) ? obj.clubs : null);
    if (clubs) clubs.forEach(function (c) { var n = c.club || c.id || c.nom || c.name || ''; (c.direction || c.bureau || []).forEach(function (p) { personne(p, 'direction', n); }); (c.staff || []).forEach(function (p) { personne(p, 'staff', n); }); (c.joueurs || c.effectif || []).forEach(function (p) { personne(p, 'joueur', n); }); });
    else (Array.isArray(obj) ? obj : (obj && (obj.personnes || obj.joueurs)) || []).forEach(function (p) { personne(p, '', ''); });
    return normaliser(out);
  }
  function trouverClub(nom, defaut) {
    if (!nom) return defaut || '';
    var L = lesClubs(), tous = L.site.concat(L.auto), k = nrm(nom);
    var c = tous.find(function (x) { return x.id === nom || nrm(x.name) === k; });
    if (!c && window.CasaImportRes) { var p = window.CasaImportRes.rapprocher(nom, tous.map(function (x) { return x.name; })); if (p) c = tous.find(function (x) { return x.name === p; }); }
    return c ? c.id : '';
  }
  function lireFichiersEf(ctx, ef, club, files) {
    files = Array.prototype.slice.call(files || []).filter(function (f) { return f && /\.(csv|tsv|txt|json|xlsx|xls|xlsm|ods)$/i.test(f.name || ''); });
    if (!files.length) { ctx.toast('Aucun fichier lisible (tableur, .csv, .txt ou .json)', true); return; }
    var imp = ef.imp = { lignes: [], fichiers: [], busy: true }; ctx.render();
    var chaine = Promise.resolve();
    files.forEach(function (f) {
      chaine = chaine.then(function () {
        if (/\.json$/i.test(f.name)) return f.text().then(function (t) { imp.lignes = imp.lignes.concat(lignesDeJson(JSON.parse(t))); imp.fichiers.push(f.name); });
        if (/\.(xlsx|xls|xlsm|ods)$/i.test(f.name)) return window.CasaImportRes.extraire(f, {}).then(function (r) { imp.lignes = imp.lignes.concat(lignesDeTexte(r.texte).lignes); imp.fichiers.push(f.name); });
        return f.text().then(function (t) { imp.lignes = imp.lignes.concat(lignesDeTexte(t).lignes); imp.fichiers.push(f.name); });
      }).catch(function (e) { imp.fichiers.push(f.name + ' (illisible : ' + ((e && e.message) || 'erreur') + ')'); });
    });
    chaine.then(function () { imp.busy = false; preparer(imp, club); ctx.render(); });
  }
  function preparer(imp, club) { imp.lignes.forEach(function (l) { l.clubId = trouverClub(l.club, club ? club.id : ''); }); }
  function ajouter(ctx, ef, imp) {
    var n = 0, maj = 0, sansClub = 0;
    imp.lignes.forEach(function (l) {
      if (!l.ok) return;
      if (!l.clubId) { sansClub++; return; }
      var c = clubDe(ef, l.clubId); if (!c) { sansClub++; return; }
      if (l.type === 'joueur') {
        var p = ef.joueurs.find(function (x) { return x.club === c.id && nrm(x.name) === nrm(l.nom); });
        if (p) { if (l.num) p.num = l.num; if (l.fonction) p.role = l.fonction; if (l.equipe) p.equipe = l.equipe; p.mineur = p.mineur || l.mineur; if (l.accord) p.accord = true; maj++; }
        else { ef.joueurs.push({ id: idJoueur(ef, c.id, l.nom), num: l.num, name: l.nom, role: l.fonction, club: c.id, clubLabel: c.name, img: '', sport: c.sport || '', equipe: l.equipe, mineur: l.mineur, accord: l.accord }); n++; }
      } else {
        c.equipeClub = Array.isArray(c.equipeClub) ? c.equipeClub : [];
        var g = l.type === 'direction' ? 'Direction' : 'Staff';
        var m = c.equipeClub.find(function (x) { return nrm(x.nom) === nrm(l.nom) && (x.groupe === g || (g === 'Direction' && x.groupe === 'Bureau')); });
        if (m) { if (l.fonction) m.fonction = l.fonction; if (l.equipe) m.equipe = l.equipe; maj++; }
        else { c.equipeClub.push({ groupe: g, fonction: l.fonction, equipe: g === 'Staff' ? l.equipe : '', nom: l.nom, photo: '' }); n++; }
      }
    });
    ef.imp = null; marquer(ctx); ctx.render();
    ctx.toast(n + ' ajout(s), ' + maj + ' mise(s) à jour' + (sansClub ? ', ' + sansClub + ' ligne(s) sans club ignorée(s)' : '') + '. Pensez à publier.');
  }
  var MODELE_CSV = 'club;type;prenom;nom;fonction_ou_poste;equipe;numero;mineur;accord\n' +
    'Nom du club;direction;Prénom;NOM;Président;;;non;oui\n' +
    'Nom du club;staff;Prénom;NOM;Entraîneur principal;Seniors A;;non;oui\n' +
    'Nom du club;joueur;Prénom;NOM;Gardien;Seniors A;1;non;oui\n' +
    'Nom du club;joueur;Prénom;NOM;Milieu;U17;8;oui;oui\n';
  var MODELE_JSON = { clubs: [{ club: 'Nom du club', direction: [{ prenom: 'Prénom', nom: 'NOM', fonction: 'Président' }], staff: [{ prenom: 'Prénom', nom: 'NOM', fonction: 'Entraîneur principal', equipe: 'Seniors A' }], joueurs: [{ prenom: 'Prénom', nom: 'NOM', poste: 'Gardien', numero: '1', equipe: 'Seniors A', mineur: false, accord: true }] }] };
  function telecharger(nom, texte, type) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([type === 'text/csv' ? '\ufeff' + texte : texte], { type: type + ';charset=utf-8' })); a.download = nom;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function vueImportEffectifs(ctx, ef, club) {
    var E = ctx.E, imp = ef.imp;
    var L = lesClubs(), tous = L.site.concat(L.auto);
    var box = [E('strong', {}, (club ? '5' : '2') + '. Importer des effectifs, staffs ou directions'),
      E('p', { class: 'cba-sub', style: 'margin:.3rem 0 .5rem;font-size:13.5px;line-height:1.5' }, 'Tableur (Excel, LibreOffice), .csv, texte copié, fichier .json, ou un dossier entier (un fichier par club si vous voulez). Une colonne « club » range chaque ligne dans le bon club ; sans elle, tout va dans ' + (club ? '« ' + club.name + ' »' : 'le club choisi plus haut') + '. Rien n’est publié avant « Enregistrer et publier ».'),
      E('div', { class: 'cba-row' },
        E('label', { class: 'cba-btn' }, '＋ Fichiers', E('input', { type: 'file', multiple: true, accept: '.csv,.tsv,.txt,.json,.xlsx,.xls,.xlsm,.ods', style: 'display:none', onchange: function (e) { lireFichiersEf(ctx, ef, club, e.target.files); e.target.value = ''; } })),
        E('label', { class: 'cba-btn' }, '＋ Un dossier entier', E('input', { type: 'file', multiple: true, webkitdirectory: true, style: 'display:none', onchange: function (e) { lireFichiersEf(ctx, ef, club, e.target.files); e.target.value = ''; } })),
        E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { telecharger('modele-effectifs-be.csv', MODELE_CSV, 'text/csv'); } }, 'Modèle tableur (.csv)'),
        E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { telecharger('modele-effectifs-be.json', JSON.stringify(MODELE_JSON, null, 2), 'application/json'); } }, 'Modèle JSON')),
      E('label', { class: 'cba-lbl', style: 'margin-top:.6rem' }, 'Ou collez ici le texte copié (une personne par ligne ; avec une ligne d’en-tête si possible)'),
      E('textarea', { class: 'cba-in', rows: 4, style: 'width:100%;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px', 'aria-label': 'Texte à importer', placeholder: 'type;prenom;nom;fonction_ou_poste;equipe;numero;accord\njoueur;Prénom;NOM;Gardien;Seniors A;1;oui', oninput: function (e) { ef.colle = e.target.value; } }, ef.colle || ''),
      E('button', { type: 'button', class: 'cba-btn pri', style: 'margin-top:.4rem', onclick: function () {
        var t = String(ef.colle || '').trim(); if (!t) { ctx.toast('Collez un texte ou choisissez un fichier', true); return; }
        var l; try { l = /^[\[{]/.test(t) ? lignesDeJson(JSON.parse(t)) : lignesDeTexte(t).lignes; } catch (e) { ctx.toast('JSON illisible : ' + e.message, true); return; }
        ef.imp = { lignes: l, fichiers: ['texte collé'] }; preparer(ef.imp, club); ctx.render();
      } }, 'Lire')];
    if (imp && imp.busy) box.push(E('p', { class: 'cba-sub', role: 'status' }, 'Lecture en cours…'));
    else if (imp) {
      var nb = imp.lignes.filter(function (l) { return l.ok; }).length;
      box.push(E('p', { class: 'cba-sub', style: 'margin:.8rem 0 .3rem' }, E('strong', {}, 'Aperçu : '), imp.lignes.length + ' personne(s) lue(s)' + (imp.fichiers.length ? ' dans ' + imp.fichiers.join(', ') : '') + '. Corrigez une case si besoin, décochez ce qui ne doit pas être ajouté.'));
      if (imp.lignes.length) box.push(E('div', { style: 'overflow-x:auto' }, E('table', { class: 'cba-tbl cba-imp-tbl' },
        E('thead', {}, E('tr', {}, ['', 'Club', 'Type', 'Prénom Nom', 'Fonction ou poste', 'Équipe', 'N°', 'Mineur', 'Accord'].map(function (h) { return E('th', {}, h); }))),
        E('tbody', {}, imp.lignes.map(function (l) {
          var cell = function (k, w) { return E('input', { class: 'cba-in', value: l[k] || '', 'aria-label': k, style: 'padding:.3rem .4rem;min-width:' + w + 'px', oninput: function (e) { l[k] = e.target.value; } }); };
          return E('tr', { style: l.ok ? null : 'opacity:.55' },
            E('td', {}, E('input', { type: 'checkbox', checked: l.ok || null, 'aria-label': 'Ajouter', onchange: function (e) { l.ok = e.target.checked; ctx.render(); } })),
            E('td', {}, E('select', { class: 'cba-in', style: 'padding:.3rem;min-width:150px' + (l.clubId ? '' : ';border-color:#b3261e'), 'aria-label': 'Club', onchange: function (e) { l.clubId = e.target.value; ctx.render(); } },
              E('option', { value: '' }, l.club ? '« ' + l.club + ' » introuvable : choisir' : 'Choisir le club'), tous.map(function (c) { return E('option', { value: c.id, selected: c.id === l.clubId || null }, c.name); }))),
            E('td', {}, E('select', { class: 'cba-in', style: 'padding:.3rem', 'aria-label': 'Type', onchange: function (e) { l.type = e.target.value; } }, [['joueur', 'Joueur'], ['staff', 'Staff'], ['direction', 'Direction']].map(function (o) { return E('option', { value: o[0], selected: l.type === o[0] || null }, o[1]); }))),
            E('td', {}, cell('nom', 150)), E('td', {}, cell('fonction', 130)), E('td', {}, cell('equipe', 100)), E('td', {}, cell('num', 46)),
            E('td', {}, E('input', { type: 'checkbox', checked: l.mineur || null, 'aria-label': 'Mineur', onchange: function (e) { l.mineur = e.target.checked; } })),
            E('td', {}, E('input', { type: 'checkbox', checked: l.accord || null, 'aria-label': 'Accord', onchange: function (e) { l.accord = e.target.checked; } })));
        })))));
      box.push(E('div', { class: 'cba-row', style: 'margin-top:.6rem' },
        E('button', { type: 'button', class: 'cba-btn pri', disabled: !nb || null, onclick: function () { ajouter(ctx, ef, imp); } }, 'Ajouter ' + nb + ' personne(s)'),
        E('button', { type: 'button', class: 'cba-btn', onclick: function () { ef.imp = null; ctx.render(); } }, 'Annuler')));
    }
    return E('div', { class: 'cba-card', id: 'pt-imp' }, box);
  }
  function nettoyer(ef) {
    ef.clubs.forEach(function (c) { if (Array.isArray(c.equipeClub)) c.equipeClub = c.equipeClub.filter(function (m) { return m && String(m.nom || '').trim(); }).map(function (m) { var o = { groupe: m.groupe || 'Staff', fonction: String(m.fonction || '').trim(), nom: String(m.nom).trim(), photo: m.photo || '' }; if (m.equipe) o.equipe = String(m.equipe).trim(); return o; }); });
    ef.joueurs = ef.joueurs.filter(function (p) { return p && String(p.name || '').trim(); });
    ef.joueurs.forEach(function (p) { p.name = String(p.name).trim(); if (p.mineur) p.img = ''; });
  }
  function apercu(ctx) {
    var ef = ctx.S.ef; nettoyer(ef);
    ctx.preview('CASA_CLUBS', ef.clubs, { CASA_JOUEURS: ef.joueurs }, ef.club ? { view: 'club', extra: { clubId: ef.club, clubTab: 'staff' } } : { view: 'clubs', extra: {} }, function () { publier(ctx); });
  }
  function publier(ctx) {
    var ef = ctx.S.ef; nettoyer(ef);
    ctx.busy(true);
    ctx.saveContent('CASA_CLUBS', ef.clubs).then(function () { return ctx.saveContent('CASA_JOUEURS', ef.joueurs); }).then(function () {
      ctx.draftDel('EFFECTIFS'); var club = ef.club; ctx.S.ef = null; efEtat(ctx).club = club; ctx.busy(false); ctx.dirty(false); ctx.render(); ctx.toast('Publié : effectifs et staffs visibles sur les pages des clubs');
    }, function (e) { ctx.busy(false); ctx.render(); ctx.err(e); });
  }

  window.CasaPosteTerrain = { vueSources: vueSources, vueEffectifs: vueEffectifs, _lignesDeTexte: lignesDeTexte, _lignesDeJson: lignesDeJson };
})();
