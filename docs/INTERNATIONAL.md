# BE+ International · Transfer Desk : mise en service pas à pas

Espace **strictement réservé** aux affaires avec les partenaires internationaux dans le cadre des transferts de joueurs
et de dirigeants : clubs étrangers, agents licenciés, fédérations, académies, avocats.
La page s'ouvre **en anglais** ; le bouton **FR / EN** en haut à droite passe en français (choix gardé sur l'appareil).

Adresse à donner aux partenaires : `https://casabesports.pages.dev/#/international` (plus tard `https://casabesports.fr/#/international`).

## 1. Lancer le script (une seule fois, 2 minutes)

1. Ouvrez [supabase.com](https://supabase.com), connectez-vous, ouvrez le projet Casa Besports.
2. Menu de gauche : **SQL Editor**, puis **New query**.
3. Sur GitHub, ouvrez `supabase/international.sql`, cliquez l'icône « Copy raw file », collez tout dans Supabase.
4. Cliquez **Run**. Le message « Success » s'affiche.

Il faut que `supabase/ecosysteme.sql` soit déjà lancé (c'est le cas). Le script peut être relancé sans risque.

## 2. Ouvrir à vos premiers partenaires

1. Le module démarre en **Projet** : vous seul y entrez (Espace admin › Écosystème BE+ › International › « Ouvrir le Transfer Desk »).
2. Envoyez le lien `#/international` au partenaire. Il crée un compte BE+, puis remplit « Request access » (organisation, pays, licence).
3. Vous recevez la demande dans **Espace admin › Écosystème BE+ › International** (et un message dans la Messagerie).
4. Vérifiez l'organisation et la licence (site de la FIFA ou de la fédération), puis **Valider l'accès**. Pour un agent, cliquez aussi **Licence vérifiée ✓**.
5. Passez le module **BE+ International** en **Expérimentation** (Écosystème BE+ › Modules). Les partenaires validés entrent ; personne d'autre.

## 3. Ce que fait un partenaire

| Onglet | Contenu |
| --- | --- |
| Pipeline | Chiffres clés et colonnes par étape (de la mise en contact à l'encaissement) |
| Deals | Tous ses dossiers, recherche, export CSV ; « New deal » pour un athlète, un entraîneur ou un dirigeant |
| Payments | Toutes les lignes de paiement, reste à encaisser par devise, retards, export CSV |
| Partners | Annuaire des partenaires validés (jamais d'e-mail ni de téléphone) |
| Compliance | Les règles qui protègent chaque partie |
| My access | Sa fiche partenaire |

Dans un dossier : 11 étapes datées automatiquement, liste de conformité, parties invitées (lecture ou écriture),
échéancier (indemnité de transfert, primes à la signature et de performance, commission d'agent, indemnité de formation,
contribution de solidarité, pourcentage à la revente…) avec débiteur, créancier, échéance et statut jusqu'à « Payé »,
et fil d'activité (notes, liens de documents, chaque changement d'étape ou de paiement).

## 4. Règles tenues par la base de données

- Seuls l'admin et les partenaires **actifs** lisent quoi que ce soit ; un dossier n'est visible que de ses participants.
- Athlète mineur : pas d'étape au-delà de « Intérêt » sans accord parental ; pas de signature d'un transfert international
  sans exception FIFA (art. 19) ; aucune commission d'agent sur son contrat.
- Une commission d'agent exige le nom et le numéro de licence de l'agent dans le dossier.
- Une ligne **« Frais BE+ »** est refusée tant que vous n'avez pas coché **Validation juridique** sur le dossier.

## 5. Important avant d'ouvrir à des partenaires (à faire relire par un avocat)

- En France, mettre en rapport des parties en vue d'un contrat sportif est réservé aux **agents sportifs licenciés**
  (Code du sport, art. L222-7) ; l'exercer sans licence est un délit. Dans le football international, la **licence FIFA** est obligatoire.
- La rémunération d'un agent est plafonnée à **10 %** du contrat en France (L222-17) ; la FIFA a ses propres plafonds,
  jugés justifiables par la Cour de justice de l'UE en juillet 2026. La FIFA annonce un **nouveau système de transferts au 1er janvier 2027** : relire les règles à ce moment-là.
- Casa Besports ne doit donc pas toucher de commission sur un transfert. Ce qui semble possible : faire payer l'accès à
  l'outil (abonnement fixe, sans lien avec le montant des transferts), à confirmer par un avocat avant toute vente.
- Le bouton « Inscrire au registre » envoie le dossier au registre des intermédiations, marqué « réglementé ».

## 6. Tests de la base

Voir `outils/tests/international/LISEZMOI.md`.
