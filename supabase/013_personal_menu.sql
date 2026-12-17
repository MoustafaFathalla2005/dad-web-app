create table bayan_private.menu_preferences(
 account text primary key, settings jsonb not null default '{}'::jsonb,
 check(jsonb_typeof(settings)='object' and octet_length(settings::text)<=4096)
);
alter table bayan_private.menu_preferences enable row level security;
create policy menu_backend on bayan_private.menu_preferences to anon
 using ((select bayan_private.server_allowed())) with check ((select bayan_private.server_allowed()));
grant select,insert,update on bayan_private.menu_preferences to anon,service_role;
create function public.bayan_menu(account_in text,patch_in jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare result jsonb;
begin
 if patch_in is null then
  select settings into result from bayan_private.menu_preferences where account=account_in;
 else
  insert into bayan_private.menu_preferences as m(account,settings) values(account_in,patch_in)
  on conflict(account) do update set settings=m.settings||excluded.settings
  returning settings into result;
 end if;
 return coalesce(result,'{}'::jsonb);
end $$;
revoke all on function public.bayan_menu(text,jsonb) from public,authenticated;
grant execute on function public.bayan_menu(text,jsonb) to anon,service_role;

create table bayan_recovery.menus(
 snapshot bigint primary key references bayan_recovery.snapshots(id) on delete cascade,
 payload jsonb not null, checksum bytea not null);
alter table bayan_recovery.menus enable row level security;
create function bayan_recovery.archive_menus() returns trigger language plpgsql set search_path='' as $$
declare data jsonb;
begin
 select coalesce(jsonb_object_agg(account,settings),'{}') into data from bayan_private.menu_preferences;
 insert into bayan_recovery.menus values(new.id,data,sha256(convert_to(data::text,'UTF8')));
 return new;
end $$;
revoke all on function bayan_recovery.archive_menus() from public;
create trigger archive_menus after insert on bayan_recovery.snapshots for each row execute function bayan_recovery.archive_menus();
notify pgrst,'reload schema';