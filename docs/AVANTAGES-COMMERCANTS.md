# Avantages BE+ chez les commerçants (carte à QR vivant)

Solution choisie le 14 décembre 2026 : les abonnés BE+ montrent leur carte, le commerçant la scanne et applique la remise **sur sa propre caisse**. Casa Besports n'encaisse rien, aucun matériel à installer, aucun frais.

## À faire une fois (après la fusion)

1. Supabase › **SQL Editor** › **New query**.
2. Copiez tout le fichier `supabase/avantages.sql`, collez, cliquez **Run** (« Success » attendu).
   À lancer après `membres.sql`, `paiements.sql` et `espace-partenaires.sql` (déjà demandés).
3. Aucune fonction à redéployer.

## Pour l'abonné

menu **Plus** › **Ma carte** › touchez le QR (ou « Ouvrir ma carte vivante »).
- Le QR et le code à 6 chiffres changent toutes les 30 secondes, l'heure défile, une vague dorée bouge.
- Une capture d'écran est refusée au bout d'une minute environ.
- Si la carte s'ouvre sur un autre téléphone, le premier ne donne plus de code valable.
- En bas : « Vos avantages chez nos partenaires » et, si le commerçant l'accepte, **Code pour commander** (code BE-XXXXXX valable 48 h, une seule fois).

## Pour le commerçant

Mon espace partenaire › onglet **Mode caisse** :
- **Scanner un abonné** (caméra du téléphone dans le site), ou **Saisir une carte à la main** (numéro + 6 chiffres).
- Sans ouvrir le site : l'appareil photo du téléphone suffit, la page de vérification s'ouvre toute seule.
- Écran vert : prénom, avantage à appliquer ; bouton **Avantage appliqué** (passage compté, une fois par jour et par abonné par défaut).
- **Commande à distance** : valider le code BE-XXXXXX donné par le client.
- **Mon avantage abonnés BE+** : pourcentage et/ou avantage, conditions, nombre de fois par jour, codes à distance. Chaque modification repasse « à valider » ; « Mettre en pause » est immédiat.

## Pour l'administrateur

Espace admin › Espace partenaires › **Avantages abonnés** : Publier, À corriger (avec note), Retirer, et le nombre de passages par mois.

## Règles

- Ne jamais encaisser sur le compte de Casa Besports l'argent d'un achat fait chez un commerçant (activité de paiement réglementée). Le paiement dans l'appli au prix réduit viendra plus tard avec Stripe Connect, après le passage de Stripe en réel.
- Le prix barré affiché par le commerçant doit être son prix habituel réellement pratiqué.
- Le commerçant ne voit que le prénom (jamais l'adresse, l'e-mail ou le téléphone).
