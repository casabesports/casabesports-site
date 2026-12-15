-- ================================================================
-- BOUTONS D'ACTION DES PARTENAIRES (Commander, Réserver, Appeler, Demander un devis, Postuler, Prendre rendez-vous…)
-- À lancer UNE fois : Supabase › SQL Editor › New query › coller › Run.
-- Le script peut être relancé sans risque.
-- Nécessite supabase/espace-partenaires.sql (déjà lancé avant celui-ci).
-- supabase/bilans-partenaires.sql est facultatif : s'il a été lancé, les clics des boutons comptent aussi dans le bilan du mois.
--
-- Comment ça marche
--  1. Sur chaque fiche (produit, offre, carte cadeau, événement), le partenaire ajoute jusqu'à 3 boutons.
--     Chaque bouton mène soit vers un lien internet, un téléphone, un e-mail, WhatsApp ou une adresse (itinéraire),
--     soit vers un « Formulaire BE+ » : l'abonné remplit une courte demande sur le site.
--  2. Les boutons font partie de la fiche : ils sont relus par l'administrateur avant publication,
--     et toute modification d'une fiche en ligne la renvoie « à valider ».
--  3. Les demandes envoyées par formulaire arrivent dans l'espace du partenaire (onglet « Mes demandes »)
--     et une copie arrive dans la Messagerie de l'administrateur.
--
-- Qui voit quoi (vérifié par Supabase) :
--  - une demande n'est lisible QUE par le partenaire concerné et par l'administrateur ;
--  - les visiteurs peuvent seulement envoyer une demande, jamais lire celles des autres.
-- ================================================================

-- ---------- 1. Les boutons sur les fiches ----------
-- Vérifie la liste des boutons : 3 au plus, types et modes connus, liens en https.
create or replace function public.placement_actions_ok(a jsonb) returns boolean
language sql immutable as $$
  select a is null or (
    jsonb_typeof(a) = 'array' and jsonb_array_length(a) <= 3 and not exists (
      select 1 from jsonb_array_elements(a) x
      where jsonb_typeof(x) <> 'object'
         or coalesce(x->>'t', '') not in ('commander', 'reserver', 'appeler', 'devis', 'rdv', 'postuler', 'ecrire', 'whatsapp', 'itineraire', 'inscrire', 'acheter')
         or coalesce(x->>'m', '') not in ('lien', 'tel', 'email', 'formulaire', 'whatsapp', 'adresse')
         or char_length(coalesce(x->>'v', '')) > 600
         or char_length(coalesce(x->>'l', '')) > 40
         or (x->>'m' = 'lien' and coalesce(x->>'v', '') !~* '^https://')
         or (x->>'m' <> 'formulaire' and coalesce(x->>'v', '') = '')
    )
  );
$$;

alter table public.partenaires_placements add column if not exists actions jsonb;
-- activité du partenaire (commerce, restauration, artisan, industrie, services…) : sert à proposer les bons boutons
alter table public.partenaires_placements add column if not exists activite text;
alter table public.partenaires_placements drop constraint if exists partenaires_placements_actions_ok;
alter table public.partenaires_placements add constraint partenaires_placements_actions_ok check (public.placement_actions_ok(actions));
alter table public.partenaires_placements drop constraint if exists partenaires_placements_activite_ok;
alter table public.partenaires_placements add constraint partenaires_placements_activite_ok check (activite is null or activite ~ '^[a-z-]{1,30}$');

