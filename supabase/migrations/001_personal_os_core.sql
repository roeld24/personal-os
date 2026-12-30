create extension if not exists pg_net;
create extension if not exists pg_cron;

-- proprietario unico: chi reclama con il codice di configurazione
create schema if not exists pos_private;
revoke all on schema pos_private from public, anon, authenticated;
create table pos_private.owner (one boolean primary key default true check (one), user_id uuid not null references auth.users(id) on delete cascade, claimed_at timestamptz not null default now());
create table pos_private.setup (one boolean primary key default true check (one), code_hash bytea not null, tries int not null default 0);

create or replace function public.is_owner() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from pos_private.owner o where o.user_id = (select auth.uid())) $$;
revoke all on function public.is_owner() from public, anon;
grant execute on function public.is_owner() to authenticated, service_role;

create or replace function public.pos_claim_owner(code text) returns boolean language plpgsql security definer set search_path = '' as $$
declare h bytea; n int;
begin
  if auth.uid() is null then return false; end if;
  if exists (select 1 from pos_private.owner) then return public.is_owner(); end if;
  select code_hash, tries into h, n from pos_private.setup for update;
  if h is null or n >= 20 then return false; end if;
  if h <> sha256(convert_to(upper(regexp_replace(coalesce(code, ''), '[^0-9A-Za-z]', '', 'g')), 'UTF8')) then
    update pos_private.setup set tries = tries + 1; return false;
  end if;
  insert into pos_private.owner (user_id) values (auth.uid());
  update pos_private.setup set tries = 20;
  return true;
end $$;
revoke all on function public.pos_claim_owner(text) from public, anon;
grant execute on function public.pos_claim_owner(text) to authenticated;

-- un solo account: dopo il proprietario non si iscrive più nessuno
create or replace function pos_private.no_more_signups() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from pos_private.owner) then raise exception 'signups closed'; end if;
  return new;
end $$;
create trigger pos_no_more_signups before insert on auth.users for each row execute function pos_private.no_more_signups();

-- documenti: le righe eliminate restano come segnaposto vuoto, per la sincronizzazione
create table public.docs (
  col text not null check (col ~ '^[a-z]{1,30}$'),
  id text not null check (length(id) between 1 and 200),
  data jsonb not null default '{}' check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 500000),
  deleted boolean not null default false,
  updated_at timestamptz not null default clock_timestamp(),
  primary key (col, id));
create index docs_updated_at on public.docs (updated_at);
create or replace function pos_private.touch() returns trigger language plpgsql set search_path = '' as $$ begin new.updated_at = clock_timestamp(); return new; end $$;
create trigger docs_touch before insert or update on public.docs for each row execute function pos_private.touch();
alter table public.docs enable row level security;
revoke all on public.docs from anon, authenticated;
grant select, insert, update on public.docs to authenticated;
grant all on public.docs to service_role;
create policy docs_select on public.docs for select to authenticated using ((select public.is_owner()));
create policy docs_insert on public.docs for insert to authenticated with check ((select public.is_owner()));
create policy docs_update on public.docs for update to authenticated using ((select public.is_owner())) with check ((select public.is_owner()));

-- unione profonda: gli oggetti si fondono, il resto si sostituisce
create or replace function public.pos_merge(a jsonb, b jsonb) returns jsonb language plpgsql immutable set search_path = '' as $$
declare k text; v jsonb; r jsonb := coalesce(a, '{}');
begin
  for k, v in select * from jsonb_each(b) loop
    if jsonb_typeof(v) = 'object' then
      r := jsonb_set(r, array[k], public.pos_merge(case when jsonb_typeof(r -> k) = 'object' then r -> k else '{}' end, v), true);
    else r := jsonb_set(r, array[k], v, true); end if;
  end loop;
  return r;
end $$;
revoke all on function public.pos_merge(jsonb, jsonb) from public, anon;
grant execute on function public.pos_merge(jsonb, jsonb) to authenticated, service_role;

create or replace function public.pos_save(p_col text, p_id text, p_data jsonb, p_replace boolean default false) returns public.docs language sql security invoker set search_path = '' as $$
  insert into public.docs as d (col, id, data) values (p_col, p_id, p_data)
  on conflict (col, id) do update set deleted = false,
    data = case when p_replace or d.deleted then excluded.data else public.pos_merge(d.data, excluded.data) end
  returning d.* $$;
revoke all on function public.pos_save(text, text, jsonb, boolean) from public, anon;
grant execute on function public.pos_save(text, text, jsonb, boolean) to authenticated, service_role;

-- news: il cron chiama la funzione con un segreto generato qui e tenuto nel Vault
select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'pos_cron_secret');
create or replace function public.pos_check_cron(secret text) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from vault.decrypted_secrets s where s.name = 'pos_cron_secret' and s.decrypted_secret = secret) $$;
revoke all on function public.pos_check_cron(text) from public, anon, authenticated;
grant execute on function public.pos_check_cron(text) to service_role;
create or replace function pos_private.run_news() returns bigint language sql security definer set search_path = '' as $$
  select net.http_post(url := 'https://aaqqoxjeztwprfyheelt.supabase.co/functions/v1/pos-news', body := '{}'::jsonb,
    headers := jsonb_build_object('content-type', 'application/json', 'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'pos_cron_secret')), timeout_milliseconds := 60000) $$;
revoke all on function pos_private.run_news() from public;
select cron.schedule('pos-news', '20 4,11,17 * * *', 'select pos_private.run_news()');
