import {test} from 'node:test'
import assert from 'node:assert/strict'
import {act,empty,view,day} from '../public/core.js'
function fixture(){
 const db={...empty(),facultyHash:'active'}
 const run=(op,fields={},actor='F')=>act(db,actor,{g:0,op,...fields})
 run('add',{names:['Salma','Ali'],fee:500})
 const [a,b]=db.students
 run('cohort',{name:'A',members:[a.id],fee:250})
 run('cohort',{name:'B',members:[a.id,b.id],fee:300})
 return {a,b,db,run,batch:db.groups[0].id,second:db.groups[1].id}
}
test('cohort content, roster changes, attendance and inbox are scoped',()=>{
 const {a,b,db,run,batch,second}=fixture()
 run('lesson',{batch,title:'Grammar',text:'Q'})
 run('task',{batch,title:'Writing',text:'Q',deadline:Date.now()+100000})
 run('exam',{batch,title:'Quiz',minutes:1,q:[{text:'Q',options:[]}]})
 run('slot',{batch,title:'Class',when:'2028-01-01T08:00',duration:60})
 for(const key of ['tasks','exams','lessons','slots']){
  assert.equal(view(db,b.id)[key].length,0)
  assert.equal(view(db,a.id)[key].length,1)
  assert.equal(view(db,a.id)[key][0].recipients,undefined)
 }
 assert.equal(view(db,b.id).inbox.length,0)
 assert.equal(view(db,a.id).groups[0].members,undefined)
 assert.throws(()=>run('start',{exam:db.exams[0].id},b.id))
 run('roll',{batch,date:day(),values:{[a.id]:'حاضر',[b.id]:'حاضر'}})
 run('roll',{batch:second,date:day(),values:{[a.id]:'غائب'}})
 assert.equal(a.days[batch+':'+day()],'حاضر')
 assert.equal(a.days[second+':'+day()],'غائب')
 assert.deepEqual(b.days,{})
 run('cohort',{batch,name:'A',members:[b.id],fee:250})
 assert.equal(view(db,a.id).lessons.length,1)
 assert.equal(view(db,b.id).lessons.length,0)
 assert.equal(view(db,b.id).inbox.length,0)
 db.teachers=[{id:'math',hash:'test',levels:[0],name:'math',billing:true}]
 db.instructor=db.teachers[0]
 assert.equal(view(db,'F').groups.length,0)
 assert.throws(()=>run('lesson',{batch,title:'Q',text:'Q'}))
})
test('independent installments, discount, reversal, replay and legacy balances',()=>{
 const {a,b,db,run,batch,second}=fixture()
 const month='2026-12',key=batch+':'+month
 const pay=(ref,amount,op='installment',opts={},user)=>run(op,{id:a.id,batch,month,ref,amount,...opts},user)
 run('pay',{id:a.id,month,amount:30})
 pay('one',80);pay('two',120);pay('cut',50,'discount')
 assert.equal(a.fees[key],200)
 assert.equal(a.fees[month],30)
 assert.equal(a.fees['txn:cut'].balance,0)
 assert.throws(()=>pay('one',80))
 assert.throws(()=>pay('too',1))
 assert.throws(()=>pay('wrong',1,'installment',{id:b.id}))
 pay('other',70,'installment',{batch:second})
 assert.equal(a.fees[second+':'+month],70)
 const reverse=(user)=>pay('reverse',0,'cancelPayment',{original:'two'},user)
 assert.throws(()=>reverse('F'))
 reverse('T')
 assert.equal(a.fees[key],80)
 assert.throws(()=>pay('again',0,'cancelPayment',{original:'two'},'T'))
 assert.equal(view(db,a.id).students[0].fees,undefined)
 db.primary={billing:false}
 assert.throws(()=>pay('late',1))
 assert.equal(view(db,'F').students[0].fees,undefined)
 run('expense',{month,title:'Paper',amount:25,ref:'paper'},'T')
 assert.deepEqual(view(db,'F').expenses,[])
 assert.equal(view(db,'T').expenses.length,1)
 const original=db.expenses[0].id
 run('reverseExpense',{original},'T')
 assert.equal(db.expenses[0].amount,-25)
 assert.throws(()=>run('reverseExpense',{original},'T'))
})