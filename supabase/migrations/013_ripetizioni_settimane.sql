-- Gli orari valgono per giorni precisi, non si ripetono: si pubblicano una settimana alla volta.
-- Quelli già inseriti passano alla settimana che inizia il lunedì successivo.
alter table rip.availability add column day date;
update rip.availability set day = (date_trunc('week', now() at time zone 'Europe/Rome') + interval '7 days')::date + weekday - 1 where day is null;
alter table rip.availability alter column day set not null;
alter table rip.availability drop column weekday;
create index on rip.availability (day);

create or replace function rip.slots(p_from date, p_to date, p_min int, p_skip uuid default null)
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
    from free f join rip.availability a on a.day = f.day, s,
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

create or replace function public.rip_api(p_action text, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s rip.settings; b rip.bookings; v_role text; v_at timestamptz; v_min int; v_old timestamptz; v_email text; v_name text;
begin
  select * into s from rip.settings;
  if p_action = 'info' then
    return jsonb_build_object('teacher', s.teacher, 'subjects', s.subjects, 'durations', s.durations, 'notice', s.min_notice_hours,
      'perDay', s.max_per_day, 'horizon', s.horizon_days, 'tz', s.tz, 'place', s.place, 'open', s.active and exists (select 1 from rip.availability a where a.day >= (now() at time zone s.tz)::date));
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

create or replace function rip.admin(p_action text, p jsonb default '{}') returns jsonb
language plpgsql set search_path = '' as $$
declare r jsonb; u text; w date;
begin
  if p_action = 'availability' then
    w := (p->>'week')::date;
    if w is null or extract(isodow from w) <> 1 or exists (select 1 from jsonb_to_recordset(p->'rows') as x(d date) where x.d is null or x.d not between w and w + 6) then return '{"error":"bad_request"}'; end if;
    if exists (select 1 from jsonb_to_recordset(p->'rows') as x(d date, a time, b time) join jsonb_to_recordset(p->'rows') as y(d date, a time, b time)
      on x.d = y.d and (x.a, x.b) <> (y.a, y.b) and x.a < y.b and y.a < x.b) then return '{"error":"overlap"}'; end if;
    delete from rip.availability where day between w and w + 6;
    insert into rip.availability (day, from_time, to_time) select distinct d, a, b from jsonb_to_recordset(p->'rows') as x(d date, a time, b time);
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
    'availability', (select coalesce(jsonb_agg(jsonb_build_object('d', day, 'a', to_char(from_time, 'HH24:MI'), 'b', to_char(to_time, 'HH24:MI')) order by day, from_time), '[]') from rip.availability where day >= current_date - 14),
    'daysOff', (select coalesce(jsonb_agg(day order by day), '[]') from rip.days_off where day >= current_date - 1),
    'mailPending', (select count(*) from rip.outbox where status in ('pending', 'sending') and created_at < now() - interval '2 minutes'),
    'mailFailed', (select count(*) from rip.outbox where status = 'failed' and created_at > now() - interval '30 days'),
    'mailError', (select error from rip.outbox where error is not null and status in ('pending', 'failed') order by id desc limit 1),
    'bookings', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name, 'email', x.email, 'subject', x.subject, 'start', x.starts_at,
        'minutes', x.minutes, 'status', x.status, 'by', x.cancelled_by, 'token', x.teacher_token) order by x.starts_at), '[]')
      from (select * from rip.bookings where starts_at > now() - interval '90 days' order by starts_at desc limit 300) x));
end $$;
