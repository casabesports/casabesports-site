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

## 2. Gérer les accès depuis casabesports.fr

Le module est **en service** (« Disponible ») depuis le 23 décembre 2026 : seuls les partenaires que vous validez y entrent.
Tout se fait depuis le site, dans **Espace admin › BE+ International** (menu de gauche) :

1. Envoyez le lien `#/international` (bouton « Copier le lien »). Le partenaire se connecte avec son compte BE+, **pro ou perso**, et remplit « Request access ».
2. Sa demande arrive dans **En attente** (et un message dans la Messagerie).
3. Vérifiez l'organisation et la licence, réglez ses **habilitations** (ouvrir des dossiers, voir l'annuaire, gérer l'échéancier, inviter des partenaires), le type de compte et, si besoin, une date de fin d'accès, puis **Valider l'accès**.
4. Pour un agent : **Licence vérifiée ✓**.
5. Vous pouvez aussi **donner un accès directement** à un compte existant, par son adresse e-mail, sans attendre sa demande.
6. **Suspendre** retire l'accès tout de suite ; les dossiers sont gardés.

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
