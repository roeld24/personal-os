-- Indirizzi del progetto e nuovo tentativo, ogni 10 minuti, per le email rimaste in coda.
update rip.settings set teacher = 'Roeld', page_url = 'https://roeld24.github.io/personal-os/prenota/',
  fn_url = 'https://aaqqoxjeztwprfyheelt.supabase.co/functions/v1/rip-prenota' where id = 1;
select cron.schedule('rip-email', '*/10 * * * *', $$
  select net.http_post(url := fn_url, body := '{"action":"flush"}'::jsonb) from rip.settings
  where exists (select 1 from rip.outbox where status = 'pending' or (status = 'sending' and claimed_at < now() - interval '5 minutes'))
$$);
