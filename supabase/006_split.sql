-- Retain the versioned RPC contract during the transition.
lock table bayan_private.school in access exclusive mode;
select bayan_recovery.capture('cutover');
do $ddl$
declare k text;
begin
 foreach k in array array['students','teachers','assistants','lessons','exams','tasks','slots','events'] loop
  execute format('create table bayan_private.%I (id text primary key, pos bigint not null, item jsonb not null)',k);
 end loop;
 foreach k in array array['work','days','fees','submissions'] loop
  execute format('create table bayan_private.%I (student text references bayan_private.students(id) on delete cascade, key text, item jsonb not null, primary key(student,key))',k);
 end loop;
 foreach k in array array['students','teachers','assistants','lessons','exams','tasks','slots','events','work','days','fees','submissions'] loop
  execute format('alter table bayan_private.%I enable row level security',k);
  execute format('revoke all on bayan_private.%I from public,authenticated,anon',k);
  execute format('grant select,insert,update,delete on bayan_private.%I to anon,service_role',k);
  execute format('create policy backend on bayan_private.%I to anon using ((select bayan_private.server_allowed())) with check ((select bayan_private.server_allowed()))',k);
 end loop;
end $ddl$;

create or replace function public.bayan_save(version_in bigint,data_in text) returns boolean
language plpgsql security invoker set search_path='' as $$
declare d jsonb; k text; parts text[]:=array['students','teachers','assistants','lessons','exams','tasks','slots','events'];
begin
 perform 1 from bayan_private.school where id=1 and v=version_in for update;
 if not found then return false; end if;
 d:=data_in::jsonb;
 if not (d ?& array['students','events','exams','lessons']) then raise exception 'Incomplete school'; end if;
 foreach k in array parts loop
  execute format($sql$
   with src as materialized (
    select case when $2='events' then coalesce('seq:'||(x->>'seq'),'legacy:'||(n-jsonb_array_length($1))) else x->>'id' end id,
     case when $2 in ('events','lessons','exams','tasks') then n-jsonb_array_length($1) else n end pos,
     case when $2='students' then (x-array['work','days','fees','submissions']) ||
       jsonb_strip_nulls(jsonb_build_object('work',case when x?'work' then '{}'::jsonb end,'days',case when x?'days' then '{}'::jsonb end,'fees',case when x?'fees' then '{}'::jsonb end,'submissions',case when x?'submissions' then '{}'::jsonb end))
     else x end item from jsonb_array_elements($1) with ordinality a(x,n)
   ), gone as (delete from bayan_private.%1$I t where not exists(select from src s where s.id=t.id))
   insert into bayan_private.%1$I as t select s.* from src s left join bayan_private.%1$I o using(id)
   where o.id is null or (o.pos,o.item) is distinct from (s.pos,s.item)
   on conflict(id) do update set item=excluded.item,pos=excluded.pos
  $sql$,k) using d->k,k;
 end loop;
 foreach k in array array['work','days','fees','submissions'] loop
  execute format($sql$
   with src as materialized (select x->>'id' student,y.key,y.value item from jsonb_array_elements($1) x cross join lateral jsonb_each(x->$2) y),
   gone as (delete from bayan_private.%1$I t where not exists(select from src s where s.student=t.student and s.key=t.key))
   insert into bayan_private.%1$I as t select s.* from src s left join bayan_private.%1$I o using(student,key)
   where o.item is distinct from s.item
   on conflict(student,key) do update set item=excluded.item
  $sql$,k) using d->'students',k;
 end loop;
 update bayan_private.school set v=v+1,body=((d-parts)||jsonb_build_object('_parts',array(select unnest(parts) intersect select jsonb_object_keys(d))))::text where id=1;
 return found;
end $$;

create or replace function public.bayan_read() returns jsonb
language plpgsql stable security invoker set search_path='' as $$
declare d jsonb; n bigint; k text; rows_json jsonb;
begin
 select body::jsonb,v into d,n from bayan_private.school where id=1;
 if not found then return null; end if;
 foreach k in array array['teachers','assistants','lessons','exams','tasks','slots','events'] loop
  if d->'_parts'?k then
   execute format('select coalesce(jsonb_agg(item order by pos),''[]''::jsonb) from bayan_private.%I',k) into rows_json;
   d:=jsonb_set(d,array[k],rows_json);
  end if;
 end loop;
 select coalesce(jsonb_agg(s.item ||
  case when s.item?'work' then jsonb_build_object('work',coalesce((select jsonb_object_agg(key,item) from bayan_private.work where student=s.id),'{}')) else '{}' end ||
  case when s.item?'days' then jsonb_build_object('days',coalesce((select jsonb_object_agg(key,item) from bayan_private.days where student=s.id),'{}')) else '{}' end ||
  case when s.item?'fees' then jsonb_build_object('fees',coalesce((select jsonb_object_agg(key,item) from bayan_private.fees where student=s.id),'{}')) else '{}' end ||
  case when s.item?'submissions' then jsonb_build_object('submissions',coalesce((select jsonb_object_agg(key,item) from bayan_private.submissions where student=s.id),'{}')) else '{}' end
  order by s.pos),'[]') into rows_json from bayan_private.students s;
 return jsonb_build_object('id',1,'v',n,'body',jsonb_set(d-'_parts','{students}',rows_json)::text);
end $$;
do $check$
declare old_data text; ver bigint;
begin
 select body,v into old_data,ver from bayan_private.school where id=1;
 if not public.bayan_save(ver,old_data) then raise exception 'Save failed'; end if;
 if (public.bayan_read()->>'body')::jsonb is distinct from old_data::jsonb then
  raise exception 'Round trip mismatch';
 end if;
end $check$;