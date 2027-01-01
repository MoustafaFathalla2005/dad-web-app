import test from 'node:test'
import assert from 'node:assert/strict'
import {act,empty,view} from '../public/core.js'
import {robustCapacity,compareCapacity} from '../public/features/experience/capacity.js'
import {partition} from '../public/features/experience/group-plan.js'
import {trainReview} from '../public/features/study/review-model.js'
import {reviewPlan} from '../public/features/study/review-plan.js'

const input={price:25000,variable:5000,fixed:300000,capacity:25,limit:3,loss:200000,demand:[12,28,52],weights:[25,50,25]}
test('Robust budget enumerates all admissible subsets, including zero shocks',()=>{
 const results=[0,1,2,3].map(n=>robustCapacity(input,n))
 assert.deepEqual(results.map(x=>x.states),[1,4,7,8])
 assert.equal(results[0].chosen.groups,compareCapacity(input).chosen.groups)
 for(const [i,r] of results.entries()){
  if(i)assert.ok(r.chosen.guaranteed<=results[i-1].chosen.guaranteed)
  assert.ok(r.chosen.floor>=-input.loss&&r.tradeoff>=0)
 }
 assert.equal(results[3].rows[1].floor,9*17500-330000)
 assert.throws(()=>robustCapacity(input,4))
})
test('Balanced partitions cover exactly the chosen students once',()=>{
 for(let n=1;n<=50;n++)for(let cap=1;cap<=50;cap++){
  const ids=Array.from({length:n},(_,i)=>String(i))
  const rows=partition(ids,cap,'درس')
  assert.equal(rows.length,Math.ceil(n/cap))
  const sizes=rows.map(x=>x.members.length)
  assert.ok(Math.max(...sizes)<=cap&&Math.max(...sizes)-Math.min(...sizes)<=1)
  assert.deepEqual(rows.flatMap(x=>x.members).sort(),ids.sort())
 }
})
test('Automatic grouping is atomic, free by default and cannot move existing students',()=>{
 const db={...empty(),facultyHash:'seed',students:['a','b','c','d'].map(id=>({id,g:0,work:{}}))}
 db.students[3].disabled=true
 const req={op:'autoGroups',prefix:'درس',owner:'F',g:0,members:['a','b'],capacity:1}
 assert.equal(view(db,'F').groupOwner,'F')
 for(const u of ['A','a'])assert.throws(()=>act(db,u,req))
 for(const mod of [{owner:'other'},{members:['a','a']},{members:['c','d']},{g:1},{members:['x']}]){
  assert.throws(()=>act(db,'F',{...req,...mod}))
 }
 act(db,'F',req)
 assert.deepEqual(db.groups.map(x=>x.fee),[0,0])
 const before=structuredClone(db.groups)
 assert.throws(()=>act(db,'T',{...req,prefix:'جديد',members:['b','c']}))
 assert.throws(()=>act(db,'T',{...req,members:['c']}))
 assert.deepEqual(db.groups,before)
 act(db,'T',{...req,members:['c'],prefix:'ثانية'})
 assert.equal(db.groups.length,3)
})
test('Review model falls back on sparse, tied, and already predictable histories',()=>{
 const rows=Array.from({length:40},(_,i)=>({lesson:{id:'l'},ratio:.7,end:i+1}))
 assert.equal(trainReview(rows).active,false)
 assert.equal(trainReview(rows.slice(0,10)).count,9)
 assert.equal(trainReview(rows.map(x=>({...x,end:1}))).active,false)
})
test('Chronological validation can activate personalization without using hidden outcomes',()=>{
 const lessons=[],exams=[],student={work:{}},day=86400000
 for(let i=0;i<40;i++){
  const lesson={id:'L'+i}
  lessons.push(lesson)
  for(let j=0;j<2;j++){
   const id=i+'-'+j
   exams.push({id,lesson:lesson.id,count:10})
   student.work[id]={score:i%2?(j?8:10):(j?2:0),end:(3*i+j+1)*day}
  }
 }
 const run=()=>reviewPlan(exams,student,lessons,150*day)
 const {choices,model}=run()
 assert.equal(model.active,true)
 assert.ok(model.loss<model.reference)
 assert.equal(model.heldOut,10)
 assert.ok(choices.every(x=>x.estimate>=0&&x.estimate<=1))
 assert.ok(model.estimate(.8,day)>=model.estimate(.2,day))
 assert.ok(model.estimate(.8,day)>=model.estimate(.8,20*day))
 for(let i=0;i<30;i++)student.work[i+'-1'].withheld=true
 assert.equal(run().model.count,10)
 assert.equal(run().model.active,false)
})
