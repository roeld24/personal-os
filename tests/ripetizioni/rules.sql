\set ON_ERROR_STOP 1
\pset tuples_only on
\pset format unaligned
create or replace function pg_temp.ok(c boolean, m text) returns text language plpgsql as $$ begin if c is not true then raise exception 'KO: %', m; end if; return 'ok  ' || m; end $$;
truncate rip.bookings, rip.outbox, rip.availability, rip.days_off; update rip.settings set max_per_day=1,min_notice_hours=12,active=true,durations='{60,120}',fn_url='http://x';
select pg_temp.ok(not (rip_api('info','{}')->>'open')::boolean,'chiuso senza disponibilità');
select (current_date + 7 + (8 - extract(isodow from current_date + 7)::int) % 7)::text as mon \gset
select pg_temp.ok(rip.admin('availability', jsonb_build_object('week',:'mon','rows',jsonb_build_array(jsonb_build_object('d',:'mon','a','09:00','b','12:00'),jsonb_build_object('d',:'mon','a','11:00','b','13:00'))))->>'error'='overlap','fasce sovrapposte rifiutate');
select pg_temp.ok(rip.admin('availability','{"rows":[{"d":1,"a":"09:00","b":"12:00"}]}')->>'error'='bad_request','senza settimana rifiutato');
select pg_temp.ok(rip.admin('availability', jsonb_build_object('week',:'mon','rows',jsonb_build_array(jsonb_build_object('d',(:'mon'::date+7)::text,'a','09:00','b','12:00'))))->>'error'='bad_request','giorno fuori settimana rifiutato');
-- riempie ogni giorno fino a 300 giorni, domenica di notte per provare il cambio ora
insert into rip.availability (day, from_time, to_time) select g::date, case extract(isodow from g) when 7 then '00:00'::time else '15:00' end, case extract(isodow from g) when 7 then '06:00'::time else '18:00' end from generate_series(current_date, current_date + 300, '1 day') g;
select pg_temp.ok(rip.admin('availability', jsonb_build_object('week',:'mon','rows',(select jsonb_agg(jsonb_build_object('d',:'mon'::date+n,'a','15:00','b','18:00')) from generate_series(0,5) n))) ? 'bookings','settimana salvata');
select pg_temp.ok((select count(*) from rip.availability where day between :'mon'::date and :'mon'::date+6)=6 and (select count(*) from rip.availability where day=:'mon'::date+7)=1,'salvare una settimana non tocca le altre');
select pg_temp.ok((select count(*) from rip.slots(:'mon',:'mon',60))=5,'60 min in 3 ore: 5 orari');
select pg_temp.ok((select count(*) from rip.slots(:'mon',:'mon',120))=3,'120 min in 3 ore: 3 orari');
select pg_temp.ok((select count(*) from rip.slots(:'mon',:'mon',90))=0,'durata non prevista: nessuno');
select pg_temp.ok((select min(starts_at) from rip.slots(current_date,current_date+5,60))>=now()+interval '12 hours','preavviso 12 ore');
select pg_temp.ok((select max(starts_at) from rip.slots(current_date,current_date+300,60))<now()+interval '62 days','orizzonte 60 giorni');
-- cambio ora: domenica 28 marzo 2027 02:00-03:00 non esiste
update rip.settings set horizon_days=300;
select pg_temp.ok((select count(*) from rip.slots('2027-03-28','2027-03-28',60) where to_char(starts_at at time zone 'Europe/Rome','HH24:MI') in ('02:00','02:30'))=0,'ora legale: orari inesistenti esclusi');
update rip.settings set horizon_days=60;
select rip_api('book', jsonb_build_object('name','Anna D''Amico Però','email','Anna@Example.com','subject','Fisica','minutes',60,'start',:'mon'||'T15:00:00+01:00')) as b \gset
select pg_temp.ok((:'b'::jsonb)#>>'{booking,status}'='confirmed','prenotazione '||:'b');
select pg_temp.ok((select count(*) from rip.outbox)=2,'due email in coda');
select pg_temp.ok(rip_api('book', jsonb_build_object('name','Luca Rossi','email','l@e.it','subject','Fisica','minutes',60,'start',:'mon'||'T17:00:00+01:00'))->>'error'='taken','seconda lezione nello stesso giorno rifiutata');
select pg_temp.ok(rip_api('book', jsonb_build_object('name','Luca Rossi','email','l@e.it','subject','Storia','minutes',60,'start',:'mon'))->>'error'='subject','materia non valida');
select pg_temp.ok(rip_api('book', jsonb_build_object('name','vai su http://x.it','email','l@e.it','subject','Fisica','minutes',60,'start',:'mon'))->>'error'='name','link nel nome rifiutato');
select pg_temp.ok(rip_api('book', jsonb_build_object('name','Luca','email','a@b.it, c@d.it','subject','Fisica','minutes',60,'start',:'mon'))->>'error'='email','due indirizzi rifiutati');
select pg_temp.ok(rip_api('book', '{"name":"Luca","email":"a@b.it","subject":"Fisica","minutes":"x","start":"boh"}')->>'error'='bad_request','dati rotti');
select pg_temp.ok(rip_api('book', '{"name":"Luca","email":"a@b.it","subject":"Fisica"}')->>'error'='taken','senza orario');
select pg_temp.ok(rip_api('cancel', '{"token":"zzz"}')->>'error'='not_found','token inventato');
select pg_temp.ok(rip_api('cancel', '{}')->>'error'='bad_request','senza token');
select (:'b'::jsonb)->>'token' as tk \gset
select pg_temp.ok(jsonb_array_length(rip_api('slots', jsonb_build_object('token',:'tk','from',:'mon','to',:'mon'))->'slots')=5,'spostando, il proprio giorno resta libero');
select pg_temp.ok(rip_api('move', jsonb_build_object('token',:'tk','start',:'mon'||'T16:30:00+01:00'))#>>'{booking,status}'='confirmed','spostata');
select pg_temp.ok(rip_api('move', jsonb_build_object('token',:'tk','start',:'mon'||'T03:00:00+01:00'))->>'error'='taken','spostata fuori orario rifiutata');
select pg_temp.ok((select count(*) from rip.outbox where kind='moved' and old_start is not null)=2,'email di spostamento');
select pg_temp.ok(rip.admin('cancel', (select jsonb_build_object('id',id) from rip.bookings))#>>'{bookings,0,by}'='teacher','annullata dal docente');
select pg_temp.ok((select count(*) from net.calls)>=1,'invio email avviato');
select pg_temp.ok(rip_api('move', jsonb_build_object('token',:'tk','start',:'mon'||'T15:00:00+01:00'))->>'error'='cancelled','annullata non si sposta');
select pg_temp.ok((select count(*) from rip.slots(:'mon',:'mon',60))=5,'giorno di nuovo libero');
select pg_temp.ok(rip.admin('day_off', jsonb_build_object('day',:'mon','on',true))#>>'{daysOff,0}'=:'mon','giorno di pausa');
select pg_temp.ok((select count(*) from rip.slots(:'mon',:'mon',60))=0,'nessun orario nel giorno di pausa');
select rip.admin('day_off', jsonb_build_object('day',:'mon','on',false)) \g /dev/null
select pg_temp.ok(jsonb_array_length(rip_outbox_claim())=6,'coda presa');
select pg_temp.ok(jsonb_array_length(rip_outbox_claim())=0,'nessun doppio invio');
select rip_outbox_done(id,'boom') from rip.outbox \g /dev/null
select pg_temp.ok(jsonb_array_length(rip_outbox_claim())=6,'errore: si ritenta');
update rip.settings set durations='{60}', max_per_day=2;
select rip_api('book', jsonb_build_object('name','Luca','email','l@e.it','subject','Fisica','minutes',60,'start',:'mon'||'T15:00:00+01:00')) \g /dev/null
select pg_temp.ok((select count(*) from rip.slots(:'mon',:'mon',60))=3,'con 2 al giorno: niente sovrapposizioni');
update rip.settings set durations='{60,120}', max_per_day=1;
set role anon; 
select has_function_privilege('anon','public.rip_api(text,jsonb)','execute') as f, has_schema_privilege('anon','rip','usage') as g \gset
reset role;
select pg_temp.ok(not :'f'::boolean and not :'g'::boolean,'anon non ha accesso');
