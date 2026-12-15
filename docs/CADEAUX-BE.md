# Cadeaux BE+ : les points des jeux échangés contre des cadeaux

Rubrique Jeux › onglet **Cadeaux BE+** (`#/jeux`).

## Le principe

- Chaque point gagné au **quiz du bus** et à **La Grille BE+** (seul ou à deux) compte, pour un compte **connecté**.
- Les points sont gardés **en ligne** (Supabase), pas seulement sur le téléphone : impossible de tricher en modifiant l'appareil. La base vérifie elle-même : **une seule fois par partie, 500 points au plus par jour**. Il faut donc au moins 20 jours de jeu pour un cadeau à 10 000 points.
- Sans réseau (dans le bus), les points attendent sur le téléphone et partent tout seuls dès que la connexion revient.
- À **10 000 points** (réglable cadeau par cadeau), l'abonné choisit un cadeau. Ses points baissent du prix du cadeau. Débloquer des cartes joueurs ne touche pas à ces points.
- Les points comptent à partir de la mise en place (les points gagnés avant restent pour les cartes joueurs).

## Mise en place (une seule fois, 2 minutes)

1. Ouvrez **Supabase** › votre projet › **SQL Editor** › **New query**.
2. Copiez tout le contenu du fichier `supabase/recompenses.sql` du dépôt, collez-le, cliquez **Run**. « Success » = c'est fait. On peut le relancer sans risque.
3. Aucune fonction à déployer, aucune clé à ajouter.

## Le catalogue des cadeaux

Espace admin › **Contenus du site** › **Jeux : cadeaux BE+ (10 000 points)**.

Pour chaque cadeau : nom, type (carte cadeau chez un partenaire, offre commerciale, bon chez un commerçant, avantage BE+), partenaire, valeur (« 20 € », « -15 % »), description, conditions, image ou logo, **points demandés** (10 000 par défaut) et **stock** (0 = sans limite).

- Cochez **« Proposé aux abonnés »** seulement quand le partenaire a donné son **accord écrit**. Les 3 exemples fournis sont vides et cachés : remplacez-les par vos vrais cadeaux.
- Puis **« Enregistrer et publier »** : sans publication, aucun cadeau ne peut être demandé (la base lit le prix dans la version publiée, jamais chez l'abonné).

## Traiter une demande

1. La demande arrive dans **Demandes à valider** (section « Cadeaux BE+ demandés ») et dans la **Messagerie** (« Cadeau BE+ »).
2. Écrivez le **code de la carte cadeau** ou un message (où et quand retirer le cadeau), puis **« Valider et envoyer le code »** : l'abonné le voit dans Jeux › Cadeaux › « Mes cadeaux ».
3. Une fois le cadeau utilisé ou remis : **« Marquer comme remis »**.
4. **« Refuser »** (avec un motif) : les points sont **rendus** à l'abonné.

« Lui écrire » ouvre un e-mail à l'abonné depuis la Messagerie.
