import test from 'node:test'
import assert from 'node:assert/strict'
import {act,view,empty,inbox,guardianView} from '../public/core.js'

test('Selected learners, staff modes, results and active attempts remain isolated',()=>{
 const db={...empty(),facultyHash:'seed',teachers:[{id:'m',name:'M',levels:[0],hash:'seed'}],students:['a','b'].map(id=>({id,name:id,g:0,work:{}}))}
 const access={staff:[{id:'F:F',edit:false},{id:'F:m',edit:true}],students:['a'],results:[]}
 const lesson={op:'lesson',title:'lesson',text:'text',g:0,access}
 assert.throws(()=>act(db,'F',lesson))
 act(db,'T',lesson)
 const id=db.lessons[0].id
 assert.equal(view(db,'b').lessons.length,0)
 assert.equal(inbox(db,'b').length,0)
 assert.equal(view(db,'a').lessons[0].access,undefined)
 const rev={op:'reviseItem',type:'lesson',g:0,item:id,text:'new',title:'renamed'}
 assert.throws(()=>act(db,'F',rev))
 assert.throws(()=>act(db,'a',rev))
 db.instructor=db.teachers[0]
 act(db,'F',rev)
 assert.equal(view(db,'a').lessons[0].text,'new')
 const share={op:'shareItem',type:'lesson',item:id,g:0,access:{...access,students:['b'],staff:[]}}
 assert.throws(()=>act(db,'F',share))
 act(db,'T',share)
 assert.equal(view(db,'F').lessons.length,0)
 assert.equal(view(db,'a').lessons.length,0)
 assert.equal(view(db,'b').lessons.length,1)
 act(db,'T',{op:'exam',title:'Exam',minutes:15,q:[{text:'test',options:[]}],g:0,access})
 const item=db.exams[0].id
 db.students[0].work[item]={start:Date.now()}
 assert.throws(()=>act(db,'T',{...share,type:'exam',item}))
 Object.assign(db.students[0].work[item],{end:Date.now(),score:1,feedback:'private'})
 db.guardians=[{id:'g',name:'Parent',children:['a']}]
 assert.equal(guardianView(db,'P:g').children[0].attempts.length,0)
 delete db.instructor
 assert.equal(view(db,'F').students[0].work[item],undefined)
 assert.throws(()=>act(db,'F',{op:'close',exam:item,g:0}))
 assert.equal(view(db,'a').students[0].work[item].score,undefined)
 act(db,'T',{...share,type:'exam',item,access:{...access,results:['a']}})
 assert.equal(view(db,'a').students[0].work[item].score,1)
 assert.equal(guardianView(db,'P:g').children[0].attempts[0].score,1)
 db.operator={id:'helper',lead:'F',levels:[0],permissions:['grade']}
 db.assistants=[{id:'helper',links:[db.operator]}]
 act(db,'T',{...share,type:'exam',item,access:{...access,staff:[{id:'A:helper',edit:false,marks:true}]}})
 assert.equal(view(db,'A').students[0].work[item].score,1)
 assert.throws(()=>act(db,'A',{op:'close',exam:item,g:0}))
 assert.equal(view(db,'b').exams.length,0)
})

test('Homework and appointment shares cannot escape a group',()=>{
 const db={...empty(),facultyHash:'seed',students:['a','b'].map(id=>({id,name:id,g:0,work:{}})),groups:[{id:'g',owner:'F',g:0,members:['a']}],tasks:[{id:'q',owner:'F',g:0,batch:'g',recipients:['a']}],slots:[{id:'s',owner:'F',g:0,batch:'g',recipients:['a']}]}
 db.students[0].submissions={q:{pdf:'private'}}
 for(const [type,item] of [['task','q'],['slot','s']]){
  const req={op:'shareItem',type,item,g:0,access:{students:['b'],staff:null}}
  assert.throws(()=>act(db,'T',req))
  act(db,'T',{...req,access:{students:['a'],staff:[{id:'F:F',edit:false}]}})
  assert.equal(view(db,'b')[type+'s'].length,0)
  assert.equal(view(db,'a')[type+'s'].length,1)
 }
 assert.equal(view(db,'F').students[0].submissions.q,undefined)
 assert.throws(()=>act(db,'F',{op:'cancel',slot:'s',g:0}))
})
