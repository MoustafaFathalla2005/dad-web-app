create schema bayan_recovery;
revoke all on schema bayan_recovery from public,anon,authenticated;
create table bayan_recovery.snapshots(
 id bigint generated always as identity primary key, created_at timestamptz default now(), label text not null,
 version bigint not null, payload text not null, checksum bytea not null, file_ids uuid[] not null);
create table bayan_recovery.files(id uuid primary key,data text not null,digest bytea not null);
alter table bayan_recovery.files enable row level security;
alter table bayan_recovery.snapshots enable row level security;
create function bayan_recovery.capture(tag text default 'daily') returns bigint language plpgsql set search_path='' as $$
declare s jsonb; n bigint;
begin
 perform pg_advisory_xact_lock(43856123);
 perform 1 from bayan_private.school where id=1 for share;
 s:=public.bayan_read();
 if nullif(s->>'body','') is null then raise exception 'Empty school'; end if;
 insert into bayan_recovery.files select f.id,f.data,sha256(convert_to(f.data,'UTF8')) from bayan_private.files f
 where not exists(select from bayan_recovery.files b where b.id=f.id);
 insert into bayan_recovery.snapshots(label,version,payload,checksum,file_ids)
 values(tag,(s->>'v')::bigint,s->>'body',sha256(convert_to(s->>'body','UTF8')),array(select id from bayan_private.files)) returning id into n;
 delete from bayan_recovery.snapshots where label='daily' and created_at<now()-interval '14 days';
 return n;
end $$;
revoke all on function bayan_recovery.capture(text) from public;
select bayan_recovery.capture('before_split');