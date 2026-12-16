begin;
create temporary table chosen as select * from bayan_recovery.snapshots order by id desc limit 1;
create temporary table recovered_school as select version v,payload body from chosen;
create temporary table recovered_files as select id,data from bayan_recovery.files where id in (select unnest(file_ids) from chosen);
do $$
begin
 if not exists(select 1 from chosen c join recovered_school r on c.version=r.v where sha256(convert_to(r.body,'UTF8'))=c.checksum and jsonb_typeof(r.body::jsonb->'students')='array') then raise exception 'Invalid snapshot'; end if;
 if (select count(*) from recovered_files)<>(select cardinality(file_ids) from chosen) or exists(
 select 1 from recovered_files f join bayan_recovery.files b using(id) where sha256(convert_to(f.data,'UTF8'))<>b.digest) then raise exception 'File mismatch'; end if;
end $$;
select (select v from recovered_school) as verified_version,(select count(*) from recovered_files) as verified_files;
rollback;