-- Le garde-fou de espace-partenaires.sql, complété : changer un bouton d'une fiche en ligne la renvoie « à valider »
create or replace function public.partenaires_placements_garde() returns trigger
language plpgsql security definer set search_path = public as $$
declare admin boolean := public.est_admin() or auth.uid() is null; mien text := public.mon_partenaire();
begin
  new.modifie_le := now();
  if not admin then
    if mien is null then raise exception 'Réservé aux comptes partenaires'; end if;
    new.partenaire_id := mien;
    if tg_op = 'INSERT' then
      new.cree_par := auth.uid(); new.vues := 0; new.clics := 0; new.note_admin := null; new.valide_le := null;
    else
      if old.partenaire_id <> mien then raise exception 'Fiche d''un autre partenaire'; end if;
      new.cree_par := old.cree_par; new.vues := old.vues; new.clics := old.clics;
      new.note_admin := old.note_admin; new.valide_le := old.valide_le; new.cree_le := old.cree_le;
    end if;
    -- Un partenaire ne publie jamais lui-même : une fiche publiée qu'il modifie repasse « à valider »
    if new.statut = 'publie' then
      if tg_op = 'UPDATE' and old.statut = 'publie' and new.statut = 'publie'
         and (new.titre, coalesce(new.texte, ''), coalesce(new.image, ''), coalesce(new.prix, ''), coalesce(new.avantage, ''), coalesce(new.lien, ''), new.type,
              coalesce(new.valeur_euros, -1), coalesce(new.points, -1), coalesce(new.debut, '1900-01-01'), coalesce(new.fin, '1900-01-01'),
              coalesce(new.actions, '[]'::jsonb), coalesce(new.activite, ''))
          is not distinct from
             (old.titre, coalesce(old.texte, ''), coalesce(old.image, ''), coalesce(old.prix, ''), coalesce(old.avantage, ''), coalesce(old.lien, ''), old.type,
              coalesce(old.valeur_euros, -1), coalesce(old.points, -1), coalesce(old.debut, '1900-01-01'), coalesce(old.fin, '1900-01-01'),
              coalesce(old.actions, '[]'::jsonb), coalesce(old.activite, '')) then
        null; -- rien n'a changé : reste publiée
      else
        new.statut := 'a_valider';
      end if;
    end if;
    if new.statut = 'refuse' then new.statut := 'brouillon'; end if;
    if new.statut = 'a_valider' and (tg_op = 'INSERT' or old.statut <> 'a_valider' or new.statut is distinct from old.statut) then new.envoye_le := now(); end if;
  else
    if new.statut = 'publie' and (tg_op = 'INSERT' or old.statut <> 'publie') then new.valide_le := now(); end if;
  end if;
  return new;
end $$;

-- Les fiches en ligne, avec leurs boutons (la liste des colonnes change : on recrée la fonction)
drop function if exists public.placements_en_ligne();
create function public.placements_en_ligne()
returns table (id uuid, partenaire_id text, type text, titre text, texte text, image text, prix text, avantage text, lien text,
               valeur_euros numeric, points integer, debut date, fin date, valide_le timestamptz, actions jsonb, activite text)
language sql stable security definer set search_path = public as $$
  select p.id, p.partenaire_id, p.type, p.titre, p.texte, p.image, p.prix, p.avantage, p.lien, p.valeur_euros, p.points, p.debut, p.fin, p.valide_le, p.actions, p.activite
  from public.partenaires_placements p
  where p.statut = 'publie'
    and (p.debut is null or p.debut <= (now() at time zone 'Europe/Paris')::date)
    and (p.fin is null or p.fin >= (now() at time zone 'Europe/Paris')::date)
  order by p.valide_le desc nulls last
  limit 300;
$$;
revoke all on function public.placements_en_ligne() from public;
grant execute on function public.placements_en_ligne() to anon, authenticated;

-- ---------- 2. Les demandes reçues par formulaire ----------
create table if not exists public.partenaires_demandes (
  id uuid primary key default gen_random_uuid(),
  partenaire_id text not null check (partenaire_id ~ '^[a-z0-9][a-z0-9-]{0,60}$'),
  placement_id uuid references public.partenaires_placements (id) on delete set null,
  fiche text check (fiche is null or char_length(fiche) <= 120),       -- titre de la fiche au moment de la demande
  action text not null check (action in ('commander', 'reserver', 'appeler', 'devis', 'rdv', 'postuler', 'ecrire', 'whatsapp', 'itineraire', 'inscrire', 'acheter')),
  nom text not null check (char_length(nom) between 1 and 120),
  telephone text check (telephone is null or char_length(telephone) <= 40),
  email text check (email is null or char_length(email) <= 200),
  message text check (message is null or char_length(message) <= 3000),
  details jsonb check (details is null or (jsonb_typeof(details) = 'object' and char_length(details::text) <= 2000)),
  user_id uuid references auth.users (id) on delete set null,          -- compte BE+ de la personne, si connectée
  abonne boolean not null default false,
  statut text not null default 'nouvelle' check (statut in ('nouvelle', 'traitee')),
  recu_le timestamptz not null default now(),
  traite_le timestamptz,
  check (telephone is not null or email is not null)
);
create index if not exists partenaires_demandes_partenaire on public.partenaires_demandes (partenaire_id, recu_le desc);

