import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes,createHash} from 'node:crypto'
import handler,{useLocal} from '../api/school.js'
test('admin creates teacher and two independent assistants; access persists and revocation is isolated',async()=>{
 let admin=randomBytes(24).toString('hex')
 process.env.BAYAN_TEACHER_HASH=createHash('sha256').update(admin).digest('hex')
 process.env.BAYAN_VAULT_KEY=randomBytes(32).toString('hex')
 process.env.BAYAN_SECRET=randomBytes(32).toString('hex')
 let db=new DatabaseSync(':memory:')
 db.exec("create table school(id int primary key,v int,body text);insert into school values(1,0,'')")
 useLocal(db)
 function agent(){
 let cookie=''
 return async (op,args={},status=200)=>{
 let result
 const res={setHeader(k,v){if(k==='Set-Cookie')cookie=v.split(';')[0]},end(v){result=JSON.parse(v)}}
 await handler({method:'POST',socket:{remoteAddress:'local'},headers:{cookie,'content-type':'application/json','x-bayan':'1'},body:{op,g:6,...args}},res)
 assert.equal(res.statusCode,status,result?.error)
 return result
 }}
 const master=agent(),faculty=agent(),a=agent(),b=agent()
 assert.equal((await master('login',{role:'T',username:'Moustafa Fathalla',code:admin})).isAdmin,true)
 const code=(await master('faculty')).code
 assert.equal((await faculty('login',{role:'F',username:'Fathalla Omar',code})).faculty,true)
 const add=(actor,username,permissions)=>actor('assistant',{username,permissions,rotate:true,member:''})
 const first=await add(master,'helper-1',['roll'])
 const second=await add(faculty,'helper-2',['pay'])
 assert.equal(second.members.length,2)
 assert.equal(second.members[0].hash,undefined)
 await a('login',{role:'A',username:'helper-1',code:first.code})
 await b('login',{role:'A',username:'helper-2',code:second.code})
 assert.deepEqual((await a('state')).permissions,['roll'])
 assert.deepEqual((await b('state')).permissions,['pay'])
 await a('assistant',{rotate:true,member:'',username:'forbidden',permissions:[]},400)
 await master('assistant',{member:first.members[0].id,permissions:[],disable:true})
 await a('state',{},401)
 assert.deepEqual((await b('state')).permissions,['pay'])
 await master('logout')
 assert.equal((await master('login',{role:'T',username:'Moustafa Fathalla',code:admin})).members.length,2)
 db.close()
})