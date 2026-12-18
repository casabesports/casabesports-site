-- ================================================================
-- FICHE DE CONTACT BE+ (bouton « Postuler » des partenaires, QR code et lien)
-- À lancer UNE fois : Supabase › SQL Editor › New query › coller › Run.
-- Le script peut être relancé sans risque. Nécessite supabase/partenaires-actions.sql (déjà lancé le 2026-12-14).
--
-- Ce que ça change
--  - « Postuler » ouvre TOUJOURS la fiche de contact BE+ (coordonnées, jours et créneaux d'appel,
--    rendez-vous en face à face ou à distance), même si le partenaire a mis un lien ou un e-mail sur ce bouton.
--    Avant ce script, seuls les boutons réglés sur « Formulaire BE+ » acceptaient une demande.
--  - La fiche arrive dans l'espace du partenaire (onglet « Mes demandes ») ; l'administrateur voit tout
--    (Messagerie + Espace partenaires › Demandes des clients). Rien d'autre ne change : mêmes tables, mêmes droits.
--  - Le QR code et le lien (/?contact=…) mènent à cette même fiche : aucune table en plus.
-- ================================================================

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
  -- « Postuler » ouvre toujours la fiche de contact BE+, même si le partenaire a mis un lien ou un e-mail sur ce bouton
  if not exists (select 1 from jsonb_array_elements(coalesce(f.actions, '[]'::jsonb)) x
                 where x->>'t' = p_action and (x->>'m' = 'formulaire' or x->>'t' = 'postuler')) then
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
         when 'rdv' then 'Fiche de contact (rendez-vous)' when 'postuler' then 'Fiche de contact (candidature)' when 'inscrire' then 'Inscription' else 'Message' end;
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
