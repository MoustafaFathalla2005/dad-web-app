import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID,randomBytes,createHash} from 'node:crypto'
import handler from '../api/school.js'
import {empty} from '../public/core.js'

test('simultaneous students see only their own results and one committed finalization',async t=>{
 for(const k of ['KEY','SECRET','DATABASE_SECRET','TEACHER_HASH','VAULT_KEY'])process.env['BAYAN_'+k]=randomBytes(32).toString('hex')
 const code=randomUUID(), hash=createHash('sha256').update(code).digest('hex')
 const db=empty()
 db.exams=[{id:'e',g:0,title:'test',minutes:1,q:[{text:'Q',options:['a','b'],key:0}]}]
 db.students=Array.from({length:50},(_,i)=>({id:randomUUID(),username:'student'+i,hash,g:0,days:{},fees:{},work:{e:{start:1,draft:[i%2]}}}))
 let reads=0,writes=0,saved
 t.mock.method(globalThis,'fetch',async(url,opt)=>{
  if(url.endsWith('bayan_check_window'))return Response.json(true)
  if(url.endsWith('bayan_read')){
   reads++
   return Response.json({v:reads,body:JSON.stringify(saved||db)})
  }
  assert(url.endsWith('bayan_save'))
  writes++
  if(writes===1)return Response.json(false)
  saved=JSON.parse(JSON.parse(opt.body).data_in)
  return Response.json(true)
 })
 async function login(s){
  const req={method:'POST',headers:{'x-bayan':'1','x-bayan-page':randomBytes(32).toString('hex'),'content-type':'application/json'},body:{op:'login',role:'S',username:s.username,code}}
  const res={setHeader(){},end(data){this.data=JSON.parse(data)}}
  await handler(req,res)
  return res
 }
 const results=await Promise.all(db.students.map(login))
 for(const [i,r] of results.entries()){
  assert.equal(r.statusCode,200)
  assert.equal(r.data.students.length,1)
  assert.equal(r.data.students[0].id,db.students[i].id)
  assert.equal(r.data.students[0].work.e.score,1-i%2)
 }
 assert.equal(reads,2)
 assert.equal(writes,2)
 assert.equal(saved.events.length,50)
 saved.students[0].disabled=true
 assert.notEqual((await login(db.students[0])).statusCode,200)
 assert.equal(reads,3)
})
