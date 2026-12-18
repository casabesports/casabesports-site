# BE+ Cloud : l'espace de stockage personnel des abonnés

BE+ Cloud est le coffre de chaque sportif, rattaché à **Ma trajectoire** : vidéos de matchs et d'entraînements,
compilations, photos, analyses vidéo, PDF, CV sportif, programmes, bilans. Chacun ne voit que ses fichiers,
sauf ce qu'il décide de partager.

Où le trouver dans le site :

- **Mon espace › BE+ Cloud** (grand bloc sous Ma trajectoire), ou l'adresse `#/cloud`.
- **Ma trajectoire** : onglets **Chronologie** (carrière, matchs, perfs, vidéos par saison) et **BE+ Cloud**.
- **Chaque article du site** : bouton nuage « Enregistrer dans Ma trajectoire » (à côté du partage).
- **« 🔗 Lien ou article »** dans BE+ Cloud : article de presse, page de club, vidéo YouTube… Rien n'est copié,
  seule la fiche (adresse, titre, image) est gardée ; elle ne prend pas de place dans la capacité.
- **Analyse vidéo Pro › Rapport › « ☁ Enregistrer dans BE+ Cloud »** : l'analyse (actions, séquences, possession,
  dessins, objectif) est enregistrée, et la vidéo aussi si l'abonné le veut.
- **Espace admin › BE+ Cloud** : tableau de bord, comptes, codes, packs club, signalements, incidents, réglages.
- **Espace admin › Contenus › « BE+ Cloud : offres »** : capacités et prix.

## Comment c'est construit (pour comprendre, rien à faire)

| Quoi | Où | Pourquoi |
|---|---|---|
| Les fichiers eux-mêmes | **Cloudflare R2** (votre compte Cloudflare) | Stockage objet bon marché, **sortie gratuite** (regarder une vidéo ne coûte rien) |
| Fiches, droits, partages, quotas, journal | **Supabase** (`supabase/cloud.sql`) | Règles de sécurité appliquées par la base (RLS), même si quelqu'un trafique le site |
| Signature des envois et lectures | Fonction Supabase **`cloud`** | Seule elle connaît la clé R2 ; elle donne des liens valables 10 minutes |
| Paiement | Fonctions **`paiement`** + **`stripe-webhook`** déjà en place | Même Stripe que BE+ |

