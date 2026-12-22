# BE+ Prestations : KINSEMY Agency et indépendants référencés

Ce module ajoute à BE+ Carrière et POTENTIEL les prestations d'image et de carrière de **KINSEMY Agency**
(partenaire distinct de KINSEMI) et celles des professionnels indépendants (photographes, vidéastes, rédacteurs…)
que vous référencez.

**Rien ne devient public tout seul.** Les deux modules démarrent à l'état « Projet » : vous seul les voyez.
**Aucun paiement en ligne** : le prestataire envoie un devis dans BE+, puis facture et encaisse lui-même.

## 1. Lancer le script (une seule fois, 2 minutes)

À faire **après** `supabase/ecosysteme.sql`.

1. Ouvrez [supabase.com](https://supabase.com), connectez-vous, ouvrez le projet Casa Besports.
2. Menu de gauche : **SQL Editor**, puis **New query**.
3. Sur GitHub, ouvrez `supabase/prestations.sql`, cliquez l'icône « Copy raw file », collez tout dans Supabase.
4. Cliquez **Run**. Le message « Success » s'affiche.

Le script crée l'organisation « KINSEMY Agency » (état pilote), 11 prestations KINSEMY **en brouillon**,
le cahier des charges des prestataires (version 1) et un espace de stockage privé « be-prestations ».
Il peut être relancé sans risque.

## 2. Où le trouver

| Pour qui | Où | Quoi |
| --- | --- | --- |
| Vous (admin) | Espace admin › Écosystème BE+ › **Prestations** | Synthèse, Référencements, Catalogue, Réservations, Cahier des charges |
| Sportifs, créateurs | Ma trajectoire › POTENTIEL ou BE+ Carrière › encart **Image et carrière** | Catalogue, demande, suivi, livrables |
| Indépendants | Même encart › « Je suis prestataire » | Demande de référencement, puis Espace prestataire |
| KINSEMY Agency | Même panneau › Espace prestataire | Demandes reçues, devis, livrables, factures |

Pour que l'équipe de KINSEMY Agency gère ses demandes : Écosystème BE+ › Organisations › KINSEMY Agency ›
ajoutez ses collaborateurs avec la permission « Prestations ». Fixez sa commission dans les conditions (vous seul la voyez).

## 3. Ouvrir progressivement

1. **Catalogue** : relisez les 11 prestations avec KINSEMY Agency, corrigez, cliquez « Publier ».
   Le prix reste affiché « tarif indicatif, à confirmer » tant que vous n'avez pas cliqué « Valider le tarif ».
   Le Pack Image Athlète porte la fourchette à tester du cahier des charges (149 à 990 €) : ce n'est pas un prix vérifié.
2. **Sondage** : Écosystème BE+ › Sondages › le sondage « Votre image de sportif ou de créateur » ; reliez-le au module
   « Image et carrière » (Modules › Sondage relié). En état « Liste d'attente », l'encart propose ce sondage.
3. **Expérimentation privée** : donnez le rôle « Testeur » à quelques comptes, passez « Image et carrière »
   (et « BE+ Business » pour les indépendants) en « Expérimentation ».
4. **Disponible** : seulement après votre validation (et l'avis d'un juriste, voir plus bas).

## 4. Le parcours d'une réservation

Demande → Devis (montant) → Accord du client → Planifiée (date) → Réalisée → Livrée (fichiers) → Validée par le client.
Chaque étape s'écrit dans le suivi ; client et prestataire échangent des messages.

- **Livrables** : fichiers privés (50 Mo maximum, sinon lien de galerie). Lien de téléchargement temporaire ;
  « Copier le lien sécurisé » donne un lien valable 7 jours.
- **Validation** : le client valide chaque fichier ou demande une retouche. Il coche séparément
  « J'autorise le prestataire à publier ce contenu ». Remplacer un fichier remet sa validation à zéro.
- **Facturation** : le prestataire note son n° de facture, le montant et le règlement. BE+ édite un récapitulatif, pas une facture.
- **Registre** : dès qu'une prestation est réalisée, une ligne « BE+ Business » est créée dans le Registre des intermédiations,
  avec la commission due selon le taux fixé (organisation ou indépendant). Annulée = « perdue », litige = « litige ».

## 5. Règles tenues par la base (pas seulement par le site)

- Rien n'est réservable tant que le module n'est pas ouvert à la personne.
- Un indépendant n'est actif qu'après votre validation ; il ne publie rien lui-même (tout passe « à valider »).
- Il doit accepter le cahier des charges ; une nouvelle version lui est présentée à relire.
- Une prestation d'image exige l'accord de droit à l'image du client.
- Mineur : nom et e-mail d'un parent obligatoires, et rien n'est planifié sans l'accord parental validé par BE+
  (colonne `accord_parental` de `be_carriere`).
- Le client et le prestataire voient leur réservation ; aucun autre prestataire ou partenaire.
- SIRET, coordonnées et commission d'un indépendant ne sont jamais publics.
- Référencements et changements du catalogue sont journalisés (Écosystème BE+ › Journal).

## 6. Reste à valider avant ouverture

- Contenu, prix et commission avec KINSEMY Agency (aucun engagement n'est pris par ce module).
- Conditions générales des prestataires et des clients, mention « BE+ met en relation », droit à l'image des mineurs : relecture juridique.
- Aucune négociation de contrat sportif ou de transfert : réservé aux agents sportifs licenciés.
- Encaissement par BE+ (Stripe Connect) : non prévu ici, à décider plus tard.
