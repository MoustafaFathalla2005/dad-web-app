import {esc} from '../../shared/html.js'
import {studyIndex,excerpts} from '../study/search.js'
import {day} from '../../core.js'

export function weekly(c,now=Date.now()){
 const date=new Date(day()+'T00:00Z')
 date.setUTCDate(date.getUTCDate()-6)
 const since=date.toISOString().slice(0,10)
 const recent=x=>x.at&&x.at<=now&&new Date(x.at).toLocaleDateString('sv-SE',{timeZone:'Africa/Cairo'})>=since
 const marks=c.attempts.filter(recent).filter(x=>!x.pending&&x.total)
 const days=c.days.filter(x=>x.date>=since&&x.date<=day())
 const score=marks.length?Math.round(marks.reduce((a,x)=>a+x.score/x.total,0)*100/marks.length)+'٪':'لا توجد درجات نهائية'
 const previous=new Date(date)
 previous.setUTCDate(previous.getUTCDate()-7)
 const start=previous.toISOString().slice(0,10)
 const prior=c.attempts.filter(x=>!x.pending&&x.total&&x.at).filter(x=>{
  const d=new Date(x.at).toLocaleDateString('sv-SE',{timeZone:'Africa/Cairo'})
  return d>=start&&d<since
 })
 const avg=a=>Math.round(a.reduce((v,x)=>v+x.score/x.total,0)*100/a.length)
 const delta=prior.length&&marks.length?avg(marks)-avg(prior):null
 const advice=[]
 if(delta!==null)advice.push(delta===0?'متوسط ثابت مقارنة بالأسبوع السابق.':(delta<0?'انخفاض':'تحسّن')+' بمقدار '+Math.abs(delta)+' نقطة مئوية مقارنة بالأسبوع السابق.')
 if(delta<0||marks.length&&avg(marks)<60)advice.push('راجعوا سؤالًا أخطأ فيه الطالب معًا واطلبوا توضيحًا من المعلم.')
 if(days.some(x=>x.status==='غائب'))advice.push('يوجد غياب هذا الأسبوع. اتفقوا مع المعلم على تعويض ما فات.')
 return '<section class="weekly"><h2>آخر ٧ أيام · '+esc(c.name)+'</h2><p>'+since+' حتى '+day()+'</p><p>حضر '+days.filter(x=>x.status==='حاضر').length+' من '+days.length+' حصص مسجّلة · سلّم '+c.tasks.filter(recent).length+' واجبات</p><p>متوسط '+marks.length+' امتحانات مصححة · '+score+'</p><p>'+advice.join(' ')+'</p></section>'
}
export function coach(exams,lessons){
 const items=[]
 for(const e of exams)for(const i of e.missed||[]){
  const q=e.q[i]
  const sources=lessons.filter(l=>(l.owner||'F')===(e.owner||'F'))
  const match=sources.find(l=>l.id===e.lesson)||studyIndex(sources)(q.text,1)[0]?.item
  const tip=match&&excerpts(match.title,match.text||'',q.text,1)[0]
  items.push('<details><summary>'+esc(q.text)+'</summary><p>'+esc(tip||'راجع صيغة السؤال وحدد المطلوب ثم استبعد الاختيارات غير المناسبة. اطلب شرح المعلم عند الحاجة.')+'</p>'+(match?'<button data-op="extract" data-id="'+esc(match.id)+'">راجع '+esc(match.title)+'</button>':'')+'</details>')
 }
 return items.length?'<section class="ticket"><h2>مساعد المراجعة</h2><p>أخطاء الاختيار من امتحانات مغلقة، مع مقتطفات مقترحة من دروسك عند توفرها.</p>'+items.slice(0,12).join('')+'</section>':''
}
const bank=[
 [['الكلمة التي تدل على حدث','فعل','اسم','حرف'],['ما نوع «حديقة»؟','اسم','فعل','حرف'],['أيها حرف جر؟','في','كتب','بيت'],['أيها فعل ماضٍ؟','قرأ','يقرأ','اقرأ'],['ما جمع كتاب؟','كتب','كاتب','كتابة']],
 [['فاعل «حضر الطالب»','الطالب','حضر','ضمير مستتر'],['خبر «العلم نور»','نور','العلم','لا يوجد'],['نوع «أشرقت الشمس»','فعلية','اسمية','نداء'],['مفعول «قرأ عمر قصة»','قصة','عمر','قرأ'],['علامة رفع المثنى','الألف','الواو','الياء']],
 [['خبر كان في «كان الجو لطيفًا»','لطيفًا','الجو','كان'],['رفع جمع المذكر السالم','الواو','الألف','الياء'],['نصب جمع المؤنث السالم','الكسرة','الفتحة','الضمة'],['جزم المضارع المعتل الآخر','حذف حرف العلة','الفتحة','حذف النون'],['إعراب «مسرعًا» في عاد علي مسرعًا','حال','تمييز','بدل']]
]
export function adaptive(modal,level){
 let n=0,score=0
 const used=new Set()
 function next(){
  if(n===5)return modal('نتيجة التدريب', '<p>أجبت عن '+score+' من ٥ بشكل صحيح. التدريب لا يؤثر في درجاتك.</p>')
  const pool=bank[level].filter(x=>!used.has(x))
  const q=pool[Math.floor(Math.random()*pool.length)]
  used.add(q)
  const options=q.slice(1),correct=Math.floor(Math.random()*3)
  options.unshift(...options.splice(3-correct))
  modal('تدريب عربي · '+(++n)+' من ٥','<p>المستوى '+(level+1)+' · '+q[0]+'</p><div id="choices">'+options.map(x=>'<button>'+x+'</button>').join('')+'</div><p id="result" role="status"></p>')
  const buttons=document.querySelectorAll('#choices button')
  buttons.forEach((b,i)=>b.onclick=()=>{
   buttons.forEach(x=>x.disabled=true)
   const ok=i===correct
   score+=Number(ok)
   level=Math.min(2,Math.max(0,level+(ok?1:-1)))
   document.querySelector('#result').textContent=ok?'إجابة صحيحة':'الصواب هو '+q[1]
   const go=document.createElement('button')
   go.textContent=n===5?'النتيجة':'التالي'
   go.onclick=next
   document.querySelector('#choices').append(go)
  })
 }
 next()
}
export async function scan(modal,call,group,g){
 modal('مسح بطاقة الحضور','<video muted playsinline class="qrScan"></video><p id="qrHint">وجّه الكاميرا إلى رمز الطالب. راجع القائمة ثم احفظ الحضور.</p>')
 const video=document.querySelector('dialog video'),hint=document.querySelector('#qrHint')
 const dialog=video.closest('dialog')
 const active=()=>dialog.open&&video.isConnected
 if(!window.jsQR)await new Promise((ok,no)=>{
  const s=document.createElement('script')
  s.src='/jsQR.js';s.onload=ok;s.onerror=()=>no(Error('تعذر تحميل القارئ'));document.head.append(s)
 })
 if(!active())return
 const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false})
 const stop=()=>stream.getTracks().forEach(t=>t.stop())
 dialog.addEventListener('close',stop,{once:true})
 try{
  if(!active())return
  video.srcObject=stream
  await video.play()
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})
  canvas.width=480;canvas.height=Math.round(video.videoHeight/video.videoWidth*480)
  let last
  while(active()){
   await new Promise(r=>setTimeout(r,300))
   if(!active())break
   ctx.drawImage(video,0,0,480,canvas.height)
   const ticket=window.jsQR(ctx.getImageData(0,0,480,canvas.height).data,480,canvas.height)?.data
   if(!ticket||ticket===last||!ticket.startsWith('B1.')||ticket.length>100)continue
   last=ticket
   const {match}=await call({op:'scanQR',group,g,ticket})
   if(!active()||document.querySelector('#batchPicker')?.value!==group)break
   const field=match&&document.querySelector('#roll')?.elements.namedItem(match)
   if(!field){hint.textContent='رمز منتهي أو خارج المجموعة';continue}
   const name=field.closest('.row')?.innerText.split('\n')[0]||'الطالب'
   if(field.value&&field.value!=='حاضر'&&!confirm('تغيير حالة '+name+' إلى حاضر؟'))continue
   field.value='حاضر'
   hint.textContent='✓ '+name+' · احفظ القائمة بعد الانتهاء'
  }
 }finally{stop()}
}