alter table public.partenaires_demandes enable row level security;
drop policy if exists "demandes partenaires : admin" on public.partenaires_demandes;
create policy "demandes partenaires : admin" on public.partenaires_demandes
  for all to authenticated using (public.est_admin()) with check (public.est_admin());
drop policy if exists "demandes partenaires : le partenaire lit les siennes" on public.partenaires_demandes;
create policy "demandes partenaires : le partenaire lit les siennes" on public.partenaires_demandes
  for select to authenticated using (partenaire_id = public.mon_partenaire());
drop policy if exists "demandes partenaires : le partenaire les classe" on public.partenaires_demandes;
create policy "demandes partenaires : le partenaire les classe" on public.partenaires_demandes
  for update to authenticated using (partenaire_id = public.mon_partenaire()) with check (partenaire_id = public.mon_partenaire());
revoke all on public.partenaires_demandes from anon, authenticated;
grant select, delete on public.partenaires_demandes to authenticated;
-- le partenaire ne peut changer QUE le statut (nouvelle / traitée)
grant update (statut, traite_le) on public.partenaires_demandes to authenticated;
grant insert on public.partenaires_demandes to authenticated; -- l'administrateur seulement (règle « admin » ci-dessus)

-- Envoi d'une demande par un visiteur (connecté ou non). Vérifie que la fiche est en ligne
-- et qu'elle a bien un bouton « Formulaire BE+ » de ce type.
create or replace function public.partenaire_demande(p_placement uuid, p_action text, p_nom text, p_telephone text, p_email text, p_message text, p_details jsonb default null)
returns uuid
language plpgsql security definer set search_path = public as $$
declare f record; nid uuid; tel text := nullif(trim(coalesce(p_telephone, '')), ''); mel text := nullif(lower(trim(coalesce(p_email, ''))), '');
        nm text := nullif(trim(coalesce(p_nom, '')), ''); lib text; ab boolean := false;
