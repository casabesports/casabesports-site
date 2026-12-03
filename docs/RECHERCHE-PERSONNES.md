# Retrouver les personnes par leur nom

Sur le site et dans l'application BE+, on tape un nom, un prénom ou quelques lettres, et on retrouve :

- **dans la loupe du haut** : les membres BE+ (si on est connecté), les correspondants du trombinoscope, les joueurs, **toutes les rubriques** (Vestiaire, Discussions, Mon CV, Météo, Casa Line Up…), les articles, clubs, matchs, vidéos, produits, et ses propres conversations. Les accents ne comptent pas et les mots peuvent être dans n'importe quel ordre (« martin elo » trouve « Élodie Martin ») ;
- **dans Discussions** : « Écrire à quelqu'un » et le panneau « Inviter » d'un groupe ont un champ « Nom ou prénom ». Plus besoin d'envoyer un code (le code reste possible) ;
- **dans le Vestiaire** (réservé au club) : « + Ajouter un joueur ou un encadrant par son nom » ;
- **dans les Causeries** : le champ « Ajouter une personne » cherche d'abord dans le Vestiaire du club, puis parmi tous les membres BE+ (on peut les inviter au Vestiaire en un clic).

Cliquer sur une personne trouvée dans la loupe ouvre sa fiche : **Écrire en privé**, **Ajouter à un de mes groupes**, **Ajouter au Vestiaire** (si vous gérez un club).

## Ajout direct ou demande : c'est la personne qui choisit

Chaque membre règle cela dans **Mon espace › Me retrouver et m'ajouter** :

| Réglage | Effet |
|---|---|
| Peut-on me retrouver par mon nom ? **Oui** (par défaut) / **Non** | « Non » : introuvable, on ne peut l'inviter qu'avec un code ou son numéro de membre |
| **Je reçois une demande** (par défaut) | La personne reçoit une invitation (notification + Mon espace › Mes invitations) et accepte ou refuse |
| **On peut m'ajouter directement** | Elle est ajoutée tout de suite au groupe, au Vestiaire (seniors) ou en conversation privée, et elle est prévenue |
| Prénom et nom (facultatif) | Le nom sous lequel on la trouve, en plus de son pseudo de discussion |

## Les règles de protection (vérifiées par Supabase)

- Seuls les **membres connectés** peuvent chercher une personne. Le public ne voit personne.
- On ne retrouve que les **15 ans et plus**. Les jeunes inscrits par leurs parents dans le Vestiaire ne sont jamais dans la recherche, et l'ajout par nom au Vestiaire concerne la section **seniors** seulement.
- Jamais d'e-mail ni de téléphone : seulement le nom choisi, le pseudo, la qualité et le sport.
- Anti-abus : 40 invitations par jour au plus, une seule demande en attente par personne et par groupe.

## À faire une seule fois (5 minutes)

### 1. Lancer le fichier SQL

1. Ouvrir https://supabase.com, puis le projet Casa Besports.
2. Menu de gauche : **SQL Editor**, puis **New query**.
3. Sur GitHub, ouvrir le fichier `supabase/annuaire.sql`, cliquer sur l'icône **Copier** (deux carrés, en haut à droite du fichier).
4. Coller dans Supabase, puis cliquer sur **Run**. Le message **Success** doit s'afficher.

Le fichier peut être relancé sans risque. Tant qu'il n'est pas lancé, le site affiche « La recherche de personnes s'active après le lancement de supabase/annuaire.sql » et tout le reste fonctionne.

### 2. Redéployer la fonction « notifications » (pour prévenir les personnes invitées)

1. Supabase › **Edge Functions** › **notifications**.
2. Onglet **Code** : remplacer tout le contenu par celui du fichier `supabase/functions/notifications/index.ts` du dépôt GitHub.
3. Cliquer sur **Deploy**.

Sans cette étape, les invitations fonctionnent quand même : la personne les voit dans Mon espace (et un message s'affiche à sa connexion), sans notification sur son téléphone.

## Pour vérifier

1. Avec votre compte, ouvrir **Mon espace** : la carte « Me retrouver et m'ajouter » apparaît.
2. Avec un deuxième compte (qui a un profil de discussion), cliquer sur la loupe et taper le pseudo du premier : il apparaît avec l'étiquette « Membre ».
3. Cliquer dessus, puis « Écrire en privé » : le premier compte reçoit une demande dans **Mon espace › Mes invitations**.

Fichiers : `js/annuaire.js`, `supabase/annuaire.sql`, recherche dans `js/app.js`, champs dans `js/discussions.js`, `js/vestiaire.js`, `js/causeries.js`.
