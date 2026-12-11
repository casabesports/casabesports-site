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
