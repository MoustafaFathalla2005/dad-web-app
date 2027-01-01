import test from 'node:test'
import assert from 'node:assert/strict'
import {act,empty} from '../public/core.js'
function setup(){
 const item={id:'s',title:'درس',g:0,owner:'F',when:'2027-02-10T12:00',duration:60,recipients:['p']}
 const db={...empty(),facultyHash:'seed',students:[{id:'p',g:0,name:'P',work:{}}],slots:[item]}
 return {db,item,change:{op:'moveSlot',slot:'s',g:0,previous:item.when,when:'2027-02-11T12:00'}}
}
test('Move one appointment without changing audience or duration, reject stale changes',()=>{
 const {db,item,change}=setup()
 const before=structuredClone(item)
 act(db,'F',change)
 assert.deepEqual(item,{...before,when:change.when})
 assert.equal(db.events[0].kind,'slot')
 assert.throws(()=>act(db,'F',{...change,when:'2027-02-12T12:00'}))
})
test('Protect read-only and student calendars, closed months and paid lessons',()=>{
 const {db,item,change}=setup()
 assert.throws(()=>act(db,'p',change))
 assert.throws(()=>act(db,'A',change))
 item.access={staff:[{id:'F:F',edit:false}]}
 assert.throws(()=>act(db,'F',change))
 delete item.access
 db.closedMonths={'2027-02':{}}
 assert.throws(()=>act(db,'T',change))
 db.closedMonths={}
 db.schoolPayroll={'2027-02':{work:[{id:'s'}]}}
 assert.throws(()=>act(db,'T',change))
 assert.equal(item.when,change.previous)
})
test('Reject invalid dates and overlapping lessons, allow adjacent appointments',()=>{
 const {db,item,change}=setup()
 db.slots.push({...item,id:'b',when:'2027-02-11T12:59'})
 assert.throws(()=>act(db,'F',change))
 assert.throws(()=>act(db,'F',{...change,when:'2027-02-30T09:00'}))
 act(db,'F',{...change,when:'2027-02-11T11:59'})
 assert.equal(item.when,'2027-02-11T11:59')
})