begin
  select * into f from public.partenaires_placements p
   where p.id = p_placement and p.statut = 'publie'
     and (p.debut is null or p.debut <= (now() at time zone 'Europe/Paris')::date)
     and (p.fin is null or p.fin >= (now() at time zone 'Europe/Paris')::date);
  if not found then raise exception 'Cette fiche n''est plus en ligne'; end if;
  if not exists (select 1 from jsonb_array_elements(coalesce(f.actions, '[]'::jsonb)) x where x->>'t' = p_action and x->>'m' = 'formulaire') then
    raise exception 'Ce bouton n''accepte pas de demande';
  end if;
  if nm is null then raise exception 'Indiquez votre nom'; end if;
  if tel is null and mel is null then raise exception 'Indiquez un téléphone ou un e-mail'; end if;
  if mel is not null and mel !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Adresse e-mail incorrecte'; end if;
  if tel is not null and tel !~ '^[0-9 +().-]{6,40}$' then raise exception 'Numéro de téléphone incorrect'; end if;
  -- garde-fou : une même personne n'envoie pas 2 demandes à la même fiche en moins de 2 minutes, ni plus de 30 par heure au total
  if exists (select 1 from public.partenaires_demandes d where d.placement_id = p_placement and d.recu_le > now() - interval '2 minutes'
              and (d.email = mel or d.telephone = tel)) then
    raise exception 'Votre demande est déjà partie : le partenaire vous répond rapidement';
  end if;
  if (select count(*) from public.partenaires_demandes d where d.partenaire_id = f.partenaire_id and d.recu_le > now() - interval '1 hour') >= 30 then
    raise exception 'Trop de demandes en ce moment : réessayez dans un moment';
  end if;
  if auth.uid() is not null then
    begin
      select exists (select 1 from public.abonnements a where a.user_id = auth.uid() and a.statut in ('active', 'trialing')) into ab;
    exception when others then ab := false;
    end;
  end if;
  insert into public.partenaires_demandes (partenaire_id, placement_id, fiche, action, nom, telephone, email, message, details, user_id, abonne)
  values (f.partenaire_id, f.id, left(f.titre, 120), p_action, left(nm, 120), left(tel, 40), left(mel, 200),
          nullif(left(trim(coalesce(p_message, '')), 3000), ''),
          case when p_details is not null and jsonb_typeof(p_details) = 'object' and char_length(p_details::text) <= 2000 then p_details else null end,
          auth.uid(), coalesce(ab, false))
  returning id into nid;
  -- compteur du bilan du mois (si supabase/bilans-partenaires.sql a été lancé)
  begin
    perform public.partenaire_compter(f.partenaire_id, 'demande', p_action);
  exception when others then null;
  end;
  -- copie dans la Messagerie de l'administrateur
  lib := case p_action when 'commander' then 'Commande' when 'reserver' then 'Réservation' when 'devis' then 'Demande de devis'
         when 'rdv' then 'Demande de rendez-vous' when 'postuler' then 'Candidature' when 'inscrire' then 'Inscription' else 'Message' end;
  begin
    insert into public.messages (source, nom, email, telephone, profil, sujet, message, page)
    values ('partenaire-demande', left(nm, 120), mel, tel, 'Demande pour ' || f.partenaire_id,
            lib || ' pour ' || f.partenaire_id || ' : ' || left(f.titre, 120),
            coalesce(nullif(left(trim(coalesce(p_message, '')), 3000), ''), '(sans message)')
              || case when p_details is not null then E'\n' || p_details::text else '' end
              || E'\nLe partenaire la voit dans son espace (Mes demandes).', '#/admin');
  exception when others then null;
  end;
  return nid;
end $$;
revoke all on function public.partenaire_demande(uuid, text, text, text, text, text, jsonb) from public;
grant execute on function public.partenaire_demande(uuid, text, text, text, text, text, jsonb) to anon, authenticated;

-- ---------- 3. Bilan du mois : clics des boutons et demandes reçues ----------
-- action = clic sur un bouton (source = commander, reserver…) · demande = formulaire envoyé
do $$
begin
  if to_regclass('public.partenaires_stats') is not null then
    alter table public.partenaires_stats drop constraint if exists partenaires_stats_quoi_check;
    alter table public.partenaires_stats add constraint partenaires_stats_quoi_check
      check (quoi in ('vue', 'fiche', 'site', 'appli', 'tel', 'itineraire', 'email', 'offre', 'offre-clic', 'presente', 'encart', 'action', 'demande'));
    execute $f$
      create or replace function public.partenaire_compter(p_pid text, p_quoi text, p_source text default '') returns void
      language plpgsql security definer set search_path = public as $b$
      declare src text := coalesce(nullif(trim(p_source), ''), '');
      begin
        if p_pid is null or p_pid !~ '^[a-z0-9][a-z0-9-]{0,60}$' then return; end if;
        if p_quoi not in ('vue', 'fiche', 'site', 'appli', 'tel', 'itineraire', 'email', 'offre', 'offre-clic', 'presente', 'encart', 'action', 'demande') then return; end if;
        if src !~ '^[a-z0-9:_-]{0,80}$' then src := ''; end if;
        insert into public.partenaires_stats (partenaire_id, jour, quoi, source, n)
        values (p_pid, (now() at time zone 'Europe/Paris')::date, p_quoi, src, 1)
        on conflict (partenaire_id, jour, quoi, source)
        do update set n = least(public.partenaires_stats.n + 1, 20000);
      end $b$;
    $f$;
    revoke all on function public.partenaire_compter(text, text, text) from public;
    grant execute on function public.partenaire_compter(text, text, text) to anon, authenticated;
  end if;
end $$;
