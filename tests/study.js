import {appendFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {studyIndex,excerpts,retrievalVersion} from '../public/features/study/search.js'
import {performance} from 'node:perf_hooks'

const sample=[
 ['المبتدأ والخبر','الجملة الاسمية تبدأ باسم. المبتدأ والخبر مرفوعان.','ما أركان الجملة الاسمية؟','كيف يعرب الخبر؟'],
 ['كان وأخواتها','الأفعال الناسخة ترفع الاسم وتنصب الخبر. أصبح الجو لطيفًا.','ماذا تفعل الأفعال الناسخة؟','كان الجو لطيفا'],
 ['إن وأخواتها','الحروف الناسخة تنصب الاسم وترفع الخبر. ليت الشباب يعود.','إعراب اسم إن وأخواتها','ما عمل الحروف الناسخة؟'],
 ['الحال','يبين الحال هيئة صاحبه وقت حدوث الفعل. عاد الجندي منتصرًا.','ما الذي يبين هيئة صاحبه؟','الحال في عاد الجندي منتصرا'],
 ['التمييز','اسم نكرة منصوب يزيل إبهام ما قبله. اشتريت لترًا حليبًا.','كيف أميز التمييز؟','اسم يزيل إبهام ما قبله'],
 ['الفاعل','الفاعل اسم مرفوع يدل على من قام بالفعل. قرأ الطفل القصة.','علامة رفع الفاعل','من قام بالفعل؟'],
 ['المفعول به','اسم منصوب يدل على من وقع عليه الفعل. أكل أحمد التفاحة.','إعراب المفعول به','اسم من وقع عليه الفعل'],
 ['جمع المذكر السالم','يرفع بالواو وينصب ويجر بالياء. حضر المعلمون.','علامة رفع جمع المذكر السالم','المعلمون يرفع بالواو'],
 ['همزة القطع','تظهر في النطق في أول الكلام ووسطه وتكتب فوق الألف أو تحتها.','متى تكتب همزة القطع؟','همزة تظهر في النطق'],
 ['التشبيه','للتشبيه طرفان هما المشبه والمشبه به. العلم مثل النور.','ما طرفا التشبيه؟','ما المشبه في العلم مثل النور؟'],
 ['الاستعارة','تشبيه حذف أحد طرفيه. ابتسم الصباح.','كيف أستخرج الاستعارة؟','تشبيه حذف أحد طرفيه'],
 ['المترادفات','الكلمات المتقاربة في المعنى مثل فرح وسرور.','ما معنى المترادفات؟','فرح وسرور من الكلمات المتقاربة']
]
test('Arabic lesson ranking, changes in spelling, unrelated queries and extractive summaries',()=>{
 const docs=sample.map(([title,text],id)=>({id,title,text}))
 const t=performance.now(),search=studyIndex(docs)
 const baseline=studyIndex(docs,{trigrams:false})
 const queries=sample.flatMap((row,id)=>row.slice(2).map(q=>({id,q})))
 const typos=queries.map(({id,q})=>({id,q:q.replace(/[ء-ي]{5,}/u,v=>v.slice(0,3)+v.slice(4))}))
 const variants=queries.map(({id,q})=>({id,q:'لو سمحت '+q.replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ل/g,'لَـ')+' ؟'}))
 for(const [label,tests] of [['plain',queries],['variant',variants],['typo',typos]]){
  let top=0,three=0,wordOnly=0
  for(const {q,id} of tests){
   if(baseline(q)[0]?.item.id===id)wordOnly++
   const matches=search(q)
   if(matches[0]?.item.id===id)top++
   if(matches.some(x=>x.item.id===id))three++
  }
  console.log(retrievalVersion,'wordOnly',wordOnly,label,top,'of',tests.length,'top-3',three)
  const min=label==='typo'?21:24
  assert(top>=min&&top>=wordOnly&&three>=min,'Arabic search quality dropped for '+label)
  if(process.env.GITHUB_STEP_SUMMARY){
   appendFileSync(process.env.GITHUB_STEP_SUMMARY,'- '+retrievalVersion+' · word-only baseline '+wordOnly+'/'+tests.length+' · '+label+' · top 1 '+top+'/'+tests.length+' · top 3 '+three+'/'+tests.length+'\n')
  }
 }
 for(const q of ['','   ','سرعة الضوء','عواصم أوروبا','التكامل والتفاضل'])assert.equal(search(q).length,0)
 for(const d of docs)assert(excerpts(d.title,d.text).every(line=>d.text.includes(line)))
 console.log('unit suite ms',Math.round(performance.now()-t))
 const big=studyIndex(Array.from({length:600},(_,i)=>({...docs[i%12],id:i})))
 const times=[]
 for(let i=0;i<120;i++){const begin=performance.now();big(queries[i%queries.length].q);times.push(performance.now()-begin)}
 console.log('600 entries 120 searches p95 ms',times.sort((a,b)=>a-b)[113].toFixed(3))
})
import {reviewPriorities} from '../public/core.js'
test('personal review ranks recent gaps, respects access and retires improved lessons',()=>{
 const exams=['a','b','c','d','e'].map((id,i)=>({id,g:1,q:Array(10),lesson:i===2?'a':id}))
 const s={id:'x',g:1,work:Object.fromEntries(exams.map(({id},i)=>[id,{end:i+1,score:[1,5,9,0,0][i]}]))}
 s.work.d.pending=true
 exams[4].recipients=['other']
 const picks=()=>reviewPriorities(exams,s,e=>({id:e.lesson,g:1})).map(p=>p.match.id)
 assert.deepEqual(picks(),['b'])
 s.work.c.score=2
 assert.deepEqual(picks(),['a','b'])
 s.work.c.score=7
 assert.deepEqual(picks(),['b'])
 assert.deepEqual(reviewPriorities(exams,s,e=>({id:e.lesson,g:1,owner:'other'})),[])
})

import {drafts} from '../public/features/study/tutor.js'
test('PDF drafts interleave pages, preserve sources and remove repeated sentences',()=>{
 const text='الفاعل اسم مرفوع يدل على من قام بالفعل'
 const rows=[text,'المبتدأ اسم مرفوع في بداية الجملة','الفاعلُ اسم مرفوع يدل على من قام بالفعل'].map(text=>({page:1,text}))
 rows.push({page:2,text:'الماء ضروري لحياة الكائنات الحية'})
 const qs=drafts(rows)
 assert.deepEqual(qs.map(x=>x.page),[1,2,1])
 for(const q of qs)assert(rows.some(r=>r.text===q.text&&r.page===q.page))
 assert.equal(drafts([]).length,0)
})

import {conversation as dialogue} from '../public/features/study/conversation.js'
test('Reading context stays on the selected source page',()=>{
 const rows=['الصفحة السابقة','الدرس الأول','الفاعل مرفوع','مثال من الدرس','صفحة أخرى'].map((text,i)=>({text,page:i===0?1:i===4?3:2}))
 const ask=dialogue(rows)
 assert.deepEqual(ask('السياق'),[])
 ask('الفاعل',true)
 assert.deepEqual(ask('السياق'),rows.slice(1,4))
 assert.deepEqual(ask('بعدها'),[rows[3]])
 ask('الدرس الأول',true)
 assert.deepEqual(ask('قبلها'),[])
})
