# BE+ Network : mise en service pas à pas

BE+ Network relie joueurs, clubs, scouts, entraîneurs, photographes, rédacteurs, entreprises, institutions et organisateurs
autour d'**opportunités concrètes**, avec un suivi jusqu'au **résultat obtenu**. Ce n'est pas un réseau social : pas de fil
d'actualité, pas de « j'aime », pas d'abonnés.

**Rien ne devient public tout seul.** Le module « network » démarre à l'état « Projet » : vous seul le voyez.

## 1. Lancer le script (une seule fois, 2 minutes)

Il faut que `supabase/ecosysteme.sql` ait été lancé avant.

1. Ouvrez [supabase.com](https://supabase.com), le projet Casa Besports, puis **SQL Editor** › **New query**.
2. Sur GitHub, ouvrez `supabase/network.sql`, cliquez « Copy raw file », collez tout dans Supabase.
3. Cliquez **Run**. Le message « Success » s'affiche. Le script peut être relancé sans risque.

## 2. Où le trouver

| Pour qui | Où |
| --- | --- |
| Vous (admin) | Espace admin › **Écosystème BE+** › onglet **BE+ Network** (chiffres, modération, vérification, accords parentaux, mises en relation, signalements, réglages, ménage) |
| Membres (quand le module est ouvert) | Lien `https://casabesports.fr/#/network`, et bouton « Opportunités · BE+ Network » dans Ma trajectoire › BE+ Carrière |

Pour l'essayer vous-même : Écosystème BE+ › BE+ Network › « Ouvrir BE+ Network comme un membre ».
Pour une expérimentation privée : donnez le rôle « Testeur » aux personnes choisies, puis passez « BE+ Network » en « Expérimentation » (onglet Modules).
Aucune entrée n'a été ajoutée aux menus : à décider au moment de l'ouverture.

## 3. Ce que fait le module

| Rubrique | Contenu |
| --- | --- |
| Pour vous | Notifications (demandes, réponses, messages, opportunités qui correspondent), contacts suggérés avec la raison affichée, opportunités adaptées |
| Opportunités | Publier (club cherche joueur, mission, emploi, appel à projets, sponsoring, intervenant, associé, collaboration…), répondre, suivre ses réponses, gérer les réponses reçues |
| Annuaire | Recherche multicritère (nom, type, compétence, discipline, territoire, vérifiés) classée par correspondance avec votre fiche |
| Mises en relation | Demande motivée, accord ou refus discret, résultat obtenu (mission, contrat, financement, recrutement…), valeur déclarée, recommandation |
| Espaces privés | Messagerie professionnelle, un espace par mise en relation acceptée, ou un espace de projet à plusieurs ; documents par lien (BE+ Cloud) |
| Ma fiche | Ce que je propose, ce que je recherche, disciplines, territoire, mobilité, visibilité, recommandations reçues, vues de la fiche |

**Le matching** : +3 par élément que vous recherchez et que l'autre propose, +3 dans l'autre sens, +2 par discipline commune,
+1 même territoire, +1 travail à distance des deux côtés, +1 fiche vérifiée. La raison de chaque suggestion est affichée.

## 4. Règles tenues par la base (pas seulement par le site)

- Personne d'autre que vous ne lit quoi que ce soit tant que le module n'est pas ouvert.
- Une fiche n'est dans l'annuaire que si la personne l'a choisi. Jamais d'e-mail ni de téléphone affichés ; le site refuse les annonces qui en contiennent.
- Les coordonnées ne circulent pas : on échange dans un espace privé, ouvert seulement après accord des deux côtés (répondre à une opportunité vaut accord).
- Vous ne lisez un espace privé d'adultes que si un message y a été signalé.
- **Mineurs** : sans accord parental validé par vous, ni visibles, ni joignables, ni publication, ni réponse. Avec accord, seul un professionnel habilité (recruteur, scout, entraîneur, institution) peut les contacter, et l'espace est **supervisé** (lisible par vous).
- Une réponse non retenue reçoit un message neutre ; les impressions de l'auteur ne sont jamais montrées.
- Recommandation possible seulement après une vraie mise en relation, et publiée seulement si la personne l'accepte.
- « Vérifié BE+ » et « Sponsorisé » : vous seul. Les badges « Recruteur vérifié », « Scout vérifié »… viennent des rôles habilités (Écosystème BE+ › Rôles et accès).
- Anti-abus : demandes par 24 h et opportunités par 30 jours limitées (réglables), 20 messages par minute, signalements.
- Statistiques de vues : un compteur par jour, sans l'identité du visiteur.
- Les actions sensibles (vérification, modération, accords parentaux, résultats, passage au registre, signalements traités, ménage) vont dans le Journal.

## 5. Mises en relation et registre des intermédiations

Onglet **Mises en relation** : chaque échange avec son résultat déclaré. « Inscrire au registre » crée la ligne dans l'onglet
**Registre** (origine BE+ Network, référence BE-N-…). La rémunération éventuelle se règle ensuite dans le Registre.
Transfert, contrat sportif, crédit, assurance ou immobilier : utilisez « Inscrire (réglementée) » ; aucune rémunération ne pourra
y être saisie sans la case « Validation juridique ». BE+ Network ne calcule aucune commission tout seul.

## 6. Réglages et ménage

Onglet **Réglages** : relecture des opportunités avant publication (conseillé), quotas. Bouton **Ménage** à lancer une fois par mois :
ferme les opportunités échues, efface les notifications lues de plus de 90 jours, clôt les demandes sans réponse depuis 60 jours,
archive les espaces inactifs depuis 12 mois.

## 7. Pas encore fait (à décider)

- Notifications « push » sur téléphone : aujourd'hui les notifications sont dans BE+ Network (pastilles). Brancher le push demande de modifier et redéployer la fonction « notifications ».
- Entrée dans les menus (Mon espace, menu Plus) au moment de l'ouverture.
- Fichiers joints directement dans les espaces (aujourd'hui : lien BE+ Cloud).
- Conditions d'utilisation de BE+ Network (charte, mineurs, contenus sponsorisés) à faire relire avant l'ouverture publique.
