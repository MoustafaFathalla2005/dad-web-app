import test from 'node:test'
import assert from 'node:assert/strict'
import {groupsFor} from '../public/features/help/menu.js'
import {accountGuide} from '../public/features/help/navigation.js'
import {view,act,empty,allowed} from '../public/core.js'

test('Every allowed destination appears once, independent of role and delegated duties',()=>{
 for(const account of [{isAdmin:true,teacher:true},{faculty:true,teacher:true},{faculty:true,teacher:true,billing:true},{},{assistant:true,permissions:['roll']},{assistant:true,permissions:['grade','pay']},{assistant:true,permissions:['monitor']}]){
  const db={levels:[0],...account}
  const can=k=>allowed(db,k)
  const groups=groupsFor(db,can)
  assert(groups.every(([, ,ids])=>ids.length))
  const ids=[0,...groups.flatMap(x=>x[2])].sort((a,b)=>a-b)
  assert.deepEqual(ids,accountGuide(db,can).pages.map(p=>p.id))
  if(!db.teacher&&!db.assistant)assert.deepEqual(ids,[0,3,4,7,8,10,12,17,19,20])
 }
})
test('Students only receive their account. Roll staff do not receive usernames, grades, camera exceptions or billing',()=>{
 const db={...empty(),facultyHash:'ok',permissions:['roll']}
 act(db,'F',{op:'add',g:0,names:['Alaa','Ahmed'],fee:20})
 const [a]=db.students
 a.username='sample'
 a.exceptions={sample:'waiting'}
 const own=view(db,a.id)
 assert.equal(own.students.length,1)
 assert.equal(own.students[0].username,'sample')
 const helper=view(db,'A')
 for(const k of ['username','exceptions','fee','fees','submissions'])assert(!Object.hasOwn(helper.students[0],k))
 assert.deepEqual(helper.students[0].work,{})
 assert.equal(helper.bank.length,0)
 assert.throws(()=>act(db,a.id,{op:'add',g:0,names:['Example'],fee:0}))
})