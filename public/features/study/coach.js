import {studyIndex} from './search.js'
import {speakButton} from './reading.js'
import {plain,concept,courses,sourceQuiz,linkIdeas} from './curriculum.js'
const grammar=[
 ['الفاعل','اسأل نفسك من الذي قام بالفعل؟','رَسَمَتْ مَرْيَمُ وَرْدَةً.','من رسم الوردة؟','مريم','مَرْيَمُ هي الفاعل لأنها قامت بالرسم.'],
 ['المفعول به','اسأل عن الشيء الذي وقع عليه الفعل.','قَرَأَ عُمَرُ قِصَّةً.','ماذا قرأ عمر؟','قصة','قِصَّةً هي المفعول به لأن القراءة وقعت عليها.'],
 ['المبتدأ','حدّد ما نتحدّث عنه في الجملة الاسمية.','الْحَدِيقَةُ وَاسِعَةٌ.','ما الذي نتحدث عنه؟','الحديقة','الْحَدِيقَةُ مبتدأ، وواسعة خبر.'],
 ['الخبر','ابحث عمّا أتمّ معنى الجملة وأخبرنا بشيء عن المبتدأ.','السَّمَاءُ صَافِيَةٌ.','ما الكلمة التي أخبرتنا عن السماء؟','صافية','صَافِيَةٌ خبر المبتدأ السماء.'],
 ['الفعل الماضي','تخيّل أن الحدث حصل أمس وانتهى.','نَامَ الطِّفْلُ مُبَكِّرًا.','ما الفعل الذي حدث في الماضي؟','نام','نَامَ فعل ماض.'],
 ['الفعل المضارع','فكّر في حدث يقع الآن أو سيقع لاحقًا.','يَكْتُبُ عَلِيٌّ دَرْسَهُ.','ما الفعل المضارع؟','يكتب','يَكْتُبُ فعل مضارع.']
]
export const bank=[...grammar,...courses]
const arabicWords=text=>text.match(/[ء-يً-ْٰٱ]+/gu)||[]
const normalized=word=>plain(word).replace(/[ٱ]/gu,'ا').replace(/ـ/g,'')
export function suggestTerms(rows,transcript){
 const heard=new Set(arabicWords(transcript).filter(w=>normalized(w).length>=4))
 const lexicon=new Map()
 for(const row of rows)for(const source of arabicWords(row.text||'')){
  const key=normalized(source)
  if(key.length>=4&&!lexicon.has(key))lexicon.set(key,source.replace(/[ً-ْٰـ]/gu,''))
 }
 const result=[]
 for(const word of heard){
  const token=normalized(word)
  if(lexicon.has(token))continue
  for(const [key,term] of lexicon){
   if(Math.abs(token.length-key.length)>1||key[0]!==token[0])continue
   const short=token.length<=key.length?token:key,long=token.length<=key.length?key:token
   let n=0
   while(n<short.length&&short[n]===long[n])n++
   if(short.slice(n+Number(short.length===long.length))===long.slice(n+1)){
    result.push({word,term})
    if(result.length===3)return result
   }
  }
 }
 return result
}
// Always replace only the single whole word the learner approved.
export function correctTerm(text,word,term){
 let used=false
 return text.replace(/[ء-يً-ْٰٱ]+/gu,w=>{
  if(used||w!==word)return w
  used=true
  return term
 })
}
export function lessonCoach(rows){
 const search=studyIndex(rows)
 let index=0,quiz=null,topic
 const respond=(action,input='')=>{
  const q=plain(input)
  if(action==='reset'){index=0;quiz=null;topic=null;return}
  if(!rows.length)return {text:'أضف نصًا أوضح للدرس أولًا.'}
  if(action==='ask'&&quiz&&q){
   const ok=q===plain(quiz.answer)
   if(!ok&&!quiz.attempted){quiz.attempted=true;return {text:'حاول مرة أخرى. '+(/^\d/.test(quiz.answer)?'راجع العملية والوحدات. ':'تبدأ الكلمة بحرف '+quiz.answer[0]+'. ')+quiz.prompt,page:rows[index].page}}
   const text=(ok?'أحسنت. ':'الإجابة في هذا التدريب هي '+quiz.answer+'. ')+quiz.reason
   quiz=null
   return {text,page:rows[index].page}
  }
  quiz=null
  if(action==='ask'&&q){
   if(/^(كمل|التالي|بعدها)$/.test(q))action='next'
   else if(/^(مثال|اديني مثال|مثال تاني)$/.test(q))action='example'
   else if(/^(اختبرني|اسالني)$/.test(q))action='quiz'
   else if(/^(بسط|بسطها|مش فاهم|اشرح تاني)$/.test(q))action='explain'
   else{
    const match=search(q,1)[0]
    if(!match)return {text:'لم أجد هذا في الدرس. اسألني بكلمة من النص أو اختَر الفكرة التالية.'}
    index=rows.indexOf(match.item)
    topic=concept(bank.filter(entry=>concept([entry],match.item.text)),q)
   }
  }
  if(action==='jump'&&rows[Number(input)]){index=Number(input);topic=null}
  if(action==='next'){index=(index+1)%rows.length;topic=null}
  if(action==='start'){index=0;topic=null}
  const {text,page}=rows[index],base=plain(text)
  const guide=topic||concept(bank,base)
  if(action==='quiz'){
   if(guide)quiz={prompt:guide[2]+' '+guide[3],answer:guide[4],reason:guide[5]}
   else quiz=sourceQuiz(text)
   if(quiz)return {text:quiz.prompt,page,example:!!guide}
  }
  if(action==='example'){
   if(guide)return {text:guide[2]+' '+guide[5],page,example:true}
   const next=rows[index+1]
   return {text:next?.page===page?'من سياق الفكرة. '+next.text:'لا يوجد مثال إضافي هنا. جرّب سؤال المراجعة.',page}
  }
  if(action==='explain'&&guide)return {text:guide[1]+' '+guide[2]+' '+guide[5],page,example:true}
  return {text:guide?text+'. '+guide[1]:linkIdeas(text),page,example:!!guide}
 }
 return (action,input)=>{const answer=respond(action,input);return answer&&{...answer,index}}
}
export function microphone(host,onText,onClip){
 const mic=host.querySelector('.coachMic'),status=host.querySelector('[role=status]')
 const dialog=host.closest('dialog')
 const initial=mic.textContent
 let recorder,stream,timer,worker,version=0
 function stop(){
  version++;clearTimeout(timer)
  worker?.terminate();worker=null
  if(recorder?.state==='recording')recorder.stop()
  stream?.getTracks().forEach(t=>t.stop())
  mic.disabled=false;mic.textContent=initial
  recorder=stream=null
 }
 const observer=new MutationObserver(()=>{if(!host.isConnected)stop.dispose()})
 observer.observe(dialog,{childList:true})
 const pause=()=>{if(document.hidden&&(stream||worker||mic.disabled)){stop();status.textContent='توقف التسجيل أو التفريغ لحماية خصوصيتك.'}}
 document.addEventListener('visibilitychange',pause)
 stop.dispose=()=>{observer.disconnect();stop();dialog.removeEventListener('close',stop.dispose);document.removeEventListener('visibilitychange',pause)}
 dialog.addEventListener('close',stop.dispose,{once:true})
 mic.onclick=async()=>{
  if(worker){stop();status.textContent='تم الإلغاء.';return}
  if(recorder?.state==='recording'){mic.disabled=true;recorder.stop();return}
  if(!onClip&&!host.dataset.accepted&&!confirm('تحميل نموذج اختياري نحو ٤٢ ميجابايت أول مرة؟ سيُعالج صوتك على الجهاز فقط.'))return
  host.dataset.accepted='1'
  const id=++version
  const valid=()=>id===version&&host.isConnected&&dialog.open&&!document.hidden
  const fail=e=>{if(valid()){
   stop()
   status.textContent=e?.name==='NotAllowedError'?'الميكروفون غير متاح. راجع إذن الموقع أو تابع بالكتابة.':'تعذّر التسجيل أو التفريغ. جرّب الكتابة أو أعد المحاولة.'
  }}
  try{
   host.stopSpeech()
   mic.disabled=true
   const active=await navigator.mediaDevices.getUserMedia({audio:true,video:false})
   if(!valid()){active.getTracks().forEach(t=>t.stop());return}
   stream=active
   recorder=new MediaRecorder(active)
   const parts=[]
   recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
   recorder.onerror=fail
   recorder.onstop=async()=>{
    active.getTracks().forEach(t=>t.stop())
    if(!valid())return
    clearTimeout(timer)
    if(onClip){
     const clip=new Blob(parts,{type:recorder.mimeType})
     stop();onClip(clip)
     return
    }
    mic.disabled=true
    status.textContent='أحوّل سؤالك إلى نص على جهازك…'
    try{
     const ctx=new OfflineAudioContext(1,16000,16000)
     const sound=await ctx.decodeAudioData(await new Blob(parts).arrayBuffer())
     if(!valid())return
     const pcm=sound.getChannelData(0).slice(0,16000*12)
     worker=new Worker('/dictation-worker.js',{type:'module'})
     mic.disabled=false;mic.textContent='إلغاء التحويل'
     worker.onerror=fail
     worker.onmessage=({data})=>{
      if(!valid())return
      stop()
      if(!data.text){status.textContent=data.error||'لم أسمع كلمات واضحة.';return}
      onText(data.text);status.textContent='راجع ما سمعته وصححه ثم اضغط «جاوبني».'
     }
     timer=setTimeout(fail,90000)
     worker.postMessage({pcm},[pcm.buffer])
    }catch{fail()}
   }
   recorder.start();mic.disabled=false;mic.textContent='انتهيت'
   status.textContent='أستمع لسؤالك لمدة اثنتي عشرة ثانية كحد أقصى.'
   if(onClip)status.textContent='انطق الكلمة الآن. التسجيل يتوقّف بعد ٣ ثوانٍ.'
   timer=setTimeout(()=>{if(valid()&&recorder.state==='recording'){mic.disabled=true;recorder.stop()}},onClip?3000:12000)
  }catch(e){fail(e)}
 }
 return stop
}
export function attachCoach(anchor,rows,ask){
 if(!rows.length)return
 const el=document.createElement('section')
 el.className='voiceCoach'
 el.innerHTML='<div class="row"><strong>المعلّم الصوتي</strong><small class="coachPage"></small></div><p class="coachReply" aria-live="polite">ابدأ الشرح أو اسألني عن فكرة في الدرس.</p><div class="actions"><button type="button" data-mode="start" class="primary">ابدأ الشرح</button><button type="button" data-mode="explain">بسّطها</button><button type="button" data-mode="example">مثال</button><button type="button" data-mode="quiz">اختبرني</button><button type="button" data-mode="next">الفكرة التالية</button></div><div class="coachField"><button type="button" class="coachMic">تكلّم</button><input aria-label="سؤال أو إجابة" maxlength="160" placeholder="اكتب سؤالك أو إجابتك"><button type="button" class="primary coachAsk">جاوبني</button></div><small role="status">الإملاء اختياري وقد يخطئ. صوتك يبقى على الجهاز.</small><div class="actions coachListen"></div>'
 anchor.before(el)
 const reply=el.querySelector('p'),input=ask,chat=lessonCoach(rows)
 el.querySelector('input').replaceWith(input)
 input.placeholder='اكتب سؤالك أو إجابتك'
 input.setAttribute('aria-label','سؤال أو إجابة')
 if(anchor!==ask)anchor.hidden=true
 const jump=document.createElement('select')
 jump.setAttribute('aria-label','انتقل إلى فكرة في الدرس')
 jump.append(...rows.map((r,i)=>new Option('ص '+r.page+' · '+r.text.slice(0,50),i)))
 jump.onchange=()=>turn('jump')
 reply.before(jump)
 const player=el.querySelector('.coachListen')
 el.stopSpeech=speakButton(player,()=>reply.textContent,undefined,'أعد الاستماع')
 const suggestions=document.createElement('div')
 suggestions.className='actions';input.parentElement.after(suggestions)
 const cancel=microphone(el,text=>{
  input.value=text.slice(0,160);input.dispatchEvent(new Event('input'));input.focus()
  suggestions.replaceChildren()
  for(const {term,word} of suggestTerms(rows,input.value)){
   const suggestion=document.createElement('button')
   suggestion.type='button';suggestion.textContent='استبدل «'+word+'» بـ«'+term+'»'
   suggestion.onclick=()=>{
    input.value=correctTerm(input.value,word,term).slice(0,160)
    suggestions.replaceChildren();input.dispatchEvent(new Event('input'));input.focus()
   }
   suggestions.append(suggestion)
  }
 })
 input.addEventListener('input',()=>suggestions.replaceChildren())
 function turn(action){
  if(action==='ask'&&!input.value.trim())return input.focus()
  cancel();el.stopSpeech();suggestions.replaceChildren()
  el.querySelector('[role=status]').textContent=''
  const result=chat(action,action==='jump'?jump.value:input.value)
  jump.value=String(result.index)
  input.value=''
  reply.textContent=result.text
  el.querySelector('.coachPage').textContent=result.page?'ص '+result.page+(result.example?' · مع تدريب إضافي':''):''
  player.querySelector('button').click()
 }
 el.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>turn(b.dataset.mode))
 el.querySelector('.coachAsk').onclick=()=>turn('ask')
 input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();turn('ask')}}
 return ()=>{cancel();el.stopSpeech();chat('reset');suggestions.replaceChildren();jump.value='0';input.value='';reply.textContent='ابدأ الشرح أو اسألني عن فكرة في الدرس.';el.querySelector('.coachPage').textContent=''}
}
