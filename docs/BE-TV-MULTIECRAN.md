# BE+ TV et multi-écran

Le mot « gratuit » n'apparaît pas sur le site (choix du 2026-12-25, pour les négociations commerciales).

## BE+ TV (page Vidéos)
- Liste : `contenus/chaines.js`, ou Espace admin › Contenus du site › **BE+ TV et multi-écran**.
- Accès : ouvert à tous par défaut. Sur chaque chaîne : « Réservée aux abonnés BE+ » (pastille BE+ sur la carte) et « actif » (décoché = masquée).
- Seulement des chaînes **officielles**, lues avec le lecteur officiel de l'éditeur (YouTube, Dailymotion, Twitch…).
  L'éditeur décide si ses vidéos s'intègrent : sinon le lecteur affiche « vidéo non disponible » et le bouton
  « Sur la chaîne officielle » ouvre la vidéo chez lui.
- Jamais de chaîne TV payante ou recopiée (beIN, Canal+, Eurosport, L'Équipe TV en direct…) : c'est interdit.
- Pour chaque chaîne YouTube : onglet **Direct** = son direct du moment, onglet **Vidéos** = ses dernières vidéos (toujours disponible).
- Ajouter une chaîne : son identifiant YouTube commence par `UC` (page de la chaîne › À propos › Partager › Copier l'ID de la chaîne).

## Multi-écran
- Ouvert à tous par défaut ; « Multi-écran réservé aux abonnés BE+ » dans l'admin le réserve. Lien direct : `?multi=1`.
- « Proposer l'aperçu du Direct BE+ » : le match d'exemple est proposé dans le choix des écrans (coché par défaut).
- 2 ou 4 écrans ; chaque écran = un direct BE+ (son accès reste celui réglé dans la Régie : tous, membres ou abonnés) ou une chaîne BE+ TV.
- 🔇 → 🔊 : l'écran qui a le son (un seul à la fois : sur iPhone, une seule vidéo peut jouer avec le son).
- ⤢ : met un écran en grand ; ⇄ : changer la vidéo ; ✕ : vider l'écran. Le choix est gardé sur l'appareil.
- 4 directs = 4 fois plus de données : Wi-Fi conseillé. Aucun SQL à lancer.
