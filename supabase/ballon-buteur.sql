-- ================================================================
-- LE BALLON DU BUTEUR : le jeu gratuit pendant Le Direct BE+
--   • à chaque but, la question « Qui a marqué ? » s'affiche dans le direct (60 à 180 secondes)
--   • une réponse par compte et par question (un compte GRATUIT suffit : jamais d'abonnement obligatoire)
--   • la régie tire au sort un gagnant parmi les bonnes réponses ; il repart avec le ballon (offert par un partenaire)
--
-- À lancer APRÈS supabase/direct.sql.
-- À lancer UNE fois : Supabase › SQL Editor › New query › coller tout le fichier › Run (« Success » attendu).
-- Le script peut être relancé sans risque. Guide : docs/DIRECT.md, partie « Le Ballon du buteur ».
--
-- Règles :
--   • Répondre : membres connectés seulement, tant que la question est ouverte (contrôlé ici, à l'heure du serveur).
--   • Personne ne voit les réponses des autres. Le public ne voit que le nombre de participants.
--   • Le tirage est fait ici, côté serveur, au hasard parmi les bonnes réponses. Une personne gagne au plus un ballon par match.
--   • Le contact (e-mail) du gagnant n'est visible que par la régie (administrateur et équipe autorisée).
-- ================================================================

-- ========== 1. Les tables ==========
alter table public.directs add column if not exists ballon jsonb not null default '{}'::jsonb;

create table if not exists public.directs_ballon_reponses (
  direct_id uuid not null references public.directs (id) on delete cascade,
  question text not null,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  choix int not null check (choix between 0 and 5),
  cree_le timestamptz not null default now(),
  primary key (direct_id, question, user_id)
);

create table if not exists public.directs_ballon_gagnants (
  id bigint generated always as identity primary key,
  direct_id uuid not null references public.directs (id) on delete cascade,
  question text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  pseudo text,
  minute text,
  joueur text,
  lot text,
  partenaire text,
  remis boolean not null default false,
  cree_le timestamptz not null default now(),
  unique (direct_id, question)
);

-- ========== 2. Les droits (RLS) ==========
alter table public.directs_ballon_reponses enable row level security;
alter table public.directs_ballon_gagnants enable row level security;

-- Chacun ne voit que sa propre réponse (la régie voit tout). On répond seulement par ballon_repondre().
drop policy if exists "ballon reponses lues" on public.directs_ballon_reponses;
create policy "ballon reponses lues" on public.directs_ballon_reponses for select to authenticated using (user_id = auth.uid() or public.direct_admin());

-- Le gagnant voit sa ligne (pour le « C'est vous ! »), la régie voit tout.
drop policy if exists "ballon gagnants lus" on public.directs_ballon_gagnants;
create policy "ballon gagnants lus" on public.directs_ballon_gagnants for select to authenticated using (user_id = auth.uid() or public.direct_admin());

-- ========== 3. Les actions ==========
-- Répondre à la question en cours (une seule fois)
create or replace function public.ballon_repondre(d uuid, q text, c int) returns void
language plpgsql security definer set search_path = public as $$
declare b jsonb; fin timestamptz;
begin
  if auth.uid() is null then raise exception 'Connectez-vous (compte gratuit) pour participer'; end if;
  select ballon into b from public.directs where id = d and publie;
  if b is null or coalesce((b ->> 'actif')::boolean, false) is false or b -> 'q' is null or jsonb_typeof(b -> 'q') <> 'object'
     or b -> 'q' ->> 'id' is distinct from q or coalesce((b -> 'q' ->> 'ouvert')::boolean, false) is false or coalesce((b -> 'q' ->> 'tire')::boolean, false) then
    raise exception 'Cette question est terminée';
  end if;
  fin := nullif(b -> 'q' ->> 'fin', '')::timestamptz;
  if fin is not null and now() > fin + interval '5 seconds' then raise exception 'Temps écoulé pour cette question'; end if;
  if c < 0 or c >= jsonb_array_length(coalesce(b -> 'q' -> 'options', '[]'::jsonb)) then raise exception 'Choix inconnu'; end if;
  insert into public.directs_ballon_reponses (direct_id, question, user_id, choix) values (d, q, auth.uid(), c)
  on conflict (direct_id, question, user_id) do nothing;
  if not found then raise exception 'Vous avez déjà répondu à cette question'; end if;
end $$;
grant execute on function public.ballon_repondre(uuid, text, int) to authenticated;

-- Nombre de participants (le nombre de bonnes réponses : régie seulement)
create or replace function public.ballon_participants(d uuid, q text)
returns table (tous bigint, bons bigint)
language plpgsql stable security definer set search_path = public as $$
declare bonne int;
begin
  if not public.direct_visible(d) then return; end if;
  select (ballon -> 'q' ->> 'bonne')::int into bonne from public.directs where id = d and ballon -> 'q' ->> 'id' = q;
  return query select count(*),
    case when public.direct_admin() then count(*) filter (where r.choix = bonne) else null end
  from public.directs_ballon_reponses r where r.direct_id = d and r.question = q;
end $$;
grant execute on function public.ballon_participants(uuid, text) to anon, authenticated;

-- Le tirage au sort (régie) : un gagnant au hasard parmi les bonnes réponses
create or replace function public.ballon_tirer(d uuid, q text)
returns table (pseudo text, email text, reponses bigint, bonnes bigint)
language plpgsql security definer set search_path = public, auth as $$
declare b jsonb; bonne int; u uuid; p text; nb bigint; nbon bigint; part text; fin timestamptz;
begin
  if not public.direct_admin() then raise exception 'Réservé à la régie du direct'; end if;
  select ballon into b from public.directs where id = d for update;
  if b is null or b -> 'q' ->> 'id' is distinct from q then raise exception 'Question introuvable'; end if;
  if coalesce((b -> 'q' ->> 'tire')::boolean, false) or exists (select 1 from public.directs_ballon_gagnants g where g.direct_id = d and g.question = q) then
    raise exception 'Le tirage de cette question est déjà fait';
  end if;
  fin := nullif(b -> 'q' ->> 'fin', '')::timestamptz;
  if coalesce((b -> 'q' ->> 'ouvert')::boolean, false) and fin is not null and now() < fin then raise exception 'Attendez la fin du temps pour tirer au sort'; end if;
  bonne := (b -> 'q' ->> 'bonne')::int;
  select count(*), count(*) filter (where r.choix = bonne) into nb, nbon from public.directs_ballon_reponses r where r.direct_id = d and r.question = q;
  select r.user_id into u from public.directs_ballon_reponses r
   where r.direct_id = d and r.question = q and r.choix = bonne
     and not exists (select 1 from public.directs_ballon_gagnants g where g.direct_id = d and g.user_id = r.user_id)
   order by random() limit 1;
  b := jsonb_set(b, '{q,ouvert}', 'false'::jsonb);
  b := jsonb_set(b, '{q,tire}', 'true'::jsonb);
  if u is null then
    b := jsonb_set(b, '{q,gagnant}', 'null'::jsonb);
    update public.directs set ballon = b where id = d;
    return query select null::text, null::text, nb, nbon;
    return;
  end if;
  -- Nom affiché : pseudo de la messagerie, sinon prénom + initiale du nom
  if to_regclass('public.discussions_profils') is not null then
    execute 'select pseudo from public.discussions_profils where user_id = $1' into p using u;
  end if;
  if p is null then
    select nullif(trim(split_part(coalesce(x.raw_user_meta_data ->> 'name', ''), ' ', 1) || ' ' ||
                       coalesce(nullif(left(split_part(coalesce(x.raw_user_meta_data ->> 'name', ''), ' ', 2), 1), '') || '.', '')), '')
      into p from auth.users x where x.id = u;
  end if;
  p := left(coalesce(p, 'Un supporter'), 30);
  select c ->> 'nom' into part from jsonb_array_elements(coalesce((select pubs -> 'campagnes' from public.directs where id = d), '[]'::jsonb)) c
   where c ->> 'id' = b ->> 'partenaire' limit 1;
  insert into public.directs_ballon_gagnants (direct_id, question, user_id, pseudo, minute, joueur, lot, partenaire)
  values (d, q, u, p, b -> 'q' ->> 'minute', b -> 'q' -> 'options' ->> bonne, b ->> 'lot', part);
  b := jsonb_set(b, '{q,gagnant}', to_jsonb(p));
  b := jsonb_set(b, '{gagnants}', coalesce(b -> 'gagnants', '[]'::jsonb) ||
         jsonb_build_array(jsonb_build_object('q', q, 'pseudo', p, 'minute', b -> 'q' ->> 'minute', 'joueur', b -> 'q' -> 'options' ->> bonne)));
  update public.directs set ballon = b where id = d;
  return query select p, (select x.email::text from auth.users x where x.id = u), nb, nbon;
end $$;
grant execute on function public.ballon_tirer(uuid, text) to authenticated;

-- La liste des gagnants d'un match, avec leur e-mail (régie seulement)
create or replace function public.ballon_gagnants(d uuid)
returns table (id bigint, pseudo text, email text, minute text, joueur text, lot text, partenaire text, remis boolean, cree_le timestamptz)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.direct_admin() then raise exception 'Réservé à la régie du direct'; end if;
  return query select g.id, g.pseudo, x.email::text, g.minute, g.joueur, g.lot, g.partenaire, g.remis, g.cree_le
    from public.directs_ballon_gagnants g left join auth.users x on x.id = g.user_id
    where g.direct_id = d order by g.id;
end $$;
grant execute on function public.ballon_gagnants(uuid) to authenticated;

-- Marquer un ballon comme remis (régie)
create or replace function public.ballon_remis(g bigint, r boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.direct_admin() then raise exception 'Réservé à la régie du direct'; end if;
  update public.directs_ballon_gagnants set remis = coalesce(r, true) where id = g;
end $$;
grant execute on function public.ballon_remis(bigint, boolean) to authenticated;
