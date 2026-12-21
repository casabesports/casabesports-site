-- PRODUCTION BE+ · Relance planifiée de Match Express (sans navigateur ouvert).
-- À lancer dans le projet casabesports, après match-express.sql
-- et après avoir déployé la fonction match-express-agent (Verify JWT désactivé pour CETTE fonction de test :
-- la fonction vérifie elle-même le propriétaire AAL2 et le secret de relance).
--
-- Avant de lancer ce fichier, enregistrer deux secrets dans Vault (Project Settings › Vault), jamais dans Git :
--   be_match_express_url    = https://<référence du projet de test>.supabase.co/functions/v1/match-express-agent
--   be_match_express_worker = la même valeur que le secret de fonction BE_MATCH_EXPRESS_WORKER_SECRET
-- La relance ne fait que reprendre des fiches déjà déposées par le propriétaire : elle ne dépose, ne publie
-- et n'envoie rien. Pour l'arrêter : SELECT cron.unschedule('be-match-express-relance');
BEGIN;
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

DO $$
DECLARE target text;
BEGIN
  SELECT decrypted_secret INTO target FROM vault.decrypted_secrets WHERE name='be_match_express_url';
  IF target IS NULL OR target !~ '^https://[a-z0-9]+\.supabase\.co/functions/v1/match-express-agent$' THEN
    RAISE EXCEPTION 'Secret be_match_express_url absent ou invalide';
  END IF;
  IF target NOT LIKE 'https://kexofvitykxrjknnlyvf.%' THEN
    RAISE EXCEPTION 'Ce fichier est réservé au projet de production BE+ (utiliser la version staging ailleurs)';
  END IF;
  IF coalesce(length((SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name='be_match_express_worker')),0) < 32 THEN
    RAISE EXCEPTION 'Secret be_match_express_worker absent ou trop court (32 caractères minimum)';
  END IF;
END $$;

SELECT cron.unschedule(jobid) FROM cron.job WHERE jobname='be-match-express-relance';
SELECT cron.schedule('be-match-express-relance', '* * * * *', $job$
  SELECT net.http_post(
    url := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name='be_match_express_url'),
    headers := jsonb_build_object('content-type','application/json',
      'x-be-worker',(SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name='be_match_express_worker')),
    body := '{"action":"work"}'::jsonb,
    timeout_milliseconds := 8000)
  WHERE NOT (SELECT paused FROM be_match_express.control WHERE singleton);
$job$);
COMMIT;
