/*!
 * BE+ International · Transfer Desk (décembre 2026)
 * Espace strictement réservé aux affaires et échanges avec les partenaires internationaux dans le cadre des transferts
 * de joueurs et de dirigeants. En anglais d'office ; bouton FR / EN en haut à droite (choix gardé sur l'appareil).
 *   Pipeline (tableau de bord + colonnes par étape) · Deals (dossiers) · Payments (échéancier) · Partners (annuaire)
 *   · Compliance (règles) · My access (ma fiche partenaire).
 *   Un dossier suit l'athlète ou le dirigeant de la mise en contact à la signature, puis jusqu'à l'encaissement
 *   des primes, indemnités et commissions dues.
 * Accès : compte connecté + demande d'accès validée par l'admin (Écosystème BE+ › International), module « international »
 *   en Expérimentation ou Disponible. En « Projet » : administrateur seul. Tout est vérifié par la base (RLS).
 * Base : supabase/international.sql (après supabase/ecosysteme.sql). Guide : docs/INTERNATIONAL.md
 * Ce fichier ne contient aucune clé.
 */
var CasaIntl = (typeof window !== 'undefined' && window.CasaIntl) || (function () {
  'use strict';

  // ---------------------------------------------------------------- textes (anglais d'office, français au choix)
  var TX = {
    brand: ['BE+ International', 'BE+ International'], desk: ['Transfer Desk', 'Transfer Desk'],
    kicker: ['Private business area · international partners', 'Espace d’affaires privé · partenaires internationaux'],
    close: ['Close', 'Fermer'], langBtn: ['FR', 'EN'], langAria: ['Passer en français', 'Switch to English'],
    loading: ['Loading…', 'Chargement…'], save: ['Save', 'Enregistrer'], cancel: ['Cancel', 'Annuler'], add: ['Add', 'Ajouter'], remove: ['Remove', 'Retirer'], edit: ['Edit', 'Modifier'], open: ['Open', 'Ouvrir'],
    tabs: { pipe: ['Pipeline', 'Pipeline'], deals: ['Deals', 'Dossiers'], pay: ['Payments', 'Paiements'], partners: ['Partners', 'Partenaires'], rules: ['Compliance', 'Conformité'], me: ['My access', 'Mon accès'] },
    loginT: ['Sign in to continue', 'Connectez-vous pour continuer'], loginS: ['The Transfer Desk is reserved to approved international partners. A BE+ account is required.', 'Le Transfer Desk est réservé aux partenaires internationaux validés. Un compte BE+ est nécessaire.'], login: ['Sign in', 'Se connecter'],
    closedT: ['The Transfer Desk is not open yet', 'Le Transfer Desk n’est pas encore ouvert'], closedS: ['Your access is approved. You will be notified as soon as the desk opens.', 'Votre accès est validé. Vous serez prévenu dès l’ouverture.'],
    reqT: ['Request access', 'Demander un accès'], reqS: ['Strictly reserved to clubs, licensed agents, federations, academies and advisers working on international transfers. Each request is checked by Casa Besports.', 'Strictement réservé aux clubs, agents licenciés, fédérations, académies et conseils qui travaillent sur des transferts internationaux. Chaque demande est vérifiée par Casa Besports.'],
    reqSend: ['Send my request', 'Envoyer ma demande'], reqOk: ['Request sent. We will check it and get back to you.', 'Demande envoyée. Nous la vérifions et revenons vers vous.'],
    pendT: ['Your request is being reviewed', 'Votre demande est en cours de vérification'], pendS: ['Casa Besports checks every organisation and licence before opening access. You can still update your details below.', 'Casa Besports vérifie chaque organisation et chaque licence avant d’ouvrir l’accès. Vous pouvez encore compléter vos informations ci-dessous.'],
    refT: ['Request not accepted', 'Demande non retenue'], refS: ['Update your organisation details to send a new request.', 'Modifiez les informations de votre organisation pour envoyer une nouvelle demande.'],
    susT: ['Access suspended', 'Accès suspendu'], susS: ['Please contact Casa Besports.', 'Merci de contacter Casa Besports.'],
    sqlT: ['One-time setup', 'Une étape à faire une seule fois'], sqlS: ['The Transfer Desk needs its database.', 'Le Transfer Desk a besoin de sa base de données.'],
    sql1: ['Open supabase.com, then the Casa Besports project, then “SQL Editor” › “New query”.', 'Ouvrez supabase.com, puis le projet Casa Besports, puis « SQL Editor » › « New query ».'],
    sql2: ['Paste the whole file supabase/international.sql from GitHub, then “Run”. “Success” appears.', 'Collez tout le fichier supabase/international.sql du dépôt GitHub, puis « Run ». Le message « Success » s’affiche.'],
    sql3: ['Come back and reopen the Transfer Desk.', 'Revenez ici et rouvrez le Transfer Desk.'],
    k_open: ['Open deals', 'Dossiers ouverts'], k_signed: ['Signed', 'Signés'], k_due: ['Still to collect', 'Reste à encaisser'], k_paid: ['Collected', 'Encaissé'], k_late: ['Overdue lines', 'Lignes en retard'],
    newDeal: ['New deal', 'Nouveau dossier'], noDeal: ['No deal yet. Open the first one: player, coach or executive.', 'Aucun dossier pour l’instant. Ouvrez le premier : joueur, entraîneur ou dirigeant.'],
    search: ['Search', 'Rechercher'], allStages: ['All stages', 'Toutes les étapes'], allStatus: ['All statuses', 'Tous les statuts'], onlyLate: ['Overdue only', 'En retard seulement'],
    subject: ['Athlete or executive', 'Athlète ou dirigeant'], name: ['Full name', 'Nom complet'], nationality: ['Nationality', 'Nationalité'], birth: ['Date of birth', 'Date de naissance'], position: ['Position or role', 'Poste ou fonction'],
    discipline: ['Sport', 'Discipline'], from: ['From (club)', 'Club d’origine'], fromC: ['Country of origin', 'Pays d’origine'], to: ['To (club)', 'Club d’arrivée'], toC: ['Destination country', 'Pays d’arrivée'],
    operation: ['Operation', 'Opération'], currency: ['Currency', 'Devise'], fee: ['Transfer fee', 'Indemnité de transfert'], contract: ['Contract length', 'Durée du contrat'], notes: ['Private notes', 'Notes privées'],
    agentH: ['Mandate and agent', 'Mandat et agent'], agentName: ['Agent', 'Agent'], agentLic: ['Licence number', 'Numéro de licence'], agentAuth: ['Licensing body (FIFA, federation…)', 'Autorité (FIFA, fédération…)'], agentParty: ['Party represented', 'Partie représentée'],
    stageH: ['From first contact to signature and collection', 'De la mise en contact à la signature et à l’encaissement'], next: ['Next stage', 'Étape suivante'], back: ['Previous stage', 'Étape précédente'], abandon: ['Mark as abandoned', 'Marquer abandonné'], reopen: ['Reopen', 'Rouvrir'],
    compH: ['Compliance checklist', 'Liste de conformité'], partiesH: ['Parties on this deal', 'Parties du dossier'], payH: ['Payment schedule: fees, bonuses and commissions', 'Échéancier : indemnités, primes et commissions'], actH: ['Activity', 'Fil d’activité'],
    addParty: ['Invite a partner', 'Inviter un partenaire'], canWrite: ['Can edit', 'Peut modifier'], readOnly: ['Read only', 'Lecture seule'], me: ['you', 'vous'],
    nature: ['Type', 'Nature'], label: ['Label', 'Libellé'], debtor: ['Payer', 'Débiteur'], creditor: ['Payee', 'Créancier'], amount: ['Amount', 'Montant'], due: ['Due date', 'Échéance'], cond: ['Condition', 'Condition'], status: ['Status', 'Statut'], ref: ['Invoice or transfer reference', 'Référence de facture ou de virement'],
    markPaid: ['Mark as paid', 'Marquer payé'], addLine: ['Add a payment line', 'Ajouter une ligne'], noLine: ['No payment line yet.', 'Aucune ligne pour l’instant.'], total: ['Total', 'Total'], paidOn: ['paid on', 'payé le'],
    note: ['Add a note', 'Ajouter une note'], docLink: ['Document link (https://…)', 'Lien du document (https://…)'], post: ['Post', 'Publier'], noAct: ['No activity yet.', 'Aucune activité.'],
    del: ['Delete this deal', 'Supprimer ce dossier'], delQ: ['Delete this deal and its whole history?', 'Supprimer ce dossier et tout son historique ?'], saved: ['Saved', 'Enregistré'],
    minor: ['Minor', 'Mineur'], minorNote: ['Minor athlete: parental consent is required, no agent commission can be charged on the contract (French Sports Code), and an international transfer is forbidden unless a FIFA exception applies (RSTP art. 19).', 'Athlète mineur : accord parental obligatoire, aucune commission d’agent sur son contrat (Code du sport), et transfert international interdit sauf exception FIFA (RSTP art. 19).'],
    capNote: ['Agent fee above 10 % of the transfer fee: check the cap that applies (French Sports Code L222-17 for France; FIFA Football Agent Regulations for international football).', 'Commission supérieure à 10 % de l’indemnité : vérifiez le plafond applicable (Code du sport L222-17 en France ; règlement FIFA des agents pour le football international).'],
    bePlusNote: ['BE+ fee lines stay locked until Casa Besports has validated this deal legally.', 'Les lignes « Frais BE+ » restent bloquées tant que Casa Besports n’a pas validé juridiquement ce dossier.'],
    org: ['Organisation', 'Organisation'], type: ['Type', 'Type'], role: ['Your role', 'Votre fonction'], country: ['Country', 'Pays'], city: ['City', 'Ville'], site: ['Website (https://…)', 'Site web (https://…)'],
    lang: ['Preferred language', 'Langue préférée'], licType: ['Licence', 'Licence'], licNum: ['Licence number', 'Numéro de licence'], licAuth: ['Licensing body', 'Autorité de délivrance'], licExp: ['Licence expiry', 'Expiration de la licence'],
    pres: ['Short presentation', 'Courte présentation'], acct: ['This account is', 'Ce compte est'], acctPro: ['Professional', 'Professionnel'], acctPerso: ['Personal', 'Personnel'], sports: ['Sports (comma separated)', 'Disciplines (séparées par des virgules)'], verified: ['Licence verified', 'Licence vérifiée'],
    statusLbl: ['Access status', 'Statut de l’accès'], noPartner: ['No partner found.', 'Aucun partenaire trouvé.'],
    rulesT: ['How this desk protects every party', 'Comment ce bureau protège chaque partie'],
    disclaimer: ['Casa Besports provides this secure workspace and the follow-up tools. It does not act as a sports agent and does not take any commission on a transfer without prior legal validation. Rules change: always check the current texts with your federation or a lawyer.', 'Casa Besports fournit l’espace sécurisé et les outils de suivi. Casa Besports n’exerce pas l’activité d’agent sportif et ne perçoit aucune commission sur un transfert sans validation juridique préalable. Les règles évoluent : vérifiez toujours les textes en vigueur auprès de votre fédération ou d’un avocat.'],
    dealCreated: ['Deal opened', 'Dossier ouvert'], invited: ['Partner invited', 'Partenaire invité'], choose: ['Choose…', 'Choisir…'], err: ['Something went wrong', 'Une erreur est survenue'],
    owner: ['Owner', 'Propriétaire'], deal: ['Deal', 'Dossier'], updated: ['Updated', 'Mis à jour'], stage: ['Stage', 'Étape'], amountsBy: ['Amounts by currency', 'Montants par devise'], csv: ['Export CSV', 'Exporter en CSV']
  };
  var STAGES = [['contact', 'First contact', 'Mise en contact'], ['interet', 'Interest confirmed', 'Intérêt confirmé'], ['mandat', 'Mandate signed', 'Mandat signé'], ['negociation', 'Negotiation', 'Négociation'],
    ['offre', 'Written offer', 'Offre écrite'], ['accord', 'Agreement in principle', 'Accord de principe'], ['medicale', 'Medical', 'Visite médicale'], ['signature', 'Signature', 'Signature'],
    ['enregistrement', 'Registration (ITC / TMS)', 'Enregistrement (CIT / TMS)'], ['paiements', 'Fees collection', 'Encaissements'], ['clos', 'Closed', 'Clos']];
  var ABANDON = ['abandonne', 'Abandoned', 'Abandonné'];
  var NATURES = [['indemnite_transfert', 'Transfer fee', 'Indemnité de transfert'], ['prime_signature', 'Signing bonus', 'Prime à la signature'], ['prime_performance', 'Performance bonus', 'Prime de performance'],
    ['commission_agent', 'Agent commission', 'Commission d’agent'], ['indemnite_formation', 'Training compensation', 'Indemnité de formation'], ['contribution_solidarite', 'Solidarity contribution', 'Contribution de solidarité'],
    ['pourcentage_revente', 'Sell-on percentage', 'Pourcentage à la revente'], ['frais_be', 'BE+ fee', 'Frais BE+'], ['autre', 'Other', 'Autre']];
  var PSTATUTS = [['prevu', 'Scheduled', 'Prévu'], ['exigible', 'Due', 'Exigible'], ['facture', 'Invoiced', 'Facturé'], ['paye', 'Paid', 'Payé'], ['en_retard', 'Overdue', 'En retard'], ['litige', 'Disputed', 'Litige'], ['annule', 'Cancelled', 'Annulé']];
  var OPERATIONS = [['transfert', 'Permanent transfer', 'Transfert définitif'], ['pret', 'Loan', 'Prêt'], ['libre', 'Free agent', 'Joueur libre'], ['prolongation', 'Contract extension', 'Prolongation'], ['nomination', 'Executive appointment', 'Nomination d’un dirigeant'], ['autre', 'Other', 'Autre']];
  var SUJETS = [['athlete', 'Athlete', 'Athlète'], ['dirigeant', 'Executive', 'Dirigeant'], ['entraineur', 'Coach', 'Entraîneur'], ['staff', 'Staff', 'Staff']];
  var MTYPES = [['club', 'Club', 'Club'], ['agent', 'Licensed agent', 'Agent licencié'], ['federation', 'Federation', 'Fédération'], ['academie', 'Academy', 'Académie'], ['avocat', 'Lawyer', 'Avocat'], ['investisseur', 'Investor', 'Investisseur'], ['autre', 'Other', 'Autre']];
  var LICENCES = [['aucune', 'None', 'Aucune'], ['fifa', 'FIFA football agent', 'Agent FIFA'], ['federation', 'National federation', 'Fédération nationale'], ['autre', 'Other', 'Autre']];
  var PROLES = [['proprietaire', 'Owner', 'Propriétaire'], ['agent', 'Agent', 'Agent'], ['club_vendeur', 'Selling club', 'Club vendeur'], ['club_acheteur', 'Buying club', 'Club acheteur'], ['conseil', 'Adviser', 'Conseil'], ['observateur', 'Observer', 'Observateur']];
  var PARTIES = [['athlete', 'Athlete', 'Athlète'], ['club_vendeur', 'Selling club', 'Club vendeur'], ['club_acheteur', 'Buying club', 'Club acheteur'], ['dirigeant', 'Executive', 'Dirigeant']];
  var MSTATUTS = [['demande', 'Pending', 'En attente'], ['actif', 'Active', 'Actif'], ['suspendu', 'Suspended', 'Suspendu'], ['refuse', 'Refused', 'Refusé']];
  // Liste de conformité : [clé, anglais, français, aide anglais, aide français, condition d'affichage]
  var CHECKS = [
    ['licence_agent_verifiee', 'Agent licence checked', 'Licence de l’agent vérifiée', 'Number and validity checked with the licensing body.', 'Numéro et validité vérifiés auprès de l’autorité.'],
    ['mandat_ecrit', 'Written mandate', 'Mandat écrit', 'Signed representation contract, limited in time.', 'Contrat de représentation signé, à durée limitée.'],
    ['partie_unique', 'One party represented', 'Une seule partie représentée', 'No conflict of interest, or written consent of the parties.', 'Pas de conflit d’intérêts, ou accord écrit des parties.'],
    ['accord_parental', 'Parental consent', 'Accord parental', 'Required for a minor before any step beyond “Interest”.', 'Obligatoire pour un mineur avant toute étape après « Intérêt ».', 'mineur'],
    ['exception_art19', 'FIFA exception for a minor', 'Exception FIFA pour un mineur', 'International transfer of a minor: only within a FIFA exception (RSTP art. 19), checked with the federation.', 'Transfert international d’un mineur : seulement dans une exception FIFA (RSTP art. 19), vérifiée avec la fédération.', 'mineur'],
    ['kyc', 'Identity of the parties checked', 'Identité des parties vérifiée', 'Clubs, intermediaries and beneficiaries identified (anti-money laundering).', 'Clubs, intermédiaires et bénéficiaires identifiés (lutte anti-blanchiment).'],
    ['sanctions', 'Sanctions screening', 'Contrôle des sanctions', 'No party on an international sanctions list.', 'Aucune partie sur une liste de sanctions internationales.'],
    ['visite_medicale', 'Medical passed', 'Visite médicale passée', '', ''],
    ['contrat_depose', 'Contract filed with the federation', 'Contrat déposé à la fédération', 'Employment contract and agent contract registered within the deadline.', 'Contrat de travail et contrat d’agent enregistrés dans les délais.'],
    ['itc_tms', 'ITC / TMS completed', 'CIT / TMS fait', 'International Transfer Certificate and FIFA Transfer Matching System, where applicable.', 'Certificat international de transfert et FIFA TMS, quand ils s’appliquent.']
  ];
  var RULES = [
    ['Approved partners only', 'Partenaires validés seulement', 'Every organisation and licence is checked by Casa Besports before access. The database itself refuses any reading by an unapproved account.', 'Chaque organisation et chaque licence est vérifiée par Casa Besports avant l’accès. La base de données elle-même refuse toute lecture par un compte non validé.'],
    ['A deal is visible to its parties only', 'Un dossier n’est visible que de ses parties', 'The owner invites the other partners, in read-only or edit mode. Nobody else, including other partners, can see it.', 'Le propriétaire invite les autres partenaires, en lecture ou en écriture. Personne d’autre, y compris les autres partenaires, ne le voit.'],
    ['Licensed agents', 'Agents licenciés', 'Bringing parties together for a sports contract is reserved to licensed agents (FIFA licence for international football; in France, a sports agent licence issued by the federation, Code du sport L222-7). An agent commission line requires the agent’s licence number.', 'Mettre en rapport des parties en vue d’un contrat sportif est réservé aux agents licenciés (licence FIFA pour le football international ; en France, licence d’agent sportif délivrée par la fédération, Code du sport L222-7). Une ligne « commission d’agent » exige le numéro de licence de l’agent.'],
    ['Fee caps', 'Plafonds de rémunération', 'In France the agent fee is capped at 10 % of the contract (L222-17) and paid by one party only. FIFA applies its own caps in football; the EU Court of Justice found them justifiable in July 2026 and FIFA announces a new transfer system from 1 January 2027.', 'En France, la rémunération de l’agent est plafonnée à 10 % du contrat (L222-17) et versée par une seule partie. La FIFA applique ses propres plafonds dans le football ; la Cour de justice de l’UE les a jugés justifiables en juillet 2026 et la FIFA annonce un nouveau système de transferts au 1er janvier 2027.'],
    ['Minors', 'Mineurs', 'Parental consent before going further than “Interest”; no agent commission on a minor’s contract; international transfer only within a FIFA exception (RSTP art. 19). These rules are enforced by the database.', 'Accord parental avant d’aller au-delà de « Intérêt » ; aucune commission d’agent sur le contrat d’un mineur ; transfert international seulement dans une exception FIFA (RSTP art. 19). Ces règles sont appliquées par la base de données.'],
    ['Payments tracked to collection', 'Paiements suivis jusqu’à l’encaissement', 'Transfer fee instalments, signing and performance bonuses, agent commissions, training compensation, solidarity contribution and sell-on clauses: each line has a payer, a payee, a due date and a status. Overdue lines are flagged automatically.', 'Échéances de l’indemnité, primes à la signature et de performance, commissions d’agent, indemnité de formation, contribution de solidarité et clauses de revente : chaque ligne a un débiteur, un créancier, une échéance et un statut. Les retards sont signalés automatiquement.'],
    ['Full traceability', 'Traçabilité complète', 'Every stage change, payment update, note and document is dated in the deal’s activity log.', 'Chaque changement d’étape, paiement, note et document est daté dans le fil d’activité du dossier.']
  ];

  // ---------------------------------------------------------------- fonctions pures (testées sans navigateur)
  function rang(e) { for (var i = 0; i < STAGES.length; i++) if (STAGES[i][0] === e) return i; return -1; }
  function suivante(e) { var i = rang(e); return i >= 0 && i < STAGES.length - 1 ? STAGES[i + 1][0] : null; }
  function precedente(e) { var i = rang(e); return i > 0 ? STAGES[i - 1][0] : null; }
  function estMineur(naissance, ref) {
    if (!naissance) return false; var n = new Date(String(naissance).slice(0, 10) + 'T12:00:00'), r = ref ? new Date(ref) : new Date();
    if (isNaN(n)) return false; var d18 = new Date(n); d18.setFullYear(n.getFullYear() + 18); return d18 > r;
  }
  // Totaux par devise : { EUR: { prevu: x, encaisse: y, retard: z } } (lignes annulées ignorées)
  function totaux(lignes, aujourdhui) {
    var t = {}, j = aujourdhui || new Date().toISOString().slice(0, 10);
    (lignes || []).forEach(function (l) {
      if (l.statut === 'annule') return; var c = t[l.devise || 'EUR'] = t[l.devise || 'EUR'] || { total: 0, encaisse: 0, reste: 0, retard: 0 };
      var m = Number(l.montant) || 0, p = l.statut === 'paye' ? (Number(l.montant_paye) || m) : (Number(l.montant_paye) || 0);
      c.total += m; c.encaisse += p; c.reste += Math.max(0, m - p);
      if (enRetard(l, j)) c.retard += Math.max(0, m - p);
    });
    return t;
  }
  function enRetard(l, j) { j = j || new Date().toISOString().slice(0, 10); return l.statut === 'en_retard' || (['prevu', 'exigible', 'facture'].indexOf(l.statut) >= 0 && l.echeance && l.echeance < j); }
  function pctCommission(dossier, ligne) { var b = Number(dossier && dossier.montant_transfert) || 0; return b > 0 && ligne && ligne.devise === dossier.devise ? Math.round(Number(ligne.montant) / b * 1000) / 10 : null; }
  function lienSur(u) { u = String(u || '').trim(); return /^https:\/\/[^\s<>"']+$/i.test(u) ? u : ''; }
  function csv(rows) { return rows.map(function (r) { return r.map(function (v) { v = v == null ? '' : String(v); return /[";\n,]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(';'); }).join('\n'); }

  if (typeof document === 'undefined') {
    return { rang: rang, suivante: suivante, precedente: precedente, estMineur: estMineur, totaux: totaux, enRetard: enRetard, pctCommission: pctCommission, lienSur: lienSur, csv: csv, STAGES: STAGES, NATURES: NATURES, TX: TX };
  }

  // ---------------------------------------------------------------- langue
  var LKEY = 'cb-intl-lang';
  var lang = (function () { try { var q = new URLSearchParams(location.search).get('intl'); if (q === 'fr' || q === 'en') return q; var s = localStorage.getItem(LKEY); if (s === 'fr' || s === 'en') return s; } catch (e) {} return 'en'; })();
  var LI = function () { return lang === 'fr' ? 1 : 0; };
  function t(k) { var v = k.indexOf('.') > 0 ? TX[k.split('.')[0]][k.split('.')[1]] : TX[k]; return v ? v[LI()] : k; }
  function lib(liste, id) { for (var i = 0; i < liste.length; i++) if (liste[i][0] === id) return liste[i][1 + LI()]; return id === ABANDON[0] ? ABANDON[1 + LI()] : (id || ''); }
  function loc() { return lang === 'fr' ? 'fr-FR' : 'en-GB'; }
  function money(n, cur) { try { return (Number(n) || 0).toLocaleString(loc(), { style: 'currency', currency: cur || 'EUR', maximumFractionDigits: 0 }); } catch (e) { return (Number(n) || 0) + ' ' + (cur || ''); } }
  function dateL(s) { if (!s) return ''; var d = new Date(String(s).length === 10 ? s + 'T12:00:00' : s); return isNaN(d) ? '' : d.toLocaleDateString(loc(), { day: 'numeric', month: 'short', year: 'numeric' }); }
  function heure(s) { var d = new Date(s); return isNaN(d) ? '' : d.toLocaleString(loc(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }

  // ---------------------------------------------------------------- outils DOM et données
  function el(tag, attrs) {
    var e = document.createElement(tag); attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) { var v = attrs[k]; if (v == null || v === false) return;
      if (k.slice(0, 2) === 'on' && typeof v === 'function') e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else if (k === 'value') e.value = v; else if (k === 'checked') e.checked = !!v; else e.setAttribute(k, v === true ? '' : v); });
    for (var i = 2; i < arguments.length; i++) add(e, arguments[i]);
    return e;
  }
  function add(e, c) {
    if (arguments.length > 2) { for (var i = 1; i < arguments.length; i++) add(e, arguments[i]); return; }
    if (c == null || c === false) return; if (Array.isArray(c)) { c.forEach(function (x) { add(e, x); }); return; } e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
  }
  function A() { return window.CasaAuth && window.CasaAuth.on ? window.CasaAuth : null; }
  function moi() { var a = A(); return a && a.user ? a.user.id : null; }
  function db(fn) { var a = A(); return a ? a.db(fn) : Promise.reject(new Error('Accounts not configured')); }
  function rpc(nom, args) { return db(function (c) { return c.rpc(nom, args || {}); }); }
  function estSql(e) { return /be_intl_[a-z_]+|does not exist|PGRST20[25]|42P01|42883|schema cache/i.test(String((e && (e.message || e.code)) || e || '')); }
  function msg(e) { return String((e && e.message) || e || t('err')); }
  function txt(v, max) { var s = String(v == null ? '' : v).trim().slice(0, max || 200); return s || null; }
  function eco() { return window.CasaEco || null; }
  function options(liste, val, vide) { return (vide ? [el('option', { value: '' }, vide)] : []).concat(liste.map(function (o) { return el('option', { value: o[0], selected: o[0] === val ? 'selected' : null }, o[1 + LI()]); })); }

  // ---------------------------------------------------------------- état
  var st = null;
  var ONGLETS = ['pipe', 'deals', 'pay', 'partners', 'rules', 'me'];

  function ouvrir(opts) {
    opts = opts || {};
    if (st) { if (opts.dossier) ouvrirDossier(opts.dossier); return; }
    injecterStyles();
    var root = el('div', { id: 'intl', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'BE+ International · Transfer Desk', translate: 'no', lang: lang });
    st = { root: root, opts: opts, vue: opts.vue && ONGLETS.indexOf(opts.vue) >= 0 ? opts.vue : 'pipe', back: document.activeElement, ovf: document.body.style.overflow,
      acces: 'chargement', membre: null, dossiers: [], paiements: [], annuaire: [], dossier: null, parts: [], evts: [], f: { q: '', etape: '', statut: '', retard: false }, err: '' };
    st.onKey = function (e) { if (e.key === 'Escape') { if (root.querySelector('.itl-modal')) fermerModal(); else if (st.dossier) { st.dossier = null; draw(); } else fermer(); } };
    document.addEventListener('keydown', st.onKey); document.body.style.overflow = 'hidden';
    document.body.appendChild(root); draw();
    var E2 = eco();
    (E2 ? E2.charger() : Promise.resolve()).then(function () { if (st && st.root === root) chargerAcces(); });
  }
  function fermer() {
    if (!st) return; document.removeEventListener('keydown', st.onKey); document.body.style.overflow = st.ovf || ''; st.root.remove();
    var b = st.back; st = null; if (b && b.focus) try { b.focus(); } catch (e) {}
    if (/^#\/(international|transfer-desk)/.test(location.hash)) try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  }
  function setLang(l) { lang = l; try { localStorage.setItem(LKEY, l); } catch (e) {} if (st) { st.root.setAttribute('lang', l); redraw(); } }
  function say(x) {
    if (!st) return; var b = st.root.querySelector('.itl-toast'); if (!b) return;
    b.textContent = x; b.classList.add('is-on'); clearTimeout(st.tToast); st.tToast = setTimeout(function () { if (b) b.classList.remove('is-on'); }, 3800);
  }
  function redraw() { if (!st) return; var m = st.root.querySelector('.itl-main'), y = m ? m.scrollTop : 0; draw(); m = st.root.querySelector('.itl-main'); if (m) m.scrollTop = y; }

  function chargerAcces() {
    if (!st) return;
    if (!moi()) { st.acces = 'connexion'; draw(); return; }
    Promise.all([db(function (c) { return c.from('be_intl_membres').select('*').eq('user_id', moi()).maybeSingle(); }), rpc('be_intl_ok')]).then(function (r) {
      if (!st) return; st.membre = r[0] || null;
      st.acces = r[1] === true ? 'ok' : !st.membre ? 'demande' : st.membre.statut === 'actif' ? 'ferme' : st.membre.statut;
      draw(); if (st.acces === 'ok') chargerTout();
    }, function (e) { if (!st) return; st.acces = estSql(e) ? 'sql' : 'erreur'; st.err = msg(e); draw(); });
  }
  function chargerTout() {
    if (!st || st.acces !== 'ok') return Promise.resolve();
    st.charge = true; draw();
    return rpc('be_intl_retards').catch(function () {}).then(function () {
      return Promise.all([
        db(function (c) { return c.from('be_intl_dossiers').select('*').order('maj_le', { ascending: false }).limit(500); }),
        db(function (c) { return c.from('be_intl_paiements').select('*').order('echeance', { ascending: true, nullsFirst: false }).limit(3000); }),
        rpc('be_intl_annuaire').catch(function () { return []; })
      ]);
    }).then(function (r) {
      if (!st) return; st.dossiers = r[0] || []; st.paiements = r[1] || []; st.annuaire = r[2] || []; st.charge = false; st.err = '';
      if (st.dossier) { var d = st.dossiers.filter(function (x) { return x.id === st.dossier.id; })[0]; st.dossier = d || null; }
      if (st.opts.dossier) { var id = st.opts.dossier; st.opts.dossier = null; ouvrirDossier(id); return; }
      redraw();
    }, function (e) { if (!st) return; st.charge = false; st.err = msg(e); redraw(); });
  }

  // ---------------------------------------------------------------- dessin général
  function draw() {
    if (!st) return; var r = st.root; r.innerHTML = '';
    var E2 = eco();
    add(r, el('header', { class: 'itl-top' },
      el('div', { class: 'itl-brand' }, el('span', { class: 'itl-k' }, t('kicker')), el('b', null, t('brand'), el('span', { class: 'itl-sep' }, ' · '), el('span', { class: 'itl-desk' }, t('desk')))),
      etiquette(E2),
      el('button', { type: 'button', class: 'itl-lang', 'aria-label': t('langAria'), title: t('langAria'), onclick: function () { setLang(lang === 'en' ? 'fr' : 'en'); } },
        el('span', { class: 'itl-globe', 'aria-hidden': 'true' }, globe()), el('span', null, t('langBtn'))),
      el('button', { type: 'button', class: 'itl-x', onclick: fermer, 'aria-label': t('close') }, '✕')));
    var ok = st.acces === 'ok';
    if (ok) add(r, el('nav', { class: 'itl-tabs', 'aria-label': 'Transfer Desk' }, ONGLETS.filter(function (o) { return o !== 'partners' || peut('annuaire'); }).map(function (o) {
      var n = o === 'pay' ? st.paiements.filter(function (l) { return enRetard(l); }).length : 0;
      return el('button', { type: 'button', class: 'itl-tab' + (st.vue === o && !st.dossier ? ' is-on' : ''), 'aria-current': st.vue === o && !st.dossier ? 'page' : null, onclick: function () { st.dossier = null; st.vue = o; draw(); } },
        t('tabs.' + o), n ? el('span', { class: 'itl-pastille' }, String(n)) : null);
    })));
    var main = el('main', { class: 'itl-main' }), wrap = el('div', { class: 'itl-wrap' }); add(main, wrap); add(r, main);
    add(r, el('div', { class: 'itl-toast', role: 'status', 'aria-live': 'polite' }));
    if (!ok) { add(wrap, porte()); return; }
    if (st.err) add(wrap, el('p', { class: 'itl-note' }, st.err));
    if (st.charge && !st.dossiers.length) { add(wrap, el('p', { class: 'itl-muted' }, t('loading'))); return; }
    if (st.dossier) { add(wrap, vueDossier()); return; }
    add(wrap, ({ pipe: vuePipe, deals: vueDeals, pay: vuePay, partners: vuePartners, rules: vueRules, me: vueMe })[st.vue]());
  }
  // État du module affiché dans la langue choisie (Projet = admin seul, Expérimentation = partenaires validés)
  function etiquette(E2) {
    var m = E2 && E2._etat && E2._etat.modules && E2._etat.modules.international; if (!m || m.etat === 'disponible') return null;
    var L = { projet: ['Project · admin only', 'Projet · admin seul'], experimentation: ['Private pilot', 'Pilote privé'], liste_attente: ['Coming soon', 'Bientôt'], suspendu: ['Suspended', 'Suspendu'] }[m.etat];
    return L ? el('span', { class: 'eco-etat' }, L[LI()]) : null;
  }
  function globe() {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', '18'); s.setAttribute('height', '18');
    s.innerHTML = '<circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M2.5 12h19M12 2.5c2.8 3 2.8 16 0 19M12 2.5c-2.8 3-2.8 16 0 19" fill="none" stroke="currentColor" stroke-width="1.6"/>';
    return s;
  }
  function boite(titre, sous, corps, actions) {
    return el('section', { class: 'itl-box' }, el('div', { class: 'itl-box-h' }, el('div', null, el('h2', { class: 'itl-h2' }, titre), sous ? el('p', { class: 'itl-muted' }, sous) : null), actions || null), corps || null);
  }
  function porte() {
    var a = st.acces;
    if (a === 'chargement') return el('p', { class: 'itl-muted' }, t('loading'));
    if (a === 'connexion') return el('div', { class: 'itl-col' }, hero(), boite(t('loginT'), t('loginS'), null, el('button', { type: 'button', class: 'itl-btn', onclick: function () { fermer(); if (window.CasaSite && window.CasaSite.setState) window.CasaSite.setState({ loginOpen: true, linkSent: false }); } }, t('login'))));
    if (a === 'sql') return boite(t('sqlT'), t('sqlS'), el('ol', { class: 'itl-ol' }, el('li', null, t('sql1')), el('li', null, t('sql2')), el('li', null, t('sql3'))));
    if (a === 'erreur') return boite(t('err'), st.err);
    if (a === 'ferme') return el('div', { class: 'itl-col' }, hero(), boite(t('closedT'), t('closedS')));
    if (a === 'suspendu') return el('div', { class: 'itl-col' }, hero(), boite(t('susT'), t('susS')));
    var titre = a === 'demande' && !st.membre ? t('reqT') : a === 'refuse' ? t('refT') : t('pendT');
    var sous = a === 'demande' && !st.membre ? t('reqS') : a === 'refuse' ? t('refS') : t('pendS');
    return el('div', { class: 'itl-col' }, hero(), boite(titre, sous, formMembre()));
  }
  function hero() {
    return el('section', { class: 'itl-hero' }, el('h1', { class: 'itl-h1' }, lang === 'fr' ? 'Transferts internationaux, de la mise en contact à l’encaissement' : 'International transfers, from first contact to collection'),
      el('p', null, lang === 'fr' ? 'Un espace privé pour suivre chaque athlète ou dirigeant avec vos partenaires étrangers : étapes datées, conformité, parties invitées, échéancier des indemnités, primes et commissions.'
        : 'A private workspace to follow every athlete or executive with your foreign partners: dated stages, compliance, invited parties, schedule of fees, bonuses and commissions.'),
      el('ul', { class: 'itl-hero-l' }, STAGES.slice(0, 8).map(function (s) { return el('li', null, s[1 + LI()]); })));
  }

  // ---------------------------------------------------------------- fiche partenaire (demande d'accès + Mon accès)
  function formMembre() {
    var m = Object.assign({ compte: 'pro', nom: '', organisation: '', type: 'club', fonction: '', pays: '', ville: '', site_web: '', langue: lang, licence_type: 'aucune', licence_numero: '', licence_autorite: '', licence_expire: '', presentation: '', disciplines: ['football'] }, st.membre || {});
    var f = el('form', { class: 'itl-form', onsubmit: function (e) {
      e.preventDefault(); var v = function (n) { return f.elements[n].value; };
      var row = { compte: v('compte') === 'perso' ? 'perso' : 'pro', nom: txt(v('nom'), 120), organisation: txt(v('organisation'), 160), type: v('type'), fonction: txt(v('fonction'), 120), pays: txt(v('pays'), 80), ville: txt(v('ville'), 80),
        site_web: lienSur(v('site_web')) || null, langue: v('langue'), licence_type: v('licence_type'), licence_numero: txt(v('licence_numero'), 80), licence_autorite: txt(v('licence_autorite'), 120),
        licence_expire: v('licence_expire') || null, presentation: txt(v('presentation'), 2000),
        disciplines: String(v('disciplines') || '').split(',').map(function (x) { return x.trim().toLowerCase(); }).filter(Boolean).slice(0, 12) };
      if (!row.nom || !row.organisation || !row.pays) { say(lang === 'fr' ? 'Nom, organisation et pays sont obligatoires.' : 'Name, organisation and country are required.'); return; }
      var b = f.querySelector('button[type=submit]'); b.disabled = true;
      var p = st.membre ? db(function (c) { return c.from('be_intl_membres').update(row).eq('user_id', moi()).select().single(); })
        : db(function (c) { return c.from('be_intl_membres').insert(Object.assign({ user_id: moi() }, row)).select().single(); });
      p.then(function (x) { var nouveau = !st.membre; st.membre = x; say(nouveau ? t('reqOk') : t('saved')); if (nouveau) notifierAdmin(x); chargerAcces(); }, function (e) { b.disabled = false; say(msg(e)); });
    } },
      choix(t('acct'), 'compte', [['pro', TX.acctPro[0], TX.acctPro[1]], ['perso', TX.acctPerso[0], TX.acctPerso[1]]], m.compte),
      el('div', { class: 'itl-2' }, champ(t('name'), 'nom', m.nom, { required: true, autocomplete: 'name' }), champ(t('org'), 'organisation', m.organisation, { required: true, autocomplete: 'organization' })),
      el('div', { class: 'itl-2' }, choix(t('type'), 'type', MTYPES, m.type), champ(t('role'), 'fonction', m.fonction)),
      el('div', { class: 'itl-2' }, champ(t('country'), 'pays', m.pays, { required: true, autocomplete: 'country-name' }), champ(t('city'), 'ville', m.ville)),
      el('div', { class: 'itl-2' }, champ(t('site'), 'site_web', m.site_web, { type: 'url', inputmode: 'url' }), choix(t('lang'), 'langue', [['en', 'English', 'Anglais'], ['fr', 'French', 'Français']], m.langue)),
      el('div', { class: 'itl-2' }, choix(t('licType'), 'licence_type', LICENCES, m.licence_type), champ(t('licNum'), 'licence_numero', m.licence_numero)),
      el('div', { class: 'itl-2' }, champ(t('licAuth'), 'licence_autorite', m.licence_autorite), champ(t('licExp'), 'licence_expire', m.licence_expire, { type: 'date' })),
      champ(t('sports'), 'disciplines', (m.disciplines || []).join(', ')),
      zone(t('pres'), 'presentation', m.presentation),
      st.membre ? el('p', { class: 'itl-muted' }, t('statusLbl') + ' : ', el('b', null, lib(MSTATUTS, st.membre.statut)), st.membre.licence_verifiee ? el('span', { class: 'itl-puce itl-ok' }, '✓ ' + t('verified')) : null) : null,
      el('p', { class: 'itl-muted itl-d' }, lang === 'fr' ? 'Vos coordonnées ne sont jamais affichées aux autres partenaires : seuls votre organisation, votre pays et votre type d’activité apparaissent dans l’annuaire.' : 'Your contact details are never shown to other partners: only your organisation, country and type of activity appear in the directory.'),
      el('div', { class: 'itl-row' }, el('button', { type: 'submit', class: 'itl-btn' }, st.membre ? t('save') : t('reqSend'))));
    return f;
  }
  // Prévenir l'admin dans sa messagerie (table messages si présente ; sans effet sinon)
  function notifierAdmin(x) {
    db(function (c) { return c.from('messages').insert({ source: 'BE+ International', nom: x.nom, email: (A() && A().user && A().user.email) || null, sujet: 'BE+ International · demande d’accès', message: x.organisation + ' (' + x.type + ', ' + x.pays + ', compte ' + (x.compte || 'pro') + ')' + (x.licence_numero ? ' · licence ' + x.licence_numero : '') + ' — à valider dans Espace admin › BE+ International.', page: '#/international' }); }).catch(function () {});
  }
  function champ(l, n, v, o) { o = o || {}; return el('label', { class: 'itl-lab' }, el('span', { class: 'itl-lbl' }, l), el('input', Object.assign({ class: 'itl-in', name: n, value: v == null ? '' : v, type: o.type || 'text' }, o, { type: o.type || 'text' }))); }
  function zone(l, n, v) { return el('label', { class: 'itl-lab' }, el('span', { class: 'itl-lbl' }, l), el('textarea', { class: 'itl-in itl-ta', name: n }, v || '')); }
  function choix(l, n, liste, v, vide) { return el('label', { class: 'itl-lab' }, el('span', { class: 'itl-lbl' }, l), el('select', { class: 'itl-in', name: n }, options(liste, v, vide))); }

  // ---------------------------------------------------------------- Pipeline
  function kpis() {
    var tot = totaux(st.paiements), devises = Object.keys(tot);
    var ouverts = st.dossiers.filter(function (d) { return d.etape !== 'clos' && d.etape !== 'abandonne'; }).length;
    var signes = st.dossiers.filter(function (d) { return rang(d.etape) >= rang('signature'); }).length;
    var retard = st.paiements.filter(function (l) { return enRetard(l); }).length;
    var parDevise = function (k) { return devises.length ? devises.map(function (c) { return money(tot[c][k], c); }).join(' · ') : money(0, 'EUR'); };
    return el('div', { class: 'itl-kpi' }, [[t('k_open'), ouverts], [t('k_signed'), signes], [t('k_due'), parDevise('reste')], [t('k_paid'), parDevise('encaisse')], [t('k_late'), retard]].map(function (k, i) {
      return el('div', { class: 'itl-kpi-c' + (i === 4 && k[1] ? ' is-alerte' : '') }, el('span', null, k[0]), el('b', null, String(k[1])));
    }));
  }
  function vuePipe() {
    var col = el('div', { class: 'itl-col' });
    add(col, el('div', { class: 'itl-row itl-row-h' }, el('h2', { class: 'itl-h2' }, t('tabs.pipe')), peut('dossiers') ? el('button', { type: 'button', class: 'itl-btn', onclick: nouveauDossier }, '+ ' + t('newDeal')) : null));
    add(col, kpis());
    if (!st.dossiers.length) { add(col, el('p', { class: 'itl-vide' }, t('noDeal'))); return col; }
    var board = el('div', { class: 'itl-board', role: 'list' });
    STAGES.forEach(function (s) {
      var ds = st.dossiers.filter(function (d) { return d.etape === s[0]; });
      add(board, el('section', { class: 'itl-colonne', role: 'listitem', 'aria-label': s[1 + LI()] }, el('h3', { class: 'itl-col-h' }, el('span', null, s[1 + LI()]), el('span', { class: 'itl-n' }, String(ds.length))),
        ds.map(carteDossier)));
    });
    add(col, board);
    var ab = st.dossiers.filter(function (d) { return d.etape === 'abandonne'; });
    if (ab.length) add(col, el('p', { class: 'itl-muted' }, ABANDON[1 + LI()] + ' : ' + ab.map(function (d) { return d.sujet_nom; }).join(', ')));
    return col;
  }
  function carteDossier(d) {
    var dues = st.paiements.filter(function (l) { return l.dossier_id === d.id && enRetard(l); }).length;
    return el('button', { type: 'button', class: 'itl-carte', onclick: function () { ouvrirDossier(d.id); } },
      el('span', { class: 'itl-carte-ref' }, d.ref || ''),
      el('b', null, d.sujet_nom), el('span', { class: 'itl-carte-s' }, [lib(SUJETS, d.sujet_type), d.sujet_poste].filter(Boolean).join(' · ')),
      el('span', { class: 'itl-carte-s' }, [d.club_origine, d.club_cible].filter(Boolean).join(' → ') || [d.pays_origine, d.pays_cible].filter(Boolean).join(' → ')),
      el('span', { class: 'itl-puces' }, el('span', { class: 'itl-puce' }, lib(OPERATIONS, d.operation)), d.mineur ? el('span', { class: 'itl-puce itl-warn' }, t('minor')) : null,
        dues ? el('span', { class: 'itl-puce itl-alerte' }, dues + ' ' + lib(PSTATUTS, 'en_retard').toLowerCase()) : null));
  }

  // ---------------------------------------------------------------- Deals
  function vueDeals() {
    var f = st.f, q = f.q.toLowerCase();
    var liste = st.dossiers.filter(function (d) {
      if (f.etape && d.etape !== f.etape) return false;
      return !q || [d.ref, d.sujet_nom, d.club_origine, d.club_cible, d.pays_origine, d.pays_cible, d.sujet_nationalite].join(' ').toLowerCase().indexOf(q) >= 0;
    });
    return el('div', { class: 'itl-col' },
      el('div', { class: 'itl-row itl-row-h' }, el('h2', { class: 'itl-h2' }, t('tabs.deals')), el('div', { class: 'itl-row' },
        el('button', { type: 'button', class: 'itl-btn itl-btn2', onclick: exporterDossiers }, t('csv')), peut('dossiers') ? el('button', { type: 'button', class: 'itl-btn', onclick: nouveauDossier }, '+ ' + t('newDeal')) : null)),
      el('div', { class: 'itl-filtres' },
        el('label', { class: 'itl-lab' }, el('span', { class: 'itl-lbl' }, t('search')), el('input', { class: 'itl-in', type: 'search', value: f.q, oninput: function (e) { f.q = e.target.value; clearTimeout(st.tq); st.tq = setTimeout(redrawFocus('search'), 250); }, 'data-k': 'search' })),
        el('label', { class: 'itl-lab' }, el('span', { class: 'itl-lbl' }, t('stage')), el('select', { class: 'itl-in', onchange: function (e) { f.etape = e.target.value; redraw(); } }, options(STAGES.concat([ABANDON]), f.etape, t('allStages'))))),
      liste.length ? el('div', { class: 'itl-table-w' }, el('table', { class: 'itl-table' },
        el('thead', null, el('tr', null, ['Ref', t('subject'), t('operation'), t('from') + ' → ' + t('to'), t('stage'), t('fee'), t('updated')].map(function (h) { return el('th', { scope: 'col' }, h); }))),
        el('tbody', null, liste.map(function (d) {
          return el('tr', { tabindex: '0', onclick: function () { ouvrirDossier(d.id); }, onkeydown: function (e) { if (e.key === 'Enter') ouvrirDossier(d.id); } },
            td('Ref', d.ref), td(t('subject'), el('b', null, d.sujet_nom), d.mineur ? el('span', { class: 'itl-puce itl-warn' }, t('minor')) : null),
            td(t('operation'), lib(OPERATIONS, d.operation)), td(t('from'), [d.club_origine || d.pays_origine, d.club_cible || d.pays_cible].filter(Boolean).join(' → ')),
            td(t('stage'), lib(STAGES, d.etape)), td(t('fee'), d.montant_transfert != null ? money(d.montant_transfert, d.devise) : '—'), td(t('updated'), dateL(d.maj_le)));
        })))) : el('p', { class: 'itl-vide' }, t('noDeal')));
  }
  // Cellule de tableau : contenu regroupé (sur téléphone, le tableau devient une fiche « libellé : valeur »)
  function td(l) { var kids = Array.prototype.slice.call(arguments, 1); return el('td', { 'data-l': l }, el('div', { class: 'itl-td' }, kids)); }
  function redrawFocus(k) { return function () { redraw(); var i = st && st.root.querySelector('[data-k="' + k + '"]'); if (i) { i.focus(); try { i.setSelectionRange(i.value.length, i.value.length); } catch (e) {} } }; }
  function telecharger(nom, contenu) { var b = new Blob(['\ufeff' + contenu], { type: 'text/csv;charset=utf-8' }), a = el('a', { href: URL.createObjectURL(b), download: nom }); document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  function exporterDossiers() {
    telecharger('be-transfer-desk-deals.csv', csv([['ref', 'subject', 'type', 'nationality', 'operation', 'from_club', 'from_country', 'to_club', 'to_country', 'stage', 'currency', 'fee', 'agent', 'agent_licence', 'minor', 'updated']].concat(st.dossiers.map(function (d) {
      return [d.ref, d.sujet_nom, d.sujet_type, d.sujet_nationalite, d.operation, d.club_origine, d.pays_origine, d.club_cible, d.pays_cible, d.etape, d.devise, d.montant_transfert, d.agent_nom, d.agent_licence, d.mineur ? 'yes' : 'no', (d.maj_le || '').slice(0, 10)];
    }))));
  }

  // ---------------------------------------------------------------- nouveau dossier / modification
  function formDossier(d, onOk) {
    d = d || { sujet_type: 'athlete', discipline: 'football', operation: 'transfert', devise: 'EUR' };
    var f = el('form', { class: 'itl-form', onsubmit: function (e) {
      e.preventDefault(); var v = function (n) { return f.elements[n] ? f.elements[n].value : null; };
      var row = { sujet_type: v('sujet_type'), sujet_nom: txt(v('sujet_nom'), 120), sujet_nationalite: txt(v('sujet_nationalite'), 80), sujet_naissance: v('sujet_naissance') || null, sujet_poste: txt(v('sujet_poste'), 80),
        discipline: txt(v('discipline'), 40) || 'football', club_origine: txt(v('club_origine'), 120), pays_origine: txt(v('pays_origine'), 80), club_cible: txt(v('club_cible'), 120), pays_cible: txt(v('pays_cible'), 80),
        operation: v('operation'), devise: (String(v('devise') || 'EUR').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3)) || 'EUR', montant_transfert: v('montant_transfert') === '' ? null : Number(v('montant_transfert')),
        duree_contrat: txt(v('duree_contrat'), 80), agent_nom: txt(v('agent_nom'), 120), agent_licence: txt(v('agent_licence'), 80), agent_autorite: txt(v('agent_autorite'), 120), agent_partie: v('agent_partie') || null, notes: txt(v('notes'), 4000) };
      if (!row.sujet_nom) { say(t('name') + ' ?'); return; }
      var b = f.querySelector('button[type=submit]'); b.disabled = true;
      var p = d.id ? db(function (c) { return c.from('be_intl_dossiers').update(row).eq('id', d.id).select().single(); }) : db(function (c) { return c.from('be_intl_dossiers').insert(row).select().single(); });
      p.then(function (x) { onOk(x); }, function (e) { b.disabled = false; say(msg(e)); });
    } },
      el('h3', { class: 'itl-h3' }, t('subject')),
      el('div', { class: 'itl-2' }, choix(t('type'), 'sujet_type', SUJETS, d.sujet_type), champ(t('name'), 'sujet_nom', d.sujet_nom, { required: true })),
      el('div', { class: 'itl-2' }, champ(t('nationality'), 'sujet_nationalite', d.sujet_nationalite), champ(t('birth'), 'sujet_naissance', d.sujet_naissance, { type: 'date' })),
      el('div', { class: 'itl-2' }, champ(t('position'), 'sujet_poste', d.sujet_poste), champ(t('discipline'), 'discipline', d.discipline)),
      el('div', { class: 'itl-2' }, champ(t('from'), 'club_origine', d.club_origine), champ(t('fromC'), 'pays_origine', d.pays_origine)),
      el('div', { class: 'itl-2' }, champ(t('to'), 'club_cible', d.club_cible), champ(t('toC'), 'pays_cible', d.pays_cible)),
      el('div', { class: 'itl-3' }, choix(t('operation'), 'operation', OPERATIONS, d.operation), champ(t('fee'), 'montant_transfert', d.montant_transfert, { type: 'number', min: '0', step: '1000', inputmode: 'numeric' }), champ(t('currency'), 'devise', d.devise, { maxlength: '3', list: 'itl-devises' })),
      el('datalist', { id: 'itl-devises' }, ['EUR', 'GBP', 'USD', 'CHF', 'SAR', 'AED', 'QAR', 'TRY', 'BRL', 'XOF', 'MAD', 'JPY'].map(function (c) { return el('option', { value: c }); })),
      champ(t('contract'), 'duree_contrat', d.duree_contrat),
      el('h3', { class: 'itl-h3' }, t('agentH')),
      el('div', { class: 'itl-2' }, champ(t('agentName'), 'agent_nom', d.agent_nom), champ(t('agentLic'), 'agent_licence', d.agent_licence)),
      el('div', { class: 'itl-2' }, champ(t('agentAuth'), 'agent_autorite', d.agent_autorite), choix(t('agentParty'), 'agent_partie', PARTIES, d.agent_partie, '—')),
      zone(t('notes'), 'notes', d.notes),
      el('div', { class: 'itl-row' }, el('button', { type: 'submit', class: 'itl-btn' }, t('save')), el('button', { type: 'button', class: 'itl-btn itl-btn2', onclick: fermerModal }, t('cancel'))));
    return f;
  }
  function nouveauDossier() { modal(t('newDeal'), formDossier(null, function (x) { fermerModal(); say(t('dealCreated') + ' · ' + x.ref); st.dossiers.unshift(x); ouvrirDossier(x.id); chargerTout(); })); }

  // ---------------------------------------------------------------- un dossier
  function ouvrirDossier(id) {
    if (!st) return; var d = st.dossiers.filter(function (x) { return x.id === id; })[0];
    if (!d) { db(function (c) { return c.from('be_intl_dossiers').select('*').eq('id', id).maybeSingle(); }).then(function (x) { if (x && st) { st.dossiers.unshift(x); ouvrirDossier(id); } }, function () {}); return; }
    st.dossier = d; st.parts = []; st.evts = []; draw(); var m = st.root.querySelector('.itl-main'); if (m) m.scrollTop = 0;
    chargerDetail();
  }
  function chargerDetail() {
    var d = st && st.dossier; if (!d) return;
    Promise.all([rpc('be_intl_participants_de', { p_dossier: d.id }), db(function (c) { return c.from('be_intl_evenements').select('*').eq('dossier_id', d.id).order('cree_le', { ascending: false }).limit(300); })]).then(function (r) {
      if (!st || !st.dossier || st.dossier.id !== d.id) return; st.parts = r[0] || []; st.evts = r[1] || []; redraw();
    }, function (e) { say(msg(e)); });
  }
  // Habilitations réglées par l'admin (l'admin les a toutes) : dossiers, annuaire, paiements, inviter
  function estAdmin() { var e2 = eco(); return !!(e2 && e2._etat && e2._etat.admin); }
  function peut(h) { if (estAdmin()) return true; var m = st && st.membre; return !!(m && (m.habilitations || ['dossiers', 'annuaire', 'paiements', 'inviter']).indexOf(h) >= 0); }
  function peutEcrire() { var e2 = eco(); if (e2 && e2._etat && e2._etat.admin) return true; return st.parts.some(function (p) { return p.moi && (p.ecriture || p.role === 'proprietaire'); }); }
  function estProprio() { var e2 = eco(); return (e2 && e2._etat && e2._etat.admin) || (st.dossier && st.dossier.proprietaire_id === moi()); }
  function majDossier(patch, ok) {
    var d = st.dossier;
    return db(function (c) { return c.from('be_intl_dossiers').update(patch).eq('id', d.id).select().single(); }).then(function (x) {
      st.dossiers = st.dossiers.map(function (y) { return y.id === x.id ? x : y; }); st.dossier = x; if (ok) say(ok); chargerDetail(); redraw(); return x;
    }, function (e) { say(msg(e)); redraw(); throw e; });
  }

  function vueDossier() {
    var d = st.dossier, w = peutEcrire(), col = el('div', { class: 'itl-col' });
    add(col, el('button', { type: 'button', class: 'itl-lnk', onclick: function () { st.dossier = null; draw(); } }, '← ' + t('tabs.' + st.vue)));
    add(col, el('section', { class: 'itl-dhead' },
      el('div', { class: 'itl-dhead-t' }, el('span', { class: 'itl-k2' }, d.ref + ' · ' + lib(OPERATIONS, d.operation) + ' · ' + lib(SUJETS, d.sujet_type)),
        el('h1', { class: 'itl-h1' }, d.sujet_nom), el('p', null, [d.sujet_poste, d.sujet_nationalite, d.sujet_naissance ? dateL(d.sujet_naissance) : '', d.discipline].filter(Boolean).join(' · ')),
        el('p', { class: 'itl-route' }, el('span', null, [d.club_origine, d.pays_origine].filter(Boolean).join(', ') || '—'), el('span', { class: 'itl-fl', 'aria-hidden': 'true' }, '→'), el('span', null, [d.club_cible, d.pays_cible].filter(Boolean).join(', ') || '—'))),
      el('div', { class: 'itl-dhead-m' }, d.montant_transfert != null ? el('b', null, money(d.montant_transfert, d.devise)) : null, d.duree_contrat ? el('span', null, d.duree_contrat) : null,
        w ? el('button', { type: 'button', class: 'itl-btn itl-btn-clair itl-sm', onclick: function () { modal(t('edit'), formDossier(d, function (x) { fermerModal(); st.dossiers = st.dossiers.map(function (y) { return y.id === x.id ? x : y; }); st.dossier = x; say(t('saved')); redraw(); })); } }, t('edit')) : null)));
    if (d.mineur) add(col, el('p', { class: 'itl-note itl-note-w' }, t('minorNote')));
    add(col, vueEtapes(d, w));
    var grille = el('div', { class: 'itl-grid2' });
    add(grille, el('div', { class: 'itl-col' }, vuePaiementsDossier(d, w), vueActivite(d)));
    add(grille, el('div', { class: 'itl-col' }, vueConformite(d, w), vueParties(d), boite(t('agentH'), null, el('dl', { class: 'itl-dl' },
      el('dt', null, t('agentName')), el('dd', null, d.agent_nom || '—'), el('dt', null, t('agentLic')), el('dd', null, d.agent_licence || '—'),
      el('dt', null, t('agentAuth')), el('dd', null, d.agent_autorite || '—'), el('dt', null, t('agentParty')), el('dd', null, d.agent_partie ? lib(PARTIES, d.agent_partie) : '—'))),
      d.notes ? boite(t('notes'), null, el('p', { class: 'itl-desc' }, d.notes)) : null,
      estProprio() ? el('button', { type: 'button', class: 'itl-btn itl-btn2 itl-danger itl-sm', onclick: function () {
        if (!confirm(t('delQ'))) return; db(function (c) { return c.from('be_intl_dossiers').delete().eq('id', d.id); }).then(function () { st.dossiers = st.dossiers.filter(function (x) { return x.id !== d.id; }); st.paiements = st.paiements.filter(function (x) { return x.dossier_id !== d.id; }); st.dossier = null; draw(); }, function (e) { say(msg(e)); });
      } }, t('del')) : null));
    add(col, grille);
    return col;
  }
  function vueEtapes(d, w) {
    var i = rang(d.etape), ab = d.etape === 'abandonne', jal = d.jalons || {};
    var ol = el('ol', { class: 'itl-steps' }, STAGES.map(function (s, k) {
      var cls = ab ? '' : k < i ? ' is-done' : k === i ? ' is-on' : '';
      return el('li', { class: 'itl-step' + cls, 'aria-current': k === i && !ab ? 'step' : null }, el('span', { class: 'itl-dot', 'aria-hidden': 'true' }, k < i && !ab ? '✓' : String(k + 1)),
        el('span', { class: 'itl-step-t' }, s[1 + LI()]), jal[s[0]] ? el('span', { class: 'itl-step-d' }, dateL(jal[s[0]])) : null);
    }));
    var act = w ? el('div', { class: 'itl-row' },
      ab ? el('button', { type: 'button', class: 'itl-btn', onclick: function () { majDossier({ etape: 'contact' }, t('saved')); } }, t('reopen')) : [
        precedente(d.etape) ? el('button', { type: 'button', class: 'itl-btn itl-btn2 itl-sm', onclick: function () { majDossier({ etape: precedente(d.etape) }); } }, '← ' + t('back')) : null,
        suivante(d.etape) ? el('button', { type: 'button', class: 'itl-btn', onclick: function () { majDossier({ etape: suivante(d.etape) }, lib(STAGES, suivante(d.etape))); } }, t('next') + ' : ' + lib(STAGES, suivante(d.etape)) + ' →') : null,
        d.etape !== 'clos' ? el('button', { type: 'button', class: 'itl-btn itl-btn2 itl-sm', onclick: function () { majDossier({ etape: 'abandonne' }, ABANDON[1 + LI()]); } }, t('abandon')) : null]) : null;
    return boite(t('stageH'), ab ? ABANDON[1 + LI()] : null, el('div', { class: 'itl-steps-w' }, ol), act);
  }
  function vueConformite(d, w) {
    var c = d.conformite || {}, intl = String(d.pays_origine || '').trim().toLowerCase() !== String(d.pays_cible || '').trim().toLowerCase();
    var items = CHECKS.filter(function (k) { return !k[5] || (k[5] === 'mineur' && d.mineur && (k[0] !== 'exception_art19' || intl)); });
    var fait = items.filter(function (k) { return c[k[0]]; }).length;
    return boite(t('compH'), fait + ' / ' + items.length, el('ul', { class: 'itl-checks' }, items.map(function (k) {
      return el('li', null, el('label', { class: 'itl-case' }, el('input', { type: 'checkbox', checked: !!c[k[0]], disabled: w ? null : 'disabled', onchange: function (e) {
        var nv = Object.assign({}, c); nv[k[0]] = e.target.checked; majDossier({ conformite: nv }, t('saved')).catch(function () {});
      } }), el('span', null, el('b', null, k[1 + LI()]), k[3 + LI()] ? el('small', null, k[3 + LI()]) : null)));
    })));
  }
  function vueParties(d) {
    var dejas = st.parts.map(function (p) { return p.user_id; });
    var dispo = st.annuaire.filter(function (m) { return dejas.indexOf(m.user_id) < 0; });
    var form = estProprio() && peut('inviter') && dispo.length ? el('form', { class: 'itl-inline', onsubmit: function (e) {
      e.preventDefault(); var u = form.elements.u.value, r = form.elements.r.value, wr = form.elements.w.checked; if (!u) return;
      db(function (c) { return c.from('be_intl_participants').insert({ dossier_id: d.id, user_id: u, role: r, ecriture: wr }); }).then(function () { say(t('invited')); chargerDetail(); }, function (er) { say(msg(er)); });
    } }, el('select', { class: 'itl-in', name: 'u', 'aria-label': t('addParty') }, [el('option', { value: '' }, t('addParty') + '…')].concat(dispo.map(function (m) { return el('option', { value: m.user_id }, m.organisation + ' · ' + m.pays + (m.licence_verifiee ? ' ✓' : '')); }))),
      el('select', { class: 'itl-in', name: 'r', 'aria-label': t('role') }, options(PROLES.slice(1), 'observateur')),
      el('label', { class: 'itl-case' }, el('input', { type: 'checkbox', name: 'w' }), t('canWrite')), el('button', { type: 'submit', class: 'itl-btn itl-sm' }, t('add'))) : null;
    return boite(t('partiesH'), null, [el('ul', { class: 'itl-list' }, st.parts.map(function (p) {
      return el('li', { class: 'itl-li' }, el('div', { class: 'itl-li-t' }, el('b', null, p.organisation), p.moi ? ' (' + t('me') + ')' : '', el('br'), el('small', null, [lib(PROLES, p.role), p.pays, lib(MTYPES, p.type), p.ecriture || p.role === 'proprietaire' ? t('canWrite') : t('readOnly')].filter(Boolean).join(' · ')),
        p.licence_verifiee ? el('span', { class: 'itl-puce itl-ok' }, '✓ ' + t('verified')) : null),
        estProprio() && p.role !== 'proprietaire' ? el('button', { type: 'button', class: 'itl-lnk', onclick: function () { db(function (c) { return c.from('be_intl_participants').delete().eq('dossier_id', d.id).eq('user_id', p.user_id); }).then(chargerDetail, function (e) { say(msg(e)); }); } }, t('remove')) : null);
    })), form]);
  }
  function vuePaiementsDossier(d, w) {
    var lignes = st.paiements.filter(function (l) { return l.dossier_id === d.id; }), tot = totaux(lignes);
    var corps = [];
    if (!lignes.length) corps.push(el('p', { class: 'itl-vide' }, t('noLine')));
    else corps.push(tableLignes(lignes, w && peut('paiements'), d));
    Object.keys(tot).forEach(function (c) { corps.push(el('p', { class: 'itl-tot' }, t('total') + ' ' + c + ' : ' + money(tot[c].total, c) + ' · ' + t('k_paid') + ' ' + money(tot[c].encaisse, c) + ' · ' + t('k_due') + ' ' + money(tot[c].reste, c))); });
    if (lignes.some(function (l) { return l.nature === 'commission_agent' && (pctCommission(d, l) || 0) > 10; })) corps.push(el('p', { class: 'itl-note' }, t('capNote')));
    if (w && peut('paiements')) corps.push(formLigne(d));
    return boite(t('payH'), null, corps);
  }
  function tableLignes(lignes, w, d) {
    return el('div', { class: 'itl-table-w' }, el('table', { class: 'itl-table itl-table-pay' },
      el('thead', null, el('tr', null, [!d ? t('deal') : null, t('nature'), t('debtor') + ' → ' + t('creditor'), t('amount'), t('due'), t('status'), ''].filter(function (x) { return x !== null; }).map(function (h) { return el('th', { scope: 'col' }, h); }))),
      el('tbody', null, lignes.map(function (l) {
        var dos = d || st.dossiers.filter(function (x) { return x.id === l.dossier_id; })[0] || {}, pct = l.nature === 'commission_agent' ? pctCommission(dos, l) : null, late = enRetard(l);
        return el('tr', { class: late ? 'is-late' : l.statut === 'paye' ? 'is-paid' : '' },
          !d ? td(t('deal'), el('button', { type: 'button', class: 'itl-lnk', onclick: function () { ouvrirDossier(dos.id); } }, (dos.ref || '') + ' · ' + (dos.sujet_nom || ''))) : null,
          td(t('nature'), el('b', null, lib(NATURES, l.nature)), l.libelle ? el('small', null, l.libelle) : null, l.condition ? el('small', null, t('cond') + ' : ' + l.condition) : null),
          td(t('debtor'), l.debiteur + ' → ' + l.creancier),
          td(t('amount'), money(l.montant, l.devise), pct != null ? el('small', null, pct + ' %') : null, l.statut === 'paye' && l.paye_le ? el('small', null, t('paidOn') + ' ' + dateL(l.paye_le)) : null),
          td(t('due'), l.echeance ? dateL(l.echeance) : '—'),
          td(t('status'), w ? el('select', { class: 'itl-in itl-sel-s', 'aria-label': t('status'), onchange: function (e) { majLigne(l, { statut: e.target.value }); } }, options(PSTATUTS, late && l.statut !== 'en_retard' ? 'en_retard' : l.statut))
            : el('span', { class: 'itl-puce' + (late ? ' itl-alerte' : l.statut === 'paye' ? ' itl-ok' : '') }, lib(PSTATUTS, late ? 'en_retard' : l.statut))),
          td('', w && l.statut !== 'paye' ? el('button', { type: 'button', class: 'itl-btn itl-sm', onclick: function () {
            var r = prompt(t('ref'), l.justificatif || ''); if (r === null) return; majLigne(l, { statut: 'paye', justificatif: txt(r, 500) });
          } }, t('markPaid')) : l.justificatif ? el('small', null, l.justificatif) : null));
      }))));
  }
  function majLigne(l, patch) {
    db(function (c) { return c.from('be_intl_paiements').update(patch).eq('id', l.id).select().single(); }).then(function (x) {
      st.paiements = st.paiements.map(function (y) { return y.id === x.id ? x : y; }); say(t('saved')); chargerDetail(); redraw();
    }, function (e) { say(msg(e)); redraw(); });
  }
  function formLigne(d) {
    var f = el('form', { class: 'itl-form itl-form-l', onsubmit: function (e) {
      e.preventDefault(); var v = function (n) { return f.elements[n].value; };
      var row = { dossier_id: d.id, nature: v('nature'), libelle: txt(v('libelle'), 200), debiteur: txt(v('debiteur'), 160), creancier: txt(v('creancier'), 160), montant: Number(v('montant')),
        devise: (String(v('devise') || d.devise).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3)) || 'EUR', echeance: v('echeance') || null, condition: txt(v('condition'), 300) };
      if (!row.debiteur || !row.creancier || !(row.montant >= 0) || v('montant') === '') { say(t('debtor') + ', ' + t('creditor') + ', ' + t('amount') + ' ?'); return; }
      var b = f.querySelector('button[type=submit]'); b.disabled = true;
      db(function (c) { return c.from('be_intl_paiements').insert(row).select().single(); }).then(function (x) { st.paiements.push(x); say(t('saved')); chargerDetail(); redraw(); }, function (er) { b.disabled = false; say(msg(er)); });
    } },
      el('h3', { class: 'itl-h3' }, t('addLine')),
      el('div', { class: 'itl-2' }, choix(t('nature'), 'nature', NATURES, 'indemnite_transfert'), champ(t('label'), 'libelle', '')),
      el('div', { class: 'itl-2' }, champ(t('debtor'), 'debiteur', d.club_cible || '', { required: true }), champ(t('creditor'), 'creancier', d.club_origine || '', { required: true })),
      el('div', { class: 'itl-3' }, champ(t('amount'), 'montant', '', { type: 'number', min: '0', step: '0.01', required: true, inputmode: 'decimal' }), champ(t('currency'), 'devise', d.devise || 'EUR', { maxlength: '3', list: 'itl-devises' }), champ(t('due'), 'echeance', '', { type: 'date' })),
      el('datalist', { id: 'itl-devises' }, ['EUR', 'GBP', 'USD', 'CHF', 'SAR', 'AED', 'QAR', 'TRY', 'BRL', 'XOF', 'MAD', 'JPY'].map(function (c) { return el('option', { value: c }); })),
      champ(t('cond'), 'condition', '', { placeholder: lang === 'fr' ? 'Ex. après 20 matchs officiels' : 'e.g. after 20 official matches' }),
      d.validation_juridique ? null : el('p', { class: 'itl-muted itl-d' }, t('bePlusNote')),
      el('div', { class: 'itl-row' }, el('button', { type: 'submit', class: 'itl-btn' }, t('add'))));
    return f;
  }
  function vueActivite(d) {
    var f = el('form', { class: 'itl-form', onsubmit: function (e) {
      e.preventDefault(); var tx = txt(f.elements.tx.value, 4000), li = lienSur(f.elements.li.value);
      if (!tx && !li) return; if (f.elements.li.value && !li) { say(t('docLink')); return; }
      db(function (c) { return c.from('be_intl_evenements').insert({ dossier_id: d.id, auteur_id: moi(), type: li ? 'document' : 'note', texte: tx || li, lien: li || null }); }).then(function () { f.reset(); chargerDetail(); }, function (er) { say(msg(er)); });
    } }, zone(t('note'), 'tx', ''), el('div', { class: 'itl-inline' }, el('input', { class: 'itl-in', name: 'li', type: 'url', inputmode: 'url', placeholder: t('docLink'), 'aria-label': t('docLink') }), el('button', { type: 'submit', class: 'itl-btn itl-sm' }, t('post'))));
    var noms = {}; st.parts.forEach(function (p) { noms[p.user_id] = p.organisation; });
    return boite(t('actH'), null, [f, st.evts.length ? el('ol', { class: 'itl-fil' }, st.evts.map(function (ev) {
      return el('li', { class: 'itl-ev itl-ev-' + ev.type }, el('span', { class: 'itl-ev-h' }, heure(ev.cree_le) + (ev.auteur_id && noms[ev.auteur_id] ? ' · ' + noms[ev.auteur_id] : '')),
        el('span', { class: 'itl-ev-t' }, traduireEv(ev.texte)), ev.lien ? el('a', { href: ev.lien, target: '_blank', rel: 'noopener noreferrer' }, '↗ ' + ev.lien.replace(/^https:\/\//, '').slice(0, 60)) : null);
    })) : el('p', { class: 'itl-vide' }, t('noAct'))]);
  }
  // Les textes automatiques de la base (« contact → negociation ») sont affichés avec les libellés de la langue choisie
  function traduireEv(s) {
    return String(s || '').replace(/\b(contact|interet|mandat|negociation|offre|accord|medicale|signature|enregistrement|paiements|clos|abandonne)\b/g, function (m) { return lib(STAGES, m); })
      .replace(/\b(indemnite_transfert|prime_signature|prime_performance|commission_agent|indemnite_formation|contribution_solidarite|pourcentage_revente|frais_be)\b/g, function (m) { return lib(NATURES, m); })
      .replace(/\b(prevu|exigible|facture|paye|en_retard|litige|annule)\b/g, function (m) { return lib(PSTATUTS, m); })
      .replace(/^Deal opened · stage:/, lang === 'fr' ? 'Dossier ouvert · étape :' : 'Deal opened · stage:').replace(/^Payment line added/, lang === 'fr' ? 'Ligne de paiement ajoutée' : 'Payment line added');
  }

  // ---------------------------------------------------------------- Payments (tous dossiers)
  function vuePay() {
    var f = st.f, lignes = st.paiements.filter(function (l) { return (!f.statut || l.statut === f.statut) && (!f.retard || enRetard(l)); });
    var tot = totaux(st.paiements);
    return el('div', { class: 'itl-col' },
      el('div', { class: 'itl-row itl-row-h' }, el('h2', { class: 'itl-h2' }, t('tabs.pay')), el('button', { type: 'button', class: 'itl-btn itl-btn2', onclick: exporterPaiements }, t('csv'))),
      Object.keys(tot).length ? el('div', { class: 'itl-kpi' }, Object.keys(tot).map(function (c) {
        return el('div', { class: 'itl-kpi-c' + (tot[c].retard ? ' is-alerte' : '') }, el('span', null, c), el('b', null, money(tot[c].reste, c)), el('small', null, t('k_paid') + ' ' + money(tot[c].encaisse, c) + (tot[c].retard ? ' · ' + lib(PSTATUTS, 'en_retard') + ' ' + money(tot[c].retard, c) : '')));
      })) : null,
      el('div', { class: 'itl-filtres' },
        el('label', { class: 'itl-lab' }, el('span', { class: 'itl-lbl' }, t('status')), el('select', { class: 'itl-in', onchange: function (e) { f.statut = e.target.value; redraw(); } }, options(PSTATUTS, f.statut, t('allStatus')))),
        el('label', { class: 'itl-case itl-case-b' }, el('input', { type: 'checkbox', checked: f.retard, onchange: function (e) { f.retard = e.target.checked; redraw(); } }), t('onlyLate'))),
      lignes.length ? tableLignes(lignes, false, null) : el('p', { class: 'itl-vide' }, t('noLine')));
  }
  function exporterPaiements() {
    telecharger('be-transfer-desk-payments.csv', csv([['deal', 'subject', 'type', 'label', 'payer', 'payee', 'amount', 'currency', 'due', 'condition', 'status', 'paid', 'paid_on', 'reference']].concat(st.paiements.map(function (l) {
      var d = st.dossiers.filter(function (x) { return x.id === l.dossier_id; })[0] || {};
      return [d.ref, d.sujet_nom, l.nature, l.libelle, l.debiteur, l.creancier, l.montant, l.devise, l.echeance, l.condition, enRetard(l) ? 'en_retard' : l.statut, l.montant_paye, l.paye_le, l.justificatif];
    }))));
  }

  // ---------------------------------------------------------------- Partners, Compliance, My access
  function vuePartners() {
    var q = (st.f.pq || '').toLowerCase();
    var liste = st.annuaire.filter(function (m) { return !q || [m.organisation, m.pays, m.ville, m.type, (m.disciplines || []).join(' ')].join(' ').toLowerCase().indexOf(q) >= 0; });
    return el('div', { class: 'itl-col' }, el('h2', { class: 'itl-h2' }, t('tabs.partners')),
      el('label', { class: 'itl-lab' }, el('span', { class: 'itl-lbl' }, t('search')), el('input', { class: 'itl-in', type: 'search', value: st.f.pq || '', 'data-k': 'pq', oninput: function (e) { st.f.pq = e.target.value; clearTimeout(st.tq); st.tq = setTimeout(redrawFocus('pq'), 250); } })),
      liste.length ? el('div', { class: 'itl-grille' }, liste.map(function (m) {
        return el('article', { class: 'itl-pcarte' }, el('span', { class: 'itl-k2' }, lib(MTYPES, m.type) + ' · ' + [m.ville, m.pays].filter(Boolean).join(', ')), el('h3', { class: 'itl-h3' }, m.organisation),
          el('span', { class: 'itl-puces' }, m.licence_verifiee ? el('span', { class: 'itl-puce itl-ok' }, '✓ ' + t('verified')) : null, (m.disciplines || []).map(function (x) { return el('span', { class: 'itl-puce' }, x); }), el('span', { class: 'itl-puce' }, (m.langue || 'en').toUpperCase())),
          m.presentation ? el('p', { class: 'itl-desc' }, m.presentation) : null, lienSur(m.site_web) ? el('a', { href: lienSur(m.site_web), target: '_blank', rel: 'noopener noreferrer' }, '↗ ' + m.site_web.replace(/^https:\/\//, '')) : null);
      })) : el('p', { class: 'itl-vide' }, t('noPartner')));
  }
  function vueRules() {
    return el('div', { class: 'itl-col' }, el('h2', { class: 'itl-h2' }, t('rulesT')),
      el('div', { class: 'itl-grille' }, RULES.map(function (r) { return el('article', { class: 'itl-pcarte' }, el('h3', { class: 'itl-h3' }, r[LI()]), el('p', { class: 'itl-desc' }, r[2 + LI()])); })),
      el('p', { class: 'itl-note' }, t('disclaimer')));
  }
  function vueMe() { return boite(t('tabs.me'), null, formMembre()); }

  // ---------------------------------------------------------------- fenêtre modale
  function modal(titre, corps) {
    fermerModal();
    var m = el('div', { class: 'itl-modal', onclick: function (e) { if (e.target === m) fermerModal(); } },
      el('div', { class: 'itl-modal-c', role: 'dialog', 'aria-modal': 'true', 'aria-label': titre },
        el('div', { class: 'itl-modal-h' }, el('h2', { class: 'itl-h2' }, titre), el('button', { type: 'button', class: 'itl-lnk', onclick: fermerModal }, t('close'))),
        el('div', { class: 'itl-modal-b' }, corps)));
    st.root.appendChild(m); var i = m.querySelector('input,select,textarea'); if (i) i.focus();
  }
  function fermerModal() { var m = st && st.root.querySelector('.itl-modal'); if (m) m.remove(); }

  // ---------------------------------------------------------------- administration (onglet ajouté à Écosystème BE+)
  var ad = { charge: false, err: '', membres: [], dossiers: [], chiffres: null, filtre: 'demande' };
  var HABS = [['dossiers', 'Ouvrir et suivre des dossiers'], ['annuaire', 'Voir l’annuaire des partenaires'], ['paiements', 'Gérer l’échéancier (primes, commissions, encaissements)'], ['inviter', 'Inviter des partenaires dans ses dossiers']];
  function libFr(liste, id) { for (var i = 0; i < liste.length; i++) if (liste[i][0] === id) return liste[i][2] || liste[i][1]; return id === ABANDON[0] ? ABANDON[2] : (id || ''); }
  function habCases(E, val, onChange) {
    var v = (val || []).slice();
    return E('div', { style: 'display:flex;flex-direction:column;gap:.2rem;margin:.4rem 0' }, HABS.map(function (h) {
      return E('label', { style: 'display:flex;gap:.45rem;align-items:center;min-height:32px' }, E('input', { type: 'checkbox', checked: v.indexOf(h[0]) >= 0 ? 'checked' : null, onchange: function (e) {
        var i = v.indexOf(h[0]); if (e.target.checked && i < 0) v.push(h[0]); if (!e.target.checked && i >= 0) v.splice(i, 1); onChange(v.slice());
      } }), h[1]);
    }));
  }
  function adCharger(ctx) {
    ad.charge = true; ad.err = '';
    Promise.all([ctx.db(function (c) { return c.rpc('be_intl_admin_membres'); }), ctx.db(function (c) { return c.from('be_intl_dossiers').select('*').order('maj_le', { ascending: false }).limit(1000); }), ctx.db(function (c) { return c.rpc('be_intl_chiffres'); })])
      .then(function (r) { ad.membres = r[0] || []; ad.dossiers = r[1] || []; ad.chiffres = r[2] || {}; ctx.render(); }, function (e) { ad.err = estSql(e) ? 'sql' : msg(e); ctx.render(); });
  }
  function adVue(ctx, infos) {
    var E = ctx.E, out = [];
    if (!ad.charge) { adCharger(ctx); return [E('p', {}, 'Chargement…')]; }
    if (ad.err === 'sql') return [E('div', { class: 'cba-card' }, E('strong', {}, 'Une étape à faire une seule fois (2 minutes)'),
      E('ol', { style: 'line-height:1.8;margin:.5rem 0 .8rem;padding-left:1.2rem' },
        E('li', {}, 'Ouvrez supabase.com, puis le projet Casa Besports, puis « SQL Editor » › « New query ».'),
        E('li', {}, 'Sur GitHub, ouvrez supabase/international.sql, cliquez « Copy raw file », collez tout dans Supabase.'),
        E('li', {}, 'Cliquez « Run ». Le message « Success » s’affiche. Revenez ici et cliquez « Actualiser ».')),
      E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { ad.charge = false; ctx.render(); } }, 'Actualiser'))];
    if (ad.err) return [E('div', { class: 'cba-note' }, ad.err), E('button', { type: 'button', class: 'cba-btn', onclick: function () { ad.charge = false; ctx.render(); } }, 'Réessayer')];
    var k = ad.chiffres || {}, rel = function () { ad.charge = false; ctx.render(); };
    var sv = function (p, ok) { return ctx.db(p).then(function (r) { ctx.toast(ok || 'Enregistré'); rel(); return r; }, function (e) { ctx.toast(msg(e)); }); };
    var E2 = eco(), mod = E2 && E2._etat && E2._etat.modules && E2._etat.modules.international, etat = mod ? mod.etat : '';
    out.push(E('div', { class: 'cba-card' }, E('strong', {}, 'BE+ International · Transfer Desk'),
      E('p', { class: 'cba-sub' }, 'Espace réservé aux partenaires internationaux (transferts de joueurs et de dirigeants), en anglais d’office, français avec le bouton en haut à droite. Seuls les partenaires que vous validez ici y entrent, avec leur compte pro ou perso.'),
      E('p', { class: 'cba-sub' }, 'État : ' + (etat === 'disponible' ? 'En service (partenaires validés uniquement)' : etat ? etat + ' (Écosystème BE+ › Modules)' : '—') + ' · Lien à donner : ' + location.origin + '/#/international'),
      E('div', { class: 'eco-ad-row' }, E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { ouvrir(); } }, 'Ouvrir le Transfer Desk'),
        E('button', { type: 'button', class: 'cba-btn', onclick: function () { try { navigator.clipboard.writeText(location.origin + '/#/international'); ctx.toast('Lien copié'); } catch (e) {} } }, 'Copier le lien'))));
    out.push(E('div', { class: 'eco-ad-tuiles' }, [['Demandes d’accès', k.demandes || 0], ['Partenaires actifs', k.partenaires || 0], ['Pays', k.pays || 0], ['Dossiers ouverts', k.dossiers_ouverts || 0], ['Signés', k.signatures || 0], ['Mineurs suivis', k.mineurs || 0], ['Paiements en retard', k.en_retard || 0], ['Litiges', k.litiges || 0]]
      .map(function (x) { return E('div', { class: 'eco-ad-tuile' }, E('span', {}, x[0]), E('b', {}, String(x[1]))); })));
    // Donner un accès directement à un compte existant
    var g = ad.g = ad.g || { email: '', org: '', pays: '', type: 'club', compte: 'pro', hab: HABS.map(function (h) { return h[0]; }), exp: '' };
    var champA = function (l, k2, type) { return E('label', { class: 'eco-ad-l' }, l, E('input', { class: 'cba-in', type: type || 'text', value: g[k2], oninput: function (e) { g[k2] = e.target.value; } })); };
    var selA = function (l, k2, liste) { return E('label', { class: 'eco-ad-l' }, l, E('select', { class: 'cba-in', onchange: function (e) { g[k2] = e.target.value; } }, liste.map(function (o) { return E('option', { value: o[0], selected: g[k2] === o[0] ? 'selected' : null }, o[2] || o[1]); }))); };
    out.push(E('details', { class: 'cba-card' }, E('summary', {}, E('strong', {}, '+ Donner un accès directement (sans attendre sa demande)')),
      E('p', { class: 'cba-sub' }, 'La personne doit déjà avoir un compte sur casabesports.fr (pro ou perso). Saisissez l’adresse e-mail de ce compte.'),
      champA('Adresse e-mail du compte', 'email', 'email'), champA('Organisation', 'org'), champA('Pays', 'pays'),
      selA('Type', 'type', MTYPES), selA('Compte', 'compte', [['pro', 'Professionnel'], ['perso', 'Personnel']]),
      habCases(E, g.hab, function (v) { g.hab = v; }), champA('Fin de l’accès (facultatif)', 'exp', 'date'),
      E('div', { class: 'eco-ad-row' }, E('button', { type: 'button', class: 'cba-btn pri', onclick: function () {
        if (!g.email.trim() || !g.org.trim() || !g.pays.trim()) { ctx.toast('Adresse, organisation et pays sont obligatoires.'); return; }
        sv(function (c) { return c.rpc('be_intl_admin_donner', { p_email: g.email.trim(), p_organisation: g.org.trim(), p_pays: g.pays.trim(), p_type: g.type, p_compte: g.compte, p_habilitations: g.hab, p_expire: g.exp || null }); }, 'Accès donné').then(function (r) { if (r) ad.g = null; });
      } }, 'Donner l’accès'))));
    // demandes et partenaires
    var filtres = [['demande', 'En attente'], ['actif', 'Actifs'], ['suspendu', 'Suspendus'], ['refuse', 'Refusés'], ['', 'Tous']];
    out.push(E('div', { class: 'eco-ad-nav' }, filtres.map(function (f) { var n = f[0] ? ad.membres.filter(function (m) { return m.statut === f[0]; }).length : ad.membres.length; return E('button', { type: 'button', class: 'cba-btn sm' + (ad.filtre === f[0] ? ' pri' : ''), onclick: function () { ad.filtre = f[0]; ctx.render(); } }, f[1] + ' (' + n + ')'); })));
    var ms = ad.membres.filter(function (m) { return !ad.filtre || m.statut === ad.filtre; });
    if (!ms.length) out.push(E('p', { class: 'cba-sub' }, ad.filtre === 'demande' ? 'Aucune demande en attente.' : 'Aucune fiche.'));
    ms.forEach(function (m) {
      var maj = function (patch, ok) { return sv(function (c) { return c.from('be_intl_membres').update(patch).eq('user_id', m.user_id); }, ok); };
      var hab = (m.habilitations || HABS.map(function (h) { return h[0]; })).slice(), exp = m.acces_expire || '', cpt = m.compte || 'pro';
      out.push(E('div', { class: 'cba-card' }, E('strong', {}, m.organisation + ' · ' + m.pays),
        E('p', { class: 'cba-sub' }, [m.nom, m.fonction, libFr(MTYPES, m.type), 'compte ' + (cpt === 'perso' ? 'perso' : 'pro'), m.email, m.site_web].filter(Boolean).join(' · ')),
        E('p', { class: 'cba-sub' }, 'Licence : ' + libFr(LICENCES, m.licence_type) + (m.licence_numero ? ' n° ' + m.licence_numero : '') + (m.licence_autorite ? ' (' + m.licence_autorite + ')' : '') + (m.licence_expire ? ', expire le ' + m.licence_expire : '') + (m.licence_verifiee ? ' · ✓ vérifiée' : ' · non vérifiée')),
        m.presentation ? E('p', { class: 'cba-sub' }, m.presentation) : null,
        E('p', { class: 'cba-sub' }, 'Statut : ' + libFr(MSTATUTS, m.statut) + ' · demande du ' + (m.cree_le || '').slice(0, 10) + ' · ' + (m.dossiers || 0) + ' dossier(s)' + (m.acces_expire ? ' · accès jusqu’au ' + m.acces_expire : '')),
        E('div', { class: 'eco-ad-row' },
          m.statut !== 'actif' ? E('button', { type: 'button', class: 'cba-btn sm pri', onclick: function () { maj({ statut: 'actif', habilitations: hab, acces_expire: exp || null, compte: cpt }, 'Accès validé'); } }, 'Valider l’accès') : null,
          m.statut === 'actif' ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { maj({ statut: 'suspendu' }, 'Accès suspendu'); } }, 'Suspendre') : null,
          m.statut === 'demande' ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { var n = prompt('Motif (visible de vous seul) :', m.note_admin || ''); if (n === null) return; maj({ statut: 'refuse', note_admin: n || null }, 'Demande refusée'); } }, 'Refuser') : null,
          m.licence_numero ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { maj({ licence_verifiee: !m.licence_verifiee }, m.licence_verifiee ? 'Vérification retirée' : 'Licence vérifiée'); } }, m.licence_verifiee ? 'Retirer « licence vérifiée »' : 'Licence vérifiée ✓') : null),
        E('details', {}, E('summary', { class: 'cba-sub', style: 'cursor:pointer' }, 'Habilitations, compte et durée'),
          habCases(E, hab, function (v) { hab = v; }),
          E('label', { class: 'eco-ad-l' }, 'Compte', E('select', { class: 'cba-in', onchange: function (e) { cpt = e.target.value; } }, [['pro', 'Professionnel'], ['perso', 'Personnel']].map(function (o) { return E('option', { value: o[0], selected: cpt === o[0] ? 'selected' : null }, o[1]); }))),
          E('label', { class: 'eco-ad-l' }, 'Fin de l’accès (vide = sans limite)', E('input', { class: 'cba-in', type: 'date', value: exp, oninput: function (e) { exp = e.target.value; } })),
          E('div', { class: 'eco-ad-row' }, E('button', { type: 'button', class: 'cba-btn sm pri', onclick: function () { maj({ habilitations: hab, acces_expire: exp || null, compte: cpt }, 'Habilitations enregistrées'); } }, 'Enregistrer les habilitations')))));
    });
    out.push(E('div', { class: 'cba-card' }, E('strong', {}, 'À savoir avant d’ouvrir à des partenaires'),
      E('ul', { style: 'margin:.4rem 0;padding-left:1.1rem;line-height:1.6' },
        E('li', {}, 'Mettre en relation des parties pour un contrat sportif est réservé aux agents licenciés (Code du sport L222-7 ; licence FIFA pour le football international). Exercer sans licence est un délit.'),
        E('li', {}, 'Casa Besports ne doit donc pas prendre de commission sur un transfert : la base refuse toute ligne « Frais BE+ » tant que vous n’avez pas coché la validation juridique du dossier, à faire seulement après avis d’un avocat.'),
        E('li', {}, 'Ce qui reste possible sans licence : vendre l’accès à l’outil (abonnement fixe, sans lien avec le montant des transferts), à faire confirmer par un avocat.'),
        E('li', {}, 'Mineurs : accord parental, aucune commission d’agent, transfert international seulement avec une exception FIFA (art. 19). La FIFA annonce un nouveau système de transferts au 1er janvier 2027 : relire les règles à ce moment-là.'))));
    // dossiers
    out.push(E('h2', { class: 'cba-h', style: 'font-size:18px;margin-top:1rem' }, 'Dossiers (' + ad.dossiers.length + ')'));
    ad.dossiers.forEach(function (d) {
      out.push(E('div', { class: 'cba-card' }, E('strong', {}, d.ref + ' · ' + d.sujet_nom + (d.mineur ? ' · MINEUR' : '')),
        E('p', { class: 'cba-sub' }, [libFr(OPERATIONS, d.operation), [d.club_origine || d.pays_origine, d.club_cible || d.pays_cible].filter(Boolean).join(' → '), libFr(STAGES, d.etape), d.montant_transfert != null ? money(d.montant_transfert, d.devise) : ''].filter(Boolean).join(' · ')),
        E('div', { class: 'eco-ad-row' },
          E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { ouvrir({ dossier: d.id }); } }, 'Ouvrir'),
          E('button', { type: 'button', class: 'cba-btn sm', onclick: function () {
            if (!d.validation_juridique && !confirm('Cocher la validation juridique autorise une rémunération de Casa Besports sur ce transfert. À faire seulement après l’avis écrit d’un avocat. Continuer ?')) return;
            sv(function (c) { return c.from('be_intl_dossiers').update({ validation_juridique: !d.validation_juridique }).eq('id', d.id); }, d.validation_juridique ? 'Validation retirée' : 'Validation juridique cochée');
          } }, d.validation_juridique ? '✓ Validation juridique (retirer)' : 'Validation juridique'),
          E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { sv(function (c) { return c.rpc('be_intl_vers_registre', { p_dossier: d.id }); }, 'Inscrit au registre des intermédiations').then(function () { if (infos && infos.recharger) infos.recharger(); }); } }, d.intermediation_id ? 'Au registre ✓' : 'Inscrire au registre'))));
    });
    return out;
  }
  if (typeof window !== 'undefined') {
    window.CasaEcoOnglets = window.CasaEcoOnglets || [];
    if (!window.CasaEcoOnglets.some(function (x) { return x.id === 'intl'; }))
      window.CasaEcoOnglets.push({ id: 'intl', label: function () { var n = ad.chiffres && ad.chiffres.demandes || 0; return 'International' + (n ? ' (' + n + ')' : ''); }, vue: function (ctx, infos) { return adVue(ctx, infos); } });
  }

  // ---------------------------------------------------------------- styles (charte BE+ : bleu de rade, or, League Spartan, angles droits)
  function injecterStyles() {
    if (document.getElementById('itl-css')) return;
    var s = document.createElement('style'); s.id = 'itl-css';
    s.textContent = [
      '#intl{--i-rade:var(--rade,#10283a);--i-or:var(--sun,#f2b33d);--i-herbe:var(--herbe,#2f6b4f);position:fixed;inset:0;z-index:9060;background:var(--bg,#eef2f1);color:var(--text,#142b3b);display:flex;flex-direction:column;font-family:Inter,system-ui,sans-serif;font-size:15px;line-height:1.5}',
      '#intl *{box-sizing:border-box;border-radius:0}',
      '.itl-top{display:flex;align-items:center;gap:.7rem;background:var(--i-rade);color:#fff;padding:calc(.6rem + env(safe-area-inset-top,0px)) max(14px,env(safe-area-inset-right,0px)) .6rem max(16px,env(safe-area-inset-left,0px));border-bottom:3px solid var(--i-or)}',
      '.itl-brand{display:flex;flex-direction:column;flex:1;min-width:0}.itl-brand b{font:800 19px/1.1 "League Spartan",sans-serif;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.itl-desk{color:var(--i-or)}',
      '.itl-k{display:block;font:700 11px/1.2 "Barlow Condensed","League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.12em;color:#c9d6dd;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.itl-top .eco-etat{font-size:11px;padding:.2rem .45rem;border:1px solid var(--i-or);color:var(--i-or);text-transform:uppercase;letter-spacing:.05em}@media(max-width:760px){.itl-top .eco-etat{display:none}.itl-sep,.itl-k{display:none}.itl-brand b{display:flex;flex-direction:column;font-size:16px}}',
      '.itl-lang{display:inline-flex;align-items:center;gap:.35rem;min-height:40px;min-width:64px;justify-content:center;padding:.35rem .7rem;border:1.5px solid var(--i-or);background:transparent;color:var(--i-or);font:800 13px/1 "League Spartan",sans-serif;letter-spacing:.06em;cursor:pointer}.itl-lang:hover,.itl-lang:focus-visible{background:var(--i-or);color:var(--i-rade)}.itl-globe{display:inline-flex}',
      '.itl-x{min-height:40px;min-width:40px;border:1.5px solid rgba(255,255,255,.55);background:transparent;color:#fff;font:700 16px/1 sans-serif;cursor:pointer}.itl-x:hover,.itl-x:focus-visible{background:#fff;color:var(--i-rade)}',
      '.itl-tabs{display:flex;overflow-x:auto;background:var(--surface,#fff);border-bottom:1px solid var(--line,#d3dedc);padding:0 max(8px,env(safe-area-inset-left,0px));scrollbar-width:none}.itl-tabs::-webkit-scrollbar{display:none}',
      '.itl-tab{flex:none;display:inline-flex;align-items:center;gap:.35rem;min-height:46px;padding:.6rem .9rem;border:0;border-bottom:3px solid transparent;background:none;color:var(--muted,#587080);font:800 13px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.04em;cursor:pointer}.itl-tab.is-on{color:var(--ink,#10283a);border-bottom-color:var(--i-or)}',
      '.itl-pastille{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 4px;background:#b3261e;color:#fff;font:800 11px/1 "League Spartan",sans-serif}',
      '.itl-main{flex:1;overflow:auto;-webkit-overflow-scrolling:touch}.itl-wrap{max-width:1240px;margin:0 auto;padding:1.1rem max(16px,env(safe-area-inset-right,0px)) calc(3rem + env(safe-area-inset-bottom,0px)) max(16px,env(safe-area-inset-left,0px))}',
      '.itl-col{display:flex;flex-direction:column;gap:1rem;min-width:0}',
      '.itl-hero{background:radial-gradient(120% 100% at 85% 0%,#1d4561 0%,#10283a 55%,#0b1c29 100%);color:#fff;padding:1.4rem 1.2rem;border-bottom:3px solid var(--i-or)}.itl-hero p{color:#d6e2e7;max-width:68ch;margin:.4rem 0 .8rem}',
      '.itl-hero-l{list-style:none;display:flex;flex-wrap:wrap;gap:.3rem;margin:0;padding:0;counter-reset:s}.itl-hero-l li{counter-increment:s;font:700 12px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.04em;padding:.35rem .5rem;border:1px solid rgba(242,179,61,.6);color:var(--i-or)}.itl-hero-l li::before{content:counter(s) ". ";color:#fff}',
      '.itl-h1{font:800 clamp(22px,3.6vw,32px)/1.1 "League Spartan",sans-serif;text-transform:uppercase;margin:.2rem 0}.itl-h2{font:800 17px/1.2 "League Spartan",sans-serif;text-transform:uppercase;margin:0}.itl-h3{font:800 15px/1.25 "League Spartan",sans-serif;margin:.6rem 0 .2rem;text-transform:uppercase;letter-spacing:.02em}',
      '.itl-k2{display:block;font:700 11.5px/1.3 "Barlow Condensed","League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.1em;color:var(--muted,#587080)}',
      '.itl-box{background:var(--surface,#fff);border:1px solid var(--line,#d3dedc);padding:1rem;min-width:0}.itl-box-h{display:flex;justify-content:space-between;gap:.8rem;align-items:flex-start;margin-bottom:.6rem;flex-wrap:wrap}',
      '.itl-muted{color:var(--muted,#587080);font-size:13.5px;margin:.2rem 0 0}.itl-d{font-size:12.5px}.itl-vide{color:var(--muted,#587080);font-style:italic;margin:.2rem 0}',
      '.itl-note{background:rgba(242,179,61,.16);border-left:3px solid var(--i-or);padding:.6rem .75rem;font-size:13.5px;margin:.3rem 0}.itl-note-w{background:rgba(179,38,30,.08);border-left-color:#b3261e}',
      '.itl-kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:1px;background:var(--line,#d3dedc);border:1px solid var(--line,#d3dedc)}.itl-kpi-c{background:var(--surface,#fff);padding:.75rem .85rem;display:flex;flex-direction:column;min-width:0}',
      '.itl-kpi-c span{font-size:11.5px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted,#587080)}.itl-kpi-c b{font:800 22px/1.15 "League Spartan",sans-serif;color:var(--ink,#10283a);overflow-wrap:anywhere}.itl-kpi-c small{font-size:12px;color:var(--muted,#587080)}.itl-kpi-c.is-alerte b{color:#b3261e}',
      '.itl-btn{display:inline-flex;align-items:center;justify-content:center;min-height:42px;padding:.5rem .95rem;border:2px solid var(--i-rade);background:var(--i-rade);color:#fff;font:800 13px/1.1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.03em;cursor:pointer;text-align:center}',
      '.itl-btn:hover,.itl-btn:focus-visible{background:#1d4561}.itl-btn:disabled{opacity:.55;cursor:wait}.itl-btn2{background:transparent;color:var(--ink,#10283a)}.itl-btn2:hover,.itl-btn2:focus-visible{background:rgba(16,40,58,.07)}',
      '.itl-btn-clair{border-color:var(--i-or);background:transparent;color:var(--i-or)}.itl-btn-clair:hover{background:var(--i-or);color:var(--i-rade)}.itl-sm{min-height:36px;padding:.35rem .7rem;font-size:12px}.itl-danger{border-color:#b3261e;color:#b3261e}',
      '.itl-lnk{align-self:flex-start;background:none;border:0;padding:.2rem 0;color:var(--ink,#10283a);text-decoration:underline;font:inherit;font-size:13.5px;cursor:pointer;text-align:left}',
      '.itl-row{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center}.itl-row-h{justify-content:space-between}',
      '.itl-2{display:grid;grid-template-columns:1fr 1fr;gap:0 .7rem}.itl-3{display:grid;grid-template-columns:1.2fr 1fr .6fr;gap:0 .7rem}@media(max-width:600px){.itl-2,.itl-3{grid-template-columns:1fr}}',
      '.itl-lab{display:flex;flex-direction:column;gap:.25rem;margin:.4rem 0;min-width:0}.itl-lbl{font:800 11.5px/1.2 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.05em;color:var(--ink,#10283a)}',
      '.itl-in{width:100%;min-height:42px;padding:.5rem .6rem;border:1.5px solid var(--line,#b9c8c6);background:var(--surface,#fff);color:inherit;font:inherit;font-size:16px}.itl-in:focus{outline:3px solid var(--i-or);outline-offset:0;border-color:var(--i-rade)}.itl-ta{min-height:84px;resize:vertical}',
      '.itl-case{display:flex;align-items:flex-start;gap:.5rem;min-height:36px;font-size:14px;cursor:pointer}.itl-case input{width:20px;height:20px;flex:none;margin-top:.1rem;accent-color:var(--i-herbe)}.itl-case span{display:flex;flex-direction:column}.itl-case small{color:var(--muted,#587080);font-size:12.5px}.itl-case-b{align-self:end;margin-bottom:.5rem}',
      '.itl-filtres{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:0 .8rem;align-items:end}',
      '.itl-board{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(220px,1fr);gap:.6rem;overflow-x:auto;padding-bottom:.5rem;scroll-snap-type:x proximity}',
      '.itl-colonne{background:rgba(16,40,58,.05);border-top:3px solid var(--i-rade);padding:.5rem;display:flex;flex-direction:column;gap:.45rem;min-height:120px;scroll-snap-align:start}',
      '.itl-col-h{display:flex;justify-content:space-between;align-items:center;font:800 12px/1.2 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.04em;margin:0 0 .2rem}.itl-n{background:var(--i-rade);color:var(--i-or);padding:.1rem .4rem}',
      '.itl-carte{display:flex;flex-direction:column;gap:.15rem;text-align:left;background:var(--surface,#fff);border:1px solid var(--line,#d3dedc);border-left:3px solid var(--i-or);padding:.6rem .7rem;font:inherit;color:inherit;cursor:pointer}.itl-carte:hover,.itl-carte:focus-visible{box-shadow:0 2px 0 var(--i-rade)}',
      '.itl-carte b{font:800 15px/1.2 "League Spartan",sans-serif}.itl-carte-ref{font-size:11px;letter-spacing:.06em;color:var(--muted,#587080)}.itl-carte-s{font-size:12.5px;color:var(--muted,#587080)}',
      '.itl-puces{display:flex;flex-wrap:wrap;gap:.25rem;margin-top:.2rem}.itl-puce{display:inline-block;padding:.1rem .4rem;border:1px solid var(--line,#c4d2d0);font-size:11.5px;line-height:1.4;background:var(--surface,#fff);margin-left:.25rem}.itl-puces .itl-puce{margin-left:0}',
      '.itl-ok{background:var(--i-herbe);color:#fff;border-color:var(--i-herbe);font-weight:700}.itl-warn{background:rgba(242,179,61,.3);border-color:var(--i-or);font-weight:700}.itl-alerte{background:#b3261e;color:#fff;border-color:#b3261e;font-weight:700}',
      '.itl-table-w{overflow-x:auto;border:1px solid var(--line,#d3dedc);background:var(--surface,#fff)}.itl-table{width:100%;border-collapse:collapse;font-size:14px}',
      '.itl-table th{text-align:left;font:800 11.5px/1.2 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.05em;color:var(--muted,#587080);padding:.6rem .7rem;border-bottom:2px solid var(--i-rade);white-space:nowrap}',
      '.itl-table td{padding:.6rem .7rem;border-top:1px solid var(--line,#e2e9e7);vertical-align:top}.itl-table td small{display:block;color:var(--muted,#587080);font-size:12px}.itl-table tbody tr[tabindex]{cursor:pointer}.itl-table tbody tr[tabindex]:hover,.itl-table tbody tr:focus-visible{background:rgba(242,179,61,.1)}',
      '.itl-table tr.is-late td:first-child{box-shadow:inset 3px 0 0 #b3261e}.itl-table tr.is-paid td{color:var(--muted,#587080)}.itl-sel-s{min-height:36px;padding:.3rem .4rem;font-size:13.5px;min-width:120px}',
      '@media(max-width:700px){.itl-table thead{display:none}.itl-table,.itl-table tbody,.itl-table tr,.itl-table td{display:block;width:100%}.itl-table tr{border-top:1px solid var(--line,#d3dedc);padding:.4rem 0}.itl-table td{border:0;padding:.25rem .7rem;display:grid;grid-template-columns:34% minmax(0,1fr);gap:.5rem}.itl-table td::before{content:attr(data-l);font:800 11px/1.4 "League Spartan",sans-serif;text-transform:uppercase;color:var(--muted,#587080)}.itl-table td[data-l=""]{display:block}.itl-table td[data-l=""]::before{content:none}}',
      '.itl-dhead{display:flex;flex-wrap:wrap;justify-content:space-between;gap:1rem;background:radial-gradient(120% 100% at 90% 0%,#1d4561 0%,#10283a 60%,#0b1c29 100%);color:#fff;padding:1.1rem 1.2rem;border-bottom:3px solid var(--i-or)}',
      '.itl-dhead .itl-k2{color:var(--i-or)}.itl-dhead p{margin:.2rem 0;color:#d6e2e7}.itl-route{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;font:700 15px/1.3 "League Spartan",sans-serif;color:#fff !important}.itl-fl{color:var(--i-or)}',
      '.itl-dhead-m{display:flex;flex-direction:column;align-items:flex-end;gap:.3rem}.itl-dhead-m b{font:800 26px/1 "League Spartan",sans-serif;color:var(--i-or)}@media(max-width:600px){.itl-dhead-m{align-items:flex-start}}',
      '.itl-steps-w{overflow-x:auto;padding-bottom:.3rem}.itl-steps{list-style:none;display:grid;grid-template-columns:repeat(11,minmax(84px,1fr));gap:0;margin:0;padding:0;min-width:900px}',
      '.itl-step{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;gap:.25rem;padding:0 .2rem;font-size:12px;color:var(--muted,#587080)}',
      '.itl-step::before{content:"";position:absolute;top:14px;left:-50%;width:100%;height:2px;background:var(--line,#c4d2d0);z-index:0}.itl-step:first-child::before{display:none}.itl-step.is-done::before,.itl-step.is-on::before{background:var(--i-herbe)}',
      '.itl-dot{position:relative;z-index:1;width:30px;height:30px;display:flex;align-items:center;justify-content:center;background:var(--surface,#fff);border:2px solid var(--line,#c4d2d0);font:800 12px/1 "League Spartan",sans-serif}',
      '.itl-step.is-done .itl-dot{background:var(--i-herbe);border-color:var(--i-herbe);color:#fff}.itl-step.is-on .itl-dot{background:var(--i-or);border-color:var(--i-rade);color:var(--i-rade);box-shadow:0 0 0 3px rgba(242,179,61,.35)}.itl-step.is-on{color:var(--ink,#10283a);font-weight:700}',
      '.itl-step-t{line-height:1.2}.itl-step-d{font-size:11px;color:var(--i-herbe)}',
      '.itl-grid2{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:1rem;align-items:start}@media(max-width:980px){.itl-grid2{grid-template-columns:1fr}}',
      '.itl-checks{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:.25rem}.itl-checks li{border-top:1px solid var(--line,#e2e9e7);padding-top:.35rem}.itl-checks li:first-child{border-top:0}',
      '.itl-list{list-style:none;margin:0 0 .5rem;padding:0}.itl-li{display:flex;gap:.6rem;align-items:flex-start;justify-content:space-between;padding:.55rem 0;border-top:1px solid var(--line,#e2e9e7)}.itl-li:first-child{border-top:0}.itl-li-t{flex:1;min-width:0}.itl-li-t small{color:var(--muted,#587080)}',
      '.itl-inline{display:flex;flex-wrap:wrap;gap:.4rem;align-items:center}.itl-inline .itl-in{flex:1 1 160px;width:auto}',
      '.itl-dl{display:grid;grid-template-columns:auto 1fr;gap:.3rem .8rem;margin:0;font-size:14px}.itl-dl dt{color:var(--muted,#587080)}.itl-dl dd{margin:0;overflow-wrap:anywhere}',
      '.itl-td small{display:block}.itl-danger.itl-sm{align-self:flex-start}.itl-desc{white-space:pre-wrap;margin:.3rem 0;overflow-wrap:anywhere}.itl-tot{font:700 13.5px/1.4 "League Spartan",sans-serif;margin:.5rem 0 0}',
      '.itl-form-l{border-top:2px solid var(--i-rade);margin-top:.8rem;padding-top:.2rem}',
      '.itl-fil{list-style:none;margin:.8rem 0 0;padding:0;border-left:2px solid var(--line,#c4d2d0)}.itl-ev{position:relative;padding:.25rem 0 .7rem .9rem;display:flex;flex-direction:column}.itl-ev::before{content:"";position:absolute;left:-6px;top:.5rem;width:10px;height:10px;background:var(--surface,#fff);border:2px solid var(--i-rade)}',
      '.itl-ev-etape::before{background:var(--i-or)}.itl-ev-paiement::before{background:var(--i-herbe);border-color:var(--i-herbe)}.itl-ev-h{font-size:11.5px;color:var(--muted,#587080)}.itl-ev-t{white-space:pre-wrap;overflow-wrap:anywhere}.itl-ev a{font-size:13px;color:var(--ink,#10283a);overflow-wrap:anywhere}',
      '.itl-grille{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:.8rem}.itl-pcarte{background:var(--surface,#fff);border:1px solid var(--line,#d3dedc);border-top:3px solid var(--i-rade);padding:.85rem .95rem}.itl-pcarte a{font-size:13px;color:var(--ink,#10283a);overflow-wrap:anywhere}',
      '.itl-ol{line-height:1.8;padding-left:1.2rem}.itl-form{display:block}',
      '.itl-modal{position:fixed;inset:0;z-index:9160;background:rgba(16,40,58,.55);display:flex;align-items:flex-end;justify-content:center}@media(min-width:640px){.itl-modal{align-items:center;padding:1rem}}',
      '.itl-modal-c{background:var(--surface,#fff);color:var(--text,#142b3b);width:100%;max-width:720px;max-height:92vh;display:flex;flex-direction:column;border-top:3px solid var(--i-or)}',
      '.itl-modal-h{display:flex;justify-content:space-between;align-items:center;gap:.6rem;padding:.8rem 1rem;border-bottom:1px solid var(--line,#d3dedc)}.itl-modal-b{padding:.4rem 1rem calc(1rem + env(safe-area-inset-bottom,0px));overflow:auto}',
      '.itl-toast{position:fixed;left:50%;bottom:calc(1rem + env(safe-area-inset-bottom,0px));transform:translate(-50%,160%);background:var(--i-rade);color:#fff;padding:.65rem 1rem;border-left:3px solid var(--i-or);z-index:9200;max-width:92vw;transition:transform .25s,visibility .25s;font-size:14px;visibility:hidden}.itl-toast.is-on{transform:translate(-50%,0);visibility:visible}',
      '#intl :focus-visible{outline:3px solid var(--i-or);outline-offset:2px}@media(prefers-reduced-motion:reduce){.itl-toast{transition:none}}',
      '[data-theme="dark"] #intl .itl-colonne{background:rgba(255,255,255,.04)}'
    ].join('');
    document.head.appendChild(s);
  }

  return { ouvrir: ouvrir, fermer: fermer, langue: function () { return lang; }, setLang: setLang, adVue: adVue,
    adCharger: function (ctx) { adCharger(ctx); }, adEnAttente: function () { return (ad.membres || []).filter(function (m) { return m.statut === 'demande'; }).length; },
    rang: rang, suivante: suivante, estMineur: estMineur, totaux: totaux, enRetard: enRetard, pctCommission: pctCommission };
})();
if (typeof window !== 'undefined') window.CasaIntl = CasaIntl;
if (typeof module !== 'undefined' && module.exports) module.exports = CasaIntl;
