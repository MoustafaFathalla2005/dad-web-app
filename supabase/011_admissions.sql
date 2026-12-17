-- Enquiries are kept out of classroom snapshots and exam writes.
create table bayan_private.admissions(
 id text primary key, owner text not null, grade integer not null check(grade between 0 and 11),
 created bigint not null, state text not null check(state in ('new','contacted','confirmed','closed')),
 source text not null, details jsonb not null
);
alter table bayan_private.admissions enable row level security;
create policy admissions_backend on bayan_private.admissions to anon
 using ((select bayan_private.server_allowed())) with check ((select bayan_private.server_allowed()));
grant select,insert,update,delete on bayan_private.admissions to anon,service_role;
create index admission_owner on bayan_private.admissions(owner,grade,created desc);
create index admission_rate on bayan_private.admissions(source,created);
create function public.bayan_catalog() returns jsonb language sql stable security invoker set search_path='' as $$
 with main as (select body::jsonb d from bayan_private.school where id=1),
 faculty as (
 select 'F' id, coalesce(d->'primary','{}'::jsonb) x from main where coalesce(d->>'facultyHash','')<>''
 union all select id,item from bayan_private.teachers where coalesce(item->>'hash','')<>''
 )
 select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',case when id='F' then 'فتح الله عمر' else x->>'name' end,
 'subject',coalesce(x->>'subject','اللغة العربية'),'levels',coalesce(x->'levels','[0,1,2,3,4,5,6,7,8,9,10,11]'::jsonb)) order by id),'[]'::jsonb)
 from faculty where not coalesce((x->>'disabled')::boolean,false) and coalesce((x->>'listed')::boolean,id='F')
$$;
create function public.bayan_admissions(action_in text,p jsonb) returns jsonb language plpgsql security invoker set search_path='' as $$
declare ts bigint:=floor(extract(epoch from clock_timestamp())*1000); newstate text:=p->>'state';
begin
 if action_in='request' then
  perform pg_advisory_xact_lock(44812894);
  if not exists(select 1 from jsonb_array_elements(public.bayan_catalog()) t where t->>'id'=p->>'owner' and t->'levels' @> jsonb_build_array(p->'grade')) then return '"unavailable"'; end if;
  if (select count(*) from bayan_private.admissions where source=p->>'source' and created>ts-3600000)>=8 then return '"limited"'; end if;
  if exists(select 1 from bayan_private.admissions where owner=p->>'owner' and grade=(p->>'grade')::int and details->>'phone'=p->>'phone' and details->>'name'=p->>'name' and state<>'closed' and created>ts-86400000) then return '"ok"'; end if;
  insert into bayan_private.admissions values (p->>'id',p->>'owner',(p->>'grade')::int,ts,'new',p->>'source',p-'source');
  return '"ok"';
 end if;
 if action_in='change' then
  update bayan_private.admissions set state=newstate,details=details||jsonb_build_object('slot',p->'slot') where id=p->>'id' and state=p->>'previous'
  and (p->>'admin'='true' or (owner=p->>'owner' and p->'levels' @> jsonb_build_array(grade)));
  return to_jsonb(found);
 end if;
 if action_in='count' then
  return (select to_jsonb(count(*)) from bayan_private.admissions where state='new'
   and (p->>'admin'='true' or (owner=p->>'owner' and p->'levels' @> jsonb_build_array(grade))));
 end if;
 if action_in='list' then
  return (select coalesce(jsonb_agg(details||jsonb_build_object('state',state,'created',created) order by created desc),'[]'::jsonb)
   from bayan_private.admissions where p->>'admin'='true' or (owner=p->>'owner' and p->'levels' @> jsonb_build_array(grade)));
 end if;
 raise exception 'unknown action';
end $$;
revoke all on function public.bayan_catalog(),public.bayan_admissions(text,jsonb) from public,authenticated;
grant execute on function public.bayan_catalog(),public.bayan_admissions(text,jsonb) to anon,service_role;
notify pgrst,'reload schema';