-- Prenotazione ripetizioni. Le tabelle stanno nello schema "rip", non esposto
-- dalle API: si passa solo dalle funzioni in fondo.
create schema if not exists rip;
revoke all on schema rip from public;

create table rip.settings (
  id int primary key default 1 check (id = 1),
  teacher text not null default '',
  subjects text[] not null default '{Matematica,Fisica,Informatica}',
  durations int[] not null default '{60,120}',
  min_notice_hours int not null default 12 check (min_notice_hours between 0 and 720),
  max_per_day int not null default 1 check (max_per_day between 1 and 20),
  horizon_days int not null default 60 check (horizon_days between 1 and 365),
  step_minutes int not null default 30 check (step_minutes in (15, 30, 60)),
  tz text not null default 'Europe/Rome',
  place text not null default '',
  page_url text not null default '',
  fn_url text not null default '',
  active boolean not null default true
);
insert into rip.settings default values;

create table rip.availability (
  id bigint generated always as identity primary key,
  weekday int not null check (weekday between 1 and 7),   -- 1 = lunedì
  from_time time not null,
  to_time time not null,
  check (to_time > from_time)
);
create table rip.days_off (day date primary key);

create table rip.bookings (
  id uuid primary key default gen_random_uuid(),
  student_token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  teacher_token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  name text not null, email text not null, subject text not null,
  starts_at timestamptz not null, minutes int not null,
  status text not null default 'confirmed' check (status in ('confirmed', 'cancelled')),
  cancelled_by text, moves int not null default 0, seq int not null default 0,
  created_at timestamptz not null default now()
);
create index on rip.bookings (starts_at) where status = 'confirmed';
create index on rip.bookings (lower(email), created_at);

-- Ogni email passa da qui: se l'invio fallisce viene ritentato.
create table rip.outbox (
  id bigint generated always as identity primary key,
  booking uuid not null references rip.bookings on delete cascade,
  kind text not null check (kind in ('confirmed', 'moved', 'cancelled')),
  role text not null check (role in ('student', 'teacher')),
  actor text not null default 'student',
  starts_at timestamptz not null, old_start timestamptz, minutes int not null, seq int not null,
  status text not null default 'pending' check (status in ('pending', 'sending', 'sent', 'failed')),
  attempts int not null default 0, claimed_at timestamptz, sent_at timestamptz, error text,
  created_at timestamptz not null default now()
);
create index on rip.outbox (booking);
create index on rip.outbox (status, id) where status in ('pending', 'sending');

alter table rip.settings enable row level security;
alter table rip.availability enable row level security;
alter table rip.days_off enable row level security;
alter table rip.bookings enable row level security;
alter table rip.outbox enable row level security;

-- Unica fonte di verità sugli orari liberi: la usano sia l'elenco sia i controlli.
create function rip.slots(p_from date, p_to date, p_min int, p_skip uuid default null)
returns table (starts_at timestamptz) language sql stable set search_path = '' as $$
  with s as (select * from rip.settings),
  d as (
    select g::date as day from s, generate_series(
      greatest(p_from, (now() at time zone s.tz)::date)::timestamp,
      least(p_to, (now() at time zone s.tz)::date + s.horizon_days)::timestamp, interval '1 day') g
    where s.active and p_min = any (s.durations)
  ),
  free as (
    select d.day from d, s
    where not exists (select 1 from rip.days_off o where o.day = d.day)
      and (select count(*) from rip.bookings b where b.status = 'confirmed' and b.id is distinct from p_skip
           and (b.starts_at at time zone s.tz)::date = d.day) < s.max_per_day
  ),
  c as (
    select distinct ((f.day + a.from_time) + n * make_interval(mins => s.step_minutes)) as loc
    from free f join rip.availability a on a.weekday = extract(isodow from f.day), s,
      generate_series(0, 1440 / s.step_minutes) n
    where (f.day + a.from_time) + n * make_interval(mins => s.step_minutes) + make_interval(mins => p_min) <= f.day + a.to_time
  ),
  t as (select c.loc at time zone s.tz as at, c.loc, s.tz, s.min_notice_hours from c, s)
  select t.at from t
  where t.at >= now() + make_interval(hours => t.min_notice_hours)
    and t.at at time zone t.tz = t.loc          -- scarta le ore che non esistono al cambio dell'ora
    and not exists (select 1 from rip.bookings b where b.status = 'confirmed' and b.id is distinct from p_skip
      and b.starts_at < t.at + make_interval(mins => p_min) and b.starts_at + make_interval(mins => b.minutes) > t.at)
  order by 1
