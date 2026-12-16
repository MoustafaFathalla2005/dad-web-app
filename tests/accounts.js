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
 const second=await add(master,'helper-2',['pay'])
 assert.equal(second.members.length,2)
 assert.equal(second.members[0].hash,undefined)
 await a('login',{role:'A',username:'helper-1',code:first.code})
 await b('login',{role:'A',username:'helper-2',code:second.code})
 assert.deepEqual((await a('state')).permissions,['roll'])
 assert.deepEqual((await b('state')).permissions,['pay'])
 await a('assistant',{rotate:true,member:'',username:'forbidden',permissions:[]},403)
 await master('assistant',{member:first.members[0].id,permissions:[],disable:true})
 await a('state',{},401)
 assert.deepEqual((await b('state')).permissions,['pay'])
 await master('logout')
 assert.equal((await master('login',{role:'T',username:'Moustafa Fathalla',code:admin})).members.length,2)
 await faculty('assistant',{member:'',rotate:true,username:'blocked',permissions:[]},403)
 await faculty('password',{old:code,password:'not-allowed-password'},403)
 await faculty('faculty',{},403)
 const t=await faculty('state')
 assert.deepEqual(t.members,[])
 assert.deepEqual(t.teachers,[])
 assert.equal(t.levels.length,12)
 assert(t.billing&&t.accounts)
 const original=await faculty('lesson',{text:'arabic',title:'arabic'})
 const originalLesson=original.lessons[0].id
 const setup={name:'Teacher Two',username:'math-two',subject:'Math',levels:[6,7],member:'',rotate:true}
 const created=await master('instructor',setup)
 const id=created.teachers.find(x=>x.username==='math-two').id
 const math=agent()
 const m=await math('login',{role:'F',username:'math-two',code:created.code})
 assert.deepEqual(m.levels,[6,7])
 assert.equal(m.subject,'Math')
 assert.equal(m.accounts,false)
 assert.equal(m.billing,false)
 assert.equal(m.lessons.length,0)
 assert.equal(m.members.length,0)
 await math('password',{},403)
 await math('instructor',setup,403)
 await math('account',{name:'other',username:'test4',fee:200},400)
 await math('lesson',{g:5,title:'no',text:'no'},400)
 await math('exam',{title:'x',minutes:5,q:[{text:'x',options:[]}],lesson:originalLesson},400)
 const own=await math('lesson',{title:'math',text:'text'})
 assert.equal(own.lessons.length,1)
 assert.equal((await faculty('state')).lessons.length,1)
 assert.equal((await master('state')).lessons.length,2)
 const linked=await master('assistant',{member:'',rotate:true,username:'assigned',lead:id,permissions:['lesson'],levels:[6],delegated:true})
 const aide=linked.members.find(x=>x.username==='assigned')
 const aideSession=agent()
 assert.deepEqual((await aideSession('login',{role:'A',username:'assigned',code:linked.code})).levels,[])
 assert.equal((await faculty('state')).delegated.length,0)
 await faculty('assign',{member:aide.id,levels:[6]},400)
 await math('assign',{member:aide.id,levels:[7]},400)
 await math('assign',{member:aide.id,levels:[6]})
 assert.deepEqual((await aideSession('state')).levels,[6])
 assert.equal((await aideSession('state')).lessons[0].subject,'Math')
 await master('instructor',{...setup,member:id,rotate:false,levels:[7]})
 assert.deepEqual((await aideSession('state')).levels,[])
 assert.equal((await math('state')).lessons.length,0)
 await master('instructor',{member:id,disable:true})
 await math('state',{},401)
 db.close()
})