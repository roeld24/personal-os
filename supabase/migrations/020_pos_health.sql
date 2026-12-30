-- Dati del telefono (Health Connect): registrazioni grezze private, totali scritti nei documenti "days".
create table pos_private.health_key (one boolean primary key default true check (one), hash bytea not null, made_at timestamptz not null default now(), last_at timestamptz, last_types jsonb not null default '{}');
create table pos_private.health (type text not null, id text not null, day date not null, origin text not null default '', kind text not null, a timestamptz not null, b timestamptz not null, v jsonb not null, at timestamptz not null default now(), primary key (type, id));
create index health_day on pos_private.health (day);
alter table pos_private.health_key enable row level security;
alter table pos_private.health enable row level security;

-- Totale di un tipo in un giorno. Se c'è il totale della giornata vale quello, altrimenti l'app che ha registrato di più: due app non si sommano mai.
create function pos_private.health_sum(d date, t text, k text) returns numeric language sql stable set search_path = '' as $$
  with x as (select * from pos_private.health h where h.day = d and h.type = t and h.v ? k)
  select coalesce((select (v->>k)::numeric from x where kind = 'giorno' order by at desc limit 1),
    (select max(n) from (select sum((v->>k)::numeric) n from x where kind <> 'giorno' group by origin, kind) s)) $$;

create function pos_private.health_day(d date) returns void language plpgsql set search_path = '' as $$
declare cur jsonb; au jsonb; patch jsonb := '{}'; na jsonb := '{}'; k text; val jsonb; mv jsonb; r record; w record; fresh jsonb;
begin
  select data into cur from public.docs where col = 'days' and id = d::text and not deleted;
  cur := coalesce(cur, '{}'); au := coalesce(cur->'auto', '{}');
  fresh := jsonb_build_object('steps', round(pos_private.health_sum(d, 'steps', 'steps')), 'sleep', nullif(round(pos_private.health_sum(d, 'sleep', 'sec') / 3600, 1), 0),
    'kcal', round(pos_private.health_sum(d, 'nutrition', 'kcal')), 'prot', round(pos_private.health_sum(d, 'nutrition', 'prot')), 'carb', round(pos_private.health_sum(d, 'nutrition', 'carb')), 'fat', round(pos_private.health_sum(d, 'nutrition', 'fat')));
  for k, val in select * from jsonb_each(fresh) loop
    if val = 'null' and coalesce(au->k, 'null') = 'null' then continue; end if;
    -- un valore scritto a mano non si tocca
    if coalesce(cur->k, 'null') = 'null' or cur->k = au->k then
      if cur->k is distinct from val then patch := patch || jsonb_build_object(k, val); end if;
      if au->k is distinct from val then na := na || jsonb_build_object(k, val); end if;
    end if;
  end loop;
  select coalesce(jsonb_agg(jsonb_build_object('t', v->>'title', 'min', (v->>'min')::int) order by a), '[]') into mv from pos_private.health where day = d and type = 'exercise' and not (v->>'gym')::boolean and origin <> 'com.hevy';
  if mv <> coalesce(nullif(cur->'moves', 'null'), '[]') then patch := patch || jsonb_build_object('moves', mv); end if;
  if na <> '{}' then patch := patch || jsonb_build_object('auto', na); end if;
  if patch <> '{}' then perform public.pos_save('days', d::text, patch); end if;

  -- palestra: un allenamento già presente (file di Hevy o scritto a mano) vince su quello dell'orologio
  for r in select * from pos_private.health where day = d and type = 'exercise' and ((v->>'gym')::boolean or origin = 'com.hevy') order by (origin = 'com.hevy') desc, a loop
    select * into w from public.docs where col = 'workouts' and id = 'hc-' || r.id;
    if found then
      if not w.deleted and jsonb_array_length(coalesce(w.data->'ex', '[]')) = 0 and (w.data->>'end')::timestamptz is distinct from r.b then
        perform public.pos_save('workouts', 'hc-' || r.id, jsonb_build_object('start', r.a, 'end', r.b, 'min', (r.v->>'min')::int));
      end if;
    elsif not exists (select 1 from public.docs o where o.col = 'workouts' and not o.deleted and o.data->>'date' = d::text
        and (o.data->>'start' is null or ((o.data->>'start')::timestamptz < r.b and (o.data->>'end')::timestamptz > r.a))) then
      perform public.pos_save('workouts', 'hc-' || r.id, jsonb_build_object('title', r.v->>'title', 'date', d::text, 'start', r.a, 'end', r.b, 'min', (r.v->>'min')::int, 'ex', '[]'::jsonb, 'src', case when r.origin = 'com.hevy' then 'Hevy' else 'orologio' end));
    end if;
  end loop;
