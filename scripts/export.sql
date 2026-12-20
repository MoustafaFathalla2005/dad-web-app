-- Latest successfully restored daily snapshot, encrypted before leaving Postgres.
with latest as (
 select s.* from bayan_recovery.snapshots s
 where s.id=(select max(id) from bayan_recovery.snapshots)
 and s.created_at>now()-interval '26 hours'
 and exists(select from bayan_recovery.drills d where d.snapshot=s.id and d.ok)
), pack as (
 select jsonb_build_object(
  'format',2,'v',s.version,'created',s.created_at,'body',s.payload,'digest',encode(s.checksum,'hex'),
  'requests',r.payload::text,'requestsDigest',encode(r.checksum,'hex'),
  'menus',m.payload::text,'menusDigest',encode(m.checksum,'hex'),
  'fileCount',cardinality(s.file_ids),'files',coalesce((
    select jsonb_agg(jsonb_build_object('id',f.id,'data',f.data,'digest',encode(f.digest,'hex')))
    from bayan_recovery.files f where f.id=any(s.file_ids)
  ),'[]'::jsonb)
 ) as payload from latest s join bayan_recovery.requests r on r.snapshot=s.id
 join bayan_recovery.menus m on m.snapshot=s.id
)
select replace(encode(extensions.pgp_pub_encrypt(payload::text,decode('PUBLIC_KEY_BASE64','base64'),'cipher-algo=aes256,compress-algo=1'),'base64'),chr(10),'') as encrypted from pack;
