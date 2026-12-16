import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes,createHash} from 'node:crypto'
import handler,{useLocal} from '../api/school.js'
import {day,insights} from '../public/core.js'
test('only linked children, teacher creation, helper approval, reports and bank',async()=>{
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
 const math=await admin('instructor',{member:'',rotate:true,levels:[0],name:'Math',username:'math',subject:'Math'})
 const mathId=math.teachers.find(x=>x.username==='math').id
 await other('login',{role:'F',username:'math',code:math.code})
 const added=await teacher('add',{names:['child1','child2','unrelated'],fee:300})
 const [a,b,c]=added.students
 const group=await teacher('cohort',{members:[a.id,b.id],name:'Group',fee:200})
 const batch=group.groups[0].id
 const ga={member:'',rotate:true,username:'exampleParent',name:'Parent',children:[a.id]}
 await other('guardian',ga,400)
 const made=await teacher('guardian',ga)
 assert(made.code)
 const family=await parent('login',{role:'P',username:ga.username,code:made.code})
 assert.deepEqual(family.children.map(s=>s.id),[a.id])
 const {key}=await parent('pushKey')
 assert.equal(key.length,87)
 const sub={endpoint:'https://fcm.googleapis.com/fcm/send/example-test-only',keys:{p256dh:key,auth:randomBytes(16).toString('base64url')}}
 await parent('subscribe',{subscription:sub})
 await parent('unsubscribe',{subscription:sub})
 assert.equal((await parent('state')).devices,undefined)
 await parent('lesson',{title:'never',text:'never'},403)
 const aide=await admin('assistant',{member:'',rotate:true,username:'helper',permissions:[],links:[{lead:'F',limit:[0],cap:[]},{lead:mathId,limit:[0],cap:[]}]})
 await helper('login',{role:'A',username:'helper',code:aide.code})
 await helper('linkFamily',{context:'F',id:b.id,parentLogin:ga.username})
 assert.equal((await parent('state')).children.length,1)
 const req=(await teacher('state')).familyAccess.requests[0]
 await other('approveFamily',{id:b.id,request:req.id},400)
 await teacher('approveFamily',{id:b.id,request:req.id})
 await teacher('approveFamily',{id:b.id,request:req.id},400)
 await teacher('note',{id:a.id,note:'INTERNAL'})
 await teacher('roll',{batch,date:day(),values:{[a.id]:'حاضر',[b.id]:'غائب'}})
 await teacher('bank',{questions:[{text:'SECRETQUESTION',unit:'Grammar',options:['a','b','c','d'],key:2,term:1,level:'سهل'}]})
 assert.equal((await other('state')).bank.length,0)
 await teacher('exam',{batch,title:'Exam',minutes:5,q:[{text:'EXAMTEXT',options:[]}]})
 const state=await parent('state')
 assert.equal(state.children.length,2)
 assert.equal(state.children[0].openExams.length,1)
 assert.equal(insights(state.children[1]).absent,1)
 for(const s of ['unrelated','INTERNAL','SECRETQUESTION','EXAMTEXT','username','hash','events','recipients'])assert(!JSON.stringify(state).includes(s))
 await parent('readOne',{seq:state.inbox[0].seq})
 const read=await parent('inbox')
 assert.equal(read.inbox[0].unread,false)
 assert(read.inbox[1].unread)
 await parent('seen',{seq:state.inbox[0].seq})
 assert((await parent('inbox')).inbox.every(x=>!x.unread))
 const guardian=(await admin('state')).guardians[0]
 await admin('guardian',{...ga,member:guardian.id,rotate:false,children:[b.id]})
 assert.deepEqual((await parent('state')).children.map(x=>x.id),[b.id])
 await teacher('linkFamily',{id:a.id,parentLogin:ga.username})
 assert.equal((await parent('state')).children.length,2)
 await admin('guardian',{member:guardian.id,disable:true})
 await parent('state',{},401)
 db.close()
})