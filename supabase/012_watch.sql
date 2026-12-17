-- Attach a separate, cascading archive to each school restore point.
create table bayan_recovery.requests(
 snapshot bigint primary key references bayan_recovery.snapshots(id) on delete cascade,
 payload jsonb not null, checksum bytea not null);
alter table bayan_recovery.requests enable row level security;
create function bayan_recovery.archive_requests() returns trigger language plpgsql set search_path='' as $$
declare data jsonb;
begin
 select coalesce(jsonb_agg(to_jsonb(a) order by id),'[]') into data from bayan_private.admissions a;
 insert into bayan_recovery.requests values(new.id,data,sha256(convert_to(data::text,'UTF8')));
 return new;
end $$;
revoke all on function bayan_recovery.archive_requests() from public;
create trigger archive_requests after insert on bayan_recovery.snapshots for each row execute function bayan_recovery.archive_requests();

create function public.bayan_watch() returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 if bayan_private.server_allowed() is not true then raise exception 'denied'; end if;
 select jsonb_build_object('at',s.created_at,'healthy',coalesce(
 s.created_at>now()-interval '26 hours' and sha256(convert_to(s.payload,'UTF8'))=s.checksum
 and jsonb_typeof(s.payload::jsonb->'students')='array'
 and sha256(convert_to(a.payload::text,'UTF8'))=a.checksum
 and not exists(select from unnest(s.file_ids) i left join bayan_recovery.files f on f.id=i
 where f.id is null or sha256(convert_to(f.data,'UTF8'))<>f.digest),false))
 into result from bayan_recovery.snapshots s left join bayan_recovery.requests a on a.snapshot=s.id
 order by s.id desc limit 1;
 return result;
end $$;
revoke all on function public.bayan_watch() from public,authenticated;
grant execute on function public.bayan_watch() to anon;
select bayan_recovery.capture('daily');
notify pgrst,'reload schema';
