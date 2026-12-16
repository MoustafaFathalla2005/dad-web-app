import test from 'node:test'
import assert from 'node:assert/strict'
import {act,view,empty,day} from '../public/core.js'
test('12 classes of 50 with grading, attendance and fees',()=>{
 let db=empty()
 for(let g=0;g<12;g++)act(db,'T',{g,op:'add',fee:200,names:Array.from({length:50},(_,i)=>'طالب '+i)})
 assert.equal(db.students.length,600)
 assert.throws(()=>act(db,'T',{op:'add',names:['زائد'],fee:200,g:0}))
 let g=0,p=db.students[0],id=p.id
 act(db,'T',{op:'pay',id,g,month:'2026-12',amount:150})
 act(db,'T',{op:'roll',values:{[id]:'حاضر'},g,date:day()})
 assert.equal(p.fees['2026-12'],150);assert.equal(p.days[day()],'حاضر')
 act(db,'T',{op:'exam',g,title:'نحو',minutes:15,q:[{text:'السؤال',options:['أ','ب','ج','د'],key:2},{text:'مقالي',options:[]}]})
 let exam=db.exams[0].id
 assert.equal(view(db,id).students.length,1)
 assert.equal(view(db,id).exams[0].q.length,0)
 assert.equal(view(db,db.students[51].id).exams.length,0)
 assert.throws(()=>act(db,id,{op:'pay',id,g,amount:0,month:'2026-12'}))
 for(let s of db.students.slice(0,50)){
 act(db,s.id,{op:'start',exam});assert.equal(view(db,s.id).exams[0].q[0].key,undefined)
 act(db,s.id,{op:'submit',exam,answers:[2,'تجربة']})
 assert.equal(s.work[exam].score,1)
 assert.throws(()=>act(db,s.id,{op:'submit',exam,answers:[2,'نص']}))
 act(db,'T',{op:'grade',id:s.id,g,exam,feedback:'أحسنت',correct:[1]})
 assert.equal(s.work[exam].score,2)
 }
})
test('teacher, assistant and individual calendar scopes',()=>{
 const db=empty(),g=6
 act(db,'T',{g,op:'add',names:['أ','ب'],fee:250})
 let [p,q]=db.students
 act(db,'T',{g,op:'assistant',permissions:['roll','slot']})
 act(db,'A',{op:'roll',g,values:{[p.id]:'حاضر'},date:day()})
 assert.throws(()=>act(db,'A',{op:'pay',id:p.id,g,month:'2026-12',amount:10}))
 assert.throws(()=>act(db,'A',{op:'assistant',g,permissions:['pay']}))
 for(let who of ['A',p.id]){let s=view(db,who).students[0];for(let k of ['hash','fee','fees','note'])assert.ok(!(k in s))}
 const slot={op:'slot',g,title:'مراجعة',duration:60,when:'2027-01-01T15:30',target:p.id,repeat:4}
 act(db,'A',slot)
 assert.equal(view(db,p.id).slots.length,4)
 assert.equal(view(db,q.id).slots.length,0)
 assert.throws(()=>act(db,'T',{...slot,target:'',g:8}))
 assert.throws(()=>act(db,q.id,{...slot,when:'2027-02-01T12:00'}))
 assert.equal(view(db,'T').slots.length,4)
})
test('only authorized staff can grant a camera exception',()=>{
 const db=empty(),g=6
 act(db,'F',{op:'account',name:'طالب',username:'user1',g,fee:200})
 const p=db.students[0]
 p.encrypted='fixture'
 act(db,'F',{op:'exam',title:'لغة',g,minutes:20,q:[{text:'السؤال',options:[]}]})
 const exam=db.exams[0].id
 act(db,p.id,{op:'askPause',exam})
 const decision={op:'permit',g,exam,id:p.id,accept:true}
 assert.throws(()=>act(db,'A',decision))
 assert.throws(()=>act(db,p.id,decision))
 assert.equal(view(db,'A').students[0].encrypted,undefined)
 assert.equal(view(db,'T').students[0].encrypted,undefined)
 act(db,'T',{op:'assistant',g,permissions:['monitor']})
 act(db,'A',decision)
 assert.equal(p.exceptions[exam],'yes')
 assert.equal(view(db,'A').exams[0].q.length,0)
 assert.throws(()=>act(db,'F',{op:'account',name:'طالب',username:'USER1',g,fee:200}))
})