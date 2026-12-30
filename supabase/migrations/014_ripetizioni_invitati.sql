-- L'evento in calendario ora ha lo studente come invitato, quindi deve contenere il link dello studente e non quello del docente.
create or replace function public.rip_outbox_claim() returns jsonb language sql security definer set search_path = '' as $$
  with c as (
    update rip.outbox o set status = 'sending', attempts = o.attempts + 1, claimed_at = now()
    where o.id in (select id from rip.outbox where status = 'pending' or (status = 'sending' and claimed_at < now() - interval '5 minutes')
      order by id limit 10 for update skip locked) returning o.*
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'kind', c.kind, 'role', c.role, 'actor', c.actor, 'start', c.starts_at, 'old', c.old_start,
    'minutes', c.minutes, 'seq', c.seq, 'uid', b.id, 'name', b.name, 'email', b.email, 'subject', b.subject,
    'token', case c.role when 'teacher' then b.teacher_token else b.student_token end, 'calendar', s.calendar,
    'teacher', s.teacher, 'place', s.place, 'page', s.page_url, 'tz', s.tz) order by c.id), '[]')
  from c join rip.bookings b on b.id = c.booking cross join rip.settings s
$$;
