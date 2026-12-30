# Vos avis sur BE+ (notes, commentaires, photo facultative)

Page publique : bouton **Vos avis sur BE+** (étoile) en bas de chaque page, sous « Devenir ambassadeur BE+ », ou adresse du site suivie de `#/avis`.
Depuis le 30 décembre 2026, la place des avis dans le menu **Plus** est prise par l'icône ROCHER.

## Ce que voit un membre
- Une note de 1 à 5 étoiles, un titre (facultatif), un commentaire, le nom affiché (prénom + initiale proposés), sa ville ou son club (facultatif).
- **Sa photo s'il le souhaite** : elle est recadrée en carré et réduite sur son appareil (environ 30 Ko). Sans photo, ses initiales s'affichent.
- Un seul avis par compte : il peut le modifier ou le retirer à tout moment. Une modification repasse en relecture.
- Les visiteurs voient la note moyenne, la répartition des notes, les filtres (plus récents, mieux notés, avec photo) et les avis publiés. Jamais l'e-mail ni le téléphone.

## Ce que fait l'administrateur (Espace admin › Avis sur BE+)
- Chaque avis arrive **À valider** (pastille sur l'onglet). Rien n'est en ligne avant « ✓ Publier ».
- « Masquer » retire l'avis de la page sans l'effacer ; « Supprimer » l'efface.
- « Répondre » ajoute une réponse publique signée « La rédaction BE+ ».
- L'administrateur ne peut pas changer le texte ni la note d'un membre (garde-fou dans la base).

## Mise en place (une seule fois, 2 minutes)
1. Ouvrir supabase.com › projet Casa Besports › **SQL Editor** › **New query**.
2. Coller tout le contenu de `supabase/avis.sql`, cliquer **Run** (« Success. No rows returned »).
3. C'est tout : aucune fonction à redéployer.

Tant que ce fichier n'est pas lancé, la page affiche « Les avis ouvrent très bientôt » et l'onglet admin explique l'étape.
