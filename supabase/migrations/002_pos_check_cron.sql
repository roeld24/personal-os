-- In vault.decrypted_secrets esiste una colonna "secret" che copriva il parametro: si usa $1.
create or replace function public.pos_check_cron(secret text) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from vault.decrypted_secrets s where s.name = 'pos_cron_secret' and s.decrypted_secret = $1) $$;
