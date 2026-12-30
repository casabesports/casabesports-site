# Statistiques d'audience (Admin › Statistiques)

## Mise en place (une seule fois)
1. Supabase › SQL Editor › New query.
2. Collez le contenu de `supabase/audience.sql`, puis **Run**.
3. Ouvrez l'admin › **Statistiques**. Les visites sont comptées à partir de ce moment.

## Ce qui est compté
- Visites du site (nouveau visiteur ou visiteur qui revient), pages et rubriques vues.
- Articles : ouverts, lus jusqu'au bout (30 s passées ou bas de l'article atteint), partagés, réactions.
- Boutique : fiches produit vues, ajouts au panier, commandes lancées, commandes payées.
- Vidéos lancées, fiches clubs, joueurs et disciplines, Gazette ouverte.
- Pour chaque compteur : jour, heure, appareil (téléphone, tablette, ordinateur, appli installée),
  profil (visiteur, membre connecté, abonné BE+) et provenance (accès direct, moteurs de recherche,
  réseaux sociaux, liens partagés, ambassadeurs, autres sites).
- Partenaires (depuis le 30/12/2026) : chaque partenaire a son détail (vu, fiche, clics, appels, itinéraires, où, quel public, quel appareil, d’où) ; relancer `supabase/audience.sql` une fois pour l’activer.
- L’onglet reprend aussi les compteurs des partenaires (`bilans-partenaires.sql`) et les clics vers les
  boutiques des clubs (`clics.sql`) s'ils sont installés.

## Vie privée
Aucun nom, e-mail, adresse IP ni identifiant : seulement des totaux par jour et par heure.
Un même appareil n'est compté qu'une fois par jour et par élément. Les visites de l'administrateur
ne sont pas comptées. Les compteurs de plus de 25 mois sont effacés automatiquement.

## Fichiers
- `js/audience.js` : compteurs, chargé sur tout le site (branché dans `js/app.js`).
- `js/audience-admin.js` : l'onglet, chargé seulement à l'ouverture (graphiques SVG, analyses, export tableur).
- `supabase/audience.sql` : table `audience_stats`, fonctions `audience_compter` (tout visiteur) et `audience_tableau` (administrateur seul).
