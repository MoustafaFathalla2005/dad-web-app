import {lessonCoach,suggestTerms,correctTerm} from '../public/features/study/coach.js'
import {pairs} from '../public/features/study/reading.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
const rows=[{text:'الفاعل اسم مرفوع يدل على من قام بالفعل',page:2,title:''},{text:'مصدر الطاقة هو الشمس',page:3,title:''}]
test('Voice coach stays in lesson, gives examples, handles retry and resets',()=>{
 const chat=lessonCoach(rows)
 assert.match(chat('start').text,/قام بالفعل/)
 assert.equal(chat('ask','الفاعل').page,2)
 assert.match(chat('example').text,/مَرْيَم/)
 assert.match(chat('quiz').text,/من رسم/)
 assert.match(chat('ask','وردة').text,/حاول/)
 assert.match(chat('ask','مَرْيَمُ').text,/أحسنت/)
 assert.equal(chat('next').page,3)
 assert.match(chat('quiz').text,/فراغ/)
 chat('reset')
 assert.match(chat('ask','المحيطات').text,/لم أجد/)
 assert.equal(chat('ask','مصدر الطاقة').page,3)
 assert.equal(lessonCoach([])('start').page,undefined)
})
test('Contrast exercises give examples for both target letters',()=>{
 for(const [a,b,x,y,hint] of pairs){assert(x.startsWith(a)&&y.startsWith(b)&&hint.length>15)}
})

import {courses,linkIdeas,shortSpeech} from '../public/features/study/curriculum.js'
import {passages} from '../public/features/study/tutor.js'
test('Cross-subject tutorial cards match sources, quizzes and page transitions',()=>{
 for(const [key,tip,example,prompt,answer] of courses){
  const c=lessonCoach([{text:'درس '+key,page:7,title:''}])
  assert(c('start').text.includes(tip),key)
  assert(c('example').text.includes(example),key)
  assert(c('quiz').text.includes(prompt),key)
  assert.match(c('ask',answer).text,/أحسنت/)
 }
 const c=lessonCoach([{text:'مساحة المستطيل',page:1,title:''},{text:'التبخر',page:5,title:''}])
 c('quiz');assert.match(c('ask','١٥').text,/أحسنت/)
 assert.equal(c('jump','1').page,5)
 assert.match(c('explain').text,/بخار/)
 assert.match(linkIdeas('يتبخر الماء بسبب الحرارة'),/السبب/)
 assert.match(shortSpeech('٣ × ٤'),/ثلاثة.*في.*أربعة/)
 assert(passages([{text:'مسافة 3.5 متر. '+('عبارة '.repeat(200)),page:2}]).length>2)
})

import {compareSound} from '../public/features/study/contrast.js'
test('Unclear and identical sounds are never classified',()=>{
 const tone=Float32Array.from({length:8000},(_,i)=>.4*Math.sin(i*.15))
 assert.equal(compareSound(new Float32Array(8000),[tone,tone]),-1)
 assert.equal(compareSound(tone,[tone,tone]),-1)
})

import {helpSearch} from '../public/features/help/chat.js'
import {highlights} from '../public/features/study/notebook.js'
test('Platform assistant ranks business tasks and isolates families',()=>{
 const search=helpSearch({isAdmin:true,teacher:true,levels:[1]},()=>true)
 assert.equal(search('ازاي احسب مرتب المعلم')[0].key,'wages')
 assert.equal(search('ازاي اضيف طالب')[0].key,'students')
 assert.equal(search('احجز')[0].key,'leads')
 const family=helpSearch({guardian:true},()=>false)
 for(const q of ['مرتب المعلم','المالية','شكاوى','درجات'])assert(family(q).every(x=>[0,20].includes(x.id)))
 const student=helpSearch({},()=>false)
 assert(!student('مرتب المعلم').some(x=>x.key==='wages'))
})
test('Notebook retains provenance for repeated text',()=>{
 const result=highlights([...rows,...rows.map(r=>({...r,page:7}))],'الفاعل')
 assert.deepEqual(result.map(x=>x.page),[2,3])
})

import {research} from '../public/features/study/sources.js'
test('Research interleaves sources and preserves page references',()=>{
 const ask=research(['كتاب','ملخص'].map((name,i)=>({name,rows:[{text:'مساحة المستطيل',title:'',page:i+1}]})))
 assert.deepEqual(ask('مساحة المستطيل').map(x=>[x.source,x.page]),[['كتاب',1],['ملخص',2]])
 assert.deepEqual(ask('المزيد'),[])
 assert.deepEqual(ask('الاستعارة'),[])
})

import {storyboard} from '../public/features/study/notebook.js'
test('Narrated lesson distinguishes teacher sources, examples and pause for recall',()=>{
 const scenes=storyboard([{text:'مساحة المستطيل تساوي الطول في العرض',page:4}],'مساحة المستطيل','احسب مساحة الحديقة','deep')
 assert.equal(scenes[1].page,4)
 assert.equal(scenes.find(x=>x.draw).page,null)
 assert(scenes.some(x=>x.kind.includes('فكّر')))
 assert(scenes.every(x=>x.text))
})

