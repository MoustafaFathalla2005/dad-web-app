import {studyIndex} from './search.js'
import {esc} from '../../shared/html.js'
export function passages(sources){
 const rows=[]
 for(const {page,text} of sources){
  for(const part of text.split(/[.!؟؛\n]+/u)){
   const s=part.replace(/\s+/g,' ').trim()
   if(s.length>=12&&s.length<=450&&/\p{L}/u.test(s))rows.push({page,text:s,title:''})
   if(rows.length>=500)return rows
  }
 }
 return rows
}
// Interleave pages so a dense first page cannot consume the full exam.
function spread(rows){
 const groups=new Map()
 for(const row of rows){
  if(!groups.has(row.page))groups.set(row.page,[])
  groups.get(row.page).push(row)
 }
 const pages=[...groups.values()],out=[]
 for(let i=0;out.length<rows.length;i++)for(const group of pages)if(group[i])out.push(group[i])
 return out
}
export function drafts(rows){
 const seen=new Set(),used=new Set(),questions=[]
 for(const {page,text} of spread(rows)){
  const signature=text.normalize('NFKD').replace(/[\p{M}ـ\s\p{P}]/gu,'')
  if(used.has(signature))continue
  used.add(signature)
  const words=[...new Set(text.match(/\p{L}[\p{L}\p{M}]{3,}/gu)||[])].sort((a,b)=>b.length-a.length)
  const key=words.find(w=>!seen.has(w))
  if(!key||text.split(' ').length<4)continue
  seen.add(key)
  const level=questions.length%3
  const prompt=[()=> 'أكمل كما ورد في الدرس «'+text.replaceAll(key,'……')+'»',()=> 'اشرح بأسلوبك معنى «'+text+'»',()=> 'ناقش الفكرة الآتية وادعم شرحك بمثال من عندك «'+text+'»'][level]()
  questions.push({page,text,prompt,key,level:['سهل','متوسط','متقدم'][level]})
  if(questions.length===12)break
 }
 return questions
}
const source=x=>'<small>ص '+x.page+'</small> '+esc(x.text)
export function tutor(modal,lesson,parsed,openDraft){
 const rows=passages(parsed.sources),questions=drafts(rows)
 const search=studyIndex(rows)
 const levels=['سهل','متوسط','متقدم']
 const filter=questions.length>1?'<label>مستوى السؤال<select id="difficulty"><option value="">كل المستويات</option>'+levels.filter(l=>questions.some(q=>q.level===l)).map(l=>'<option>'+l+'</option>').join('')+'</select></label>':''
 modal(lesson.title,'<p>نص الملف · تمت قراءة '+parsed.pages+' من '+parsed.total+' صفحة بحد ٤٠ ألف حرف.</p>'+
 '<label>اسأل عن فكرة في الدرس<input id="askBook" maxlength="160" placeholder="ما المقصود بالفاعل؟"></label><div id="citations" aria-live="polite"></div>'+
 (openDraft?'<h3>مسودة أسئلة مقالية</h3><p>اختر الأسئلة ثم عدّلها قبل النشر. المستويات مقترحة حسب نوع السؤال.</p>':'<h3>بطاقات المراجعة</h3>')+
 filter+'<div id="studyCards">'+(questions.length?questions.map((x,i)=>openDraft?'<label class="ticket"><input type="checkbox" data-draft="'+i+'">'+x.level+' · '+esc(x.prompt)+'<br>'+source(x)+'</label>':'<details><summary>'+x.level+' · '+esc(x.prompt)+'</summary><p>'+source(x)+'</p></details>').join(''):'<p>النص غير كافٍ. جرّب ملفًا بنص أوضح.</p>')+'</div>'+
 (openDraft&&questions.length?'<button type="button" id="openDraft" disabled>مراجعة الامتحان</button>':''))
 const ask=document.querySelector('#askBook')
 ask.oninput=()=>{
  const q=ask.value.trim()
  const hits=q.length>=3?search(q,3):[]
  document.querySelector('#citations').innerHTML=q.length<3?'':hits.map(({item})=>'<p>'+source(item)+'</p>').join('')||'لم أجد إجابة قريبة في النص المقروء.'
 }
 const picker=document.querySelector('#difficulty')
 const cards=document.querySelector('#studyCards')
 if(picker)picker.onchange=()=>{
  Array.from(cards.children).forEach((card,i)=>{
   card.hidden=!!picker.value&&picker.value!==questions[i].level
   if(card.hidden&&card.tagName==='DETAILS')card.open=false
  })
 }
 const button=document.querySelector('#openDraft')
 if(button){
  const selected=()=>Array.from(document.querySelectorAll('[data-draft]:checked'),el=>questions[+el.dataset.draft])
  for(const el of cards.querySelectorAll('[data-draft]'))el.onchange=()=>{
   const count=selected().length
   button.disabled=!count
   button.textContent=count?'مراجعة الامتحان · '+count+' من كل المستويات':'مراجعة الامتحان'
  }
  button.onclick=()=>openDraft(selected())
 }
}

export function essayGuide(lesson,q,answer){
 if(!lesson?.text||!answer)return ''
 const rows=passages([{page:1,text:lesson.text}]).slice(0,80)
 const match=studyIndex(rows)(q,1)[0]?.item
 if(!match)return ''
 const keywords=new Set(String(answer).split(/\s+/))
 const missing=[...new Set(match.text.split(/\s+/).filter(x=>x.length>=4&&!keywords.has(x)))].slice(0,4)
 return '<details><summary>مساندة التصحيح · راجع المعنى بنفسك</summary><p>'+esc(match.text)+'</p><p>'+esc(missing.length?'ألفاظ من الشرح لم تظهر حرفيًا في الإجابة · '+missing.join('، '):'راجع دقة المعنى والأمثلة.')+'</p><small>قد يستخدم الطالب مرادفات صحيحة. لا تُحتسب درجة تلقائيًا.</small></details>'
}
export function dailyPlan(exams,student,lessons,now=Date.now()){
 const latest=new Map()
 for(const e of exams){
  const a=student.work?.[e.id]
  if(!a?.end||a.pending||!e.lesson||!e.q.length||!Number.isFinite(a.score))continue
  const lesson=lessons.find(l=>l.id===e.lesson&&(l.owner||'F')===(e.owner||'F'))
  if(!lesson||latest.get(e.lesson)?.end>=a.end)continue
  const ratio=a.score/e.q.length
  const wait=ratio<.5?1:ratio<.7?3:7
  latest.set(e.lesson,{lesson,end:a.end,due:a.end+wait*86400000,ratio})
 }
 return [...latest.values()].filter(x=>x.due<=now).sort((a,b)=>a.ratio-b.ratio||a.due-b.due).slice(0,3)
}
