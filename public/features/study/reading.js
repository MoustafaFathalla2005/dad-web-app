import {sample} from './clips.js'
import {shortSpeech} from './curriculum.js'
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
export function speakButton(container,source,highlight=()=>{},label='استمع للنص',options={}){
 const play=document.createElement('button'),status=document.createElement('small')
 play.type='button';play.textContent=label
 container.append(play,status)
 const saved=new Map()
 let speaking=false,worker,url,player,timer,epoch=0
 const stop=()=>{
  epoch++
  if(speaking)window.speechSynthesis?.cancel()
  speaking=false;clearTimeout(timer);worker?.terminate();player?.pause()
  if(url)URL.revokeObjectURL(url)
  url=null;play.textContent=label;status.textContent='';highlight(-1)
 }
 const dialog=container.closest('dialog')
 const close=()=>{stop();saved.clear();monitor.disconnect();dialog.removeEventListener('close',close)}
 stop.dispose=close
 const monitor=new MutationObserver(()=>{if(!container.isConnected)close()})
 monitor.observe(dialog,{childList:true})
 dialog.addEventListener('close',close,{once:true})
 play.onclick=async()=>{
  if(speaking)return stop()
  const text=source(),job=++epoch,started=performance.now()
  const onStart=()=>{if(job===epoch)options.onStart?.(Math.round(performance.now()-started))}
  if(!text)return
  status.textContent='';speaking=true;play.textContent='إيقاف'
  const english=/[A-Za-z]/.test(text)&&!/[ء-ي]/u.test(text)
  const selected=options.voice?.()
  const voices=window.speechSynthesis?.getVoices().filter(v=>v.localService&&(english?/^en/i:/^ar/i).test(v.lang))||[]
  const voice=selected?voices.find(v=>v.voiceURI===selected):voices.find(v=>/^ar[-_]EG$/i.test(v.lang))||voices[0]
  const finish=()=>{if(job===epoch)stop()}
  const fail=()=>{if(job!==epoch)return;stop();status.textContent='تعذّر النطق. راجع النص أو جرّب مقطعًا أقصر.'}
  timer=setTimeout(fail,120000)
  if(voice){
   const u=new SpeechSynthesisUtterance(text)
   u.voice=voice;u.lang=voice.lang;u.rate=options.conversation?(options.rate?.()||1)*.94:(options.rate?.()||.85);u.onstart=onStart;u.onend=finish;u.onerror=fail
   u.onboundary=e=>{if(e.name==='word')highlight(words(text.slice(0,e.charIndex)).length)}
   speechSynthesis.speak(u)
   return
  }
  if(english){stop();status.textContent='يلزم صوت إنجليزي محلي لهذه الفقرة.';return}
  const playback=blob=>{
   url=URL.createObjectURL(blob);player=new Audio(url);player.playbackRate=options.rate?.()||1
   player.onplaying=onStart;player.onended=finish;player.onerror=fail;status.textContent=''
   player.play().catch(fail)
  }
  if(saved.has(text))return playback(saved.get(text))
  if(options.example){
   const clip=await sample(text).catch(()=>null)
   if(job!==epoch)return
   if(clip){saved.set(text,clip);return playback(clip)}
  }
  status.textContent='جارٍ تجهيز النطق…'
  try{
   worker=new Worker('/voice-worker.js',{type:'module'})
   worker.onerror=fail
   worker.onmessage=({data})=>{
    if(job!==epoch)return
    if(data.error)return fail()
    if(data.marked)return worker.postMessage({text:data.marked,speed:options.conversation?.96:.9,conversation:!!options.conversation})
    if(!data.audio)return
    worker.terminate()
    if(saved.size>=3)saved.delete(saved.keys().next().value)
    saved.set(text,data.audio)
    playback(data.audio)
   }
   worker.postMessage({text:shortSpeech(text),mode:'marks'})
  }catch{fail()}
 }
 return stop
}
function dictate(button,report,onText){
 let engine
 const label=button.textContent
 const reset=()=>{engine=null;button.textContent=label}
 const dialog=button.closest('dialog')
 const pause=()=>{if(document.hidden)engine?.abort()}
 const dispose=()=>{engine?.abort();observer.disconnect();document.removeEventListener('visibilitychange',pause);dialog.removeEventListener('close',dispose)}
 const observer=new MutationObserver(()=>{if(!button.isConnected)dispose()})
 observer.observe(dialog,{childList:true})
 document.addEventListener('visibilitychange',pause)
 dialog.addEventListener('close',dispose,{once:true})
 button.onclick=async()=>{
  if(engine)return engine.stop()
  report.textContent='التحقق من دعم العربية محليًا…'
  try{
   const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition
   if(!Recognition?.available||!('processLocally' in Recognition.prototype))throw Error()
   const lang='ar-EG'
   if(await Recognition.available({langs:[lang],processLocally:true})!=='available')throw Error()
   if(document.hidden||!button.closest('dialog[open]'))return reset()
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
function localReplay(root,onClip){
 const button=document.createElement('button'),player=document.createElement('audio')
 button.type='button';button.textContent='سجّل واسمع نفسك'
 player.controls=true;player.hidden=true
 const note=document.createElement('small')
 note.textContent='حتى ٣٠ ثانية · يُحذف التسجيل عند إغلاق النافذة.'
 root.querySelector('.actions').after(button,player,note)
 let stream,rec,url,timer,closed=false,request=0
 const dialog=root.closest('dialog')
 const release=()=>{
  clearTimeout(timer)
  stream?.getTracks().forEach(track=>track.stop())
  stream=null
 }
 const stop=()=>{
  if(rec?.state==='recording'){button.disabled=true;rec.stop()}
  release()
 }
 const pause=()=>{if(document.hidden){request++;stop();player.pause()}}
 document.addEventListener('visibilitychange',pause)
 const cleanup=()=>{
  if(closed)return
  closed=true;stop();player.pause();onClip(null)
  document.removeEventListener('visibilitychange',pause)
  dialog.removeEventListener('close',cleanup)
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
   player.pause();onClip(null)
   const task=++request
   stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false})
   if(closed||document.hidden||task!==request||!root.isConnected)return release()
   const parts=[]
   rec=new MediaRecorder(stream)
   rec.ondataavailable=e=>{if(!closed&&e.data.size)parts.push(e.data)}
   rec.onstop=()=>{
    release()
    if(closed)return
    button.disabled=false;button.textContent='سجّل مرة أخرى'
    if(!parts.length)return
    if(url)URL.revokeObjectURL(url)
    const blob=new Blob(parts,{type:parts[0].type})
    onClip(blob);url=URL.createObjectURL(blob)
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
 ['د','ض','دَلَّ','ضَلَّ','قرّب طرف اللسان من اللثة للدال، ثم جرّب الضاد المفخّمة مع حافة اللسان.'],
 ['ع','أ','عَلَم','أَلَم','جرّب صوت العين من وسط الحلق ثم الهمزة من أقصى الحلق، من غير إجهاد.'],
 ['س','ص','سَارَ','صَارَ','جرّب السين بترقيق، ثم ارفع مؤخرة اللسان قليلًا لتفخيم الصاد.'],
 ['ت','ط','تِين','طِين','المس بطرف اللسان أصل الأسنان العليا، وفخّم الطاء دون التاء.'],
 ['ك','ق','كَلْب','قَلْب','قُل الكاف ثم جرّب القاف من موضع أعمق في أقصى اللسان.'],
 ['ح','ه','حَال','هَال','جرّب الحاء من وسط الحلق والهاء من أقصاه من غير ضغط.'],
 ['ث','س','ثَمَر','سَمَر','أظهر طرف اللسان قليلًا بين الأسنان مع الثاء، وأعده خلفها مع السين.'],
 ['خ','غ','خَالٍ','غَالٍ','الموضع قريب في الحلق. لاحظ اهتزاز الصوت مع الغين ومرور الهواء مع الخاء.'],
 ['ب','م','بَال','مَال','أطبق الشفتين ثم افتحهما للباء. مع الميم يمر الهواء من الأنف.'],
 ['ر','ل','رَاحَ','لَاحَ','المس اللثة بطرف اللسان برفق للراء. مع اللام دع الهواء يمر على جانبي اللسان.'],
 ['ظ','ذ','ظَلَّ','ذَلَّ','قرّب طرف اللسان من أطراف الثنايا العليا، وفخّم الظاء ورقّق الذال.'],
 ['ف','ب','فَاتَ','بَاتَ','قرّب الشفة السفلى من الأسنان العليا للفاء، وأطبق الشفتين للباء.'],
 ['ذ','ز','ذَلَّ','زَلَّ','قرّب طرف لسانك من أطراف الأسنان العليا مع الذال، وأرجعه خلف الأسنان مع الزاي.']
]
function articulation(root,list){
 const section=document.createElement('details')
 section.innerHTML='<summary>تدريب مخارج الحروف</summary><select aria-label="الحروف"></select><p></p><div class="actions"></div><small>استمع ثم سجّل صوتك للمقارنة. لا يعطي هذا التمرين درجة لنطقك.</small>'
 root.querySelector('.feedback').after(section)
 const select=section.querySelector('select'),output=section.querySelector('p')
 select.append(...pairs.map(([a,b],i)=>new Option(a+' و '+b,i)))
 select.value=String(Math.max(0,pairs.findIndex(([a,b])=>list.some(word=>word.includes(a)||word.includes(b)))))
 const play=speakButton(section.querySelector('div'),()=>pairs[select.value].slice(2,4).join('. '),undefined,'استمع للفرق')
 const target=document.createElement('select')
 target.setAttribute('aria-label','الكلمة التي ستنطقها')
 section.insertBefore(target,section.querySelector('div'))
 const refresh=()=>{const [,,a,b,hint]=pairs[select.value];target.replaceChildren(new Option('سأنطق '+a,'0'),new Option('سأنطق '+b,'1'));output.textContent=a+' · '+b+' — '+hint}
 const compare=document.createElement('button'),result=document.createElement('p')
 result.setAttribute('role','status')
 compare.type='button';compare.textContent='قارن الكلمة المسجّلة'
 const replay=document.createElement('span')
 section.append(replay,compare,result)
 const stopTarget=speakButton(replay,()=>pairs[select.value][2+Number(target.value)],undefined,'اسمع الكلمة ببطء',{example:true,rate:()=>.8})
 let clip,job
 const reset=blob=>{
  job?.abort();clip=blob;compare.disabled=!blob
  result.textContent=blob?'قارن إذا سجّلت كلمة واحدة من الزوج المعروض.':'سجّل كلمة واحدة من الزوج بزر التسجيل بالأعلى، ثم اضغط المقارنة.'
 }
 for(const el of [select,target])el.addEventListener('change',()=>{stopTarget();reset(null)})
 compare.onclick=async()=>{
  if(!clip)return
  job?.abort();job=new AbortController()
  const {signal}=job,choice=pairs[select.value]
  compare.disabled=true
  result.textContent='جارٍ تجهيز المثالين على جهازك…'
  try{
   const {samples,reference,compareSound,recordingIssue}=await import('./contrast.js')
   const pcm=await samples(clip)
   if(signal.aborted)return
   const issue=recordingIssue(pcm)
   if(issue){result.textContent=issue;return}
   const first=await reference(choice[2],signal)
   if(signal.aborted)return
   const other=await reference(choice[3],signal)
   if(signal.aborted)return
   const i=compareSound(pcm,[first,other])
   result.textContent=(i<0?'الفرق غير واضح. جرّب كلمة واحدة في مكان هادئ.':'التسجيل أقرب صوتيًا إلى «'+choice[2+i]+'». '+(i===Number(target.value)?'أعدها في جملة قصيرة. ':'استمع ببطء إلى «'+choice[2+Number(target.value)]+'» ثم أعد التسجيل. '))+choice[4]
  }catch{if(!signal.aborted)result.textContent='تعذّرت المقارنة. استمع وقارن بنفسك.'}
  finally{if(!signal.aborted)compare.disabled=false}
 }
 root.closest('dialog').addEventListener('close',()=>reset(null),{once:true})
 select.onchange=()=>{play();refresh();reset(null)};refresh();reset(null)
 return reset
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
 localReplay(root,articulation(root,list))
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
