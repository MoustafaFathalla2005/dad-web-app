import test from 'node:test'
import assert from 'node:assert/strict'
import {payroll} from '../api/_payroll.js'
import {overview,programs} from '../api/_programs.js'
import {contract,currentMonth} from '../api/_contracts.js'
import {empty} from '../public/core.js'
const m=currentMonth(),next=new Date(Date.UTC(+m.slice(0,4),+m.slice(5),1)).toISOString().slice(0,7)
const day=m+'-01'
for(const [mode,wage] of Object.entries({hour:120,lesson:80,salary:80,percent:50,mixed:130})){
 test('school and training agreements: '+mode,async()=>{
  const db={...empty(),students:[{id:'s',fees:{['g:'+m]:500}}],groups:[{id:'g',owner:'F'}]}
  const settings={mode,rate:'80',percent:'10'}
  const school=(action,v={})=>payroll(db,'T',{action,month:m,teacher:'F',...v}).rows[0]
  school('rate',settings)
  const expected=mode==='percent'?0:8000
  const row=school('approve',{title:'class',minutes:90,when:day+'T00:00',expected,expectedMode:mode})
  assert.equal(row.wages,wage*100)
  school('payout',{note:'cash',amount:10,ref:'first'})
  assert.throws(()=>school('rate',{mode:'salary',rate:900}))
  assert.equal(school('rate',{mode:'salary',rate:900,month:next}).wages,90000)
  assert.equal(school('report').left,wage*100-1000)
  assert.equal(school('report').net,(500-wage)*100)
  const c={id:'c',teacher:'F:F',start:day,end:next+'-28',members:['p'],materials:[],sessions:[{id:'s',when:day+'T00:00',minutes:90,present:[]}],helpers:[],ledger:[],price:50000,rate:1500}
  db.programs=[{...c,id:'d',sessions:[],ledger:[]},c]
  const act=(action,v={})=>programs(db,'T',{course:'c',action,...v},{})
  const plan={action:'agreement',course:'c',...settings,effective:m}
  for(const id of ['F:F','p'])await assert.rejects(programs(db,id,plan,{}))
  await act('agreement',plan)
  await act('entry',{student:'p',amount:500,note:'cash'})
  await act('attendance',{session:'s',present:['p'],complete:true})
  const result=()=>overview(db,'T').courses.map(x=>x.finance)
  assert.equal(result()[1].wages,wage*100)
  assert.equal(result()[0].wages,0)
  await act('payout',{amount:10,note:'cash',ref:'first'})
  await assert.rejects(act('agreement',{...plan,rate:200}))
  await act('agreement',{...plan,effective:next,mode:'salary',rate:900})
  assert.equal(result()[1].remaining,wage*100-1000)
  assert.equal(result()[1].net,(500-wage)*100)
  assert(!overview(db,'F:F').courses[0].history)
  assert(!overview(db,'p').courses[0].finance)
 })
}
test('invalid agreements and historical percentage changes rejected',()=>{
 for(const percent of [101,-1,'0.001',null])assert.throws(()=>contract({mode:'percent',percent}))
 assert.throws(()=>payroll(empty(),'T',{month:'2020-01',action:'rate',teacher:'F',mode:'mixed',percent:20,rate:500}))
})