# Le Direct BE+ : retransmettre un match en direct

Le Direct BE+ se trouve en haut de la rubrique **Vidéos**. Les spectateurs y regardent le match en haute qualité, avec à côté :

- **La Tribune** : discussion en direct (membres connectés), émojis, sondage « votre avis » ;
- **La ferveur** : les émojis envoyés pendant le match volent sur l'image, et une barre montre quel camp pousse le plus fort ;
- **Le fil** : buts, cartons, changements, temps forts, au fil des minutes ;
- **Stats** : les statistiques du match, mises à jour en direct ;
- **Compos** : les deux équipes sur un terrain, avec les changements (↑ entrée, ↓ sortie) qui s'ajoutent tout seuls ;
- **Infos BE+** : les messages de l'équipe Casa Besports, qui s'affichent aussi en bandeau sur l'image.

Pour regarder : les boutons du lecteur sont petits et discrets (son, qualité, plein écran…), **sur la TV** (bouton écran : Chromecast depuis Chrome ou Android, AirPlay depuis un iPhone, iPad ou Mac ; « Reprendre ici » ramène l'image sur le téléphone), **plein écran** (la tribune reste accessible par un volet), **coin d'écran** (le match continue dans un coin pendant qu'on navigue sur le site), **image dans l'image** (le match reste à l'écran quand on ouvre une autre application du téléphone, selon le modèle).

Aperçu sans rien installer : ouvrez le site avec `?direct=apercu` à la fin de l'adresse (match fictif, images de synthèse).

---

## 1. À faire une seule fois : installer la base

1. Ouvrez Supabase › **SQL Editor** › **New query**.
2. Copiez **tout** le fichier [`supabase/direct.sql`](../supabase/direct.sql) et collez-le.
3. Cliquez **Run**. Vous devez voir « Success ».

Rien d'autre : pas de fonction à déployer.

## 2. Créer un direct

1. Connectez-vous avec le compte administrateur.
2. **Admin › Direct BE+ › Ouvrir la régie** (ou Vidéos › « Régie du direct »).
3. Onglet **Réglages** : équipes (nom, nom court, couleur, logo), discipline, date, compétition, lieu.
4. **Source principale** : collez le lien du direct (voir plus bas). Le lecteur indique tout de suite ce qu'il a reconnu. « Tester la source » charge l'image sans rien enregistrer.
5. **Source de secours** (facultatif) : si la première coupe, le lecteur bascule tout seul sur celle-ci.
6. **Qui peut regarder ?** Tout le monde, membres connectés, ou abonnés seulement.
7. Cochez **Publié**, puis **Enregistrer**. Le match apparaît dans Vidéos (« Prochains directs »).

## 3. Pendant le match (la régie)

- **Match** : « En direct » lance le chrono et publie le coup d'envoi. « + But » ajoute le point **et** publie le but dans le fil (remplissez le buteur avant). « Pause » / « Terminé » arrêtent le chrono.
- **Événement** : carton, changement (joueur sortant puis entrant), arrêt, temps fort…
- **Stats** : + et − pour chaque équipe. Une stat en « (%) » (possession) se répartit seule.
- **Compos** : un joueur par ligne, « 10 Prénom Nom », « (C) » pour le capitaine, le gardien en premier, et le schéma (ex. 4-3-3) pour le dessin du terrain.
- **Info BE+** : un message de la rédaction (bandeau sur l'image + onglet Infos). « Épingler » le garde en haut.
- **Sondage** : une question, 2 à 6 réponses ; un vote par personne connectée.
- **Joueur du match** (dans Sondage) : « Préparer » remplit la question avec les buteurs, passeurs et titulaires (gardez 2 à 6 noms) → « Lancer » → à la fin du match « Clore » → « Faire noter … sur 5 » ouvre la note en étoiles du joueur élu → « Clore » enregistre la moyenne. Le joueur du match et sa note restent affichés sous le score, aussi en replay. Aucune installation en plus.
- **Regarder ensemble** (onglet Infos) : les partenaires dont la fiche a le champ « Diffusion des matchs » rempli (Espace admin › Partenaires). À remplir seulement avec l'accord de l'établissement.
- **Partenaires** : voir la partie suivante.
- Dans la Tribune, le bouton **Masquer** retire un message déplacé.

Astuce : la régie marche très bien sur un téléphone pendant qu'une autre personne filme.

## 3 bis. Les partenaires pendant le direct (régie › Partenaires)

1. **Ajouter un partenaire** : choisissez-le dans « Depuis la page Partenaires… » puis « Importer » (nom, logo, avantage et lien repris), ou remplissez à la main. Un code promo est facultatif. Seulement des partenaires qui ont donné leur accord.
2. **Habillage du direct** : « Présenté par » (petit logo permanent à côté du score), « But présenté par » (logo dans l'animation de chaque but), et la **mi-temps automatique** : quand vous mettez le match en « Pause », les partenaires tournent tout seuls en plein écran (9 s chacun) jusqu'à la reprise.
3. **Diffuser un partenaire** maintenant, au choix :
   - **Bandeau** (15 s) : bandeau blanc en bas de l'image, le match continue ;
   - **Écran partagé** (30 s) : l'image du match rétrécit, le partenaire s'affiche à droite et en bas (format des grandes chaînes) ;
   - **Plein écran** (20 s) : idéal pendant un arrêt de jeu ou la mi-temps ;
   - **Offre en tribune** (15 min) : une carte « Offre du direct » en haut de la tribune, avec son bouton.
   « Rendre l'antenne » arrête tout de suite.
4. **Mesure** : vues et clics de chaque partenaire, et « Copier le rapport » pour l'envoyer au partenaire. Les clics partent vers son site avec la marque Casa Besports (utm_source=casabesports, ref=casabesports). Rien de personnel n'est enregistré : seulement des nombres.

## 4. Quelle source vidéo ?

Le lecteur accepte toutes les sources courantes, et une nouvelle source peut être ajoutée plus tard sans rien changer au reste (`CasaDirect.adaptateurs.ajouter`).

| Source | Lien à coller | Lecteur | Qualité au choix sur le site |
|---|---|---|---|
| HLS / LL-HLS | `https://…/video.m3u8` | maison (BE+) | oui (Auto, Maximum, 1080p…) |
| MPEG-DASH | `https://…/manifest.mpd` | maison | oui |
| WebRTC (WHEP, moins d'1 s de décalage) | `https://…/whep` | maison | selon la source |
| Cloudflare Stream | lien de la vidéo ou de l'entrée en direct | maison (HLS) | oui |
| Fichier vidéo | `https://…/match.mp4` | maison | non |
| YouTube Live | lien de la vidéo / du live | YouTube | dans le lecteur YouTube |
| Twitch, Facebook Live, Vimeo, Dailymotion, Kick | lien de la page | celui de la plateforme | dans leur lecteur |
| Autre plateforme | lien « intégrer / embed » | celui de la plateforme | dans leur lecteur |

**Pour commencer simplement et gratuitement** : filmez avec un téléphone (application YouTube, ou une application de diffusion comme Larix Broadcaster) ou avec OBS sur un ordinateur, diffusez en direct sur la chaîne YouTube de Casa Besports, et collez le lien du live dans la régie. Le match se regarde sur le site, avec toute la tribune BE+ autour.

**Pour le lecteur 100 % BE+** (qualité au choix, image dans l'image, pas de logo d'une autre plateforme) : un service qui fournit un lien HLS, par exemple Cloudflare Stream (payant à la minute, tarifs sur leur site). OBS ou l'application de diffusion envoie l'image vers ce service ; le site lit le lien `.m3u8`.

**Haute qualité** : visez 1080p à 25 ou 50 images/s, 4 à 6 Mbit/s en envoi (vérifiez le débit montant du stade : 4G/5G ou fibre). Le lecteur démarre au plus haut et s'adapte à la connexion de chaque spectateur.

Important : on ne retransmet que des matchs pour lesquels on a l'accord (club, ligue ou fédération) et en respectant le droit à l'image.

## 5. Limites à connaître

- Le temps réel (score, fil, tribune) passe par Supabase. Le forfait gratuit accepte environ 200 connexions simultanées : au-delà, les spectateurs voient quand même tout, avec une mise à jour toutes les 45 secondes. Pour un très gros match, passer au forfait Pro de Supabase.
- Les émojis ne sont pas enregistrés (ils passent en direct seulement).
- Sur iPhone, le « plein écran » est celui du site (l'iPhone ne permet pas mieux pour un lecteur intégré) ; avec une source HLS, l'image dans l'image de l'iPhone fonctionne.
- La diffusion sur la TV par le bouton du site marche avec le lecteur BE+ (HLS, DASH, fichier). Avec YouTube, Twitch… utilisez leur propre bouton TV.
- Les lecteurs YouTube, Twitch, Facebook… gardent leurs propres boutons ; le choix de qualité et l'image dans l'image se font alors dans leur lecteur.

Fichiers : `js/direct.js` (lecteur, tribune, régie), `supabase/direct.sql` (base), `assets/direct/apercu/` (vidéo de synthèse de l'aperçu), `js/vendor/hls-1.7.3` et `js/vendor/dashjs-4.7.4` (lecteurs, téléchargés seulement quand on en a besoin).

## 6. Le Ballon du buteur (jeu gratuit pendant le direct)

À chaque but, la question « Qui a marqué ? » s'affiche dans la tribune (et en rappel sur l'image) avec 3 choix. Un gagnant est tiré au sort parmi les bonnes réponses et repart avec le ballon du but, offert par un partenaire.

**À faire une fois** : Supabase › SQL Editor › New query › coller tout `supabase/ballon-buteur.sql` › Run (« Success » attendu). À lancer après `direct.sql`.

**Pendant le match (régie › onglet Ballon)** :
1. Cochez « Faire gagner le ballon du but », choisissez le partenaire qui offre le ballon (il doit d'abord être ajouté dans l'onglet Partenaires), le lot, la remise et le temps pour répondre (90 s conseillé). Enregistrer.
2. Publiez les compositions (onglet Compos) : les 2 mauvais choix sont pris dedans.
3. Au but : écrivez le buteur puis « + BUT ». La question part toute seule. Sinon : « Lancer à la main », avec vos propres choix si besoin.
4. À la fin du temps : « 🎲 Tirer au sort le gagnant ». Le prénom et l'initiale du gagnant s'affichent chez tout le monde, et le gagnant voit « C'est vous ! ». Son e-mail n'apparaît que dans la régie.
5. Remettez le ballon, puis « Marquer remis » dans « Gagnants du match ».

**Règles à respecter** (le règlement s'affiche sous la question) :
- Gratuit : un compte gratuit suffit. Ne jamais réserver le jeu aux abonnés, sinon c'est une loterie interdite.
- Une réponse par compte et par question. Une personne gagne au plus un ballon par match.
- Mineurs : avec l'accord d'un parent, présent à la remise.
- Accord du club pour le ballon et la dédicace. Pas de photo de remise publiée sans l'accord du gagnant.

Aperçu sans base : `?direct=apercu` (question ouverte sur le but de la 61’).
