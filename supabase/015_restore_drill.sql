-- Rebuild the latest snapshot in temporary relations. Never write to school tables.
create table if not exists bayan_recovery.drills(
 snapshot bigint primary key references bayan_recovery.snapshots(id) on delete cascade,
 checked_at timestamptz not null, ok boolean not null, error_code text);
alter table bayan_recovery.drills enable row level security;
revoke all on bayan_recovery.drills from public,anon,authenticated;
create or replace function bayan_recovery.drill() returns boolean language plpgsql set search_path='' as $$
declare s bayan_recovery.snapshots%rowtype; success boolean:=true; fault text;
begin
 perform pg_advisory_xact_lock(43856123);
 select * into strict s from bayan_recovery.snapshots order by id desc limit 1;
 begin
  create temporary table drill_school on commit drop as select s.payload::jsonb as body;
  create temporary table drill_students(id text primary key,record jsonb) on commit drop;
  insert into drill_students select x->>'id',x from pg_temp.drill_school cross join lateral jsonb_array_elements(body->'students') x;
  create temporary table drill_files on commit drop as select id,data from bayan_recovery.files where id=any(s.file_ids);
  create temporary table drill_requests on commit drop as select x.* from bayan_recovery.requests r cross join lateral jsonb_populate_recordset(null::bayan_private.admissions,r.payload) x where r.snapshot=s.id;
  create temporary table drill_menus on commit drop as select x.* from bayan_recovery.menus m cross join lateral jsonb_each(m.payload) x where m.snapshot=s.id;
  if sha256(convert_to(s.payload,'UTF8'))<>s.checksum or jsonb_typeof(s.payload::jsonb->'students') is distinct from 'array'
   or (select count(*) from pg_temp.drill_students)<>jsonb_array_length(s.payload::jsonb->'students')
   or (select count(*) from pg_temp.drill_files)<>cardinality(s.file_ids)
   or exists(select from pg_temp.drill_files f join bayan_recovery.files b using(id) where sha256(convert_to(f.data,'UTF8'))<>b.digest)
   or not exists(select from bayan_recovery.requests r where r.snapshot=s.id and sha256(convert_to(r.payload::text,'UTF8'))=r.checksum and jsonb_array_length(r.payload)=(select count(*) from pg_temp.drill_requests))
   or not exists(select from bayan_recovery.menus m where m.snapshot=s.id and sha256(convert_to(m.payload::text,'UTF8'))=m.checksum and m.payload=coalesce((select jsonb_object_agg(key,value) from pg_temp.drill_menus),'{}'))
  then raise exception 'restore mismatch'; end if;
  drop table pg_temp.drill_school,pg_temp.drill_students,pg_temp.drill_files,pg_temp.drill_requests,pg_temp.drill_menus;
 exception when others then success:=false;fault:=sqlstate;
 end;
 insert into bayan_recovery.drills values(s.id,clock_timestamp(),success,fault)
 on conflict(snapshot) do update set checked_at=excluded.checked_at,ok=excluded.ok,error_code=excluded.error_code;
 return success;
end $$;
revoke all on function bayan_recovery.drill() from public,anon,authenticated;
create or replace function public.bayan_watch() returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 if bayan_private.server_allowed() is not true then raise exception 'denied'; end if;
 select jsonb_build_object('at',s.created_at,'drill',d.ok,'tested',d.checked_at,'healthy',coalesce(
 s.created_at>now()-interval '26 hours' and sha256(convert_to(s.payload,'UTF8'))=s.checksum
 and jsonb_typeof(s.payload::jsonb->'students')='array'
 and sha256(convert_to(a.payload::text,'UTF8'))=a.checksum and sha256(convert_to(m.payload::text,'UTF8'))=m.checksum
 and (d.ok or (d.ok is null and s.created_at>now()-interval '45 minutes'))
 and not exists(select from unnest(s.file_ids) i left join bayan_recovery.files f on f.id=i
 where f.id is null or sha256(convert_to(f.data,'UTF8'))<>f.digest),false))
 into result from bayan_recovery.snapshots s left join bayan_recovery.requests a on a.snapshot=s.id
 left join bayan_recovery.menus m on m.snapshot=s.id left join bayan_recovery.drills d on d.snapshot=s.id order by s.id desc limit 1;
 return result;
end $$;
revoke all on function public.bayan_watch() from public,authenticated;
grant execute on function public.bayan_watch() to anon;
do $$ begin
 if exists(select from pg_extension where extname='pg_cron') then
  perform cron.schedule('bayan-restore-drill','35 1 * * *','select bayan_recovery.drill()');
 end if;
end $$;
select bayan_recovery.drill();