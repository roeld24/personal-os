-- Lezioni nel Google Calendar del docente: passano dalla stessa coda delle email, con gli stessi nuovi tentativi.
-- Si accende con rip.settings.calendar, dopo aver salvato il secret CAL_URL (script in supabase/google-calendar.gs).
alter table rip.settings add column calendar boolean not null default false;
alter table rip.outbox drop constraint outbox_role_check;
alter table rip.outbox add constraint outbox_role_check check (role in ('student', 'teacher', 'calendar'));

create or replace function rip.enqueue(b rip.bookings, p_kind text, p_actor text, p_old timestamptz default null)
returns void language sql set search_path = '' as $$
  insert into rip.outbox (booking, kind, role, actor, starts_at, old_start, minutes, seq)
  select b.id, p_kind, r, p_actor, b.starts_at, p_old, b.minutes, b.seq from unnest(array['student', 'teacher', 'calendar']) r
  where r <> 'calendar' or (select s.calendar from rip.settings s)
$$;

create or replace function public.rip_outbox_claim() returns jsonb language sql security definer set search_path = '' as $$
  with c as (
    update rip.outbox o set status = 'sending', attempts = o.attempts + 1, claimed_at = now()
    where o.id in (select id from rip.outbox where status = 'pending' or (status = 'sending' and claimed_at < now() - interval '5 minutes')
      order by id limit 10 for update skip locked) returning o.*
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'kind', c.kind, 'role', c.role, 'actor', c.actor, 'start', c.starts_at, 'old', c.old_start,
    'minutes', c.minutes, 'seq', c.seq, 'uid', b.id, 'name', b.name, 'email', b.email, 'subject', b.subject,
    'token', case c.role when 'student' then b.student_token else b.teacher_token end, 'calendar', s.calendar,
    'teacher', s.teacher, 'place', s.place, 'page', s.page_url, 'tz', s.tz) order by c.id), '[]')
  from c join rip.bookings b on b.id = c.booking cross join rip.settings s
$$;

-- accende il calendario e ci mette anche le lezioni future già prenotate
create function rip.calendar_on() returns int language plpgsql set search_path = '' as $$
declare n int;
begin
  update rip.settings set calendar = true where id = 1;
  insert into rip.outbox (booking, kind, role, actor, starts_at, minutes, seq)
  select b.id, 'confirmed', 'calendar', 'student', b.starts_at, b.minutes, b.seq from rip.bookings b
  where b.status = 'confirmed' and b.starts_at > now() and not exists (select 1 from rip.outbox o where o.booking = b.id and o.role = 'calendar');
  get diagnostics n = row_count; return n;
end $$;
revoke all on function rip.calendar_on() from public;
