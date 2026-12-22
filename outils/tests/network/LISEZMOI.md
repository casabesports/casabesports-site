# Tests de la base BE+ Network (Postgres local, sans Supabase)

Rejoue les règles de `supabase/network.sql` sur un Postgres 16 local avec un faux schéma `auth`.

```sh
createdb t
psql -d t -f outils/tests/network/faux-supabase.sql
psql -d t -f supabase/ecosysteme.sql
psql -d t -f supabase/network.sql
psql -d t -f outils/tests/network/scenario.sql
```

Erreurs ATTENDUES dans la sortie (ce sont les garde-fous) : fiche refusée tant que le module est en « Projet »,
lien non https refusé, mineur injoignable, recommandation sans mise en relation refusée, lecture anonyme refusée.
