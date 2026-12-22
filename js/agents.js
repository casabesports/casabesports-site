/*!
 * Casa Besports — Agents BE+ (onglet « Agents BE+ » de l'espace administrateur) et réponses suggérées de la Messagerie.
 * Les agents tournent dans Supabase (supabase/agents-beplus.sql), jour et nuit, sans IA payante :
 *  - Gabriel prépare une réponse à chaque message reçu (modèles par sujet) ;
 *  - Raphaël, Metatron et Michaël préviennent l'administrateur sur son téléphone.
 * L'administrateur choisit le nom de chaque agent. Aucun e-mail ne part tout seul sans son accord explicite.
 * Utilisé par js/admin.js : CasaAgents.vue(ctx), CasaAgents.charger(ctx), CasaAgents.suggestion(message).
 */
var CasaAgents = (function () {
  'use strict';

  var st = { loaded: false, err: '', agents: [], modeles: [], journal: [], ouvert: {}, essai: '', brouillons: {}, nomsClaude: null };
  var CLAUDE = [
    { id: 'redaction', nom: 'Rédaction quotidienne', quand: 'Chaque jour vers 6 h 45', mission: 'Transforme vos photos et notes déposées dans redaction/a-traiter en articles (ou pages de Gazette) en brouillon. Le dimanche, compose « Le magazine de la semaine ».' },
    { id: 'resultats', nom: 'Résultats et classements', quand: 'Chaque jour vers 7 h 15 et 22 h 15', mission: 'Récupère classements, résultats et calendriers sur les sites officiels gratuits (handball, volley, football N1) et met le site à jour.' },
    { id: 'cesar', nom: 'César', quand: 'Chaque lundi vers 7 h 40', mission: 'Chargé du développement de BE+ : vérifie la santé du site (erreurs, pages, images), liste ce qui vous attend (PR, étapes Supabase) et propose 3 améliorations. Peut ouvrir une PR de petits correctifs, jamais fusionnée sans vous. Rapport dans les fichiers du projet, dossier agents/cesar.' },
    { id: 'prospection', nom: 'Prospection et médias', quand: 'Chaque mardi et vendredi vers 8 h 20', mission: 'Cherche des opportunités commerciales (commerces, clubs, communes, événements, appels à projets) et des offres de publicité gratuite, prépare les e-mails et SMS de premier contact et les relances. N’envoie jamais rien : c’est vous qui envoyez. Liste dans les fichiers du projet, dossier agents/prospection.' }
  ];
  var HEURES = [];
  for (var h = 6; h < 30; h++) HEURES.push(h % 24);

  function sqlManquant(e) { return /be_agents|be_reponses_auto|does not exist|PGRST20[25]|42P01|42883|schema cache/i.test(String((e && (e.message || e.code)) || '')); }
  function heure(d) { if (!d) return 'jamais'; var x = new Date(d); return x.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) + ' à ' + x.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); }
  function nomsClaude() {
    if (!st.nomsClaude) { try { st.nomsClaude = JSON.parse(localStorage.getItem('be-agents-claude') || '{}'); } catch (e) { st.nomsClaude = {}; } }
    return st.nomsClaude;
  }

  // ---------- Même règle que la base (be_modele_pour) : premier modèle dont un mot apparaît, sinon la réponse par défaut ----------
  function echapper(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function modelePour(source, texte, modeles) {
    var t = String(texte || '').toLowerCase();
    var liste = (modeles || st.modeles).filter(function (r) { return r.actif; }).slice().sort(function (a, b) {
      return ((a.mots === '') - (b.mots === '')) || (a.ordre - b.ordre) || (a.id - b.id);
    });
    for (var i = 0; i < liste.length; i++) {
      var r = liste[i];
      if (r.origines && !r.origines.split(',').some(function (o) { return o.trim().toLowerCase() === String(source || '').toLowerCase(); })) continue;
      if (!r.mots) return r;
      var ok = r.mots.split(',').some(function (m) {
        m = m.trim().toLowerCase(); if (!m) return false;
        try { return new RegExp('(^|[^\\p{L}\\p{N}])' + echapper(m) + '(s|x)?([^\\p{L}\\p{N}]|$)', 'u').test(t); } catch (e) { return t.indexOf(m) >= 0; }
      });
      if (ok) return r;
    }
    return null;
  }
  function remplir(r, nom) {
    var prenom = String(nom || '').trim().split(/\s+/)[0] || '';
    return String(r.texte).split('{prenom}').join(prenom).replace('Bonjour ,', 'Bonjour,');
  }
  // Réponse proposée pour un message de la Messagerie : celle préparée par Gabriel, sinon calculée ici
  function suggestion(m) {
    if (!m) return null;
    if (m.suggestion && m.suggestion.texte) return { theme: m.suggestion.theme, sujet: m.suggestion.sujet, texte: m.suggestion.texte, envoye: !!m.suggestion.envoye_le };
    var r = modelePour(m.source, (m.sujet || '') + ' ' + (m.message || ''));
    return r ? { theme: r.theme, sujet: r.sujet, texte: remplir(r, m.nom) } : null;
  }

  function charger(ctx, discret) {
    return Promise.all([
      ctx.db(function (c) { return c.from('be_agents').select('*').order('ordre'); }),
      ctx.db(function (c) { return c.from('be_reponses_auto').select('*').order('ordre').order('id'); }),
      ctx.db(function (c) { return c.from('be_agents_journal').select('*').order('quand', { ascending: false }).limit(40); })
    ]).then(function (r) {
      st.agents = r[0] || []; st.modeles = r[1] || []; st.journal = r[2] || []; st.loaded = true; st.err = '';
      if (!discret) ctx.render();
    }, function (e) {
      st.loaded = true; st.err = sqlManquant(e) ? 'sql' : ((e && e.message) || 'Chargement impossible');
      if (!discret) ctx.render();
    });
  }

  function majAgent(ctx, a, champs, message) {
    Object.keys(champs).forEach(function (k) { a[k] = champs[k]; });
    ctx.render();
    return ctx.db(function (c) { return c.from('be_agents').update(champs).eq('id', a.id); }).then(function () { if (message) ctx.toast(message); }, function (e) { ctx.toast((e && e.message) || 'Erreur', true); charger(ctx); });
  }

  // ---------- Une carte par agent ----------
  function carteAgent(ctx, a) {
    var E = ctx.E, std = a.id === 'standardiste';
    var envoiAuto = !!(a.reglages && a.reglages.envoi_auto);
    var nom = st.brouillons['n:' + a.id] != null ? st.brouillons['n:' + a.id] : a.nom;
    var enregistrerNom = function (e) {
      var v = String(e.target.value || '').trim();
      if (!v) { e.target.value = a.nom; ctx.toast('Donnez un nom à votre agent', true); return; }
      if (v === a.nom) return;
      delete st.brouillons['n:' + a.id];
      majAgent(ctx, a, { nom: v }, 'Agent renommé : ' + v);
    };
    var champNom = E('input', { class: 'cba-in be-ag-nom', value: nom, maxlength: '40', title: 'Tapez le nom de votre choix, puis Entrée', 'aria-label': 'Nom de l’agent (modifiable)', oninput: function (e) { st.brouillons['n:' + a.id] = e.target.value; }, onchange: enregistrerNom, onkeydown: function (e) { if (e.key === 'Enter') e.target.blur(); } });
    return E('div', { class: 'cba-card be-ag' + (a.actif ? ' on' : '') },
      E('div', { class: 'be-ag-h' },
        E('span', { class: 'be-ag-pastille', 'aria-hidden': 'true' }, (a.nom || '?').replace(/^(le|la|les|l’|l')\s*/i, '').charAt(0).toUpperCase()),
        E('div', { class: 'be-ag-t' }, champNom, E('small', {}, '✎ Nom modifiable : tapez, puis Entrée')),
        E('label', { class: 'be-ag-sw', title: a.actif ? 'En service' : 'En pause' },
          E('input', { type: 'checkbox', checked: a.actif || null, onchange: function (e) { majAgent(ctx, a, { actif: e.target.checked }, e.target.checked ? a.nom + ' reprend son service' : a.nom + ' est en pause'); } }),
          E('span', {}, a.actif ? 'En service' : 'En pause'))),
      E('p', { class: 'be-ag-m' }, a.mission),
      std ? E('div', { class: 'be-ag-q' }, E('strong', {}, 'Quand : '), 'à chaque message reçu, jour et nuit.')
        : E('div', { class: 'be-ag-q' }, E('strong', {}, 'Passe à : '),
          E('span', { class: 'be-ag-hs' }, HEURES.map(function (h) {
            var on = (a.heures || []).indexOf(h) >= 0;
            return E('button', { type: 'button', class: 'cba-chip be-ag-hh', 'aria-pressed': String(on), title: h + ' h (heure de Paris)', onclick: function () {
              var l = (a.heures || []).filter(function (x) { return x !== h; }); if (!on) l.push(h); l.sort(function (x, y) { return x - y; });
              majAgent(ctx, a, { heures: l }, l.length ? 'Passages : ' + l.map(function (x) { return x + ' h'; }).join(', ') : 'Plus aucun passage programmé');
            } }, h + 'h');
          }))),
      std ? E('label', { class: 'be-ag-auto' + (envoiAuto ? ' on' : '') },
        E('input', { type: 'checkbox', checked: envoiAuto || null, onchange: function (e) {
          var v = e.target.checked;
          if (v && !confirm('Activer l’envoi automatique ?\n\nSeuls les modèles où « Envoyer tout seul » est coché partiront sans relecture, au plus une fois par 24 h et par adresse. Tous les autres restent des réponses à relire dans la Messagerie.')) { e.target.checked = false; return; }
          majAgent(ctx, a, { reglages: Object.assign({}, a.reglages || {}, { envoi_auto: v }) }, v ? 'Envoi automatique activé pour les modèles cochés' : 'Envoi automatique coupé : plus aucun e-mail ne part tout seul');
        } }),
        E('span', {}, E('strong', {}, 'Envoi automatique des e-mails'), ' — coupé par défaut. Allumé, seuls les modèles marqués « Envoyer tout seul » partent sans vous.')) : null,
      E('div', { class: 'be-ag-b' },
        E('span', {}, std ? 'Réponses préparées dans la Messagerie (bouton « ⚡ Réponse suggérée »)' : 'Dernier passage : ' + heure(a.dernier_passage) + (a.dernier_bilan ? ' · ' + a.dernier_bilan : '')),
        !std ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () {
          ctx.db(function (c) { return c.rpc('be_agent_lancer', { p_id: a.id }); }).then(function (b) { ctx.toast(a.nom + ' : ' + b); charger(ctx); }, function (e) { ctx.toast((e && e.message) || 'Erreur', true); });
        } }, 'Lancer maintenant') : null));
  }

  // ---------- Les modèles de réponse ----------
  function carteModele(ctx, r) {
    var E = ctx.E, cle = 'm:' + (r.id || 'neuf');
    var w = st.brouillons[cle] || (st.brouillons[cle] = { theme: r.theme || '', mots: r.mots || '', origines: r.origines || '', sujet: r.sujet || '', texte: r.texte || '', actif: r.actif !== false, envoi_auto: !!r.envoi_auto, ordre: r.ordre == null ? 100 : r.ordre });
    var ouvert = !r.id || st.ouvert[r.id];
    var champ = function (k, label, aide, long) {
      return E('label', { class: 'be-ag-f' }, E('span', {}, label), long
        ? E('textarea', { class: 'cba-in', rows: 7, value: w[k], oninput: function (e) { w[k] = e.target.value; } })
        : E('input', { class: 'cba-in', value: w[k], oninput: function (e) { w[k] = e.target.value; } }), aide ? E('small', {}, aide) : null);
    };
    var enregistrer = function () {
      if (w.theme.trim().length < 2 || w.sujet.trim().length < 2 || w.texte.trim().length < 10) { ctx.toast('Remplissez le sujet, l’objet et le texte', true); return; }
      var d = { theme: w.theme.trim(), mots: w.mots.split(',').map(function (x) { return x.trim(); }).filter(Boolean).join(', '), origines: w.origines.trim(), sujet: w.sujet.trim(), texte: w.texte.trim(), actif: w.actif, envoi_auto: w.envoi_auto, ordre: Number(w.ordre) || 100 };
      ctx.db(function (c) { return r.id ? c.from('be_reponses_auto').update(d).eq('id', r.id) : c.from('be_reponses_auto').insert(d); })
        .then(function () { delete st.brouillons[cle]; st.nouveau = false; ctx.toast('Modèle enregistré'); charger(ctx); }, function (e) { ctx.toast(/23505|duplicate/i.test(String(e && (e.message || e.code))) ? 'Un modèle porte déjà ce nom' : ((e && e.message) || 'Erreur'), true); });
    };
    var tete = E('button', { type: 'button', class: 'be-ag-mh', 'aria-expanded': String(!!ouvert), onclick: function () { if (r.id) { st.ouvert[r.id] = !st.ouvert[r.id]; ctx.render(); } } },
      E('strong', {}, r.id ? r.theme : 'Nouveau modèle'),
      r.id ? E('span', { class: 'be-ag-tags' },
        E('span', { class: 'be-st ' + (r.actif ? 'ok' : 'att') }, r.actif ? 'Actif' : 'Désactivé'),
        r.envoi_auto ? E('span', { class: 'be-st att' }, 'Envoyé tout seul') : E('span', { class: 'be-ag-rel' }, 'À relire'),
        E('span', { class: 'be-ag-mots' }, r.mots ? r.mots.split(',').slice(0, 4).join(',') + (r.mots.split(',').length > 4 ? '…' : '') : 'réponse par défaut')) : null,
      r.id ? E('span', { 'aria-hidden': 'true' }, ouvert ? '−' : '+') : null);
    if (!ouvert) return E('div', { class: 'cba-card be-ag-mod' }, tete);
    return E('div', { class: 'cba-card be-ag-mod is-open' }, tete,
      champ('theme', 'Sujet reconnu', 'Le nom du modèle, pour vous (ex. « Partenariat et sponsoring »).'),
      champ('mots', 'Mots qui le reconnaissent', 'Séparés par des virgules. Un seul mot trouvé dans l’objet ou le message suffit. Laissez vide pour la réponse par défaut.'),
      champ('origines', 'Origines concernées (facultatif)', 'Ex. « Boutique, Abonnement ». Vide = tous les messages.'),
      champ('sujet', 'Objet de l’e-mail'),
      champ('texte', 'Texte de la réponse', '{prenom} est remplacé par le prénom de la personne. Votre signature est ajoutée à l’envoi.', true),
      E('div', { class: 'cba-row be-ag-opts' },
        E('label', {}, E('input', { type: 'checkbox', checked: w.actif || null, onchange: function (e) { w.actif = e.target.checked; } }), ' Actif'),
        E('label', { title: 'Ne part tout seul que si l’envoi automatique est aussi activé sur Gabriel' }, E('input', { type: 'checkbox', checked: w.envoi_auto || null, onchange: function (e) {
          if (e.target.checked && !confirm('Ce modèle partira par e-mail sans que vous le relisiez (si l’envoi automatique de Gabriel est allumé). Continuer ?')) { e.target.checked = false; return; }
          w.envoi_auto = e.target.checked;
        } }), ' Envoyer tout seul'),
        E('label', {}, 'Priorité ', E('input', { class: 'cba-in be-ag-ord', type: 'number', min: '1', max: '999', value: String(w.ordre), oninput: function (e) { w.ordre = e.target.value; } }))),
      E('div', { class: 'cba-row' },
        E('button', { type: 'button', class: 'cba-btn pri', onclick: enregistrer }, 'Enregistrer'),
        E('button', { type: 'button', class: 'cba-btn', onclick: function () { delete st.brouillons[cle]; if (r.id) st.ouvert[r.id] = false; else st.nouveau = false; ctx.render(); } }, 'Annuler'),
        r.id ? E('button', { type: 'button', class: 'cba-btn', style: 'margin-left:auto', onclick: function () {
          if (!confirm('Supprimer le modèle « ' + r.theme + ' » ?')) return;
          ctx.db(function (c) { return c.from('be_reponses_auto').delete().eq('id', r.id); }).then(function () { ctx.toast('Modèle supprimé'); charger(ctx); }, function (e) { ctx.toast((e && e.message) || 'Erreur', true); });
        } }, 'Supprimer') : null));
  }

  function essai(ctx) {
    var E = ctx.E, sortie = E('div', { class: 'be-ag-essai-r' });
    var maj = function () {
      sortie.textContent = '';
      var r = st.essai.trim() ? modelePour('', st.essai) : null;
      if (!st.essai.trim()) sortie.textContent = 'Collez un message pour voir quelle réponse Gabriel préparerait.';
      else if (!r) sortie.textContent = 'Aucun modèle ne correspond (activez une réponse par défaut).';
      else { sortie.appendChild(E('strong', {}, 'Modèle choisi : ' + r.theme)); sortie.appendChild(E('div', { class: 'cba-msg' }, remplir(r, 'Camille'))); }
    };
    maj();
    return E('div', { class: 'cba-card be-ag-essai' },
      E('strong', {}, 'Essayer avec un message'),
      E('textarea', { class: 'cba-in', rows: 2, value: st.essai, placeholder: 'Ex. « Bonjour, mon entreprise aimerait sponsoriser le club… »', oninput: function (e) { st.essai = e.target.value; maj(); } }), sortie);
  }

  function vue(ctx) {
    var E = ctx.E;
    var tete = [E('h1', { class: 'cba-h' }, 'Agents BE+'),
      E('p', { class: 'cba-sub' }, 'Vos agents veillent sur BE+ jour et nuit, directement dans votre base Supabase, sans IA payante et sans coût en plus. Donnez à chacun le nom que vous voulez, choisissez ses heures de passage ou mettez-le en pause.'),
      E('div', { class: 'cba-note' }, E('strong', {}, 'Aucun e-mail ne part tout seul. '), 'Gabriel prépare les réponses, vous les relisez et les envoyez depuis la Messagerie. L’envoi automatique reste coupé tant que vous ne l’allumez pas vous-même, modèle par modèle.')];
    if (!st.loaded) { charger(ctx); return tete.concat(E('p', {}, 'Chargement…')); }
    if (st.err === 'sql') return tete.concat(E('div', { class: 'cba-card' },
      E('strong', {}, 'Une étape à faire une seule fois (2 minutes)'),
      E('ol', { style: 'line-height:1.8;margin:.5rem 0 .8rem;padding-left:1.2rem' },
        E('li', {}, 'Ouvrez supabase.com, connectez-vous et ouvrez le projet Casa Besports.'),
        E('li', {}, 'Dans le menu de gauche, cliquez « SQL Editor », puis « New query ».'),
        E('li', {}, 'Sur GitHub, ouvrez le fichier supabase/agents-beplus.sql du dépôt, cliquez l’icône « Copy raw file », puis collez tout dans Supabase.'),
        E('li', {}, 'Cliquez « Run » (en bas à droite). Le message « Success » s’affiche : c’est bon.'),
        E('li', {}, 'Revenez ici et cliquez « Actualiser ».')),
      E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { st.loaded = false; ctx.render(); } }, 'Actualiser')));
    if (st.err) return tete.concat(E('div', { class: 'cba-note' }, st.err), E('button', { type: 'button', class: 'cba-btn', onclick: function () { st.loaded = false; ctx.render(); } }, 'Réessayer'));

    var noms = nomsClaude();
    return tete.concat(
      E('h2', { class: 'be-ag-s' }, 'Vos agents'),
      E('div', { class: 'be-ag-grille' }, st.agents.map(function (a) { return carteAgent(ctx, a); })),
      E('h2', { class: 'be-ag-s' }, 'Réponses automatiques'),
      E('p', { class: 'cba-sub' }, 'Gabriel lit l’objet et le message, puis prend le premier modèle dont un mot apparaît (par ordre de priorité). Sinon, il prépare la réponse par défaut.'),
      essai(ctx),
      st.modeles.map(function (r) { return carteModele(ctx, r); }),
      st.nouveau ? carteModele(ctx, {}) : E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { st.nouveau = true; ctx.render(); } }, '+ Nouveau modèle'),
      E('h2', { class: 'be-ag-s' }, 'Agents Claude'),
      E('p', { class: 'cba-sub' }, 'Ces agents travaillent avec votre abonnement Claude (aucun coût en plus). Mise en pause, heure et lancement immédiat : claude.ai › Code › Tâches planifiées. Le nom ci-dessous est celui que vous voyez ici.'),
      E('div', { class: 'be-ag-grille' }, CLAUDE.map(function (c) {
        var cle = 'c:' + c.id, v = st.brouillons[cle] != null ? st.brouillons[cle] : (noms[c.id] || c.nom);
        return E('div', { class: 'cba-card be-ag on' },
          E('div', { class: 'be-ag-h' }, E('span', { class: 'be-ag-pastille', 'aria-hidden': 'true' }, '✦'),
            E('div', { class: 'be-ag-t' }, E('input', { class: 'cba-in be-ag-nom', value: v, maxlength: '40', 'aria-label': 'Nom de l’agent (modifiable)', oninput: function (e) { st.brouillons[cle] = e.target.value; },
              onkeydown: function (e) { if (e.key === 'Enter') e.target.blur(); },
              onchange: function (e) { var n = String(e.target.value || '').trim(); if (!n) return; noms[c.id] = n; delete st.brouillons[cle]; try { localStorage.setItem('be-agents-claude', JSON.stringify(noms)); } catch (x) {} ctx.toast('Agent renommé : ' + n); } }),
              E('small', {}, '✎ Nom modifiable : tapez, puis Entrée'))),
          E('p', { class: 'be-ag-m' }, c.mission),
          E('div', { class: 'be-ag-q' }, E('strong', {}, 'Passe : '), c.quand),
          E('div', { class: 'be-ag-b' }, E('a', { class: 'cba-btn sm', href: 'https://claude.ai/code/scheduled', target: '_blank', rel: 'noopener' }, 'Gérer sur claude.ai')));
      })),
      E('h2', { class: 'be-ag-s' }, 'Journal'),
      E('div', { class: 'cba-card be-ag-jr' }, st.journal.length ? st.journal.map(function (j) {
        var a = st.agents.filter(function (x) { return x.id === j.agent; })[0];
        return E('div', { class: 'be-ag-jl' }, E('time', {}, heure(j.quand)), E('strong', {}, a ? a.nom : j.agent), E('span', {}, j.resume));
      }) : E('p', { style: 'margin:0' }, 'Rien pour l’instant : les agents écriront ici à chaque passage.')),
      E('div', { class: 'cba-row' }, E('button', { type: 'button', class: 'cba-btn', onclick: function () { charger(ctx); ctx.toast('Agents actualisés'); } }, 'Actualiser')));
  }

  var CSS = '' +
    '#cba .be-ag-s{font:800 1.05rem "League Spartan",system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;margin:1.6rem 0 .6rem;color:#ffc252}' +
    '#cba .be-ag-grille{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:.8rem}' +
    '#cba .be-ag{display:flex;flex-direction:column;gap:.55rem;margin:0;border-left:4px solid #87bbeb55}' +
    '#cba .be-ag.on{border-left-color:#ffc252}' +
    '#cba .be-ag-h{display:flex;align-items:center;gap:.6rem}' +
    '#cba .be-ag-pastille{flex:none;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:#ffc252;color:#0b2135;font:800 18px "League Spartan",system-ui,sans-serif}' +
    '#cba .be-ag:not(.on) .be-ag-pastille{background:#87bbeb55;color:inherit}' +
    '#cba .be-ag-t{flex:1;display:flex;flex-direction:column;gap:.2rem;min-width:0}#cba .be-ag-t small{font-size:11px;opacity:.65}' +
    '#cba .be-ag-nom{width:100%;min-width:0;font-family:"League Spartan",system-ui,sans-serif;letter-spacing:.01em;font-weight:800;font-size:1.05rem;min-height:40px}' +
    '#cba .be-ag-sw{display:flex;flex-direction:column;align-items:center;gap:.1rem;font-size:11px;font-weight:700;cursor:pointer}' +
    '#cba .be-ag-sw input{width:20px;height:20px;accent-color:#ffc252}' +
    '#cba .be-ag-m{margin:0;line-height:1.5;opacity:.92}' +
    '#cba .be-ag-q{font-size:13px;line-height:1.6}' +
    '#cba .be-ag-hs{display:flex;flex-wrap:wrap;gap:.25rem;margin-top:.3rem}' +
    '#cba .be-ag-hh{min-height:26px;min-width:34px;padding:.05rem .3rem;font-size:11px}' +
    '#cba .be-ag-auto{display:flex;gap:.5rem;align-items:flex-start;font-size:13px;line-height:1.45;padding:.55rem;border:1.5px dashed #87bbeb66;border-radius:9px;cursor:pointer}' +
    '#cba .be-ag-auto.on{border-color:#ffc252;background:#ffc25214}' +
    '#cba .be-ag-auto input{margin-top:.15rem;width:18px;height:18px;accent-color:#ffc252;flex:none}' +
    '#cba .be-ag-b{display:flex;align-items:center;justify-content:space-between;gap:.5rem;font-size:12.5px;opacity:.9;margin-top:auto;flex-wrap:wrap}' +
    '#cba .be-ag-mod{padding:.2rem .9rem}' +
    '#cba .be-ag-mod.is-open{padding-bottom:.9rem}' +
    '#cba .be-ag-mh{display:flex;align-items:center;gap:.6rem;width:100%;background:none;border:0;color:inherit;font:inherit;text-align:left;padding:.65rem 0;cursor:pointer;flex-wrap:wrap}' +
    '#cba .be-ag-mh>strong{flex:1;min-width:160px}' +
    '#cba .be-ag-tags{display:flex;gap:.35rem;align-items:center;flex-wrap:wrap;font-size:12px}' +
    '#cba .be-ag-rel{font-size:11px;font-weight:700;padding:.12rem .45rem;border-radius:20px;border:1px solid #87bbeb66}' +
    '#cba .be-ag-mots{opacity:.7}' +
    '#cba .be-ag-f{display:flex;flex-direction:column;gap:.25rem;margin:.55rem 0}' +
    '#cba .be-ag-f>span{font-weight:700;font-size:13px}' +
    '#cba .be-ag-f small{opacity:.75;font-size:12px}' +
    '#cba .be-ag-opts{gap:1rem;align-items:center;margin:.4rem 0 .7rem}' +
    '#cba .be-ag-opts label{display:flex;gap:.35rem;align-items:center;font-weight:700;font-size:13px}' +
    '#cba .be-ag-ord{width:72px;min-height:32px}' +
    '#cba .be-ag-essai{display:flex;flex-direction:column;gap:.5rem}' +
    '#cba .be-ag-essai-r{font-size:13px;line-height:1.5;display:flex;flex-direction:column;gap:.4rem}' +
    '#cba .be-ag-jl{display:grid;grid-template-columns:120px 150px 1fr;gap:.6rem;padding:.4rem 0;border-bottom:1px solid #87bbeb33;font-size:13px}' +
    '#cba .be-ag-jl:last-child{border-bottom:0}' +
    '#cba .be-ag-jl time{opacity:.75}#cba .be-ag-jl strong{font-family:"League Spartan",system-ui,sans-serif}' +
    '@media(max-width:640px){#cba .be-ag-grille{grid-template-columns:1fr}#cba .be-ag-jl{grid-template-columns:1fr;gap:.1rem}}';
  function styles() {
    if (document.getElementById('be-agents-css')) return;
    var s = document.createElement('style'); s.id = 'be-agents-css'; s.textContent = CSS; document.head.appendChild(s);
  }

  return {
    vue: function (ctx) { styles(); return vue(ctx); },
    charger: function (ctx, discret) { return charger(ctx, discret); },
    suggestion: suggestion,
    _modelePour: modelePour
  };
})();
