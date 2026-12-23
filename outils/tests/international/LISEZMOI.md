# Tests de la base BE+ International · Transfer Desk (Postgres local, sans Supabase)

Rejoue les règles de `supabase/international.sql` sur un Postgres 16 local avec un faux schéma `auth`
(le même que pour BE+ Network).

```sh
createdb t
psql -d t -f outils/tests/network/faux-supabase.sql
psql -d t -f supabase/ecosysteme.sql
psql -d t -f supabase/international.sql
psql -d t -f outils/tests/international/scenario.sql
```

Erreurs ATTENDUES dans la sortie (ce sont les garde-fous) : dossier refusé tant que le module est en « Projet »,
dossier refusé à un partenaire non validé, statut « actif » que l'on s'attribue ignoré, mineur sans accord parental,
transfert international d'un mineur sans exception FIFA, commission d'agent sans licence, commission sur un mineur,
frais BE+ sans validation juridique, participant non validé, lecture anonyme.
