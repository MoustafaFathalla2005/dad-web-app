-- Server-only, no raw IPs, usernames, or student IDs.
create table bayan_private.request_windows(
 bucket text primary key check(length(bucket)=64),
 hits timestamptz[] not null,
 expires timestamptz not null
);
alter table bayan_private.request_windows enable row level security;
revoke all on bayan_private.request_windows from public,anon,authenticated;
create index request_windows_expiry on bayan_private.request_windows(expires);
create function public.bayan_check_window(bucket_in text) returns boolean
language plpgsql security definer set search_path='' as $$
declare
 t timestamptz;
 active timestamptz[];
begin
 if bayan_private.server_allowed() is not true then raise exception 'denied'; end if;
 if bucket_in is null or bucket_in !~ '^[0-9a-f]{64}$' then return false; end if;
 insert into bayan_private.request_windows values(bucket_in,'{}',clock_timestamp()+interval '1 minute')
 on conflict do nothing;
 select hits into active from bayan_private.request_windows where bucket=bucket_in for update;
 if not found then return false; end if;
 t:=clock_timestamp();
 active:=array(select h from unnest(active) as h where h>t-interval '1 minute');
 if cardinality(active)>=15 then return false; end if;
 update bayan_private.request_windows set hits=array_append(active,t),expires=t+interval '1 minute' where bucket=bucket_in;
 return true;
end $$;
revoke all on function public.bayan_check_window(text) from public,authenticated;
grant execute on function public.bayan_check_window(text) to anon;
notify pgrst,'reload schema';

do $$ begin
 if exists(select from pg_extension where extname='pg_cron') then
  execute $job$select cron.schedule('bayan-request-window-prune','*/15 * * * *','delete from bayan_private.request_windows where expires < now()')$job$;
 end if;
end $$;