import {lookup,topics} from '../public/features/study/arabic.js'
test('Arabic conversation, contrasts, follow-ups and scope',()=>{
 for(const row of topics)assert.equal(lookup('اشرح '+row[0]).topic,row)
 const res=lookup('ما الفرق بين الحال والنعت؟')
 assert.match(res.text,/النعت/)
 assert.match(lookup('هات مثال',res.topic).text,/مبتسم/)
 assert.equal(lookup('درس النيل',null,[]),null)
 assert.equal(lookup('درس النيل',null,[{title:'النيل',text:'نهر'}]).text,'نهر')
 assert.match(lookup('ما مرادف كلمة شجاع؟').text,/جريء/)
 assert.match(lookup('مريم',lookup('اشرح الفاعل').topic).text,/بالضبط/)
 assert.equal(lookup('أعرب الفاعل في المثال'),null)
})

import {catalog} from '../public/features/study/egypt.js'
import {reader} from '../public/features/study/source-room.js'
import {tutorRequest} from '../api/_arabic.js'
test('Official PDF index and session-only retrieval',()=>{
 assert.equal(new Set(catalog.map(x=>x[0])).size,12)
 for(const [grade,title,url] of catalog){
  assert.ok(grade>=0&&grade<=11&&title)
  assert.equal(new URL(url).origin,'https://elearnningcontent.blob.core.windows.net')
 }
 const query=reader([{page:31,text:'تغلي المياه عند درجة حرارة مرتفعة'},{page:32,text:'الجبال والهضاب من التضاريس'}])
 assert.equal(query('الجبال').page,32)
 assert.equal(query('ما الفاعل'),null)
})
test('Local tutor sends only bounded study context, rejects incomplete output',async()=>{
 const {answer}=await tutorRequest({question:'اشرح',passage:'س'.repeat(4000),secret:'never'},async(url,opts)=>{
  assert.equal(url,'http://127.0.0.1:11434/api/generate')
  assert.ok(!opts.body.includes('never')&&opts.body.length<2000)
  return Response.json({response:'</think>إجابة',done:true})
 })
 assert.equal(answer,'إجابة')
 assert.ok((await tutorRequest({question:'س'},async()=>Response.json({response:'</think>نص',done:true,done_reason:'length'}))).error)
})

import {recordingIssue} from '../public/features/study/contrast.js'
test('Reject clipped, silent, short and steady noise before comparing pronunciation',()=>{
 assert.match(recordingIssue(new Float32Array(500)),/كاملة/)
 assert.match(recordingIssue(new Float32Array(16000)),/منخفض/)
 assert.match(recordingIssue(new Float32Array(16000).fill(1)),/الميكروفون/)
 assert.match(recordingIssue(new Float32Array(16000).fill(.1)),/خلفية/)
 const pulse=Float32Array.from({length:16000},(_,i)=>i>3000&&i<9600?.25*Math.sin(i/8):0)
 assert.equal(recordingIssue(pulse),'')
})

test('Quick lookup updates a renamed lesson and ignores other accounts',()=>{
 const doc={title:'النيل',text:'نهر'}
 assert.equal(lookup('درس النيل',null,[doc]).text,'نهر')
 doc.title='البحر'
 assert.equal(lookup('درس النيل',null,[doc]),null)
 assert.equal(lookup('درس البحر',null,[doc]).text,'نهر')
 assert.equal(lookup('درس البحر',null,[]),null)
})

test('Arabic dictation suggests a term without replacing correct input',()=>{
 const rows=[{text:'المفعول'}]
 assert.equal(suggestTerms(rows,'ما المفعول').length,0)
 assert.ok(suggestTerms(rows,'ما المفعولل').some(o=>o.term==='المفعول'))
})

test('A chosen spelling hint retains hamza, matches vocalized input and changes one word only',()=>{
 const rows=[{text:'إِمْلَاء الدرس'}],line='وإملااء، إِمْلااء إملااء'
 const hit=suggestTerms(rows,line).find(x=>x.word==='إِمْلااء')
 assert.equal(hit.term,'إملاء')
 assert.equal(correctTerm(line,hit.word,hit.term),'وإملااء، إملاء إملااء')
 assert.equal(correctTerm('وإملااء إملااء إملااء','إملااء','إملاء'),'وإملااء إملاء إملااء')
 assert.equal(suggestTerms(rows,'إملاء').length,0)
})

test('Help offers voice and writing to learners and respects view-only office access',()=>{
 const student=helpSearch({},()=>false)
 assert.equal(student('الميكروفون مش شغال')[0].key,'soundCheck')
 assert.equal(student('تدريب كتابة')[0].id,4)
 assert.ok(helpSearch({guardian:true},()=>false)('مخارج الحروف').every(x=>x.id!==4))
 const staff=helpSearch({teacher:true,faculty:true,levels:[0],billing:true,office:{accounts:1,fees:1}},()=>true)
 assert.match(staff('ازاي اضيف طالب')[0].detail,/فقط/)
 assert.match(staff('تحصيل')[0].detail,/فقط/)
})
