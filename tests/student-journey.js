import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes,createHash} from 'node:crypto'
import handler,{useLocal} from '../api/school.js'
import {day,insights} from '../public/core.js'
test('Enrollment, attendance, exam and payment persist in the linked family report',async()=>{
 const token=randomBytes(32).toString('hex')
 process.env.BAYAN_TEACHER_HASH=createHash('sha256').update(token).digest('hex')
 process.env.BAYAN_VAULT_KEY=randomBytes(32).toString('hex')
 process.env.BAYAN_SECRET=randomBytes(32).toString('hex')
 const db=new DatabaseSync(':memory:')
 db.exec("create table school(id int primary key,v int,body text);insert into school values(1,0,'')")
 useLocal(db)
 function agent(){
  let cookie='',binding=randomBytes(32).toString('hex')
  return async (op,args={},status=200)=>{
   let result
   const res={setHeader(k,v){if(k==='Set-Cookie')cookie=v.split(';')[0]},end(v){result=JSON.parse(v)}}
   await handler({method:'POST',socket:{remoteAddress:'local'},headers:{cookie,'content-type':'application/json','x-bayan':'1','x-bayan-page':binding},body:{op,g:0,...args}},res)
   assert.equal(res.statusCode,status,op+' '+(result?.error||''))
   return result
  }
 }
 const admin=agent(),teacher=agent(),parent=agent(),helper=agent(),other=agent()
 await admin('login',{role:'T',username:'Moustafa Fathalla',code:token})
 const faculty=await admin('faculty')
 await teacher('login',{role:'F',username:'Fathalla Omar',code:faculty.code})
 const student=agent()
 const created=await teacher('account',{username:'journey',name:'Learner',fee:200})
 const id=created.students[0].id
 await student('login',{role:'S',username:'journey',code:created.code})
 const family=await teacher('guardian',{member:'',rotate:true,name:'Parent',username:'parent45',children:[id]})
 const credentials={role:'P',username:'parent45',code:family.code}
 await parent('login',credentials)
 await teacher('roll',{date:day(),values:{[id]:'حاضر'}})
 const result=await teacher('exam',{title:'Grammar',minutes:10,q:[{text:'Question',options:['a','b','c','d'],key:2}]})
 const exam=result.exams[0].id
 await student('start',{exam},403)
 await student('askPause',{exam})
 await teacher('permit',{exam,id,accept:true})
 const active=await student('start',{exam})
 assert.equal(active.exams[0].q[0].key,undefined)
 await student('submit',{exam,answers:[2]})
 const month=day().slice(0,7)
 const pay={month,id,amount:75,ref:'payment-000001'}
 await admin('installment',pay)
 const read=async()=> (await parent('state')).children[0]
 const child=await read()
 assert.equal(child.days[0].status,'حاضر')
 assert.equal(child.attempts[0].score,1)
 assert.equal(child.charges[0].left,125)
 await admin('installment',{...pay,amount:125,ref:'payment-000002'})
 const fresh=await agent()('login',credentials)
 assert.equal(fresh.children.length,1)
 assert.equal(fresh.children[0].charges[0].paid,200)
 assert.equal(fresh.children[0].charges[0].left,0)
 assert.equal(fresh.children[0].attempts[0].score,1)
 db.close()
})
