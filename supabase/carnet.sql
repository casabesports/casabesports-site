-- ================================================================
-- CARNET DE CONTACTS DE L'ADMINISTRATEUR
-- À lancer UNE fois : Supabase › SQL Editor › New query › coller › Run.
-- Le script peut être relancé sans risque.
--
-- Les personnes avec qui vous traitez directement (clubs, associations,
-- entreprises, collectivités, médias, contacts utiles…). On les ajoute
-- depuis Espace admin › Abonnés (« Ajouter aux contacts ») ou à la main
-- depuis l'onglet « Carnet de contacts ».
-- Personne d'autre que l'administrateur ne peut lire ni modifier ce carnet.
-- Nécessite supabase/administration.sql (fonction est_admin), déjà lancé.
-- ================================================================
create table if not exists public.carnet_contacts (
  id uuid primary key default gen_random_uuid(),
  -- Le compte abonné d'origine (vide pour un contact ajouté à la main).
  -- Si le compte est supprimé, la fiche reste dans le carnet.
  abonne_id uuid references auth.users (id) on delete set null,
  categorie text not null default 'utile'
    check (categorie in ('club', 'association', 'entreprise', 'collectivite', 'media', 'partenaire', 'utile')),
  nom text not null check (char_length(nom) between 1 and 120),
  structure text check (structure is null or char_length(structure) <= 160),
  fonction text check (fonction is null or char_length(fonction) <= 120),
  email text check (email is null or char_length(email) <= 200),
  telephone text check (telephone is null or char_length(telephone) <= 40),
  ville text check (ville is null or char_length(ville) <= 80),
  club text check (club is null or char_length(club) <= 80),
  notes text check (notes is null or char_length(notes) <= 4000),
  favori boolean not null default false,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
-- Un abonné n'est qu'une seule fois dans le carnet
create unique index if not exists carnet_contacts_abonne on public.carnet_contacts (abonne_id) where abonne_id is not null;
create index if not exists carnet_contacts_categorie on public.carnet_contacts (categorie);

create or replace function public.carnet_modifie_le() returns trigger
language plpgsql as $$ begin new.modifie_le := now(); return new; end $$;
drop trigger if exists carnet_contacts_modifie on public.carnet_contacts;
create trigger carnet_contacts_modifie before update on public.carnet_contacts
  for each row execute function public.carnet_modifie_le();

alter table public.carnet_contacts enable row level security;
drop policy if exists "carnet : administrateur seul" on public.carnet_contacts;
create policy "carnet : administrateur seul" on public.carnet_contacts
  for all to authenticated using (public.est_admin()) with check (public.est_admin());

revoke all on public.carnet_contacts from anon;
grant select, insert, update, delete on public.carnet_contacts to authenticated;
