import {microphone} from './coach.js'
import {pairs,speakButton} from './reading.js'
import {samples,reference,recordingIssue,compareSound} from './contrast.js'

const sentences=['رسمت مريم وردة جميلة','قرأ الطالب الدرس ثم كتب الواجب','عاد أحمد من المدرسة في المساء']
const tokens=text=>String(text).normalize('NFKC').replace(/[ً-ْٰـ]/gu,'').replace(/[أإآٱ]/g,'ا').match(/[ء-ي]+/gu)||[]

// Count insertions, omissions and substitutions. This measures the recognizer, never the speaker.
export function wordErrors(expected,heard){
 const a=tokens(expected),b=tokens(heard)
 let prev=Array.from({length:b.length+1},(_,i)=>i)
 for(const x of a){
  const row=[prev[0]+1]
  for(let j=0;j<b.length;j++)row.push(Math.min(prev[j]+Number(x!==b[j]),prev[j+1]+1,row[j]+1))
  prev=row
 }
 return {errors:prev[b.length],words:a.length}
}

export function summary({dictation,results,rating,elapsed,device}){
 const rows=Object.values(dictation)
 const total=rows.reduce((sum,r)=>sum+r.words,0)
 const errors=rows.reduce((sum,r)=>sum+r.errors,0)
 const votes=Object.values(results)
 const count=n=>votes.filter(v=>v===n).length
 return [
  'بيان · تجربة الصوت ١',
  'الجهاز · '+device,
  'تقييم المستمع للصوت · '+(rating?rating+' من ٥':'لم يُقيّم'),
  'زمن بدء آخر قراءة · '+(elapsed==null?'لم يُقَس':elapsed+' مللي ثانية'),
  'الإملاء · '+rows.length+' من ٣ جمل'+(total?' · أخطاء الكلمات '+errors+' من '+total+' ('+Math.round(errors/total*100)+'٪)':''),
  'مقارنة الكلمات · '+votes.length+' من ٢٦ · وافق الهدف '+count(1)+' · اختلف '+count(0)+' · امتنع '+count(-1),
  'المقارنة تقديرية ولا تُستخدم في الدرجات.'
 ].join('\n')
}

