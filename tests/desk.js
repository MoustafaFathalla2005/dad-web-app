import test from 'node:test'
import assert from 'node:assert/strict'
import {desk} from '../api/_desk.js'
import {outlook,unusual} from '../api/_insights.js'
import {businessAnswer} from '../public/finance.js'
import {dailyPlan,essayGuide,passages,drafts} from '../public/features/study/tutor.js'
import {day} from '../public/core.js'

test('tasks isolated per active assignment, approvals do not grant permissions',()=>{
 const links=['F','other'].map(lead=>({lead,levels:[0],limit:[0],permissions:[]}))
 const db={facultyHash:true,teachers:[{id:'other',name:'Other',levels:[0],hash:true}],assistants:[{id:'a',links}],operator:{id:'a',...links[0]}}
 const b={action:'create',lead:'F',member:'a',date:day(),text:'طلب مراجعة'}
 const {rows:[item]}=desk(db,'A',b)
 assert.throws(()=>desk(db,'A',{action:'approve',id:item.id}))
 db.instructor=db.teachers[0]
 assert.equal(desk(db,'F',{action:'list'}).rows.length,0)
 assert.throws(()=>desk(db,'F',{action:'approve',id:item.id}))
 db.operator={id:'a',...links[1]}
 assert.equal(desk(db,'A',{action:'list'}).rows.length,0)
 delete db.instructor
 desk(db,'F',{action:'approve',id:item.id})
 assert.deepEqual(links[0].permissions,[])
 assert.throws(()=>desk(db,'child',{action:'list'}))
})
test('appointment ownership and overlapping times',()=>{
 const db={facultyHash:true,guardians:['1','2'].map(id=>({id,children:[id]})),students:['1','2'].map(id=>({id,g:0}))}
 const b={action:'create',lead:'F',date:day(),time:'12:00',text:'تحديد مقابلة',child:'1'}
 const first=desk(db,'P:1',b).rows[0]
 assert.throws(()=>desk(db,'P:2',b))
 assert.equal(desk(db,'P:2',{action:'list'}).rows.length,0)
 const next=desk(db,'P:2',{...b,child:'2'}).rows[0]
 desk(db,'F',{action:'approve',id:first.id})
 assert.throws(()=>desk(db,'F',{action:'approve',id:next.id}))
})
test('forecast crosses year boundary, flags outliers, groups teachers by ID',()=>{
 const history=Array.from({length:6},(_,i)=>({month:'2026-'+String(i+6).padStart(2,'0'),value:800}))
 assert.equal(outlook(history,'2026-12')[2].month,'2027-02')
 assert.equal(unusual([100,100,100,120,900].map(amount=>({amount,action:'payment'}))).length,1)
 assert.match(businessAnswer({rows:[{unit:'صفوف',id:'F',name:'one',net:40},{teacherId:'F:F',name:'one',net:40},{unit:'صفوف',id:'b',name:'two',net:70}]},'أعلى معلم'),/one/)
})
test('citations, review stages and essay reference',()=>{
 const rows=passages([{page:2,text:'الفاعل اسم مرفوع يدل على من قام بالفعل.'}])
 assert.equal(drafts(rows)[0].page,2)
 assert.match(essayGuide(rows[0],'الفاعل','اسم'),/مساندة/)
 const lessons=[{id:'l'}],exams=[{id:'e',lesson:'l',q:[{}]}],student={work:{e:{score:0,end:10}}}
 assert.equal(dailyPlan(exams,student,lessons,100).length,0)
 assert.equal(dailyPlan(exams,student,lessons,86400020).length,1)
 student.work.e.pending=true
 assert.equal(dailyPlan(exams,student,lessons,86400020).length,0)
})

import {routeMessages,linkChannel} from '../api/_channels.js'
test('only opted-in, scoped and unexpired routes can receive once per sequence',()=>{
 const channel='whatsapp',db={channelConfig:{whatsapp:'1234567890'},sequence:2}
 const {code}=linkChannel(db,{action:'pair',channel},'A:1','F',Date.now()+50000)
 const vault=(key,v)=>v
 const sender='1234567890'
 const inbound={action:'receive',sender,text:code,channel}
 assert.equal(routeMessages(db,inbound,()=>false,vault).out.length,1)
 db.sequence++
 const poll=allowed=>routeMessages(db,{action:'poll',channel},allowed,vault).out
 assert.equal(poll(()=>false).length,0)
 assert.equal(poll((d,x)=>x.context==='F').length,1)
 assert.equal(poll(()=>true).length,0)
 db.sequence++
 db.routes[0].until=Date.now()-10
 assert.equal(poll(()=>true).length,0)
})

test('Telegram acknowledges successful recipients independently and retries expired leases',()=>{
 const channel='telegram',db={channelConfig:{telegram:'bot'},sequence:1,routes:[]}
 for(let i=0;i<30;i++)db.routes.push({channel,principal:String(i),destination:String(10000+i),until:Date.now()+100000,since:0})
 const poll=(text='')=>routeMessages(db,{channel,action:'poll',sender:'batch-v2',text},()=>true,(_,v)=>v).out
 const first=poll()
 assert.equal(first.length,25)
 assert.equal(poll().length,5)
 assert.equal(poll().length,0)
 assert.equal(poll('bad').length,0)
 assert.equal(poll(first.slice(1).map(x=>x.receipt).join(',')).length,24)
 db.routes[0].lease.expires=0
 const retry=poll()
 assert.equal(retry.length,1)
 assert.equal(poll(first[0].receipt).length,0)
 db.sequence++
 assert.equal(poll(retry[0].receipt).length,1)
 assert.equal(db.routes[0].since,1)
})
