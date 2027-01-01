import {test} from 'node:test'
import assert from 'node:assert/strict'
import {compareCapacity,lowerTail,pilotValue,sensitivity,priorities} from '../public/features/experience/capacity.js'
import {reviewQueue,allocateReview} from '../public/features/study/review-plan.js'
const example={price:25000,variable:5000,fixed:300000,capacity:25,limit:3,loss:200000,demand:[12,28,52],weights:[25,50,25]}
test('Capacity counts all costs and excludes unaffordable options',()=>{
 const d=compareCapacity(example)
 assert.deepEqual(d.rows[1].values,[-60000,200000,200000])
 assert.equal(d.chosen.mean,135000)
 assert.equal(d.chosen.groups,1)
 assert.equal(d.worstChoice.groups,0)
 assert.equal(d.breakEven,15)
 assert.equal(d.rows[2].eligible,false)
 assert.equal(d.information,15000)
 assert.equal(lowerTail([-100,10,60],[3,50,47]),-23)
 assert.equal(compareCapacity({...example,price:0}).chosen.groups,0)
 assert.throws(()=>compareCapacity({...example,weights:[20,40,50]}))
 assert.throws(()=>compareCapacity({...example,demand:[30,10,50]}))
 assert.throws(()=>compareCapacity({...example,price:NaN}))
 assert.equal(sensitivity(example).length,3)
})
test('No value from uninformative pilot, perfect binary signal can identify the best choice',()=>{
 assert.equal(pilotValue(example,[50,50,50]).value,0)
 assert.equal(pilotValue(example,[0,100,100]).value,15000)
 assert.equal(pilotValue(example,[0,0,0]).branches[0],null)
 for(let i=0;i<=100;i++){
  const d={...example,loss:i*6000}
  const value=pilotValue(d,[100-i,i,50]).value
  assert.ok(value>=0&&value<=compareCapacity(d).information+1e-6)
 }
})
test('A withheld, unfinished or foreign attempt must not drive study advice',()=>{
 const lesson={id:'l',owner:'X'},exam={id:'e',owner:'X',lesson:'l',count:4}
 const a={end:100,score:1}
 const queue=()=>reviewQueue([exam],{work:{e:a}},[lesson],86400100)
 assert.equal(queue().length,1)
 a.withheld=true;assert.deepEqual(queue(),[])
 a.withheld=false;a.pending=true;assert.deepEqual(queue(),[])
 a.pending=false;exam.owner='Z';assert.deepEqual(queue(),[])
})
test('Five minute blocks attain the exhaustive optimum for 3 topics and all budgets',()=>{
 const candidates=[1,3,2].map(priority=>({priority}))
 const utility=(p,k)=>[0,1,1.5,1.5+1/3,1.5+1/3+.25][k]*p
 for(let budget=1;budget<=12;budget++){
  let best=0
  for(let a=0;a<=4;a++)for(let b=0;b<=4;b++)for(let c=0;c<=4;c++){
   if(a+b+c<=budget)best=Math.max(best,utility(1,a)+utility(3,b)+utility(2,c))
  }
  const plan=allocateReview(candidates,budget*5)
  assert.ok(Math.abs(plan.reduce((s,x)=>s+utility(x.priority,x.minutes/5),0)-best)<1e-9)
  assert.equal(plan.reduce((s,x)=>s+x.minutes,0),budget*5)
 }
 assert.throws(()=>allocateReview(candidates,8))
 assert.equal(allocateReview([{priority:1}],60)[0].minutes,20)
})
test('Consistent priorities give proportional weights, contradictions suppress ranking',()=>{
 const {rows}=compareCapacity(example)
 const strong=priorities(rows,[3,3,1])
 assert.equal(strong.inconsistency,0)
 assert.ok(Math.abs(strong.weights[0]-.6)<1e-10)
 assert.equal(strong.choice.groups,1)
 assert.equal(priorities(rows,[5,1/5,5]).choice,undefined)
 assert.equal(priorities(rows,[1/5,1,5]).choice.groups,0)
})
