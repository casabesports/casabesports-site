-- PRODUCTION BE+ · Match Express. Schéma privé be_match_express SEUL : aucune table existante modifiée,
-- aucun déclencheur, aucune publication, aucune notification. Lisible seulement par le serveur (service_role).
-- La file démarre EN PAUSE. Même contenu que match-express-staging.sql (tests : outils/tests/match-express).
BEGIN;
CREATE SCHEMA IF NOT EXISTS be_match_express;
REVOKE ALL ON SCHEMA be_match_express FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA be_match_express TO service_role;
CREATE TABLE IF NOT EXISTS be_match_express.control (
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 paused boolean NOT NULL DEFAULT true
);
INSERT INTO be_match_express.control(singleton) VALUES(true) ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS be_match_express.jobs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 owner_id uuid NOT NULL,
 fingerprint text NOT NULL CHECK (fingerprint ~ '^[0-9a-f]{64}$'),
 input jsonb NOT NULL CHECK (jsonb_typeof(input) = 'object' AND octet_length(input::text) < 24576),
 state text NOT NULL DEFAULT 'queued' CHECK (state IN ('queued','running','review','blocked','error')),
 result jsonb,
 lease uuid,
 lease_until timestamptz,
 attempts integer NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 3),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(owner_id,fingerprint)
);
ALTER TABLE be_match_express.control ENABLE ROW LEVEL SECURITY;
ALTER TABLE be_match_express.jobs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA be_match_express FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA be_match_express TO service_role;
CREATE INDEX IF NOT EXISTS jobs_state_started ON be_match_express.jobs(state,created_at);

CREATE OR REPLACE FUNCTION public.be_match_express_queue(cmd text, args jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog AS $$
DECLARE
  job be_match_express.jobs%ROWTYPE;
  owner_id_param uuid := (args->>'owner')::uuid;
  job_id uuid := (args->>'id')::uuid;
  lease_id uuid := (args->>'lease')::uuid;
  is_paused boolean;
  outcome text;
  payload jsonb;
  twin uuid;
BEGIN
  IF cmd = 'mode' THEN
    SELECT paused INTO STRICT is_paused FROM be_match_express.control WHERE singleton;
    RETURN jsonb_build_object('paused',is_paused);
  ELSIF cmd = 'status' THEN
    SELECT * INTO job FROM be_match_express.jobs WHERE id=job_id AND owner_id=owner_id_param;
    RETURN CASE WHEN FOUND THEN to_jsonb(job) ELSE null END;
  ELSIF cmd = 'list' THEN
    RETURN coalesce((
      SELECT jsonb_agg(to_jsonb(j) ORDER BY created_at DESC)
      FROM (SELECT * FROM be_match_express.jobs WHERE owner_id=owner_id_param ORDER BY created_at DESC LIMIT 50) j
    ),'[]'::jsonb);
  END IF;

  -- Serialize state changes at the switch; short SQL transactions only.
  SELECT paused INTO STRICT is_paused FROM be_match_express.control WHERE singleton FOR UPDATE;
  IF cmd = 'pause' THEN
    IF owner_id_param IS NULL OR jsonb_typeof(args->'paused') IS DISTINCT FROM 'boolean' THEN RAISE EXCEPTION 'Pause invalide'; END IF;
    UPDATE be_match_express.control SET paused=(args->>'paused')::boolean WHERE singleton;
    RETURN jsonb_build_object('paused',(args->>'paused')::boolean);
  ELSIF cmd = 'enqueue' THEN
    IF is_paused THEN RETURN null; END IF;
    SELECT * INTO job FROM be_match_express.jobs WHERE owner_id=owner_id_param AND fingerprint=args->>'fingerprint';
    IF FOUND THEN RETURN to_jsonb(job); END IF;
    IF (SELECT count(*) FROM be_match_express.jobs WHERE state IN ('queued','running')) >= 250 THEN RETURN null; END IF;
    INSERT INTO be_match_express.jobs(owner_id,fingerprint,input)
      VALUES(owner_id_param,args->>'fingerprint',args->'input') RETURNING * INTO job;
    RETURN to_jsonb(job);
  ELSIF cmd = 'claim' THEN
    IF is_paused THEN RETURN null; END IF;
    IF lease_id IS NULL THEN RAISE EXCEPTION 'Lease requis'; END IF;
    UPDATE be_match_express.jobs SET state='error',lease=NULL,lease_until=NULL,updated_at=now()
      WHERE state='running' AND lease_until < now() AND attempts >= 3;
    WITH candidate AS (
      SELECT id FROM be_match_express.jobs
      WHERE (state='queued' OR (state='running' AND lease_until < now())) AND attempts < 3
        AND NOT (coalesce(args->'skip','[]'::jsonb) ? id::text)
      ORDER BY created_at FOR UPDATE SKIP LOCKED LIMIT 1
    )
    UPDATE be_match_express.jobs j SET state='running',attempts=j.attempts+1,lease=lease_id,lease_until=now()+interval '2 minutes',updated_at=now()
      FROM candidate c WHERE j.id=c.id RETURNING j.* INTO job;
    RETURN CASE WHEN FOUND THEN to_jsonb(job) ELSE null END;
  ELSIF cmd = 'finish' OR cmd = 'fail' THEN
    SELECT * INTO job FROM be_match_express.jobs
      WHERE id=job_id AND state='running' AND lease=lease_id AND lease_until >= now() FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Lease obsolète'; END IF;
    IF is_paused THEN
      UPDATE be_match_express.jobs SET state='queued',lease=NULL,lease_until=NULL,attempts=greatest(0,attempts-1),updated_at=now() WHERE id=job_id;
      RETURN jsonb_build_object('state','queued');
    END IF;
    IF cmd = 'finish' THEN
      outcome=args#>>'{result,kind}';
      IF outcome IS NULL OR outcome NOT IN ('review','blocked') OR octet_length((args->'result')::text) >= 24576 THEN RAISE EXCEPTION 'Brouillon invalide'; END IF;
      payload := args->'result';
      -- One private draft per match: a later file with other notes or a corrected score is held for the owner.
      IF outcome = 'review' THEN
        SELECT id INTO twin FROM be_match_express.jobs
          WHERE owner_id=job.owner_id AND id<>job_id AND state='review'
            AND result->>'matchKey' IS NOT NULL AND result->>'matchKey' = payload->>'matchKey'
          ORDER BY created_at LIMIT 1;
        IF FOUND THEN
          outcome := 'blocked';
          payload := payload || jsonb_build_object('kind','blocked','draft',null,'duplicateOf',twin,'label',payload#>>'{draft,title}',
            'reasons', coalesce(payload->'reasons','[]'::jsonb) || to_jsonb('Doublon : un brouillon existe déjà pour ce match. Corrige-le dans Rédaction plutôt que d’en créer un second.'::text));
        END IF;
      END IF;
      UPDATE be_match_express.jobs SET state=outcome,result=payload,lease=NULL,lease_until=NULL,updated_at=now() WHERE id=job_id;
    ELSE
      outcome=CASE WHEN job.attempts >= 3 THEN 'error' ELSE 'queued' END;
      UPDATE be_match_express.jobs SET state=outcome,lease=NULL,lease_until=NULL,updated_at=now() WHERE id=job_id;
    END IF;
    RETURN jsonb_build_object('state',outcome);
  END IF;
  RAISE EXCEPTION 'Commande invalide';
END;
$$;
REVOKE ALL ON FUNCTION public.be_match_express_queue(text,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.be_match_express_queue(text,jsonb) TO service_role;
COMMIT;
