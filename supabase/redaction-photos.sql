-- Casa Besports · photos de l'espace Rédaction
-- À lancer UNE fois : Supabase › SQL Editor › New query › coller tout ce fichier › Run.
-- (Après supabase/administration.sql et supabase/redaction.sql, déjà lancés.)
--
-- Permet à chaque membre de la rédaction (rédacteur, chef d'édition, correspondant de club)
-- d'envoyer ses photos (image de une, photos dans le texte, médiathèque) dans le stockage public « site »,
-- uniquement dans son propre dossier redaction/<son identifiant>/.
-- Il ne peut ni remplacer ni supprimer une photo : l'administrateur garde la main (Espace admin › Images).
-- Sans ce fichier, seul l'administrateur peut envoyer des photos.

drop policy if exists "redaction depose ses photos" on storage.objects;
create policy "redaction depose ses photos" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'site'
    and public.est_redaction()
    and (storage.foldername(name))[1] = 'redaction'
    and (storage.foldername(name))[2] = auth.uid()::text
    and lower(storage.extension(name)) in ('jpg', 'jpeg', 'png', 'webp', 'gif')
  );

drop policy if exists "redaction voit ses photos" on storage.objects;
create policy "redaction voit ses photos" on storage.objects for select to authenticated
  using (
    bucket_id = 'site'
    and (storage.foldername(name))[1] = 'redaction'
    and (storage.foldername(name))[2] = auth.uid()::text
  );
