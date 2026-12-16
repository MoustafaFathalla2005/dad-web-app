begin;
create table bayan_private.files(id uuid primary key,data text not null check(length(data)<=4000000));
alter table bayan_private.files enable row level security;
grant select,insert on bayan_private.files to service_role;
create function public.bayan_file_read(file_id uuid) returns text language sql security invoker set search_path='' as $$
select data from bayan_private.files where id=file_id $$;
create function public.bayan_file_add(file_id uuid,file_data text) returns boolean language sql security invoker set search_path='' as $$
with added as (insert into bayan_private.files values(file_id,file_data) returning id) select exists(select from added) $$;
revoke all on function public.bayan_file_read(uuid),public.bayan_file_add(uuid,text) from public,anon,authenticated;
grant execute on function public.bayan_file_read(uuid),public.bayan_file_add(uuid,text) to service_role;
commit;