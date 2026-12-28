import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import {randomBytes,createHash} from 'node:crypto'
const sql=name=>readFileSync(new URL('../supabase/'+name+'.sql',import.meta.url),'utf8')

// No external connection, disk writes, schedulers or application secrets.
export async function rehearse(pack){
 const db=new PGlite()
 const secret=randomBytes(32).toString('hex')
 const hash=createHash('sha256').update(secret).digest('hex')
 let phase='schema'
 const requireOK=value=>{if(!value)throw Error('mismatch')}
 const check=async(q,args=[])=>requireOK((await db.query(q,args)).rows[0]?.ok===true)
 try{
  await db.exec('create role anon;create role authenticated;create role service_role bypassrls;'+sql('001_bayan')+sql('002_files')+sql('003_server_access').replace('__SERVER_DIGEST__',hash))
  phase='split school'
  await db.query('update bayan_private.school set v=$1,body=$2',[pack.v,pack.body])
  await db.exec(sql('004_recovery')+'begin;'+sql('006_split')+'commit;'+sql('007_attempts')+sql('009_parallel')+sql('010_light_reads')+sql('011_admissions')+sql('013_personal_menu')+sql('014_notification_dismissals')+sql('016_daily_mail')+sql('017_request_windows'))
  await db.query('update bayan_private.school set v=$1',[pack.v])
  await check("select (public.bayan_read()->>'v')::bigint=$1 ok",[pack.v])
  phase='attachment references'
  const school=JSON.parse(pack.body)
  const ids=new Set(pack.files.map(f=>f.id))
  for(const lesson of [...(school.lessons||[]),...(school.tasks||[]),...(school.exams||[])]){
   for(const id of [lesson.audio,lesson.pdf])if(id)requireOK(ids.has(id))
  }
  for(const pupil of school.students){
   for(const sub of Object.values(pupil.submissions||{}))if(sub.pdf)requireOK(ids.has(sub.pdf))
  }
  phase='files and contacts'
  await db.query('insert into bayan_private.files select id,data from jsonb_to_recordset($1::jsonb) f(id uuid,data text)',[JSON.stringify(pack.files)])
  await db.query('insert into bayan_private.admissions select * from jsonb_populate_recordset(null::bayan_private.admissions,$1::jsonb)',[pack.requests])
  await db.query('insert into bayan_private.menu_preferences select * from jsonb_each($1::jsonb)',[pack.menus])
  phase='privacy'
  await db.exec('set role anon')
  await check('select not exists(select from bayan_private.school) and not exists(select from bayan_private.students) and not exists(select from bayan_private.files) and not exists(select from bayan_private.admissions) and not exists(select from bayan_private.menu_preferences) ok')
  await db.query("select set_config('request.headers',$1,false)",[JSON.stringify({'x-bayan-db':secret})])
  phase='school comparison'
  await check("select (public.bayan_read()->>'body')::jsonb=$1::jsonb ok",[pack.body])
  phase='file comparison'
  await check('select count(*)=$2 and coalesce(bool_and(public.bayan_file_read(id)=data),true) ok from jsonb_to_recordset($1::jsonb) f(id uuid,data text)',[JSON.stringify(pack.files),pack.fileCount])
  phase='admissions and preferences comparison'
  await check("select coalesce(jsonb_agg(to_jsonb(a) order by id),'[]')=coalesce((select jsonb_agg(x order by x->>'id') from jsonb_array_elements($1::jsonb) x),'[]') ok from bayan_private.admissions a",[pack.requests])
  await check("select coalesce(jsonb_object_agg(account,settings),'{}')=$1::jsonb ok from bayan_private.menu_preferences",[pack.menus])
  console.log('PostgreSQL reconstruction, access boundaries and all payloads matched')
 }catch{throw Error('Isolated rehearsal failed at '+phase)}
 finally{await db.close()}
}
