# RSE et financement du sport (partenaire KINSEMI) : mise en service pas à pas

Un espace où les **entreprises financent les clubs et les sportifs** : projets à financer, sponsoring, mécénat quand il est possible,
dons en nature, accès BE+ offerts (BE+ Carrière, POTENTIEL, analyse vidéo pro) à un club entier ou à une sélection de sportifs,
livrables, visibilité obtenue et rapport d'impact RSE.

> KINSEMI (RSE et financement) et KINSEMY Agency (image et carrière) sont **deux partenaires distincts**.

**Rien n'est public tant que vous ne l'ouvrez pas.** Le module « RSE et financement sportif » démarre à l'état « Projet » : vous seul voyez l'espace.
Aucun paiement en ligne : les montants sont déclaratifs (la convention et la facture se font entre l'entreprise et le club, hors du site).

## 1. Lancer le script (une seule fois, 2 minutes)

Il faut avoir lancé avant : `supabase/ecosysteme.sql` et `supabase/postes-notifications.sql`.

1. supabase.com › projet Casa Besports › **SQL Editor** › **New query**.
2. Sur GitHub, ouvrez `supabase/kinsemi.sql`, cliquez « Copy raw file », collez tout dans Supabase.
3. Cliquez **Run** : « Success ». Le script peut être relancé sans risque.

## 2. Où le trouver

| Pour qui | Où |
| --- | --- |
| Vous (admin) | Espace admin › Écosystème BE+ › onglet **RSE · KINSEMI** (Projets, Engagements, Accès financés, Visibilité, Rapports) |
| Clubs, entreprises, sportifs | `https://casabesports.fr/#/rse` : Projets à soutenir · Mon entreprise · Mon club · Mes accès offerts |
| Page partenaire KINSEMI | Si la page `#/espace/kinsemi` est en ligne, une rubrique « Financer un projet » y ouvre l'espace RSE |

## 3. Préparer un pilote (expérimentation privée)

1. Écosystème BE+ › **Organisations** : créez l'organisation **KINSEMI** (type partenaire, module `kinsemi`). Elle devient le « partenaire concerné » dans le registre.
2. Créez l'organisation de chaque **club** (type club) et de chaque **entreprise** (type entreprise ou sponsor).
   Ajoutez-y les personnes : permission `projets` pour proposer ou soutenir des projets, `tableau` ou `rapports` pour le rapport d'impact.
3. Rôles et accès : donnez le rôle « Testeur » aux personnes du pilote, puis passez le module en « Expérimentation ».

## 4. Le parcours

1. **Le club propose** un projet (Mon club › Proposer un projet) : besoin, montant, échéance, contreparties, impact attendu. Il l'envoie à BE+.
2. **Vous relisez** (onglet Projets) : « Publier » ou « À revoir » avec un message. Le club ne publie jamais seul.
3. **L'entreprise soutient** (Projets à soutenir › Soutenir ce projet) : c'est une **intention**, sans engagement.
   Une ligne est créée automatiquement dans le **Registre des intermédiations** (mise en relation BE+).
4. Vous faites avancer l'**engagement** : proposition → convention signée → versé → livré → clos. Cochez « Afficher le soutien » si l'entreprise est d'accord :
   « Avec le soutien de … » apparaît sur le projet et les affichages sont comptés.
5. Le **club dépose les livrables** (photo de l'équipement, attestation, facture, reçu fiscal qu'il a émis). Vous les validez.
6. L'**entreprise télécharge son rapport d'impact** (Mon entreprise) : imprimable ou en PDF.

## 5. Accès BE+ financés (club entier ou sélection)

1. Créez un engagement de type « Accès BE+ financé », puis « Créer l'accès financé » : module, nombre de places, dates.
2. Bénéficiaires : « Inviter » par e-mail, ou « Inviter tout le club » (membres validés du Vestiaire : joueurs et encadrants).
3. Chaque sportif **accepte** dans `#/rse` › Mes accès offerts (il choisit si l'entreprise peut voir son nom).
4. « Activer les acceptés » : l'accès est donné avec le système existant des offres (Admin › Abonnés, « offert par Casa Besports »), jusqu'à la date de fin.
   « Retirer » l'arrête.

Formules utilisées : `carriere-premium`, `potentiel-pro`, `ar-pro` (ou `club-pro-video` pour un club).
Tant que les offres Carrière et POTENTIEL ne sont pas validées par les sondages, ces formules servent de trace et n'ouvrent rien de payant.

## 6. Règles tenues par la base (pas seulement par le site)

- Module fermé : personne d'autre que vous ne lit ni n'écrit.
- Une entreprise ne voit que ses engagements ; un club ne voit que les engagements sur ses projets.
- **Mécénat** refusé tant que vous n'avez pas marqué le club « éligible » (preuve d'intérêt général vue). La ligne du registre est « réglementée » :
  aucune rémunération de BE+ sans validation juridique. BE+ n'émet **jamais** de reçu fiscal et ne donne pas de conseil fiscal.
- **Mineurs** : jamais nommés à l'entreprise, activés seulement avec l'accord parental validé (`be_carriere.accord_parental`).
- Visibilité : compteurs anonymes par jour et par canal, sans aucune donnée personnelle. Les chiffres saisis à la main sont marqués « déclarés ».
- Indicateurs d'impact du club : « déclaré par le club » tant que vous n'avez pas coché « impact vérifié ».
- Toutes les modifications (projets, engagements, accès, bénéficiaires) sont dans le Journal.

## 7. À valider avant l'ouverture publique

- Avis d'un juriste ou d'un expert-comptable sur le mécénat, une éventuelle commission de BE+ et les conditions générales.
- Le prix de l'« Accès Entreprise RSE » (hypothèse 99 à 499 €/mois) : à tester avec le sondage KINSEMI avant toute vente.
- Le rôle exact de KINSEMI dans le parcours (apporteur d'entreprises, conseil RSE, co-signataire) et sa rémunération éventuelle.