export function voiceCheck(modal,allowed){
 modal('اختبار الصوت والجهاز',`<section id="voiceCheck">
 <p>جرّب بنفسك في مكان هادئ. افتح الميكروفون فقط عند التسجيل. لا تُرسل التسجيلات أو النتائج إلى المدرسة.</p>
 <label>الجهاز<select id="deviceKind"><option>هاتف أندرويد</option><option>آيفون</option><option>كمبيوتر</option><option>جهاز آخر</option></select></label>
 <div class="vSteps" aria-label="خطوات التجربة"><button>١ الاستماع</button><button>٢ الإملاء</button><button>٣ الحروف</button><button>التقرير</button></div>
 <div class="vStage"></div><small class="vHint">النتائج لهذه الجلسة فقط. يمكنك تخطي أي خطوة.</small></section>`)
 const root=document.querySelector('#voiceCheck'),dialog=root.closest('dialog'),stage=root.querySelector('.vStage')
 const device=root.querySelector('#deviceKind'),nav=[...root.querySelectorAll('.vSteps button')]
 device.value=/android/i.test(navigator.userAgent)?'هاتف أندرويد':/iphone|ipad/i.test(navigator.userAgent)?'آيفون':'كمبيوتر'
 const stats={dictation:{},results:{},rating:0,elapsed:null}
 let release=()=>{},step=0,phrase=0,pair=0,side=0,closed=false
 const valid=()=>!closed&&root.isConnected&&dialog.open&&allowed()
 function show(index){
  release();release=()=>{}
  if(!valid())return
  step=index
  nav.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
  stage.replaceChildren()
  if(index===3){
   stage.innerHTML=`<h3>ملخص من غير اسم أو تسجيل</h3><textarea readonly rows="9" aria-label="ملخص التجربة"></textarea>
    <div class="actions"><button>نسخ الملخص</button><button>تصفير وبدء تجربة جديدة</button></div><small role="status"></small>`
   const output=stage.querySelector('textarea'),[copy,clear]=stage.querySelectorAll('button')
   output.value=summary({...stats,device:device.value})
   copy.onclick=async()=>{
    try{await navigator.clipboard.writeText(output.value);copy.textContent='تم النسخ'}
    catch{output.select();stage.querySelector('small').textContent='اختر نسخ من قائمة الجهاز.'}
   }
   clear.onclick=()=>{
    if(!confirm('مسح نتائج التجربة على هذا الجهاز؟'))return
    Object.assign(stats,{dictation:{},results:{},rating:0,elapsed:null});phrase=pair=side=0;show(0)
   }
   return
  }
  if(index===0){
   stage.innerHTML=`<h3>هل الصوت مريح ومفهوم؟</h3><p class="vPrompt">عادَ سامي إلى البيتِ. ماذا قرأَ اليومَ؟</p>
   <div class="vAudio actions"></div><label>قيّم وضوح النطق وطبيعية الوقفات<select disabled><option value="0">استمع قبل التقييم</option></select></label>
   <button class="primary">جرّب الإملاء</button>`
   const rate=stage.querySelector('select'),audio=stage.querySelector('.vAudio')
   ;['صعب الفهم','غير مريح','مفهوم','واضح','طبيعي ومريح'].forEach((t,i)=>rate.add(new Option((i+1)+' · '+t,i+1)))
   rate.value=String(stats.rating);rate.disabled=stats.elapsed==null
   rate.onchange=()=>{stats.rating=Number(rate.value)}
   const stop=speakButton(audio,()=>stage.querySelector('.vPrompt').textContent,undefined,'اسمع الجملة',{conversation:true,example:true,onStart:ms=>{
    if(valid()&&step===0){stats.elapsed=ms;rate.disabled=false}
   }})
   release=stop.dispose
   stage.querySelector('.primary').onclick=()=>show(1)
   return
  }
  const spelling=index===1
  stage.innerHTML=`<h3>${spelling?'اقرأ الجملة كما هي':'انطق الكلمة المحددة فقط'}</h3>
  <label>${spelling?'الجملة':'الحرفان'}<select></select></label>
  <div class="vChoice"></div><p class="vPrompt"></p>
  <small>${spelling?'التفريغ على الجهاز. قد يحتاج إلى تنزيل ٤٢ ميجابايت أول مرة.':'اترك لحظة صمت قصيرة قبل الكلمة وبعدها. لا تتجاوز ٣ ثوانٍ.'}</small>
  <div class="actions"><button class="coachMic primary">ابدأ التسجيل</button><button class="vNext">التالي</button></div>
  <small role="status"></small><div class="vResult" aria-live="polite"></div>`
  const picker=stage.querySelector('select'),prompt=stage.querySelector('.vPrompt'),output=stage.querySelector('.vResult')
  const status=stage.querySelector('[role=status]'),button=stage.querySelector('.coachMic')
  const controller=new AbortController(),{signal}=controller
  const live=()=>valid()&&!signal.aborted
  if(spelling){
   sentences.forEach((_,i)=>picker.add(new Option('الجملة '+(i+1)+(stats.dictation[i]?' · تمّت':''),i)))
   picker.value=String(phrase);prompt.textContent=sentences[phrase]
   picker.onchange=()=>{phrase=Number(picker.value);show(1)}
  }else{
   pairs.forEach(([a,b],i)=>picker.add(new Option(a+' و '+b,i)))
   picker.value=String(pair);prompt.textContent=pairs[pair][2+side]
   picker.onchange=()=>{pair=Number(picker.value);side=0;show(2)}
   pairs[pair].slice(2,4).forEach((word,i)=>{
    const b=document.createElement('button')
    b.textContent=word;b.setAttribute('aria-pressed',String(side===i))
    b.onclick=()=>{side=i;show(2)};stage.querySelector('.vChoice').append(b)
   })
  }
  stage.querySelector('.vNext').onclick=()=>{
   if(spelling&&phrase<2){phrase++;show(1)}
   else if(spelling)show(2)
   else if(pair===pairs.length-1&&side===1)show(3)
   else{if(side)pair++;side=1-side;show(2)}
  }
  stage.stopSpeech=()=>{output.textContent='';status.textContent=''}
  const finish=text=>{
   if(!live())return
   const score=wordErrors(sentences[phrase],text)
   stats.dictation[phrase]=score
   output.textContent='سمع الجهاز «'+text+'». أخطاء التفريغ التقديرية '+score.errors+' من '+score.words+' كلمات.'
   queueMicrotask(()=>{if(live())status.textContent='هذا قياس للإملاء وليس لنطقك. أعد الجملة لاستبدال النتيجة.'})
  }
  const compare=async clip=>{
   if(!live())return
   button.disabled=true;status.textContent='جارٍ المقارنة على جهازك…'
   const key=pair*2+side
   try{
    const pcm=await samples(clip)
    if(!live())return
    const warning=recordingIssue(pcm)
    if(warning){status.textContent=warning;return}
    const choice=pairs[pair],a=await reference(choice[2],signal)
    if(!live())return
    const b=await reference(choice[3],signal)
    if(!live())return
    const heard=compareSound(pcm,[a,b])
    stats.results[key]=heard<0?-1:Number(heard===side)
    status.textContent=heard<0?'الفرق غير واضح. جرّب مرة أخرى.':'التسجيل أقرب إلى «'+choice[2+heard]+'».'
    output.textContent=choice[4]
   }catch{if(live())status.textContent='تعذّرت المقارنة. جرب مرة أخرى.'}
   finally{if(live())button.disabled=false}
  }
  const cancel=microphone(stage,finish,spelling?null:compare)
  release=()=>{controller.abort();cancel.dispose()}
 }
 nav.forEach((b,i)=>b.onclick=()=>show(i))
 device.onchange=()=>{if(step===3)show(3)}
 function close(){
  if(closed)return
  closed=true;release();observer.disconnect();dialog.removeEventListener('close',close)
  document.removeEventListener('visibilitychange',pause)
  root.remove()
 }
 function pause(){if(document.hidden){if(valid())show(step);else close()}}
 const observer=new MutationObserver(()=>{if(!root.isConnected)close()})
 observer.observe(dialog,{childList:true})
 document.addEventListener('visibilitychange',pause)
 dialog.addEventListener('close',close,{once:true})
 show(0)
}
