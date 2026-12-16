begin;
create schema bayan_private;
revoke all on schema bayan_private from public,anon,authenticated;
create table bayan_private.school(id int primary key check(id=1),v bigint not null,body text not null);
alter table bayan_private.school enable row level security;
insert into bayan_private.school values(1,0,'');
grant usage on schema bayan_private to service_role;
grant select,update on bayan_private.school to service_role;
create function public.bayan_read() returns jsonb language sql security invoker set search_path='' as $$
select to_jsonb(s) from bayan_private.school s where id=1 $$;
create function public.bayan_save(version_in bigint,data_in text) returns boolean language sql security invoker set search_path='' as $$
with changed as (update bayan_private.school set v=v+1,body=data_in where id=1 and v=version_in returning id) select exists(select from changed) $$;
revoke all on function public.bayan_read(),public.bayan_save(bigint,text) from public,anon,authenticated;
grant execute on function public.bayan_read(),public.bayan_save(bigint,text) to service_role;
commit;