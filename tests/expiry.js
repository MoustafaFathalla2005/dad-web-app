import test from 'node:test'
import assert from 'node:assert/strict'
import {empty,act,nextDeadline,finishDue,view} from '../public/core.js'
test('deadline keeps the last accepted draft, grades zero-index options and never double-submits',()=>{
 const db=empty(),g=0
 act(db,'T',{op:'add',g,names:['A','B','C'],fee:0})
 act(db,'T',{op:'exam',g,minutes:1,title:'quiz',q:[{text:'Q',options:['a','b','c','d'],key:0},{text:'Essay',options:[]}]})
 const exam=db.exams[0].id,[a,b,c]=db.students
 for(const x of db.students)act(db,x.id,{op:'start',exam})
 act(db,a.id,{op:'draft',exam,answers:[0,'first']})
 act(db,a.id,{op:'draft',exam,answers:[0,'last']})
 act(db,c.id,{op:'submit',exam,answers:[1,'manual']})
 const t=a.work[exam].start
 b.work[exam].start=t
 assert.equal(nextDeadline(db),t+60000)
 assert.equal(finishDue(db,t+59999),0)
 assert.equal(finishDue(db,t+60000),2)
 assert.equal(finishDue(db,t+60001),0)
 assert.deepEqual(a.work[exam].answers,[0,'last'])
 assert.equal(a.work[exam].score,1)
 assert.equal(a.work[exam].pending,true)
 assert.deepEqual(b.work[exam].answers,[null,''])
 assert.equal(c.work[exam].auto,undefined)
 assert.throws(()=>act(db,a.id,{op:'draft',exam,answers:[1,'late']}))
 assert.equal(view(db,a.id).inbox.filter(x=>x.title.includes('تلقائي')).length,1)
})