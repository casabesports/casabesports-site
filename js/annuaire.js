/*!
 * Casa Besports — Retrouver les personnes par leur nom (site et application).
 *  - Recherche universelle : les membres BE+ (connecté), les correspondants du trombinoscope, et toutes les rubriques
 *  - Discussions, Vestiaire, Causeries : taper un nom ou un prénom pour ajouter la personne, sans code à saisir
 *    · ajout direct si la personne l'a autorisé (Mon espace › Me retrouver et m'ajouter)
 *    · sinon une demande, qu'elle accepte ou refuse (Mon espace, et notification)
 *  - Mon espace : le réglage de confidentialité et les invitations reçues
 * Données chez Supabase (supabase/annuaire.sql) : les droits sont vérifiés côté serveur.
 * Jamais d'e-mail ni de téléphone : seulement le nom choisi, le pseudo, la qualité et le sport.
 */
var CasaAnnuaire = (function () {
  'use strict';
  var QUALITES = { supporter: 'Supporter', joueur: 'Joueur·se', coach: 'Coach', dirigeant: 'Dirigeant·e', arbitre: 'Arbitre', benevole: 'Bénévole', parent: 'Parent', media: 'Média' };
  var COULEURS = ['#10283a', '#2f6b4f', '#b5532f', '#3a5a8c', '#7a4f8f', '#8a6d1f', '#2a7f8f'];

  function C() { return window.CasaAuth && window.CasaAuth.on ? window.CasaAuth : null; }
  function uid() { var A = C(); return A && A.user ? A.user.id : null; }
  function rpc(nom, args) { return C().db(function (c) { return c.rpc(nom, args || {}); }); }
  function missing(e) { return /does not exist|schema cache|PGRST20|42P01|42883|Could not find/i.test(String(e && e.message || e)); }
  function msgErr(e) { return missing(e) ? 'La recherche de personnes s’active après le lancement de supabase/annuaire.sql (voir docs/RECHERCHE-PERSONNES.md).' : String(e && e.message || e || 'Erreur').replace(/^.*?ERROR:\s*/, ''); }
  function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’'\-]/g, ' ').replace(/\s+/g, ' ').trim(); }
  // Tous les mots tapés se retrouvent dans le texte, dans n'importe quel ordre (« martin elo » trouve « Élodie Martin »)
  function trouve(texte, q) { var t = norm(texte), m = norm(q).split(' ').filter(Boolean); return m.length > 0 && m.every(function (w) { return t.indexOf(w) >= 0; }); }
  function initiales(n) { return String(n || '?').split(/[\s’'·-]+/).filter(Boolean).map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toUpperCase(); }
  function couleur(n) { var h = 0; String(n || '').split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) >>> 0; }); return COULEURS[h % COULEURS.length]; }
  function tick(app) { if (app) app.setState({ anTick: Date.now() }); }

  // ---------- données ----------
  var D = { user: null, cache: {}, attente: {}, sqlMissing: false, reglages: undefined, invit: null, trombi: null };
  var busy = {}, timers = {};
  function reset() { var u = uid(); if (u !== D.user) { D.user = u; D.cache = {}; D.reglages = undefined; D.invit = null; } }

  // Recherche des membres (debounce 280 ms, cache par texte tapé)
  function chercher(app, q) {
    reset();
    var k = norm(q); if (k.length < 2 || !C() || !uid()) return null;
    if (D.cache[k]) return D.cache[k];
    if (!D.attente[k]) {
      D.attente[k] = 1; clearTimeout(timers.q);
      timers.q = setTimeout(function () {
        rpc('annuaire_chercher', { q: k }).then(function (r) { D.cache[k] = (r || []).map(personne); D.sqlMissing = false; },
          function (e) { D.cache[k] = []; if (missing(e)) D.sqlMissing = true; })
          .then(function () { delete D.attente[k]; tick(app); });
      }, 280);
    }
    return null;
  }
  // Promesse (pour les écrans dessinés à la main, comme les causeries)
  function chercherP(q) {
    var k = norm(q); if (k.length < 2 || !C() || !uid()) return Promise.resolve([]);
    if (D.cache[k]) return Promise.resolve(D.cache[k]);
    return rpc('annuaire_chercher', { q: k }).then(function (r) { D.cache[k] = (r || []).map(personne); return D.cache[k]; }, function (e) { if (missing(e)) D.sqlMissing = true; return []; });
  }
  function personne(r) {
    var nom = r.nom || r.pseudo || 'Membre BE+';
    var sous = [r.pseudo && r.pseudo !== nom ? r.pseudo : '', QUALITES[r.qualite] || '', r.sport || ''].filter(Boolean).join(' · ');
    return { id: r.user_id, nom: nom, pseudo: r.pseudo || '', sous: sous || 'Membre BE+', direct: !!r.direct, ini: initiales(nom), color: couleur(nom), aProfil: !!r.pseudo };
  }

  // Correspondants du trombinoscope (public : ils ont demandé à y figurer)
  function trombi(app) {
    if (D.trombi || busy.trombi || !C()) return D.trombi || [];
    busy.trombi = 1;
    C().db(function (c) { return c.rpc('trombinoscope'); }).then(function (r) { D.trombi = r || []; }, function () { D.trombi = []; }).then(function () { busy.trombi = 0; tick(app); });
    return [];
  }

  // ---------- actions ----------
  // Après un ajout ou une demande : prévenir la personne (notification sur son téléphone), sans bloquer
  function prevenir() {
    var A = C(); if (!A || !A.appel || !A.db) return;
    A.db(function (c) { return c.from('invitations').select('id').eq('de', uid()).eq('notifie', false).order('cree_le', { ascending: false }).limit(1); })
      .then(function (r) { var id = r && r[0] && r[0].id; if (id) A.appel('notifications', { action: 'invitation', invitation: id }).catch(function () {}); }, function () {});
  }
  function inviterGroupe(g, p) {
    return rpc('an_inviter_groupe', { g: g, u: p.id }).then(function (etat) {
      if (etat !== 'deja') prevenir();
      return etat === 'ajoute' ? p.nom + ' est ajouté au groupe.' : etat === 'demande' ? 'Demande envoyée à ' + p.nom + ' : il rejoindra le groupe en acceptant.' : p.nom + ' est déjà dans le groupe (ou déjà invité).';
    });
  }
  function contacter(p) {
    return rpc('an_contacter', { u: p.id }).then(function (r) {
      r = r || {}; if (r.etat === 'demande') prevenir();
      return { groupe: r.etat === 'ajoute' ? r.groupe : null, msg: r.etat === 'ajoute' ? 'Conversation ouverte avec ' + p.nom : r.etat === 'demande' ? 'Demande envoyée à ' + p.nom + ' : la conversation s’ouvrira quand il acceptera.' : 'Demande déjà envoyée à ' + p.nom + '.' };
    });
  }
  function inviterVestiaire(club, p, qualite, equipe) {
    return rpc('an_inviter_vestiaire', { p_club: club, u: p.id, p_qualite: qualite || 'joueur', p_equipe: equipe || null }).then(function (r) {
      r = r || {}; if (r.etat !== 'deja') prevenir();
      return { membre: r.membre || null, etat: r.etat, msg: r.etat === 'ajoute' ? p.nom + ' est ajouté au Vestiaire (seniors).' : r.etat === 'demande' ? 'Demande envoyée à ' + p.nom + ' : il sera dans le Vestiaire en acceptant.' : p.nom + ' est déjà dans le Vestiaire (ou déjà invité).' };
    });
  }

  // ---------- champ « Ajouter par son nom » réutilisable (index.html : an-find) ----------
  // opts : { exclure: [user_id], action: function (p) -> Promise(message), label: 'Ajouter', aide: '' }
  function finder(app, key, opts) {
    opts = opts || {};
    var U = (app.state.an || {})[key] || {}, q = U.q || '';
    var set = function (patch) { var an = Object.assign({}, app.state.an || {}); an[key] = Object.assign({}, an[key] || {}, patch); app.setState({ an: an }); };
    var rows = q.trim().length >= 2 ? chercher(app, q) : null;
    var ex = {}; (opts.exclure || []).forEach(function (u) { ex[u] = 1; });
    var res = (rows || []).filter(function (p) { return !ex[p.id]; }).slice(0, 8).map(function (p) {
      var fait = (U.faits || {})[p.id];
      return { nom: p.nom, sous: p.sous, ini: p.ini, color: p.color, mode: p.direct ? 'Ajout direct' : 'Sur demande', modeCls: p.direct ? 'is-direct' : '',
        label: fait || (opts.label ? opts.label(p) : (p.direct ? 'Ajouter' : 'Envoyer une demande')), fait: !!fait, pas: !fait,
        go: function () {
          if (fait || busy['f' + key + p.id]) return; busy['f' + key + p.id] = 1;
          Promise.resolve(opts.action(p)).then(function (m) { var f = Object.assign({}, ((app.state.an || {})[key] || {}).faits || {}); f[p.id] = p.direct ? 'Ajouté ✓' : 'Demande envoyée ✓'; set({ faits: f }); if (m) app.say(m); },
            function (e) { app.say(msgErr(e)); }).then(function () { busy['f' + key + p.id] = 0; });
        } };
    });
    var court = q.trim().length > 0 && q.trim().length < 2;
    return { q: q, onQ: function (e) { set({ q: e && e.target ? e.target.value : e }); }, vider: function () { set({ q: '', faits: {} }); },
      res: res, has: res.length > 0, busy: q.trim().length >= 2 && rows === null && !D.sqlMissing, court: court,
      vide: q.trim().length >= 2 && rows !== null && res.length === 0 && !D.sqlMissing, sql: D.sqlMissing, sqlTxt: msgErr({ message: 'does not exist' }),
      aide: opts.aide || 'Tapez au moins 2 lettres du nom ou du prénom.', placeholder: opts.placeholder || 'Nom ou prénom…', hasQ: !!q, off: !uid() };
  }

  // ---------- recherche universelle (barre du haut) ----------
  // Renvoie les personnes trouvées, au format des résultats de la recherche (label, sub, kind, go)
  function global(app, q) {
    var out = [];
    if (norm(q).length < 2) return out;
    if (uid()) {
      (chercher(app, q) || []).forEach(function (p) {
        out.push({ label: p.nom, sub: p.sous + (p.direct ? ' · accepte l’ajout direct' : ''), kind: 'Membre', go: function () { app.setState({ anFiche: p }); } });
      });
    }
    trombi(app).filter(function (b) { return trouve([b.prenom, b.nom, b.fonction, b.club, b.discipline, b.ville].join(' '), q); }).slice(0, 6).forEach(function (b) {
      out.push({ label: [b.prenom, b.nom].filter(Boolean).join(' '), sub: [b.fonction, b.club, b.discipline].filter(Boolean).join(' · ') || 'Correspondant BE+', kind: 'Correspondant',
        go: function () { app.setState({ searchOpen: false }); if (window.CasaBadge) window.CasaBadge.trombinoscope(b.numero); } });
    });
    return out;
  }
  function attente(q) { var k = norm(q); return !!(uid() && k.length >= 2 && !D.cache[k] && !D.sqlMissing); }

  // Fiche d'une personne trouvée (dans la fenêtre de recherche) : écrire, ajouter à un groupe, ajouter au Vestiaire
  function fiche(app, ctx) {
    var p = app.state.anFiche; if (!p) return { open: false };
    var U = app.state.anF || {};
    var setF = function (patch) { app.setState({ anF: Object.assign({}, app.state.anF || {}, patch) }); };
    var fermer = function () { app.setState({ anFiche: null, anF: {} }); };
    var DC = window.CasaDiscussions && window.CasaDiscussions._D || {};
    var groupes = (DC.groupes || []).filter(function (g) { return g.type !== 'prive'; });
    var clubs = (ctx.staffClubs || []).map(function (id) { var c = (window.CASA_CLUBS || []).find(function (x) { return x.id === id; }); return c ? { id: id, nom: c.name } : null; }).filter(Boolean);
    var fait = U.fait || {};
    var lance = function (cle, p0) { if (fait[cle]) return; p0.then(function (m) { var f = Object.assign({}, (app.state.anF || {}).fait || {}); f[cle] = 1; setF({ fait: f }); app.say(m); }, function (e) { app.say(msgErr(e)); }); };
    return { open: true, nom: p.nom, sous: p.sous, ini: p.ini, color: p.color,
      mode: p.direct ? 'Cette personne accepte d’être ajoutée directement.' : 'Cette personne reçoit une demande et choisit d’accepter.',
      fermer: fermer, retour: fermer,
      sansProfil: !DC.profil, avecProfil: !!DC.profil,
      ecrire: function () {
        contacter(p).then(function (r) {
          app.say(r.msg);
          if (r.groupe && window.CasaDiscussions) { app.setState({ searchOpen: false, anFiche: null, anF: {} }); app.go('clubhouse', { chTab: 'discussions' }); window.CasaDiscussions.ouvrirLien(app, r.groupe); }
        }, function (e) { app.say(msgErr(e)); });
      },
      profilDiscussion: function () { app.setState({ searchOpen: false, anFiche: null, anF: {} }); app.go('clubhouse', { chTab: 'discussions' }); },
      groupes: groupes.slice(0, 12).map(function (g) { var k = 'g' + g.id; return { nom: g.nom, type: g.type === 'huis_clos' ? '🔒 Huis clos' : 'Ouvert', fait: !!fait[k], pas: !fait[k], label: fait[k] ? 'Fait ✓' : p.direct ? 'Ajouter' : 'Inviter', go: function () { lance(k, inviterGroupe(g.id, p)); } }; }),
      hasGroupes: groupes.length > 0,
      clubs: clubs.map(function (c) { var k = 'c' + c.id; return { nom: c.nom, fait: !!fait[k], pas: !fait[k], label: fait[k] ? 'Fait ✓' : p.direct ? 'Ajouter au Vestiaire' : 'Inviter au Vestiaire', go: function () { lance(k, inviterVestiaire(c.id, p, 'joueur', null).then(function (r) { return r.msg; })); } }; }),
      hasClubs: clubs.length > 0 };
  }

  // ---------- Mon espace : réglage et invitations ----------
  function loadReglages(app) {
    if (busy.reg || !uid()) return; busy.reg = 1;
    C().db(function (c) { return c.from('annuaire').select('*').eq('user_id', uid()).limit(1); })
      .then(function (r) { D.reglages = r && r[0] || null; D.sqlMissing = false; }, function (e) { D.reglages = null; if (missing(e)) D.sqlMissing = true; })
      .then(function () { busy.reg = 0; tick(app); });
  }
  function loadInvit(app) {
    if (busy.inv || !uid()) return; busy.inv = 1;
    var premier = D.invit === null;
    rpc('an_mes_invitations').then(function (r) { D.invit = r || []; var n = D.invit.filter(function (i) { return i.statut === 'en_attente'; }).length; if (premier && n && app.say) app.say(n > 1 ? n + ' invitations vous attendent dans Mon espace' : 'Une invitation vous attend dans Mon espace'); }, function (e) { D.invit = []; if (missing(e)) D.sqlMissing = true; })
      .then(function () { busy.inv = 0; D.invitAt = Date.now(); tick(app); });
  }
  function enregistrer(app, patch) {
    var cur = Object.assign({ visible: true, ajout: 'demande', nom: null, plus_de_15_ans: false }, D.reglages || {}, patch);
    var ligne = { user_id: uid(), visible: !!cur.visible, ajout: cur.ajout === 'direct' ? 'direct' : 'demande', nom: String(cur.nom || '').trim().slice(0, 60) || null, plus_de_15_ans: !!cur.plus_de_15_ans, maj_le: new Date().toISOString() };
    if (ligne.nom && ligne.nom.length < 2) { app.say('Le nom doit faire 2 lettres au moins'); return; }
    D.reglages = ligne; tick(app);
    C().db(function (c) { return c.from('annuaire').upsert(ligne, { onConflict: 'user_id' }).select(); })
      .then(function () { D.cache = {}; app.say('Réglage enregistré'); }, function (e) { app.say(msgErr(e)); loadReglages(app); });
  }
  var TYPES_INV = { groupe: 'Groupe de discussion', prive: 'Conversation privée', vestiaire: 'Vestiaire du club' };
  function repondre(app, i, oui) {
    rpc('an_repondre', { inv: i.id, accepter: !!oui }).then(function (r) {
      D.invit = (D.invit || []).filter(function (x) { return x.id !== i.id; }); tick(app);
      r = r || {};
      if (i.statut === 'ajoute') return;
      if (!oui) { app.say('Invitation refusée'); return; }
      if (window.CasaDiscussions && window.CasaDiscussions._D) { window.CasaDiscussions._D.groupes = null; }
      if (r.groupe && window.CasaDiscussions) { app.go('clubhouse', { chTab: 'discussions' }); window.CasaDiscussions.ouvrirLien(app, r.groupe); app.say('Bienvenue dans la conversation'); }
      else if (r.club) { if (window.CasaVestiaire && window.CasaVestiaire._data) window.CasaVestiaire._data.mine = null; app.go('vestiaire', { vsClub: r.club }); app.say('Vous êtes dans le Vestiaire du club'); }
    }, function (e) { app.say(msgErr(e)); });
  }
  function clubNom(id) { var c = (window.CASA_CLUBS || []).find(function (x) { return x.id === id; }); return c ? c.name : id; }

  function vals(app, ctx) {
    var s = app.state, on = !!C(), logged = !!(s.loggedIn && uid());
    if (on) reset();
    if (on && logged && D.reglages === undefined) loadReglages(app);
    // invitations : au chargement, puis toutes les 2 minutes au plus quand on navigue
    if (on && logged && (D.invit === null || (Date.now() - (D.invitAt || 0) > 120000 && !busy.inv))) loadInvit(app);
    var R = Object.assign({ visible: true, ajout: 'demande', nom: '', plus_de_15_ans: false }, D.reglages || {});
    var DC = window.CasaDiscussions && window.CasaDiscussions._D || {};
    var aProfil = !!DC.profil;
    var nomU = (s.an || {}).regNom;
    var nomVal = nomU != null ? nomU : (R.nom || '');
    var inv = (D.invit || []).map(function (i) {
      var ajoute = i.statut === 'ajoute', ou = i.type === 'vestiaire' ? 'le Vestiaire de ' + clubNom(i.club) : i.type === 'groupe' ? 'le groupe « ' + (i.libelle || '') + ' »' : '';
      return { titre: i.type === 'prive' ? (i.de_nom || 'Un membre') + ' veut discuter avec vous' : ajoute ? (i.de_nom || 'Un membre') + ' vous a ajouté dans ' + ou : (i.de_nom || 'Un membre') + ' vous invite dans ' + ou,
        type: TYPES_INV[i.type] || '', ajoute: ajoute, demande: !ajoute,
        oui: function () { repondre(app, i, true); }, non: function () { repondre(app, i, false); }, ok: function () { repondre(app, i, true); } };
    });
    var setRegNom = function (e) { var an = Object.assign({}, s.an || {}); an.regNom = e && e.target ? e.target.value : e; app.setState({ an: an }); };
    return {
      on: on && logged, sqlMissing: D.sqlMissing, sqlTxt: msgErr({ message: 'does not exist' }), isAdmin: s.role === 'admin',
      invit: inv, hasInvit: inv.length > 0, nInvit: String(inv.filter(function (x) { return x.demande; }).length), hasDemandes: inv.some(function (x) { return x.demande; }),
      reg: {
        visible: R.visible !== false, cache: R.visible === false,
        direct: R.ajout === 'direct', demande: R.ajout !== 'direct',
        clsVisible: R.visible !== false ? 'is-on' : '', clsCache: R.visible === false ? 'is-on' : '',
        clsDirect: R.ajout === 'direct' ? 'is-on' : '', clsDemande: R.ajout !== 'direct' ? 'is-on' : '',
        pVisible: R.visible !== false ? 'true' : 'false', pCache: R.visible === false ? 'true' : 'false', pDirect: R.ajout === 'direct' ? 'true' : 'false', pDemande: R.ajout !== 'direct' ? 'true' : 'false',
        montrer: function () { enregistrer(app, { visible: true }); }, cacher: function () { enregistrer(app, { visible: false }); },
        choisirDirect: function () { enregistrer(app, { ajout: 'direct' }); }, choisirDemande: function () { enregistrer(app, { ajout: 'demande' }); },
        nom: nomVal, onNom: setRegNom, age: !!R.plus_de_15_ans, onAge: function (e) { enregistrer(app, { plus_de_15_ans: !!(e && e.target ? e.target.checked : e) }); },
        enregistrerNom: function () { var an = Object.assign({}, s.an || {}); delete an.regNom; app.setState({ an: an }); enregistrer(app, { nom: nomVal }); },
        aProfil: aProfil, sansProfil: !aProfil, pseudoEnPlus: aProfil && !!String(nomVal || '').trim() && String(nomVal).trim() !== DC.profil.pseudo, pseudo: DC.profil ? DC.profil.pseudo : '',
        apercu: (String(nomVal || '').trim() || (DC.profil ? DC.profil.pseudo : '')) || 'Votre nom'
      },
      fiche: fiche(app, ctx || {})
    };
  }

  return { vals: vals, finder: finder, global: global, attente: attente, chercher: chercherP, inviterVestiaire: inviterVestiaire, inviterGroupe: inviterGroupe, contacter: contacter, norm: norm, trouve: trouve, msgErr: msgErr, _D: D };
})();
