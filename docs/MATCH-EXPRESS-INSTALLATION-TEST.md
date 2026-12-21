# Match Express · agent de brouillon autonome (préproduction uniquement)

Une soumission authentifiée ajoute un travail privé et démarre un traitement Edge en arrière-plan. L’agent applique le moteur déterministe approuvé, sans clé IA, sans coût de modèle et sans données envoyées à une IA externe. Il n’existe aucune commande de publication, d’envoi, de paiement ou d’écriture dans les tables BE+ existantes.

## Recette isolée

1. **Projet de préproduction dédié obligatoire.** N’exécuter `supabase/match-express-staging.sql` que sur ce projet, après vérification de son identité. Le script ne crée que son propre espace de données, sa procédure dédiée et le bouton de pause (activé par défaut). Le SQL reste sans branchement sur les articles et notifications de production.
2. S’assurer que le propriétaire de test existe sur ce projet et a une session MFA Supabase de niveau AAL2. Renseigner les secrets serveur `BE_MATCH_EXPRESS_STAGE=staging`, `BE_MATCH_EXPRESS_STAGING_URL` (exactement celui du projet de test), `BE_MATCH_EXPRESS_OWNER_UID`, `BE_MATCH_EXPRESS_WORKER_SECRET` (aléatoire, 32 caractères minimum) et `BE_MATCH_EXPRESS_PREVIEW_ORIGIN` (origine HTTPS exacte). Ne jamais mettre une clé serveur dans le navigateur ou Git. Le service vérifie l’identité Supabase côté serveur, pas une déclaration de l’interface.
3. Déployer uniquement en préproduction les trois fichiers du point d’entrée `match-express-agent`: `index.ts`, `handler.mjs`, `match-express.mjs`. Un ordonnanceur facultatif dans le projet de test appelle POST `{"action":"work"}` avec `x-be-worker` depuis son coffre, toutes les minutes. Si l’ordonnanceur n’utilise pas un JWT accepté par la passerelle, désactiver la vérification à ce niveau pour cette fonction de test seulement après revue ; les contrôles d’identité propres à la fonction restent obligatoires. Sans ordonnanceur, le traitement démarre via `EdgeRuntime.waitUntil` mais il n’y a pas de garantie de reprise après une interruption.
4. Dans la copie préproduction de `js/config.js` uniquement, utiliser les paramètres publics de ce projet de test et `window.CASA_MATCH_EXPRESS_MODE = "staging"`. Ne pas activer ce réglage sur le site public. Le propriétaire désactive la pause dans l’interface de test. Vérifier deux scores concordants (brouillon), divergence (bloqué), même entrée réessayée (même identifiant), usager distinct (403), pause (soumission bloquée), relance après incident et absence de publication. Les traitements échoués sont arrêtés après trois tentatives ; examiner l’état `error` avant tout nouveau traitement.

## Contrat et tests

POST `submit` avec `input`: deux résultats finaux domicile–extérieur `scoreA`, `scoreB`, deux sources `sourceA`, `sourceB`, date ISO, discipline, compétition, domicile et extérieur. Un brouillon est une proposition à relire, pas une vérification automatique des sources. Les notes ne complètent pas les faits et les citations ne sont pas publiées. POST `status` avec `id`; `list` renvoie l’état de pause et les 50 derniers travaux du propriétaire ; `pause` avec booléen `paused`. Le secret de l’ordonnanceur permet seulement de relancer des brouillons déjà soumis.

`node --test outils/tests/match-express/{handler,edge}.test.mjs` (Node 24+, hors ligne). Pour le test SQL dans PostgreSQL embarqué : `npm install --no-save --no-package-lock @electric-sql/pglite@0.3.14` puis `node --test outils/tests/match-express/sql.test.mjs`.

Le code et les tests n’activent eux-mêmes ni projet, ni secrets, ni déploiement, ni ordonnanceur.
