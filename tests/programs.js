import test from 'node:test'
import assert from 'node:assert/strict'
import {programs,overview,totals} from '../api/_programs.js'
import {empty,view} from '../public/core.js'
test('independent teachers, helpers, internal and online enrollments, accounting and coursework',async()=>{
 const db=empty(),io={issue:async()=>({code:'random',hash:'stored'})}
 const act=(actor,action,args={})=>programs(db,actor,{action,course:db.programs?.[0]?.id,...args},io)
 const admin=(a,v)=>act('T',a,v)
 for(const role of ['teacher','helper','teacher'])await admin('person',{role,name:role,username:role+db.privatePeople?.length})
 const [t,h,other]=db.privatePeople.map(p=>p.id)
 const settings={kind:'دبلومة',subject:'جبر',teacher:t,helpers:[h],start:'2020-01-01',end:'2035-01-01',price:200,rate:80,mode:'session',title:'دبلومة'}
 await assert.rejects(act(t,'create',settings))
 await admin('create',settings)
 await admin('person',{name:'internal',role:'student'})
 await admin('person',{name:'online',role:'student',username:'online',online:true})
 const [a,b]=db.programs[0].members
 assert(!db.privatePeople.find(x=>x.id===a).hash)
 assert.equal(db.students.length,0)
 assert.equal(overview(db,other).courses.length,0)
 await assert.rejects(act(h,'edit',settings))
 await assert.rejects(act(other,'session',{topic:'math',minutes:90,when:'2025-01-01T10:00'}))
 await act(t,'session',{topic:'math',minutes:90,when:'2025-01-01T10:00'})
 const roll={session:db.programs[0].sessions[0].id,present:[a,b]}
 await act(h,'attendance',roll)
 await assert.rejects(act(h,'attendance',{...roll,complete:true}))
 await act(t,'attendance',{...roll,complete:true})
 await assert.rejects(act(t,'attendance',{...roll,complete:true}))
 await admin('entry',{student:a,amount:200,note:'cash'})
 await admin('entry',{student:b,amount:100,note:'cash'})
 await admin('entry',{amount:30,note:'paper'})
 const f=totals(db.programs[0])
 assert.deepEqual([f.due,f.paid,f.wages,f.cost,f.net,f.minutes],[40000,30000,12000,3000,15000,90])
 const pay={amount:50,note:'cash',ref:'one'}
 for(const actor of [t,h,b])await assert.rejects(act(actor,'payout',pay))
 await admin('payout',pay)
 await assert.rejects(admin('payout',pay))
 await assert.rejects(admin('payout',{...pay,ref:'two',amount:71}))
 assert.equal(totals(db.programs[0]).remaining,7000)
 await admin('payout',{...pay,ref:'two',amount:70})
 await admin('edit',{...settings,rate:150})
 assert.equal(totals(db.programs[0]).remaining,0)
 assert.equal(totals(db.programs[0]).net,15000)
 for(const actor of [t,h,b])assert(!overview(db,actor).courses[0].finance)
 await act(t,'material',{kind:'exam',body:'choose',title:'exam',questions:'2+2|2|3|4|5|3'})
 const item=db.programs[0].materials[0].id
 await act(b,'answer',{item,answers:['3']})
 const course=overview(db,b).courses[0]
 assert.equal(course.materials[0].answers[0].score,1)
 assert(!course.materials[0].key)
 assert.equal(course.members.length,1)
 assert(!JSON.stringify(view(db,'T')).includes('privatePeople'))
 await act(t,'material',{kind:'task',body:'write',title:'task'})
 const task=db.programs[0].materials[0].id
 await act(b,'answer',{item:task,body:'answer'})
 await act(t,'grade',{item:task,student:b,score:90})
 assert.equal(overview(db,b).courses[0].materials[0].answers[0].score,90)
 await admin('archive',{archived:true})
 await assert.rejects(act(t,'material',{kind:'lesson',title:'lesson',body:'text'}))
 await admin('archive',{archived:false})
 await admin('edit',{...settings,helpers:[]})
 assert.equal(overview(db,h).courses.length,0)
 await admin('person',{role:'student',name:'late'})
 const late=db.privatePeople.at(-1).id
 assert.equal(overview(db,late).courses[0].sessions.length,0)
 assert.equal(overview(db,late).courses[0].balance.due,0)
 const school={...empty(),facultyHash:'active',assistants:[{id:'helper',hash:'active',username:'helper'}]}
 await programs(school,'T',{action:'create',...settings,teacher:'F:F',helpers:['A:helper']},io)
 assert(view(school,'F').programAccess)
 assert.equal(overview(school,'A:helper').courses[0].role,'helper')
 assert.equal(overview(school,'F:F').courses[0].role,'teacher')
 assert.equal(overview(school,'A:other').courses.length,0)
})