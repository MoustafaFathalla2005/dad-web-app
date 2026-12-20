create table bayan_private.daily_mail(
 report_day date primary key,
 source text not null check(source in ('cloud','local')),
 reserved_at timestamptz not null default now(),
 sent_at timestamptz
);
alter table bayan_private.daily_mail enable row level security;
revoke all on bayan_private.daily_mail from public,anon,authenticated;
create function public.bayan_daily_mail(source_in text,action_in text) returns boolean
language plpgsql security definer set search_path='' as $$
declare today date:=(now() at time zone 'Africa/Cairo')::date;
begin
 if bayan_private.server_allowed() is not true then raise exception 'denied'; end if;
 if action_in='claim' then
  insert into bayan_private.daily_mail(report_day,source) values(today,source_in) on conflict do nothing;
 elsif action_in='sent' then
  update bayan_private.daily_mail set sent_at=now() where report_day=today and source=source_in and sent_at is null;
 else raise exception 'unknown action'; end if;
 return found;
end $$;
revoke all on function public.bayan_daily_mail(text,text) from public,authenticated;
grant execute on function public.bayan_daily_mail(text,text) to anon;
notify pgrst,'reload schema';