$$;

create function rip.is_free(p_at timestamptz, p_min int, p_skip uuid default null)
returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from rip.settings s, rip.slots((p_at at time zone s.tz)::date, (p_at at time zone s.tz)::date, p_min, p_skip) x where x.starts_at = p_at)
$$;

create function rip.enqueue(b rip.bookings, p_kind text, p_actor text, p_old timestamptz default null)
returns void language sql set search_path = '' as $$
  insert into rip.outbox (booking, kind, role, actor, starts_at, old_start, minutes, seq)
  select b.id, p_kind, r, p_actor, b.starts_at, p_old, b.minutes, b.seq from unnest(array['student', 'teacher']) r
$$;

create function rip.view(b rip.bookings) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('name', b.name, 'subject', b.subject, 'start', b.starts_at, 'minutes', b.minutes,
    'status', b.status, 'past', b.starts_at <= now(), 'place', s.place) from rip.settings s
$$;

create function rip.do_cancel(p_id uuid, p_actor text) returns jsonb language plpgsql set search_path = '' as $$
declare b rip.bookings;
begin
  select * into b from rip.bookings where id = p_id for update;
  if b.id is null then return '{"error":"not_found"}'; end if;
  if b.status = 'cancelled' then return jsonb_build_object('booking', rip.view(b)); end if;
  if b.starts_at <= now() then return '{"error":"past"}'; end if;
  update rip.bookings set status = 'cancelled', cancelled_by = p_actor, seq = seq + 1 where id = p_id returning * into b;
  perform rip.enqueue(b, 'cancelled', p_actor);
  return jsonb_build_object('booking', rip.view(b));
end $$;

