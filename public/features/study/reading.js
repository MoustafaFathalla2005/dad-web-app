// Local-only reading practice. Never submit a recording or speech transcript.
const words=s=>s.match(/[ء-غف-يٱً-ْٰ]+/gu)?.filter(w=>/[ء-غف-يٱ]/u.test(w))||[]
const norm=s=>s.replace(/[ً-ْٰ]/gu,'').replace(/[أإآٱ]/gu,'ا')
export function compareWords(text,heard){
 const a=words(text).slice(0,60),b=words(heard).slice(0,100)
 const rows=Array.from({length:a.length+1},()=>new Uint8Array(b.length+1))
 a.forEach((x,i)=>b.forEach((y,j)=>{
  rows[i+1][j+1]=norm(x)===norm(y)?rows[i][j]+1:Math.max(rows[i][j+1],rows[i+1][j])
 }))
 let i=a.length,j=b.length
 const missed=[]
 while(i){
  if(j&&norm(a[i-1])===norm(b[j-1])){i--;j--}
  else if(j&&rows[i][j-1]>rows[i-1][j])j--
  else missed.unshift(--i)
 }
 return missed
}
export function speakButton(container,source,highlight=()=>{},label='استمع للنص'){
 const play=document.createElement('button'),status=document.createElement('small')
 play.type='button';play.textContent=label
 container.append(play,status)
 let speaking=false,worker,url,player,timer
 const stop=()=>{
  if(speaking)window.speechSynthesis?.cancel()
  speaking=false;clearTimeout(timer);worker?.terminate();player?.pause()
  if(url)URL.revokeObjectURL(url)
  url=null;play.textContent=label;status.textContent='';highlight(-1)
 }
 container.closest('dialog').addEventListener('close',stop,{once:true})
 play.onclick=()=>{
  if(speaking)return stop()
  const text=source()
  if(!text)return
  status.textContent='';speaking=true;play.textContent='إيقاف'
  const voice=window.speechSynthesis?.getVoices().find(v=>v.localService&&/^ar/i.test(v.lang))
  const fail=()=>{stop();status.textContent='تعذّر النطق. راجع النص أو جرّب مقطعًا أقصر.'}
  timer=setTimeout(fail,120000)
  if(voice){
   const u=new SpeechSynthesisUtterance(text)
   u.voice=voice;u.lang=voice.lang;u.rate=.85;u.onend=stop;u.onerror=fail
   u.onboundary=e=>{if(e.name==='word')highlight(words(text.slice(0,e.charIndex)).length)}
   speechSynthesis.speak(u)
   return
  }
  status.textContent='جارٍ تجهيز النطق…'
  try{
   worker=new Worker('/voice-worker.js',{type:'module'})
   worker.onerror=fail
   worker.onmessage=({data})=>{
    if(data.error)return fail()
    if(data.marked)return worker.postMessage({text:data.marked,speed:.9})
    if(!data.audio)return
    worker.terminate();url=URL.createObjectURL(data.audio);player=new Audio(url)
    player.onended=stop;player.onerror=fail;status.textContent=''
    player.play().catch(fail)
   }
   worker.postMessage({text,mode:'marks'})
  }catch{fail()}
 }
 return stop
}
function dictate(button,report,onText){
 let engine
 const label=button.textContent
 const reset=()=>{engine=null;button.textContent=label}
 button.closest('dialog').addEventListener('close',()=>engine?.abort(),{once:true})
 button.onclick=async()=>{
  if(engine)return engine.stop()
  report.textContent='التحقق من دعم العربية محليًا…'
  try{
   const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition
   if(!Recognition?.available||!('processLocally' in Recognition.prototype))throw Error()
   const lang='ar-EG'
   if(await Recognition.available({langs:[lang],processLocally:true})!=='available')throw Error()
   if(!button.closest('dialog[open]'))return
   engine=new Recognition()
   engine.lang=lang;engine.processLocally=true
   if(!engine.processLocally)throw Error()
   engine.onresult=e=>onText(e.results[0][0].transcript)
   engine.onerror=()=>{report.textContent='تعذّر سماع القراءة. راجع إذن الميكروفون أو استخدم الطريقة اليدوية.'}
   engine.onend=()=>{reset();if(report.textContent==='أستمع…')report.textContent='حاول مرة أخرى.'}
   report.textContent='أستمع…';button.textContent='إنهاء';engine.start()
  }catch{reset();report.textContent='التعرّف المحلي بالعربية غير متاح. استخدم الإدخال اليدوي.'}
 }
}
export function voiceChat(ask,output){
 const tools=document.createElement('div')
 tools.className='actions'
 tools.innerHTML='<button type="button">إملاء السؤال محليًا</button><small role="status"></small>'
 output.before(tools)
 dictate(tools.firstChild,tools.lastChild,value=>{
  ask.value=value.slice(0,160);tools.querySelector('small').textContent='راجع سؤالك أو اضغط اسأل.'
  ask.dispatchEvent(new Event('input'))
 })
 const stop=speakButton(tools,()=>[...output.querySelectorAll('p')].slice(0,2).map(p=>p.lastChild?.textContent).join('. '),undefined,'استمع للإجابة')
 new MutationObserver(stop).observe(output,{childList:true})
}
function localReplay(root){
 const button=document.createElement('button'),player=document.createElement('audio')
 button.type='button';button.textContent='سجّل واسمع نفسك'
 player.controls=true;player.hidden=true
 const note=document.createElement('small')
 note.textContent='حتى ٣٠ ثانية · يُحذف التسجيل عند إغلاق النافذة.'
 root.querySelector('.actions').after(button,player,note)
 let stream,rec,url,timer,closed=false
 const release=()=>{
  clearTimeout(timer)
  stream?.getTracks().forEach(track=>track.stop())
  stream=null
 }
 const stop=()=>{
  if(rec?.state==='recording')rec.stop()
  release()
 }
 const cleanup=()=>{
  closed=true;stop();player.pause()
  if(url)URL.revokeObjectURL(url)
  observer.disconnect()
 }
 const observer=new MutationObserver(()=>{if(!root.isConnected)cleanup()})
 observer.observe(root.closest('dialog'),{childList:true})
 root.closest('dialog').addEventListener('close',cleanup,{once:true})
 button.onclick=async()=>{
  if(rec?.state==='recording')return stop()
  button.disabled=true
  try{
   if(!window.MediaRecorder)throw Error()
   player.pause()
   stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false})
   if(closed||!root.isConnected)return release()
   const parts=[]
   rec=new MediaRecorder(stream)
   rec.ondataavailable=e=>{if(!closed&&e.data.size)parts.push(e.data)}
   rec.onstop=()=>{
    release()
    if(closed)return
    button.textContent='سجّل مرة أخرى'
    if(!parts.length)return
    if(url)URL.revokeObjectURL(url)
    url=URL.createObjectURL(new Blob(parts,{type:parts[0].type}))
    player.src=url;player.hidden=false
   }
   rec.start();timer=setTimeout(stop,30000)
   button.textContent='إنهاء التسجيل'
   note.textContent='حتى ٣٠ ثانية · التسجيل على جهازك فقط.'
  }catch{release();note.textContent='التسجيل غير متاح. يمكنك تحديد الكلمات يدويًا.'}
  finally{button.disabled=false}
 }
}
export const pairs=[
 ['س','ص','سَارَ','صَارَ','جرّب السين بترقيق، ثم ارفع مؤخرة اللسان قليلًا لتفخيم الصاد.'],
 ['ت','ط','تِين','طِين','المس بطرف اللسان أصل الأسنان العليا، وفخّم الطاء دون التاء.'],
 ['ك','ق','كَلْب','قَلْب','قُل الكاف ثم جرّب القاف من موضع أعمق في أقصى اللسان.'],
 ['ح','ه','حَال','هَال','جرّب الحاء من وسط الحلق والهاء من أقصاه من غير ضغط.'],
 ['ذ','ز','ذَابَ','زَادَ','قرّب طرف لسانك من أطراف الأسنان العليا مع الذال، وأرجعه خلف الأسنان مع الزاي.']
]
function articulation(root,list){
 const section=document.createElement('details')
 section.innerHTML='<summary>تدريب مخارج الحروف</summary><select aria-label="الحروف"></select><p></p><div class="actions"></div><small>استمع ثم سجّل صوتك للمقارنة. لا يعطي هذا التمرين درجة لنطقك.</small>'
 root.querySelector('.feedback').after(section)
 const select=section.querySelector('select'),output=section.querySelector('p')
 select.append(...pairs.map(([a,b],i)=>new Option(a+' و '+b,i)))
 select.value=String(Math.max(0,pairs.findIndex(([a,b])=>list.some(word=>word.includes(a)||word.includes(b)))))
 const play=speakButton(section.querySelector('div'),()=>pairs[select.value].slice(2,4).join('. '),undefined,'استمع للفرق')
 const refresh=()=>{const [,,a,b,hint]=pairs[select.value];output.textContent=a+' · '+b+' — '+hint}
 select.onchange=()=>{play();refresh()};refresh()
}
export function practice(modal,lesson,save){
 const list=words(lesson.text).slice(0,25)
 modal('تدريب القراءة','<section class="practice"><p>اقرأ المقطع ثم حدّد الكلمات التي احتجت فيها مساعدة. يمكنك تجربة الميكروفون للتعرّف المحلي فقط. لا يُرسل صوتك.</p><div class="sample"></div><div class="actions"><button type="button">جرّب القراءة بالميكروفون</button><small role="status"></small></div><p class="feedback"></p><small>تطابق الكلمات تقديري ولا يقيس صحة مخارج الحروف أو الحركات. سيظهر ملخص المحاولة لولي الأمر المرتبط بحسابك.</small><div class="actions"><button type="button" class="shareReading">حفظ الملخص</button></div></section>')
 const root=document.querySelector('dialog .practice'),line=root.querySelector('.sample'),tools=root.querySelector('.actions')
 const saveBtn=root.querySelector('.shareReading'),feedback=root.querySelector('.feedback')
 let missed=new Set(),automatic=false
 function draw(){
  line.replaceChildren(...list.map((word,i)=>{
   const btn=document.createElement('button')
   btn.type='button';btn.textContent=word;btn.setAttribute('aria-pressed',String(missed.has(i)))
   btn.onclick=()=>{automatic=false;missed.has(i)?missed.delete(i):missed.add(i);draw()}
   return btn
  }))
  feedback.textContent=(automatic?'مطابقة محلية':'مراجعة ذاتية')+' · '+(list.length-missed.size)+' من '+list.length+(missed.size?' · كرّر '+[...missed].map(i=>list[i]).join('، '):'')
 }
 draw()
 localReplay(root)
 articulation(root,list)
 const status=tools.lastChild
 dictate(tools.firstChild,status,heard=>{
  missed=new Set(compareWords(list.join(' '),heard));automatic=true;status.textContent='راجع الكلمات المميزة.';draw()
 })
 speakButton(tools,()=>list.join(' '),i=>[...line.children].forEach((el,j)=>el.classList.toggle('spoken',i===j)))
 saveBtn.onclick=async()=>{
  if(!confirm('حفظ نتيجة هذه المحاولة؟ '+feedback.textContent))return
  saveBtn.disabled=true
  try{await save({op:'reading',lesson:lesson.id,total:list.length,matched:list.length-missed.size,automatic})}
  catch{status.textContent='تعذّر الحفظ. انتظر قليلًا ثم أعد المحاولة.';saveBtn.disabled=false}
 }
}