end $$;

create function public.pos_health_ingest(p_key text, p_rows jsonb, p_gone jsonb) returns int language plpgsql security definer set search_path = '' as $$
declare ds date[]; d date;
begin
  if not exists (select 1 from pos_private.health_key where hash = sha256(convert_to(p_key, 'UTF8'))) then return null; end if;
  perform pg_advisory_xact_lock(7262);
  create temp table if not exists pg_temp.hr (type text, id text, day date, origin text, kind text, a timestamptz, b timestamptz, v jsonb) on commit drop;
  delete from pg_temp.hr where true;
  insert into pg_temp.hr select distinct on (x.type, x.id) x.* from jsonb_to_recordset(p_rows) as x(type text, id text, day date, origin text, kind text, a timestamptz, b timestamptz, v jsonb) order by x.type, x.id;
  select array_agg(distinct q.day) into ds from (select h.day from pg_temp.hr h
    union select h.day from pos_private.health h join pg_temp.hr n on n.type = h.type and n.id = h.id
    union select h.day from pos_private.health h join jsonb_to_recordset(p_gone) as g(type text, id text) on g.type = h.type and g.id = h.id) q;
  delete from pos_private.health h using jsonb_to_recordset(p_gone) as g(type text, id text) where g.type = h.type and g.id = h.id;
  update public.docs o set deleted = true, data = '{}' from jsonb_to_recordset(p_gone) as g(type text, id text)
    where g.type = 'exercise' and o.col = 'workouts' and o.id = 'hc-' || g.id and not o.deleted and jsonb_array_length(coalesce(o.data->'ex', '[]')) = 0;
  insert into pos_private.health (type, id, day, origin, kind, a, b, v) select n.type, n.id, n.day, coalesce(n.origin, ''), n.kind, n.a, n.b, n.v from pg_temp.hr n
    on conflict (type, id) do update set day = excluded.day, origin = excluded.origin, kind = excluded.kind, a = excluded.a, b = excluded.b, v = excluded.v, at = now();
  foreach d in array coalesce(ds, '{}') loop perform pos_private.health_day(d); end loop;
  update pos_private.health_key set last_at = now(), last_types = last_types || coalesce((select jsonb_object_agg(t.type, now()) from (select distinct type from pg_temp.hr) t), '{}') where one;
  return coalesce(cardinality(ds), 0);
end $$;
revoke all on function public.pos_health_ingest(text, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.pos_health_ingest(text, jsonb, jsonb) to service_role;
revoke all on function pos_private.health_sum(date, text, text), pos_private.health_day(date) from public;

-- La chiave si vede una volta sola; crearne una nuova annulla la precedente.
create function public.pos_health_key() returns text language plpgsql security definer set search_path = '' as $$
declare k text := encode(extensions.gen_random_bytes(24), 'hex');
begin
  if not coalesce(public.is_owner(), false) then raise exception 'forbidden' using errcode = '42501'; end if;
  insert into pos_private.health_key as h (hash) values (sha256(convert_to(k, 'UTF8'))) on conflict (one) do update set hash = excluded.hash, made_at = now();
  return k;
end $$;
create function public.pos_health_status() returns jsonb language sql stable security definer set search_path = '' as $$
  select case when public.is_owner() then coalesce((select jsonb_build_object('linked', true, 'last', last_at, 'types', last_types) from pos_private.health_key), '{"linked":false}') end $$;
revoke all on function public.pos_health_key(), public.pos_health_status() from public, anon;
grant execute on function public.pos_health_key(), public.pos_health_status() to authenticated;
