/*
 * Casa Besports — le podcast BE+ (page « Le podcast », bouton « Écouter le podcast » de l'accueil).
 * Modifiable dans l'espace administrateur › Podcast (envoi du fichier audio .mp3 ou .m4a, 50 Mo maximum).
 * Modèle d'un épisode :
 * { id: 'apres-match-fceh-j8', type: 'Réaction', qui: 'Coach', nom: 'Prénom Nom', club: 'FC Équeurdreville-Hainneville',
 *   date: '2026-11-16', title: 'Titre de l'épisode', dek: 'Une phrase de présentation', audio: 'https://…/episode.mp3',
 *   duree: '4 min', img: '', actif: true }
 * type : « Émission » (le podcast de la rédaction) ou « Réaction » (après-match).
 * qui (pour une réaction) : Joueur, Coach, Staff ou Supporter.
 * Ne publier une réaction qu'avec l'accord de la personne enregistrée.
 */
window.CASA_PODCAST = [
  { id: 'be-plus-essentiel-30s', type: 'Émission', qui: '', nom: '', club: '', date: '2026-11-29',
    title: 'BE+ : l’essentiel en 30 secondes', dek: 'Le sport de chez nous, dans la Manche : tous les clubs, toutes les disciplines, au même endroit. Et ce n’est que le début.',
    audio: 'assets/podcast/be-plus-essentiel-30s.mp3', duree: '30 s', img: '', actif: true,
    emission: 'Présentation', fond: 'gold-edition',
    description: 'Une courte présentation de BE+ et de ce qui vous attend. Voix de synthèse.',
    transcription: 'Ici, le sport ne se regarde pas seulement. Il se raconte.\nBE+, c’est Casa Besports : le sport de chez nous, dans la Manche. Tous les clubs, toutes les disciplines, au même endroit.\nLes résultats du week-end, les actus, les vidéos. Le vestiaire de votre club, vos compos en réalité augmentée, vos discussions entre passionnés.\nEt ce n’est que le début. D’autres formats se préparent déjà.\nBE+. Le sport passe. Les histoires restent.' }
];