Les vidéos ne passent **jamais** par la base de données : le téléphone envoie directement à R2, en morceaux de 16 Mo
(reprise automatique après une coupure, pause/reprise, jusqu'à 100 Go par fichier).

### Ce que ça coûte (prix Cloudflare R2, décembre 2026)

- 10 Go gratuits par mois, puis environ **0,0185 $ par Go et par mois** (0,015 $ pour les comptes R2 ouverts avant le 1er janvier 2027).
- Téléchargements et lectures : **gratuits** (pas de frais de sortie).
- Exemples : 100 abonnés × 25 Go = 2,5 To ≈ **46 $ / mois** ; 1 To ≈ 18 $ / mois.
- Le coût estimé s'affiche dans Admin › BE+ Cloud › Tableau de bord. Le montant exact est sur la facture Cloudflare.

### Qui a accès

Un abonné a de la place s'il a **au moins un accès en cours** ; sa capacité = le plus grand de ses accès.

| Accès | Comment il arrive |
|---|---|
| Essai gratuit | Bouton « Commencer l'essai » (une seule fois par compte : 5 Go, 14 jours, réglable) |
| Abonnement | Paiement Stripe mensuel ou annuel (offres `cloud-…`), suspendu automatiquement si l'abonnement s'arrête |
| Achat | Paiement unique, 1 an |
| Admin | Admin › BE+ Cloud › Comptes › « Donner un accès » (e-mail, Go, durée) |
| Code promo | Créé dans Admin › Codes ; l'abonné le tape dans BE+ Cloud |
| Pack club | Admin › Codes et packs club : un code `CLUB-…` à distribuer aux joueurs du club |

L'admin peut aussi, compte par compte : **imposer une capacité**, **suspendre / réactiver**, **retirer** un accès,
marquer un **compte de mineur** et l'**accord parental**, et **vérifier un recruteur**.

### Qui voit quoi (6 niveaux, fichier par fichier)

1. **Privé** (par défaut) : personne d'autre, **pas même l'admin**.
2. **Mon entraîneur** : les personnes choisies par leur nom.
3. **Mon club** : les encadrants et le correspondant du club dont l'abonné est membre validé dans le Vestiaire.
4. **Un recruteur autorisé** : seulement les recruteurs vérifiés par BE+ que l'abonné choisit (90 jours).
5. **Lien temporaire** : toute personne qui a le lien, jusqu'à sa date de fin (7 jours max, réglable), nombre d'ouvertures limitable, retirable.
6. **Profil sportif public** : les membres BE+ connectés.

Protection des mineurs : pas de lien temporaire ni de profil public ; recruteurs seulement avec accord parental vérifié.
Chaque ouverture par quelqu'un d'autre est notée dans le **journal** de l'abonné (Mon espace du Cloud).
L'abonné peut **tout exporter** (liste + liens de téléchargement 24 h) et **tout effacer**.
La corbeille se vide seule après 30 jours.

---

## Mise en service (environ 30 minutes, une seule fois)

> ⚠️ Les clés R2 (« Secret Access Key ») ne se collent qu'à un seul endroit : **Supabase › Edge Functions › Secrets**.
> Jamais dans le site, dans GitHub, dans un e-mail ou dans une conversation.

### Étape 1 · Préparer la base (2 minutes)

1. Supabase › **SQL Editor** › **New query**.
2. Collez tout le contenu de `supabase/cloud.sql`, puis **Run**. Le message doit être **Success**.
   (Le fichier peut être relancé sans risque.)

### Étape 2 · Créer l'espace de stockage R2 (5 minutes)

1. Cloudflare (votre compte, celui de casabesports.pages.dev) › menu de gauche **R2 Object Storage**.
2. Si c'est la première fois, Cloudflare demande d'activer R2 et d'enregistrer un moyen de paiement :
   c'est obligatoire même pour l'offre gratuite (rien n'est prélevé sous 10 Go).
3. **Create bucket** › nom : `be-plus-cloud` › emplacement : **Automatic** (ou « Europe » si proposé) › **Create bucket**.
4. Ne rendez **pas** l'espace public (laissez « Public access » désactivé).

### Étape 3 · Autoriser le site à envoyer des fichiers (CORS, 3 minutes)

1. Dans l'espace `be-plus-cloud` › onglet **Settings** › **CORS Policy** › **Add CORS policy** (ou **Edit**).
2. Effacez tout et collez exactement :

```json
[
  {
    "AllowedOrigins": [
      "https://casabesports.pages.dev",
      "https://casabesports.fr",
      "https://www.casabesports.fr"
    ],
    "AllowedMethods": ["GET", "PUT", "HEAD"],
    "AllowedHeaders": ["*"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

3. **Save**. Sans la ligne `ETag`, les grosses vidéos refusent de se terminer (message « réglage CORS ETag »).

### Étape 4 · Nettoyer les envois abandonnés (2 minutes)

1. Toujours dans **Settings** › **Object lifecycle rules** › **Add rule**.
2. Nom : `envois-abandonnes` › s'applique à tout l'espace › cochez **Abort incomplete multipart uploads** › **7 days** › **Save**.

### Étape 5 · Créer la clé d'accès R2 (3 minutes)

1. Page **R2 Object Storage** (vue d'ensemble) › **Manage API tokens** (ou « API » › « Manage API tokens ») › **Create API token**.
2. Nom : `be-plus-cloud-site` › Permissions : **Object Read & Write** › **Apply to specific buckets only** : `be-plus-cloud` › TTL : **Forever** › **Create**.
3. Cloudflare affiche **une seule fois** : *Access Key ID*, *Secret Access Key* et l'adresse **S3** (`https://<identifiant>.r2.cloudflarestorage.com`).
   Laissez cette page ouverte pour l'étape suivante.

### Étape 6 · Donner la clé à Supabase (3 minutes)

Supabase › **Edge Functions** › **Secrets** › **Add new secret**, une ligne par secret :

| Nom | Valeur |
|---|---|
| `CLOUD_S3_ENDPOINT` | l'adresse S3, **sans** `/be-plus-cloud` à la fin, ex. `https://abc123.r2.cloudflarestorage.com` |
| `CLOUD_S3_BUCKET` | `be-plus-cloud` |
| `CLOUD_S3_KEY_ID` | l'*Access Key ID* |
| `CLOUD_S3_SECRET` | la *Secret Access Key* |

`SITE_URL` existe déjà (paiements) : rien à changer.

### Étape 7 · Installer la fonction « cloud » et mettre à jour les paiements (5 minutes)

1. Supabase › **Edge Functions** › **Deploy a new function** › **Via Editor** › nom exact : `cloud`.
   Effacez l'exemple, collez tout `supabase/functions/cloud/index.ts`, **Deploy**.
   Puis **Details** › désactivez **Verify JWT** › **Save** (la fonction vérifie elle-même chaque personne).
2. Ouvrez la fonction **`paiement`** › **Code** › remplacez tout par `supabase/functions/paiement/index.ts` › **Deploy**.
3. Pareil pour **`stripe-webhook`** avec `supabase/functions/stripe-webhook/index.ts`.

### Étape 8 · Valider les prix (2 minutes)

Les prix sont **des propositions** (`contenus/cloud.js`), modifiables dans Admin › Contenus › « BE+ Cloud : offres » :

| Offre | Par mois | Par an | Achat 1 an |
|---|---|---|---|
| 5 Go | 1,49 € | 14,90 € | — |
| 25 Go | 2,99 € | 29,90 € | 34,90 € |
| 50 Go | 4,49 € | 44,90 € | 49,90 € |
| 100 Go | 6,99 € | 69,90 € | 79,90 € |
| 250 Go | 12,99 € | 129 € | — |
| 500 Go | 19,99 € | 199 € | — |
| 1 To | 34,99 € | 349 € | — |
| Clubs pros | sur devis | | |

Le prix est toujours recalculé par le serveur : changer le prix dans la page ne permet pas de payer moins.

> **Déjà installé avant le 18 décembre 2026 ?** Relancez `supabase/cloud.sql` (ajout des liens et articles)
> et recollez `supabase/functions/cloud/index.ts` dans la fonction « cloud ». Rien d'autre.

### Étape 9 · Vérifier (10 minutes, sur téléphone)

1. Connectez-vous avec un compte **non admin** › Mon espace › **BE+ Cloud** › **Commencer l'essai**.
2. **Importer des fichiers** › une vidéo de plus de 50 Mo › Envoyer. La barre avance ; touchez **Pause** puis **Reprendre**.
3. La vidéo apparaît avec sa miniature ; ouvrez-la : elle se lit.
4. Dans sa fiche › Partage › **Lien temporaire** › **Créer un lien** › ouvrez le lien dans une fenêtre privée : la vidéo se lit sans compte.
5. **Retirer** le lien › rechargez la fenêtre privée : « Ce lien a expiré ou a été retiré… ».
6. Avec un **deuxième compte** : BE+ Cloud › Partagés avec moi est vide (il ne voit rien du premier compte).
7. Admin › BE+ Cloud : le compte apparaît, avec l'espace utilisé ; le contenu privé n'est pas visible.
8. Mode test Stripe : Mon espace du Cloud › une offre › carte `4242 4242 4242 4242` › retour sur BE+ Cloud avec la nouvelle capacité.

En cas de souci : Admin › BE+ Cloud › **Incidents** montre les erreurs techniques (sans contenu de fichier).

---

## Prochaines étapes prévues

- **Étape 2** : lecture adaptative et compression côté serveur (Cloudflare Stream, 5 $ / 1 000 minutes stockées),
  pour regarder un match de 90 minutes en 4G sans attente. Aujourd'hui : compression facultative sur le téléphone
  (720p, extraits de moins de 20 minutes) et lecture directe du fichier.
- **Étape 3** : page « profil sportif public » et espace recruteurs.
- Version anglaise de BE+ Cloud (textes à ajouter dans `contenus/anglais.js`).
