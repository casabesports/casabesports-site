# Bilan mensuel des partenaires

Validé par l'utilisateur le 14 décembre 2026. Code : `js/bilan-partenaires.js` · base : `supabase/bilans-partenaires.sql`.

## Ce que voit le partenaire
Espace partenaire (`#/espace-partenaire`) › onglet **Mon bilan** :
- vues de son logo et de sa fiche, clics vers son site ou son appli, appels, itinéraires (avec la comparaison au mois d'avant) ;
- packs Or et Platinum : vues semaine par semaine et « Où on vous a vu » ;
- ses clubs et les vues du bandeau « Ils soutiennent le club » ;
- une fois le bilan validé par vous : ce que vous avez publié pour lui, Instagram, le mois prochain, votre mot ;
- bouton **Télécharger en PDF**.

Seuls le partenaire concerné et l'administrateur voient ces chiffres (Supabase le vérifie).

## Chaque début de mois (vous)
1. Espace admin › **Espace partenaires** › **Bilans du mois** (le mois écoulé est choisi d'office).
2. **Ouvrir** un partenaire, remplir « Ce que nous avons publié », Instagram, « Le mois prochain ».
3. **✓ Valider le bilan** : le partenaire le voit dans son espace. Aucun e-mail ne part.
4. **Préparer l'e-mail…** : le texte exact s'affiche, modifiable. **Confirmer l'envoi** l'envoie (Brevo, fonction `envoyer-email` déjà en place).

Rien n'est jamais envoyé automatiquement.

## Ce qui est compté
Sans donnée personnelle : seulement des totaux par jour. Un même navigateur ajoute une seule vue par jour et par emplacement. Vos propres visites (administrateur) ne sont pas comptées.

| Compteur | Quand |
|---|---|
| vue · partenaires | page Partenaires affichée (tous les logos du tableau) |
| vue · club:xxx | page d'un club avec le bandeau « Ils soutiennent le club » |
| fiche | fiche du partenaire ouverte (aperçu du tableau ou fiche complète) |
| site, appli | clic sur un lien suivi (utm_campaign=partenaire-xxx), partout sur le site |
| tel, itineraire, email | clic depuis la fiche du partenaire |
| offre, offre-clic | offres de l'espace partenaire vues / cliquées |
| presente, encart | réservés : « Présenté par » et encarts d'articles, quand ces emplacements seront en place |

## Installation (une fois)
Lancer `supabase/bilans-partenaires.sql` dans Supabase › SQL Editor, **après** `supabase/espace-partenaires.sql`. Aucune fonction à redéployer.
