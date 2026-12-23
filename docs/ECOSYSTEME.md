# Écosystème BE+ : mise en service pas à pas

Ce guide installe le socle commun de l'écosystème BE+ : modules activables, compte professionnel à rôles cumulables,
organisations partenaires, sondages de validation, registre des intermédiations, BE+ Carrière et POTENTIEL.

**Rien ne devient public tout seul.** Tous les modules démarrent à l'état « Projet » : vous seul les voyez.

## 1. Lancer le script (une seule fois, 2 minutes)

1. Ouvrez [supabase.com](https://supabase.com), connectez-vous, ouvrez le projet Casa Besports.
2. Menu de gauche : **SQL Editor**, puis **New query**.
3. Sur GitHub, ouvrez `supabase/ecosysteme.sql`, cliquez l'icône « Copy raw file », collez tout dans Supabase.
4. Cliquez **Run**. Le message « Success » s'affiche.

Le script peut être relancé sans risque : il ne change jamais l'état des modules que vous avez choisi.
Il a besoin de `supabase/administration.sql` (déjà lancé). Si `supabase/cloud.sql` est lancé, un recruteur déjà vérifié dans BE+ Cloud est reconnu partout.

## 2. Où le trouver

| Pour qui | Où | Quoi |
| --- | --- | --- |
| Vous (admin) | Espace admin › **Écosystème BE+** | Tableau de bord, Modules, Rôles et accès, Organisations, Sondages, Registre, Journal |
| Sportifs et professionnels | Mon espace › Ma trajectoire › onglets **POTENTIEL** et **BE+ Carrière** | Visibles seulement quand le module est ouvert |
| Tout le monde (lien, QR code) | `https://casabesports.fr/#/sondage/<identifiant>` | Questionnaire de 3 minutes, avec ou sans compte |

## 3. Les 5 états d'un module

| État | Qui le voit |
| --- | --- |
| Projet | Vous seul |
| Expérimentation | Vous + les comptes à qui vous donnez le rôle « Testeur » |
| Liste d'attente | Présenté « Bientôt », avec le sondage relié ; pas utilisable |
| Disponible | Tous les comptes concernés |
| Suspendu | Personne ; les données sont gardées |

Pour une expérimentation privée : Écosystème BE+ › Rôles et accès › donnez le rôle « Testeur » aux personnes choisies,
puis passez POTENTIEL et BE+ Carrière en « Expérimentation ».

## 4. Règles tenues par la base (pas seulement par le site)

- Un rôle professionnel (recruteur, scout, agent, sponsor, institution, prestataire…) ne s'active qu'après votre validation.
- Un partenaire ne voit que les données de son organisation, jamais vos conditions commerciales.
- Le profil POTENTIEL d'un mineur reste privé tant que vous n'avez pas validé l'accord parental (colonne `accord_parental` de la table `be_carriere`).
- Les observations des recruteurs sont privées : le joueur ne les voit pas.
- Une intermédiation « réglementée » (transfert, contrat sportif, crédit, assurance, immobilier) ne peut porter aucune rémunération due à BE+ sans la case « Validation juridique ».
- Les réponses aux sondages passent par une fonction contrôlée ; les coordonnées ne sont transmises au partenaire que si la personne l'accepte.
- Les actions sensibles (rôles, modules, collaborateurs, conditions, registre, visibilité des profils) sont journalisées.

## 5. Vérifier qu'une donnée POTENTIEL (taille, niveau…)

Supabase › Table editor › `be_carriere` › la ligne de la personne › colonne `verifie` : écrivez par exemple
`{"taille": "182", "niveau": "R1"}`. Sur le site, ces valeurs s'affichent avec l'étiquette « Vérifié BE+ ».
Un écran dédié viendra avec BE+ Détection.

## 6. Diffuser un sondage

Écosystème BE+ › Sondages › « Créer les 4 sondages partenaires » prépare 4 brouillons (A2I, KINSEMY Agency, KINSEMI, CCCIBW).
Relisez, puis « Ouvrir ». Dans le sondage : copier le lien, télécharger le QR code. Pour une notification : Espace admin ›
Notifications, collez le lien terminé par `?src=notification`.

## 7. Modules partenaires

- **KINSEMI · RSE et financement du sport** : `supabase/kinsemi.sql` (à lancer après ce script), espace `#/rse`, onglet « RSE · KINSEMI » ici. Guide : [docs/KINSEMI-RSE.md](KINSEMI-RSE.md).
- **Espaces partenaires A2I, CCCIBW, KINSEMY Agency, KINSEMI** : pages `#/espace/<id>` reliées à chaque module partenaire, script `supabase/espaces-partenaires-eco.sql`. Guide : [ESPACES-PARTENAIRES-ECO.md](ESPACES-PARTENAIRES-ECO.md).
- **BE+ International · Transfer Desk** (transferts internationaux de joueurs et de dirigeants, en anglais d'office) : `supabase/international.sql`, espace `#/international`, onglet « International » ici. Guide : [INTERNATIONAL.md](INTERNATIONAL.md).