-- ===== chiamate della pagina pubblica (solo tramite la Edge Function) =====
create function public.rip_api(p_action text, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s rip.settings; b rip.bookings; v_role text; v_at timestamptz; v_min int; v_old timestamptz; v_email text; v_name text;
begin
  select * into s from rip.settings;
  if p_action = 'info' then
    return jsonb_build_object('teacher', s.teacher, 'subjects', s.subjects, 'durations', s.durations, 'notice', s.min_notice_hours,
      'perDay', s.max_per_day, 'horizon', s.horizon_days, 'tz', s.tz, 'place', s.place, 'open', s.active and exists (select 1 from rip.availability));
  end if;

  if p ? 'token' then
    select * into b from rip.bookings x where x.student_token = p->>'token' or x.teacher_token = p->>'token';
    if b.id is null then return '{"error":"not_found"}'; end if;
    v_role := case when b.teacher_token = p->>'token' then 'teacher' else 'student' end;
  end if;

  if p_action = 'slots' then
    return jsonb_build_object('slots', coalesce((select jsonb_agg(x.starts_at order by x.starts_at)
      from rip.slots((p->>'from')::date, least((p->>'to')::date, (p->>'from')::date + 45), coalesce(b.minutes, (p->>'minutes')::int), b.id) x), '[]'));
  elsif p_action = 'get' and b.id is not null then
    return jsonb_build_object('booking', rip.view(b), 'role', v_role);
  elsif p_action = 'cancel' and b.id is not null then
    return rip.do_cancel(b.id, v_role);
  elsif p_action = 'move' and b.id is not null then
    perform pg_advisory_xact_lock(7261);
    select * into b from rip.bookings where id = b.id for update;
    if b.status = 'cancelled' then return '{"error":"cancelled"}'; end if;
    if b.starts_at <= now() then return '{"error":"past"}'; end if;
    if b.moves >= 5 and v_role = 'student' then return '{"error":"too_many"}'; end if;
    v_at := (p->>'start')::timestamptz;
    if v_at = b.starts_at then return jsonb_build_object('booking', rip.view(b)); end if;
    if not rip.is_free(v_at, b.minutes, b.id) then return '{"error":"taken"}'; end if;
    v_old := b.starts_at;
    update rip.bookings set starts_at = v_at, moves = moves + 1, seq = seq + 1 where id = b.id returning * into b;
    perform rip.enqueue(b, 'moved', v_role, v_old);
    return jsonb_build_object('booking', rip.view(b));
  elsif p_action = 'book' then
    v_name := regexp_replace(trim(coalesce(p->>'name', '')), '\s+', ' ', 'g');
    v_email := lower(trim(coalesce(p->>'email', '')));
    v_min := (p->>'minutes')::int; v_at := (p->>'start')::timestamptz;
    -- il nome finisce in un'email: solo lettere, così nessuno può usarla per spedire link
    if v_name !~ '^[[:alpha:]][[:alpha:]''’ -]{1,59}$' then return '{"error":"name"}'; end if;
    if length(v_email) > 120 or v_email !~ '^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$' then return '{"error":"email"}'; end if;
    if not coalesce(p->>'subject' = any (s.subjects), false) then return '{"error":"subject"}'; end if;
    perform pg_advisory_xact_lock(7261);           -- una prenotazione alla volta
    if (select count(*) from rip.bookings x where lower(x.email) = v_email and x.created_at > now() - interval '1 day') >= 4
      or (select count(*) from rip.bookings x where lower(x.email) = v_email and x.status = 'confirmed' and x.starts_at > now()) >= 6
      or (select count(*) from rip.bookings x where x.created_at > now() - interval '1 hour') >= 12
    then return '{"error":"too_many"}'; end if;
    if not coalesce(rip.is_free(v_at, v_min), false) then return '{"error":"taken"}'; end if;
    insert into rip.bookings (name, email, subject, starts_at, minutes)
      values (v_name, v_email, p->>'subject', v_at, v_min) returning * into b;
    perform rip.enqueue(b, 'confirmed', 'student');
    return jsonb_build_object('booking', rip.view(b), 'token', b.student_token);
  end if;
  return '{"error":"bad_request"}';
exception when invalid_text_representation or datetime_field_overflow or invalid_datetime_format or numeric_value_out_of_range then
  return '{"error":"bad_request"}';
end $$;

-- ===== coda delle email =====
create function public.rip_outbox_claim() returns jsonb language sql security definer set search_path = '' as $$
  with c as (
    update rip.outbox o set status = 'sending', attempts = o.attempts + 1, claimed_at = now()
    where o.id in (select id from rip.outbox where status = 'pending' or (status = 'sending' and claimed_at < now() - interval '5 minutes')
      order by id limit 10 for update skip locked) returning o.*
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'kind', c.kind, 'role', c.role, 'actor', c.actor, 'start', c.starts_at, 'old', c.old_start,
    'minutes', c.minutes, 'seq', c.seq, 'uid', b.id, 'name', b.name, 'email', b.email, 'subject', b.subject,
    'token', case c.role when 'teacher' then b.teacher_token else b.student_token end,
    'teacher', s.teacher, 'place', s.place, 'page', s.page_url, 'tz', s.tz) order by c.id), '[]')
  from c join rip.bookings b on b.id = c.booking cross join rip.settings s
$$;
create function public.rip_outbox_done(p_id bigint, p_error text default null) returns void language sql security definer set search_path = '' as $$
  update rip.outbox set status = case when p_error is null then 'sent' when attempts >= 6 then 'failed' else 'pending' end,
    sent_at = case when p_error is null then now() end, error = left(p_error, 300) where id = p_id
$$;

