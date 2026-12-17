import test from 'node:test'
import assert from 'node:assert/strict'
import {payroll} from '../api/_payroll.js'
import {empty,view} from '../public/core.js'
test('school payroll isolates months, teaching assignments, credits, payouts and reversals',()=>{
 const month='2025-03',db={...empty(),teachers:[{id:'math',name:'Math',levels:[1],hash:'yes'}],groups:[{id:'g',owner:'math',members:['a']}],students:[{id:'a',name:'A',g:1,fees:{[month]:200,['g:'+month]:350,['due:'+month]:500,['discount:g:'+month]:30},days:{},work:{}}],expenses:[{id:'e',title:'print',amount:20,month},{id:'r',amount:10,batch:'g',month}],slots:[{id:'x',title:'class',when:month+'-03T10:00',duration:90,owner:'math'}]}
 const run=(action,v={})=>payroll(db,'T',{month,teacher:'math',action,...v})
 for(const role of ['F','A','a','D:test'])assert.throws(()=>payroll(db,role,{month,action:'report'}))
 assert.equal(run('report').unassigned,2)
 assert.equal(run('report').income,55000)
 run('allocate',{teacher:'F',ids:['s:a']})
 run('allocate',{ids:['e:e']})
 run('rate',{rate:'80'})
 const approve={slot:'x',expected:8000}
 run('approve',approve)
 assert.throws(()=>run('approve',approve))
 assert.throws(()=>run('approve',{when:month+'-03T11:00',minutes:30,title:'repeat',expected:8000}))
 assert.throws(()=>run('rate',{rate:100}))
 const p={amount:50,note:'cash',ref:'pay1'}
 run('payout',p)
 assert.throws(()=>run('payout',p))
 assert.throws(()=>run('payout',{...p,ref:'pay2',amount:71}))
 const r=run('report'),x=r.rows[1]
 assert.deepEqual([x.income,x.minutes,x.wages,x.paid,x.left,x.cost,x.net],[35000,90,12000,5000,7000,3000,20000])
 assert.equal(r.net,40000)
 assert.equal(run('report',{month:'2025-04'}).rows[1].rate,8000)
 assert.equal(run('report',{month:'2025-04'}).wages,0)
 assert.equal(run('report',{month:'2025-02'}).rows[1].rate,null)
 db.expenses.push({id:'undo',reversal:'r',amount:-10,batch:'g',month})
 assert.equal(run('report').rows[1].net,21000)
 assert(!view(db,'T').schoolPayroll)
})