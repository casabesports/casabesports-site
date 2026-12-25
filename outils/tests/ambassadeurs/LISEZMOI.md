# Tests de la base du programme Ambassadeur BE+ (Postgres local, sans Supabase)

```sh
createdb t
psql -d t -f outils/tests/network/faux-supabase.sql
psql -d t -c "create table public.abonnements (id bigint generated always as identity primary key, user_id uuid, email text, formule text, montant numeric(10,2)); create table public.commandes (id bigint generated always as identity primary key, user_id uuid, montant numeric(10,2), statut text default 'payee');"
psql -d t -f supabase/ambassadeurs.sql
psql -d t -f outils/tests/ambassadeurs/scenario.sql
```

Chaque ligne « ATTENDU erreur … » doit être suivie d'une erreur : c'est un garde-fou qui tient.
