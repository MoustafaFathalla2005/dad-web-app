import test from 'node:test'
import assert from 'node:assert/strict'
import {empty,day,inbox} from '../public/core.js'
import {finance,track,reminders} from '../api/_finance.js'
import {forecast,riskSignals,evaluateForecast} from '../api/_insights.js'
import {payroll} from '../api/_payroll.js'
import {programs} from '../api/_programs.js'
test('locked finance period, settlement, training, audit and reminders',async()=>{
 const db=empty(),month=day().slice(0,7)
 const run=(action,v={})=>finance(db,'T',{month,action,note:'reviewed',...v})
 const adjust=(kind,amount,v={})=>run('adjust',{unit:'صفوف',id:'F',ref:crypto.randomUUID(),kind,amount,...v})
 payroll(db,'T',{action:'rate',teacher:'F',month,mode:'salary',rate:100})
 db.programs=[{id:'c',teacher:'F:F',start:day(),end:day(),sessions:[],materials:[],members:[],ledger:[],helpers:[],rate:0,title:'C'}]
 adjust('bonus',50);adjust('deduction',10);adjust('advance',30)
 adjust('bonus',100,{id:'c',unit:'تدريب'})
 adjust('advance',20,{id:'c',unit:'تدريب'})
 await programs(db,'T',{course:'c',action:'payout',amount:40,note:'cash',ref:'a'},{})
 const x=run('close')
 assert.deepEqual([x.net,x.paid,x.left],[-24000,9000,15000])
 assert.throws(()=>adjust('bonus',10))
 for(const op of ['discount','pay','cancelPayment','installment','expense'])assert.throws(()=>track(db,'F',{op,month}))
 for(const action of ['payout','entry','agreement'])assert.throws(()=>track(db,'T',{op:'program',course:'c',action,effective:month}))
 for(const u of ['F','A','D:fake','student'])for(const action of ['dashboard','close','reopen'])assert.throws(()=>finance(db,u,{month,action}))
 assert.equal(run('dashboard').net,x.net)
 assert.equal(run('reopen').log.length,7)
 assert(reminders(db,month+'-28'))
 assert(!reminders(db,month+'-28'))
 assert.equal(inbox(db,'T').length,2)
 assert.equal(inbox(db,'F').length,0)
})
test('revenue estimates need consecutive months and compare historical errors',()=>{
 const a=Array.from({length:6},(_,i)=>({month:'2026-0'+(i+1),value:1000+i*200}))
 assert(!forecast(a.slice(1),'2026-07').estimate)
 assert(forecast(a,'2026-07').estimate>2000)
 assert.equal(riskSignals({tasks:[],attempts:[],days:[{status:'غائب'},{status:'غائب'}]}).length,1)
})
test('forecast audit isolates holdouts, detects a plateau and respects gaps',()=>{
 const rows=Array.from({length:10},(_,i)=>({month:'2026-'+String(i+1).padStart(2,'0'),value:Math.min(i,5)*100}))
 assert.equal(evaluateForecast(rows,'2026-07').count,0)
 const audit=evaluateForecast(rows,'2026-10')
 assert.equal(audit.count,3)
 assert.equal(audit.baseline,0)
 assert.equal(audit.review,true)
 rows[9].value=999999
 assert.deepEqual(evaluateForecast(rows.reverse(),'2026-10'),audit)
 assert.equal(evaluateForecast(rows.filter(x=>x.month!=='2026-08'),'2026-10').count,0)
})

test('admin records one reason per student and month without disabling accounts',()=>{
 const db=empty(),month=day().slice(0,7)
 db.students.push({id:'child',g:0,name:'Student',work:{}})
 const b={month,action:'withdrawal',student:'child',reason:'الانتقال'}
 assert.throws(()=>finance(db,'F',b))
 finance(db,'T',b)
 assert.equal(finance(db,'T',{...b,reason:'المواعيد'}).retention.exits.length,1)
 assert.equal(finance(db,'T',{...b,reason:''}).retention.exits.length,0)
 assert(!db.students[0].disabled)
})