-- ===== gestione: chiamata dal proprietario della dashboard via SQL =====
create function rip.admin(p_action text, p jsonb default '{}') returns jsonb
language plpgsql set search_path = '' as $$
declare r jsonb; u text;
begin
  if p_action = 'availability' then
    if exists (select 1 from jsonb_to_recordset(p->'rows') as x(d int, a time, b time) join jsonb_to_recordset(p->'rows') as y(d int, a time, b time)
      on x.d = y.d and (x.a, x.b) <> (y.a, y.b) and x.a < y.b and y.a < x.b) then return '{"error":"overlap"}'; end if;
    delete from rip.availability where true;
    insert into rip.availability (weekday, from_time, to_time) select distinct d, a, b from jsonb_to_recordset(p->'rows') as x(d int, a time, b time);
  elsif p_action = 'day_off' then
    if (p->>'on')::boolean then insert into rip.days_off values ((p->>'day')::date) on conflict do nothing;
    else delete from rip.days_off where day = (p->>'day')::date; end if;
  elsif p_action = 'settings' then
    update rip.settings s set
      teacher = coalesce(p->>'teacher', s.teacher), place = coalesce(p->>'place', s.place),
      subjects = case when p ? 'subjects' then array(select jsonb_array_elements_text(p->'subjects')) else s.subjects end,
      durations = case when p ? 'durations' then array(select jsonb_array_elements_text(p->'durations')::int) else s.durations end,
      min_notice_hours = coalesce((p->>'min_notice_hours')::int, s.min_notice_hours), max_per_day = coalesce((p->>'max_per_day')::int, s.max_per_day),
      horizon_days = coalesce((p->>'horizon_days')::int, s.horizon_days), active = coalesce((p->>'active')::boolean, s.active)
      where true;
  elsif p_action = 'cancel' then
    r := rip.do_cancel((p->>'id')::uuid, 'teacher');
    if r ? 'error' then return r; end if;
    select fn_url into u from rip.settings;
    if u <> '' then perform net.http_post(url := u, body := '{"action":"flush"}'::jsonb); end if;
  elsif p_action <> 'get' then return '{"error":"bad_request"}';
  end if;
  return jsonb_build_object(
    'settings', (select to_jsonb(s) - 'id' - 'fn_url' from rip.settings s),
    'availability', (select coalesce(jsonb_agg(jsonb_build_object('d', weekday, 'a', to_char(from_time, 'HH24:MI'), 'b', to_char(to_time, 'HH24:MI')) order by weekday, from_time), '[]') from rip.availability),
    'daysOff', (select coalesce(jsonb_agg(day order by day), '[]') from rip.days_off where day >= current_date - 1),
    'mailPending', (select count(*) from rip.outbox where status in ('pending', 'sending') and created_at < now() - interval '2 minutes'),
    'mailFailed', (select count(*) from rip.outbox where status = 'failed' and created_at > now() - interval '30 days'),
    'mailError', (select error from rip.outbox where error is not null and status in ('pending', 'failed') order by id desc limit 1),
    'bookings', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name, 'email', x.email, 'subject', x.subject, 'start', x.starts_at,
        'minutes', x.minutes, 'status', x.status, 'by', x.cancelled_by, 'token', x.teacher_token) order by x.starts_at), '[]')
      from (select * from rip.bookings where starts_at > now() - interval '90 days' order by starts_at desc limit 300) x));
end $$;

revoke all on all functions in schema rip from public;
revoke all on function public.rip_api(text, jsonb), public.rip_outbox_claim(), public.rip_outbox_done(bigint, text) from public, anon, authenticated;
grant execute on function public.rip_api(text, jsonb), public.rip_outbox_claim(), public.rip_outbox_done(bigint, text) to service_role;

-- Gestione dalla dashboard: solo il proprietario con login.
create function public.rip_admin(p_action text, p jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(public.is_owner(), false) then raise exception 'forbidden' using errcode = '42501'; end if;
  return rip.admin(p_action, p);
end $$;
revoke all on function public.rip_admin(text, jsonb) from public, anon;
grant execute on function public.rip_admin(text, jsonb) to authenticated;
