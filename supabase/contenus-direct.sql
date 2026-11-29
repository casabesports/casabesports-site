-- Casa Besports : mises à jour du site EN DIRECT chez tous les visiteurs et dans l'appli installée.
-- À lancer UNE fois dans Supabase › SQL Editor › New query › coller › Run (« Success » attendu).
--
-- Sans ce fichier, tout fonctionne déjà : chaque visiteur reçoit vos publications (retouches, articles,
-- vidéos…) en moins d'une minute, et dès qu'il revient sur le site ou l'appli.
-- Avec ce fichier, la mise à jour arrive en une seconde, sans attendre, chez les personnes connectées
-- (abonnés, équipe). Les simples visiteurs restent sur la vérification à la minute.
--
-- Ce que ça fait : active le « temps réel » de Supabase sur la table des contenus publiés (site_contenu).
-- Rien n'est modifié dans vos données ; la lecture reste publique comme avant, l'écriture réservée à l'admin.

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'site_contenu'
  ) then
    alter publication supabase_realtime add table public.site_contenu;
  end if;
end $$;
