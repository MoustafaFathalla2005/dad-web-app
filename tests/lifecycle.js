import test from 'node:test'
import assert from 'node:assert/strict'
import {paidMonths,renewals,linkLead,milestones} from '../api/_lifecycle.js'
import {conversation,multipleChoice} from '../public/features/study/conversation.js'
test('Join requests link by confirmed grade and explicit ID, never by name',()=>{
 const a={id:'a',g:0,name:'A',fees:{'due:2026-10':300,'discount:2026-11':10,'2026-12':90,'g:2026-12':30,'2027-01':20},days:{'g:2026-12-16':'حاضر'}}
 const db={students:[a]},rows=[{id:'1',created:Date.parse('2026-12-15'),state:'new',grade:0}]
 const b={item:'1',student:'a',prior:''}
 assert.equal(linkLead(db,rows,b),false)
 rows[0].state='confirmed'
 assert.equal(linkLead(db,rows,b),true)
 assert.equal(linkLead(db,rows,b),false)
 assert.deepEqual(paidMonths(a),['2026-12','2027-01'])
 assert.deepEqual(renewals([a],'2027-01'),{base:1,renewed:1,previous:'2026-12'})
 assert.equal(milestones(db,rows[0]).attended,true)
 assert.equal(linkLead(db,rows,{item:'1',student:'',prior:'a'}),true)
 assert.equal(milestones(db,rows[0]).id,'')
})
test('Conversation citations stay in the supplied book and choices include the source word',()=>{
 const rows=['الفاعل اسم مرفوع','الفاعل بعد الفعل الماضي','نائب الفاعل في الجملة'].map((text,page)=>({page,text,title:''}))
 const ask=conversation(rows)
 const top=ask('الفاعل',true),more=ask('المزيد',true)
 assert.equal(top.length,2)
 assert.equal(more.length,1)
 assert(!top.includes(more[0]))
 assert.deepEqual(conversation(rows)('المزيد',true),[])
 const q=multipleChoice({...rows[0],key:'الفاعل'},rows,1)
 assert.equal(q.options[q.correct],'الفاعل')
 assert.equal(new Set(q.options).size,4)
})
