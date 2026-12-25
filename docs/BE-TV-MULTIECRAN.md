# BE+ TV (chaînes gratuites) et multi-écran

## BE+ TV · chaînes gratuites (page Vidéos)
- Liste : `contenus/chaines.js`, ou Espace admin › Contenus du site › **Chaînes gratuites (BE+ TV)**.
- Seulement des chaînes **officielles**, lues avec le lecteur officiel de l'éditeur (YouTube, Dailymotion, Twitch…).
  L'éditeur décide si ses vidéos s'intègrent : sinon le lecteur affiche « vidéo non disponible » et le bouton
  « Sur la chaîne officielle » ouvre la vidéo chez lui.
- Jamais de chaîne TV payante ou recopiée (beIN, Canal+, Eurosport, L'Équipe TV en direct…) : c'est interdit.
- Pour chaque chaîne YouTube : onglet **Direct** = son direct du moment (si elle n'est pas en direct, « vidéo non disponible »),
  onglet **Vidéos** = ses dernières vidéos (toujours disponible : l'espace n'est jamais vide).
- Ajouter une chaîne : son identifiant YouTube commence par `UC` (page de la chaîne › À propos › Partager › Copier l'ID de la chaîne).

## Multi-écran (abonnés BE+ et administrateur)
- Bouton « Multi-écran » dans le bloc Le Direct BE+ et dans BE+ TV. Lien direct : `?multi=1`.
- 2 ou 4 écrans ; chaque écran = un direct BE+ (droits vérifiés par la base, comme le lecteur du Direct) ou une chaîne gratuite.
- 🔇 → 🔊 : l'écran qui a le son (un seul à la fois : sur iPhone, une seule vidéo peut jouer avec le son, les autres restent muettes).
- ⤢ : met un écran en grand (les autres dessous) ; ⇄ : changer la vidéo ; ✕ : vider l'écran. Le choix est gardé sur l'appareil.
- 4 directs = 4 fois plus de données : Wi-Fi conseillé.
- Aucun SQL à lancer.
