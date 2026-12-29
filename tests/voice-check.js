import test from 'node:test'
import assert from 'node:assert/strict'
import {summary,wordErrors} from '../public/features/study/voice-check.js'
import {allowStudy,inAttempt} from '../public/features/study/study-access.js'

test('Dictation counts insertions, substitutions and deletions, ignoring punctuation and diacritics',()=>{
 assert.deepEqual(wordErrors('كَتَبَ أحمد الدرس','كتب احمد الدرس.'),{errors:0,words:3})
 assert.deepEqual(wordErrors('كتب عمر الدرس','كتب زيد'),{errors:2,words:3})
 assert.deepEqual(wordErrors('قرأ أحمد','قرأ أحمد كتابا جديدا'),{errors:2,words:2})
})
test('Only summary counts are exported, not raw words or identifiers',()=>{
 const s=summary({dictation:{0:{...wordErrors('كتاب','كتاب'),transcript:'private'}},device:'هاتف',results:{0:1,1:-1,2:0},name:'private'})
 assert.ok(!s.includes('private')&&!s.includes('كتاب'))
 assert.match(s,/امتنع 1/)
})
test('Study tools respect all active groups and exclude non-study accounts',()=>{
 const exams=[{id:'e',batch:'other',minutes:5}]
 const student={work:{e:{start:1000}}}
 const session={students:[student],exams}
 assert.ok(inAttempt(exams,student,1001))
 assert.equal(allowStudy(session,1001),false)
 assert.ok(allowStudy(session,301000))
 student.work.e.end=2000
 assert.ok(allowStudy(session,2001))
 for(const role of [{guardian:true},{login:true},{independent:true},{assistant:true,levels:[]},{teacher:true,levels:[]}]){
  assert.equal(allowStudy({...session,...role}),false)
 }
 for(const role of [{isAdmin:true},{assistant:true,levels:[1]},{teacher:true,levels:[0]}])assert.ok(allowStudy(role))
})

import {writingWorkshop} from '../public/features/study/writing.js'
test('Each grade has a separate private writing practice with revision hints',()=>{
 const list=Array.from({length:12},(_,i)=>writingWorkshop(i))
 assert.equal(new Set(list.map(w=>w.idea)).size,12)
 for(const w of list){
  assert.match(w.respond('123').message,/جملة عربية/)
  const draft='تطل الشمس كل صباح على مدرستي في أول النهار'
  assert.equal(w.respond(draft).draft,draft)
  assert.match(w.respond(draft).message,/لم يتغيّر/)
  const end=w.respond(draft+' فأشعر بالدفء بالدفء')
  assert.equal(end.done,true)
  assert.match(end.message,/ترقيم/)
  assert.match(end.message,/التكرار/)
 }
})
