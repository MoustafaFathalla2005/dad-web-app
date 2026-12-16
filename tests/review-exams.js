import test from 'node:test'
import assert from 'node:assert/strict'
import {act,empty,view} from '../public/core.js'
test('review bank follows the active teaching assignment and exam coverage stays within it',()=>{
 const db={...empty(),facultyHash:'yes',teachers:[{id:'other',name:'B',username:'other',levels:[0],hash:'yes'}]}
 const op=db.operator={id:'helper',lead:'F',levels:[0],permissions:['grade']}
 const question={text:'الحال',unit:'نحو',term:1,level:'سهل',options:['أ','ب','ج','د'],key:0}
 const add={op:'bank',g:0,questions:[question]}
 act(db,'A',add)
 const item=db.bank[0].id
 assert.equal(view(db,'F').bank[0].id,item)
 op.lead='other'
 assert.deepEqual(view(db,'A').bank,[])
 assert.throws(()=>act(db,'A',{op:'archiveQuestion',g:0,item}))
 act(db,'A',add)
 const lesson=(owner,title)=>act(db,'T',{op:'lesson',owner,g:0,title,text:title})
 lesson('other','test')
 lesson('F','one')
 lesson('F','two')
 const [a,b,c]=db.lessons.map(l=>l.id)
 op.lead='F'
 const exam={op:'exam',kind:'comprehensive',g:0,title:'شامل',q:[question],minutes:10}
 for(const coverage of [[],[a],[a,a],[a,c],[a,'absent']])assert.throws(()=>act(db,'A',{...exam,coverage}))
 db.lessons[1].batch='restricted'
 assert.throws(()=>act(db,'A',{...exam,coverage:[a,b]}))
 delete db.lessons[1].batch
 act(db,'A',{...exam,coverage:[a,b]})
 assert.equal(db.exams[0].final,false)
 assert.deepEqual(db.exams[0].coverage,[a,b])
 act(db,'F',{...exam,kind:'lesson',lesson:a})
 assert.equal(db.exams[0].lesson,a)
 assert.throws(()=>act(db,'T',{...exam,kind:'lesson',lesson:c,owner:'F'}))
 assert.throws(()=>act(db,'F',{...exam,kind:'lesson'}))
 op.permissions=['roll']
 assert.deepEqual(view(db,'A').bank,[])
 assert.throws(()=>act(db,'A',{...exam,coverage:[a,b]}))
 assert.throws(()=>act(db,'A',{op:'archiveQuestion',g:0,item}))
 act(db,'T',{op:'add',g:0,names:['طالب'],fee:0})
 assert.deepEqual(view(db,db.students[0].id).bank,[])
})