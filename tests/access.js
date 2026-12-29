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

test('Library, bank and group scopes do not grant management rights',()=>{
 const db={...empty(),facultyHash:'x',students:['a','b'].map(id=>({id,name:id,g:0,work:{}})),groups:[{id:'g',g:0,owner:'F',members:['a']}],resources:[{id:'r',title:'Book',term:1,g:0}],bank:[{id:'k',owner:'F',g:0}]}
 for(const [type,item] of [['resource','r'],['group','g'],['bank','k']]){
  const req={op:'shareItem',type,item,g:0,access:{staff:[{id:'F:F',edit:false}],students:type==='resource'?['a']:null}}
  assert.throws(()=>act(db,'F',req))
  act(db,'T',req)
 }
 assert.equal(view(db,'a').resources.length,1)
 assert.equal(view(db,'b').resources.length,0)
 assert.equal(view(db,'a').resources[0].access,undefined)
 assert.throws(()=>act(db,'F',{op:'archiveQuestion',g:0,item:'k'}))
 assert.throws(()=>act(db,'F',{op:'cohort',g:0,batch:'g',fee:1,members:['a'],name:'New'}))
 assert.throws(()=>act(db,'F',{op:'dropResource',g:0,item:'r'}))
})

test('Admin grants and revokes independently for the teacher and assistant',()=>{
 const db={...empty(),facultyHash:'seed',assistants:[{id:'a',links:[{lead:'F',levels:[0],limit:[0],cap:[],permissions:[]}]}],operator:{id:'a',lead:'F',levels:[0],permissions:['pay']},students:[{id:'s',g:0,name:'N',fee:50,fees:{},username:'user',work:{}}]}
 const set=(target,n)=>({op:'officePolicy',target,rights:{fees:n,accounts:n,settings:n}})
 for(const [role,key] of [['F','F:F'],['A','A:a:F']]){
  for(const u of ['A','F','s'])assert.throws(()=>act(db,u,set(key,2)))
  const edit={op:'edit',id:'s',g:0,name:'Edited',username:'user'}
  const pay={op:'installment',id:'s',g:0,month:'2026-12',amount:1,ref:'test'+role}
  act(db,'T',set(key,1))
  assert.equal(view(db,role).students[0].fee,50)
  assert.equal(view(db,role).students[0].username,'user')
  assert.throws(()=>act(db,role,edit));assert.throws(()=>act(db,role,pay))
  act(db,'T',set(key,2));act(db,role,edit);act(db,role,pay)
  act(db,'T',set(key,0))
  assert.equal(view(db,role).students[0].fee,undefined)
  assert.equal(view(db,role).students[0].username,undefined)
  assert.throws(()=>act(db,role,edit))
 }
})

test('A shared assistant has independent office rights for each teacher',()=>{
 const links=['F','math'].map(lead=>({lead,levels:[0],limit:[0],permissions:[],cap:[]}))
 const db={...empty(),facultyHash:'seed',teachers:[{id:'math',name:'Math',levels:[0],hash:'seed'}],
  assistants:[{id:'shared',links}],operator:{id:'shared',...links[0]}}
 const set=(lead,n)=>act(db,'T',{op:'officePolicy',target:'A:shared:'+lead,rights:{fees:n,accounts:n,settings:n}})
 set('F',2);set('math',1)
 assert.equal(view(db,'A').accounts,true)
 db.operator={id:'shared',...links[1]}
 assert.equal(view(db,'A').accounts,false)
 assert.equal(view(db,'A').office.fees,1)
 set('F',0)
 assert.equal(view(db,'A').office.settings,1)
 db.operator={id:'shared',...links[0]}
 assert.equal(view(db,'A').office.fees,0)
 assert.equal(view(db,'A').accounts,false)
})
