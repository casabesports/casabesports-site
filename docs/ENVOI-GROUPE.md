# Écrire à tous les abonnés et modèles d'e-mails par thème

Dans l'espace admin › **Messagerie**, sous la liste des messages :

- **📣 Écrire à tous les abonnés** : un même e-mail envoyé à tous les comptes dont l'adresse est confirmée, ou à un groupe :
  tous les abonnés, abonnés BE+ payants, comptes gratuits, l'équipe (rédaction, correspondants…), correspondants de club.
  Chaque abonné reçoit **son propre e-mail** (personne ne voit l'adresse des autres) ; `{prenom}` est remplacé par son prénom.
- **📑 Modèles** : des e-mails prêts à l'emploi classés par thème (Bienvenue, Abonnement BE+, Actualités et Gazette, Matchs et
  résultats, Événements, Partenaires et offres, Boutique, Vie du site, Vœux) + **Mes modèles** (les vôtres).
  La liste « Modèle » existe aussi dans **Écrire un message** (pour une seule personne).

## Sécurité : rien ne part sans vous

1. Le bouton affiche le nombre exact de destinataires (« Envoyer à 42 abonnés »).
2. Une fenêtre demande de confirmer ; si des passages `[entre crochets]` ne sont pas complétés, le site le signale.
3. Le serveur recalcule la liste lui-même et refuse l'envoi si le nombre a changé entre-temps.
4. **M'envoyer un essai** envoie le message uniquement à votre adresse, avec « [Essai] » dans l'objet.

En bas de chaque e-mail groupé, une ligne est ajoutée automatiquement : « Pour ne plus recevoir ces envois, répondez
simplement STOP ». Quand quelqu'un répond STOP, ajoutez son adresse dans **Ne plus écrire à…** : elle est retirée de
tous les envois groupés (obligation légale, RGPD).

**Limite Brevo** : la formule gratuite envoie **300 e-mails par jour** au plus. Au-delà, Brevo refuse les envois :
passez à une formule payante ou envoyez par groupes sur plusieurs jours.

## Mise en place (une seule fois)

1. Supabase › **SQL Editor** › New query : collez tout le contenu de
   [`supabase/envois-groupes.sql`](https://github.com/casabesports/casabesports-site/blob/main/supabase/envois-groupes.sql)
   puis **Run** (« Success » attendu).
2. Supabase › **Edge Functions** › **Deploy a new function** › **Via Editor**. Nom : `envoyer-email-groupe`.
   Effacez le code d'exemple, collez tout le contenu de
   [`supabase/functions/envoyer-email-groupe/index.ts`](https://github.com/casabesports/casabesports-site/blob/main/supabase/functions/envoyer-email-groupe/index.ts)
   (bouton « Copy raw file » sur GitHub), puis **Deploy**. Laissez « Verify JWT » **activé**.
   Aucun nouveau secret : la fonction utilise ceux de `envoyer-email` (BREVO_API_KEY, EXPEDITEUR_EMAIL, EXPEDITEUR_NOM).
3. Admin › Messagerie › 📣 Écrire à tous les abonnés › choisissez un modèle › **M'envoyer un essai**, puis vérifiez votre boîte.

## Où sont les choses

- Modèles fournis : `js/envoi-groupe.js` (tableau `MODELES`), à modifier sur GitHub si besoin.
- Vos modèles, l'historique des envois et la liste « Ne plus écrire à » : tables `modeles_emails`, `envois_groupes`,
  `emails_exclus` (réservées à l'administrateur).
- Chaque envoi groupé laisse une trace dans la Messagerie (filtre « Envoyés », origine « Envoi groupé »).
