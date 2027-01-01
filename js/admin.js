/*!
 * Casa Besports — espace administrateur (réservé à l'administrateur du site).
 * Ouverture : menu « Plus › Espace administrateur », bouton « Admin » de l'en-tête, ou adresse #/admin.
 *  - Messagerie : demandes reçues par le site + e-mails des adresses suivies, réponses
 *  - Contenus : toutes les sections modifiables (articles, Gazette, lieux, boutique, vidéos, culture, fonds, À propos, pages légales)
 *  - Images : bibliothèque de photos et import de vidéos publiques dans le stockage du site
 *  - Abonnés : coordonnées des inscrits, étiquettes de la rédaction (supabase/abonnes.sql)
 *  - Espace partenaires : fiches proposées par les partenaires (produits, offres, cartes cadeaux), à publier ou renvoyer (js/espace-partenaire.js)
 *  - Carnet de contacts : clubs, associations, entreprises, contacts utiles, ajoutés depuis les abonnés (supabase/carnet.sql)
 *  - Équipe : demandes d'accès à la rédaction, rédacteurs habilités
 * Les droits sont vérifiés par Supabase (supabase/administration.sql) : ce fichier n'est que l'interface.
 */
(function () {
  'use strict';
  var A = window.CasaAuth || {};

  // ---------- sections modifiables ----------
  var SECTIONS = [
    { key: 'CASA_ARTICLES', label: 'Articles', desc: 'Les articles publiés (Actualités, accueil). Le plus récent en premier.', item: 'title' },
    { key: 'CASA_CLUBS', label: 'Clubs', desc: 'Les clubs suivis : nom, discipline, ville, niveau, année de création, stade, logo (dans le rond) et photo (pages Clubs, Disciplines, Territoire). Section handisport ou sport adapté : une pratique par ligne (ex. « Basket fauteuil »), avec l’accord du club ; le club apparaît alors dans la rubrique Handisport.', item: 'name' },
    { key: 'CASA_HANDISPORT', label: 'Handisport', desc: 'La rubrique « Handisport et sport adapté » (Clubs › Handisport) : titre, introduction, disciplines (famille Handisport ou Sport adapté, texte, mots qui rangent les clubs) et liens utiles. Les clubs, eux, se déclarent dans la section Clubs, champ « Handisport : pratiques proposées », seulement avec leur accord.' },
    { key: 'CASA_JOUEURS', label: 'Joueurs', desc: 'Joueurs, entraîneurs et arbitres : nom, numéro, poste, club, photo. Les joueurs des clubs pros normands viennent aussi de contenus/joueurs-libres.js : pour en masquer un, ajoutez-le ici avec le même identifiant (wd-q…) et cochez « masquer ».', item: 'name' },
    { key: 'CASA_PARTENAIRES', label: 'Partenaires', desc: 'Les partenaires affichés sur la page Partenaires : nom, secteur, avantage offert.', item: 'name' },
    { key: 'CASA_ABONNEMENTS', label: 'Abonnements', desc: 'Les formules BE+ et La Gazette : nom, prix TTC au mois et à l’année, avantages. « famille » = nombre de comptes, « jeunes » = case à cocher sur l’âge, « masque » = formule retirée de la vente (les abonnés gardent leur accès). Ne changez pas les identifiants.', item: 'name' },
    { key: 'CASA_CLOUD_OFFRES', label: 'BE+ Cloud : offres', desc: 'Les capacités de stockage de BE+ Cloud (Ma trajectoire) : nom, capacité en Go (« go »), prix TTC au mois, à l’année et en achat unique valable 1 an (« achat », 0 = non proposé), avantages. « masque » = retirée de la vente (les abonnés la gardent). « surDevis » = pack club sans paiement en ligne. Ne changez pas l’identifiant d’une offre déjà vendue (il commence par cloud-). Les comptes, codes et packs club se gèrent dans l’onglet « BE+ Cloud ».', item: 'name' },
    { key: 'CASA_OFFRES_PRO', label: 'Offres pro (payables en ligne)', desc: 'Club PRO, Club PRO + Analyse vidéo et Analyse vidéo Pro : nom, prix TTC au mois et à l’année, avantages. Ne changez pas les identifiants (club-pro, club-pro-video, ar-pro).', item: 'name' },
    { key: 'CASA_TARIFS', label: 'Tarifs pros (sur devis)', desc: 'Les prix affichés pour les partenaires (Club, Or, Platinum, à la carte), la couverture des clubs, les collectivités, les Trophées BE+ et les sportifs. Réglés par devis et facture : le prix est écrit tel quel (« 120 € ») avec HT ou TTC.' },
    { key: 'CASA_BIENVENUE', label: 'Accueil de bienvenue (5 écrans)', desc: 'Les 5 écrans qui présentent l’application à la première visite : surtitre, titre, 3 ou 4 points (le début avant « : » en gras), où trouver la rubrique, page ouverte par le bouton et texte du bouton. « actif » décoché = ne s’ouvre plus tout seul. Augmentez « version » pour le remontrer une fois à tout le monde.' },
    { key: 'CASA_ENTRAINEMENTS', label: 'Entraînements BE+', desc: 'Les séances et programmes au poids du corps de Ma trajectoire (onglet Entraînements). Séance : nom, lieu (interieur ou exterieur), niveau (1 débutant, 2 confirmé, 3 avancé), nombre de tours, repos en secondes entre deux exercices, et la liste des exercices avec « reps » (répétitions) OU « sec » (secondes). Cochez « be » pour la réserver aux abonnés BE+. Identifiants d’exercices possibles : jacks, genoux, squat, squat-saute, fente, fente-laterale, chaise, pont, pont-1j, mollets, marche, pompe, pompe-genoux, pompe-inclinee, traction, planche, superman, creux, grimpeur, ours, burpee, sprint. Programme (inclus dans BE+) : nom, à qui il s’adresse, nombre de semaines, séances par semaine, identifiants des séances dans l’ordre, progression = volume de chaque semaine en % séparé par des virgules (80 = semaine allégée). Ne changez pas l’identifiant d’une séance ou d’un programme déjà utilisé.' },
    { key: 'CASA_CLUBHOUSE', label: 'Club House', desc: 'Le message de bienvenue et le sondage de la semaine (question vide = pas de sondage).' },
    { key: 'CASA_REGLEMENTS', label: 'Règlements des sports', desc: 'Les règles expliquées de chaque discipline (réalité augmentée et pages sport).' },
    { key: 'CASA_STADES', label: 'Stades (réalité augmentée)', desc: 'Les communes et stades utilisés par « Ma compo en AR ».' },
    { key: 'CASA_GAZETTE_NUMERO', hide: true, label: 'La Gazette · page 1, la Une', desc: 'La première page de La Gazette : numéro, date, surtitre, grand titre, accroche, photo et légende. Le sommaire (page 2) se remplit tout seul.' },
    { key: 'CASA_GAZETTE', label: 'La Gazette du Cotentin', desc: 'Les 31 pages du numéro au même endroit : la Une, le sommaire automatique et les pages intérieures, avec les cartons, formats d’image et positions du texte.', item: 'title' },
    { key: 'CASA_LIEUX', label: 'Lieux', desc: 'Les lieux du territoire : textes et vraies photos (champ « Photo »).', item: 'name' },
    { key: 'CASA_BOUTIQUE', label: 'Boutique : présentation', desc: 'Bandeau de la boutique, affiches des collections et « Vos maillots de cœur » (les boutiques officielles des clubs du Cotentin : nom, club lié, logo, adresse de la boutique).' },
    { key: 'CASA_PRODUITS', label: 'Boutique : produits', desc: 'Fiches produits : nom, prix, photos, tailles, couleurs.', item: 'name' },
    { key: 'CASA_VIDEOS', label: 'Vidéos', desc: 'Les vidéos de la page Vidéos : « + Ajouter une vidéo » en haut, puis envoyez un fichier vidéo ou collez un lien YouTube, Vimeo ou Facebook. La vidéo se lit directement sur le site et dans l’application.', item: 'title' },
    { key: 'CASA_CHAINES', label: 'BE+ TV et multi-écran', desc: 'Les chaînes officielles de la page Vidéos (sport et documentaires) et le multi-écran. « Multi-écran réservé aux abonnés » coché = seuls les abonnés BE+ l’ouvrent (décoché = ouvert à tous). « Aperçu du Direct BE+ » coché = le match d’exemple est proposé dans le multi-écran. Pour chaque chaîne : son nom, sa catégorie (competitions = compétitions en direct, docs = documentaires, france = sport français), ses sports, une phrase, l’identifiant de sa chaîne YouTube (commence par UC : onglet « Direct » = son direct du moment, « Vidéos » = ses dernières vidéos) ou, à la place, le lien d’un autre lecteur officiel (Twitch, Dailymotion, Vimeo…), sa page officielle et une couleur. Cochez « réservée » pour la réserver aux abonnés BE+, décochez « actif » pour la masquer. Seulement des chaînes officielles : jamais de lien pirate ni de chaîne TV recopiée.' },
    { key: 'CASA_PODCAST', label: 'Podcast · Casa Studio', desc: 'Les épisodes du podcast BE+ (page « Le podcast », lecteur Casa Studio). Fichier audio ou vidéo, ambiance (8 fonds BE+, ou vos images et vidéos ajoutées d’un clic et réutilisables ; convertisseur vidéo intégré pour les .mov ou vidéos trop lourdes), invité, chapitres, extraits, transcription, partenaire (affiché « Contenu sponsorisé ») et date de publication programmée. Type : « Émission » ou « Réaction » (après-match). Qui : Joueur, Coach, Staff ou Supporter. Date au format 2026-11-16. Envoyez le fichier audio (.mp3 ou .m4a, 50 Mo maximum). Publiez une réaction seulement avec l’accord de la personne enregistrée.', item: 'title' },
    { key: 'CASA_LIVRES_AUDIO', label: 'Podcast · Livre audio de la semaine', desc: 'Chaque semaine, un livre audio suggéré par BE+, à écouter et à télécharger gratuitement (page « Le podcast »). Uniquement des livres libres de droits : domaine public (LibriVox, Littérature audio…) ou accord écrit de l’auteur ou de l’éditeur. Jamais un livre acheté. Collez l’adresse du fichier à écouter (.mp3) et celle du téléchargement (.zip ou page de la source), puis cochez « droits vérifiés » : sans cette case, le livre ne s’affiche pas. « Semaine » = le lundi, à choisir dans le calendrier. « Aperçu sur le site » montre le livre même s’il manque quelque chose, avec la raison écrite en jaune. Image : elle remplit tout le fond de l’encadré (une image animée .gif garde son animation). Vidéo de fond : une courte vidéo muette en boucle qui remplace l’image. Vidéo : une vidéo à regarder dans le lecteur.', item: 'titre' },
    { key: 'CASA_BIBLIOTHEQUE', label: 'Bibliothèque : livres numériques', desc: 'Les livres de la Bibliothèque BE+ (menu Plus › Bibliothèque). « Accès » : gratuit ou payant. GRATUIT : envoyez le PDF ou l’EPUB (« Envoyer le livre ») ou collez son adresse chez la source ; uniquement des livres libres de droits (Wikisource, Gallica, Project Gutenberg…) ou avec l’accord écrit de l’auteur. PAYANT vendu par Casa Besports : indiquez le prix puis « Envoyer le fichier protégé » : seul l’acheteur pourra l’ouvrir après paiement par carte (comme la boutique). PAYANT vendu ailleurs : collez le lien d’achat (éditeur, librairie). Cochez « Droits vérifiés » : sans cette case, le livre ne s’affiche pas. Couverture : une image verticale (format livre) ; sans image, une couverture BE+ est créée avec le titre. Ne changez plus l’identifiant d’un livre déjà vendu. Mise en place des ventes : docs/BIBLIOTHEQUE.md.', item: 'titre' },
    { key: 'CASA_QUIZ', label: 'Jeux : questions du quiz', desc: 'Vos questions pour le « Quiz du bus » (rubrique Jeux). Une bonne réponse et trois mauvaises ; l’explication s’affiche après la réponse. Elles forment le thème « Questions de la rédaction » et passent aussi dans « Tous les sports ». « sport » : Football, Basket, Handball, Volley-ball ou Hockey (affiché en grand pendant la question ; vide = « Culture sport »). N’ajoutez que des faits vérifiés.', item: 'question' },
    { key: 'CASA_DEVINE_LOGOS', label: 'Jeux : logos des clubs (Devine le joueur)', desc: 'Les logos posés sur la carte de « Devine le joueur » (rubrique Jeux). « club » : l’identifiant du club dans contenus/devine-joueurs.js (om, psg, arsenal…). « img » : le logo, de préférence un PNG ou un SVG à fond transparent. Un club sans logo garde son épingle rouge avec son sigle. Décochez « actif » pour retirer un logo sans le supprimer.', item: 'nom' },
    { key: 'CASA_RECOMPENSES', label: 'Jeux : cadeaux BE+ (10 000 points)', desc: 'Les cadeaux que les abonnés choisissent avec les points des jeux (rubrique Jeux › onglet « Cadeaux »). Pour chaque cadeau : titre, type (carte cadeau chez un partenaire, offre commerciale, bon chez un commerçant, avantage BE+), partenaire, valeur (« 20 € », « -15 % »…), description, conditions d’utilisation, image ou logo, points demandés (10 000 par défaut) et stock (0 = sans limite). Cochez « Proposé aux abonnés » seulement quand le partenaire a donné son accord. Les demandes arrivent dans « Demandes à valider » (et dans la Messagerie) : vous y écrivez le code de la carte cadeau. Mise en place une seule fois : supabase/recompenses.sql (docs/CADEAUX-BE.md).', item: 'titre' },
    { key: 'CASA_TROPHEES', label: 'Les Trophées BE+ (trophées)', desc: 'La rubrique spéciale des trophées du sport local. « public » décoché = rubrique grisée, visible par vous seul ; cochez-le pour l’ouvrir à tous. Phase : preparation, propositions, vote, jury, ceremonie ou palmares. Trophées : changez l’image (champ « img ») si vous trouvez mieux, et le partenaire de chaque trophée. Pour chaque prix : les nommé(e)s (avec leur accord), le nom de la personne qui remet le trophée, le ou la lauréat(e) le soir.' },
    { key: 'CASA_CULTURE', label: 'Culture', desc: 'Œuvres et photographies des salles Culture.', item: 'title' },
    { key: 'CASA_FONDS', label: 'Fonds de page', desc: 'L’image derrière chaque page du site.' },
    { key: 'CASA_FEUILLE', label: 'À propos : la feuille de match', desc: 'Les textes de la présentation « La feuille de match » (slogan, composition, capitaine, observations, signatures). Déposez ici votre vraie signature (image sur fond blanc) : elle remplace le nom écrit au stylo.' },
    { key: 'CASA_APROPOS', label: 'À propos', desc: 'L’histoire de Casa Besports : ouverture, manifeste, étapes, piliers, conviction et appel final.' },
    { key: 'CASA_VISITES', label: 'Visites À propos et Les Échappées', desc: 'À propos : choisissez la présentation (« La Chronique » autour de la gravure, « Immersion BE+ » en plein écran ou « Le phare », la visite sur le plan) et l’image principale (la gravure, sa légende et son crédit). Pour le phare, cochez « Photos sur le plan » pour accrocher une photo à chaque étape (décochée = le plan seul). Pour chaque lieu : son nom, le point du plan où la caméra se pose (x de 0 à 941 en partant de la gauche, y de 0 à 1672 en partant du haut) et le zoom (1 = tout le plan, 3 = de près). Les textes de l’À propos se modifient dans la section « À propos ». Culture : le titre de la page, le cadeau de réservation BE+ et les lieux de culture (billetterie officielle, gestionnaire du lieu, t-shirt Casa × gestionnaire seulement si un accord est signé). Les demandes de cadeau arrivent dans la Messagerie.' },
    { key: 'CASA_ENCARTS', label: 'Encarts sponsors', desc: 'Les publicités vendues à vos sponsors : un encart dans les articles (téléphone et ordinateur, plus les marges des articles en décor « Gazette d’époque ») et/ou un « Présenté par » sur les résultats d’un sport dans Le Terrain. Choisissez le partenaire, le sport (ou tous), le visuel et une phrase.', item: 'nom' },
    { key: 'CASA_RESEAUX', label: 'Réseaux sociaux', desc: 'Les liens Instagram, YouTube, TikTok, Facebook, X et LinkedIn en bas de chaque page. Collez l’adresse complète de votre page (https://…). Laissez vide pour masquer un réseau.' },
    { key: 'CASA_LEGAL', label: 'Pages légales', desc: 'Mentions légales, confidentialité, CGV, CGU.' },
    { key: 'CASA_RETOUCHES', label: 'Retouches des pages', desc: 'Textes et images changés directement sur le site (petit rond crayon ✎ en bas à gauche du site). Ici : les revoir, les corriger ou les supprimer.' },
    { key: 'CASA_LEGAL_MAJ', hide: true, label: 'Pages légales · date de mise à jour', desc: 'Date de dernière mise à jour affichée.' }
  ];
  // Modèle d'un nouvel élément quand la liste est vide
  var TEMPLATES = {
    CASA_ARTICLES: { id: '', sport: 'Football', tag: '', date: '', read: '3 min', premium: false, img: '', alt: '', title: '', dek: '', clubs: [], points: ['', ''], author: 'La rédaction', credit: '', decor: '', body: '', titleEn: '', dekEn: '', bodyEn: '', tagEn: '' },
    CASA_GAZETTE: { id: '', sec: 'À la une', kind: 'article', rubric: '', title: '', script: '', kicker: '', img: '', imgCap: '', imgFormat: 'auto', mise: 'auto', paras: [{ t: '' }], colonnes: 'auto', quote: '', quoteBy: '' },
    CASA_LIEUX: { id: '', name: '', short: '', where: '', year: '', img: '', photo: '', hook: '', desc: '', moment: '', sport: '' },
    CASA_PRODUITS: { disponibilite: 'disponible', id: '', line: 'casa', name: '', short: '', price: 0, type: 'tee', img: '', gallery: [], colors: ['marine'], sizes: ['S', 'M', 'L', 'XL'], flag: '', isNew: false, desc: '' },
    CASA_PODCAST: { id: '', type: 'Réaction', qui: 'Joueur', nom: '', club: '', date: '', title: '', dek: '', audio: '', duree: '', img: '', actif: true,
      // Casa Studio
      emission: '', invite: '', inviteRole: '', description: '', video: '', sousTitres: '', fond: 'auto', fondPerso: '', fondVideo: '',
      chapitres: [], extraits: [], transcription: '', sponsor: '', sponsorLien: '', publierLe: '' },
    CASA_LIVRES_AUDIO: { id: '', semaine: '', titre: '', auteur: '', lecteur: '', duree: '', resume: '', pourquoi: '', img: '', audio: '', telecharger: '', source: 'LibriVox', licence: 'Domaine public', lienSource: '', droitsVerifies: false, actif: true, video: '', fondVideo: '' },
    CASA_BIBLIOTHEQUE: { id: '', titre: '', auteur: '', genre: '', resume: '', pourquoi: '', img: '', format: 'PDF', pages: '', annee: '', acces: 'gratuit', prix: 0, fichier: '', fichierPrive: '', lienAchat: '', extrait: '', source: '', licence: '', lienSource: '', droitsVerifies: false, actif: true },
    CASA_QUIZ: { id: '', sport: '', question: '', bonne: '', faux1: '', faux2: '', faux3: '', explication: '', actif: true },
    CASA_DEVINE_LOGOS: { club: '', nom: '', img: '', actif: true },
    CASA_RECOMPENSES: { id: '', titre: '', type: 'carte-cadeau', partenaire: '', valeur: '', description: '', conditions: '', img: '', cout: 10000, stock: 0, actif: false },
    CASA_VIDEOS: { url: '', title: '', dek: '', format: '', tag: '', date: '', dur: '', img: '', alt: '', id: '' },
    CASA_CLUBS: { maillotAccord: false, maillotAccordLe: '', equipeClub: [], id: '', name: '', sport: 'Football', city: '', niveau: '', fondation: '', stade: '', logo: '', img: '', handi: '', handiInfos: '' },
    CASA_JOUEURS: { id: '', num: '', name: '', role: 'Attaquant', club: '', clubLabel: '', sport: '', img: '', masquer: false, statsSaisonNom: '', statsSaison: [{ k: '', v: '' }], statsPassees: [{ saison: '', k: '', v: '' }], statsSource: '', statsMaj: '' },
    CASA_ENCARTS: { id: '', partenaire: '', nom: '', img: '', site: '', texte: '', ou: 'articles', sport: '', actif: true },
    CASA_PARTENAIRES: { id: '', name: '', mono: '', logo: '', logoFond: '#ffffff', murImage: '', sector: '', city: '', tier: 'Club', color: '#163a5f', since: 2026, perk: '', adresse: '', telephone: '', email: '', horaires: '', desc: '', site: '', app: '', rdv: '', rdvCreneaux: '', rdvDuree: 45, diffusion: '', clubs: [], principal: [], real: true },
    CASA_ABONNEMENTS: { id: '', name: '', mois: 0, an: 0, perks: [''], casab: false, gazette: '', paper: false, famille: 0, jeunes: false, masque: false },
    CASA_OFFRES_PRO: { id: '', name: '', mois: 0, an: 0, perks: [''], clubPro: false, arPro: false, casab: false, gazette: null, paper: false },
    CASA_CLOUD_OFFRES: { id: 'cloud-', name: '', go: 0, mois: 0, an: 0, achat: 0, perks: [''], masque: false, surDevis: false },
    CASA_CULTURE: { salle: '3', title: '', author: '', year: '', technique: '', img: '', alt: '', text: '' }
  };
  // Modèle d'un élément ajouté dans une sous-liste vide
  var NESTED = { equipeClub: { nom: '', fonction: '', groupe: 'Staff', photo: '' }, seances: { id: '', nom: '', lieu: 'interieur', niveau: 1, objectif: '', tours: 3, repos: 20, be: false, masque: false, exos: [{ ex: 'squat', reps: 10, sec: 0 }] }, programmes: { id: '', nom: '', pour: '', semaines: 8, parSemaine: 3, seances: [''], progression: '100,110,120,80,115,125,135,85', perks: [''], masque: false }, exos: { ex: '', reps: 0, sec: 0 }, nommes: { nom: '', club: '', photo: '', pourquoi: '', jury: '', pairs: '' }, annonces: { partenaire: '', nom: '', affiche: '', lien: '', texte: '' }, statsSaison: { k: '', v: '' }, statsPassees: { saison: '', k: '', v: '' }, chapitres: { debut: '0:00', titre: '' }, extraits: { debut: '0:00', fin: '0:30', titre: '' }, cols3: { h: '', t: '' }, stats: { k: '', l: '' }, enbref: { h: '', t: '' }, card: { k: '', v: '' }, qs: { n: '', q: '', a: '' }, pts: { t: '' }, entries: { w: '', s: '', d: '' }, baro: { dir: 'up', h: '', t: '' }, classement: { t: '' }, blocks: { img: '', sport: '', title: '', text: '' }, retenir: { n: '', h: '', t: '' }, textes: { avant: '', apres: '', apresEn: '', page: '' }, images: { avant: '', apres: '', page: '' }, dates: { annee: '', titre: '', texte: '', titreEn: '', texteEn: '' }, etapes: { annee: '', titre: '', photo: '', alt: '', paragraphes: [] }, etapesEn: { annee: '', titre: '', alt: '', paragraphes: [] }, piliers: { titre: '', texte: '' }, piliersEn: { titre: '', texte: '' }, paras: { t: '' }, sections: ['', ''], collections: { ligne: '', nom: '', accroche: '', titre: '', texte: '', image: '' }, maillots: { nom: '', club: '', sport: 'Football', city: '', logo: '', boutiqueUrl: '', plateforme: '', partenaire: false, codePromo: '', avantage: '', verification: '', actif: true } };
  // ---------- La Gazette : 31 pages (la Une, le sommaire, puis 29 pages intérieures) et ses cartons ----------
  var GZ_PAGES = 31, GZ_INNER = 29;
  var GZ_MODELS = [
    ['article', 'Article', 'Titre, chapeau, photo et texte en colonnes. La mise en page la plus souple.', { sec: 'À la une', kind: 'article', rubric: '', title: '', script: '', kicker: '', img: '', imgCap: '', imgFormat: 'auto', mise: 'auto', paras: [{ t: '' }], colonnes: 'auto', quote: '', quoteBy: '' }],
    ['portrait', 'Le visage', 'Le portrait d’une personne : nom, discipline, texte, phrase forte, photo verticale.', { sec: 'Les gens', kind: 'portrait', rubric: 'Le visage du Cotentin', title: '', script: '', name: '', sport: '', text: '', tagline: '', img: '', imgFormat: 'portrait', mise: 'droite', cols3: [{ h: '', t: '' }] }],
    ['qa', 'L’entretien', 'Trois questions, une photo, une citation et une carte d’identité.', { sec: 'Les gens', kind: 'qa', rubric: 'Dans le vestiaire', title: '', script: '', img: '', imgCap: '', imgFormat: 'paysage', who: '', whoSub: '', quote: '', card: [{ k: '', v: '' }], qs: [{ n: '1', q: '', a: '' }] }],
    ['number', 'Le chiffre', 'Un grand chiffre, ce qu’il veut dire, une photo et trois repères.', { sec: 'Le terrain', kind: 'number', rubric: 'Le chiffre', title: '', script: '', big: '', label: '', lead: '', text: '', img: '', imgCap: '', imgFormat: 'classique', mise: 'gauche', cols3: [{ h: '', t: '' }] }],
    ['story', 'L’histoire', 'Une grande photo panoramique, un récit et un encadré « En bref ».', { sec: 'Le territoire', kind: 'story', rubric: 'L’histoire', title: '', script: '', img: '', imgCap: '', imgFormat: 'panoramique', lead: '', paras: [{ t: '' }], colonnes: 'auto', quote: '', enbref: [{ h: '', t: '' }] }],
    ['brief', 'Le week-end en 60 secondes', 'Plusieurs résultats courts avec vignette, et un encadré « À retenir ».', { sec: 'Le terrain', kind: 'brief', rubric: 'Le week-end en 60 secondes', title: '', script: '', blocks: [{ img: '', sport: '', title: '', text: '' }], retenir: [{ n: '1', h: '', t: '' }] }],
    ['choc', 'Le détail choc', 'La page noire : un fait vérifié et sourcé, des chiffres, un encadré.', { sec: 'À la une', kind: 'choc', rubric: 'Le détail choc', title: '', bigA: '', bigB: '', who: '', stats: [{ k: '', l: '' }], paras: [{ t: '' }], colonnes: 'auto', aside: { h: '', t: '' }, why: '', src: '' }],
    ['debat', 'La question qui divise', 'Pour ou contre, avec le vote des lecteurs.', { sec: 'La pause', kind: 'debat', rubric: 'La question qui divise', title: '', script: '', lead: '', pour: { h: '', pts: [{ t: '' }] }, contre: { h: '', pts: [{ t: '' }] }, note: '' }],
    ['lexique', 'Le lexique', 'Des mots du sport ou du Cotentin, expliqués.', { sec: 'La pause', kind: 'lexique', rubric: 'Le lexique', title: '', script: '', lead: '', entries: [{ w: '', s: '', d: '' }] }],
    ['humeur', 'L’humeur', 'Le baromètre (en hausse, stable, en baisse) et un classement pour sourire.', { sec: 'La pause', kind: 'humeur', rubric: 'L’humeur', title: '', script: '', baro: [{ dir: 'up', h: '', t: '' }], clT: '', clSub: '', classement: [{ t: '' }] }],
    ['pub', 'La publicité', 'Une page vendue à un annonceur : pleine page (une affiche) ou demi-page (une ou deux affiches). Choisissez le partenaire et ajoutez son affiche ; sans affiche, BE+ compose une annonce avec son logo.', { sec: 'La pause', kind: 'pub', rubric: 'Publicité', title: 'Publicité', format: 'pleine', annonces: [{ partenaire: '', nom: '', affiche: '', lien: '', texte: '' }] }],
    ['ads', 'Les partenaires', 'Les avantages des partenaires (repris de la section Partenaires).', { sec: 'La pause', kind: 'ads', rubric: 'Partenaires', title: 'Ils soutiennent le sport d’ici', script: '', kicker: '' }],
    ['back', 'La dernière page', 'Grande photo, l’ours (qui fait la Gazette) et l’appel à s’abonner.', { sec: 'La pause', kind: 'back', rubric: 'Dernière page', title: 'Make it happen', script: 'ici, le sport a une histoire', img: '', imgFormat: 'paysage', solutions: '', ours: '' }]
  ];
  function gzModel(kind) { for (var i = 0; i < GZ_MODELS.length; i++) if (GZ_MODELS[i][0] === kind) return GZ_MODELS[i]; return GZ_MODELS[0]; }
  var SELECTS = {
    kind: GZ_MODELS.map(function (m) { return [m[0], m[1]]; }),
    imgFormat: [['auto', 'Format conseillé par le carton'], ['paysage', 'Paysage 16:9'], ['classique', 'Classique 4:3'], ['carre', 'Carré 1:1'], ['portrait', 'Portrait 3:4'], ['panoramique', 'Panoramique 21:9'], ['libre', 'Image entière, sans recadrage']],
    mise: [['auto', 'Automatique'], ['haut', 'Image en haut, texte dessous'], ['milieu', 'Chapeau, puis image, puis texte'], ['droite', 'Texte à gauche, image à droite'], ['gauche', 'Image à gauche, texte à droite'], ['bas', 'Texte d’abord, image en bas']],
    colonnes: [['auto', 'Automatique'], ['1', '1 colonne'], ['2', '2 colonnes'], ['3', '3 colonnes']],
    dir: [['up', '↑ En hausse'], ['flat', '→ Stable'], ['down', '↓ En baisse']],
    sec: [['À la une', 'À la une'], ['Le terrain', 'Le terrain'], ['Les gens', 'Les gens'], ['Le territoire', 'Le territoire'], ['La pause', 'La pause']],
    format: [['pleine', 'Pleine page (une affiche)'], ['demi', 'Demi-page (une ou deux affiches)']]
  };
  // Liste des partenaires (section Partenaires) pour les menus « Partenaire » : toujours à jour
  function partenairesOpts() { return [['', 'Aucun (annonceur saisi à la main)']].concat((window.CASA_PARTENAIRES || []).filter(function (p) { return p && p.id && p.name; }).map(function (p) { return [p.id, p.name + (p.tier ? ' · ' + p.tier : '')]; })); }
  Object.defineProperty(SELECTS, 'partenaire', { enumerable: true, get: partenairesOpts });
  // Encarts sponsors : où l'encart s'affiche, pour quel sport, et le partenaire
  var ENCART_SELECTS = {
    ou: [['articles', 'Dans les articles'], ['resultats', '« Présenté par » sur les résultats du Terrain'], ['partout', 'Les deux']],
    sport: [['', 'Tous les sports']].concat(['Football', 'Basketball', 'Handball', 'Volley-ball', 'Rugby', 'Water-polo', 'Natation', 'Athlétisme', 'Tennis', 'Tennis de table', 'Badminton', 'Judo', 'Cyclisme', 'Trail', 'Handisport'].map(function (x) { return [x, x]; }))
  };
  Object.defineProperty(ENCART_SELECTS, 'partenaire', { enumerable: true, get: partenairesOpts });
  var LABELS = {
    atelierMasque: 'Masquer l’atelier « Dessinez votre maillot de club idéal » dans la boutique',
    maillotAccord: 'Accord écrit pour le maillot BE+ (boutique) : cochez seulement quand le club a signé', maillotAccordLe: 'Date de l’accord pour le maillot BE+',
    diffusion: 'Diffusion des matchs du Direct BE+ (ex. « Matchs du week-end sur grand écran ») : affiché dans « Regarder ensemble » du Direct. Vide = non affiché',
    logo: 'Logo (image carrée de préférence)', logoFond: 'Couleur derrière le logo (#ffffff blanc, #000000 noir…)', adresse: 'Adresse', telephone: 'Téléphone (un numéro par ligne, ex. « 07 00 00 00 00 - Prénom Nom »)', email: 'E-mail de contact', horaires: 'Horaires d’ouverture (collez-les tels quels, par exemple depuis Google : ils sont remis en ordre, ex. « Du lundi au samedi : 9h30 – 19h »)', niveau: 'Niveau / championnat (ex. Régional 2, Nationale 3)', handi: 'Handisport : pratiques proposées (une par ligne, ex. Basket fauteuil, Football adapté). Vide = aucune section', handiInfos: 'Handisport : créneaux, lieu, public accueilli, contact du référent (avec son accord)', famille: 'Famille (Handisport ou Sport adapté)', mots: 'Mots qui rangent un club sous cette discipline', appel: 'Appel aux clubs (bas de page)', liens: 'Liens utiles', disciplines: 'Disciplines', fondation: 'Année de création', alias: 'Anciens identifiants fusionnés dans cette fiche (doublons supprimés : ne pas modifier)', zone: 'Zone (département ou région)', stade: 'Stade ou salle',
    instagram: 'Instagram : adresse de la page (https://www.instagram.com/…)', youtube: 'YouTube : adresse de la chaîne (https://www.youtube.com/@…)', tiktok: 'TikTok : adresse du compte (https://www.tiktok.com/@…)', facebook: 'Facebook : adresse de la page (https://www.facebook.com/…)', x: 'X (Twitter) : adresse du compte (https://x.com/…)', linkedin: 'LinkedIn : adresse de la page (https://www.linkedin.com/company/…)',
    id: 'Identifiant (unique, sans espace ni accent)', title: 'Titre', titre: 'Titre', titleEn: 'Titre (anglais)', titreEn: 'Titre (anglais)', dek: 'Chapeau', dekEn: 'Chapeau (anglais)',
    body: 'Texte de l’article (## intertitre, > citation, ![légende](image))', bodyEn: 'Texte (anglais)', tag: 'Rubrique', tagEn: 'Rubrique (anglais)', sport: 'Discipline', date: 'Date affichée', read: 'Temps de lecture',
    premium: 'Réservé aux abonnés BE+', img: 'Image', image: 'Image', photo: 'Photo réelle (remplace l’illustration)', alt: 'Description de l’image', imageAlt: 'Description de l’image', clubs: 'Clubs liés (identifiants)', points: 'Points clés',
    author: 'Auteur', credit: 'Crédit photo', creeLe: 'Créé le (automatique)', modifieLe: 'Mis à jour le (automatique)', name: 'Nom', nom: 'Nom', short: 'Nom court / sous-titre', where: 'Lieu', year: 'Année', hook: 'Accroche', desc: 'Description', moment: 'Moment d’histoire', price: 'Prix (€)', type: 'Type',
    line: 'Collection (clé)', ligne: 'Collection (clé)', gallery: 'Galerie de photos', colors: 'Couleurs', sizes: 'Tailles', flag: 'Pastille', isNew: 'Nouveauté', url: 'Adresse de la vidéo', dur: 'Durée',
    salle: 'Salle (1 tableau, 2 lieux, 3 photo, 4 textile)', technique: 'Technique', text: 'Texte', texte: 'Texte', surtitre: 'Surtitre', accroche: 'Accroche', avantages: 'Avantages', note: 'Note', collections: 'Collections', maillots: 'Vos maillots de cœur : boutiques officielles des clubs', maillotsTitre: 'Vos maillots de cœur : titre', maillotsTexte: 'Vos maillots de cœur : phrase d’introduction', boutiqueUrl: 'Adresse de la boutique du club (https://…, marquée « vient de Casa Besports »)', plateforme: 'Plateforme de la boutique (HelloAsso, Kalisport…)', partenaire: 'Club partenaire : accord de commission signé (affiche « Partenaire » et la mention « lien partenaire »)', codePromo: 'Code partenaire donné par le club (ex. CASABE), sert à compter vos ventes', avantage: 'Avantage du code pour l’acheteur (ex. −5 %)', verification: 'Vérification du lien (note pour vous, non affichée sur le site)', maillotsMention: 'Vos maillots de cœur : mention « liens partenaires » (affichée dès qu’un club est partenaire)',
    brouillon: 'Brouillon : page masquée dans la Gazette (décochez après relecture pour la publier)', numero: 'Numéro', mention: 'Mention', legende: 'Légende', sec: 'Cahier', kind: 'Carton (modèle de page)', rubric: 'Rubrique', script: 'Sous-titre', kicker: 'Chapeau', paras: 'Paragraphes', t: 'Paragraphe',
    imgCap: 'Légende de l’image', quote: 'Citation', quoteBy: 'Auteur de la citation', modeParDefaut: 'Fond par défaut (aucun, photo, lieux)', pages: 'Pages', paragraphes: 'Paragraphes', paragraphesEn: 'Paragraphes (anglais)',
    equipeClub: 'Staff, bureau et encadrement', disponibilite: 'Disponibilité', groupe: 'Groupe', fonction: 'Fonction', city: 'Ville', num: 'Numéro de maillot', role: 'Poste ou fonction', club: 'Club (identifiant, voir la section Clubs)', clubLabel: 'Nom du club affiché (facultatif)', masquer: 'Masquer ce joueur sur le site', statsSaisonNom: 'Statistiques : saison (ex. 2026-27)', statsSaison: 'Statistiques de la saison, vérifiées (ex. Buts : 12). Vide = rien d’affiché', statsPassees: 'Saisons précédentes, vérifiées (saison, statistique, valeur : ex. 2025-26 · Buts · 9). Elles s’ajoutent au sélecteur de saison', statsSource: 'Source des statistiques (feuilles de match, club, fédération…)', statsMaj: 'Statistiques mises à jour le (AAAA-MM-JJ)', sector: 'Secteur d’activité', tier: 'Niveau de partenariat (Platinum, Or ou Club)', site: 'Site internet du partenaire (lien, marqué « vient de Casa Besports »)', app: 'Application du partenaire (lien, facultatif)', rdv: 'Lien de prise de rendez-vous en ligne (Calendly, Outlook Bookings, Google Agenda… ; vide = prise de rendez-vous intégrée sur la page OlistO)', rdvCreneaux: 'Horaires de rendez-vous proposés, séparés par des virgules (ex. 09:00, 10:00, 14:00)', rdvDuree: 'Durée d’un rendez-vous (minutes)',
    color: 'Couleur du logo (#xxxxxx)', since: 'Partenaire depuis (année)', perk: 'Avantage offert', real: 'Vrai partenaire (affiché)', mois: 'Prix par mois (€)', an: 'Prix par an (€)', perks: 'Avantages', casab: 'Donne accès à BE+',
    gazette: 'Gazette incluse (num, pap, duo ou vide)', paper: 'Envoi papier', bienvenue: 'Message de bienvenue (épinglé)', sondage: 'Sondage de la semaine', question: 'Question (vide = pas de sondage)', options: 'Réponses possibles',
    actif: 'Affiché sur le site',
    semaine: 'Semaine (choisissez le lundi dans le calendrier)', auteur: 'Auteur du livre', lecteur: 'Lu par (voix du livre audio)', resume: 'Résumé du livre', pourquoi: 'Pourquoi BE+ le suggère cette semaine',
    telecharger: 'Lien de téléchargement gratuit (.zip, .mp3 ou page de la source)', source: 'Source (LibriVox, Littérature audio, accord de l’éditeur…)', licence: 'Licence (Domaine public, Creative Commons…)', lienSource: 'Page du livre chez la source (preuve des droits)', droitsVerifies: 'Droits vérifiés : livre libre de droits ou accord écrit (obligatoire pour l’afficher)',
    emission: 'Nom de l’émission (ex. « Le Banc », « Masterclass »)', invite: 'Invité (prénom et nom, avec son accord)', inviteRole: 'Fonction de l’invité', description: 'Description longue (affichée dans le lecteur)',
    video: 'Fichier vidéo (.mp4, 50 Mo maximum) : remplace l’illustration', sousTitres: 'Sous-titres de la vidéo (adresse d’un fichier .vtt, facultatif)', fond: 'Ambiance du lecteur (fond par défaut)', fondPerso: 'Votre image de fond (remplace l’ambiance)', fondVideo: 'Votre vidéo de fond en boucle, muette (facultatif)',
    chapitres: 'Chapitres (début au format 12:30)', extraits: 'Extraits courts à partager (début et fin)', debut: 'Début (minutes:secondes)', fin: 'Fin (minutes:secondes)', transcription: 'Transcription (texte de l’épisode, facultatif)',
    sponsor: 'Partenaire de l’émission (vide = pas de partenaire). Affiché « Contenu sponsorisé »', sponsorLien: 'Site du partenaire (facultatif)', publierLe: 'Publication programmée (ex. 2026-11-20T18:00 ; vide = tout de suite). Attention : programmé = masqué de la page, pas secret', intro: 'Introduction', cles: 'Chiffres clés', source: 'Source', lien: 'Texte du lien', lieux: 'Communes', equipes: 'Équipes', exacts: 'Stades précis', lat: 'Latitude', lon: 'Longitude', cherche: 'Mot du nom du stade',
    citation: 'Citation', citationEn: 'Citation (anglais)', dates: 'Frise des dates', imgFormat: 'Format de l’image', mise: 'Position de l’image et du texte', colonnes: 'Colonnes du texte', tagline: 'Phrase forte', lead: 'Chapeau', label: 'Ce que mesure le chiffre', cols3: 'Trois repères', h: 'Titre', bigA: 'Grand titre (début)', bigB: 'Grand titre (fin, sur bandeau)', who: 'Qui', whoSub: 'Sa fonction', stats: 'Chiffres', k: 'Chiffre ou clé', why: 'Pourquoi on vous le raconte', aside: 'Encadré', enbref: 'En bref', card: 'Carte d’identité', v: 'Valeur', qs: 'Questions', q: 'Question', a: 'Réponse', pour: 'Pour', contre: 'Contre', pts: 'Arguments', note: 'Note', entries: 'Mots', w: 'Mot', s: 'Prononciation ou catégorie', d: 'Définition', baro: 'Baromètre', dir: 'Tendance', clT: 'Titre du classement', clSub: 'Sous-titre du classement', classement: 'Classement', blocks: 'Résultats', retenir: 'À retenir', solutions: 'Solutions du quiz', ours: 'L’ours (qui fait la Gazette)', n: 'Numéro', textes: 'Textes retouchés', images: 'Images remplacées', avant: 'D’origine (texte ou image)', apres: 'Remplacé par', apresEn: 'Remplacé par (anglais)', page: 'Page (vide = toutes les pages)', annee: 'Année', etapes: 'Étapes de l’histoire', etapesEn: 'Étapes (anglais)', piliers: 'Piliers', piliersEn: 'Piliers (anglais)', manifeste: 'Manifeste (paragraphes)', manifesteEn: 'Manifeste (anglais)', manifesteFin: 'Phrase après la citation', soustitre: 'Sous-titre', intro: 'Phrase d’introduction', photoAlt: 'Description de la photo', alt: 'Description de la photo', raisonSurtitre: 'Surtitre des piliers', raisonTitre: 'Titre des piliers', signature: 'Phrase de conviction', signatureSurtitre: 'Surtitre de la conviction', signatureSuite: 'Suite de la conviction', appel: 'Appel final (paragraphes)', appelTitre: 'Titre de l’appel final', appelFin: 'Dernière phrase', sections: 'Sections', src: 'Source', why: 'Pourquoi ça compte', big: 'Chiffre', l: 'Unité'
  };
  // Mur des partenaires (page Partenaires) : le logo y est passé en blanc tout seul ; ce champ sert seulement si le partenaire fournit déjà sa version blanche
  LABELS.signatureImage = 'Votre vraie signature (image sur fond blanc ; vide = le nom écrit au stylo)';
  LABELS.affiche = 'Affiche de l’annonceur (image fournie par lui ; vide = annonce composée par BE+ avec son logo)';
  LABELS.annonces = 'Annonces de la page (pleine page : la première ; demi-page : une ou deux)';
  LABELS.format = 'Format de la publicité';
  [['strip', 'Bande de photos sous l’article'], ['score', 'Score du match'], ['home', 'Équipe à domicile'], ['away', 'Équipe à l’extérieur'], ['hs', 'Score domicile'], ['as', 'Score extérieur'], ['cap', 'Légende'], ['src', 'Photo'], ['tonMatch', 'Venue de « Ton match » (identifiant du match)']]
    .forEach(function (x) { if (!LABELS[x[0]]) LABELS[x[0]] = x[1]; });
  LABELS.partenaire = 'Partenaire (rempli depuis la section Partenaires : nom, logo, site)';
  var PUB_LABELS = { lien: 'Lien de l’annonce (vide = site du partenaire)', site: 'Site du sponsor (vide = site du partenaire)', img: 'Visuel (logo ou affiche ; vide = logo du partenaire)', nom: 'Nom affiché (vide = nom du partenaire)', texte: 'Une phrase (vide = avantage du partenaire)' };
  LABELS.ou = 'Où afficher cet encart';
  LABELS.murImage = 'Logo blanc pour le mur des partenaires (facultatif : sinon le logo est passé en blanc automatiquement)';

  var LONG = /^(resume|pourquoi|description|transcription|handi|handiInfos|horaires|telephone|body|bodyEn|desc|texte|text|dek|dekEn|hook|moment|t|kicker|accroche|motif|message|why|citation|citationEn|note|lead|a|d|ours|solutions)$/;

  // ---------- état ----------
  var S = { open: false, tab: 'msg', setup: null, msgs: [], mf: 'tous', q: '', sel: null, compose: null, contacts: [], team: [], reqs: [], subs: [], key: null, work: null, dirty: false, openCards: {}, images: [], busy: false, loaded: {}, val: { badges: [], cv: [], loaded: false, err: '' }, valNote: {}, cad: { list: [], loaded: false, err: '' }, cadCode: {} };
  var root, body, toastEl, pushed = false, timer = null;

  // ---------- outils ----------
  function E(tag, props) {
    var e = document.createElement(tag); props = props || {};
    if (props[pickDeleteKey]) e[pickDeleteKey]=props[pickDeleteKey];
    Object.keys(props).forEach(function (k) {
      var v = props[k]; if (v == null || v === false) return;
      if (k === 'class') e.className = v;
      else if (k === 'style') e.style.cssText = v;
      else if (k === 'text') e.textContent = v;
      else if (k === 'value') e.value = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2).toLowerCase(), v);
      else e.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) add(e, arguments[i]);
    return e;
  }
  function add(e, c) { if (c == null || c === false) return; if (Array.isArray(c)) { c.forEach(function (x) { add(e, x); }); return; } e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c))); }
  function clone(v) { return v === undefined ? null : JSON.parse(JSON.stringify(v)); }
  function fmtDate(iso) { if (!iso) return ''; var d = new Date(iso); return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) + ' · ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); }
  function toast(msg, bad) { if (!toastEl) return; toastEl.textContent = msg; toastEl.className = 'cba-toast on' + (bad ? ' bad' : ''); clearTimeout(toastEl._t); toastEl._t = setTimeout(function () { toastEl.className = 'cba-toast'; }, 3800); }
  function err(e) { toast((e && e.message) || 'Erreur', true); }
  function slug(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'image'; }
  function isImg(k, v) {
    if (/^(img|image|photo|poster|logo|cover|affiche)$/i.test(String(k)) || /Img$|Image$/.test(String(k))) return true;
    return typeof v === 'string' && /\.(jpe?g|png|webp|gif|svg)(\?.*)?$/i.test(v) && !/\s/.test(v);
  }
  function blank(v) {
    if (Array.isArray(v)) return v.length && typeof v[0] !== 'object' ? [] : (v.length && Array.isArray(v[0]) ? [] : []);
    if (v && typeof v === 'object') { var o = {}; Object.keys(v).forEach(function (k) { o[k] = blank(v[k]); }); return o; }
    if (typeof v === 'number') return 0; if (typeof v === 'boolean') return false; return '';
  }
  function db(fn) { return A.db ? A.db(fn) : Promise.reject(new Error('Comptes non configurés')); }

  // ---------- styles ----------
  var CSS = '' +
    '#cba{position:fixed;inset:0;z-index:2147483000;background:var(--bg,#fff);color:var(--text,#111);display:flex;flex-direction:column;font-family:var(--font-body,system-ui,sans-serif);font-size:15px}' +
    '#cba *{box-sizing:border-box}' +
    '.cba-top{display:flex;align-items:center;gap:.75rem;padding:.55rem 1rem;padding-top:calc(.55rem + env(safe-area-inset-top,0px));padding-left:calc(1rem + env(safe-area-inset-left,0px));padding-right:calc(1rem + env(safe-area-inset-right,0px));background:#10283a;color:#f1f5f6;border-bottom:1px solid rgba(255,255,255,.1);flex:none}' +
    '.cba-burger{position:relative;width:44px;height:44px;flex:none;display:flex;align-items:center;justify-content:center;background:none;border:1px solid rgba(255,255,255,.22);border-radius:50%;color:inherit;cursor:pointer}' +
    '.cba-burger-i{display:flex;flex-direction:column;gap:4px;width:18px}.cba-burger-i i{display:block;height:2px;background:currentColor}.cba-burger-i i:nth-child(2){width:70%}' +
    '.cba-dot{position:absolute;top:-3px;right:-3px;min-width:19px;height:19px;padding:0 4px;border-radius:0;background:#f2b33d;color:#10283a;font-size:11px;font-weight:900;line-height:19px;text-align:center}' +
    '.cba-brand{display:flex;align-items:center;gap:.6rem;min-width:0}.cba-brand img{width:46px;height:auto;display:block}' +
    '.cba-brand-t{font-family:var(--bn-font,sans-serif);font-weight:700;font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#f2b33d;padding-left:.6rem;border-left:1px solid rgba(255,255,255,.2)}' +
    '.cba-cur{margin-left:auto;font-family:var(--bn-font,sans-serif);font-weight:700;font-size:15px;text-transform:uppercase;letter-spacing:.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}' +
    '.cba-x{flex:none;border:1px solid rgba(255,255,255,.35);background:transparent;color:inherit;padding:.45rem .8rem;font-weight:800;cursor:pointer;min-height:40px;font-size:13px}' +
    '.cba-x:hover{background:#f2b33d;color:#10283a;border-color:#f2b33d}' +
    '.cba-main{flex:1;min-height:0;display:flex;position:relative}' +
    '.cba-pane{display:flex;flex-direction:column;flex:1;min-width:0;min-height:0}.cba-selection[hidden],.cba-selection [hidden]{display:none!important}.cba-selection{flex:none;padding:.48rem 1rem;background:#10283a;color:#fff;z-index:4}.cba-selection-tools{display:flex;align-items:center;gap:.45rem;flex-wrap:wrap;max-width:1200px;margin:auto}.cba-selection-tools .cba-btn{min-height:40px}.cba-selection-tools [role=status]{margin-right:auto}.cba-pick-wrap{display:contents}.cba-pick-wrap.cba-pick-active{display:flex;align-items:center;min-width:0}.cba-pick-wrap.cba-pick-active>button{flex:1;min-width:0}.cba-pick-wrap.cba-pick-active>.cba-pick-check{flex:none}.cba-pick-check{display:inline-flex;align-items:center;justify-content:center;vertical-align:middle;min-width:40px;min-height:40px}.cba-pick-check input{width:20px;height:20px;accent-color:#e8a52a}.cba-it>.cba-pick-check{flex:none}.cba-pick-chosen{outline:2px solid #e8a52a;outline-offset:-2px}[data-cba-pick-hidden]{display:none!important}@media(max-width:600px){.cba-selection{padding:.35rem .75rem}.cba-selection-tools{gap:.3rem}.cba-selection-tools [role=status]{flex-basis:100%}}' +
    '.cba-side{width:290px;flex:none;background:#10283a;color:#f1f5f6;overflow-y:auto;overscroll-behavior:contain;padding:.6rem 1.5rem 2rem;border-right:3px solid #f2b33d}' +
    '.cba-side-h{display:none;align-items:center;justify-content:space-between;padding:.4rem 0 .8rem}' +
    '.cba-side-tag{font-family:var(--bn-font,sans-serif);font-weight:700;font-size:10.5px;letter-spacing:.2em;text-transform:uppercase;color:#f2b33d}' +
    '.cba-side-x{width:44px;height:44px;border:1px solid rgba(255,255,255,.2);border-radius:50%;background:none;color:inherit;font-size:16px;cursor:pointer;margin-right:-.4rem}' +
    '.cba-gt{display:flex;align-items:center;gap:.7rem;font-family:var(--bn-font,sans-serif);font-weight:700;font-size:10.5px;letter-spacing:.24em;text-transform:uppercase;color:#f2b33d;padding:1rem 0 .4rem}' +
    '.cba-gt::after{content:"";flex:1;height:1px;background:rgba(242,179,61,.35)}' +
    '.cba-tabs{display:flex;flex-direction:column}' +
    '.cba-sfam{display:flex;flex-direction:column}' +
    '.cba-sfam-h{display:flex;align-items:center;gap:.6rem;width:100%;border:0;background:none;color:#f2b33d;cursor:pointer;font-family:var(--bn-font,sans-serif);font-weight:700;font-size:10.5px;letter-spacing:.24em;text-transform:uppercase;padding:1.15rem 0 .35rem;min-height:44px;text-align:left}' +
    '.cba-sfam-t{white-space:nowrap}.cba-sfam-h::after{content:"";flex:1;order:2;height:1px;background:rgba(242,179,61,.35)}' +
    '.cba-sfam-b{order:3;letter-spacing:0}.cba-sfam-c{order:4;font-size:12px;letter-spacing:0;transition:transform .2s}' +
    '.cba-sfam-h[aria-expanded="false"] .cba-sfam-c{transform:rotate(-90deg)}.cba-sfam.is-actif .cba-sfam-h{cursor:default}.cba-sfam.is-actif .cba-sfam-c{opacity:.35}' +
    '.cba-sfam-h:focus-visible{outline:2px solid #f2b33d;outline-offset:2px}' +
    '.cba-sfam-l{display:flex;flex-direction:column}.cba-sfam-l[hidden]{display:none}' +
    '.cba-sfam .cba-tab{min-height:46px;padding:.6rem 0}.cba-sfam .cba-tab-t{font-size:17px}' +
    '.cba-tab{display:flex;align-items:center;gap:.6rem;width:100%;text-align:left;border:0;border-bottom:1px solid rgba(255,255,255,.08);background:none;color:inherit;padding:.75rem 0;min-height:52px;cursor:pointer;font:inherit}' +
    '.cba-tab-t{flex:1;font-family:var(--bn-font,sans-serif);font-weight:700;font-size:19px;line-height:1.05;letter-spacing:-.01em;text-transform:uppercase;transition:color .2s,transform .25s}' +
    '.cba-tab-a{color:#f2b33d;opacity:.3;transition:opacity .2s,transform .25s}' +
    '.cba-tab:hover .cba-tab-t{color:#f2b33d;transform:translateX(4px)}.cba-tab:hover .cba-tab-a{opacity:1}' +
    '.cba-tab[aria-selected="true"] .cba-tab-t{color:#f2b33d}.cba-tab[aria-selected="true"] .cba-tab-a{opacity:1}' +
    '.cba-tab[aria-selected="true"]{box-shadow:inset 3px 0 0 #f2b33d;padding-left:.8rem}' +
    '.cba-badge{display:inline-block;min-width:20px;padding:0 5px;margin-left:.35rem;background:#f2b33d;color:#10283a;font-size:12px;font-weight:900;line-height:20px;text-align:center;border-radius:0}' +
    '@media(min-width:1100px){.cba-burger{display:none}.cba-cur{display:none}.cba-brand{margin-right:auto}}' +
    '@media(max-width:1099px){.cba-side{position:absolute;top:0;bottom:0;left:0;z-index:3;width:min(360px,86vw);transform:translateX(-104%);transition:transform .3s cubic-bezier(.2,.8,.2,1);box-shadow:30px 0 80px -30px rgba(0,0,0,.7);padding-bottom:calc(2rem + env(safe-area-inset-bottom,0px))}.cba-side.is-open{transform:none}.cba-side-h{display:flex}.cba-ov{position:absolute;inset:0;z-index:2;background:rgba(6,14,22,.55)}}' +
    '@media(max-width:520px){.cba-brand-t{display:none}.cba-x{padding:.45rem .6rem}}' +
    '.cba-body{flex:1;min-width:0;overflow:auto;padding:1.2rem 1rem calc(4rem + env(safe-area-inset-bottom,0px))}' +
    '.cba-wrap{max-width:1200px;margin:0 auto}' +
    '.cba-h{font-size:1.6rem;font-weight:900;margin:0 0 .3rem;text-transform:uppercase;letter-spacing:-.01em}' +
    '.cba-sub{color:var(--text-2,#555);margin:0 0 1rem}' +
    '.cba-btn{border:1.5px solid var(--ink,#111);background:var(--surface,#fff);color:var(--ink,#111);font-weight:800;padding:.5rem .9rem;cursor:pointer;min-height:40px;font-size:14px}' +
    '.cba-btn.pri{background:var(--ink,#111);color:var(--bg,#fff)}' +
    '.cba-align{border:1.5px solid var(--line,#ddd);padding:1rem;margin:0 0 1.2rem;background:var(--surface,#fff)}.cba-align h3{margin:0 0 .3rem;font-size:18px}' +
    '.cba-align-opt{display:flex;gap:.6rem;align-items:flex-start;margin:.9rem 0 .2rem;font-size:14.5px;line-height:1.4}.cba-align-opt input{margin-top:.2rem;width:18px;height:18px;flex:none}' +
    '.cba-align-s{margin:.8rem 0 0}.cba-align-s>summary{cursor:pointer;font-weight:800;padding:.4rem 0}' +
    '.cba-align-l{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.6rem;align-items:start;padding:.55rem 0;border-top:1px solid var(--line,#eee)}' +
    '.cba-align-n small,.cba-align-a small{display:block;font-size:12.5px;color:var(--muted,#666);margin-top:.2rem}.cba-align-a{display:grid;gap:.35rem}' +
    '.cba-align-l.is-doublon .cba-align-n input,.cba-align-l.is-supprimer .cba-align-n input{text-decoration:line-through;opacity:.7}' +
    '@media(max-width:640px){.cba-align-l{grid-template-columns:1fr}}' +
    '.cba-btn.dan{border-color:var(--danger,#c22);color:var(--danger,#c22)}' +
    '.cba-btn.sm{min-height:32px;padding:.25rem .55rem;font-size:13px}' +
    '.cba-mf{display:flex;flex-wrap:wrap;align-items:center;gap:.4rem .5rem;margin:.4rem 0 .2rem;padding:.5rem .65rem;border-left:3px solid #c9a227;background:rgba(201,162,39,.09);font-size:13px}' +
    '.cba-mf-t{font-weight:700;flex:1 1 200px}' +
    '.cba-mf-apercu{flex:1 1 100%;white-space:pre-line;line-height:1.45;padding:.35rem .5rem;background:var(--surface,#fff);border:1px solid var(--line,#ddd);font-size:14px}' +
    '.cba-btn[disabled]{opacity:.5;cursor:default}' +
    '.cba-row{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center}' +
    '.cba-card{border:1.5px solid var(--line,#ddd);background:var(--surface,#fff);padding:1rem;margin-bottom:.8rem}' +
    '.cba-note{border:0;border-radius:0;box-shadow:none;background:linear-gradient(#f2b33d,#f2b33d) 0 0/34px 1px no-repeat;padding:.7rem 0 0;margin:.2rem 0 1rem;font-family:\'Cormorant Garamond\',Georgia,serif;font-style:italic;font-weight:500;font-size:17.5px;line-height:1.42;font-variant-numeric:lining-nums;color:var(--text-2,var(--text))}.cba-note :is(b,strong){font-weight:600;color:var(--ink,var(--text))}' +
    '.cba-in{width:100%;border:1.5px solid var(--line,#ccc);background:var(--surface,#fff);color:var(--text,#111);padding:.55rem .65rem;font:inherit;min-height:40px}' +
    'textarea.cba-in{min-height:90px;resize:vertical;line-height:1.45}' +
    '.cba-lbl{display:block;font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.04em;color:var(--muted,#666);margin:.7rem 0 .25rem}' +
    `#cba .cba-body.be-glass{
 --ink:#fff;--text:#f6fafc;--text-2:#e1edf6;--muted:#c0d3de;--line:#ffffff24;--line-2:#ffffff4d;--surface:#0b213766;--surface-2:#bddff114;--danger:#ffb5af;--acc:#ffc252;--on-acc:#0b2135;--gold-text:#ffc252;color-scheme:dark;color:var(--text);
 background:transparent}
#cba .cba-top{background:#07192d55}
#cba .cba-side{background:#061a2b66;border-right:1px solid #ffc25296}
#cba .cba-side-x{border-radius:4px}
@media(max-width:1099px){#cba .cba-side{background:#071c30eb;backdrop-filter:blur(16px)}}
#cba{background:radial-gradient(ellipse at 86% 20%,#427eb56b,transparent 52%),radial-gradient(ellipse at 7% 84%,#168c7566,transparent 50%),radial-gradient(ellipse at 92% 93%,#feb54448,transparent 34%),linear-gradient(180deg,#071929cf 0%,#102d48d9 40%,#041529a6 85%,#061521c4 100%),var(--cba-photo,none) center bottom/cover no-repeat,#081f32
}
#cba .be-glass .be-inbox{align-items:start;gap:clamp(14px,1.6vw,28px);overflow-wrap:anywhere}
#cba .be-inbox>div{min-width:0}
#cba .be-glass .be-inbox>div:first-child,#cba .be-glass .cba-card{
 background:linear-gradient(135deg,#203e56a8,#071a2bbd);border:1px solid #d5f1ff40;border-radius:5px;box-shadow:0 12px 34px #020e1e33,inset 0 1px #ffffff12;
 backdrop-filter:blur(19px) saturate(135%);-webkit-backdrop-filter:blur(19px) saturate(135%);padding:clamp(14px,1.4vw,24px)
}
#cba .be-glass .cba-list{border:0;border-radius:12px;margin:1rem 0}
#cba .be-glass .cba-it{background:#04132335;padding:.9rem 1rem}
#cba .be-glass .cba-it:hover,#cba .be-glass .cba-chip:hover{background:#87bbeb28}
#cba .be-glass .cba-it.on{background:#547da65c;box-shadow:inset 4px 0 #ffc252}
#cba .be-glass .cba-it .m{line-height:1.45}
#cba .be-glass .cba-in,#cba .be-glass .cba-btn,#cba .be-glass .cba-chip,#cba .be-glass .cba-msg{border-radius:9px}
#cba .be-glass .cba-btn:not(.pri):not(.dan){background:#ffffff0d;color:white}
#cba .be-glass .cba-btn.dan:hover:not([disabled]){color:#351410}
#cba .be-glass .cba-chip[aria-pressed=true]{background:#e8f4ff;color:#10283a;border-color:transparent}
#cba .be-glass .cba-fil-m{border-radius:12px;border-left-color:#f6b94a}
#cba .be-glass .cba-fil-m.is-env{border-left-color:#60d4b8}
#cba .be-glass .cba-msg{background:#d5ebff0e;color:#fff}
#cba .be-glass .cba-in::placeholder{color:#c3d6e4;opacity:1}
#cba .be-glass .cba-dot{position:static;min-width:9px;padding:0;background:#ffc252}
#cba .be-glass .be-inbox .cba-ab-f{flex-wrap:wrap;overflow:visible}
#cba .be-glass a{color:#ffcf77}
#cba .be-glass .cba-it:focus-visible{outline:2px solid #ffc252;outline-offset:-3px}
@media(max-width:899px){#cba .be-glass .cba-list{max-height:34vh}#cba .be-glass .cba-row>*{min-width:0;max-width:100%}}
@media(prefers-reduced-transparency:reduce){#cba .be-glass .be-inbox>div:first-child,#cba .be-glass .cba-card{background:#10283a}}
/* ---- Messagerie BE+ : pastilles, bulles, marée (proposition 2026-12-21) ---- */
#cba .be-glass .be-inbox .cba-list{gap:2px;background:none;max-height:calc(100vh - 330px);min-height:320px}
#cba .be-glass .be-it{display:flex;gap:.8rem;align-items:flex-start;border:0;border-radius:10px;background:transparent;padding:.75rem .8rem;transition:background .15s}
#cba .be-glass .be-it.on{background:linear-gradient(90deg,#ffc2522b,#547da633 60%);box-shadow:inset 3px 0 #ffc252}
#cba .be-it-c{flex:1;min-width:0;display:flex;flex-direction:column;gap:.18rem}
#cba .be-it .t{display:flex;justify-content:space-between;gap:.5rem;font-weight:700}
#cba .be-it-n{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#cba .be-it-h{flex:none;font-size:12px;font-weight:600;color:var(--muted);font-variant-numeric:tabular-nums}
#cba .be-it.nl .be-it-n{font-weight:800}#cba .be-it.nl .be-it-h{color:#ffc252}
#cba .be-it-p{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:13.5px}
#cba .be-it.nl .be-it-p{color:var(--text)}
#cba .be-it-b{display:flex;gap:.35rem;align-items:center;flex-wrap:wrap;margin-top:.15rem}
#cba .be-src{font-size:11px;padding:.12rem .5rem;border-radius:99px;background:#ffffff12;color:var(--muted);max-width:14em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#cba .be-st{font-size:11px;font-weight:700;padding:.12rem .55rem;border-radius:99px;border:1px solid;letter-spacing:.02em;white-space:nowrap}
#cba .be-st.att{color:#ffcf77;border-color:#ffc25270;background:#ffc2521f}
#cba .be-st.ok{color:#7fe3c9;border-color:#60d4b870;background:#60d4b81c}
#cba .be-nl{margin-left:auto;min-width:20px;height:20px;padding:0 6px;border-radius:99px;background:#ffc252;color:#0b2135;font-size:11.5px;font-weight:800;line-height:20px;text-align:center}
#cba .be-av{flex:none;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;font-family:'League Spartan',var(--cf),sans-serif;font-weight:700;font-size:15px;letter-spacing:.02em;color:#0b2135;box-shadow:0 0 0 2px #0b213599,0 0 0 3px #ffffff2e}
#cba .be-av.or{background:linear-gradient(140deg,#ffe0a1,#f2b33d)}
#cba .be-av.mer{background:linear-gradient(140deg,#b5f3e2,#3fb39a)}
#cba .be-av.ciel{background:linear-gradient(140deg,#d6ebff,#6ea6dc)}
#cba .be-av.corail{background:linear-gradient(140deg,#ffd6c9,#ee8f74)}
#cba .be-av.moi{background:#0b2135;color:#ffc252;font-size:12px;box-shadow:0 0 0 1.5px #ffc252}
#cba .be-glass .be-inbox .cba-ab-f{gap:4px;padding:4px;border-radius:12px;background:#04132366;border:1px solid #ffffff14}
#cba .be-glass .be-inbox .cba-ab-f .cba-chip{border:0;border-radius:9px;min-height:34px;background:transparent;font-size:11.5px}
#cba .be-glass .be-inbox .cba-ab-f .cba-chip[aria-pressed=true]{background:#ffc252;color:#0b2135}
#cba .be-glass .be-chat{padding:0;overflow:hidden;display:flex;flex-direction:column}
#cba .be-chat-h{display:flex;gap:.85rem;align-items:center;flex-wrap:wrap;padding:clamp(14px,1.4vw,22px);border-bottom:1px solid #ffffff1c;background:#0412227a}
#cba .be-chat-h .be-av{width:50px;height:50px;font-size:17px}
#cba .be-chat-q{flex:1 1 220px;min-width:0;display:flex;flex-direction:column}
#cba .be-chat-q strong{font-family:'League Spartan',var(--cf),sans-serif;font-size:1.3rem;font-weight:700;line-height:1.2}
#cba .be-chat-q span{font-size:13px;color:var(--muted)}
#cba .be-glass .be-conv{margin:0;padding:clamp(14px,1.6vw,26px);gap:.9rem;max-height:calc(100vh - 380px);min-height:340px;overflow:auto;
 background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='64' viewBox='0 0 240 64'%3E%3Cpath d='M0 32c20 0 20-12 40-12s20 12 40 12 20-12 40-12 20 12 40 12 20-12 40-12 20 12 40 12' fill='none' stroke='%23ffc252' stroke-opacity='.07' stroke-width='1.4'/%3E%3Cpath d='M0 56c20 0 20-10 40-10s20 10 40 10 20-10 40-10 20 10 40 10 20-10 40-10 20 10 40 10' fill='none' stroke='%2387bbeb' stroke-opacity='.06' stroke-width='1.2'/%3E%3C/svg%3E") 0 0/240px 64px,radial-gradient(ellipse at 100% 0,#427eb52e,transparent 60%),#05172866}
#cba .be-jour{display:flex;justify-content:center;margin:.3rem 0}
#cba .be-jour span{font-size:11.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);padding:.25rem .8rem;border-radius:99px;background:#0b2135b3;border:1px solid #ffffff17}
#cba .be-bl{display:flex}#cba .be-bl.moi{justify-content:flex-end}
#cba .be-bulle{max-width:min(78%,640px);padding:.75rem .95rem .55rem;border-radius:12px 12px 12px 3px;background:linear-gradient(140deg,#2a4c69d9,#14304ad9);border:1px solid #d5f1ff2e;box-shadow:0 8px 22px #020e1e40;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
#cba .be-bl.moi .be-bulle{border-radius:12px 12px 3px 12px;background:linear-gradient(140deg,#ffc25238,#c98a2a2b);border-color:#ffc25261}
#cba .be-bulle-h{display:flex;gap:.45rem;align-items:center;flex-wrap:wrap;font-size:11.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
#cba .be-bl.moi .be-bulle-h{color:#ffcf77}
#cba .be-bulle-s{font-weight:700;margin-top:.3rem}
#cba .be-glass .be-bulle-kv{margin:.35rem 0 0;font-size:13px}
#cba .be-glass .be-bulle .cba-msg.be-bulle-t{background:none;padding:0;margin:.4rem 0 .2rem;line-height:1.55}
#cba .be-bulle-p{display:flex;justify-content:space-between;align-items:center;gap:.5rem;flex-wrap:wrap;margin-top:.4rem;padding-top:.4rem;border-top:1px solid #ffffff14}
#cba .be-bulle-p time{font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums}
#cba .be-glass .be-bulle-p .cba-btn{min-height:28px;padding:.2rem .55rem;font-size:10.5px;border:0;background:#ffffff0f}
#cba .be-glass .be-bulle-p .cba-btn.dan{background:none;color:#ffb5af}
#cba .be-rep{display:flex;gap:.5rem;align-items:flex-end;padding:.8rem clamp(14px,1.4vw,22px);border-top:1px solid #ffffff1c;background:#0412228c}
#cba .be-glass .be-rep textarea.cba-in{flex:1;min-height:46px;max-height:180px;resize:none;border-radius:23px;padding:.7rem 1.1rem;line-height:1.4;background:#ffffff12;border-color:#ffffff2b}
#cba .be-glass .be-rep textarea.cba-in:focus{border-color:#ffc252;outline:0}
#cba .be-glass .be-rep .cba-btn{border-radius:23px;min-height:46px}
#cba .be-glass .be-rep .cba-btn.pri{padding:0 1.4rem;box-shadow:0 6px 18px #ffc2523d}
@media(max-width:899px){#cba .be-glass .be-inbox .cba-list{max-height:46vh;min-height:0}#cba .be-glass .be-conv{max-height:62vh;min-height:0}#cba .be-bulle{max-width:90%}#cba .be-av{width:40px;height:40px;font-size:14px}#cba .be-chat-a{width:100%}#cba .be-rep{flex-wrap:wrap}#cba .be-glass .be-rep textarea.cba-in{flex:1 1 100%}#cba .be-glass .be-rep .cba-btn{flex:1}}
` +
    '.cba-gal-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:.6rem}' +
    '.cba-gal-t{border:1.5px solid var(--line,#ddd);padding:.4rem;background:var(--surface,#fff)}.cba-gal-t.is-main{border-color:#c9a227}' +
    '.cba-gal-i{position:relative;aspect-ratio:1/1;background:#f2ece0;overflow:hidden;margin-bottom:.35rem}.cba-gal-i img{width:100%;height:100%;object-fit:cover;display:block}' +
    '.cba-gal-i span{position:absolute;left:4px;top:4px;background:#10283a;color:#fff;font-size:11px;font-weight:700;padding:2px 6px}.cba-gal-t.is-main .cba-gal-i span{background:#c9a227;color:#10283a}' +
    '.cba-gal-t .cba-in{min-height:34px;padding:.35rem .5rem;font-size:14px}' +
    '.cba-split{display:grid;grid-template-columns:1fr;gap:1rem}' +
    '@media(min-width:900px){.cba-split{grid-template-columns:minmax(300px,380px) 1fr}}' +
    '.cba-list{display:flex;flex-direction:column;border:1.5px solid var(--line,#ddd);max-height:70vh;overflow:auto}' +
    '.cba-it{display:block;width:100%;text-align:left;border:0;border-bottom:1px solid var(--line,#eee);background:var(--surface,#fff);color:inherit;padding:.7rem .8rem;cursor:pointer;font:inherit}' +
    '.cba-it.on{background:var(--surface-2,#f1f1f1);box-shadow:inset 4px 0 0 var(--ink,#111)}' +
    '.cba-it .t{font-weight:800;display:flex;gap:.4rem;align-items:center}' +
    '.cba-it .m{font-size:13px;color:var(--muted,#666);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.cba-dot{width:9px;height:9px;border-radius:50%;background:var(--danger,#c22);flex:none}' +
    '.cba-chip{border:1.5px solid var(--line,#ccc);background:transparent;color:inherit;padding:.3rem .65rem;font-weight:700;cursor:pointer;font-size:13px;min-height:34px}' +
    '.cba-chip[aria-pressed="true"]{background:var(--ink,#111);color:var(--bg,#fff);border-color:var(--ink,#111)}' +
    '.cba-msg{white-space:pre-wrap;line-height:1.55;margin:.8rem 0;padding:.9rem;background:var(--surface-2,#f6f6f6)}' +
    '.cba-kv{display:grid;grid-template-columns:110px 1fr;gap:.2rem .8rem;font-size:14px}.cba-kv dt{color:var(--muted,#666)}.cba-kv dd{margin:0;overflow-wrap:anywhere}' +
    '.cba-secs{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:.8rem}' +
    '.cba-nb{display:inline-block;min-width:20px;padding:0 6px;background:var(--ink,#111);color:var(--bg,#fff);font-size:12px;line-height:20px;text-align:center;font-weight:800}' +
    '.cba-fil{display:flex;flex-direction:column;gap:.7rem;margin-top:1rem}' +
    '.cba-fil-m{border:1px solid var(--line,#ddd);border-left:4px solid var(--gold-text,#b8860b);padding:.7rem .8rem;background:var(--surface,#fff)}' +
    '.cba-fil-m.is-env{border-left-color:var(--ink,#111);background:var(--surface-2,#f6f6f6)}' +
    '.cba-fil-m .cba-msg{margin:.5rem 0}' +
    '.cba-fil-h{display:flex;gap:.5rem;align-items:center;flex-wrap:wrap;font-size:14px}' +
    '.cba-fil-h span{color:var(--muted,#666)}' +
    '.cba-fil-h span.cba-tag{color:#fff}' +
    '.cba-pj{margin:.2rem 0 .8rem;display:flex;flex-wrap:wrap;gap:.45rem;align-items:flex-start}' +
    '.cba-pj .cba-lbl{width:100%}' +
    '.cba-pj-it{display:inline-flex;gap:.5rem;align-items:center;border:1px solid var(--line,#ddd);padding:.35rem .6rem .35rem .35rem;color:inherit;text-decoration:none;max-width:320px;background:var(--surface,#fff)}' +
    '.cba-pj-it[aria-disabled]{opacity:.6;pointer-events:none}' +
    '.cba-pj-it strong{display:block;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:230px}' +
    '.cba-pj-it small{display:block;font-size:12px;color:var(--muted,#666)}' +
    '.cba-pj-img{width:56px;height:56px;object-fit:cover;display:block;background:var(--surface-2,#eee)}' +
    '.cba-pj-ext{width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center;background:var(--ink,#111);color:var(--bg,#fff);font-weight:900;font-size:11px;flex:none}' +
    '.cba-pj-chip{display:inline-flex;gap:.3rem;align-items:center;border:1px solid var(--line,#ddd);padding:.2rem .2rem .2rem .5rem;font-size:13px;background:var(--surface-2,#f6f6f6)}' +
    '.cba-pj-chip button{border:0;background:none;font-size:18px;cursor:pointer;padding:0 .35rem;color:inherit}' +
    '.cba-tag{display:inline-block;font-size:11px;font-weight:800;text-transform:uppercase;padding:.1rem .4rem;background:#8a5a00;color:#fff;margin-left:.3rem;vertical-align:middle}' +
    '.cba-ed details{border:1.5px solid var(--line,#ddd);margin:.5rem 0;background:var(--surface,#fff)}' +
    '.cba-ed summary{cursor:pointer;padding:.6rem .8rem;font-weight:800;display:flex;gap:.5rem;align-items:center;list-style:none}' +
    '.cba-ed summary::-webkit-details-marker{display:none}' +
    '.cba-ed .inner{padding:0 .8rem .8rem}' +
    '.cba-ed fieldset{border:1px dashed var(--line,#ccc);padding:.2rem .8rem .8rem;margin:.6rem 0}' +
    '.cba-ed legend{font-weight:800;font-size:13px;padding:0 .3rem}' +
    '.cba-tools{margin-left:auto;display:flex;gap:.25rem}' +
    '.cba-lp{display:flex;align-items:center;gap:.4rem;margin:0 0 .6rem}' +
    '.cba-lp .cba-lp-b{min-width:40px;min-height:40px;display:inline-flex;align-items:center;justify-content:center}' +
    '.cba-lp .cba-lp-in,.cba-lp .cba-lp-x,.cba-lp .cba-lp-n{display:none}' +
    '.cba-lp.is-open .cba-lp-in{display:block;flex:1 1 220px;max-width:380px;margin:0}' +
    '.cba-lp.is-open .cba-lp-x{display:inline-flex}' +
    '.cba-lp .cba-lp-in::-webkit-search-cancel-button{display:none}' +
    '.cba-lp.is-open .cba-lp-n{display:inline;font-size:13px;color:var(--muted,#667);white-space:nowrap}' +
    '.cba-img{display:flex;gap:.6rem;align-items:flex-start;flex-wrap:wrap}' +
    '.cba-img img{width:96px;height:72px;object-fit:cover;background:var(--surface-2,#eee);border:1px solid var(--line,#ddd)}' +
    '.cba-img .grow{flex:1 1 220px;min-width:0}' +
    '.cba-fond-prev{flex:0 0 220px;max-width:100%;aspect-ratio:16/9;background:#222 center/cover no-repeat;filter:grayscale(.6);border:1px solid var(--line,#ddd)}' +
    '.cba-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:.7rem}' +
    '.cba-grid figure{margin:0;border:1.5px solid var(--line,#ddd);background:var(--surface,#fff)}' +
    '.cba-grid img{width:100%;aspect-ratio:4/3;object-fit:cover;display:block;background:var(--surface-2,#eee)}' +
    '.cba-grid figcaption{padding:.4rem;font-size:12px;overflow-wrap:anywhere}' +
    '.cba-toast{position:fixed;left:50%;bottom:1.2rem;transform:translate(-50%,150%);visibility:hidden;font-family:var(--font-body,system-ui,sans-serif);background:var(--ink,#111);color:var(--bg,#fff);padding:.7rem 1rem;font-weight:700;transition:transform .25s;z-index:2147483001;max-width:92vw}' +
    '.cba-toast.on{transform:translate(-50%,0);visibility:visible}.cba-toast.bad{background:var(--danger,#c22);color:#fff}' +
    '.cba-modal{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:2147483001;display:flex;align-items:center;justify-content:center;padding:1rem}' +
    '.cba-modal>div{background:var(--bg,#fff);max-width:900px;width:100%;max-height:85vh;overflow:auto;padding:1rem}' +
    '.cba-crop{max-width:820px!important}.cba-crop-stage{display:flex;justify-content:center;background:#111;padding:.5rem;margin-top:.4rem}.cba-crop-cv{touch-action:none;cursor:grab;max-width:100%;display:block}.cba-crop-cv:active{cursor:grabbing}' +
    '.cba-chip-sub{display:block;font-size:10px;font-weight:600;opacity:.75}' +
    '.cba-fmt{display:flex;flex-direction:column;gap:.3rem;text-align:left;cursor:pointer;margin:0;font:inherit;color:inherit}.cba-fmt span{font-size:13px;color:var(--text-2,#555)}.cba-fmt:hover{border-color:var(--ink,#111)}' +
    // Assistant IA de rédaction : boutons dorés
    '.cba-btn.cba-btn-ia{background:#10283a!important;border-color:#f2b33d!important;color:#f2b33d!important}.cba-btn.cba-btn-ia:hover{background:#f2b33d!important;color:#10283a!important}' +
    '.cba-fmt-ia{width:100%;margin:.3rem 0 .9rem!important;padding:.9rem 1rem;background:#10283a!important;color:#fff!important;border:2px solid #f2b33d!important}.cba-fmt-ia strong{color:#f2b33d;font-size:1.05rem}.cba-fmt-ia span{color:#e6edf0!important}' +
    '.cba-ia-rappel{border-left:4px solid #f2b33d!important}' +
    '.cba-radio{display:inline-flex;gap:.45rem;align-items:center;font-weight:700;min-height:36px;margin-right:.8rem}' +
    '.cba-count{float:right;font-weight:600;text-transform:none;letter-spacing:0}' +
    '.cba-grid2{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:0 .8rem}' +
    '.cba-tbar{padding:.4rem 0;position:sticky;top:0;z-index:3;background:var(--surface,#fff);gap:.35rem}.cba-body-in{font-size:16px;line-height:1.65;overflow:hidden;min-height:300px}' +
    '.cba-body-in.cba-drop{outline:3px dashed var(--co,#f2b33d);outline-offset:-3px}' +
    '.cba-imp-modal>div.cba-imp{max-width:980px}.cba-imp-zone{display:flex;flex-direction:column;gap:.3rem;align-items:center;justify-content:center;text-align:center;border:2px dashed var(--line-2,#bbb);padding:1.4rem 1rem;margin-top:.8rem;cursor:pointer;border-radius:.5rem}.cba-imp-zone.on,.cba-imp-zone:hover,.cba-imp-zone:focus-visible{border-color:#f2b33d;background:rgba(242,179,61,.08)}.cba-imp-zone span{font-size:13px;color:var(--muted,#666)}' +
    '.cba-imp-det{margin-top:.6rem}.cba-imp-det summary{cursor:pointer;font-weight:700;padding:.3rem 0}.cba-imp-err{color:var(--danger,#c22);font-weight:700}' +
    '.cba-imp-carte{border:1px solid var(--line,#ddd);border-left:4px solid #f2b33d;padding:.8rem;margin:.6rem 0;border-radius:.4rem}.cba-imp-carte.off{opacity:.55}.cba-imp-tete{display:flex;gap:.7rem;align-items:center}.cba-imp-tete .grow{flex:1;min-width:0}.cba-imp-tete strong{display:block}.cba-imp-tete .m{display:block;font-size:13px;color:var(--muted,#666)}' +
    '.cba-imp-vign{width:92px;height:62px;object-fit:cover;flex:none;background:var(--surface-2,#eee);display:flex;align-items:center;justify-content:center;font-size:11px;color:var(--muted,#666)}.cba-imp-coche{display:flex;align-items:center;gap:.3rem;font-size:13px}' +
    '.cba-imp-notes{margin:.5rem 0 0;padding-left:1.1rem;font-size:13px;color:#7a5208}.cba-imp-grille{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.5rem .6rem;margin-top:.6rem}.cba-imp-ch{grid-column:span 4;display:flex;flex-direction:column;gap:.2rem;font-size:13px;font-weight:700}.cba-imp-ch.court{grid-column:span 1}' +
    '.cba-imp-opts{display:flex;flex-direction:column;gap:.35rem;margin:.8rem 0;padding:.7rem;background:var(--surface-2,#f4f4f4);border-radius:.4rem}.cba-imp-pied{position:sticky;bottom:-1rem;background:var(--bg,#fff);padding:.6rem 0}' +
    '@media (max-width:640px){.cba-imp-grille{grid-template-columns:repeat(2,minmax(0,1fr))}.cba-imp-ch{grid-column:span 2}.cba-imp-tete{flex-wrap:wrap}.cba-imp-vign{width:72px;height:50px}}' +
    '.cba-photos{border-top:1px solid var(--line,#ddd);padding-top:.6rem;margin-bottom:.6rem}' +
    '.cba-photo{display:flex;gap:.6rem;align-items:flex-start;flex-wrap:wrap;padding:.5rem 0;border-bottom:1px solid var(--line,#eee)}' +
    '.cba-photo img{width:112px;height:76px;object-fit:cover;background:var(--surface-2,#eee);flex:none}' +
    '.cba-photo .grow{flex:1 1 220px;min-width:0}' +
    '@media (max-width:640px){.cba-tbar{flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none}.cba-tbar>*{flex:none}.cba-photo img{width:84px;height:60px}}' +
    '.cba-prev{max-width:720px;margin:0 auto;font-size:17px;line-height:1.65}.cba-prev h1{font-size:2rem;line-height:1.1;margin:.3rem 0 .6rem}.cba-prev .dek{font-size:1.15rem;font-weight:600}.cba-prev img{width:100%;height:auto;display:block;margin:1rem 0}.cba-prev h2{font-size:1.3rem;margin:1.4rem 0 .4rem}.cba-prev blockquote{border-left:4px solid var(--ink,#111);margin:1rem 0;padding:.2rem 1rem;font-style:italic;font-size:1.15rem}.cba-prev figure{margin:1rem 0}.cba-prev figcaption{font-size:13px;color:var(--muted,#666)}.cba-prev .pts{background:var(--surface-2,#f4f4f4);padding:.8rem 1rem .8rem 2rem}.cba-prev .by{color:var(--muted,#666);font-size:14px}' +
    '.cba-pvbar{position:fixed;left:50%;bottom:calc(76px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:2147483002;display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;justify-content:center;background:#0b0b0b;color:#fff;padding:.6rem .8rem;border:2px solid #fff;box-shadow:0 18px 50px -12px rgba(0,0,0,.6);font-family:var(--font-body,system-ui,sans-serif);font-size:14px;width:max-content;max-width:calc(100vw - 24px)}' +
    '.cba-pvbar .cba-btn{border-color:#fff;background:transparent;color:#fff}.cba-pvbar .cba-btn.pri{background:#fff;color:#0b0b0b}' +
    '.cba-tag.dr{background:#2f5d8a}' +
    '.cba-gzplan{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:.4rem}.cba-gzt{display:flex;flex-direction:column;gap:.15rem;text-align:left;border:1.5px solid var(--line,#ccc);background:var(--surface,#fff);color:inherit;padding:.45rem .5rem;min-height:74px;cursor:pointer;font:inherit}.cba-gzt .n{font-weight:900;font-size:12px;color:var(--muted,#666)}.cba-gzt .t{font-weight:800;font-size:13px;line-height:1.2;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.cba-gzt .m{font-size:11.5px;color:var(--muted,#666)}.cba-gzt.on{border-color:var(--ink,#111);box-shadow:inset 0 0 0 2px var(--ink,#111)}.cba-gzt.free{border-style:dashed;opacity:.75}.cba-gzt.fix{background:var(--surface-2,#f3f3f3);cursor:default}button.cba-gzt.fix{cursor:pointer}.cba-gzt.warn{border-color:#b26a00}' +
    '.cba-imp-zone{display:flex;flex-direction:column;gap:.3rem;border:2px dashed var(--line-2,#bbb);padding:1rem 1.1rem;cursor:pointer;text-align:left}.cba-imp-zone.on,.cba-imp-zone:hover{border-color:var(--gold-text,#b8860b);background:color-mix(in srgb,var(--gold-text,#b8860b) 8%,transparent)}.cba-imp-zone-t{font-weight:800;font-size:15px}.cba-imp-tbl td,.cba-imp-tbl th{padding:.3rem .25rem;white-space:nowrap}' +
    '.cba-tbl{width:100%;border-collapse:collapse;font-size:14px}.cba-tbl td,.cba-tbl th{border-bottom:1px solid var(--line,#ddd);padding:.5rem .4rem;text-align:left;vertical-align:top}' +
    // ===== Thème BE+ « Marée » des sous-options (bleu nuit #10283a, or #f2b33d, League Spartan) =====
    '#cba{--cn:#10283a;--co:#f2b33d;--cf:var(--bn-font,"League Spartan",system-ui,sans-serif)}' +
    '#cba .cba-body{background:var(--bg,#e9efee)}' +
    '#cba .cba-h{font-family:var(--cf);font-weight:800;font-size:clamp(1.7rem,4.2vw,2.4rem);line-height:1;letter-spacing:-.02em;margin:.2rem 0 .7rem;color:var(--ink)}' +
    '#cba .cba-h::after{content:"";display:block;width:56px;height:4px;background:var(--co);margin-top:.6rem}' +
    '#cba .cba-sub{color:var(--text-2);line-height:1.5}' +
    // Clubs accompagnés par un partenaire (cases à cocher, angles droits, liseré or quand coché)
    '#cba .cba-aff-now{display:flex;align-items:center;justify-content:space-between;gap:.6rem;flex-wrap:wrap;padding:.55rem .7rem;border:1px solid var(--line-2);border-left:3px solid var(--co);background:var(--surface)}#cba .cba-aff-now>span:first-child{display:flex;flex-direction:column;min-width:0}#cba .cba-aff-now small{color:var(--muted);font-size:12.5px}' +
    '#cba .cba-aff-act{display:flex;gap:.4rem;flex-wrap:wrap;align-items:center}' +
    '#cba .cba-aff-prop{border:1px solid var(--line-2);border-top:3px solid var(--co);background:color-mix(in srgb,var(--co) 5%,var(--surface));padding:.8rem .8rem .7rem}' +
    '#cba .cba-aff-t{margin:0;font-family:var(--cf);font-weight:800;font-size:12.5px;letter-spacing:.08em;text-transform:uppercase}' +
    '#cba .cba-aff-sugg{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:.45rem}#cba .cba-aff-prop .cba-pc-row{flex-wrap:nowrap}#cba .cba-aff-prop .cba-pc-club{flex:1 1 auto}' +
    '#cba .cba-aff-club{display:flex;flex-direction:column;align-items:flex-start;gap:.15rem;text-align:left;padding:.6rem .7rem;border:1.5px solid var(--line-2);background:var(--surface);color:inherit;cursor:pointer;font:inherit;min-height:44px}#cba .cba-aff-club:hover,#cba .cba-aff-club:focus-visible{border-color:var(--co)}#cba .cba-aff-club small{color:var(--muted);font-size:12px}#cba .cba-aff-go{margin-top:.2rem;font-family:var(--cf);font-weight:800;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--co)}' +
    '#cba .cba-pc-list{max-height:340px;overflow:auto;border:1px solid var(--line-2);background:var(--surface)}' +
    '#cba .cba-pc-row{display:flex;align-items:center;justify-content:space-between;gap:.8rem;padding:.55rem .7rem;border-bottom:1px solid var(--line);border-left:3px solid transparent;flex-wrap:wrap}' +
    '#cba .cba-pc-row.is-on{border-left-color:var(--co);background:color-mix(in srgb,var(--co) 7%,var(--surface))}' +
    '#cba .cba-pc-club{display:flex;align-items:center;gap:.6rem;cursor:pointer;min-width:0;flex:1 1 220px}' +
    '#cba .cba-pc-club span{display:flex;flex-direction:column;min-width:0}' +
    '#cba .cba-pc-club small{color:var(--muted);font-size:12.5px}' +
    '#cba .cba-pc-pr{display:flex;align-items:center;gap:.4rem;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--text-2);cursor:pointer}' +
    '#cba .cba-pc-pr:has(input[disabled]){opacity:.4;cursor:default}' +
    '#cba .cba-btn{display:inline-flex;align-items:center;justify-content:center;gap:.45rem;font-family:var(--cf);font-weight:700;font-size:12.5px;letter-spacing:.07em;text-transform:uppercase;line-height:1.1;border:1.5px solid var(--line-2,#b4c6c4);background:var(--surface);color:var(--ink);padding:.55rem .95rem;min-height:42px;text-decoration:none;transition:background .15s,border-color .15s,color .15s,transform .1s}' +
    '#cba .cba-btn:hover:not([disabled]){border-color:var(--ink)}' +
    '#cba .cba-btn:active:not([disabled]){transform:translateY(1px)}' +
    '#cba .cba-btn.pri{background:var(--acc,#10283a);border-color:var(--acc,#10283a);color:var(--on-acc,#fff)}' +
    '#cba .cba-btn.pri:hover:not([disabled]){background:var(--co);border-color:var(--co);color:var(--cn)}' +
    '#cba .cba-btn.dan{border-color:color-mix(in srgb,var(--danger) 45%,transparent);color:var(--danger);background:transparent}' +
    '#cba .cba-btn.dan:hover:not([disabled]){background:var(--danger);border-color:var(--danger);color:#fff}' +
    '#cba .cba-btn.sm{min-height:36px;padding:.3rem .65rem;font-size:11.5px}' +
    '#cba .cba-btn[disabled]{opacity:.42}' +
    '#cba .cba-btn:focus-visible,#cba .cba-chip:focus-visible,#cba .cba-sec:focus-visible,#cba summary:focus-visible{outline:2px solid var(--co);outline-offset:2px}' +
    '#cba .cba-ico{font-size:1.05em;line-height:1;letter-spacing:0}' +
    '#cba .cba-s{display:none}' +
    '#cba .cba-in{border:1.5px solid var(--line-2,#b4c6c4);background:var(--surface);color:var(--text);min-height:44px;padding:.6rem .7rem;transition:border-color .15s,box-shadow .15s}' +
    '#cba .cba-in:hover{border-color:var(--muted)}' +
    '#cba .cba-in:focus{outline:none;border-color:var(--ink);box-shadow:0 0 0 3px color-mix(in srgb,var(--co) 55%,transparent)}' +
    '#cba .cba-lbl{font-family:var(--cf);font-weight:700;font-size:11px;letter-spacing:.14em;color:var(--text-2);margin:1rem 0 .35rem}' +
    '#cba .cba-card{border:1px solid var(--line);background:var(--surface)}' +
    '#cba .cba-note{border:0;border-radius:0;box-shadow:none;background:linear-gradient(var(--co),var(--co)) 0 0/34px 1px no-repeat;padding:.7rem 0 0;margin:.2rem 0 1rem;font-family:\'Cormorant Garamond\',Georgia,serif;font-style:italic;font-weight:500;font-size:17.5px;line-height:1.42;font-variant-numeric:lining-nums;color:var(--text-2,var(--text))}#cba .cba-note :is(b,strong){font-family:inherit;font-weight:600;color:var(--ink,var(--text))}' +
    '#cba .cba-chip{font-family:var(--cf);font-weight:700;font-size:12px;letter-spacing:.06em;text-transform:uppercase;border:1.5px solid var(--line-2);min-height:38px}' +
    '#cba .cba-chip[aria-pressed="true"]{background:var(--acc);border-color:var(--acc);color:var(--on-acc)}' +
    '#cba .cba-tag{font-family:var(--cf);font-weight:700;letter-spacing:.08em;background:var(--cn);color:var(--co);padding:.22rem .45rem .14rem;margin-left:0}' +
    '#cba .cba-tag.dr{background:var(--co);color:var(--cn)}' +
    // Abonnés en lignes repliables
    '#cba .cba-abs{border-top:1px solid var(--line)}' +
    '#cba .cba-ab{border-bottom:1px solid var(--line);background:var(--surface)}' +
    '#cba .cba-ab.is-open{box-shadow:inset 3px 0 0 var(--co);margin:.4rem 0;border:1px solid var(--line)}' +
    '#cba .cba-ab-l{display:flex;align-items:center;gap:.7rem;width:100%;min-height:56px;padding:.5rem .7rem;border:0;background:none;font:inherit;color:inherit;text-align:left;cursor:pointer}' +
    '#cba .cba-ab-l:hover{background:color-mix(in srgb,var(--co) 8%,var(--surface))}' +
    '#cba .cba-ab-l:focus-visible{outline:2px solid var(--co);outline-offset:-2px}' +
    '#cba .cba-ab-av{flex:none;width:34px;height:34px;display:grid;place-items:center;background:var(--cn,#10283a);color:var(--co,#c9a227);font-family:var(--cf);font-weight:800;font-size:13px;letter-spacing:.02em}' +
    '#cba .cba-ab-t{flex:1;min-width:0;display:flex;flex-direction:column;gap:.1rem}' +
    '#cba .cba-ab-t strong{font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '#cba .cba-ab-t small{font-size:12.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '#cba .cba-ab-p{flex:none;display:flex;gap:.25rem;flex-wrap:wrap;justify-content:flex-end;max-width:45%}' +
    '#cba .cba-ab-pt{font-family:var(--cf);font-weight:700;font-size:10px;letter-spacing:.08em;text-transform:uppercase;padding:.18rem .38rem .12rem;white-space:nowrap}' +
    '#cba .cba-ab-ch{flex:none;color:var(--muted);font-size:14px;width:1rem;text-align:center}' +
    '#cba .cba-ab-d{padding:.2rem .9rem .9rem;border-top:1px solid var(--line)}' +
    '@media (max-width:560px){#cba .cba-ab-f{flex-wrap:nowrap;overflow-x:auto;padding-bottom:.3rem}#cba .cba-ab-f>*{flex:none}#cba .cba-ab-p{display:none}#cba .cba-ab-l{padding:.5rem .4rem}}' +
    '#cba .cba-it.on{box-shadow:inset 4px 0 0 var(--co)}' +
    '#cba .cba-nb{background:var(--cn);color:var(--co)}' +
    // Écran des sections
    '#cba .cba-search{max-width:520px;margin:0 0 .9rem;padding-left:2.4rem;background:var(--surface) no-repeat .8rem 50%/16px url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23587080%22 stroke-width=%222.4%22%3E%3Ccircle cx=%2211%22 cy=%2211%22 r=%227%22/%3E%3Cpath d=%22m20 20-4-4%22/%3E%3C/svg%3E")}' +
    '#cba .cba-resume{display:flex;flex-wrap:wrap;gap:.45rem;align-items:center;margin:0 0 .4rem}' +
    '#cba .cba-resume-k{font-family:var(--cf);font-weight:700;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:var(--text-2);margin-right:.2rem}' +
    '#cba .cba-resume .cba-chip{border-color:var(--co);background:color-mix(in srgb,var(--co) 18%,var(--surface))}' +
    '#cba .cba-fam{margin-top:1.4rem}' +
    '#cba .cba-fam-h{display:flex;align-items:baseline;gap:.4rem .8rem;flex-wrap:wrap;padding-bottom:.55rem;margin-bottom:.75rem;border-bottom:1px solid var(--line-2)}' +
    '#cba .cba-fam-h span{font-family:var(--cf);font-weight:800;font-size:14px;letter-spacing:.18em;text-transform:uppercase;color:var(--ink)}' +
    '#cba .cba-fam-h span::before{content:"";display:inline-block;width:9px;height:9px;background:var(--co);margin-right:.55rem;vertical-align:.08em}' +
    '#cba .cba-fam-h small{color:var(--muted);font-size:13px}' +
    '#cba .cba-secs{grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:.7rem}' +
    '#cba .cba-sec{display:flex;flex-direction:column;gap:.45rem;text-align:left;font:inherit;color:inherit;cursor:pointer;background:var(--surface);border:1px solid var(--line);border-top:3px solid var(--cn);padding:.95rem 1rem .8rem;min-height:150px;transition:transform .18s,box-shadow .18s,border-color .18s}' +
    '#cba .cba-sec:hover{transform:translateY(-2px);border-top-color:var(--co);box-shadow:0 14px 30px -20px var(--shadow,rgba(16,40,58,.4))}' +
    '#cba .cba-sec.has-draft{border-top-color:var(--co)}' +
    '#cba .cba-sec-t{font-family:var(--cf);font-weight:800;font-size:17px;line-height:1.1;text-transform:uppercase;letter-spacing:-.005em;color:var(--ink)}' +
    '#cba .cba-sec-d{flex:1;font-size:13.5px;line-height:1.45;color:var(--text-2);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
    '#cba .cba-sec-f{display:flex;align-items:center;gap:.4rem;flex-wrap:wrap;padding-top:.55rem;border-top:1px solid var(--line)}' +
    '#cba .cba-sec-n{font-size:12.5px;color:var(--muted)}' +
    '#cba .cba-sec-go{margin-left:auto;font-family:var(--cf);font-weight:700;font-size:11.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--ink);transition:transform .18s}' +
    '#cba .cba-sec:hover .cba-sec-go{transform:translateX(3px)}' +
    // Barre d'actions d'un éditeur
    '#cba .cba-act{position:sticky;top:-1.2rem;z-index:4;display:flex;flex-wrap:wrap;align-items:center;gap:.6rem 1rem;background:var(--cn);color:#f1f5f6;padding:.7rem .9rem;margin:0 0 1rem;border-bottom:3px solid var(--co);box-shadow:0 12px 30px -22px rgba(0,0,0,.7)}' +
    '#cba .cba-act-h{display:flex;align-items:center;gap:.7rem;flex:1 1 300px;min-width:0}' +
    '#cba .cba-act-t{display:flex;flex-direction:column;min-width:0;flex:1}' +
    '#cba .cba-act-k{white-space:nowrap;font-family:var(--cf);font-weight:700;font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:var(--co)}' +
    '#cba .cba-act-t strong{font-family:var(--cf);font-weight:800;font-size:19px;line-height:1.05;text-transform:uppercase;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '#cba .cba-state{flex:none;font-family:var(--cf);font-weight:700;font-size:10.5px;letter-spacing:.12em;text-transform:uppercase;padding:.35rem .6rem .28rem;border:1px solid rgba(255,255,255,.28);color:#c9d6dc;white-space:nowrap}' +
    '#cba .cba-state::before{content:"✓ "}' +
    '#cba .cba-state.is-dirty{border-color:var(--co);color:var(--co)}' +
    '#cba .cba-state.is-dirty::before{content:"● "}' +
    '#cba .cba-state.is-busy::before{content:"… "}' +
    '#cba .cba-act-b{display:flex;gap:.45rem;align-items:stretch}' +
    '#cba .cba-act .cba-btn{background:transparent;border-color:rgba(255,255,255,.3);color:#fff}' +
    '#cba .cba-act .cba-btn:hover:not([disabled]){border-color:var(--co);color:var(--co)}' +
    '#cba .cba-act .cba-btn.pri{background:var(--co);border-color:var(--co);color:var(--cn)}' +
    '#cba .cba-act .cba-btn.pri:hover:not([disabled]){background:#fff;border-color:#fff;color:var(--cn)}' +
    '#cba .cba-act .cba-btn[disabled]{opacity:.45}' +
    '#cba .cba-act .cba-btn.pri[disabled]{background:transparent;border-color:rgba(242,179,61,.6);color:#f2b33d;opacity:.6}' +
    '#cba .cba-back{padding:.5rem .7rem}' +
    '#cba .cba-more{position:relative}' +
    '#cba .cba-more>summary{list-style:none;height:100%;min-width:44px;font-size:18px;letter-spacing:0;cursor:pointer}' +
    '#cba .cba-more>summary::-webkit-details-marker{display:none}' +
    '#cba .cba-more[open]>summary{border-color:var(--co);color:var(--co)}' +
    '#cba .cba-more-m{position:absolute;right:0;top:calc(100% + 8px);z-index:5;width:280px;max-width:86vw;background:var(--cn);border:1px solid rgba(255,255,255,.18);border-top:3px solid var(--co);box-shadow:0 24px 50px -18px rgba(0,0,0,.75)}' +
    '#cba .cba-more-i{display:flex;flex-direction:column;gap:.15rem;width:100%;text-align:left;background:none;border:0;border-bottom:1px solid rgba(255,255,255,.1);color:#fff;padding:.8rem 1rem;cursor:pointer;font:inherit}' +
    '#cba .cba-more-i:last-child{border-bottom:0}' +
    '#cba .cba-more-i strong{font-family:var(--cf);font-weight:700;font-size:13px;letter-spacing:.06em;text-transform:uppercase}' +
    '#cba .cba-more-i small{font-size:12.5px;color:#a9bcc6}' +
    '#cba .cba-more-i:hover strong{color:var(--co)}' +
    '#cba .cba-more-i.dan strong{color:#ff9f97}' +
    // Mode d'emploi d'une section
    '#cba .cba-how{display:flex;gap:.75rem;align-items:flex-start;background:var(--surface);border:1px solid var(--line);border-left:4px solid var(--co);padding:.75rem .9rem;margin:0 0 1rem}' +
    '#cba .cba-how-i{flex:none;width:22px;height:22px;display:inline-flex;align-items:center;justify-content:center;background:var(--cn);color:var(--co);font-family:Georgia,serif;font-style:italic;font-weight:700;font-size:13px;margin-top:.1rem}' +
    '#cba .cba-how-t{margin:0;font-size:14px;line-height:1.5;color:var(--text-2)}' +
    '#cba .cba-how.is-cut .cba-how-t{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
    '#cba .cba-how-b{background:none;border:0;padding:.35rem 0 0;color:var(--ink);font-family:var(--cf);font-weight:700;font-size:11px;letter-spacing:.12em;text-transform:uppercase;cursor:pointer;text-decoration:underline;text-decoration-color:var(--co);text-underline-offset:3px;text-decoration-thickness:2px}' +
    // Fiches dépliables (monter, descendre, dupliquer, supprimer)
    '#cba .cba-ed details{border:1px solid var(--line);background:var(--surface);margin:.45rem 0;transition:box-shadow .2s}' +
    '#cba .cba-ed details[open]{box-shadow:inset 4px 0 0 var(--co),0 14px 30px -24px var(--shadow,rgba(16,40,58,.5))}' +
    '#cba .cba-ed summary{min-height:54px;padding:.5rem .55rem .5rem .75rem;gap:.6rem}' +
    '#cba .cba-sum-n{flex:none;min-width:28px;height:28px;padding:0 .3rem;display:inline-flex;align-items:center;justify-content:center;background:var(--cn);color:var(--co);font-family:var(--cf);font-weight:800;font-size:12.5px}' +
    '#cba .cba-sum-t{flex:1;min-width:0;font-family:var(--cf);font-weight:700;font-size:15.5px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '#cba .cba-sum-c{flex:none;width:20px;text-align:center;font-size:20px;line-height:1;color:var(--muted);transition:transform .2s}' +
    '#cba .cba-ed details[open]>summary .cba-sum-c{transform:rotate(90deg);color:var(--ink)}' +
    '#cba .cba-tools{gap:.3rem}' +
    '#cba .cba-tools .cba-btn{min-width:36px;padding:.25rem .5rem}' +
    '#cba .cba-ed .inner{padding:.1rem 1rem 1rem}' +
    '#cba .cba-ed fieldset{border:0;border-top:1px solid var(--line);padding:.3rem 0 .4rem;margin:.9rem 0 0}' +
    '#cba .cba-ed legend{font-family:var(--cf);font-weight:700;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:var(--gold-text);padding:0 .5rem 0 0}' +
    '#cba .cba-add{border-style:dashed;width:100%;min-height:44px;margin-top:.5rem!important}' +
    '#cba .cba-add:hover:not([disabled]){border-style:solid;background:color-mix(in srgb,var(--co) 14%,var(--surface))}' +
    // Aperçu sur le site, messages et fenêtres
    '.cba-pvbar{background:#10283a!important;border:0!important;border-top:3px solid #f2b33d!important}' +
    '.cba-pvbar .cba-btn{font-family:var(--bn-font,sans-serif);text-transform:uppercase;letter-spacing:.06em;font-size:12.5px}' +
    '.cba-pvbar .cba-btn.pri{background:#f2b33d!important;border-color:#f2b33d!important;color:#10283a!important}' +
    '.cba-toast{background:#10283a!important;color:#fff!important;border-left:4px solid #f2b33d}' +
    '.cba-toast.bad{background:#b3261e!important;border-left-color:#fff}' +
    '.cba-modal>div{border-top:4px solid #f2b33d}' +
    '.cba-modal>div.cba-carnet-f{max-width:560px;padding:1.1rem 1.2rem 1.3rem}' +
    '.cba-carnet-f textarea.cba-in{width:100%;resize:vertical;font:inherit}' +
    '.cba-carnet-2{display:grid;grid-template-columns:1fr 1fr;gap:0 .8rem}' +
    '@media (max-width:560px){.cba-carnet-2{grid-template-columns:1fr}}' +
    // Téléphone : barre d'actions en deux lignes, libellés courts, gros boutons tactiles, pas de zoom iOS dans les champs
    '@media(max-width:760px){#cba .cba-body{padding-left:.75rem;padding-right:.75rem}' +
    '#cba .cba-act{margin:0 -.75rem 1rem;padding:.6rem .75rem .7rem;gap:.55rem}' +
    '#cba .cba-act-h{flex-basis:100%;gap:.55rem}' +
    '#cba .cba-act-t strong{font-size:17px}' +
    '#cba .cba-act-b{flex-basis:100%;display:grid;grid-template-columns:1fr 1fr 1.25fr 46px}' +
    '#cba .cba-act .cba-btn{min-height:46px;padding:.45rem .4rem}' +
    '#cba .cba-back{min-width:44px}' +
    '#cba .cba-l{display:none}' +
    '#cba .cba-s{display:inline}' +
    '#cba .cba-in{font-size:16px}' +
    '#cba .cba-secs{grid-template-columns:1fr;gap:.55rem}' +
    '#cba .cba-sec{min-height:0;padding:.85rem .9rem .7rem}' +
    '#cba .cba-tools .cba-btn{min-width:38px;min-height:38px}' +
    '#cba .cba-ed summary{padding-left:.6rem;flex-wrap:wrap}' +
    '#cba .cba-ed details:not([open])>summary>.cba-tools{display:none}' +
    '#cba .cba-ed details[open]>summary>.cba-tools{order:3;flex-basis:100%;margin-left:0;padding-left:calc(28px + .6rem)}' +
    '#cba .cba-ed .inner{padding:.1rem .75rem .9rem}' +
    '#cba .cba-artl{flex-wrap:wrap}' +
    '#cba .cba-artl>.cba-tools{flex-basis:100%;margin-left:0}' +
    '#cba .cba-artl>.cba-tools>.cba-btn.pri{flex:1}}';

  // Un identifiant de fichier commun aux rubriques dans le profil, jamais la photo dans le JWT.
  // Les objets utilisent le stockage privé existant des administrateurs.
  var baseFonds, fondActif = '', versionFond = 0, urlFond = '', photoVue = '', travauxFond = new Map();
  function cleFond() { return A.user && A.user.id ? JSON.stringify([A.user.id,"global"]) : ''; }
  function stockFond(key, value) {
    var lecture = value === undefined;
    if (!baseFonds) baseFonds = new Promise(function (resolve, reject) {
      var req = indexedDB.open('casa-admin-apparence', 1);
      req.onupgradeneeded = function () { req.result.createObjectStore('fonds'); };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = req.onblocked = function () { reject(new Error('Cache indisponible')); };
    });
    return baseFonds.then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction('fonds', lecture ? 'readonly' : 'readwrite'), store = tx.objectStore('fonds');
        var req = lecture ? store.get(key) : value === null ? store.delete(key) : store.put(value,key);
        tx.oncomplete = function () { resolve(req.result); };
        tx.onabort = function () { reject(tx.error); };
      });
    });
  }
  function montrerFond(blob, ref) {
    if (urlFond) URL.revokeObjectURL(urlFond);
    urlFond = blob ? URL.createObjectURL(blob) : '';
    photoVue = ref || '';
    if (root) root.style.setProperty('--cba-photo', urlFond ? 'url("' + urlFond + '")' : 'none');
  }
  function validerCompte(uid) {
    if (!uid || !A.user || A.user.id !== uid || !isAdmin()) throw new Error('Session administrateur requise');
  }
  async function lireRef(uid) {
    validerCompte(uid);
    var info = await db(function(c){return c.auth.getUser();});
    if (!info || !info.user || info.user.id !== uid) throw new Error('Session expirée');
    var meta = info.user.user_metadata || {}, tab = 'global';
    // Compatibilité avec les anciens fonds, sans déplacer ni écraser les photos.
    if (!meta.be_fond_global) {
      tab = ['msg','content','sport','direct','img','subs','cloud','carnet','avis','parts','clics','notif','diapos','valid','team','help'].find(function(t){
        return /^[a-f0-9-]{36}\.webp$/.test(meta['be_fond_'+t]);
      }) || 'global';
    }
    var ref = meta['be_fond_'+tab];
    if (ref && ref !== 'uni' && !/^[a-f0-9-]{36}\.webp$/.test(ref)) throw new Error('Référence de fond invalide');
    return {ref:ref || '',tab:tab};
  }
  function dossier(uid,tab) { return 'admin/fonds/'+uid+'/'+tab+'/'; }
  async function optimiserFond(source) {
    var image = new Image(), src = typeof source === 'string' ? source : URL.createObjectURL(source);
    try {
      image.src = src;
      await image.decode();
      var k = Math.min(1,2560/Math.max(image.naturalWidth,image.naturalHeight));
      var canvas = document.createElement('canvas');
      canvas.width = Math.max(1,Math.round(image.naturalWidth*k));
      canvas.height = Math.max(1,Math.round(image.naturalHeight*k));
      canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
      return await new Promise(function(ok,ko){canvas.toBlob(function(b){if(b && b.size<=10485760) ok(b); else ko(new Error('Photo trop lourde'));},'image/webp',.92);});
    } finally { if (typeof source !== 'string') URL.revokeObjectURL(src); }
  }
  function enregistrerFond(tab,source,migration) {
    var key = cleFond(), uid = A.user && A.user.id;
    if (!key || travauxFond.has(key)) return Promise.reject(new Error('Enregistrement en cours'));
    var travail = (async function(){
      var choix = await lireRef(uid), ancien = choix.ref;
      if (migration && ancien) return;
      var blob = source ? await optimiserFond(source) : null;
      var ref = blob ? crypto.randomUUID()+'.webp' : 'uni';
      var dir = dossier(uid,'global');
      validerCompte(uid);
      if (blob) await db(function(c){return c.storage.from('pieces-jointes').upload(dir+ref,blob,{contentType:blob.type,upsert:false});});
      validerCompte(uid);
      var data = {be_fond_global:ref};
      var result = await db(function(c){return c.auth.updateUser({data:data});});
      if (!result || !result.user || result.user.id !== uid || result.user.user_metadata.be_fond_global !== ref) throw new Error('Profil non enregistré');
      if (fondActif === key && key === cleFond()) { versionFond++; montrerFond(blob,ref); }
      await stockFond(key,blob ? {ref:ref,blob:blob} : null).catch(function(){});
      if (choix.tab === 'global' && ancien && ancien !== 'uni' && ancien !== ref && cleFond() === key) {
        await db(function(c){return c.storage.from('pieces-jointes').remove([dir+ancien]);}).catch(function(){});
      }
    })();
    travauxFond.set(key,travail);
    return travail.finally(function(){travauxFond.delete(key);});
  }
  async function chargerFond(tab,force) {
    var key = cleFond(), uid = A.user && A.user.id;
    if (key === fondActif && !force) return;
    if (key !== fondActif) montrerFond(null);
    fondActif = key;
    var seq = ++versionFond;
    function actif(){return seq === versionFond && S.open && key === cleFond();}
    if (!key) return;
    try {
      if (travauxFond.has(key)) await travauxFond.get(key);
      var cache = await stockFond(key).catch(function(){return null;});
      if (!actif()) return;
      if (cache && cache.blob instanceof Blob && !photoVue) montrerFond(cache.blob,cache.ref);
      var choix = await lireRef(uid), ref = choix.ref;
      if (!ref && !cache) {
        cache = await stockFond(JSON.stringify([uid,tab])).catch(function(){return null;});
      }
      if (!actif() || travauxFond.has(key)) return;
      if (!ref && typeof cache === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(cache)) {
        await enregistrerFond(tab,cache,true);
        if (actif()) chargerFond(tab,true);
        return;
      }
      if (!ref || ref === 'uni') {
        montrerFond(null,ref);
        if (cache) await stockFond(key,null).catch(function(){});
        return;
      }
      if (ref === photoVue) return;
      var blob = await db(function(c){return c.storage.from('pieces-jointes').download(dossier(uid,choix.tab)+ref);});
      if (!actif() || travauxFond.has(key)) return;
      if (!(blob instanceof Blob) || !/^image\/(webp|png|jpeg)$/.test(blob.type)) throw new Error('Photo illisible');
      montrerFond(blob,ref);
      await stockFond(key,{ref:ref,blob:blob}).catch(function(){});
    } catch (e) {
      if (actif()) toast('Fond non synchronisé. Vérifiez la connexion et les droits de stockage.');
    }
  }
  function actualiserFond() { if (S.open && !document.hidden) chargerFond(S.tab,true); }
  window.addEventListener('focus',actualiserFond);
  window.addEventListener('online',actualiserFond);
  document.addEventListener('visibilitychange',actualiserFond);
  if (A.onChange) A.onChange(function(){if(S.open && cleFond()!==fondActif) actualiserFond();});
  function choisirFond(tab) {
    var key = cleFond(), pending = false;
    var status = E('p',{role:'status'},'Ce fond s’applique à toutes les rubriques de votre compte admin sur le site et dans l’application BE+. JPEG, PNG ou WebP, 12 Mo maximum.');
    var dlg = E('dialog',{class:'be-picker cba-keep','aria-labelledby':'be-fond-titre'});
    function fermer() { dlg.close(); dlg.remove(); }
    dlg.oncancel = function (e) { e.preventDefault(); fermer(); };
    dlg.onkeydown = function (e) { if (e.key === 'Escape') e.stopPropagation(); };
    async function appliquer(photo) {
      if (pending || !dlg.open || key !== cleFond()) return;
      pending = true;
      status.textContent = 'Enregistrement sur votre compte…';
      try {
        await enregistrerFond(tab,photo,false);
        fermer();
        if (S.open && key === cleFond()) toast('Fond enregistré sur votre compte.');
      } catch (e) {
        pending = false;
        status.textContent = 'Fond non enregistré. Vérifiez votre connexion, le fichier et les droits de stockage.';
        if (!dlg.open && S.open) toast(status.textContent);
      }
    }
    var fichier = E('input',{type:'file',accept:'image/jpeg,image/png,image/webp',hidden:true,onchange:function () {
      var photo = fichier.files[0]; fichier.value = '';
      if (!photo) return;
      if (!/^image\/(jpeg|png|webp)$/.test(photo.type) || photo.size > 12*1024*1024) {
        status.textContent = 'Choisissez un JPEG, PNG ou WebP de 12 Mo maximum.'; return;
      }
      rogner(photo,true);
    }});
    // Rognage avant enregistrement : format de l'écran proposé par défaut, sortie nette pour un grand écran.
    function rogner(source,nouvelle) {
      if (pending || !dlg.open) return;
      var ecran = ['Écran', Math.max(.3, Math.min(3, (window.innerWidth || 16) / (window.innerHeight || 9))), 'Cet écran'];
      cropImage(source,{ratio:'Écran', extraRatio:ecran, maxW:2560, qualite:.92, file: nouvelle ? source : null, dans:dlg}).then(function (x) {
        if (x) appliquer(x);
      });
    }
    function action(label,fn,attrs) { return E('button',Object.assign({type:'button',class:'cba-x',onclick:fn},attrs||{}),label); }
    var actuelle = urlFond && fondActif === key ? urlFond : '';
    add(dlg,[E('div',{class:'cba-row',style:'justify-content:space-between'},E('strong',{id:'be-fond-titre'},'Arrière-plan de tout l’espace admin'),action('Fermer',fermer)),
      status, fichier, E('p',{style:'font-size:.9rem'},'Après l’import, vous pouvez rogner la photo : format « Cet écran » ou un autre, glisser pour cadrer, zoomer, pivoter.'),
      E('div',{class:'cba-row'},action('Importer ma photo',function () { fichier.click(); }),
        actuelle ? action('Rogner la photo actuelle',function () { rogner(actuelle,false); }) : null,
        action('Sans photo',function () { appliquer(null); }))]);
    root.appendChild(dlg); dlg.showModal();
  }
  CSS += `
#cba .cba-top .cba-burger .cba-dot{height:16px;min-width:16px;width:auto;line-height:16px;border-radius:3px;background:#ffc252}
#cba .be-glass :is(.cba-btn,.cba-in,.cba-chip,.cba-msg,.cba-fil-m,.cba-list,.cba-ab,.cba-how,.cba-sec,.cba-card),#cba .be-glass .be-inbox>div:first-child,#cba .cba-top button{border-radius:4px}
#cba .be-glass .cba-wrap .cba-card{border-radius:5px}
#cba .be-glass .cba-sec,#cba .be-glass .cba-ed details,#cba .be-glass .cba-how,#cba .be-glass .cba-ab{background:linear-gradient(130deg,#19384fd9,#061a2cdc);border-color:#d5f1ff38;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}
#cba .be-glass .cba-sec:hover{border-color:#ffc252}
#cba .be-glass .cba-sec-go,#cba .be-glass .cba-how-b{color:#ffcb6e}
#cba .be-glass :is(select option,select optgroup){background:#112e43;color:#fff}
#cba .be-glass .cba-in{background:#071d30bb}
#cba .be-glass .cba-msg,#cba .be-glass .cba-ed .inner{color:#f5fbff}
#cba .be-glass .cba-act{background:#0b2136f5}
#cba .be-glass .cba-ed details details{backdrop-filter:none;-webkit-backdrop-filter:none;background:#0e293d}
#cba .be-glass .cba-ab-t small{color:var(--muted)}
#cba .be-glass .cba-btn.pri:hover:not([disabled]){background:#ffe0a2;color:#10283a}
#cba .be-picker{width:min(720px,94vw);max-height:88dvh;overflow:auto;background:#10283a;color:white;border:1px solid #7693a9;border-top:3px solid #ffc252;border-radius:5px;padding:20px;margin:auto}
#cba .be-picker::backdrop{background:#041323b5;backdrop-filter:blur(6px)}
#cba .be-picker strong{font-size:1.35rem}
#cba .be-picker p{color:#d8e6f4;margin:12px 0}
#cba .be-picker .cba-modal>div{color:var(--text,#10283a);text-align:left}
#cba .be-picker .cba-modal strong{color:inherit}
#cba .be-picker .cba-modal .cba-sub{color:var(--text-2,#555);margin:.3rem 0 0}
#cba .be-inbox,#cba .be-inbox *,#cba .be-inbox *::before,#cba .be-inbox *::after,#cba #cb-test-prive,#cba #cb-test-prive *{border-radius:0!important}
#cba :is(button,input,select,textarea,fieldset,details,summary,dialog,.cba-card,.cba-list,.cba-msg,.cba-fil-m,.cba-tag,.cba-note,.cba-how,.cba-ab,.cba-split>div,.cba-state,.cba-chip,.cba-badge,.cba-act,.cba-modal>div){border-radius:0!important}
#cba .cba-top :is(.be-choose,.cba-recb,.cba-site){color:#ffcd71;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;min-width:44px;padding:0;border-radius:0!important}
#cba .cba-top :is(.be-choose,.cba-recb,.cba-site) svg{margin:0!important;pointer-events:none;width:22px;height:22px}
#cba .cba-top :is(.be-choose,.cba-recb,.cba-site):is(:hover,:focus-visible,:active){background:#f2b33d;color:#10283a}
@media(max-width:600px){#cba .cba-top{gap:6px;padding-inline:8px}#cba .cba-brand-t{display:none}#cba .cba-cur{font-size:12px}#cba .cba-x{padding-inline:7px}}
@media(prefers-reduced-transparency:reduce){#cba .be-glass :is(.cba-sec,.cba-how,.cba-ed details,.cba-ab){background:#10283a}}

/* Récemment consultés (bouton « Récents » de la barre du haut, pas une rubrique) */
#cba .cba-recb{display:inline-flex;align-items:center;gap:6px;margin-left:auto}
#cba .cba-top .cba-recb.on{background:#f1f5f6;color:#10283a;border-color:#f1f5f6}
#cba .cba-recb-i{display:inline-flex}
@media(max-width:1099px){#cba .cba-recb{margin-left:0}}
@media(max-width:600px){#cba .cba-recb{padding-inline:9px}}
#cba .cba-rec-ov{position:absolute;inset:0;z-index:40;background:rgba(7,25,45,.18)}
#cba .cba-rec{position:absolute;z-index:41;top:calc(58px + env(safe-area-inset-top,0px));right:calc(12px + env(safe-area-inset-right,0px));width:min(380px,calc(100vw - 24px));max-height:min(70vh,560px);display:flex;flex-direction:column;background:#10283a;color:#f1f5f6;border:1px solid rgba(255,255,255,.14);border-top:2px solid #ffc252;border-radius:4px;box-shadow:0 18px 50px rgba(0,0,0,.35);font-family:var(--bn-font,sans-serif)}
#cba .cba-rec-h{display:flex;align-items:center;justify-content:space-between;padding:.8rem 1rem .5rem}
#cba .cba-rec-h strong{font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#ffc252}
#cba .cba-rec-x,#cba .cba-rec-del{border:0;background:transparent;color:inherit;cursor:pointer;min-width:36px;min-height:36px;opacity:.7;font-size:14px}
#cba .cba-rec-x:hover,#cba .cba-rec-del:hover{opacity:1}
#cba .cba-rec-l{overflow:auto;padding:0 .4rem .4rem}
#cba .cba-rec-i{display:flex;align-items:center;border-radius:4px}
#cba .cba-rec-i:hover,#cba .cba-rec-i.on{background:rgba(255,255,255,.07)}
#cba .cba-rec-i.on{box-shadow:inset 2px 0 #ffc252}
#cba .cba-rec-go{flex:1;min-width:0;text-align:left;border:0;background:transparent;color:inherit;cursor:pointer;padding:.55rem .6rem;display:flex;flex-direction:column;gap:2px}
#cba .cba-rec-t{font-weight:700;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#cba .cba-rec-m{font-size:12px;opacity:.7;display:flex;gap:6px;align-items:center;flex-wrap:wrap}
#cba .cba-rec-m .cba-tag{font-size:10px}
#cba .cba-rec-vide{margin:0;padding:.2rem 1rem 1rem;font-size:14px;opacity:.8;line-height:1.45}
#cba .cba-rec-f{display:flex;justify-content:space-between;align-items:center;padding:.5rem 1rem .7rem;border-top:1px solid rgba(255,255,255,.1);font-size:12px;opacity:.85}
#cba .cba-rec-clr{border:0;background:transparent;color:#ffc252;cursor:pointer;font-weight:700;font-size:12px;min-height:32px}
`;

  // ---------- ouverture ----------
  function isAdmin() { return !!(window.CasaSite && window.CasaSite.state && window.CasaSite.state.role === 'admin'); }
  // Mise à jour du Terrain : l'administrateur, et les membres de l'équipe qu'il autorise (Abonnés › Outils réservés).
  // Pour eux, l'espace s'ouvre avec seulement les onglets du Terrain (supabase/terrain-equipe.sql vérifie côté serveur).
  var TERRAIN_TABS = ['terrain', 'sport', 'effectifs'];
  function aTerrain() { var st = window.CasaSite && window.CasaSite.state; return !!(st && st.role === 'writer' && Array.isArray(st.outils) && st.outils.indexOf('terrain') >= 0); }
  function terrainSeul() { return S.mode === 'terrain'; }
  function openTerrain() {
    if (!isAdmin() && !aTerrain()) { if (window.CasaSite) window.CasaSite.say('Espace réservé à l’administrateur et aux personnes autorisées.'); return; }
    if (!S.open) open('terrain');
    if (S.open && S.tab !== 'terrain') { setTab('terrain'); render(); }
  }
  function open(mode) {
    var admin = isAdmin();
    if (!admin && !(mode === 'terrain' && aTerrain())) { if (window.CasaSite) window.CasaSite.say('Espace réservé à l’administrateur du site.'); return; }
    if (S.open) return;
    S.mode = admin ? '' : 'terrain';
    if (terrainSeul()) { if (TERRAIN_TABS.indexOf(S.tab) < 0) S.tab = 'terrain'; if (S.tab === 'sport') spLoad(); }
    S.open = true;
    if (!document.getElementById('cba-css')) document.head.appendChild(E('style', { id: 'cba-css', text: CSS }));
    root = E('div', { id: 'cba', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Administration', translate: 'no', class: 'notranslate' });
    toastEl = E('div', { class: 'cba-toast', role: 'status', 'aria-live': 'polite' });
    document.body.appendChild(root); document.body.appendChild(toastEl);
    document.documentElement.style.overflow = 'hidden';
    if (!terrainSeul() && location.hash !== '#/admin') { try { history.pushState(null, '', '#/admin'); pushed = true; } catch (e) {} }
    try { document.title = (terrainSeul() ? 'Mise à jour du Terrain' : 'Administration') + ' · Casa Besports'; } catch (e) {}
    if (A.myRole) A.myRole().then(function (r) { S.setup = r === 'admin' || (terrainSeul() && (r === 'collaborateur' || r === 'redacteur')) ? 'ok' : 'norole'; render(); }, function () { S.setup = 'sql'; render(); });
    if (terrainSeul()) { render(); return; }
    loadTab(S.tab); if (S.tab !== 'valid') { loadValid(); loadCadeaux(); }
    if (S.tab !== 'avis') loadAvis();
    if (S.tab !== 'parts' && window.CasaEspacePartenaire) window.CasaEspacePartenaire.adminCharger(partsAide()).catch(function () {});
    timer = setInterval(function () { if (S.tab === 'msg' && !S.compose && !S.panneau) loadMsgs(true); }, 60000);
  }
  function close(fromPop) {
    if (!S.open) return;
    if (PV) endPreview(false);
    if (S.dirty && !confirm('Des modifications ne sont pas enregistrées. Quitter quand même ?')) { if (fromPop) { try { history.pushState(null, '', '#/admin'); } catch (e) {} } return; }
    if(stopDirectTest){stopDirectTest();stopDirectTest=null;}
    var seul = terrainSeul(); S.mode = '';
    subPick = null; adminPickState = null; if (adminPickObserver) adminPickObserver.disconnect(); adminPickObserver = null; S.open = false; S.dirty = false; clearInterval(timer); versionFond++; fondActif = ''; montrerFond(null);
    if (root) root.remove(); if (toastEl) toastEl.remove(); root = null;
    document.documentElement.style.overflow = '';
    if (!fromPop) { if (pushed) { pushed = false; try { history.back(); } catch (e) {} } else if (!seul) { try { history.replaceState(null, '', '#/'); } catch (e) {} } }
    pushed = false;
    if (window.CasaSite) { try { window.CasaSite.syncRoute(window.CasaSite.state, true); } catch (e) {} }
  }
  window.addEventListener('popstate', function () { if (PV) return; if (S.open && !terrainSeul() && location.hash !== '#/admin') close(true); });
  window.addEventListener('keydown', function (e) { if (PV) { if (e.key === 'Escape') endPreview(false); return; } if (S.open && e.key === 'Escape' && S.recOpen) { S.recOpen = false; render(); return; } if (S.open && e.key === 'Escape' && !document.querySelector('.cba-modal')) close(); });
  window.addEventListener('beforeunload', function (e) { if (S.open && S.dirty) { e.preventDefault(); e.returnValue = ''; } });
  // Adresse directe #/admin (au chargement ou tapée ensuite) : ouverture dès que le rôle administrateur est confirmé.
  // Sans rôle admin après quelques secondes, le site explique quoi faire (se connecter, ou changer de compte),
  // puis l'espace s'ouvre tout seul dès que la connexion administrateur aboutit (pendant 10 minutes).
  var want = 0;
  function wantOpen() { want = Date.now() + 600000; }
  setInterval(function () { if (want && !S.open && isAdmin()) { want = 0; open(); } else if (want && Date.now() > want) want = 0; }, 500);
  function fromHash() {
    if (location.hash !== '#/admin' || S.open) return;
    (function wait(n) {
      if (S.open || location.hash !== '#/admin') return;
      if (isAdmin()) { open(); return; }
      if (n > 24) { if (window.CasaSite) window.CasaSite.go('admin'); return; }
      setTimeout(function () { wait(n + 1); }, 250);
    })(0);
  }
  window.addEventListener('hashchange', fromHash);
  fromHash();

  function loadTab(t) {
    if (t === 'msg') { loadMsgs(); loadContacts(); if (window.CasaEnvoiGroupe) window.CasaEnvoiGroupe.chargerPerso(ctxGroupe()); if (window.CasaAgents) window.CasaAgents.charger(agCtx(), true); }
    else if (t === 'agents' && window.CasaAgents) window.CasaAgents.charger(agCtx(), true);
    else if (t === 'eco' && window.CasaEco) window.CasaEco.adCharger(agCtx());
    else if (t === 'amb' && window.CasaAmbassadeur) window.CasaAmbassadeur.adCharger(agCtx());
    else if (t === 'intl' && window.CasaIntl) window.CasaIntl.adCharger(agCtx());
    else if (t === 'team') loadTeam();
    else if (t === 'subs') loadSubs();
    else if (t === 'carnet') loadCarnet();
    else if (t === 'avis') loadAvis();
    else if (t === 'parts' && window.CasaEspacePartenaire) window.CasaEspacePartenaire.adminCharger(partsAide());
    else if (t === 'clics') loadClics();
    else if (t === 'stats' && window.CasaAudienceAdmin) window.CasaAudienceAdmin.adCharger(agCtx());
    else if (t === 'notif') loadNotif();
    else if (t === 'img') loadImages();
    else if (t === 'valid') { loadValid(); loadCadeaux(); }
    render();
  }
  // Agents BE+ et réponses automatiques (js/agents.js, supabase/agents-beplus.sql)
  function agCtx() { return { E: E, toast: toast, db: db, render: render }; }
  // BE+ International · Transfer Desk : demandes d'accès, habilitations, dossiers (js/international.js, supabase/international.sql), chargé à la demande
  var intlLoad = false;
  function viewIntl() {
    if (window.CasaIntl) return [E('h1', { class: 'cba-h' }, 'BE+ International')].concat(window.CasaIntl.adVue(agCtx()));
    if (!intlLoad && window.CasaCharge && window.CASA_LIBS && window.CASA_LIBS.intl) { intlLoad = true; window.CasaCharge(window.CASA_LIBS.intl).then(function () { intlLoad = false; render(); }, function () { intlLoad = false; toast('BE+ International n’a pas pu se charger.'); }); }
    return [E('h1', { class: 'cba-h' }, 'BE+ International'), E('p', {}, 'Chargement…')];
  }
  // Écosystème BE+ : modules, rôles, organisations, sondages, registre (js/ecosysteme.js, supabase/ecosysteme.sql), chargé à la demande
  var ecoLoad = false;
  function viewEco() {
    if (window.CasaEco) return window.CasaEco.adVue(agCtx());
    if (!ecoLoad && window.CasaCharge && window.CASA_LIBS && window.CASA_LIBS.eco) { ecoLoad = true; window.CasaCharge(window.CASA_LIBS.eco).then(function () { ecoLoad = false; render(); }, function () { ecoLoad = false; toast('Le module Écosystème n’a pas pu se charger.'); }); }
    return [E('h1', { class: 'cba-h' }, 'Écosystème BE+'), E('p', {}, 'Chargement…')];
  }
  // Statistiques d'audience : vues et interactions anonymes des pages, articles, produits (js/audience-admin.js, supabase/audience.sql), chargé à la demande
  var statsLoad = false;
  function viewStats() {
    if (window.CasaAudienceAdmin) return window.CasaAudienceAdmin.adVue(agCtx());
    if (!statsLoad && window.CasaCharge && window.CASA_LIBS && window.CASA_LIBS.audience) { statsLoad = true; window.CasaCharge(window.CASA_LIBS.audience).then(function () { statsLoad = false; render(); }, function () { statsLoad = false; toast('Les statistiques n’ont pas pu se charger.'); }); }
    return [E('h1', { class: 'cba-h' }, 'Statistiques'), E('p', {}, 'Chargement…')];
  }
  // Programme Ambassadeur BE+ : ambassadeurs, commissions, avantages, demandes, réglages (js/ambassadeur.js, supabase/ambassadeurs.sql)
  function viewAmb() { return window.CasaAmbassadeur ? window.CasaAmbassadeur.adVue(agCtx()) : [E('h1', { class: 'cba-h' }, 'Ambassadeurs BE+'), E('p', {}, 'Module indisponible : rechargez la page.')]; }
  function viewAgents() { return window.CasaAgents ? window.CasaAgents.vue(agCtx()) : [E('h1', { class: 'cba-h' }, 'Agents BE+'), E('p', {}, 'Module indisponible : rechargez la page.')]; }
  function setTab(t) {
    if (terrainSeul() && TERRAIN_TABS.indexOf(t) < 0) return;
    if (S.dirty && (S.tab === 'content' || S.tab === 'sport' || S.tab === 'effectifs') && t !== S.tab && !confirm('Des modifications ne sont pas enregistrées. Changer d’onglet quand même ?')) return;
    if (t !== 'content') { S.key = null; S.work = null; }
    if (t !== S.tab) S.dirty = false;
    if (t === 'sport') spLoad();
    S.tab = t; loadTab(t);
  }

  // ---------- rendu général ----------
  function unread() { return S.msgs.filter(function (m) { return m.sens !== 'envoye' && !m.lu; }).length; }
  function pendingReqs() { return S.reqs.filter(function (r) { return r.statut === 'en_attente'; }).length; }
  // ---------- Récemment consultés (pas une rubrique : bouton « Récents » de la barre du haut) ----------
  // Mémorise sur cet appareil les derniers endroits ouverts dans l'administration (rubrique, section, article,
  // page de la Gazette, conversation) pour y revenir d'un toucher et continuer la tâche.
  var RKEY = 'cba-recents', RMAX = 10, TABN = { msg: 'Messagerie', content: 'Contenus du site', terrain: 'Mise à jour du Terrain', sport: 'Résultats', effectifs: 'Effectifs et staffs', direct: 'Direct BE+', img: 'Images', subs: 'Abonnés', cloud: 'BE+ Cloud', carnet: 'Carnet de contacts', avis: 'Avis sur BE+', parts: 'Fiches partenaires', clics: 'Clics boutiques', stats: 'Statistiques', notif: 'Notifications', agents: 'Agents BE+', amb: 'Ambassadeurs BE+', eco: 'Écosystème BE+', intl: 'BE+ International', diapos: 'Diapos', valid: 'Demandes à valider', team: 'Équipe et accès', help: 'Aide' };
  function recList() { try { var l = JSON.parse(localStorage.getItem(RKEY) || '[]'); return Array.isArray(l) ? l.filter(function (r) { return r && r.id && r.tab; }) : []; } catch (e) { return []; } }
  function recSave(l) { try { localStorage.setItem(RKEY, JSON.stringify(l.slice(0, RMAX))); } catch (e) {} }
  function secLabel(k) { var s = SECTIONS.filter(function (x) { return x.key === k; })[0]; return s ? s.label : k; }
  // Où se trouve l'administrateur en ce moment (null = écran d'accueil d'une rubrique sans intérêt à reprendre)
  function recHere() {
    var t = S.tab;
    if (t === 'help') return null;
    if (t === 'content') {
      if (!S.key) return null;
      var r = { tab: t, key: S.key, id: 'content|' + S.key, titre: secLabel(S.key), ou: 'Contenus du site' };
      if (S.key === 'CASA_ARTICLES' && S.art != null && Array.isArray(S.work) && S.work[S.art]) {
        var a = S.work[S.art], ti = String(a.title || '').trim();
        r.art = ti; r.id += '|a:' + (ti || '#' + S.art); r.titre = ti || 'Article sans titre'; r.ou = 'Article' + (a.brouillon ? ' en brouillon' : '');
      } else if (S.key === 'CASA_GAZETTE' && S.gzSel != null && Array.isArray(S.work) && S.work[S.gzSel]) {
        r.gz = S.gzSel; r.id += '|p:' + S.gzSel; r.titre = String(S.work[S.gzSel].title || '').trim() || 'Page ' + (S.gzSel + 3); r.ou = 'Gazette, page intérieure';
      }
      return r;
    }
    if (t === 'msg' && S.selP) {
      var m = S.msgs.filter(function (x) { return cleDe(x) === S.selP; })[0];
      if (m) return { tab: t, selP: S.selP, id: 'msg|' + S.selP, titre: (m.sens === 'envoye' ? m.destinataire : (m.nom || m.email || m.telephone)) || 'Conversation', ou: 'Messagerie' };
    }
    return { tab: t, id: 'tab|' + t, titre: TABN[t] || t, ou: 'Rubrique' };
  }
  function recNote() {
    var h = recHere(); if (!h) return;
    var l = recList(), top = l[0];
    if (top && top.id === h.id && top.titre === h.titre && Date.now() - (top.at || 0) < 60000) return;
    // Un endroit plus précis remplace l'endroit plus général qu'il contient (rubrique → section → article)
    l = l.filter(function (r) { return r.id !== h.id && h.id.indexOf(r.id + '|') !== 0 && !(r.tab === h.tab && r.id === 'tab|' + h.tab && h.id !== r.id); });
    h.at = Date.now(); l.unshift(h); recSave(l);
  }
  function recAgo(at) {
    var s = Math.max(0, Math.round((Date.now() - at) / 1000));
    if (s < 60) return 'à l’instant'; if (s < 3600) return 'il y a ' + Math.round(s / 60) + ' min'; if (s < 86400) return 'il y a ' + Math.round(s / 3600) + ' h';
    var d = Math.round(s / 86400); return d === 1 ? 'hier' : d < 7 ? 'il y a ' + d + ' jours' : new Date(at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  }
  function recOpen(r) {
    S.recOpen = false; S.side = false;
    if (r.tab === 'content' && r.key) {
      if (!window[r.key] && window[r.key] !== '') { toast('Cette section n’existe plus', true); render(); return; }
      if (S.tab !== 'content' || S.key !== r.key) { var avant = S.key; editSection(r.key, null); if (S.key !== r.key || (avant === r.key && S.tab !== 'content')) { render(); return; } }
      if (r.art != null && Array.isArray(S.work)) {
        var i = -1; S.work.forEach(function (a, j) { if (i < 0 && a && String(a.title || '').trim() === r.art) i = j; });
        if (i >= 0) { S.art = i; S.artMode = 'write'; } else toast('Article introuvable (titre changé ou supprimé) : voici la liste');
      }
      if (r.gz != null && Array.isArray(S.work) && S.work[r.gz]) S.gzSel = r.gz;
      render(); if (body) body.scrollTop = 0;
      if (r.gz != null) { var b = root && root.querySelector('#cba-gzpage'); if (b) b.scrollIntoView({ block: 'start' }); }
      return;
    }
    if (S.tab !== r.tab) { setTab(r.tab); if (S.tab !== r.tab) return; }
    if (r.tab === 'msg' && r.selP) { S.grouper = true; S.selP = r.selP; S.sel = null; S.compose = null; }
    render();
  }
  function siteIcon() {
    var sp = E('span', { class: 'cba-recb-i', 'aria-hidden': 'true' });
    sp.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
    return sp;
  }
  function recIcon() { var sp = E('span', { class: 'cba-recb-i', 'aria-hidden': 'true' }); sp.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16"><path d="M3.5 12a8.5 8.5 0 1 0 2.5-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M3 4v4h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'; return sp; }
  function recPanel() {
    var l = recList(), ici = recHere();
    var fermer = function () { S.recOpen = false; render(); };
    return [E('div', { class: 'cba-rec-ov', 'aria-hidden': 'true', onclick: fermer }),
      E('div', { class: 'cba-rec', role: 'dialog', 'aria-label': 'Récemment consultés' },
        E('div', { class: 'cba-rec-h' }, E('strong', {}, 'Récemment consultés'), E('button', { type: 'button', class: 'cba-rec-x', 'aria-label': 'Fermer', onclick: fermer }, '✕')),
        l.length ? E('div', { class: 'cba-rec-l' }, l.map(function (r) {
          var dr = r.key && draftGet(r.key), here = ici && ici.id === r.id;
          return E('div', { class: 'cba-rec-i' + (here ? ' on' : '') },
            E('button', { type: 'button', class: 'cba-rec-go', onclick: function () { recOpen(r); } },
              E('span', { class: 'cba-rec-t' }, r.titre),
              E('span', { class: 'cba-rec-m' }, [r.ou, here ? 'vous y êtes' : recAgo(r.at || 0)].join(' · '), dr ? E('span', { class: 'cba-tag dr' }, 'brouillon') : null)),
            E('button', { type: 'button', class: 'cba-rec-del', title: 'Retirer de la liste', 'aria-label': 'Retirer « ' + r.titre + ' » de la liste', onclick: function () { recSave(recList().filter(function (x) { return x.id !== r.id; })); render(); } }, '✕'));
        })) : E('p', { class: 'cba-rec-vide' }, 'Rien pour l’instant. Les sections, articles, pages de la Gazette et conversations que vous ouvrez apparaîtront ici pour les reprendre en un toucher.'),
        l.length ? E('div', { class: 'cba-rec-f' }, E('span', {}, 'Gardé sur cet appareil'), E('button', { type: 'button', class: 'cba-rec-clr', onclick: function () { recSave([]); render(); } }, 'Tout effacer')) : null)];
  }
  // Une ligne ne peut supprimer que la ressource liée par sa vue.
  var pickDeleteKey = Symbol('suppression'), pickDeleting = false;
  function deleteTarget(kind, item, source) {
    if (!source) return null;
    if (['fiche','article','gazette','classement','buteur','match'].includes(kind))
      return {local:true, item:item, list:source};
    return {kind:kind, value:source};
  }
  function protectedMedia(file) {
    if (usedIn(file).length) return true;
    function found(v) { var t=JSON.stringify(v)||'';return t.includes(file.url)||t.includes(file.path); }
    return found(S.work)||found(S.sp)||found(S.videoEditorialDrafts && S.videoEditorialDrafts.rows)||
      SECTIONS.some(function(sec){return found(draftGet(sec.key));});
  }
  async function removePicked(target) {
    var x=target.value, k=target.kind;
    if(k==='photo'||k==='vidéo importée'){
      var st=k==='photo'?null:adminVideoState();
      if(!x.path || !x.url || (k==='photo' ? !/^images\/[^/]+$/.test(x.path) || !S.images.includes(x)
        : !st || !x.path.startsWith(st.folder+'/admin-import-') || x.path.slice(st.folder.length+1).includes('/'))) throw Error('Fichier non disponible');
      if(protectedMedia(x)) return false;
      if(st){
        var drafts=await db(function(c){return c.from('be_video_brouillons').select('id').eq('source_path',x.path).limit(1);});
        if(!Array.isArray(drafts)||drafts.length)return false;
      }
      var removed=await A.removeImage(x.path);
      if(!Array.isArray(removed)||!removed.length) throw Error('Suppression non confirmée');
      if(st){
        st.rows=(st.rows||[]).filter(function(v){return v.url!==x.url;});
        if(st.result&&st.result.url===x.url)st.result=null;
        if(st.preview===x.url)st.preview='';
      } else S.images=S.images.filter(function(im){return im.path!==x.path;});
      return;
    }
    var table={'message':'messages','conversation':'messages','contact':'carnet_contacts','brouillon vidéo':'be_video_brouillons'}[k];
    if(!table)throw Error('Action indisponible');
    var records=k==='conversation'?x:[x];
    if(k==='brouillon vidéo'&&S.videoEditorialDrafts.edit&&S.videoEditorialDrafts.edit.busy)return false;
    var ids=records.map(function(row){return row.id;});
    for(var i=0;i<ids.length;i+=40){
      var batch=ids.slice(i,i+40);
      var result=await db(function(c){
        var q=c.from(table).delete().in('id',batch);
        if(k==='brouillon vidéo'&&x.modifie_le)q=q.eq('modifie_le',x.modifie_le);
        return q.select('id');
      });
      var gone=new Set((result||[]).map(function(row){return row.id;}));
      function keep(row){return !gone.has(row.id);}
      if(table==='messages'){
        S.msgs=S.msgs.filter(keep);
        if(gone.has(S.sel))S.sel=null;
        if(k==='conversation')S.selP=null;
        records.forEach(function(m){if(gone.has(m.id)&&A.removePieces&&Array.isArray(m.pieces))A.removePieces(m.pieces.map(function(p){return p.chemin;})).catch(function(){});});
      }else if(k==='contact')S.carnet=S.carnet.filter(keep);
      else {
        var draftsState=S.videoEditorialDrafts;
        draftsState.rows=draftsState.rows.filter(keep);
        if(gone.has(draftsState.active)){draftsState.active=null;draftsState.edit=null;}
      }
      if(gone.size!==batch.length)throw Error('Suppression incomplète');
    }
  }

  var adminPickBar, adminPickState, adminPickObserver, adminPickSeq = 0, adminPickIds = new WeakMap();
  function pickAttrs(attrs, kind, id, label, source) {
    var target=deleteTarget(kind,id,source); if(target)attrs[pickDeleteKey]=target;
    if (id && typeof id === 'object') {
      if (!adminPickIds.has(id)) adminPickIds.set(id, ++adminPickSeq);
      id = adminPickIds.get(id);
    }
    if (id === null || id === undefined || id === '') return attrs;
    return Object.assign({}, attrs, { 'data-admin-pick': kind + ':' + id, 'data-admin-pick-label': label || 'Cet élément' });
  }
  function pickButton(node, kind, id, label, source) {
    return E('div', pickAttrs({ class: 'cba-pick-wrap' }, kind, id, label, source), node);
  }
  function wireAdminSelection(holder, bar) {
    var scope = S.tab + '|' + (S.tab === 'content' ? (S.key || '') + '|' + (S.art == null ? '' : S.art) : S.tab === 'sport' ? (S.spComp || '') : '');
    if (S.tab === 'subs') { adminPickState = null; return; }
    if (!adminPickState || adminPickState.scope !== scope) adminPickState = { scope: scope, active: false, only: false, keys: new Set() };
    var state = adminPickState, counter = E('strong', { role:'status', 'aria-live':'polite' }), rows = [];
    function id(row) { return row.getAttribute('data-admin-pick'); }
    function button(text, fn, primary) { return E('button', { type:'button', class:'cba-btn sm' + (primary ? ' pri' : ''), onclick:fn }, text); }
    var start = button('Sélectionner', function () { state.active = true; refresh(); all.focus(); }, true);
    var all = button('Tout sélectionner', function () { rows.forEach(function (r) { state.keys.add(id(r)); }); refresh(); });
    var clear = button('Tout désélectionner', function () { state.keys.clear(); state.only = false; refresh(); });
    var only = button('Voir la sélection', function () { state.only = !state.only; refresh(); });
    function chosenRows(){
      var seen=new Set();
      return rows.filter(function(r){var key=id(r);if(!state.keys.has(key)||seen.has(key))return false;seen.add(key);return true;});
    }
    var del=button('Supprimer',async function(){
      if(pickDeleting||!isAdmin()||!state.active||state!==adminPickState)return;
      var selected=chosenRows().filter(function(r){return r[pickDeleteKey];});
      if(!selected.length)return;
      var local=selected.filter(function(r){return r[pickDeleteKey].local;});
      var live=selected.filter(function(r){return !r[pickDeleteKey].local;});
      var media=live.some(function(r){return ['photo','vidéo importée'].includes(r[pickDeleteKey].kind);});
      var msgs=live.reduce(function(n,r){var t=r[pickDeleteKey];return n+(t.kind==='conversation'?t.value.length:t.kind==='message'?1:0);},0);
      var ignored=state.keys.size-selected.length;
      var details=selected.slice(0,6).map(function(r){return '• '+r.getAttribute('data-admin-pick-label');}).join('\n');
      var promptText='Supprimer '+selected.length+' élément(s) ?\n'+details+(selected.length>6?'\n…':'')+
        (ignored?'\n'+ignored+' élément(s) non supprimables seront conservés.':'')+
        (local.length?'\n'+local.length+' retrait(s) à enregistrer et publier.':'')+
        (live.length?'\n'+live.length+' suppression(s) immédiates et définitives.':'')+
        (msgs?'\n'+msgs+' message(s), pièces jointes comprises, y compris les réponses des conversations sélectionnées.':'')+
        (media?'\nLes fichiers repérés dans des contenus seront ignorés. Les autres liens partagés pourront cesser de fonctionner.':'')+
        (live.some(function(r){return r[pickDeleteKey].kind==='brouillon vidéo';})?'\nLe fichier source du brouillon sera conservé.':'');
      if(!confirm(promptText))return;
      pickDeleting=true;del.disabled=true;
      var ok=0, failed=0, kept=0;
      try{
        local.forEach(function(r){
          var t=r[pickDeleteKey], idx=t.list.indexOf(t.item);
          if(idx<0){failed++;return;}
          t.list.splice(idx,1);state.keys.delete(id(r));ok++;
        });
        if(ok){
          if(S.tab==='sport')spMark();
          else{S.openCards={};S.art=null;S.gzSel=null;mark();}
        }
        for(var i=0;i<live.length;i++){
          if(!isAdmin()||state!==adminPickState||!S.open){failed+=live.length-i;break;}
          var r=live[i];
          try{
            if(await removePicked(r[pickDeleteKey])===false){kept++;continue;}
            state.keys.delete(id(r));ok++;
          }catch(e){failed++;}
        }
      }finally{
        pickDeleting=false;state.only=false;
        if(S.open){
          render();
          toast(ok+' élément(s) retiré(s)'+(kept?' · '+kept+' protégé(s)':'')+(failed?' · '+failed+' échec(s), actualisez la liste':'')+(local.length?' · Pensez à enregistrer et publier.':''),!!failed);
        }
      }
    });
    del.classList.add('dan');
    del.style.cssText='background:#942839;color:white;border:1px solid #ffabb4;border-radius:0';
    var finish = button('Terminer', function () { state.active = false; state.only = false; state.keys.clear(); refresh(); start.focus(); });
    var tools = E('div', { class:'cba-selection-tools', role:'group', 'aria-label':'Sélection dans cette rubrique' }, start, counter, del, all, clear, only, finish);
    bar.appendChild(tools);
    function refresh() {
      rows = Array.from(holder.querySelectorAll('[data-admin-pick]'));
      var shown = new Set(rows.map(id));
      state.keys.forEach(function (k) { if (!shown.has(k)) state.keys.delete(k); });
      if (!state.keys.size) state.only = false;
      bar.hidden = !rows.length;
      start.hidden = state.active;
      [counter, all, clear, only, finish].forEach(function (el) { el.hidden = !state.active; });
      var count = state.keys.size, announced = count + ' / ' + shown.size + ' sélectionné' + (count > 1 ? 's' : '');
      if (counter.textContent !== announced) counter.textContent = announced;
      del.hidden=!state.active || !rows.some(function(r){return !!r[pickDeleteKey];});
      del.disabled=pickDeleting||!chosenRows().some(function(r){return !!r[pickDeleteKey];});
      all.disabled = count === shown.size;
      clear.disabled = only.disabled = count === 0;
      var label = state.only ? 'Voir tous les éléments' : 'Voir la sélection';
      if (only.textContent !== label) only.textContent = label;
      rows.forEach(function (row) {
        var selected = state.active && state.keys.has(id(row));
        row.classList.toggle('cba-pick-active', state.active);
        row.classList.toggle('cba-pick-chosen', selected);
        row.toggleAttribute('data-cba-pick-hidden', state.only && !selected);
        var control = row.querySelector(':scope > .cba-pick-check, :scope > td:first-child > .cba-pick-check, :scope > summary > .cba-pick-check');
        if (!state.active) { if (control) control.remove(); return; }
        if (!control) {
          control = E('label', { class:'cba-pick-check', onclick:function (e) { e.stopPropagation(); } }, E('input', {
            type:'checkbox', 'aria-label':'Sélectionner : ' + row.getAttribute('data-admin-pick-label'),
            onchange:function (e) { if (e.target.checked) state.keys.add(id(row)); else state.keys.delete(id(row)); refresh(); }
          }));
          if (row.tagName === 'TR' && row.cells.length) row.cells[0].prepend(control);
          else if (row.tagName === 'DETAILS' && row.querySelector(':scope > summary')) row.querySelector(':scope > summary').prepend(control);
          else if (row.tagName === 'FIELDSET' && row.firstElementChild && row.firstElementChild.tagName === 'LEGEND') row.firstElementChild.after(control);
          else row.prepend(control);
        }
        control.firstElementChild.checked = selected;
      });
    }
    refresh();
    if (window.MutationObserver) {
      // Certains onglets chargent leur liste ou la filtrent sans redessiner toute l’administration.
      adminPickObserver = new MutationObserver(refresh);
      adminPickObserver.observe(holder, { childList:true, subtree:true });
    }
  }

  // Rubriques de l'admin rangées par familles (panneau latéral) : chaque famille se replie d'un clic, le choix est gardé sur l'appareil.
  // La famille de la rubrique ouverte reste toujours dépliée ; une famille repliée affiche le total de ses pastilles.
  var FAMILLES_ADMIN = [
    ['jour', 'Au quotidien', ['msg', 'valid', 'avis', 'notif']],
    ['site', 'Le site', ['content', 'img', 'direct', 'diapos']],
    ['sport', 'Le sport', ['terrain', 'sport', 'effectifs']],
    ['membres', 'Membres', ['subs', 'carnet', 'amb', 'cloud']],
    ['parts', 'Partenaires et ventes', ['parts', 'clics', 'stats', 'eco', 'intl']],
    ['outils', 'Outils et réglages', ['agents', 'team', 'help']]
  ];
  var FAM_KEY = 'cba-familles-repliees';
  function famRepliees() { try { var l = JSON.parse(localStorage.getItem(FAM_KEY) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
  function famSauver(l) { try { localStorage.setItem(FAM_KEY, JSON.stringify(l)); } catch (e) {} }
  function tabBtn(t) {
    return E('button', { type: 'button', class: 'cba-tab', role: 'tab', 'aria-selected': String(S.tab === t[0]), onclick: function () { S.side = false; setTab(t[0]); } },
      E('span', { class: 'cba-tab-t' }, t[1]), t[2] ? E('span', { class: 'cba-badge' }, String(t[2])) : null, E('span', { class: 'cba-tab-a', 'aria-hidden': 'true' }, '→'));
  }
  function famillesSide(tabs) {
    var parId = {}; tabs.forEach(function (t) { parId[t[0]] = t; });
    var vus = {}, repliees = famRepliees();
    var groupes = FAMILLES_ADMIN.map(function (f) {
      var liste = f[2].map(function (k) { vus[k] = 1; return parId[k]; }).filter(Boolean);
      return [f[0], f[1], liste];
    });
    // Une rubrique ajoutée plus tard sans famille n'est jamais perdue : elle va dans « Outils et réglages ».
    var orphelines = tabs.filter(function (t) { return !vus[t[0]]; });
    if (orphelines.length) groupes[groupes.length - 1][2] = orphelines.concat(groupes[groupes.length - 1][2]);
    return groupes.filter(function (g) { return g[2].length; }).map(function (g) {
      var actif = g[2].some(function (t) { return t[0] === S.tab; });
      var ouvert = actif || repliees.indexOf(g[0]) < 0;
      var total = g[2].reduce(function (n, t) { return n + (t[2] || 0); }, 0);
      var liste = E('div', { class: 'cba-sfam-l', id: 'cba-sfam-' + g[0], role: 'presentation' }, g[2].map(tabBtn));
      liste.hidden = !ouvert;
      var badge = total ? E('span', { class: 'cba-badge cba-sfam-b' }, String(total)) : null;
      if (badge) badge.hidden = ouvert;
      var tete = E('button', { type: 'button', class: 'cba-sfam-h', 'aria-expanded': String(ouvert), 'aria-controls': 'cba-sfam-' + g[0], title: actif ? 'Rubrique ouverte dans cette famille' : 'Replier ou déplier',
        onclick: function () {
          if (actif) return;
          var ouvrir = liste.hidden, l = famRepliees().filter(function (k) { return k !== g[0]; });
          if (!ouvrir) l.push(g[0]);
          famSauver(l);
          liste.hidden = !ouvrir; tete.setAttribute('aria-expanded', String(ouvrir));
          if (badge) badge.hidden = ouvrir;
        } },
        E('span', { class: 'cba-sfam-t' }, g[1]), badge, E('span', { class: 'cba-sfam-c', 'aria-hidden': 'true' }, '▾'));
      return E('div', { class: 'cba-sfam' + (actif ? ' is-actif' : ''), role: 'presentation' }, tete, liste);
    });
  }

  function render() {
    if(stopDirectTest){stopDirectTest();stopDirectTest=null;}
    if (adminPickObserver) adminPickObserver.disconnect();
    adminPickObserver = null;
    if (S.tab !== 'subs') subPick = null;
    if (!root) return;
    var y = body ? body.scrollTop : 0;
    // Fenêtres ouvertes par-dessus (assistant IA, rognage) : gardées quand l'espace se redessine
    var garder = Array.prototype.slice.call(root.children).filter(function (c) { return c.classList && c.classList.contains('cba-keep'); });
    root.textContent = '';
    var tabs = [['msg', 'Messagerie', unread()], ['content', 'Contenus du site', 0], ['terrain', 'Mise à jour du Terrain', 0], ['sport', 'Résultats', 0], ['effectifs', 'Effectifs et staffs', 0], ['direct', 'Direct BE+', 0], ['img', 'Images', 0], ['subs', 'Abonnés', 0], ['cloud', 'BE+ Cloud', 0], ['carnet', 'Carnet de contacts', 0], ['avis', 'Avis sur BE+', avisEnAttente()], ['parts', 'Fiches partenaires', window.CasaEspacePartenaire ? window.CasaEspacePartenaire.adminEnAttente() : 0], ['clics', 'Clics boutiques', 0], ['stats', 'Statistiques', 0], ['notif', 'Notifications', 0], ['agents', 'Agents BE+', 0], ['amb', 'Ambassadeurs BE+', window.CasaAmbassadeur ? window.CasaAmbassadeur.adEnAttente() : 0], ['eco', 'Écosystème BE+', window.CasaEco ? window.CasaEco.adEnAttente() : 0], ['intl', 'BE+ International', window.CasaIntl ? window.CasaIntl.adEnAttente() : 0], ['diapos', 'Diapos', 0], ['valid', 'Demandes à valider', pendingVal()], ['team', 'Équipe et accès', pendingReqs()], ['help', 'Aide', 0]];
    if (terrainSeul()) tabs = tabs.filter(function (t) { return TERRAIN_TABS.indexOf(t[0]) >= 0; });
    // Onglets en panneau latéral gauche (même style que le menu « Plus » du site) : toujours visible sur grand écran, tiroir sur téléphone
    var cur = tabs.filter(function (t) { return t[0] === S.tab; })[0] || tabs[0];
    var alerts = tabs.reduce(function (n, t) { return n + (t[2] || 0); }, 0);
    var fermerSide = function () { S.side = false; render(); };
    add(root, E('div', { class: 'cba-top' },
      E('button', { type: 'button', class: 'cba-burger', 'aria-label': 'Ouvrir le menu de l’administration', 'aria-expanded': String(!!S.side), onclick: function () { S.side = !S.side; render(); } },
        E('span', { class: 'cba-burger-i', 'aria-hidden': 'true' }, E('i'), E('i'), E('i')), alerts ? E('span', { class: 'cba-dot' }, String(alerts)) : null),
      E('span', { class: 'cba-brand' }, E('img', { src: 'assets/logo-be.svg', alt: 'BE+', width: '54', height: '32' }), E('span', { class: 'cba-brand-t' }, terrainSeul() ? 'Le Terrain' : 'Administration')),
      E('span', { class: 'cba-cur' }, cur[1]),
      terrainSeul() ? null : E('button', { type: 'button', class: 'cba-x cba-recb' + (S.recOpen ? ' on' : ''), title: 'Récemment consultés : reprendre une tâche', 'aria-label': 'Récemment consultés', 'aria-expanded': String(!!S.recOpen), onclick: function () { S.recOpen = !S.recOpen; S.side = false; render(); } },
        recIcon()),
      terrainSeul() ? null : E('button',{type:'button', class:'cba-x be-choose',title:'Changer le fond', 'aria-label':'Changer le fond de toutes les rubriques',onclick:function () { choisirFond(cur[0]); }}, maree()),
      E('button', { type: 'button', class: 'cba-x cba-site', title: 'Voir le site', 'aria-label': 'Voir le site', onclick: function () { close(); } }, siteIcon())));
    var side = E('aside', { class: 'cba-side' + (S.side ? ' is-open' : ''), 'aria-label': 'Rubriques de l’administration' },
      E('div', { class: 'cba-side-h' },
        E('span', { class: 'cba-side-tag' }, terrainSeul() ? 'Mise à jour du Terrain' : 'Administration'),
        E('button', { type: 'button', class: 'cba-side-x', 'aria-label': 'Fermer le menu', onclick: fermerSide }, '✕')),
      terrainSeul() ? E('div', { class: 'cba-gt' }, 'Rubriques') : null,
      E('div', { class: 'cba-tabs', role: 'tablist', 'aria-orientation': 'vertical' }, terrainSeul() ? tabs.map(tabBtn) : famillesSide(tabs)));
    var main = E('div', { class: 'cba-main' });
    add(main, side);
    if (S.side) add(main, E('div', { class: 'cba-ov', 'aria-hidden': 'true', onclick: fermerSide }));
    add(root, main);
    var pane = E('div', { class:'cba-pane' });
    adminPickBar = E('div', { class:'cba-selection', hidden:true });
    body = E('div', { class: 'cba-body be-glass' });
    if (!terrainSeul()) chargerFond(S.tab);
    var w = E('div', { class: 'cba-wrap' });
    if (S.setup === 'sql') add(w, E('div', { class: 'cba-note' }, E('strong', {}, 'Une étape à faire une seule fois. '), 'La base de l’espace administrateur n’est pas encore installée : ouvrez Supabase › SQL Editor › New query, collez le contenu du fichier supabase/administration.sql du dépôt, puis cliquez « Run ». Rechargez ensuite cette page. (Guide : docs/ESPACE-ADMIN.md)'));
    else if (S.setup === 'norole') add(w, E('div', { class: 'cba-note' }, terrainSeul() ? 'Votre compte n’est pas reconnu par Supabase comme membre de l’équipe : vérifiez que votre adresse e-mail est confirmée et demandez à l’administrateur l’étiquette Rédacteur ou Chef d’édition, puis l’outil « Mise à jour du Terrain ».' : 'Votre compte n’est pas reconnu comme administrateur par Supabase : vérifiez que votre adresse e-mail est confirmée et qu’elle figure dans la table « equipe » avec le rôle admin.'));
    add(w, ({ msg: viewMsg, content: viewContent, terrain: viewTerrain, effectifs: viewEffectifs, sport: viewSport, direct: viewDirect, img: viewImages, subs: viewSubs, cloud: viewCloud, carnet: viewCarnet, avis: viewAvis, parts: viewParts, clics: viewClics, stats: viewStats, notif: viewNotif, agents: viewAgents, amb: viewAmb, eco: viewEco, intl: viewIntl, diapos: viewDiapos, valid: viewValid, team: viewTeam, help: viewHelp })[S.tab]());
    add(body, w); add(pane, [adminPickBar, body]); add(main, pane);
    wireAdminSelection(w, adminPickBar);
    body.scrollTop = y;
    if (S.recOpen && !terrainSeul()) recPanel().forEach(function (n) { root.appendChild(n); });
    garder.forEach(function (c) { root.appendChild(c); });
    if (!terrainSeul()) recNote();
  }

  // ================= DEMANDES À VALIDER : badges BE+ et certifications de CV (supabase/badges.sql) =================
  function valSql(e) { return /badges_be|cv_demandes|does not exist|PGRST20[25]|42P01|schema cache/i.test(String((e && (e.message || e.code)) || '')); }
  function loadValid() {
    return Promise.all([
      db(function (c) { return c.from('badges_be').select('*').order('modifie_le', { ascending: false }).limit(300); }),
      db(function (c) { return c.from('cv_demandes').select('ref, nom, email, statut, cree_le, decide_le, origine, note, certificat_id').order('cree_le', { ascending: false }).limit(300); })
    ]).then(function (r) { S.val = { badges: r[0] || [], cv: r[1] || [], loaded: true, err: '' }; render(); },
      function (e) { S.val = { badges: [], cv: [], loaded: true, err: valSql(e) ? 'sql' : ((e && e.message) || 'Chargement impossible') }; render(); });
  }
  function pendingVal() { return S.val.badges.filter(function (b) { return b.statut === 'en_attente'; }).length + S.val.cv.filter(function (d) { return d.statut === 'en attente'; }).length + S.cad.list.filter(function (d) { return d.statut === 'en_attente'; }).length; }
  // ---------- Cadeaux BE+ demandés avec les points des jeux (supabase/recompenses.sql) ----------
  function cadSql(e) { return /recompenses_demandes|recompense_decider|does not exist|PGRST20[25]|42P01|42883|schema cache/i.test(String((e && (e.message || e.code)) || '')); }
  function loadCadeaux() {
    return db(function (c) { return c.from('recompenses_demandes').select('*').order('cree_le', { ascending: false }).limit(300); })
      .then(function (d) { S.cad = { list: d || [], loaded: true, err: '' }; render(); },
        function (e) { S.cad = { list: [], loaded: true, err: cadSql(e) ? 'sql' : ((e && e.message) || 'Chargement impossible') }; render(); });
  }
  function cadDecide(d, statut) {
    var txt = String(S.cadCode[d.id] == null ? '' : S.cadCode[d.id]).trim();
    if (statut === 'refusee' && !txt) { toast('Écrivez le motif du refus dans la case : la personne le verra', true); return; }
    if (statut === 'refusee' && !confirm('Refuser ce cadeau ? Les ' + d.cout + ' points sont rendus à la personne.')) return;
    if (statut === 'validee' && !txt && d.type === 'carte-cadeau' && !confirm('Valider sans code de carte cadeau ni message ? Vous pourrez l’ajouter ensuite.')) return;
    db(function (c) { return c.rpc('recompense_decider', { demande: d.id, statut: statut, code: statut === 'refusee' ? null : (txt || null), note: statut === 'refusee' ? txt : null }); }).then(function () {
      delete S.cadCode[d.id];
      toast(statut === 'validee' ? 'Cadeau validé : la personne voit le code dans Jeux › Cadeaux' : statut === 'remise' ? 'Cadeau marqué comme remis' : 'Cadeau refusé, points rendus');
      loadCadeaux();
    }, err);
  }
  function cadCard(d) {
    var LAB = { en_attente: ['À traiter', '#b7791f'], validee: ['Validé, code envoyé', '#2f6b4f'], remise: ['Remis', '#10283a'], refusee: ['Refusé, points rendus', '#7a8790'] }[d.statut] || [d.statut, '#7a8790'];
    var fini = d.statut === 'refusee' || d.statut === 'remise';
    return E('div', pickAttrs({ class: 'cba-card' }, 'cadeau', d.id, d.titre || d.recompense_id),
      E('strong', {}, d.titre || d.recompense_id), ' ', E('span', { class: 'cba-badge', style: 'background:' + LAB[1] }, LAB[0]),
      E('div', { style: 'color:var(--muted);margin:.2rem 0 .3rem' }, [d.partenaire, d.valeur, d.cout + ' points'].filter(Boolean).join(' · ')),
      E('div', { style: 'font-size:13px;color:var(--muted)' }, [d.nom, d.email, 'demandé le ' + fmtDate(d.cree_le)].filter(Boolean).join(' · ') + (d.decide_le ? ' · traité le ' + fmtDate(d.decide_le) : '')),
      d.details ? E('div', { class: 'cba-msg' }, 'Précision de l’abonné : ' + d.details) : null,
      d.code ? E('div', { style: 'font-size:13px;margin-top:.3rem' }, 'Code ou message envoyé : ' + d.code) : null,
      d.note ? E('div', { style: 'font-size:13px;margin-top:.3rem' }, 'Motif du refus : ' + d.note) : null,
      fini ? null : E('textarea', { class: 'cba-in', rows: '2', style: 'margin-top:.6rem;width:100%', placeholder: d.statut === 'en_attente' ? 'Code de la carte cadeau, ou message pour l’abonné (où et quand retirer le cadeau). Pour un refus : le motif.' : 'Modifier le code ou le message', value: S.cadCode[d.id] == null ? '' : S.cadCode[d.id], oninput: function (e) { S.cadCode[d.id] = e.target.value; } }),
      E('div', { class: 'cba-row' },
        d.statut === 'en_attente' ? E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { cadDecide(d, 'validee'); } }, 'Valider et envoyer le code') : null,
        d.statut === 'validee' ? E('button', { type: 'button', class: 'cba-btn', onclick: function () { cadDecide(d, 'validee'); } }, 'Mettre à jour le code') : null,
        !fini ? E('button', { type: 'button', class: d.statut === 'validee' ? 'cba-btn pri' : 'cba-btn', onclick: function () { cadDecide(d, 'remise'); } }, 'Marquer comme remis') : null,
        !fini ? E('button', { type: 'button', class: 'cba-btn dan', onclick: function () { cadDecide(d, 'refusee'); } }, 'Refuser (points rendus)') : null,
        d.email ? E('button', { type: 'button', class: 'cba-btn', onclick: function () { S.tab = 'msg'; S.compose = { to: d.email, subject: 'Votre cadeau BE+ : ' + (d.titre || ''), text: '', replyTo: null }; loadTab('msg'); } }, 'Lui écrire') : null));
  }
  function viewCadeaux() {
    var C = S.cad, p = C.list.filter(function (d) { return d.statut === 'en_attente'; }), v = C.list.filter(function (d) { return d.statut === 'validee'; }), o = C.list.filter(function (d) { return d.statut === 'remise' || d.statut === 'refusee'; });
    var out = [E('h2', { style: 'margin:1.6rem 0 .3rem' }, 'Cadeaux BE+ demandés (' + p.length + ' à traiter)'),
      E('p', { class: 'cba-sub', style: 'margin:0 0 .6rem' }, 'Les abonnés échangent leurs points des jeux (10 000 points par défaut) contre un cadeau du catalogue (Contenus du site › « Jeux : cadeaux BE+ »). Écrivez le code de la carte cadeau ou le message, puis « Valider » : l’abonné le voit dans Jeux › Cadeaux. Un refus rend les points.')];
    if (C.err === 'sql') { out.push(E('div', { class: 'cba-note' }, E('strong', {}, 'Une étape à faire une seule fois. '), 'Ouvrez Supabase › SQL Editor › New query, collez le contenu du fichier supabase/recompenses.sql du dépôt, puis cliquez « Run ». Rechargez ensuite cette page. Guide pas à pas : docs/CADEAUX-BE.md.')); return out; }
    if (C.err) { out.push(E('div', { class: 'cba-note' }, 'Chargement impossible : ' + C.err)); return out; }
    if (!C.loaded) { out.push(E('p', { style: 'color:var(--muted)' }, 'Chargement…')); return out; }
    out.push(p.length ? p.map(cadCard) : E('p', { style: 'color:var(--muted)' }, 'Aucun cadeau à traiter.'));
    if (v.length) out.push(E('h3', { style: 'margin:1.2rem 0 .4rem' }, 'Validés, à remettre (' + v.length + ')'), v.map(cadCard));
    if (o.length) out.push(E('h3', { style: 'margin:1.2rem 0 .4rem' }, 'Déjà traités (' + o.length + ')'), o.slice(0, 40).map(cadCard));
    return out;
  }
  function badgeDecide(b, decision) {
    var motif = String(S.valNote[b.id] || '').trim();
    if (['correction', 'refuser', 'suspendre'].indexOf(decision) >= 0 && !motif) { toast('Écrivez le motif dans la case : la personne le verra', true); return; }
    if (decision === 'suspendre' && !confirm('Suspendre le badge ' + (b.numero || '') + ' ? Il disparaît du trombinoscope et son QR code affichera « non reconnu ».')) return;
    db(function (c) { return c.rpc('badge_decider', { badge: b.id, decision: decision, motif: motif || null }); }).then(function (r) {
      var x = Array.isArray(r) ? r[0] : r; delete S.valNote[b.id];
      toast(decision === 'valider' || decision === 'reactiver' ? 'Badge validé : n° ' + ((x && x.numero) || '') : decision === 'correction' ? 'Correction demandée' : decision === 'refuser' ? 'Badge refusé' : 'Badge suspendu');
      loadValid();
    }, err);
  }
  function badgeCard(b) {
    var face = E('div', { style: 'flex:0 0 150px;max-width:150px' }); face.innerHTML = window.CasaBadge ? window.CasaBadge.recto(b) : '';
    var sv = face.querySelector('svg'); if (sv) { sv.style.width = '100%'; sv.style.height = 'auto'; sv.style.display = 'block'; }
    var lab = { brouillon: 'Brouillon', en_attente: 'À valider', valide: 'Validé', correction: 'Correction demandée', refuse: 'Refusé', suspendu: 'Suspendu' }[b.statut] || b.statut;
    var pend = b.statut === 'en_attente', on = b.statut === 'valide';
    return E('div', pickAttrs({ class: 'cba-card', style: 'display:flex;gap:1rem;flex-wrap:wrap;align-items:flex-start' }, 'badge', b.id, b.nom || b.titre), face,
      E('div', { style: 'flex:1 1 260px;min-width:0' },
        E('strong', {}, ((b.prenom || '') + ' ' + (b.nom || '')).trim() || '(sans nom)'), ' ', E('span', { class: 'cba-badge', style: 'background:' + (pend ? '#b7791f' : on ? '#2f6b4f' : '#7a8790') }, lab),
        E('div', { style: 'color:var(--muted);margin:.2rem 0 .4rem' }, [b.fonction, b.club, b.discipline, b.ville].filter(Boolean).join(' · ')),
        E('div', { style: 'font-size:13px;color:var(--muted)' }, (b.email || '') + (b.demande_le ? ' · envoyé le ' + fmtDate(b.demande_le) : '') + (b.numero ? ' · n° ' + b.numero : '') + (b.expire_le ? ' · valable jusqu’au ' + new Date(b.expire_le).toLocaleDateString('fr-FR') : '')),
        b.presentation ? E('div', { class: 'cba-msg' }, b.presentation) : null,
        b.note ? E('div', { style: 'font-size:13px;margin-top:.3rem' }, 'Dernier message envoyé : ' + b.note) : null,
        !b.photo && pend ? E('div', { style: 'color:#9b1c2b;font-size:13px;margin-top:.3rem' }, 'Pas de photo.') : null,
        E('input', { class: 'cba-in', style: 'margin-top:.6rem', placeholder: 'Motif ou message (obligatoire pour une correction, un refus ou une suspension)', value: S.valNote[b.id] || '', oninput: function (e) { S.valNote[b.id] = e.target.value; } }),
        E('div', { class: 'cba-row' },
          pend || b.statut === 'correction' || b.statut === 'refuse' ? E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { badgeDecide(b, 'valider'); } }, 'Valider le badge') : null,
          b.statut === 'suspendu' ? E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { badgeDecide(b, 'reactiver'); } }, 'Réactiver') : null,
          pend ? E('button', { type: 'button', class: 'cba-btn', onclick: function () { badgeDecide(b, 'correction'); } }, 'Demander une correction') : null,
          pend ? E('button', { type: 'button', class: 'cba-btn dan', onclick: function () { badgeDecide(b, 'refuser'); } }, 'Refuser') : null,
          on ? E('button', { type: 'button', class: 'cba-btn dan', onclick: function () { badgeDecide(b, 'suspendre'); } }, 'Suspendre') : null,
          on && b.numero ? E('a', { class: 'cba-btn', href: '/?badge=' + encodeURIComponent(b.numero), target: '_blank', rel: 'noopener' }, 'Voir au trombinoscope') : null,
          b.email ? E('button', { type: 'button', class: 'cba-btn', onclick: function () { S.tab = 'msg'; S.compose = { to: b.email, subject: 'Votre badge BE+', text: '', replyTo: null }; loadTab('msg'); } }, 'Lui écrire') : null)));
  }
  function ouvrirCv(ref) {
    close();
    setTimeout(function () { var app = window.CasaSite; if (!app) return; app.setState({ rsu: Object.assign({}, app.state.rsu || {}, { adm: 'cv' }), cvu: Object.assign({}, app.state.cvu || {}, { cvSel: ref || '', cvChk: null }), cvAdm: null }); app._cvAdmL = false; app.go('studio', { studioTab: 'reseau' }); }, 450);
  }
  // ================= DIAPOS BE+ : présentation de l'application, FAQ et présentations adaptables (js/diapos.js) =================
  function viewDiapos() {
    var box = E('div', {});
    add(box, E('h1', { class: 'cba-h' }, 'Diapos BE+'));
    add(box, E('p', { class: 'cba-sub' }, 'Format publication Instagram (4:5), couleurs et polices BE+. La présentation de l’application et la FAQ sont publiques (pages Application et Contact, bas de page). « Nouvelle présentation » crée une présentation privée adaptée à un public, avec les vrais chiffres du site, vos chiffres et vos rendez-vous.'));
    var zone = E('div', {}); add(box, zone);
    var monter = function () {
      window.CasaDiapos.admin(zone, {
        toast: toast, pickButton: pickButton, db: A.db ? function (fn) { return A.db(fn); } : null, saveContent: A.saveContent, resetContent: A.resetContent, uploadFile: uploadFile,
        stats: function () { return window.CasaSite && window.CasaSite.diaposStats ? window.CasaSite.diaposStats() : {}; }
      });
    };
    if (window.CasaDiapos) monter();
    else if (window.CasaCharge && window.CASA_LIBS && window.CASA_LIBS.diapos) { add(zone, E('p', {}, 'Chargement…')); window.CasaCharge(window.CASA_LIBS.diapos).then(function () { if (zone.isConnected) monter(); }, function () { zone.textContent = 'Les diapos n’ont pas pu se charger. Vérifiez votre connexion.'; }); }
    return box;
  }
  function viewValid() {
    var V = S.val, bp = V.badges.filter(function (b) { return b.statut === 'en_attente'; }), bo = V.badges.filter(function (b) { return b.statut !== 'en_attente' && b.statut !== 'brouillon'; }), bd = V.badges.filter(function (b) { return b.statut === 'brouillon'; });
    var cp = V.cv.filter(function (d) { return d.statut === 'en attente'; }), co = V.cv.filter(function (d) { return d.statut !== 'en attente'; });
    var CVL = { certifie: 'Certifié', complement: 'Complément demandé', refusee: 'Refusé', retiree: 'Retirée par la personne' };
    var cvRow = function (d) {
      return E('div', pickAttrs({ class: 'cba-card' }, 'certification', d.ref, d.nom || d.email || d.ref), E('strong', {}, d.nom || d.email || d.ref), ' ', E('span', { style: 'color:var(--muted)' }, (d.email || '') + ' · ' + fmtDate(d.cree_le) + ' · ' + d.ref),
        d.statut !== 'en attente' ? E('div', { style: 'font-size:13px;margin-top:.2rem' }, (CVL[d.statut] || d.statut) + (d.certificat_id ? ' · n° ' + d.certificat_id : '') + (d.note ? ' · ' + d.note : '')) : null,
        d.origine && /^appareil/.test(d.origine) ? E('div', { style: 'font-size:13px;color:var(--muted);margin-top:.2rem' }, 'Demande faite avant la mise en ligne, transmise automatiquement depuis l’appareil de la personne.') : null,
        E('div', { class: 'cba-row' }, E('button', { type: 'button', class: d.statut === 'en attente' ? 'cba-btn pri' : 'cba-btn', onclick: function () { ouvrirCv(d.ref); } }, d.statut === 'en attente' ? 'Ouvrir le CV et vérifier' : 'Voir')));
    };
    var out = [E('h1', { class: 'cba-h' }, 'Demandes à valider'),
      E('p', { class: 'cba-sub' }, 'Les badges BE+ envoyés par les correspondants et personnes agréées, les demandes de certification des CV et les cadeaux BE+ demandés avec les points des jeux. Tout arrive ici, quel que soit l’appareil utilisé par la personne. Rien n’est publié sans votre validation.'),
      E('div', { class: 'cba-row' }, E('button', { type: 'button', class: 'cba-btn', onclick: function () { loadValid(); loadCadeaux(); toast('Liste actualisée'); } }, 'Actualiser'), E('a', { class: 'cba-btn', href: '/?trombinoscope', target: '_blank', rel: 'noopener' }, 'Voir le trombinoscope'))];
    if (V.err === 'sql') { out.push(E('div', { class: 'cba-note' }, E('strong', {}, 'Une étape à faire une seule fois. '), 'Ouvrez Supabase › SQL Editor › New query, collez le contenu du fichier supabase/badges.sql du dépôt, puis cliquez « Run ». Rechargez ensuite cette page. Guide pas à pas : docs/BADGES-BE.md.')); out.push(viewCadeaux()); return out; }
    if (V.err) out.push(E('div', { class: 'cba-note' }, 'Chargement impossible : ' + V.err));
    if (!V.loaded) { out.push(E('p', { style: 'color:var(--muted)' }, 'Chargement…')); return out; }
    out.push(E('h2', { style: 'margin:1.2rem 0 .5rem' }, 'Badges BE+ à valider (' + bp.length + ')'), bp.length ? bp.map(badgeCard) : E('p', { style: 'color:var(--muted)' }, 'Aucun badge en attente.'));
    out.push(E('h2', { style: 'margin:1.6rem 0 .5rem' }, 'Certifications de CV à vérifier (' + cp.length + ')'), cp.length ? cp.map(cvRow) : E('p', { style: 'color:var(--muted)' }, 'Aucune demande en attente.'));
    if (bo.length) out.push(E('h2', { style: 'margin:1.6rem 0 .5rem' }, 'Badges déjà traités (' + bo.length + ')'), bo.map(badgeCard));
    if (bd.length) out.push(E('p', { style: 'color:var(--muted);margin-top:1rem' }, bd.length + ' badge(s) en brouillon, pas encore envoyé(s) : ' + bd.map(function (b) { return ((b.prenom || '') + ' ' + (b.nom || '')).trim() || b.email; }).join(', ') + '.'));
    if (co.length) out.push(E('h2', { style: 'margin:1.6rem 0 .5rem' }, 'Certifications déjà traitées (' + co.length + ')'), co.slice(0, 40).map(cvRow));
    out.push(viewCadeaux());
    return out;
  }

  // ================= MESSAGERIE =================
  function loadMsgs(quiet) {
    return db(function (c) { return c.from('messages').select('*').order('recu_le', { ascending: false }).limit(500); }).then(function (d) {
      var before = JSON.stringify(S.msgs); S.msgs = d || []; S.loaded.msg = true;
      if (!quiet || before !== JSON.stringify(S.msgs)) render();
    }, function (e) { S.loaded.msg = true; if (!quiet) { render(); if (S.setup === 'ok') err(e); } });
  }
  function loadContacts() {
    return db(function (c) { return c.from('contacts_messagerie').select('*').order('ajoute_le', { ascending: false }); }).then(function (d) { S.contacts = d || []; render(); }, function () {});
  }
  function isMail(m) { return m.source === 'E-mail'; }
  function msgFilter(m) {
    var f = S.mf;
    if (f === 'nonlus' && (m.sens === 'envoye' || m.lu)) return false;
    if (f === 'site' && (m.sens === 'envoye' || isMail(m))) return false;
    if (f === 'mail' && (m.sens === 'envoye' || !isMail(m))) return false;
    if (f === 'envoyes' && m.sens !== 'envoye') return false;
    if (f === 'traites' && !m.traite) return false;
    if (f === 'tous' && m.sens === 'envoye') return false;
    if (S.q) { var q = S.q.toLowerCase(); return [m.nom, m.email, m.sujet, m.message, m.source, m.destinataire].join(' ').toLowerCase().indexOf(q) >= 0; }
    return true;
  }
  function selectMsg(m) {
    S.sel = m.id; S.compose = null; S.panneau = null; render();
    if (m.sens !== 'envoye' && !m.lu) {
      m.lu = true; render();
      db(function (c) { return c.from('messages').update({ lu: true }).eq('id', m.id); }).catch(function () {});
    }
  }
  // ---------- regroupement par personne ----------
  // Une même personne = même adresse e-mail (sinon même téléphone, sinon même nom). Les réponses envoyées rejoignent son fil.
  function cleDe(m) {
    if (m.sens === 'envoye') return m.destinataire ? 'e:' + String(m.destinataire).trim().toLowerCase() : 'id:' + m.id;
    if (m.email) return 'e:' + String(m.email).trim().toLowerCase();
    if (m.telephone) return 't:' + String(m.telephone).replace(/[^0-9+]/g, '');
    if (m.nom) return 'n:' + String(m.nom).trim().toLowerCase();
    return 'id:' + m.id;
  }
  function fils() {
    var map = {}, ordre = [];
    S.msgs.forEach(function (m) {
      var k = cleDe(m), f = map[k];
      if (!f) { f = map[k] = { cle: k, msgs: [], nom: '', email: '', tel: '', dernier: m.recu_le, nonLus: 0, recus: 0, aTraiter: 0, sources: {} }; ordre.push(f); }
      f.msgs.push(m);
      if (m.sens !== 'envoye') {
        f.recus++; if (!m.lu) f.nonLus++; if (!m.traite) f.aTraiter++;
        if (!f.nom && m.nom) f.nom = m.nom; if (!f.email && m.email) f.email = m.email; if (!f.tel && m.telephone) f.tel = m.telephone;
        if (m.source) f.sources[m.source] = 1;
      } else if (!f.email && m.destinataire) f.email = m.destinataire;
      if (m.recu_le > f.dernier) f.dernier = m.recu_le;
    });
    ordre.forEach(function (f) { f.msgs.sort(function (x, y) { return x.recu_le < y.recu_le ? 1 : -1; }); });
    return ordre.sort(function (x, y) { return x.dernier < y.dernier ? 1 : -1; });
  }
  function grouper() { if (S.grouper == null) { try { S.grouper = localStorage.getItem('cba-msg-grouper') !== 'non'; } catch (e) { S.grouper = true; } } return S.grouper; }
  function setGrouper(v) { S.grouper = v; try { localStorage.setItem('cba-msg-grouper', v ? 'oui' : 'non'); } catch (e) {} S.sel = null; S.selP = null; render(); }
  // ---------- Messagerie BE+ : pastilles d'initiales, heure courte ----------
  var AV_TEINTES = ['or', 'mer', 'ciel', 'corail'];
  function avatar(nom, envoye) {
    var t = String(nom || '?').replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/);
    var ini = envoye ? 'BE+' : ((t[0] || '?').charAt(0) + (t.length > 1 ? t[t.length - 1].charAt(0) : '')).toUpperCase();
    var h = 0; String(nom || '').split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) | 0; });
    return E('span', { class: 'be-av ' + (envoye ? 'moi' : AV_TEINTES[Math.abs(h) % 4]), 'aria-hidden': 'true' }, ini);
  }
  function heureCourte(iso) {
    if (!iso) return ''; var d = new Date(iso), n = new Date();
    if (d.toDateString() === n.toDateString()) return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    var hier = new Date(n); hier.setDate(n.getDate() - 1);
    if (d.toDateString() === hier.toDateString()) return 'Hier';
    return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  }
  function jourDe(iso) {
    var d = new Date(iso), n = new Date(), hier = new Date(n); hier.setDate(n.getDate() - 1);
    if (d.toDateString() === n.toDateString()) return 'Aujourd’hui';
    if (d.toDateString() === hier.toDateString()) return 'Hier';
    return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  }
  function selectFil(f) {
    S.selP = f.cle; S.sel = null; S.compose = null; S.panneau = null; render();
    if (window.innerWidth < 900) setTimeout(function () { var c = root.querySelector('.cba-split > div:last-child'); if (c && c.scrollIntoView) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 30);
    var ids = f.msgs.filter(function (m) { return m.sens !== 'envoye' && !m.lu; }).map(function (m) { m.lu = true; return m.id; });
    if (ids.length) { render(); db(function (c) { return c.from('messages').update({ lu: true }).in('id', ids); }).catch(function () {}); }
  }
  // ---------- pièces jointes (lien temporaire, voir js/comptes.js) ----------
  function kb(o) { o = +o || 0; return o >= 1048576 ? (o / 1048576).toFixed(1).replace('.', ',') + ' Mo' : Math.max(1, Math.round(o / 1024)) + ' Ko'; }
  function viewPieces(m) {
    var L = Array.isArray(m.pieces) ? m.pieces : []; if (!L.length) return null;
    return E('div', { class: 'cba-pj' }, E('div', { class: 'cba-lbl', style: 'margin:0 0 .35rem' }, L.length > 1 ? L.length + ' pièces jointes' : 'Pièce jointe'),
      L.map(function (p) {
        var img = /^image\/(jpeg|png|webp|gif)$/i.test(p.type || '');
        var a = E('a', { class: 'cba-pj-it', target: '_blank', rel: 'noopener', download: p.nom || '', 'aria-disabled': 'true' },
          img ? E('img', { alt: '', class: 'cba-pj-img' }) : E('span', { class: 'cba-pj-ext' }, String(p.nom || '').split('.').pop().slice(0, 4).toUpperCase() || 'FICH'),
          E('span', {}, E('strong', {}, p.nom || 'Fichier'), E('small', {}, (p.taille ? kb(p.taille) + ' · ' : '') + 'Ouvrir')));
        if (A.pieceUrl) A.pieceUrl(p.chemin).then(function (u) { if (!u) return; a.href = u; a.removeAttribute('aria-disabled'); var im = a.querySelector('img'); if (im) im.src = u; },
          function () { a.querySelector('small').textContent = 'Fichier introuvable (supabase/discussions-plus.sql lancé ?)'; });
        return a;
      }));
  }
  function viewMsg() {
    var par = grouper();
    var chips = [['tous', 'Reçus'], ['nonlus', 'Non lus'], ['site', 'Demandes du site'], ['mail', 'E-mails'], ['envoyes', 'Envoyés'], ['traites', 'Traités']];
    var liste, right;
    var sel = S.msgs.find(function (m) { return m.id === S.sel; });
    var tous = par ? fils() : null;
    var filSel = par && S.selP ? tous.find(function (f) { return f.cle === S.selP; }) : null;
    if (par) {
      liste = tous.filter(function (f) { return f.msgs.some(msgFilter); });
      liste = !S.loaded.msg ? E('div', { style: 'padding:1rem' }, 'Chargement…') : liste.length ? liste.map(function (f) {
        var derniers = f.msgs.filter(msgFilter), d = derniers[0] || f.msgs[0];
        var qui = f.nom || f.email || f.tel || 'Anonyme';
        return pickButton(E('button', { type: 'button', class: 'cba-it be-it' + (f.cle === S.selP ? ' on' : '') + (f.nonLus ? ' nl' : ''), onclick: function () { selectFil(f); } },
          avatar(qui),
          E('span', { class: 'be-it-c' },
            E('span', { class: 't' }, E('span', { class: 'be-it-n' }, qui), E('span', { class: 'be-it-h' }, heureCourte(f.dernier))),
            E('span', { class: 'm be-it-p' }, (d.sens === 'envoye' ? 'Vous : ' : '') + (Array.isArray(d.pieces) && d.pieces.length ? '📎 ' : '') + (d.sujet || d.message || '')),
            E('span', { class: 'be-it-b' }, d.source && d.sens !== 'envoye' ? E('span', { class: 'be-src' }, d.source) : null,
              f.recus ? E('span', { class: 'be-st ' + (f.aTraiter ? 'att' : 'ok') }, f.aTraiter ? 'À traiter' : 'Traité') : null,
              f.nonLus ? E('span', { class: 'be-nl', title: f.nonLus + ' non lu' + (f.nonLus > 1 ? 's' : '') }, String(f.nonLus)) : null))), 'conversation', f.cle, qui, f.msgs.slice());
      }) : E('div', { style: 'padding:1rem;color:var(--muted)' }, 'Aucun message ici.');
      right = S.compose ? viewCompose() : filSel ? viewFil(filSel) : null;
    } else {
      var list = S.msgs.filter(msgFilter);
      liste = !S.loaded.msg ? E('div', { style: 'padding:1rem' }, 'Chargement…') :
        list.length ? list.map(function (m) {
          var who = m.sens === 'envoye' ? 'À : ' + (m.destinataire || '—') : (m.nom || m.email || m.telephone || 'Anonyme');
          var nl = m.sens !== 'envoye' && !m.lu;
          return pickButton(E('button', { type: 'button', class: 'cba-it be-it' + (m.id === S.sel ? ' on' : '') + (nl ? ' nl' : ''), onclick: function () { selectMsg(m); } },
            avatar(m.sens === 'envoye' ? 'Vous' : who, m.sens === 'envoye'),
            E('span', { class: 'be-it-c' },
              E('span', { class: 't' }, E('span', { class: 'be-it-n' }, who), E('span', { class: 'be-it-h' }, heureCourte(m.recu_le))),
              E('span', { class: 'm be-it-p' }, (Array.isArray(m.pieces) && m.pieces.length ? '📎 ' : '') + (m.sujet || m.message || '')),
              E('span', { class: 'be-it-b' }, m.source ? E('span', { class: 'be-src' }, m.source) : null,
                m.sens !== 'envoye' ? E('span', { class: 'be-st ' + (m.traite ? 'ok' : 'att') }, m.traite ? 'Traité' : 'À traiter') : null,
                nl ? E('span', { class: 'be-nl', 'aria-label': 'non lu' }, '1') : null))), 'message', m.id, m.sujet || who, m);
        }) : E('div', { style: 'padding:1rem;color:var(--muted)' }, 'Aucun message ici.');
      right = S.compose ? viewCompose() : sel ? viewOneMsg(sel) : null;
    }
    if (S.panneau && window.CasaEnvoiGroupe) right = S.panneau === 'modeles' ? window.CasaEnvoiGroupe.vueModeles(ctxGroupe()) : window.CasaEnvoiGroupe.vueGroupe(ctxGroupe());
    var left = E('div', {},
      E('div', { class: 'cba-row cba-ab-f', style: 'margin-bottom:.6rem' }, chips.map(function (c) { return E('button', { type: 'button', class: 'cba-chip', 'aria-pressed': String(S.mf === c[0]), onclick: function () { S.mf = c[0]; render(); } }, c[1]); })),
      E('div', { class: 'cba-row', style: 'margin-bottom:.6rem;font-size:14px' }, E('span', { style: 'color:var(--muted)' }, 'Affichage :'),
        E('button', { type: 'button', class: 'cba-chip', 'aria-pressed': String(par), onclick: function () { setGrouper(true); } }, 'Par personne'),
        E('button', { type: 'button', class: 'cba-chip', 'aria-pressed': String(!par), onclick: function () { setGrouper(false); } }, 'Un par un')),
      E('input', { class: 'cba-in', type: 'search', placeholder: 'Rechercher un nom, un e-mail, un mot…', value: S.q, oninput: function (e) { S.q = e.target.value; var p = e.target.selectionStart; render(); var i = root.querySelector('input[type=search]'); if (i) { i.focus(); try { i.setSelectionRange(p, p); } catch (x) {} } }, style: 'margin-bottom:.6rem' }),
      E('div', { class: 'cba-list' }, liste),
      E('div', { class: 'cba-row', style: 'margin-top:.6rem' },
        E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { S.compose = { to: '', subject: '', text: '', replyTo: null, pieces: [] }; S.sel = null; S.selP = null; S.panneau = null; render(); } }, 'Écrire un message'),
        window.CasaEnvoiGroupe ? E('button', { type: 'button', class: 'cba-btn', onclick: function () { ouvrirPanneau('groupe'); } }, '📣 Écrire à tous les abonnés') : null,
        window.CasaEnvoiGroupe ? E('button', { type: 'button', class: 'cba-btn', onclick: function () { ouvrirPanneau('modeles'); } }, '📑 Modèles') : null,
        E('button', { type: 'button', class: 'cba-btn', onclick: function () { loadMsgs(); toast('Messagerie actualisée'); } }, 'Actualiser')));
    right = right || E('div', { class: 'cba-card' }, E('p', { class: 'cba-sub', style: 'margin:0' }, par ? 'Choisissez une personne dans la liste : tous ses messages et vos réponses sont rassemblés, du plus récent au plus ancien.' : 'Choisissez un message dans la liste. Les nouvelles demandes du site (contact, OlistO, newsletter, commandes, demandes d’accès) et les e-mails des adresses suivies arrivent ici.'));
    return [E('h1', { class: 'cba-h' }, 'Messagerie'), E('p', { class: 'cba-sub' }, 'Demandes reçues par le site et e-mails des adresses que vous suivez.' + (par ? ' Les messages d’une même personne sont regroupés.' : '')),
      E('div', { class: 'cba-split be-inbox' }, left, E('div', {style:'min-width:0'}, right, viewContacts()))];
  }
  // « Écrire à tous les abonnés » et « Modèles » (js/envoi-groupe.js, supabase/envois-groupes.sql)
  function ctxGroupe() {
    return { E: E, db: db, toast: toast, err: err, render: render, A: A,
      fermer: function () { S.panneau = null; render(); },
      groupe: function () { S.panneau = 'groupe'; render(); },
      ecrire: function (sujet, texte) { S.panneau = null; S.sel = null; S.selP = null; S.compose = { to: '', subject: sujet || '', text: texte || '', replyTo: null, pieces: [] }; render(); },
      apres: function () { loadMsgs(); } };
  }
  function ouvrirPanneau(p) {
    S.panneau = p; S.compose = null; S.sel = null; S.selP = null;
    window.CasaEnvoiGroupe.charger(ctxGroupe()); render();
    if (window.innerWidth < 900) setTimeout(function () { var c = root && root.querySelector('.be-inbox > div:last-child'); if (c && c.scrollIntoView) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
  }
  function repondreA(m) { S.compose = { to: m.email, subject: 'Re : ' + (m.sujet || 'votre message à Casa Besports'), text: '\n\n—\nKader Allou · Casa Besports', replyTo: m.id, pieces: [] }; render(); }
  function boutonsMsg(m, court) {
    return E('div', { class: 'cba-row' },
      !court && m.email && m.sens !== 'envoye' ? E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { repondreA(m); } }, 'Répondre') : null,
      m.sens !== 'envoye' ? E('button', { type: 'button', class: 'cba-btn' + (court ? ' sm' : ''), onclick: function () { var v = !m.traite; m.traite = v; render(); db(function (c) { return c.from('messages').update({ traite: v }).eq('id', m.id); }).catch(err); } }, m.traite ? 'Remettre à traiter' : 'Marquer comme traité') : null,
      !court && m.sens !== 'envoye' ? E('button', { type: 'button', class: 'cba-btn', onclick: function () { m.lu = false; S.sel = null; render(); db(function (c) { return c.from('messages').update({ lu: false }).eq('id', m.id); }).catch(err); } }, 'Marquer non lu') : null,
      !court && m.email && m.sens !== 'envoye' && !S.contacts.some(function (c) { return c.email === String(m.email).toLowerCase(); }) ? E('button', { type: 'button', class: 'cba-btn', onclick: function () { addContact(m.email, m.nom); } }, 'Suivre cette adresse') : null,
      E('button', { type: 'button', class: 'cba-btn dan' + (court ? ' sm' : ''), onclick: function () { if (!confirm('Supprimer définitivement ce message ?')) return; db(function (c) { return c.from('messages').delete().eq('id', m.id); }).then(function () { S.msgs = S.msgs.filter(function (x) { return x.id !== m.id; }); S.sel = null; if (A.removePieces && Array.isArray(m.pieces)) A.removePieces(m.pieces.map(function (p) { return p.chemin; })).catch(function () {}); render(); toast('Message supprimé'); }, err); } }, 'Supprimer'));
  }
  function kvDe(m) { return [['Origine', m.source], ['Reçu le', fmtDate(m.recu_le)], ['Nom', m.nom], ['E-mail', m.email ? E('a', { href: 'mailto:' + m.email }, m.email) : null], ['Téléphone', m.telephone ? E('a', { href: 'tel:' + String(m.telephone).replace(/\s/g, '') }, m.telephone) : null], ['Ville', m.ville], ['Profil', m.profil], ['Sujet', m.sujet], ['Page', m.page], ['Destinataire', m.destinataire], ['Consentement', m.consentement]].filter(function (x) { return x[1]; }); }
  function viewOneMsg(m) {
    return E('div', { class: 'cba-card' },
      E('div', { class: 'cba-row', style: 'justify-content:space-between' }, E('strong', { style: 'font-size:1.15rem' }, m.sujet || (m.sens === 'envoye' ? 'Message envoyé' : 'Demande du site'))),
      E('dl', { class: 'cba-kv' }, kvDe(m).map(function (x) { return [E('dt', {}, x[0]), E('dd', {}, x[1])]; })),
      E('div', { class: 'cba-msg' }, m.message || '(message vide)'),
      viewPieces(m),
      boutonsMsg(m, false));
  }
  // Toute la conversation avec une personne, en bulles (reçus à gauche, vos réponses à droite)
  function viewFil(f) {
    var dernierRecu = f.msgs.find(function (m) { return m.sens !== 'envoye' && m.email; });
    var qui = f.nom || f.email || f.tel || 'Anonyme';
    var aTraiter = f.msgs.filter(function (m) { return m.sens !== 'envoye' && !m.traite; });
    var chrono = f.msgs.slice().reverse(), jour = '', fil = [];
    chrono.forEach(function (m) {
      var j = jourDe(m.recu_le); if (j !== jour) { jour = j; fil.push(E('div', { class: 'be-jour' }, E('span', {}, j))); }
      var envoye = m.sens === 'envoye';
      var info = kvDe(m).filter(function (x) { return ['Origine', 'Reçu le', 'Nom', 'E-mail', 'Destinataire', 'Sujet'].indexOf(x[0]) < 0; });
      fil.push(E('div', { class: 'be-bl' + (envoye ? ' moi' : '') },
        E('div', { class: 'be-bulle' },
          E('div', { class: 'be-bulle-h' }, E('span', {}, envoye ? 'E-mail envoyé' : (m.source || 'Demande')),
            !envoye && !m.lu ? E('span', { class: 'cba-dot', 'aria-label': 'non lu' }) : null,
            !envoye ? E('span', { class: 'be-st ' + (m.traite ? 'ok' : 'att') }, m.traite ? 'Traité' : 'À traiter') : null),
          m.sujet ? E('div', { class: 'be-bulle-s' }, m.sujet) : null,
          info.length ? E('dl', { class: 'cba-kv be-bulle-kv' }, info.map(function (x) { return [E('dt', {}, x[0]), E('dd', {}, x[1])]; })) : null,
          E('div', { class: 'cba-msg be-bulle-t' }, m.message || '(message vide)'),
          viewPieces(m),
          E('div', { class: 'be-bulle-p' }, E('time', {}, new Date(m.recu_le).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })), boutonsMsg(m, true)))));
    });
    S.qr = S.qr || {}; var qr = { get text() { return S.qr[f.cle] || ''; }, set text(v) { S.qr[f.cle] = v; } };
    var envoyerVite = function () {
      if (!qr.text.trim()) { toast('Écrivez votre réponse', true); return; }
      S.compose = { to: dernierRecu.email, subject: 'Re : ' + (dernierRecu.sujet || 'votre message à Casa Besports'), text: qr.text.trim() + '\n\n—\nKader Allou · Casa Besports', replyTo: dernierRecu.id, pieces: [] };
      envoyerCompose(S.compose);
    };
    var conv = E('div', { class: 'cba-fil be-conv' }, fil);
    setTimeout(function () { conv.scrollTop = conv.scrollHeight; }, 0);
    return E('div', { class: 'cba-card be-chat' },
      E('div', { class: 'be-chat-h' },
        avatar(qui),
        E('div', { class: 'be-chat-q' }, E('strong', {}, qui),
          E('span', {}, [f.nom && f.email ? f.email : null, f.tel, f.msgs.length + ' message' + (f.msgs.length > 1 ? 's' : ''), Object.keys(f.sources).join(', ')].filter(Boolean).join(' · '))),
        E('div', { class: 'cba-row be-chat-a' },
          aTraiter.length > 1 ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { var ids = aTraiter.map(function (m) { m.traite = true; return m.id; }); render(); db(function (c) { return c.from('messages').update({ traite: true }).in('id', ids); }).catch(err); } }, 'Tout marquer traité') : null,
          f.email && !S.contacts.some(function (c) { return c.email === String(f.email).toLowerCase(); }) && f.recus ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { addContact(f.email, f.nom); } }, 'Suivre cette adresse') : null)),
      conv,
      dernierRecu ? E('div', { class: 'be-rep' },
        E('textarea', { class: 'cba-in', rows: 1, value: qr.text, placeholder: 'Votre réponse…', 'aria-label': 'Réponse rapide à ' + qui, oninput: function (e) { qr.text = e.target.value; e.target.style.height = 'auto'; e.target.style.height = Math.min(e.target.scrollHeight, 180) + 'px'; } }),
        (function () {
          var sg = window.CasaAgents && window.CasaAgents.suggestion(dernierRecu);
          if (!sg) return null;
          return E('button', { type: 'button', class: 'cba-btn', title: 'Réponse préparée par Gabriel (modèle « ' + sg.theme + ' »). Relisez-la avant d’envoyer.' + (sg.envoye ? ' Déjà envoyée automatiquement.' : ''), onclick: function () {
            qr.text = sg.texte; render(); setTimeout(function () { var t = document.querySelector('#cba .be-rep textarea'); if (t) { t.parentNode.style.flexWrap = 'wrap'; t.style.flex = '1 1 100%'; t.style.borderRadius = '14px'; t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 180) + 'px'; t.focus(); } }, 0); toast('Réponse « ' + sg.theme + ' » prête : relisez-la puis Envoyer');
          } }, '⚡ Réponse suggérée');
        })(),
        E('button', { type: 'button', class: 'cba-btn', title: 'Objet, pièces jointes, signature…', onclick: function () { repondreA(dernierRecu); if (qr.text) { S.compose.text = qr.text + S.compose.text; render(); } } }, '+ Objet, fichiers'),
        E('button', { type: 'button', class: 'cba-btn pri', disabled: S.busy || null, onclick: envoyerVite }, S.busy ? 'Envoi…' : 'Envoyer'))
      : f.email ? E('div', { class: 'be-rep' }, E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { S.compose = { to: f.email, subject: '', text: '', replyTo: null, pieces: [] }; render(); } }, 'Écrire à ' + qui)) : null);
  }
  // Envoi d'un message (fenêtre « Nouveau message » ou réponse rapide)
  function envoyerCompose(C) {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(C.to || '').trim())) { toast('Adresse e-mail du destinataire invalide', true); return; }
    if (!C.text.trim()) { toast('Le message est vide', true); return; }
    C.pieces = C.pieces || [];
    S.busy = true; render();
    // Les pièces jointes partent d'abord dans l'espace privé (dossier admin), puis Brevo les joint à l'e-mail
    var depot = C.pieces.length ? Promise.all(C.pieces.map(function (p) { return p.piece ? Promise.resolve(p.piece) : A.uploadPiece('admin', p.file).then(function (x) { p.piece = x; return x; }); })) : Promise.resolve([]);
    depot.then(function (pcs) { return A.sendMail(C.to.trim(), C.subject.trim() || 'Casa Besports', C.text, C.replyTo, pcs); }).then(function () {
      S.busy = false; S.compose = null; S.qr = {}; toast('Message envoyé'); loadMsgs();
      if (C.replyTo) db(function (c) { return c.from('messages').update({ traite: true }).eq('id', C.replyTo); }).catch(function () {});
    }, function (e) {
      S.busy = false; C.fallback = true; C.raison = e && !e.pasActive ? e.message : ''; render();
    });
  }
  function viewCompose() {
    var C = S.compose; C.pieces = C.pieces || [];
    var send = function () { envoyerCompose(C); };
    var mailto = 'mailto:' + encodeURIComponent(C.to.trim()) + '?subject=' + encodeURIComponent(C.subject) + '&body=' + encodeURIComponent(C.text);
    var fichiers = E('input', { type: 'file', multiple: true, accept: A.PIECES_ACCEPT || '', style: 'position:absolute;inset:0;opacity:0;cursor:pointer;font-size:0', onchange: function (e) {
      var L = Array.prototype.slice.call(e.target.files || []);
      L.forEach(function (f) { if (C.pieces.length >= 5) { toast('5 pièces jointes au plus', true); return; } var er = A.pieceOk ? A.pieceOk(f) : ''; if (er) { toast(er, true); return; } C.pieces.push({ file: f, nom: f.name, taille: f.size }); });
      render();
    } });
    return E('div', { class: 'cba-card' },
      E('strong', { style: 'font-size:1.15rem' }, C.replyTo ? 'Répondre' : 'Nouveau message'),
      E('label', { class: 'cba-lbl' }, 'À'), E('input', { class: 'cba-in', type: 'email', value: C.to, oninput: function (e) { C.to = e.target.value; }, list: 'cba-contacts' }),
      E('datalist', { id: 'cba-contacts' }, S.contacts.map(function (c) { return E('option', { value: c.email }, c.nom || ''); })),
      window.CasaEnvoiGroupe ? [E('label', { class: 'cba-lbl' }, 'Modèle'), window.CasaEnvoiGroupe.choixModele(ctxGroupe(), function (m) {
        if ((C.subject || C.text.trim()) && !confirm('Remplacer l’objet et le message actuels par le modèle « ' + m.titre + ' » ?')) return;
        var u = { nom: '', email: C.to };
        C.subject = window.CasaEnvoiGroupe.personnaliser(m.sujet, u); C.text = window.CasaEnvoiGroupe.personnaliser(m.texte, u); render();
      })] : null,
      E('label', { class: 'cba-lbl' }, 'Objet'), E('input', { class: 'cba-in', value: C.subject, oninput: function (e) { C.subject = e.target.value; } }),
      E('label', { class: 'cba-lbl' }, 'Message'), E('textarea', { class: 'cba-in', style: 'min-height:220px', value: C.text, oninput: function (e) { C.text = e.target.value; } }),
      E('div', { class: 'cba-row', style: 'margin-top:.6rem' },
        A.uploadPiece ? E('label', { class: 'cba-btn', style: 'position:relative;overflow:hidden;display:inline-flex;align-items:center;gap:.35rem' }, '📎 Joindre un fichier', fichiers) : null,
        E('span', { style: 'color:var(--muted);font-size:13px' }, 'Photos, PDF, Word, Excel · 10 Mo par fichier, 5 au plus')),
      C.pieces.length ? E('div', { class: 'cba-row', style: 'margin-top:.5rem' }, C.pieces.map(function (p, i) {
        return E('span', { class: 'cba-pj-chip' }, '📎 ' + p.nom + ' (' + kb(p.taille) + ')', E('button', { type: 'button', 'aria-label': 'Retirer ' + p.nom, onclick: function () { C.pieces.splice(i, 1); render(); } }, '×'));
      })) : null,
      C.fallback ? E('div', { class: 'cba-note', style: 'margin-top:.8rem' }, C.raison ? 'L’envoi direct a échoué : ' + C.raison + '. En attendant, envoyez-le depuis votre messagerie habituelle : ' : 'L’envoi direct depuis le site n’est pas encore activé (voir Aide). Envoyez-le depuis votre messagerie habituelle : ',
        E('a', { href: mailto, onclick: function () { db(function (c) { return c.from('messages').insert({ source: 'E-mail', sens: 'envoye', destinataire: C.to.trim(), sujet: C.subject, message: C.text, reponse_a: C.replyTo, lu: true, traite: true }); }).then(function () { loadMsgs(); }, function () {}); } }, 'ouvrir dans ma messagerie'), C.pieces.length ? ' (pensez à y joindre vos fichiers à la main).' : '.') : null,
      E('div', { class: 'cba-row', style: 'margin-top:.8rem' },
        E('button', { type: 'button', class: 'cba-btn pri', disabled: S.busy || null, onclick: send }, S.busy ? (C.pieces.length ? 'Envoi des fichiers…' : 'Envoi…') : 'Envoyer'),
        E('button', { type: 'button', class: 'cba-btn', onclick: function () { S.compose = null; render(); } }, 'Annuler')),
      window.CasaEnvoiGroupe ? window.CasaEnvoiGroupe.blocEnregistrer(ctxGroupe(), function () { return C.subject; }, function () { return C.text; }) : null);
  }
  function addContact(email, nom) {
    email = String(email || '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { toast('Adresse e-mail invalide', true); return; }
    db(function (c) { return c.from('contacts_messagerie').upsert({ email: email, nom: (nom || '').trim() || null }, { onConflict: 'email' }); }).then(function () { toast('Adresse ajoutée : ses e-mails arriveront dans la messagerie'); loadContacts(); }, err);
  }
  function viewContacts() {
    var em = '', nm = '';
    return E('div', { class: 'cba-card', style: 'margin-top:1rem' },
      E('strong', {}, 'Adresses suivies'),
      E('p', { class: 'cba-sub', style: 'font-size:14px;margin:.3rem 0 .6rem' }, 'Les e-mails envoyés par ces adresses à l’adresse de réception du site arrivent dans cette messagerie (activation : voir Aide).'),
      E('div', { class: 'cba-row' },
        E('input', { class: 'cba-in', type: 'email', placeholder: 'adresse@exemple.fr', style: 'flex:2 1 200px', oninput: function (e) { em = e.target.value; } }),
        E('input', { class: 'cba-in', placeholder: 'Nom (facultatif)', style: 'flex:1 1 140px', oninput: function (e) { nm = e.target.value; } }),
        E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { addContact(em, nm); } }, 'Ajouter')),
      S.contacts.length ? E('table', { class: 'cba-tbl', style: 'margin-top:.6rem' }, E('tbody', {}, S.contacts.map(function (c) {
        return E('tr', {}, E('td', {}, E('strong', {}, c.email), c.nom ? E('div', { style: 'color:var(--muted)' }, c.nom) : null),
          E('td', { style: 'text-align:right' }, E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { S.compose = { to: c.email, subject: '', text: '', replyTo: null }; S.sel = null; render(); } }, 'Écrire'), ' ',
            E('button', { type: 'button', class: 'cba-btn sm dan', onclick: function () { if (!confirm('Ne plus suivre ' + c.email + ' ?')) return; db(function (x) { return x.from('contacts_messagerie').delete().eq('email', c.email); }).then(loadContacts, err); } }, 'Retirer')));
      }))) : null);
  }

  // ================= CONTENUS =================
  // Familles de sections (écran « Contenus du site ») ; une section absente d'ici va dans « Autres »
  var FAMILLES = [
    ['Éditorial', 'Articles, Gazette, vidéos, podcast', ['CASA_ARTICLES', 'CASA_GAZETTE', 'CASA_VIDEOS', 'CASA_CHAINES', 'CASA_PODCAST', 'CASA_LIVRES_AUDIO', 'CASA_BIBLIOTHEQUE', 'CASA_CULTURE', 'CASA_QUIZ', 'CASA_DEVINE_LOGOS', 'CASA_RECOMPENSES']],
    ['Clubs et sport', 'Clubs, joueurs, règles, lieux', ['CASA_CLUBS', 'CASA_HANDISPORT', 'CASA_JOUEURS', 'CASA_REGLEMENTS', 'CASA_STADES', 'CASA_LIEUX', 'CASA_CLUBHOUSE', 'CASA_ENTRAINEMENTS']],
    ['Boutique, offres et partenaires', 'Ce qui se vend et ceux qui soutiennent', ['CASA_BOUTIQUE', 'CASA_PRODUITS', 'CASA_ABONNEMENTS', 'CASA_OFFRES_PRO', 'CASA_TARIFS', 'CASA_PARTENAIRES', 'CASA_ENCARTS']],
    ['Pages et habillage', 'À propos, fonds, réseaux, pages légales', ['CASA_BIENVENUE', 'CASA_APROPOS', 'CASA_FEUILLE', 'CASA_VISITES', 'CASA_FONDS', 'CASA_RESEAUX', 'CASA_LEGAL', 'CASA_RETOUCHES']]
  ];
  function openSection(k) { S.key = k; S.work = withFields(k, clone(window[k])); S.dirty = false; S.openCards = {}; S.art = null; S.align = null; S.gzSel = null; render(); if (body) body.scrollTop = 0; }
  function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function viewContent() {
    if (S.key) return viewEditor();
    var edited = A.editedKeys ? A.editedKeys() : [];
    var vis = SECTIONS.filter(function (sec) { return !sec.hide; });
    var q = norm(S.secQ).trim();
    var match = function (sec) { return !q || norm(sec.label + ' ' + sec.desc).indexOf(q) >= 0; };
    var card = function (sec) {
      var v = window[sec.key]; var n = Array.isArray(v) ? (v.length ? v.length + ' élément' + (v.length > 1 ? 's' : '') : 'Vide pour l’instant') : 'Page unique';
      var dr = draftGet(sec.key);
      return pickButton(E('button', { type: 'button', class: 'cba-sec' + (dr ? ' has-draft' : ''), onclick: function () { openSection(sec.key); } },
        E('span', { class: 'cba-sec-t' }, sec.label),
        E('span', { class: 'cba-sec-d' }, sec.desc),
        E('span', { class: 'cba-sec-f' },
          E('span', { class: 'cba-sec-n' }, n),
          edited.indexOf(sec.key) >= 0 ? E('span', { class: 'cba-tag' }, 'modifié en ligne') : null,
          dr ? E('span', { class: 'cba-tag dr' }, 'brouillon') : null,
          E('span', { class: 'cba-sec-go', 'aria-hidden': 'true' }, 'Modifier →'))), 'section', sec.key, sec.label);
    };
    var used = {};
    var groups = FAMILLES.map(function (f) {
      var list = vis.filter(function (sec) { return f[2].indexOf(sec.key) >= 0; });
      list.forEach(function (sec) { used[sec.key] = 1; });
      return [f[0], f[1], list];
    });
    var rest = vis.filter(function (sec) { return !used[sec.key]; });
    if (rest.length) groups.push(['Autres', '', rest]);
    var drafts = vis.filter(function (sec) { return draftGet(sec.key); });
    var shown = 0;
    var out = groups.map(function (g) {
      var list = g[2].filter(match); shown += list.length;
      if (!list.length) return null;
      return E('section', { class: 'cba-fam' },
        E('div', { class: 'cba-fam-h' }, E('span', {}, g[0]), g[1] ? E('small', {}, g[1]) : null),
        E('div', { class: 'cba-secs' }, list.map(card)));
    });
    var search = E('input', { class: 'cba-in cba-search', type: 'search', placeholder: 'Chercher une section (ex. clubs, podcast, prix…)', 'aria-label': 'Chercher une section', value: S.secQ || '',
      oninput: function (e) { S.secQ = e.target.value; var pos = e.target.selectionStart; render(); var i = root && root.querySelector('.cba-search'); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch (er) {} } } });
    return [E('h1', { class: 'cba-h' }, 'Contenus du site'),
      E('p', { class: 'cba-sub' }, 'Touchez une section pour la modifier. « Aperçu » montre le résultat sans rien publier ; vos changements restent en brouillon sur cet appareil jusqu’à « Publier ».'),
      search,
      drafts.length && !q ? E('div', { class: 'cba-resume' }, E('span', { class: 'cba-resume-k' }, 'Reprendre'),
        drafts.map(function (sec) { return E('button', { type: 'button', class: 'cba-chip', onclick: function () { openSection(sec.key); } }, sec.label); })) : null,
      out,
      q && !shown ? E('p', { class: 'cba-sub' }, 'Aucune section ne correspond à « ' + S.secQ + ' ».') : null];
  }
  // Affiche aussi les champs prévus par le modèle (ex. « Photo » des lieux) même s'ils sont encore vides
  function withFields(k, v) {
    if (k === 'CASA_BOUTIQUE' && v && typeof v === 'object' && !Array.isArray(v) && !('atelierMasque' in v)) return Object.assign({ atelierMasque: false }, v);
    var T = TEMPLATES[k]; if (!T || !Array.isArray(v)) return v;
    return v.map(function (x) { if (!x || typeof x !== 'object' || Array.isArray(x)) return x; var o = Object.assign(k === 'CASA_PRODUITS' ? { disponibilite: x.disponibilite || 'disponible' } : {}, x), TT = k === 'CASA_GAZETTE' ? Object.assign({ id: '' }, gzModel(o.kind || 'article')[3]) : T; Object.keys(TT).forEach(function (f) { if (!(f in o)) o[f] = clone(TT[f]); }); return o; });
  }
  function secOf(k) { return SECTIONS.find(function (s) { return s.key === k; }) || { label: k }; }
  function mark() { draftLater(); if (!S.dirty) { S.dirty = true; dirtyUi(); } }
  // Dès la première modification : « Brouillon » et « Publier » s'activent, la pastille passe à « Non publié »
  function dirtyUi() {
    if (!root) return;
    Array.prototype.forEach.call(root.querySelectorAll('.cba-save, .cba-drb'), function (b) { if (!S.busy) b.disabled = false; });
    var st = root.querySelector('.cba-state'); if (st) { st.className = 'cba-state is-dirty'; st.textContent = 'Non publié'; }
  }
  // ---------- Barre d'actions d'un éditeur (thème BE+ : bleu nuit, or) ----------
  // Toujours visible en haut : retour, titre, état, Aperçu, Brouillon, Publier ; « ⋯ » regroupe Annuler et Version d'origine.
  function lbl(long, court) { return [E('span', { class: 'cba-l' }, long), E('span', { class: 'cba-s', 'aria-hidden': 'true' }, court)]; }
  function actionBar(o) {
    var more = E('details', { class: 'cba-more' },
      E('summary', { class: 'cba-btn cba-more-b', title: 'Plus d’actions', 'aria-label': 'Plus d’actions' }, E('span', { 'aria-hidden': 'true' }, '⋯')),
      E('div', { class: 'cba-more-m', role: 'menu' },
        E('button', { type: 'button', role: 'menuitem', class: 'cba-more-i', onclick: function () { more.open = false; o.cancel(); } }, E('strong', {}, 'Annuler les modifications'), E('small', {}, 'Revenir à la version publiée et effacer le brouillon')),
        o.reset ? E('button', { type: 'button', role: 'menuitem', class: 'cba-more-i dan', onclick: function () { more.open = false; o.reset(); } }, E('strong', {}, 'Version d’origine'), E('small', {}, 'Effacer ce qui a été modifié en ligne')) : null));
    return E('div', { class: 'cba-act' },
      E('div', { class: 'cba-act-h' },
        o.back ? E('button', { type: 'button', class: 'cba-btn cba-back', onclick: o.back, 'aria-label': 'Retour aux sections' }, E('span', { 'aria-hidden': 'true' }, '←'), E('span', { class: 'cba-l' }, 'Sections')) : null,
        E('div', { class: 'cba-act-t' }, E('span', { class: 'cba-act-k' }, o.back ? 'Contenus du site' : 'Administration'), E('strong', {}, o.title)),
        E('span', { class: 'cba-state' + (S.busy ? ' is-busy' : S.dirty ? ' is-dirty' : ''), role: 'status' }, S.busy ? 'Publication…' : S.dirty ? 'Non publié' : 'À jour')),
      E('div', { class: 'cba-act-b' },
        E('button', { type: 'button', class: 'cba-btn', onclick: o.preview }, E('span', { 'aria-hidden': 'true', class: 'cba-ico' }, '◉'), lbl('Aperçu sur le site', 'Aperçu')),
        E('button', { type: 'button', class: 'cba-btn cba-drb', disabled: !S.dirty || null, onclick: o.draft }, lbl('Enregistrer le brouillon', 'Brouillon')),
        E('button', { type: 'button', class: 'cba-btn pri cba-save', disabled: (!S.dirty || S.busy) || null, onclick: o.save }, S.busy ? 'Publication…' : lbl('Enregistrer et publier', 'Publier')),
        more));
  }
  // Mode d'emploi d'une section : trois lignes, puis « Lire la suite »
  function howTo(txt) {
    if (!txt) return null;
    var p = E('p', { class: 'cba-how-t' }, txt);
    var box = E('div', { class: 'cba-how' + (txt.length > 180 ? ' is-cut' : '') }, E('span', { class: 'cba-how-i', 'aria-hidden': 'true' }, 'i'), E('div', {}, p,
      txt.length > 180 ? E('button', { type: 'button', class: 'cba-how-b', onclick: function () { box.classList.toggle('is-cut'); this.textContent = box.classList.contains('is-cut') ? 'Lire la suite' : 'Réduire'; } }, 'Lire la suite') : null));
    return box;
  }
  document.addEventListener('click', function (e) { Array.prototype.forEach.call(document.querySelectorAll('#cba .cba-more[open]'), function (d) { if (!d.contains(e.target)) d.open = false; }); });
  function save() {
    var k = S.key, v = S.work;
    if (k === 'CASA_VIDEOS' && Array.isArray(v)) videosCleanup(v);
    if (Array.isArray(v)) {
      var ids = {}, dup = null, miss = false;
      v.forEach(function (x) { if (x && typeof x === 'object' && !Array.isArray(x) && 'id' in x) { if (!x.id) { var base = x.title || x.name || x.titre || ''; x.id = slug(base) + (k === 'CASA_ARTICLES' ? '-' + new Date().toISOString().slice(0, 10) : ''); if (!base) miss = true; } if (ids[x.id]) dup = x.id; ids[x.id] = 1; } });
      if (miss) { toast('Un élément n’a ni titre ni identifiant', true); render(); return; }
      if (dup) { toast('Identifiant en double : ' + dup, true); render(); return; }
    }
    // Articles : date de création et date de mise à jour (affichées sur la page de l'article et lues par Google)
    if (k === 'CASA_ARTICLES' && Array.isArray(v)) {
      var now = new Date().toISOString(), before = {};
      (Array.isArray(window[k]) ? window[k] : []).forEach(function (x) { if (x && x.id) before[x.id] = JSON.stringify(Object.assign({}, x, { modifieLe: '' })); });
      v.forEach(function (x) {
        if (!x || typeof x !== 'object') return;
        if (!x.creeLe) x.creeLe = now;
        if (before[x.id] && before[x.id] !== JSON.stringify(Object.assign({}, x, { modifieLe: '' })) && !x.brouillon) x.modifieLe = now;
      });
    }
    S.busy = true; render();
    A.saveContent(k, v).then(function () { draftDel(k); S.busy = false; S.dirty = false; S.work = withFields(k, clone(window[k])); render(); toast('Publié : visible par tous les visiteurs'); if (k === 'CASA_ARTICLES') annoncerArticles(); }, function (e) { S.busy = false; render(); err(e); });
  }
  // Articles en ligne dont l'administrateur a demandé la notification : envoyée une fois (fonction « notifications », action « article »)
  function annoncerArticles() {
    var arr = Array.isArray(window.CASA_ARTICLES) ? clone(window.CASA_ARTICLES) : [], now = Date.now();
    var aEnvoyer = arr.filter(function (a) { return a && a.id && a.notif && a.notif.envoyer && !a.notif.envoyeLe && !a.brouillon && (!a.publierLe || new Date(a.publierLe).getTime() <= now); });
    if (!aEnvoyer.length || !A.appel) return;
    var chaine = Promise.resolve(), faits = 0, total = 0;
    aEnvoyer.forEach(function (a) {
      chaine = chaine.then(function () {
        return A.appel('notifications', { action: 'article', public: a.notif.public === 'suivis' ? 'suivis' : 'tous', article: { id: a.id, titre: (a.notif.titre || a.title || '').slice(0, 80), texte: (a.notif.texte || a.dek || '').slice(0, 200), lien: '/#/article/' + encodeURIComponent(a.id), sport: a.sport || '', clubs: a.clubs || [] } })
          .then(function (r) { a.notif.envoyeLe = new Date().toISOString(); a.notif.envoyees = r && r.envoyees || 0; faits++; total += a.notif.envoyees; }, function (e) { toast('Notification non envoyée : ' + ((e && e.message) || 'erreur'), true); });
      });
    });
    chaine.then(function () {
      if (!faits) return;
      // On note l'envoi dans l'article, pour ne jamais prévenir deux fois
      return A.saveContent('CASA_ARTICLES', arr).then(function () { if (S.key === 'CASA_ARTICLES' && !S.dirty) { S.work = withFields('CASA_ARTICLES', clone(window.CASA_ARTICLES)); render(); } toast('Notification envoyée à ' + total + ' appareil' + (total > 1 ? 's' : '')); });
    }).catch(function () {});
  }
  // ---------- Éditeur de la Gazette : chemin de fer de 31 pages, cartons, page choisie ----------
  function viewGazette() {
    var arr = S.work, sel = S.gzSel != null && arr[S.gzSel] ? S.gzSel : null, full = arr.length >= GZ_INNER;
    var pick = function (i) { S.gzSel = i; render(); var b = root && root.querySelector('#cba-gzpage'); if (b) b.scrollIntoView({ block: 'start' }); };
    var addModel = function (m) {
      if (arr.length >= GZ_INNER && !confirm('La Gazette compte déjà ' + GZ_PAGES + ' pages. Ajouter quand même une page en plus ?')) return;
      arr.push(clone(Object.assign({ id: '' }, m[3]))); S.gzSel = arr.length - 1; mark(); render();
      var b = root && root.querySelector('#cba-gzpage'); if (b) b.scrollIntoView({ block: 'start' });
    };
    var filled = arr.filter(function (p) { return p && p.title; }).length;
    var tiles = [E('button', { type: 'button', class: 'cba-gzt fix', onclick: function () { editSection('CASA_GAZETTE_NUMERO', null); } }, E('span', { class: 'n' }, '1'), E('span', { class: 't' }, 'La Une'), E('span', { class: 'm' }, 'modifier')),
      E('div', { class: 'cba-gzt fix' }, E('span', { class: 'n' }, '2'), E('span', { class: 't' }, 'Sommaire'), E('span', { class: 'm' }, 'automatique'))];
    for (var i = 0; i < Math.max(GZ_INNER, arr.length); i++) (function (i) {
      var p = arr[i], over = i >= GZ_INNER;
      if (!p) { tiles.push(E('button', { type: 'button', class: 'cba-gzt free', onclick: function () { var c = root && root.querySelector('#cba-cartons'); if (c) c.scrollIntoView({ block: 'start' }); } }, E('span', { class: 'n' }, String(i + 3)), E('span', { class: 't' }, 'Page libre'), E('span', { class: 'm' }, '+ choisir un carton'))); return; }
      tiles.push(pickButton(E('button', { type: 'button', class: 'cba-gzt' + (i === sel ? ' on' : '') + (!p.title || over ? ' warn' : ''), title: !p.title ? 'Sans titre : la page n’apparaît pas dans la Gazette' : over ? 'Au-delà des ' + GZ_PAGES + ' pages' : '', onclick: function () { pick(i); } },
        E('span', { class: 'n' }, String(i + 3)), E('span', { class: 't' }, p.title || '(sans titre)'), E('span', { class: 'm' }, (p.brouillon ? 'Brouillon · ' : '') + gzModel(p.kind)[1])), 'gazette', p, p.title || 'Page ' + (i + 3), arr));
    })(i);
    var gzIA = window.CasaRedacIA ? function () {
      window.CasaRedacIA.ouvrir({ cible: 'gazette', onPage: function (page, info) {
        if (arr.length >= GZ_INNER && !confirm('La Gazette compte déjà ' + GZ_PAGES + ' pages. Ajouter quand même la page écrite par l’IA ?')) return;
        var m = gzModel(page.kind), p = Object.assign(clone(Object.assign({ id: '' }, m[3])), page);
        arr.push(p); S.gzSel = arr.length - 1; mark(); render();
        var b = root && root.querySelector('#cba-gzpage'); if (b) b.scrollIntoView({ block: 'start' });
        if (info && info.aVerifier && info.aVerifier.length) setTimeout(function () { alert('Page écrite par l’IA, à relire. Points à vérifier :\n\n- ' + info.aVerifier.join('\n- ')); }, 200);
      } });
    } : null;
    var out = [E('div', { class: 'cba-card' },
      E('div', { class: 'cba-row', style: 'justify-content:space-between;align-items:center' }, E('strong', {}, 'Chemin de fer · ' + GZ_PAGES + ' pages'),
        gzIA ? E('button', { type: 'button', class: 'cba-btn sm cba-btn-ia', onclick: gzIA }, '✦ Écrire une page avec l’IA') : null),
      E('p', { class: 'cba-sub', style: 'margin:.3rem 0 .7rem;font-size:14px' }, 'La Gazette compte toujours ' + GZ_PAGES + ' pages : la Une, le sommaire, puis ' + GZ_INNER + ' pages intérieures. ' + filled + ' / ' + GZ_INNER + ' pages intérieures écrites' + (filled < GZ_INNER ? ' : il en manque ' + (GZ_INNER - filled) + ' pour un numéro complet.' : '.') + ' Cliquez sur une page pour la modifier.'),
      E('div', { class: 'cba-gzplan' }, tiles))];
    if (sel != null) {
      var p = arr[sel], path = 'CASA_GAZETTE[' + sel + ']';
      var mv = function (d) { var j = sel + d; if (j < 0 || j >= arr.length) return; var t = arr[sel]; arr[sel] = arr[j]; arr[j] = t; S.gzSel = j; mark(); render(); };
      out.push(E('div', { class: 'cba-card', id: 'cba-gzpage' },
        E('div', { class: 'cba-row', style: 'margin-bottom:.4rem' }, E('strong', { style: 'font-size:1.1rem;margin-right:auto' }, 'Page ' + (sel + 3) + ' · ' + (p.title || '(sans titre)')),
          E('button', { type: 'button', class: 'cba-btn sm', title: 'Page précédente', onclick: function () { mv(-1); } }, '← Déplacer avant'),
          E('button', { type: 'button', class: 'cba-btn sm', title: 'Page suivante', onclick: function () { mv(1); } }, 'Déplacer après →'),
          E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { startPreview('CASA_GAZETTE', S.work); } }, 'Aperçu de la page'),
          E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { var c = clone(p); c.id = ''; c.title = (c.title || '') + ' (copie)'; arr.splice(sel + 1, 0, c); S.gzSel = sel + 1; mark(); render(); } }, 'Dupliquer'),
          E('button', { type: 'button', class: 'cba-btn sm dan', onclick: function () { if (!confirm('Supprimer la page « ' + (p.title || 'sans titre') + ' » ?')) return; arr.splice(sel, 1); S.gzSel = null; mark(); render(); } }, 'Supprimer'),
          E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { S.gzSel = null; render(); } }, 'Fermer')),
        E('p', { class: 'cba-sub', style: 'font-size:14px;margin:.2rem 0 .4rem' }, gzModel(p.kind)[2] + ' Le « Titre » est obligatoire pour que la page apparaisse.'),
        field(arr, sel, '', path, true)));
    }
    out.push(E('div', { class: 'cba-card', id: 'cba-cartons' }, E('strong', {}, 'Les cartons'),
      E('p', { class: 'cba-sub', style: 'margin:.3rem 0 .7rem;font-size:14px' }, full ? 'Les ' + GZ_INNER + ' pages intérieures sont prises : pour changer de carton, ouvrez une page et changez son « Modèle de page ».' : 'Choisissez un modèle : la page est ajoutée à la suite (page ' + (arr.length + 3) + '), vous la remplissez puis la déplacez si besoin.'),
      E('div', { class: 'cba-secs' }, GZ_MODELS.map(function (m) {
        return E('div', { class: 'cba-card', style: 'margin:0;display:flex;flex-direction:column;gap:.35rem' }, E('strong', {}, m[1]), E('span', { style: 'font-size:13.5px;color:var(--text-2,#555);flex:1' }, m[2]),
          E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { addModel(m); } }, 'Ajouter cette page'));
      }))));
    return out;
  }

  // ---------- Brouillons (gardés sur cet appareil jusqu'à la publication) ----------
  var DKEY = 'cba-brouillon:', dTimer = null;
  function draftGet(k) { try { var d = JSON.parse(localStorage.getItem(DKEY + k) || 'null'); return d && d.v !== undefined ? d : null; } catch (e) { return null; } }
  function draftPut(k, v) { try { localStorage.setItem(DKEY + k, JSON.stringify({ at: new Date().toISOString(), v: v })); return true; } catch (e) { return false; } }
  function draftDel(k) { try { localStorage.removeItem(DKEY + k); } catch (e) {} }
  function draftLater() {
    clearTimeout(dTimer);
    dTimer = setTimeout(function () { if (!S.dirty) return; if (S.tab === 'sport' && S.sp) draftPut('CASA_SPORT', S.sp); else if (S.key && S.work != null) draftPut(S.key, S.work); }, 1000);
  }
  function draftNote(k, apply) {
    var d = draftGet(k);
    if (!d || S.dirty) return null;
    var cur = k === 'CASA_SPORT' ? S.sp : S.work;
    try { if (JSON.stringify(d.v) === JSON.stringify(cur)) return null; } catch (e) {}
    return E('div', { class: 'cba-note' }, E('strong', {}, 'Brouillon non publié'), ' du ' + fmtDate(d.at) + ' (gardé sur cet appareil). ',
      E('div', { class: 'cba-row', style: 'margin-top:.5rem' },
        E('button', { type: 'button', class: 'cba-btn sm pri', onclick: function () { apply(clone(d.v)); S.dirty = true; render(); toast('Brouillon repris : pensez à publier'); } }, 'Reprendre le brouillon'),
        E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { startPreview(k, d.v); } }, 'Aperçu du brouillon'),
        E('button', { type: 'button', class: 'cba-btn sm dan', onclick: function () { if (!confirm('Supprimer ce brouillon ?')) return; draftDel(k); render(); } }, 'Supprimer le brouillon')));
  }
  // Les deux sections de la Gazette se répondent
  function gazetteLinks(k) {
    if (k === 'CASA_GAZETTE_NUMERO') return E('div', { class: 'cba-row', style: 'margin:-.4rem 0 1rem' },
      E('button', { type: 'button', class: 'cba-btn', onclick: function () { editSection('CASA_GAZETTE', null); } }, '← Les 31 pages de la Gazette'),
      E('span', { style: 'color:var(--muted,#666);font-size:14px' }, 'Vous modifiez la page 1. Pensez à « Enregistrer et publier » avant de revenir aux autres pages.'));
    if (k === 'CASA_LEGAL') return E('div', { class: 'cba-row', style: 'margin:-.4rem 0 1rem' },
      E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { editSection('CASA_LEGAL_MAJ', null); } }, 'Changer la date de mise à jour'));
    if (k === 'CASA_LEGAL_MAJ') return E('div', { class: 'cba-row', style: 'margin:-.4rem 0 1rem' },
      E('button', { type: 'button', class: 'cba-btn', onclick: function () { editSection('CASA_LEGAL', null); } }, '← Pages légales'));
    return null;
  }
  function editSection(k, idx) {
    if (S.dirty && S.key !== k && !confirm('Des modifications ne sont pas enregistrées (elles restent en brouillon). Changer de section ?')) return;
    if (S.tab !== 'content') { S.tab = 'content'; }
    S.key = k; S.work = withFields(k, clone(window[k])); S.dirty = false; S.openCards = {}; S.art = null;
    if (idx != null) S.openCards[k + '[' + idx + ']'] = true;
    S.gzSel = k === 'CASA_GAZETTE' ? idx : null;
    render(); var b = root && root.querySelector('.cba-body'); if (b) b.scrollTop = 0;
  }
  // Depuis « Ton match » (js/ton-match.js) : une page préparée arrive en brouillon dans le chemin de fer.
  // La Gazette garde ses 31 pages : quand les pages intérieures sont toutes prises, on choisit celle à remplacer.
  function ajouterPageGazette(page) {
    if (!page || typeof page !== 'object') return false;
    if (!S.open) open();
    if (!S.open) return false;
    if (S.key !== 'CASA_GAZETTE') editSection('CASA_GAZETTE', null);
    if (S.key !== 'CASA_GAZETTE' || !Array.isArray(S.work)) return false;
    var arr = S.work, m = gzModel(page.kind), p = Object.assign(clone(Object.assign({ id: '' }, m[3])), clone(page)), at;
    p.id = '';
    if (arr.length < GZ_INNER) at = arr.length;
    else {
      var rep = prompt('Les ' + GZ_INNER + ' pages intérieures sont prises (la Gazette garde ' + GZ_PAGES + ' pages).\nNuméro de la page à remplacer par « ' + (p.title || 'Ton match') + ' » (de 3 à ' + GZ_PAGES + ') :', '');
      if (rep == null) return false;
      var n = parseInt(rep, 10);
      if (!(n >= 3 && n <= GZ_PAGES)) { alert('Numéro de page invalide : rien n’a été changé.'); return false; }
      var old = arr[n - 3];
      if (old && old.title && !confirm('Remplacer la page ' + n + ' « ' + old.title + ' » ? Elle sera supprimée quand vous publierez.')) return false;
      at = n - 3;
    }
    if (at < arr.length) arr[at] = p; else arr.push(p);
    S.gzSel = at; mark(); render();
    var b = root && root.querySelector('#cba-gzpage'); if (b) b.scrollIntoView({ block: 'start' });
    toast('Page ' + (at + 3) + ' ajoutée en brouillon : relisez-la, puis publiez');
    return true;
  }
  // Depuis la liseuse : page 1-2 → la Une, page 3+ → la page intérieure correspondante
  function editGazette(pageIdx) {
    var go = function () {
      if (pageIdx < 2) { editSection('CASA_GAZETTE_NUMERO', null); return; }
      var n = pageIdx - 2, arr = Array.isArray(window.CASA_GAZETTE) ? window.CASA_GAZETTE : [], seen = -1, raw = null;
      for (var i = 0; i < arr.length; i++) { if (arr[i] && arr[i].title) { seen++; if (seen === n) { raw = i; break; } } }
      editSection('CASA_GAZETTE', raw);
    };
    if (!S.open) { open(); setTimeout(go, 0); } else go();
  }

  // ---------- Aperçu sur le site, avant publication ----------
  var PV = null, pvBar = null;
  var VIEW_OF = { CASA_BIENVENUE: 'home', CASA_ARTICLES: 'news', CASA_CLUBS: 'clubs', CASA_HANDISPORT: 'handisport', CASA_JOUEURS: 'players', CASA_PARTENAIRES: 'partners', CASA_ABONNEMENTS: 'offers', CASA_OFFRES_PRO: 'work', CASA_TARIFS: 'partners', CASA_CLUBHOUSE: 'clubhouse', CASA_ENTRAINEMENTS: 'account', CASA_REGLEMENTS: 'disciplines', CASA_STADES: 'app', CASA_GAZETTE_NUMERO: 'gazette', CASA_GAZETTE: 'gazette', CASA_LIEUX: 'home', CASA_BOUTIQUE: 'shop', CASA_PRODUITS: 'shop', CASA_VIDEOS: 'videos', CASA_CHAINES: 'videos', CASA_PODCAST: 'podcast', CASA_TROPHEES: 'trophees', CASA_LIVRES_AUDIO: 'podcast', CASA_BIBLIOTHEQUE: 'bibliotheque', CASA_QUIZ: 'jeux', CASA_DEVINE_LOGOS: 'jeux', CASA_RECOMPENSES: 'jeux', CASA_CULTURE: 'culture', CASA_FONDS: 'home', CASA_APROPOS: 'about', CASA_FEUILLE: 'about', CASA_VISITES: 'about', CASA_LEGAL: 'legal', CASA_LEGAL_MAJ: 'legal', CASA_SPORT: 'live', CASA_RETOUCHES: 'home', CASA_RESEAUX: 'home', CASA_ENCARTS: 'news' };
  function openCardIdx(k) { if (k === 'CASA_GAZETTE' && S.gzSel != null) return S.gzSel; var m = null; Object.keys(S.openCards || {}).forEach(function (p) { var r = p.match(new RegExp('^' + k + '\\[(\\d+)\\]$')); if (r && S.openCards[p]) m = Number(r[1]); }); return m; }
  // o (facultatif) : { extras: { CLE: valeur } montrées en même temps, view, extra (page à ouvrir), onPublish }
  function startPreview(k, value, o) {
    var site = window.CasaSite; if (!site || PV) return;
    o = o || {};
    var v = clone(value), view = o.view || VIEW_OF[k] || 'home', extra = o.extra || {};
    if (k === 'CASA_ARTICLES' && Array.isArray(v) && S.art != null && v[S.art]) { if (!v[S.art].id) v[S.art].id = 'apercu-article'; if (!v[S.art].title) v[S.art].title = 'Article sans titre'; view = 'article'; extra = { articleId: v[S.art].id }; }
    PV = { key: k, orig: window[k], val: clone(value), extras: {}, onPublish: o.onPublish || null };
    Object.keys(o.extras || {}).forEach(function (x) { PV.extras[x] = window[x]; window[x] = clone(o.extras[x]); });
    window[k] = v; window.CASA_APERCU = true;
    try { site.refreshContent(); } catch (e) {}
    root.style.display = 'none'; document.documentElement.style.overflow = '';
    pvBar = E('div', { class: 'cba-pvbar', role: 'region', 'aria-label': 'Aperçu avant publication', translate: 'no' },
      E('span', {}, E('strong', {}, 'Aperçu'), ' · rien n’est encore publié'),
      E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { endPreview(false); } }, '← Revenir à l’édition'),
      E('button', { type: 'button', class: 'cba-btn sm pri', onclick: function () { endPreview(true); } }, 'Publier'));
    document.body.appendChild(pvBar);
    try {
      if (view === 'gazette') {
        var page = 0;
        if (k === 'CASA_GAZETTE') { var i = openCardIdx(k), arr = Array.isArray(v) ? v : [], n = 0; if (i == null) i = 0; for (var j = 0; j < i && j < arr.length; j++) if (arr[j] && arr[j].title) n++; page = (arr[i] && arr[i].title) ? n + 2 : (arr.some(function (x) { return x && x.title; }) ? 2 : 1); }
        site.setState({ readerOpen: true, page: page });
      } else site.go(view, extra);
    } catch (e) {}
    try { window.scrollTo(0, 0); } catch (e) {}
  }
  function endPreview(publish) {
    if (!PV) return; var site = window.CasaSite, k = PV.key, val = PV.val, onPub = PV.onPublish;
    window[k] = PV.orig; window.CASA_APERCU = false;
    Object.keys(PV.extras || {}).forEach(function (x) { window[x] = PV.extras[x]; });
    if (pvBar) pvBar.remove(); pvBar = null;
    PV = null;
    try { site.setState({ readerOpen: false }); site.refreshContent(); } catch (e) {}
    if (root) root.style.display = ''; document.documentElement.style.overflow = 'hidden';
    if (!terrainSeul()) { try { history.replaceState(null, '', '#/admin'); } catch (e) {} }
    pushed = false; render();
    if (publish && onPub) { onPub(); return; }
    if (publish) { if (k === 'CASA_SPORT') { S.sp = val; spSave(); } else if (S.key === k) { S.work = val; S.dirty = true; save(); } }
  }

  function viewEditor() {
    var sec = secOf(S.key), edited = (A.editedKeys ? A.editedKeys() : []).indexOf(S.key) >= 0;
    var ed = E('div', { class: 'cba-ed' });
    var v = S.work;
    if (S.key === 'CASA_ARTICLES' && Array.isArray(v)) add(ed, S.art != null ? viewArticleEditor() : viewArticleList());
    else if (S.key === 'CASA_GAZETTE' && Array.isArray(v)) add(ed, viewGazette());
    else if (S.key === 'CASA_FONDS' && v && typeof v === 'object') add(ed, viewFonds());
    else if (S.key === 'CASA_RETOUCHES' && v && typeof v === 'object') add(ed, viewRetouches());
    else if (S.key === 'CASA_VIDEOS' && Array.isArray(v)) add(ed, viewVideos());
    else if (Array.isArray(v) || (v && typeof v === 'object')) add(ed, field({ v: v }, 'v', S.key, S.key, true));
    else add(ed, field(S, 'work', S.key, S.key, true));
    return [actionBar({
        back: function () { if (S.dirty && !confirm('Abandonner les modifications non enregistrées ?')) return; S.key = null; S.work = null; S.dirty = false; render(); },
        title: sec.label,
        preview: function () { startPreview(S.key, S.work); },
        draft: function () { toast(draftPut(S.key, S.work) ? 'Brouillon enregistré sur cet appareil (non publié)' : 'Brouillon impossible : stockage du navigateur indisponible', !draftGet(S.key)); },
        save: save,
        cancel: function () { if ((S.dirty || draftGet(S.key)) && !confirm('Abandonner les modifications et supprimer le brouillon ?')) return; draftDel(S.key); S.work = withFields(S.key, clone(window[S.key])); S.dirty = false; render(); },
        reset: edited ? function () {
          if (!confirm('Revenir à la version du fichier (contenus/ du dépôt) pour « ' + sec.label + ' » ? Les modifications faites ici seront effacées.')) return;
          A.resetContent(S.key).then(function () { S.work = withFields(S.key, clone(window[S.key])); S.dirty = false; render(); toast('Version d’origine rétablie'); }, err);
        } : null }),
      howTo(sec.desc),
      draftNote(S.key, function (v) { S.work = withFields(S.key, v); }),
      gazetteLinks(S.key),
      S.key === 'CASA_CLUBS' && Array.isArray(v) ? viewClubsAlign() : null,
      ed];
  }
  // ---------- Clubs : comparer l'admin avec la rubrique Clubs (js/clubs-alignement.js) ----------
  // Ajoute à l'admin les clubs visibles dans la rubrique (import des résultats, fédérations) et supprime les doublons
  // en gardant la fiche d'origine. Aperçu ligne par ligne, rien ne change avant « Appliquer et publier ».
  var ALIGN_ACT = { ajouter: 'Ajouter à l’admin', doublon: 'Doublon : supprimer (garder la fiche…)', supprimer: 'Supprimer de la rubrique' };
  function viewClubsAlign() {
    var CA = window.CasaClubsAlign; if (!CA) return null;
    var st = S.align;
    if (!st) {
      var a = CA.analyser(S.work, window.CASA_SPORT, window.CASA_SPORT_AUTO), n = a.lignes.length;
      var nAdm = (S.work || []).filter(function (c) { return c && c.id && c.name && !c.masquer; }).length;
      return E('div', { class: 'cba-note', style: 'font-style:normal;font-family:inherit;font-size:15px' },
        E('strong', {}, !n ? 'Tous les clubs de la rubrique sont dans cette liste. ' : CA.seulementAdmin(S.work) ? n + ' club(s) ajouté(s) automatiquement sont cachés de la rubrique (pas dans cette liste). ' : n + ' club(s) de la rubrique Clubs ne sont pas dans cette liste. '),
        'L’admin en contient ' + nAdm + '. ' + (n ? 'Les autres viennent de l’import des résultats ou des sites des fédérations.' : ''),
        E('div', { class: 'cba-row', style: 'margin-top:.6rem' },
          E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { S.align = { lignes: a.lignes, filtre: 'tout', seul: CA.seulementAdmin(S.work) }; render(); } }, n ? 'Comparer avec la rubrique Clubs' : 'Réglages de la rubrique Clubs')),
        CA.seulementAdmin(S.work) ? E('small', { style: 'display:block;margin-top:.4rem' }, 'Réglage actif : la rubrique n’affiche que les clubs de cette liste.') : null);
    }
    var L = st.lignes, compte = { ajouter: 0, doublon: 0, supprimer: 0 };
    L.forEach(function (l) { compte[l.action]++; });
    function gardables(l) {
      var out = (S.work || []).filter(function (c) { return c && c.id && c.name && !c.masquer && (!c.sport || c.sport === l.sport || c.sport === 'Multisport'); }).map(function (c) { return { id: c.id, name: c.name + ' (admin)' }; });
      L.forEach(function (x) { if (x !== l && x.action === 'ajouter' && x.sport === l.sport) out.push({ id: x.id, name: x.nom + ' (ajouté)' }); });
      return out.sort(function (a, b) { return a.name.localeCompare(b.name, 'fr'); });
    }
    function ligne(l) {
      var g = l.action === 'doublon' ? gardables(l) : [];
      if (l.action === 'doublon' && !g.some(function (x) { return x.id === l.vers; })) l.vers = g[0] ? g[0].id : '';
      return E('div', { class: 'cba-align-l is-' + l.action },
        E('div', { class: 'cba-align-n' },
          E('input', { class: 'cba-in', value: l.nom, 'aria-label': 'Nom du club', disabled: l.action !== 'ajouter' || null, oninput: function (e) { l.nom = e.target.value; } }),
          E('small', {}, l.sport + ' · ' + l.origine + (l.nom !== l.name ? ' · lu : « ' + l.name + ' »' : '') + (l.raison ? ' · ' + l.raison : ''))),
        E('div', { class: 'cba-align-a' },
          E('select', { class: 'cba-in', 'aria-label': 'Que faire de ce club', onchange: function (e) { l.action = e.target.value; if (l.action === 'doublon' && !l.vers) { var gg = gardables(l); l.vers = gg[0] ? gg[0].id : ''; } render(); } },
            Object.keys(ALIGN_ACT).map(function (k) { return E('option', { value: k, selected: l.action === k || null }, ALIGN_ACT[k]); })),
          l.action === 'doublon' ? (g.length ? E('select', { class: 'cba-in', 'aria-label': 'Fiche gardée', onchange: function (e) { l.vers = e.target.value; } },
            g.map(function (x) { return E('option', { value: x.id, selected: x.id === l.vers || null }, 'Garder : ' + x.name); })) : E('small', {}, 'Aucune fiche de ce sport à garder : le club sera supprimé.')) : null));
    }
    var F = st.filtre || 'tout';
    var vis = L.filter(function (l) { return F === 'tout' || l.action === F; });
    var onglets = [['tout', 'Tout (' + L.length + ')'], ['ajouter', 'À ajouter (' + compte.ajouter + ')'], ['doublon', 'Doublons (' + compte.doublon + ')'], ['supprimer', 'À supprimer (' + compte.supprimer + ')']];
    var parSport = {}; vis.forEach(function (l) { (parSport[l.sport] = parSport[l.sport] || []).push(l); });
    return E('section', { class: 'cba-align' },
      E('h3', {}, 'Comparer avec la rubrique Clubs'),
      E('p', { class: 'cba-sub' }, 'Vérifiez chaque ligne : « Ajouter » crée la fiche dans l’admin (vous la compléterez ensuite) ; « Doublon » supprime ce club de la rubrique et garde la fiche choisie (ses matchs y sont reliés) ; « Supprimer de la rubrique » retire le club (nom mal lu, club hors de votre zone…). Rien ne change avant « Appliquer et publier ».'),
      E('div', { class: 'cba-row', role: 'tablist' }, onglets.map(function (o) { return E('button', { type: 'button', class: 'cba-btn sm' + (F === o[0] ? ' pri' : ''), 'aria-pressed': String(F === o[0]), onclick: function () { st.filtre = o[0]; render(); } }, o[1]); })),
      vis.length ? E('div', { class: 'cba-row', style: 'margin-top:.7rem' },
        E('button', { type: 'button', class: 'cba-btn sm dan', onclick: function () { vis.forEach(function (l) { l.action = l.action === 'doublon' ? 'doublon' : 'supprimer'; }); if (F === 'ajouter') st.filtre = 'supprimer'; render(); } }, 'Tout supprimer (' + vis.filter(function (l) { return l.action !== 'doublon'; }).length + ')'),
        E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { vis.forEach(function (l) { if (l.action === 'supprimer') l.action = 'ajouter'; }); if (F === 'supprimer') st.filtre = 'ajouter'; render(); } }, 'Tout ajouter')) : null,
      E('label', { class: 'cba-align-opt' },
        E('input', { type: 'checkbox', checked: st.seul || null, onchange: function (e) { st.seul = e.target.checked; } }),
        E('span', {}, E('strong', {}, 'La rubrique Clubs n’affiche que les clubs de l’admin. '), 'Les clubs ajoutés plus tard par l’import des résultats ou par les fédérations restent cachés : ils apparaîtront ici, à ajouter si vous le souhaitez.')),
      Object.keys(parSport).sort(function (a, b) { return a.localeCompare(b, 'fr'); }).map(function (sp) {
        return E('details', { class: 'cba-align-s', open: (Object.keys(parSport).length < 3 || parSport[sp].length < 15) || null }, E('summary', {}, sp + ' · ' + parSport[sp].length), parSport[sp].map(ligne));
      }),
      vis.length ? null : E('p', { class: 'cba-sub' }, 'Aucun club dans ce filtre.'),
      E('div', { class: 'cba-row', style: 'margin-top:1rem' },
        E('button', { type: 'button', class: 'cba-btn pri', disabled: S.busy || null, onclick: function () { appliquerAlign(); } }, 'Appliquer et publier'),
        E('button', { type: 'button', class: 'cba-btn', onclick: function () { S.align = null; render(); } }, 'Fermer sans rien changer')));
  }
  function appliquerAlign() {
    var CA = window.CasaClubsAlign, st = S.align; if (!CA || !st) return;
    var c = { ajouter: 0, doublon: 0, supprimer: 0 }; st.lignes.forEach(function (l) { c[l.action]++; });
    var vide = st.lignes.find(function (l) { return l.action === 'ajouter' && !String(l.nom || '').trim(); });
    if (vide) { toast('Un club à ajouter n’a pas de nom', true); return; }
    if (!confirm('Ajouter ' + c.ajouter + ' club(s) à l’admin, supprimer ' + c.doublon + ' doublon(s) et ' + c.supprimer + ' autre(s) club(s)' + (st.seul ? ', et n’afficher que les clubs de l’admin dans la rubrique' : '') + ', puis publier ?')) return;
    var r = CA.appliquer(S.work, window.CASA_SPORT, st.lignes, TEMPLATES.CASA_CLUBS, { seulementAdmin: !!st.seul });
    S.work = withFields('CASA_CLUBS', r.admin); S.align = null; S.dirty = true;
    var fin = function () { save(); };
    if (r.sportChange && r.sport) {
      S.busy = true; render();
      A.saveContent('CASA_SPORT', r.sport).then(function () { S.busy = false; fin(); }, function (e) { S.busy = false; render(); err(e); });
    } else fin();
  }
  // ---------- Retouches : liste lisible des textes et images changés sur le site ----------
  var PAGE_NOMS = { home: 'Accueil', news: 'Actualités', article: 'Article', live: 'Le Terrain', videos: 'Vidéos', clubs: 'Clubs', players: 'Joueurs', shop: 'Boutique', offers: 'Abonnements', clubhouse: 'Club House', culture: 'Les Échappées', meteo: 'Météo', partners: 'Partenaires', about: 'À propos', contact: 'Contact', legal: 'Mentions légales', app: 'Application', disciplines: 'Disciplines', handisport: 'Handisport', account: 'Mon espace' };
  function viewRetouches() {
    var v = S.work; v.textes = Array.isArray(v.textes) ? v.textes : []; v.images = Array.isArray(v.images) ? v.images : [];
    var where = function (r) { var pg = !r.page || r.page === '*' ? 'Tout le site' : (PAGE_NOMS[r.page] || r.page); return pg + (r.n != null && r.n !== '' ? ' · cet emplacement seulement' : ''); };
    var del = function (list, i) { if (!confirm('Supprimer cette retouche ? Le site reprendra le texte ou l’image d’origine.')) return; list.splice(i, 1); mark(); render(); };
    var texts = v.textes.map(function (r, i) {
      var ta = E('textarea', { class: 'cba-in', rows: '2', value: r.apres || '', oninput: function (e) { r.apres = e.target.value; mark(); } });
      return E('div', { class: 'cba-card', style: 'margin:.5rem 0' },
        E('div', { class: 'cba-row', style: 'justify-content:space-between' }, E('span', { class: 'cba-tag' }, where(r)), E('button', { type: 'button', class: 'cba-btn sm dan', onclick: function () { del(v.textes, i); } }, 'Supprimer')),
        E('div', { class: 'cba-lbl' }, 'Texte d’origine'), E('p', { style: 'margin:.2rem 0 .4rem;color:var(--muted);text-decoration:line-through' }, r.avant || ''),
        E('div', { class: 'cba-lbl' }, 'Remplacé par'), ta,
        E('div', { class: 'cba-lbl' }, 'En anglais (facultatif)'), E('input', { class: 'cba-in', value: r.apresEn || '', oninput: function (e) { r.apresEn = e.target.value; mark(); } }));
    });
    var imgs = v.images.map(function (r, i) {
      var th = function (src, cap) { return E('figure', { style: 'margin:0;text-align:center' }, E('img', { src: src || null, alt: '', style: 'width:150px;height:100px;object-fit:cover;background:#ddd;display:block' }), E('figcaption', { style: 'font-size:12px;color:var(--muted)' }, cap)); };
      var taille = ({ plein: 'Pleine largeur', fond: 'Pleine largeur, image entière', entiere: 'Image entière' }[r.taille] || 'Taille prévue par la page') + (r.video ? ' · vidéo en arrière-plan' : '');
      return E('div', { class: 'cba-card', style: 'margin:.5rem 0' },
        E('div', { class: 'cba-row', style: 'justify-content:space-between' }, E('span', { class: 'cba-tag' }, where(r)), E('span', { class: 'cba-row' },
          r.source ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { r.apres = r.source; delete r.source; mark(); render(); } }, 'Revenir à la photo non rognée') : null,
          E('button', { type: 'button', class: 'cba-btn sm dan', onclick: function () { del(v.images, i); } }, 'Supprimer'))),
        E('div', { class: 'cba-row', style: 'align-items:center;gap:1rem;margin-top:.5rem' }, th(r.avant, 'Origine'), E('span', { style: 'font-size:1.6rem' }, '→'), th(r.apres || r.avant, r.apres ? 'Nouvelle image' : 'Même image, recadrée'),
          E('span', { style: 'font-size:13px;color:var(--muted)' }, taille + (r.z && r.z !== 1 ? ' · zoom ' + r.z : ''))));
    });
    v.places = Array.isArray(v.places) ? v.places : [];
    v.liens = Array.isArray(v.liens) ? v.liens : [];
    var liens = v.liens.map(function (r, i) {
      var to = /^view:/.test(r.vers || '') ? 'page ' + (PAGE_NOMS[r.vers.slice(5)] || r.vers.slice(5)) : r.vers;
      return E('div', { class: 'cba-card', style: 'margin:.5rem 0' },
        E('div', { class: 'cba-row', style: 'justify-content:space-between' }, E('span', { class: 'cba-tag' }, where(r)),
          E('button', { type: 'button', class: 'cba-btn sm dan', onclick: function () { if (!confirm('Rendre à ce bouton sa destination d’origine ?')) return; v.liens.splice(i, 1); mark(); render(); } }, 'Destination d’origine')),
        E('p', { style: 'margin:.3rem 0 0;font-size:13px;color:var(--muted)' }, 'Mène vers ' + to + (r.cls ? ' · ' + r.cls.split(' ')[0] : '')));
    });
    var places = v.places.map(function (r, i) {
      return E('div', { class: 'cba-card', style: 'margin:.5rem 0' },
        E('div', { class: 'cba-row', style: 'justify-content:space-between' }, E('span', { class: 'cba-tag' }, where(r) + ' · ' + (r.ecran === 'mob' ? 'téléphone' : 'ordinateur')),
          E('button', { type: 'button', class: 'cba-btn sm dan', onclick: function () { if (!confirm('Remettre cet élément à sa place d’origine ?')) return; v.places.splice(i, 1); mark(); render(); } }, 'Remettre à sa place')),
        E('p', { style: 'margin:.3rem 0 0;font-size:13px;color:var(--muted)' }, 'Décalé de ' + (r.dx || 0) + ' px horizontalement et ' + (r.dy || 0) + ' px verticalement' + (r.cls ? ' · ' + r.cls.split(' ')[0] : '')));
    });
    v.polices = Array.isArray(v.polices) ? v.polices : [];
    var polices = v.polices.map(function (r, i) {
      var d = [r.police, r.graisse ? 'graisse ' + r.graisse : '', r.italique === true ? 'italique' : r.italique === false ? 'droit' : '', r.casse === 'maj' ? 'capitales' : r.casse === 'normal' ? 'minuscules' : '', r.taille ? r.taille + ' %' : '', r.couleur ? 'texte ' + r.couleur : '', r.fond ? 'fond ' + (r.fond === 'aucun' ? 'transparent' : r.fond) : '', r.cache ? 'MASQUÉ' : ''].filter(Boolean).join(' · ');
      return E('div', { class: 'cba-card', style: 'margin:.5rem 0' },
        E('div', { class: 'cba-row', style: 'justify-content:space-between' }, E('span', { class: 'cba-tag' }, where(r)),
          E('button', { type: 'button', class: 'cba-btn sm dan', onclick: function () { if (!confirm('Rendre à cet élément sa police, ses couleurs et sa visibilité d’origine ?')) return; v.polices.splice(i, 1); mark(); render(); } }, 'Revenir à l’origine')),
        E('p', { style: 'margin:.3rem 0 0;font-size:13px;color:var(--muted)' }, (d || 'Réglage vide') + (r.cls ? ' · ' + r.cls.split(' ')[0] : '')));
    });
    return E('div', {},
      E('h3', { style: 'margin:1rem 0 .3rem' }, 'Textes (' + texts.length + ')'), texts.length ? texts : E('p', { class: 'cba-sub' }, 'Aucun texte retouché.'),
      E('h3', { style: 'margin:1.2rem 0 .3rem' }, 'Images (' + imgs.length + ')'), imgs.length ? imgs : E('p', { class: 'cba-sub' }, 'Aucune image retouchée.'),
      E('h3', { style: 'margin:1.2rem 0 .3rem' }, 'Éléments déplacés (' + places.length + ')'), places.length ? places : E('p', { class: 'cba-sub' }, 'Aucun élément déplacé.'),
      E('h3', { style: 'margin:1.2rem 0 .3rem' }, 'Polices, couleurs et éléments masqués (' + polices.length + ')'), polices.length ? polices : E('p', { class: 'cba-sub' }, 'Aucun changement.'),
      E('h3', { style: 'margin:1.2rem 0 .3rem' }, 'Liens modifiés (' + liens.length + ')'), liens.length ? liens : E('p', { class: 'cba-sub' }, 'Aucun lien modifié.'));
  }
  // ---------- Fonds de page : une image par page, avec son cadrage ----------
  var FOND_PAGES = [['accueil', 'Accueil'], ['actualites', 'Actualités et articles'], ['direct', 'Direct'], ['videos', 'Vidéos'], ['disciplines', 'Fiche d’une discipline'], ['clubs', 'Clubs et carte'], ['joueurs', 'Joueurs'], ['boutique', 'Boutique'], ['abonnements', 'Abonnements'], ['compte', 'Mon espace'], ['quotidien', 'Le quotidien (abonnés)'], ['clubhouse', 'Club House'], ['culture', 'Les Échappées'], ['meteo', 'Météo'], ['partenaires', 'Partenaires'], ['apropos', 'À propos'], ['contact', 'Contact'], ['mentions', 'Mentions légales'], ['application', 'Application'], ['redaction', 'Rédaction']];
  var FOND_POS = [['center 15%', 'Montrer le haut'], ['center 30%', 'Le tiers haut'], ['center 35%', 'Un peu au-dessus du centre'], ['center 40%', 'Juste au-dessus du centre'], ['center', 'Centre'], ['center 45%', 'Presque au centre'], ['center 65%', 'Un peu en dessous du centre'], ['center 85%', 'Montrer le bas']];
  function viewFonds() {
    var v = S.work; if (!v.pages || typeof v.pages !== 'object') v.pages = {};
    var mode = ['aucun', 'photo', 'lieux'].indexOf(v.modeParDefaut) >= 0 ? v.modeParDefaut : 'aucun';
    var modeSel = E('select', { class: 'cba-in', onchange: function (e) { v.modeParDefaut = e.target.value; mark(); render(); } },
      [['photo', 'Photos : les images choisies ci-dessous'], ['aucun', 'Fond uni (blanc ou noir), sans image'], ['lieux', 'Illustrations des lieux de légende']].map(function (o) { return E('option', { value: o[0], selected: o[0] === mode || null }, o[1]); }));
    // Couleur : photos en noir et blanc ou en couleur, et teinte de fond (tout le site, ou page par page)
    var hexOk = function (c) { return typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c); };
    var tonCur = ['maree', 'nb', 'couleur'].indexOf(v.photos) >= 0 ? v.photos : (v.photosEnCouleur === true ? 'couleur' : 'maree');
    var couleurSel = E('select', { class: 'cba-in', onchange: function (e) { v.photos = e.target.value; v.photosEnCouleur = e.target.value === 'couleur'; mark(); } },
      [['maree', 'Marée, le bleu de la rade (signature Casa Besports)'], ['nb', 'En noir et blanc'], ['couleur', 'En couleur']].map(function (o) { return E('option', { value: o[0], selected: o[0] === tonCur || null }, o[1]); }));
    function teinteField(get, set, labelNone) {
      var cur = get(); var on = hexOk(cur);
      var inp = E('input', { type: 'color', value: on ? cur : '#1d4e89', style: 'width:52px;height:38px;padding:2px;cursor:pointer' + (on ? '' : ';opacity:.45'), oninput: function (e) { set(e.target.value.toLowerCase()); inp.style.opacity = '1'; chk.checked = false; mark(); } });
      var chk = E('input', { type: 'checkbox', checked: !on || null, onchange: function (e) { if (e.target.checked) { set(''); inp.style.opacity = '.45'; } else { set(inp.value.toLowerCase()); inp.style.opacity = '1'; } mark(); } });
      return E('div', { class: 'cba-row', style: 'align-items:center;gap:.8rem' }, inp, E('label', { style: 'display:flex;gap:.4rem;align-items:center;font-size:14px' }, chk, labelNone));
    }
    var cards = FOND_PAGES.map(function (pg) {
      var id = pg[0], cur = v.pages[id];
      if (!Array.isArray(cur)) { cur = typeof cur === 'string' ? [cur, 'center'] : ['', 'center']; v.pages[id] = cur; }
      var pos = cur[1] || 'center'; var opts = FOND_POS.slice(); if (!opts.some(function (o) { return o[0] === pos; })) opts.unshift([pos, 'Réglage actuel (' + pos + ')']);
      // Une image retirée (case vide) = pas d'image sur la page : l'aperçu reste vide, l'image d'origine n'est plus reprise
      var thumb = E('div', { class: 'cba-fond-prev', style: 'background-image:' + (cur[0] ? 'url("' + String(cur[0]).replace(/"/g, '') + '")' : 'none') + ';background-position:' + pos });
      var sel = E('select', { class: 'cba-in', onchange: function (e) { cur[1] = e.target.value; thumb.style.backgroundPosition = e.target.value; mark(); } }, opts.map(function (o) { return E('option', { value: o[0], selected: o[0] === pos || null }, o[1]); }));
      var pTeinte = teinteField(function () { return cur[2]; }, function (c) { if (c) cur[2] = c; else cur.length = Math.min(cur.length, 2); }, 'Teinte du site');
      return E('div', { class: 'cba-card', style: 'margin:.6rem 0' },
        E('div', { class: 'cba-row', style: 'justify-content:space-between' }, E('strong', {}, pg[1]),
          cur[0] ? null : E('span', { style: 'font-size:13px;color:var(--muted)' }, 'Pas d’image')),
        E('div', { class: 'cba-row', style: 'align-items:flex-start;gap:1rem;margin-top:.4rem' }, thumb,
          E('div', { style: 'flex:1 1 300px;min-width:0' }, imgField(cur, 0, 'orig', function (u) { if (!u) { render(); return; } thumb.style.backgroundImage = 'url("' + String(u).replace(/"/g, '') + '")'; }), E('label', { class: 'cba-lbl' }, 'Partie de la photo à montrer'), sel, E('label', { class: 'cba-lbl' }, 'Couleur de fond de cette page'), pTeinte)));
    });
    return E('div', {},
      E('div', { class: 'cba-card' }, E('label', { class: 'cba-lbl', style: 'margin-top:0' }, 'Ce que voit un nouveau visiteur'), modeSel,
        mode !== 'photo' ? E('p', { class: 'cba-sub', style: 'margin:.5rem 0 0' }, 'Pour que vos images de fond s’affichent pour tout le monde, choisissez « Photos ». Chaque visiteur peut ensuite changer dans Mon espace › Apparence.') : null,
        E('label', { class: 'cba-lbl' }, 'Photos de fond'), couleurSel,
        E('label', { class: 'cba-lbl' }, 'Couleur de fond de tout le site'), teinteField(function () { return v.teinte; }, function (c) { v.teinte = c; }, 'Aucune (blanc ou noir)'),
        E('p', { class: 'cba-sub', style: 'margin:.5rem 0 0' }, 'La couleur teinte le fond uni et les photos de fond. Une page peut avoir sa propre couleur (plus bas). Chaque abonné peut aussi choisir la sienne.')),
      E('p', { class: 'cba-sub' }, 'Une image par page. Envoyez une photo, prenez-la dans la bibliothèque, puis choisissez la partie à montrer. « Retirer » enlève l’image de la page (fond uni à la place).'),
      cards);
  }
  // Champ générique : parent[k]
  function field(parent, k, label, path, top) {
    var v = parent[k];
    // Partenaires : les clubs accompagnés se cochent dans la liste des clubs (« principal » est réglé dans la même liste)
    if (S.key === 'CASA_PARTENAIRES' && k === 'clubs' && !top) return clubsAccompagnesField(parent);
    if (S.key === 'CASA_PARTENAIRES' && k === 'principal' && !top) return null;
    // Boutique : toutes les photos du vêtement (face, dos, détail, porté…) se gèrent dans un seul bloc
    if (S.key === 'CASA_PRODUITS' && !top && parent && !Array.isArray(parent)) {
      if (k === 'gallery') return galerieProduit(parent);
      if ((k === 'img' || k === 'imgsByColor' || k === 'views') && 'gallery' in parent) return null;
    }
    if (Array.isArray(v)) return listField(parent, k, label, path, top);
    if (v && typeof v === 'object') {
      var keys = Object.keys(v).filter(function (x) { return x.slice(0, 2) !== '__'; });
      var LB = (S.key === 'CASA_ENCARTS' || S.key === 'CASA_GAZETTE') ? Object.assign({}, LABELS, PUB_LABELS, S.key === 'CASA_GAZETTE' ? { img: LABELS.img } : {}) : S.key === 'CASA_BIBLIOTHEQUE' ? Object.assign({}, LABELS, BIB_LABELS) : S.key === 'CASA_RECOMPENSES' ? Object.assign({}, LABELS, REC_LABELS) : S.key === 'CASA_VIDEOS' ? Object.assign({}, LABELS, VIDEO_LABELS) : S.key === 'CASA_CHAINES' ? Object.assign({}, LABELS, CHAINE_LABELS) : S.key === 'CASA_VISITES' ? Object.assign({}, LABELS, VISITE_LABELS) : LABELS;
      var inner = keys.map(function (x) { return field(v, x, LB[x] || x, path + '.' + x); });
      return top ? E('div', {}, inner) : E('fieldset', {}, E('legend', {}, label), inner);
    }
    return prim(parent, k, label);
  }
  // Photos d'un vêtement de la boutique sous plusieurs angles.
  // La 1re photo est la photo principale (vignette de la boutique) : img = 1re photo, gallery = toutes les photos, views = nom de chaque vue.
  // Pièces de l'Atelier (imgsByColor) : la 1re rangée de photos suit la même liste.
  function galerieProduit(parent) {
    var row0 = Array.isArray(parent.imgsByColor) && Array.isArray(parent.imgsByColor[0]) && parent.imgsByColor[0].length ? parent.imgsByColor[0] : null;
    var src = row0 || [parent.img].concat(Array.isArray(parent.gallery) ? parent.gallery : []);
    var vues = Array.isArray(parent.views) ? parent.views : [];
    var list = [];
    src.forEach(function (u, i) { u = String(u || '').trim(); if (u && !list.some(function (x) { return x.u === u; })) list.push({ u: u, v: String((row0 ? vues[i] : vues[list.length]) || '') }); });
    var box = E('div', { class: 'cba-gal' });
    function sync() {
      var us = list.map(function (x) { return x.u; });
      parent.gallery = us.slice(); parent.img = us[0] || '';
      parent.views = list.map(function (x) { return x.v; });
      if (Array.isArray(parent.imgsByColor) && parent.imgsByColor.length) parent.imgsByColor[0] = us.slice();
      mark();
    }
    function bouge(i, d) { var j = i + d; if (j < 0 || j >= list.length) return; var t = list[i]; list[i] = list[j]; list[j] = t; sync(); dessine(); }
    var file = E('input', { type: 'file', accept: 'image/*', multiple: true, style: 'display:none', onchange: function (e) {
      var fs = Array.prototype.slice.call(e.target.files || []); e.target.value = ''; if (!fs.length) return;
      ajout.disabled = true; var fait = 0;
      var suite = function (k) {
        if (k >= fs.length) { ajout.disabled = false; ajout.textContent = '+ Ajouter des photos'; toast(fait + ' photo' + (fait > 1 ? 's' : '') + ' ajoutée' + (fait > 1 ? 's' : '') + ' : pensez à « Enregistrer et publier »'); return; }
        ajout.textContent = 'Envoi ' + (k + 1) + ' / ' + fs.length + '…';
        uploadFile(fs[k]).then(function (u) { list.push({ u: u, v: '' }); fait++; sync(); dessine(); }, err).then(function () { suite(k + 1); });
      };
      suite(0);
    } });
    var ajout = E('button', { type: 'button', class: 'cba-btn sm pri', onclick: function () { file.click(); } }, '+ Ajouter des photos');
    var biblio = E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { pickImage(function (u) { if (u && !list.some(function (x) { return x.u === u; })) { list.push({ u: u, v: '' }); sync(); dessine(); } }); } }, 'Bibliothèque');
    var grille = E('div', { class: 'cba-gal-g' });
    function dessine() {
      grille.textContent = '';
      if (!list.length) { add(grille, E('p', { class: 'cba-sub', style: 'margin:.2rem 0' }, 'Aucune photo : ajoutez la face, le dos, un détail, une photo portée…')); return; }
      list.forEach(function (x, i) {
        add(grille, E('div', { class: 'cba-gal-t' + (i === 0 ? ' is-main' : '') },
          E('div', { class: 'cba-gal-i' }, E('img', { src: x.u, alt: '' }), E('span', {}, i === 0 ? 'Principale' : 'Vue ' + (i + 1))),
          E('input', { class: 'cba-in', value: x.v, placeholder: i === 0 ? 'Face' : ['Dos', 'Détail', 'Porté', 'Côté'][(i - 1) % 4], 'aria-label': 'Nom de la vue ' + (i + 1), oninput: function (e) { x.v = e.target.value.slice(0, 30); sync(); } }),
          E('div', { class: 'cba-row', style: 'gap:.25rem;margin-top:.3rem' },
            E('button', { type: 'button', class: 'cba-btn sm', title: 'Avancer', 'aria-label': 'Avancer la photo ' + (i + 1), disabled: i === 0 || null, onclick: function () { bouge(i, -1); } }, '←'),
            E('button', { type: 'button', class: 'cba-btn sm', title: 'Reculer', 'aria-label': 'Reculer la photo ' + (i + 1), disabled: i === list.length - 1 || null, onclick: function () { bouge(i, 1); } }, '→'),
            i ? E('button', { type: 'button', class: 'cba-btn sm', title: 'En faire la photo principale', onclick: function () { list.unshift(list.splice(i, 1)[0]); sync(); dessine(); } }, '★') : null,
            E('button', { type: 'button', class: 'cba-btn sm dan', title: 'Retirer cette photo', 'aria-label': 'Retirer la photo ' + (i + 1), onclick: function () { list.splice(i, 1); sync(); dessine(); } }, '✕'))));
      });
    }
    dessine();
    return [E('label', { class: 'cba-lbl' }, 'Photos du vêtement (' + list.length + ')'),
      E('p', { class: 'cba-sub', style: 'margin:.1rem 0 .5rem' }, 'Plusieurs angles : face, dos, détail, porté… La 1re photo est la photo principale, celle de la vignette en boutique. Vous pouvez choisir plusieurs photos d’un coup.'),
      box.appendChild(grille) && box, E('div', { class: 'cba-row', style: 'margin-top:.5rem' }, ajout, file, biblio)];
  }
  // Clubs accompagnés par un partenaire : une case par club (« Accompagne ») et « Partenaire principal » du club.
  // Enregistré dans la fiche du partenaire : clubs = [identifiants], principal = [identifiants des clubs dont il est le partenaire principal].
  // Affiché sur la page Partenaires (filtre par club, fiche) et sur la page du club (bandeau « Ils soutiennent le club »).
  function clubsAccompagnesField(parent) {
    if (!Array.isArray(parent.clubs)) parent.clubs = parent.clubs ? String(parent.clubs).split(/[\s,;]+/).filter(Boolean) : [];
    if (!Array.isArray(parent.principal)) parent.principal = parent.principal ? String(parent.principal).split(/[\s,;]+/).filter(Boolean) : [];
    var box = E('div', { class: 'cba-pc' });
    var recherche = E('input', { class: 'cba-in', type: 'search', placeholder: 'Chercher un club (nom, discipline, ville)…', 'aria-label': 'Chercher un club' });
    var compte = E('p', { class: 'cba-sub', style: 'margin:.35rem 0 .2rem' });
    var liste = E('div', { class: 'cba-pc-list' });
    function sansAccent(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
    function maj() {
      var n = parent.clubs.length;
      compte.textContent = n ? n + ' club' + (n > 1 ? 's' : '') + ' accompagné' + (n > 1 ? 's' : '') + (parent.principal.length ? ' · partenaire principal de ' + parent.principal.map(clubName).join(', ') : '') : 'Aucun club coché pour l’instant.';
      // Nombre de clubs compris dans le pack (contenus/tarifs.js › clubsMax : Club 1, Or 3, Platinum sans limite)
      var niv = ((window.CASA_TARIFS && window.CASA_TARIFS.partenaires && window.CASA_TARIFS.partenaires.niveaux) || []).filter(function (x) { return x && x.id === (parent.tier || 'Club'); })[0];
      var max = niv && niv.clubsMax != null ? Number(niv.clubsMax) : ({ Club: 1, Or: 3 })[parent.tier || 'Club'] || 0;
      var pr = (parent.principal || []).length && (parent.tier || 'Club') !== 'Platinum';
      compte.style.color = (max && n > max) || pr ? 'var(--danger, #b3261e)' : '';
      if (max && n > max) compte.textContent += ' · Attention : le pack ' + (parent.tier || 'Club') + ' comprend ' + max + ' club' + (max > 1 ? 's' : '') + '. Passez-le au pack supérieur ou décochez un club.';
      else if (pr) compte.textContent += ' · « Partenaire principal » est compris dans le pack Platinum.';
    }
    function dessine() {
      var q = sansAccent(recherche.value).trim();
      liste.innerHTML = ''; liste.scrollTop = 0;
      var clubs = clubsList().slice().sort(function (a, b) {
        var ca = parent.clubs.indexOf(a.id) >= 0 ? 0 : 1, cb = parent.clubs.indexOf(b.id) >= 0 ? 0 : 1;
        return ca - cb || String(a.name).localeCompare(String(b.name), 'fr');
      });
      var vus = 0;
      clubs.forEach(function (c) {
        if (q && sansAccent([c.name, c.sport, c.city].join(' ')).indexOf(q) < 0) return;
        vus++;
        var on = parent.clubs.indexOf(c.id) >= 0, pr = parent.principal.indexOf(c.id) >= 0;
        var cA = E('input', { type: 'checkbox', checked: on || null, onchange: function (e) {
          var i = parent.clubs.indexOf(c.id);
          if (e.target.checked) { if (i < 0) parent.clubs.push(c.id); }
          else { if (i >= 0) parent.clubs.splice(i, 1); var j = parent.principal.indexOf(c.id); if (j >= 0) parent.principal.splice(j, 1); }
          mark(); maj(); dessine();
        } });
        var cP = E('input', { type: 'checkbox', checked: pr || null, disabled: on ? null : true, onchange: function (e) {
          var j = parent.principal.indexOf(c.id);
          if (e.target.checked) { if (j < 0) parent.principal.push(c.id); } else if (j >= 0) parent.principal.splice(j, 1);
          mark(); maj();
        } });
        liste.appendChild(E('div', { class: 'cba-pc-row' + (on ? ' is-on' : '') },
          E('label', { class: 'cba-pc-club' }, cA, E('span', {}, E('strong', {}, c.name), E('small', {}, [c.sport, c.city].filter(Boolean).join(' · ')))),
          E('label', { class: 'cba-pc-pr', title: 'Son logo est mis en avant sur la page du club' }, cP, 'Partenaire principal')));
      });
      if (!vus) liste.appendChild(E('p', { class: 'cba-sub' }, 'Aucun club ne correspond. Ajoutez d’abord le club dans la section Clubs.'));
    }
    recherche.addEventListener('input', dessine);
    maj(); dessine();
    box.appendChild(E('label', { class: 'cba-lbl' }, 'Clubs accompagnés'));
    box.appendChild(E('p', { class: 'cba-sub', style: 'margin:.1rem 0 .5rem' }, 'Cochez les clubs que ce partenaire soutient. Il apparaît alors sur la page de chaque club (bandeau « Ils soutiennent le club ») et dans le filtre « Voir par club » de la page Partenaires. « Partenaire principal » le place en premier dans ce bandeau.'));
    box.appendChild(recherche); box.appendChild(compte); box.appendChild(liste);
    return box;
  }
  // Admin › Joueurs : proposition d'affiliation à un club enregistré (section Clubs).
  // Un nouveau joueur (sans club) voit des clubs proposés : nom de club déjà tapé, même discipline,
  // clubs qui comptent déjà des joueurs. Recherche dans tous les clubs enregistrés, « Changer » ou « Retirer » ensuite.
  var affOuvert = new WeakMap();
  function affiliationField(parent) {
    var clubs = clubsList().slice().sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'fr'); });
    var v = parent.club || '';
    var actuel = clubs.find(function (c) { return c.id === v; });
    var box = E('div', { class: 'cba-aff' });
    box.appendChild(E('label', { class: 'cba-lbl' }, 'Club d’affiliation'));
    var affilier = function (c) {
      parent.club = c ? c.id : ''; parent.clubLabel = c ? c.name : '';
      if (c && c.sport) parent.sport = c.sport;
      affOuvert.delete(parent); mark(); render();
      if (c) toast('Affilié à ' + c.name + '. Publiez pour l’afficher sur la page du club.');
    };
    var ligne = function (txt, boutons) { return E('div', { class: 'cba-aff-now' }, E('span', {}, txt), E('span', { class: 'cba-aff-act' }, boutons)); };
    var bChanger = function (t) { return E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { affOuvert.set(parent, true); render(); } }, t); };
    if (v && !affOuvert.get(parent)) {
      box.appendChild(ligne(actuel ? [E('strong', {}, actuel.name), E('small', {}, [actuel.sport, actuel.city].filter(Boolean).join(' · '))] : [E('strong', {}, parent.clubLabel || v), E('small', {}, 'Ce club n’est plus dans la section Clubs')],
        [bChanger('Changer de club'), E('button', { type: 'button', class: 'cba-btn sm dan', onclick: function () { if (confirm('Retirer ce joueur de « ' + (actuel ? actuel.name : parent.clubLabel || v) + ' » ?')) affilier(null); } }, 'Retirer')]));
      return box;
    }
    if (!v && String(parent.clubLabel || '').trim() && !affOuvert.get(parent)) {
      box.appendChild(ligne([E('strong', {}, 'Sans club enregistré'), E('small', {}, '« ' + parent.clubLabel + ' » affiché sur sa fiche')], [bChanger('Proposer un club')]));
      return box;
    }
    // Les clubs proposés
    var mots = function (t) { return sansAccent(t).split(/[^a-z0-9]+/).filter(function (m) { return m.length > 2 && ['club', 'football', 'sport', 'sports', 'les', 'des', 'association'].indexOf(m) < 0; }); };
    var tape = mots(parent.clubLabel), sport = sansAccent(parent.sport).trim();
    var joueurs = S.key === 'CASA_JOUEURS' && Array.isArray(S.work) ? S.work : (window.CASA_JOUEURS || []);
    var effectif = {};
    joueurs.forEach(function (j) { if (j && j.club && j !== parent) effectif[j.club] = (effectif[j.club] || 0) + 1; });
    var props = clubs.map(function (c) {
      var nomC = mots([c.name, c.city].join(' ')), proche = tape.filter(function (m) { return nomC.indexOf(m) >= 0; }).length;
      var memeSport = sport && sansAccent(c.sport).trim() === sport, n = effectif[c.id] || 0;
      var raison = proche ? 'Nom proche de « ' + parent.clubLabel + ' »' : memeSport ? 'Même discipline : ' + c.sport : n ? n + ' joueur' + (n > 1 ? 's' : '') + ' déjà affilié' + (n > 1 ? 's' : '') : '';
      return { c: c, score: proche * 10 + (memeSport ? 3 : 0) + Math.min(n, 6) * 0.4, raison: raison };
    }).filter(function (x) { return x.score > 0; }).sort(function (a, b) { return b.score - a.score || String(a.c.name).localeCompare(String(b.c.name), 'fr'); }).slice(0, 4);
    var carte = E('div', { class: 'cba-aff-prop' });
    carte.appendChild(E('p', { class: 'cba-aff-t' }, v ? 'Changer de club' : 'Proposition d’affiliation'));
    carte.appendChild(E('p', { class: 'cba-sub', style: 'margin:.1rem 0 .6rem' }, clubs.length
      ? (v ? 'Choisissez le nouveau club de ce joueur parmi les clubs enregistrés.' : 'Ce joueur n’est rattaché à aucun club. Choisissez un club enregistré : sa fiche apparaîtra sur la page du club et la discipline se remplit seule.')
      : 'Aucun club enregistré pour le moment. Ajoutez d’abord le club dans la section Clubs.'));
    if (props.length) carte.appendChild(E('div', { class: 'cba-aff-sugg' }, props.map(function (x) {
      return E('button', { type: 'button', class: 'cba-aff-club', onclick: function () { affilier(x.c); } },
        E('strong', {}, x.c.name), E('small', {}, x.raison || [x.c.sport, x.c.city].filter(Boolean).join(' · ')), E('span', { class: 'cba-aff-go' }, 'Affilier'));
    })));
    if (clubs.length) {
      var q = E('input', { class: 'cba-in', type: 'search', placeholder: 'Chercher un club enregistré (nom, discipline, ville)', 'aria-label': 'Chercher un club enregistré' });
      var liste = E('div', { class: 'cba-pc-list', style: 'max-height:240px' });
      var dessine = function () {
        var t = sansAccent(q.value).trim(); liste.innerHTML = ''; var vus = 0;
        clubs.forEach(function (c) {
          if (c.id === v || (t && sansAccent([c.name, c.sport, c.city].join(' ')).indexOf(t) < 0)) return;
          vus++;
          liste.appendChild(E('div', { class: 'cba-pc-row' },
            E('span', { class: 'cba-pc-club' }, E('span', {}, E('strong', {}, c.name), E('small', {}, [c.sport, c.city].filter(Boolean).join(' · ')))),
            E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { affilier(c); } }, 'Affilier')));
        });
        if (!vus) liste.appendChild(E('p', { class: 'cba-sub', style: 'padding:.6rem .7rem;margin:0' }, 'Aucun club ne correspond. Ajoutez-le d’abord dans la section Clubs.'));
      };
      q.addEventListener('input', dessine); dessine();
      carte.appendChild(E('p', { class: 'cba-lbl', style: 'margin-top:.7rem' }, 'Tous les clubs enregistrés (' + clubs.length + ')'));
      carte.appendChild(q); carte.appendChild(liste);
    }
    carte.appendChild(E('div', { class: 'cba-aff-act', style: 'margin-top:.6rem' },
      v ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { affOuvert.delete(parent); render(); } }, 'Garder ' + (actuel ? actuel.name : 'le club actuel'))
        : String(parent.clubLabel || '').trim() ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { affOuvert.delete(parent); render(); } }, 'Fermer')
        : E('span', { class: 'cba-sub', style: 'margin:0' }, 'Sans club (arbitre, joueur libre…) : laissez vide, ou tapez un nom dans « Nom du club affiché ».')));
    box.appendChild(carte);
    return box;
  }
  function prim(parent, k, label) {
    var v = parent[k];
    var lab = E('label', { class: 'cba-lbl' }, label);
    if (S.key === 'CASA_PRODUITS' && k === 'disponibilite') {
      return [lab, E('select', { class: 'cba-in', 'aria-label':'Disponibilité', onchange: function (e) { parent[k] = e.target.value; mark(); } },
        [['disponible','Disponible'], ['rupture','Rupture de stock'], ['commande','Sur commande uniquement']].map(function (o) {
          return E('option', { value:o[0], selected:v === o[0] }, o[1]);
        }))];
    }
    if (S.key === 'CASA_JOUEURS' && k === 'club') return affiliationField(parent);
    if (typeof v === 'boolean') return E('label', { style: 'display:flex;gap:.5rem;align-items:center;margin:.7rem 0;font-weight:700' }, E('input', { type: 'checkbox', checked: v || null, onchange: function (e) { parent[k] = e.target.checked; mark(); } }), label);
    if (typeof v === 'number') return [lab, E('input', { class: 'cba-in', type: 'number', step: 'any', value: String(v), oninput: function (e) { parent[k] = e.target.value === '' ? 0 : Number(e.target.value); mark(); } })];
    var str = v == null ? '' : String(v);
    if (S.key === 'CASA_VISITES' && VISITE_SELECTS[k]) {
      var vo = VISITE_SELECTS[k].slice(); if (str && !vo.some(function (o) { return o[0] === str; })) vo.unshift([str, str]);
      return [lab, E('select', { class: 'cba-in', onchange: function (e) { parent[k] = e.target.value; mark(); } }, vo.map(function (o) { return E('option', { value: o[0], selected: o[0] === str || null }, o[1]); }))];
    }
    if (S.key === 'CASA_GAZETTE' && SELECTS[k]) {
      var opts = SELECTS[k].slice(); if (str && !opts.some(function (o) { return o[0] === str; })) opts.unshift([str, str]);
      var sel = E('select', { class: 'cba-in', onchange: function (e) {
        parent[k] = e.target.value; mark();
        if (k === 'kind') { var tpl = gzModel(e.target.value)[3]; Object.keys(tpl).forEach(function (f) { if (!(f in parent) || (f === 'rubric' && !parent[f])) parent[f] = clone(tpl[f]); }); render(); }
      } }, opts.map(function (o) { return E('option', { value: o[0], selected: o[0] === str || null }, o[1]); }));
      return [lab, sel];
    }
    if ((S.key === 'CASA_LIVRES_AUDIO' && k === 'semaine') || (S.key === 'CASA_PODCAST' && k === 'date')) return [lab, dateField(parent, k)];
    if (S.key === 'CASA_ENCARTS' && ENCART_SELECTS[k]) {
      var eo = ENCART_SELECTS[k].slice(); if (str && !eo.some(function (o) { return o[0] === str; })) eo.unshift([str, str]);
      return [lab, E('select', { class: 'cba-in', onchange: function (e) { parent[k] = e.target.value; mark(); } }, eo.map(function (o) { return E('option', { value: o[0], selected: o[0] === str || null }, o[1]); }))];
    }
    if (S.key === 'CASA_RECOMPENSES' && REC_SELECTS[k]) {
      var ro = REC_SELECTS[k].slice(); if (str && !ro.some(function (o) { return o[0] === str; })) ro.unshift([str, str]);
      return [lab, E('select', { class: 'cba-in', onchange: function (e) { parent[k] = e.target.value; mark(); } }, ro.map(function (o) { return E('option', { value: o[0], selected: o[0] === str || null }, o[1]); }))];
    }
    if (S.key === 'CASA_BIBLIOTHEQUE' && BIB_SELECTS[k]) {
      var bo = BIB_SELECTS[k].slice(); if (str && !bo.some(function (o) { return o[0] === str; })) bo.unshift([str, str]);
      return [lab, E('select', { class: 'cba-in', onchange: function (e) { parent[k] = e.target.value; mark(); } }, bo.map(function (o) { return E('option', { value: o[0], selected: o[0] === str || null }, o[1]); }))];
    }
    if (S.key === 'CASA_BIBLIOTHEQUE' && (k === 'fichier' || k === 'fichierPrive')) return [lab, livreField(parent, k, k === 'fichierPrive')];
    if (k === 'audio') return [lab, audioField(parent, k)];
    if (S.key === 'CASA_VIDEOS' && k === 'format') {
      var fo = [['', 'Automatique (d’après le titre)']].concat((window.CB_VIDEO_FORMATS || []).map(function (f) { return [f.id, f.id]; })); if (str && !fo.some(function (o) { return o[0] === str; })) fo.push([str, str]);
      return [lab, E('select', { class: 'cba-in', onchange: function (e) { parent[k] = e.target.value; mark(); } }, fo.map(function (o) { return E('option', { value: o[0], selected: o[0] === str || null }, o[1]); }))];
    }
    if (S.key === 'CASA_VIDEOS' && k === 'url') return [lab, videoUrlField(parent, k)];
    if ((S.key === 'CASA_PODCAST' || S.key === 'CASA_LIVRES_AUDIO') && (k === 'video' || k === 'fondVideo')) return [lab, audioField(parent, k, 'video')];
    if (S.key === 'CASA_PODCAST' && k === 'fond') return [lab, fondStudioField(parent, k)];
    if (S.key === 'CASA_PODCAST' && k === 'fondPerso') return [lab, imgField(parent, k)];
    if (isImg(k, str)) return [lab, imgField(parent, k)];
    var long = LONG.test(String(k)) || str.length > 70 || str.indexOf('\n') >= 0;
    var inp = long ? E('textarea', { class: 'cba-in', value: str, rows: String(Math.min(18, Math.max(3, Math.ceil(str.length / 90) + (str.match(/\n/g) || []).length))) }) : E('input', { class: 'cba-in', value: str });
    inp.addEventListener('input', function (e) { parent[k] = (v === null && e.target.value === '') ? null : e.target.value; mark(); });
    var mf = miseEnForme(parent, k, inp, str);
    return mf ? [lab, inp, mf] : [lab, inp];
  }
  // Mise en forme automatique (js/mise-en-forme.js) : à la sortie du champ, le texte est remis en ordre
  // (horaires, adresse, téléphone, e-mail, ville, lien, ponctuation). « Garder mon texte d'origine » annule.
  // Pour une fiche déjà enregistrée en désordre, une proposition s'affiche sous le champ avec « Appliquer ».
  var MF_SANS = ['CASA_RETOUCHES', 'CASA_SPORT', 'CASA_FONDS', 'CASA_RESEAUX'];
  function miseEnForme(parent, k, inp, str) {
    var MF = window.CasaMiseEnForme;
    if (!MF || !MF.concerne(k) || MF_SANS.indexOf(S.key) >= 0) return null;
    var boite = E('div', { class: 'cba-mf', style: 'display:none' });
    var garde = null;
    function poser(val) {
      inp.value = val; parent[k] = val; mark();
      if (inp.tagName === 'TEXTAREA') inp.rows = Math.min(18, Math.max(3, Math.ceil(val.length / 90) + (val.match(/\n/g) || []).length));
    }
    function montrer() { boite.style.display = ''; boite.innerHTML = ''; for (var i = 0; i < arguments.length; i++) add(boite, arguments[i]); }
    function cacher() { boite.style.display = 'none'; boite.innerHTML = ''; }
    function apercu(t) { return E('div', { class: 'cba-mf-apercu' }, t); }
    function bouton(txt, fn, pri) { return E('button', { type: 'button', class: 'cba-btn sm' + (pri ? ' pri' : ''), onclick: fn }, txt); }
    inp.addEventListener('change', function () {
      var avant = inp.value;
      if (garde !== null && avant === garde) return;
      garde = null;
      var apres = MF.champ(k, avant);
      if (apres === avant) { cacher(); return; }
      poser(apres);
      if (MF.memeTexte(avant, apres)) { cacher(); return; }
      montrer(E('span', { class: 'cba-mf-t' }, '✦ Texte remis en ordre automatiquement.'),
        bouton('Garder mon texte d’origine', function () {
          garde = avant; poser(avant);
          montrer(E('span', { class: 'cba-mf-t' }, 'Texte d’origine gardé.'), bouton('Remettre en ordre', function () { garde = null; poser(apres); cacher(); }));
        }));
    });
    if (str && MF.special(k)) {
      var prop = MF.champ(k, str);
      if (prop !== str && !MF.memeTexte(str, prop)) {
        montrer(E('span', { class: 'cba-mf-t' }, '✦ Proposition de mise en forme :'), apercu(prop),
          bouton('Appliquer', function () { poser(prop); montrer(E('span', { class: 'cba-mf-t' }, '✦ Mise en forme appliquée.'), bouton('Annuler', function () { poser(str); cacher(); })); }, true),
          bouton('Ignorer', cacher));
      }
    }
    return boite;
  }
  // Date avec calendrier (téléphone et ordinateur) : enregistrée au format 2026-11-30, accepte aussi 30-11-2026 ou 30/11/2026 tapé à la main
  function isoDate(v) {
    var t = String(v == null ? '' : v).trim(), m;
    if ((m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(t))) return m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
    if ((m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/.exec(t))) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
    return '';
  }
  function dateField(parent, k) {
    var iso = isoDate(parent[k]);
    if (iso && iso !== parent[k]) { parent[k] = iso; mark(); }
    var inp = E('input', { class: 'cba-in', type: 'date', value: iso || null, onchange: function (e) { parent[k] = e.target.value || ''; mark(); } });
    return E('div', {}, inp, parent[k] && !iso ? E('p', { class: 'cba-sub', style: 'margin:.3rem 0 0;color:#b3261e' }, 'Date illisible (« ' + parent[k] + ' ») : choisissez-la dans le calendrier.') : null);
  }
  // Photo d'origine d'une photo rognée : gardée à côté du champ (ou sur cet appareil pour les listes simples)
  function origMap() { try { return JSON.parse(localStorage.getItem('cba-orig-photos') || '{}') || {}; } catch (e) { return {}; } }
  function origGet(parent, k) { var o = !Array.isArray(parent) && parent['__orig_' + k]; return o || origMap()[parent[k]] || ''; }
  function origSet(parent, k, cropped, original) {
    if (!Array.isArray(parent)) { if (original) parent['__orig_' + k] = original; else delete parent['__orig_' + k]; }
    if (cropped && original) { try { var m = origMap(); m[cropped] = original; localStorage.setItem('cba-orig-photos', JSON.stringify(m)); } catch (e) {} }
  }
  function imgField(parent, k, ratio, onSet) {
    ratio = ratio || (S.key === 'CASA_ARTICLES' ? '16:9' : null);
    var prev = E('img', { alt: '', src: parent[k] || null });
    var inp = E('input', { class: 'cba-in', value: parent[k] || '', placeholder: 'assets/… ou adresse d’une image envoyée', oninput: function (e) { parent[k] = e.target.value; prev.src = e.target.value; cropBtn.style.display = e.target.value ? '' : 'none'; mark(); } });
    var set = function (url, orig) { parent[k] = url; inp.value = url; prev.src = url; cropBtn.style.display = url ? '' : 'none'; origSet(parent, k, url, orig || ''); backBtn.style.display = origGet(parent, k) ? '' : 'none'; mark(); if (onSet) onSet(url); };
    var busy = function (on, b, label) { b.disabled = on || null; b.textContent = on ? 'Envoi…' : label; };
    var send = function (f, b, label, orig) { busy(true, b, label); return uploadFile(f).then(function (u) { set(u, orig); busy(false, b, label); toast('Photo enregistrée : pensez à « Enregistrer et publier »'); }, function (er) { busy(false, b, label); err(er); }); };
    var file = E('input', { type: 'file', accept: 'image/*', style: 'display:none', onchange: function (e) { var f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return; if (f.type === 'image/gif') { send(f, upBtn, 'Envoyer une photo'); return; } cropImage(f, { file: f, ratio: ratio }).then(function (x) { if (x) send(x, upBtn, 'Envoyer une photo'); }); } });
    var upBtn = E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { file.click(); } }, 'Envoyer une photo');
    var cropBtn = E('button', { type: 'button', class: 'cba-btn sm', style: parent[k] ? '' : 'display:none', onclick: function () { var base = origGet(parent, k) || parent[k]; cropImage(base, { ratio: ratio }).then(function (x) { if (x) send(x, cropBtn, 'Rogner', base); }); } }, 'Rogner');
    var backBtn = E('button', { type: 'button', class: 'cba-btn sm', style: origGet(parent, k) ? '' : 'display:none', title: 'Remet la photo telle qu’elle était avant le rognage', onclick: function () { var o = origGet(parent, k); if (o) { set(o); toast('Photo d’origine remise : pensez à « Enregistrer et publier »'); } } }, 'Revenir à l’original');
    return E('div', { class: 'cba-img' }, prev, E('div', { class: 'grow' }, inp,
      E('div', { class: 'cba-row', style: 'margin-top:.35rem' }, upBtn, file, cropBtn, backBtn,
        E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { pickImage(set); } }, 'Bibliothèque'),
        parent[k] ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { set(''); } }, 'Retirer') : null)));
  }
  // Casa Studio : les 8 ambiances (4 dessinées pour Casa Besports + 4 images ajoutées le 2026-12-12, assets/studio/), avec aperçu
  var STUDIO_FONDS = [['auto', 'Automatique (Studio Session pour une émission, Warm Studio pour une réaction)'], ['gold-edition', 'Gold Edition · noir et or, émissions premium et masterclass'], ['classic-microphone', 'Classic Microphone · noir et blanc, sobre et documentaire'], ['studio-session', 'Studio Session · studio d’enregistrement'], ['warm-studio', 'Warm Studio · chaleureux, interviews et récits'], ['platine-vinyle', 'Platine Vinyle · noir et turquoise, hi-fi'], ['cassette-or', 'Cassette Or · rétro et premium'], ['argentique', 'Argentique · noir et blanc, portraits et récits'], ['studio-couchant', 'Studio Couchant · coucher de soleil, chaleureux']];
  // Galerie des ambiances : les 8 fonds par défaut + « Vos ambiances » (images et vidéos déjà utilisées sur un épisode, réutilisables d'un clic)
  // + boutons pour ajouter tout de suite une image ou une vidéo (convertie si besoin) : elle rejoint la galerie pour les prochains podcasts.
  function vosAmbiances() {
    var vu = {}, out = [];
    [].concat(S.work || [], window.CASA_PODCAST || []).forEach(function (e) {
      if (!e || typeof e !== 'object') return;
      [['img', e.fondPerso], ['video', e.fondVideo]].forEach(function (x) { var u = String(x[1] || '').trim(); if (u && !vu[u]) { vu[u] = 1; out.push({ kind: x[0], url: u }); } });
    });
    return out;
  }
  function fondStudioField(parent, k) {
    var maj = function () { render(); mark(); };
    var choisir = function (o) {
      if (o.kind === 'defaut') { parent[k] = o.id; parent.fondPerso = ''; parent.fondVideo = ''; }
      else if (o.kind === 'img') { parent.fondPerso = o.url; parent.fondVideo = ''; }
      else if (o.kind === 'video') { parent.fondVideo = o.url; }
      maj();
    };
    var actif = function (o) {
      if (o.kind === 'video') return parent.fondVideo === o.url;
      if (o.kind === 'img') return !parent.fondVideo && parent.fondPerso === o.url;
      return !parent.fondVideo && !parent.fondPerso && (parent[k] || 'auto') === o.id;
    };
    var tuile = function (o, label) {
      var on = actif(o), media = o.kind === 'video'
        ? E('video', { src: o.url + '#t=0.5', muted: true, playsinline: true, preload: 'metadata', style: 'width:100%;aspect-ratio:16/9;object-fit:cover;display:block;background:#111' })
        : E('img', { alt: '', loading: 'lazy', src: o.kind === 'defaut' ? 'assets/studio/' + (o.id === 'auto' ? (/mission/i.test(parent.type || '') ? 'studio-session' : 'warm-studio') : o.id) + '-paysage.jpg' : o.url, style: 'width:100%;aspect-ratio:16/9;object-fit:cover;display:block;background:#111' });
      return E('button', { type: 'button', 'aria-pressed': String(on), title: label, onclick: function () { choisir(o); },
        style: 'padding:0;border:2px solid ' + (on ? '#c9a227' : 'transparent') + ';border-radius:6px;overflow:hidden;background:none;cursor:pointer;text-align:left;color:inherit;font:inherit;position:relative' },
        media, o.kind === 'video' ? E('span', { style: 'position:absolute;top:4px;left:4px;background:rgba(0,0,0,.7);color:#fff;font-size:11px;padding:1px 5px;border-radius:3px' }, '▶ vidéo') : null,
        E('span', { style: 'display:block;font-size:12px;padding:.25rem .3rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;' + (on ? 'font-weight:800' : '') }, (on ? '✓ ' : '') + label));
    };
    var grille = function (items) { return E('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:.5rem;margin-top:.35rem' }, items); };
    var defauts = STUDIO_FONDS.map(function (o) { return tuile({ kind: 'defaut', id: o[0] }, o[0] === 'auto' ? 'Automatique' : o[1].split(' · ')[0]); });
    var vos = vosAmbiances().map(function (o, i) { return tuile(o, (o.kind === 'video' ? 'Vidéo ' : 'Image ') + (i + 1)); });
    // Ajout spontané : image (rognage proposé) ou vidéo (convertie si .mov, trop lourde…)
    var imgIn = E('input', { type: 'file', accept: 'image/*', style: 'display:none', onchange: function (e) {
      var f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
      var send = function (x) { addImg.disabled = true; addImg.textContent = 'Envoi…'; uploadFile(x).then(function (u) { parent.fondPerso = u; parent.fondVideo = ''; toast('Image ajoutée à vos ambiances : pensez à « Enregistrer et publier »'); maj(); }, function (er) { addImg.disabled = null; addImg.textContent = '+ Ajouter une image'; err(er); }); };
      if (f.type === 'image/gif') send(f); else cropImage(f, { file: f, ratio: '16:9' }).then(function (x) { if (x) send(x); });
    } });
    var envoyerVideo = function (f) {
      if (videoABesoinConversion(f)) {
        if (!formatEnregistrement()) { err(new Error('Vidéo trop lourde ou format non lu partout (.mp4, 50 Mo maximum) : convertissez-la depuis Chrome, Edge ou Safari')); return; }
        convertirVideo(f, { envoyer: true, muet: true, raison: raisonConversion(f) }).then(function (out) { if (out) envoyerVideo(out); }); return;
      }
      var ext = (/\.(mp4|webm|mov)$/i.exec(f.name || '') || [0, 'mp4'])[1].toLowerCase(), d = new Date(), stamp = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
      addVid.disabled = true; addVid.textContent = 'Envoi…';
      A.uploadImage(f, 'podcast/' + stamp + '-fond-' + slug(f.name.replace(/\.[^.]+$/, '')) + '-' + Math.random().toString(36).slice(2, 6) + '.' + ext).then(function (u) { parent.fondVideo = u; toast('Vidéo ajoutée à vos ambiances : pensez à « Enregistrer et publier »'); maj(); },
        function (er) { addVid.disabled = null; addVid.textContent = '+ Ajouter une vidéo'; var m = String((er && er.message) || er); err(/mime|type|size|large|exceed/i.test(m) ? new Error('Le stockage refuse cette vidéo : lancez une fois supabase/podcast.sql (format .mp4, 50 Mo maximum)') : er); });
    };
    var vidIn = E('input', { type: 'file', accept: 'video/*,.mp4,.webm,.mov,.mkv,.avi,.m4v', style: 'display:none', onchange: function (e) { var f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) envoyerVideo(f); } });
    var addImg = E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { imgIn.click(); } }, '+ Ajouter une image');
    var addVid = E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { vidIn.click(); } }, '+ Ajouter une vidéo');
    var conv = E('button', { type: 'button', class: 'cba-btn sm', title: 'Transformer une vidéo .mov, .avi, .mkv ou trop lourde en .mp4 léger', onclick: function () { convertirVideo(null, { muet: true }).then(function (out) { if (out) envoyerVideo(out); }); } }, 'Convertisseur vidéo');
    return E('div', {},
      E('div', { class: 'cba-row' }, addImg, addVid, conv, imgIn, vidIn),
      E('p', { class: 'cba-sub', style: 'margin:.5rem 0 0;font-weight:800' }, 'Ambiances BE+'), grille(defauts),
      vos.length ? [E('p', { class: 'cba-sub', style: 'margin:.7rem 0 0;font-weight:800' }, 'Vos ambiances (déjà ajoutées, réutilisables)'), grille(vos)] : null,
      E('p', { class: 'cba-sub', style: 'margin:.4rem 0 0' }, 'Touchez une vignette pour la choisir. Une image ou une vidéo ajoutée ici reste proposée pour les prochains podcasts. La vidéo de fond passe en boucle, sans le son. Utilisez seulement des images et vidéos dont vous avez les droits.'));
  }
  // Fichier audio du podcast (ou vidéo de Casa Studio) : envoi dans le stockage du site (dossier podcast/) ou adresse collée
  function audioField(parent, k, kind) {
    if (kind === 'video') return videoField(parent, k);
    var player = E('audio', { controls: true, preload: 'none', src: parent[k] || null, style: 'width:100%;margin-top:.35rem' + (parent[k] ? '' : ';display:none') });
    var inp = E('input', { class: 'cba-in', value: parent[k] || '', placeholder: 'Adresse du fichier .mp3 ou bouton « Envoyer un fichier audio »', oninput: function (e) { parent[k] = e.target.value; player.src = e.target.value; player.style.display = e.target.value ? '' : 'none'; mark(); } });
    var btn = E('button', { type: 'button', class: 'cba-btn sm' }, 'Envoyer un fichier audio');
    var file = E('input', { type: 'file', accept: 'audio/*,.mp3,.m4a', style: 'display:none', onchange: function (e) {
      var f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
      btn.disabled = true; btn.textContent = 'Envoi…';
      uploadAudio(f).then(function (u) { parent[k] = u; inp.value = u; player.src = u; player.style.display = ''; mark(); btn.disabled = null; btn.textContent = 'Envoyer un fichier audio'; toast('Fichier audio enregistré : pensez à « Enregistrer et publier »'); },
        function (er) { btn.disabled = null; btn.textContent = 'Envoyer un fichier audio'; err(er); });
    } });
    btn.addEventListener('click', function () { file.click(); });
    return E('div', {}, inp, E('div', { class: 'cba-row', style: 'margin-top:.35rem' }, btn, file), player);
  }
  function videoField(parent, k) {
    var player = E('video', { controls: true, preload: 'none', playsinline: true, src: parent[k] || null, style: 'width:100%;max-width:360px;margin-top:.35rem' + (parent[k] ? '' : ';display:none') });
    var inp = E('input', { class: 'cba-in', value: parent[k] || '', placeholder: 'Adresse du fichier .mp4 ou bouton « Envoyer une vidéo »', oninput: function (e) { parent[k] = e.target.value; player.src = e.target.value; player.style.display = e.target.value ? '' : 'none'; mark(); } });
    var btn = E('button', { type: 'button', class: 'cba-btn sm' }, 'Envoyer une vidéo');
    var file = E('input', { type: 'file', accept: 'video/*,.mp4,.webm,.mov,.mkv,.avi,.m4v', style: 'display:none', onchange: function (e) {
      var f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return; envoyer(f);
    } });
    var envoyer = function (f) {
      if (videoABesoinConversion(f)) {
        if (!formatEnregistrement()) { err(new Error('Vidéo trop lourde ou format non lu partout (.mp4, 50 Mo maximum) : convertissez-la depuis Chrome, Edge ou Safari')); return; }
        convertirVideo(f, { envoyer: true, muet: k === 'fondVideo', raison: raisonConversion(f) }).then(function (out) { if (out) envoyer(out); }); return;
      }
      var ext = (/\.(mp4|webm|mov)$/i.exec(f.name || '') || [0, 'mp4'])[1].toLowerCase(), d = new Date(), stamp = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
      btn.disabled = true; btn.textContent = 'Envoi…';
      A.uploadImage(f, 'podcast/' + stamp + '-' + slug(f.name.replace(/\.[^.]+$/, '')) + '-' + Math.random().toString(36).slice(2, 6) + '.' + ext).then(function (u) { parent[k] = u; inp.value = u; player.src = u; player.style.display = ''; mark(); btn.disabled = null; btn.textContent = 'Envoyer une vidéo'; toast('Vidéo enregistrée : pensez à « Enregistrer et publier »'); },
        function (er) { btn.disabled = null; btn.textContent = 'Envoyer une vidéo'; var m = String((er && er.message) || er); err(/mime|type|size|large|exceed/i.test(m) ? new Error('Le stockage refuse cette vidéo : lancez une fois supabase/podcast.sql (format .mp4, 50 Mo maximum)') : er); });
    };
    btn.addEventListener('click', function () { file.click(); });
    var conv = E('button', { type: 'button', class: 'cba-btn sm', title: 'Transformer une vidéo .mov, .avi, .mkv ou trop lourde en .mp4 léger', onclick: function () { convertirVideo(null, { muet: k === 'fondVideo' }).then(function (out) { if (out) envoyer(out); }); } }, 'Convertisseur vidéo');
    return E('div', {}, inp, E('div', { class: 'cba-row', style: 'margin-top:.35rem' }, btn, conv, file), player);
  }
  function uploadAudio(file) {
    if (!A.uploadImage) return Promise.reject(new Error('Stockage non configuré'));
    if (!/^audio\//.test(file.type || '') && !/\.(mp3|m4a|aac|wav|ogg)$/i.test(file.name || '')) return Promise.reject(new Error('Choisissez un fichier audio (.mp3 ou .m4a)'));
    if (file.size > 50 * 1024 * 1024) return Promise.reject(new Error('Fichier trop lourd (50 Mo maximum) : exportez-le en .mp3 à 96 ou 128 kbit/s'));
    var ext = (/\.(mp3|m4a|aac|wav|ogg)$/i.exec(file.name || '') || [0, 'mp3'])[1].toLowerCase();
    var mime = { mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', ogg: 'audio/ogg' }[ext];
    var d = new Date(), stamp = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
    var path = 'podcast/' + stamp + '-' + slug(file.name.replace(/\.[^.]+$/, '')) + '-' + Math.random().toString(36).slice(2, 6) + '.' + ext;
    var blob = (file.type && /^audio\//.test(file.type)) ? file : new Blob([file], { type: mime });
    return A.uploadImage(blob, path).catch(function (e) {
      var m = String((e && e.message) || e);
      if (/mime|type|size|large|exceed/i.test(m)) throw new Error('Le stockage refuse les fichiers audio : lancez une fois le fichier supabase/podcast.sql dans Supabase (voir docs/ESPACE-ADMIN.md)');
      throw e;
    });
  }
  function itemTitle(x, i) {
    if (x == null) return 'Élément ' + (i + 1);
    if (typeof x !== 'object') return String(x).slice(0, 80) || '(vide)';
    if (Array.isArray(x)) return String(x[0] || '').slice(0, 80) || 'Élément ' + (i + 1);
    var dispo = S.key === 'CASA_PRODUITS' && x.disponibilite === 'rupture' ? ' · Rupture de stock' : S.key === 'CASA_PRODUITS' && x.disponibilite === 'commande' ? ' · Sur commande' : '';
    return String(x.title || x.titre || x.name || x.nom || x.annee || x.label || x.id || x.t || ('Élément ' + (i + 1))).slice(0, 80) + dispo;
  }
  // ================= CONVERTISSEUR VIDÉO (dans le navigateur, sans envoi à un service extérieur) =================
  // Relit la vidéo (.mov, .avi, .mkv, vidéo trop lourde…) et la réenregistre en .mp4 (ou .webm si le navigateur ne sait pas faire de .mp4),
  // à la taille choisie (720p par défaut) : le fichier obtenu passe sous la limite de 50 Mo du stockage. Durée = durée de la vidéo (lecture en temps réel).
  var VIDEO_OK = /\.(mp4|webm)$/i, VIDEO_MAX = 50 * 1024 * 1024;
  function raisonConversion(f) { return (f.size > VIDEO_MAX ? 'Cette vidéo pèse ' + (f.size / 1048576).toFixed(0) + ' Mo (50 Mo maximum)' : 'Ce format (' + ((/\.([^.]+)$/.exec(f.name || '') || [0, '?'])[1]) + ') n’est pas lu partout') + ' : convertissez-la ici en .mp4 léger avant l’envoi. Tout se passe sur cet appareil.'; }
  function videoABesoinConversion(f) { return !!f && (f.size > VIDEO_MAX || !VIDEO_OK.test(f.name || '')); }
  function formatEnregistrement() {
    if (!window.MediaRecorder || !MediaRecorder.isTypeSupported) return '';
    var c = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    for (var i = 0; i < c.length; i++) if (MediaRecorder.isTypeSupported(c[i])) return c[i];
    return '';
  }
  function convertirVideo(source, opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      var done = false, file = source || null, rec = null, stopLoop = null, actx = null, vurl = '';
      var finish = function (v) { if (done) return; done = true; try { if (rec && rec.state !== 'inactive') rec.stop(); } catch (e) {} if (stopLoop) stopLoop(); try { if (actx) actx.close(); } catch (e) {} if (vurl) URL.revokeObjectURL(vurl); m.remove(); resolve(v); };
      var mime = formatEnregistrement();
      var nomF = E('strong', {}, file ? file.name : 'Aucun fichier choisi');
      var infoF = E('span', { class: 'cba-sub' }, file ? taille(file.size) : '');
      var pick = E('input', { type: 'file', accept: 'video/*,.mov,.mp4,.webm,.mkv,.avi,.m4v,.3gp', style: 'display:none', onchange: function (e) { var f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) { file = f; nomF.textContent = f.name; infoF.textContent = taille(f.size); msg.textContent = ''; } } });
      var qual = E('select', { class: 'cba-in', style: 'max-width:280px' },
        [['720', 'Téléphone et site · 720p (conseillé)'], ['1080', 'Haute qualité · 1080p'], ['480', 'Léger · 480p']].map(function (o) { return E('option', { value: o[0], selected: o[0] === (opts.qualite || '720') || null }, o[1]); }));
      var son = E('input', { type: 'checkbox', checked: opts.muet ? null : true });
      var bar = E('div', { style: 'height:8px;background:rgba(127,127,127,.25);border-radius:4px;overflow:hidden;margin-top:.6rem;display:none' }, E('div', { style: 'height:100%;width:0;background:#c9a227;transition:width .3s' }));
      var msg = E('p', { class: 'cba-sub', style: 'margin:.5rem 0 0' });
      var apercu = E('video', { muted: true, playsinline: true, style: 'width:100%;max-height:240px;background:#000;margin-top:.6rem;display:none' });
      var go = E('button', { type: 'button', class: 'cba-btn pri', onclick: lancer }, opts.envoyer ? 'Convertir et envoyer' : 'Convertir');
      var dl = E('a', { class: 'cba-btn', style: 'display:none', download: '' }, 'Télécharger la vidéo convertie');
      var box = E('div', { class: 'cba-crop' },
        E('div', { class: 'cba-row', style: 'justify-content:space-between' }, E('strong', { style: 'font-size:1.1rem' }, 'Convertisseur vidéo'), E('button', { type: 'button', class: 'cba-btn', onclick: function () { finish(null); } }, 'Fermer')),
        E('p', { class: 'cba-sub', style: 'margin:.3rem 0 .6rem' }, opts.raison || 'Transforme une vidéo de téléphone ou d’appareil photo (.mov, .avi, .mkv, vidéo trop lourde…) en ' + (/mp4/.test(mime) ? '.mp4' : '.webm') + ' léger, lisible partout. Tout se passe sur cet appareil : la vidéo n’est envoyée nulle part pendant la conversion.'),
        E('div', { class: 'cba-row' }, E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { pick.click(); } }, file ? 'Choisir une autre vidéo' : 'Choisir une vidéo'), pick, nomF, infoF),
        E('div', { class: 'cba-row', style: 'margin-top:.6rem' }, E('span', { style: 'font-weight:800' }, 'Taille'), qual),
        E('label', { class: 'cba-row', style: 'margin-top:.4rem;gap:.4rem' }, son, 'Garder le son'),
        E('div', { class: 'cba-row', style: 'margin-top:.8rem' }, go, dl), bar, msg, apercu);
      var m = E('div', { class: 'cba-modal cba-keep', onclick: function (e) { if (e.target === m && !rec) finish(null); } }, box);
      (root || document.body).appendChild(m);
      if (!mime) { go.disabled = true; msg.textContent = 'Ce navigateur ne sait pas convertir les vidéos. Utilisez Chrome, Edge ou Safari à jour.'; }
      function taille(o) { return (o / 1048576).toFixed(o > 10485760 ? 0 : 1).replace('.', ',') + ' Mo'; }
      function lancer() {
        if (!file) { msg.textContent = 'Choisissez d’abord une vidéo.'; return; }
        go.disabled = true; dl.style.display = 'none'; msg.textContent = 'Lecture de la vidéo…';
        var v = apercu; vurl = URL.createObjectURL(file); v.src = vurl; v.muted = !son.checked; v.style.display = '';
        v.onerror = function () { go.disabled = null; msg.textContent = 'Ce navigateur ne sait pas lire cette vidéo (format trop rare). Essayez depuis un autre navigateur (Safari sur iPhone/Mac, Chrome ailleurs).'; };
        v.onloadedmetadata = function () {
          var h = Math.min(Number(qual.value), v.videoHeight || 720), w = Math.round((v.videoWidth || 1280) * h / (v.videoHeight || 720));
          if (v.videoWidth < v.videoHeight) { w = Math.min(Number(qual.value), v.videoWidth); h = Math.round(v.videoHeight * w / v.videoWidth); } // vidéo verticale : on limite la largeur
          w -= w % 2; h -= h % 2;
          var cv = E('canvas', { width: String(w), height: String(h) }), ctx = cv.getContext('2d');
          var stream = cv.captureStream(30);
          if (son.checked) {
            try { actx = new (window.AudioContext || window.webkitAudioContext)(); var src = actx.createMediaElementSource(v), dest = actx.createMediaStreamDestination(); src.connect(dest); dest.stream.getAudioTracks().forEach(function (t) { stream.addTrack(t); }); } catch (e) { v.muted = true; }
          }
          var chunks = [], kbps = h >= 1080 ? 5000 : h >= 720 ? 2500 : 1200;
          rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: kbps * 1000, audioBitsPerSecond: 128000 });
          rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
          rec.onstop = function () {
            if (done) return;
            var type = mime.split(';')[0], ext = /mp4/.test(type) ? 'mp4' : 'webm';
            var out = new File(chunks, (file.name || 'video').replace(/\.[^.]+$/, '') + '-converti.' + ext, { type: type });
            rec = null; bar.firstChild.style.width = '100%';
            if (out.size > VIDEO_MAX) { go.disabled = null; msg.textContent = 'Encore trop lourde (' + taille(out.size) + ') : choisissez la taille « Léger · 480p » ou raccourcissez la vidéo.'; return; }
            dl.href = URL.createObjectURL(out); dl.download = out.name; dl.style.display = '';
            msg.textContent = 'Vidéo convertie : ' + taille(file.size) + ' → ' + taille(out.size) + '.';
            if (opts.envoyer) finish(out); else { go.disabled = null; go.textContent = 'Utiliser cette vidéo'; go.onclick = function () { finish(out); }; }
          };
          var raf = window.requestAnimationFrame.bind(window), id = 0;
          var draw = function () { ctx.drawImage(v, 0, 0, w, h); var d = v.duration || 1; bar.firstChild.style.width = Math.min(99, v.currentTime / d * 100).toFixed(1) + '%'; msg.textContent = 'Conversion en cours… ' + Math.floor(v.currentTime) + ' s / ' + Math.floor(d) + ' s (gardez cette page ouverte)'; id = raf(draw); };
          stopLoop = function () { cancelAnimationFrame(id); try { v.pause(); } catch (e) {} };
          v.onended = function () { stopLoop(); setTimeout(function () { if (rec && rec.state !== 'inactive') rec.stop(); }, 150); };
          bar.style.display = ''; rec.start(1000);
          v.currentTime = 0; v.play().then(function () { draw(); }, function () { go.disabled = null; msg.textContent = 'La lecture a été bloquée : appuyez de nouveau sur « Convertir ».'; try { rec.stop(); } catch (e) {} rec = null; });
        };
      }
      if (file && opts.auto) lancer();
    });
  }
  // Montage local d'un fichier direct. Ne modifie jamais la source ni les contenus publiés.
  // Définition au ratio d'origine et débit planifié sous le plafond de 50 Mio (audio compris).
  function montageQuality(w, h, seconds, mode) {
    if (!Number.isFinite(w) || !Number.isFinite(h) || w < 2 || h < 2 || !Number.isFinite(seconds) || seconds <= 0) return null;
    var total = Math.floor(43 * 1048576 * 8 / seconds), audio = total >= 400000 ? 128000 : 96000;
    var budget = total - audio;
    if (budget < 180000) return null;
    var fps = 30;
    var levels = [[3840, 2160], [2560, 1440], [1920, 1080], [1280, 720], [854, 480], [640, 360]];
    var fit = function (cap) {
      var scale = Math.min(1, cap[0] / Math.max(w, h), cap[1] / Math.min(w, h));
      var cw = Math.max(2, 2 * Math.floor(w * scale / 2)), ch = Math.max(2, 2 * Math.floor(h * scale / 2));
      return { w: cw, h: ch, pixels: cw * ch };
    };
    var requested = { '2160': levels[0], '1080': levels[2], '720': levels[3], '480': levels[4] }[mode];
    var target = requested ? fit(requested) : levels.map(fit).find(function (p) {
      return budget >= Math.max(180000, Math.floor(p.pixels * fps * .08));
    }) || fit(levels[levels.length - 1]);
    return { w: target.w, h: target.h, fps: fps, audio: audio,
      video: Math.floor(Math.min(budget, Math.max(180000, target.pixels * fps * .24), 55000000)),
      reduced: target.w !== w || target.h !== h,
      budgeted: budget < target.pixels * fps * .15 };
  }
  function montageFormat() {
    if (!window.MediaRecorder || !MediaRecorder.isTypeSupported) return '';
    // Ne pas demander un niveau H.264 fixe et bas pour la Full HD / 4K.
    var formats = ['video/mp4;codecs=avc1,mp4a', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    return formats.find(function (type) { return MediaRecorder.isTypeSupported(type); }) || '';
  }
  function videoCaptionTime(raw) {
    var m = /^(?:(\d{2,}):)?([0-5]\d):([0-5]\d)[.,](\d{3})$/.exec(raw);
    return m ? Number(m[1] || 0) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4]) / 1000 : NaN;
  }
  var MONTAGE_CAPTION_LIMIT = 400;
  function videoCaptionText(raw) {
    return String(raw || '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180);
  }
  function videoCaptionVtt(raw, duration) {
    var blocks = String(raw).replace(/^\ufeff/, '').replace(/\r\n?/g, '\n').trim().split(/\n\s*\n/), out = [], skipped = 0;
    blocks.forEach(function (b) {
      if (/^(NOTE(?:\s|$)|STYLE(?:\s|$)|REGION(?:\s|$))/.test(b)) return;
      var lines = b.split('\n'), ix = lines.findIndex(function (v) { return v.indexOf('-->') >= 0; });
      if (ix < 0) return;
      var m = /^\s*(\S+)\s+-->\s+(\S+)/.exec(lines[ix]);
      var from = m ? videoCaptionTime(m[1]) : NaN, to = m ? Math.min(duration, videoCaptionTime(m[2])) : NaN;
      var text = videoCaptionText(lines.slice(ix + 1).join(' ').replace(/<[^<>]*>/g, '').replace(/&(?:amp|lt|gt|nbsp);/g, function (e) {
        return { '&amp;':'&', '&lt;':'<', '&gt;':'>', '&nbsp;':' ' }[e];
      }));
      if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from || !text || out.length >= MONTAGE_CAPTION_LIMIT) { skipped++; return; }
      out.push({ from: from, to: to, text: text });
    });
    return { cues: out.sort(function (a,b) { return a.from-b.from; }), skipped: skipped };
  }
  function videoCaptionAt(list, sec) {
    return list.filter(function (c) { return c.from <= sec && sec < c.to; }).map(function (c) { return c.text; }).join(' ');
  }
  var MONTAGE_CAPTION_FONTS = {
    arial: ['Arial','Arial, sans-serif'], verdana: ['Verdana','Verdana, sans-serif'],
    georgia: ['Georgia','Georgia, serif'], courier: ['Courier New','"Courier New", monospace']
  };
  function montageCaptionReviewText(lines) {
    return lines.map(function (line, i) {
      var text = line.text.trim().replace(/\s+([,.…])/g, '$1').replace(/(['’])\s+/g, '$1')
        .replace(/\s+([:;!?])/g, '\u202f$1');
      if (!i || /[.!?…][»"’)]?$/.test(lines[i - 1].text.trim())) {
        text = text.replace(/^(\P{L}*)(\p{L})/u, function (_, pre, letter) { return pre + letter.toLocaleUpperCase('fr'); });
      }
      return text;
    }).join('\n');
  }
  // Un seul champ pour relire le discours; à nombre égal de lignes, les repères sont exacts.
  function montageCaptionReviewCues(original, raw) {
    var lines = raw.replace(/\r\n?/g, '\n').split('\n');
    if (!raw.trim()) return null;
    if (lines.length !== original.length) {
      // Si le texte a été recollé en bloc, répartir les mots selon les lignes d'origine.
      var words = raw.trim().split(/\s+/), sizes = original.map(function (c) { return c.text.split(/\s+/).length; });
      var total = sizes.reduce(function (a,b) { return a+b; }, 0), done = 0, index = 0;
      lines = sizes.map(function (size) {
        done += size;
        var end = Math.round(done * words.length / total), line = words.slice(index, end).join(' ');
        index = end; return line;
      });
    }
    if (lines.some(function (line) { return line.replace(/\s+/g, ' ').trim().length > 180; })) return null;
    return original.map(function (c, i) { return { from:c.from, to:c.to, text:videoCaptionText(lines[i]) }; })
      .filter(function (c) { return !!c.text; });
  }
  function paintVideoCaption(ctx, w, h, list, sec, look, rasterScale) {
    var text = videoCaptionAt(list, sec);
    if (!text) return;
    var font = MONTAGE_CAPTION_FONTS[look.font][1], ratio = look.size / 100;
    var minimum = 10 * (rasterScale || 1);
    var size = Math.max(minimum, Math.round(Math.min(w * .061, h * .074) * ratio)), words;
    var wrap = function () {
      ctx.font = '700 ' + size + 'px ' + font;
      var max = w * .84, lines = [], line = '';
      words.forEach(function (word) {
        var next = line ? line + ' ' + word : word;
        if (ctx.measureText(next).width > max && line) { lines.push(line); line = ''; }
        if (ctx.measureText(word).width > max) {
          Array.from(word).forEach(function (char) {
            if (ctx.measureText(line + char).width > max && line) { lines.push(line); line = ''; }
            line += char;
          });
        } else line = line ? line + ' ' + word : word;
      });
      if (line) lines.push(line);
      return lines;
    };
    ctx.save(); words = text.split(' '); var lines = wrap();
    while (lines.length > 4 && size > minimum) { size = Math.max(minimum, size - 2); lines = wrap(); }
    if (lines.length > 5) { lines = lines.slice(0, 5); lines[4] = lines[4].slice(0, -1) + '…'; }
    var step = size * 1.24, inset = Math.round(size * .35), top = h - Math.max(h * .09, 8) - lines.length * step;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    lines.forEach(function (line, i) {
      var textWidth = ctx.measureText(line).width, y = top + i * step;
      ctx.fillStyle = 'rgba(0,0,0,.78)'; ctx.fillRect((w - textWidth) / 2 - inset, y, textWidth + 2 * inset, step + 1);
      ctx.fillStyle = '#fff'; ctx.fillText(line, w / 2, y + step / 2);
    });
    ctx.restore();
  }
  // Signal mono à 16 kHz, décodé dans le navigateur à partir de la source BE+ autorisée.
  var MONTAGE_ASR_LIMIT = 600, MONTAGE_ASR_BYTES = 50 * 1048576;
  // MOV / MP4 : masquer les pistes non audio sans déplacer les échantillons (stco/co64).
  function montageAudioOnly(raw) {
    var view = new DataView(raw), tracks = [];
    function boxes(start, end, visit) {
      for (var pos = start; pos + 8 <= end;) {
        var size = view.getUint32(pos), header = 8, type = view.getUint32(pos + 4);
        if (size === 1) {
          if (pos + 16 > end || view.getUint32(pos + 8)) return;
          size = view.getUint32(pos + 12); header = 16;
        } else if (!size) size = end - pos;
        if (size < header || size > end - pos) return;
        visit(type, pos + header, pos + size, pos);
        pos += size;
      }
    }
    boxes(0, raw.byteLength, function (type, begin, end) {
      if (type !== 0x6d6f6f76) return; // moov
      boxes(begin, end, function (kind, a, b, pos) {
        if (kind !== 0x7472616b) return; // trak
        var track = { type: 0, codec: 0, offset: pos + 4 };
        tracks.push(track);
        boxes(a, b, function (k, left, right) {
          if (k !== 0x6d646961) return; // mdia
          boxes(left, right, function (t, p, q) {
            if (t === 0x68646c72 && q - p >= 12) track.type = view.getUint32(p + 8); // hdlr
            if (t !== 0x6d696e66) return; // minf
            boxes(p, q, function (kind, x, y) {
              if (kind !== 0x7374626c) return; // stbl
              boxes(x, y, function (id, l, r) {
                if (id !== 0x73747364 || r - l < 16 || !view.getUint32(l + 4)) return; // stsd
                track.codec = view.getUint32(l + 12); // type de la première description
              });
            });
          });
        });
      });
    });
    // Les iPhone récents ajoutent parfois une piste spatiale APAC à la piste AAC.
    // Ne jamais les mélanger, ni laisser le décodeur choisir APAC avant l'AAC.
    var audio = tracks.filter(function (t) { return t.type === 0x736f756e; });
    var keep = audio.find(function (t) { return t.codec === 0x6d703461; }) || audio[0];
    if (!keep || tracks.length < 2) return null;
    var copy = raw.slice(0), target = new DataView(copy);
    tracks.forEach(function (t) { if (t !== keep) target.setUint32(t.offset, 0x66726565); }); // free
    return copy;
  }
  // Ultime recours : lire la source localement à vitesse normale dans un graphe muet.
  function montageLocalPlayback(raw, ctx, signal, duration, status) {
    return new Promise(function (resolve, reject) {
      if (signal.aborted) return resolve(null);
      var player = document.createElement('video'), url, source, node, mute, count = 0, inputFrames = 0, ended = false;
      var samples = new Float32Array(Math.ceil((duration + 1) * 16000));
      function finish(error) {
        if (ended) return;
        ended = true;
        signal.removeEventListener('abort', cancel);
        player.ontimeupdate = player.onended = player.onerror = null;
        player.pause(); player.removeAttribute('src'); player.load();
        if (url) URL.revokeObjectURL(url);
        if (source) source.disconnect();
        if (node) { node.onaudioprocess = null; node.disconnect(); }
        if (mute) mute.disconnect();
        if (signal.aborted) resolve(null);
        else if (error || count < Math.max(1, (duration - .6) * 16000)) reject(new Error('Piste audio illisible. Gardez cette page ouverte et réessayez, ou importez un VTT.'));
        else resolve(samples.subarray(0, Math.min(count, Math.ceil(duration * 16000))));
      }
      function cancel() { finish(true); }
      signal.addEventListener('abort', cancel, { once:true });
      try {
        player.playsInline = true;
        player.src = url = URL.createObjectURL(new Blob([raw]));
        source = ctx.createMediaElementSource(player);
        node = ctx.createScriptProcessor(2048, 1, 1);
        mute = ctx.createGain(); mute.gain.value = 0;
        source.connect(node); node.connect(mute); mute.connect(ctx.destination);
        node.onaudioprocess = function (event) {
          event.outputBuffer.getChannelData(0).fill(0);
          if (ended || player.paused || player.readyState < 3 || !player.currentTime) return;
          var data = event.inputBuffer.getChannelData(0), scale = ctx.sampleRate / 16000;
          // Conserver la phase de conversion entre blocs, même à 44,1 kHz.
          var endFrame = inputFrames + data.length;
          while (count < samples.length && count * scale < endFrame) {
            samples[count] = data[Math.floor(count * scale) - inputFrames];
            count++;
          }
          inputFrames = endFrame;
        };
        player.ontimeupdate = function () { status.textContent = 'Lecture locale pour extraire le son… ' + Math.min(100, Math.round(player.currentTime * 100 / duration)) + ' %'; };
        player.onended = function () { finish(false); };
        player.onerror = function () { finish(true); };
        player.play().catch(function () { finish(true); });
      } catch (_) { finish(true); }
    });
  }
  async function montageAsrAudio(src, signal, ctx, duration, status) {
    var response = await fetch(src.href, { signal: signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!response.ok) throw new Error('Impossible de lire la source. Rouvrez ce brouillon si le lien a expiré.');
    if (Number(response.headers.get('content-length')) > MONTAGE_ASR_BYTES) throw new Error('La source dépasse 50 Mio. Utilisez une version plus légère ou importez un fichier VTT.');
    var raw;
    var expected = Number(response.headers.get('content-length'));
    if (response.body && response.body.getReader) {
      var reader = response.body.getReader(), chunks = [], size = 0, part, lastReport = 0;
      while (!(part = await reader.read()).done) {
        size += part.value.byteLength;
        if (size > MONTAGE_ASR_BYTES) { await reader.cancel(); throw new Error('La source dépasse 50 Mio.'); }
        chunks.push(part.value);
        if (Date.now() - lastReport >= 500) {
          lastReport = Date.now();
          status.textContent = 'Lecture de la vidéo… ' + (expected > 0 ? Math.min(100, Math.round(size * 100 / expected)) + ' %' : (size / 1048576).toFixed(1) + ' Mio');
        }
      }
      var all = new Uint8Array(size), offset = 0;
      chunks.forEach(function (b) { all.set(b, offset); offset += b.byteLength; });
      raw = all.buffer;
    } else raw = await response.arrayBuffer();
    if (!raw.byteLength || raw.byteLength > MONTAGE_ASR_BYTES) throw new Error('Le fichier audio est vide ou dépasse 50 Mio.');
    status.textContent = 'Décodage de la piste audio…';
    var Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    var buffer, pcm;
    var isolated = montageAudioOnly(raw);
    try { buffer = await new Offline(1, 1, 16000).decodeAudioData(isolated || raw.slice(0)); }
    catch (_) {
      if (isolated && !signal.aborted) {
        try { buffer = await new Offline(1, 1, 16000).decodeAudioData(raw.slice(0)); } catch (_) {}
      }
    }
    if (signal.aborted) return null;
    if (buffer) {
      if (!buffer.numberOfChannels || buffer.sampleRate !== 16000 || buffer.duration > MONTAGE_ASR_LIMIT + 1) throw new Error('Piste audio absente ou durée incompatible.');
      pcm = new Float32Array(buffer.length);
      for (var c = 0; c < buffer.numberOfChannels; c++) {
        var track = buffer.getChannelData(c);
        for (var i = 0; i < pcm.length; i++) pcm[i] += track[i] / buffer.numberOfChannels;
      }
    } else {
      if (!ctx || ctx.state !== 'running') throw new Error('Piste audio inaccessible. Réactivez le son et relancez la génération.');
      pcm = await montageLocalPlayback(raw, ctx, signal, duration, status);
      if (!pcm || signal.aborted) return null;
    }
    var energy = 0, samples = 0;
    for (var j = 0; j < pcm.length; j += 31) { energy += pcm[j] * pcm[j]; samples++; }
    if (!samples || Math.sqrt(energy / samples) < .001) throw new Error('La piste est trop silencieuse pour proposer des paroles fiables.');
    return pcm;
  }
  // Les mots sont regroupés sans déplacer les repères de la vidéo source.
  function montageAsrCues(chunks, duration) {
    var cues = [], current;
    if (!Array.isArray(chunks) || !Number.isFinite(duration)) return cues;
    var add = function () { if (current && current.text && current.to > current.from) cues.push(current); current = null; };
    for (var i = 0; i < chunks.length && i < 25000; i++) {
      var chunk = chunks[i] || {}, timestamp = chunk.timestamp || [];
      if (typeof timestamp[0] !== 'number' || !Number.isFinite(timestamp[0]) || timestamp[0] >= duration) continue;
      var from = Math.max(0, Math.round(timestamp[0] * 100) / 100);
      var next = (chunks[i + 1] || {}).timestamp;
      var to = typeof timestamp[1] === 'number' && Number.isFinite(timestamp[1]) ? timestamp[1] :
        next && typeof next[0] === 'number' && next[0] > from ? next[0] : Math.min(duration, from + 1);
      to = Math.min(duration, Math.round(to * 100) / 100);
      if (to <= from) continue;
      var words = videoCaptionText(chunk.text);
      if (!words || (!current && !/[\p{L}\p{N}]/u.test(words))) continue;
      if (current && (from < current.from || from - current.to > .7 || to - current.from > 5 || current.text.length + words.length > 100)) add();
      if (!current) current = { from: from, to: to, text: words };
      else {
        current.to = Math.max(current.to, to);
        current.text += (/^[.,!?;:%)’”]/.test(words) || /['’]$/.test(current.text) ? '' : ' ') + words;
      }
      if (/[.!?…][»"’)]?$/.test(current.text)) add();
    }
    add();
    return cues.sort(function (a,b) { return a.from - b.from; });
  }
  function openVideoMontage(raw, useFile, options) {
    options = options || {};
    if (!isAdmin() || S.setup !== 'ok' || !root || root.querySelector('.cba-montage')) return false;
    var src;
    try {
      src = new URL(String(raw || ''), location.href);
      var siteStorage = new URL((window.CASA_SUPABASE || {}).url || location.href, location.href);
      if (src.protocol !== 'https:' || src.username || src.password ||
          (src.origin !== location.origin && src.origin !== siteStorage.origin)) throw new Error('URL hors espace BE+');
    } catch (e) { toast('Choisissez un fichier vidéo du stockage BE+.', true); return false; }
    var media = E('video', { controls: true, playsinline: true, preload: 'metadata', style: 'display:block;width:100%;max-height:34vh;background:#10283a' });
    var posA = E('input', { class: 'cba-in', type: 'number', min: 0, step: '.01', value: '0', style: 'width:100%;max-width:9rem' });
    var posB = E('input', { class: 'cba-in', type: 'number', min: 0, step: '.01', style: 'width:100%;max-width:9rem' });
    var clock = E('p', { class: 'cba-sub', style: 'margin:.5rem 0' }, 'Chargement de la durée…');
    var note = E('p', { class: 'cba-note', role: 'status' }, 'Choisissez le début et la fin. Pour plusieurs extraits, ajoutez chaque partie à la liste.');
    var segments = [], previewPlaylist = [], previewIndex = 0, previewLimit = null, recording = false, applying = false, closed = false, out, outUrl = '';
    var cancelRecording, originalFocus = document.activeElement;
    var format = montageFormat();
    var canRecord = !!format && typeof window.HTMLCanvasElement.prototype.captureStream === 'function' && !!(window.AudioContext || window.webkitAudioContext);
    var quality = E('select', { class: 'cba-in', 'aria-label': 'Qualité de l’export', style: 'min-height:44px;max-width:100%' },
      [['auto', 'Automatique · meilleure qualité'], ['2160', '4K · jusqu’à 2160p'], ['1080', 'Full HD · jusqu’à 1080p'], ['720', 'HD · jusqu’à 720p'], ['480', 'Léger · jusqu’à 480p']].map(function (o) {
        return E('option', { value: o[0], selected: o[0] === 'auto' }, o[1]);
      }));
    var qualityInfo = E('p', { class: 'cba-sub', style: 'margin:.4rem 0' },
      'La vidéo n’est jamais agrandie au-delà de sa définition d’origine. Export à 30 images/s avec son, jusqu’à 50 Mio.');
    quality.addEventListener('change', function () {
      var hadOutput = !!out; clearOutput(); buttons();
      qualityDetails(media.videoWidth, media.videoHeight);
      if (hadOutput) show('Qualité changée. Créez une nouvelle coupe pour l’appliquer.');
    });
    function qualityDetails(sw, sh, plan, actualFormat, bytes) {
      var info = [];
      if (sw && sh) info.push('Source : ' + sw + ' × ' + sh + ' px.');
      if (plan) {
        var details = plan.w + ' × ' + plan.h + ' px, ' + plan.fps + ' i/s, son conservé';
        if (actualFormat) details += ', ' + (actualFormat.indexOf('video/mp4') === 0 ? 'MP4' : 'WebM');
        if (bytes != null) details += ', ' + (bytes / 1048576).toFixed(1).replace('.', ',') + ' Mio';
        info.push((bytes == null ? 'Export prévu : ' : 'Export : ') + details + '.');
        if (plan.reduced) info.push('Définition réduite par le réglage choisi ou la limite de taille.');
        if (plan.budgeted) info.push('Compression renforcée pour rester sous 50 Mio ; raccourcissez la sélection pour gagner en qualité.');
      } else {
        info.push('Sans agrandissement de la source. À 30 images/s, avec son. Limite de 50 Mio.');
      }
      qualityInfo.textContent = info.join(' ');
    }
    var action = function (label, fn, primary) { return E('button', { type: 'button', class: 'cba-btn' + (primary ? ' pri' : ''), style: 'min-height:44px', onclick: fn }, label); };
    var markA = action('Marquer le début', function () { mark(posA); });
    var markB = action('Marquer la fin', function () { mark(posB); });
    var more = action('Ajouter cette partie', appendPart);
    var list = E('ol', { style: 'padding-left:1.6rem;margin:.5rem 0' });
    var see = action('Prévisualiser la sélection', preview);
    var make = action('Créer la coupe', record, true);
    var save = typeof useFile === 'function' ? action('Utiliser dans le brouillon', apply, true) : null;
    var fileLink = E('a', { class: 'cba-btn', hidden: true, style: 'min-height:44px', download: '' }, 'Télécharger la coupe');
    var closeButton = action('Fermer le montage', close);
    var outputPlayer = E('video', { controls: true, playsinline: true, preload: 'none', hidden: true, style: 'width:100%;max-height:34vh;background:#10283a' });
    function row() { return E.apply(null, ['div', { class: 'cba-row', style: 'flex-wrap:wrap;gap:.45rem;margin-top:.6rem' }].concat(Array.prototype.slice.call(arguments))); }
    var cueCache = S.videoMontageCaptions || (S.videoMontageCaptions = new Map());
    var cueKey = src.origin + src.pathname;
    if (!cueCache.has(cueKey) && cueCache.size >= 8) cueCache.delete(cueCache.keys().next().value);
    var captions = cueCache.get(cueKey) || [];
    var styles = S.videoMontageCaptionLooks || (S.videoMontageCaptionLooks = new Map());
    var captionLook = styles.get(cueKey) || { font:'arial', size:100 };
    var captionFont = E('select', { class:'cba-in', 'aria-label':'Police des sous-titres', style:'min-height:44px;max-width:100%' },
      Object.keys(MONTAGE_CAPTION_FONTS).map(function (key) {
        return E('option', { value:key, selected:key === captionLook.font }, MONTAGE_CAPTION_FONTS[key][0]);
      }));
    var captionSize = E('select', { class:'cba-in', 'aria-label':'Taille des sous-titres', style:'min-height:44px;max-width:100%' },
      [[75,'Petite · 75 %'],[100,'Standard · 100 %'],[125,'Grande · 125 %'],[150,'Très grande · 150 %']].map(function (o) {
        return E('option', { value:String(o[0]), selected:o[0] === captionLook.size }, o[1]);
      }));
    function changeCaptionLook() {
      if (closed || recording || applying) return;
      var hadOutput = !!out;
      captionLook = { font:captionFont.value, size:Number(captionSize.value) };
      if (!styles.has(cueKey) && styles.size >= 8) styles.delete(styles.keys().next().value);
      styles.set(cueKey, captionLook);
      clearOutput(); syncVideoCaption(); buttons();
      if (hadOutput) show('Style des sous-titres modifié. Recréez la coupe pour mettre à jour le fichier.');
    }
    captionFont.addEventListener('change', changeCaptionLook);
    captionSize.addEventListener('change', changeCaptionLook);
    var captionCanvasPreview = E('canvas', { class:'cba-caption-preview', hidden:true, 'aria-hidden':'true',
      style:'position:absolute;inset:50% auto auto 50%;transform:translate(-50%,-50%);pointer-events:none' });
    var previewFrame = E('div', { style:'position:relative;background:#10283a' }, media, captionCanvasPreview);
    var captionResize = typeof ResizeObserver === 'function' ? new ResizeObserver(syncVideoCaption) : null;
    if (captionResize) captionResize.observe(media);
    var cueText = E('textarea', { class:'cba-in', rows:2, maxlength:180, placeholder:'Saisir le texte à afficher' });
    var cueStart = E('input', { class:'cba-in', type:'number', min:0, step:'.01', value:'0', style:'width:7rem' });
    var cueEnd = E('input', { class:'cba-in', type:'number', min:0, step:'.01', value:'2', style:'width:7rem' });
    var cueStatus = E('p', { class:'cba-sub', role:'status' });
    var cueRows = E('ol', { style:'margin:.4rem 0;padding-left:1.4rem' });
    var cueEdit = null;
    var cueAdd = action('Ajouter le sous-titre', function () {
      if (recording || applying || !Number.isFinite(media.duration)) return;
      var from = Number(cueStart.value), to = Number(cueEnd.value), text = videoCaptionText(cueText.value);
      if (!cueStart.value || !cueEnd.value || !text || from < 0 || !Number.isFinite(from) || !Number.isFinite(to) || to <= from || to > media.duration + .001) {
        cueStatus.textContent = 'Saisissez un texte et des repères valides dans la durée de la vidéo.'; return;
      }
      if (!cueEdit && captions.length >= MONTAGE_CAPTION_LIMIT) { cueStatus.textContent = 'La limite est de ' + MONTAGE_CAPTION_LIMIT + ' sous-titres.'; return; }
      if (cueEdit) { cueEdit.from = from; cueEdit.to = to; cueEdit.text = text; }
      else captions.push({ from:from, to:to, text:text });
      clearCueEdit(); updateCueList(); cueStatus.textContent = 'Sous-titre synchronisé avec le repère de la vidéo source.';
    });
    var cueReset = action('Nouvelle ligne', function () { if (!recording && !applying) clearCueEdit(); });
    var asrJob = null, captionReview = null;
    var asrAvailable = !!(window.Worker && window.AbortController && window.WebAssembly && (window.OfflineAudioContext || window.webkitOfflineAudioContext));
    var asrStatus = E('p', { class:'cba-sub', role:'status' });
    var asrStart = action('Générer les sous-titres', startAsr);
    var asrCancel = action('Annuler la génération', function () { disposeAsr('Génération annulée. Vos sous-titres sont conservés.'); });
    var reviewText = E('textarea', { class:'cba-in', 'aria-label':'Transcription complète', rows:8, maxlength:72000, spellcheck:true, lang:'fr',
      style:'display:block;width:100%;margin-top:.3rem;resize:vertical;line-height:1.55', placeholder:'Relisez et corrigez le discours ici.' });
    var reviewStart = action('Relire tout le texte', function () { openCaptionReview(captions, false); });
    var reviewSave = action('Valider la transcription', applyCaptionReview, true);
    var reviewCancel = action('Annuler la relecture', function () {
      captionReview = null; reviewText.value = ''; buttons();
      asrStatus.textContent = 'Relecture annulée. Les sous-titres déjà validés sont conservés.';
      if (!reviewStart.disabled) reviewStart.focus(); else asrStart.focus();
    });
    var reviewBox = E('section', { class:'cba-card', hidden:true, style:'margin-top:.45rem' },
      E('label', {}, 'Transcription complète', reviewText),
      E('p', { class:'cba-sub', style:'margin:.4rem 0' },
        'Corrigez le texte en une fois. Gardez les sauts de ligne pour conserver la synchronisation exacte. Si vous recollez un paragraphe, BE+ répartit les mots sur les repères existants.'),
      row(reviewSave, reviewCancel));
    var asrSection = E('div', { class:'cba-note', style:'margin:.55rem 0' },
      E('strong', {}, 'Génération automatique · français'),
      E('p', { class:'cba-sub', style:'margin:.3rem 0' }, 'La transcription se fait sur cet appareil. Au premier lancement, le moteur se télécharge (environ 100 Mo). Le son reste sur cet appareil.'),
      row(asrStart, asrCancel, reviewStart), reviewBox, asrStatus);
    function asrButtons(ready, lock) {
      asrStart.disabled = lock || !ready || !asrAvailable || !!asrJob || !!captionReview;
      asrCancel.hidden = !asrJob;
      asrCancel.style.display = asrJob ? '' : 'none';
      asrStart.style.display = asrJob || captionReview ? 'none' : '';
      reviewStart.hidden = !captions.length || !!captionReview || !!asrJob;
      reviewStart.style.display = reviewStart.hidden ? 'none' : '';
      reviewStart.disabled = lock || !ready || reviewStart.hidden;
      reviewBox.hidden = !captionReview;
      reviewBox.style.display = captionReview ? '' : 'none';
      reviewSave.disabled = reviewCancel.disabled = lock || !!asrJob;
      reviewText.disabled = lock;
    }
    function disposeAsr(message) {
      var job = asrJob; asrJob = null;
      if (job) {
        clearTimeout(job.timer); job.signal.abort();
        if (job.ctx) job.ctx.close().catch(function () {});
        if (job.worker) job.worker.terminate();
      }
      if (!closed) {
        if (message) asrStatus.textContent = message;
        buttons();
      }
    }
    function startAsr() {
      if (closed || recording || applying || asrJob || captionReview || !asrAvailable || !isAdmin() || S.setup !== 'ok') return;
      var duration = media.duration;
      if (!Number.isFinite(duration) || duration <= 0 || duration > MONTAGE_ASR_LIMIT) {
        asrStatus.textContent = 'La génération locale accepte des sources de 10 minutes maximum. Le VTT reste disponible.'; return;
      }
      var job = { signal: new AbortController(), worker: null };
      asrJob = job; asrStatus.textContent = 'Extraction locale de la piste audio…'; buttons();
      job.timer = setTimeout(function () { if (asrJob === job) disposeAsr('La génération est trop lente sur cet appareil. Essayez sur ordinateur ; les sous-titres existants sont conservés.'); }, 360000 + duration * 1000);
      media.pause(); previewLimit = null; previewPlaylist = [];
      try {
        var AudioCtor = window.AudioContext || window.webkitAudioContext;
        job.ctx = new AudioCtor();
        job.ctx.resume().catch(function () {});
      } catch (_) {}
      montageAsrAudio(src, job.signal.signal, job.ctx, duration, asrStatus).then(function (audio) {
        if (job.ctx && job.ctx.state !== 'closed') job.ctx.close().catch(function () {});
        job.ctx = null;
        if (closed || asrJob !== job || !audio) return;
        if (!isAdmin() || S.setup !== 'ok' || !dlg.isConnected) { disposeAsr(); return; }
        asrStatus.textContent = 'Démarrage du moteur de transcription…';
        var worker = new Worker(new URL('/js/montage-asr-worker.js?v=2', location.origin), { type: 'module', name: 'be-montage-asr' });
        job.worker = worker;
        worker.onerror = function () { if (asrJob === job) disposeAsr('Le moteur local ne démarre pas. Vérifiez la connexion ou essayez un autre navigateur. Le VTT reste disponible.'); };
        worker.onmessageerror = worker.onerror;
        worker.onmessage = function (event) {
          if (closed || asrJob !== job) return;
          if (!isAdmin() || S.setup !== 'ok' || !dlg.isConnected) { disposeAsr(); return; }
          var data = event.data || {};
          if (data.type === 'model') asrStatus.textContent = 'Chargement du moteur de transcription…' + (Number.isFinite(data.bytes) ? ' (' + (data.bytes / 1048576).toFixed(0) + ' Mio lus)' : '');
          else if (data.type === 'recognize') asrStatus.textContent = 'Transcription locale en français… Gardez cette page ouverte.';
          else if (data.type === 'error') disposeAsr('La transcription locale n’a pas abouti. Réessayez sur ordinateur avec une connexion stable, ou importez un fichier VTT.');
          else if (data.type === 'result') {
            var suggestions = montageAsrCues(data.chunks, duration);
            disposeAsr(suggestions.length ? '' : 'Aucune parole horodatée n’a été reconnue. Vous pouvez saisir les paroles ou importer un fichier VTT.');
            if (suggestions.length) openCaptionReview(suggestions, true);
          }
        };
        worker.postMessage({ audio: audio }, [audio.buffer]);
      }).catch(function (err) {
        if (asrJob !== job || closed) return;
        var message = err && err.message || '';
        var isExpected = /^(Impossible de lire la source|La source dépasse|Le fichier audio est vide|Ce navigateur ne décode|Piste audio|La piste est trop silencieuse)/.test(message);
        disposeAsr(isExpected ? message : 'Impossible de préparer la piste. Rouvrez ce brouillon ou importez un fichier VTT.');
      });
    }
    function openCaptionReview(lines, generated) {
      if (closed || recording || applying || asrJob || captionReview || !lines.length || !isAdmin() || S.setup !== 'ok') return;
      var count = generated ? Math.min(MONTAGE_CAPTION_LIMIT - captions.length, lines.length) : lines.length;
      if (!count) { asrStatus.textContent = 'La limite est atteinte. Relisez le texte existant.'; buttons(); return; }
      captionReview = { lines:lines.slice(0,count), generated:generated };
      reviewText.value = montageCaptionReviewText(captionReview.lines);
      asrStatus.textContent = (count < lines.length ? 'Seules les ' + count + ' premières lignes tiennent dans la limite du montage. ' : '') +
        'Relisez le discours et corrigez les noms ou les mots mal entendus, puis validez. Rien ne sera publié.';
      buttons();
      reviewText.focus();
      reviewText.setSelectionRange(0,0);
    }
    function applyCaptionReview() {
      if (closed || recording || applying || asrJob || !captionReview || !isAdmin() || S.setup !== 'ok') return;
      var corrected = montageCaptionReviewCues(captionReview.lines, reviewText.value);
      if (!corrected || !corrected.length) {
        asrStatus.textContent = 'Gardez au moins une ligne de texte et un maximum de 180 caractères par ligne.';
        reviewText.focus(); return;
      }
      var added = [];
      if (captionReview.generated) {
        corrected.forEach(function (cue) {
          if (captions.length + added.length >= MONTAGE_CAPTION_LIMIT || captions.concat(added).some(function (old) { return old.from < cue.to && cue.from < old.to; })) return;
          added.push(cue);
        });
        if (added.length) captions = captions.concat(added);
      } else {
        captions = corrected; added = corrected;
      }
      captionReview = null; reviewText.value = ''; clearCueEdit(); updateCueList();
      var skipped = corrected.length - added.length;
      asrStatus.textContent = 'Transcription validée : ' + added.length + ' sous-titre(s).' +
        (skipped ? ' ' + skipped + ' ligne(s) conservées dans leur version existante ou ignorées en cas de chevauchement.' : '');
      if (!reviewStart.disabled) reviewStart.focus(); else asrStart.focus();
    }

    var cueFile = E('input', { type:'file', accept:'.vtt,text/vtt', 'aria-label':'Fichier de sous-titres VTT', style:'max-width:100%', onchange:function () {
      var f = cueFile.files && cueFile.files[0]; cueFile.value = '';
      if (!f || recording || applying || captionReview || asrJob) return;
      if (!/\.vtt$/i.test(f.name) || f.size > 256 * 1024 || !Number.isFinite(media.duration)) {
        cueStatus.textContent = 'Choisissez un fichier .vtt de moins de 256 Ko, après le chargement de la vidéo.'; return;
      }
      f.text().then(function (raw) {
        if (closed || recording || applying || captionReview || asrJob) return;
        var parsed = videoCaptionVtt(raw, media.duration);
        if (!parsed.cues.length) { cueStatus.textContent = 'Aucun sous-titre VTT valide pour cette vidéo.'; return; }
        var available = MONTAGE_CAPTION_LIMIT - captions.length, incoming = parsed.cues.slice(0, available);
        var added = incoming.filter(function (c) { return !captions.some(function (old) { return old.from === c.from && old.to === c.to && old.text === c.text; }); });
        captions = captions.concat(added);
        updateCueList(); cueStatus.textContent = added.length + ' sous-titre(s) importé(s) ; les lignes existantes sont conservées.';
      }).catch(function () { if (!closed) cueStatus.textContent = 'Impossible de lire le fichier VTT.'; });
    }});
    var cueControls = E('fieldset', { style:'min-width:0;border:0;padding:0;margin:.45rem 0' },
      E('label', {}, 'Texte du sous-titre', cueText),
      row(E('label', {}, 'Début (s) ',cueStart), action('Début ici', function () { cueStart.value = Number(media.currentTime || 0).toFixed(2); }),
          E('label', {}, 'Fin (s) ',cueEnd), action('Fin ici', function () { cueEnd.value = String(Math.floor((media.currentTime || 0)*100)/100); })),
      row(cueAdd, cueReset), E('label', {}, 'Ou importer un fichier .vtt ',cueFile), cueRows, cueStatus);
    var captionEditor = E('details', { class:'cba-card', style:'margin:.7rem 0' },
      E('summary', { style:'font-weight:750;cursor:pointer' }, 'Sous-titres'),
      E('p', { class:'cba-sub' }, 'Ajoutez les sous-titres sur le temps de la vidéo source. Ils s’affichent à l’aperçu et sont incrustés dans le fichier exporté. Les parties coupées n’apparaissent pas.'),
      row(E('label', {}, 'Police ',captionFont), E('label', {}, 'Taille ',captionSize)),
      asrSection, E('details', { style:'margin-top:.6rem' }, E('summary', { style:'cursor:pointer' }, 'Ajuster les repères ou importer un VTT'), cueControls));
    function clearCueEdit() {
      cueEdit = null; cueText.value = ''; cueAdd.textContent = 'Ajouter le sous-titre';
      var t = Number(media.currentTime || 0);
      cueStart.value = String(Math.floor(t * 100) / 100);
      cueEnd.value = String(Math.floor(Math.min(Number.isFinite(media.duration) ? media.duration : t + 2, t + 2) * 100) / 100);
    }
    function updateCueList() {
      captions.sort(function (a,b) { return a.from - b.from; });
      cueCache.set(cueKey, captions);
      cueRows.replaceChildren.apply(cueRows, captions.map(function (c) {
        return E('li', { style:'margin:.3rem 0;overflow-wrap:anywhere' }, E('span', {}, c.from.toFixed(2) + '–' + c.to.toFixed(2) + ' s : ' + c.text),
          row(action('Modifier', function () { if (recording || applying) return; cueEdit = c; cueText.value = c.text; cueStart.value = String(c.from); cueEnd.value = String(c.to); cueAdd.textContent = 'Appliquer la modification'; cueText.focus(); }),
            action('Retirer', function () { if (recording || applying) return; captions = captions.filter(function (v) { return v !== c; }); if (cueEdit === c) clearCueEdit(); updateCueList(); })));
      }));
      clearOutput(); syncVideoCaption(); buttons();
    }
    function syncVideoCaption() {
      var sec = media.currentTime, t = videoCaptionAt(captions, sec);
      var scale = Math.min(media.clientWidth / media.videoWidth, media.clientHeight / media.videoHeight);
      if (!t || !Number.isFinite(scale) || scale <= 0) { captionCanvasPreview.hidden = true; return; }
      var w = Math.max(1, Math.round(media.videoWidth * scale));
      var h = Math.max(1, Math.round(media.videoHeight * scale));
      var pixels = Math.min(2, window.devicePixelRatio || 1);
      var pw = Math.round(w * pixels), ph = Math.round(h * pixels);
      captionCanvasPreview.style.width = w + 'px'; captionCanvasPreview.style.height = h + 'px';
      if (captionCanvasPreview.width !== pw) captionCanvasPreview.width = pw;
      if (captionCanvasPreview.height !== ph) captionCanvasPreview.height = ph;
      var ctx = captionCanvasPreview.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0,0,pw,ph);
      paintVideoCaption(ctx,pw,ph,captions,sec,captionLook,pixels);
      captionCanvasPreview.hidden = false;
    }
    function montageFrame(ctx, decoder, w, h) {
      ctx.drawImage(decoder, 0, 0, w, h);
      paintVideoCaption(ctx, w, h, captions, decoder.currentTime, captionLook);
    }
    var dlg = E('div', { class: 'cba-modal cba-keep cba-montage', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'cba-montage-title' },
      E('div', { class: 'cba-crop', style: 'max-height:calc(100dvh - 2rem);overflow:auto;width:min(760px,100%);box-sizing:border-box' },
        row(E('h2', { id: 'cba-montage-title', style: 'margin:0 auto 0 0' }, 'Couper la vidéo'), closeButton),
        E('p', { class: 'cba-sub' }, 'Choisissez un extrait, ou ajoutez plusieurs parties à conserver. Le montage crée un nouveau fichier sans toucher à l’original et ne publie rien.'),
        previewFrame, clock, captionEditor,
        row(E('label', {}, 'Début (secondes) ', posA), markA, E('label', {}, 'Fin (secondes) ', posB), markB),
        row(more), list,
        row(E('label', {}, 'Qualité de l’export ', quality)), qualityInfo,
        row(see, make), note, outputPlayer, row(fileLink, save)));
    root.appendChild(dlg); updateCueList(); closeButton.focus();
    media.src = src.href;
    if (!asrAvailable) asrStatus.textContent = 'La transcription locale n’est pas disponible dans ce navigateur. La saisie et le fichier VTT restent disponibles.';
    if (!canRecord) note.textContent = 'Vous pouvez choisir et prévisualiser la partie, mais ce navigateur ne sait pas exporter la coupe. Essayez Chrome ou Edge sur ordinateur.';
    media.addEventListener('loadedmetadata', function () {
      if (!Number.isFinite(media.duration) || !media.videoWidth) return show('Ce fichier ne permet pas de choisir une partie.');
      posA.max = posB.max = media.duration; posB.value = String(Math.floor(media.duration * 100) / 100);
      chrono(); buttons(); qualityDetails(media.videoWidth, media.videoHeight);
    });
    media.addEventListener('timeupdate', function () {
      chrono(); syncVideoCaption(); if (previewLimit !== null && media.currentTime >= previewLimit) previewNext();
    });
    media.addEventListener('seeked', syncVideoCaption);
    media.addEventListener('ended', function () { if (previewLimit !== null) previewNext(); });
    media.addEventListener('error', function () { show('La vidéo source ne peut pas être lue ici. Vérifiez le lien, la session et le format du fichier.'); });
    posA.addEventListener('input', changes); posB.addEventListener('input', changes);
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
      if (e.key === 'Tab') {
        var items = Array.from(dlg.querySelectorAll('button,input,textarea,select,summary,a,video')).filter(function (el) {
          return !el.matches(':disabled') && !el.hidden && el.getClientRects().length;
        });
        if (!items.length) return;
        if ((e.shiftKey && document.activeElement === items[0]) || (!e.shiftKey && document.activeElement === items[items.length - 1])) {
          e.preventDefault(); items[e.shiftKey ? items.length - 1 : 0].focus();
        }
      }
    });
    buttons();
    return true;

    function show(t) { if (!closed) note.textContent = t; }
    function buttons() {
      cueControls.disabled = recording || applying || !!captionReview || !!asrJob;
      captionFont.disabled = captionSize.disabled = recording || applying;
      var ready = Number.isFinite(media.duration) && !!media.videoWidth, lock = recording || applying;
      markA.disabled = markB.disabled = see.disabled = more.disabled = !ready || lock;
      Array.from(list.querySelectorAll('button')).forEach(function (b) { b.disabled = lock; });
      posA.disabled = posB.disabled = lock;
      make.disabled = !ready || lock || !canRecord || !!asrJob || !!captionReview;
      quality.disabled = !ready || lock || !canRecord;
      fileLink.hidden = !out || lock;
      if (save) { save.hidden = !out; save.disabled = lock || !!asrJob || !!captionReview; }
      asrButtons(ready, lock);
      closeButton.disabled = applying;
    }
    function chrono() { if (Number.isFinite(media.duration)) clock.textContent = 'Position : ' + media.currentTime.toFixed(2) + ' s / ' + media.duration.toFixed(2) + ' s'; }
    function clearOutput() {
      out = null; outputPlayer.pause(); outputPlayer.removeAttribute('src'); outputPlayer.hidden = true;
      if (outUrl) URL.revokeObjectURL(outUrl); outUrl = '';
      fileLink.removeAttribute('href');
    }
    function changes() {
      if (previewLimit !== null) media.pause();
      previewLimit = null;
      if (out) { clearOutput(); show('Les bornes ont changé. Créez une nouvelle coupe.'); }
      buttons();
    }
    function mark(target) { target.value = String(Math.floor(media.currentTime * 100) / 100); changes(); }
    function bounds() {
      var a = Number(posA.value), b = Number(posB.value);
      if (!posA.value || !posB.value || !Number.isFinite(a) || !Number.isFinite(b) || a < 0 || b - a < .25 || b > media.duration) {
        show('Indiquez un début et une fin valides, espacés d’au moins 0,25 seconde.'); return null;
      }
      return [a, b];
    }
    function savedParts() {
      list.textContent = '';
      segments.forEach(function (part, i) {
        var label = part[0].toFixed(2) + ' s à ' + part[1].toFixed(2) + ' s';
        var remove = action('Retirer', function () {
          segments.splice(i, 1); changes(); savedParts();
          var next = list.children[Math.min(i, list.children.length - 1)];
          if (next) next.querySelector('button').focus(); else more.focus();
        });
        remove.setAttribute('aria-label', 'Retirer la partie de ' + label);
        list.appendChild(E('li', {}, row(E('span', {}, label), remove)));
      });
      buttons();
    }
    function appendPart() {
      var part = bounds(); if (!part) return;
      if (segments.length >= 10) return show('Vous pouvez garder jusqu’à dix parties.');
      if (segments.some(function (s) { return s[0] < part[1] && part[0] < s[1]; })) return show('Cette partie chevauche déjà une partie retenue.');
      segments.push(part); segments.sort(function (a, b) { return a[0] - b[0]; }); changes(); savedParts();
      show(segments.length + ' partie' + (segments.length > 1 ? 's retenues, dans l’ordre de la vidéo.' : ' retenue.'));
    }
    function chosenParts() {
      if (segments.length) return segments.slice();
      var part = bounds(); return part ? [part] : null;
    }
    function previewNext() {
      if (previewIndex >= previewPlaylist.length) { media.pause(); previewLimit = null; return; }
      var part = previewPlaylist[previewIndex++];
      previewLimit = part[1]; media.currentTime = part[0];
      media.play().catch(function () { previewLimit = null; show('Démarrez la lecture puis réessayez l’aperçu.'); });
    }
    function preview() {
      var parts = chosenParts(); if (!parts) return;
      media.pause(); previewPlaylist = parts; previewIndex = 0; previewNext();
    }
    function close() {
      if (applying || closed) return;
      closed = true; if (cancelRecording) cancelRecording(); if (asrJob) disposeAsr();
      if (captionResize) captionResize.disconnect();
      media.pause(); media.removeAttribute('src'); clearOutput(); dlg.remove();
      if (originalFocus && originalFocus.isConnected) originalFocus.focus();
    }
    function apply() {
      if (!out || recording || applying || asrJob || captionReview || !isAdmin() || S.setup !== 'ok') return;
      applying = true; buttons(); show('Enregistrement dans le brouillon…');
      Promise.resolve().then(function () { return useFile(out); }).then(function (accepted) {
        applying = false; if (accepted === false) { buttons(); show('Le fichier n’a pas été appliqué au brouillon.'); } else close();
      }).catch(function () { applying = false; buttons(); show('La coupe n’a pas été enregistrée. Téléchargez-la ou réessayez.'); });
    }
    function record() {
      var parts = chosenParts(); if (!parts || recording || applying || asrJob || captionReview || !canRecord || !isAdmin() || S.setup !== 'ok') return;
      var range = parts[0], segmentIndex = 0, elapsed = 0, moving = false;
      var totalDuration = parts.reduce(function (n, p) { return n + p[1] - p[0]; }, 0);
      var selectedQuality = quality.value;
      if (!montageQuality(media.videoWidth, media.videoHeight, totalDuration, selectedQuality)) return show('La sélection est trop longue pour un export de 50 Mio. Gardez moins de passages.');
      recording = true; clearOutput(); buttons(); media.pause(); previewLimit = null; show('Préparation de la coupe…');
      var decoder = E('video', { playsinline: true, crossorigin: 'anonymous', preload: 'auto', style: 'position:absolute;width:1px;height:1px;opacity:0;pointer-events:none', 'aria-hidden': 'true' });
      dlg.appendChild(decoder);
      var ac, stream, recorder, raf = 0, startTimeout = 0, endTimeout = 0, chunks = [], bytes = 0, finished = false, stopping = false;
      function settle(message, file) {
        if (finished) return;
        finished = true; cancelRecording = null; clearTimeout(startTimeout); clearTimeout(endTimeout); cancelAnimationFrame(raf);
        decoder.pause(); if (recorder && recorder.state !== 'inactive') try { recorder.stop(); } catch (_) {}
        if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
        if (ac) ac.close().catch(function () {});
        decoder.removeAttribute('src'); decoder.remove(); document.removeEventListener('visibilitychange', ensureVisible);
        recording = false;
        if (closed) return;
        if (file) {
          out = file; outUrl = URL.createObjectURL(file);
          outputPlayer.src = outUrl; outputPlayer.hidden = false;
          fileLink.href = outUrl; fileLink.download = file.name;
        }
        buttons(); show(message);
      }
      function ensureVisible() { if (document.hidden) settle('Gardez la page ouverte pendant la coupe, puis réessayez.'); }
      function stop() {
        if (!recorder || finished || stopping) return;
        stopping = true; decoder.pause(); cancelAnimationFrame(raf); clearTimeout(endTimeout);
        if (recorder.state !== 'inactive') recorder.stop();
      }
      cancelRecording = function () { settle('Montage annulé.'); };
      document.addEventListener('visibilitychange', ensureVisible);
      try {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        var audioReady = ac.resume().then(function () { return true; }, function () { return false; });
        var audio = ac.createMediaElementSource(decoder), destination = ac.createMediaStreamDestination();
        audio.connect(destination);
        decoder.addEventListener('error', function () { settle('Le navigateur ne permet pas de monter ce fichier (lien privé expiré, format ou accès vidéo).'); });
        decoder.addEventListener('loadedmetadata', function () {
          if (finished) return;
          var started = false;
          function begin() {
            if (started || finished || decoder.seeking || decoder.readyState < 2) return;
            started = true;
            audioReady.then(function (soundReady) {
              if (finished) return;
              if (!soundReady || ac.state !== 'running') return settle('Le son ne peut pas être exporté par ce navigateur. Essayez Chrome ou Edge sur ordinateur.');
              return decoder.play().then(function () {
                if (finished) return;
                clearTimeout(startTimeout);
                var plan = montageQuality(decoder.videoWidth, decoder.videoHeight, totalDuration, selectedQuality);
                if (!plan) return settle('La définition de la source est inconnue ou la sélection est trop longue.');
                var w = plan.w, h = plan.h;
                qualityDetails(decoder.videoWidth, decoder.videoHeight, plan, format);
                var cv = E('canvas', { width: w, height: h }), ctx = cv.getContext('2d');
                montageFrame(ctx, decoder, w, h);
                stream = cv.captureStream(plan.fps);
                destination.stream.getAudioTracks().forEach(function (track) { stream.addTrack(track); });
                if (parts.length > 1 && (typeof window.MediaRecorder.prototype.pause !== 'function' || typeof window.MediaRecorder.prototype.resume !== 'function')) return settle('Ce navigateur exporte une partie à la fois. Essayez Chrome ou Edge pour réunir plusieurs extraits.');
                try { recorder = new MediaRecorder(stream, { mimeType: format, videoBitsPerSecond: plan.video, audioBitsPerSecond: plan.audio }); }
                catch (_) { return settle('Cet appareil ne sait pas encoder dans cette qualité. Essayez 1080p ou 720p, ou utilisez Chrome ou Edge sur ordinateur.'); }
                recorder.ondataavailable = function (e) {
                  if (finished || !e.data || !e.data.size) return;
                  bytes += e.data.size;
                  if (bytes > 50 * 1048576) { settle('L’encodage dépasse 50 Mio. Choisissez une qualité plus basse ou raccourcissez la sélection.'); return; }
                  chunks.push(e.data);
                };
                recorder.onerror = function () { settle('Le navigateur n’a pas pu encoder dans cette qualité. Choisissez une définition plus basse ou essayez sur ordinateur.'); };
                recorder.onstop = function () {
                  if (finished) return;
                  if (!bytes) return settle('Le navigateur n’a produit aucune image. Essayez une partie plus longue.');
                  var type = (recorder.mimeType || format).split(';')[0], ext = type === 'video/mp4' ? 'mp4' : 'webm';
                  qualityDetails(decoder.videoWidth, decoder.videoHeight, plan, type, bytes);
                  settle('Coupe prête. Vérifiez l’aperçu et le son avant de l’utiliser.', new File(chunks, 'montage-beplus.' + ext, { type: type }));
                };
                try { recorder.start(500); }
                catch (_) { return settle('Impossible de démarrer dans cette qualité. Choisissez une définition plus basse.'); }
                decoder.addEventListener('ended', nextPart);
                endTimeout = setTimeout(function () { settle('La lecture s’est interrompue pendant la coupe. Réessayez.'); }, totalDuration * 1500 + 30000);
                function nextPart() {
                  if (finished || stopping || moving) return;
                  if (segmentIndex >= parts.length - 1) { stop(); return; }
                  moving = true; elapsed += range[1] - range[0]; range = parts[++segmentIndex]; decoder.pause(); cancelAnimationFrame(raf);
                  var paused = function () {
                    if (finished || stopping) return;
                    function seekReady() {
                      if (finished || stopping) return;
                      decoder.play().then(function () {
                        if (finished || stopping) return;
                        montageFrame(ctx, decoder, w, h);
                        recorder.resume(); moving = false; draw();
                      }).catch(function () { settle('Impossible de reprendre la lecture à la partie suivante.'); });
                    }
                    if (Math.abs(decoder.currentTime - range[0]) < .02 && !decoder.seeking) seekReady();
                    else { decoder.addEventListener('seeked', seekReady, { once: true }); decoder.currentTime = range[0]; }
                  };
                  recorder.addEventListener('pause', paused, { once: true });
                  try { recorder.pause(); } catch (_) { settle('Le navigateur ne permet pas de réunir ces parties.'); }
                }
                function draw() {
                  if (finished || stopping) return;
                  if (decoder.currentTime >= range[1] || decoder.ended) { nextPart(); return; }
                  try { montageFrame(ctx, decoder, w, h); }
                  catch (_) { settle('Le navigateur a perdu l’accès à l’image vidéo.'); return; }
                  show('Coupe en cours : ' + Math.floor(elapsed + Math.max(0, decoder.currentTime - range[0])) + ' / ' + Math.ceil(totalDuration) + ' s. Gardez cette page ouverte.');
                  raf = requestAnimationFrame(draw);
                }
                draw();
              });
            }).catch(function () { settle('Le montage n’est pas disponible pour ce fichier dans ce navigateur. Essayez Chrome ou Edge sur ordinateur.'); });
          }
          decoder.addEventListener('seeked', begin);
          decoder.addEventListener('loadeddata', begin);
          decoder.currentTime = range[0]; begin();
        }, { once: true });
        startTimeout = setTimeout(function () { settle('Le montage n’a pas pu démarrer : vérifiez la connexion et réessayez.'); }, 25000);
        decoder.src = src.href;
      } catch (_) { settle('Ce navigateur ne permet pas d’exporter la coupe et son audio.'); }
    }
  }
  // ================= VIDÉOS : ajout simple (fichier envoyé ou lien YouTube / Vimeo / Facebook) =================
  // Visites sur les plans (contenus/visites.js)
  var VISITE_LABELS = {
    apropos: 'À propos : le phare', culture: 'Les Échappées (ex-Culture) : titre de la page et lieux à visiter', image: 'Image (plus utilisée sur la page Culture)',
    cadeauTitre: 'Cadeau de réservation : titre', cadeauTexte: 'Cadeau de réservation : explication', lieuxDeCulture: 'Lieux de culture', lieu: 'Nom du lieu', genre: 'Type de lieu (filtre)', ville: 'Ville', presentation: 'Présentation', billetterie: 'Billetterie officielle (adresse https://… ; vide = bouton « Trouver la billetterie »)', gestionnaire: 'Gestionnaire du lieu (ville, département, association…)', cadeauCasaX: 'Proposer aussi le t-shirt « Casa × gestionnaire » (seulement si un accord est signé)', histoire: 'Repère du « moment d’histoire » (gare, rade, jobourg, sme, gatteville ; vide = aucun)', photos: 'Photos sur le plan (décoché = le plan seul, sans photo)', affichage: 'Ancien réglage de présentation (remplacé par « Présentation de la page À propos »)', modeApropos: 'Présentation de la page À propos', gravureImage: 'Image principale de l’À propos (la gravure)', gravureLegende: 'Légende sous la gravure', gravureLegendeEn: 'Légende sous la gravure (anglais)', gravureCredit: 'Crédit de la gravure (auteur, source, licence)', photosImmersion: 'Photos des chapitres (Immersion BE+ et planches de la Chronique)', chapitre: 'Chapitre', credit: 'Crédit de la photo (auteur, licence)',
    lieux: 'Lieux de la visite', arrets: 'Arrêts de la visite (le premier = ouverture de la page)', cle: 'Repère du lieu (ne pas changer)', nom: 'Nom du lieu, affiché sur le plan', nomEn: 'Nom du lieu (anglais)',
    x: 'Position x sur le plan (0 = bord gauche, 941 = bord droit)', y: 'Position y sur le plan (0 = en haut, 1672 = en bas)', zoom: 'Zoom (1 = tout le plan, 3 = de près)',
    cadre: 'Style de la photo', photo: 'Photo accrochée (si « Photos sur le plan » est coché)', alt: 'Description de la photo',
    surtitre: 'Petit titre doré (au-dessus)', salle: 'Grand repère (ex. Salle 1)', titre: 'Titre', titreBandeau: 'Titre en grand bandeau blanc', chapo: 'Phrase d’accroche', texte: 'Texte (ligne vide = nouveau paragraphe)', bouton: 'Texte du bouton (vide = pas de bouton)', ouvre: 'Le bouton ouvre'
  };
  var VISITE_SELECTS = {
    genre: [['Musée', 'Musée'], ['Patrimoine', 'Patrimoine'], ['Spectacle', 'Spectacle']],
    affichage: [['immersion', 'Immersion BE+ (plein écran bleu nuit et or)'], ['phare', 'Le phare (visite sur le plan)']],
    modeApropos: [['feuille', 'La feuille de match (sans photo, signature du visiteur)'], ['gravure', 'La Chronique (autour de la gravure de la cité)'], ['immersion', 'Immersion BE+ (plein écran bleu nuit et or)'], ['phare', 'Le phare (visite sur le plan)']],
    cadre: [['', 'Automatique'], ['suspendue', 'Cadre suspendu à un clou'], ['tableau', 'Tableau doré'], ['affiche', 'Tirage à coins en laiton']],
    ouvre: [['', 'Rien (pas de bouton)'], ['expo', 'L’exposition'], ['parcours', 'Les Escales du Cotentin'], ['concours', 'Le concours photo'], ['oeuvre', 'L’œuvre du jour'], ['lieux', 'Les lieux de culture']]
  };
  // ---------- Cadeaux BE+ des jeux (contenus/recompenses.js, docs/CADEAUX-BE.md) ----------
  var REC_LABELS = {
    id: 'Identifiant (rempli tout seul ; ne plus le changer une fois le cadeau demandé)', titre: 'Nom du cadeau (ex. Carte cadeau 20 €)', type: 'Type de cadeau',
    partenaire: 'Partenaire ou commerçant (même nom que sur la page Partenaires)', valeur: 'Valeur (ex. 20 €, -15 %, 1 mois offert)',
    description: 'Description (ce que l’abonné reçoit)', conditions: 'Conditions (validité, magasin, comment l’utiliser)', img: 'Image ou logo (facultatif)',
    cout: 'Points demandés (10 000 par défaut)', stock: 'Nombre de cadeaux disponibles (0 = sans limite)', actif: 'Proposé aux abonnés (accord du partenaire obtenu)'
  };
  var REC_SELECTS = {
    type: [['carte-cadeau', 'Carte cadeau chez un partenaire'], ['offre', 'Offre commerciale (réduction, avantage)'], ['commercant', 'Bon chez un commerçant'], ['be-plus', 'Avantage BE+']]
  };
  // ---------- Bibliothèque BE+ (contenus/bibliotheque.js, docs/BIBLIOTHEQUE.md) ----------
  var BIB_LABELS = {
    id: 'Identifiant (rempli tout seul ; ne plus le changer une fois le livre vendu)', titre: 'Titre du livre', auteur: 'Auteur', genre: 'Genre ou sport (ex. Football, Récit, Entraînement)',
    resume: 'Résumé du livre', pourquoi: 'Pourquoi BE+ le recommande (facultatif)', img: 'Couverture (image verticale ; vide = couverture BE+ avec le titre)',
    format: 'Format', pages: 'Nombre de pages (facultatif)', annee: 'Année de parution (facultatif)', acces: 'Accès',
    prix: 'Prix en euros (livre payant vendu par Casa Besports, ex. 4.90)', fichier: 'Livre gratuit : le fichier PDF ou EPUB, ou son adresse chez la source',
    fichierPrive: 'Livre payant : le fichier protégé (ouvert seulement par les acheteurs)', lienAchat: 'Livre payant vendu ailleurs : lien d’achat (éditeur, librairie…)',
    extrait: 'Extrait gratuit à lire avant d’acheter (adresse, facultatif)', source: 'Source ou éditeur (Wikisource, Gallica, nom de l’éditeur…)', licence: 'Licence (Domaine public, Creative Commons, Tous droits réservés…)',
    lienSource: 'Page du livre chez la source (preuve des droits)', droitsVerifies: 'Droits vérifiés : libre de droits, accord écrit, ou livre vendu avec l’accord de l’auteur (obligatoire pour l’afficher)', actif: 'Affiché sur le site'
  };
  var BIB_SELECTS = {
    acces: [['gratuit', 'Gratuit (lecture et téléchargement libres)'], ['payant', 'Payant']],
    format: [['PDF', 'PDF'], ['EPUB', 'EPUB'], ['PDF et EPUB', 'PDF et EPUB']]
  };
  function bibType(f) {
    var ext = (/\.(pdf|epub)$/i.exec(f.name || '') || [0, ''])[1].toLowerCase();
    if (!ext && f.type === 'application/pdf') ext = 'pdf';
    if (!ext && f.type === 'application/epub+zip') ext = 'epub';
    return ext ? { ext: ext, mime: ext === 'pdf' ? 'application/pdf' : 'application/epub+zip' } : null;
  }
  // Fichier d'un livre : public (dossier livres/ du stockage « site ») ou protégé (stockage privé « bibliotheque », dossier = identifiant du livre)
  function livreField(parent, k, prive) {
    var inp = E('input', { class: 'cba-in', value: parent[k] || '', placeholder: prive ? 'Rempli par « Envoyer le fichier protégé »' : 'Adresse du PDF ou de l’EPUB, ou bouton « Envoyer le livre »', oninput: function (e) { parent[k] = e.target.value.trim(); mark(); } });
    var lab0 = prive ? 'Envoyer le fichier protégé' : 'Envoyer le livre';
    var btn = E('button', { type: 'button', class: 'cba-btn sm' }, lab0);
    var file = E('input', { type: 'file', accept: '.pdf,.epub,application/pdf,application/epub+zip', style: 'display:none', onchange: function (e) {
      var f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
      var t = bibType(f);
      if (!t) { err(new Error('Choisissez un fichier PDF ou EPUB')); return; }
      if (f.size > 50 * 1024 * 1024) { err(new Error('Fichier trop lourd (50 Mo maximum) : compressez le PDF (images moins lourdes) ou utilisez l’EPUB')); return; }
      if (!parent.id) parent.id = slug(parent.titre || f.name.replace(/\.[^.]+$/, ''));
      var nom = slug(f.name.replace(/\.[^.]+$/, '')) + '-' + Math.random().toString(36).slice(2, 6) + '.' + t.ext;
      var blob = f.type === t.mime ? f : new Blob([f], { type: t.mime });
      btn.disabled = true; btn.textContent = 'Envoi…';
      var fin = function () { btn.disabled = null; btn.textContent = lab0; };
      var envoi = prive
        ? A.db(function (c) { return c.storage.from('bibliotheque').upload(parent.id + '/' + nom, blob, { upsert: true, contentType: t.mime }); }).then(function () { return parent.id + '/' + nom; })
        : A.uploadImage(blob, 'livres/' + nom);
      envoi.then(function (u) {
        parent[k] = u; inp.value = u; if (!parent.format || parent.format === 'PDF' || parent.format === 'EPUB') parent.format = t.ext === 'pdf' ? 'PDF' : 'EPUB';
        if (prive) parent.acces = 'payant';
        mark(); fin(); toast((prive ? 'Fichier protégé enregistré' : 'Livre enregistré') + ' : pensez à « Enregistrer et publier »');
        render();
      }, function (er) {
        fin(); var m = String((er && er.message) || er);
        err(/bucket|not found|mime|type|size|large|exceed|row-level|policy/i.test(m) ? new Error('Le stockage refuse ce livre : lancez une fois supabase/bibliotheque.sql dans Supabase (voir docs/BIBLIOTHEQUE.md)') : er);
      });
    } });
    btn.addEventListener('click', function () { file.click(); });
    var aide = prive ? E('p', { class: 'cba-sub', style: 'margin:.3rem 0 0' }, 'Ce fichier n’a pas d’adresse publique : seuls les acheteurs (et vous) peuvent l’ouvrir, depuis la page Bibliothèque.') : null;
    return E('div', {}, inp, E('div', { class: 'cba-row', style: 'margin-top:.35rem' }, btn, file, !prive && parent[k] ? E('a', { href: parent[k], target: '_blank', rel: 'noopener', class: 'cba-btn sm' }, 'Ouvrir') : null), aide);
  }
  var CHAINE_LABELS = {
    titre: 'Titre de la rubrique', intro: 'Phrase sous le titre', chaines: 'Chaînes', nom: 'Nom de la chaîne', cat: 'Catégorie : competitions, docs ou france',
    sports: 'Sports (ex. Rugby, Handball)', desc: 'Une phrase de présentation', youtube: 'Identifiant de la chaîne YouTube (commence par UC)',
    lien: 'OU lien d’un autre lecteur officiel (Twitch, Dailymotion, Vimeo…)', site: 'Page officielle de la chaîne', couleur: 'Couleur de la pastille (ex. #10283a)', sigle: 'Lettres de la pastille (vide = automatique)', reserve: 'Réservée aux abonnés BE+', multiReserve: 'Multi-écran réservé aux abonnés BE+', apercuDirect: 'Proposer l’aperçu du Direct BE+ dans le multi-écran', actif: 'Affichée sur le site',
    id: 'Identifiant (court, sans espace)'
  };
  var VIDEO_LABELS = {
    url: 'La vidéo : fichier envoyé ou lien YouTube, Vimeo, Facebook…', title: 'Titre de la vidéo', dek: 'Résumé en une phrase (facultatif)',
    format: 'Format BE+ (rangée de la page Vidéos ; « Automatique » = d’après le titre)', tag: 'Discipline (ex. Football, Handball)', date: 'Date affichée (ex. 29 novembre)', dur: 'Durée (ex. 2:35, facultatif)',
    img: 'Vignette (facultatif : celle de YouTube est prise automatiquement)', alt: 'Description de la vignette (facultatif)',
    id: 'Identifiant (laissez vide : rempli automatiquement)'
  };
  function vSrc(u) { return typeof window.cbVideoSource === 'function' ? window.cbVideoSource(u) : { kind: u ? 'lien' : 'vide', thumb: '', embed: '' }; }
  function dateJour() { try { return new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }); } catch (e) { return ''; } }
  // Avant publication : on retire les fiches restées vides et on complète ce qui manque
  function videosCleanup(arr) {
    for (var i = arr.length - 1; i >= 0; i--) {
      var x = arr[i];
      if (!x || typeof x !== 'object') { arr.splice(i, 1); continue; }
      var vide = !String(x.url || '').trim() && !String(x.title || '').trim() && !String(x.dek || '').trim() && !String(x.img || '').trim();
      if (vide) { arr.splice(i, 1); continue; }
      x.url = String(x.url || '').trim();
      if (!x.title) x.title = 'Vidéo du ' + (x.date || dateJour());
      if (!x.date) x.date = dateJour();
      if (!x.id) x.id = slug(x.title) + '-' + Math.random().toString(36).slice(2, 6);
    }
  }
  // Titre d'une vidéo YouTube / Vimeo (service public oEmbed) : rempli seulement si le champ Titre est vide
  function videoTitle(url) {
    var s = vSrc(url), api = s.kind === 'youtube' ? 'https://www.youtube.com/oembed?format=json&url=' : s.kind === 'vimeo' ? 'https://vimeo.com/api/oembed.json?url=' : '';
    if (!api) return Promise.resolve(null);
    return fetch(api + encodeURIComponent(url)).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { return d || null; }, function () { return null; });
  }
  function newVideo(url, extra) {
    var it = Object.assign(clone(TEMPLATES.CASA_VIDEOS), { url: url || '', date: dateJour() }, extra || {});
    S.work.unshift(it); S.openCards = {}; S.openCards[S.key + '[0]'] = true; mark(); render();
    var b = root && root.querySelector('.cba-vid-list'); if (b) b.scrollIntoView({ block: 'start' });
    return it;
  }
  var VIDEO_ORDER = ['url', 'title', 'dek', 'tag', 'date', 'dur', 'img', 'alt', 'id'];
  function videoOrdered(x) {
    if (!x || typeof x !== 'object' || Array.isArray(x)) return x;
    var keys = Object.keys(x), want = VIDEO_ORDER.filter(function (f) { return f in x; }).concat(keys.filter(function (f) { return VIDEO_ORDER.indexOf(f) < 0; }));
    if (want.join() === keys.join()) return x;
    var o = {}; want.forEach(function (f) { o[f] = x[f]; }); return o;
  }
  // Les brouillons vidéo sont stockés à part, avec lecture et écriture réservées aux administrateurs.
  function loadVideoDrafts(st) {
    st.loading = true; st.loaded = true; st.error = false;
    A.db(function (c) {
      return c.from('be_video_brouillons').select('id,titre,description,source_path,duree_secondes,discipline,modifie_le')
        .order('modifie_le', { ascending: false }).limit(50).then(function (r) {
          if (r.error) return r;
          var store = c.storage.from('site');
          return { data: (r.data || []).map(function (x) { x.url = store.getPublicUrl(x.source_path).data.publicUrl; return x; }) };
        });
    }).then(function (rows) { if (S.videoEditorialDrafts === st && isAdmin()) st.rows = rows || []; }, function () { st.error = true; })
      .then(function () { st.loading = false; if (S.key === 'CASA_VIDEOS' && isAdmin()) render(); });
  }
  function releaseDraftReplacePreview(val) {
    if (val && val.replaceObjectUrl) { URL.revokeObjectURL(val.replaceObjectUrl); val.replaceObjectUrl = ''; val.replaceObjectFile = null; }
  }
  function videoDraftRow(st, row) {
    var val = st.active === row.id ? st.edit : null;
    function open() {
      releaseDraftReplacePreview(st.edit);
      if (val) { st.active = ''; st.edit = null; render(); return; }
      st.edits = st.edits || Object.create(null);
      st.active = row.id; st.edit = st.edits[row.id] || (st.edits[row.id] = { title: row.titre, dek: row.description, note: '', file: null }); render();
    }
    function draftSave() {
      if (!val || val.busy || !isAdmin() || !val.title.trim()) return;
      var title = val.title.trim(), dek = val.dek.trim(), touched = new Date().toISOString();
      val.busy = true; val.note = 'Enregistrement du brouillon…'; render();
      A.db(function (c) {
        return c.from('be_video_brouillons').update({ titre: title, description: dek, modifie_le: touched })
          .eq('id', row.id).eq('modifie_le', row.modifie_le).select('id');
      }).then(function (rows) {
        if (!rows || !rows.length) { val.note = 'Brouillon modifié sur un autre appareil. Rechargez la liste avant de réessayer.'; return; }
        row.titre = title; row.description = dek; row.modifie_le = touched; val.note = 'Brouillon enregistré. Rien n’a été publié.';
      }, function () { val.note = 'Enregistrement impossible. Réessayez.'; })
        .then(function () { val.busy = false; if (S.key === 'CASA_VIDEOS' && isAdmin()) render(); });
    }
    function placeInQueue(url, hasCut) {
      if (!isAdmin() || S.key !== 'CASA_VIDEOS' || st.active !== row.id || !Array.isArray(S.work)) return false;
      var seconds = Math.round(Number(row.duree_secondes));
      var dur = !hasCut && seconds > 0 ? Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0') : '';
      var item = { id: row.id, title: val.title.trim(), dek: val.dek.trim(), tag: row.discipline, dur: dur };
      var existing = S.work.find(function (x) { return x && x.id === row.id; });
      if (existing) { Object.assign(existing, item, { url: url }); mark(); render(); }
      else newVideo(url, item);
      toast('Fiche prête dans les modifications. Rien n’est public avant « Enregistrer et publier ».');
      return true;
    }
    function stage() {
      if (!val || val.busy || S.key !== 'CASA_VIDEOS' || !isAdmin() || !val.title.trim()) return;
      if (!val.file) { placeInQueue(row.url, false); return; }
      if (val.finalUrl && val.linkedFile === val.file) { placeInQueue(val.finalUrl, true); return; }
      var file = val.file, uid = A.user && A.user.id, format = adminVideoFormat(file), bytes = new Uint8Array(16);
      if (!/^[a-f0-9-]+$/i.test(uid || '') || !format || !file.size || file.size > ADMIN_VIDEO_MAX || !A.uploadArticleVideo) {
        val.note = 'Montage incompatible ou supérieur à 50 Mio. Réessayez avec un extrait plus court.'; render(); return;
      }
      window.crypto.getRandomValues(bytes);
      var nonce = Array.from(bytes, function (n) { return n.toString(16).padStart(2, '0'); }).join('');
      var path = 'redaction/' + uid + '/videos/montage-' + nonce + '.' + format;
      val.busy = true; val.note = 'Envoi du montage…'; render();
      A.uploadArticleVideo(file, path, ADMIN_VIDEO_TYPES[format], 'admin-video-draft:' + row.id, function (pc) {
        if (st.edit !== val || S.key !== 'CASA_VIDEOS') return;
        val.note = 'Envoi du montage… ' + pc + ' %';
        var line = root && root.querySelector('#cba-vid-draft-status'); if (line) line.textContent = val.note;
      }).then(function (url) {
        val.finalUrl = url; val.linkedFile = file;
        if (st.edit !== val) return;
        val.note = placeInQueue(url, true) ? 'Montage envoyé. La fiche n’est pas encore publiée.' : 'Montage envoyé. Rouvrez ce brouillon avant de publier.';
      }, function () { val.note = 'L’envoi du montage a échoué. Réessayez sans quitter cet écran.'; })
        .then(function () { val.busy = false; if (S.key === 'CASA_VIDEOS' && isAdmin()) render(); });
    }
    function replaceSourcePanel() {
      if (!val) return null;
      var uid = st.uid;
      var folder = 'redaction/' + uid + '/videos';
      var validName = /^admin-import-[a-z0-9-]+\.(mp4|mov|webm)$/;
      var videoName = /^[0-9]{8}-[a-z0-9-]+\.(mp4|mov|webm)$/;
      function isLibraryPath(path) { return path.indexOf('videos/') === 0 && videoName.test(path.slice(7)); }
      function isDraftPath(path) { return path.indexOf(folder + '/') === 0 && validName.test(path.slice(folder.length + 1)); }
      function newDraftPath(title, ext) {
        var bytes = new Uint8Array(16);
        window.crypto.getRandomValues(bytes);
        var nonce = Array.from(bytes, function (n) { return n.toString(16).padStart(2, '0'); }).join('');
        return folder + '/admin-import-' + (slug(title).slice(0,100) || 'video') + '-' + nonce + '.' + ext;
      }
      function current() {
        return isAdmin() && S.setup === 'ok' && S.key === 'CASA_VIDEOS' && A.user && A.user.id === uid &&
          S.videoEditorialDrafts === st && st.active === row.id && st.edit === val;
      }
      function draw() { if (current()) render(); }
      function loadChoices() {
        if (!current() || val.replaceLoading) return;
        val.replaceLoading = true; val.replaceError = false; draw();
        A.db(function (c) {
          var bucket = c.storage.from('site');
          function sourceList(dir, pattern, source, search) {
            var options = { limit: 100, sortBy: { column: 'created_at', order: 'desc' } };
            if (search) options.search = search;
            return bucket.list(dir, options).then(function (r) {
              if (r.error) return { error:r.error, rows:[] };
              return { rows:(r.data || []).filter(function (x) { return x && x.id && pattern.test(x.name); }).map(function (x) {
                var path = dir + '/' + x.name;
                var title = x.name.replace(/^(admin-import-|[0-9]{8}-)/, '').replace(/-[a-z0-9]{2,32}\.(mp4|mov|webm)$/, '').replace(/-/g, ' ');
                return { path:path, url:bucket.getPublicUrl(path).data.publicUrl, title:title || x.name, source:source };
              }) };
            }, function (e) { return { error:e, rows:[] }; });
          }
          return Promise.all([
            sourceList('videos', videoName, 'Vidéos'),
            sourceList(folder, validName, 'Images', 'admin-import-')
          ]).then(function (groups) {
            return { data:{ rows:groups[0].rows.concat(groups[1].rows), partial:groups.some(function (g) { return !!g.error; }) } };
          });
        }).then(function (out) {
          if (!current()) return;
          val.replaceChoices = out.rows;
          val.replaceError = out.partial;
          if (val.replaceChoice && !out.partial && !out.rows.some(function (x) { return x.path === val.replaceChoice.path; })) {
            val.replaceChoice = null; val.replaceDuration = null;
          }
        }, function () { val.replaceError = true; })
          .then(function () { val.replaceLoading = false; draw(); });
      }
      function selectFile(file) {
        if (!file || !current() || val.busy) return;
        val.replaceFile = null; val.replaceChoice = null; val.replaceUploaded = null; val.replaceDuration = null;
        var fmt = adminVideoFormat(file);
        if (!fmt || !file.size || file.size > ADMIN_VIDEO_MAX) {
          val.replaceNote = 'Choisissez un MP4, MOV ou WebM non vide de 50 Mio maximum.';
        } else { val.replaceFile = file; val.replaceNote = ''; }
        draw();
      }
      function replaceSource() {
        if (!current() || val.busy || !/^[a-f0-9-]+$/.test(uid) || (!val.replaceChoice && !val.replaceFile)) return;
        var now = new Date().toISOString(), expected = row.modifie_le, file = val.replaceFile;
        var duration = val.replaceDuration > 0 ? val.replaceDuration : null;
        var previous = row.source_path;
        var choice = val.replaceChoice, next = val.replaceUploaded || choice;
        if (next && (next.path === previous || (!isDraftPath(next.path) && !isLibraryPath(next.path)))) return;
        val.busy = true; val.replaceNote = 'Enregistrement du remplacement…'; draw();
        var replacement = next && isDraftPath(next.path) ? Promise.resolve(next) : Promise.resolve().then(function () {
          if (!current()) throw new Error('Brouillon fermé.');
          if (next && isLibraryPath(next.path)) {
            if (val.replaceCopied && val.replaceCopied.from === next.path) return val.replaceCopied;
            var ext = next.path.split('.').pop();
            var copyPath = newDraftPath(next.title, ext);
            return A.db(function (c) {
              var bucket = c.storage.from('site');
              return bucket.copy(next.path, copyPath).then(function (r) {
                return r.error ? r : { data: { from:next.path, path:copyPath, url:bucket.getPublicUrl(copyPath).data.publicUrl } };
              });
            }).then(function (media) { val.replaceCopied = media; return media; });
          }
          var ext = adminVideoFormat(file);
          if (!ext || !file.size || file.size > ADMIN_VIDEO_MAX || !A.uploadArticleVideo) throw new Error('Fichier invalide.');
          var path = newDraftPath(file.name.replace(/\.[^.]+$/, ''), ext);
          return A.uploadArticleVideo(file, path, ADMIN_VIDEO_TYPES[ext], 'admin-draft-replacement:' + row.id, function (pc) {
            if (!current()) return;
            val.replaceNote = 'Import : ' + pc + ' %';
            var el = root && root.querySelector('[data-cba-video-replacement-status]'); if (el) el.textContent = val.replaceNote;
          }).then(function (url) {
            var pathname;
            try {
              var parsed = new URL(url), config = new URL((window.CASA_SUPABASE || {}).url || location.href);
              if (parsed.protocol !== 'https:' || parsed.origin !== config.origin) throw new Error('Origine invalide.');
              pathname = parsed.pathname;
            } catch (_) { throw new Error('Adresse du fichier invalide.'); }
            var marker = '/storage/v1/object/public/site/';
            var ix = pathname.indexOf(marker);
            var actual = ix < 0 ? '' : pathname.slice(ix + marker.length);
            if (!isDraftPath(actual)) throw new Error('Adresse du fichier invalide.');
            // Le transport avec reprise peut avoir retrouvé le nom d'une tentative précédente.
            return (val.replaceUploaded = { path: actual, url: url });
          });
        });
        replacement.then(function (media) {
          if (!current()) return null;
          return A.db(function (c) {
            return c.from('be_video_brouillons').update({ source_path: media.path, duree_secondes: duration, modifie_le: now })
              .eq('id', row.id).eq('modifie_le', expected).select('id');
          }).then(function (rows) {
            if (!rows || !rows.length) {
              val.replaceNote = 'Brouillon modifié ailleurs. Actualisez la liste avant de réessayer. L’original est conservé.';
              return;
            }
            row.source_path = media.path; row.url = media.url; row.duree_secondes = duration; row.modifie_le = now;
            val.file = null; val.finalUrl = ''; val.linkedFile = null;
            releaseDraftReplacePreview(val);
            val.replaceOpen = false; val.replaceFile = null; val.replaceChoice = null; val.replaceUploaded = null; val.replaceCopied = null;
            var pending = current() && Array.isArray(S.work) && S.work.find(function (x) { return x && x.id === row.id; });
            if (pending && !(window.CASA_VIDEOS || []).some(function (x) { return x && x.id === row.id; })) {
              Object.assign(pending, { url: media.url, dur: '' });
              mark();
            }
            val.note = 'Vidéo remplacée dans le brouillon. Titre et texte conservés. Rien n’a été publié ; l’ancien fichier reste dans le stockage.';
          });
        }).catch(function () { val.replaceNote = 'Le remplacement a échoué. Le brouillon et le fichier initial restent inchangés.'; })
          .then(function () { val.busy = false; draw(); });
      }
      var toggle = E('button', { type: 'button', class: 'cba-btn', disabled: val.busy, 'aria-expanded': String(!!val.replaceOpen), onclick: function () {
        val.replaceOpen = !val.replaceOpen;
        if (!val.replaceOpen) releaseDraftReplacePreview(val);
        if (val.replaceOpen && !val.replaceLoading) loadChoices(); else draw();
      } }, val.replaceOpen ? 'Fermer le remplacement' : 'Remplacer la vidéo');
      if (!val.replaceOpen) return toggle;
      var choices = (val.replaceChoices || []).filter(function (x) { return x.path !== row.source_path; });
      var select = E('select', { class: 'cba-in', 'aria-label': 'Vidéo déjà importée', disabled: val.busy || val.replaceLoading, onchange: function (e) {
        if (!current() || val.busy) return;
        var path = e.target.value;
        val.replaceChoice = choices.find(function (x) { return x.path === path; }) || null;
        val.replaceFile = null; val.replaceUploaded = null; val.replaceDuration = null; val.replaceNote = ''; draw();
      } }, E('option', { value: '' }, 'Choisir dans les vidéos importées'), choices.map(function (x) {
        return E('option', { value: x.path, selected: !!(val.replaceChoice && val.replaceChoice.path === x.path) }, x.source + ' · ' + x.title);
      }));
      var input = E('input', { type: 'file', accept: 'video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm', disabled: val.busy, 'aria-label': 'Importer une autre vidéo', onchange: function (e) {
        var file = e.target.files && e.target.files[0]; e.target.value = ''; selectFile(file);
      } });
      var chosen = val.replaceChoice || val.replaceUploaded;
      var previewUrl = chosen && chosen.url;
      if (val.replaceFile && !previewUrl) {
        // La sélection du fichier seul n’envoie rien. Ne créer qu’une URL locale par fichier sélectionné.
        if (val.replaceObjectFile !== val.replaceFile) {
          if (val.replaceObjectUrl) URL.revokeObjectURL(val.replaceObjectUrl);
          val.replaceObjectFile = val.replaceFile; val.replaceObjectUrl = URL.createObjectURL(val.replaceFile);
        }
        previewUrl = val.replaceObjectUrl;
      } else releaseDraftReplacePreview(val);
      return E('section', { class: 'cba-card', 'aria-label': 'Remplacer la vidéo du brouillon', style: 'margin-top:.65rem;overflow-wrap:anywhere' },
        toggle,
        E('p', { class: 'cba-sub' }, 'Choisissez une vidéo envoyée depuis Vidéos ou Images, ou un nouveau fichier MP4, MOV ou WebM (50 Mio maximum). Le titre, le texte et l’ancien fichier restent inchangés.'),
        E('label', {}, 'Vidéo déjà importée ', select),
        E('button', { type:'button', class:'cba-btn sm', disabled:val.busy || val.replaceLoading, onclick:loadChoices }, 'Actualiser les imports'),
        val.replaceLoading ? E('p', { role: 'status' }, 'Chargement des vidéos importées…') :
          val.replaceError ? E('p', { role:'status' }, 'Une partie de la liste est indisponible. Actualisez les imports pour réessayer.') :
            !choices.length ? E('p', {}, 'Aucune autre vidéo importée disponible.') : null,
        E('label', { style: 'display:block;margin:.45rem 0' }, 'Importer un autre fichier ', input),
        val.replaceFile ? E('p', {}, val.replaceFile.name) : null,
        previewUrl ? E('video', { src: previewUrl, controls: true, playsinline: true, preload: 'metadata', style: 'max-width:100%;width:320px;max-height:300px;display:block;background:#10283a',
          onloadedmetadata: function (e) { if (current() && Number.isFinite(e.target.duration) && e.target.duration > 0) val.replaceDuration = e.target.duration; } }) : null,
        val.replaceFile && !val.replaceUploaded ? E('p', { class: 'cba-note' }, 'Le nouveau fichier sera accessible à toute personne qui possède son lien après l’import. La fiche vidéo, elle, restera en brouillon.') : null,
        E('button', { type: 'button', class: 'cba-btn pri', disabled: val.busy || val.replaceLoading || (!val.replaceChoice && !val.replaceFile), onclick: replaceSource },
          val.replaceFile && !val.replaceUploaded ? 'Importer avec un lien public et remplacer' : 'Confirmer le remplacement'),
        E('p', { role: 'status', 'data-cba-video-replacement-status': '' }, val.replaceNote || ''));
    }
    var montage = function () {
      var m = window.CasaAdmin && window.CasaAdmin.openVideoMontage;
      if (!m) return;
      m(row.url, function (file) {
        if (st.edit !== val || !isAdmin()) return false;
        val.file = file; val.finalUrl = ''; val.linkedFile = null; val.note = 'Montage prêt sur cet appareil. Rien n’a été envoyé.'; render(); return true;
      });
    };
    return E('section', pickAttrs({ class: 'cba-card' }, 'brouillon vidéo', row.id, row.titre, row),
      E('div', { class: 'cba-row', style: 'justify-content:space-between;flex-wrap:wrap' },
        E('strong', {}, row.titre), E('button', { type: 'button', class: 'cba-btn sm', 'aria-expanded': String(!!val), disabled: !!(val && val.busy), onclick: open }, val ? 'Replier' : 'Ouvrir le brouillon')),
      val ? E('div', { style: 'margin-top:.7rem' },
        E('label', { class: 'cba-lbl' }, 'Titre', E('input', { class: 'cba-in', value: val.title, maxlength: 240, oninput: function (e) { val.title = e.target.value; } })),
        E('label', { class: 'cba-lbl' }, 'Texte de présentation', E('textarea', { class: 'cba-in', rows: 4, maxlength: 5000, oninput: function (e) { val.dek = e.target.value; } }, val.dek)),
        E('video', { src: row.url, controls: true, playsinline: true, preload: 'metadata', style: 'width:100%;max-width:380px;max-height:430px;display:block;background:#10283a' }),
        E('div', { class: 'cba-row', style: 'flex-wrap:wrap;margin-top:.7rem' },
          E('button', { type: 'button', class: 'cba-btn', disabled: val.busy, onclick: draftSave }, 'Enregistrer le brouillon'),
          window.CasaAdmin.openVideoMontage ? E('button', { type: 'button', class: 'cba-btn', disabled: val.busy, onclick: montage }, 'Choisir un passage et monter') : null,
          val.file ? E('button', { type: 'button', class: 'cba-btn', disabled: val.busy, onclick: function () { val.file = null; val.note = 'Original conservé.'; render(); } }, 'Garder l’original') : null,
          E('button', { type: 'button', class: 'cba-btn pri', disabled: val.busy, onclick: stage }, val.file ? 'Envoyer le montage et préparer la fiche' : 'Préparer la fiche à publier')),
        E('p', { class: 'cba-sub' }, val.file ? 'L’envoi rend le fichier accessible par son lien. La fiche reste invisible jusqu’à « Enregistrer et publier ».' : 'La fiche reste invisible jusqu’à « Enregistrer et publier ». Ne partagez pas le lien du fichier original avant validation.'),
        E('p', { id: 'cba-vid-draft-status', role: 'status' }, val.note), replaceSourcePanel()) : null);
  }
  function videoEditorialDrafts() {
    var uid = A.user && A.user.id;
    if (!isAdmin() || !uid || !A.db || S.setup !== 'ok') return null;
    var st = S.videoEditorialDrafts;
    if (!st || st.uid !== uid) st = S.videoEditorialDrafts = { uid: uid, rows: [] };
    if (!st.loaded) loadVideoDrafts(st);
    var online = Array.isArray(window.CASA_VIDEOS) ? window.CASA_VIDEOS : [];
    var list = st.rows.filter(function (row) { return !online.some(function (v) { return v && v.id === row.id; }); });
    return E('section', { class: 'cba-card', 'aria-label': 'Brouillons vidéo non publiés' },
      E('div', { class: 'cba-row', style: 'justify-content:space-between' },
        E('h2', { style: 'margin:0' }, 'Brouillons vidéo'),
        E('button', { type: 'button', class: 'cba-btn sm', disabled: !!st.loading, onclick: function () { loadVideoDrafts(st); render(); } }, 'Actualiser')),
      st.loading ? E('p', {}, 'Chargement des brouillons…') : null,
      st.error ? E('p', { role: 'status' }, 'Brouillons temporairement indisponibles.') : null,
      !st.loading && !st.error && !list.length ? E('p', { class: 'cba-sub' }, 'Aucun brouillon vidéo non publié.') : null,
      list.map(function (row) { return videoDraftRow(st, row); }));
  }
  function viewVideos() {
    var arr = S.work;
    for (var i = 0; i < arr.length; i++) arr[i] = videoOrdered(arr[i]);
    var linkIn = E('input', { class: 'cba-in', type: 'url', inputmode: 'url', placeholder: 'Collez ici le lien (https://youtu.be/…, https://vimeo.com/…, Facebook…)', style: 'flex:1 1 260px' });
    var addLink = function () {
      var u = String(linkIn.value || '').trim();
      if (!/^https?:\/\//i.test(u)) { toast('Collez un lien complet qui commence par https://', true); linkIn.focus(); return; }
      var it = newVideo(u);
      toast('Vidéo ajoutée en tête : ajoutez un titre puis « Enregistrer et publier »');
      videoTitle(u).then(function (d) { if (d && d.title && !it.title) { it.title = d.title; if (!it.img && d.thumbnail_url && vSrc(u).kind === 'vimeo') it.img = d.thumbnail_url; render(); } });
    };
    linkIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); addLink(); } });
    var upBtn = E('button', { type: 'button', class: 'cba-btn pri' }, 'Envoyer un fichier vidéo');
    var file = E('input', { type: 'file', accept: 'video/*,.mp4,.webm,.mov,.mkv,.avi,.m4v', style: 'display:none', onchange: function (e) {
      var f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
      upBtn.disabled = true; upBtn.textContent = 'Envoi de la vidéo…';
      uploadVideo(f).then(function (u) {
        upBtn.disabled = null; upBtn.textContent = 'Envoyer un fichier vidéo';
        newVideo(u, { title: String(f.name || '').replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() });
        toast('Vidéo envoyée et ajoutée en tête : vérifiez le titre puis « Enregistrer et publier »');
      }, function (er) { upBtn.disabled = null; upBtn.textContent = 'Envoyer un fichier vidéo'; err(er); });
    } });
    upBtn.addEventListener('click', function () { file.click(); });
    var vides = arr.filter(function (x) { return x && typeof x === 'object' && !x.url && !x.title; }).length;
    return E('div', {},
      videoEditorialDrafts(),
      E('div', { class: 'cba-card', style: 'border-width:2px' },
        E('strong', { style: 'display:block;font-size:1.1rem;margin-bottom:.3rem' }, '+ Ajouter une vidéo'),
        E('p', { class: 'cba-sub', style: 'margin:0 0 .7rem' }, 'Deux façons, au choix. La vidéo s’ajoute en tête de liste, se lit directement sur la page Vidéos du site et de l’application, puis cliquez sur « Enregistrer et publier ».'),
        E('label', { class: 'cba-lbl', style: 'margin-top:0' }, '1. Un fichier de votre ordinateur ou de votre téléphone (.mp4, 50 Mo maximum)'),
        E('div', { class: 'cba-row' }, upBtn, file),
        E('label', { class: 'cba-lbl' }, '2. Ou un lien YouTube, Vimeo, Dailymotion, Facebook, Instagram…'),
        E('div', { class: 'cba-row' }, linkIn, E('button', { type: 'button', class: 'cba-btn pri', onclick: addLink }, 'Ajouter ce lien')),
        E('p', { class: 'cba-sub', style: 'margin:.6rem 0 0' }, 'Vidéo plus lourde que 50 Mo : publiez-la sur la chaîne YouTube de Casa Besports (même en « non répertoriée ») et collez son lien ici.')),
      vides ? E('p', { class: 'cba-sub' }, vides + ' fiche' + (vides > 1 ? 's' : '') + ' vide' + (vides > 1 ? 's' : '') + ' : elle' + (vides > 1 ? 's seront retirées' : ' sera retirée') + ' automatiquement à la publication.') : null,
      E('div', { class: 'cba-vid-list' }, arr.length ? E('div', { class: 'cba-lbl' }, 'Vidéos en ligne (' + arr.length + ')') : E('p', { class: 'cba-sub' }, 'Aucune vidéo pour l’instant.'), field({ v: arr }, 'v', S.key, S.key, true)));
  }
  // Champ « La vidéo » : lien collé ou fichier envoyé, avec aperçu
  function videoUrlField(parent, k) {
    var box = E('div', { style: 'margin-top:.4rem' });
    var show = function () {
      box.innerHTML = '';
      var u = String(parent[k] || '').trim(), s = vSrc(u);
      if (s.kind === 'fichier') box.appendChild(E('video', { controls: true, preload: 'metadata', playsinline: true, src: u, style: 'width:100%;max-width:360px;background:#000' }));
      else if (s.embed) box.appendChild(E('iframe', { src: s.embed, title: 'Aperçu', loading: 'lazy', allow: 'encrypted-media; picture-in-picture; fullscreen', allowfullscreen: true, style: 'width:100%;max-width:360px;aspect-ratio:16/9;border:0;background:#000;display:block' }));
      else if (s.kind === 'lien') box.appendChild(E('p', { class: 'cba-sub', style: 'margin:0' }, 'Lien externe : sur le site, la vignette ouvre la vidéo dans un nouvel onglet.'));
    };
    var inp = E('input', { class: 'cba-in', value: parent[k] || '', placeholder: 'Lien YouTube / Vimeo, ou bouton « Envoyer un fichier vidéo »', onchange: show, oninput: function (e) { parent[k] = e.target.value.trim(); mark(); } });
    var btn = E('button', { type: 'button', class: 'cba-btn sm' }, 'Envoyer un fichier vidéo');
    var file = E('input', { type: 'file', accept: 'video/*,.mp4,.webm,.mov,.mkv,.avi,.m4v', style: 'display:none', onchange: function (e) {
      var f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
      btn.disabled = true; btn.textContent = 'Envoi…';
      uploadVideo(f).then(function (u) { parent[k] = u; inp.value = u; mark(); show(); btn.disabled = null; btn.textContent = 'Envoyer un fichier vidéo'; toast('Vidéo envoyée : pensez à « Enregistrer et publier »'); },
        function (er) { btn.disabled = null; btn.textContent = 'Envoyer un fichier vidéo'; err(er); });
    } });
    btn.addEventListener('click', function () { file.click(); });
    show();
    return E('div', {}, inp, E('div', { class: 'cba-row', style: 'margin-top:.35rem' }, btn, file), box);
  }
  // Loupe compacte des listes de l'admin : un bouton 🔍 qui s'ouvre en champ ; filtre sans recharger (nom, titre, ville, discipline…)
  var LQ = {};
  var LOUPE_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>';
  function sansAccent(t) { return String(t == null ? '' : t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function loupeListe(arr, items) {
    var key = S.key;
    var texte = arr.map(function (x, i) { return sansAccent([itemTitle(x, i)].concat(x && typeof x === 'object' ? ['name', 'nom', 'title', 'titre', 'city', 'ville', 'sport', 'discipline', 'club', 'cat', 'categorie', 'niveau', 'level'].map(function (f) { return typeof x[f] === 'string' ? x[f] : ''; }) : []).join(' ')); });
    var info = E('span', { class: 'cba-lp-n', 'aria-live': 'polite' });
    var inp = E('input', { class: 'cba-in cba-lp-in', type: 'search', placeholder: 'Taper un nom…', 'aria-label': 'Rechercher dans la liste', autocomplete: 'off', value: LQ[key] || '' });
    var box = E('div', { class: 'cba-lp' + (LQ[key] ? ' is-open' : '') });
    var applique = function () {
      var q = sansAccent(inp.value).trim(); LQ[key] = inp.value; var n = 0;
      items.forEach(function (el, i) { var ok = !q || q.split(/\s+/).every(function (m) { return texte[i].indexOf(m) >= 0; }); el.style.display = ok ? '' : 'none'; if (ok) n++; });
      info.textContent = q ? (n ? n + ' sur ' + arr.length : 'Aucun résultat') : '';
    };
    var btn = E('button', { type: 'button', class: 'cba-btn sm cba-lp-b', title: 'Rechercher', 'aria-label': 'Rechercher dans la liste', onclick: function () {
      if (box.classList.contains('is-open') && !inp.value) { box.classList.remove('is-open'); return; }
      box.classList.add('is-open'); inp.focus();
    } });
    btn.innerHTML = LOUPE_SVG;
    var fermer = E('button', { type: 'button', class: 'cba-btn sm cba-lp-x', title: 'Effacer', 'aria-label': 'Effacer la recherche', onclick: function () { inp.value = ''; applique(); box.classList.remove('is-open'); } }, '✕');
    inp.addEventListener('input', applique);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Escape') { inp.value = ''; applique(); box.classList.remove('is-open'); } });
    box.appendChild(btn); box.appendChild(inp); box.appendChild(info); box.appendChild(fermer);
    setTimeout(applique, 0);
    return box;
  }
  // Une suppression groupée ne modifie que le brouillon de produits en cours.
  var produitsRetires = new WeakMap();
  function outilsProduits(arr, loupe, rerender) {
    var action = null;
    if (arr.length) {
      action = E('button', { type: 'button', class: 'cba-btn sm dan', disabled: S.busy,
        style: 'margin-left:auto', onclick: function () {
          if (S.busy || S.key !== 'CASA_PRODUITS' || arr !== S.work || !arr.length) return;
          var n = arr.length;
          var msg = n === 1 ? 'Supprimer la seule fiche produit ?' : 'Supprimer les ' + n + ' fiches produits de la boutique ?';
          if (!confirm(msg + '\n\nToutes les collections sont concernées, y compris les fiches masquées par la recherche. Les commandes sont conservées.\n\nLa suppression prendra effet après publication.')) return;
          produitsRetires.set(arr, arr.splice(0));
          delete LQ.CASA_PRODUITS;
          rerender();
        } }, 'Tout supprimer (' + arr.length + ')');
    } else if (produitsRetires.has(arr)) {
      action = E('button', { type: 'button', class: 'cba-btn sm', disabled: S.busy,
        onclick: function () {
          if (S.busy || arr !== S.work || arr.length || !produitsRetires.has(arr)) return;
          produitsRetires.get(arr).forEach(function (item) { arr.push(item); });
          produitsRetires.delete(arr);
          rerender();
        } }, 'Annuler la suppression');
    }
    return action ? E('div', { style: 'display:flex;align-items:baseline;gap:.5rem;flex-wrap:wrap;margin-bottom:.6rem' },
      loupe || (arr.length ? null : E('span', { role: 'status' }, 'Catalogue vide. Publiez pour confirmer.')), action) : loupe;
  }
  function listField(parent, k, label, path, top) {
    var arr = parent[k];
    var rerender = function () { mark(); render(); };
    var root0 = path === S.key;
    var prims = arr.length ? arr.every(function (x) { return x == null || typeof x !== 'object'; }) : (!root0 && /^(points|paragraphes|paragraphesEn|manifeste|manifesteEn|appel|appelEn|avantages|gallery|colors|sizes|clubs|perks|options)$/.test(String(k)));
    var tools = function (i) {
      var mv = function (d) { var j = i + d; if (j < 0 || j >= arr.length) return; var t = arr[i]; arr[i] = arr[j]; arr[j] = t; rerender(); };
      return E('span', { class: 'cba-tools' },
        E('button', { type: 'button', class: 'cba-btn sm', title: 'Monter', 'aria-label': 'Monter', onclick: function (e) { e.preventDefault(); mv(-1); } }, '↑'),
        E('button', { type: 'button', class: 'cba-btn sm', title: 'Descendre', 'aria-label': 'Descendre', onclick: function (e) { e.preventDefault(); mv(1); } }, '↓'),
        prims ? null : E('button', { type: 'button', class: 'cba-btn sm', title: 'Dupliquer', 'aria-label': 'Dupliquer', onclick: function (e) { e.preventDefault(); var c = clone(arr[i]); if (c && c.id) c.id = c.id + '-copie'; arr.splice(i + 1, 0, c); rerender(); } }, E('span', { class: 'cba-ico', 'aria-hidden': 'true' }, '⧉'), E('span', { class: 'cba-l' }, 'Dupliquer')),
        E('button', { type: 'button', class: 'cba-btn sm dan', title: 'Supprimer', 'aria-label': 'Supprimer', onclick: function (e) { e.preventDefault(); if (!confirm('Supprimer « ' + itemTitle(arr[i], i) + ' » ?')) return; arr.splice(i, 1); rerender(); } }, E('span', { class: 'cba-ico', 'aria-hidden': 'true' }, '✕'), E('span', { class: 'cba-l' }, 'Supprimer')));
    };
    var items = arr.map(function (x, i) {
      if (prims) return E('div', { class: 'cba-row', style: 'align-items:flex-start;margin:.35rem 0' }, E('div', { style: 'flex:1 1 240px;min-width:0' }, prim(arr, i, '')), tools(i));
      var p = path + '[' + i + ']';
      var attrs = { open: S.openCards[p] || null };
      if (root0) attrs = pickAttrs(attrs, 'fiche', x, itemTitle(x, i), arr);
      var d = E('details', attrs, E('summary', {}, E('span', { class: 'cba-sum-n' }, String(i + 1)), E('span', { class: 'cba-sum-t' }, itemTitle(x, i)), tools(i), E('span', { class: 'cba-sum-c', 'aria-hidden': 'true' }, '›')), E('div', { class: 'inner' }, field(arr, i, '', p, true)));
      d.addEventListener('toggle', function () { S.openCards[p] = d.open; });
      return d;
    });
    var addNew = function (atTop) {
      var tpl = root0 && TEMPLATES[S.key] ? clone(TEMPLATES[S.key]) : arr.length ? blank(arr[0]) : NESTED[k] ? clone(NESTED[k]) : '';
      if (root0 && S.key === 'CASA_PRODUITS') produitsRetires.delete(arr);
      if (atTop) { arr.unshift(tpl); S.openCards[path + '[0]'] = true; } else { arr.push(tpl); S.openCards[path + '[' + (arr.length - 1) + ']'] = true; }
      rerender();
    };
    var canAdd = prims || arr.length || (root0 && TEMPLATES[S.key]) || NESTED[k];
    var head = top ? null : E('div', { class: 'cba-lbl' }, label + ' (' + arr.length + ')');
    // Loupe : retrouver un élément en tapant son nom (clubs, joueurs, partenaires…), dès 6 éléments dans la liste
    var loupe = root0 && !prims && arr.length >= 6 ? loupeListe(arr, items) : null;
    return E('div', { style: top ? '' : 'margin:.4rem 0' }, head,
      root0 && canAdd && S.key === 'CASA_ARTICLES' ? E('button', { type: 'button', class: 'cba-btn pri', style: 'margin-bottom:.5rem', onclick: function () { addNew(true); } }, '+ Nouvel article (en tête)') : null,
      canAdd && S.key !== 'CASA_ARTICLES' ? E('button', { type:'button', class:'cba-btn sm cba-add', style:'margin-bottom:.6rem', onclick:function(){addNew(true);} }, '+ Ajouter') : null,
      root0 && S.key === 'CASA_PRODUITS' ? outilsProduits(arr, loupe, rerender) : loupe,
      items,
      canAdd ? (S.key !== 'CASA_ARTICLES' ? null : E('button', { type: 'button', class: 'cba-btn sm cba-add', style: 'margin-top:.3rem', onclick: function () { addNew(false); } }, '+ Ajouter')) : E('p', { style: 'color:var(--muted);font-size:13px' }, 'Liste vide.'));
  }

  // ================= ROGNAGE =================
  // cropImage(source, { ratio, file }) → Promise<File|null> (null = annulé). source : adresse d'image ou File.
  // Avec opts.file, un bouton « Envoyer sans rogner » renvoie le fichier d'origine.
  var RATIOS = [['16:9', 16 / 9, 'Article, une'], ['4:3', 4 / 3, 'Photo classique'], ['3:2', 3 / 2, 'Reflex'], ['1:1', 1, 'Carré, réseaux'], ['4:5', 4 / 5, 'Portrait, Instagram'], ['3:4', 3 / 4, 'Portrait'], ['9:16', 9 / 16, 'Story'], ['orig', 0, 'Format d’origine']];
  var lastRatio = '16:9';
  function cropImage(source, opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      var url = typeof source === 'string' ? source : URL.createObjectURL(source);
      var name = (opts.file && opts.file.name) || (typeof source === 'string' ? decodeURIComponent(source.split('?')[0].split('/').pop() || 'image') : source.name || 'image');
      var im = new Image(); if (typeof source === 'string' && !/^(blob:|data:)/.test(url)) im.crossOrigin = 'anonymous';
      var liste = opts.extraRatio ? [opts.extraRatio].concat(RATIOS) : RATIOS, maxOut = opts.maxW || 1600;
      var st = { rk: opts.ratio || lastRatio, rot: 0, zoom: 1, ox: 0, oy: 0, W: 0, H: 0 };
      var done = false;
      var finish = function (v) { if (done) return; done = true; m.remove(); if (typeof source !== 'string') URL.revokeObjectURL(url); window.removeEventListener('resize', layout); resolve(v); };
      var cv = E('canvas', { class: 'cba-crop-cv', 'aria-label': 'Zone de rognage : faites glisser la photo pour la cadrer' });
      var stage = E('div', { class: 'cba-crop-stage' }, cv);
      var zoom = E('input', { type: 'range', min: '1', max: '4', step: '0.01', value: '1', 'aria-label': 'Zoom', style: 'flex:1 1 160px', oninput: function (e) { setZoom(Number(e.target.value)); } });
      var info = E('span', { style: 'font-size:13px;color:var(--muted,#666)' });
      var chips = E('div', { class: 'cba-row', style: 'margin:.5rem 0' });
      var okBtn = E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { exportCrop(); } }, opts.file ? 'Rogner et envoyer' : 'Enregistrer la photo rognée');
      var box = E('div', { class: 'cba-crop' },
        E('div', { class: 'cba-row', style: 'justify-content:space-between' }, E('strong', { style: 'font-size:1.1rem' }, 'Rogner la photo'), E('button', { type: 'button', class: 'cba-btn', onclick: function () { finish(null); } }, 'Annuler')),
        E('p', { class: 'cba-sub', style: 'margin:.3rem 0 0' }, 'Choisissez un format, puis faites glisser la photo et zoomez pour la cadrer.'),
        chips, stage,
        E('div', { class: 'cba-row', style: 'margin-top:.6rem' }, E('span', { style: 'font-weight:800' }, 'Zoom'), zoom,
          E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { st.rot = (st.rot + 90) % 360; reset(); } }, 'Pivoter ⟳'),
          E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { reset(); } }, 'Recentrer')),
        E('div', { class: 'cba-row', style: 'margin-top:.8rem' }, okBtn,
          opts.file ? E('button', { type: 'button', class: 'cba-btn', onclick: function () { finish(opts.file); } }, 'Envoyer sans rogner') : null, info));
      var m = E('div', { class: 'cba-modal cba-keep', onclick: function (e) { if (e.target === m) finish(null); } }, box);
      (opts.dans || root || document.body).appendChild(m);
      function ratio() { var r = liste.find(function (x) { return x[0] === st.rk; }); return r && r[1] ? r[1] : iw() / ih(); }
      function iw() { return st.rot % 180 ? im.naturalHeight : im.naturalWidth; }
      function ih() { return st.rot % 180 ? im.naturalWidth : im.naturalHeight; }
      function scale() { return Math.max(st.W / iw(), st.H / ih()) * st.zoom; }
      function clamp() { var s = scale(); st.ox = Math.min(0, Math.max(st.W - iw() * s, st.ox)); st.oy = Math.min(0, Math.max(st.H - ih() * s, st.oy)); }
      function drawTo(ctx, W, H, s, ox, oy) {
        ctx.save(); ctx.translate(ox, oy); ctx.scale(s, s);
        if (st.rot === 90) { ctx.translate(im.naturalHeight, 0); ctx.rotate(Math.PI / 2); }
        else if (st.rot === 180) { ctx.translate(im.naturalWidth, im.naturalHeight); ctx.rotate(Math.PI); }
        else if (st.rot === 270) { ctx.translate(0, im.naturalWidth); ctx.rotate(-Math.PI / 2); }
        ctx.drawImage(im, 0, 0); ctx.restore();
      }
      function draw() {
        var ctx = cv.getContext('2d'); ctx.clearRect(0, 0, cv.width, cv.height);
        drawTo(ctx, st.W, st.H, scale(), st.ox, st.oy);
        // repères des tiers
        ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1; ctx.beginPath();
        [1, 2].forEach(function (i) { ctx.moveTo(st.W * i / 3, 0); ctx.lineTo(st.W * i / 3, st.H); ctx.moveTo(0, st.H * i / 3); ctx.lineTo(st.W, st.H * i / 3); }); ctx.stroke();
        var s = scale(), w = Math.round(Math.min(maxOut, st.W / s)), h = Math.round(w / ratio());
        info.textContent = 'Résultat : ' + w + ' × ' + h + ' px' + (w < 800 ? ' · photo un peu petite, elle peut paraître floue' : '');
      }
      function layout() {
        var maxW = Math.min(stage.clientWidth || 600, 760), maxH = Math.max(220, Math.min(window.innerHeight * 0.55, 520)), r = ratio();
        var W = maxW, H = W / r; if (H > maxH) { H = maxH; W = H * r; }
        var cx = st.W ? (st.W / 2 - st.ox) / (iw() * scale()) : 0.5, cy = st.H ? (st.H / 2 - st.oy) / (ih() * scale()) : 0.5;
        st.W = Math.round(W); st.H = Math.round(H); cv.width = st.W; cv.height = st.H; cv.style.width = st.W + 'px'; cv.style.height = st.H + 'px';
        var s = scale(); st.ox = st.W / 2 - cx * iw() * s; st.oy = st.H / 2 - cy * ih() * s; clamp(); draw();
      }
      function reset() { st.zoom = 1; zoom.value = '1'; st.W = 0; st.H = 0; layout(); }
      function setZoom(z) {
        var s0 = scale(), cx = (st.W / 2 - st.ox) / s0, cy = (st.H / 2 - st.oy) / s0;
        st.zoom = Math.max(1, Math.min(4, z)); var s = scale(); st.ox = st.W / 2 - cx * s; st.oy = st.H / 2 - cy * s; clamp(); draw();
      }
      function chipsRender() {
        chips.textContent = '';
        liste.forEach(function (r) { add(chips, E('button', { type: 'button', class: 'cba-chip', 'aria-pressed': String(st.rk === r[0]), title: r[2], onclick: function () { st.rk = r[0]; if (r !== opts.extraRatio) lastRatio = r[0]; chipsRender(); reset(); } }, r[0] === 'orig' ? 'Original' : r[0], E('span', { class: 'cba-chip-sub' }, r[2]))); });
      }
      function exportCrop() {
        var s = scale(), sw = st.W / s, outW = Math.round(Math.min(maxOut, sw)), outH = Math.round(outW / ratio()), k = outW / st.W;
        var out = document.createElement('canvas'); out.width = outW; out.height = outH;
        var ctx = out.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, outW, outH);
        drawTo(ctx, outW, outH, s * k, st.ox * k, st.oy * k);
        okBtn.disabled = true; okBtn.textContent = 'Préparation…';
        try {
          out.toBlob(function (b) {
            if (!b) { okBtn.disabled = false; okBtn.textContent = 'Réessayer'; toast('Rognage impossible', true); return; }
            finish(new File([b], name.replace(/\.[^.]+$/, '') + '-rognee.jpg', { type: 'image/jpeg' }));
          }, 'image/jpeg', opts.qualite || 0.86);
        } catch (e) { finish(null); toast('Cette image vient d’un autre site et ne peut pas être rognée ici : enregistrez-la sur votre appareil, puis utilisez « Envoyer une photo ».', true); }
      }
      // glisser (souris, doigt) et molette
      var drag = null;
      cv.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY, ox: st.ox, oy: st.oy }; try { cv.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); });
      cv.addEventListener('pointermove', function (e) { if (!drag) return; st.ox = drag.ox + e.clientX - drag.x; st.oy = drag.oy + e.clientY - drag.y; clamp(); draw(); });
      cv.addEventListener('pointerup', function () { drag = null; }); cv.addEventListener('pointercancel', function () { drag = null; });
      cv.addEventListener('wheel', function (e) { e.preventDefault(); var z = st.zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08); zoom.value = String(Math.max(1, Math.min(4, z))); setZoom(z); }, { passive: false });
      im.onload = function () {
        chipsRender(); reset(); window.addEventListener('resize', layout);
        // Cadrage de départ proposé (assistant IA) : centre (0 à 1) et zoom
        var c = opts.centre; if (c && st.W) { setZoom(Number(c.zoom) || 1); var s = scale(); st.ox = st.W / 2 - Math.max(0, Math.min(1, Number(c.x) || 0.5)) * iw() * s; st.oy = st.H / 2 - Math.max(0, Math.min(1, Number(c.y) || 0.5)) * ih() * s; clamp(); draw(); }
      };
      im.onerror = function () { finish(null); toast('Impossible d’ouvrir cette image', true); };
      im.src = url;
    });
  }

  // ================= ARTICLES : rédaction =================
  var FORMATS = [
    ['article', 'Article', 'Le format classique : chapeau, intertitres, citation.', '3 min', 'L’essentiel en deux ou trois phrases : qui, quoi, où, quand.\n\n## Premier intertitre\n\nLe développement : les faits, le contexte, les chiffres.\n\n> « Une citation d’un acteur de l’événement », confie Prénom Nom.\n\n## Deuxième intertitre\n\nLa conclusion et la prochaine échéance.'],
    ['breve', 'Brève', 'Une info courte, sans intertitre.', '1 min', 'L’information en une ou deux phrases.\n\nUn détail utile : date, lieu, contact.'],
    ['compte-rendu', 'Compte rendu de match', 'Score, temps forts, réactions, la suite.', '3 min', 'Équipe A 2 – 1 Équipe B (mi-temps : 1 – 0). Le résumé du match en deux phrases.\n\n## Le film du match\n\n- 12e : premier but de …\n- 45e : …\n- 78e : …\n\n## Les réactions\n\n> « … », l’entraîneur de l’équipe A.\n\n## La suite\n\nProchain match : … contre …, le … à …'],
    ['portrait', 'Portrait', 'Une personne, son parcours, ce qui l’anime.', '4 min', 'Une scène ou un détail qui fait entrer dans l’histoire de la personne.\n\n## Son parcours\n\n…\n\n> « … »\n\n## Ce qui l’anime\n\n…\n\n## Et demain\n\n…'],
    ['interview', 'Interview', 'Questions en intertitres, réponses en paragraphes.', '4 min', 'Présentation de la personne interrogée en deux phrases.\n\n## Première question ?\n\nRéponse.\n\n## Deuxième question ?\n\nRéponse.\n\n## Troisième question ?\n\nRéponse.'],
    ['tribune', 'Tribune / édito', 'Un point de vue signé.', '3 min', 'Le constat de départ.\n\n## L’argument\n\n…\n\n## Ce que nous proposons\n\n…'],
    ['agenda', 'Annonce / agenda', 'Un événement à venir, les infos pratiques.', '1 min', 'Ce qui se prépare, en une phrase.\n\n- Quoi : …\n- Quand : …\n- Où : …\n- Tarif : …\n\nInscriptions et renseignements : …'],
    ['analyse', 'Banc tactique (analyse)', 'Les chiffres, les schémas, ce qui a fait la différence.', '4 min', 'Le constat en deux phrases : ce que disent les chiffres du match.\n\n## Le chiffre clé\n\n…\n\n## Ce qui a fait la différence\n\n…\n\n> « … », explique Prénom Nom.\n\n## À surveiller\n\n…'],
    ['coulisses', 'Inside vestiaire (coulisses)', 'Ce qu’on ne voit pas depuis la tribune.', '4 min', 'Une scène vécue de l’intérieur : le lieu, l’heure, les voix.\n\n## Avant\n\n…\n\n## Pendant\n\n…\n\n> « … »\n\n## Après\n\n…'],
    ['histoire', 'La petite histoire locale', 'Une archive, un lieu, un souvenir du sport d’ici.', '4 min', 'Le point de départ : une date, un lieu, une photo.\n\n## Ce jour-là\n\n…\n\n## Ce qu’il en reste\n\n…\n\n> « … », se souvient Prénom Nom.'],
    ['vierge', 'Page blanche', 'Aucun plan, vous écrivez librement.', '2 min', '']
  ];
  var SPORTS = ['Football', 'Basketball', 'Rugby', 'Handball', 'Volley-ball', 'Water-polo', 'Natation', 'Trail', 'Tennis', 'Judo', 'Boxe', 'Pétanque', 'Roller', 'Équitation', 'Ping-pong', 'Kitesurf', 'Karting', 'Golf', 'Hockey', 'Wing foil', 'Multisport', 'Autre'];
  function fmtOf(id) { return FORMATS.find(function (f) { return f[0] === id; }) || FORMATS[0]; }
  function dayLabel(d) { return (d || new Date()).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }); }
  function plainText(b) { return String(b || '').replace(/^!\[[^\]]*\]\([^)]*\)\s*$/gm, '').replace(/^##\s+|^>\s*|^[-•]\s+/gm, '').replace(/\*\*/g, ''); }
  function readTime(b) { var w = plainText(b).split(/\s+/).filter(Boolean).length; return Math.max(1, Math.round(w / 220)) + ' min'; }
  function artStatus(a) {
    if (a.brouillon) return ['Brouillon', '#7a5208', 'non visible sur le site'];
    if (a.publierLe && new Date(a.publierLe) > new Date()) return ['Programmé', '#1d4ed8', 'en ligne le ' + fmtDate(a.publierLe)];
    return ['En ligne', '#11583f', ''];
  }
  function newArticle(fmt, from) {
    var f = fmtOf(fmt), a = clone(TEMPLATES.CASA_ARTICLES);
    a.format = f[0]; a.body = f[4]; a.read = f[3]; a.date = dayLabel(); a.brouillon = true; a.publierLe = '';
    a.author = (window.CasaSite && window.CasaSite.state && window.CasaSite.state.name) || 'La rédaction';
    if (f[0] === 'compte-rendu') a.tag = 'Résultat'; if (f[0] === 'agenda') a.tag = 'Agenda'; if (f[0] === 'tribune') a.tag = 'Tribune'; if (f[0] === 'interview') a.tag = 'Interview'; if (f[0] === 'portrait') a.tag = 'Portrait'; if (f[0] === 'analyse') a.tag = 'Banc tactique'; if (f[0] === 'coulisses') a.tag = 'Inside vestiaire'; if (f[0] === 'histoire') a.tag = 'La petite histoire';
    if (from) Object.assign(a, from);
    return a;
  }
  function studioPosts() { try { return (window.CasaSite && window.CasaSite.posts ? window.CasaSite.posts() : []).filter(function (p) { return p && p.title && (p.body || p.dek); }); } catch (e) { return []; } }
  function pickFormat(done) {
    var m = E('div', { class: 'cba-modal', onclick: function (e) { if (e.target === m) m.remove(); } });
    var posts = studioPosts();
    var box = E('div', {},
      E('div', { class: 'cba-row', style: 'justify-content:space-between;margin-bottom:.4rem' }, E('strong', { style: 'font-size:1.1rem' }, 'Quel type d’article ?'), E('button', { type: 'button', class: 'cba-btn', onclick: function () { m.remove(); } }, 'Fermer')),
      window.CasaRedacIA ? E('button', { type: 'button', class: 'cba-card cba-fmt cba-fmt-ia', onclick: function () { m.remove(); redigerIA(done); } }, E('strong', {}, '✦ Rédiger avec l’IA'), E('span', {}, 'Vos photos en vrac et quelques notes : un article complet au ton Casa Besports, avec recherche web et sources. Vous validez tout avant publication.')) : null,
      E('p', { class: 'cba-sub' }, 'Ou choisissez un format : chaque format propose un plan à compléter. Vous pourrez tout modifier ensuite.'),
      E('div', { class: 'cba-secs' }, FORMATS.map(function (f) {
        return E('button', { type: 'button', class: 'cba-card cba-fmt', onclick: function () { m.remove(); done(newArticle(f[0])); } }, E('strong', {}, f[1]), E('span', {}, f[2]));
      })),
      posts.length ? [E('h2', { style: 'margin:1.2rem 0 .3rem;font-size:1.05rem' }, 'Ou reprendre un article de l’espace Rédaction'),
        E('p', { class: 'cba-sub' }, 'Les articles des rédacteurs et correspondants (espace Rédaction), avec leurs photos. Une fois repris ici, ils peuvent être publiés pour tous les visiteurs.'),
        E('div', { class: 'cba-list', style: 'max-height:40vh' }, posts.slice(0, 60).map(function (p) {
          return E('button', { type: 'button', class: 'cba-it', onclick: function () {
            m.remove();
            var t = (window.CasaRedac && window.CasaRedac.TYPES || []).some(function (x) { return x[0] === p.type; }) ? p.type : 'article';
            // photos provisoires (blob:, restées sur l'appareil du rédacteur) : inutilisables pour les visiteurs, on les écarte
            var enLigne = function (u) { return !!u && !/^(blob:|data:)/.test(u) && u !== 'assets/hero.jpg' && u !== 'assets/image-par-defaut.jpg'; };
            var corps = String(p.body || '').split('\n').filter(function (l) { var m = l.trim().match(/^!\[[^\]]*\]\(([^)\s]+)\)$/); return !m || enLigne(m[1]); }).join('\n');
            if (corps !== String(p.body || '') || (p.img && !enLigne(p.img) && p.img !== 'assets/hero.jpg' && p.img !== 'assets/image-par-defaut.jpg')) toast('Certaines photos de cet article étaient restées sur le téléphone du rédacteur : ajoutez-les à nouveau', true);
            done(newArticle(t === 'breve' || t === 'portrait' || t === 'tribune' || t === 'compte-rendu' ? t : 'article', { title: p.title || '', dek: p.dek || '', body: corps, img: enLigne(p.img) ? p.img : '', alt: p.alt || '', sport: p.sport || 'Football', tag: p.tag || '', clubs: (p.clubs || []).slice(), premium: !!p.premium, author: p.author || 'La rédaction', read: readTime(corps), credit: p.credit || '' }));
          } }, E('span', { class: 't' }, p.title), E('span', { class: 'm' }, [p.status === 'published' ? 'Publié' : p.status === 'review' ? 'En relecture' : 'Brouillon', p.author, p.updated].filter(Boolean).join(' · ')));
        }))] : null);
    add(m, box); root.appendChild(m);
  }
  // Assistant IA de rédaction (js/redaction-ia.js) : le résultat devient un brouillon de l'éditeur
  function redigerIA(done) {
    if (!window.CasaRedacIA) { toast('Assistant IA indisponible : rechargez la page', true); return; }
    window.CasaRedacIA.ouvrir({ cible: 'article', onArticle: function (d) { var f = d.format; delete d.format; var a = newArticle(f, d); a.read = readTime(a.body); a.brouillon = true; done(a); } });
  }
  // ---------- Importer des articles complets (js/import-articles.js) : fichiers, lien, collage ou JSON ----------
  // Chaque document devient un article relu dans l'aperçu : titre, chapeau, discipline, date, photos, graphiques,
  // tableaux et vidéos (interactifs sur la page de l'article, js/articles-interactifs.js). Rien n'est en ligne sans le choix de l'admin.
  function jetonAdmin() {
    return A.client ? A.client().then(function (c) { return c && c.auth ? c.auth.getSession() : null; }).then(function (r) { return r && r.data && r.data.session ? r.data.session.access_token : ''; }, function () { return ''; }) : Promise.resolve('');
  }
  var MODELE_JSON = {
    articles: [{
      id: 'exemple-article-import',
      title: 'Titre de l’article',
      dek: 'Chapeau : une ou deux phrases qui donnent envie de lire.',
      sport: 'Football', tag: 'Régionale 1', date: '23 déc.', premium: false, author: 'La rédaction',
      img: 'https://exemple.fr/photo-de-une.jpg', alt: 'Description de la photo de une',
      points: ['Point clé 1', 'Point clé 2'],
      body: ['Premier paragraphe.', '## Un intertitre', 'Paragraphe suivant.', '> « Une citation »', '- Élément de liste', '![Buts marqués par journée](graphique:1)', '![Le classement](tableau:1)', 'https://www.youtube.com/watch?v=XXXXXXXXXXX'],
      graphiques: [{ type: 'barres', titre: 'Buts marqués par journée', categories: ['J1', 'J2', 'J3'], series: [{ nom: 'Pour', valeurs: [2, 1, 3] }, { nom: 'Contre', valeurs: [1, 1, 0] }] }],
      tableaux: [{ titre: 'Classement', lignes: [['Équipe', 'Pts', 'J'], ['FC Cherbourg', '28', '12'], ['Granville', '26', '12']] }]
    }]
  };
  function telecharger(nom, texte, type) { var u = URL.createObjectURL(new Blob([texte], { type: type || 'application/json' })); var a = E('a', { href: u, download: nom }); root.appendChild(a); a.click(); setTimeout(function () { a.remove(); URL.revokeObjectURL(u); }, 1000); }
  function importerArticles(initiaux) {
    var I = window.CasaImportArticles;
    if (!I) { toast('Import indisponible : rechargez la page', true); return; }
    var arr = S.work, st = { liste: [], busy: false, prog: '', err: '', publier: false, interactif: true, ouverts: {} };
    var m = E('div', { class: 'cba-modal cba-imp-modal cba-keep', onclick: function (e) { if (e.target === m && !st.busy) fermer(); } });
    var box = E('div', { class: 'cba-imp' });
    var fermer = function () { st.liste.forEach(function (br) { br.images.forEach(function (im) { if (im._url && /^blob:/.test(im._url)) URL.revokeObjectURL(im._url); }); }); m.remove(); };
    var dejaLa = function (a) {
      var nt = slug(a.title || ''), i = -1;
      arr.some(function (x, k) { if (x && ((a.id && x.id === a.id) || (nt && nt !== 'image' && slug(x.title || '') === nt))) { i = k; return true; } return false; });
      return i;
    };
    var lancer = function (entree) {
      st.busy = true; st.err = ''; st.prog = 'Lecture…'; dessiner();
      jetonAdmin().then(function (j) {
        return I.lire(entree, { jeton: j, progres: function (t) { st.prog = t + '…'; progTxt.textContent = st.prog; } }).then(function (l) {
          l.forEach(function (br) {
            br.jeton = j; br.options = { interactif: st.interactif }; br.choisi = true; br.cible = dejaLa(br.article);
            if (!br.dejaAuFormat && br.article.author === 'La rédaction') br.article.author = (window.CasaSite && window.CasaSite.state && window.CasaSite.state.name) || 'La rédaction';
          });
          st.liste = st.liste.concat(l); st.busy = false; st.prog = ''; dessiner();
          var n = l.length; toast(n + ' article' + (n > 1 ? 's' : '') + ' prêt' + (n > 1 ? 's' : '') + ' : relisez puis importez');
        });
      }).catch(function (e) { st.busy = false; st.prog = ''; st.err = (e && e.message) || 'Lecture impossible'; dessiner(); });
    };
    var fichier = E('input', { type: 'file', multiple: true, style: 'display:none', accept: '.docx,.pdf,.html,.htm,.md,.markdown,.txt,.json,.js,.xlsx,.xls,.ods,.csv,.tsv,image/*', onchange: function (e) { var f = Array.prototype.slice.call(e.target.files || []); e.target.value = ''; if (f.length) lancer(f); } });
    var progTxt = E('span', {});
    var resume = function (br) {
      var c = { p: 0, g: 0, t: 0, v: 0 };
      br.images.forEach(function (im) { if (im.graph) c.g++; else if (im.table) c.t++; else c.p++; });
      c.v = (String(br.article.body || '').match(/#video=/g) || []).length;
      var mots = String(br.article.body || '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').split(/\s+/).filter(Boolean).length;
      return [mots + ' mots', c.p ? c.p + ' photo' + (c.p > 1 ? 's' : '') : '', c.g ? c.g + ' graphique' + (c.g > 1 ? 's' : '') : '', c.t ? c.t + ' tableau' + (c.t > 1 ? 'x' : '') : '', c.v ? c.v + ' vidéo' + (c.v > 1 ? 's' : '') : ''].filter(Boolean).join(' · ');
    };
    // PDF : capturer une zone d'une page (graphique dessiné, tableau, infographie) et l'ajouter en image
    var capturer = function (br) {
      var n = br.pdf.n, p = n === 1 ? 1 : Number(prompt('Numéro de la page où se trouve le graphique ou le tableau (1 à ' + n + ') :', '1'));
      if (!p || p < 1 || p > n) return;
      toast('Page ' + p + ' en préparation…');
      I.pageEnImage(br, p).then(function (f) { return cropImage(f, { file: f, ratio: 'orig' }); }).then(function (c) {
        if (!c) return;
        br.images.push({ blob: c, alt: 'Graphique de la page ' + p });
        br.article.body = String(br.article.body || '').replace(/\s*$/, '') + '\n\n![Graphique](import:' + (br.images.length - 1) + ')';
        toast('Zone ajoutée à la fin du texte : déplacez-la ensuite avec ↑ ↓ dans l’éditeur'); dessiner();
      }, err);
    };
    var carte = function (br, idx) {
      var a = br.article, ap = I.apercu(br);
      var ch = function (k, label, opts) { opts = opts || {}; var inp = opts.long ? E('textarea', { class: 'cba-in', rows: '2', value: a[k] || '' }) : E('input', { class: 'cba-in', value: a[k] || '', type: opts.type || 'text' }); inp.addEventListener('input', function () { a[k] = inp.value; }); return E('label', { class: 'cba-imp-ch' + (opts.court ? ' court' : '') }, E('span', {}, label), inp); };
      var sports = SPORTS.concat(a.sport && SPORTS.indexOf(a.sport) < 0 ? [a.sport] : []);
      var sportSel = E('select', { class: 'cba-in', onchange: function (e) { a.sport = e.target.value; } }, sports.map(function (s) { return E('option', { value: s, selected: a.sport === s || null }, s); }));
      var cibleSel = E('select', { class: 'cba-in', onchange: function (e) { br.cible = Number(e.target.value); dessiner(); } },
        E('option', { value: '-1', selected: br.cible < 0 || null }, 'Nouvel article'),
        arr.map(function (x, k) { return x && x.title ? E('option', { value: String(k), selected: br.cible === k || null }, 'Mettre à jour : ' + String(x.title).slice(0, 70)) : null; }));
      var ouvert = !!st.ouverts[idx];
      return E('div', { class: 'cba-imp-carte' + (br.choisi ? '' : ' off') },
        E('div', { class: 'cba-imp-tete' },
          E('label', { class: 'cba-imp-coche' }, E('input', { type: 'checkbox', checked: br.choisi || null, onchange: function (e) { br.choisi = e.target.checked; dessiner(); } }), E('span', { class: 'cba-l' }, 'Importer')),
          ap.img ? E('img', { src: ap.img.split('#')[0], alt: '', class: 'cba-imp-vign' }) : E('span', { class: 'cba-imp-vign vide' }, 'Sans photo'),
          E('div', { class: 'grow' }, E('strong', {}, a.title || '(sans titre)'), E('span', { class: 'm' }, (br.source || '') + ' · ' + resume(br)))),
        (br.notes || []).length ? E('ul', { class: 'cba-imp-notes' }, br.notes.map(function (t) { return E('li', {}, t); })) : null,
        E('div', { class: 'cba-imp-grille' },
          ch('title', 'Titre'), ch('dek', 'Chapeau', { long: true }),
          E('label', { class: 'cba-imp-ch court' }, E('span', {}, 'Discipline'), sportSel), ch('tag', 'Rubrique', { court: true }), ch('date', 'Date affichée', { court: true }), ch('author', 'Signature', { court: true }),
          E('label', { class: 'cba-imp-ch court' }, E('span', {}, 'Accès'), E('select', { class: 'cba-in', onchange: function (e) { a.premium = e.target.value === '1'; } }, E('option', { value: '0', selected: !a.premium || null }, 'Gratuit'), E('option', { value: '1', selected: a.premium || null }, 'Abonnés BE+'))),
          E('label', { class: 'cba-imp-ch' }, E('span', {}, 'Où le ranger'), cibleSel)),
        br.cible >= 0 ? E('p', { class: 'cba-sub', style: 'margin:.3rem 0 0' }, 'L’article existant garde son adresse et sa date de création ; son contenu est remplacé par celui-ci.') : null,
        E('div', { class: 'cba-row', style: 'margin-top:.5rem' },
          E('button', { type: 'button', class: 'cba-btn sm', 'aria-expanded': String(ouvert), onclick: function () { st.ouverts[idx] = !ouvert; dessiner(); } }, ouvert ? 'Fermer l’aperçu' : 'Aperçu de l’article'),
          br.pdf ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { capturer(br); } }, '＋ Capturer un graphique d’une page') : null,
          E('button', { type: 'button', class: 'cba-btn sm dan', onclick: function () { st.liste.splice(idx, 1); dessiner(); } }, 'Retirer')),
        ouvert ? preview(ap) : null);
    };
    var importer = function () {
      var choisis = st.liste.filter(function (br) { return br.choisi; });
      if (!choisis.length) { toast('Cochez au moins un article', true); return; }
      if (st.publier && !confirm('Publier ' + choisis.length + ' article' + (choisis.length > 1 ? 's' : '') + ' tout de suite, visible' + (choisis.length > 1 ? 's' : '') + ' par tous les visiteurs ?')) return;
      st.busy = true; dessiner();
      var chaine = Promise.resolve(), faits = 0, distantes = 0;
      choisis.forEach(function (br, n) {
        chaine = chaine.then(function () {
          br.options = { interactif: st.interactif };
          return I.finaliser(br, uploadFile, function (t) { progTxt.textContent = 'Article ' + (n + 1) + ' / ' + choisis.length + ' · ' + t + '…'; }).then(function (fin) {
            distantes += fin._imagesDistantes || 0; delete fin._imagesDistantes;
            var base = br.dejaAuFormat ? Object.assign(clone(TEMPLATES.CASA_ARTICLES), fin) : newArticle('article', fin);
            base.read = fin.read || readTime(base.body); if (!base.date) base.date = dayLabel(); base.brouillon = !st.publier; if (st.publier) base.publierLe = '';
            var cible = br.cible >= 0 && arr[br.cible] ? br.cible : -1;
            if (cible >= 0) { var ancien = arr[cible]; base.id = ancien.id; if (ancien.creeLe) base.creeLe = ancien.creeLe; arr[cible] = base; }
            else { if (base.id && arr.some(function (x) { return x && x.id === base.id; })) base.id = ''; arr.unshift(base); st.liste.forEach(function (o) { if (o.cible >= 0) o.cible++; }); }
            faits++;
          });
        });
      });
      chaine.then(function () {
        st.busy = false; fermer(); S.art = null; mark(); render(); body.scrollTop = 0;
        if (distantes) toast(distantes + ' photo' + (distantes > 1 ? 's restent' : ' reste') + ' hébergée' + (distantes > 1 ? 's' : '') + ' sur l’autre site : remplacez-la si vous n’avez pas le droit de l’utiliser', true);
        if (st.publier) save(); else setTimeout(function () { toast(faits + ' article' + (faits > 1 ? 's' : '') + ' ajouté' + (faits > 1 ? 's' : '') + ' en brouillon : relisez-les, puis « Enregistrer et publier »'); }, distantes ? 3900 : 0);
      }, function (e) { st.busy = false; dessiner(); err(e); });
    };
    function dessiner() {
      box.textContent = '';
      var zone = E('div', { class: 'cba-imp-zone', tabindex: '0', role: 'button', 'aria-label': 'Choisir des fichiers à importer', onclick: function () { if (!st.busy) fichier.click(); }, onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fichier.click(); } } },
        E('strong', {}, st.busy ? (st.prog || 'Lecture…') : 'Déposez vos fichiers ici ou touchez pour les choisir'),
        E('span', {}, 'Word (.docx), PDF, page web enregistrée (.html), Markdown ou texte, tableur (graphique + tableau), photos, export d’articles (.json). Plusieurs fichiers à la fois : un article par document.'));
      zone.addEventListener('dragover', function (e) { e.preventDefault(); zone.classList.add('on'); });
      zone.addEventListener('dragleave', function () { zone.classList.remove('on'); });
      zone.addEventListener('drop', function (e) { e.preventDefault(); zone.classList.remove('on'); var f = Array.prototype.slice.call((e.dataTransfer && e.dataTransfer.files) || []); if (f.length && !st.busy) lancer(f); });
      var lien = E('input', { class: 'cba-in', type: 'url', placeholder: 'https://… adresse d’un article en ligne (ancien site, club, ligue)', 'aria-label': 'Adresse de la page à importer', style: 'flex:1 1 260px' });
      var colle = E('textarea', { class: 'cba-in', rows: '4', placeholder: 'Collez ici le contenu d’une page ou d’un document (Ctrl+A, Ctrl+C sur la page, puis Ctrl+V ici) : intertitres, listes, photos et tableaux sont repris.', 'aria-label': 'Texte ou page à coller' });
      var collage = null;
      colle.addEventListener('paste', function (e) { var cd = e.clipboardData; if (!cd) return; var h = cd.getData('text/html'); if (h) { collage = { html: h, texte: cd.getData('text/plain') }; } });
      var opts = E('div', { class: 'cba-imp-opts' },
        E('label', { class: 'cba-radio' }, E('input', { type: 'checkbox', checked: st.interactif || null, onchange: function (e) { st.interactif = e.target.checked; st.liste.forEach(function (br) { br.options = { interactif: st.interactif }; }); dessiner(); } }), 'Graphiques et tableaux interactifs (survol des valeurs, tri, choix Barres / Courbe / Chiffres)'),
        E('label', { class: 'cba-radio' }, E('input', { type: 'radio', name: 'cba-imp-pub', checked: !st.publier || null, onchange: function () { st.publier = false; dessiner(); } }), 'Ajouter en brouillon pour relire'),
        E('label', { class: 'cba-radio' }, E('input', { type: 'radio', name: 'cba-imp-pub', checked: st.publier || null, onchange: function () { st.publier = true; dessiner(); } }), 'Publier tout de suite'));
      var nb = st.liste.filter(function (br) { return br.choisi; }).length;
      add(box, [
        E('div', { class: 'cba-row', style: 'justify-content:space-between;align-items:flex-start' },
          E('div', {}, E('h2', { style: 'margin:0' }, 'Importer des articles'), E('p', { class: 'cba-sub', style: 'margin:.2rem 0 0' }, 'Titre, chapeau, discipline, date, photos, graphiques, tableaux et vidéos sont repris automatiquement. Vous relisez avant de valider.')),
          E('button', { type: 'button', class: 'cba-btn sm', disabled: st.busy || null, onclick: fermer }, 'Fermer')),
        zone, fichier,
        E('div', { class: 'cba-row', style: 'margin-top:.6rem' }, lien, E('button', { type: 'button', class: 'cba-btn', disabled: st.busy || null, onclick: function () { if (!lien.value.trim()) { lien.focus(); return; } lancer({ url: lien.value.trim() }); } }, 'Lire la page')),
        E('details', { class: 'cba-imp-det' }, E('summary', {}, 'Coller un texte ou une page'), colle, E('div', { class: 'cba-row', style: 'margin-top:.4rem' }, E('button', { type: 'button', class: 'cba-btn', disabled: st.busy || null, onclick: function () { var t = colle.value.trim(); if (!t && !collage) { colle.focus(); return; } lancer(collage && collage.html ? collage : { texte: t }); collage = null; } }, 'Mettre en page'))),
        E('details', { class: 'cba-imp-det' }, E('summary', {}, 'Format JSON (plusieurs articles, graphiques et tableaux décrits par leurs chiffres)'),
          E('p', { class: 'cba-sub' }, 'Un fichier .json avec une liste « articles ». Les champs sont ceux du site (title, dek, sport, tag, date, premium, img, body…). Dans le texte, ![légende](graphique:1) et ![légende](tableau:1) placent les éléments des listes « graphiques » et « tableaux » ; une adresse YouTube, Vimeo ou Dailymotion seule sur sa ligne devient un lecteur vidéo. Un article avec le même identifiant ou le même titre qu’un article existant le met à jour.'),
          E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { telecharger('modele-articles-casabesports.json', JSON.stringify(MODELE_JSON, null, 2)); } }, 'Télécharger le modèle JSON'),
          E('button', { type: 'button', class: 'cba-btn sm', style: 'margin-left:.4rem', onclick: function () { telecharger('articles-casabesports-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify({ articles: arr }, null, 2)); } }, 'Exporter tous les articles')),
        st.err ? E('p', { class: 'cba-imp-err', role: 'alert' }, st.err) : null,
        st.busy && st.liste.length ? E('p', { class: 'cba-sub' }, progTxt) : null,
        st.liste.length ? [E('h3', { style: 'margin:1rem 0 .4rem' }, st.liste.length + ' article' + (st.liste.length > 1 ? 's' : '') + ' à relire'), st.liste.map(carte), opts,
          E('div', { class: 'cba-row cba-imp-pied' }, E('button', { type: 'button', class: 'cba-btn pri', disabled: st.busy || !nb || null, onclick: importer }, st.busy ? 'Import en cours…' : (st.publier ? 'Importer et publier ' : 'Importer ') + nb + ' article' + (nb > 1 ? 's' : '')), st.busy ? progTxt : null)] : null
      ]);
      if (st.busy && !st.liste.length) progTxt.textContent = st.prog;
    }
    dessiner();
    add(m, box); root.appendChild(m);
    if (initiaux && initiaux.length) lancer(Array.prototype.slice.call(initiaux));
  }
  // Depuis la page Actualités (bouton réservé à l'admin) : ouvre l'espace admin sur Articles puis la fenêtre d'import
  function importerDepuisSite(fichiers) {
    if (!S.open) open();
    if (!S.open) return;
    if (S.key !== 'CASA_ARTICLES') editSection('CASA_ARTICLES');
    if (S.key !== 'CASA_ARTICLES') return;
    importerArticles(fichiers);
  }
  // Graphique ou tableau à partir de chiffres collés (Excel, Google Sheets, texte) : image + version interactive sur la page
  function graphiqueModal(cb) {
    var I = window.CasaImportArticles;
    if (!I) { toast('Outil indisponible : rechargez la page', true); return; }
    var st = { type: 'auto', titre: '', texte: 'Journée\tPour\tContre\nJ1\t2\t1\nJ2\t1\t1\nJ3\t3\t0', url: '', interactif: true };
    var m = E('div', { class: 'cba-modal', onclick: function (e) { if (e.target === m) fin(); } });
    var box = E('div', {}), img = E('img', { alt: 'Aperçu', style: 'width:100%;height:auto;border:1px solid var(--line,#ddd);background:#fff;margin-top:.6rem' }), info = E('p', { class: 'cba-sub' });
    var fin = function () { if (st.url) URL.revokeObjectURL(st.url); m.remove(); };
    var spec = function () {
      if (st.type === 'tableau') { var l = st.texte.split('\n').filter(function (x) { return x.trim(); }).map(function (x) { return x.split(/\t|;/).map(function (c) { return c.trim(); }); }); return l.length ? { table: l } : null; }
      var s = I.lireDonnees(st.texte, st.titre, st.type === 'auto' ? null : st.type); return s ? { graph: s } : null;
    };
    var maj = function () {
      var s = spec(); if (!s) { info.textContent = 'Collez au moins deux lignes : 1re colonne = libellés, colonnes suivantes = nombres (1re ligne = noms des séries).'; img.removeAttribute('src'); return; }
      info.textContent = s.graph ? 'Graphique ' + ({ barres: 'en barres', barresH: 'en barres horizontales', courbe: 'en courbe', anneau: 'en anneau' })[s.graph.type] + ' · ' + s.graph.series.length + ' série' + (s.graph.series.length > 1 ? 's' : '') + ' · ' + s.graph.categories.length + ' valeurs' : 'Tableau de ' + s.table.length + ' lignes';
      (s.graph ? I.graphique(s.graph) : I.tableau(s.table, st.titre)).then(function (b) { if (st.url) URL.revokeObjectURL(st.url); st.url = URL.createObjectURL(b); img.src = st.url; st.blob = b; st.spec = s; });
    };
    var ta = E('textarea', { class: 'cba-in', rows: '7', value: st.texte, style: 'font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px', 'aria-label': 'Chiffres du graphique', oninput: function (e) { st.texte = e.target.value; clearTimeout(ta._t); ta._t = setTimeout(maj, 300); } });
    var types = E('div', { class: 'cba-row' }, [['auto', 'Automatique'], ['barres', 'Barres'], ['barresH', 'Barres horizontales'], ['courbe', 'Courbe'], ['anneau', 'Anneau'], ['tableau', 'Tableau']].map(function (t) { return E('button', { type: 'button', class: 'cba-chip', 'aria-pressed': String(st.type === t[0]), onclick: function (e) { st.type = t[0]; Array.prototype.forEach.call(types.children, function (b) { b.setAttribute('aria-pressed', 'false'); }); e.currentTarget.setAttribute('aria-pressed', 'true'); maj(); } }, t[1]); }));
    add(box, [E('h2', { style: 'margin-top:0' }, 'Ajouter un graphique ou un tableau'),
      E('p', { class: 'cba-sub' }, 'Copiez les cellules depuis Excel ou Google Sheets et collez-les ici. 1re colonne = libellés, colonnes suivantes = nombres, 1re ligne = noms des séries.'),
      E('label', { class: 'cba-lbl' }, 'Titre'), E('input', { class: 'cba-in', placeholder: 'Ex. : Buts marqués par journée', oninput: function (e) { st.titre = e.target.value; clearTimeout(ta._t); ta._t = setTimeout(maj, 300); } }),
      E('label', { class: 'cba-lbl' }, 'Chiffres'), ta, E('label', { class: 'cba-lbl' }, 'Forme'), types,
      E('label', { class: 'cba-radio', style: 'margin-top:.5rem' }, E('input', { type: 'checkbox', checked: true, onchange: function (e) { st.interactif = e.target.checked; } }), 'Interactif sur la page de l’article (valeurs au survol, options Barres / Courbe / Chiffres, tri du tableau)'),
      info, img,
      E('div', { class: 'cba-row', style: 'margin-top:.7rem' },
        E('button', { type: 'button', class: 'cba-btn pri', onclick: function () {
          if (!st.blob || !st.spec) { toast('Collez d’abord des chiffres', true); return; }
          var s = st.spec, alt = st.titre || (s.graph ? 'Graphique' : 'Tableau');
          toast('Envoi du graphique…');
          uploadFile(new File([st.blob], (s.graph ? 'graphique' : 'tableau') + '.png', { type: 'image/png' })).then(function (u) {
            var I2 = window.CasaInteractifs, frag = st.interactif && I2 ? (s.graph ? '#graphique=' + I2.coder(s.graph) : '#tableau=' + I2.coder({ titre: st.titre, lignes: s.table })) : '';
            fin(); cb(u + frag, alt.replace(/[\[\]()\n]/g, ' ').slice(0, 300));
          }, err);
        } }, 'Insérer dans le texte'),
        E('button', { type: 'button', class: 'cba-btn', onclick: fin }, 'Annuler'))]);
    add(m, box); root.appendChild(m); maj();
  }
  // Vidéo YouTube, Vimeo ou Dailymotion : vignette dans le texte, lecteur sur la page de l'article
  function videoLigne(cb) {
    var u = prompt('Adresse de la vidéo (YouTube, Vimeo ou Dailymotion) :', '');
    if (!u) return;
    var iv = window.CasaInteractifs && window.CasaInteractifs.imageVideo(u.trim());
    if (!iv) { toast('Adresse non reconnue : copiez le lien de partage de la vidéo YouTube, Vimeo ou Dailymotion', true); return; }
    var leg = prompt('Légende de la vidéo (facultatif) :', '') || 'Vidéo';
    cb('![' + leg.replace(/[\[\]()\n]/g, ' ').trim() + '](' + iv + ')');
  }
  function viewArticleList() {
    var arr = S.work;
    var start = function (a) { arr.unshift(a); S.art = 0; S.artMode = 'write'; mark(); render(); body.scrollTop = 0; };
    return E('div', {},
      E('div', { class: 'cba-row', style: 'margin-bottom:.8rem' },
        E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { pickFormat(start); } }, '+ Rédiger un article'),
        window.CasaRedacIA ? E('button', { type: 'button', class: 'cba-btn cba-btn-ia', onclick: function () { redigerIA(start); } }, '✦ Rédiger avec l’IA') : null,
        E('button', { type: 'button', class: 'cba-btn', title: 'Word, PDF, page web, tableur, photos ou JSON : tout est repris, graphiques et images compris', onclick: importerArticles }, '⇪ Importer des articles'),
        E('span', { style: 'color:var(--muted,#666);font-size:13px' }, arr.length + ' article' + (arr.length > 1 ? 's' : '') + ' ajouté' + (arr.length > 1 ? 's' : '') + ' · le plus récent en premier')),
      arr.length ? E('div', { class: 'cba-list', style: 'max-height:none' }, arr.map(function (a, i) {
        var st = artStatus(a || {});
        var mv = function (d) { var j = i + d; if (j < 0 || j >= arr.length) return; var t = arr[i]; arr[i] = arr[j]; arr[j] = t; mark(); render(); };
        return E('div', pickAttrs({ class: 'cba-it cba-artl', style: 'display:flex;gap:.7rem;align-items:center;cursor:default' }, 'article', a, a.title || 'Article ' + (i + 1), arr),
          a.img ? E('img', { src: a.img, alt: '', style: 'width:72px;height:54px;object-fit:cover;flex:none;background:var(--surface-2,#eee)' }) : E('span', { style: 'width:72px;height:54px;flex:none;background:var(--surface-2,#eee)' }),
          E('span', { style: 'flex:1;min-width:0' }, E('span', { class: 't' }, a.title || '(sans titre)'),
            E('span', { class: 'm' }, E('b', { style: 'color:' + st[1] }, st[0]), ' · ', [fmtOf(a.format)[1], a.sport, a.date, st[2]].filter(Boolean).join(' · '))),
          E('span', { class: 'cba-tools' },
            E('button', { type: 'button', class: 'cba-btn sm pri', onclick: function () { S.art = i; S.artMode = 'write'; render(); body.scrollTop = 0; } }, 'Modifier'),
            E('button', { type: 'button', class: 'cba-btn sm', 'aria-label': 'Monter', onclick: function () { mv(-1); } }, '↑'),
            E('button', { type: 'button', class: 'cba-btn sm', 'aria-label': 'Descendre', onclick: function () { mv(1); } }, '↓'),
            E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { var c = clone(a); c.id = ''; c.title = (c.title || '') + ' (copie)'; c.brouillon = true; arr.splice(i + 1, 0, c); mark(); render(); } }, E('span', { class: 'cba-ico', 'aria-hidden': 'true' }, '⧉'), E('span', { class: 'cba-l' }, 'Dupliquer')),
            E('button', { type: 'button', class: 'cba-btn sm dan', onclick: function () { if (!confirm('Supprimer « ' + (a.title || 'cet article') + ' » ?')) return; arr.splice(i, 1); mark(); render(); } }, E('span', { class: 'cba-ico', 'aria-hidden': 'true' }, '✕'), E('span', { class: 'cba-l' }, 'Supprimer'))));
      })) : E('p', { style: 'color:var(--muted,#666)' }, 'Aucun article pour l’instant. Cliquez sur « Rédiger un article ».'));
  }
  // Insertion à l'endroit du curseur. execCommand garde l'historique du navigateur : Ctrl+Z (ou secouer
  // l'iPhone) annule l'insertion comme une frappe normale.
  function insertAt(ta, a, snip, sel) {
    var s0 = ta.selectionStart == null ? ta.value.length : ta.selectionStart, s1 = ta.selectionEnd == null ? s0 : ta.selectionEnd;
    var picked = ta.value.slice(s0, s1), text = typeof snip === 'function' ? snip(picked, ta.value.slice(0, s0), ta.value.slice(s1)) : String(snip == null ? '' : snip);
    var ok = false;
    try { ta.focus({ preventScroll: true }); ta.setSelectionRange(s0, s1); ok = document.execCommand && document.execCommand('insertText', false, text); } catch (e) { ok = false; }
    if (!ok || ta.value.slice(s0, s0 + text.length) !== text) ta.value = ta.value.slice(0, s0) + text + ta.value.slice(s1);
    a.body = ta.value; mark();
    var c = s0 + text.length; if (sel) { var k = text.indexOf(sel); if (k >= 0) { ta.setSelectionRange(s0 + k, s0 + k + sel.length); return; } }
    ta.setSelectionRange(c, c);
  }
  // Bloc à part (intertitre, citation, photo) : juste ce qu'il faut de lignes vides autour, jamais plus
  function bloc(core) {
    return function (sel, avant, apres) {
      var c = typeof core === 'function' ? core(String(sel || '').trim()) : core;
      var pre = !String(avant || '').trim() ? '' : /\n\s*\n\s*$/.test(avant) ? '' : /\n\s*$/.test(avant) ? '\n' : '\n\n';
      var post = !String(apres || '').trim() ? '\n\n' : /^\s*\n\s*\n/.test(apres) ? '' : /^\s*\n/.test(apres) ? '\n' : '\n\n';
      return pre + c + post;
    };
  }
  function counter(el, v, max) { var n = String(v || '').length; el.textContent = n + (max ? ' / ' + max : '') + ' signes'; el.style.color = max && n > max ? 'var(--danger,#c22)' : ''; }
  function txt(a, k, label, opts) {
    opts = opts || {};
    var c = E('span', { class: 'cba-count' });
    var inp = opts.long ? E('textarea', { class: 'cba-in', rows: String(opts.rows || 3), value: a[k] || '', placeholder: opts.ph || null }) : E('input', { class: 'cba-in', value: a[k] || '', placeholder: opts.ph || null });
    inp.addEventListener('input', function () { a[k] = inp.value; mark(); if (opts.max) counter(c, inp.value, opts.max); if (opts.on) opts.on(); });
    if (opts.max) counter(c, a[k], opts.max);
    return [E('label', { class: 'cba-lbl' }, label, opts.max ? c : null), inp];
  }
  function preview(a) {
    var blocks = window.CasaSite && window.CasaSite.blocksOf ? window.CasaSite.blocksOf(a.body) : [];
    return E('article', { class: 'cba-prev' },
      E('div', { class: 'cba-lbl', style: 'margin-top:0' }, [a.sport, a.tag, a.date, a.read].filter(Boolean).join(' · ')),
      E('h1', {}, a.title || 'Titre de l’article'), a.dek ? E('p', { class: 'dek' }, a.dek) : null,
      a.img ? E('img', { src: a.img, alt: a.alt || '' }) : null,
      (a.points || []).filter(Boolean).length ? E('ul', { class: 'pts' }, a.points.filter(Boolean).map(function (p) { return E('li', {}, p); })) : null,
      blocks.map(function (b) { return b.isImg ? E('figure', {}, E('img', { src: b.src, alt: b.t }), b.t ? E('figcaption', {}, b.t) : null) : b.isH ? E('h2', {}, b.t) : b.isQ ? E('blockquote', {}, b.t) : b.isL ? E('p', { class: 'li' }, '• ' + b.t) : E('p', {}, b.t); }),
      E('p', { class: 'by' }, 'Par ' + (a.author || 'la rédaction')));
  }
  function viewArticleEditor() {
    var arr = S.work, a = arr[S.art];
    if (!a) { S.art = null; return viewArticleList(); }
    if (!Array.isArray(a.points)) a.points = []; if (!Array.isArray(a.clubs)) a.clubs = [];
    var st = artStatus(a);
    var back = E('button', { type: 'button', class: 'cba-btn', onclick: function () { S.art = null; render(); body.scrollTop = 0; } }, '← Tous les articles');
    var modes = E('div', { class: 'cba-row' }, [['write', 'Écrire'], ['preview', 'Aperçu']].map(function (x) { return E('button', { type: 'button', class: 'cba-chip', 'aria-pressed': String((S.artMode || 'write') === x[0]), onclick: function () { S.artMode = x[0]; render(); } }, x[1]); }));
    var head = E('div', { class: 'cba-row', style: 'margin-bottom:.6rem' }, back, modes, E('span', { style: 'font-weight:800;color:' + st[1] }, st[0] + (st[2] ? ' · ' + st[2] : '')));
    if (S.artMode === 'preview') return E('div', {}, head, preview(a));

    // statut de publication
    var when = E('input', { class: 'cba-in', type: 'datetime-local', style: 'max-width:260px', value: a.publierLe ? new Date(new Date(a.publierLe).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '', onchange: function (e) { a.publierLe = e.target.value ? new Date(e.target.value).toISOString() : ''; a.brouillon = false; mark(); render(); } });
    var mode = a.brouillon ? 'draft' : a.publierLe ? 'later' : 'now';
    var radio = function (id, label, apply) { return E('label', { class: 'cba-radio' }, E('input', { type: 'radio', name: 'cba-pub', checked: mode === id || null, onchange: function () { apply(); mark(); render(); } }), label); };
    var pub = E('div', { class: 'cba-card' }, E('div', { class: 'cba-lbl', style: 'margin-top:0' }, 'Publication'),
      E('div', { class: 'cba-row' },
        radio('draft', 'Brouillon (invisible sur le site)', function () { a.brouillon = true; }),
        radio('now', 'En ligne dès l’enregistrement', function () { a.brouillon = false; a.publierLe = ''; }),
        radio('later', 'Programmer', function () { a.brouillon = false; if (!a.publierLe) { var d = new Date(Date.now() + 86400000); d.setHours(8, 0, 0, 0); a.publierLe = d.toISOString(); } })),
      mode === 'later' ? E('div', { class: 'cba-row', style: 'margin-top:.4rem' }, E('span', {}, 'Mise en ligne le'), when) : null,
      E('p', { style: 'margin:.5rem 0 0;font-size:13px;color:var(--muted,#666)' }, 'Rien n’est visible tant que vous n’avez pas cliqué « Enregistrer et publier » en haut.'));

    // texte + barre d'outils
    var ta = E('textarea', { class: 'cba-in cba-body-in', rows: '14', value: a.body || '', placeholder: 'Écrivez ou collez votre texte ici (Word, page web, notes du téléphone…). Une ligne vide sépare deux paragraphes.' });
    var bodyInfo = E('span', { class: 'cba-count' });
    var R0 = window.CasaRedac || {};
    var grow = function () { var y = body.scrollTop; ta.style.height = 'auto'; ta.style.height = Math.max(ta.scrollHeight + 6, 300) + 'px'; body.scrollTop = y; };
    var photosBox = E('div', { class: 'cba-photos' });
    var collerBarre = function () { var act = root.querySelector('.cba-act'); bar.style.top = (act ? Math.max(0, act.offsetHeight - 19) : 0) + 'px'; };
    ta.addEventListener('focus', collerBarre);
    var upd = function (sansPhotos) { a.read = readTime(a.body); var n = plainText(a.body).split(/\s+/).filter(Boolean).length; bodyInfo.textContent = n + ' mots · ' + a.read + ' de lecture'; grow(); if (!sansPhotos) photosRender(); };
    var setBody = function (t) { var c = ta.selectionStart; ta.value = t; a.body = t; mark(); try { ta.setSelectionRange(Math.min(c, t.length), Math.min(c, t.length)); } catch (e) {} upd(); };
    ta.addEventListener('input', function () { a.body = ta.value; mark(); upd(); });
    // Photos ajoutées dans le texte : une ou plusieurs (bouton, collage, glisser-déposer)
    var envoiEnCours = 0;
    var addBodyPhotos = function (files) {
      files = Array.prototype.slice.call(files || []).filter(function (f) { return f && /^image\//.test(f.type); });
      if (!files.length) return;
      var seule = files.length === 1, chaine = Promise.resolve(), n = 0;
      envoiEnCours += files.length; photosRender();
      files.forEach(function (file, i) {
        chaine = chaine.then(function () {
          // une seule photo : on propose le cadrage ; plusieurs : envoi direct (chaque photo se recadre ensuite)
          return (seule && file.type !== 'image/gif' ? cropImage(file, { file: file, ratio: 'orig' }) : Promise.resolve(file)).then(function (x) {
            if (!x) { envoiEnCours--; photosRender(); return; }
            if (!seule) toast('Envoi de la photo ' + (i + 1) + ' sur ' + files.length + '…'); else toast('Envoi de la photo…');
            return uploadFile(x).then(function (u) { envoiEnCours--; n++; insertAt(ta, a, bloc('![](' + u + ')')); upd(); }, function (er) { envoiEnCours--; photosRender(); err(er); });
          });
        });
      });
      chaine.then(function () { if (n) toast(n > 1 ? n + ' photos ajoutées : écrivez leur légende sous le texte' : 'Photo ajoutée : écrivez sa légende sous le texte'); });
    };
    // Collage : Word, Google Docs, page web, notes du téléphone, capture d'écran
    ta.addEventListener('paste', function (e) {
      var cd = e.clipboardData; if (!cd) return;
      var html = cd.getData('text/html'), brut = cd.getData('text/plain');
      var files = R0.fichiersImages ? R0.fichiersImages(cd) : [];
      if (files.length && !String(brut).trim()) { e.preventDefault(); addBodyPhotos(files); return; }
      if (html && R0.htmlToMarkup) {
        var r = R0.htmlToMarkup(html, 'article');
        // le site n'affiche pas le gras ni l'italique : on retire les ** et * pour garder un texte propre
        var mk = String(r.text || '').replace(/\*\*([^*\n]+)\*\*/g, '$1').replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g, '$1$2').trim();
        if (mk) {
          e.preventDefault();
          var avant = ta.value.slice(0, ta.selectionStart);
          insertAt(ta, a, (avant && !/\n\s*\n\s*$/.test(avant) && /\n/.test(mk) ? '\n\n' : '') + mk + (/\n/.test(mk) ? '\n\n' : '')); upd();
          var msg = 'Texte collé : intertitres, citations, listes' + (r.donnees.length || /!\[/.test(mk) ? ' et photos' : '') + ' repris';
          toast(r.perdues ? msg + '. ' + r.perdues + ' photo' + (r.perdues > 1 ? 's' : '') + ' de Word non reprise' + (r.perdues > 1 ? 's' : '') + ' : ajoutez-la avec « Photo dans le texte »' : msg, !!r.perdues);
          if (R0.importerImages) R0.importerImages({ text: mk, donnees: r.donnees }, function () { return ta.value; }, setBody, uploadFile, toast);
          return;
        }
      }
      if (brut && R0.nettoyerTexte) { var t = R0.nettoyerTexte(brut); if (t !== brut) { e.preventDefault(); insertAt(ta, a, t); upd(); } }
    });
    // Glisser-déposer des photos directement dans le texte (ordinateur)
    ta.addEventListener('dragover', function (e) { if (e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') >= 0) { e.preventDefault(); ta.classList.add('cba-drop'); } });
    ta.addEventListener('dragleave', function () { ta.classList.remove('cba-drop'); });
    ta.addEventListener('drop', function (e) { var f = R0.fichiersImages ? R0.fichiersImages(e.dataTransfer) : []; ta.classList.remove('cba-drop'); if (!f.length) return; e.preventDefault(); addBodyPhotos(f); });
    var bodyImg = function () {
      var f = E('input', { type: 'file', accept: 'image/*', multiple: true, style: 'display:none', onchange: function (e) { var l = Array.prototype.slice.call(e.target.files || []); f.remove(); addBodyPhotos(l); } });
      root.appendChild(f); f.click(); setTimeout(function () { if (f.parentNode) f.remove(); }, 600000);
    };
    // Les photos du texte, en vignettes : légende, recadrage, déplacement, retrait, sans toucher aux adresses
    var photoLigne = function (i, nouvelle) { var L = ta.value.split('\n'); if (nouvelle == null) L.splice(i, 1); else L[i] = nouvelle; return L.join('\n'); };
    var deplacer = function (x, d) {
      // la photo passe au-dessus du paragraphe précédent (d = -1) ou sous le suivant (d = 1)
      var blocs = ta.value.split(/\n\s*\n/), k = blocs.findIndex(function (b) { var m = b.trim().match(R0.IMG_LIGNE); return m && m[2] === x.src; });
      var j = k + d; if (k < 0 || j < 0 || j >= blocs.length) return;
      var t = blocs[k]; blocs[k] = blocs[j]; blocs[j] = t; setBody(blocs.join('\n\n'));
    };
    function photosRender() {
      if (!R0.photosDuTexte) return;
      var list = R0.photosDuTexte(ta.value); photosBox.textContent = '';
      if (!list.length && !envoiEnCours) { photosBox.style.display = 'none'; return; }
      photosBox.style.display = '';
      add(photosBox, [E('div', { class: 'cba-lbl', style: 'margin-top:0' }, 'Photos dans le texte' + (list.length ? ' (' + list.length + ')' : '')),
        envoiEnCours ? E('p', { class: 'cba-sub', style: 'margin:.2rem 0' }, 'Envoi en cours : ' + envoiEnCours + ' photo' + (envoiEnCours > 1 ? 's' : '') + '…') : null,
        list.map(function (x, n) {
          var leg = E('input', { class: 'cba-in', value: x.legende, placeholder: 'Légende (facultatif) : qui, quoi, où', 'aria-label': 'Légende de la photo ' + (n + 1), oninput: function (e) { var t = photoLigne(x.ligne, R0.lignePhoto(x.src, e.target.value)); ta.value = t; a.body = t; mark(); upd(true); } });
          return E('div', { class: 'cba-photo' }, E('img', { src: /^collage:/.test(x.src) ? null : x.src, alt: '', loading: 'lazy' }),
            E('div', { class: 'grow' }, leg,
              E('div', { class: 'cba-row', style: 'margin-top:.3rem' },
                E('button', { type: 'button', class: 'cba-btn sm', 'aria-label': 'Placer la photo plus haut', onclick: function () { deplacer(x, -1); } }, '↑', E('span', { class: 'cba-l' }, ' Plus haut')),
                E('button', { type: 'button', class: 'cba-btn sm', 'aria-label': 'Placer la photo plus bas', onclick: function () { deplacer(x, 1); } }, '↓', E('span', { class: 'cba-l' }, ' Plus bas')),
                E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { cropImage(x.src, { ratio: '16:9' }).then(function (c) { if (!c) return; toast('Envoi de la photo recadrée…'); uploadFile(c).then(function (u) { setBody(photoLigne(x.ligne, R0.lignePhoto(u, x.legende))); toast('Photo recadrée'); }, err); }); } }, 'Rogner'),
                E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { pickImage(function (u) { setBody(photoLigne(x.ligne, R0.lignePhoto(u, x.legende))); }); } }, 'Remplacer'),
                E('button', { type: 'button', class: 'cba-btn sm dan', onclick: function () { setBody(photoLigne(x.ligne, null).replace(/\n{3,}/g, '\n\n')); toast('Photo retirée du texte'); } }, 'Retirer'))));
        })]);
    }
    var tools = [
      ['Intertitre', bloc(function (s) { return '## ' + (s.replace(/^#+\s*/, '') || 'Intertitre'); }), 'Intertitre'],
      ['Citation', bloc(function (s) { return '> « ' + (s.replace(/^>\s*/, '').replace(/^«\s*|\s*»$/g, '') || 'Citation') + ' »'; }), 'Citation'],
      ['Liste', function (s) { return '\n' + (s ? s.split('\n').map(function (l) { return '- ' + l; }).join('\n') : '- Élément') + '\n'; }, 'Élément'],
      ['Paragraphe', '\n\nNouveau paragraphe.', 'Nouveau paragraphe.']
    ];
    var keep = function (e) { e.preventDefault(); }; // le bouton ne prend pas le curseur du texte
    var bar = E('div', { class: 'cba-row cba-tbar' }, tools.map(function (t) { return E('button', { type: 'button', class: 'cba-btn sm', onmousedown: keep, onclick: function () { insertAt(ta, a, t[1], t[2]); upd(); } }, t[0]); }),
      E('button', { type: 'button', class: 'cba-btn sm pri', onmousedown: keep, onclick: bodyImg }, '+ Photo dans le texte'),
      E('button', { type: 'button', class: 'cba-btn sm', onmousedown: keep, onclick: function () { pickImage(function (u) { insertAt(ta, a, bloc('![](' + u + ')')); upd(); }); } }, 'Photo de la bibliothèque'),
      E('button', { type: 'button', class: 'cba-btn sm', onmousedown: keep, title: 'Graphique ou tableau à partir de chiffres collés depuis Excel', onclick: function () { var p0 = ta.selectionStart; graphiqueModal(function (u, alt) { try { ta.setSelectionRange(p0, p0); } catch (e) {} insertAt(ta, a, bloc('![' + alt + '](' + u + ')')); upd(); toast('Graphique ajouté'); }); } }, 'Graphique'),
      E('button', { type: 'button', class: 'cba-btn sm', onmousedown: keep, title: 'Cartes de statistiques calculées depuis les informations du rédacteur (à droite du texte sur grand écran)', onclick: function () {
        if (!window.CasaStats) { toast('Outil indisponible : rechargez la page', true); return; }
        var cl = []; try { cl = window.CasaSite.data().clubs || []; } catch (e) {}
        var club = (a.clubs || []).map(function (id) { var x = cl.find(function (k) { return k.id === id; }); return x ? x.name : ''; }).filter(Boolean)[0] || '';
        var p0 = ta.selectionStart;
        window.CasaStats.ouvrir({ texte: [a.title, a.dek, ta.value, (a.points || []).join('\n')].filter(Boolean).join('\n\n'), sport: a.sport, equipe: club,
          lire: function () { return ta.value; }, ecrire: setBody, inserer: function (t) { try { ta.setSelectionRange(p0, p0); } catch (e) {} insertAt(ta, a, bloc(t)); upd(); },
          envoyer: uploadFile, dire: function (m) { toast(m); } });
      } }, '📊 Statistiques'),
      E('button', { type: 'button', class: 'cba-btn sm', onmousedown: keep, title: 'Lecteur vidéo YouTube, Vimeo ou Dailymotion', onclick: function () { videoLigne(function (l) { insertAt(ta, a, bloc(l)); upd(); }); } }, 'Vidéo'),
      E('button', { type: 'button', class: 'cba-btn sm', onmousedown: keep, title: 'Annule la dernière modification du texte', onclick: function () { ta.focus(); var ok = false; try { ok = document.execCommand('undo'); } catch (e) {} if (!ok) toast('Rien à annuler', true); } }, '↶ Annuler'),
      E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { var f = fmtOf(a.format); if (!f[4]) return; if (a.body && !confirm('Ajouter le plan « ' + f[1] + ' » à la fin du texte ?')) return; ta.setSelectionRange(ta.value.length, ta.value.length); insertAt(ta, a, (a.body ? '\n\n' : '') + f[4]); upd(); } }, 'Insérer le plan du format'));
    upd();
    setTimeout(function () { grow(); collerBarre(); }, 0);

    // assistant intégré (sans IA en ligne : résumé à partir du texte)
    var R = window.CasaRedac;
    var assist = R && R.localAI ? E('div', { class: 'cba-row', style: 'margin-top:.4rem' },
      E('span', { style: 'font-size:13px;font-weight:800' }, 'Assistant :'),
      E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { var r = R.localAI('chapo', a)[0]; if (a.dek && !confirm('Remplacer le chapeau actuel par : « ' + r + ' » ?')) return; a.dek = r; mark(); render(); } }, 'Proposer un chapeau'),
      E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { var r = R.localAI('resume', a); if (!r.length) { toast('Écrivez d’abord le texte', true); return; } a.points = r; mark(); render(); } }, 'Points clés depuis le texte'),
      E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { var r = R.localAI('titres', a); var c = prompt('Titres proposés (tapez 1, 2 ou 3) :\n1. ' + r[0] + '\n2. ' + r[1] + '\n3. ' + r[2], '1'); var k = Number(c) - 1; if (r[k]) { a.title = r[k]; mark(); render(); } } }, 'Proposer des titres'),
      E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { var r = R.localAI('relecture', a); alert('Relecture :\n\n' + (r.join ? r.join('\n') : r)); } }, 'Relire')) : null;

    // clubs liés
    var clubs = []; try { clubs = window.CasaSite.data().clubs || []; } catch (e) {}
    var clubBox = E('div', { class: 'cba-row' }, clubs.map(function (c) { var on = a.clubs.indexOf(c.id) >= 0; return E('button', { type: 'button', class: 'cba-chip', 'aria-pressed': String(on), onclick: function () { a.clubs = on ? a.clubs.filter(function (x) { return x !== c.id; }) : a.clubs.concat([c.id]); mark(); render(); } }, c.name); }));

    var sportSel = E('select', { class: 'cba-in', onchange: function (e) { a.sport = e.target.value; mark(); } }, SPORTS.concat(SPORTS.indexOf(a.sport) < 0 && a.sport ? [a.sport] : []).map(function (s) { return E('option', { value: s, selected: a.sport === s || null }, s); }));
    var fmtSel = E('select', { class: 'cba-in', onchange: function (e) { a.format = e.target.value; mark(); } }, FORMATS.map(function (f) { return E('option', { value: f[0], selected: (a.format || 'article') === f[0] || null }, f[1]); }));
    // Rubrique BE+ de la page Actualités (vide = automatique d'après le format, l'étiquette et le titre)
    var RUBS = (window.CB_ARTICLE_RUBRIQUES || []).map(function (r) { return [r.id, r.label]; });
    var rubSel = E('select', { class: 'cba-in', onchange: function (e) { a.categorie = e.target.value; if (!a.categorie) delete a.categorie; mark(); } }, [['', 'Automatique (d’après le format)']].concat(RUBS).map(function (r) { return E('option', { value: r[0], selected: (a.categorie || '') === r[0] || null }, r[1]); }));
    var DECORS = [['', 'Noir du site (par défaut)'], ['gazette', 'Gazette d’époque (papier jauni, typographie journal)'], ['papier', 'Papier clair']];
    var decorSel = E('select', { class: 'cba-in', onchange: function (e) { a.decor = e.target.value; mark(); } }, DECORS.map(function (d) { return E('option', { value: d[0], selected: (a.decor || '') === d[0] || null }, d[1]); }));
    var pts = E('div', {}, a.points.map(function (p, i) { return E('div', { class: 'cba-row', style: 'margin:.3rem 0' }, E('input', { class: 'cba-in', style: 'flex:1 1 240px', value: p || '', oninput: function (e) { a.points[i] = e.target.value; mark(); } }), E('button', { type: 'button', class: 'cba-btn sm dan', onclick: function () { a.points.splice(i, 1); mark(); render(); } }, 'Retirer')); }),
      a.points.length < 4 ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { a.points.push(''); mark(); render(); } }, '+ Point clé') : null);

    // Rédigé avec l'IA : sources et points à vérifier, rappelés jusqu'à la publication
    var iaCard = a.ia ? E('div', { class: 'cba-card cba-ia-rappel' }, E('div', { class: 'cba-lbl', style: 'margin-top:0' }, '✦ Rédigé avec l’IA · à relire avant publication'),
      (a.ia.aVerifier || []).length ? [E('p', { style: 'margin:.2rem 0;font-weight:700' }, 'À vérifier :'), E('ul', { style: 'margin:0;padding-left:1.2rem;line-height:1.5' }, a.ia.aVerifier.map(function (t) { return E('li', {}, t); }))] : null,
      (a.ia.sources || []).length ? [E('p', { style: 'margin:.5rem 0 .2rem;font-weight:700' }, 'Sources :'), E('ul', { style: 'margin:0;padding-left:1.2rem;line-height:1.5' }, a.ia.sources.map(function (x) { return E('li', {}, E('a', { href: x.url, target: '_blank', rel: 'noopener noreferrer' }, x.titre || x.url)); }))] : null,
      E('button', { type: 'button', class: 'cba-btn sm', style: 'margin-top:.5rem', onclick: function () { if (!confirm('Retirer ce rappel ? (Les sources restent écrites en bas de l’article.)')) return; delete a.ia; mark(); render(); } }, 'J’ai tout vérifié')) : null;
    // Notification aux abonnés quand l'article passe en ligne (une seule fois, selon le choix de chacun)
    if (!a.notif) a.notif = { envoyer: false, public: 'tous', titre: '', texte: '' };
    var nf = a.notif;
    var notifCard = E('div', { class: 'cba-card' }, E('div', { class: 'cba-lbl', style: 'margin-top:0' }, 'Prévenir les abonnés à la publication'),
      nf.envoyeLe ? E('p', { style: 'margin:0' }, '✓ Notification envoyée le ' + fmtDate(nf.envoyeLe) + (nf.envoyees != null ? ' à ' + nf.envoyees + ' appareil' + (nf.envoyees > 1 ? 's' : '') : '') + '.') : [
        E('div', { class: 'cba-row' }, [['non', 'Ne prévenir personne'], ['tous', 'Tous ceux qui acceptent les articles'], ['suivis', 'Ceux qui suivent ces clubs ou cette discipline']].map(function (c) {
          var on = c[0] === 'non' ? !nf.envoyer : nf.envoyer && nf.public === c[0];
          return E('label', { class: 'cba-radio' }, E('input', { type: 'radio', name: 'cba-nf', checked: on || null, onchange: function () { if (c[0] === 'non') nf.envoyer = false; else { nf.envoyer = true; nf.public = c[0]; } mark(); render(); } }), c[1]);
        })),
        nf.envoyer ? [txt(nf, 'titre', 'Titre de la notification (vide = titre de l’article)', { max: 80 }), txt(nf, 'texte', 'Texte (vide = chapeau)', { long: true, rows: 2, max: 200 }),
          E('p', { style: 'margin:.4rem 0 0;font-size:13px;color:var(--muted,#666)' }, 'Elle part une seule fois, quand l’article est en ligne et que vous cliquez « Enregistrer et publier ». Article programmé : elle part au premier enregistrement après l’heure de mise en ligne. Chaque abonné choisit aussi dans Mon espace : tous les articles, ses clubs, ou aucun.')] : null]);

    return E('div', { class: 'cba-art' }, head, iaCard, pub, notifCard,
      E('div', { class: 'cba-card' },
        txt(a, 'title', 'Titre', { max: 80, ph: 'Un titre clair, 80 signes maximum' }),
        txt(a, 'dek', 'Chapeau', { long: true, rows: 2, max: 220, ph: 'Une ou deux phrases qui donnent envie de lire' }),
        E('div', { class: 'cba-grid2' },
          E('div', {}, E('label', { class: 'cba-lbl' }, 'Format'), fmtSel),
          E('div', {}, E('label', { class: 'cba-lbl' }, 'Rubrique BE+ (page Actualités)'), rubSel),
          E('div', {}, E('label', { class: 'cba-lbl' }, 'Discipline'), sportSel),
          E('div', {}, txt(a, 'tag', 'Rubrique / compétition', { ph: 'Régional 2, Coupe de France…' })),
          E('div', {}, txt(a, 'date', 'Date affichée', { ph: dayLabel() })),
          E('div', {}, txt(a, 'author', 'Auteur')),
          E('div', {}, E('label', { class: 'cba-lbl' }, 'Décor de lecture'), decorSel)),
        E('label', { class: 'cba-radio', style: 'margin-top:.7rem' }, E('input', { type: 'checkbox', checked: a.premium || null, onchange: function (e) { a.premium = e.target.checked; mark(); } }), 'Réservé aux abonnés BE+')),
      E('div', { class: 'cba-card' }, E('div', { class: 'cba-lbl', style: 'margin-top:0' }, 'Photo principale'), imgField(a, 'img', '16:9'), txt(a, 'alt', 'Description de la photo (pour les malvoyants et Google)'), txt(a, 'credit', 'Crédit photo', { ph: 'Nom du photographe ou Casa Besports' })),
      E('div', { class: 'cba-card' }, E('label', { class: 'cba-lbl', style: 'margin-top:0' }, 'Texte de l’article', bodyInfo), bar, ta,
        E('p', { style: 'margin:.4rem 0 .6rem;font-size:13px;color:var(--muted,#666)' }, 'Sélectionnez un mot puis cliquez « Intertitre » ou « Citation » pour le transformer. Collez un texte de Word, Google Docs, d’une page web ou des notes du téléphone : intertitres, citations, listes et photos sont repris. Vous pouvez aussi coller une capture d’écran ou glisser des photos dans le texte.'),
        photosBox, assist),
      E('div', { class: 'cba-card' }, E('div', { class: 'cba-lbl', style: 'margin-top:0' }, 'Points clés (2 ou 3, affichés en encadré)'), pts),
      clubs.length ? E('div', { class: 'cba-card' }, E('div', { class: 'cba-lbl', style: 'margin-top:0' }, 'Clubs liés'), clubBox) : null,
      E('details', { class: 'cba-card' }, E('summary', { style: 'font-weight:800;cursor:pointer' }, 'Version anglaise (facultatif, bouton EN du site)'),
        txt(a, 'titleEn', 'Title'), txt(a, 'dekEn', 'Standfirst', { long: true, rows: 2 }), txt(a, 'tagEn', 'Section'), txt(a, 'bodyEn', 'Full text', { long: true, rows: 10 })),
      E('div', { class: 'cba-row' }, E('button', { type: 'button', class: 'cba-btn', onclick: function () { S.art = null; render(); body.scrollTop = 0; } }, '← Tous les articles')));
  }

  // ================= IMAGES =================
  function resize(file) {
    return new Promise(function (res) {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { res(file); return; }
      var url = URL.createObjectURL(file); var im = new Image();
      im.onload = function () {
        var max = 1600, w = im.naturalWidth, h = im.naturalHeight, r = Math.min(1, max / Math.max(w, h));
        if (r === 1 && file.size < 600000) { URL.revokeObjectURL(url); res(file); return; }
        var cv = document.createElement('canvas'); cv.width = Math.round(w * r); cv.height = Math.round(h * r);
        var keepPng = file.type === 'image/png' && file.size < 1500000;
        var ctx = cv.getContext('2d'); if (!keepPng) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); }
        ctx.drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
        cv.toBlob(function (b) { res(b || file); }, keepPng ? 'image/png' : 'image/jpeg', 0.82);
      };
      im.onerror = function () { URL.revokeObjectURL(url); res(file); };
      im.src = url;
    });
  }
  function uploadFile(file) {
    if (!A.uploadImage) return Promise.reject(new Error('Stockage non configuré'));
    if (file.size > 25 * 1024 * 1024) return Promise.reject(new Error('Image trop lourde (25 Mo maximum)'));
    return resize(file).then(function (b) {
      var ext = b.type === 'image/png' ? 'png' : b.type === 'image/gif' ? 'gif' : b.type === 'image/webp' ? 'webp' : 'jpg';
      var d = new Date(), stamp = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
      var path = 'images/' + stamp + '-' + slug(file.name.replace(/\.[^.]+$/, '')) + '-' + Math.random().toString(36).slice(2, 6) + '.' + ext;
      return A.uploadImage(b, path).then(function (u) { S.images = []; S.loaded.img = false; return u; });
    });
  }
  // Vidéos d'arrière-plan : envoyées telles quelles (pas de redimensionnement), dossier videos/
  function uploadVideo(file) {
    if (!A.uploadImage) return Promise.reject(new Error('Stockage non configuré'));
    if (videoABesoinConversion(file) && formatEnregistrement()) return convertirVideo(file, { envoyer: true, raison: raisonConversion(file) }).then(function (out) { if (!out) throw new Error('Envoi annulé'); return uploadVideo(out); });
    if (!/^video\//.test(file.type || '') && !/\.(mp4|webm|mov)$/i.test(file.name || '')) return Promise.reject(new Error('Choisissez un fichier vidéo (.mp4)'));
    if (file.size > 50 * 1024 * 1024) return Promise.reject(new Error('Vidéo trop lourde (50 Mo maximum) : raccourcissez-la ou exportez-la en 1080p'));
    var ext = (/\.(mp4|webm|mov)$/i.exec(file.name || '') || [0, 'mp4'])[1].toLowerCase();
    var d = new Date(), stamp = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
    var path = 'videos/' + stamp + '-' + slug(file.name.replace(/\.[^.]+$/, '')) + '-' + Math.random().toString(36).slice(2, 6) + '.' + ext;
    var blob = file.type ? file : new Blob([file], { type: ext === 'webm' ? 'video/webm' : ext === 'mov' ? 'video/quicktime' : 'video/mp4' });
    return A.uploadImage(blob, path).catch(function (e) {
      var m = String((e && e.message) || e);
      if (/mime|type|size|large|exceed/i.test(m)) throw new Error('Le stockage refuse les vidéos : lancez une fois le fichier supabase/videos.sql dans Supabase (voir docs/ESPACE-ADMIN.md)');
      throw e;
    });
  }
  // Images encore utilisées dans un article ou une page : on ne supprime pas le fichier, on le retire seulement de la bibliothèque
  function hiddenImgs() { try { return JSON.parse(localStorage.getItem('cba-img-masquees') || '[]') || []; } catch (e) { return []; } }
  function usedIn(im) {
    var out = [];
    SECTIONS.forEach(function (sec) {
      var v = window[sec.key]; if (v == null) return;
      var check = function (x, label) { var j = JSON.stringify(x) || ''; if (j.indexOf(im.url) >= 0 || (im.path && j.indexOf(im.path) >= 0)) out.push(label); };
      if (Array.isArray(v)) v.forEach(function (x, i) { check(x, sec.label + ' › ' + (itemTitle(x, i) || '')); }); else check(v, sec.label);
    });
    return out;
  }
  function loadImages() {
    if (!A.listImages) return Promise.resolve();
    return A.listImages('images').then(function (d) { var h = hiddenImgs(); S.images = (d || []).filter(function (x) { return h.indexOf(x.path) < 0; }); S.loaded.img = true; render(); }, function (e) { S.loaded.img = true; render(); if (S.setup === 'ok') err(e); });
  }
  function copy(t, label) { var title = label || 'Adresse de l’image :'; try { navigator.clipboard.writeText(t).then(function () { toast('Adresse copiée'); }, function () { prompt(title, t); }); } catch (e) { prompt(title, t); } }
  function imageGrid(onPick) {
    if (!S.loaded.img) { loadImages(); return E('p', {}, 'Chargement…'); }
    if (!S.images.length) return E('p', { style: 'color:var(--muted)' }, 'Aucune image envoyée pour l’instant.');
    return E('div', { class: 'cba-grid' }, S.images.map(function (im) {
      return E('figure', onPick ? {} : pickAttrs({}, 'photo', im.path || im.url, im.name, im), E('img', { src: im.url, alt: im.name, loading: 'lazy' }), E('figcaption', {}, im.name, E('div', { class: 'cba-row', style: 'margin-top:.35rem' },
        onPick ? E('button', { type: 'button', class: 'cba-btn sm pri', onclick: function () { onPick(im.url); } }, 'Choisir') :
          [E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { copy(im.url); } }, 'Copier l’adresse'),
           E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { cropImage(im.url).then(function (x) { if (!x) return; toast('Envoi de la copie rognée…'); uploadFile(x).then(function (u) { loadImages(); copy(u); toast('Copie rognée enregistrée (l’originale est conservée)'); }, err); }); } }, 'Rogner'),
           E('button', { type: 'button', class: 'cba-btn sm dan', onclick: function () {
             var used = usedIn(im);
             if (used.length) {
               if (!confirm('Cette image est utilisée dans : ' + used.slice(0, 5).join(' ; ') + (used.length > 5 ? '…' : '') + '.\n\nElle sera retirée de la bibliothèque mais restera affichée là où elle est utilisée. Pour l’enlever d’un article, retirez-la depuis l’article. Continuer ?')) return;
               try { var h = hiddenImgs(); h.push(im.path); localStorage.setItem('cba-img-masquees', JSON.stringify(h)); } catch (e) {}
               S.images = S.images.filter(function (x) { return x.path !== im.path; }); render(); toast('Retirée de la bibliothèque, conservée dans ' + (used.length > 1 ? 'les contenus qui l’utilisent' : used[0]));
               return;
             }
             if (!confirm('Supprimer définitivement cette image ? Elle n’est utilisée nulle part sur le site.')) return;
             A.removeImage(im.path).then(function () { S.images = S.images.filter(function (x) { return x.path !== im.path; }); render(); toast('Image supprimée'); }, err); } }, 'Supprimer')])));
    }));
  }
  function upZone() {
    var file = E('input', { type: 'file', accept: 'image/*', multiple: true, style: 'display:none', onchange: function (e) { sendFiles(e.target.files); } });
    var z = E('div', { class: 'cba-card', style: 'border-style:dashed;text-align:center;padding:1.5rem' },
      E('p', { style: 'margin:0 0 .6rem' }, 'Glissez vos photos ici, ou'), E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { file.click(); } }, 'Choisir des photos'), file,
      E('label', { class: 'cba-radio', style: 'justify-content:center;margin-top:.6rem' }, E('input', { type: 'checkbox', checked: S.cropUp !== false || null, onchange: function (e) { S.cropUp = e.target.checked; } }), 'Rogner chaque photo avant l’envoi'),
      E('p', { style: 'margin:.4rem 0 0;font-size:13px;color:var(--muted)' }, 'Les photos sont réduites automatiquement (1600 px, JPEG) avant l’envoi.'));
    z.addEventListener('dragover', function (e) { e.preventDefault(); z.style.background = 'var(--surface-2)'; });
    z.addEventListener('dragleave', function () { z.style.background = ''; });
    z.addEventListener('drop', function (e) { e.preventDefault(); z.style.background = ''; sendFiles(e.dataTransfer.files); });
    return z;
  }
  function sendFiles(files) {
    var list = Array.prototype.slice.call(files || []).filter(function (f) { return /^image\//.test(f.type); });
    if (!list.length) return;
    toast('Envoi de ' + list.length + ' photo' + (list.length > 1 ? 's' : '') + '…');
    var chain = Promise.resolve(), ok = 0;
    list.forEach(function (f) { chain = chain.then(function () { return (S.cropUp !== false ? cropImage(f, { file: f, ratio: 'orig' }) : Promise.resolve(f)).then(function (x) { if (!x) return; return uploadFile(x).then(function () { ok++; }, err); }); }); });
    chain.then(function () { if (ok) toast(ok + ' photo' + (ok > 1 ? 's envoyées' : ' envoyée')); loadImages(); });
  }
  // Bibliothèque de vidéos destinées au public, séparée des photos et des vidéos des articles.
  var ADMIN_VIDEO_MAX = 50 * 1024 * 1024;
  var ADMIN_VIDEO_TYPES = { mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm' };
  function adminVideoState() {
    var uid = A.user && A.user.id;
    if (!isAdmin() || S.setup !== 'ok' || !/^[a-f0-9-]+$/i.test(uid || '') || !A.uploadArticleVideo || !A.db) return null;
    if (!S.videoImports || S.videoImports.uid !== uid) S.videoImports = { uid: uid, folder: 'redaction/' + uid + '/videos', rows: [], status: '' };
    return S.videoImports;
  }
  function adminVideoFormat(file) {
    var ext = (/\.(mp4|mov|webm)$/i.exec(String(file && file.name || '')) || [])[1];
    if (!ext) return null;
    ext = ext.toLowerCase();
    var type = String(file.type || '').toLowerCase();
    return !type || type === 'application/octet-stream' || type === ADMIN_VIDEO_TYPES[ext] ? ext : null;
  }
  function refreshAdminVideos(st) {
    if (st.loading) return;
    st.loading = true; st.loaded = true; st.loadError = false;
    A.db(function (c) {
      var bucket = c.storage.from('site');
      return bucket.list(st.folder, { limit: 100, search: 'admin-import-', sortBy: { column: 'created_at', order: 'desc' } }).then(function (r) {
        if (r.error) return r;
        var rows = (r.data || []).filter(function (x) { return x && x.id && /^admin-import-[a-z0-9-]+\.(mp4|mov|webm)$/i.test(x.name); }).map(function (x) {
          var title = x.name.replace(/^admin-import-/, '').replace(/-[a-f0-9]{32}\.(mp4|mov|webm)$/i, '').replace(/-/g, ' ');
          return { title: title, path: st.folder + '/' + x.name, url: bucket.getPublicUrl(st.folder + '/' + x.name).data.publicUrl };
        });
        return { data: rows };
      });
    }).then(function (rows) {
      if (adminVideoState() !== st) return;
      st.rows = rows || [];
    }, function () {
      if (adminVideoState() === st) st.loadError = true;
    }).then(function () {
      st.loading = false;
      if (adminVideoState() === st && S.tab === 'img') render();
    });
  }
  function chooseAdminVideo(st, file) {
    if (st.busy || adminVideoState() !== st || !file) return;
    st.file = null; st.status = ''; st.percent = 0;
    if (!adminVideoFormat(file)) st.status = 'Choisissez un fichier MP4, MOV ou WebM.';
    else if (!file.size) st.status = 'Le fichier vidéo est vide.';
    else if (file.size > ADMIN_VIDEO_MAX) st.status = 'Le fichier dépasse 50 Mio. Raccourcissez-le ou réexportez-le en MP4 (H.264), puis réessayez.';
    else st.file = file;
    render();
  }
  function sendAdminVideo(st) {
    if (adminVideoState() !== st || st.busy || !st.file) return;
    var file = st.file, ext = adminVideoFormat(file);
    if (!ext || !file.size || file.size > ADMIN_VIDEO_MAX) return;
    var bytes = new Uint8Array(16);
    try { window.crypto.getRandomValues(bytes); }
    catch (_) { st.status = 'Ouvrez l’administration en HTTPS pour envoyer une vidéo.'; render(); return; }
    var id = Array.from(bytes, function (n) { return n.toString(16).padStart(2, '0'); }).join('');
    var label = slug(file.name.replace(/\.[^.]+$/, ''));
    var path = st.folder + '/admin-import-' + label + '-' + id + '.' + ext;
    st.busy = true; st.percent = 0; st.status = 'Envoi en cours…'; render();
    Promise.resolve().then(function () {
      if (adminVideoState() !== st) throw new Error('Session terminée.');
      return A.uploadArticleVideo(file, path, ADMIN_VIDEO_TYPES[ext], 'admin-images', function (percent) {
        st.percent = percent;
        var bar = document.getElementById('cba-video-import-progress');
        if (bar && adminVideoState() === st) bar.value = percent;
      });
    }).then(function (url) {
      if (adminVideoState() !== st) return;
      st.file = null; st.result = { title: file.name, path: path, url: url };
      st.status = 'Vidéo importée. Aucun article ni aucune page n’a été publié.';
      refreshAdminVideos(st);
    }, function (e) {
      if (adminVideoState() !== st) return;
      var code = e && e.originalResponse && e.originalResponse.getStatus && e.originalResponse.getStatus();
      st.status = code === 413 ? 'Le stockage a refusé la taille de cette vidéo.' :
        code === 401 || code === 403 || /row-level security|policy|unauthorized/i.test(String(e && e.message || '')) ?
          'Envoi refusé. Vérifiez la connexion au compte administrateur.' :
          'Envoi interrompu. Retentez l’import du même fichier pour reprendre si possible.';
    }).then(function () {
      st.busy = false;
      if (adminVideoState() === st && S.tab === 'img') render();
    });
  }
  function adminVideoCard(st, v) {
    var active = st.preview === v.url;
    return E('figure', pickAttrs({ style: 'min-width:0;margin:0' }, 'vidéo importée', v.url, v.title, v),
      active ? E('video', { src: v.url, controls: true, playsinline: true, preload: 'metadata', style: 'width:100%;max-height:360px;background:#10283a;display:block' }) : null,
      E('figcaption', { style: 'overflow-wrap:anywhere' }, v.title),
      E('div', { class: 'cba-row', style: 'flex-wrap:wrap;margin-top:.35rem' },
        E('button', { type: 'button', class: 'cba-btn sm', 'aria-expanded': String(active), onclick: function () { st.preview = active ? '' : v.url; render(); } }, active ? 'Masquer l’aperçu' : 'Voir l’aperçu'),
        E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { copy(v.url, 'Adresse de la vidéo :'); } }, 'Copier le lien')));
  }
  function videoImports() {
    var st = adminVideoState();
    if (!st) return null;
    if (!st.loaded) refreshAdminVideos(st);
    var file = E('input', { type: 'file', accept: 'video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm', style: 'display:none',
      onchange: function (e) { var f = e.target.files && e.target.files[0]; e.target.value = ''; chooseAdminVideo(st, f); } });
    var rows = st.rows || [], recent = st.result, seen = recent && rows.some(function (v) { return v.url === recent.url; });
    if (recent && !seen) rows = [recent].concat(rows);
    return E('section', { class: 'cba-card', 'aria-labelledby': 'cba-video-import-title' },
      E('h2', { id: 'cba-video-import-title', style: 'margin:0 0 .45rem' }, 'Vidéos'),
      E('p', { class: 'cba-sub', style: 'margin:0 0 .7rem' }, 'Importez une vidéo MP4, MOV ou WebM (50 Mio maximum). Pour une lecture sur plus d’appareils, privilégiez le MP4 (H.264).'),
      E('p', { class: 'cba-note', id: 'cba-video-import-warning' }, 'N’importez que des vidéos destinées à être publiques : toute personne qui possède le lien peut les voir, même sans les ajouter à une page.'),
      E('div', { class: 'cba-row', style: 'flex-wrap:wrap;margin:.6rem 0' },
        E('button', { type: 'button', class: 'cba-btn', style: 'min-height:44px', disabled: st.busy, onclick: function () { file.click(); } }, 'Choisir une vidéo'), file,
        st.file ? E('span', { style: 'overflow-wrap:anywhere' }, st.file.name) : null,
        st.file ? E('button', { type: 'button', class: 'cba-btn pri', style: 'min-height:44px', disabled: st.busy,
          'aria-describedby': 'cba-video-import-warning', onclick: function () { sendAdminVideo(st); } }, 'Importer avec un lien public') : null),
      st.busy ? E('progress', { id: 'cba-video-import-progress', 'aria-label': 'Progression de l’import vidéo', max: 100, value: st.percent || 0 }) : null,
      E('p', { role: 'status', style: 'margin:.5rem 0' }, st.status || ''),
      st.loading ? E('p', {}, 'Chargement des vidéos importées…') : null,
      st.loadError ? E('div', { class: 'cba-row' }, E('span', {}, 'Impossible de charger la liste.'), E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { refreshAdminVideos(st); render(); } }, 'Réessayer')) : null,
      !rows.length && !st.loading && !st.loadError ? E('p', { style: 'color:var(--muted)' }, 'Aucune vidéo importée ici pour l’instant.') : null,
      rows.length ? E('div', { class: 'cba-grid' }, rows.map(function (v) { return adminVideoCard(st, v); })) : null);
  }
  function viewImages() {
    return [E('h1', { class: 'cba-h' }, 'Images'), videoImports(), E('h2', {}, 'Photos'), E('p', { class: 'cba-sub' }, 'Vos photos en ligne. « Rogner » crée une copie recadrée (l’originale reste). Dans « Contenus du site », chaque champ image propose aussi « Envoyer une photo », « Rogner » et « Bibliothèque ».'), upZone(), imageGrid(null)];
  }
  function pickImage(cb) {
    var m = E('div', { class: 'cba-modal', onclick: function (e) { if (e.target === m) m.remove(); } });
    var box = E('div', {}, E('div', { class: 'cba-row', style: 'justify-content:space-between;margin-bottom:.8rem' }, E('strong', {}, 'Choisir une image'), E('button', { type: 'button', class: 'cba-btn', onclick: function () { m.remove(); } }, 'Fermer')));
    var grid = E('div', {}, imageGrid(function (u) { cb(u); m.remove(); }));
    add(box, grid); add(m, box); root.appendChild(m);
    if (!S.loaded.img) loadImages().then(function () { grid.textContent = ''; add(grid, imageGrid(function (u) { cb(u); m.remove(); })); });
  }

  // ================= ÉQUIPE ET ACCÈS =================
  function loadTeam() {
    db(function (c) { return c.from('demandes_acces').select('*').order('cree_le', { ascending: false }).limit(200); }).then(function (d) { S.reqs = d || []; render(); }, function () {});
    db(function (c) { return c.from('equipe').select('*').order('ajoute_le'); }).then(function (d) { S.team = d || []; S.loaded.team = true; render(); }, function () { S.loaded.team = true; render(); });
  }
  function treat(r, ok) {
    db(function (c) { return c.rpc('traiter_demande', { demande: r.id, accepter: ok }); }).then(function () {
      toast(ok ? r.email + ' a maintenant accès à l’espace rédaction' : 'Demande refusée'); loadTeam();
    }, err);
  }
  function viewTeam() {
    var em = '', nm = '';
    var pend = S.reqs.filter(function (r) { return r.statut === 'en_attente'; }), done = S.reqs.filter(function (r) { return r.statut !== 'en_attente'; });
    return [E('h1', { class: 'cba-h' }, 'Équipe et accès'),
      E('p', { class: 'cba-sub' }, 'Vous seul décidez qui accède à l’espace rédaction. Les abonnés font leur demande depuis « Mon espace » ; vous pouvez aussi habiliter quelqu’un directement par son e-mail. L’accès s’applique à sa prochaine connexion.'),
      E('h2', { style: 'margin:1.2rem 0 .5rem' }, 'Demandes d’accès en attente (' + pend.length + ')'),
      pend.length ? pend.map(function (r) {
        return E('div', pickAttrs({ class: 'cba-card' }, 'demande équipe', r.id, r.nom || r.email), E('strong', {}, r.nom || r.email), ' ', E('span', { style: 'color:var(--muted)' }, r.email + ' · ' + fmtDate(r.cree_le)),
          E('div', { class: 'cba-msg' }, r.motif || ''),
          E('div', { class: 'cba-row' }, E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { treat(r, true); } }, 'Accepter'), E('button', { type: 'button', class: 'cba-btn dan', onclick: function () { treat(r, false); } }, 'Refuser'),
            r.email ? E('button', { type: 'button', class: 'cba-btn', onclick: function () { S.tab = 'msg'; S.compose = { to: r.email, subject: 'Votre demande d’accès à la rédaction Casa Besports', text: '', replyTo: null }; loadTab('msg'); } }, 'Lui écrire') : null));
      }) : E('p', { style: 'color:var(--muted)' }, 'Aucune demande en attente.'),
      E('h2', { style: 'margin:1.6rem 0 .5rem' }, 'Personnes habilitées'),
      E('div', { class: 'cba-card' },
        E('div', { class: 'cba-row' },
          E('input', { class: 'cba-in', type: 'email', placeholder: 'e-mail de la personne', style: 'flex:2 1 200px', oninput: function (e) { em = e.target.value; } }),
          E('input', { class: 'cba-in', placeholder: 'Nom', style: 'flex:1 1 140px', oninput: function (e) { nm = e.target.value; } }),
          E('button', { type: 'button', class: 'cba-btn pri', onclick: function () {
            var e2 = em.trim().toLowerCase(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e2)) { toast('Adresse e-mail invalide', true); return; }
            db(function (c) { return c.from('equipe').insert({ email: e2, nom: nm.trim() || null, role: 'redacteur' }); }).then(function () { toast(e2 + ' peut maintenant accéder à l’espace rédaction'); loadTeam(); }, err);
          } }, 'Habiliter comme rédacteur')),
        !S.loaded.team ? E('p', {}, 'Chargement…') : E('table', { class: 'cba-tbl', style: 'margin-top:.8rem' }, E('tbody', {}, S.team.map(function (m) {
          return E('tr', pickAttrs({}, 'équipier', m.email, m.nom || m.email), E('td', {}, E('strong', {}, m.nom || m.email), E('div', { style: 'color:var(--muted)' }, m.email)), E('td', {}, etiquetteLabel(m.role) + (m.club ? ' · ' + clubName(m.club) : '')),
            E('td', { style: 'text-align:right' }, m.role === 'admin' ? null : E('button', { type: 'button', class: 'cba-btn sm dan', onclick: function () { if (!confirm('Retirer l’accès à la rédaction de ' + m.email + ' ?')) return; db(function (c) { return c.from('equipe').delete().eq('email', m.email); }).then(function () { toast('Accès retiré'); loadTeam(); }, err); } }, 'Retirer l’accès')));
        })))),
      done.length ? [E('h2', { style: 'margin:1.6rem 0 .5rem' }, 'Demandes traitées'), E('table', { class: 'cba-tbl' }, E('tbody', {}, done.slice(0, 50).map(function (r) {
        return E('tr', pickAttrs({}, 'demande équipe', r.id, r.nom || r.email), E('td', {}, r.nom || r.email, E('div', { style: 'color:var(--muted)' }, r.email)), E('td', {}, r.statut === 'acceptee' ? 'Acceptée' : 'Refusée'), E('td', {}, fmtDate(r.traite_le || r.cree_le)));
      })))] : null];
  }

  // ================= ABONNÉS ET ÉTIQUETTES DE LA RÉDACTION =================
  // Liste lue par la fonction serveur liste_abonnes() (supabase/abonnes.sql) : réservée à l'administrateur.
  var ETIQUETTES = [['', 'Aucun accès'], ['redacteur', 'Rédacteur'], ['collaborateur', 'Chef d’édition'], ['correspondant', 'Correspondant de club']];
  function etiquetteLabel(r) { if (r === 'admin') return 'Administrateur'; var f = ETIQUETTES.filter(function (x) { return x[0] === r; })[0]; return f ? f[1] : (r || ''); }
  function clubsList() { return (Array.isArray(window.CASA_CLUBS) ? window.CASA_CLUBS : []).filter(function (c) { return c && c.id && c.name && !c.masquer; }); }
  function clubName(id) { var c = clubsList().filter(function (k) { return k.id === id; })[0]; return c ? c.name : (id || ''); }
  function toutesFormules() { return (Array.isArray(window.CASA_ABONNEMENTS) ? window.CASA_ABONNEMENTS : []).concat(Array.isArray(window.CASA_OFFRES_PRO) ? window.CASA_OFFRES_PRO : []).filter(function (a) { return a && a.id; }); }
  function formuleLabel(id) { var f = toutesFormules().filter(function (a) { return a.id === id; })[0]; return f ? String(f.name || id).replace(/Casa B\+/g, 'BE+') : id; }
  var STATUTS_ABO = { active: 'actif', trialing: 'essai', past_due: 'paiement en retard', unpaid: 'impayé', canceled: 'résilié', incomplete: 'paiement à finir', incomplete_expired: 'expiré' };
  function aboActif(u) {
    if (Array.isArray(u.offres)) return u.offres.some(function (o) { return o.actif; });
    return u.formule && (u.statut_abonnement === 'active' || u.statut_abonnement === 'trialing');
  }
  // ---------- Postes et offres d'un abonné (supabase/postes-notifications.sql) ----------
  // Vestiaire : « Coach / staff » = encadrant avec les droits du staff (planning, causeries, membres, Club PRO)
  var POSTES_VS = [['joueur', 'Joueur ou joueuse', false], ['parent', 'Parent', false], ['encadrant', 'Encadrant ou bénévole', false], ['staff', 'Coach / staff', true]];
  function posteVs(m) { return m.staff ? 'Coach / staff' : ({ joueur: 'Joueur', parent: 'Parent', encadrant: 'Encadrant' })[m.qualite] || m.qualite; }
  var DUREES = [['1', '1 mois'], ['3', '3 mois'], ['6', '6 mois'], ['12', '1 an'], ['', 'Sans date de fin']];
  function postesPrets() { return S.subs.some(function (u) { return Array.isArray(u.offres); }); }
  function dateFr(d) { try { return new Date(d).toLocaleDateString('fr-FR'); } catch (e) { return ''; } }
  function offrir(u, f, mois) {
    var fin = null; if (mois) { var d = new Date(); d.setMonth(d.getMonth() + parseInt(mois, 10)); fin = d.toISOString(); }
    if (!confirm('Offrir « ' + formuleLabel(f) + ' » à ' + (u.nom || u.email || 'ce compte') + (fin ? ' jusqu’au ' + dateFr(fin) : ', sans date de fin') + ' ?\nAucun paiement ne lui sera demandé.')) return;
    db(function (c) { return c.rpc('admin_offrir', { u: u.id, formule: f, fin: fin }); }).then(function () { toast('Offre activée : elle apparaît à sa prochaine ouverture du site'); loadSubs(); }, err);
  }
  function retirerOffre(u, o) {
    if (!confirm('Retirer « ' + formuleLabel(o.formule) + ' » à ' + (u.nom || u.email || 'ce compte') + ' ?')) return;
    db(function (c) { return c.rpc('admin_retirer_offre', { a: o.id }); }).then(function () { toast('Offre retirée'); loadSubs(); }, err);
  }
  function placerVs(u, club, section, poste) {
    var p = POSTES_VS.filter(function (x) { return x[0] === poste; })[0]; if (!p || !club) return;
    var nom = u.nom || (u.email ? u.email.split('@')[0] : '');
    db(function (c) { return c.rpc('admin_vestiaire', { u: u.id, club: club, section: section, qualite: p[2] ? 'encadrant' : p[0], staff: p[2], nom: nom }); }).then(function () {
      toast(p[1] + ' · ' + clubName(club) + ' : enregistré et validé'); loadSubs();
    }, err);
  }
  function retirerVs(u, m) {
    if (!confirm('Retirer ' + (u.nom || u.email || 'ce compte') + ' du Vestiaire de ' + clubName(m.club) + ' ?')) return;
    db(function (c) { return c.from('vestiaire_membres').delete().eq('id', m.id); }).then(function () { toast('Retiré du Vestiaire'); loadSubs(); }, err);
  }
  function versNotif(ids, libelle) {
    NF.mode = 'personnes'; NF.ids = ids.slice(); NF.groupe = ''; NF.libelle = libelle || '';
    S.tab = 'notif'; loadTab('notif');
  }
  function postesBloc(u) {
    if (!Array.isArray(u.offres)) return E('p', { class: 'cba-note', style: 'margin:.6rem 0 0' }, E('strong', {}, 'Une étape à faire une seule fois. '), 'Pour donner des offres et des postes du Vestiaire : Supabase › SQL Editor › New query, collez supabase/postes-notifications.sql, Run, puis « Actualiser ». Guide : docs/POSTES-ET-NOTIFICATIONS.md.');
    var ed = (S.postEd = S.postEd || {})[u.id] || (S.postEd[u.id] = { f: '', d: '12', club: '', sec: 'seniors', poste: 'joueur' });
    var formules = toutesFormules().filter(function (f) { return !f.masque; });
    var offres = u.offres.filter(function (o) { return o.actif || o.offert_admin; }).slice(0, 8);
    var vs = Array.isArray(u.vestiaires) ? u.vestiaires : [];
    return [
      E('div', { class: 'cba-lbl', style: 'margin-top:.9rem' }, 'Offres BE+ et abonnements'),
      offres.length ? E('ul', { style: 'margin:.2rem 0 .5rem;padding-left:1.1rem' }, offres.map(function (o) {
        return E('li', { style: 'margin:.2rem 0' }, E('strong', {}, formuleLabel(o.formule)), ' · ',
          o.offert_admin ? 'offert par vous' : o.cadeau ? 'carte cadeau' : 'payé par carte', ' · ',
          o.actif ? (o.fin ? 'jusqu’au ' + dateFr(o.fin) : 'sans date de fin') : 'terminé',
          o.offert_admin && o.actif ? E('button', { type: 'button', class: 'cba-btn sm', style: 'margin-left:.5rem', onclick: function () { retirerOffre(u, o); } }, 'Retirer') : null);
      })) : E('p', { style: 'color:var(--muted);margin:.2rem 0 .5rem' }, 'Aucune offre en cours.'),
      E('div', { class: 'cba-row' },
        E('select', { class: 'cba-in', style: 'flex:2 1 200px;width:auto', 'aria-label': 'Offre à donner', onchange: function (e) { ed.f = e.target.value; } },
          E('option', { value: '' }, 'Offrir une formule…'),
          formules.map(function (f) { return E('option', { value: f.id, selected: f.id === ed.f ? true : null }, formuleLabel(f.id)); })),
        E('select', { class: 'cba-in', style: 'flex:1 1 130px;width:auto', 'aria-label': 'Durée', onchange: function (e) { ed.d = e.target.value; } },
          DUREES.map(function (d) { return E('option', { value: d[0], selected: d[0] === ed.d ? true : null }, d[1]); })),
        E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { if (!ed.f) { toast('Choisissez une formule', true); return; } offrir(u, ed.f, ed.d); } }, 'Offrir')),
      E('div', { class: 'cba-lbl', style: 'margin-top:.9rem' }, 'Vestiaire des clubs (joueur, parent, encadrant, coach / staff)'),
      vs.length ? E('ul', { style: 'margin:.2rem 0 .5rem;padding-left:1.1rem' }, vs.map(function (m) {
        return E('li', { style: 'margin:.2rem 0' }, E('strong', {}, clubName(m.club)), ' · ', posteVs(m), ' · ', m.section === 'jeunes' ? 'jeunes' : 'seniors',
          m.statut !== 'valide' ? ' · ' + (m.statut === 'en_attente' ? 'demande en attente' : 'refusé') : '',
          m.statut !== 'valide' ? E('button', { type: 'button', class: 'cba-btn sm', style: 'margin-left:.5rem', onclick: function () { placerVs(u, m.club, m.section, m.staff ? 'staff' : m.qualite); } }, 'Valider') : null,
          E('button', { type: 'button', class: 'cba-btn sm', style: 'margin-left:.5rem', onclick: function () { retirerVs(u, m); } }, 'Retirer'));
      })) : E('p', { style: 'color:var(--muted);margin:.2rem 0 .5rem' }, 'Dans aucun vestiaire.'),
      E('div', { class: 'cba-row' },
        E('select', { class: 'cba-in', style: 'flex:2 1 200px;width:auto', 'aria-label': 'Club', onchange: function (e) { ed.club = e.target.value; } },
          E('option', { value: '' }, 'Choisir le club…'),
          clubsList().map(function (c) { return E('option', { value: c.id, selected: c.id === ed.club ? true : null }, c.name + (c.sport ? ' · ' + c.sport : '')); })),
        E('select', { class: 'cba-in', style: 'flex:1 1 150px;width:auto', 'aria-label': 'Poste', onchange: function (e) { ed.poste = e.target.value; } },
          POSTES_VS.map(function (p) { return E('option', { value: p[0], selected: p[0] === ed.poste ? true : null }, p[1]); })),
        E('select', { class: 'cba-in', style: 'flex:1 1 110px;width:auto', 'aria-label': 'Section', onchange: function (e) { ed.sec = e.target.value; } },
          [['seniors', 'Seniors'], ['jeunes', 'Jeunes']].map(function (x) { return E('option', { value: x[0], selected: x[0] === ed.sec ? true : null }, x[1]); })),
        E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { if (!ed.club) { toast('Choisissez le club', true); return; } placerVs(u, ed.club, ed.sec, ed.poste); } }, 'Ajouter'))
    ];
  }
  // ---------- Outils réservés de la rédaction (supabase/outils-redaction.sql) ----------
  // Réseau, Certifications, CRM & agents, Exports : visibles par vous seul, sauf pour les personnes que vous autorisez ici.
  var OUTILS = [['reseau', 'Réseau', 'mises en relation, annuaire des commerces, fiches clubs'], ['certifications', 'Certifications', 'vérifier et certifier les CV'], ['crm', 'CRM & agents', 'contacts, pipeline, agents'], ['exports', 'Exports', 'données de la rédaction en tableur'], ['direct', 'Régie du direct', 'piloter les matchs en direct (score, fil, stats, compos, infos)'], ['terrain', 'Mise à jour du Terrain', 'résultats, agenda, calendriers, classements, effectifs et staffs des clubs']];
  function loadOutils() {
    return db(function (c) { return c.rpc('liste_outils'); }).then(function (d) {
      S.outils = {}; (d || []).forEach(function (r) { S.outils[r.email] = r.outils || []; }); S.outilsErr = null; render();
    }, function (e) { var m = (e && e.message) || ''; S.outils = null; S.outilsErr = /liste_outils|function|schema cache|PGRST202/i.test(m) && !/Réservé/.test(m) ? 'sql' : m || 'Erreur'; render(); });
  }
  function basculerOutil(u, o) {
    var cur = ((S.outils || {})[u.email] || []).slice(), i = cur.indexOf(o[0]), lab = o[1];
    if (i >= 0) cur.splice(i, 1); else cur.push(o[0]);
    if (!confirm(i >= 0 ? 'Retirer « ' + lab + ' » à ' + (u.nom || u.email) + ' ?' : 'Autoriser ' + (u.nom || u.email) + ' à utiliser « ' + lab + ' » dans l’espace Rédaction ?')) return;
    db(function (c) { return c.rpc('definir_outils', { adresse: u.email, liste: cur }); }).then(function (r) {
      S.outils = S.outils || {}; S.outils[u.email] = Array.isArray(r) ? r : cur; render();
      toast(i >= 0 ? '« ' + lab + ' » retiré : effet à sa prochaine ouverture du site' : '« ' + lab + ' » autorisé : visible à sa prochaine ouverture du site');
    }, err);
  }
  function outilsBloc(u) {
    if (u.etiquette !== 'redacteur' && u.etiquette !== 'collaborateur') return null;
    var head = [E('div', { class: 'cba-lbl', style: 'margin-top:.8rem' }, 'Outils réservés de la rédaction'),
      E('p', { style: 'color:var(--muted);margin:.1rem 0 .45rem;font-size:.9rem' }, 'Par défaut, vous seul les voyez. Touchez un outil pour l’autoriser ou le retirer à cette personne.')];
    if (S.outilsErr === 'sql') return head.concat(E('p', { class: 'cba-note', style: 'margin:0' }, E('strong', {}, 'Une étape à faire une seule fois. '), 'Supabase › SQL Editor › New query, collez supabase/outils-redaction.sql, Run, puis « Actualiser ».'));
    if (S.outilsErr) return head.concat(E('p', { class: 'cba-note', style: 'margin:0' }, 'Outils non chargés : ' + S.outilsErr));
    if (!S.outils) return head.concat(E('p', { style: 'color:var(--muted);margin:0' }, 'Chargement…'));
    var mine = S.outils[u.email] || [];
    return head.concat(E('div', { class: 'cba-row' }, OUTILS.map(function (o) {
      var on = mine.indexOf(o[0]) >= 0;
      return E('button', { type: 'button', class: 'cba-chip', 'aria-pressed': String(on), title: o[2], onclick: function () { basculerOutil(u, o); } }, (on ? '✓ ' : '+ ') + o[1]);
    })));
  }
  function loadSubs() {
    subPick = null; S.subsErr = null; loadOutils(); loadCarnet();
    return db(function (c) { return c.rpc('liste_abonnes'); }).then(function (d) { S.subs = d || []; S.loaded.subs = true; render(); }, function (e) {
      var m = (e && e.message) || ''; S.subsErr = /liste_abonnes|function|schema cache|PGRST202/i.test(m) && !/Réservé/.test(m) ? 'sql' : m || 'Erreur'; S.loaded.subs = true; render();
    });
  }
  function setEtiquette(u, role, club) {
    var txt = role ? (u.email + ' recevra l’étiquette « ' + etiquetteLabel(role) + (club ? ' · ' + clubName(club) : '') + ' ».') : 'Retirer l’accès à la rédaction de ' + u.email + ' ?';
    if (!confirm(txt)) return;
    db(function (c) { return c.rpc('definir_etiquette', { adresse: u.email, etiquette: role || null, club_id: club || null, nom_affiche: u.nom || null }); }).then(function () {
      if (S.subEdit) delete S.subEdit[u.id];
      toast(role ? 'Étiquette enregistrée : elle s’applique à sa prochaine connexion' : 'Accès à la rédaction retiré');
      loadSubs(); S.loaded.team = false;
    }, err);
  }
  // Doublons possibles : deux comptes au même nom (souvent : un créé par e-mail, l'autre par SMS)
  function nomCle(u) { return String(u.nom || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]+/g, ' ').trim(); }
  function doublon(u) {
    var k = nomCle(u); if (!k || k.indexOf(' ') < 0) return false;
    return S.subs.some(function (v) { return v.id !== u.id && nomCle(v) === k; });
  }
  function sansAccent(v) { return String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  // Tout ce qui permet de retrouver quelqu'un : nom, e-mail, téléphone, carte, étiquette, club, offres, postes du Vestiaire
  function motsAbonne(u) {
    var m = [u.nom, u.email, u.telephone, u.numero_membre, u.etiquette ? etiquetteLabel(u.etiquette) : '', u.club ? clubName(u.club) : ''];
    (u.offres || []).forEach(function (o) { if (o.actif) m.push(formuleLabel(o.formule)); });
    if (!u.offres && u.formule) m.push(formuleLabel(u.formule));
    (u.vestiaires || []).forEach(function (v) { m.push(clubName(v.club), posteVs(v)); });
    return sansAccent(m.filter(Boolean).join(' | '));
  }
  function subMatches(u) {
    var f = S.subF || 'tous';
    if (f === 'doublons' && !doublon(u)) return false;
    if (f === 'carnet' && !carnetDe(u)) return false;
    if (f === 'payants' && !aboActif(u)) return false;
    if (f === 'redaction' && !u.etiquette) return false;
    if (f === 'demandes' && u.demande !== 'en_attente') return false;
    if (f === 'vestiaire' && !(u.vestiaires || []).length) return false;
    if (f === 'offerts' && !(u.offres || []).some(function (o) { return o.actif && o.offert_admin; })) return false;
    var q = (S.subQ || '').trim().toLowerCase(); if (!q) return true;
    return motsAbonne(u).indexOf(sansAccent(q)) >= 0;
  }
  function subCard(u) {
    var mailOk = u.email && u.email_confirme;
    var cur = (S.subEdit && S.subEdit[u.id]) || u.etiquette || '';
    var abo = u.formule ? formuleLabel(u.formule) + (u.periode ? ' · ' + (u.periode === 'an' ? 'à l’année' : 'au mois') : '') + ' · ' + (STATUTS_ABO[u.statut_abonnement] || u.statut_abonnement || '') + (u.fin_abonnement ? ' jusqu’au ' + new Date(u.fin_abonnement).toLocaleDateString('fr-FR') : '') : 'Compte gratuit';
    if (Array.isArray(u.offres)) {
      var act = u.offres.filter(function (o) { return o.actif; });
      abo = act.length ? act.map(function (o) { return formuleLabel(o.formule) + (o.offert_admin ? ' (offert)' : ''); }).join(' · ') : 'Compte gratuit';
    }
    var kv = [['E-mail', u.email ? E('a', { href: 'mailto:' + u.email }, u.email) : '—', u.email && !u.email_confirme ? ' (non confirmée)' : ''],
      ['Téléphone', u.telephone ? E('a', { href: 'tel:+' + String(u.telephone).replace(/^\+/, '') }, '+' + String(u.telephone).replace(/^\+/, '')) : '—'],
      ['Abonnement', abo], ['Carte membre', u.numero_membre || '—'],
      ['Inscrit le', u.inscrit_le ? new Date(u.inscrit_le).toLocaleDateString('fr-FR') : '—'], ['Vu le', u.derniere_connexion ? fmtDate(u.derniere_connexion) : '—']];
    if (u.appareils != null) kv.push(['Notifications', u.appareils ? 'activées sur ' + u.appareils + ' appareil' + (u.appareils > 1 ? 's' : '') : 'pas activées']);
    var ouvert = !!(S.subOpen && S.subOpen[u.id]);
    // Ligne compacte (nom, abonnement, contact) : on la touche pour déplier la fiche complète
    var choix = S.subRow && S.subRow[u.id], deplie = choix != null ? choix : (S.subAll === true || S._subSeul === u.id);
    var nomU = u.nom || u.email || (u.telephone ? '+' + String(u.telephone).replace(/^\+/, '') : 'Sans nom');
    var ini = String(nomU).replace(/@.*/, '').split(/[\s.’'_+-]+/).filter(Boolean).map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toUpperCase() || '?';
    var resume = [aboActif(u) ? abo : (u.etiquette ? etiquetteLabel(u.etiquette) + (u.club ? ' · ' + clubName(u.club) : '') : 'Compte gratuit'), u.nom ? (u.email || (u.telephone ? '+' + String(u.telephone).replace(/^\+/, '') : '')) : '', u.derniere_connexion ? 'vu le ' + new Date(u.derniere_connexion).toLocaleDateString('fr-FR') : ''].filter(Boolean).join(' · ');
    var pastilles = [aboActif(u) ? ['abonné', 'var(--co,#c9a227)', 'var(--cn,#10283a)'] : null, u.etiquette ? [etiquetteLabel(u.etiquette), '#1d5e3a', '#fff'] : null,
      (u.vestiaires || []).some(function (m) { return m.statut === 'valide'; }) ? ['vestiaire', '#2a4a6b', '#fff'] : null,
      u.demande === 'en_attente' ? ['demande', '#8a5a00', '#fff'] : null, doublon(u) ? ['doublon ?', '#a3471b', '#fff'] : null, carnetDe(u) ? ['contact', catOf(carnetDe(u).categorie)[2], '#fff'] : null].filter(Boolean);
    var ligne = E('button', { type: 'button', class: 'cba-ab-l', 'aria-expanded': String(deplie), onclick: function () { S.subRow = S.subRow || {}; S.subRow[u.id] = !deplie; render(); } },
      E('span', { class: 'cba-ab-av', 'aria-hidden': 'true' }, ini),
      E('span', { class: 'cba-ab-t' }, E('strong', {}, nomU), E('small', {}, resume)),
      E('span', { class: 'cba-ab-p' }, pastilles.slice(0, 3).map(function (t) { return E('span', { class: 'cba-ab-pt', style: 'background:' + t[1] + ';color:' + t[2] }, t[0]); })),
      E('span', { class: 'cba-ab-ch', 'aria-hidden': 'true' }, deplie ? '▴' : '▾'));
    if (!deplie) return E('div', { class: 'cba-ab' }, ligne);
    return E('div', { class: 'cba-ab is-open' }, ligne, E('div', { class: 'cba-ab-d' },
      E('div', { class: 'cba-row', style: 'justify-content:space-between' },
        E('span', {},
          u.etiquette ? E('span', { class: 'cba-tag', style: 'background:#1d5e3a' }, etiquetteLabel(u.etiquette) + (u.club ? ' · ' + clubName(u.club) : '')) : null,
          aboActif(u) ? E('span', { class: 'cba-tag dr' }, 'abonné') : null,
          (u.vestiaires || []).filter(function (m) { return m.statut === 'valide'; }).slice(0, 3).map(function (m) { return E('span', { class: 'cba-tag', style: 'background:#2a4a6b' }, posteVs(m) + ' · ' + clubName(m.club)); }),
          u.demande === 'en_attente' ? E('span', { class: 'cba-tag' }, 'demande en attente') : null,
          doublon(u) ? E('span', { class: 'cba-tag', style: 'background:#a3471b' }, 'doublon possible') : null,
          carnetDe(u) ? E('span', { class: 'cba-tag', style: 'background:' + catOf(carnetDe(u).categorie)[2] }, 'contact · ' + (CAT1[carnetDe(u).categorie] || '')) : null),
        E('div', { class: 'cba-row' },
          u.email ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { S.tab = 'msg'; S.compose = { to: u.email, subject: 'Casa Besports', text: '', replyTo: null }; loadTab('msg'); } }, 'Lui écrire') : null,
          E('button', { type: 'button', class: 'cba-btn sm', title: u.appareils === 0 ? 'Cette personne n’a pas encore activé les notifications' : '', onclick: function () { versNotif([u.id], u.nom || u.email || ''); } }, 'Notifier'),
          subProtected(u) ? null : E('button',{type:'button',class:'cba-btn sm dan',onclick:function(){subDelete([u]);}},'Supprimer'),
          u.etiquette === 'admin' ? null : E('button', { type: 'button', class: 'cba-btn sm' + (carnetDe(u) ? '' : ' pri'), onclick: function () { carnetDepuisAbonne(u); } }, carnetDe(u) ? '✓ Dans mes contacts' : '＋ Ajouter aux contacts'))),
      E('dl', { class: 'cba-kv', style: 'margin:.6rem 0' }, kv.map(function (r) { return [E('dt', {}, r[0]), E('dd', {}, r[1], r[2] || null)]; })),
      doublon(u) ? E('p', { class: 'cba-note', style: 'margin:0 0 .6rem' }, 'Un autre compte porte le même nom. Si c’est la même personne, gardez celui qui a l’abonnement ou l’e-mail confirmé, et vérifiez les données de l’autre avant toute suppression.') : null,
      u.etiquette === 'admin' ? E('p', { style: 'color:var(--muted);margin:0' }, 'Compte administrateur : il ne se modifie pas ici.')
      : !mailOk ? E('p', { style: 'color:var(--muted);margin:0' }, 'Accès à la rédaction impossible pour l’instant : il faut une adresse e-mail confirmée (la personne se connecte une fois avec son e-mail, depuis « Mon espace »).')
      : [E('div', { class: 'cba-lbl' }, 'Accès à la rédaction'),
        E('div', { class: 'cba-row' }, ETIQUETTES.map(function (t) {
          return E('button', { type: 'button', class: 'cba-chip', 'aria-pressed': String(cur === t[0]), onclick: function () { S.subEdit = S.subEdit || {}; delete S.subEdit[u.id]; if (t[0] === 'correspondant') { S.subEdit[u.id] = 'correspondant'; render(); return; } if (t[0] === (u.etiquette || '')) { render(); return; } setEtiquette(u, t[0]); } }, t[1]);
        })),
        cur === 'correspondant' ? E('div', { class: 'cba-row', style: 'margin-top:.5rem' },
          E('select', { class: 'cba-in', style: 'flex:1 1 220px;width:auto', 'aria-label': 'Club du correspondant', onchange: function (e) { if (e.target.value) setEtiquette(u, 'correspondant', e.target.value); } },
            E('option', { value: '' }, u.club ? 'Changer de club…' : 'Choisir son club…'),
            clubsList().map(function (c) { return E('option', { value: c.id, selected: c.id === u.club ? true : null }, c.name + (c.sport ? ' · ' + c.sport : '')); }))) : null,
        outilsBloc(u)],
      u.etiquette === 'admin' ? null : E('button', { type: 'button', class: 'cba-btn sm', style: 'margin-top:.8rem', 'aria-expanded': String(ouvert), onclick: function () { S.subOpen = S.subOpen || {}; S.subOpen[u.id] = !ouvert; render(); } }, ouvert ? 'Masquer les offres et postes' : 'Offres et postes (BE+, Vestiaire, coach…)'),
      ouvert ? postesBloc(u) : null));
  }
  // La sélection ne porte que sur les lignes affichées. Jamais de destinataire caché.
  var subPick = null, subBusy = false;
  function subProtected(u) {
    return u.id === A.user.id || !!u.etiquette || aboActif(u) ||
      (!Array.isArray(u.offres) && ['active','trialing','past_due','unpaid','incomplete','paused'].includes(u.statut_abonnement));
  }
  function subDelete(rows) {
    if (!rows.length || subBusy || !isAdmin() || rows.some(subProtected)) return;
    var owner = A.user.id, ids = rows.map(function(u){return u.id;});
    var dlg = E('dialog',{class:'be-picker','aria-labelledby':'sub-delete-title'});
    var info = E('p',{role:'alert'});
    var input = E('input',{class:'cba-in',autocomplete:'off',spellcheck:'false','aria-label':'Saisir SUPPRIMER',oninput:function(){
      ok.disabled = subBusy || input.value.trim() !== 'SUPPRIMER';
    }});
    var cancel = E('button',{type:'button',class:'cba-btn',onclick:function(){dlg.close();}},'Annuler');
    var ok = E('button',{type:'button',class:'cba-btn dan',disabled:true,onclick:async function(){
      if (subBusy || input.value.trim() !== 'SUPPRIMER' || !isAdmin() || !A.user || owner !== A.user.id || !dlg.open) return;
      subBusy = cancel.disabled = ok.disabled = input.disabled = true;
      info.textContent = 'Suppression en cours…';
      try {
        var count = await db(function(c){return c.rpc('admin_supprimer_abonnes',{cibles:ids});});
        if (count !== ids.length) throw new Error('Résultat non confirmé. Actualisez la liste.');
        dlg.close(); subPick = null;
        S.subs = S.subs.filter(function(u){return !ids.includes(u.id);});
        NF.ids = NF.ids.filter(function(id){return !ids.includes(id);});
        if (S.open && A.user && owner === A.user.id) {
          toast(count === 1 ? 'Compte supprimé' : count + ' comptes supprimés');
          render(); loadSubs();
        }
      } catch(e) {
        info.textContent = 'Suppression non confirmée. ' + (/^(Un compte possède|Un abonnement|Liste modifiée|Les comptes|Reconnectez)/.test(e.message) ? e.message : 'Actualisez la liste et vérifiez les comptes avant de réessayer.');
        cancel.disabled = false; input.value = '';
      } finally { subBusy = false; }
    }},'Supprimer définitivement');
    dlg.onclose = function(){dlg.remove();};
    dlg.oncancel = function(e){if(subBusy)e.preventDefault();};
    dlg.onkeydown = function(e){if(e.key==='Escape')e.stopPropagation();};
    add(dlg,[E('h2',{id:'sub-delete-title'},rows.length===1?'Supprimer ce compte ?':'Supprimer ces '+rows.length+' comptes ?'),
      E('p',{},'Cette action est irréversible. Les accès et les données liées aux comptes, dont les profils, les badges et les achats de livres, peuvent être perdus. Les contacts du carnet restent séparés.'),
      E('ul',{style:'max-height:28dvh;overflow:auto;overflow-wrap:anywhere',tabindex:'0'},rows.map(function(u){
        return E('li',{},[u.nom,u.email || u.telephone || u.numero_membre || u.id].filter(Boolean).join(' · '));
      })), E('label',{},'Tapez SUPPRIMER pour confirmer',input),info,E('div',{class:'cba-row'},cancel,ok)]);
    root.appendChild(dlg); dlg.showModal(); cancel.focus();
  }
  function subPicker(visible) {
    var bar = E('div',{class:'cba-selection-tools',role:'group','aria-label':'Sélection des abonnés'});
    var counter = E('strong',{'aria-live':'polite',style:'margin-right:auto'});
    function button(label,fn,extra) {return E('button',{type:'button',class:'cba-btn sm '+(extra||''),onclick:fn},label);}
    function selected(){return visible.filter(function(u){return subPick.has(u.id);});}
    var all = button('Tout sélectionner',function(){visible.forEach(function(u){subPick.add(u.id);});update();});
    var none = button('Tout désélectionner',function(){subPick.clear();update();});
    var notify = button('Notifier',function(){
      var ids=selected().map(function(u){return u.id;});
      if(ids.length){subPick=null;versNotif(ids,ids.length+' compte(s) sélectionné(s)');}
    });
    var del = button('Supprimer',function(){subDelete(selected());},'dan');
    var exclude = button('Exclure les comptes protégés',function(){visible.filter(subProtected).forEach(function(u){subPick.delete(u.id);});update();});
    var note=E('small',{style:'flex-basis:100%'});
    var boxes=visible.map(function(u){
      return E('input',{type:'checkbox',style:'width:20px;height:20px;flex:none;accent-color:#ffc252',onchange:function(e){
        if(e.target.checked)subPick.add(u.id);else subPick.delete(u.id);update();
      }});
    });
    function update(){
      var chosen=selected(), protectedCount=chosen.filter(subProtected).length;
      counter.textContent=chosen.length+' / '+visible.length+' sélectionné'+(chosen.length>1?'s':'');
      all.disabled=chosen.length===visible.length;
      notify.disabled=none.disabled=!chosen.length;
      del.disabled=!chosen.length || !!protectedCount || subBusy;
      exclude.style.display=protectedCount?'':'none';
      note.textContent=protectedCount ? 'Suppression bloquée pour '+protectedCount+' compte(s) de l’équipe ou avec abonnement en cours.' : 'La sélection se réinitialise si vous changez de filtre ou de recherche.';
      boxes.forEach(function(box,i){box.checked=subPick.has(visible[i].id);});
    }
    add(bar,[counter,all,none,notify,del,button('Annuler',function(){subPick=null;render();}),exclude,note]);
    update();
    return [bar,E('div',{class:'cba-abs'},visible.map(function(u,i){
      var label=u.nom || u.email || u.telephone || u.numero_membre || 'Sans nom';
      return E('div',{class:'cba-ab'},E('label',{class:'cba-ab-l'},boxes[i],
        E('span',{class:'cba-ab-t'},E('strong',{},label),E('small',{},[u.nom && (u.email || u.telephone),subProtected(u)?'Suppression protégée':''].filter(Boolean).join(' · ')))));
    }))];
  }
  function subList() {
    var list = S.subs.filter(subMatches);
    if (subPick) {
      var pick = subPicker(list.slice(0,300));
      adminPickBar.hidden = false; adminPickBar.replaceChildren(pick[0]);
      return E('div',{},pick[1], list.length>300 ? E('p',{},'300 premiers résultats affichés. Affinez votre recherche.') : !list.length ? E('p',{},'Aucun résultat.') : null);
    }
    adminPickBar.hidden = !list.length;
    adminPickBar.replaceChildren(E('div',{class:'cba-selection-tools',role:'group','aria-label':'Actions de la liste des abonnés'},
      E('button',{type:'button',class:'cba-btn sm pri',onclick:function(){subPick=new Set();render();var next=adminPickBar.querySelector('button:not([disabled])');if(next)next.focus();}},'Sélectionner')));
    S._subSeul = list.length === 1 ? list[0].id : null; // un seul résultat : sa fiche s'ouvre d'elle-même
    var tout = S.subAll === true;
    return E('div', {}, E('div', { class: 'cba-row', style: 'justify-content:space-between;margin:.4rem 0 .6rem' },
        E('span', { style: 'color:var(--muted)' }, list.length + ' compte' + (list.length > 1 ? 's' : '') + (list.length !== S.subs.length ? ' sur ' + S.subs.length : '') + ' · touchez une ligne pour voir la fiche'),
        list.length > 1 ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { S.subAll = !tout; S.subRow = {}; render(); } }, tout ? 'Tout replier' : 'Tout déplier') : null),
      list.length ? E('div', { class: 'cba-abs' }, list.slice(0, 300).map(subCard)) : E('p', {}, 'Aucun compte ne correspond.'),
      list.length > 300 ? E('p', { style: 'color:var(--muted)' }, 'Seuls les 300 premiers sont affichés : affinez la recherche.') : null);
  }
  function viewSubs() {
    var head = [E('h1', { class: 'cba-h' }, 'Abonnés'),
      E('p', { class: 'cba-sub' }, 'Toutes les personnes inscrites sur le site, une ligne par personne : touchez une ligne pour déplier sa fiche (coordonnées, abonnement, accès à la rédaction, offres et postes).'),
      E('details', { class: 'cba-plus-info', style: 'margin:-.3rem 0 .8rem;color:var(--text-2)' }, E('summary', { style: 'cursor:pointer;font-weight:700' }, 'Ce que vous pouvez faire ici'),
        E('p', { style: 'margin:.4rem 0 0' }, 'Étiquettes Rédacteur, Chef d’édition ou Correspondant de club (rattaché à un seul club) pour donner un accès à la rédaction. « Outils réservés » : Réseau, Certifications, CRM & agents et Exports, une personne à la fois. « Offres et postes » : offrir une formule BE+ (Club PRO, Analyse vidéo, La Gazette…) et placer la personne dans le Vestiaire d’un club comme joueur, parent, encadrant ou coach / staff. Autre façon d’ajouter des membres à un Vestiaire : ouvrez le Vestiaire du club › « + Ajouter un membre par son nom ou son prénom ». L’accès s’applique à leur prochaine ouverture du site.')),
      E('div', { class: 'cba-note' }, E('strong', {}, 'Données personnelles. '), 'Cette liste n’est visible que par vous (vérifié par Supabase). Utilisez ces coordonnées uniquement pour Casa Besports (RGPD) : ne les copiez pas ailleurs et ne les transmettez à personne.')];
    if (!S.loaded.subs) return head.concat(E('p', {}, 'Chargement…'));
    if (S.subsErr === 'sql') return head.concat(E('div', { class: 'cba-note' }, E('strong', {}, 'Une étape à faire une seule fois. '), 'Ouvrez Supabase › SQL Editor › New query, collez le contenu du fichier supabase/abonnes.sql du dépôt, puis cliquez « Run ». Revenez ensuite ici et cliquez « Actualiser ». (Guide : docs/ESPACE-ADMIN.md, partie « Abonnés »)'), E('button', { type: 'button', class: 'cba-btn', onclick: function () { S.loaded.subs = false; render(); loadSubs(); } }, 'Actualiser'));
    if (S.subsErr) return head.concat(E('div', { class: 'cba-note' }, 'La liste n’a pas pu être chargée : ' + S.subsErr), E('button', { type: 'button', class: 'cba-btn', onclick: function () { S.loaded.subs = false; render(); loadSubs(); } }, 'Réessayer'));
    var n = function (f) { return S.subs.filter(f).length; };
    var chips = [['tous', 'Tous (' + S.subs.length + ')'], ['payants', 'Abonnés payants (' + n(aboActif) + ')'], ['redaction', 'Rédaction (' + n(function (u) { return u.etiquette; }) + ')'], ['demandes', 'Demandes en attente (' + n(function (u) { return u.demande === 'en_attente'; }) + ')']];
    if (postesPrets()) { chips.push(['vestiaire', 'Dans un vestiaire (' + n(function (u) { return (u.vestiaires || []).length; }) + ')']); chips.push(['offerts', 'Offres offertes (' + n(function (u) { return (u.offres || []).some(function (o) { return o.actif && o.offert_admin; }); }) + ')']); }
    var nc = n(carnetDe); if (nc) chips.push(['carnet', 'Dans mon carnet (' + nc + ')']);
    var nd = n(doublon); if (nd) chips.push(['doublons', 'Doublons possibles (' + nd + ')']);
    var holder = E('div', {}, subList());
    return head.concat(
      E('div', { class: 'cba-row', style: 'margin-bottom:.6rem' }, chips.map(function (c) { return E('button', { type: 'button', class: 'cba-chip', 'aria-pressed': String((S.subF || 'tous') === c[0]), onclick: function () { if(subPick)subPick.clear(); S.subF = c[0]; render(); } }, c[1]); }),
        E('button', { type: 'button', class: 'cba-btn sm', style: 'margin-left:auto', onclick: function () { loadSubs(); } }, 'Actualiser')),
      E('input', { class: 'cba-in', type: 'search', placeholder: 'Rechercher un nom, un e-mail, un téléphone, un club, une offre, un poste…', value: S.subQ || '', 'aria-label': 'Rechercher un abonné', oninput: function (e) { if(subPick)subPick.clear(); S.subQ = e.target.value; holder.textContent = ''; add(holder, subList()); } }),
      holder);
  }

  // ================= ESPACE PARTENAIRES (js/espace-partenaire.js, supabase/espace-partenaires.sql) =================
  function partsAide() { return { E: E, add: add, pickAttrs: pickAttrs, db: db, toast: toast, render: render, setTab: setTab, abonnes: function () { return S.loaded.subs ? (S.subs || []) : null; }, chargerAbonnes: function () { if (!S.partsSubs) { S.partsSubs = 1; loadSubs(); } } }; }
  function viewParts() {
    if (!window.CasaEspacePartenaire) return [E('h1', { class: 'cba-h' }, 'Fiches partenaires'), E('p', {}, 'Module non chargé : rechargez la page.')];
    return window.CasaEspacePartenaire.adminView(partsAide());
  }

  // ================= CARNET DE CONTACTS (supabase/carnet.sql) =================
  // Les personnes avec qui l'administrateur traite directement : clubs, associations, entreprises, villes, médias, contacts utiles.
  // Alimenté depuis l'onglet Abonnés (« Ajouter aux contacts ») ou à la main. Lisible par l'administrateur seul (RLS est_admin).
  var CATS = [['club', 'Clubs', '#1d5e3a'], ['association', 'Associations', '#2a4a6b'], ['entreprise', 'Entreprises', '#8a5a00'], ['collectivite', 'Villes et collectivités', '#5b3a8a'], ['media', 'Médias', '#a3471b'], ['partenaire', 'Partenaires', '#2f5d8a'], ['utile', 'Contacts utiles', '#4a5560']];
  var CAT1 = { club: 'Club', association: 'Association', entreprise: 'Entreprise', collectivite: 'Ville / collectivité', media: 'Média', partenaire: 'Partenaire', utile: 'Contact utile' };
  function catOf(k) { return CATS.filter(function (c) { return c[0] === k; })[0] || CATS[CATS.length - 1]; }
  function carnetSql(e) { return /carnet_contacts|does not exist|PGRST20[25]|42P01|schema cache/i.test(String((e && (e.message || e.code)) || '')); }
  function loadCarnet() {
    return db(function (c) { return c.from('carnet_contacts').select('*').order('nom').limit(3000); }).then(function (d) { S.carnet = d || []; S.carnetErr = null; S.loaded.carnet = true; render(); },
      function (e) { S.carnet = []; S.carnetErr = carnetSql(e) ? 'sql' : ((e && e.message) || 'Erreur'); S.loaded.carnet = true; render(); });
  }
  function carnetDe(u) { return (S.carnet || []).filter(function (c) { return c.abonne_id && c.abonne_id === u.id; })[0] || null; }
  function telAbonne(u) { return u.telephone ? '+' + String(u.telephone).replace(/^\+/, '') : ''; }
  // Depuis une fiche abonné : ouvre la fiche du carnet (déjà présente) ou une nouvelle, pré-remplie
  function carnetDepuisAbonne(u) {
    if (S.carnetErr === 'sql') { toast('Une étape à faire une seule fois : voir l’onglet « Carnet de contacts »', true); setTab('carnet'); return; }
    var deja = carnetDe(u);
    if (deja) { carnetForm(deja); return; }
    carnetForm({ abonne_id: u.id, nom: u.nom || (u.email ? u.email.split('@')[0] : '') || telAbonne(u), email: u.email || '', telephone: telAbonne(u),
      categorie: u.club ? 'club' : 'utile', club: u.club || '', structure: u.club ? clubName(u.club) : '' });
  }
  function carnetForm(f) {
    var x = Object.assign({ categorie: 'utile', favori: false }, f), neuf = !x.id;
    var champ = function (k, lab, attrs) {
      return E('label', { style: 'display:block;margin:.55rem 0 0' }, E('span', { class: 'cba-lbl' }, lab),
        E(attrs && attrs.long ? 'textarea' : 'input', Object.assign({ class: 'cba-in', value: x[k] || '', oninput: function (e) { x[k] = e.target.value; } }, attrs && attrs.long ? { rows: '4', text: x[k] || '' } : {}, (attrs && attrs.p) || {})));
    };
    var catRow = E('div', { class: 'cba-row', style: 'margin-top:.3rem' });
    var clubRow = E('div', {});
    var drawCats = function () {
      catRow.textContent = ''; clubRow.textContent = '';
      add(catRow, CATS.map(function (c) { return E('button', { type: 'button', class: 'cba-chip', 'aria-pressed': String(x.categorie === c[0]), onclick: function () { x.categorie = c[0]; drawCats(); } }, CAT1[c[0]]); }));
      if (x.categorie === 'club') add(clubRow, E('label', { style: 'display:block;margin:.55rem 0 0' }, E('span', { class: 'cba-lbl' }, 'Club du site (facultatif)'),
        E('select', { class: 'cba-in', onchange: function (e) { x.club = e.target.value; if (x.club && !String(x.structure || '').trim()) { x.structure = clubName(x.club); var s = box.querySelector('[data-k="structure"]'); if (s) s.value = x.structure; } } },
          E('option', { value: '' }, 'Aucun'), clubsList().map(function (c) { return E('option', { value: c.id, selected: c.id === x.club ? true : null }, c.name + (c.sport ? ' · ' + c.sport : '')); }))));
    };
    drawCats();
    var m, fermer = function () { document.removeEventListener('keydown', esc, true); if (m) m.remove(); };
    var esc = function (e) { if (e.key === 'Escape') { e.stopPropagation(); fermer(); } };
    var enregistrer = function () {
      var nom = String(x.nom || '').trim();
      if (!nom) { toast('Écrivez au moins le nom', true); return; }
      var mail = String(x.email || '').trim().toLowerCase();
      if (mail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) { toast('Adresse e-mail invalide', true); return; }
      var t = function (v) { v = String(v || '').trim(); return v || null; };
      var ligne = { nom: nom, categorie: x.categorie, structure: t(x.structure), fonction: t(x.fonction), email: mail || null, telephone: t(x.telephone), ville: t(x.ville), club: x.categorie === 'club' ? t(x.club) : null, notes: t(x.notes), favori: !!x.favori };
      if (neuf && x.abonne_id) ligne.abonne_id = x.abonne_id;
      db(function (c) { return neuf ? c.from('carnet_contacts').insert(ligne) : c.from('carnet_contacts').update(ligne).eq('id', x.id); }).then(function () {
        toast(neuf ? 'Ajouté au carnet : ' + nom + ' (' + CAT1[x.categorie] + ')' : 'Fiche enregistrée'); fermer(); loadCarnet();
      }, function (e) { if (carnetSql(e)) { S.carnetErr = 'sql'; fermer(); setTab('carnet'); } else if (/duplicate|23505/i.test(String((e && (e.message || e.code)) || ''))) { toast('Cette personne est déjà dans le carnet', true); fermer(); loadCarnet(); } else err(e); });
    };
    var retirer = function () {
      if (!confirm('Retirer ' + (x.nom || 'ce contact') + ' du carnet ?' + (x.abonne_id ? '\nSon compte abonné n’est pas touché.' : ''))) return;
      db(function (c) { return c.from('carnet_contacts').delete().eq('id', x.id); }).then(function () { toast('Retiré du carnet'); fermer(); loadCarnet(); }, err);
    };
    var box = E('div', { class: 'cba-carnet-f', role: 'dialog', 'aria-modal': 'true', 'aria-label': neuf ? 'Ajouter aux contacts' : 'Fiche du contact' },
      E('div', { class: 'cba-row', style: 'justify-content:space-between;align-items:center' },
        E('h2', { style: 'margin:0' }, neuf ? 'Ajouter aux contacts' : 'Fiche du contact'),
        E('button', { type: 'button', class: 'cba-btn sm', 'aria-label': 'Fermer', onclick: fermer }, '✕')),
      x.abonne_id ? E('p', { style: 'color:var(--muted);margin:.3rem 0 0;font-size:14px' }, 'Abonné du site : ses coordonnées sont reprises de son compte. Vous pouvez les compléter.') : null,
      E('div', { class: 'cba-lbl', style: 'margin-top:.8rem' }, 'Catégorie'), catRow,
      champ('nom', 'Nom et prénom *', { p: { autocomplete: 'off' } }),
      E('label', { style: 'display:block;margin:.55rem 0 0' }, E('span', { class: 'cba-lbl' }, 'Structure (club, association, entreprise, ville…)'),
        E('input', { class: 'cba-in', 'data-k': 'structure', value: x.structure || '', oninput: function (e) { x.structure = e.target.value; } })),
      clubRow,
      champ('fonction', 'Fonction (président, directeur, chargé de com…)'),
      E('div', { class: 'cba-carnet-2' }, champ('email', 'E-mail', { p: { type: 'email', inputmode: 'email' } }), champ('telephone', 'Téléphone', { p: { type: 'tel', inputmode: 'tel' } })),
      champ('ville', 'Ville'),
      champ('notes', 'Notes (sujet en cours, rendez-vous, accord…)', { long: true }),
      E('label', { class: 'cba-row', style: 'margin-top:.7rem;gap:.4rem;cursor:pointer' }, E('input', { type: 'checkbox', checked: x.favori ? true : null, onchange: function (e) { x.favori = e.target.checked; } }), 'Contact prioritaire (★ en tête de liste)'),
      E('div', { class: 'cba-row', style: 'margin-top:1rem' },
        E('button', { type: 'button', class: 'cba-btn pri', onclick: enregistrer }, neuf ? 'Ajouter au carnet' : 'Enregistrer'),
        E('button', { type: 'button', class: 'cba-btn', onclick: fermer }, 'Annuler'),
        neuf ? null : E('button', { type: 'button', class: 'cba-btn dan', style: 'margin-left:auto', onclick: retirer }, 'Retirer du carnet')));
    m = E('div', { class: 'cba-modal cba-keep', onclick: function (e) { if (e.target === m) fermer(); } }, box);
    document.addEventListener('keydown', esc, true);
    (root || document.body).appendChild(m);
    var first = box.querySelector('input.cba-in'); if (first && neuf && !x.nom) first.focus();
  }
  function carnetMots(c) { return sansAccent([c.nom, c.structure, c.fonction, c.email, c.telephone, c.ville, c.notes, CAT1[c.categorie], c.club ? clubName(c.club) : ''].filter(Boolean).join(' | ')); }
  function carnetListe() {
    var f = S.carnetF || 'tous', q = sansAccent((S.carnetQ || '').trim());
    return (S.carnet || []).filter(function (c) {
      if (f === 'favoris' ? !c.favori : f !== 'tous' && c.categorie !== f) return false;
      return !q || carnetMots(c).indexOf(q) >= 0;
    }).sort(function (a, b) { return (b.favori ? 1 : 0) - (a.favori ? 1 : 0) || String(a.nom).localeCompare(String(b.nom), 'fr'); });
  }
  function carnetCard(c) {
    var cat = catOf(c.categorie);
    var tel = c.telephone ? String(c.telephone).replace(/[^\d+]/g, '') : '';
    return E('div', pickAttrs({ class: 'cba-card' }, 'contact', c.id, c.nom, c),
      E('div', { class: 'cba-row', style: 'justify-content:space-between' },
        E('div', { style: 'min-width:0' },
          E('strong', { style: 'font-size:1.05rem' }, c.favori ? '★ ' : '', c.nom),
          E('span', { class: 'cba-tag', style: 'background:' + cat[2] }, CAT1[c.categorie] || c.categorie),
          c.abonne_id ? E('span', { class: 'cba-tag dr' }, 'abonné') : null,
          (c.structure || c.fonction || c.ville) ? E('div', { style: 'color:var(--muted);margin-top:.15rem' }, [c.fonction, c.structure, c.ville].filter(Boolean).join(' · ')) : null),
        E('div', { class: 'cba-row' },
          c.email ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { S.tab = 'msg'; S.compose = { to: c.email, subject: 'Casa Besports', text: '', replyTo: null }; loadTab('msg'); } }, 'Lui écrire') : null,
          tel ? E('a', { class: 'cba-btn sm', href: 'tel:' + tel }, 'Appeler') : null,
          E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { carnetForm(c); } }, 'Modifier'))),
      (c.email || c.telephone) ? E('div', { style: 'font-size:14px;margin-top:.35rem;word-break:break-word' },
        c.email ? E('a', { href: 'mailto:' + c.email }, c.email) : null, c.email && c.telephone ? ' · ' : null, c.telephone ? E('a', { href: 'tel:' + tel }, c.telephone) : null) : null,
      c.notes ? E('div', { class: 'cba-msg', style: 'white-space:pre-wrap;margin-top:.45rem' }, c.notes) : null,
      E('div', { style: 'font-size:12px;color:var(--muted);margin-top:.35rem' }, 'Ajouté le ' + dateFr(c.cree_le) + (c.modifie_le && String(c.modifie_le).slice(0, 10) !== String(c.cree_le).slice(0, 10) ? ' · modifié le ' + dateFr(c.modifie_le) : '')));
  }
  function carnetCsv() {
    var l = carnetListe(); if (!l.length) { toast('Aucun contact à exporter', true); return; }
    var q = function (v) { v = String(v == null ? '' : v); return /[";\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var rows = [['Nom', 'Catégorie', 'Structure', 'Fonction', 'E-mail', 'Téléphone', 'Ville', 'Notes', 'Prioritaire', 'Abonné du site']].concat(l.map(function (c) {
      return [c.nom, CAT1[c.categorie] || c.categorie, c.structure, c.fonction, c.email, c.telephone, c.ville, c.notes, c.favori ? 'oui' : '', c.abonne_id ? 'oui' : ''];
    }));
    var blob = new Blob(['﻿' + rows.map(function (r) { return r.map(q).join(';'); }).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    var a = E('a', { href: URL.createObjectURL(blob), download: 'carnet-contacts-casa-besports.csv' }); document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  // ================= BE+ CLOUD (js/cloud-admin.js, supabase/cloud.sql) =================
  function viewCloud() {
    var box = E('div', { class: 'cba-cloud' }, E('p', { class: 'cba-sub' }, 'Chargement de BE+ Cloud…'));
    var monter = function () { if (window.CasaCloudAdmin) window.CasaCloudAdmin.monter(box, { toast: toast, pickAttrs: pickAttrs }); };
    if (window.CasaCloudAdmin) setTimeout(monter, 0);
    else if (window.CasaCharge && window.CASA_LIBS && window.CASA_LIBS.cloudAdmin) window.CasaCharge(window.CASA_LIBS.cloudAdmin).then(monter, function () { box.textContent = 'BE+ Cloud n’a pas pu se charger. Vérifiez votre connexion.'; });
    return E('div', {}, E('h1', { class: 'cba-h' }, 'BE+ Cloud'), box);
  }
  function viewCarnet() {
    var head = [E('h1', { class: 'cba-h' }, 'Carnet de contacts'),
      E('p', { class: 'cba-sub' }, 'Les personnes avec qui vous traitez directement : clubs, associations, entreprises, villes et collectivités, médias, partenaires et contacts utiles. Ajoutez-les depuis l’onglet Abonnés avec « Ajouter aux contacts », ou à la main avec « Nouveau contact » pour quelqu’un qui n’est pas inscrit sur le site.'),
      E('div', { class: 'cba-note' }, E('strong', {}, 'Réservé à vous. '), 'Ce carnet n’est visible que par l’administrateur (vérifié par Supabase). Les abonnés ne savent pas s’ils y figurent.')];
    if (!S.loaded.carnet) return head.concat(E('p', {}, 'Chargement…'));
    if (S.carnetErr === 'sql') return head.concat(E('div', { class: 'cba-card' },
      E('strong', {}, 'Une étape à faire une seule fois (2 minutes)'),
      E('ol', { style: 'line-height:1.8;margin:.5rem 0 .8rem;padding-left:1.2rem' },
        E('li', {}, 'Ouvrez supabase.com, connectez-vous et ouvrez le projet Casa Besports.'),
        E('li', {}, 'Dans le menu de gauche, cliquez « SQL Editor », puis « New query ».'),
        E('li', {}, 'Sur GitHub, ouvrez le fichier supabase/carnet.sql du dépôt, cliquez l’icône « Copy raw file », puis collez tout dans Supabase.'),
        E('li', {}, 'Cliquez « Run » (en bas à droite). Le message « Success. No rows returned » s’affiche : c’est bon.'),
        E('li', {}, 'Revenez ici et cliquez « Actualiser ».')),
      E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { S.loaded.carnet = false; render(); loadCarnet(); } }, 'Actualiser')));
    if (S.carnetErr) return head.concat(E('div', { class: 'cba-note' }, 'Le carnet n’a pas pu être chargé : ' + S.carnetErr), E('button', { type: 'button', class: 'cba-btn', onclick: function () { S.loaded.carnet = false; render(); loadCarnet(); } }, 'Réessayer'));
    var tous = S.carnet || [];
    var n = function (k) { return tous.filter(function (c) { return c.categorie === k; }).length; };
    var chips = [['tous', 'Tous (' + tous.length + ')']];
    var nf = tous.filter(function (c) { return c.favori; }).length; if (nf) chips.push(['favoris', '★ Prioritaires (' + nf + ')']);
    CATS.forEach(function (c) { var k = n(c[0]); if (k || S.carnetF === c[0]) chips.push([c[0], c[1] + ' (' + k + ')']); });
    var holder = E('div', {});
    var draw = function () {
      holder.textContent = '';
      var l = carnetListe();
      if (!tous.length) { add(holder, E('div', { class: 'cba-card' }, E('p', { style: 'margin:0 0 .6rem' }, 'Votre carnet est vide. Ouvrez l’onglet Abonnés et touchez « Ajouter aux contacts » sur la fiche d’une personne, ou créez un contact à la main.'),
        E('button', { type: 'button', class: 'cba-btn', onclick: function () { setTab('subs'); } }, 'Ouvrir les abonnés'))); return; }
      add(holder, E('p', { style: 'color:var(--muted);margin:.4rem 0 .8rem' }, l.length + ' contact' + (l.length > 1 ? 's' : '') + (l.length !== tous.length ? ' sur ' + tous.length : '')));
      add(holder, l.length ? l.map(carnetCard) : E('p', {}, 'Aucun contact ne correspond.'));
    };
    draw();
    return head.concat(
      E('div', { class: 'cba-row', style: 'margin-bottom:.7rem' },
        E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { carnetForm({ categorie: CAT1[S.carnetF] ? S.carnetF : 'utile' }); } }, '＋ Nouveau contact'),
        E('button', { type: 'button', class: 'cba-btn', onclick: function () { setTab('subs'); } }, 'Ajouter depuis les abonnés'),
        E('button', { type: 'button', class: 'cba-btn sm', style: 'margin-left:auto', onclick: carnetCsv }, 'Exporter (tableur)'),
        E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { loadCarnet(); } }, 'Actualiser')),
      E('div', { class: 'cba-row', style: 'margin-bottom:.6rem' }, chips.map(function (c) { return E('button', { type: 'button', class: 'cba-chip', 'aria-pressed': String((S.carnetF || 'tous') === c[0]), onclick: function () { S.carnetF = c[0]; render(); } }, c[1]); })),
      E('input', { class: 'cba-in', type: 'search', placeholder: 'Rechercher un nom, une structure, une ville, une note…', value: S.carnetQ || '', 'aria-label': 'Rechercher un contact', oninput: function (e) { S.carnetQ = e.target.value; draw(); } }),
      holder);
  }

  // ================= AVIS SUR BE+ (supabase/avis.sql, js/avis.js) =================
  // Notes et commentaires des membres : rien n'est publié sans l'administrateur, qui peut répondre publiquement.
  function avisSql(e) { return /avis_be|does not exist|PGRST20[25]|42P01|schema cache/i.test(String((e && (e.message || e.code)) || '')); }
  function loadAvis() {
    return db(function (c) { return c.from('avis_be').select('*').order('modifie_le', { ascending: false }).limit(2000); }).then(function (d) { S.avis = d || []; S.avisErr = null; S.loaded.avis = true; render(); },
      function (e) { S.avis = []; S.avisErr = avisSql(e) ? 'sql' : ((e && e.message) || 'Erreur'); S.loaded.avis = true; render(); });
  }
  function avisEnAttente() { return (S.avis || []).filter(function (a) { return a.statut === 'en_attente'; }).length; }
  function avisMaj(a, champs, msg) {
    db(function (c) { return c.from('avis_be').update(champs).eq('id', a.id).select('id'); }).then(function () { toast(msg); loadAvis(); if (window.CasaAvis) window.CasaAvis.recharger(); }, err);
  }
  function avisEtoiles(n) { var t = ''; for (var i = 1; i <= 5; i++) t += n >= i ? '★' : '☆'; return t; }
  function avisCard(a) {
    var ST = { en_attente: ['À valider', '#f2b33d', '#10283a'], publie: ['En ligne', '#1f7a4d', '#fff'], masque: ['Masqué', '#6b7280', '#fff'] }[a.statut] || [a.statut, '#999', '#fff'];
    var ini = String(a.nom || '?').replace(/\./g, ' ').trim().split(/\s+/).map(function (x) { return x.charAt(0); }).join('').slice(0, 2).toUpperCase();
    var repOuverte = S.avisRep === a.id;
    var rep = E('textarea', { class: 'cba-in', rows: '3', maxlength: '800', placeholder: 'Merci pour votre message ! …', 'aria-label': 'Réponse publique de BE+' });
    rep.value = a.reponse || '';
    return E('div', pickAttrs({ class: 'cba-card' }, 'avis', a.id, a.nom, a),
      E('div', { class: 'cba-row', style: 'justify-content:space-between;align-items:flex-start' },
        E('div', { class: 'cba-row', style: 'align-items:flex-start;min-width:0;flex:1 1 260px' },
          a.photo ? E('img', { src: a.photo, alt: 'Photo de ' + a.nom, width: '52', height: '52', style: 'width:52px;height:52px;border-radius:50%;object-fit:cover;flex:0 0 52px' })
            : E('span', { 'aria-hidden': 'true', style: 'width:52px;height:52px;border-radius:50%;background:#10283a;color:#f2b33d;display:inline-flex;align-items:center;justify-content:center;font-weight:800;flex:0 0 52px' }, ini),
          E('div', { style: 'min-width:0' },
            E('strong', { style: 'font-size:1.05rem' }, a.nom), a.ville ? E('span', { style: 'color:var(--muted)' }, ' · ' + a.ville) : null,
            E('span', { class: 'cba-tag', style: 'background:' + ST[1] + ';color:' + ST[2] }, ST[0]),
            E('div', { style: 'color:#c98a12;font-size:1.15rem;letter-spacing:.08em', 'aria-label': a.note + ' sur 5' }, avisEtoiles(a.note)),
            a.titre ? E('div', { style: 'font-weight:700;margin-top:.15rem' }, a.titre) : null)),
        E('div', { class: 'cba-row' },
          a.statut !== 'publie' ? E('button', { type: 'button', class: 'cba-btn sm pri', onclick: function () { avisMaj(a, { statut: 'publie' }, 'Avis publié'); } }, '✓ Publier') : null,
          a.statut !== 'masque' ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { avisMaj(a, { statut: 'masque' }, 'Avis masqué'); } }, 'Masquer') : null,
          E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { S.avisRep = repOuverte ? null : a.id; render(); } }, a.reponse ? 'Modifier la réponse' : 'Répondre'),
          E('button', { type: 'button', class: 'cba-btn sm', onclick: function () {
            if (!confirm('Supprimer définitivement l’avis de ' + a.nom + ' ?')) return;
            db(function (c) { return c.from('avis_be').delete().eq('id', a.id); }).then(function () { toast('Avis supprimé'); loadAvis(); if (window.CasaAvis) window.CasaAvis.recharger(); }, err);
          } }, 'Supprimer'))),
      E('div', { class: 'cba-msg', style: 'white-space:pre-wrap;margin-top:.5rem' }, a.commentaire),
      a.reponse && !repOuverte ? E('div', { style: 'margin-top:.5rem;padding:.5rem .7rem;border-left:3px solid #f2b33d;background:rgba(242,179,61,.08)' }, E('strong', {}, 'Réponse de BE+ : '), a.reponse) : null,
      repOuverte ? E('div', { style: 'margin-top:.6rem' }, rep,
        E('div', { class: 'cba-row', style: 'margin-top:.4rem' },
          E('button', { type: 'button', class: 'cba-btn sm pri', onclick: function () { S.avisRep = null; avisMaj(a, { reponse: rep.value.trim() || null }, rep.value.trim() ? 'Réponse enregistrée' : 'Réponse retirée'); } }, 'Enregistrer la réponse'),
          E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { S.avisRep = null; render(); } }, 'Annuler'),
          E('span', { style: 'font-size:12px;color:var(--muted)' }, 'Visible sous l’avis, signée « La rédaction BE+ ».'))) : null,
      E('div', { style: 'font-size:12px;color:var(--muted);margin-top:.4rem' }, 'Reçu le ' + dateFr(a.cree_le) + (a.modifie_le && String(a.modifie_le).slice(0, 10) !== String(a.cree_le).slice(0, 10) ? ' · modifié le ' + dateFr(a.modifie_le) : '') + (a.photo ? ' · avec sa photo' : '')));
  }
  function viewAvis() {
    var head = [E('h1', { class: 'cba-h' }, 'Avis sur BE+'),
      E('p', { class: 'cba-sub' }, 'Les notes, commentaires et photos que les membres laissent sur la page « Vos avis » (bouton en bas de chaque page). Rien n’est en ligne avant que vous touchiez « ✓ Publier ». Vous pouvez répondre publiquement à chaque avis.')];
    if (!S.loaded.avis) return head.concat(E('p', {}, 'Chargement…'));
    if (S.avisErr === 'sql') return head.concat(E('div', { class: 'cba-card' },
      E('strong', {}, 'Une étape à faire une seule fois (2 minutes)'),
      E('ol', { style: 'line-height:1.8;margin:.5rem 0 .8rem;padding-left:1.2rem' },
        E('li', {}, 'Ouvrez supabase.com, connectez-vous et ouvrez le projet Casa Besports.'),
        E('li', {}, 'Dans le menu de gauche, cliquez « SQL Editor », puis « New query ».'),
        E('li', {}, 'Sur GitHub, ouvrez le fichier supabase/avis.sql du dépôt, cliquez l’icône « Copy raw file », puis collez tout dans Supabase.'),
        E('li', {}, 'Cliquez « Run » (en bas à droite). Le message « Success. No rows returned » s’affiche : c’est bon.'),
        E('li', {}, 'Revenez ici et cliquez « Actualiser ».')),
      E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { S.loaded.avis = false; render(); loadAvis(); } }, 'Actualiser')));
    if (S.avisErr) return head.concat(E('div', { class: 'cba-note' }, 'Les avis n’ont pas pu être chargés : ' + S.avisErr), E('button', { type: 'button', class: 'cba-btn', onclick: function () { S.loaded.avis = false; render(); loadAvis(); } }, 'Réessayer'));
    var tous = S.avis || [];
    var pub = tous.filter(function (a) { return a.statut === 'publie'; });
    var moy = pub.length ? (pub.reduce(function (t, a) { return t + a.note; }, 0) / pub.length).toFixed(1).replace('.', ',') : '–';
    var f = S.avisF || (avisEnAttente() ? 'en_attente' : 'tous');
    var chips = [['tous', 'Tous (' + tous.length + ')'], ['en_attente', 'À valider (' + avisEnAttente() + ')'], ['publie', 'En ligne (' + pub.length + ')'], ['masque', 'Masqués (' + tous.filter(function (a) { return a.statut === 'masque'; }).length + ')']];
    var l = tous.filter(function (a) { return f === 'tous' || a.statut === f; });
    return head.concat(
      E('div', { class: 'cba-row', style: 'margin-bottom:.7rem' },
        E('span', { class: 'cba-card', style: 'margin:0;padding:.55rem .9rem' }, E('strong', {}, 'Note moyenne en ligne : ' + moy + ' / 5'), ' · ' + pub.length + ' avis publié' + (pub.length > 1 ? 's' : '')),
        E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { close(); setTimeout(function () { if (window.CasaSite) window.CasaSite.go('avis'); }, 60); } }, 'Voir la page publique'),
        E('button', { type: 'button', class: 'cba-btn sm', style: 'margin-left:auto', onclick: function () { loadAvis(); } }, 'Actualiser')),
      E('div', { class: 'cba-row', style: 'margin-bottom:.6rem' }, chips.map(function (c) { return E('button', { type: 'button', class: 'cba-chip', 'aria-pressed': String(f === c[0]), onclick: function () { S.avisF = c[0]; render(); } }, c[1]); })),
      l.length ? l.map(avisCard) : E('div', { class: 'cba-card' }, tous.length ? 'Aucun avis dans cette liste.' : 'Pas encore d’avis. Ils arriveront ici dès qu’un membre en donnera un sur la page « Vos avis ».'));
  }

  // ================= CLICS VERS LES BOUTIQUES DES CLUBS =================
  // Le relevé à montrer aux clubs : combien de visiteurs Casa Besports a envoyés vers leur boutique (supabase/clics.sql)
  function loadClics() {
    S.loaded.clics = false; S.clicsErr = '';
    var depuis = new Date(); depuis.setMonth(depuis.getMonth() - 12); depuis.setDate(1);
    db(function (c) { return c.from('clics_boutiques').select('club, cree_le').gte('cree_le', depuis.toISOString()).order('cree_le', { ascending: false }).limit(20000); }).then(function (d) {
      S.clics = d || []; S.loaded.clics = true; render();
    }, function (e) { var m = String((e && e.message) || e || ''); S.clicsErr = /relation|does not exist|schema cache|404/i.test(m) ? 'sql' : m; S.loaded.clics = true; render(); });
  }
  function viewClics() {
    var head = [E('h1', { class: 'cba-h' }, 'Clics vers les boutiques des clubs'),
      E('p', { class: 'cba-sub' }, 'Combien de visiteurs Casa Besports a envoyés vers la boutique de chaque club (rubrique « Vos maillots de cœur »). C’est votre preuve chiffrée pour proposer un partenariat à un club ou à son équipementier : montrez-leur ce relevé chaque mois. Aucun nom, e-mail ni adresse IP n’est enregistré.')];
    if (!S.loaded.clics) return head.concat(E('p', {}, 'Chargement…'));
    if (S.clicsErr === 'sql') return head.concat(E('div', { class: 'cba-note' }, E('strong', {}, 'Une étape à faire une seule fois. '), 'Ouvrez Supabase › SQL Editor › New query, collez le contenu du fichier supabase/clics.sql du dépôt, puis cliquez sur Run. Les clics seront comptés à partir de ce moment.'), E('button', { type: 'button', class: 'cba-btn', onclick: loadClics }, 'Réessayer'));
    if (S.clicsErr) return head.concat(E('div', { class: 'cba-note' }, 'Le relevé n’a pas pu être chargé : ' + S.clicsErr), E('button', { type: 'button', class: 'cba-btn', onclick: loadClics }, 'Réessayer'));
    var now = new Date(), mk = function (d) { return d.getFullYear() + '-' + d.getMonth(); };
    var prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    var names = {}; (((window.CASA_BOUTIQUE || {}).maillots) || []).forEach(function (m) { if (m) names[String(m.club || m.nom)] = m.nom; });
    var rows = {};
    (S.clics || []).forEach(function (c) { var r = rows[c.club] || (rows[c.club] = { club: c.club, mois: 0, avant: 0, an: 0 }); var d = new Date(c.cree_le); r.an++; if (mk(d) === mk(now)) r.mois++; else if (mk(d) === mk(prev)) r.avant++; });
    var list = Object.keys(rows).map(function (k) { return rows[k]; }).sort(function (a, b) { return b.an - a.an; });
    var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
    var tot = list.reduce(function (n, r) { return n + r.an; }, 0);
    var releve = 'Relevé Casa Besports : visiteurs envoyés vers votre boutique\n' + list.map(function (r) { return (names[r.club] || r.club) + ' : ' + r.mois + ' en ' + MOIS[now.getMonth()] + ', ' + r.avant + ' en ' + MOIS[prev.getMonth()] + ', ' + r.an + ' sur 12 mois'; }).join('\n');
    return head.concat(
      E('div', { class: 'cba-row', style: 'margin-bottom:.8rem' }, E('strong', {}, tot + ' clic' + (tot > 1 ? 's' : '') + ' sur 12 mois'),
        E('button', { type: 'button', class: 'cba-btn sm', style: 'margin-left:auto', onclick: function () { try { navigator.clipboard.writeText(releve); alert('Relevé copié : collez-le dans votre courriel au club.'); } catch (e) { prompt('Copiez le relevé :', releve); } } }, 'Copier le relevé'),
        E('button', { type: 'button', class: 'cba-btn sm', onclick: loadClics }, 'Actualiser')),
      list.length ? E('table', { class: 'cba-table', style: 'width:100%;border-collapse:collapse' },
        E('thead', {}, E('tr', {}, ['Club', MOIS[now.getMonth()], MOIS[prev.getMonth()], '12 derniers mois'].map(function (h, i) { return E('th', { style: 'text-align:' + (i ? 'right' : 'left') + ';padding:.45rem;border-bottom:1px solid var(--line, #ddd)' }, h); }))),
        E('tbody', {}, list.map(function (r) { return E('tr', pickAttrs({}, 'tableau clics', r.club, names[r.club] || r.club), [names[r.club] || r.club, r.mois, r.avant, r.an].map(function (v, i) { return E('td', { style: 'text-align:' + (i ? 'right' : 'left') + ';padding:.45rem;border-bottom:1px solid var(--line, #eee)' }, String(v)); })); })))
        : E('p', {}, 'Aucun clic enregistré pour l’instant. Les clics apparaissent ici dès qu’un visiteur ouvre la boutique d’un club depuis votre site.'));
  }


  // ================= NOTIFICATIONS (supabase/notifications.sql + fonction « notifications », docs/NOTIFICATIONS.md) =================
  // mode : 'tous' (tous les appareils inscrits), 'personnes' (choisies une à une) ou 'groupe' (un groupe ciblé)
  var NF = { titre: '', texte: '', lien: '/', art: '', mode: 'tous', ids: [], groupe: '', q: '', libelle: '', image: null, lectureImage: false };
  var NOTIF_IMAGE_TYPE = /^image\/(jpeg|png|webp)$/;
  function retirerImageNotif() {
    if (NF.image) URL.revokeObjectURL(NF.image.apercu);
    NF.image = null;
  }
  function choisirImageNotif(file) {
    if (S.busy || NF.lectureImage || !file) return;
    if (!NOTIF_IMAGE_TYPE.test(file.type) || !file.size || file.size > 6 * 1024 * 1024) {
      toast('Choisissez une image JPG, PNG ou WebP de 6 Mo maximum.', true); return;
    }
    var apercu = URL.createObjectURL(file), image = new Image();
    NF.lectureImage = true; render();
    image.onload = function () {
      retirerImageNotif(); NF.image = { fichier: file, apercu: apercu, chemin: '' };
      NF.lectureImage = false; render();
    };
    image.onerror = function () {
      URL.revokeObjectURL(apercu); NF.lectureImage = false; render();
      toast('Impossible de lire cette image.', true);
    };
    image.src = apercu;
  }
  function cheminImageNotif(image) {
    if (!image) return Promise.resolve(undefined);
    if (image.chemin) return Promise.resolve(image.chemin);
    if (!A.uploadImage) return Promise.reject(new Error('Stockage non configuré'));
    return resize(image.fichier).then(function (blob) {
      var ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg';
      var chemin = 'images/notification-' + crypto.randomUUID() + '.' + ext;
      return A.uploadImage(blob, chemin, { nouveau: true }).then(function () { image.chemin = chemin; return chemin; });
    });
  }
  // Les groupes possibles, calculés depuis la liste des abonnés (onglet Abonnés)
  function groupesNotif() {
    var g = [], subs = S.subs || [];
    var add = function (id, label, f) { var ids = subs.filter(f).map(function (u) { return u.id; }); if (ids.length) g.push({ id: id, label: label, ids: ids }); };
    add('payants', 'Abonnés BE+ et payants', aboActif);
    add('gratuits', 'Comptes gratuits', function (u) { return !aboActif(u); });
    toutesFormules().forEach(function (f) { add('formule:' + f.id, 'Formule : ' + formuleLabel(f.id), function (u) { return (u.offres || []).some(function (o) { return o.actif && o.formule === f.id; }) || (!u.offres && u.formule === f.id && aboActif(u)); }); });
    add('redaction', 'Toute la rédaction', function (u) { return u.etiquette && u.etiquette !== 'admin'; });
    var PLURIELS = { redacteur: 'Rédacteurs', collaborateur: 'Chefs d’édition', correspondant: 'Correspondants de club' };
    ETIQUETTES.forEach(function (t) { if (t[0]) add('etiquette:' + t[0], 'Rédaction : ' + (PLURIELS[t[0]] || t[1]), function (u) { return u.etiquette === t[0]; }); });
    add('vestiaire', 'Tous les membres des vestiaires', function (u) { return (u.vestiaires || []).some(function (m) { return m.statut === 'valide'; }); });
    add('coachs', 'Tous les coachs / staffs', function (u) { return (u.vestiaires || []).some(function (m) { return m.statut === 'valide' && m.staff; }) || u.etiquette === 'correspondant'; });
    var clubs = {}; subs.forEach(function (u) { (u.vestiaires || []).forEach(function (m) { if (m.statut === 'valide') clubs[m.club] = 1; }); if (u.etiquette === 'correspondant' && u.club) clubs[u.club] = 1; });
    Object.keys(clubs).sort(function (a, b) { return clubName(a).localeCompare(clubName(b), 'fr'); }).forEach(function (c) {
      var dans = function (u, f) { return (u.vestiaires || []).some(function (m) { return m.club === c && m.statut === 'valide' && (!f || f(m)); }); };
      add('club:' + c, clubName(c) + ' : tout le club', function (u) { return dans(u) || (u.etiquette === 'correspondant' && u.club === c); });
      add('club-staff:' + c, clubName(c) + ' : coachs et staff', function (u) { return dans(u, function (m) { return m.staff; }) || (u.etiquette === 'correspondant' && u.club === c); });
      add('club-joueurs:' + c, clubName(c) + ' : joueurs', function (u) { return dans(u, function (m) { return m.qualite === 'joueur'; }); });
      add('club-seniors:' + c, clubName(c) + ' : section seniors', function (u) { return dans(u, function (m) { return m.section === 'seniors'; }); });
      add('club-jeunes:' + c, clubName(c) + ' : section jeunes (parents)', function (u) { return dans(u, function (m) { return m.section === 'jeunes'; }); });
    });
    return g;
  }
  function nomAbonne(u) { return u.nom || u.email || (u.telephone ? '+' + String(u.telephone).replace(/^\+/, '') : 'Sans nom'); }
  // Destinataires choisis : { ids, libelle } (null = tous les appareils)
  function cibleNotif() {
    if (NF.mode === 'personnes') {
      var noms = NF.ids.map(function (id) { var u = (S.subs || []).filter(function (x) { return x.id === id; })[0]; return u ? nomAbonne(u) : 'un compte'; });
      return { ids: NF.ids.slice(), libelle: noms.length <= 3 ? noms.join(', ') : noms.slice(0, 3).join(', ') + ' et ' + (noms.length - 3) + ' autre' + (noms.length > 4 ? 's' : '') };
    }
    if (NF.mode === 'groupe') { var g = groupesNotif().filter(function (x) { return x.id === NF.groupe; })[0]; return g ? { ids: g.ids, libelle: g.label } : { ids: [], libelle: '' }; }
    return null;
  }
  // Combien de personnes choisies recevront vraiment la notification (celles qui l'ont activée)
  function joignables(ids) {
    if (!postesPrets()) return null;
    var set = {}; ids.forEach(function (id) { set[id] = 1; });
    return (S.subs || []).filter(function (u) { return set[u.id] && u.appareils > 0; }).length;
  }
  function appelNotif(body) { return A.appel ? A.appel('notifications', body) : Promise.reject(new Error('Comptes non configurés')); }
  function loadNotif() {
    S.loaded.notif = false; S.notifErr = '';
    appelNotif({ action: 'etat' }).then(function (d) { S.notif = d || {}; S.loaded.notif = true; render(); }, function (e) {
      var m = String((e && e.message) || e || '');
      S.notifErr = e && e.pasActive ? 'fonction' : /push_|relation|does not exist|notifications\.sql/i.test(m) ? 'sql' : m;
      S.loaded.notif = true; render();
    });
    if (window.CasaNotif) window.CasaNotif.monAppareil().then(function (ep) { S.notifMoi = ep; if (S.tab === 'notif') render(); });
    if (!S.loaded.subs) loadSubs(); // pour choisir les destinataires
  }
  function envoyerNotif(essai) {
    if (S.busy || NF.lectureImage) return;
    var t = NF.titre.trim();
    if (!t) { toast('Écrivez un titre', true); return; }
    var cible = essai ? null : cibleNotif();
    if (cible && !cible.ids.length) { toast(NF.mode === 'groupe' ? 'Choisissez un groupe' : 'Ajoutez au moins une personne', true); return; }
    if (cible && S.notif && S.notif.ciblage === false) { toast('L’envoi ciblé est indisponible sur cette version. Rien n’a été envoyé.', true); return; }
    if (!essai) {
      var n = (S.notif && S.notif.inscrits) || 0;
      var qui = cible ? cible.ids.length + ' personne' + (cible.ids.length > 1 ? 's' : '') + ' (' + cible.libelle + ')' : 'tous les appareils inscrits (' + n + ')';
      if (!confirm('Envoyer « ' + t + ' » à ' + qui + ' maintenant ?\nUne notification envoyée ne peut pas être reprise.')) return;
    }
    if (NF.image && (!S.notif || !S.notif.images)) { toast('Les images ne sont pas encore activées sur le serveur.', true); return; }
    var envoi = { action: 'envoyer', titre: t, texte: NF.texte.trim(), lien: NF.lien.trim() || '/', essai: essai || undefined, personnes: cible ? cible.ids : undefined, cible: cible ? cible.libelle.slice(0, 200) : undefined };
    var image = NF.image;
    S.busy = true; render();
    cheminImageNotif(image).then(function (chemin) {
      if (chemin) envoi.image = chemin;
      return appelNotif(envoi);
    }).then(function (r) {
      S.busy = false;
      var msg = (essai ? 'Essai envoyé à cet appareil' : 'Notification envoyée à ' + r.envoyees + ' appareil' + (r.envoyees > 1 ? 's' : '') + (cible && r.personnes != null ? ' (' + r.personnes + ' personne' + (r.personnes > 1 ? 's' : '') + ' joignable' + (r.personnes > 1 ? 's' : '') + ')' : '')) + (r.echecs ? ' · ' + r.echecs + ' échec(s)' : '') + (r.retirees ? ' · ' + r.retirees + ' appareil(s) désinscrit(s) retiré(s)' : '');
      toast(msg, !!r.echecs && !r.envoyees);
      if (r.erreurs && r.erreurs.length) console.warn('Notifications : ', r.erreurs);
      if (!essai) { retirerImageNotif(); NF.titre = ''; NF.texte = ''; NF.lien = '/'; NF.art = ''; NF.mode = 'tous'; NF.ids = []; NF.groupe = ''; NF.q = ''; }
      loadNotif();
    }, function (e) { S.busy = false; render(); err(e); });
  }
  // Choix des destinataires : tout le monde, une ou plusieurs personnes (recherche par nom), ou un groupe
  function destinatairesBloc() {
    var modes = [['tous', 'Tout le monde'], ['personnes', 'Une ou plusieurs personnes'], ['groupe', 'Un groupe']];
    var out = [E('label', { class: 'cba-lbl', style: 'margin-top:1rem' }, 'Destinataires'),
      E('div', { class: 'cba-row' }, modes.map(function (m) { return E('button', { type: 'button', class: 'cba-chip', 'aria-pressed': String(NF.mode === m[0]), onclick: function () { NF.mode = m[0]; render(); } }, m[1]); }))];
    if (NF.mode === 'tous') return out;
    if (!S.loaded.subs) return out.concat(E('p', {}, 'Chargement de la liste des abonnés…'));
    if (S.subsErr) return out.concat(E('p', { class: 'cba-note' }, 'La liste des abonnés n’a pas pu être chargée (onglet Abonnés) : ' + (S.subsErr === 'sql' ? 'lancez d’abord supabase/abonnes.sql.' : S.subsErr)));
    var note = postesPrets() ? null : E('p', { style: 'font-size:13px;color:var(--muted,#666);margin:.5rem 0 0' }, 'Pour voir qui a activé les notifications et cibler les clubs et les offres, lancez supabase/postes-notifications.sql (guide : docs/POSTES-ET-NOTIFICATIONS.md).');
    if (NF.mode === 'groupe') {
      var gs = groupesNotif(), g = gs.filter(function (x) { return x.id === NF.groupe; })[0];
      var j = g ? joignables(g.ids) : null;
      return out.concat(
        E('select', { class: 'cba-in', style: 'margin-top:.5rem', 'aria-label': 'Groupe', onchange: function (e) { NF.groupe = e.target.value; render(); } },
          E('option', { value: '' }, '— Choisir un groupe —'),
          gs.map(function (x) { return E('option', { value: x.id, selected: x.id === NF.groupe ? true : null }, x.label + ' (' + x.ids.length + ')'); })),
        g ? E('p', { style: 'margin:.5rem 0 0' }, g.ids.length + ' personne' + (g.ids.length > 1 ? 's' : '') + (j != null ? ' · ' + j + ' ' + (j > 1 ? 'ont' : 'a') + ' activé les notifications' : '')) : null, note);
    }
    // Une ou plusieurs personnes : on tape un nom, un prénom, un e-mail, un club…
    var choisis = NF.ids.map(function (id) { return (S.subs || []).filter(function (u) { return u.id === id; })[0]; }).filter(Boolean);
    var q = sansAccent(NF.q.trim());
    var res = q.length < 2 ? [] : (S.subs || []).filter(function (u) { return NF.ids.indexOf(u.id) < 0 && motsAbonne(u).indexOf(q) >= 0; }).slice(0, 8);
    var j2 = joignables(NF.ids);
    var liste = E('div', {});
    var dessine = function () {
      liste.textContent = '';
      var qq = sansAccent(NF.q.trim());
      var rr = qq.length < 2 ? [] : (S.subs || []).filter(function (u) { return NF.ids.indexOf(u.id) < 0 && motsAbonne(u).indexOf(qq) >= 0; }).slice(0, 8);
      add(liste, qq.length >= 2 && !rr.length ? E('p', { style: 'color:var(--muted,#666);margin:.4rem 0' }, 'Personne ne correspond.') : rr.map(ligne));
    };
    var ligne = function (u) {
      return E('div', { class: 'cba-row', style: 'justify-content:space-between;border-bottom:1px solid var(--line,#eee);padding:.35rem 0' },
        E('span', {}, E('strong', {}, nomAbonne(u)), E('span', { style: 'font-size:13px;color:var(--muted,#666)' }, ' ' + [u.email, (u.vestiaires || []).map(function (m) { return clubName(m.club); }).join(', ')].filter(Boolean).join(' · ') + (u.appareils === 0 ? ' · notifications pas activées' : ''))),
        E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { NF.ids.push(u.id); NF.q = ''; render(); var el = root && root.querySelector('[data-nf="q"]'); if (el) el.focus(); } }, 'Ajouter'));
    };
    add(liste, res.map(ligne));
    return out.concat(
      choisis.length ? E('div', { class: 'cba-row', style: 'margin-top:.5rem' }, choisis.map(function (u) {
        return E('button', { type: 'button', class: 'cba-chip', 'aria-pressed': 'true', title: 'Retirer', onclick: function () { NF.ids = NF.ids.filter(function (x) { return x !== u.id; }); render(); } }, nomAbonne(u) + (u.appareils === 0 ? ' (pas activées)' : '') + ' ✕');
      })) : null,
      E('input', { class: 'cba-in', type: 'search', 'data-nf': 'q', style: 'margin-top:.5rem', value: NF.q, placeholder: 'Tapez un nom, un prénom, un e-mail, un club…', 'aria-label': 'Rechercher une personne', oninput: function (e) { NF.q = e.target.value; dessine(); } }),
      liste,
      NF.ids.length ? E('p', { style: 'margin:.5rem 0 0' }, NF.ids.length + ' personne' + (NF.ids.length > 1 ? 's' : '') + ' choisie' + (NF.ids.length > 1 ? 's' : '') + (j2 != null ? ' · ' + j2 + ' ' + (j2 > 1 ? 'ont' : 'a') + ' activé les notifications' : '')) : null,
      note);
  }
  function viewNotif() {
    var head = [E('h1', { class: 'cba-h' }, 'Notifications'),
      E('p', { class: 'cba-sub' }, 'Envoyez une notification sur le téléphone et l’ordinateur des personnes qui ont activé les notifications (page Application, ou la cloche de Mon espace) : à tout le monde, à une seule personne, à quelques personnes choisies ou à un groupe (abonnés BE+, rédaction, un club, ses coachs…). Elle s’affiche même site fermé ; un toucher ouvre la page que vous choisissez. Sur iPhone, seules les personnes qui ont installé l’application la reçoivent.')];
    if (!S.loaded.notif) return head.concat(E('p', {}, 'Chargement…'));
    if (S.notifErr === 'fonction' || S.notifErr === 'sql') return head.concat(E('div', { class: 'cba-note' }, E('strong', {}, 'Deux étapes à faire une seule fois. '),
      '1) Supabase › SQL Editor › New query : collez le contenu du fichier supabase/notifications.sql du dépôt, puis Run. 2) Supabase › Edge Functions › Deploy a new function › Via Editor : nom « notifications », collez supabase/functions/notifications/index.ts, Deploy, puis désactivez « Verify JWT ». Guide pas à pas : docs/NOTIFICATIONS.md.'),
      E('button', { type: 'button', class: 'cba-btn', onclick: loadNotif }, 'Réessayer'));
    if (S.notifErr) return head.concat(E('div', { class: 'cba-note' }, 'Les notifications n’ont pas pu être chargées : ' + S.notifErr), E('button', { type: 'button', class: 'cba-btn', onclick: loadNotif }, 'Réessayer'));
    var d = S.notif || {}, n = d.inscrits || 0, ap = d.appareils || {};
    var arts = (window.CASA_ARTICLES || []).filter(function (a) { return a && a.id && a.title; }).slice(0, 15);
    var lim = function (v, max) { return E('span', { class: 'cba-count' }, v.length + ' / ' + max); };
    var apercu = E('div', { style: 'display:flex;gap:.7rem;align-items:flex-start;background:#1f1f1f;color:#fff;padding:.8rem .9rem;max-width:420px;font-family:system-ui,sans-serif;margin-top:.4rem' },
      E('img', { src: 'assets/app/icon-192.png', alt: '', style: 'width:38px;height:38px;flex:none' }),
      E('div', { style: 'min-width:0' }, E('div', { style: 'font-weight:700;font-size:14px' }, NF.titre || 'Titre de la notification'), E('div', { style: 'font-size:13px;opacity:.85;line-height:1.4;margin-top:.15rem' }, NF.texte || 'Le texte apparaît ici.'), E('div', { style: 'font-size:11px;opacity:.6;margin-top:.3rem' }, 'Casa Besports · ' + location.host),
        NF.image ? E('img', { src: NF.image.apercu, alt: 'Image de la notification', style: 'display:block;width:100%;max-height:180px;object-fit:contain;object-position:left center;margin-top:.55rem' }) : null));
    var maj = function () { render(); var el = root && root.querySelector('[data-nf="' + maj.k + '"]'); if (el) { el.focus(); try { el.setSelectionRange(el.value.length, el.value.length); } catch (x) {} } };
    var champ = function (k, tag, max, extra) {
      return E(tag, Object.assign({ class: 'cba-in', 'data-nf': k, value: NF[k], maxlength: max ? String(max) : null, oninput: function (e) { NF[k] = e.target.value; maj.k = k; maj(); } }, extra || {}));
    };
    var moi = S.notifMoi, cible = cibleNotif();
    return head.concat(
      E('div', { class: 'cba-row', style: 'margin-bottom:.8rem;align-items:baseline' }, E('strong', { style: 'font-size:1.3rem' }, n + ' appareil' + (n > 1 ? 's' : '') + ' inscrit' + (n > 1 ? 's' : '')),
        E('span', { style: 'color:var(--muted,#666);font-size:14px' }, Object.keys(ap).map(function (k) { return k + ' : ' + ap[k]; }).join(' · ')),
        E('button', { type: 'button', class: 'cba-btn sm', style: 'margin-left:auto', onclick: loadNotif }, 'Actualiser')),
      E('div', { class: 'cba-card' },
        E('strong', {}, 'Nouvelle notification'),
        arts.length ? [E('label', { class: 'cba-lbl' }, 'Partir d’un article (facultatif)'),
          E('select', { class: 'cba-in', value: NF.art, onchange: function (e) {
            var a = arts.filter(function (x) { return x.id === e.target.value; })[0]; NF.art = e.target.value;
            if (a) { NF.titre = String(a.title).slice(0, 80); NF.texte = String(a.dek || a.excerpt || '').slice(0, 160); NF.lien = '/#/article/' + encodeURIComponent(a.id); }
            render();
          } }, E('option', { value: '' }, '— Choisir un article —'), arts.map(function (a) { var o = E('option', { value: a.id }, String(a.title).slice(0, 90)); if (a.id === NF.art) o.selected = true; return o; }))] : null,
        E('label', { class: 'cba-lbl' }, 'Titre', lim(NF.titre, 80)), champ('titre', 'input', 80, { placeholder: 'Ex. : Victoire de l’AS Cherbourg 3-1 !' }),
        E('label', { class: 'cba-lbl' }, 'Texte (facultatif)', lim(NF.texte, 160)), champ('texte', 'textarea', 160, { style: 'min-height:80px', placeholder: 'Une phrase courte. Au-delà de 2 lignes, le téléphone coupe le texte.' }),
        E('label', { class: 'cba-lbl' }, 'Page ouverte au toucher'), champ('lien', 'input', 500, { placeholder: '/ (accueil), /#/article/…, ou une adresse https://…' }),
        d.images ? [
          E('label', { class: 'cba-lbl', for: 'cba-notif-image' }, 'Image (facultative)'),
          E('input', { id: 'cba-notif-image', class: 'cba-in', type: 'file', accept: 'image/jpeg,image/png,image/webp', disabled: S.busy || NF.lectureImage ? true : null, onchange: function (ev) { choisirImageNotif(ev.target.files && ev.target.files[0]); } }),
          NF.image ? E('div', { class: 'cba-row', style: 'margin-top:.45rem' }, E('span', {}, NF.image.fichier.name), E('button', { type: 'button', class: 'cba-btn sm', disabled: S.busy || NF.lectureImage ? true : null, onclick: function () { retirerImageNotif(); render(); } }, 'Retirer l’image')) : null,
          E('p', { style: 'font-size:13px;color:var(--muted,#666);margin:.35rem 0 0' }, NF.lectureImage ? 'Vérification de l’image…' : 'JPG, PNG ou WebP, 6 Mo maximum. Le titre et le texte restent visibles si l’appareil n’affiche pas l’image. Choisissez une image diffusable publiquement.')
        ] : null,
        E('label', { class: 'cba-lbl' }, 'Aperçu'), apercu,
        destinatairesBloc(),
        cible && d.ciblage === false ? E('p', { class: 'cba-note', role: 'status' }, 'L’envoi ciblé est temporairement indisponible. L’essai sur cet appareil reste possible.') : null,
        E('div', { class: 'cba-row', style: 'margin-top:1rem' },
          E('button', { type: 'button', class: 'cba-btn pri', disabled: S.busy || NF.lectureImage || !n || !NF.titre.trim() || (cible && (!cible.ids.length || d.ciblage === false)) ? true : null, onclick: function () { envoyerNotif(null); } }, S.busy ? 'Envoi…' : cible ? 'Envoyer à ' + cible.ids.length + ' personne' + (cible.ids.length > 1 ? 's' : '') : 'Envoyer à tous (' + n + ')'),
          E('button', { type: 'button', class: 'cba-btn', disabled: S.busy || NF.lectureImage || !moi || !NF.titre.trim() ? true : null, title: moi ? '' : 'Activez d’abord les notifications sur cet appareil', onclick: function () { envoyerNotif(moi); } }, 'M’envoyer un essai')),
        moi ? null : E('p', { style: 'font-size:13px;color:var(--muted,#666);margin:.6rem 0 0' }, 'Pour recevoir un essai sur cet appareil : fermez l’espace admin, page Application › « Activer les notifications », ou la cloche de Mon espace.')),
      E('h2', { style: 'margin:1.6rem 0 .5rem' }, 'Derniers envois'),
      (d.envois || []).length ? E('table', { class: 'cba-tbl' }, E('tbody', {}, d.envois.map(function (x) {
        return E('tr', pickAttrs({}, 'notification', x.id || x.cree_le, x.titre), E('td', { style: 'white-space:nowrap' }, fmtDate(x.cree_le)), E('td', {}, E('strong', {}, x.titre), x.texte ? E('div', { style: 'font-size:13px;color:var(--muted,#666)' }, x.texte) : null, x.cible ? E('div', { style: 'font-size:12px;color:var(--muted,#666)' }, 'À : ' + x.cible) : null),
          E('td', { style: 'white-space:nowrap;text-align:right' }, (x.essai ? 'Essai · ' : '') + x.envoyees + ' reçue' + (x.envoyees > 1 ? 's' : '') + (x.echecs ? ' · ' + x.echecs + ' échec(s)' : '')));
      }))) : E('p', {}, 'Aucune notification envoyée pour l’instant.'),
      E('div', { class: 'cba-note', style: 'margin-top:1.2rem' }, E('strong', {}, 'Bon usage. '), 'Deux ou trois notifications par semaine au maximum (grands résultats, nouvelle Gazette, info importante d’un club) : au-delà, les gens les coupent. Une notification ne peut pas être reprise une fois envoyée : faites d’abord un essai sur votre téléphone.'));
  }

  // ================= AIDE =================
  // ---------- Le Direct BE+ (js/direct.js) : la régie s'ouvre par-dessus le site ----------
  function maree() {
    var icon = document.createElementNS('http://www.w3.org/2000/svg','svg');
    icon.setAttribute('viewBox','0 0 24 24');
    icon.setAttribute('width','22'); icon.setAttribute('height','22');
    icon.setAttribute('aria-hidden','true');
    icon.style.cssText='vertical-align:middle;margin-right:8px;flex:none';
    var path = document.createElementNS(icon.namespaceURI,'path');
    path.setAttribute('d','M2 7Q5 4 9 7T16 7T22 7 M2 12Q5 9 9 12T16 12T22 12 M2 17Q5 14 9 17T16 17T22 17');
    path.setAttribute('stroke','currentColor'); path.setAttribute('stroke-width','2');
    path.setAttribute('stroke-linecap','round'); path.setAttribute('fill','none');
    icon.appendChild(path); return icon;
  }
  var stopDirectTest = null;
  function viewDirect() {
    var ok = !!(window.CasaDirect && window.CasaDirect.adaptateurs);
    var controller, generation=0, timerTest;
    var input=E('input',{id:'cb-flux-test',type:'url',class:'cba-in',style:'width:100%;box-sizing:border-box;min-height:44px;margin:.5rem 0',autocomplete:'off',placeholder:'https://…/direct.m3u8'});
    var status=E('p',{role:'status',style:'margin:.8rem 0;overflow-wrap:anywhere'});
    var box=E('div',{style:'max-width:760px;background:#071822'});
    function stop() {
      generation++; clearTimeout(timerTest);
      if(controller) { try { controller.detruire(); } catch(e) {} controller=null; }
      box.textContent=''; status.textContent='';
    }
    function run() {
      stop();
      var token=generation, url=input.value.trim(), parsed;
      try { parsed=new URL(url); } catch(e) {}
      if(!parsed || parsed.protocol!=='https:' || parsed.username || parsed.password) {
        status.textContent='Saisissez un lien vidéo HTTPS valide.'; input.focus(); return;
      }
      var adapter=window.CasaDirect.adaptateurs.detecter(url);
      if(!adapter) {status.textContent='Format non reconnu. Vérifiez le lien du lecteur.';return;}
      function report(msg) { if(token===generation){clearTimeout(timerTest);status.textContent=msg;} }
      function fail(){report('Lecture impossible. Vérifiez le lien, les autorisations du flux et la connexion.');}
      status.textContent='Connexion au flux…';
      timerTest=setTimeout(function(){report('Aucune lecture détectée. Vérifiez la source ou relancez le test.');},20000);
      try {
        controller=adapter.monter(box,url,{pret:function(){},maj:function(){},erreur:fail});
        var media=box.querySelector('video,iframe');
        if(!media) {fail();return;}
        media.style.cssText='display:block;position:static;width:100%;height:auto;aspect-ratio:16/9;object-fit:contain;max-height:52vh;border:0';
        media.addEventListener('error',fail);
        if(media.tagName==='VIDEO'){
          media.controls=true;
          media.addEventListener('playing',function(){report('Lecture en cours. Activez le son pour vérifier l’audio.');});
          media.addEventListener('pause',function(){if(!media.error)report('Lecture en pause.');});
          media.addEventListener('ended',function(){report('Lecture terminée.');});
        } else report('Lecteur externe. Vérifiez l’image et le son directement dans le lecteur.');
      } catch(e) {stop();status.textContent='Impossible de lancer le lecteur. Vérifiez le lien.';}
    }
    input.addEventListener('input',stop);
    input.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();run();}});
    var panel=E('div',{id:'cb-test-prive',style:'display:none;margin-top:1rem'},
      E('label',{for:'cb-flux-test'},'Lien du flux vidéo'),
      input,E('div',{class:'cba-row'},
        E('button',{type:'button',class:'cba-btn pri',onclick:run},'Lancer le test'),
        E('button',{type:'button',class:'cba-btn',onclick:hide},'Fermer le test')),
      E('p',{class:'cba-sub'},'Aperçu privé. Aucun lien enregistré, aucune diffusion sur BE+.'),
      status,box);
    function hide(){stop();input.value='';panel.style.display='none';toggle.setAttribute('aria-expanded','false');toggle.focus();}
    var toggle=E('button',{type:'button',class:'cba-btn',disabled:!ok,'aria-expanded':'false','aria-controls':'cb-test-prive',onclick:function(){
      if(panel.style.display!=='none')return hide();
      panel.style.display='block';toggle.setAttribute('aria-expanded','true');input.focus();
    }},maree(),'Tester mon flux vidéo');
    stopDirectTest=stop;
    return [E('h1', { class: 'cba-h' }, 'Le Direct BE+'),
      E('p', { class: 'cba-sub' }, 'Retransmettez un match en direct dans la rubrique Vidéos : lecteur haute qualité, tribune des supporters, stats, compositions, changements et infos de l’équipe, tout se pilote depuis la régie pendant la rencontre.'),
      E('div', { class: 'cba-card' },
        E('strong', {}, 'La régie'),
        E('p', { class: 'cba-sub', style: 'font-size:14px;margin:.3rem 0 .8rem' }, 'Créez un direct (équipes, date, lien du flux vidéo), publiez-le, puis pendant le match : score, chrono, buts, cartons, changements, stats, compositions, infos et sondages.'),
        E('div', { class: 'cba-row' },
          E('button', { type: 'button', class: 'cba-btn pri', disabled: !ok, onclick: function () { close(); setTimeout(function () { window.CasaDirect.regie(); }, 50); } }, 'Ouvrir la régie'),
          E('button', { type: 'button', class: 'cba-btn', disabled: !ok, onclick: function () { close(); setTimeout(function () { window.CasaDirect.ouvrir('apercu', { regie: true }); }, 50); } }, 'Voir l’aperçu (match fictif)'), toggle), panel),
      E('div',{style:'display:flex;align-items:center;margin-top:1rem;font-weight:700'},maree(),ok?'Régie configurée':'Régie indisponible')];
  }

  // ---------- Mise à jour du Terrain : sources et démarche, effectifs et staffs (js/poste-terrain.js) ----------
  function ptCtx() {
    return { E: E, S: S, clone: clone, toast: toast, err: err, render: render, fmtDate: fmtDate, howTo: howTo, bar: actionBar,
      setTab: function (t) { S.side = false; setTab(t); render(); if (body) body.scrollTop = 0; },
      saveContent: function (k, v) { return A.saveContent(k, v); },
      draftGet: draftGet, draftPut: draftPut, draftDel: draftDel,
      dirty: function (on) { if (on) { if (!S.dirty) { S.dirty = true; dirtyUi(); } } else S.dirty = false; },
      busy: function (b) { S.busy = !!b; },
      preview: function (k, v, extras, vue, onPub) { startPreview(k, v, { extras: extras, view: vue.view, extra: vue.extra, onPublish: onPub }); },
      // ouvre la compétition dans l'onglet Résultats, au niveau du bloc « Importer »
      goSport: function (id) { if (S.tab !== 'sport') setTab('sport'); if (S.tab !== 'sport') return; S.spComp = id; render(); var el = root && root.querySelector('#cba-imp'); if (el) el.scrollIntoView({ block: 'start' }); },
      // nouvelle compétition dans le brouillon des résultats (publiée avec « Enregistrer et publier »)
      newComp: function (sport, label) {
        if (S.tab !== 'sport') setTab('sport'); if (S.tab !== 'sport') return null;
        var id = slug(label), i = 2; while (spCompOf(id)) id = slug(label) + '-' + (i++);
        (S.sp.comps[sport] = S.sp.comps[sport] || []).push({ id: id, label: label }); S.sp.tables[id] = S.sp.tables[id] || [];
        spMark(); return id;
      } };
  }
  function viewTerrain() { return window.CasaPosteTerrain ? window.CasaPosteTerrain.vueSources(ptCtx()) : [E('h1', { class: 'cba-h' }, 'Mise à jour du Terrain'), E('p', {}, 'Module indisponible : rechargez la page.')]; }
  function viewEffectifs() { return window.CasaPosteTerrain ? window.CasaPosteTerrain.vueEffectifs(ptCtx()) : [E('h1', { class: 'cba-h' }, 'Effectifs et staffs'), E('p', {}, 'Module indisponible : rechargez la page.')]; }

  // ---------- Résultats et classements (saisie à la main) ----------
  var SP_SPORTS = ['Football', 'Basketball', 'Rugby', 'Handball', 'Volley-ball', 'Water-polo', 'Natation', 'Judo', 'Tennis', 'Trail'];
  function spBlank() { return { maj: null, sources: [], comps: {}, tables: {}, matches: [], teamClub: {}, clubs: [], buteurs: {} }; }
  function spLoad() {
    var v = clone(window.CASA_SPORT) || {}; var b = spBlank();
    Object.keys(b).forEach(function (k) { if (v[k] == null) v[k] = b[k]; });
    S.sp = v; S.dirty = false;
    if (!S.spComp || !spCompOf(S.spComp)) { var f = spAllComps()[0]; S.spComp = f ? f.id : null; }
  }
  function spAllComps() { var out = []; Object.keys(S.sp.comps || {}).forEach(function (sp) { (S.sp.comps[sp] || []).forEach(function (c) { out.push({ id: c.id, label: c.label, sport: sp }); }); }); return out; }
  function spCompOf(id) { return spAllComps().find(function (c) { return c.id === id; }) || null; }
  function spNum(v) { var n = parseInt(v, 10); return isNaN(n) ? 0 : n; }
  // Rang lu dans une source : uniquement un tableau complet, rangs 1 à N,
  // sans doublons, points décroissants. Les confrontations directes peuvent
  // primer sur la différence de buts ; ne pas inventer ce départage.
  function spRangsValides(rows, marques) {
    if (!rows.length) return false;
    var noms = new Set(), ord = rows.slice().sort(function (a, b) { return Number(a.rangSource) - Number(b.rangSource); });
    return ord.every(function (r, i) {
      var equipe = String(r.team || '').trim().toLowerCase(), pts = Number(r.pts);
      if (!equipe || noms.has(equipe) || !/^\d+$/.test(String(r.rangSource)) || Number(r.rangSource) !== i + 1 ||
          (marques && Number(r.rangSourceTotal) !== rows.length) || r.pts == null || r.pts === '' ||
          !Number.isInteger(pts) || (i && pts > Number(ord[i - 1].pts))) return false;
      noms.add(equipe); return true;
    });
  }
  function spOublierRangs(rows) {
    rows.forEach(function (r) { delete r.rangSource; delete r.rangSourceTotal; });
  }
  function spMarquerRangs(rows, complet) {
    if (!complet || !spRangsValides(rows, false) || rows.some(function (r) { return r.rangSourceTotal != null && Number(r.rangSourceTotal) !== rows.length; })) { spOublierRangs(rows); return false; }
    rows.forEach(function (r) { r.rangSource = Number(r.rangSource); r.rangSourceTotal = rows.length; });
    return true;
  }
  function spNormaliserClassement(rows) {
    var remplies = (rows || []).filter(function (r) { return r && r.team && String(r.team).trim(); });
    var garder = spRangsValides(remplies, true);
    var propres = remplies.map(function (r) {
      var o = { team: String(r.team).trim(), j: spNum(r.j), g: spNum(r.g), n: spNum(r.n), p: spNum(r.p), diff: spNum(r.diff), pts: spNum(r.pts), form: String(r.form || '').toUpperCase().replace(/[^VNDP]/g, '').replace(/P/g, 'D').slice(-5) };
      if (r.rangSource != null) { o.rangSource = r.rangSource; o.rangSourceTotal = r.rangSourceTotal; }
      return o;
    });
    if (garder) return propres.sort(function (a, b) { return a.rangSource - b.rangSource; });
    spOublierRangs(propres);
    return propres.sort(function (a, b) { return b.pts - a.pts || b.diff - a.diff; });
  }
  function spNormaliserClassements(v) {
    Object.keys(v.tables || {}).forEach(function (k) { v.tables[k] = spNormaliserClassement(v.tables[k]); });
    return v;
  }
  function spClubs() { try { return (window.CasaSite && window.CasaSite.data && window.CasaSite.data().clubs) || []; } catch (e) { return []; } }
  function spTeams(onlyUsed) {
    var t = {}; Object.keys(S.sp.tables || {}).forEach(function (k) { (S.sp.tables[k] || []).forEach(function (r) { if (r.team) t[r.team] = 1; }); });
    (S.sp.matches || []).forEach(function (m) { if (m.home) t[m.home] = 1; if (m.away) t[m.away] = 1; });
    if (!onlyUsed) spClubs().forEach(function (c) { t[c.name] = 1; });
    return Object.keys(t).sort(function (a, b) { return a.localeCompare(b, 'fr'); });
  }
  function spSave() {
    var v = S.sp, clubs = spClubs(), bad = null;
    (v.matches || []).forEach(function (m) {
      if (!m.date || !m.home || !m.away) bad = bad || 'Un match n’a pas de date ou d’équipe';
      var done = m.hs !== null && m.hs !== '' && m.hs != null && m.as !== null && m.as !== '' && m.as != null;
      m.hs = done ? spNum(m.hs) : null; m.as = done ? spNum(m.as) : null; m.status = done ? 'done' : 'up';
      m.id = slug(m.comp) + '-' + m.date + '-' + slug(m.home) + '-' + slug(m.away);
    });
    if (bad) { toast(bad, true); return; }
    var ids = {}, dup = null; v.matches.forEach(function (m) { if (ids[m.id]) dup = m.home + ' – ' + m.away + ' (' + m.date + ')'; ids[m.id] = 1; });
    if (dup) { toast('Match en double : ' + dup, true); return; }
    spNormaliserClassements(v);
    Object.keys(v.buteurs || {}).forEach(function (k) {
      v.buteurs[k] = (v.buteurs[k] || []).filter(function (b) { return b.joueur && String(b.joueur).trim() && spNum(b.buts) > 0; })
        .map(function (b) { return { joueur: String(b.joueur).trim(), team: String(b.team || '').trim(), buts: spNum(b.buts) }; })
        .sort(function (a, b) { return b.buts - a.buts; });
      if (!v.buteurs[k].length || !spCompOf(k)) delete v.buteurs[k];
    });
    spTeams(true).forEach(function (t) { var c = clubs.find(function (x) { return x.name === t; }); if (c && !v.teamClub[t]) v.teamClub[t] = c.id; });
    if (v.sources.indexOf('Saisie de la rédaction (espace administrateur)') < 0) v.sources.push('Saisie de la rédaction (espace administrateur)');
    v.maj = new Date().toISOString();
    S.busy = true; render();
    A.saveContent('CASA_SPORT', v).then(function () { draftDel('CASA_SPORT'); S.busy = false; spLoad(); render(); toast('Publié : visible par tous les visiteurs'); }, function (e) { S.busy = false; render(); err(e); });
  }
  function spMark() { draftLater(); if (!S.dirty) { S.dirty = true; dirtyUi(); } }
  function spIn(obj, k, opts) {
    opts = opts || {};
    return E('input', { class: 'cba-in', type: opts.type || 'text', value: obj[k] == null ? '' : String(obj[k]), placeholder: opts.ph || null, list: opts.list || null, style: opts.style || null,
      inputmode: opts.type === 'number' ? 'numeric' : null, 'aria-label': opts.label || k,
      oninput: function (e) { if (opts.invaliderRangs && String(obj[k]) !== e.target.value) opts.invaliderRangs(); obj[k] = e.target.value; spMark(); } });
  }
  function viewSport() {
    if (!S.sp) spLoad();
    var v = S.sp, comps = spAllComps(), cur = spCompOf(S.spComp), edited = (A.editedKeys ? A.editedKeys() : []).indexOf('CASA_SPORT') >= 0;
    var nc = { sport: 'Football', label: '' };
    var out = [actionBar({
        title: 'Résultats et classements',
        preview: function () { startPreview('CASA_SPORT', spNormaliserClassements(clone(S.sp)), cur ? { extra: { dSport: cur.sport, dComp: cur.id, dTab: 'table', matchId: null } } : null); },
        draft: function () { toast(draftPut('CASA_SPORT', S.sp) ? 'Brouillon enregistré sur cet appareil (non publié)' : 'Brouillon impossible : stockage du navigateur indisponible'); },
        save: spSave,
        cancel: function () { if ((S.dirty || draftGet('CASA_SPORT')) && !confirm('Abandonner les modifications et supprimer le brouillon ?')) return; draftDel('CASA_SPORT'); spLoad(); render(); },
        reset: edited ? function () { if (!confirm('Effacer tout ce qui a été saisi ici et revenir au fichier contenus/sport.js du dépôt ?')) return; S.busy = true; render(); A.resetContent('CASA_SPORT').then(function () { S.busy = false; spLoad(); render(); toast('Version d’origine rétablie'); }, function (e) { S.busy = false; render(); err(e); }); } : null }),
      howTo('Saisissez vous-même les classements, les scores et les prochains matchs. Ils s’affichent dans « Le Terrain » dès que vous publiez. Une case de score vide = match à venir.'),
      draftNote('CASA_SPORT', function (d) { S.sp = d; }),
      v.maj ? E('p', { class: 'cba-sub', style: 'margin-top:-.6rem' }, 'Dernière publication : ' + fmtDate(v.maj)) : null,
      spEtat(),
      E('datalist', { id: 'cba-teams' }, spTeams().map(function (t) { return E('option', { value: t }); }))];

    // compétitions
    out.push(E('div', { class: 'cba-card' }, E('strong', {}, '1. Compétitions'),
      comps.length ? E('div', { class: 'cba-row', style: 'margin:.6rem 0' }, comps.map(function (c) {
        return E('button', { type: 'button', class: 'cba-chip', 'aria-pressed': String(c.id === S.spComp), onclick: function () { S.spComp = c.id; render(); } }, c.label, E('span', { class: 'cba-chip-sub' }, c.sport));
      })) : E('p', { class: 'cba-sub', style: 'margin:.5rem 0' }, 'Aucune compétition pour l’instant : ajoutez la première ci-dessous (par exemple « Régional 2 · groupe B »).'),
      E('div', { class: 'cba-row', style: 'margin-top:.4rem' },
        E('select', { class: 'cba-in', style: 'flex:0 1 170px', 'aria-label': 'Discipline', onchange: function (e) { nc.sport = e.target.value; } }, SP_SPORTS.map(function (s) { return E('option', { value: s }, s); })),
        E('input', { class: 'cba-in', style: 'flex:1 1 220px', placeholder: 'Nom de la compétition', 'aria-label': 'Nom de la compétition', oninput: function (e) { nc.label = e.target.value; } }),
        E('button', { type: 'button', class: 'cba-btn', onclick: function () {
          var label = nc.label.trim(); if (!label) { toast('Donnez un nom à la compétition', true); return; }
          var id = slug(label), i = 2; while (spCompOf(id)) id = slug(label) + '-' + (i++);
          (v.comps[nc.sport] = v.comps[nc.sport] || []).push({ id: id, label: label }); v.tables[id] = v.tables[id] || [];
          S.spComp = id; spMark(); render();
        } }, 'Ajouter la compétition'))));

    if (cur) {
      var rows = v.tables[cur.id] = v.tables[cur.id] || [];
      out.push(E('div', { class: 'cba-card' },
        E('div', { class: 'cba-row' }, E('strong', { style: 'margin-right:auto' }, cur.label + ' · ' + cur.sport),
          E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { var n = prompt('Nouveau nom de la compétition', cur.label); if (!n || !n.trim()) return; (v.comps[cur.sport] || []).forEach(function (c) { if (c.id === cur.id) c.label = n.trim(); }); spMark(); render(); } }, 'Renommer'),
          E('button', { type: 'button', class: 'cba-btn sm dan', onclick: function () {
            if (!confirm('Supprimer « ' + cur.label + ' », son classement et ses matchs ?')) return;
            v.comps[cur.sport] = (v.comps[cur.sport] || []).filter(function (c) { return c.id !== cur.id; }); if (!v.comps[cur.sport].length) delete v.comps[cur.sport];
            delete v.tables[cur.id]; if (v.buteurs) delete v.buteurs[cur.id]; v.matches = v.matches.filter(function (m) { return m.comp !== cur.id; }); S.spComp = null; spLoadKeep(); spMark(); render();
          } }, 'Supprimer la compétition'))));

      // classement
      var invaliderRangs = function () { spOublierRangs(rows); };
      var num = function (r, k, l) { return E('td', {}, spIn(r, k, { type: 'number', label: l, style: 'min-width:52px;padding:.4rem', invaliderRangs: invaliderRangs })); };
      out.push(E('div', { class: 'cba-card' }, E('strong', {}, '2. Classement'),
        E('p', { class: 'cba-sub', style: 'margin:.3rem 0 .6rem;font-size:14px' }, 'Une ligne par équipe. Un classement complet importé avec des rangs vérifiés conserve son ordre. Après une modification manuelle des équipes ou des chiffres, ou une mise à jour partielle, l’ordre est recalculé par points puis différence de buts. Forme : les 5 derniers matchs (V, N, D), ex. VVNDV.'),
        E('button', { type: 'button', class: 'cba-btn cba-add', style: 'margin:0 0 .6rem', onclick: function () { invaliderRangs(); rows.unshift({ team: '', j: 0, g: 0, n: 0, p: 0, diff: 0, pts: 0, form: '' }); spMark(); render(); } }, '+ Ajouter une équipe'),
        E('div', { style: 'overflow-x:auto' }, E('table', { class: 'cba-tbl' },
          E('thead', {}, E('tr', {}, ['Équipe', 'J', 'G', 'N', 'P', 'Diff.', 'Pts', 'Forme', ''].map(function (h) { return E('th', {}, h); }))),
          E('tbody', {}, rows.map(function (r, i) {
            return E('tr', pickAttrs({}, 'classement', r, r.team || 'Équipe ' + (i + 1), rows), E('td', {}, spIn(r, 'team', { list: 'cba-teams', label: 'Équipe', style: 'min-width:170px;padding:.4rem', invaliderRangs: invaliderRangs })),
              num(r, 'j', 'Joués'), num(r, 'g', 'Gagnés'), num(r, 'n', 'Nuls'), num(r, 'p', 'Perdus'), num(r, 'diff', 'Différence'), num(r, 'pts', 'Points'),
              E('td', {}, spIn(r, 'form', { label: 'Forme', ph: 'VVNDV', style: 'min-width:80px;padding:.4rem' })),
              E('td', {}, E('button', { type: 'button', class: 'cba-btn sm dan', 'aria-label': 'Retirer cette équipe', onclick: function () { invaliderRangs(); rows.splice(i, 1); spMark(); render(); } }, '✕')));
          }))))));

      // meilleurs buteurs (onglet Classement du Terrain)
      v.buteurs = v.buteurs || {};
      var bus = v.buteurs[cur.id] = v.buteurs[cur.id] || [];
      var unite = cur.sport === 'Basketball' ? 'Points' : cur.sport === 'Rugby' ? 'Essais' : 'Buts';
      out.push(E('div', { class: 'cba-card' }, E('strong', {}, '2 bis. Meilleurs buteurs de la saison'),
        E('p', { class: 'cba-sub', style: 'margin:.3rem 0 .6rem;font-size:14px' }, 'Facultatif. Une ligne par joueur, d’après les feuilles de match ou les comptes rendus publiés. Le tableau s’affiche sous le classement (les 10 premiers), trié tout seul.'),
        E('button', { type: 'button', class: 'cba-btn cba-add', style: 'margin:0 0 .6rem', onclick: function () { bus.unshift({ joueur: '', team: '', buts: 1 }); spMark(); render(); } }, '+ Ajouter un joueur'),
        bus.length ? E('div', { style: 'overflow-x:auto' }, E('table', { class: 'cba-tbl' },
          E('thead', {}, E('tr', {}, ['Joueur', 'Équipe', unite, ''].map(function (h) { return E('th', {}, h); }))),
          E('tbody', {}, bus.map(function (b, i) {
            return E('tr', pickAttrs({}, 'buteur', b, b.joueur || 'Joueur ' + (i + 1), bus), E('td', {}, spIn(b, 'joueur', { label: 'Joueur', ph: 'Prénom Nom', style: 'min-width:160px;padding:.4rem' })),
              E('td', {}, spIn(b, 'team', { list: 'cba-teams', label: 'Équipe', style: 'min-width:160px;padding:.4rem' })),
              E('td', {}, spIn(b, 'buts', { type: 'number', label: unite, style: 'min-width:60px;padding:.4rem' })),
              E('td', {}, E('button', { type: 'button', class: 'cba-btn sm dan', 'aria-label': 'Retirer ce joueur', onclick: function () { bus.splice(i, 1); spMark(); render(); } }, '✕')));
          })))) : null));

      // matchs
      var ms = v.matches.filter(function (m) { return m.comp === cur.id; }).sort(function (a, b) { return (b.date || '') > (a.date || '') ? 1 : -1; });
      out.push(E('div', { class: 'cba-card' }, E('strong', {}, '3. Matchs (résultats et à venir)'),
        E('p', { class: 'cba-sub', style: 'margin:.3rem 0 .6rem;font-size:14px' }, 'Laissez les scores vides pour un match à venir, remplissez-les quand le match est joué. Pensez à retirer les matchs reportés.'),
        E('button', { type: 'button', class: 'cba-btn cba-add', style: 'margin:0 0 .2rem', onclick: function () { v.matches.push({ id: '', sport: cur.sport, comp: cur.id, date: new Date().toISOString().slice(0, 10), time: '15:00', home: '', away: '', hs: null, as: null, status: 'up', venue: '', source: '' }); spMark(); render(); } }, '+ Ajouter un match'),
        ms.length ? ms.map(function (m) {
          return E('fieldset', pickAttrs({ style: 'border:1px dashed var(--line,#ccc);padding:.4rem .8rem .8rem;margin:.6rem 0' }, 'match', m, [m.home, m.away].filter(Boolean).join(' – ') || 'Match', v.matches),
            E('div', { class: 'cba-grid2' },
              E('div', {}, E('label', { class: 'cba-lbl' }, 'Date'), spIn(m, 'date', { type: 'date', label: 'Date' })),
              E('div', {}, E('label', { class: 'cba-lbl' }, 'Heure'), spIn(m, 'time', { type: 'time', label: 'Heure' })),
              E('div', {}, E('label', { class: 'cba-lbl' }, 'Domicile'), spIn(m, 'home', { list: 'cba-teams', label: 'Équipe à domicile' })),
              E('div', {}, E('label', { class: 'cba-lbl' }, 'Extérieur'), spIn(m, 'away', { list: 'cba-teams', label: 'Équipe à l’extérieur' })),
              E('div', {}, E('label', { class: 'cba-lbl' }, 'Score domicile'), spIn(m, 'hs', { type: 'number', label: 'Score domicile', ph: 'à venir' })),
              E('div', {}, E('label', { class: 'cba-lbl' }, 'Score extérieur'), spIn(m, 'as', { type: 'number', label: 'Score extérieur', ph: 'à venir' })),
              E('div', {}, E('label', { class: 'cba-lbl' }, 'Lieu (facultatif)'), spIn(m, 'venue', { label: 'Lieu' })),
              E('div', {}, E('label', { class: 'cba-lbl' }, 'Source (facultatif)'), spIn(m, 'source', { label: 'Source', ph: 'adresse de la feuille de match' }))),
            E('button', { type: 'button', class: 'cba-btn sm dan', style: 'margin-top:.6rem', onclick: function () { v.matches = v.matches.filter(function (x) { return x !== m; }); spMark(); render(); } }, 'Retirer ce match'));
        }) : E('p', { class: 'cba-sub', style: 'font-size:14px' }, 'Aucun match pour cette compétition.')));
      out.push(spImport(cur));
    }
    return out;
  }

  // ---------- État des mises à jour automatiques ----------
  function spEtat() {
    var auto = window.CASA_SPORT_AUTO || {}, fic = (A.originalContent ? A.originalContent('CASA_SPORT') : window.CASA_SPORT) || {};
    var lignes = [];
    Object.keys(auto).forEach(function (sp) { var a = auto[sp] || {}; lignes.push([sp + ' (tous niveaux, import automatique)', a.maj, (a.comps || []).length + ' compétitions, ' + (a.matches || []).length + ' matchs à ±14 jours', a.source || '']); });
    lignes.push(['Autres disciplines (tâche « Résultats et classements »)', fic.maj, ((fic.matches || []).length) + ' matchs', (fic.sources || []).join(', ')]);
    var vieux = function (d) { return !d || (Date.now() - new Date(d).getTime()) > 2 * 86400000; };
    var retard = lignes.filter(function (l) { return vieux(l[1]); });
    return E('div', { class: 'cba-card' }, E('strong', {}, 'Mises à jour automatiques'),
      E('p', { class: 'cba-sub', style: 'margin:.3rem 0 .6rem;font-size:14px' }, 'La tâche planifiée « Résultats et classements » tourne chaque jour vers 7 h 15 et 22 h 15. Les calendriers complets de la saison sont relus chaque matin. Football, basket, rugby et les autres disciplines sans lecture automatique : ouvrez une compétition et utilisez « Importer » (capture d’écran, texte copié ou fichier).'),
      E('table', { class: 'cba-tbl' }, E('tbody', {}, lignes.map(function (l) {
        return E('tr', {}, E('td', {}, E('strong', {}, l[0]), E('div', { class: 'cba-sub', style: 'font-size:12.5px' }, l[2])),
          E('td', { style: 'white-space:nowrap' + (vieux(l[1]) ? ';color:var(--danger,#b3261e);font-weight:600' : '') }, l[1] ? fmtDate(l[1]) : 'jamais'));
      }))),
      retard.length ? E('p', { class: 'cba-note', style: 'margin:.8rem 0 0' }, 'Pas de mise à jour depuis plus de 2 jours pour : ' + retard.map(function (l) { return l[0].replace(/ \(.*$/, ''); }).join(', ') + '. Sur claude.ai › Code › Tâches planifiées, ouvrez « Résultats et classements » et cliquez « Run now ».') : null);
  }

  // ---------- Importer : capture d'écran, texte copié ou fichier (js/import-resultats.js + js/import-calendrier.js) ----------
  // Matchs (résultats, calendrier, agenda), classement ou statistiques d'un match. Aperçu modifiable, rien n'est publié avant « Enregistrer et publier ».
  var IMP_ACCEPT = 'image/*,.png,.jpg,.jpeg,.webp,.heic,.pdf,.xlsx,.xls,.xlsm,.ods,.csv,.tsv,.txt,.ics,.docx,.odt,.html,.htm,.json,text/calendar,text/csv,text/plain,application/json';
  var IMP_EXT = /\.(png|jpe?g|webp|heic|heif|gif|bmp|pdf|xlsx|xls|xlsm|ods|csv|tsv|txt|ics|docx|odt|html?|json)$/i;
  var IMP_GENRES = [['auto', 'Deviner tout seul'], ['matchs', 'Matchs : résultats, calendrier, agenda'], ['classement', 'Classement'], ['stats', 'Statistiques d’un match']];
  var IMP_COLS = [['', '—'], ['pts', 'Pts'], ['j', 'J'], ['g', 'G'], ['n', 'N'], ['p', 'P'], ['bp', 'BP'], ['bc', 'BC'], ['diff', 'Diff.']];
  function spImport(cur) {
    var v = S.sp, st = S.spImp && S.spImp.comp === cur.id ? S.spImp : (S.spImp = { comp: cur.id, txt: '', res: null, pick: {}, genre: 'auto', fichiers: [], prog: '' });
    var IR = window.CasaImportRes, IC = window.CasaImportCal;
    var cle = IC ? IC.cle : function (t) { return String(t || '').toLowerCase(); };
    var auto = [], A2 = window.CASA_SPORT_AUTO || {}, CAL = window.CASA_CALENDRIERS || {};
    Object.keys(A2).forEach(function (sp) { auto = auto.concat((A2[sp] || {}).matches || []); });
    Object.keys(CAL).forEach(function (k) { auto = auto.concat(CAL[k].matches || []); });
    var equipes = function () { return spTeams().concat((v.tables[cur.id] || []).map(function (r) { return r.team; })); };
    function existant(m) {
      var k = m.date + '|' + cle(m.home) + '|' + cle(m.away);
      var ici = (v.matches || []).find(function (x) { return x.date + '|' + cle(x.home) + '|' + cle(x.away) === k; });
      if (ici) return { ou: ici.comp === cur.id ? 'cette compétition' : 'une autre compétition', m: ici };
      var au = auto.find(function (x) { return x.date + '|' + cle(x.home) + '|' + cle(x.away) === k; });
      return au ? { ou: 'l’import automatique', m: au, auto: true } : null;
    }
    // Clubs absents du site : créés d'office (dans le brouillon, publiés avec « Enregistrer et publier »), sans aucune donnée personnelle
    var MOTS_SPORT = /\b(football|foot|basket|basketball|handball|hand|rugby|volley|volley-ball|volleyball|water-polo|natation|judo|tennis|club|fc|bc|hb|rc)\b/g;
    function cleClub(t) { return cle(t).replace(MOTS_SPORT, ' ').replace(/\s+/g, ' ').trim(); }
    function clubsDuSport() {
      var l = spClubs().filter(function (c) { return !c.sport || c.sport === cur.sport; }).map(function (c) { return { id: c.id, name: c.name }; });
      (v.clubs || []).forEach(function (c) { if ((!c.sport || c.sport === cur.sport) && !l.some(function (x) { return x.id === c.id; })) l.push({ id: c.id, name: c.name }); });
      return l;
    }
    function lienConnu(team) {
      if (v.teamClub[team]) return true;
      try { var tc = window.CasaSite && window.CasaSite.more && window.CasaSite.more().teamClub; if (tc && tc[team]) return true; } catch (e) { /* site pas prêt */ }
      return false;
    }
    // pour chaque équipe : club existant (même discipline) ou club à créer
    function clubsAbsents(teams) {
      var clubs = clubsDuSport(), a_creer = {}, liens = {}, reconnus = [];
      teams.forEach(function (team) {
        team = String(team || '').trim(); if (!team || lienConnu(team)) return;
        var base = IR.nomClub(team), CM = window.CasaClubMatch, k = CM ? CM.cle(base) : cleClub(base);
        var hit = clubs.find(function (c) { return cleClub(c.name) === cleClub(base) || cle(c.name) === cle(team); });
        // nom écrit autrement (« FC Flers » / « Flers FC », « ST » / « Saint », une lettre mal lue) : js/clubs-correspondance.js
        if (!hit && CM) { hit = CM.trouver(base, '', clubs); if (hit) reconnus.push(team + ' → ' + hit.name); }
        else if (!hit && k) { var p = IR.rapprocher(base, clubs.map(function (c) { return c.name; })); if (p) hit = clubs.find(function (c) { return c.name === p; }); }
        if (hit) { liens[team] = hit.id; return; }
        if (!k) return;
        var id = a_creer[k] ? a_creer[k].id : null;
        if (!id) {
          id = slug(base); var i = 2, pris = function (x) { return clubs.some(function (c) { return c.id === x; }) || spClubs().some(function (c) { return c.id === x; }) || Object.keys(a_creer).some(function (q) { return a_creer[q].id === x; }); };
          if (pris(id)) id = slug(base + ' ' + cur.sport); while (pris(id)) id = slug(base) + '-' + (i++);
          a_creer[k] = { id: id, name: base, sport: cur.sport, city: '', teams: [] };
        }
        a_creer[k].teams.push(team); liens[team] = id;
      });
      return { nouveaux: Object.keys(a_creer).map(function (q) { return a_creer[q]; }), liens: liens, reconnus: reconnus };
    }
    // Clubs créés d'office qui ne servent plus (classement remplacé) ou au nom illisible (débris d'une capture mal lue) : retirés
    function nettoyerClubs() {
      var utilisees = {}; Object.keys(v.tables || {}).forEach(function (k) { (v.tables[k] || []).forEach(function (r) { utilisees[r.team] = 1; }); });
      (v.matches || []).forEach(function (m) { utilisees[m.home] = 1; utilisees[m.away] = 1; });
      var illisible = function (n) { return /[®©@|\[\]{}]/.test(n) || !/^[A-Za-zÀ-ÿ0-9]/.test(String(n).trim()); };
      Object.keys(v.teamClub || {}).forEach(function (t) { if (!utilisees[t] && illisible(t)) delete v.teamClub[t]; });
      var servis = {}; Object.keys(v.teamClub || {}).forEach(function (t) { if (utilisees[t]) servis[v.teamClub[t]] = 1; });
      var avant = (v.clubs || []).length;
      v.clubs = (v.clubs || []).filter(function (c) { return servis[c.id] || !(c.auto || illisible(c.name)); });
      Object.keys(v.teamClub || {}).forEach(function (t) { if (!utilisees[t] && !v.clubs.some(function (c) { return c.id === v.teamClub[t]; }) && !spClubs().some(function (c) { return c.id === v.teamClub[t]; })) delete v.teamClub[t]; });
      return avant - v.clubs.length;
    }
    function appliquerClubs(teams) {
      if (st.creerClubs === false) return [];
      var r = clubsAbsents(teams); v.clubs = v.clubs || [];
      r.nouveaux.forEach(function (c) { v.clubs.push({ id: c.id, name: c.name, sport: c.sport, city: '', auto: true }); });
      Object.keys(r.liens).forEach(function (t) { if (!v.teamClub[t]) v.teamClub[t] = r.liens[t]; });
      return r.nouveaux.map(function (c) { return c.name; });
    }
    function blocClubs(teams) {
      var r = clubsAbsents(teams); if (!r.nouveaux.length && !r.reconnus.length) return null;
      var reco = r.reconnus.length ? E('p', { class: 'cba-sub', style: 'margin:.7rem 0 0;font-size:13px' }, E('strong', {}, r.reconnus.length + ' équipe(s) reconnue(s) comme un club déjà enregistré (pas de doublon, Le Terrain affiche le nom de la rubrique Clubs) : '), r.reconnus.join(' · ')) : null;
      if (!r.nouveaux.length) return reco;
      return E('div', {}, reco, E('label', { class: 'cba-note', style: 'display:flex;gap:.6rem;align-items:flex-start;margin:.7rem 0 0;font-size:14px' },
        E('input', { type: 'checkbox', checked: st.creerClubs !== false || null, style: 'margin-top:.25rem', onchange: function (e) { st.creerClubs = e.target.checked; } }),
        E('span', {}, E('strong', {}, r.nouveaux.length + ' club(s) pas encore sur le site, créé(s) d’office : '),
          r.nouveaux.map(function (c) { return c.name + (c.teams.length && c.teams[0] !== c.name ? ' (' + c.teams.join(', ') + ')' : ''); }).join(' · '),
          E('span', { class: 'cba-sub', style: 'display:block;font-size:12.5px;margin-top:.2rem' }, 'Ils apparaîtront dans Clubs (' + cur.sport + ') et seront reliés à leurs matchs après « Enregistrer et publier ». Ville, logo et infos se complètent ensuite dans Contenus du site › Clubs. Aucune donnée de joueur n’est créée.'))));
    }
    function prog(t) { st.prog = t; var el = document.getElementById('cba-imp-prog'); if (el) el.textContent = t; }
    // Fichiers et captures : lus l'un après l'autre, le texte lu s'ajoute dans la zone de texte
    // Fichier .json au format BE+ (comps, tables, matches) : ajouté directement au brouillon, sans relecture
    function jsonBe(o) { return o && typeof o === 'object' && !Array.isArray(o) && (Array.isArray(o.matches) || (o.tables && typeof o.tables === 'object') || Array.isArray(o.classement)); }
    function importerJsonBe(o) {
      var nc = 0, nm = 0, maj = 0, nt = 0, equipes = [];
      Object.keys(o.comps || {}).forEach(function (sp) {
        (o.comps[sp] || []).forEach(function (c) { if (!c || !c.id || !c.label || spCompOf(c.id)) return; (v.comps[sp] = v.comps[sp] || []).push({ id: String(c.id), label: String(c.label) }); nc++; });
      });
      var tables = o.tables || {}; if (Array.isArray(o.classement)) { tables = {}; tables[o.comp || cur.id] = o.classement; }
      Object.keys(tables).forEach(function (id) {
        if (!spCompOf(id) || !Array.isArray(tables[id])) return;
        var avant = (v.tables[id] || []).length, lignes = tables[id].filter(function (r) { return r && r.team; });
        // Un JSON peut fournir rangSource (1 à N). Sans ce champ, conserver le tri historique.
        spMarquerRangs(lignes, lignes.length === tables[id].length && lignes.length >= avant);
        v.tables[id] = lignes; nt++; equipes = equipes.concat(lignes.map(function (r) { return r.team; }));
      });
      (o.matches || []).forEach(function (m) {
        if (!m || !m.date || !m.home || !m.away) return;
        var comp = m.comp && spCompOf(m.comp) ? m.comp : cur.id, c = spCompOf(comp);
        var x = { date: String(m.date).slice(0, 10), time: m.time || '', home: String(m.home).trim(), away: String(m.away).trim(), hs: m.hs == null || m.hs === '' ? null : m.hs, as: m.as == null || m.as === '' ? null : m.as };
        var e = existant(x);
        if (e && !e.auto) { if (x.hs != null) { e.m.hs = x.hs; e.m.as = x.as; maj++; } return; }
        if (e && e.auto) return;
        v.matches.push({ id: '', sport: c.sport, comp: comp, date: x.date, time: x.time, home: x.home, away: x.away, hs: x.hs, as: x.as, status: x.hs == null ? 'up' : 'done', venue: m.venue || '', source: m.source || '' });
        equipes.push(x.home, x.away); nm++;
      });
      Object.keys(o.teamClub || {}).forEach(function (t) { if (!v.teamClub[t]) v.teamClub[t] = o.teamClub[t]; });
      var cl = appliquerClubs(equipes);
      return nc + ' compétition(s), ' + nt + ' classement(s), ' + nm + ' match(s) ajouté(s)' + (maj ? ', ' + maj + ' score(s) mis à jour' : '') + (cl.length ? ', ' + cl.length + ' club(s) créé(s)' : '');
    }
    function lireFichiers(files) {
      files = Array.prototype.slice.call(files || []).filter(Boolean); if (!files.length) return;
      // dossier : seulement les fichiers lisibles (les fichiers cachés et inconnus sont ignorés)
      files = files.filter(function (f) { return !/^\./.test(f.name || '') && (!f.name || IMP_EXT.test(f.name) || /^image\//.test(f.type || '')); });
      if (!files.length) { toast('Aucun fichier lisible dans ce choix', true); return; }
      if (!IR) { toast('Lecteur indisponible : rechargez la page', true); return; }
      st.busy = true; st.res = null; render();
      var textes = [], formats = [], erreurs = [], jsonFaits = [], chaine = Promise.resolve(); st.erreurLien = ''; st.fait = '';
      files.forEach(function (f, i) {
        chaine = chaine.then(function () {
          if (/\.json$/i.test(f.name || '')) return f.text().then(function (t) {
            var o = JSON.parse(t);
            if (jsonBe(o)) { jsonFaits.push((f.name || 'fichier') + ' : ' + importerJsonBe(o)); st.fichiers.push(f.name + ' (JSON BE+)'); return; }
            textes.push(IR.jsonEnTexte(t)); formats.push('JSON'); st.fichiers.push(f.name + ' (json)');
          }).catch(function (e) { formats.push('illisible'); erreurs.push((f.name || 'Fichier') + ' : JSON illisible (' + ((e && e.message) || 'erreur') + ')'); });
          return IR.extraire(f, { progres: function (t) { prog((files.length > 1 ? 'Fichier ' + (i + 1) + ' / ' + files.length + ' · ' : '') + t + '…'); } })
            .then(function (r) { textes.push(r.texte); formats.push(r.format); st.fichiers.push((f.name || 'capture') + ' (' + r.format.toLowerCase() + ')'); },
              function (e) { formats.push('illisible'); erreurs.push((f.name || 'Fichier') + ' : ' + ((e && e.message) || 'lecture impossible')); });
        });
      });
      chaine.then(function () {
        st.busy = false; prog('');
        var t = textes.join('\n\n').trim();
        if (jsonFaits.length) { spMark(); if (!t) { if (erreurs.length) toast(erreurs.join(' · '), true); fini(jsonFaits.join(' · ') + '.'); return; } }
        if (!t) { st.erreurLien = (erreurs.length ? erreurs.join(' · ') + '. ' : 'Aucun texte trouvé sur la capture. ') + 'Essayez une capture plus nette (zoomez sur le tableau avant de la prendre), ou copiez-collez le texte de la page.'; render(); return; }
        if (erreurs.length) toast(erreurs.join(' · '), true);
        st.txt = (st.txt ? st.txt.replace(/\s+$/, '') + '\n\n' : '') + t;
        st.estImage = formats.some(function (x) { return /capture|scann/i.test(x); });
        analyser();
      });
    }
    var estLien = function (t) { return /^https?:\/\/\S+\.\S+/i.test(String(t || '').trim()); };
    var compDe = function () { return (v.comps[cur.sport] || []).find(function (c) { return c.id === cur.id; }) || {}; };
    // Lien d'une page : lu par le site en ligne (/api/lire-page), puis même aperçu qu'une capture ou un fichier
    function lireLienUi(url) {
      url = String(url || '').trim();
      if (!IR) { toast('Lecteur indisponible : rechargez la page', true); return; }
      st.busy = true; st.res = null; st.erreurLien = ''; st.source = url; render();
      var jeton = A.client ? A.client().then(function (c) { return c && c.auth ? c.auth.getSession() : null; }).then(function (r) { return r && r.data && r.data.session ? r.data.session.access_token : ''; }, function () { return ''; }) : Promise.resolve('');
      jeton.then(function (j) { return IR.lireLien(url, j, function (t) { prog(t + '…'); }); }).then(function (r) {
        st.busy = false; prog('');
        st.txt = r.texte.trim(); st.estImage = false; st.fichiers = [r.format];
        var c = compDe(); if (c.lien !== url) { c.lien = url; spMark(); }
        analyser();
      }, function (e) {
        st.busy = false; prog(''); st.erreurLien = (e && e.message) || 'La page n’a pas pu être lue.'; render();
      });
    }
    function analyser() {
      if (!IC || !IR) { toast('Lecteur indisponible : rechargez la page', true); return; }
      if (!st.txt.trim() && estLien(st.source)) { lireLienUi(st.source); return; }
      if (!st.txt.trim()) { toast('Collez un texte, un lien de page, ou choisissez une capture ou un fichier', true); return; }
      var g = st.genre === 'auto' ? IR.genre(st.txt) : st.genre, noms = equipes();
      st.res = { genre: g };
      if (g === 'matchs') {
        var r = IC.lire(st.txt); st.res.cal = r; st.pick = {};
        r.matches.forEach(function (m, i) {
          ['home', 'away'].forEach(function (k) { var p = IR.rapprocher(m[k], noms); if (p && p !== m[k]) { m['_lu_' + k] = m[k]; m[k] = p; } });
          var e = existant(m); m._e = e;
          // coché d'office : les nouveaux matchs, et les scores qui complètent un match déjà saisi ici
          st.pick[i] = !e || (!e.auto && e.m.hs == null && m.hs != null);
        });
      } else if (g === 'classement') {
        var c = IR.classement(st.txt);
        c.lignes.forEach(function (l) { var p = IR.rapprocher(l.team, noms); if (p && p !== l.team) { l._lu = l.team; l.team = p; } });
        st.res.cl = c; st.res.mode = (v.tables[cur.id] || []).length ? 'remplacer' : 'remplacer'; clCalc();
      } else {
        var s = IR.stats(st.txt), lignes = [];
        Object.keys(s.groupes).forEach(function (gr) { s.groupes[gr].forEach(function (x) { lignes.push({ ok: true, groupe: gr, label: x.label, h: x.h, a: x.a }); }); });
        var ms = v.matches.filter(function (m) { return m.comp === cur.id; }).sort(function (a, b) { return (b.date || '') > (a.date || '') ? 1 : -1; });
        var joue = ms.find(function (m) { return m.hs != null && m.hs !== ''; }) || ms[0];
        st.res.st = { lignes: lignes, ignorees: s.ignorees, match: joue ? v.matches.indexOf(joue) : -1 };
      }
      render();
    }
    function clCalc() { var c = st.res.cl; c.rows = c.lignes.map(function (l) { var o = IR.appliquer(l, c.colonnes); o.ok = true; o._lu = l._lu; o.rangSource = l.rang; return o; }); }
    function clRangsComplets() {
      var c = st.res.cl;
      return st.res.mode === 'remplacer' && !c.ignorees && c.colonnes.indexOf('pts') !== -1 &&
        c.rows.length >= (v.tables[cur.id] || []).length &&
        c.rows.every(function (r) { return r.ok && String(r.team || '').trim() && !r._trou; }) &&
        spRangsValides(c.rows, false);
    }
    // Après un ajout : message qui reste affiché, avec le bouton pour publier tout de suite
    function fini(t) { st.fait = String(t).replace(/\. Vérifiez avec.*$/, '.'); render(); toast(st.fait + ' Pensez à publier.'); var el = document.getElementById('cba-imp-fait'); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    function vider() { st.res = null; st.txt = ''; st.fichiers = []; st.estImage = false; st.erreurLien = ''; st.creerClubs = true; }
    function ajouterMatchs() {
      var n = 0, maj = 0, r = st.res.cal;
      r.matches.forEach(function (m, i) {
        if (!st.pick[i]) return;
        if (!m.date || !String(m.home).trim() || !String(m.away).trim()) return;
        var e = existant(m);
        if (e && !e.auto) { if (m.hs != null && m.hs !== '') { e.m.hs = m.hs; e.m.as = m.as; maj++; } if (m.time && !e.m.time) e.m.time = m.time; return; }
        if (e && e.auto) return;
        v.matches.push({ id: '', sport: cur.sport, comp: cur.id, date: m.date, time: m.time || '', home: String(m.home).trim(), away: String(m.away).trim(), hs: m.hs, as: m.as, status: m.hs == null ? 'up' : 'done', venue: m.venue || '', source: st.source || '' });
        n++;
      });
      var cl = appliquerClubs(r.matches.filter(function (m, i) { return st.pick[i]; }).reduce(function (a, m) { return a.concat([m.home, m.away]); }, []));
      vider(); spMark(); render();
      fini(n + ' match(s) ajouté(s)' + (maj ? ', ' + maj + ' score(s) mis à jour' : '') + (cl.length ? ', ' + cl.length + ' club(s) créé(s)' : '') + '. Vérifiez avec « Aperçu sur le site », puis « Enregistrer et publier ».');
    }
    function ajouterClassement() {
      var rangsComplets = clRangsComplets();
      var rows = st.res.cl.rows.filter(function (r) { return r.ok && String(r.team).trim(); }).map(function (r) {
        return { team: String(r.team).trim(), j: spNum(r.j), g: spNum(r.g), n: spNum(r.n), p: spNum(r.p), diff: spNum(r.diff), pts: spNum(r.pts), form: r.form || '', rangSource: r.rangSource };
      });
      if (!rows.length) { toast('Aucune équipe cochée', true); return; }
      var t = v.tables[cur.id] = v.tables[cur.id] || [], nouv = 0;
      var ordreConserve = spMarquerRangs(rows, rangsComplets);
      if (st.res.mode !== 'remplacer') spOublierRangs(t);
      if (st.res.mode === 'remplacer') {
        // la forme saisie avant est gardée si la capture n'en donne pas
        rows.forEach(function (r) { var o = t.find(function (x) { return cle(x.team) === cle(r.team); }); if (o && !r.form) r.form = o.form || ''; });
        v.tables[cur.id] = rows; nouv = rows.length;
      } else rows.forEach(function (r) { var o = t.find(function (x) { return cle(x.team) === cle(r.team); }); if (o) { if (!r.form) r.form = o.form || ''; Object.assign(o, r); } else { t.push(r); } nouv++; });
      var cl = appliquerClubs(rows.map(function (r) { return r.team; })); nettoyerClubs();
      vider(); spMark(); render();
      fini(nouv + ' équipe(s) dans le classement' + (cl.length ? ', ' + cl.length + ' club(s) créé(s)' : '') + (ordreConserve ? ' · ordre de la source conservé' : ' · tri par points puis différence de buts') + '. Vérifiez avec « Aperçu sur le site », puis « Enregistrer et publier ».');
    }
    function ajouterStats() {
      var s = st.res.st, m = v.matches[s.match];
      if (!m) { toast('Choisissez le match', true); return; }
      var out = {}, n = 0;
      s.lignes.forEach(function (l) {
        if (!l.ok || !String(l.label).trim()) return;
        var h = parseFloat(String(l.h).replace(',', '.')), a = parseFloat(String(l.a).replace(',', '.')); if (isNaN(h) || isNaN(a)) return;
        var g = String(l.groupe || 'Général').trim() || 'Général';
        (out[g] = out[g] || {})[String(l.label).trim()] = [h, a]; n++;
      });
      if (!n) { toast('Aucune statistique cochée', true); return; }
      m.stats = s.garder && m.stats ? Object.assign({}, m.stats, out) : out;
      vider(); spMark(); render();
      fini(n + ' statistique(s) ajoutée(s) à ' + m.home + ' – ' + m.away + '. Vérifiez avec « Aperçu sur le site », puis « Enregistrer et publier ».');
    }
    var cell = function (obj, k, o) {
      o = o || {};
      return E('input', { class: 'cba-in', type: o.type || 'text', value: obj[k] == null ? '' : String(obj[k]), placeholder: o.ph || null, list: o.list || null, inputmode: o.type === 'number' ? 'numeric' : null, 'aria-label': o.label || k,
        style: 'padding:.35rem .45rem;min-width:' + (o.w || 60) + 'px', oninput: function (e) { var x = e.target.value; obj[k] = o.type === 'number' ? (x === '' ? null : +x) : x; } });
    };
    var lu = function (t) { return t ? E('div', { class: 'cba-sub', style: 'font-size:11.5px;margin-top:2px' }, 'lu : « ' + t + ' »') : null; };

    var box = [E('strong', {}, '4. Importer dans « ' + cur.label + ' » : capture d’écran, texte ou fichier'),
      E('p', { class: 'cba-sub', style: 'margin:.3rem 0 .6rem;font-size:14px;line-height:1.55' },
        'Pour les disciplines sans mise à jour automatique : prenez une capture d’écran du classement, des résultats ou du calendrier (site de la fédération, appli, site du club, affiche, feuille de match…), ou collez le lien de la page (le site la lit et remplit Le Terrain pour vous quand le site d’origine l’autorise), ou copiez-collez le texte de la page, ou choisissez un fichier (PDF, Excel, Word, .csv, agenda .ics…). Les clubs absents du site sont créés d’office. La lecture est gratuite. Vous vérifiez et corrigez tout dans l’aperçu ; rien n’est publié avant « Enregistrer et publier ».'),
      E('label', { class: 'cba-imp-zone', tabindex: '0',
        ondragover: function (e) { e.preventDefault(); e.currentTarget.classList.add('on'); }, ondragleave: function (e) { e.currentTarget.classList.remove('on'); },
        ondrop: function (e) { e.preventDefault(); e.currentTarget.classList.remove('on'); lireFichiers(e.dataTransfer && e.dataTransfer.files); } },
        E('span', { class: 'cba-imp-zone-t' }, st.busy ? 'Lecture en cours…' : '＋ Choisir des captures d’écran ou des fichiers'),
        E('span', { class: 'cba-sub', style: 'font-size:12.5px' }, 'Photos et captures (PNG, JPG), PDF, Excel (.xlsx, .xls, .ods), Word (.docx, .odt), .csv, .txt, .ics, page web .html. Plusieurs à la fois possible. Sur ordinateur, vous pouvez aussi glisser les fichiers ici ou coller une capture (Ctrl+V) dans la zone de texte.'),
        E('input', { type: 'file', multiple: true, accept: IMP_ACCEPT, disabled: st.busy || null, style: 'display:none', onchange: function (e) { lireFichiers(e.target.files); e.target.value = ''; } })),
      E('div', { class: 'cba-row', style: 'margin-top:.5rem' },
        E('label', { class: 'cba-btn sm' }, '＋ Importer un dossier entier', E('input', { type: 'file', multiple: true, webkitdirectory: true, disabled: st.busy || null, style: 'display:none', onchange: function (e) { lireFichiers(e.target.files); e.target.value = ''; } })),
        E('span', { class: 'cba-sub', style: 'font-size:12.5px;flex:1 1 220px' }, 'Tous les fichiers lisibles du dossier sont lus. Un fichier .json au format BE+ (modèle dans « Mise à jour du Terrain ») est ajouté directement.')),
      E('p', { id: 'cba-imp-prog', class: 'cba-sub', 'aria-live': 'polite', style: 'margin:.4rem 0;font-weight:600;min-height:1.2em' }, st.prog || ''),
      st.fichiers.length ? E('p', { class: 'cba-sub', style: 'font-size:12.5px;margin:0 0 .4rem' }, 'Lu : ' + st.fichiers.join(' · ')) : null,
      E('label', { class: 'cba-lbl' }, st.estImage ? 'Texte lu sur la capture : corrigez ici une faute de lecture si besoin, puis « Relire »' : 'Texte à lire (collé, ou lu dans vos fichiers)'),
      E('textarea', { class: 'cba-in', rows: st.txt ? 9 : 6, style: 'width:100%;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px', 'aria-label': 'Texte à importer',
        placeholder: 'Exemples :\nSamedi 29 novembre 2026 - 18h00\nAS Cherbourg 2 - 1 CS Carentan\n\nou un classement :\n1  AS Cherbourg  25  11  8  1  2  24  10  14',
        oninput: function (e) { st.txt = e.target.value; },
        onpaste: function (e) {
          var it = Array.prototype.slice.call((e.clipboardData && e.clipboardData.items) || []).filter(function (x) { return x.kind === 'file'; });
          if (!it.length) return; e.preventDefault(); lireFichiers(it.map(function (x) { return x.getAsFile(); }));
        } }, st.txt),
      E('div', { class: 'cba-row', style: 'margin-top:.5rem' },
        E('select', { class: 'cba-in', style: 'flex:0 1 270px', 'aria-label': 'Type de données', onchange: function (e) { st.genre = e.target.value; if (st.res) analyser(); } },
          IMP_GENRES.map(function (g) { return E('option', { value: g[0], selected: st.genre === g[0] || null }, g[1]); })),
        E('input', { class: 'cba-in', type: 'url', inputmode: 'url', style: 'flex:1 1 220px', placeholder: 'Lien de la page (site du club, ligue, journal…) : le site la lit pour vous', value: st.source || '', 'aria-label': 'Lien de la page ou source', oninput: function (e) { st.source = e.target.value; } }),
        E('button', { type: 'button', class: 'cba-btn pri', disabled: st.busy || null, onclick: analyser }, st.res ? 'Relire' : 'Lire'),
        estLien(st.source) && st.txt ? E('button', { type: 'button', class: 'cba-btn', disabled: st.busy || null, onclick: function () { st.txt = ''; lireLienUi(st.source); } }, 'Lire la page du lien') : null,
        st.txt || st.res ? E('button', { type: 'button', class: 'cba-btn', onclick: function () { vider(); render(); } }, 'Tout effacer') : null),
      st.erreurLien ? E('div', { class: 'cba-note', role: 'alert', style: 'margin:.7rem 0 0' }, E('strong', {}, 'Lecture impossible. '), st.erreurLien) : null,
      st.fait && !st.res ? E('div', { id: 'cba-imp-fait', class: 'cba-note', role: 'status', style: 'margin:.8rem 0 0' },
        E('strong', {}, '✓ ' + st.fait), E('span', { style: 'display:block;margin:.3rem 0 .6rem' }, S.dirty ? 'C’est dans le brouillon, pas encore en ligne. Vérifiez avec « Aperçu sur le site » si vous voulez, puis publiez :' : 'C’est publié.'),
        S.dirty ? E('button', { type: 'button', class: 'cba-btn pri', disabled: S.busy || null, onclick: function () { st.fait = ''; spSave(); } }, 'Publier maintenant sur Le Terrain') : null) : null,
      compDe().lien ? E('div', { class: 'cba-row', style: 'margin-top:.6rem;font-size:13.5px' },
        E('span', { class: 'cba-sub', style: 'flex:1 1 240px;overflow-wrap:anywhere' }, 'Lien enregistré pour cette compétition : ' + compDe().lien),
        E('button', { type: 'button', class: 'cba-btn sm', disabled: st.busy || null, onclick: function () { st.txt = ''; lireLienUi(compDe().lien); } }, '↻ Mettre à jour depuis ce lien')) : null];

    var res = st.res;
    if (res && res.genre === 'matchs') {
      var r = res.cal, nb = r.matches.filter(function (m, i) { return st.pick[i]; }).length;
      box.push(E('p', { class: 'cba-sub', style: 'margin:.9rem 0 .4rem' }, E('strong', {}, 'Aperçu : matchs. '), r.matches.length + ' match(s) trouvé(s)' + (st.fichiers.length ? '' : r.format ? ' (' + r.format.toLowerCase() + ')' : '') +
        (r.doublonsTexte ? ', ' + r.doublonsTexte + ' doublon(s) retiré(s)' : '') + (r.ignorees ? ', ' + r.ignorees + ' ligne(s) incomplète(s) ignorée(s)' : '') + '. Corrigez une case si besoin, décochez ce qui ne doit pas être ajouté. Score vide = match à venir.'));
      if (r.matches.length) box.push(E('div', { style: 'overflow-x:auto' }, E('table', { class: 'cba-tbl cba-imp-tbl' },
        E('thead', {}, E('tr', {}, ['', 'Date', 'Heure', 'Domicile', 'Score', '', 'Extérieur', 'État'].map(function (h) { return E('th', {}, h); }))),
        E('tbody', {}, r.matches.map(function (m, i) {
          var e = m._e, etat = !e ? 'Nouveau' : e.auto ? 'Déjà lu automatiquement' : (e.m.hs == null && m.hs != null ? 'Déjà là : score ajouté' : 'Déjà dans ' + e.ou);
          return E('tr', { style: e && !st.pick[i] ? 'opacity:.6' : null },
            E('td', {}, E('input', { type: 'checkbox', checked: st.pick[i] || null, 'aria-label': 'Ajouter ce match', onchange: function (ev) { st.pick[i] = ev.target.checked; render(); } })),
            E('td', {}, cell(m, 'date', { type: 'date', label: 'Date', w: 130 })), E('td', {}, cell(m, 'time', { type: 'time', label: 'Heure', w: 90 })),
            E('td', {}, cell(m, 'home', { list: 'cba-teams', label: 'Domicile', w: 150 }), lu(m._lu_home)),
            E('td', {}, cell(m, 'hs', { type: 'number', label: 'Score domicile', ph: '–', w: 52 })), E('td', {}, cell(m, 'as', { type: 'number', label: 'Score extérieur', ph: '–', w: 52 })),
            E('td', {}, cell(m, 'away', { list: 'cba-teams', label: 'Extérieur', w: 150 }), lu(m._lu_away)),
            E('td', { style: 'font-size:12.5px;' + (e ? 'color:var(--gold-text,#8a6d00);font-weight:600' : 'color:#18705f;font-weight:600') }, etat));
        })))));
      else box.push(E('p', { class: 'cba-note' }, 'Aucun match reconnu. Il faut au moins une date et deux équipes. Corrigez le texte ci-dessus (une date par ligne, puis « Domicile - Extérieur » ou « Domicile 2 - 1 Extérieur ») et cliquez « Relire », ou choisissez « Classement » si c’est un classement.'));
      box.push(blocClubs(r.matches.filter(function (m, i) { return st.pick[i]; }).reduce(function (a, m) { return a.concat([m.home, m.away]); }, [])));
      box.push(E('div', { class: 'cba-row', style: 'margin-top:.6rem' },
        E('button', { type: 'button', class: 'cba-btn pri', disabled: !nb || null, onclick: ajouterMatchs }, 'Ajouter ' + nb + ' match(s) à « ' + cur.label + ' »'),
        E('button', { type: 'button', class: 'cba-btn', onclick: function () { st.res = null; render(); } }, 'Annuler')));
    } else if (res && res.genre === 'classement') {
      var c = res.cl, ncl = c.rows.filter(function (x) { return x.ok; }).length;
      box.push(E('p', { class: 'cba-sub', style: 'margin:.9rem 0 .4rem' }, E('strong', {}, 'Aperçu : classement. '), c.rows.length + ' équipe(s) trouvée(s)' + (c.ignorees ? ', ' + c.ignorees + ' ligne(s) non reconnue(s)' : '') + '. ' +
        (c.entete ? 'Colonnes reconnues grâce à l’en-tête du tableau.' : c.parDefaut ? 'Colonnes rangées dans l’ordre habituel (Pts, J, G, N, P…) car certains chiffres sont mal lus : vérifiez-les.' : 'Colonnes devinées à partir des chiffres (J = G + N + P…) : vérifiez-les.') + ' Changez une colonne dans les menus si elle est mal rangée.'));
      if (c.lignes.length) {
        box.push(E('div', { style: 'overflow-x:auto' }, E('table', { class: 'cba-tbl cba-imp-tbl' },
          E('thead', {},
            E('tr', {}, E('th', {}, ''), E('th', {}, 'Colonnes lues →'), c.colonnes.map(function (col, i) {
              return E('th', {}, E('select', { class: 'cba-in', style: 'padding:.25rem;min-width:62px', 'aria-label': 'Colonne ' + (i + 1), onchange: function (e) { c.colonnes[i] = e.target.value; clCalc(); render(); } },
                IMP_COLS.map(function (o) { return E('option', { value: o[0], selected: col === o[0] || null }, o[1]); })));
            })),
            E('tr', {}, E('th', {}, ''), E('th', {}, 'Équipe'), c.lignes[0].nums.map(function (x, i) { return E('th', { style: 'font-weight:500;opacity:.7' }, 'col. ' + (i + 1)); }))),
          E('tbody', {}, c.lignes.map(function (l, i) {
            return E('tr', {}, E('td', {}, ''), E('td', {}, l.team), l.nums.map(function (x) { return E('td', { style: 'opacity:.75' }, isNaN(x) ? '?' : String(x)); }));
          })))));
        box.push(E('p', { class: 'cba-sub', style: 'margin:.8rem 0 .3rem;font-size:14px' }, 'Ce qui sera mis dans le classement (modifiable) :'));
        box.push(E('div', { style: 'overflow-x:auto' }, E('table', { class: 'cba-tbl cba-imp-tbl' },
          E('thead', {}, E('tr', {}, ['', 'Rang lu', 'Équipe', 'J', 'G', 'N', 'P', 'Diff.', 'Pts', 'Forme', ''].map(function (h) { return E('th', {}, h); }))),
          E('tbody', {}, c.rows.map(function (o) {
            var bad = spNum(o.j) !== spNum(o.g) + spNum(o.n) + spNum(o.p);
            return E('tr', { style: !o.ok ? 'opacity:.55' : null },
              E('td', {}, E('input', { type: 'checkbox', checked: o.ok || null, 'aria-label': 'Garder cette équipe', onchange: function (ev) { o.ok = ev.target.checked; render(); } })),
              E('td', {}, o.rangSource == null ? '—' : String(o.rangSource)),
              E('td', {}, cell(o, 'team', { list: 'cba-teams', label: 'Équipe', w: 170 }), lu(o._lu)),
              ['j', 'g', 'n', 'p', 'diff', 'pts'].map(function (k) { return E('td', {}, cell(o, k, { type: 'number', label: k, w: 52 })); }),
              E('td', {}, cell(o, 'form', { label: 'Forme', ph: 'VVNDV', w: 70 })),
              E('td', { style: 'font-size:12px;color:var(--gold-text,#8a6d00);font-weight:600' }, o._trou ? 'Case illisible sur la capture : à vérifier' : bad ? 'J ≠ G+N+P : à vérifier' : ''));
          })))));
        box.push(E('div', { class: 'cba-row', style: 'margin-top:.6rem;gap:1.2rem' },
          [['remplacer', 'Remplacer tout le classement'], ['completer', 'Mettre à jour seulement ces équipes']].map(function (o) {
            return E('label', { style: 'display:flex;gap:.4rem;align-items:center;font-size:14px' }, E('input', { type: 'radio', name: 'cba-imp-mode', checked: res.mode === o[0] || null, onchange: function () { res.mode = o[0]; render(); } }), o[1]);
          })));
        box.push(E('p', { class: 'cba-sub', style: 'margin:.5rem 0 0;font-size:13px' }, 'Si le classement entier contient les rangs 1 à N, sans ligne écartée, BE+ conserve le départage de la source. Une importation partielle ou sans rangs complets est triée par points puis différence de buts.'));
      } else box.push(E('p', { class: 'cba-note' }, 'Aucune ligne de classement reconnue. Il faut une équipe puis au moins 3 chiffres par ligne (ex. « 1 AS Cherbourg 25 11 8 1 2 »). Corrigez le texte et « Relire », ou choisissez « Matchs ».'));
      box.push(blocClubs(c.rows.filter(function (x) { return x.ok; }).map(function (x) { return x.team; })));
      box.push(E('div', { class: 'cba-row', style: 'margin-top:.6rem' },
        E('button', { type: 'button', class: 'cba-btn pri', disabled: !ncl || null, onclick: ajouterClassement }, 'Mettre ' + ncl + ' équipe(s) dans le classement'),
        E('button', { type: 'button', class: 'cba-btn', onclick: function () { st.res = null; render(); } }, 'Annuler')));
    } else if (res && res.genre === 'stats') {
      var s = res.st, msC = v.matches.filter(function (m) { return m.comp === cur.id; }).sort(function (a, b) { return (b.date || '') > (a.date || '') ? 1 : -1; });
      var nst = s.lignes.filter(function (l) { return l.ok; }).length, mm = v.matches[s.match];
      box.push(E('p', { class: 'cba-sub', style: 'margin:.9rem 0 .4rem' }, E('strong', {}, 'Aperçu : statistiques d’un match. '), s.lignes.length + ' statistique(s) trouvée(s)' + (s.ignorees ? ', ' + s.ignorees + ' ligne(s) non reconnue(s)' : '') + '. Première valeur = équipe à domicile, seconde = extérieur. Elles s’affichent dans la feuille de stats de la fiche du match.'));
      box.push(E('div', { class: 'cba-row' }, E('label', { class: 'cba-lbl', style: 'margin:0' }, 'Match'),
        msC.length ? E('select', { class: 'cba-in', style: 'flex:1 1 300px', 'aria-label': 'Match', onchange: function (e) { s.match = +e.target.value; render(); } },
          msC.map(function (m) { var k = v.matches.indexOf(m); return E('option', { value: String(k), selected: k === s.match || null }, m.date.split('-').reverse().join('/') + ' · ' + m.home + ' – ' + m.away + (m.hs != null && m.hs !== '' ? ' (' + m.hs + '-' + m.as + ')' : '')); }))
          : E('span', { class: 'cba-sub' }, 'Aucun match dans cette compétition : ajoutez d’abord le match.')));
      if (mm && mm.stats) box.push(E('label', { style: 'display:flex;gap:.4rem;align-items:center;font-size:14px;margin-top:.4rem' }, E('input', { type: 'checkbox', checked: s.garder || null, onchange: function (e) { s.garder = e.target.checked; } }), 'Ce match a déjà des stats : les garder et ajouter celles-ci (sinon elles sont remplacées)'));
      if (s.lignes.length) box.push(E('div', { style: 'overflow-x:auto;margin-top:.5rem' }, E('table', { class: 'cba-tbl cba-imp-tbl' },
        E('thead', {}, E('tr', {}, ['', 'Rubrique', 'Statistique', mm ? mm.home : 'Domicile', mm ? mm.away : 'Extérieur'].map(function (h) { return E('th', {}, h); }))),
        E('tbody', {}, s.lignes.map(function (l) {
          return E('tr', { style: !l.ok ? 'opacity:.55' : null },
            E('td', {}, E('input', { type: 'checkbox', checked: l.ok || null, 'aria-label': 'Garder', onchange: function (e) { l.ok = e.target.checked; render(); } })),
            E('td', {}, cell(l, 'groupe', { label: 'Rubrique', w: 110, list: 'cba-imp-groupes' })), E('td', {}, cell(l, 'label', { label: 'Statistique', w: 170 })),
            E('td', {}, cell(l, 'h', { label: 'Domicile', w: 60 })), E('td', {}, cell(l, 'a', { label: 'Extérieur', w: 60 })));
        }))), E('datalist', { id: 'cba-imp-groupes' }, ['Général', 'Attaque', 'Milieu', 'Défense', 'Discipline'].map(function (g) { return E('option', { value: g }); }))));
      else box.push(E('p', { class: 'cba-note' }, 'Aucune statistique reconnue. Une ligne par statistique : « Tirs 12 8 » ou « 55% Possession 45% ».'));
      box.push(E('div', { class: 'cba-row', style: 'margin-top:.6rem' },
        E('button', { type: 'button', class: 'cba-btn pri', disabled: !nst || !mm || null, onclick: ajouterStats }, 'Ajouter ' + nst + ' statistique(s) au match'),
        E('button', { type: 'button', class: 'cba-btn', onclick: function () { st.res = null; render(); } }, 'Annuler')));
    }
    return E('div', { class: 'cba-card', id: 'cba-imp' }, box);
  }
  function spLoadKeep() { var f = spAllComps()[0]; S.spComp = f ? f.id : null; }

  // Aide : une fiche par onglet, dans l'ordre du panneau, avec un bouton qui ouvre l'onglet concerné et une recherche
  var AIDE = [
    { t: 'Onglet Diapos', tab: 'diapos', p: [
      'La présentation de l’application (26 diapos) et la FAQ BE+ (32 diapos), au format publication Instagram 4:5, couleurs et polices BE+. Elles s’affichent sur les pages Application et Contact et en bas de chaque page. Modifiez une diapo puis « Publier ».',
      '« ＋ Nouvelle présentation » : une présentation privée pour un rendez-vous (club, association, entreprise, collectivité, athlète), remplie avec les vrais chiffres du site et les tarifs de ce public. Ajoutez vos chiffres vérifiés et vos rendez-vous, puis « Enregistrer » (supabase/diapos.sql à lancer une fois pour la retrouver sur tous vos appareils).',
      '« ▶ Présenter » en plein écran ; téléchargement en PNG, ZIP, PDF ou vidéo.'] },
    { t: 'Pour commencer', p: [
      'Le panneau de gauche liste les onglets (sur téléphone, bouton ☰ en haut à gauche). Un chiffre à côté d’un onglet = quelque chose vous attend (message non lu, demande à valider…).',
      'Pour revenir au site, utilisez l’icône en forme d’œil en haut à droite. Vous ne perdez rien : une section modifiée mais pas publiée reste gardée en brouillon sur cet appareil.',
      'Seul votre compte administrateur voit cet espace. Même si quelqu’un trouvait l’adresse …/#/admin, Supabase refuse toute lecture ou modification qui ne vient pas de vous.'] },
    { t: 'Messagerie', tab: 'msg', p: [
      'Toutes les demandes du site arrivent ici : contact, OlistO, newsletter, commandes, demandes d’accès. Filtres en haut (Non lus, Demandes du site, E-mails, Envoyés, Traités) et recherche par nom, e-mail ou mot.',
      '« Par personne » regroupe les messages d’une même personne en un seul fil avec vos réponses ; « Un par un » remet la liste détaillée. « Nouveau message » pour écrire à quelqu’un, « 📎 Joindre un fichier » pour ajouter des pièces jointes.',
      '« Répondre » envoie l’e-mail directement depuis le site (Brevo, expéditeur kader.allou.pro@outlook.fr). Si l’envoi échoue, le site propose d’ouvrir votre messagerie habituelle avec le texte déjà rempli.',
      'Recevoir ici les e-mails des adresses que vous suivez demande un réglage du domaine casabesports.fr : à faire quand le domaine sera branché (docs/ESPACE-ADMIN.md, partie 5).',
      '« 📣 Écrire à tous les abonnés » envoie un même e-mail à tous les comptes à l’adresse confirmée, ou à un groupe (abonnés BE+ payants, comptes gratuits, l’équipe, les correspondants). Chacun reçoit son propre e-mail, {prenom} est remplacé par son prénom. « M’envoyer un essai » vous l’envoie d’abord ; rien ne part aux abonnés sans votre confirmation. La formule gratuite de Brevo est limitée à 300 e-mails par jour.',
      '« 📑 Modèles » : des e-mails prêts à l’emploi classés par thème (bienvenue, abonnement, Gazette, matchs, événements, partenaires, boutique, vie du site, vœux). Complétez les passages [entre crochets]. « Enregistrer ce texte comme modèle » range vos propres textes dans le thème de votre choix. La liste « Modèle » existe aussi dans « Écrire un message ».',
      '« Ne plus écrire à… » : ajoutez l’adresse de toute personne qui répond STOP ; elle est retirée des envois groupés. Mise en place une seule fois : supabase/envois-groupes.sql puis la fonction « envoyer-email-groupe » (docs/ENVOI-GROUPE.md).'] },
    { t: 'Contenus du site', tab: 'content', p: [
      'Choisissez une section (Articles, Clubs, Joueurs, Partenaires, Abonnements, Boutique, Vidéos, Podcast, Gazette, Fonds de page, Pages légales…) puis « Modifier ». Chaque élément se déplie en cliquant sur son titre : ↑ ↓ pour l’ordre, « Dupliquer », « Supprimer », « + Ajouter ».',
      '« Aperçu sur le site » montre la page telle que les visiteurs la verront, sans rien publier (« Revenir à l’édition » pour continuer). « Enregistrer le brouillon » garde votre travail sur cet appareil, sans le publier ; « Enregistrer et publier » le met en ligne pour tout le monde.',
      'Vos changements sont aussi gardés automatiquement en brouillon sur cet appareil : en revenant sur la section, « Reprendre le brouillon ». « Annuler les modifications » revient à la dernière version publiée, « Version d’origine » efface vos changements de la section et rétablit le fichier du dépôt GitHub.',
      'Écrire un article : Articles › Modifier › « + Rédiger un article », choisissez un format (article, brève, compte rendu, portrait, interview…). Brouillon, en ligne tout de suite ou programmé à une date. Les articles de la Rédaction quotidienne s’ajoutent aux vôtres.',
      'Importer des articles : Articles › Modifier › « ⇪ Importer des articles ». Déposez un ou plusieurs fichiers (Word .docx, PDF, page web enregistrée, Markdown, tableur, photos, export .json), collez l’adresse d’un article en ligne ou collez le texte d’une page. Titre, chapeau, discipline, date, photos, graphiques Word, tableaux et vidéos sont repris ; un PDF permet de capturer un graphique dessiné. Chaque article se relit dans l’aperçu, peut mettre à jour un article existant (même titre ou identifiant), puis part en brouillon ou en ligne. Graphiques et tableaux deviennent interactifs sur la page (valeurs au survol, Barres / Courbe / Chiffres, tri). Dans l’éditeur, « Graphique » crée un graphique depuis des chiffres collés d’Excel et « Vidéo » ajoute un lecteur YouTube, Vimeo ou Dailymotion. « 📊 Statistiques » calcule les cartes chiffrées BE+ (bilan, points, résultats, buts, domicile/extérieur, classement, buteurs, fiche du match, calendrier) depuis les informations du rédacteur et les place à droite du texte sur grand écran (docs/STATISTIQUES-ARTICLES.md).',
      'Dans La Gazette, le bouton « Modifier cette page » ouvre directement la bonne page ici.'] },
    { t: 'Vidéos et podcast', tab: 'content', sec: 'CASA_VIDEOS', btn: 'Ouvrir les vidéos', p: [
      'Contenus du site › Vidéos › « + Ajouter une vidéo » : envoyez un fichier .mp4 (50 Mo maximum) depuis l’ordinateur ou le téléphone, ou collez un lien YouTube, Vimeo, Dailymotion, Facebook, Instagram, TikTok… Vérifiez le titre puis « Enregistrer et publier ».',
      'YouTube, Vimeo, Dailymotion et les fichiers envoyés se lisent directement sur la page Vidéos ; la vignette YouTube est prise toute seule. Vidéo plus lourde : mettez-la sur YouTube (même « non répertoriée ») et collez le lien.',
      'Les épisodes du podcast se gèrent dans la section « Podcast · Casa Studio », de la même façon.'] },
    { t: 'Bibliothèque : livres numériques', tab: 'content', sec: 'CASA_BIBLIOTHEQUE', btn: 'Ouvrir la Bibliothèque', p: [
      'Contenus du site › « Bibliothèque : livres numériques » › « + Ajouter » : titre, auteur, résumé, couverture, puis « Accès » gratuit ou payant. Cochez « Droits vérifiés » : sans cette case, le livre reste caché.',
      'Gratuit : « Envoyer le livre » (PDF ou EPUB, 50 Mo maximum) ou collez l’adresse du livre chez la source (Wikisource, Gallica, Project Gutenberg…). Payant : le prix, puis « Envoyer le fichier protégé » ; seul l’acheteur pourra l’ouvrir, après paiement par carte. Un livre vendu ailleurs : collez simplement le lien d’achat.',
      'Chaque vente arrive dans la Messagerie (« Livre vendu »). Mise en place une seule fois : supabase/bibliotheque.sql, puis redéployer les fonctions « paiement » et « stripe-webhook » (docs/BIBLIOTHEQUE.md).'] },
    { t: 'Retoucher n’importe quel texte ou image', p: [
      'Sur le site (espace admin fermé), petit rond crayon ✎ en bas à gauche : cliquez sur un titre, un paragraphe, un bouton ou une image, modifiez, « Appliquer » pour voir le résultat, puis « Publier » dans la barre noire. « Naviguer » permet de changer de page sans perdre vos retouches.',
      'Dans le panneau de retouche : déplacer un élément, changer la police, les couleurs, masquer, ajouter un lien. Tout se retrouve dans Contenus du site › Retouches des pages, où vous pouvez annuler une retouche.'] },
    { t: 'Mise à jour chez les visiteurs et dans l’appli', p: [
      'Tout ce que vous publiez (retouches, articles, vidéos, n’importe quelle section) arrive tout seul chez les visiteurs et dans l’application installée des abonnés : dès qu’ils reviennent sur le site ou l’appli, sinon en moins d’une minute. Personne n’a rien à faire.',
      'Pour que ce soit instantané (une seconde) chez les personnes connectées, lancez une fois supabase/contenus-direct.sql (Supabase › SQL Editor › New query › coller › Run).',
      'Une nouvelle version du site lui-même (après une PR fusionnée) s’installe aussi seule, au retour sur l’appli ou après quelques minutes.'] },
    { t: 'Mise à jour du Terrain', tab: 'terrain', p: [
      'Les sources officielles de chaque discipline, rangées par besoin : Résultats, Agenda, Calendrier, Classement, Clubs. Chaque lien dit quoi faire sur la page. « Modifier les liens » pour en ajouter, en corriger ou ajouter une discipline : la liste est partagée avec toute l’équipe.',
      'La démarche : choisir la discipline, ouvrir la source, copier la page (ou capture, PDF, tableur, JSON), puis « Importer dans … » ouvre directement la compétition dans Résultats. Vérifiez l’aperçu, puis « Enregistrer et publier ».',
      'Déléguer : Abonnés › une personne avec l’étiquette Rédacteur ou Chef d’édition › Outils réservés › « Mise à jour du Terrain ». Elle voit alors un bouton « Mettre à jour » sur Le Terrain, qui ouvre seulement ces trois onglets (Mise à jour du Terrain, Résultats, Effectifs et staffs). À lancer une fois : supabase/terrain-equipe.sql (docs/MISE-A-JOUR-TERRAIN.md).'] },
    { t: 'Effectifs et staffs', tab: 'effectifs', p: [
      'Pour chaque club : la direction (bureau), le staff de chaque équipe et les joueurs. Ils s’affichent sur la page du club (onglets Effectif et Staff et bureau).',
      'Import : tableur, .csv, texte collé, .json ou un dossier entier. Une colonne « club » range chaque ligne dans le bon club. Modèles à télécharger dans l’onglet.',
      'Un joueur n’est affiché que si « Accord » est coché (accord écrit du joueur, ou de ses parents s’il est mineur). Un mineur est affiché « Prénom N. », sans photo. Une date de naissance importée sert seulement à cocher « Mineur » : elle n’est pas gardée.'] },
    { t: 'Résultats et classements', tab: 'sport', p: [
      'Les sites des fédérations de foot et de basket refusent la lecture automatique : saisissez ici. Ajoutez une compétition, remplissez le classement (l’ordre se fait seul par points) et les matchs (scores vides = à venir), puis « Enregistrer et publier » : c’est visible tout de suite dans Le Terrain.',
      '« Importer » (en bas d’une compétition) : choisissez une ou plusieurs captures d’écran (classement, résultats, calendrier, stats d’un match), un fichier (PDF, Excel, Word, .csv, agenda .ics) ou collez le lien de la page (le site la lit pour vous quand le site d’origine l’autorise ; le lien est gardé pour « ↻ Mettre à jour depuis ce lien »), ou collez le texte copié d’une page. Les clubs absents du site sont créés d’office. Le site lit tout gratuitement et devine s’il s’agit de matchs, d’un classement ou de stats. Vous corrigez dans l’aperçu (noms d’équipes, scores, colonnes du classement), cochez, puis « Ajouter » ; rien n’est en ligne avant « Enregistrer et publier ». Le handball et le volley se mettent à jour tout seuls.',
      'Ce que vous publiez ici remplace le fichier contenus/sport.js tant que vous ne cliquez pas sur « Version d’origine ».'] },
    { t: 'Le Direct BE+', tab: 'direct', p: [
      '« Ouvrir la régie » : choisissez ou créez un direct. Dans « Réglages », remplissez les équipes, la date et collez le lien du flux (HLS .m3u8, DASH .mpd, WebRTC/WHEP, YouTube, Twitch, Facebook, Vimeo, Dailymotion, Kick, Cloudflare Stream…), puis cochez « Publié ».',
      'Pendant le match : « Match » (statut, chrono, score et buteurs), « Événement » (cartons, changements, temps forts), « Stats », « Compos », « Info BE+ » (bandeau sur l’image) et « Sondage ».',
      '« Tester mon flux vidéo » ouvre un lecteur privé pour contrôler l’image et le son avant diffusion.'] },
    { t: 'Images', tab: 'img', p: [
      'Envoyez une photo depuis n’importe quel champ image (« Envoyer une photo »), ou depuis cet onglet. Elle est réduite automatiquement puis stockée en ligne ; son adresse est remplie à votre place.',
      '« Rogner » propose les formats 16:9 (articles), 4:3, carré, 4:5, 9:16… La photo rognée est enregistrée à part : l’originale n’est jamais abîmée. « Bibliothèque » reprend une photo déjà envoyée.',
      'Dans Images › Vidéos, choisissez un MP4, MOV ou WebM (50 Mio maximum), puis « Importer avec un lien public ». L’aperçu et le lien sont disponibles dans cet onglet ; aucune page n’est publiée automatiquement.'] },
    { t: 'Abonnés, offres et postes', tab: 'subs', p: [
      'Toutes les personnes inscrites, avec coordonnées et abonnement. Recherche par nom, e-mail, téléphone, club, offre ou poste ; le filtre « Doublons possibles » repère les comptes créés deux fois.',
      'Étiquettes de la rédaction : Rédacteur, Chef d’édition, Correspondant de club (rattaché à un club).',
      '« Offres et postes » : offrir une formule (BE+, La Gazette, Club PRO, Analyse vidéo…) sans paiement, pour 1, 3, 6, 12 mois ou sans fin, et placer la personne dans le Vestiaire d’un club comme joueur, parent, encadrant ou coach / staff. L’accès s’applique à sa prochaine ouverture du site.',
      'Ces coordonnées sont réservées à Casa Besports (RGPD) : ne les copiez pas ailleurs.'] },
    { t: 'BE+ Cloud', tab: 'cloud', p: [
      'L’espace de stockage personnel des abonnés, dans Ma trajectoire : vidéos de matchs, entraînements, photos, PDF, CV, statistiques. Les fichiers sont chez Cloudflare R2, les droits sont vérifiés par Supabase.',
      'Tableau de bord : stockage utilisé, coût estimé, téléchargements, revenus, signalements et incidents.',
      'Comptes : « Donner un accès » à une adresse e-mail (Go, durée), capacité imposée, suspension, protection des mineurs, accord parental, recruteur vérifié ; chaque accès se modifie, se suspend ou se révoque.',
      'Codes et packs club : codes promo (capacité, durée, nombre d’utilisations) et packs club (places, Go par joueur, code à donner au club).',
      'Signalements : vous voyez seulement les fichiers signalés, pour les retirer ou classer le signalement. Les offres et prix : Contenus du site › « BE+ Cloud : offres ».',
      'À faire une fois : supabase/cloud.sql, l’espace R2, la fonction « cloud » et ses secrets (docs/BE-PLUS-CLOUD.md).'] },
    { t: 'Carnet de contacts', tab: 'carnet', p: [
      'Votre carnet personnel des personnes avec qui vous traitez directement : clubs, associations, entreprises, villes et collectivités, médias, partenaires, contacts utiles. Vous seul le voyez.',
      'Pour y mettre un abonné : onglet Abonnés, fiche de la personne, « ＋ Ajouter aux contacts », choisissez la catégorie, complétez la structure, la fonction et vos notes, puis « Ajouter au carnet ». Pour quelqu’un qui n’est pas inscrit : « ＋ Nouveau contact ».',
      'Filtrez par catégorie, cherchez par nom, structure, ville ou note, marquez vos contacts prioritaires (★), écrivez ou appelez en un clic, et exportez la liste en tableur.',
      'À lancer une fois : supabase/carnet.sql.'] },
    { t: 'Ambassadeurs BE+', tab: 'amb', p: [
      'Chaque membre peut devenir ambassadeur depuis Mon espace (bandeau « Ambassadeur BE+ ») ou le lien « Devenir ambassadeur BE+ » du pied de page (adresse du site suivie de #/ambassadeur). Il reçoit un code, un lien et un QR code.',
      'Une personne qui suit ce lien puis se connecte est rattachée une seule fois à l’ambassadeur, pendant la durée choisie dans Réglages. Ses abonnements, commandes et livres payés créent une commission « À valider ».',
      'Commissions : « ✓ Valider » (après le délai de rétractation), « Corriger le montant », « Annuler » (raison visible par l’ambassadeur), « Marquer versée » après votre virement. Une commande remboursée annule seule sa commission.',
      'Avantages : publiez uniquement les accès réellement prévus avec vos partenaires (ville ou national, places, palier minimum). Les demandes arrivent dans l’onglet Demandes : « ✓ Accorder » ou « Refuser ».',
      'À lancer une fois : supabase/ambassadeurs.sql (guide docs/AMBASSADEURS.md).'] },
    { t: 'Avis sur BE+', tab: 'avis', p: [
      'Les avis des membres sur BE+ : une note de 1 à 5 étoiles, un titre, un commentaire et, si la personne le souhaite, sa photo. Un seul avis par compte. Page publique : bouton « Vos avis sur BE+ » en bas de chaque page (adresse du site suivie de #/avis).',
      'Rien n’est en ligne sans vous : chaque avis arrive « À valider ». « ✓ Publier » le met en ligne, « Masquer » le retire de la page sans l’effacer, « Supprimer » l’efface pour de bon.',
      '« Répondre » ajoute une réponse publique signée « La rédaction BE+ » sous l’avis publié. Si l’auteur modifie son avis, il repasse « À valider ».',
      'Vous ne pouvez pas changer le texte ni la note d’un membre : seulement publier, masquer, répondre ou supprimer.',
      'À lancer une fois : supabase/avis.sql (guide docs/AVIS.md).'] },
    { t: 'Fiches partenaires', tab: 'parts', p: [
      'Vos partenaires (Le Narval, Driver50, OlistO…) proposent eux-mêmes leurs produits, offres, cartes cadeaux et événements depuis leur espace (adresse du site suivie de #/espace-partenaire, ou Mon espace › Mon espace partenaire).',
      'Pour ouvrir un accès : la personne crée son compte sur le site, puis « Accès des partenaires » : choisissez le partenaire, tapez son nom, touchez son compte, « Donner l’accès ». Plusieurs personnes peuvent gérer le même partenaire.',
      'Rien n’est publié sans vous : « ✓ Publier » met la fiche en ligne (page Partenaires et fiche du partenaire) ; « À corriger » la renvoie avec votre note. Une fiche publiée que le partenaire modifie revient « À valider ». Chaque partenaire ne voit que ses fiches.',
      'À lancer une fois : supabase/espace-partenaires.sql. Guide : docs/ESPACE-PARTENAIRES.md.',
      'Bilans du mois : chaque début de mois, ouvrez le bilan de chaque partenaire, complétez ce que vous avez publié pour lui, « ✓ Valider le bilan » (il le voit dans son espace), puis « Préparer l’e-mail… » et « Confirmer l’envoi ». Aucun e-mail ne part sans votre clic. À lancer une fois : supabase/bilans-partenaires.sql. Guide : docs/BILANS-PARTENAIRES.md.'] },
    { t: 'Clics boutiques', tab: 'clics', p: [
      'Combien de visiteurs Casa Besports a envoyés vers la boutique de chaque club (« Vos maillots de cœur »), mois par mois. C’est votre preuve chiffrée pour proposer un partenariat à un club ou à son équipementier. Aucun nom, e-mail ni adresse IP n’est enregistré.'] },
    { t: 'Statistiques', tab: 'stats', p: [
      'Ce que votre public regarde, lit et achète : visiteurs, pages vues, articles lus jusqu’au bout, partages et réactions, fiches produit vues, ajouts au panier, commandes payées. Chaque chiffre est comparé à la période précédente (7 jours, 30 jours, 3 mois ou 12 mois).',
      'Les graphiques montrent l’évolution jour par jour, les appareils, le profil des visiteurs (visiteurs, membres, abonnés BE+), leur provenance, les heures de pointe, les disciplines qui intéressent le plus, les meilleurs articles et produits, et la visibilité des partenaires. Touchez ou survolez un graphique pour le détail ; « Voir les chiffres » ouvre le tableau.',
      '« Analyses et recommandations » écrit pour vous les conclusions : meilleur moment pour publier, discipline à développer, article à prolonger, produit à mettre en avant ou à retravailler, paniers abandonnés… « Exporter (tableur) » télécharge tous les chiffres.',
      'Comptage anonyme : ni nom, ni e-mail, ni adresse IP ; une personne n’est comptée qu’une fois par jour et par élément ; vos visites d’administrateur ne comptent pas. À lancer une fois : supabase/audience.sql.'] },
    { t: 'Notifications', tab: 'notif', p: [
      'Écrivez un titre et une phrase courte (ou partez d’un article), choisissez la page qui s’ouvre au toucher, puis les destinataires : tout le monde, une ou plusieurs personnes (tapez leur nom), ou un groupe (abonnés BE+, une formule, la rédaction, un club, ses coachs…).',
      'Faites d’abord « M’envoyer un essai », puis « Envoyer ». Seules les personnes qui ont touché « Activer les notifications » (page Application ou Mon espace) les reçoivent ; sur iPhone, uniquement dans l’application installée.'] },
    { t: 'Agents BE+', tab: 'agents', p: [
      'Vos agents travaillent jour et nuit dans Supabase, sans IA payante : Gabriel prépare une réponse à chaque message reçu, Raphaël signale ce qui attend depuis plus de 24 h, Metatron résume les dernières 24 h, Michaël surveille les signalements. Les alertes arrivent sur votre téléphone (notifications activées).',
      'Donnez à chaque agent le nom que vous voulez (« Renommer »), choisissez ses heures de passage, mettez-le en pause ou « Lancer maintenant ». Dans la Messagerie, « ⚡ Réponse suggérée » remplit la réponse : relisez-la, puis Envoyer.',
      'Aucun e-mail ne part tout seul tant que vous n’allumez pas « Envoi automatique » sur Gabriel ET « Envoyer tout seul » sur un modèle (une seule réponse par adresse et par 24 h). Mise en place une seule fois : supabase/agents-beplus.sql ; pour l’envoi automatique, redéployer aussi la fonction « notifications ».'] },
    { t: 'Écosystème BE+', tab: 'eco', p: [
      'Le pilotage de BE+ Carrière, POTENTIEL, BE+ Détection, BE+ Network, BE+ Business et des offres partenaires (A2I, KINSEMY Agency, KINSEMI, CCCIBW). « Modules » : choisissez l’état de chaque module (Projet = vous seul, Expérimentation = vous + testeurs, Liste d’attente = « bientôt » avec inscription, Disponible, Suspendu). Rien ne s’affiche pour le public tant qu’un module n’est pas « Disponible » ou « Liste d’attente ».',
      '« Rôles et accès » : un seul compte par personne, avec des rôles cumulables (recruteur, scout, agent, sponsor, institution, prestataire, testeur…). Les rôles professionnels ne s’activent qu’après votre vérification. « Organisations » : un espace par partenaire, ses collaborateurs et leurs permissions, et vos conditions commerciales (visibles de vous seul).',
      '« Sondages » : questionnaires de 3 minutes avec lien public et QR code, liste d’attente et lettres d’intention non engageantes ; « Créer les 4 sondages partenaires » prépare des brouillons. « Registre » : chaque mise en relation générée par BE+, avec montants, rémunération due, échéances et justificatifs. Mise en place : lancer une fois supabase/ecosysteme.sql (guide docs/ECOSYSTEME.md). « BE+ Network » : modération des opportunités, vérification des fiches, accords parentaux des mineurs, mises en relation à inscrire au registre, signalements, réglages et ménage (lancer une fois supabase/network.sql, guide docs/NETWORK.md).'] },
    { t: 'Demandes à valider', tab: 'valid', p: [
      'Les badges BE+ envoyés par les correspondants et les demandes de certification des CV. Ouvrez, vérifiez, puis validez ou refusez : rien n’est publié sans vous. Les badges validés apparaissent dans le Trombinoscope (lien en bas de chaque page).'] },
    { t: 'Cadeaux BE+ des jeux (10 000 points)', tab: 'content', sec: 'CASA_RECOMPENSES', btn: 'Ouvrir le catalogue des cadeaux', p: [
      'Les points gagnés au quiz du bus et à Devine le joueur sont comptés en ligne pour chaque compte connecté : 500 points au plus par jour, une seule fois par partie. À 10 000 points, l’abonné choisit un cadeau dans Jeux › Cadeaux.',
      'Le catalogue : Contenus du site › « Jeux : cadeaux BE+ ». Pour chaque cadeau : partenaire, valeur, conditions, points demandés et stock. Cochez « Proposé aux abonnés » seulement avec l’accord écrit du partenaire.',
      'Chaque demande arrive dans « Demandes à valider » (et dans la Messagerie) : écrivez le code de la carte cadeau ou le message, « Valider », puis « Marquer comme remis ». « Refuser » rend les points.',
      'À lancer une fois : supabase/recompenses.sql (docs/CADEAUX-BE.md).'] },
    { t: 'Équipe et accès', tab: 'team', p: [
      'Vous seul décidez qui accède à l’espace rédaction. Les abonnés demandent l’accès depuis Mon espace (« Écrire pour Casa Besports ») ; vous acceptez ou refusez en un clic. Vous pouvez aussi habiliter quelqu’un directement par son e-mail, ou lui retirer l’accès.',
      'Dans l’espace rédaction, chaque membre (rédacteur, chef d’édition, correspondant) ne voit que ses propres articles ; vous seul voyez tout. L’accès s’applique à la prochaine connexion de la personne.'] },
    { t: 'Ce qui se gère sur le site, hors de cet espace', p: [
      'Le Vestiaire (barre du bas) : planning, présences, fil des équipes, covoiturage et Causeries des coachs. Les coachs y ajoutent joueurs et staff en tapant leur nom.',
      'Club House › Discussions : groupes ouverts, huis clos ou privés ; en tant qu’administrateur vous voyez tous les groupes.',
      'Mon espace : votre compte, l’Apparence (thèmes), Mon quotidien, le CV et le badge BE+.'] },
    { t: 'Si quelque chose ne marche pas', p: [
      'Un encadré « Une étape à faire une seule fois » en haut d’un onglet : un fichier supabase/….sql n’a pas encore été lancé. L’encadré indique lequel ; collez-le dans Supabase › SQL Editor › New query, puis Run, et revenez sur l’onglet.',
      '« Votre compte n’est pas reconnu comme administrateur » : vous n’êtes pas connecté avec l’adresse administrateur, ou elle n’est pas confirmée. Déconnectez-vous et reconnectez-vous avec la bonne adresse.',
      'Une modification ne s’affiche pas : attendez une minute ou rechargez la page. Guides détaillés dans le dossier docs/ du dépôt (docs/ESPACE-ADMIN.md en premier).'] }
  ];
  function viewHelp() {

    var norm = function (t) { return String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
    var list = E('div', {});
    var draw = function () {
      list.textContent = '';
      var nq2 = norm((S.helpQ || '').trim());
      var hits = AIDE.filter(function (a) { return !nq2 || norm(a.t + ' ' + a.p.join(' ')).indexOf(nq2) >= 0; });
      if (!hits.length) list.appendChild(E('div', { class: 'cba-card' }, E('p', { style: 'margin:0' }, 'Rien trouvé pour « ' + S.helpQ + ' ». Essayez un autre mot (vidéo, notification, abonné, photo…).')));
      hits.forEach(function (a) {
        var tab = a.tab && AIDE_TABS[a.tab];
        list.appendChild(E('div', { class: 'cba-card' }, E('strong', {}, a.t),
          a.p.map(function (t) { return E('p', { style: 'line-height:1.6' }, t); }),
          tab ? E('button', { type: 'button', class: 'cba-btn', style: 'margin-top:.2rem', onclick: function () { setTab(a.tab); if (a.sec) editSection(a.sec); } }, a.btn || ('Ouvrir « ' + tab + ' »')) : null));
      });
    };
    draw();
    return [E('h1', { class: 'cba-h' }, 'Aide'),
      E('p', { class: 'cba-sub' }, 'Une fiche par onglet, dans l’ordre du menu. Le bouton sous chaque fiche ouvre l’onglet concerné.'),
      E('input', { class: 'cba-in', type: 'search', placeholder: 'Chercher dans l’aide (vidéo, notification, abonné, photo…)', 'aria-label': 'Chercher dans l’aide', value: S.helpQ || '', style: 'margin:.2rem 0 1rem;max-width:520px', oninput: function (e) { S.helpQ = e.target.value; draw(); } }),
      list];
  }
  var AIDE_TABS = { msg: 'Messagerie', content: 'Contenus du site', terrain: 'Mise à jour du Terrain', sport: 'Résultats', effectifs: 'Effectifs et staffs', direct: 'Direct BE+', img: 'Images', subs: 'Abonnés', carnet: 'Carnet de contacts', avis: 'Avis sur BE+', parts: 'Fiches partenaires', clics: 'Clics boutiques', stats: 'Statistiques', notif: 'Notifications', agents: 'Agents BE+', eco: 'Écosystème BE+', diapos: 'Diapos', valid: 'Demandes à valider', team: 'Équipe et accès' };

  window.CasaAdmin = { importerArticles: importerDepuisSite, css: function () { return CSS; }, open: function () { open(); }, openTerrain: openTerrain, close: close, uploadFile: uploadFile, uploadVideo: uploadVideo, openVideoMontage: openVideoMontage, ensureCss: function () { if (!document.getElementById('cba-css')) document.head.appendChild(E('style', { id: 'cba-css', text: CSS })); }, editGazette: editGazette, ajouterPageGazette: ajouterPageGazette, editSection: function (k, i) { if (!S.open) open(); editSection(k, i == null ? null : i); }, wantOpen: wantOpen, cropImage: cropImage, isOpen: function () { return S.open; }, ouvrirOnglet: function (t) { if (!S.open) open(); setTab(t); },
    // Outils prêtés à l'assistant IA de rédaction (js/redaction-ia.js)
    E: E, toast: toast, root: function () { return root || document.body; } };
})();
