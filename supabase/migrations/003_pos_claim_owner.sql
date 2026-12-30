-- Le API di Supabase rifiutano gli UPDATE senza WHERE (safeupdate).
create or replace function public.pos_claim_owner(code text) returns boolean language plpgsql security definer set search_path = '' as $$
declare h bytea; n int;
begin
  if auth.uid() is null then return false; end if;
  if exists (select 1 from pos_private.owner) then return public.is_owner(); end if;
  select code_hash, tries into h, n from pos_private.setup where one for update;
  if h is null or n >= 20 then return false; end if;
  if h <> sha256(convert_to(upper(regexp_replace(coalesce(code, ''), '[^0-9A-Za-z]', '', 'g')), 'UTF8')) then
    update pos_private.setup set tries = tries + 1 where one; return false;
  end if;
  insert into pos_private.owner (user_id) values (auth.uid());
  update pos_private.setup set tries = 20 where one;
  return true;
end $$;
