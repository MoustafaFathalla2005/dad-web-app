import test from 'node:test'
import assert from 'node:assert/strict'
import {act,empty,view,day} from '../public/core.js'
import {coach,weekly} from '../public/features/experience/tools.js'
test('Closed and graded attempts only, no keys, lesson scoped, rolling week',()=>{
 const d={...empty(),facultyHash:'ok'}
 act(d,'F',{op:'add',g:0,names:['Ali'],fee:0})
 const s=d.students[0]
 const e={id:'e',g:0,q:[{options:['x','y'],key:1,text:'الفاعل'}]}
 d.exams.push(e)
 s.work.e={end:5,answers:[0],pending:false}
 const get=()=>view(d,s.id).exams[0]
 assert.equal(get().missed,undefined)
 e.closed=true
 s.work.e.pending=true
 assert.equal(get().missed,undefined)
 s.work.e.pending=false
 assert.deepEqual(get().missed,[0])
 assert.equal(get().q[0].key,undefined)
 const text=coach([get()],[{id:'a',title:'الفاعل',text:'الفاعل مرفوع.'},{owner:'B',title:'الفاعل',text:'الفاعل الآخر'}])
 assert.match(text,/مرفوع/)
 assert.doesNotMatch(text,/الآخر/)
 const summary=weekly({name:'Ali',days:[{date:day(),status:'حاضر'},{date:'2001-01-01',status:'حاضر'}],tasks:[],attempts:[{score:3,total:4,at:Date.now()}]})
 assert.match(summary,/75٪/)
 assert.match(summary,/1 من 1/)
})