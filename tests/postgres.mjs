import {PGlite} from '@electric-sql/pglite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const db=new PGlite()
const sql=n=>fs.readFileSync('supabase/'+n+'.sql','utf8')
try{
 await db.exec('create role anon;create role authenticated;create role service_role bypassrls;'+sql('001_bayan')+sql('002_files')+sql('003_server_access').replace('__SERVER_DIGEST__','fake')+'create or replace function bayan_private.server_allowed() returns boolean language sql as $$select true$$;')
 const obj={students:[{id:'a',work:{e:{start:1}},fees:{m:80},days:{d:'y'},submissions:{t:{score:10}}},{id:'b',work:{},fees:{},days:{}}],exams:[{id:'e'}],events:[{seq:1},{label:'old'}],lessons:[],teachers:[],assistants:[],tasks:[],slots:[],sequence:1}
 await db.query('update bayan_private.school set body=$1',[JSON.stringify(obj)])
 await db.exec("insert into bayan_private.files values(gen_random_uuid(), 'test')")
 await db.exec(sql('004_recovery'))
 await db.exec('begin;'+sql('006_split')+'commit;')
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
 console.log('Roundtrip, permissions, draft, stale version and file recovery passed')
}catch(e){console.log(e.message,e.where,e.position);process.exitCode=1}
await db.close()