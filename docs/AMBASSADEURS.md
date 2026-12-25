# Programme Ambassadeur BE+ : mise en service pas à pas

Chaque membre peut devenir ambassadeur de la marque BE+ depuis **Mon espace** (bandeau « Ambassadeur BE+ » sous les accès rapides)
ou depuis le lien **« Devenir ambassadeur BE+ »** en petites capitales dans le pied de page (adresse directe : `#/ambassadeur`).

## 1. Lancer le script (une seule fois, 2 minutes)

1. Ouvrez [supabase.com](https://supabase.com), connectez-vous, ouvrez le projet Casa Besports.
2. Menu de gauche : **SQL Editor**, puis **New query**.
3. Sur GitHub, ouvrez `supabase/ambassadeurs.sql`, cliquez l'icône « Copy raw file », collez tout dans Supabase.
4. Cliquez **Run**. Le message « Success » s'affiche.

Aucune fonction à redéployer : les commissions sont créées par la base quand le webhook Stripe enregistre un paiement.

## 2. Ce que reçoit l'ambassadeur

| Rubrique | Contenu |
| --- | --- |
| Tableau de bord | Code personnel, lien, QR code, palier, filleuls, commissions à valider / validées / versées |
| Ma vitrine | Produits de la boutique, abonnements et Bibliothèque, chacun avec son lien (copier, partager) |
| Kit promo | Liens du site, de l'appli, d'À propos, textes prêts à publier, QR code à télécharger en PNG |
| Accès privilégiés | Événements de sa ville et nationaux que vous publiez, « Demander ma place » |
| Charte | Règles, modification des informations, pause, départ |

## 3. Comment une commission naît

1. Quelqu'un ouvre un lien `…/?amb=CODE` (ou le QR code). Le code est gardé 90 jours sur son appareil.
2. Quand cette personne se connecte, elle est rattachée **une seule fois** à l'ambassadeur (jamais à soi-même).
3. Pendant la durée choisie (90 jours par défaut), ses abonnements, commandes et livres payés créent une commission **« À valider »**.
4. Vous validez (après le délai de rétractation), corrigez ou annulez dans **Espace admin › Ambassadeurs BE+ › Commissions**. Une commande remboursée annule seule sa commission.
5. Après votre virement : « Marquer versée ». L'ambassadeur voit tout, sauf l'identité des acheteurs.

Limite : un achat fait **sans être connecté** ne peut pas être relié à un ambassadeur.

## 4. Réglages (Espace admin › Ambassadeurs BE+ › Réglages)

Taux proposés au départ, à ajuster à vos marges : 15 % du premier paiement d'un abonnement, 10 % d'une commande, 10 % d'un livre.
Seuil de versement 30 €, paliers « Confirmé » à 5 ventes validées et « Or » à 20. Inscriptions ouvertes ou fermées, mot de l'équipe.

## 5. Points juridiques à faire vérifier

- Contrat ou conditions écrites avant le premier versement (apport d'affaires / commission).
- Les ambassadeurs doivent signaler leurs publications commerciales (loi influence de 2023) : c'est dans la charte et dans les textes prêts à publier.
- Réservé aux 18 ans et plus (contrôle déclaratif + base).
- Les commissions sont des revenus pour l'ambassadeur ; au-delà d'un usage occasionnel, il faut un statut pour facturer.
