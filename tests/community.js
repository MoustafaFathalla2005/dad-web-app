import test from 'node:test'
import assert from 'node:assert/strict'
import {empty,inbox,act} from '../public/core.js'
import {community,changeCommunity} from '../api/_community.js'
import {pendingDraft,order,questionStats} from '../public/features/exams/attempt.js'

test('complaints use server identities and current family and teaching assignments',()=>{
 const db={...empty(),facultyHash:'enabled',teachers:[{id:'math',levels:[0],name:'Other',hash:'active'}],
  guardians:[{id:'g',name:'Parent',children:['s']}],
  students:[{id:'s',g:0,name:'Student',enrolledBy:'F'},{id:'t',g:0,name:'Second'}]}
 const b={op:'complaint',owner:'F',child:'s',message:'question',name:'Impostor'}
 assert.throws(()=>changeCommunity(db,'P:g',{...b,child:'t'}))
 assert.throws(()=>changeCommunity(db,'s',{...b,owner:'math'}))
 changeCommunity(db,'P:g',b)
 const c=community(db,'F').complaints[0]
 assert.equal(c.name,'Parent')
 assert.equal(inbox(db,'T')[0].title,'شكوى جديدة')
 assert.equal(community(db,'T').complaints.length,1)
 assert.equal(community(db,'A').complaints,undefined)
 assert.deepEqual(community(db,'s').complaints,[])
 const reply={op:'resolve',ticket:c.id,answer:'done'}
 db.instructor=db.teachers[0]
 assert.deepEqual(community(db,'F').complaints,[])
 assert.throws(()=>changeCommunity(db,'F',reply))
 delete db.instructor
 changeCommunity(db,'F',reply)
 assert.equal(community(db,'P:g').complaints[0].answer,'done')
 db.guardians[0].children=[]
 assert.deepEqual(community(db,'P:g').complaints,[])
 const info={op:'contacts',phones:'01000000000',headline:'School',emails:'test@example.org'}
 for(const role of ['F','P:g','s','A'])assert.throws(()=>changeCommunity(db,role,info))
 changeCommunity(db,'T',info)
 assert.deepEqual(community(db,'s').contacts.phones,[info.phones])
})
test('offline draft belongs to one attempt and an old acknowledgement preserves newer edits',()=>{
 const store=new Map()
 const storage=()=>({getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)})
 const e={id:'e',minutes:1,q:[{options:['a','b']}]},a={start:1}
 const d=pendingDraft(storage,'one',e,a)
 d.stage([1]);d.stage([0]);d.confirm([1])
 assert.equal(pendingDraft(storage,'two',e,a).restore(10),undefined)
 assert.equal(pendingDraft(storage,'one',e,{start:3}).restore(10),undefined)
 assert.deepEqual(d.restore(10),[0])
 assert.equal(d.restore(60001),undefined)
 assert.equal(store.size,0)
})
test('exam admission window, stable variants and canonical grading',()=>{
 const db={...empty(),students:[{id:'s',g:0,work:{}}]}
 const answers=['one','two','three','four']
 const sample={op:'exam',g:0,title:'Quiz',minutes:10,shuffle:true,q:[{text:'question',options:answers,key:2}]}
 act(db,'T',{...sample,opens:Date.now()+60000})
 const e=db.exams[0],start={op:'start',exam:e.id}
 assert.throws(()=>act(db,'s',start))
 e.opens=1;e.lastEntry=2
 assert.throws(()=>act(db,'s',start))
 e.lastEntry=null
 act(db,'s',start)
 const a=db.students[0].work[e.id],variant=a.variant
 assert.match(variant,/^[ABC]$/)
 e.lastEntry=2
 act(db,'s',start)
 assert.equal(a.variant,variant)
 for(const code of 'ABC'){
  const options=order(answers,e.id+code)
  assert.deepEqual(order(answers,e.id+code),options)
  assert.equal(options.find(x=>x.item==='three').index,2)
 }
 act(db,'s',{...start,op:'submit',answers:[2]})
 assert.equal(a.score,1)
 assert.equal(questionStats(e,db.students)[0].missed,0)
})