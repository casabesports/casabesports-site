/* Casa Besports — Messagerie de l'admin : « Écrire à tous les abonnés » et modèles d'e-mails classés par thème.
 * Branché dans js/admin.js (viewMessagerie, viewCompose). Envoi par la fonction Supabase « envoyer-email-groupe »,
 * tables dans supabase/envois-groupes.sql. Guide : docs/ENVOI-GROUPE.md.
 * Les passages [entre crochets] sont à compléter avant l'envoi ; {prenom} est remplacé par le prénom de chaque abonné.
 */
(function () {
  'use strict';
  var SIGN = '\n\nÀ très vite,\nKader Allou\nCasa Besports · BE+';

  // ---------- Modèles fournis avec le site, par thème ----------
  var THEMES = [
    { id: 'bienvenue', nom: 'Bienvenue et compte', ico: '👋' },
    { id: 'abonnement', nom: 'Abonnement BE+', ico: '⭐' },
    { id: 'actus', nom: 'Actualités et Gazette', ico: '📰' },
    { id: 'matchs', nom: 'Matchs et résultats', ico: '🏟' },
    { id: 'evenements', nom: 'Événements', ico: '📅' },
    { id: 'partenaires', nom: 'Partenaires et offres', ico: '🤝' },
    { id: 'boutique', nom: 'Boutique', ico: '🛍' },
    { id: 'site', nom: 'Vie du site et de l’appli', ico: '📱' },
    { id: 'voeux', nom: 'Vœux et remerciements', ico: '✨' },
    { id: 'perso', nom: 'Mes modèles', ico: '✎' }
  ];
  var MODELES = [
    { theme: 'bienvenue', titre: 'Bienvenue sur BE+', sujet: 'Bienvenue sur BE+, {prenom} !', texte: 'Bonjour {prenom},\n\nMerci d’avoir rejoint Casa Besports. BE+, c’est le sport du Cotentin et de la Manche raconté au plus près : les résultats de vos clubs, les actualités, les vidéos, la Gazette et le Vestiaire.\n\nPour bien commencer :\n• suivez vos clubs dans « Clubs » pour retrouver leurs résultats en premier ;\n• installez l’application sur votre téléphone (bouton « Télécharger l’application » en bas du site) ;\n• activez les notifications pour ne rien manquer.\n\nUne question ? Répondez simplement à cet e-mail.' + SIGN },
    { theme: 'bienvenue', titre: 'Compléter son profil', sujet: '{prenom}, complétez votre profil BE+', texte: 'Bonjour {prenom},\n\nVotre compte Casa Besports est actif. Il ne manque que quelques informations pour que BE+ vous montre d’abord ce qui vous intéresse : vos clubs, vos disciplines, votre ville.\n\nÇa prend une minute : ouvrez « Mon espace » puis « Profil ».\n\nhttps://casabesports.pages.dev/#/account' + SIGN },
    { theme: 'bienvenue', titre: 'On ne vous a pas vu depuis un moment', sujet: 'Il s’est passé des choses sur BE+', texte: 'Bonjour {prenom},\n\nCela fait un moment que vous n’êtes pas passé sur BE+. Depuis votre dernière visite : [les 2 ou 3 nouveautés ou temps forts à citer].\n\nTout est à retrouver ici : https://casabesports.pages.dev' + SIGN },
    { theme: 'abonnement', titre: 'Découvrir l’abonnement BE+', sujet: 'Passez à BE+ : tout le sport local, sans limite', texte: 'Bonjour {prenom},\n\nAvec l’abonnement BE+, vous accédez à [les avantages de la formule, à reprendre de la page Offres].\n\nPrix : [prix et période].\n\nToutes les formules : https://casabesports.pages.dev/abonnements' + SIGN },
    { theme: 'abonnement', titre: 'Merci pour votre abonnement', sujet: 'Merci, {prenom} : vous êtes abonné BE+', texte: 'Bonjour {prenom},\n\nMerci pour votre abonnement BE+. Il soutient directement un média sportif local et indépendant.\n\nVotre carte membre est dans « Mon espace ». Vous pouvez gérer votre abonnement (moyen de paiement, factures, résiliation) au même endroit.' + SIGN },
    { theme: 'abonnement', titre: 'Votre abonnement arrive à échéance', sujet: 'Votre abonnement BE+ se termine bientôt', texte: 'Bonjour {prenom},\n\nVotre abonnement BE+ arrive à échéance le [date]. Pour continuer à profiter de [avantages principaux], il suffit de le renouveler depuis « Mon espace » › « Abonnement ».\n\nMerci de votre fidélité.' + SIGN },
    { theme: 'actus', titre: 'La Gazette du mois est en ligne', sujet: 'La Gazette du Cotentin de [mois] est en ligne', texte: 'Bonjour {prenom},\n\nLe numéro de [mois] de la Gazette du Cotentin est disponible : 31 pages de sport local, de portraits et de coulisses.\n\nAu sommaire : [3 sujets phares].\n\nÀ lire sur BE+ : https://casabesports.pages.dev' + SIGN },
    { theme: 'actus', titre: 'Nouvel article à la une', sujet: '[Titre de l’article]', texte: 'Bonjour {prenom},\n\n[Deux ou trois phrases qui donnent envie de lire l’article.]\n\nL’article complet : [lien de l’article]' + SIGN },
    { theme: 'actus', titre: 'Le récap du lundi', sujet: 'Le récap du week-end sportif', texte: 'Bonjour {prenom},\n\nCe qu’il fallait retenir du week-end :\n• [résultat ou fait marquant 1]\n• [résultat ou fait marquant 2]\n• [résultat ou fait marquant 3]\n\nTous les scores et classements : https://casabesports.pages.dev/le-terrain' + SIGN },
    { theme: 'matchs', titre: 'Le programme du week-end', sujet: 'Le programme du week-end sur BE+', texte: 'Bonjour {prenom},\n\nCe week-end dans le Cotentin et la Manche :\n• [match, lieu, heure]\n• [match, lieu, heure]\n• [match, lieu, heure]\n\nLe calendrier complet est sur Le Terrain : https://casabesports.pages.dev/le-terrain' + SIGN },
    { theme: 'matchs', titre: 'Match en direct', sujet: 'En direct sur BE+ : [équipe A] – [équipe B]', texte: 'Bonjour {prenom},\n\nLe match [équipe A] – [équipe B] est retransmis en direct sur BE+ le [date] à [heure].\n\nRendez-vous dans « Vidéos » › Le Direct BE+ : https://casabesports.pages.dev/videos' + SIGN },
    { theme: 'matchs', titre: 'Fin de saison', sujet: 'Le bilan de la saison sur BE+', texte: 'Bonjour {prenom},\n\nLa saison se termine. Montées, titres, belles histoires : [2 ou 3 faits marquants].\n\nMerci d’avoir suivi vos clubs avec nous toute l’année.' + SIGN },
    { theme: 'evenements', titre: 'Invitation à un événement', sujet: 'Invitation : [nom de l’événement]', texte: 'Bonjour {prenom},\n\nCasa Besports vous invite à [nom de l’événement], le [date] à [heure], à [lieu].\n\nAu programme : [programme].\n\nPour vous inscrire, répondez simplement à cet e-mail.' + SIGN },
    { theme: 'evenements', titre: 'Rappel la veille', sujet: 'C’est demain : [nom de l’événement]', texte: 'Bonjour {prenom},\n\nPetit rappel : [nom de l’événement] a lieu demain, [date] à [heure], à [lieu].\n\nÀ demain !' + SIGN },
    { theme: 'evenements', titre: 'Merci d’être venu', sujet: 'Merci pour [nom de l’événement]', texte: 'Bonjour {prenom},\n\nMerci d’avoir été là à [nom de l’événement]. [Une phrase sur le moment fort.]\n\nLes photos sont à retrouver ici : [lien]' + SIGN },
    { theme: 'partenaires', titre: 'Nouveau partenaire', sujet: 'Bienvenue à [nom du partenaire] chez BE+', texte: 'Bonjour {prenom},\n\n[Nom du partenaire] rejoint les partenaires de Casa Besports. [Une phrase de présentation : activité, ville.]\n\nSa fiche et ses offres : https://casabesports.pages.dev/partenaires' + SIGN },
    { theme: 'partenaires', titre: 'Offre réservée aux abonnés', sujet: 'Offre abonnés BE+ chez [nom du partenaire]', texte: 'Bonjour {prenom},\n\nAvec votre compte BE+, profitez de [l’offre] chez [nom du partenaire], [adresse], jusqu’au [date].\n\nComment en profiter : [présenter la carte membre, code…].\n\nOffre validée avec [nom du partenaire].' + SIGN },
    { theme: 'boutique', titre: 'Nouvelle collection', sujet: 'Nouveau dans la boutique Casa × Cherwood', texte: 'Bonjour {prenom},\n\nDe nouvelles pièces arrivent dans la boutique : [articles].\n\nÀ découvrir ici : https://casabesports.pages.dev/boutique' + SIGN },
    { theme: 'boutique', titre: 'Idées cadeaux', sujet: 'Des idées cadeaux pour les passionnés de sport', texte: 'Bonjour {prenom},\n\nVous cherchez un cadeau pour un passionné de sport local ? [Articles ou abonnement BE+ à offrir.]\n\nLa boutique : https://casabesports.pages.dev/boutique' + SIGN },
    { theme: 'site', titre: 'Nouveauté sur l’appli', sujet: 'Nouveau sur BE+ : [nom de la nouveauté]', texte: 'Bonjour {prenom},\n\nUne nouveauté vient d’arriver sur BE+ : [nom]. [Ce qu’elle permet, en deux phrases.]\n\nPour l’essayer : [où la trouver dans l’appli].' + SIGN },
    { theme: 'site', titre: 'Maintenance prévue', sujet: 'Courte interruption du site le [date]', texte: 'Bonjour {prenom},\n\nLe site et l’application BE+ seront indisponibles le [date] de [heure] à [heure] pour une mise à jour.\n\nMerci de votre compréhension.' + SIGN },
    { theme: 'site', titre: 'Installer l’application', sujet: 'BE+ sur votre téléphone, en un geste', texte: 'Bonjour {prenom},\n\nBE+ s’installe sur votre téléphone comme une application, sans passer par un store :\n• iPhone : ouvrez le site dans Safari, touchez « Partager » puis « Sur l’écran d’accueil » ;\n• Android : ouvrez le site dans Chrome et touchez « Installer l’application ».\n\nhttps://casabesports.pages.dev' + SIGN },
    { theme: 'voeux', titre: 'Joyeuses fêtes', sujet: 'Joyeuses fêtes de la part de Casa Besports', texte: 'Bonjour {prenom},\n\nToute l’équipe de Casa Besports vous souhaite de très belles fêtes de fin d’année.\n\nMerci d’avoir fait vivre le sport local avec nous cette année.' + SIGN },
    { theme: 'voeux', titre: 'Bonne année', sujet: 'Bonne année sportive, {prenom} !', texte: 'Bonjour {prenom},\n\nBelle et heureuse année à vous et à vos proches. Que l’année vous apporte de beaux matchs, de belles victoires et de belles histoires.\n\n[Une phrase sur ce qui arrive sur BE+ cette année.]' + SIGN },
    { theme: 'voeux', titre: 'Merci à la communauté', sujet: 'Merci à vous, {prenom}', texte: 'Bonjour {prenom},\n\n[Le cap franchi ou l’occasion.] Rien de tout cela ne serait possible sans vous.\n\nMerci de lire, de partager et de faire vivre BE+.' + SIGN }
  ];

  // Les liens suivent l'adresse réelle du site (casabesports.fr une fois le domaine branché)
  var SITE = /^https:\/\//.test(location.origin) ? location.origin : 'https://casabesports.pages.dev';
  MODELES.forEach(function (m) { m.texte = m.texte.split('https://casabesports.pages.dev').join(SITE); });

  var AUDIENCES = [
    ['tous', 'Tous les abonnés'],
    ['be', 'Abonnés BE+ payants'],
    ['gratuits', 'Comptes gratuits'],
    ['equipe', 'L’équipe (rédaction, correspondants…)'],
    ['correspondants', 'Correspondants de club']
  ];
  var ACTIFS = ['active', 'trialing'];
  var MAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  var LIMITE_BREVO = 300;

  // Même règle que le serveur (supabase/functions/envoyer-email-groupe)
  function garder(u, aud) {
    var paye = !!u.formule && ACTIFS.indexOf(String(u.statut_abonnement)) >= 0;
    if (aud === 'be') return paye;
    if (aud === 'gratuits') return !paye;
    if (aud === 'equipe') return !!u.etiquette;
    if (aud === 'correspondants') return u.etiquette === 'correspondant';
    return true;
  }
  function prenomDe(nom) { return String(nom || '').trim().split(/\s+/)[0] || ''; }
  function personnaliser(t, u) {
    var p = prenomDe(u && u.nom);
    return String(t || '').replace(/ ?\{prenom\}/g, p ? ' ' + p : '').replace(/\{nom\}/g, String((u && u.nom) || '').trim()).replace(/\{email\}/g, (u && u.email) || '');
  }
  function aCompleter(s) { var m = String(s || '').match(/\[[^\]\n]{1,80}\]/g); return m || []; }

  var G = { aud: 'tous', sujet: '', texte: '', subs: null, exclus: [], hist: [], perso: [], sql: true, err: '', busy: false, res: null, ex: '', theme: 'bienvenue', nouveauTitre: '', nouveauTheme: 'perso' };

  function tous() {
    return MODELES.concat(G.perso.map(function (m) { return { id: m.id, theme: m.theme || 'perso', titre: m.titre, sujet: m.sujet, texte: m.texte, perso: true }; }));
  }
  function destinataires() {
    if (!G.subs) return [];
    var non = {}; G.exclus.forEach(function (x) { non[x.email] = 1; });
    var vus = {};
    return G.subs.filter(function (u) {
      var m = String(u.email || '').toLowerCase();
      if (!u.email_confirme || !MAIL.test(m) || non[m] || vus[m] || !garder(u, G.aud)) return false;
      vus[m] = 1; return true;
    });
  }

  function charger(X) {
    G.err = '';
    X.db(function (c) { return c.rpc('liste_abonnes'); }).then(function (d) { G.subs = d || []; X.render(); }, function (e) { G.subs = []; G.err = (e && e.message) || 'Liste des abonnés illisible'; X.render(); });
    X.db(function (c) { return c.from('emails_exclus').select('*').order('ajoute_le', { ascending: false }); }).then(function (d) { G.exclus = d || []; G.sql = true; X.render(); }, function () { G.sql = false; X.render(); });
    X.db(function (c) { return c.from('envois_groupes').select('*').order('envoye_le', { ascending: false }).limit(8); }).then(function (d) { G.hist = d || []; X.render(); }, function () {});
    chargerPerso(X);
  }
  function chargerPerso(X) {
    return X.db(function (c) { return c.from('modeles_emails').select('*').order('cree_le', { ascending: false }); }).then(function (d) { G.perso = d || []; X.render(); }, function () {});
  }

  // Liste déroulante « Modèle » classée par thème (utilisée aussi dans « Nouveau message »)
  function choixModele(X, onPick) {
    var L = tous();
    return X.E('select', { class: 'cba-in', 'aria-label': 'Choisir un modèle', onchange: function (e) { var i = +e.target.value; if (e.target.value !== '' && L[i]) onPick(L[i]); e.target.value = ''; } },
      X.E('option', { value: '' }, '📑 Partir d’un modèle…'),
      THEMES.map(function (t) {
        var items = []; L.forEach(function (m, i) { if (m.theme === t.id) items.push(X.E('option', { value: String(i) }, m.titre)); });
        return items.length ? X.E('optgroup', { label: t.ico + ' ' + t.nom }, items) : null;
      }));
  }

  function enregistrerModele(X, sujet, texte) {
    var titre = (G.nouveauTitre || sujet || '').trim();
    if (!titre) { X.toast('Donnez un nom au modèle', true); return; }
    X.db(function (c) { return c.from('modeles_emails').insert({ theme: G.nouveauTheme || 'perso', titre: titre.slice(0, 120), sujet: sujet, texte: texte }); })
      .then(function () { G.nouveauTitre = ''; X.toast('Modèle enregistré dans « ' + nomTheme(G.nouveauTheme) + ' »'); chargerPerso(X); }, function (e) { X.toast(G.sql ? ((e && e.message) || 'Erreur') : 'Lancez d’abord supabase/envois-groupes.sql (voir Aide)', true); });
  }
  function nomTheme(id) { var t = THEMES.filter(function (x) { return x.id === id; })[0]; return t ? t.nom : id; }
  function blocEnregistrer(X, sujet, texte) {
    var E = X.E;
    return E('details', { class: 'cba-card', style: 'margin-top:.8rem;padding:.7rem 1rem' },
      E('summary', { style: 'cursor:pointer;font-weight:600' }, 'Enregistrer ce texte comme modèle'),
      E('div', { class: 'cba-row', style: 'margin-top:.6rem' },
        E('input', { class: 'cba-in', placeholder: 'Nom du modèle', value: G.nouveauTitre, style: 'flex:2 1 200px', oninput: function (e) { G.nouveauTitre = e.target.value; } }),
        E('select', { class: 'cba-in', style: 'flex:1 1 160px', onchange: function (e) { G.nouveauTheme = e.target.value; } }, THEMES.map(function (t) { return E('option', { value: t.id, selected: t.id === G.nouveauTheme || null }, t.nom); })),
        E('button', { type: 'button', class: 'cba-btn', onclick: function () { enregistrerModele(X, sujet(), texte()); } }, 'Enregistrer')));
  }

  // ---------- Panneau « Écrire à tous les abonnés » ----------
  function vueGroupe(X) {
    var E = X.E, dest = destinataires(), n = dest.length, manque = aCompleter(G.sujet + '\n' + G.texte);
    var ex = dest[0] || { nom: 'Camille Martin', email: 'exemple@exemple.fr' };
    var appel = function (action) {
      if (!G.sujet.trim() || !G.texte.trim()) { X.toast('Écrivez un objet et un message', true); return; }
      if (action === 'envoyer') {
        if (!n) { X.toast('Aucun destinataire dans ce groupe', true); return; }
        if (manque.length && !confirm('Il reste ' + manque.length + ' passage(s) à compléter, par exemple ' + manque[0] + '. Envoyer quand même ?')) return;
        if (!confirm('Envoyer cet e-mail à ' + n + ' abonné' + (n > 1 ? 's' : '') + ' (' + AUDIENCES.filter(function (a) { return a[0] === G.aud; })[0][1] + ') ?\n\nObjet : ' + G.sujet + '\n\nUne fois parti, un e-mail ne peut pas être rappelé.')) return;
      }
      G.busy = action; G.res = null; X.render();
      X.A.appel('envoyer-email-groupe', { action: action, audience: G.aud, sujet: G.sujet, texte: G.texte, confirmation: n }).then(function (r) {
        G.busy = false;
        if (action === 'essai') { X.toast('Essai envoyé à ' + (r && r.a ? r.a : 'votre adresse')); }
        else { G.res = r || {}; X.toast((r.envoyes || 0) + ' e-mail' + ((r.envoyes || 0) > 1 ? 's' : '') + ' envoyé' + ((r.envoyes || 0) > 1 ? 's' : '')); if (X.apres) X.apres(); }
        charger(X);
      }, function (e) {
        G.busy = false; G.res = { erreur: e && e.pasActive ? 'L’envoi groupé n’est pas encore activé : lancez supabase/envois-groupes.sql puis déployez la fonction « envoyer-email-groupe » (Aide › Messagerie).' : (e && e.message) || 'Erreur' }; X.render();
      });
    };
    return E('div', { class: 'cba-card' },
      E('div', { class: 'cba-row', style: 'justify-content:space-between;align-items:center' },
        E('strong', { style: 'font-size:1.15rem' }, '📣 Écrire à tous les abonnés'),
        E('button', { type: 'button', class: 'cba-btn sm', onclick: X.fermer }, 'Fermer')),
      E('p', { class: 'cba-sub', style: 'font-size:14px;margin:.3rem 0 .6rem' }, 'Chaque abonné reçoit son propre e-mail (il ne voit pas les autres adresses). Seuls les comptes à l’adresse confirmée sont comptés. Rien ne part sans votre confirmation.'),
      E('label', { class: 'cba-lbl' }, 'Destinataires'),
      E('div', { class: 'cba-row cba-ab-f' }, AUDIENCES.map(function (a) {
        var k = G.subs ? (function () { var s = G.aud; G.aud = a[0]; var c = destinataires().length; G.aud = s; return c; })() : null;
        return E('button', { type: 'button', class: 'cba-chip', 'aria-pressed': String(G.aud === a[0]), onclick: function () { G.aud = a[0]; X.render(); } }, a[1] + (k != null ? ' · ' + k : ''));
      })),
      G.err ? E('div', { class: 'cba-note', style: 'margin-top:.5rem' }, 'Liste des abonnés illisible : ' + G.err) : null,
      !G.subs ? E('p', { style: 'color:var(--muted)' }, 'Comptage des abonnés…') : null,
      n > LIMITE_BREVO ? E('div', { class: 'cba-note', style: 'margin-top:.5rem' }, 'Attention : la formule gratuite de Brevo envoie 300 e-mails par jour au plus. Au-delà, les envois sont refusés. Vérifiez votre forfait Brevo ou choisissez un groupe plus petit.') : null,
      E('label', { class: 'cba-lbl' }, 'Modèle'), choixModele(X, function (m) {
        if ((G.sujet || G.texte) && !confirm('Remplacer l’objet et le message actuels par le modèle « ' + m.titre + ' » ?')) return;
        G.sujet = m.sujet; G.texte = m.texte; X.render();
      }),
      E('label', { class: 'cba-lbl' }, 'Objet'), E('input', { class: 'cba-in', value: G.sujet, oninput: function (e) { G.sujet = e.target.value; } }),
      E('label', { class: 'cba-lbl' }, 'Message'), E('textarea', { class: 'cba-in', style: 'min-height:260px', value: G.texte, oninput: function (e) { G.texte = e.target.value; }, onchange: function () { X.render(); } }),
      E('p', { style: 'color:var(--muted);font-size:13px;margin:.3rem 0 0' }, '{prenom} est remplacé par le prénom de chaque abonné (ou retiré s’il n’est pas connu). Complétez les passages [entre crochets]. Une ligne pour se désinscrire (« répondez STOP ») est ajoutée en bas automatiquement.'),
      manque.length ? E('div', { class: 'cba-note', style: 'margin-top:.5rem' }, 'À compléter avant l’envoi : ' + manque.slice(0, 6).join(', ') + (manque.length > 6 ? '…' : '')) : null,
      E('details', { style: 'margin-top:.7rem' }, E('summary', { style: 'cursor:pointer' }, 'Aperçu pour ' + (ex.nom || ex.email)),
        E('div', { class: 'cba-msg', style: 'margin-top:.5rem' }, E('strong', {}, personnaliser(G.sujet, ex)), '\n\n' + personnaliser(G.texte, ex) + '\n\n—\nVous recevez cet e-mail parce que vous avez un compte Casa Besports. Pour ne plus recevoir ces envois, répondez simplement « STOP » à ce message.')),
      E('div', { class: 'cba-row', style: 'margin-top:.8rem' },
        E('button', { type: 'button', class: 'cba-btn', disabled: G.busy || null, onclick: function () { appel('essai'); } }, G.busy === 'essai' ? 'Envoi de l’essai…' : 'M’envoyer un essai'),
        E('button', { type: 'button', class: 'cba-btn pri', disabled: G.busy || !n || null, onclick: function () { appel('envoyer'); } }, G.busy === 'envoyer' ? 'Envoi en cours… (ne fermez pas)' : 'Envoyer à ' + n + ' abonné' + (n > 1 ? 's' : ''))),
      G.res ? E('div', { class: 'cba-note', style: 'margin-top:.8rem' }, G.res.erreur ? G.res.erreur : [(G.res.envoyes || 0) + ' e-mail(s) envoyé(s).', G.res.echecs ? ' ' + G.res.echecs + ' échec(s) : ' + (G.res.erreurs || []).join(' ; ') : '']) : null,
      blocEnregistrer(X, function () { return G.sujet; }, function () { return G.texte; }),
      vueExclus(X),
      G.hist.length ? E('div', { style: 'margin-top:1rem' }, E('strong', {}, 'Derniers envois'),
        E('ul', { style: 'margin:.4rem 0 0;padding-left:1.1rem;font-size:14px' }, G.hist.map(function (h) {
          return E('li', {}, new Date(h.envoye_le).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) + ' · ' + (h.essai ? 'essai' : (AUDIENCES.filter(function (a) { return a[0] === h.audience; })[0] || [0, h.audience])[1] + ' · ' + h.nb_envoyes + ' envoyé(s)' + (h.nb_echecs ? ', ' + h.nb_echecs + ' échec(s)' : '')) + ' · « ' + h.sujet + ' »');
        }))) : null);
  }

  function vueExclus(X) {
    var E = X.E;
    var ajouter = function () {
      var m = String(G.ex || '').trim().toLowerCase();
      if (!MAIL.test(m)) { X.toast('Adresse e-mail invalide', true); return; }
      X.db(function (c) { return c.from('emails_exclus').upsert({ email: m, motif: 'Ajout manuel' }, { onConflict: 'email' }); }).then(function () { G.ex = ''; X.toast(m + ' ne recevra plus les envois groupés'); charger(X); }, function (e) { X.toast(G.sql ? ((e && e.message) || 'Erreur') : 'Lancez d’abord supabase/envois-groupes.sql (voir Aide)', true); });
    };
    return E('details', { class: 'cba-card', style: 'margin-top:.8rem;padding:.7rem 1rem' },
      E('summary', { style: 'cursor:pointer;font-weight:600' }, 'Ne plus écrire à… (' + G.exclus.length + ')'),
      E('p', { class: 'cba-sub', style: 'font-size:14px;margin:.4rem 0' }, 'Quand quelqu’un répond « STOP » ou demande à ne plus recevoir vos e-mails, ajoutez son adresse ici : elle est retirée de tous les envois groupés (obligation légale).'),
      E('div', { class: 'cba-row' },
        E('input', { class: 'cba-in', type: 'email', placeholder: 'adresse@exemple.fr', value: G.ex, style: 'flex:2 1 200px', oninput: function (e) { G.ex = e.target.value; } }),
        E('button', { type: 'button', class: 'cba-btn', onclick: ajouter }, 'Ajouter')),
      G.exclus.length ? E('ul', { style: 'margin:.5rem 0 0;padding-left:1.1rem;font-size:14px' }, G.exclus.map(function (x) {
        return E('li', {}, x.email + ' ', E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { if (!confirm('Écrire de nouveau à ' + x.email + ' ?')) return; X.db(function (c) { return c.from('emails_exclus').delete().eq('email', x.email); }).then(function () { charger(X); }, X.err); } }, 'Retirer'));
      })) : null);
  }

  // ---------- Panneau « Modèles » : bibliothèque par thème ----------
  function vueModeles(X) {
    var E = X.E, L = tous().filter(function (m) { return m.theme === G.theme; });
    return E('div', { class: 'cba-card' },
      E('div', { class: 'cba-row', style: 'justify-content:space-between;align-items:center' },
        E('strong', { style: 'font-size:1.15rem' }, '📑 Modèles d’e-mails'),
        E('button', { type: 'button', class: 'cba-btn sm', onclick: X.fermer }, 'Fermer')),
      E('p', { class: 'cba-sub', style: 'font-size:14px;margin:.3rem 0 .6rem' }, 'Des e-mails prêts à l’emploi, classés par thème. Choisissez-en un pour l’envoyer à une personne ou à tous les abonnés ; vous pouvez le modifier avant l’envoi.'),
      E('div', { class: 'cba-row cba-ab-f', style: 'margin-bottom:.7rem' }, THEMES.map(function (t) {
        var k = tous().filter(function (m) { return m.theme === t.id; }).length;
        return E('button', { type: 'button', class: 'cba-chip', 'aria-pressed': String(G.theme === t.id), onclick: function () { G.theme = t.id; X.render(); } }, t.ico + ' ' + t.nom + ' · ' + k);
      })),
      L.length ? L.map(function (m) {
        return E('details', { class: 'cba-card', style: 'margin-top:.5rem;padding:.7rem 1rem' },
          E('summary', { style: 'cursor:pointer' }, E('strong', {}, m.titre), E('span', { style: 'color:var(--muted);font-size:13px' }, ' · ' + m.sujet)),
          E('div', { class: 'cba-msg', style: 'margin-top:.5rem' }, m.texte),
          E('div', { class: 'cba-row', style: 'margin-top:.5rem' },
            E('button', { type: 'button', class: 'cba-btn pri sm', onclick: function () { G.sujet = m.sujet; G.texte = m.texte; X.groupe(); } }, 'Envoyer à tous les abonnés'),
            E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { X.ecrire(m.sujet, m.texte); } }, 'Écrire à une personne'),
            m.perso ? E('button', { type: 'button', class: 'cba-btn sm dan', onclick: function () { if (!confirm('Supprimer le modèle « ' + m.titre + ' » ?')) return; X.db(function (c) { return c.from('modeles_emails').delete().eq('id', m.id); }).then(function () { chargerPerso(X); X.toast('Modèle supprimé'); }, X.err); } }, 'Supprimer') : null));
      }) : E('p', { style: 'color:var(--muted)' }, G.theme === 'perso' ? 'Aucun modèle à vous pour l’instant. Écrivez un message puis « Enregistrer ce texte comme modèle ».' : 'Aucun modèle dans ce thème.'));
  }

  window.CasaEnvoiGroupe = {
    THEMES: THEMES, MODELES: MODELES, garder: garder, personnaliser: personnaliser,
    charger: charger, chargerPerso: chargerPerso, choixModele: choixModele, vueGroupe: vueGroupe, vueModeles: vueModeles, blocEnregistrer: blocEnregistrer,
    preparer: function (sujet, texte) { G.sujet = sujet || ''; G.texte = texte || ''; }
  };
})();
