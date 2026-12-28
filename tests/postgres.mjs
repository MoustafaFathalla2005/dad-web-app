import {PGlite} from '@electric-sql/pglite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const db=new PGlite()
const sql=n=>fs.readFileSync('supabase/'+n+'.sql','utf8')
try{
 await db.exec('create role anon;create role authenticated;create role service_role bypassrls;'+sql('001_bayan')+sql('002_files')+sql('003_server_access').replace('__SERVER_DIGEST__','fake')+'create or replace function bayan_private.server_allowed() returns boolean language sql as $$select true$$;')
 await db.exec(sql('016_daily_mail')+sql('017_request_windows'))
 const windowCheck=async key=>(await db.query('select public.bayan_check_window($1) ok',[key.repeat(64)])).rows[0].ok
 for(let i=0;i<15;i++)assert.equal(await windowCheck('a'),true)
 assert.equal(await windowCheck('a'),false)
 assert.equal(await windowCheck('b'),true)
 await db.exec("update bayan_private.request_windows set hits=array[now()-interval '65 seconds']")
 assert.equal(await windowCheck('a'),true)
 console.log('Shared login window limit, separation and expiry OK')
 const claim=async (source,op)=>(await db.query('select public.bayan_daily_mail($1,$2) as ok',[source,op])).rows[0].ok
 assert.equal(await claim('cloud','claim'),true)
 assert.equal(await claim('local','claim'),false)
 assert.equal(await claim('local','sent'),false)
 assert.equal(await claim('cloud','sent'),true)
 assert.equal(await claim('cloud','sent'),false)
 console.log('Daily delivery reservation and sender isolation verified')
 const obj={schoolPayroll:{'2025-03':{rates:{F:8000},allocation:{},work:[],payments:[]}},programs:[{id:'sample',sessions:[],ledger:[]}],privatePeople:[{id:'D:sample',role:'student'}],students:[{id:'a',work:{e:{start:1}},fees:{m:80},days:{d:'y'},submissions:{t:{score:10}}},{id:'b',work:{},fees:{},days:{}}],exams:[{id:'e'}],events:[{seq:1},{label:'old'}],lessons:[],teachers:[],assistants:[],tasks:[],slots:[],sequence:1}
 await db.query('update bayan_private.school set body=$1',[JSON.stringify(obj)])
 await db.exec("insert into bayan_private.files values(gen_random_uuid(), 'test')")
 await db.exec(sql('004_recovery'))
 await db.exec('begin;'+sql('006_split')+'commit;')
 await db.exec(sql('010_light_reads')+sql('014_notification_dismissals')+sql('011_admissions'))
 await db.exec(`insert into bayan_private.teachers values('sample',1,'{"name":"Demo","hash":"test","listed":true,"levels":[0]}')`)
 await db.exec('set role anon')
 const book=async (action,p)=>(await db.query('select public.bayan_admissions($1,$2) val',[action,JSON.stringify(p)])).rows[0].val
 const request={id:'sample',owner:'sample',grade:0,name:'A',phone:'test',source:'fake'}
 assert.equal(await book('request',request),'ok')
 assert.equal(await book('request',request),'ok')
 assert.equal(await book('request',{...request,grade:1}),'unavailable')
 assert.equal((await book('list',{admin:true})).length,1)
 assert.equal((await book('list',{owner:'else',levels:[0]})).length,0)
 assert.equal(await book('change',{owner:'else',levels:[0],id:'sample',previous:'new',state:'confirmed'}),false)
 assert.equal(await book('change',{owner:'sample',levels:[0],id:'sample',previous:'new',state:'confirmed'}),true)
 await db.exec("reset role; delete from bayan_private.teachers where id='sample'")
 await db.exec(sql('013_personal_menu'))
 const menus=async (account,patch=null)=>(await db.query('select public.bayan_menu($1,$2) prefs',[account,patch?JSON.stringify(patch):null])).rows[0].prefs
 await db.exec('set role anon')
 await menus('F',{favorites:[3,4]})
 await menus('F',{compact:true})
 assert.deepEqual(await menus('F'),{favorites:[3,4],compact:true})
 assert.deepEqual(await menus('F:second'),{})
 await db.exec('reset role')
 await db.exec(sql('012_watch'))
 await db.exec(sql('015_restore_drill'))
 assert.equal((await db.query('select * from bayan_recovery.drills')).rows[0].ok,true)
 await db.exec('begin;update bayan_recovery.files set data=data||data')
 assert.equal((await db.query('select bayan_recovery.drill() ok')).rows[0].ok,false)
 await db.exec('rollback')
 assert.equal((await db.query("select payload->'F'->>'compact' val from bayan_recovery.menus")).rows[0].val,'true')
 await db.exec(fs.readFileSync('tests/restore.sql','utf8'))
 assert.equal((await db.query("select public.bayan_watch()->>'healthy' ok")).rows[0].ok,'true')
 assert.equal((await db.query("select count(*) n from bayan_recovery.requests r, lateral jsonb_populate_recordset(null::bayan_private.admissions,r.payload) a where a.id='sample'")).rows[0].n,1)
 await db.exec("begin;update bayan_recovery.requests set payload='[]'")
 assert.equal((await db.query("select public.bayan_watch()->>'healthy' ok")).rows[0].ok,'false')
 await db.exec("rollback")
 console.log('Admissions catalog, duplicate handling and role filters passed')
 const read=async()=>JSON.parse((await db.query("select public.bayan_read()->>'body' data")).rows[0].data)
 await db.exec('set role anon')
 assert.deepEqual(await read(),obj)
 obj.students[0].work.e.draft=[0,'essay']
 obj.events.unshift({seq:++obj.sequence})
 const save=async v=>(await db.query('select public.bayan_save($1,$2) ok',[v,JSON.stringify(obj)])).rows[0].ok
 assert(await save(1));assert(!await save(1));assert.deepEqual(await read(),obj)
 await db.exec("reset role;select bayan_recovery.capture();create temp table recovered as select data from bayan_recovery.files")
 assert.equal((await db.query("select data from recovered")).rows[0].data,'test')
 await db.exec(sql('007_attempts'))
 obj.exams[0]={id:'e',title:'test',g:1,minutes:1,q:[{options:['1','2','3','4'],key:0},{options:[]},{options:['a','b','c','d'],key:2}]}
 obj.students[0].work.e={start:Date.now()}
 obj.students[1].work.e={start:1}
 await db.exec('set role anon')
 assert(await save(2))
 assert((await db.query("select public.bayan_draft(3,'a','e','[0,\"essay\",null]') ok")).rows[0].ok)
 assert.equal(JSON.parse((await db.query("select public.bayan_attempt('a','e')->>'body' b")).rows[0].b).students[0].work.e.draft[1],'essay')
 await db.exec("reset role;update bayan_private.work set item=jsonb_set(item,'{start}','1')")
 for(const n of [2,0])assert.equal((await db.query('select bayan_private.finish_due() n')).rows[0].n,n)
 const finished=await read()
 assert.equal(finished.students[0].work.e.score,1)
 assert.deepEqual(finished.students[1].work.e.answers,[null,'',null])
 assert.equal(finished.events.length,5)
 Object.assign(obj,finished);assert(await save(5));assert.deepEqual(await read(),finished)
 await db.exec(sql('009_parallel'))
 const started=Date.now(),until=started+28800000
 obj.students=Array.from({length:600},(_,i)=>({id:String(i),g:Math.floor(i/50),days:{},fees:{},work:{['e'+Math.floor(i/50)]:{start:started}}}))
 obj.exams=Array.from({length:12},(_,g)=>({...obj.exams[0],id:'e'+g,g,minutes:30}))
 assert(await save(6))
 await db.exec('set role anon')
 const write=(s,i)=>db.query("select public.bayan_save_answer($1,$2,$3,$4,$5,null) ok",[s.id,'e'+s.g,JSON.stringify([0,'answer '+i,null]),until,started])
 const results=await Promise.all(obj.students.map(write))
 assert.equal(results.filter(r=>r.rows[0].ok).length,600)
 assert.equal((await write(obj.students[0],0)).rows[0].ok,false)
 const saved=await read()
 saved.students.forEach((s,i)=>assert.equal(s.work['e'+s.g].draft[1],'answer '+i))
 console.log('600 queued individual saves verified in ms',Date.now()-started)
 const {randomUUID,createHash,randomBytes}=await import('node:crypto')
 const {pathToFileURL}=await import('node:url')
 const handler=(await import(pathToFileURL(process.cwd()+'/api/school.js'))).default
 for(const k of ['KEY','SECRET','DATABASE_SECRET','TEACHER_HASH','VAULT_KEY'])process.env['BAYAN_'+k]=randomBytes(32).toString('hex')
 const code=randomUUID(),id=randomUUID()
 const sample={...obj,students:[{id,g:0,work:{e0:{start:Date.now()}},username:'example',hash:createHash('sha256').update(code).digest('hex')}]}
 assert((await db.query('select public.bayan_save(607,$1) ok',[JSON.stringify(sample)])).rows[0].ok)
 let cookie='',binding=randomBytes(32).toString('hex')
 globalThis.fetch=async(url,opts)=>{
  const rpc=url.split('/').pop(),input=JSON.parse(opts.body)
  assert(['bayan_read','bayan_attempt','bayan_save_answer','bayan_check_window'].includes(rpc))
  const args=Object.keys(input).map((k,i)=>k+'=> $'+(i+1)).join(',')
  const values=Object.values(input).map(x=>Array.isArray(x)?JSON.stringify(x):x)
  const value=(await db.query('select public.'+rpc+'('+args+') value',values)).rows[0].value
  return Response.json(value)
 }
 async function post(body){
  let value
  const res={setHeader(k,v){if(k==='Set-Cookie')cookie=v.split(';')[0]},end(x){value=JSON.parse(x)}}
  await handler({method:'POST',headers:{'content-type':'application/json','x-bayan':'1','x-bayan-page':binding,cookie},body},res)
  assert.equal(res.statusCode,200)
  return value
 }
 await post({op:'login',role:'S',username:'example',code})
 for(const v of ['first','second']){
  assert((await post({op:'draft',exam:'e0',answers:[0,v,null]})).saved)
  assert.equal((await post({op:'state'})).students[0].work.e0.draft[1],v)
 }
 const {act,view}=await import(pathToFileURL(process.cwd()+'/public/core.js'))
 const record=await read()
 record.facultyHash='active'
 const member=record.students[0]
 member.fees={'2026-12':40}
 member.days={}
 const run=(op,fields)=>act(record,'T',{op,g:0,...fields})
 run('cohort',{name:'Class A',fee:200,members:[id]})
 const batch=record.groups[0].id
 run('installment',{batch,id,month:'2026-12',amount:80,ref:'one'})
 run('installment',{batch,id,month:'2026-12',amount:120,ref:'two'})
 run('roll',{batch,date:'2025-01-01',values:{[id]:'حاضر'}})
 run('expense',{month:'2026-12',title:'paper',amount:25,ref:'three'})
 run('lesson',{batch,title:'Group lesson',text:'test'})
 const ver=(await db.query('select v from bayan_private.school')).rows[0].v
 assert((await db.query('select public.bayan_save($1,$2) ok',[ver,JSON.stringify(record)])).rows[0].ok)
 const again=await read()
 assert.deepEqual(again,JSON.parse(JSON.stringify(record)))
 assert.equal(view(again,'T').students[0].fees[batch+':2026-12'],200)
 assert.equal(view(again,'T').students[0].fees['2026-12'],40)
 assert.equal(view(again,id).lessons[0].recipients,undefined)
 const lean=JSON.parse((await db.query("select public.bayan_student_inbox($1)->>'body' as body",[id])).rows[0].body)
 assert.equal(lean.students.length,1)
 assert.equal(lean.students[0].hash,undefined)
 assert.deepEqual((await import('../public/core.js')).inbox(lean,id),view(again,id).inbox)
 assert.deepEqual((await db.query('select public.bayan_contacts() as info')).rows[0].info,{})
 console.log('Student inbox and contact projection verified')
 console.log('Cohort, fees, ledger, receipt and attendance persisted in Postgres')
 console.log('API to Postgres draft path passed')
 console.log('Roundtrip, permissions, draft, stale version and file recovery passed')
}catch(e){console.log(e.message,e.where,e.position);process.exitCode=1}
await db.close()
