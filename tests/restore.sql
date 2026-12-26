begin;
create temporary table chosen as select * from bayan_recovery.snapshots order by id desc limit 1;
create temporary table recovered_school as select version v,payload body from chosen;
create temporary table recovered_files as select id,data from bayan_recovery.files where id in (select unnest(file_ids) from chosen);
create temporary table recovered_requests as select a.* from chosen c join bayan_recovery.requests r on r.snapshot=c.id cross join lateral jsonb_populate_recordset(null::bayan_private.admissions,r.payload) a;
create temporary table recovered_menus as select entry.key,entry.value from chosen c join bayan_recovery.menus m on m.snapshot=c.id cross join lateral jsonb_each(m.payload) entry;
do $$
begin
 if not exists(select from chosen c join bayan_recovery.menus m on m.snapshot=c.id) or exists(select from chosen c join bayan_recovery.menus m on m.snapshot=c.id where sha256(convert_to(m.payload::text,'UTF8'))<>m.checksum or m.payload<>coalesce((select jsonb_object_agg(key,value) from recovered_menus),'{}'::jsonb)) then raise exception 'Menu mismatch'; end if;
 if not exists(select from chosen c join bayan_recovery.requests r on r.snapshot=c.id where sha256(convert_to(r.payload::text,'UTF8'))=r.checksum and jsonb_array_length(r.payload)=(select count(*) from recovered_requests)) then raise exception 'Request mismatch'; end if;
 if not exists(select 1 from chosen c join recovered_school r on c.version=r.v where sha256(convert_to(r.body,'UTF8'))=c.checksum and jsonb_typeof(r.body::jsonb->'students')='array') then raise exception 'Invalid snapshot'; end if;
 if (select count(*) from recovered_files)<>(select cardinality(file_ids) from chosen) or exists(
 select 1 from recovered_files f join bayan_recovery.files b using(id) where sha256(convert_to(f.data,'UTF8'))<>b.digest) then raise exception 'File mismatch'; end if;
end $$;
select (select v from recovered_school) as verified_version,(select count(*) from recovered_files) as verified_files;
rollback;
