import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {catalog,localAdmissions,initAdmissions,requestData,teamAdmissions} from '../api/_admissions.js'
import {rewards} from '../public/features/experience/progress.js'
import {act,empty} from '../public/core.js'
import {pageVisible} from '../public/features/help/navigation.js'
test('Admission routing uses the assigned teacher and rejects duplicates, hidden courses and unrelated roles',async()=>{
 const sql=new DatabaseSync(':memory:')
 initAdmissions(sql)
 const db={facultyHash:'yes',teachers:[{name:'B',hash:'yes',username:'private',levels:[1],id:'second'}]}
 const courses=()=>catalog(db)
 assert.deepEqual(courses().map(t=>t.id),['F'])
 db.teachers[0].listed=true
 assert(!JSON.stringify(courses()).includes('private'))
 const store=(a,p)=>localAdmissions(sql,a,p,courses)
 const request={firstName:'متقدم',owner:'second',grade:1,phone:'٠١٠٠٠٠٠٠٠٠٠',consent:true,time:'morning'}
 const data=requestData(request,'ip','test')
 assert.equal(data.phone,'01000000000')
 assert.equal(requestData({...request,consent:false},'ip','test'),null)
 assert.equal(store('request',{...data,grade:0}),'unavailable')
 assert.equal(store('request',data),'ok')
 assert.equal(store('request',data),'ok')
 const read=(role,owner,levels,body={op:'admissions'})=>teamAdmissions(body,role,{owner,levels},store,(v,status)=>status||v)
 for(const role of ['P:a','A','student']){
  assert.equal(await read(role,'second',[1]),403)
 }
 assert.equal((await read('T','F',[])).requests.length,1)
 assert.equal((await read('F','F',[1])).requests.length,0)
 assert.equal((await read('F','second',[0])).requests.length,0)
 assert.equal((await read('F','second',[1])).requests.length,1)
 assert.equal((await read('F','second',[1],{op:'admissions',countOnly:true})).count,1)
 const change={op:'admissionStatus',item:data.id,previous:'new',state:'confirmed',slot:Date.now()+3600000}
 assert.equal(await read('F','F',[1],change),409)
 assert.equal((await read('F','second',[1],change)).requests[0].slot,change.slot)
 assert.equal(await read('T','F',[1],change),409)
 assert.equal(pageVisible({assistant:true},()=>true,22),false)
 assert.equal(pageVisible({faculty:true},()=>false,22),true)
 sql.close()
})
test('Progress counts submitted work once and group costs stay linked after reversal',()=>{
 const student={work:{e:{end:1}},submissions:{t:{}}}
 assert.equal(rewards(student,[{id:'e'}],[{id:'t'}]).points,15)
 const db={...empty(),facultyHash:'yes'}
 act(db,'T',{op:'cohort',name:'Trial',fee:10,g:0,members:[]})
 const batch=db.groups[0].id
 act(db,'T',{op:'expense',batch,month:'2026-12',ref:'demo',title:'Print',amount:10,g:0})
 act(db,'T',{op:'reverseExpense',original:db.expenses[0].id,g:0})
 assert.equal(db.expenses.filter(x=>x.batch===batch).length,2)
 assert.equal(db.expenses.reduce((total,x)=>total+x.amount,0),0)
})
import {channelStats} from '../public/features/admissions/analytics.js'
test('marketing cohorts keep legacy and unrecognized sources separate from confirmed WhatsApp bookings',()=>{
 const data=channelStats([{channel:'whatsapp',state:'confirmed'},{channel:'whatsapp',state:'new'},{state:'closed'},{channel:'constructor',state:'confirmed'}])
 assert.deepEqual(data.map(x=>[x.total,x.confirmed,x.ratio]),[[2,1,50],[2,1,50]])
})

test('Acquisition channels separate linked accounts from paid months',()=>{
 const [a]=channelStats([{channel:'facebook',progress:{name:'demo',first:'2026-10',months:2}},{channel:'facebook'}])
 assert.deepEqual([a.total,a.linked,a.paid,a.repeat],[2,1,1,1])
})
