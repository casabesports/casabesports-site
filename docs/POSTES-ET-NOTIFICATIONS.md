# Donner les postes et les offres, et cibler les notifications

Deux nouveautés dans l’espace administrateur :

1. **Admin › Abonnés › « Offres et postes »** : sur la fiche de chaque inscrit, vous pouvez maintenant
   - **offrir une formule** sans paiement : BE+, BE+ Famille, BE+ Jeunes, BE+ Papier, La Gazette, Club PRO, Club PRO + Analyse vidéo, Analyse vidéo Pro… pour 1 mois, 3 mois, 6 mois, 1 an ou sans date de fin, et la **retirer** quand vous voulez ;
   - **placer la personne dans le Vestiaire d’un club** comme *Joueur ou joueuse*, *Parent*, *Encadrant ou bénévole* ou *Coach / staff* (section seniors ou jeunes), déjà validée, et l’en **retirer** ;
   - continuer à donner l’accès à la rédaction (Rédacteur, Chef d’édition, Correspondant de club), comme avant.
2. **Admin › Notifications › « Destinataires »** : en plus de « Tout le monde », vous choisissez
   - **une ou plusieurs personnes** : tapez un nom, un prénom, un e-mail ou un club, puis « Ajouter » ;
   - **un groupe** : abonnés BE+, comptes gratuits, une formule précise, toute la rédaction, les rédacteurs, les correspondants, tous les coachs, ou un club (tout le club, ses coachs et son staff, ses joueurs, sa section seniors ou jeunes).

   Le site vous dit combien de personnes sont choisies et combien ont activé les notifications. Le bouton **« Notifier »** de la fiche d’un abonné ouvre directement une notification pour cette personne.

## À faire une seule fois (10 minutes)

### Étape 1 : lancer le fichier SQL

1. Ouvrez [Supabase](https://supabase.com/dashboard) et votre projet Casa Besports.
2. Menu de gauche : **SQL Editor**, puis **New query**.
3. Sur GitHub, ouvrez le fichier `supabase/postes-notifications.sql`, cliquez sur l’icône **Copier** (deux carrés), puis collez tout dans Supabase.
4. Cliquez sur **Run**. Le message attendu est **Success. No rows returned**.

Le fichier peut être relancé sans risque.

### Étape 2 : redéployer deux fonctions

Pour chacune des deux fonctions ci-dessous :

1. Supabase › **Edge Functions** › cliquez sur le nom de la fonction › onglet **Code**.
2. Sur GitHub, ouvrez le fichier indiqué, copiez tout, et remplacez le code dans Supabase (Ctrl+A puis coller).
3. Cliquez sur **Deploy** (ou « Deploy updates »).

| Fonction | Fichier à copier | Réglage à garder |
| --- | --- | --- |
| `notifications` | `supabase/functions/notifications/index.ts` | « Verify JWT » **désactivé** |
| `paiement` | `supabase/functions/paiement/index.ts` | comme avant |

### Étape 3 : vérifier

1. Sur le site, connectez-vous avec votre adresse administrateur, ouvrez **Admin › Abonnés**, cliquez **Actualiser**.
2. Sur une fiche, cliquez **« Offres et postes (BE+, Vestiaire, coach…) »** : les listes « Offres BE+ et abonnements » et « Vestiaire des clubs » apparaissent. (Si vous voyez « Une étape à faire une seule fois », l’étape 1 n’est pas faite.)
3. Ouvrez **Admin › Notifications**, écrivez un titre, choisissez **Une ou plusieurs personnes**, tapez votre propre nom, ajoutez-vous, puis envoyez : la notification arrive sur votre téléphone si vous y avez activé les notifications.

## Bon à savoir

- **Une offre offerte** s’affiche chez l’abonné dans *Mon espace* avec la mention « offert par Casa Besports ». Aucun paiement ne lui est demandé. À la date de fin, l’accès s’arrête tout seul.
- **Un abonnement payé par carte** (Stripe) ne se retire pas ici : il se résilie dans Stripe (ou par l’abonné dans *Mon espace*).
- **Club PRO offert** : la personne doit aussi être *Coach / staff* (ou correspondant) du club, puis toucher « Activer Club PRO » dans le Vestiaire du club. Vous pouvez la nommer Coach / staff au même endroit.
- **Section jeunes** : pour protéger les mineurs, seul le prénom et l’initiale du nom d’un joueur sont gardés (comme quand un parent fait la demande).
- **Coach / staff** donne les droits du staff du club : planning, présences, causeries, validation des membres.
- **Notifications** : seules les personnes qui ont touché « Activer les notifications » (page Application ou Mon espace) les reçoivent. Sur iPhone, il faut avoir installé l’application. Pour les autres, utilisez « Lui écrire » (e-mail).
- L’historique « Derniers envois » indique maintenant **à qui** chaque notification a été envoyée.
