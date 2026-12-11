# Le match BE+ (Ma compo AR › Match)

Regarder un match de football simulé avec ses consignes, en 1, 2 ou 3 minutes (90 minutes compressées).

## Où le trouver
- Ma compo AR › onglet **3 Match** › **⚽ Regarder un match**
- ou le bouton **Match 3 min** de la barre sous le terrain (football seulement)

L'équipe, le système, le maillot, les noms et le capitaine viennent de Ma compo. L'adversaire reprend le système et le maillot adverses s'ils sont réglés.

## Les consignes
Pressing (bas, médian, haut), hauteur du bloc, animation offensive (axe, équilibrée, couloirs), style de jeu (possession, équilibré, jeu direct, contre-attaque), mentalité. Profil de l'adversaire au choix (ou surprise).
Elles se changent en cours de match (bouton **⚙ Consignes**) et à la mi-temps : l'analyse compare l'avant et l'après.

## La réalisation TV
Réalisation automatique ou au choix : caméra principale, plan large, plan serré, derrière le but, spidercam, vue tactique, caméra joueur. Ralentis sur les buts et les grosses occasions, radar, commentaire en sous-titres (voix du téléphone en option).

## L'analyse
Une carte par consigne (payant, mitigé, à revoir) avec les chiffres : récupérations hautes, hauteur moyenne de la ligne, occasions concédées dans le dos, couloirs utilisés, centres, possession, passes, buts attendus (xG). Carte des ballons touchés, des récupérations et des frappes, moments clés, « Revoir les buts ».

## Technique
- `js/match-be.js` (chargé avec la 3D, `CASA_LIBS.ar`). Aucun serveur, aucun SQL, aucune donnée envoyée.
- Joueurs articulés et animations (course, passe, frappe, tacle, tête, plongeon, célébration) dessinés dans le code : aucun modèle, aucune animation ni marque d'un jeu existant.
- Le moteur (`CasaMatch._Engine`) tourne sans 3D : utile pour régler l'équilibre (nombre de buts, effet des consignes).
- Le jeu tourne 1,3 fois plus vite que le réel (`GS`) pour avoir plus d'actions en 3 minutes.

## Consignes individuelles (décembre 2026)

Chaque joueur reçoit une consigne en plus des consignes d'équipe (écran de départ et « ⚙ Consignes » pendant le match) :
Selon le système (auto), Tient sa zone, Appels en profondeur, Monte, Décroche, Presse le porteur, Marque son adversaire, Couvre.
« Auto » dépend du poste et des consignes d'équipe (`autoIns` dans js/match-be.js) : latéral qui monte avec l'animation par les couloirs, piston qui monte, ailiers en appels, meneur qui décroche, milieu défensif qui couvre, deux attaquants qui se partagent appel et décrochage.
L'analyse ajoute un tableau « Joueur par joueur » (ballons, passes, récupérations, frappes, et un bilan lié à la consigne).

## Bibliothèque des postes

Textes : contenus/postes.js (modifiables sans toucher au code). Écran : js/postes.js (`CasaPostes.open({ sport, poste })`).
Accès : Ma compo AR (outil « Postes », bouton « 📚 Postes », clic sur un poste de la feuille de match) et le match BE+ (lien sous chaque joueur).

## Joueurs animés dans Ma compo AR

Football, rugby, basket, hand, volley et athlétisme utilisent les joueurs articulés du match (`CasaMatch.Visuals`) : course selon la vitesse, passe, frappe, passe à la main, célébration. Water-polo, tennis et roller gardent leurs joueurs équipés (bonnet, raquette, rollers).

## « Je fais quoi ? » (Ma compo AR)

Onglet « Je fais quoi ? » et outil sous le terrain. L'utilisateur place ses joueurs, l'adversaire et le ballon, choisit un joueur et demande où se placer.
Le conseil (js/je-fais-quoi.js, `CasaJFQ.advise`) se calcule sur l'appareil à partir de règles explicables : qui a le ballon, zone du ballon, pressing du plus proche, marquage côté but, resserrement quand le ballon est de l'autre côté, ligne du hors-jeu, appels, espaces libres, passe la plus sûre, rôle du poste (contenus/postes.js).
Sur le terrain, une flèche bleue indique un déplacement et une flèche or une passe ou une frappe. Boutons : « Placer le joueur ici », « Jouer la passe », « Fiche du poste ».
Exemples prêts (`EX` dans js/je-fais-quoi.js) : 5 au football, 1 au basket, 1 au handball.
